/* Bridge Build Lab core: the physics and grading behind "Bridge Over Troubled Water", with no DOM.
 *
 *   const run = BridgeLabCore.createCrossing(state);      // state = { nodes, members }
 *   while (BridgeLabCore.advanceCrossing(state, run).status === 'running') {}
 *   run.status → 'arrived' | 'fail'      run.reason → 'strain' | 'sag' | 'slope'
 *
 * Units: SVG pixels (y down). The 440 px gap between the banks is 16 m.
 *
 * Rules that keep the sim honest (each has a test in tests/bridge-lab-core.test.mjs):
 *  - The crossing advances in fixed ticks (6 physics sub-steps + a fixed slice of travel), so a
 *    120 Hz phone, a 60 Hz laptop, and the ½× / 2× speed buttons all give the same result.
 *    Speed only changes how many ticks are shown per screen frame.
 *  - Members have a maximum length per material. Without it, one road member from bank to bank
 *    joins two fixed anchors, never moves, and "passes" with zero triangles.
 *  - Sag is how far the road moved under load (deflection), not where it was built.
 *  - A triangle counts as bracing only when it has real area (three joints in a line are not a
 *    triangle) and touches the road, where the ambulance's load enters. After a test, a triangle
 *    "carried load" when every one of its members worked at LOADED_RATIO of its limit or more.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BridgeLabCore = api;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TARGET_LOAD = 105;
  const AMBULANCE_WEIGHT = 64;
  const LEVEL_BUDGET = 4800;
  const LEFT_ANCHOR_ID = 0;
  const RIGHT_ANCHOR_ID = 4;
  const DECK_Y = 172;
  const BUILD_ZONE = { left: 170, right: 610, top: 100, bottom: 280 };
  const GRID = { x: 55, y: 36 };
  const METERS_PER_PIXEL = 16 / (BUILD_ZONE.right - BUILD_ZONE.left);
  const ROAD_FAILURE_SAG = 20;
  const ROAD_FAILURE_SLOPE = 0.18;
  const VERLET_DAMPING = 0.92;
  const SUBSTEPS = 6;
  const ITERATIONS = 8;
  const TICK_PROGRESS = 0.0035;
  const REQUIRED_TRIANGLES = 4;
  const LOADED_RATIO = 0.025;
  const IDLE_RATIO = 0.01;
  const MIN_TRIANGLE_SHAPE = 0.08;

  // maxLength in px: road 4.4 m (one deck panel), wood 4.9 m, steel 6.7 m, cable 8.4 m (tension-only).
  const MATERIALS = {
    road: { label: 'Road', cost: 120, stiffness: 0.24, breakStrain: 0.035, maxLength: 121, width: 12, color: '#1b2734' },
    wood: { label: 'Wood', cost: 55, stiffness: 0.18, breakStrain: 0.08, maxLength: 135, width: 8, color: 'url(#bridgeWoodStroke)' },
    steel: { label: 'Steel', cost: 90, stiffness: 0.26, breakStrain: 0.11, maxLength: 185, width: 8, color: 'url(#bridgeSteelStroke)' },
    cable: { label: 'Cable', cost: 35, stiffness: 0.22, breakStrain: 0.095, maxLength: 230, width: 4, tensionOnly: true, color: '#cbd5e1' }
  };

  function distance(a, b) { return Math.hypot(b.x - a.x, b.y - a.y); }
  function clamp(min, value, max) { return Math.max(min, Math.min(value, max)); }
  function nodeMapFrom(nodes) { return new Map(nodes.map((node) => [node.id, node])); }
  function toMeters(px) { return px * METERS_PER_PIXEL; }

  function memberTooLong(type, length) {
    return length > MATERIALS[type].maxLength + 0.5;
  }

  function computeCost(state) {
    const nodes = nodeMapFrom(state.nodes);
    return state.members.reduce((total, member) => {
      return total + (toMeters(distance(nodes.get(member.a), nodes.get(member.b))) * MATERIALS[member.type].cost);
    }, 0);
  }

  function findRoadPath(state, workingNodes) {
    const lookup = nodeMapFrom(workingNodes || state.nodes);
    const adjacency = new Map(state.nodes.map((node) => [node.id, []]));
    state.members.forEach((member) => {
      if (member.type !== 'road') return;
      const a = lookup.get(member.a);
      const b = lookup.get(member.b);
      if (!a || !b) return;
      const weight = distance(a, b);
      adjacency.get(member.a).push({ to: member.b, weight });
      adjacency.get(member.b).push({ to: member.a, weight });
    });
    const distances = new Map(state.nodes.map((node) => [node.id, Infinity]));
    const previous = new Map();
    const queue = state.nodes.map((node) => node.id);
    distances.set(LEFT_ANCHOR_ID, 0);
    while (queue.length) {
      queue.sort((a, b) => distances.get(a) - distances.get(b));
      const current = queue.shift();
      if (current === RIGHT_ANCHOR_ID || distances.get(current) === Infinity) break;
      adjacency.get(current).forEach((edge) => {
        const next = distances.get(current) + edge.weight;
        if (next < distances.get(edge.to)) {
          distances.set(edge.to, next);
          previous.set(edge.to, current);
        }
      });
    }
    if (!previous.has(RIGHT_ANCHOR_ID)) return null;
    const path = [RIGHT_ANCHOR_ID];
    let cursor = RIGHT_ANCHOR_ID;
    while (cursor !== LEFT_ANCHOR_ID) {
      cursor = previous.get(cursor);
      if (cursor == null) return null;
      path.unshift(cursor);
    }
    return path;
  }

  function locateVehicle(path, nodes, progress) {
    if (!path || path.length < 2) return null;
    const lookup = nodeMapFrom(nodes);
    const segments = [];
    let total = 0;
    for (let i = 0; i < path.length - 1; i += 1) {
      const a = lookup.get(path[i]);
      const b = lookup.get(path[i + 1]);
      const length = distance(a, b);
      segments.push({ a, b, length });
      total += length;
    }
    if (total === 0) return null;
    let travel = clamp(0, progress, 1) * total;
    for (let i = 0; i < segments.length; i += 1) {
      const s = segments[i];
      if (travel <= s.length || i === segments.length - 1) {
        const t = s.length === 0 ? 0 : travel / s.length;
        return {
          x: s.a.x + ((s.b.x - s.a.x) * t),
          y: s.a.y + ((s.b.y - s.a.y) * t),
          angle: Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x),
          a: s.a.id,
          b: s.b.id,
          t
        };
      }
      travel -= s.length;
    }
    return null;
  }

  function createSimulationNodes(state) {
    return state.nodes.map((node) => ({
      id: node.id, x: node.x, y: node.y, homeX: node.x, homeY: node.y, prevX: node.x, prevY: node.y, fixed: node.fixed
    }));
  }

  function roadNodeSet(state) {
    const nodes = new Set();
    state.members.forEach((member) => {
      if (member.type === 'road') { nodes.add(member.a); nodes.add(member.b); }
    });
    return nodes;
  }

  function stressSample(member, lookup) {
    const material = MATERIALS[member.type];
    const currentLength = distance(lookup.get(member.a), lookup.get(member.b));
    const delta = currentLength - member.restLength;
    if (material.tensionOnly && delta < 0) {
      return {
        currentLength,
        delta,
        strain: 0,
        ratio: 0,
        mode: 'slack'
      };
    }
    const strain = Math.abs(delta) / Math.max(member.restLength, 1);
    return {
      currentLength,
      delta,
      strain,
      ratio: strain / material.breakStrain,
      mode: delta >= 0 ? 'tension' : 'compression'
    };
  }

  function computeMemberStress(state, simNodes) {
    const lookup = nodeMapFrom(simNodes);
    const stress = new Map();
    state.members.forEach((member) => stress.set(member.id, stressSample(member, lookup)));
    return stress;
  }

  // Sag is deflection: how far a road joint moved down from where it was built.
  function measureBridge(state, simNodes, path) {
    const lookup = nodeMapFrom(simNodes);
    let maxStrain = 0;
    let maxStrainMemberId = null;
    let maxStrainMode = 'tension';
    let maxSag = 0;
    let maxSagNodeId = null;
    let maxSlope = 0;
    let maxSlopeNodeId = null;
    state.members.forEach((member) => {
      const sample = stressSample(member, lookup);
      if (sample.ratio >= maxStrain) {
        maxStrain = sample.ratio;
        maxStrainMemberId = member.id;
        maxStrainMode = sample.mode;
      }
    });
    if (path) {
      for (let i = 1; i < path.length - 1; i += 1) {
        const node = lookup.get(path[i]);
        const sag = node.y - node.homeY;
        if (sag >= maxSag) {
          maxSag = sag;
          maxSagNodeId = node.id;
        }
      }
      for (let i = 0; i < path.length - 1; i += 1) {
        const a = lookup.get(path[i]);
        const b = lookup.get(path[i + 1]);
        const dx = b.x - a.x;
        const slope = dx === 0 ? 1 : Math.abs((b.y - a.y) / dx);
        if (slope >= maxSlope) {
          maxSlope = slope;
          maxSlopeNodeId = Math.abs(b.y - b.homeY) >= Math.abs(a.y - a.homeY) ? b.id : a.id;
        }
      }
    }
    return { maxStrain, maxStrainMemberId, maxStrainMode, maxSag, maxSagNodeId, maxSlope, maxSlopeNodeId };
  }

  function failureReason(metrics) {
    const reasons = [
      ['strain', metrics.maxStrain],
      ['sag', metrics.maxSag / ROAD_FAILURE_SAG],
      ['slope', metrics.maxSlope / ROAD_FAILURE_SLOPE]
    ];
    reasons.sort((a, b) => b[1] - a[1]);
    return reasons[0][0];
  }

  function isFailing(metrics) {
    return metrics.maxStrain > 1 || metrics.maxSag > ROAD_FAILURE_SAG || metrics.maxSlope > ROAD_FAILURE_SLOPE;
  }

  function getVehiclePositions(path, simNodes, progress, opts) {
    const count = (opts && opts.vehicleCount) || 1;
    const gap = (opts && opts.vehicleGap) || 0.42;
    const positions = [];
    for (let i = 0; i < count; i += 1) {
      const p = progress - (i * gap);
      if (p >= 0 && p <= 1) {
        const v = locateVehicle(path, simNodes, p);
        if (v) positions.push({ ...v, progress: p, index: i });
      }
    }
    return positions;
  }

  // One fixed tick: SUBSTEPS of Verlet integration + ITERATIONS of member constraints.
  function physicsTick(state, simNodes, path, progress, opts, tickIndex) {
    const roadNodes = roadNodeSet(state);
    const vehicles = getVehiclePositions(path, simNodes, progress, opts);
    const lookup = nodeMapFrom(simNodes);
    const targetLoad = (opts && typeof opts.targetLoad === 'number') ? opts.targetLoad : TARGET_LOAD;
    const scale = targetLoad / 105;
    const windAmp = (opts && opts.windAmplitude) || 0;
    const windFreq = (opts && opts.windFrequency) || 0.085;
    const windPhase = (tickIndex || 0) * windFreq;
    for (let step = 0; step < SUBSTEPS; step += 1) {
      const loads = new Map(simNodes.map((node) => [node.id, roadNodes.has(node.id) ? 0.5 : 0.08]));
      for (let v = 0; v < vehicles.length; v += 1) {
        const vehicle = vehicles[v];
        loads.set(vehicle.a, loads.get(vehicle.a) + (10 * scale * (1 - vehicle.t)));
        loads.set(vehicle.b, loads.get(vehicle.b) + (10 * scale * vehicle.t));
      }
      simNodes.forEach((node) => {
        if (node.fixed) {
          node.x = node.homeX; node.y = node.homeY; node.prevX = node.homeX; node.prevY = node.homeY;
          return;
        }
        const vx = (node.x - node.prevX) * VERLET_DAMPING;
        const vy = (node.y - node.prevY) * VERLET_DAMPING;
        let windX = 0;
        let windY = 0;
        if (windAmp > 0) {
          const spatial = (node.homeX - BUILD_ZONE.left) / (BUILD_ZONE.right - BUILD_ZONE.left);
          const wave = Math.sin(windPhase + spatial * Math.PI * 1.4);
          windX = wave * windAmp * 0.09;
          windY = (Math.sin(windPhase * 1.35 + spatial * Math.PI) * 0.65 + 0.35) * windAmp * 0.075 * (roadNodes.has(node.id) ? 1 : 0.35);
        }
        node.prevX = node.x;
        node.prevY = node.y;
        node.x = clamp(BUILD_ZONE.left, node.x + vx + windX, BUILD_ZONE.right);
        node.y = clamp(BUILD_ZONE.top, node.y + vy + (loads.get(node.id) * 0.055) + windY, BUILD_ZONE.bottom + 28);
      });
      for (let iteration = 0; iteration < ITERATIONS; iteration += 1) {
        state.members.forEach((member) => {
          const a = lookup.get(member.a);
          const b = lookup.get(member.b);
          if (a.fixed && b.fixed) return;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const length = Math.hypot(dx, dy) || 1;
          const material = MATERIALS[member.type];
          if (material.tensionOnly && length <= member.restLength) return;
          const factor = ((length - member.restLength) / length) * material.stiffness;
          if (a.fixed) { b.x -= dx * factor; b.y -= dy * factor; return; }
          if (b.fixed) { a.x += dx * factor; a.y += dy * factor; return; }
          a.x += dx * factor * 0.5; a.y += dy * factor * 0.5;
          b.x -= dx * factor * 0.5; b.y -= dy * factor * 0.5;
        });
      }
    }
  }

  function createCrossing(state, opts) {
    const path = findRoadPath(state, state.nodes);
    const options = opts ? Object.assign({}, opts) : null;
    const count = (options && options.vehicleCount) || 1;
    const gap = (options && options.vehicleGap) || 0.42;
    return {
      path,
      opts: options,
      simNodes: createSimulationNodes(state),
      progress: 0,
      finishProgress: count > 1 ? 1 + ((count - 1) * gap) : 1,
      ticks: 0,
      status: path ? 'running' : 'fail',
      reason: path ? null : 'road',
      failedMemberId: null,
      failedMemberMode: null,
      failedNodeId: null,
      maxStrain: 0,
      maxSag: 0,
      maxSlope: 0,
      peakRatios: new Map(state.members.map((member) => [member.id, 0]))
    };
  }

  function advanceCrossing(state, run) {
    if (run.status !== 'running') return run;
    const tickProgress = (run.opts && typeof run.opts.tickProgress === 'number') ? run.opts.tickProgress : TICK_PROGRESS;
    const finishAt = run.finishProgress || 1;
    physicsTick(state, run.simNodes, run.path, run.progress, run.opts, run.ticks);
    run.ticks += 1;
    run.progress = Math.min(finishAt, run.progress + tickProgress);
    computeMemberStress(state, run.simNodes).forEach((sample, id) => {
      run.peakRatios.set(id, Math.max(run.peakRatios.get(id) || 0, sample.ratio));
    });
    const metrics = measureBridge(state, run.simNodes, run.path);
    run.metrics = metrics;
    run.maxStrain = Math.max(run.maxStrain, metrics.maxStrain);
    run.maxSag = Math.max(run.maxSag, metrics.maxSag);
    run.maxSlope = Math.max(run.maxSlope, metrics.maxSlope);
    if (isFailing(metrics)) {
      run.status = 'fail';
      run.reason = failureReason(metrics);
      run.failedMemberId = run.reason === 'strain' ? metrics.maxStrainMemberId : null;
      run.failedMemberMode = run.reason === 'strain' ? metrics.maxStrainMode : null;
      run.failedNodeId = run.reason === 'sag' ? metrics.maxSagNodeId : (run.reason === 'slope' ? metrics.maxSlopeNodeId : null);
    } else if (run.progress >= finishAt) {
      run.status = 'arrived';
    }
    return run;
  }

  function simulateCrossing(state, maxTicks, opts) {
    const run = createCrossing(state, opts);
    const limit = maxTicks || 2000;
    while (run.status === 'running' && run.ticks < limit) advanceCrossing(state, run);
    return run;
  }

  // Every set of three joints joined pairwise, with its shape and whether it braces the road.
  function analyzeTriangles(state) {
    const lookup = nodeMapFrom(state.nodes);
    const edges = new Map();
    state.members.forEach((member) => {
      edges.set(Math.min(member.a, member.b) + ':' + Math.max(member.a, member.b), member.id);
    });
    const key = (a, b) => Math.min(a, b) + ':' + Math.max(a, b);
    const roadNodes = roadNodeSet(state);
    const ids = state.nodes.map((node) => node.id);
    const triangles = [];
    for (let i = 0; i < ids.length - 2; i += 1) {
      for (let j = i + 1; j < ids.length - 1; j += 1) {
        if (!edges.has(key(ids[i], ids[j]))) continue;
        for (let k = j + 1; k < ids.length; k += 1) {
          if (!edges.has(key(ids[i], ids[k])) || !edges.has(key(ids[j], ids[k]))) continue;
          const a = lookup.get(ids[i]);
          const b = lookup.get(ids[j]);
          const c = lookup.get(ids[k]);
          const longest = Math.max(distance(a, b), distance(a, c), distance(b, c)) || 1;
          const twiceArea = Math.abs(((b.x - a.x) * (c.y - a.y)) - ((b.y - a.y) * (c.x - a.x)));
          const shape = twiceArea / (longest * longest);
          const flat = shape < MIN_TRIANGLE_SHAPE;
          const onRoad = roadNodes.has(a.id) || roadNodes.has(b.id) || roadNodes.has(c.id);
          triangles.push({
            nodes: [a.id, b.id, c.id],
            members: [edges.get(key(a.id, b.id)), edges.get(key(a.id, c.id)), edges.get(key(b.id, c.id))],
            flat,
            bracing: !flat && onRoad
          });
        }
      }
    }
    return triangles;
  }

  function bracingTriangles(state) {
    return analyzeTriangles(state).filter((t) => t.bracing);
  }

  function loadedTriangles(triangles, peakRatios) {
    return triangles.filter((t) => t.members.every((id) => (peakRatios.get(id) || 0) >= LOADED_RATIO));
  }

  // Members that barely worked during the test: candidates to trim.
  function idleMembers(state, peakRatios) {
    return state.members.filter((member) => member.type !== 'road' && (peakRatios.get(member.id) || 0) < IDLE_RATIO);
  }

  function memberCost(state, member) {
    const lookup = nodeMapFrom(state.nodes);
    return toMeters(distance(lookup.get(member.a), lookup.get(member.b))) * MATERIALS[member.type].cost;
  }

  function calculateScore(state, run, opts) {
    const budget = (opts && opts.budget) || LEVEL_BUDGET;
    const costRatio = computeCost(state) / budget;
    const risk = Math.max(run.maxStrain, run.maxSag / ROAD_FAILURE_SAG, run.maxSlope / ROAD_FAILURE_SLOPE);
    return Math.max(100, Math.round(1000 - (costRatio * 360) - (Math.min(1, risk) * 360)));
  }

  function evaluateStars(state, run, opts) {
    if (!run || run.status !== 'arrived') return 0;
    const budget = (opts && opts.budget) || LEVEL_BUDGET;
    const parCost = (opts && opts.parCost) || Math.round(budget * 0.85);
    const cost = computeCost(state);
    if (cost > budget) return 0;
    const risk = Math.max(run.maxStrain, run.maxSag / ROAD_FAILURE_SAG, run.maxSlope / ROAD_FAILURE_SLOPE);
    const lowRisk = risk <= 0.78;
    const underPar = cost <= parCost;
    if (lowRisk && underPar) return 3;
    if (lowRisk || underPar) return 2;
    return 1;
  }

  function makeNode(id, x, y, fixed) {
    return { id, x, y, fixed: Boolean(fixed) };
  }

  function makeMember(id, a, b, type, nodes) {
    const lookup = nodeMapFrom(nodes);
    return { id, a, b, type, restLength: distance(lookup.get(a), lookup.get(b)) };
  }

  function buildFromSpec(nodeList, memberList) {
    const nodes = nodeList.map(([id, x, y, fixed]) => makeNode(id, x, y, fixed));
    const members = memberList.map(([a, b, type], id) => makeMember(id, a, b, type, nodes));
    const maxNodeId = nodes.reduce((m, n) => Math.max(m, n.id), -1);
    return { nodes, members, nextNodeId: maxNodeId + 1, nextMemberId: members.length };
  }

  const CLASSIC_DECK_NODES = [
    [LEFT_ANCHOR_ID, 170, DECK_Y, true],
    [1, 280, DECK_Y, false],
    [2, 390, DECK_Y, false],
    [3, 500, DECK_Y, false],
    [RIGHT_ANCHOR_ID, 610, DECK_Y, true]
  ];
  const CLASSIC_ROAD = [[0, 1, 'road'], [1, 2, 'road'], [2, 3, 'road'], [3, 4, 'road']];

  const CAMPAIGN_LEVELS = [
    {
      id: 'creek-crossing',
      number: 1,
      name: 'Creek Crossing',
      subtitle: 'Ambulance · 105 kN design load',
      description: 'A storm washed out the rural clinic crossing. Build a deck truss so the ambulance arrives safely under budget.',
      targetLoad: 105,
      vehicleWeight: 64,
      vehicleLabel: 'Ambulance',
      budget: 4800,
      parCost: 4200,
      windAmplitude: 0,
      vehicleCount: 1,
      hasPier: false,
      createStarter: () => buildFromSpec(CLASSIC_DECK_NODES, CLASSIC_ROAD),
      createExample: () => buildFromSpec(
        [...CLASSIC_DECK_NODES, [5, 225, 244], [6, 335, 244], [7, 445, 244], [8, 555, 244]],
        [...CLASSIC_ROAD,
          [0, 5, 'wood'], [5, 1, 'wood'], [1, 6, 'wood'], [6, 2, 'wood'],
          [2, 7, 'wood'], [7, 3, 'wood'], [3, 8, 'wood'], [8, 4, 'wood'],
          [5, 6, 'steel'], [6, 7, 'steel'], [7, 8, 'steel']]
      )
    },
    {
      id: 'budget-squeeze',
      number: 2,
      name: 'Budget Squeeze',
      subtitle: 'Value engineering · $4,150 cap',
      description: 'The steel-chord truss costs $4,450 — over budget! Swap bottom chords to tension Cable (only $35/m) to cut cost and stay rock-solid.',
      targetLoad: 105,
      vehicleWeight: 64,
      vehicleLabel: 'Ambulance',
      budget: 4150,
      parCost: 3850,
      windAmplitude: 0,
      vehicleCount: 1,
      hasPier: false,
      createStarter: () => buildFromSpec(CLASSIC_DECK_NODES, CLASSIC_ROAD),
      createExample: () => buildFromSpec(
        [...CLASSIC_DECK_NODES, [5, 225, 244], [6, 335, 244], [7, 445, 244], [8, 555, 244]],
        [...CLASSIC_ROAD,
          [0, 5, 'wood'], [5, 1, 'wood'], [1, 6, 'wood'], [6, 2, 'wood'],
          [2, 7, 'wood'], [7, 3, 'wood'], [3, 8, 'wood'], [8, 4, 'wood'],
          [5, 6, 'cable'], [6, 7, 'cable'], [7, 8, 'cable']]
      )
    },
    {
      id: 'heavy-engine',
      number: 3,
      name: 'Heavy Rescue',
      subtitle: 'Fire engine · 320 kN load test',
      description: 'A heavy rescue truck slams the deck with over 3× normal load. Deep triangles and stiff steel chords keep sag and strain in check.',
      targetLoad: 320,
      vehicleWeight: 195,
      vehicleLabel: 'Fire Engine',
      budget: 5600,
      parCost: 4800,
      windAmplitude: 0,
      vehicleCount: 1,
      hasPier: false,
      createStarter: () => buildFromSpec(CLASSIC_DECK_NODES, CLASSIC_ROAD),
      createExample: () => buildFromSpec(
        [...CLASSIC_DECK_NODES, [5, 225, 244], [6, 335, 244], [7, 445, 244], [8, 555, 244]],
        [...CLASSIC_ROAD,
          [0, 5, 'steel'], [5, 1, 'wood'], [1, 6, 'wood'], [6, 2, 'wood'],
          [2, 7, 'wood'], [7, 3, 'wood'], [3, 8, 'wood'], [8, 4, 'steel'],
          [5, 6, 'steel'], [6, 7, 'steel'], [7, 8, 'steel']]
      )
    },
    {
      id: 'gale-narrows',
      number: 4,
      name: 'Gale Narrows',
      subtitle: 'Heavy crosswind · Tacoma lesson',
      description: 'Fierce valley gusts push the deck sideways and upward. Slack cables let wind whip the span apart — rigid steel chords lock it down!',
      targetLoad: 115,
      vehicleWeight: 70,
      vehicleLabel: 'Ambulance',
      budget: 5200,
      parCost: 4600,
      windAmplitude: 3.2,
      vehicleCount: 1,
      hasPier: false,
      createStarter: () => buildFromSpec(CLASSIC_DECK_NODES, CLASSIC_ROAD),
      createExample: () => buildFromSpec(
        [...CLASSIC_DECK_NODES, [5, 225, 244], [6, 335, 244], [7, 445, 244], [8, 555, 244]],
        [...CLASSIC_ROAD,
          [0, 5, 'wood'], [5, 1, 'wood'], [1, 6, 'wood'], [6, 2, 'wood'],
          [2, 7, 'wood'], [7, 3, 'wood'], [3, 8, 'wood'], [8, 4, 'wood'],
          [5, 6, 'steel'], [6, 7, 'steel'], [7, 8, 'steel']]
      )
    },
    {
      id: 'river-pier',
      number: 5,
      name: 'River Pier',
      subtitle: 'Center stone pier · 360 kN load',
      description: 'A bedrock pier stands mid-river! Brace straight down to it to cut the span in half and carry a massive supply convoy on a lean budget.',
      targetLoad: 360,
      vehicleWeight: 220,
      vehicleLabel: 'Supply Convoy',
      budget: 4300,
      parCost: 3900,
      windAmplitude: 0,
      vehicleCount: 1,
      hasPier: true,
      pierNode: { x: 390, y: 244 },
      createStarter: () => buildFromSpec([...CLASSIC_DECK_NODES, [5, 390, 244, true]], CLASSIC_ROAD),
      createExample: () => buildFromSpec(
        [...CLASSIC_DECK_NODES, [5, 390, 244, true], [6, 280, 244], [7, 500, 244]],
        [...CLASSIC_ROAD,
          [2, 5, 'wood'], [1, 5, 'wood'], [3, 5, 'wood'],
          [0, 6, 'wood'], [1, 6, 'wood'], [6, 5, 'wood'],
          [5, 7, 'wood'], [3, 7, 'wood'], [7, 4, 'wood']]
      )
    },
    {
      id: 'twin-convoy',
      number: 6,
      name: 'Twin Convoy',
      subtitle: '2 vehicles + wind · 210 kN each',
      description: 'Two heavy emergency vehicles cross back-to-back in gusting wind. Build a rock-solid bridge with zero weak links!',
      targetLoad: 210,
      vehicleWeight: 128,
      vehicleLabel: 'Twin Ambulances',
      budget: 5600,
      parCost: 4800,
      windAmplitude: 1.4,
      vehicleCount: 2,
      vehicleGap: 0.44,
      hasPier: false,
      createStarter: () => buildFromSpec(CLASSIC_DECK_NODES, CLASSIC_ROAD),
      createExample: () => buildFromSpec(
        [...CLASSIC_DECK_NODES, [5, 225, 244], [6, 335, 244], [7, 445, 244], [8, 555, 244]],
        [...CLASSIC_ROAD,
          [0, 5, 'steel'], [5, 1, 'wood'], [1, 6, 'wood'], [6, 2, 'wood'],
          [2, 7, 'wood'], [7, 3, 'wood'], [3, 8, 'wood'], [8, 4, 'steel'],
          [5, 6, 'steel'], [6, 7, 'steel'], [7, 8, 'steel']]
      )
    }
  ];

  return {
    TARGET_LOAD, AMBULANCE_WEIGHT, LEVEL_BUDGET, LEFT_ANCHOR_ID, RIGHT_ANCHOR_ID, DECK_Y, BUILD_ZONE, GRID,
    METERS_PER_PIXEL, ROAD_FAILURE_SAG, ROAD_FAILURE_SLOPE, VERLET_DAMPING, TICK_PROGRESS, REQUIRED_TRIANGLES,
    LOADED_RATIO, IDLE_RATIO, MATERIALS, CAMPAIGN_LEVELS,
    distance, clamp, nodeMapFrom, toMeters, memberTooLong, computeCost, memberCost, findRoadPath, locateVehicle,
    getVehiclePositions, createSimulationNodes, roadNodeSet, stressSample, computeMemberStress, measureBridge,
    failureReason, isFailing, physicsTick, createCrossing, advanceCrossing, simulateCrossing, analyzeTriangles,
    bracingTriangles, loadedTriangles, idleMembers, calculateScore, evaluateStars, makeNode, makeMember, buildFromSpec
  };
}));
