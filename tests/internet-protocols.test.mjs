import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const P = require('../assets/js/lessons/internet-protocols-core.js');

test('packetize counts bytes from ISN + 1 and reassembles in any order', () => {
  const segs = P.packetize('Meet at the library at 3', { mss: 5, isn: 1000 });
  assert.equal(segs.length, 5);
  assert.equal(segs[0].seq, 1001);
  assert.equal(segs[1].seq, 1006);
  assert.equal(segs.map(s => s.data).join(''), 'Meet at the library at 3');
  const shuffled = [segs[3], segs[0], segs[4], segs[2], segs[1], segs[0]];
  const r = P.reassemble(shuffled, 1000);
  assert.equal(r.text, 'Meet at the library at 3');
  assert.ok(r.complete);
  const gap = P.reassemble([segs[0], segs[2], segs[3]], 1000);
  assert.equal(gap.text, 'Meet ');
  assert.equal(gap.nextExpected, 1006, 'the next byte wanted is the first byte of the missing segment');
  assert.deepEqual(gap.waiting, [1011, 1016]);
});

test('routers pick the cheapest path and reroute when a link is cut', () => {
  const net = P.NETWORK;
  assert.deepEqual(P.shortestPath(net, 'laptop', 'server'), ['laptop', 'home', 'isp', 'north', 'exchange', 'dc', 'server']);
  const down = { [P.linkKey('isp', 'north')]: true };
  assert.deepEqual(P.shortestPath(net, 'laptop', 'server', down), ['laptop', 'home', 'isp', 'south', 'exchange', 'dc', 'server']);
  down[P.linkKey('north', 'exchange')] = true;
  assert.deepEqual(P.shortestPath(net, 'laptop', 'server', down), ['laptop', 'home', 'isp', 'south', 'exchange', 'dc', 'server']);
  down[P.linkKey('isp', 'south')] = true;
  assert.equal(P.shortestPath(net, 'laptop', 'server', down), null, 'no route left');
  const table = P.routeTable(net, 'isp');
  assert.equal(table.server.next, 'north');
  assert.equal(table.laptop.next, 'home');
  // Hosts never forward: the laptop is not a shortcut between routers.
  for (const row of Object.values(P.routeTable(net, 'home'))) {
    assert.ok(!row.path.slice(1, -1).includes('laptop'));
  }
  // Every IP is unique so a destination address names one machine.
  const ips = net.nodes.map(n => n.ip);
  assert.equal(new Set(ips).size, ips.length);
});

test('a clean connection: handshake, data in order, FIN, done', () => {
  const sim = P.createSim({ message: 'Hello, server!', mss: 4, seed: 3 });
  const s = sim.runUntilDone(300);
  assert.equal(s.phase, 'done');
  assert.equal(s.server.text, 'Hello, server!');
  assert.equal(s.stats.retransmits, 0);
  assert.equal(s.stats.dropped, 0);
  const first = s.log.map(l => l.text);
  assert.match(first[0], /SYN 1000/);
  assert.ok(first.some(t => /SYN-ACK/.test(t)));
  assert.ok(s.segments.every(seg => seg.state === 'acked' && seg.sends === 1));
});

test('TCP recovers from a dropped data packet (fast retransmit) and a lost SYN (timeout)', () => {
  const sim = P.createSim({ message: 'abcdefghijklmnopqrstuvwx', mss: 4, window: 4, seed: 1 });
  sim.start();
  // Lose the SYN: the client must resend it after its timer.
  const syn = sim.state.packets.find(p => p.syn);
  assert.ok(sim.dropPacket(syn.id));
  // Run until the first data segment is on the wire, then drop it.
  let dropped = false;
  for (let i = 0; i < 4000 && sim.state.phase !== 'done'; i++) {
    if (!dropped) {
      const d = sim.state.packets.find(p => p.data && p.seq === 1001 && !p.dropped);
      if (d) dropped = sim.dropPacket(d.id);
    }
    sim.step(0.05);
  }
  assert.ok(dropped);
  const s = sim.state;
  assert.equal(s.phase, 'done');
  assert.equal(s.server.text, 'abcdefghijklmnopqrstuvwx');
  assert.ok(s.stats.timeouts >= 1, 'the lost SYN is resent on a timeout');
  assert.equal(s.stats.fastRetransmits, 1, 'three duplicate ACKs trigger fast retransmit');
  assert.ok(s.log.some(l => /arrived early/.test(l.text)), 'the receiver buffers out-of-order data');
});

