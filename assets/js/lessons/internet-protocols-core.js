/* Internet protocols: the maths behind the Internet Protocols lesson, with no DOM.
 *
 *   NetProto.packetize('Meet at 3', { mss: 4, isn: 1000 })   → segments with byte seq numbers
 *   NetProto.routeTable(NetProto.NETWORK, 'isp')               → where each router sends what
 *   const sim = NetProto.createSim({ message: 'hi there' }); sim.start(); sim.step(0.1) …
 *   NetProto.createResolver().lookup('www.example.com')       → resolver → root → TLD → authoritative
 *
 * The sim is a small but honest model of IP + TCP:
 *  - IP: every packet carries only a destination. Each router looks the destination up in its
 *    own routing table (shortest path over the links that are up, Dijkstra) when the packet
 *    arrives, so cutting a link reroutes packets already in flight. TTL drops by one per router.
 *  - TCP: three-way handshake (SYN, SYN-ACK, ACK) with sequence numbers that count bytes, a
 *    sliding window, cumulative ACKs, a receive buffer that holds out-of-order segments,
 *    a retransmission timer (RTO from measured round trips, Karn's rule, doubling on each
 *    timeout) and fast retransmit after three duplicate ACKs, then FIN / FIN-ACK / ACK.
 *  - DNS: an iterative resolver with a cache, using documentation addresses (RFC 5737) for
 *    everything below the TLDs.
 *
 * Time is in sim seconds; the page decides how fast they pass. Randomness (loss, busy
 * routers) comes from a seeded generator, so a seed replays exactly.
 * Tests: node --test tests/internet-protocols.test.mjs
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NetProto = api;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ── Seeded random numbers (mulberry32) ───────────────────────── */
  function rng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ── The class network ────────────────────────────────────────── */
  // x/y are layout positions (0–1) for the page's drawing; nothing here depends on them.
  var NETWORK = {
    nodes: [
      { id: 'laptop', kind: 'host', name: 'Your laptop', ip: '192.168.1.20', x: 0.04, y: 0.5 },
      { id: 'home', kind: 'router', name: 'Home router', ip: '192.168.1.1', x: 0.18, y: 0.5 },
      { id: 'isp', kind: 'router', name: 'ISP router', ip: '198.51.100.1', x: 0.34, y: 0.5 },
      { id: 'north', kind: 'router', name: 'North backbone', ip: '198.51.100.65', x: 0.52, y: 0.16 },
      { id: 'south', kind: 'router', name: 'South backbone', ip: '198.51.100.129', x: 0.52, y: 0.84 },
      { id: 'exchange', kind: 'router', name: 'Internet exchange', ip: '203.0.113.1', x: 0.68, y: 0.5 },
      { id: 'dc', kind: 'router', name: 'Data-centre router', ip: '203.0.113.65', x: 0.83, y: 0.5 },
      { id: 'server', kind: 'host', name: 'Web server', ip: '203.0.113.80', x: 0.96, y: 0.5 }
    ],
    // cost is what routers minimise (think: how slow or busy the line is).
    links: [
      { a: 'laptop', b: 'home', cost: 1 },
      { a: 'home', b: 'isp', cost: 1 },
      { a: 'isp', b: 'north', cost: 2 },
      { a: 'isp', b: 'south', cost: 3 },
      { a: 'north', b: 'south', cost: 2 },
      { a: 'north', b: 'exchange', cost: 2 },
      { a: 'south', b: 'exchange', cost: 2 },
      { a: 'exchange', b: 'dc', cost: 1 },
      { a: 'dc', b: 'server', cost: 1 }
    ]
  };

  function linkKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }

  function nodeById(net, id) {
    for (var i = 0; i < net.nodes.length; i++) if (net.nodes[i].id === id) return net.nodes[i];
    return null;
  }

  function nodeByIp(net, ip) {
    for (var i = 0; i < net.nodes.length; i++) if (net.nodes[i].ip === ip) return net.nodes[i];
    return null;
  }

  function neighbours(net, id, down) {
    var out = [];
    net.links.forEach(function (l) {
      if (down && down[linkKey(l.a, l.b)]) return;
      if (l.a === id) out.push({ id: l.b, cost: l.cost });
      else if (l.b === id) out.push({ id: l.a, cost: l.cost });
    });
    return out;
  }

  /* Dijkstra from one router. Hosts are ends, never middles: a laptop doesn't forward.
     Returns { [dest]: { next, cost, path } }; ties go to the alphabetically first next hop
     so every run makes the same choice. */
  function routeTable(net, from, down) {
    var dist = {}, first = {}, prev = {}, done = {};
    dist[from] = 0;
    for (;;) {
      var u = null;
      Object.keys(dist).forEach(function (k) {
        if (done[k]) return;
        if (u === null || dist[k] < dist[u] || (dist[k] === dist[u] && k < u)) u = k;
      });
      if (u === null) break;
      done[u] = true;
      var node = nodeById(net, u);
      if (u !== from && node && node.kind === 'host') continue;
      neighbours(net, u, down).forEach(function (n) {
        var d = dist[u] + n.cost;
        var hop = u === from ? n.id : first[u];
        if (dist[n.id] === undefined || d < dist[n.id] || (d === dist[n.id] && hop < first[n.id])) {
          dist[n.id] = d; first[n.id] = hop; prev[n.id] = u;
        }
      });
    }
    var table = {};
    Object.keys(dist).forEach(function (k) {
      if (k === from) return;
      var path = [k];
      while (path[0] !== from) path.unshift(prev[path[0]]);
      table[k] = { next: first[k], cost: dist[k], path: path };
    });
    return table;
  }

  function shortestPath(net, from, to, down) {
    var row = routeTable(net, from, down)[to];
    return row ? row.path : null;
  }

  /* ── Packets ──────────────────────────────────────────────────── */
  // Split a message into TCP segments of at most `mss` characters. seq counts bytes from
  // isn + 1, because the SYN itself uses up one sequence number.
  function packetize(message, opts) {
    opts = opts || {};
    var mss = Math.max(1, opts.mss || 8);
    var isn = opts.isn === undefined ? 1000 : opts.isn;
    var text = String(message || '');
    var out = [];
    for (var i = 0; i < text.length; i += mss) {
      out.push({ index: out.length, seq: isn + 1 + i, data: text.slice(i, i + mss) });
    }
    return out;
  }

  // Rebuild in sequence order from whatever arrived (duplicates ignored); reports gaps.
  function reassemble(segments, isn) {
    var start = (isn === undefined ? 1000 : isn) + 1;
    var bySeq = {};
    segments.forEach(function (s) { bySeq[s.seq] = s.data; });
    var text = '', next = start;
    while (bySeq[next] !== undefined && bySeq[next].length) { text += bySeq[next]; next += bySeq[next].length; }
    var waiting = Object.keys(bySeq).map(Number).filter(function (s) { return s > next; }).sort(function (a, b) { return a - b; });
    return { text: text, nextExpected: next, complete: waiting.length === 0, waiting: waiting };
  }

  var PORTS = [
    { port: 20, name: 'FTP data', what: 'Old-style file transfer' },
    { port: 22, name: 'SSH', what: 'Secure remote terminal (the Shared SSH Terminal lesson)' },
    { port: 25, name: 'SMTP', what: 'Mail servers handing email to each other' },
    { port: 53, name: 'DNS', what: 'Turning names into addresses' },
    { port: 80, name: 'HTTP', what: 'Web pages, unencrypted' },
    { port: 123, name: 'NTP', what: 'Setting your clock from a time server' },
    { port: 443, name: 'HTTPS', what: 'Web pages over an encrypted connection' },
    { port: 1883, name: 'MQTT', what: 'Sensors and IoT devices reporting readings' },
    { port: 3478, name: 'STUN', what: 'Video calls and games finding a way through home routers' },
    { port: 25565, name: 'Minecraft', what: 'The default port for a Minecraft Java server' }
  ];

  function serviceForPort(port) {
    port = Number(port);
    if (!Number.isInteger(port) || port < 0 || port > 65535) return { port: port, valid: false };
    for (var i = 0; i < PORTS.length; i++) if (PORTS[i].port === port) return Object.assign({ valid: true, known: true }, PORTS[i]);
    return {
      port: port, valid: true, known: false,
      range: port < 1024 ? 'well-known' : port < 49152 ? 'registered' : 'ephemeral'
    };
  }

  function flagsOf(p) {
    var f = [];
    if (p.syn) f.push('SYN');
    if (p.fin) f.push('FIN');
    if (p.ack !== undefined && p.ack !== null) f.push('ACK');
    return f;
  }

  function label(p) {
    if (p.data) return 'DATA ' + p.seq;
    return flagsOf(p).join('-') || 'PKT';
  }

  /* ── IP + TCP simulation ──────────────────────────────────────── */
  function createSim(opts) {
    opts = opts || {};
    var net = opts.network || NETWORK;
    var client = opts.client || 'laptop';
    var serverId = opts.server || 'server';
    var linkDelay = opts.linkDelay || 0.45;     // seconds for a packet to cross one link
    var gap = opts.gap === undefined ? 0.22 : opts.gap;  // a line sends one packet at a time
    var o = {
      loss: opts.loss || 0,        // chance a router drops a packet (busy, full queue)
      jitter: opts.jitter || 0,    // 0–1: how much routers' queues stretch each hop
      window: opts.window || 4,    // segments in flight before waiting for an ACK
      mss: opts.mss || 6
    };
    var rand = rng(opts.seed === undefined ? 7 : opts.seed);
    var down = {};
    var clientIsn = opts.clientIsn === undefined ? 1000 : opts.clientIsn;
    var serverIsn = opts.serverIsn === undefined ? 5000 : opts.serverIsn;
    var clientPort = opts.clientPort || 51734;
    var serverPort = opts.serverPort || 443;
    var nextId = 1;

    var message = String(opts.message || 'Hello from the laptop!');
    var segs = packetize(message, { mss: o.mss, isn: clientIsn }).map(function (s) {
      return { index: s.index, seq: s.seq, data: s.data, end: s.seq + s.data.length, state: 'waiting', sends: 0, sentAt: 0 };
    });
    var dataEnd = clientIsn + 1 + message.length;  // first byte after the message: the FIN's seq

    var hops = (shortestPath(net, client, serverId, down) || [0, 0]).length - 1;
    var initialRto = opts.initialRto || Math.max(1, 1.5 * 2 * hops * linkDelay);  // before any round trip is timed
    var maxRto = 4 * initialRto;
    var lineFree = {};      // 'from>to' → when that line can start sending the next packet

    var s = {
      t: 0,
      phase: 'closed',        // closed → handshake → established → closing → done
      packets: [],
      log: [],
      segments: segs,
      message: message,
      stats: { sent: 0, retransmits: 0, dropped: 0, delivered: 0, fastRetransmits: 0, timeouts: 0 },
      client: {
        state: 'CLOSED', isn: clientIsn, sndUna: clientIsn, sndNxt: clientIsn, rto: initialRto,
        backoff: 1, timer: null, srtt: null, dupAcks: 0, lastAck: null
      },
      server: {
        state: 'LISTEN', isn: serverIsn, rcvNxt: null, buffer: {}, text: '', timer: null
      },
      down: down
    };

    function log(who, text, kind) {
      s.log.push({ t: s.t, who: who, text: text, kind: kind || 'info' });
      if (s.log.length > 200) s.log.shift();
    }

    function hopTime() {
      return linkDelay * (1 + o.jitter * 1.6 * rand());
    }

    function send(from, to, fields) {
      var src = nodeById(net, from), dst = nodeById(net, to);
      var p = {
        id: nextId++, src: from, dst: to, srcIp: src.ip, dstIp: dst.ip,
        srcPort: from === client ? clientPort : serverPort,
        dstPort: from === client ? serverPort : clientPort,
        ttl: 64, seq: fields.seq, ack: fields.ack, syn: !!fields.syn, fin: !!fields.fin,
        data: fields.data || '', retransmit: !!fields.retransmit, at: from, next: null,
        progress: 0, hopTime: 0, trail: [from], dropped: false, dropReason: '', fade: 0, sentAt: s.t
      };
      p.label = label(p);
      s.stats.sent++;
      s.packets.push(p);
      forward(p);
      return p;
    }

    // A node decides where the packet goes next, using its own table, right now.
    function forward(p) {
      var row = routeTable(net, p.at, down)[p.dst];
      if (!row) { drop(p, 'no route to ' + p.dstIp + ' from ' + nodeById(net, p.at).name); return; }
      p.next = row.next;
      p.progress = 0;
      p.hopTime = hopTime();
      var line = p.at + '>' + p.next;
      p.wait = Math.max(0, (lineFree[line] || 0) - s.t);
      lineFree[line] = s.t + p.wait + gap;
    }

    function drop(p, why) {
      if (p.dropped) return;
      p.dropped = true;
      p.dropReason = why;
      p.fade = 1.2;
      s.stats.dropped++;
      log('net', p.label + ' lost: ' + why, 'drop');
    }

    function arrive(p) {
      p.at = p.next;
      p.next = null;
      p.trail.push(p.at);
      if (p.at === p.dst) { p.delivered = true; deliver(p); return; }
      var node = nodeById(net, p.at);
      p.ttl--;
      if (p.ttl <= 0) { drop(p, 'TTL ran out at ' + node.name); return; }
      if (o.loss && rand() < o.loss) { drop(p, node.name + ' was too busy and threw it away'); return; }
      forward(p);
    }

    /* Client (sender) */
    function armClient() { s.client.timer = s.t + Math.min(s.client.rto * s.client.backoff, maxRto); }

    function sendSegment(seg, retransmit) {
      seg.sends++;
      seg.state = 'sent';
      seg.sentAt = s.t;
      send(client, serverId, { seq: seg.seq, ack: serverIsn + 1, data: seg.data, retransmit: retransmit });
      if (retransmit) s.stats.retransmits++;
    }

    function fillWindow() {
      var c = s.client;
      var base = firstUnacked();
      segs.forEach(function (seg) {
        if (seg.state !== 'waiting') return;
        if (base && seg.index >= base.index + o.window) return;
        sendSegment(seg, false);
        c.sndNxt = seg.end;
        if (c.timer === null) armClient();
      });
      if (!firstUnacked() && c.state === 'ESTABLISHED') {
        c.state = 'FIN_WAIT';
        s.phase = 'closing';
        send(client, serverId, { seq: dataEnd, ack: serverIsn + 1, fin: true });
        log('client', 'All data acknowledged. Sends FIN: "I\'m done talking."', 'info');
        armClient();
      }
    }

    function firstUnacked() {
      for (var i = 0; i < segs.length; i++) if (segs[i].state !== 'acked') return segs[i];
      return null;
    }

    function sampleRtt(sample) {
      var c = s.client;
      c.srtt = c.srtt === null ? sample : 0.875 * c.srtt + 0.125 * sample;
      c.rto = Math.min(maxRto, Math.max(1, 1.5 * c.srtt));
    }

    function clientReceives(p) {
      var c = s.client;
      if (p.syn && p.ack !== undefined) {
        if (c.state === 'SYN_SENT') {
          if (c.backoff === 1) sampleRtt(s.t - c.synAt);
          c.state = 'ESTABLISHED';
          s.phase = 'established';
          c.timer = null; c.backoff = 1;
          c.sndUna = clientIsn + 1;
          log('client', 'Got SYN-ACK (seq ' + p.seq + ', ack ' + p.ack + '). Sends ACK ' + (serverIsn + 1) + '. Connection open.', 'ok');
          send(client, serverId, { seq: clientIsn + 1, ack: serverIsn + 1 });
          fillWindow();
        } else {
          log('client', 'Got a repeat SYN-ACK, so its ACK was lost. Sends the ACK again.', 'retx');
          send(client, serverId, { seq: clientIsn + 1, ack: serverIsn + 1 });
        }
        return;
      }
      if (p.fin) {
        if (c.state === 'FIN_WAIT' || c.state === 'TIME_WAIT') {
          c.state = 'TIME_WAIT';
          c.timer = null;
          log('client', 'Got FIN-ACK. Sends the last ACK.', 'ok');
          send(client, serverId, { seq: dataEnd + 1, ack: p.seq + 1 });
        }
        return;
      }
      if (c.state !== 'ESTABLISHED' && c.state !== 'FIN_WAIT') return;
      if (p.ack > c.sndUna) {
        var newly = segs.filter(function (seg) { return seg.state !== 'acked' && seg.end <= p.ack; });
        // Time only an ACK that answers exactly one segment sent once (Karn's rule): an ACK
        // that also covers segments held behind a gap would make the trip look far too slow.
        if (newly.length === 1 && newly[0].sends === 1) sampleRtt(s.t - newly[0].sentAt);
        newly.forEach(function (seg) { seg.state = 'acked'; });
        c.sndUna = p.ack;
        c.dupAcks = 0;
        c.backoff = 1;
        c.timer = firstUnacked() ? null : c.timer;
        if (firstUnacked()) armClient();
        else if (c.state === 'ESTABLISHED') c.timer = null;
        log('client', 'ACK ' + p.ack + ': the server has every byte before ' + p.ack + '.', 'ok');
        fillWindow();
      } else if (p.ack === c.sndUna && firstUnacked()) {
        c.dupAcks++;
        log('client', 'Duplicate ACK ' + p.ack + ' (' + c.dupAcks + '): the server is still missing byte ' + p.ack + '.', 'info');
        if (c.dupAcks === 3) {
          var seg = firstUnacked();
          s.stats.fastRetransmits++;
          log('client', 'Three duplicate ACKs. Fast retransmit of DATA ' + seg.seq + ' without waiting for the timer.', 'retx');
          sendSegment(seg, true);
          armClient();
        }
      }
    }

    function clientTimeout() {
      var c = s.client;
      s.stats.timeouts++;
      c.backoff = Math.min(c.backoff * 2, 8);
      if (c.state === 'SYN_SENT') {
        log('client', 'No SYN-ACK in time. Sends SYN again and waits twice as long.', 'retx');
        s.stats.retransmits++;
        send(client, serverId, { seq: clientIsn, syn: true, retransmit: true });
        armClient();
      } else if (c.state === 'ESTABLISHED' || (c.state === 'FIN_WAIT' && firstUnacked())) {
        var seg = firstUnacked();
        if (!seg) { c.timer = null; return; }
        log('client', 'Timer ran out for DATA ' + seg.seq + '. Resends it and waits twice as long.', 'retx');
        c.dupAcks = 0;
        sendSegment(seg, true);
        armClient();
      } else if (c.state === 'FIN_WAIT') {
        log('client', 'No FIN-ACK in time. Sends FIN again.', 'retx');
        s.stats.retransmits++;
        send(client, serverId, { seq: dataEnd, ack: serverIsn + 1, fin: true, retransmit: true });
        armClient();
      } else {
        c.timer = null;
      }
    }

    /* Server (receiver) */
    function serverReceives(p) {
      var v = s.server;
      if (p.syn) {
        if (v.state === 'LISTEN' || v.state === 'SYN_RCVD') {
          var again = v.state === 'SYN_RCVD';
          v.state = 'SYN_RCVD';
          v.rcvNxt = p.seq + 1;
          log('server', again ? 'Got a repeat SYN. Sends SYN-ACK again.'
            : 'Got SYN ' + p.seq + ' on port ' + p.dstPort + '. Sends SYN-ACK: seq ' + serverIsn + ', ack ' + v.rcvNxt + '.', again ? 'retx' : 'ok');
          send(serverId, client, { seq: serverIsn, ack: v.rcvNxt, syn: true });
          v.timer = s.t + initialRto;
        }
        return;
      }
      if (v.state === 'SYN_RCVD' && p.ack === serverIsn + 1) {
        v.state = 'ESTABLISHED';
        v.timer = null;
        log('server', 'Handshake complete: both sides agree on the starting numbers.', 'ok');
      }
      if (v.state === 'LISTEN') return;
      if (p.fin) {
        if (p.seq === v.rcvNxt || v.state === 'LAST_ACK' || v.state === 'CLOSED') {
          if (v.state !== 'LAST_ACK' && v.state !== 'CLOSED') v.rcvNxt = p.seq + 1;
          if (v.state !== 'CLOSED') {
            v.state = 'LAST_ACK';
            log('server', 'Got FIN. Sends FIN-ACK: "Me too. Goodbye."', 'ok');
            send(serverId, client, { seq: serverIsn + 1, ack: v.rcvNxt, fin: true });
            v.timer = s.t + initialRto;
          }
        }
        return;
      }
      if (v.state === 'LAST_ACK' && !p.data && p.ack === serverIsn + 2) {
        v.state = 'CLOSED';
        v.timer = null;
        s.client.state = 'CLOSED';
        s.phase = 'done';
        log('server', 'Got the last ACK. Connection closed. The message arrived whole and in order.', 'ok');
        return;
      }
      if (!p.data) return;
      if (p.seq === v.rcvNxt) {
        v.buffer[p.seq] = p.data;
        while (v.buffer[v.rcvNxt] !== undefined) {
          var chunk = v.buffer[v.rcvNxt];
          delete v.buffer[v.rcvNxt];
          v.text += chunk;
          v.rcvNxt += chunk.length;
        }
        s.stats.delivered = v.text.length;
        log('server', 'DATA ' + p.seq + ' was next in line. Hands "' + v.text + '" to the app; ACK ' + v.rcvNxt + '.', 'ok');
      } else if (p.seq > v.rcvNxt) {
        v.buffer[p.seq] = p.data;
        log('server', 'DATA ' + p.seq + ' arrived early (waiting for ' + v.rcvNxt + '). Holds it and repeats ACK ' + v.rcvNxt + '.', 'info');
      } else {
        log('server', 'DATA ' + p.seq + ' is a copy of bytes it already has. Ignores it; ACK ' + v.rcvNxt + '.', 'info');
      }
      send(serverId, client, { seq: serverIsn + 1, ack: v.rcvNxt });
    }

    function serverTimeout() {
      var v = s.server;
      if (v.state === 'SYN_RCVD') {
        log('server', 'No ACK for the SYN-ACK. Sends SYN-ACK again.', 'retx');
        s.stats.retransmits++;
        send(serverId, client, { seq: serverIsn, ack: v.rcvNxt, syn: true, retransmit: true });
        v.timer = s.t + initialRto;
      } else if (v.state === 'LAST_ACK') {
        log('server', 'No last ACK. Sends FIN-ACK again.', 'retx');
        s.stats.retransmits++;
        send(serverId, client, { seq: serverIsn + 1, ack: v.rcvNxt, fin: true, retransmit: true });
        v.timer = s.t + initialRto;
      } else v.timer = null;
    }

    function deliver(p) {
      if (p.dst === serverId) serverReceives(p); else clientReceives(p);
    }

    function start() {
      if (s.client.state !== 'CLOSED' || s.phase !== 'closed') return;
      s.client.state = 'SYN_SENT';
      s.client.synAt = s.t;
      s.phase = 'handshake';
      var path = shortestPath(net, client, serverId, down);
      log('client', 'Splits "' + message + '" into ' + segs.length + ' segments of up to ' + o.mss + ' bytes. Opens a connection to '
        + nodeById(net, serverId).ip + ' port ' + serverPort + ' with SYN ' + clientIsn + '.', 'info');
      if (!path) log('net', 'There is no working route to the server right now.', 'drop');
      send(client, serverId, { seq: clientIsn, syn: true });
      armClient();
    }

    function step(dt) {
      if (!(dt > 0)) return;
      // Small steps so two events in one frame happen in the right order.
      while (dt > 1e-9) {
        var h = Math.min(dt, 0.05);
        dt -= h;
        s.t += h;
        var moving = s.packets.slice();
        moving.forEach(function (p) {
          if (p.dropped) { p.fade -= h; return; }
          if (p.delivered || !p.next) return;
          if (down[linkKey(p.at, p.next)]) { drop(p, 'the line from ' + nodeById(net, p.at).name + ' was cut'); return; }
          if (p.wait > 0) { p.wait -= h; return; }
          p.progress += h / p.hopTime;
          if (p.progress >= 1) arrive(p);
        });
        s.packets = s.packets.filter(function (p) { return !p.delivered && !(p.dropped && p.fade <= 0); });
        if (s.client.timer !== null && s.t >= s.client.timer) clientTimeout();
        if (s.server.timer !== null && s.t >= s.server.timer) serverTimeout();
      }
    }

    function dropPacket(id) {
      for (var i = 0; i < s.packets.length; i++) {
        var p = s.packets[i];
        if (p.id === id && !p.dropped) { drop(p, 'you pulled it off the wire'); return true; }
      }
      return false;
    }

    // Hold a packet back so later ones overtake it (a packet stuck in a busy queue).
    function delayPacket(id, seconds) {
      for (var i = 0; i < s.packets.length; i++) {
        var p = s.packets[i];
        if (p.id === id && !p.dropped && p.next) {
          var extra = seconds === undefined ? 3 * linkDelay : seconds;
          p.hopTime += extra;
          log('net', p.label + ' is stuck in a queue at ' + nodeById(net, p.at).name + ' for ' + extra.toFixed(1) + ' s.', 'info');
          return true;
        }
      }
      return false;
    }

    function setLink(a, b, isDown) {
      var k = linkKey(a, b);
      if (isDown) down[k] = true; else delete down[k];
      log('net', 'Link ' + nodeById(net, a).name + ' – ' + nodeById(net, b).name + (isDown ? ' cut. Routers recompute their tables.' : ' repaired.'), isDown ? 'drop' : 'info');
    }

    function setOptions(next) {
      Object.keys(next || {}).forEach(function (k) { if (k in o && k !== 'mss') o[k] = next[k]; });
    }

    return {
      state: s,
      network: net,
      options: o,
      start: start,
      step: step,
      dropPacket: dropPacket,
      delayPacket: delayPacket,
      setLink: setLink,
      isDown: function (a, b) { return !!down[linkKey(a, b)]; },
      setOptions: setOptions,
      routeTable: function (from) { return routeTable(net, from, down); },
      currentPath: function () { return shortestPath(net, client, serverId, down); },
      // Run until done or until the time limit; returns the final state. For tests.
      runUntilDone: function (limit, dt) {
        limit = limit || 600; dt = dt || 0.1;
        if (s.phase === 'closed') start();
        while (s.phase !== 'done' && s.t < limit) step(dt);
        return s;
      }
    };
  }

  /* ── DNS ──────────────────────────────────────────────────────── */
  var DNS = {
    root: { name: 'a.root-servers.net', ip: '198.41.0.4' },
    tlds: {
      com: { name: 'a.gtld-servers.net', ip: '192.5.6.30' },
      net: { name: 'a.gtld-servers.net', ip: '192.5.6.30' },
      org: { name: 'a0.org.afilias-nst.info', ip: '199.19.56.1' }
    },
    // Everything below the TLDs is made up and uses documentation addresses.
    domains: {
      'example.com': { ns: 'ns1.example.com', nsIp: '192.0.2.53', ttl: 3600,
        records: { 'example.com': '192.0.2.10', 'www.example.com': '192.0.2.10', 'shop.example.com': '192.0.2.44' } },
      'classroom.org': { ns: 'ns.classroom.org', nsIp: '198.51.100.53', ttl: 600,
        records: { 'classroom.org': '198.51.100.20', 'www.classroom.org': '198.51.100.20', 'library.classroom.org': '198.51.100.21' } },
      'robotgames.net': { ns: 'dns1.robotgames.net', nsIp: '203.0.113.53', ttl: 300,
        records: { 'robotgames.net': '203.0.113.80', 'play.robotgames.net': '203.0.113.81' } }
    }
  };

  function normalizeName(name) {
    var n = String(name || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#].*$/, '').replace(/\.$/, '');
    if (!n || n.length > 253) return null;
    var labels = n.split('.');
    for (var i = 0; i < labels.length; i++) {
      if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(labels[i])) return null;
    }
    return n;
  }

  function createResolver(opts) {
    opts = opts || {};
    var dns = opts.dns || DNS;
    var cache = {};        // name → { ip | nx, expires }
    var nsCache = {};      // zone → { name, ip, expires }
    var resolverName = opts.name || 'School resolver';

    function lookup(name, now) {
      now = now || 0;
      var steps = [];
      var q = normalizeName(name);
      function add(from, to, kind, text, detail) { steps.push({ from: from, to: to, kind: kind, text: text, detail: detail || '' }); }
      if (!q) {
        return { name: String(name), ok: false, error: 'That isn\'t a valid name: letters, digits and hyphens between dots.', steps: steps };
      }
      add('you', 'resolver', 'query', 'What is the address of ' + q + '?', 'QUERY  ' + q + '.  A  (recursion desired)');
      var hit = cache[q];
      if (hit && hit.expires > now) {
        var left = Math.round(hit.expires - now);
        if (hit.nx) {
          add('resolver', 'you', 'nxdomain', 'I looked that up ' + Math.round(now - hit.at) + ' s ago: no such name.', 'NXDOMAIN  (from cache, ' + left + ' s left)');
          return { name: q, ok: false, nx: true, cached: true, steps: steps };
        }
        add('resolver', 'you', 'cache', 'I already know: ' + hit.ip + '.', q + '.  ' + left + '  IN  A  ' + hit.ip + '   (from cache)');
        return { name: q, ok: true, ip: hit.ip, cached: true, ttl: left, steps: steps };
      }
      var labels = q.split('.');
      var tld = labels[labels.length - 1];
      var zone = labels.slice(-2).join('.');
      var tldInfo = dns.tlds[tld];

      var tldNs = nsCache[tld] && nsCache[tld].expires > now ? nsCache[tld] : null;
      if (!tldNs) {
        add('resolver', 'root', 'query', 'Where do I ask about .' + tld + ' names?', 'QUERY  ' + q + '.  A   → ' + dns.root.name);
        if (!tldInfo) {
          add('root', 'resolver', 'nxdomain', 'There is no .' + tld + ' top-level domain.', 'NXDOMAIN');
          add('resolver', 'you', 'nxdomain', 'That name does not exist.', 'NXDOMAIN  ' + q);
          cache[q] = { nx: true, expires: now + 300, at: now };
          return { name: q, ok: false, nx: true, cached: false, steps: steps };
        }
        add('root', 'resolver', 'referral', 'I don\'t know ' + q + ', but the .' + tld + ' servers do: ask ' + tldInfo.name + ' at ' + tldInfo.ip + '.',
          tld + '.  172800  IN  NS  ' + tldInfo.name + '\n' + tldInfo.name + '.  172800  IN  A  ' + tldInfo.ip);
        nsCache[tld] = { name: tldInfo.name, ip: tldInfo.ip, expires: now + 172800 };
        tldNs = nsCache[tld];
      }
      add('resolver', 'tld', 'query', 'Who handles ' + zone + '?', 'QUERY  ' + q + '.  A   → ' + tldNs.name);
      var dom = labels.length >= 2 ? dns.domains[zone] : null;
      if (!dom) {
        add('tld', 'resolver', 'nxdomain', 'Nobody has registered ' + zone + '.', 'NXDOMAIN');
        add('resolver', 'you', 'nxdomain', 'That name does not exist.', 'NXDOMAIN  ' + q);
        cache[q] = { nx: true, expires: now + 300, at: now };
        return { name: q, ok: false, nx: true, cached: false, steps: steps, tld: tld };
      }
      add('tld', 'resolver', 'referral', 'Ask ' + zone + '\'s own name server, ' + dom.ns + ' at ' + dom.nsIp + '.',
        zone + '.  172800  IN  NS  ' + dom.ns + '\n' + dom.ns + '.  172800  IN  A  ' + dom.nsIp);
      add('resolver', 'auth', 'query', 'What is the address of ' + q + '?', 'QUERY  ' + q + '.  A   → ' + dom.ns);
      var ip = dom.records[q];
      if (!ip) {
        add('auth', 'resolver', 'nxdomain', zone + ' has no machine called ' + labels[0] + '.', 'NXDOMAIN  (authoritative)');
        add('resolver', 'you', 'nxdomain', 'That name does not exist.', 'NXDOMAIN  ' + q);
        cache[q] = { nx: true, expires: now + 300, at: now };
        return { name: q, ok: false, nx: true, cached: false, steps: steps, tld: tld, zone: zone, ns: dom.ns };
      }
      add('auth', 'resolver', 'answer', q + ' is at ' + ip + '. You may remember that for ' + dom.ttl + ' seconds.',
        q + '.  ' + dom.ttl + '  IN  A  ' + ip + '   (authoritative)');
      add('resolver', 'you', 'answer', q + ' is at ' + ip + '.', q + '.  ' + dom.ttl + '  IN  A  ' + ip);
      cache[q] = { ip: ip, expires: now + dom.ttl, at: now };
      return { name: q, ok: true, ip: ip, cached: false, ttl: dom.ttl, steps: steps, tld: tld, zone: zone, ns: dom.ns };
    }

    return {
      name: resolverName,
      lookup: lookup,
      clear: function () { cache = {}; nsCache = {}; },
      cached: function () { return Object.keys(cache); }
    };
  }

  function knownNames(dns) {
    dns = dns || DNS;
    var out = [];
    Object.keys(dns.domains).forEach(function (z) { out = out.concat(Object.keys(dns.domains[z].records)); });
    return out;
  }

  return {
    NETWORK: NETWORK,
    DNS: DNS,
    PORTS: PORTS,
    rng: rng,
    linkKey: linkKey,
    nodeById: nodeById,
    nodeByIp: nodeByIp,
    routeTable: routeTable,
    shortestPath: shortestPath,
    packetize: packetize,
    reassemble: reassemble,
    serviceForPort: serviceForPort,
    flagsOf: flagsOf,
    label: label,
    createSim: createSim,
    normalizeName: normalizeName,
    createResolver: createResolver,
    knownNames: knownNames
  };
}));
