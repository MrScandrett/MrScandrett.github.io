/* ═════════════════════════════════════════════════════════════
   AdventureEngine: the finished game used by the Adventure Lab.
   Self-contained on purpose: "Download as a game file" serialises this
   function with toString(), so it must not reach for anything outside itself.
   AdventureEngine(null, cfg, { lenient: true }) returns the same rules with
   no screen, which is what the map checker searches.
   ═════════════════════════════════════════════════════════════ */
function AdventureEngine(root, cfg, opts) {
  if (root && root._adv) root._adv.destroy();
  var C = JSON.parse(JSON.stringify(cfg == null ? {} : cfg));
  var lenient = !!(opts && opts.lenient);

  // ---- the words every story understands ----
  var BUILTIN = ['go', 'look', 'examine', 'take', 'drop', 'inventory', 'help', 'wait'];
  var ARTICLES = ['the', 'a', 'an', 'some'];
  var LEADING = ['to', 'at', 'with', 'on', 'in', 'into', 'onto'];
  var SPLIT = ['with', 'on', 'in', 'into', 'onto', 'to', 'at', 'using', 'inside', 'from'];
  var DIRS = { n: 'north', s: 'south', e: 'east', w: 'west', u: 'up', d: 'down', ne: 'northeast', nw: 'northwest', se: 'southeast', sw: 'southwest' };
  var DIR_WORDS = ['north', 'south', 'east', 'west', 'up', 'down', 'northeast', 'northwest', 'southeast', 'southwest', 'in', 'out'];
  var SYN = {
    get: 'take', grab: 'take', carry: 'take', pick: 'take', 'pick up': 'take',
    x: 'examine', inspect: 'examine', check: 'examine', read: 'examine', search: 'examine', 'look at': 'examine', 'look in': 'examine',
    l: 'look', 'look around': 'look', i: 'inventory', inv: 'inventory',
    walk: 'go', run: 'go', move: 'go', head: 'go', climb: 'go', 'go to': 'go',
    'put down': 'drop', discard: 'drop', h: 'help', z: 'wait', speak: 'talk', chat: 'talk', 'talk to': 'talk'
  };

  function lower(s) { return String(s == null ? '' : s).toLowerCase(); }
  function words(s) { return lower(s).replace(/[^a-z0-9' -]+/g, ' ').split(/\s+/).filter(function (w) { return w && ARTICLES.indexOf(w) < 0; }); }
  function norm(s) { return words(s).join(' '); }
  function list(v) { return v == null ? [] : Array.isArray(v) ? v : [v]; }
  function str(v) { return typeof v === 'string' && v.trim() !== ''; }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

  // ---- validate, with messages a student can act on ----
  function lint() {
    var P = [];
    if (!isObj(C)) return ['The config must be one { } object.'];
    if (!str(C.title)) P.push('"title" must be a phrase in quotes.');
    if (!isObj(C.rooms) || !Object.keys(C.rooms).length) { P.push('"rooms" must be an object with at least one room inside { }.'); return P; }
    var R = C.rooms, I = isObj(C.items) ? C.items : {};
    if (C.items != null && !isObj(C.items)) P.push('"items" must be an object { } of items, keyed by id.');
    if (!R[C.start]) P.push('"start" is "' + C.start + '", but there is no room with that id. Pick one of: ' + Object.keys(R).join(', ') + '.');
    var A = C.actions == null ? [] : C.actions;
    if (!Array.isArray(A)) { P.push('"actions" must be a list [ ].'); A = []; }
    var settable = {};
    A.forEach(function (a) { if (isObj(a)) list(a.set).forEach(function (f) { settable[f] = true; }); });
    function checkNeeds(needs, where) {
      list(needs).forEach(function (n) {
        if (!str(n)) { P.push(where + ': every need must be a word in quotes.'); return; }
        var k = n.charAt(0) === '!' ? n.slice(1) : n;
        if (!I[k] && !settable[k]) P.push(where + ' needs "' + k + '", but no item has that id and no action sets that flag.');
      });
    }
    var placedIn = {};
    Object.keys(R).forEach(function (id) {
      var r = R[id], w = 'Room "' + id + '"';
      if (!isObj(r)) { P.push(w + ' must be an object { }.'); return; }
      if (!str(r.name)) P.push(w + ' needs a "name".');
      if (!str(r.text)) P.push(w + ' needs a "text" description.');
      if (r.exits != null && !isObj(r.exits)) P.push(w + ': "exits" must be an object like { "north": "hall" }.');
      else Object.keys(r.exits || {}).forEach(function (dir) {
        var x = r.exits[dir], to = typeof x === 'string' ? x : isObj(x) ? x.to : null;
        if (!str(to)) P.push(w + ' exit ' + dir + ' needs a room id, or { "to": "room id" }.');
        else if (!R[to]) P.push(w + ' exit ' + dir + ' points to "' + to + '", which doesn\'t exist.');
        if (isObj(x)) checkNeeds(x.needs, w + ' exit ' + dir);
      });
      if (r.items != null && !Array.isArray(r.items)) P.push(w + ': "items" must be a list [ ].');
      else (r.items || []).forEach(function (it) {
        if (!isObj(I[it])) P.push(w + ' lists item "' + it + '", but there is no item with that id in "items".');
        else if (placedIn[it] && !I[it].fixed) P.push('Item "' + it + '" is in two rooms ("' + placedIn[it] + '" and "' + id + '"). Only "fixed" scenery can be in more than one room.');
        else placedIn[it] = placedIn[it] || id;
      });
      if (r.dark != null) checkNeeds(r.dark, w + ' "dark"');
      list(r.extra).forEach(function (e, n) {
        if (!isObj(e) || !str(e.text)) P.push(w + ' extra ' + (n + 1) + ' needs a "text".');
        else checkNeeds(e.if, w + ' extra ' + (n + 1));
      });
      if (r.sounds != null && !Array.isArray(r.sounds)) P.push(w + ': "sounds" must be a list of sentences.');
    });
    Object.keys(I).forEach(function (id) {
      var it = I[id];
      if (!isObj(it) || !str(it.name)) P.push('Item "' + id + '" needs a "name".');
      else if (it.words != null && !Array.isArray(it.words)) P.push('Item "' + id + '": "words" must be a list like ["key", "brass key"].');
    });
    A.forEach(function (a, n) {
      var w = 'Action ' + (n + 1);
      if (!isObj(a)) { P.push(w + ' must be an object { }.'); return; }
      if (list(a.verb).length && list(a.verb).every(str)) w += ' ("' + list(a.verb)[0] + (a.noun != null ? ' ' + list(a.noun)[0] : '') + '")';
      else P.push(w + ' needs a "verb".');
      if (!str(a.text)) P.push(w + ' needs a "text" to show when it works.');
      if (a.room != null && !R[a.room]) P.push(w + ': "room" is "' + a.room + '", which doesn\'t exist.');
      if (a.goto != null && !R[a.goto]) P.push(w + ': "goto" is "' + a.goto + '", which doesn\'t exist.');
      ['give', 'place', 'remove'].forEach(function (k) {
        list(a[k]).forEach(function (it) { if (!isObj(I[it])) P.push(w + ': "' + k + '" names item "' + it + '", which isn\'t in "items".'); });
      });
      checkNeeds(a.needs, w);
    });
    function checkEnd(e, w) {
      if (!isObj(e)) { P.push(w + ' must be an object like { "room": "outside" }.'); return; }
      if (e.room == null && !list(e.needs).length) P.push(w + ' needs a "room", some "needs", or both.');
      if (e.room != null && !R[e.room]) P.push(w + ': room "' + e.room + '" doesn\'t exist.');
      checkNeeds(e.needs, w);
    }
    if (C.win == null) P.push('"win" is missing. Say what winning means, for example "win": { "room": "outside" }.');
    else checkEnd(C.win, '"win"');
    list(C.lose).forEach(function (e, n) { checkEnd(e, 'Lose ending ' + (n + 1)); });
    if (C.seed != null && typeof C.seed !== 'number') P.push('"seed" must be a number.');
    if (C.synonyms != null && !isObj(C.synonyms)) P.push('"synonyms" must be an object like { "grab": "take" }.');
    return P;
  }

  var problems = lint();
  if (problems.length && !lenient) throw new Error(problems[0] + (problems.length > 1 ? ' (Then ' + (problems.length - 1) + ' more to fix.)' : ''));
  var R = isObj(C.rooms) ? C.rooms : {};
  Object.keys(R).forEach(function (k) { if (!isObj(R[k])) delete R[k]; });
  if (!R[C.start]) return { problems: problems, fatal: true };
  var ITEMS = isObj(C.items) ? C.items : {};
  Object.keys(ITEMS).forEach(function (k) { if (!isObj(ITEMS[k])) delete ITEMS[k]; else if (!str(ITEMS[k].name)) ITEMS[k].name = k; });
  if (isObj(C.synonyms)) Object.keys(C.synonyms).forEach(function (k) { SYN[norm(k)] = norm(C.synonyms[k]); });
  function canon(v) { for (var hop = 0; hop < 4 && SYN[v] && SYN[v] !== v; hop++) v = SYN[v]; return v; }   // open → search → examine
  var ACTS = (Array.isArray(C.actions) ? C.actions : []).filter(function (a) { return isObj(a) && list(a.verb).length; });
  var ACT_VERBS = {};
  ACTS.forEach(function (a) {
    a._verbs = list(a.verb).map(function (v) { return canon(norm(v)); });
    a._verbs.forEach(function (v) { ACT_VERBS[v] = true; });
  });
  var WIN = isObj(C.win) ? C.win : null, LOSE = list(C.lose).filter(isObj);

  // ---- tiny seeded random, so a playthrough can be replayed ----
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var rng = !root ? null : (typeof C.seed === 'number' ? mulberry(C.seed) : Math.random);

  // ---- the world model ----
  function nameOf(id) { return ITEMS[id] ? ITEMS[id].name : id; }
  function matches(id, noun) {
    var it = ITEMS[id];
    if (!it || !noun) return false;
    var names = [norm(it.name), norm(id)].concat(list(it.words).map(norm));
    if (names.indexOf(noun) >= 0) return true;
    return noun.indexOf(' ') < 0 && names.some(function (n) { return n.split(' ').pop() === noun; });   // "key" finds "brass key"
  }
  function find(ids, noun) { for (var i = 0; i < ids.length; i++) if (matches(ids[i], noun)) return ids[i]; return null; }
  function exitsOf(rid) {
    var r = R[rid], o = {};
    if (!r || !isObj(r.exits)) return o;
    Object.keys(r.exits).forEach(function (d) {
      var x = r.exits[d], to = typeof x === 'string' ? x : isObj(x) ? x.to : null;
      if (typeof to === 'string') o[norm(d)] = { to: to, needs: isObj(x) ? x.needs : null, locked: isObj(x) ? x.locked : null };
    });
    return o;
  }
  function initial() {
    var where = {};
    Object.keys(R).forEach(function (id) { where[id] = (Array.isArray(R[id].items) ? R[id].items : []).filter(function (it) { return ITEMS[it]; }); });
    return { room: C.start, inv: [], flags: {}, where: where, done: {}, turns: 0, over: null, end: '' };
  }
  function clone(S) { return JSON.parse(JSON.stringify(S)); }
  function key(S) {
    return S.room + '|' + S.inv.slice().sort().join(',') + '|' + Object.keys(S.flags).sort().join(',') + '|' + Object.keys(S.done).sort().join(',') + '|' +
      Object.keys(S.where).map(function (r) { return S.where[r].slice().sort().join(','); }).join(';') + '|' + (S.over || '');
  }
  function has(S, need) {
    var not = need.charAt(0) === '!', k = not ? need.slice(1) : need;
    var yes = S.inv.indexOf(k) >= 0 || S.flags[k] === true;
    return not ? !yes : yes;
  }
  function met(S, needs) { return list(needs).every(function (n) { return str(n) && has(S, n); }); }
  function missingItem(S, needs) {
    var l = list(needs);
    for (var i = 0; i < l.length; i++) if (str(l[i]) && ITEMS[l[i]] && S.inv.indexOf(l[i]) < 0) return l[i];
    return null;
  }
  function lit(S, rid) { var r = R[rid]; return !r || r.dark == null || met(S, r.dark); }
  function visible(S) { return (lit(S, S.room) ? S.where[S.room] : []).concat(S.inv); }
  function removeEverywhere(S, it) {
    S.inv = S.inv.filter(function (x) { return x !== it; });
    Object.keys(S.where).forEach(function (r) { S.where[r] = S.where[r].filter(function (x) { return x !== it; }); });
  }

  function describe(S, out, ambient) {
    var r = R[S.room], ex = Object.keys(exitsOf(S.room));
    out.push({ c: 'room', t: r.name });
    if (!lit(S, S.room)) out.push({ t: r.darkText || 'It is pitch dark. You can\'t see a thing, but you could feel your way back out.' });
    else {
      out.push({ t: r.text });
      list(r.extra).forEach(function (e) { if (isObj(e) && str(e.text) && met(S, e.if)) out.push({ t: e.text }); });
      var loose = S.where[S.room].filter(function (it) { return !ITEMS[it].fixed; });
      if (loose.length) out.push({ t: 'You see: ' + loose.map(nameOf).join(', ') + '.' });
    }
    out.push({ c: 'dim', t: 'Exits: ' + (ex.length ? ex.join(', ') : 'none') + '.' });
    if (ambient && rng && Array.isArray(r.sounds) && r.sounds.length && rng() < 0.4) out.push({ c: 'dim', t: String(r.sounds[Math.floor(rng() * r.sounds.length)]) });
  }

  // ---- the parser: words in, { verb, noun, noun2 } out ----
  function parse(S, line) {
    var w = words(line);
    if (!w.length) return { verb: '', noun: '', noun2: '' };
    var verb, rest, two = w.length > 1 ? w[0] + ' ' + w[1] : '';
    if (two && (SYN[two] || ACT_VERBS[two])) { verb = canon(two); rest = w.slice(2); }
    else { verb = canon(w[0]); rest = w.slice(1); }
    var ex = exitsOf(S.room), d = DIRS[verb] || verb;
    if (verb !== 'go' && !rest.length && !ACT_VERBS[verb] && BUILTIN.indexOf(verb) < 0 && (ex[d] || DIR_WORDS.indexOf(d) >= 0)) return { verb: 'go', noun: d, noun2: '' };
    if (verb === 'go') {
      var dir = rest.join(' ');
      if (rest.length > 1 && LEADING.indexOf(rest[0]) >= 0 && !ex[dir]) dir = rest.slice(1).join(' ');
      return { verb: 'go', noun: DIRS[dir] || dir, noun2: '' };
    }
    while (rest.length > 1 && LEADING.indexOf(rest[0]) >= 0) rest.shift();   // "talk to paul" → paul
    var whole = rest.join(' ');
    if (Object.keys(ITEMS).some(function (id) { return matches(id, whole); })) return { verb: verb, noun: whole, noun2: '' };
    var cut = -1;
    for (var i = 1; i < rest.length; i++) if (SPLIT.indexOf(rest[i]) >= 0) { cut = i; break; }
    return { verb: verb, noun: (cut < 0 ? rest : rest.slice(0, cut)).join(' '), noun2: cut < 0 ? '' : rest.slice(cut + 1).join(' ') };
  }

  // ---- one command: a new state and what to say about it ----
  function exec(S0, line) {
    var S = clone(S0), out = [];
    if (S.over) return { S: S, out: [{ c: 'err', t: 'The story is over. Press Play again.' }] };
    var cmd = parse(S, line);
    if (!cmd.verb) return { S: S, out: [{ c: 'err', t: 'Type a command, like look or go north.' }] };
    S.turns++;
    if (!runAction(S, cmd, out)) builtin(S, cmd, out);
    checkEnd(S, out);
    return { S: S, out: out };
  }
  function nounOk(spec, noun, vis) {
    if (spec == null) return true;
    if (!noun) return false;
    return list(spec).some(function (n) {
      if (ITEMS[n]) return vis.indexOf(n) >= 0 && matches(n, noun);
      return norm(n) === noun;
    });
  }
  function runAction(S, cmd, out) {
    var vis = visible(S), cands = [];
    ACTS.forEach(function (a, i) {
      if (a._verbs.indexOf(cmd.verb) < 0) return;
      if (a.room != null && a.room !== S.room) return;
      if (!nounOk(a.noun, cmd.noun, vis)) return;
      if (a.with != null && !nounOk(a.with, cmd.noun2, vis)) return;
      cands.push(i);
    });
    if (!cands.length) return false;
    var open = cands.filter(function (i) { return !S.done[i]; });
    if (!open.length) {   // every match was a one-time action that already happened
      if (BUILTIN.indexOf(cmd.verb) >= 0) return false;
      out.push({ t: ACTS[cands[0]].done || 'You\'ve already done that.' });
      return true;
    }
    var ready = open.filter(function (i) { return met(S, ACTS[i].needs); });
    if (ready.length) { apply(S, ACTS[ready[0]], ready[0], out); return true; }
    var a = ACTS[open[0]], miss = missingItem(S, a.needs);
    out.push({ t: miss ? 'You need to be holding the ' + nameOf(miss) + ' first.' : (a.fail || 'Nothing happens.') });
    return true;
  }
  function apply(S, a, i, out) {
    list(a.remove).forEach(function (it) { removeEverywhere(S, it); });
    list(a.give).forEach(function (it) { if (ITEMS[it]) { removeEverywhere(S, it); S.inv.push(it); } });
    list(a.place).forEach(function (it) { if (ITEMS[it] && S.where[S.room].indexOf(it) < 0 && S.inv.indexOf(it) < 0) S.where[S.room].push(it); });
    list(a.set).forEach(function (f) { if (str(f)) S.flags[f] = true; });
    list(a.clear).forEach(function (f) { delete S.flags[f]; });
    if (a.once) S.done[i] = true;
    out.push({ t: String(a.text) });
    if (str(a.goto) && R[a.goto]) { S.room = a.goto; describe(S, out, true); }
  }
  function builtin(S, cmd, out) {
    var noun = cmd.noun, here = S.where[S.room], ex = exitsOf(S.room), id;
    function say(t, c) { out.push({ t: t, c: c }); }
    switch (cmd.verb) {
      case 'go':
        if (!noun) return say('Go where? Exits: ' + Object.keys(ex).join(', ') + '.');
        var x = ex[noun];
        if (!x) return say('You can\'t go ' + noun + ' from here. Exits: ' + (Object.keys(ex).join(', ') || 'none') + '.');
        if (!R[x.to]) return say('That way leads nowhere: the map says "' + x.to + '", which isn\'t a room.', 'err');
        if (!met(S, x.needs)) return say(x.locked || 'That way is blocked.');
        S.room = x.to;
        return describe(S, out, true);
      case 'look':
        if (!noun) return describe(S, out, true);
      // falls through: "look lamp" means "examine lamp"
      case 'examine':
        if (!noun) return say('Examine what?');
        id = find(visible(S), noun);
        if (id) return say(ITEMS[id].text || 'You see nothing special about the ' + nameOf(id) + '.');
        if (!lit(S, S.room)) return say('It is too dark to see.');
        if (lower(R[S.room].text).indexOf(noun) >= 0) return say('You see nothing special about the ' + noun + '.');
        return say('You don\'t see any "' + noun + '" here.');
      case 'take':
        if (!noun) return say('Take what?');
        id = find(here, noun);
        if (id && !lit(S, S.room)) {   // in the dark you can only find the thing that would light it
          var T = clone(S); removeEverywhere(T, id); T.inv.push(id);
          if (!lit(T, S.room)) id = null;
        }
        if (!id) return say(find(S.inv, noun) ? 'You already have it.' : !lit(S, S.room) ? 'It is too dark to find anything.' : 'You don\'t see any "' + noun + '" here.');
        if (ITEMS[id].fixed) return say(ITEMS[id].fixedText || 'You can\'t carry the ' + nameOf(id) + '.');
        removeEverywhere(S, id); S.inv.push(id);
        return say('Taken: ' + nameOf(id) + '.');
      case 'drop':
        if (!noun) return say('Drop what?');
        id = find(S.inv, noun);
        if (!id) return say('You aren\'t carrying that.');
        removeEverywhere(S, id); here.push(id);
        return say('Dropped: ' + nameOf(id) + '.');
      case 'inventory':
        return say(S.inv.length ? 'You are carrying: ' + S.inv.map(nameOf).join(', ') + '.' : 'You are empty-handed.');
      case 'help':
        var extra = Object.keys(ACT_VERBS).filter(function (v) { return BUILTIN.indexOf(v) < 0; });
        say('Type what you want to do, like "take key" or "go north". Words every story knows: look (l), go (n, s, e, w, up, down), examine (x), take (get), drop, inventory (i), wait.' +
          (extra.length ? ' This story also knows: ' + extra.join(', ') + '.' : ''));
        return say('Exits here: ' + (Object.keys(ex).join(', ') || 'none') + '.', 'dim');
      case 'wait':
        return say('Time passes.');
      default:
        if (ACT_VERBS[cmd.verb]) {
          if (!noun) return say(cmd.verb.charAt(0).toUpperCase() + cmd.verb.slice(1) + ' what?');
          var named = find(visible(S), noun) || ACTS.some(function (a) { return list(a.noun).concat(list(a.with)).some(function (n) { return !ITEMS[n] && norm(n) === noun; }); });
          return say(named ? 'That doesn\'t work here.' : 'You don\'t see any "' + noun + '" here.');
        }
        return say('I don\'t know the word "' + cmd.verb + '". Type help to see the words I know.', 'err');
    }
  }
  function checkEnd(S, out) {
    function hit(e) { return (e.room == null || e.room === S.room) && met(S, e.needs); }
    if (WIN && hit(WIN)) { S.over = 'win'; S.end = WIN.text || 'You win!'; out.push({ c: 'win', t: S.end }); return; }
    for (var i = 0; i < LOSE.length; i++) if (hit(LOSE[i])) { S.over = 'lose'; S.end = LOSE[i].text || 'The end.'; out.push({ c: 'lose', t: S.end }); return; }
  }
  // every command worth trying from here (the map checker's edges)
  function options(S, forPlayer) {
    var o = [], vis = visible(S);
    Object.keys(exitsOf(S.room)).forEach(function (d) { o.push('go ' + d); });
    S.where[S.room].forEach(function (it) {
      if (forPlayer && !lit(S, S.room)) return;
      if (!ITEMS[it].fixed) o.push('take ' + norm(ITEMS[it].name));
      else if (forPlayer) o.push('examine ' + norm(ITEMS[it].name));
    });
    function pick(spec) {
      if (spec == null) return '';
      var l = list(spec);
      for (var i = 0; i < l.length; i++) {
        if (!ITEMS[l[i]]) return norm(l[i]);
        if (vis.indexOf(l[i]) >= 0) return norm(ITEMS[l[i]].name);
      }
      return null;
    }
    ACTS.forEach(function (a, i) {
      if (forPlayer && S.done[i]) return;
      if (a.room != null && a.room !== S.room) return;
      var n = pick(a.noun), w = pick(a.with);
      if (n === null || w === null) return;
      var verb = forPlayer ? list(a.verb)[0] : a._verbs[0];
      o.push(verb + (n ? ' ' + n : '') + (w ? ' with ' + w : ''));
    });
    return o;
  }

  if (!root) return { problems: problems, fatal: false, rooms: R, items: ITEMS, actions: ACTS, start: C.start, exitsOf: exitsOf, initial: initial, exec: exec, options: options, key: key, parse: function (line, S) { return parse(S || initial(), line); } };

  // ---- styles (injected once, scoped with .adv-) ----
  if (!document.getElementById('adv-style')) {
    var st = document.createElement('style'); st.id = 'adv-style';
    st.textContent = [
      '.adv{position:relative;background:#0d1410;color:#e4f5e8;border:2px solid #166534;border-radius:14px;padding:.8rem;font:14px/1.5 system-ui,sans-serif;box-sizing:border-box}',
      '.adv *{box-sizing:border-box}',
      '.adv h3{margin:0;font-size:1.05rem;color:#86efac;font-family:ui-monospace,monospace}.adv-top{display:flex;justify-content:space-between;gap:.5rem;flex-wrap:wrap;align-items:baseline}',
      '.adv-chips{display:flex;flex-wrap:wrap;gap:.35rem;margin:.5rem 0}.adv-chip{background:#132019;border:1px solid #2f5d3f;border-radius:8px;padding:.1rem .5rem;font-weight:600;font-size:.78rem;color:#d1fae5}',
      '.adv-log{background:#050a07;border:1px solid #1f3a2a;border-radius:10px;padding:.6rem .75rem;height:20rem;overflow:auto;font-family:"JetBrains Mono",ui-monospace,monospace;font-size:.8rem;line-height:1.55}',
      '.adv-log p{margin:0 0 .35rem;white-space:pre-wrap;overflow-wrap:anywhere;color:#e4f5e8}',
      '.adv-log .adv-room{color:#fde68a;font-weight:700;margin-top:.7rem}.adv-log .adv-cmd{color:#7dd3fc;font-weight:700;margin-top:.7rem}',
      '.adv-log .adv-dim{color:#9fb8a7}.adv-log .adv-err{color:#fca5a5}.adv-log .adv-intro{color:#c4b5fd}.adv-log .adv-win{color:#86efac;font-weight:700}.adv-log .adv-lose{color:#fca5a5;font-weight:700}',
      '.adv-form{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;margin:.55rem 0 .45rem}.adv-form label{font-weight:700;font-size:.82rem;color:#bbf7d0;flex:0 0 100%}',
      '.adv-form input{flex:1 1 10rem;min-width:0;font:inherit;font-family:ui-monospace,monospace;font-size:.9rem;padding:.4rem .55rem;border:1.5px solid #2f5d3f;border-radius:8px;background:#050a07;color:#ecfdf5}',
      '.adv button{font:inherit;font-size:.8rem;font-weight:700;border:0;border-radius:8px;padding:.38rem .75rem;background:#22c55e;color:#052e16;cursor:pointer}',
      '.adv button.alt{background:transparent;color:#bbf7d0;border:1.5px solid #2f5d3f}.adv button:disabled,.adv input:disabled{opacity:.45;cursor:not-allowed}',
      '.adv button:focus-visible,.adv input:focus-visible,.adv-log:focus-visible{outline:3px solid #60a5fa;outline-offset:2px}',
      '.adv-hints{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center}.adv-hints span{font-size:.76rem;color:#9fb8a7}',
      '.adv-modal{position:absolute;inset:0;background:rgba(5,10,7,.86);border-radius:12px;display:flex;align-items:center;justify-content:center;padding:.8rem;z-index:5}',
      '.adv-box{background:#0d1410;border:2px solid #22c55e;border-radius:12px;padding:1rem;max-width:26rem;width:100%;max-height:100%;overflow:auto}.adv-box h4{margin:0 0 .35rem;font-size:1.1rem;color:#86efac}.adv-box p{margin:0 0 .7rem}.adv-box div{display:flex;flex-wrap:wrap;gap:.4rem}',
      '@media print{.adv,.adv-log,.adv-chip{background:#fff!important;color:#111!important;border-color:#999!important}.adv-log{height:auto!important;overflow:visible!important}.adv-log p,.adv h3{color:#111!important}.adv-form,.adv-hints,.adv-modal{display:none!important}}'
    ].join('');
    document.head.appendChild(st);
  }

  // ---- UI ----
  var S, el = {}, hist = [], hpos = 0, destroyed = false, uid = 'adv' + Math.floor(Math.random() * 1e6);
  function h(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function build() {
    root.replaceChildren();
    var box = h('div', 'adv'); root.appendChild(box); el.box = box;
    var top = h('div', 'adv-top'); top.appendChild(h('h3', null, C.title)); el.turns = h('span', 'adv-chip'); top.appendChild(el.turns); box.appendChild(top);
    el.chips = h('div', 'adv-chips'); box.appendChild(el.chips);
    el.log = h('div', 'adv-log'); el.log.setAttribute('role', 'log'); el.log.setAttribute('aria-live', 'polite'); el.log.setAttribute('aria-label', 'The story so far'); el.log.tabIndex = 0; box.appendChild(el.log);
    var form = h('form', 'adv-form'), lab = h('label', null, 'What do you do?');
    el.input = h('input'); el.input.id = uid + '-cmd'; el.input.type = 'text'; el.input.autocomplete = 'off'; el.input.spellcheck = false;
    el.input.setAttribute('autocapitalize', 'off'); el.input.placeholder = 'look, go north, take key…'; lab.htmlFor = el.input.id;
    el.enter = h('button', null, 'Enter ⏎'); el.enter.type = 'submit';
    form.appendChild(lab); form.appendChild(el.input); form.appendChild(el.enter); box.appendChild(form);
    var hints = h('div', 'adv-hints'); hints.appendChild(h('span', null, 'Stuck? Try:'));
    [['look', 'Look'], ['inventory', 'Inventory'], ['help', 'Help']].forEach(function (b) {
      var btn = h('button', 'alt', b[1]); btn.type = 'button'; btn.dataset.cmd = b[0];
      btn.addEventListener('click', function () { play(b[0]); }); hints.appendChild(btn);
    });
    var again = h('button', 'alt', '↺ Restart'); again.type = 'button'; again.addEventListener('click', newGame); hints.appendChild(again);
    box.appendChild(hints);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = el.input.value.trim(); if (!v) return;
      if (hist[hist.length - 1] !== v) hist.push(v);
      hpos = hist.length; el.input.value = ''; play(v);
    });
    el.input.addEventListener('keydown', function (e) {   // ↑ and ↓ walk through earlier commands
      if (e.key === 'ArrowUp' && hpos > 0) { hpos--; el.input.value = hist[hpos]; e.preventDefault(); }
      else if (e.key === 'ArrowDown' && hpos < hist.length) { hpos++; el.input.value = hist[hpos] || ''; e.preventDefault(); }
    });
  }
  function print(lines) {
    lines.forEach(function (l) { el.log.appendChild(h('p', l.c ? 'adv-' + l.c : null, l.t)); });
    while (el.log.childNodes.length > 400) el.log.removeChild(el.log.firstChild);
    el.log.scrollTop = el.log.scrollHeight;
  }
  function draw() {
    var dark = !lit(S, S.room);
    el.turns.textContent = '⏱ Turn ' + S.turns;
    el.chips.replaceChildren();
    el.chips.appendChild(h('span', 'adv-chip', '📍 ' + (dark ? 'Somewhere dark' : R[S.room].name)));
    el.chips.appendChild(h('span', 'adv-chip', '🎒 ' + (S.inv.length ? S.inv.map(nameOf).join(', ') : 'nothing')));
    el.input.disabled = el.enter.disabled = !!S.over;
  }
  function play(cmd) {
    if (destroyed) return;
    print([{ c: 'cmd', t: '> ' + cmd }]);
    var r = exec(S, cmd);
    S = r.S; print(r.out); draw();
    if (S.over && !el.box.querySelector('.adv-modal')) finish();
  }
  function finish() {
    var win = S.over === 'win', m = h('div', 'adv-modal'), bx = h('div', 'adv-box'), row = h('div');
    bx.setAttribute('role', 'dialog'); bx.setAttribute('aria-label', win ? 'You win' : 'The end');
    bx.appendChild(h('h4', null, win ? '🏆 You win!' : '📜 The end'));
    bx.appendChild(h('p', null, S.end));
    bx.appendChild(h('p', null, 'Finished in ' + S.turns + ' turns.'));
    var again = h('button', null, 'Play again'); again.addEventListener('click', newGame);
    var read = h('button', 'alt', 'Read the story'); read.addEventListener('click', function () { m.remove(); el.log.focus(); });
    row.appendChild(again); row.appendChild(read); bx.appendChild(row); m.appendChild(bx); el.box.appendChild(m);
    setTimeout(function () { if (!destroyed) again.focus(); }, 0);
  }
  function newGame() {
    var m = el.box.querySelector('.adv-modal'); if (m) m.remove();
    S = initial(); hpos = hist.length;
    el.log.replaceChildren();
    if (str(C.intro)) print([{ c: 'intro', t: C.intro }]);
    var out = []; describe(S, out, false); print(out); draw();
  }

  root._adv = { destroy: function () { destroyed = true; root.replaceChildren(); root._adv = null; }, state: function () { return S; }, run: play };
  build(); newGame();
}

/* ─────────────────────────────────────────────────────────────
   Presets. Each one is checked by the map checker below: every
   room reachable, every item collectable, no dead ends, and a win.
   ───────────────────────────────────────────────────────────── */
var ADV_PRESETS = {
  haunted: { label: '👻 Haunted School', config: {
    title: 'The Haunted School',
    intro: 'You ran back to school after dark to fetch your volcano project for tomorrow\'s science fair. Now the lights are off, the custodian has gone home, and something downstairs keeps going BOOM.',
    start: 'classroom',
    rooms: {
      classroom: { name: 'Room 12', text: 'Your science classroom. Chairs are stacked on the desks and the clock ticks loudly. The door leads south to the hallway.',
        exits: { south: 'hallway' }, items: ['project', 'flashlight'] },
      hallway: { name: 'Hallway', text: 'A long hallway lit only by a red EXIT sign. The science lab is east, the principal\'s office is west, the lobby is south, and stairs lead down to the basement. A cleaning cart is parked by the stairs.',
        exits: { north: 'classroom', east: 'lab', south: 'lobby', down: 'basement',
          west: { to: 'office', needs: 'keys', locked: 'The office door is locked. The sign says PRINCIPAL. Maybe the custodian has a key.' } },
        items: ['note', 'cart'],
        sounds: ['A locker door creaks open, then slowly closes.', 'The EXIT sign buzzes.', 'BOOM. Something downstairs.'] },
      lab: { name: 'Science Lab', text: 'Mr. Bones the skeleton grins from the corner. A drawer under the teacher\'s desk is labelled SPARE BATTERIES. The door is west.',
        exits: { west: 'hallway' }, items: ['batteries', 'skeleton'] },
      basement: { name: 'Boiler Room', text: 'The old boiler goes BOOM-clank every few seconds. So that\'s the ghost! The stairs lead up.',
        darkText: 'It is pitch dark down here, and something goes BOOM-clank. You won\'t find anything without a light. The stairs lead back up.',
        dark: ['flashlight', 'flashlight_on'],
        exits: { up: 'hallway' }, items: ['keys'],
        sounds: ['BOOM-clank.', 'The pipes hiss and tick.'] },
      office: { name: 'Principal\'s Office', text: 'It smells like coffee. On the wall is a big red button labelled DOOR RELEASE. The door is east.',
        exits: { east: 'hallway' }, items: ['button'] },
      lobby: { name: 'Front Lobby', text: 'Trophy cases glow faintly. The front doors lead south, outside. The hallway is north.',
        extra: [{ if: '!doors_open', text: 'A sign on the doors says: AFTER 6 PM, DOORS ARE RELEASED FROM THE MAIN OFFICE.' }],
        exits: { north: 'hallway', south: { to: 'outside', needs: 'doors_open', locked: 'The front doors are locked tight. The sign says they are released from the main office.' } } },
      outside: { name: 'Front Steps', text: 'Cool night air, streetlights, and your ride waiting at the curb. The lobby is back north.',
        extra: [{ if: '!project', text: 'Wait. Your volcano project is still inside!' }],
        exits: { north: 'lobby' } }
    },
    items: {
      project: { name: 'volcano project', words: ['project', 'volcano'], text: 'Your papier-mâché volcano. It took three weeks. You are not leaving without it.' },
      flashlight: { name: 'flashlight', words: ['torch', 'light'], text: 'Your teacher\'s heavy flashlight.' },
      note: { name: 'note', words: ['paper'], text: 'Taped to the cart: "Left my key ring on the hook by the boiler. Back Monday. — Mr. O, Custodian"' },
      cart: { name: 'cleaning cart', words: ['cart', 'mop', 'bucket'], fixed: true, fixedText: 'It squeaks too much to take anywhere.', text: 'A mop, a bucket, and a note taped to the handle.' },
      batteries: { name: 'batteries', words: ['battery', 'drawer'], text: 'Two fresh D batteries.' },
      skeleton: { name: 'Mr. Bones', words: ['skeleton', 'bones'], fixed: true, fixedText: 'Mr. Bones stays in the lab.', text: 'A plastic skeleton in a party hat. Not haunted. Probably.' },
      keys: { name: 'ring of keys', words: ['keys', 'key ring', 'key'], text: 'The custodian\'s keys. One is labelled OFFICE.' },
      button: { name: 'red button', words: ['button', 'door release', 'release'], fixed: true, fixedText: 'It is bolted to the wall.', text: 'DOOR RELEASE. It unlocks the front doors.' }
    },
    synonyms: { 'switch on': 'turn on', light: 'turn on' },
    actions: [
      { verb: ['put', 'insert', 'use'], noun: 'batteries', needs: ['batteries', 'flashlight'], remove: 'batteries', set: 'charged', once: true,
        text: 'You click the fresh batteries into the flashlight.' },
      { verb: ['turn on', 'use'], noun: 'flashlight', needs: ['flashlight', 'charged'], set: 'flashlight_on',
        text: 'A bright beam cuts through the dark.', fail: 'Click. Nothing. The batteries must be dead.' },
      { verb: ['press', 'push', 'use'], noun: 'button', set: 'doors_open', once: true, done: 'You already pressed it. The doors are open.',
        text: 'CLUNK! All through the school, the front doors unlock.' }
    ],
    win: { room: 'outside', needs: 'project', text: 'You climb into the car with your volcano project. Mystery solved: the ghost was the boiler all along.' }
  } },

  space: { label: '🛰️ Space Station', config: {
    title: 'Station Tern: No Signal',
    intro: 'A tiny meteoroid has knocked out Station Tern\'s antenna. Your crewmates are asleep after a long shift, so it\'s up to you, the newest cadet, to fix it and call Mission Control.',
    start: 'quarters',
    rooms: {
      quarters: { name: 'Crew Quarters', text: 'Sleeping bags are strapped to the walls and your crewmates are snoring. The hatch is east.',
        exits: { east: 'corridor' }, items: ['tablet'] },
      corridor: { name: 'Central Corridor', text: 'The corridor hums. Hatches lead west to quarters, south to the galley, north to the control room and east to the airlock. A ladder goes down to storage.',
        exits: { west: 'quarters', south: 'galley', east: 'airlock', down: 'storage',
          north: { to: 'control', needs: 'keycard', locked: 'The control room hatch is sealed. A card reader blinks red.' } },
        sounds: ['The air fans whirr.', 'A drink pouch drifts past.'] },
      galley: { name: 'Galley', text: 'Food packets are stuck to every surface with tape. The commander\'s coffee mug is clipped to the table. The corridor is north.',
        exits: { north: 'corridor' }, items: ['mug'] },
      storage: { name: 'Storage Bay', text: 'Lockers, coiled cables and spare parts. The ladder goes up.',
        exits: { up: 'corridor' }, items: ['suit', 'board'] },
      airlock: { name: 'Airlock', text: 'A small room with a round window full of stars. A big lever on the wall is labelled CYCLE. The outer hatch leads out; the corridor is west.',
        extra: [{ if: 'cycled', text: 'The air has been pumped out. The outer hatch light is green.' }],
        items: ['lever'],
        exits: { west: 'corridor', out: { to: 'hull', needs: ['suit_on', 'cycled'], locked: 'The outer hatch is locked until the airlock is cycled, and you need to be wearing a suit.' } } },
      hull: { name: 'Outside on the Hull', text: 'Earth turns slowly below you. The antenna dish is bent, and its circuit slot is scorched. The airlock is back in.',
        extra: [{ if: 'antenna_fixed', text: 'The antenna\'s light blinks green.' }],
        exits: { in: 'airlock' }, items: ['antenna'],
        sounds: ['You hear only your own breathing.'] },
      control: { name: 'Control Room', text: 'Screens glow in the dark. The radio is here. The corridor is south.',
        extra: [{ if: '!antenna_fixed', text: 'The radio screen says: NO SIGNAL. CHECK ANTENNA.' }],
        exits: { south: 'corridor' }, items: ['radio'] }
    },
    items: {
      tablet: { name: 'commander\'s tablet', words: ['tablet', 'log'], text: 'Commander\'s log: "Meteoroid hit the antenna. Spare circuit board is in storage. Note to self: stop leaving my keycard in my coffee mug."' },
      mug: { name: 'coffee mug', words: ['mug', 'cup', 'coffee'], fixed: true, fixedText: 'It is clipped to the table.', text: 'The commander\'s mug, with a lid.' },
      keycard: { name: 'keycard', words: ['card', 'key card'], text: 'COMMANDER: ALL ACCESS.' },
      suit: { name: 'spacesuit', words: ['suit', 'space suit'], text: 'A white spacesuit with your name on the arm.' },
      board: { name: 'circuit board', words: ['board', 'circuit', 'part'], text: 'A spare circuit board for the antenna.' },
      antenna: { name: 'antenna', words: ['dish', 'slot'], fixed: true, fixedText: 'It is bolted to the station.', text: 'The antenna dish. Its circuit slot is scorched.' },
      radio: { name: 'radio', words: ['screen', 'microphone'], fixed: true, fixedText: 'It is built into the console.', text: 'The station radio. It can reach Mission Control if the antenna works.' },
      lever: { name: 'lever', words: ['cycle'], fixed: true, text: 'CYCLE: pumps the air out so the outer hatch can open.' }
    },
    synonyms: { 'put on': 'wear', fix: 'repair', mend: 'repair', open: 'search' },
    actions: [
      { verb: ['search', 'shake'], noun: 'mug', place: 'keycard', once: true,
        text: 'You pop the lid. Floating in cold coffee: the commander\'s keycard!' },
      { verb: 'wear', noun: 'suit', needs: 'suit', set: 'suit_on', once: true, done: 'You are already wearing it.',
        text: 'You climb into the spacesuit and lock the helmet. Air hisses. Ready.' },
      { verb: ['pull', 'use'], noun: ['lever', 'airlock'], room: 'airlock', needs: 'suit_on', set: 'cycled', once: true,
        text: 'Pumps whine as the air is drawn out. The outer hatch light turns green.', fail: 'A warning flashes: SUIT NOT DETECTED. The lever is locked.' },
      { verb: ['repair', 'use', 'put', 'insert'], noun: ['antenna', 'board'], room: 'hull', needs: 'board', remove: 'board', set: 'antenna_fixed', once: true,
        text: 'You slot the new circuit board into the antenna. Its light blinks green.' },
      { verb: ['use', 'call'], noun: ['radio', 'home', 'mission control'], room: 'control', needs: 'antenna_fixed', set: 'called',
        text: 'You key the radio: "Station Tern to Mission Control..." A voice crackles back. They hear you!', fail: 'The radio hisses. NO SIGNAL. The antenna must still be broken.' }
    ],
    win: { needs: 'called', text: 'Mission Control talks you through the last checks. When your crewmates wake up, the station is back in touch with Earth, and they never even knew it was gone.' }
  } },

  paul: { label: '⛵ Paul\'s Voyage (Acts 27–28)', config: {
    title: 'Paul\'s Voyage',
    intro: 'Acts 27–28. You are one of Paul\'s companions: Acts tells this part of the story as "we". Paul is a prisoner on his way to Rome, guarded by a centurion named Julius (Acts 27:1). Soon after leaving Crete, a violent wind called the Northeaster caught the ship (27:13–15). Type help if you are stuck.',
    start: 'deck',
    rooms: {
      deck: { name: 'Main deck, in the storm', text: 'Rain and spray sweep the deck. The crew has hauled the lifeboat aboard, bound ropes under the hull, and let the wind drive the ship along (Acts 27:16–17). The hatch leads down to the hold; the stern is aft and the bow is fore. Paul is here.',
        extra: [
          { if: '!storm_days', text: 'Below, the crew is fighting to make the ship lighter.' },
          { if: ['storm_days', '!heard_paul'], text: 'For many days neither sun nor stars have appeared, and everyone has given up hope (27:20). Paul has stood up to speak.' },
          { if: ['heard_paul', '!anchored'], text: 'Night after night the wind drives you on. At the stern, sailors are listening hard to the sea.' },
          { if: ['anchored', '!lifeboat_gone'], text: 'At the bow, some sailors are busy with the lifeboat.' },
          { if: ['lifeboat_gone', '!ate'], text: 'Day is about to dawn. Paul keeps urging everyone to eat something (27:33–34).' },
          { if: 'ate', text: 'The ship is lighter now. Everyone waits for daylight.' }
        ],
        exits: { down: 'hold', aft: 'stern', fore: 'bow' }, items: ['paul'],
        sounds: ['A wave breaks over the rail.', 'The ropes groan under the hull.'] },
      hold: { name: 'Cargo hold', text: 'The hold of an Alexandrian ship bound for Italy (27:6). Water sloshes around your feet. The hatch leads up to the deck.',
        extra: [{ if: '!ate', text: 'Sacks of grain are piled in the dark.' }, { if: 'ate', text: 'The grain is gone: the men threw it into the sea to lighten the ship (27:38).' }],
        exits: { up: 'deck' }, items: ['sailors', 'grain'] },
      stern: { name: 'Stern', text: 'The back of the ship, where the rudders are. Sailors stand at the rail. The deck is fore.',
        exits: { fore: 'deck' }, items: ['sailors'] },
      bow: { name: 'Bow', text: 'The front of the ship rises and crashes into the waves. The lifeboat is tied here. The deck is aft.',
        extra: [{ if: 'lifeboat_gone', text: 'Only cut ropes hang where the lifeboat was (27:32).' }],
        exits: { aft: 'deck' }, items: ['sailors', 'lifeboat'] },
      sandbar: { name: 'On the sandbar', text: 'The ship has struck a sandbar. The bow is stuck fast and the stern is being broken up by the waves (Acts 27:41). The soldiers planned to kill the prisoners so none could swim away, but the centurion, wanting to spare Paul, stopped them. He ordered everyone who could swim to jump overboard first and get to land (27:42–43). Broken planks float all around. The shore lies ahead.',
        exits: { shore: { to: 'beach', needs: 'plank', locked: 'It is too far to swim in these waves. The centurion said the rest should follow on planks and pieces of the ship (27:44).' } },
        items: ['plank'] },
      beach: { name: 'A beach on Malta', text: 'Everyone has been brought safely to land (Acts 27:44). The island is called Malta. It is raining and cold, and the islanders show you extraordinary kindness: they light a fire and welcome you all (28:1–2). A path leads inland.',
        extra: [
          { if: '!viper', text: 'Paul is gathering a bundle of sticks for the fire.' },
          { if: 'supplied', text: 'After three months, an Alexandrian ship that spent the winter at the island is ready to sail. Its figurehead is the Twin Brothers (28:11).' }
        ],
        exits: { inland: 'estate', sail: { to: 'rome', needs: 'supplied', locked: 'No ship is ready to sail yet. You will stay on Malta for three months (28:11).' } },
        items: ['paul', 'fire', 'islanders'],
        sounds: ['Rain hisses on the fire.'] },
      estate: { name: 'The estate of Publius', text: 'Nearby is the estate of Publius, the chief official of the island. He welcomes you and looks after you for three days (Acts 28:7). The path leads back to the beach.',
        extra: [{ if: '!supplied', text: 'Publius\'s father is sick in bed with fever and dysentery (28:8).' }, { if: 'supplied', text: 'Publius\'s father is well again (28:8).' }],
        exits: { beach: 'beach' }, items: ['publius', 'father'] },
      rome: { name: 'Rome', text: 'You put in at Syracuse for three days, then Rhegium, then Puteoli, where believers invite you to stay a week. And so you come to Rome (Acts 28:12–14). Believers from Rome travel as far as the Forum of Appius and the Three Taverns to meet you, and when Paul sees them he thanks God and takes courage (28:15). In Rome, Paul is allowed to live by himself, with a soldier to guard him (28:16).',
        exits: {} }
    },
    items: {
      paul: { name: 'Paul', fixed: true, fixedText: 'Paul is a fellow traveller, not cargo.', text: 'Paul, an apostle, is a prisoner on his way to Rome with some other prisoners (Acts 27:1). Aristarchus, a Macedonian from Thessalonica, is with you too (27:2).' },
      sailors: { name: 'sailors', words: ['crew', 'men', 'sailor'], fixed: true, fixedText: 'The crew has work to do.', text: 'The crew of the grain ship, soaked and exhausted.' },
      grain: { name: 'sacks of grain', words: ['grain', 'sacks', 'sack', 'cargo'], fixed: true, fixedText: 'Each sack is far too heavy to lift.', text: 'Grain, the ship\'s cargo.' },
      lifeboat: { name: 'lifeboat', words: ['boat', 'skiff'], fixed: true, fixedText: 'It is tied down tight.', text: 'The small boat the crew barely managed to secure near the island of Cauda (Acts 27:16).' },
      plank: { name: 'plank', words: ['planks', 'board', 'wood'], text: 'A broken plank from the ship, big enough to hold on to (Acts 27:44).' },
      fire: { name: 'fire', words: ['sticks', 'bonfire'], fixed: true, fixedText: 'Better to stand near it.', text: 'A fire the islanders lit because of the rain and the cold (Acts 28:2).' },
      islanders: { name: 'islanders', words: ['people', 'locals'], fixed: true, fixedText: 'They are your hosts!', text: 'The people of Malta, who showed you extraordinary kindness (Acts 28:2).' },
      publius: { name: 'Publius', words: ['official'], fixed: true, fixedText: 'He is your host.', text: 'Publius, the chief official of the island (Acts 28:7).' },
      father: { name: 'Publius\'s father', words: ['father', 'sick man'], fixed: true, fixedText: 'He needs to rest.', text: 'Publius\'s father, who has been sick with fever and dysentery (Acts 28:8).' }
    },
    synonyms: { observe: 'watch', swim: 'go', jump: 'go' },
    actions: [
      { verb: ['watch', 'help', 'examine'], noun: 'sailors', room: 'hold', set: 'storm_days', once: true,
        text: 'You stay close to the crew as they work. The ship is tossed so violently that the next day the men begin to throw the cargo overboard, and on the third day they throw the ship\'s tackle overboard with their own hands. Then for many days neither sun nor stars appear, and everyone gives up hope of being saved (Acts 27:18–20).' },
      { verb: ['talk', 'listen'], noun: 'paul', room: 'deck', needs: 'storm_days', set: 'heard_paul', once: true,
        done: 'Paul\'s words stay with you: "Keep up your courage" (27:22).', fail: 'Paul is quiet. The storm has only just begun, and the crew needs every hand below.',
        text: 'Paul stands up among them: "Men, you should have followed my advice not to sail from Crete... But now I urge you to keep up your courage, because you will not experience any loss of life, but only of the ship. For just last night an angel of God, whose I am and whom I serve, stood beside me and said, \'Do not be afraid, Paul; you must stand before Caesar. And look, God has granted you the lives of all who sail with you.\' So take courage, men, for I believe God that it will happen just as He told me. However, we must run aground on some island." (Acts 27:21–26)' },
      { verb: ['watch', 'listen', 'examine'], noun: 'sailors', room: 'stern', needs: 'heard_paul', set: 'anchored', once: true,
        fail: 'The sailors are fighting the wind. Nothing has changed yet.',
        text: 'On the fourteenth night you are still being driven across the Adriatic Sea. About midnight the sailors sense they are near land. They take soundings: twenty fathoms, then fifteen. Afraid of running onto rocks, they drop four anchors from the stern and pray for daybreak (Acts 27:27–29).' },
      { verb: ['watch', 'examine'], noun: ['sailors', 'lifeboat'], room: 'bow', needs: 'anchored', set: 'lifeboat_gone', once: true,
        fail: 'The sailors are checking the ropes that hold the lifeboat.',
        text: 'Pretending to lower anchors from the bow, some sailors let the lifeboat down into the sea to escape. Paul says to the centurion and the soldiers, "Unless these men remain with the ship, you cannot be saved." So the soldiers cut the ropes and set the lifeboat adrift (Acts 27:30–32).' },
      { verb: 'eat', noun: ['food', 'bread', 'something'], room: 'deck', needs: 'lifeboat_gone', set: 'ate', once: true,
        fail: 'Nobody has eaten in a long time (27:21). It is hard to think about food in this storm.',
        text: 'Paul takes bread, gives thanks to God in front of them all, breaks it and begins to eat. Everyone is encouraged and eats too, and so do you. There are 276 people on board. When everyone has eaten enough, the men lighten the ship by throwing the grain into the sea (Acts 27:35–38).' },
      { verb: 'wait', room: 'deck', needs: 'ate', goto: 'sandbar', once: true, fail: 'Time passes. The storm goes on.',
        text: 'Daylight comes. Nobody recognizes the land, but there is a bay with a sandy beach. The crew cuts away the anchors, loosens the ropes on the rudders, raises the foresail and heads for the beach (Acts 27:39–40).' },
      { verb: ['watch', 'examine', 'help'], noun: ['paul', 'fire'], room: 'beach', set: 'viper', once: true,
        text: 'Paul gathers a bundle of sticks. As he lays them on the fire, a viper, driven out by the heat, fastens itself on his hand. The islanders say to one another, "Surely this man is a murderer." But Paul shakes the creature off into the fire and suffers no harm. They wait a long time for him to swell up or drop dead. When nothing happens, they change their minds and say he is a god (Acts 28:3–6).' },
      { verb: ['visit', 'talk', 'watch', 'help'], noun: ['father', 'publius', 'paul'], room: 'estate', needs: 'viper', set: 'supplied', once: true,
        fail: 'Everyone is still down at the fire on the beach (28:2–3).',
        text: 'Paul goes in to see Publius\'s father. He prays, places his hands on him, and heals him. After this, the rest of the sick on the island come and are cured. The islanders honour you in many ways, and when it is time to sail they supply what you need (Acts 28:8–10).' }
    ],
    win: { room: 'rome', text: 'Paul stays in Rome two full years in his own rented house, welcoming all who come to visit him. Boldly and freely he proclaims the kingdom of God and teaches about the Lord Jesus Christ (Acts 28:30–31). Everyone on the ship came through, just as Paul was told (27:24, 44).' }
  } }
};

/* ─────────────────────────────────────────────────────────────
   The map checker: breadth-first search, twice.
   1. Over rooms only (ignoring locks): which rooms are on the map at all?
   2. Over situations (room + items + flags): can the game be won, what is the
      shortest walkthrough, and is there anywhere the player gets stuck?
   ───────────────────────────────────────────────────────────── */
function checkAdventure(cfg, cap) {
  cap = cap || 20000;
  var m;
  try { m = AdventureEngine(null, cfg, { lenient: true }); } catch (e) { return { problems: ['The checker could not read this config: ' + e.message], fatal: true }; }
  var rep = { problems: m.problems.slice(), fatal: !!m.fatal };
  if (m.fatal) return rep;
  var R = m.rooms, ids = Object.keys(R);

  // 1. rooms by distance from the start, following every exit (and every "goto")
  var dist = {}, queue = [m.start];
  dist[m.start] = 0;
  function link(from) {
    var out = Object.keys(m.exitsOf(from)).map(function (d) { return m.exitsOf(from)[d].to; });
    m.actions.forEach(function (a) { if (typeof a.goto === 'string' && (a.room == null || a.room === from)) out.push(a.goto); });
    return out;
  }
  while (queue.length) {
    var here = queue.shift();
    link(here).forEach(function (to) { if (R[to] && dist[to] == null) { dist[to] = dist[here] + 1; queue.push(to); } });
  }
  rep.layers = [];
  ids.forEach(function (id) { if (dist[id] != null) (rep.layers[dist[id]] = rep.layers[dist[id]] || []).push(id); });
  rep.unreachable = ids.filter(function (id) { return dist[id] == null; });

  // 2. breadth-first search over situations
  var S0 = m.initial(), nodes = [S0], parent = [-1], via = [''], index = {}, preds = [[]], wins = [], q = 0;
  index[m.key(S0)] = 0;
  var visited = {}, held = {};
  rep.capped = false;
  while (q < nodes.length) {
    var i = q++, S = nodes[i];
    visited[S.room] = true;
    S.inv.forEach(function (it) { held[it] = true; });
    if (S.over) { if (S.over === 'win') wins.push(i); continue; }
    if (nodes.length > cap) { rep.capped = true; break; }
    m.options(S).forEach(function (cmd) {
      var next = m.exec(S, cmd).S, k = m.key(next), j = index[k];
      if (j == null) { j = nodes.length; index[k] = j; nodes.push(next); parent.push(i); via.push(cmd); preds.push([]); }
      if (j !== i) preds[j].push(i);
    });
  }
  rep.states = nodes.length;
  function pathTo(n) { var p = []; while (n > 0) { p.unshift(via[n]); n = parent[n]; } return p; }
  rep.lockedAway = ids.filter(function (id) { return dist[id] != null && !visited[id]; });
  var gives = {};
  m.actions.forEach(function (a) { [].concat(a.give || [], a.place || []).forEach(function (it) { gives[it] = true; }); });
  var placed = {};
  ids.forEach(function (id) { (Array.isArray(R[id].items) ? R[id].items : []).forEach(function (it) { placed[it] = placed[it] || id; }); });
  rep.neverTaken = Object.keys(m.items).filter(function (it) { return !m.items[it].fixed && !held[it]; }).map(function (it) {
    var why = !placed[it] && !gives[it] ? 'isn\'t in any room, and no action gives or places it'
      : placed[it] && dist[placed[it]] == null ? 'is in "' + placed[it] + '", which no exit leads to'
      : 'can\'t be reached: it is behind a lock, in the dark, or only appears after something that never happens';
    return { id: it, why: why };
  });
  rep.win = wins.length > 0;
  rep.path = rep.win ? pathTo(wins[0]) : null;
  // backwards from every win: which situations can still reach one?
  rep.deadEnds = 0; rep.deadPath = null;
  if (rep.win && !rep.capped) {
    var good = {}, back = wins.slice();
    wins.forEach(function (w) { good[w] = true; });
    while (back.length) { var n = back.shift(); preds[n].forEach(function (p) { if (!good[p]) { good[p] = true; back.push(p); } }); }
    for (var d = 0; d < nodes.length; d++) {
      if (!good[d] && !nodes[d].over) { rep.deadEnds++; if (!rep.deadPath) rep.deadPath = pathTo(d); }
    }
  }
  return rep;
}

// A deliberately broken world, for the "Check a broken example" button.
var ADV_BROKEN = {
  title: 'The Broken Lighthouse',
  start: 'dock',
  rooms: {
    dock: { name: 'Dock', text: 'Waves slap the dock. The lighthouse door is north.', exits: { north: 'base' }, items: ['rope'] },
    base: { name: 'Lighthouse Base', text: 'A spiral stair goes up. A door leads east to the kitchen.', exits: { south: 'dock', east: 'kichen', up: { to: 'lamp_room', needs: 'gold_key', locked: 'A gate blocks the stair. It has a gold lock.' } } },
    lamp_room: { name: 'Lamp Room', text: 'The great lamp, dark and cold.', exits: { down: 'base' } },
    cellar: { name: 'Cellar', text: 'Damp and forgotten. Nothing leads here.', exits: { up: 'base' }, items: ['gold_key'] }
  },
  items: {
    rope: { name: 'rope', text: 'A coil of rope.' },
    gold_key: { name: 'gold key', words: ['key'], text: 'A heavy gold key.' },
    lamp_oil: { name: 'lamp oil', words: ['oil'], text: 'A can of lamp oil.' }
  },
  actions: [
    { verb: 'light', noun: 'lamp', room: 'lamp_room', needs: 'lamp_oil', set: 'lamp_lit', text: 'The lamp blazes across the sea!' }
  ],
  win: { needs: 'lamp_lit', text: 'Ships are safe tonight.' }
};