test('reordered packets are put back in order', () => {
  const sim = P.createSim({ message: 'ORDERMATTERS', mss: 3, window: 4, seed: 2 });
  sim.start();
  let held = false;
  for (let i = 0; i < 4000 && sim.state.phase !== 'done'; i++) {
    if (!held) {
      const d = sim.state.packets.find(p => p.data && p.seq === 1001 && p.next);
      if (d) held = sim.delayPacket(d.id, 2);
    }
    sim.step(0.05);
  }
  assert.ok(held);
  assert.equal(sim.state.phase, 'done');
  assert.equal(sim.state.server.text, 'ORDERMATTERS');
});

test('random loss and busy routers never corrupt the message', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const msg = 'The quick brown fox jumps over the lazy dog';
    const sim = P.createSim({ message: msg, mss: 5, window: 4, loss: 0.08, jitter: 1, seed });
    const s = sim.runUntilDone(5000);
    assert.equal(s.phase, 'done', `seed ${seed} finished`);
    assert.equal(s.server.text, msg, `seed ${seed} delivered the whole message in order`);
    sim.step(30);   // stragglers (late duplicates) arrive after the close and change nothing
    assert.equal(s.server.text, msg);
    assert.equal(s.packets.filter(p => !p.dropped).length, 0, `seed ${seed} left nothing in flight`);
  }
});

test('cutting a link mid-transfer reroutes packets already in flight', () => {
  const sim = P.createSim({ message: 'reroute me please', mss: 4, seed: 5 });
  sim.start();
  sim.step(1.5);
  sim.setLink('north', 'exchange', true);
  const s = sim.runUntilDone(600);
  assert.equal(s.phase, 'done');
  assert.equal(s.server.text, 'reroute me please');
  assert.deepEqual(sim.currentPath(), ['laptop', 'home', 'isp', 'south', 'exchange', 'dc', 'server']);
});

test('the same seed replays exactly', () => {
  const run = () => P.createSim({ message: 'same again', loss: 0.15, jitter: 0.8, seed: 11 }).runUntilDone(2000).log.map(l => l.t.toFixed(2) + l.text);
  assert.deepEqual(run(), run());
});

test('ports name the program a packet is for', () => {
  assert.equal(P.serviceForPort(443).name, 'HTTPS');
  assert.equal(P.serviceForPort('53').name, 'DNS');
  assert.equal(P.serviceForPort(51734).range, 'ephemeral');
  assert.equal(P.serviceForPort(8080).range, 'registered');
  assert.equal(P.serviceForPort(70000).valid, false);
});

test('DNS walks resolver → root → TLD → authoritative, then answers from cache', () => {
  const r = P.createResolver();
  const a = r.lookup('WWW.Example.com', 0);
  assert.equal(a.ok, true);
  assert.equal(a.ip, '192.0.2.10');
  assert.deepEqual(a.steps.map(s => s.from + '>' + s.to), [
    'you>resolver', 'resolver>root', 'root>resolver', 'resolver>tld', 'tld>resolver', 'resolver>auth', 'auth>resolver', 'resolver>you'
  ]);
  const again = r.lookup('www.example.com', 60);
  assert.equal(again.cached, true);
  assert.equal(again.steps.length, 2);
  assert.equal(again.ttl, 3600 - 60);
  // The .com servers are remembered, so a new .com name skips the root.
  const shop = r.lookup('shop.example.com', 90);
  assert.equal(shop.ip, '192.0.2.44');
  assert.ok(!shop.steps.some(s => s.to === 'root'));
  // After the TTL runs out, the resolver must ask again.
  assert.equal(r.lookup('www.example.com', 4000).cached, false);
});

test('DNS failures say which server knew there was no such name', () => {
  const r = P.createResolver();
  const typo = r.lookup('www.exampel.com');
  assert.equal(typo.nx, true);
  assert.equal(typo.steps.find(s => s.kind === 'nxdomain').from, 'tld');
  const noHost = r.lookup('ftp.example.com');
  assert.equal(noHost.steps.find(s => s.kind === 'nxdomain').from, 'auth');
  const noTld = r.lookup('robots.zzz');
  assert.equal(noTld.steps.find(s => s.kind === 'nxdomain').from, 'root');
  assert.equal(r.lookup('not a name!').ok, false);
  assert.equal(P.normalizeName('https://www.example.com/page?x=1'), 'www.example.com');
  for (const name of P.knownNames()) assert.equal(r.lookup(name).ok, true, name);
});

test('the lesson page loads the core, sim-kit and its own script', () => {
  const html = fs.readFileSync(new URL('../lessons/web-design/internet-protocols.html', import.meta.url), 'utf8');
  for (const src of ['sim-kit.js', 'lessons/internet-protocols-core.js', 'lessons/internet-protocols.js', 'photo-lightbox.js', 'video-embed.js']) {
    assert.ok(html.includes(src), src);
  }
  assert.ok(!/<iframe/i.test(html), 'videos go through data-video');
});
