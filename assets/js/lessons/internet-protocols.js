/* Internet Protocols lesson: the network lab, port lookup, DNS lab and quiz.
   The packet, routing, TCP and DNS logic is in internet-protocols-core.js (NetProto, no DOM);
   this file only draws it and wires the controls. */
(function () {
  'use strict';
  var P = window.NetProto;
  var Kit = window.SimKit;
  if (!P || !Kit) return;
  var $ = function (id) { return document.getElementById(id); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  var KIND = {
    syn: '#7c3aed', data: '#c2431c', ack: '#1a7f37', fin: '#0e6ea8', drop: '#cf222e', route: '#c2431c'
  };
  function colourOf(p) {
    if (p.dropped) return KIND.drop;
    if (p.syn) return KIND.syn;
    if (p.fin) return KIND.fin;
    if (p.data) return KIND.data;
    return KIND.ack;
  }

  function palette(el) {
    var cs = getComputedStyle(el);
    return {
      ink: cs.getPropertyValue('--web-ink').trim() || '#142230',
      soft: cs.getPropertyValue('--web-ink-soft').trim() || '#45575f',
      line: cs.getPropertyValue('--web-line').trim() || '#c3d2d6',
      card: cs.getPropertyValue('--web-card').trim() || '#ffffff',
      paper: cs.getPropertyValue('--web-paper').trim() || '#eef3f4'
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* ── Lab 1: the network ───────────────────────────────────────── */
  var canvas = $('ip-canvas');
  if (canvas) (function networkLab() {
    var figure = canvas.closest('figure');
    var view = Kit.canvas2d(canvas, { box: canvas.parentElement, onResize: function () { dirty = true; } });
    var colours = palette(figure);
    Kit.theme.onChange(function () { colours = palette(figure); dirty = true; });
    var sim = null, running = false, paused = false, dirty = true, selected = null, lastPanel = 0, lastLog = null;
    var cut = {};
    var net = P.NETWORK;

    function opts() {
      return {
        message: $('ip-msg').value || 'Hello!',
        mss: Number($('ip-mss').value), window: Number($('ip-window').value),
        loss: Number($('ip-loss').value), jitter: Number($('ip-jitter').value),
        seed: Math.floor(Math.random() * 1e9)
      };
    }
    function fresh(start) {
      sim = P.createSim(opts());
      Object.keys(cut).forEach(function (k) { var ab = k.split('|'); sim.setLink(ab[0], ab[1], true); });
      sim.state.log.length = 0;
      selected = null; lastLog = null;
      running = !!start;
      if (start) sim.start();
      dirty = true;
      renderPanels(true);
    }

    function pos(id) {
      var n = P.nodeById(net, id), pad = 46;
      // Narrow screens run the network top to bottom instead of left to right.
      if (view.width < 600) return { x: 60 + n.y * (view.width - 120), y: 30 + n.x * (view.height - 90) };
      return { x: pad + n.x * (view.width - pad * 2), y: 40 + n.y * (view.height - 92) };
    }
    function packetPos(p) {
      var a = pos(p.at), b = p.next ? pos(p.next) : a;
      var t = Math.max(0, Math.min(1, p.progress));
      var dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      var ux = dx / len, uy = dy / len;
      var side = p.src === 'laptop' ? -1 : 1;              // outbound above the line, replies below
      var back = p.wait > 0 ? 16 + p.wait * 40 : 0;          // queued packets wait behind the router
      var r = 20 + (len - 40) * t - back;
      return { x: a.x + ux * r - uy * 11 * side, y: a.y + uy * r + ux * 11 * side };
    }

    function draw() {
      var ctx = view.ctx, w = view.width, h = view.height, s = sim.state;
      ctx.clearRect(0, 0, w, h);
      var route = sim.currentPath() || [];
      var onRoute = {};
      for (var i = 0; i < route.length - 1; i++) onRoute[P.linkKey(route[i], route[i + 1])] = true;
      ctx.lineCap = 'round';
      net.links.forEach(function (l) {
        var a = pos(l.a), b = pos(l.b), down = sim.isDown(l.a, l.b);
        ctx.save();
        ctx.strokeStyle = down ? KIND.drop : onRoute[P.linkKey(l.a, l.b)] ? KIND.route : colours.line;
        ctx.globalAlpha = down ? 0.75 : onRoute[P.linkKey(l.a, l.b)] ? 0.55 : 1;
        ctx.lineWidth = onRoute[P.linkKey(l.a, l.b)] ? 6 : 4;
        if (down) ctx.setLineDash([6, 8]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.restore();
        var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        if (view.width < 600) {
          // Narrow layout: keep cost tags clear of the side routers' names.
          if (Math.abs(a.x - b.x) < 4) mx -= 30;
          else if (Math.abs(a.y - b.y) > 4) {
            var mid = P.nodeById(net, l.a).y === 0.5 ? a : b, far = mid === a ? b : a;
            mx = mid.x + (far.x - mid.x) * 0.3; my = mid.y + (far.y - mid.y) * 0.3;
          }
        }
        var tag = down ? '✂ cut' : 'cost ' + l.cost;
        ctx.font = (down ? '700 12px ' : '600 10px ') + 'Inter, sans-serif';
        var lw = ctx.measureText(tag).width + 8;
        ctx.fillStyle = colours.paper; roundRect(ctx, mx - lw / 2, my - 8, lw, 16, 8); ctx.fill();
        ctx.fillStyle = down ? KIND.drop : colours.soft;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(tag, mx, my + 0.5);
      });
      net.nodes.forEach(function (n) {
        var c = pos(n.id), sel = selected && selected.type === 'node' && selected.id === n.id;
        ctx.lineWidth = sel ? 4 : 2;
        ctx.strokeStyle = sel ? KIND.route : colours.ink;
        ctx.fillStyle = colours.card;
        if (n.kind === 'host') { roundRect(ctx, c.x - 24, c.y - 17, 48, 34, 6); ctx.fill(); ctx.stroke(); }
        else { ctx.beginPath(); ctx.arc(c.x, c.y, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        ctx.fillStyle = colours.ink;
        ctx.font = '600 15px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(n.kind === 'host' ? (n.id === 'server' ? '🖥' : '💻') : '⇄', c.x, c.y + 1);
        var beside = view.width < 600 && n.y === 0.5;   // the middle column labels to its right
        var lx = beside ? c.x + 28 : c.x, ly = beside ? c.y - 7 : c.y + 31;
        ctx.textAlign = beside ? 'left' : 'center';
        ctx.font = '700 11px Inter, sans-serif';
        ctx.fillText(n.name, lx, ly);
        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.fillStyle = colours.soft;
        ctx.fillText(n.ip, lx, ly + 13);
      });
      s.packets.forEach(function (p) {
        var q = packetPos(p), text = p.dropped ? '✕ ' + p.label : p.label;
        ctx.font = '700 10px "JetBrains Mono", monospace';
        var tw = ctx.measureText(text).width + 10;
        ctx.save();
        ctx.globalAlpha = p.dropped ? Math.max(0, p.fade / 1.2) : 1;
        ctx.fillStyle = colourOf(p);
        roundRect(ctx, q.x - tw / 2, q.y - 8, tw, 16, 4); ctx.fill();
        if (p.retransmit && !p.dropped) { ctx.setLineDash([3, 2]); ctx.strokeStyle = colours.ink; ctx.lineWidth = 1.5; ctx.stroke(); }
        if (selected && selected.type === 'packet' && selected.id === p.id) { ctx.setLineDash([]); ctx.strokeStyle = colours.ink; ctx.lineWidth = 2.5; ctx.stroke(); }
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(text, q.x, q.y + 0.5);
        ctx.restore();
        p._hit = { x: q.x - tw / 2, y: q.y - 9, w: tw, h: 18 };
      });
      // key
      ctx.font = '600 10px Inter, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      var kx = 8;
      [['SYN', KIND.syn], ['DATA', KIND.data], ['ACK', KIND.ack], ['FIN', KIND.fin], ['lost', KIND.drop]].forEach(function (k) {
        ctx.fillStyle = k[1]; ctx.fillRect(kx, h - 14, 10, 10);
        ctx.fillStyle = colours.soft; ctx.fillText(k[0], kx + 14, h - 9); kx += ctx.measureText(k[0]).width + 30;
      });
      ctx.fillText('dashed outline = resent  ·  orange line = current route', kx + 4, h - 9);
    }

    function hit(e) {
      var r = canvas.getBoundingClientRect();
      var x = (e.clientX - r.left) * (view.width / r.width), y = (e.clientY - r.top) * (view.height / r.height);
      var s = sim.state;
      for (var i = s.packets.length - 1; i >= 0; i--) {
        var b = s.packets[i]._hit;
        if (b && !s.packets[i].dropped && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return { type: 'packet', id: s.packets[i].id };
      }
      var node = null;
      net.nodes.forEach(function (n) { var c = pos(n.id); if (Math.hypot(c.x - x, c.y - y) < 26) node = n.id; });
      if (node) return { type: 'node', id: node };
      var best = null, bestD = 10;
      net.links.forEach(function (l) {
        var a = pos(l.a), b = pos(l.b), dx = b.x - a.x, dy = b.y - a.y;
        var t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
        var d = Math.hypot(a.x + t * dx - x, a.y + t * dy - y);
        if (d < bestD) { bestD = d; best = l; }
      });
      return best ? { type: 'link', a: best.a, b: best.b } : null;
    }

    canvas.addEventListener('click', function (e) {
      var h = hit(e);
      if (!h) return;
      if (h.type === 'link') {
        var k = P.linkKey(h.a, h.b), now = !sim.isDown(h.a, h.b);
        if (now) cut[k] = true; else delete cut[k];
        sim.setLink(h.a, h.b, now);
      } else selected = h;
      dirty = true;
      renderPanels(true);
    });
    canvas.style.cursor = 'pointer';

    function packetById(id) {
      var list = sim.state.packets;
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return null;
    }

    function renderInspector() {
      var box = $('ip-inspect');
      if (!selected) { box.innerHTML = '<h3>Inspector</h3><p class="web-muted">Click a packet or a router.</p>'; return; }
      if (selected.type === 'node') {
        var n = P.nodeById(net, selected.id), table = sim.routeTable(n.id);
        var rows = net.nodes.filter(function (m) { return m.id !== n.id; }).map(function (m) {
          var r = table[m.id];
          return '<tr><td>' + esc(m.name) + '<br><code>' + m.ip + '</code></td><td>' + (r ? esc(P.nodeById(net, r.next).name) : '<em>no route</em>') + '</td><td>' + (r ? r.cost : '–') + '</td></tr>';
        }).join('');
        box.innerHTML = '<h3>' + esc(n.name) + ' <code>' + n.ip + '</code></h3>'
          + (n.kind === 'host' ? '<p class="ip-small">Computers at the ends don\'t forward. They hand everything to their one router.</p>'
            : '<p class="ip-small">Routing table: for each destination, the neighbour to pass it to and the total cost of that path. Cut a line and watch it change.</p>')
          + '<table class="ip-rt"><thead><tr><th>Destination</th><th>Next hop</th><th>Cost</th></tr></thead><tbody>' + rows + '</tbody></table>';
        return;
      }
      var p = packetById(selected.id);
      if (!p) { box.innerHTML = '<h3>Inspector</h3><p class="web-muted">That packet has arrived (or is gone). Click another.</p>'; return; }
      var tcp = P.flagsOf(p).join(', ') || 'none';
      box.innerHTML = '<h3>Packet ' + esc(p.label) + (p.retransmit ? ' <span class="ip-tag">resent</span>' : '') + '</h3>'
        + '<div class="ip-hrow ip-hrow-ip"><span>IP</span><b>from ' + p.srcIp + '</b><b>to ' + p.dstIp + '</b><b>TTL ' + p.ttl + '</b></div>'
        + '<div class="ip-hrow ip-hrow-tcp"><span>TCP</span><b>port ' + p.srcPort + ' → ' + p.dstPort + '</b><b>seq ' + p.seq + '</b>' + (p.ack !== undefined ? '<b>ack ' + p.ack + '</b>' : '') + '<b>flags ' + tcp + '</b></div>'
        + '<div class="ip-hrow ip-hrow-data"><span>Data</span><b>' + (p.data ? '"' + esc(p.data) + '"' : '(none)') + '</b></div>'
        + '<p class="ip-small">Route so far: ' + p.trail.map(function (id) { return esc(P.nodeById(net, id).name); }).join(' → ') + (p.next ? ' → <em>' + esc(P.nodeById(net, p.next).name) + '</em>' : '') + '</p>'
        + '<div class="web-actions"><button type="button" data-ip-act="drop">Drop it</button><button type="button" data-ip-act="hold">Hold it back</button></div>';
    }
    $('ip-inspect').addEventListener('click', function (e) {
      var b = e.target.closest('[data-ip-act]');
      if (!b || !selected || selected.type !== 'packet') return;
      if (b.dataset.ipAct === 'drop') sim.dropPacket(selected.id);
      else sim.delayPacket(selected.id);
      dirty = true;
      renderPanels(true);
    });

    function renderPanels(force) {
      var s = sim.state;
      $('ip-segs').innerHTML = s.segments.map(function (g) {
        return '<li class="is-' + g.state + '" title="seq ' + g.seq + '"><b>' + esc(g.data).replace(/ /g, '␣') + '</b><span>' + g.seq + (g.sends > 1 ? ' ×' + g.sends : '') + '</span></li>';
      }).join('');
      var c = s.client;
      var timer = c.timer !== null && running ? ' · timer rings in ' + Math.max(0, c.timer - s.t).toFixed(1) + ' s' : '';
      $('ip-sender-note').textContent = 'Laptop: ' + c.state.replace('_', ' ') + ' · window ' + sim.options.window + ' · wait before resending ' + (c.rto * c.backoff).toFixed(1) + ' s' + timer;
      var v = s.server, rcv = v.rcvNxt;
      $('ip-rx').innerHTML = s.segments.map(function (g) {
        var cls = rcv !== null && g.end <= rcv ? 'got' : v.buffer[g.seq] !== undefined ? 'held' : 'missing';
        var text = cls === 'missing' ? g.data.replace(/./g, '·') : g.data;
        return '<span class="ip-rx-' + cls + '">' + esc(text) + '</span>';
      }).join('');
      $('ip-rx-note').textContent = rcv === null ? 'Server: ' + v.state.replace('_', ' ') + ', waiting for a SYN.'
        : 'Server: ' + v.state.replace('_', ' ') + ' · next byte wanted: ' + rcv + ' · green = handed to the app, amber = held (arrived early).';
      var st = s.stats;
      $('ip-stats').innerHTML = '<span>Clock <b>' + s.t.toFixed(1) + ' s</b></span><span>Packets sent <b>' + st.sent + '</b></span><span>Lost <b>' + st.dropped + '</b></span><span>Resent <b>' + st.retransmits + '</b></span><span>Timeouts <b>' + st.timeouts + '</b></span><span>Fast retransmits <b>' + st.fastRetransmits + '</b></span>';
      var phases = { closed: 'Ready', handshake: 'Handshake…', established: 'Sending data…', closing: 'Closing…', done: 'Delivered ✓' };
      $('ip-phase').textContent = phases[s.phase] + (paused ? ' (paused)' : '');
      var newest = s.log[s.log.length - 1] || null;
      if (force || newest !== lastLog) {
        var log = $('ip-log');
        log.innerHTML = s.log.slice(-60).map(function (l) {
          return '<li class="ip-log-' + l.kind + '"><span>' + l.t.toFixed(1) + ' s</span> ' + esc(l.text) + '</li>';
        }).join('');
        log.scrollTop = log.scrollHeight;
        lastLog = newest;
      }
      renderInspector();
    }

    $('ip-send').addEventListener('click', function () { paused = false; $('ip-pause').setAttribute('aria-pressed', 'false'); fresh(true); });
    $('ip-pause').addEventListener('click', function () {
      paused = !paused; this.setAttribute('aria-pressed', String(paused)); this.textContent = paused ? 'Resume' : 'Pause'; renderPanels(true);
    });
    $('ip-step').addEventListener('click', function () {
      if (sim.state.phase === 'closed') { fresh(true); }
      paused = true; $('ip-pause').setAttribute('aria-pressed', 'true'); $('ip-pause').textContent = 'Resume';
      sim.step(0.25); dirty = true; renderPanels(true);
    });
    $('ip-repair').addEventListener('click', function () {
      Object.keys(cut).forEach(function (k) { var ab = k.split('|'); sim.setLink(ab[0], ab[1], false); });
      cut = {}; dirty = true; renderPanels(true);
    });
    function liveOptions() {
      var loss = Number($('ip-loss').value), jitter = Number($('ip-jitter').value);
      $('ip-loss-out').textContent = Math.round(loss * 100) + '%';
      $('ip-jitter-out').textContent = jitter ? Math.round(jitter * 100) + '%' : 'off';
      if (sim) { sim.setOptions({ loss: loss, jitter: jitter, window: Number($('ip-window').value) }); renderPanels(true); }
    }
    ['ip-loss', 'ip-jitter', 'ip-window'].forEach(function (id) { $(id).addEventListener('input', liveOptions); $(id).addEventListener('change', liveOptions); });
    ['ip-msg', 'ip-mss'].forEach(function (id) { $(id).addEventListener('change', function () { if (!running || sim.state.phase === 'done') fresh(false); }); });

    fresh(false);
    liveOptions();
    Kit.loop(function (dt) {
      if (running && !paused && sim.state.phase !== 'done') { sim.step(dt * Number($('ip-speed').value)); dirty = true; }
      else if (sim.state.packets.length && !paused) { sim.step(dt * Number($('ip-speed').value)); dirty = true; }
      if (dirty) { draw(); dirty = false; }
      var now = performance.now();
      if (running && now - lastPanel > 150) {
        lastPanel = now; renderPanels(false);
        if (sim.state.phase === 'done' && !sim.state.packets.length) running = false;
      }
    }, { el: Kit.stage(canvas), maxDt: 0.1 });
    window.__ipLab = { get sim() { return sim; }, send: function () { $('ip-send').click(); } };
  })();

  /* ── Ports ────────────────────────────────────────────────────── */
  var portIn = $('ip-port');
  if (portIn) {
    $('ip-port-table').innerHTML = P.PORTS.map(function (p) {
      return '<tr><td><code>' + p.port + '</code></td><td>' + esc(p.name) + '</td><td>' + esc(p.what) + '</td></tr>';
    }).join('');
    var showPort = function () {
      var r = P.serviceForPort(portIn.value), out = $('ip-port-answer');
      if (!r.valid) out.textContent = 'Ports run from 0 to 65,535 (they fit in 16 bits).';
      else if (r.known) out.innerHTML = '<strong>' + r.port + ' → ' + esc(r.name) + '.</strong> ' + esc(r.what) + '.';
      else out.textContent = r.port + ' is a ' + r.range + ' port. ' + (r.range === 'ephemeral'
        ? 'Computers pick numbers like this for their own end of a connection, then let them go.'
        : r.range === 'well-known' ? 'Numbers under 1024 are reserved for standard services.' : 'Programs can register numbers in this range for their own use.');
    };
    portIn.addEventListener('input', showPort);
    document.querySelectorAll('[data-port]').forEach(function (b) { b.addEventListener('click', function () { portIn.value = b.dataset.port; showPort(); }); });
    showPort();
  }

  /* ── Lab 2: DNS ───────────────────────────────────────────────── */
  var dnsCanvas = $('dns-canvas');
  if (dnsCanvas) (function dnsLab() {
    var fig = dnsCanvas.parentElement;
    var view = Kit.canvas2d(dnsCanvas, { box: fig, height: 260, onResize: function () { dirty = true; } });
    var colours = palette(fig);
    Kit.theme.onChange(function () { colours = palette(fig); dirty = true; });
    var resolver = P.createResolver(), clock = 0, result = null, shown = 0, t = 0, dirty = true;
    var boxes = {
      you: { x: 0.1, y: 0.5, title: 'You', sub: 'your laptop' },
      resolver: { x: 0.4, y: 0.5, title: 'Resolver', sub: 'school DNS' },
      root: { x: 0.82, y: 0.16, title: 'Root server', sub: 'a.root-servers.net' },
      tld: { x: 0.82, y: 0.5, title: 'TLD server', sub: '.com / .org / .net' },
      auth: { x: 0.82, y: 0.84, title: 'Authoritative', sub: 'the domain\'s own server' }
    };
    var STEP = reduceMotion ? 0.15 : 1.1;
    // The resolver only "knows" the new answer once the animation has brought it back.
    function cachedNow() {
      var list = resolver.cached();
      if (result && result.steps && !result.cached && shown < result.steps.length) list = list.filter(function (n) { return n !== result.name; });
      return list;
    }
    var NARROW = { you: [0.25, 0.14], resolver: [0.25, 0.7], root: [0.75, 0.14], tld: [0.75, 0.5], auth: [0.75, 0.86] };
    function at(b) {
      if (view.width < 600) {
        var k = Object.keys(boxes).filter(function (key) { return boxes[key] === b; })[0];
        return { x: NARROW[k][0] * view.width, y: 24 + NARROW[k][1] * (view.height - 48) };
      }
      return { x: b.x * view.width, y: 24 + b.y * (view.height - 48) };
    }

    function draw() {
      var ctx = view.ctx, w = view.width, h = view.height;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = colours.line; ctx.lineWidth = 2; ctx.setLineDash([5, 6]);
      ['you', 'root', 'tld', 'auth'].forEach(function (k) {
        var a = at(boxes[k]), r = at(boxes.resolver);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(r.x, r.y); ctx.stroke();
      });
      ctx.setLineDash([]);
      var step = result && result.steps[Math.min(shown, result.steps.length - 1)];
      var bw = w < 600 ? w * 0.46 : Math.min(170, w * 0.24), bh = 46;
      Object.keys(boxes).forEach(function (k) {
        var b = boxes[k], c = at(b), active = step && (step.from === k || step.to === k) && shown < result.steps.length;
        ctx.fillStyle = colours.card; ctx.strokeStyle = active ? KIND.route : colours.ink; ctx.lineWidth = active ? 3 : 1.5;
        roundRect(ctx, c.x - bw / 2, c.y - bh / 2, bw, bh, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = colours.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '700 13px Inter, sans-serif'; ctx.fillText(b.title, c.x, c.y - 8);
        ctx.font = '500 10px "JetBrains Mono", monospace'; ctx.fillStyle = colours.soft;
        var sub = b.sub;
        if (k === 'resolver') sub = 'cache: ' + cachedNow().length + ' name' + (cachedNow().length === 1 ? '' : 's');
        if (k === 'tld' && result && result.tld) sub = '.' + result.tld + ' servers';
        if (k === 'auth' && result && result.ns) sub = result.ns;
        var maxCh = Math.floor(bw / 6.4);
        ctx.fillText(sub.length > maxCh ? sub.slice(0, maxCh - 1) + '…' : sub, c.x, c.y + 10);
      });
      if (result && shown < result.steps.length) {
        var s = result.steps[shown], a = at(boxes[s.from]), b = at(boxes[s.to]);
        var u = Math.min(1, t / STEP), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        var x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e;
        var col = s.kind === 'query' ? KIND.syn : s.kind === 'referral' ? KIND.fin : s.kind === 'nxdomain' ? KIND.drop : KIND.ack;
        ctx.fillStyle = col; roundRect(ctx, x - 22, y - 13, 44, 26, 4); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x - 22, y - 13); ctx.lineTo(x, y + 2); ctx.lineTo(x + 22, y - 13); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '700 9px Inter, sans-serif';
        ctx.fillText(s.kind === 'query' ? '?' : s.kind === 'nxdomain' ? '✕' : s.kind === 'referral' ? 'ask…' : 'IP', x, y + 7);
      }
    }

    var LABEL = { query: 'asks', referral: 'refers', answer: 'answers', cache: 'answers from cache', nxdomain: 'says no such name' };
    function renderSteps() {
      var names = { you: 'You', resolver: 'Resolver', root: 'Root', tld: 'TLD server', auth: 'Authoritative server' };
      $('dns-steps').innerHTML = !result ? '' : result.error ? '<li class="ip-dns-nxdomain">' + esc(result.error) + '</li>'
        : result.steps.slice(0, shown).map(function (s, i) {
          return '<li class="ip-dns-' + s.kind + '"><strong>' + (i + 1) + '. ' + names[s.from] + ' → ' + names[s.to] + '</strong> (' + LABEL[s.kind] + '): ' + esc(s.text) + '<pre>' + esc(s.detail) + '</pre></li>';
        }).join('');
      var hrs = Math.floor(clock / 3600), mins = Math.floor((clock % 3600) / 60);
      $('dns-clock').textContent = 'Resolver clock: ' + hrs + ' h ' + mins + ' min.  Cached: ' + (cachedNow().join(', ') || 'nothing yet') + '.'
        + (result && shown >= (result.steps || []).length && result.ok ? '  ' + result.name + ' → ' + result.ip + (result.cached ? ' (from cache, ' + result.ttl + ' s left)' : ' in ' + result.steps.length + ' messages') : '');
    }

    function go(name) {
      if (name) $('dns-name').value = name;
      result = resolver.lookup($('dns-name').value, clock);
      shown = 0; t = 0; dirty = true;
      if (result.error) shown = 0;
      renderSteps();
    }
    $('dns-go').addEventListener('click', function () { go(); });
    $('dns-name').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    $('dns-wait').addEventListener('click', function () { clock += 3600; renderSteps(); dirty = true; });
    $('dns-clear').addEventListener('click', function () { resolver.clear(); result = null; renderSteps(); dirty = true; });
    document.querySelectorAll('[data-dns]').forEach(function (b) { b.addEventListener('click', function () { go(b.dataset.dns); }); });

    Kit.loop(function (dt) {
      if (result && result.steps && shown < result.steps.length) {
        t += dt; dirty = true;
        if (t >= STEP) { t = 0; shown++; renderSteps(); }
      }
      if (dirty) { draw(); dirty = false; }
    }, { el: Kit.stage(dnsCanvas), maxDt: 0.1 });
    renderSteps();
    window.__dnsLab = { go: go, get shown() { return shown; }, get result() { return result; } };
  })();

  /* ── Quiz ─────────────────────────────────────────────────────── */
  document.querySelectorAll('.ip-q').forEach(function (q) {
    q.addEventListener('click', function (e) {
      var b = e.target.closest('[data-choice]');
      if (!b) return;
      q.querySelectorAll('[data-choice]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      var fb = q.querySelector('.web-feedback'), right = b.dataset.choice === q.dataset.answer;
      fb.textContent = (right ? 'Right. ' : 'Not quite. ') + fb.dataset.why;
      fb.classList.toggle('ip-right', right);
    });
  });
})();
