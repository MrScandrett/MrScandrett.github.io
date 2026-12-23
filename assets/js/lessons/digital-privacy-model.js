/* digital-privacy-model.js: the rules behind the six stations of the Digital Privacy lesson.
 *
 * Pure data and arithmetic, no DOM (digital-privacy.js draws it). Everything is fictional: one student, Juno,
 * and addresses under .example, which can never belong to a real site.
 * Tests: node --test tests/digital-privacy.test.mjs
 */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------------ 1. guessing a password */

  // Two attackers. The rates are stated on the page as assumptions, not measurements.
  var RATES = { login: 100 / 3600, stolen: 1e11 };   // guesses per second
  var WORD_LIST = 7776;                              // a standard dice-word list (6^5)

  // How many passwords a guesser who knows the recipe has to try, worst case.
  function space(recipe, size) {
    if (recipe === 'pattern') return 10000 * 2 * 100 * 10;   // word × Capital or not × year × final symbol
    if (recipe === 'known') return 1 * 2 * 100 * 10;         // the same, by someone who knows the pet's name
    if (recipe === 'words') return Math.pow(WORD_LIST, size);
    return Math.pow(64, size);
  }
  function averageSeconds(guesses, rate) { return guesses / 2 / rate; }

  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  function short(n) {
    var units = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];
    for (var i = 0; i < units.length; i++) {
      if (n >= units[i][0]) return Math.round(n / units[i][0]) + ' ' + units[i][1];
    }
    return String(Math.round(n));
  }
  function duration(seconds) {
    if (seconds < 1) return 'under a second';
    if (seconds < 60) return plural(Math.round(seconds), 'second');
    if (seconds < 3600) return plural(Math.round(seconds / 60), 'minute');
    if (seconds < 172800) return plural(Math.round(seconds / 3600), 'hour');
    var years = seconds / 31557600;
    if (years < 1) return plural(Math.round(seconds / 86400), 'day');
    if (years >= 13.8e9) return 'longer than the age of the universe';
    if (years < 1000) return plural(Math.round(years), 'year');
    return short(years) + ' years';
  }

  /* ------------------------------------------------------------------ 2. one leak, many accounts */

  var ACCOUNTS = ['game', 'email', 'school', 'music', 'social', 'shopping'];

  // What each account is after `source` leaks its password.
  //   leaked  its own password was in the leak      reused  the same or a guessable password opened it
  //   reset   opened by a reset link sent to the hijacked email
  //   held    the password is known but the second step kept the intruder out      safe
  function spread(strategy, emailSecondStep, source) {
    var out = {};
    ACCOUNTS.forEach(function (id) {
      out[id] = id === source ? 'leaked' : strategy === 'unique' ? 'safe' : 'reused';
    });
    if (out.email !== 'safe') {
      if (emailSecondStep) out.email = 'held';
      else ACCOUNTS.forEach(function (id) { if (out[id] === 'safe') out[id] = 'reset'; });
    }
    return out;
  }
  function openedCount(result) {
    return ACCOUNTS.filter(function (id) { return result[id] !== 'safe' && result[id] !== 'held'; }).length;
  }
  function worstCase(strategy, emailSecondStep) {
    return Math.max.apply(null, ACCOUNTS.map(function (source) {
      return openedCount(spread(strategy, emailSecondStep, source));
    }));
  }

  /* ------------------------------------------------------------------ 3. codes and keys */

  // Real authenticator codes (TOTP, RFC 6238): HMAC-SHA1 of the number of 30-second steps since 1970.
  // Written out here so the page works offline and in one go; SubtleCrypto is async and needs https.
  function sha1(bytes) {
    var h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];
    var data = bytes.concat(0x80), bits = bytes.length * 8, w = [], i, t;
    while (data.length % 64 !== 56) data.push(0);
    data.push(0, 0, 0, 0, bits >>> 24 & 255, bits >>> 16 & 255, bits >>> 8 & 255, bits & 255);
    function rol(x, n) { return x << n | x >>> 32 - n; }
    for (i = 0; i < data.length; i += 64) {
      for (t = 0; t < 80; t++) {
        w[t] = t < 16 ? data[i + t * 4] << 24 | data[i + t * 4 + 1] << 16 | data[i + t * 4 + 2] << 8 | data[i + t * 4 + 3]
          : rol(w[t - 3] ^ w[t - 8] ^ w[t - 14] ^ w[t - 16], 1);
      }
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4];
      for (t = 0; t < 80; t++) {
        var f = t < 20 ? b & c | ~b & d : t < 40 ? b ^ c ^ d : t < 60 ? b & c | b & d | c & d : b ^ c ^ d;
        var next = rol(a, 5) + f + e + w[t] + [0x5a827999, 0x6ed9eba1, 0x8f1bbcdc, 0xca62c1d6][t / 20 | 0] | 0;
        e = d; d = c; c = rol(b, 30); b = a; a = next;
      }
      h = [h[0] + a | 0, h[1] + b | 0, h[2] + c | 0, h[3] + d | 0, h[4] + e | 0];
    }
    return h.reduce(function (out, x) { return out.concat(x >>> 24 & 255, x >>> 16 & 255, x >>> 8 & 255, x & 255); }, []);
  }
  function hmac(key, message) {   // keys here are shorter than one 64-byte block
    var pad = function (x) { return Array.from({ length: 64 }, function (_, i) { return (key[i] || 0) ^ x; }); };
    return sha1(pad(0x5c).concat(sha1(pad(0x36).concat(message))));
  }
  var STEP = 30;
  function loginCode(secret, seconds, digits) {
    var key = Array.from(secret, function (ch) { return ch.charCodeAt(0); });
    var count = Math.floor(seconds / STEP), message = [];
    for (var i = 7; i >= 0; i--) message.push(Math.floor(count / Math.pow(256, i)) % 256);
    var mac = hmac(key, message), at = mac[19] & 15;
    var n = (mac[at] & 127) * 16777216 + mac[at + 1] * 65536 + mac[at + 2] * 256 + mac[at + 3];
    return String(n % Math.pow(10, digits || 6)).padStart(digits || 6, '0');
  }
  // Websites usually forgive one step either way, so a slightly slow clock or typist still gets in.
  function acceptsCode(secret, seconds, typed) {
    return [-1, 0, 1].some(function (step) { return loginCode(secret, seconds + step * STEP) === typed; });
  }
  var SITE_SECRET = 'JUNO-PRACTICE-KEY-1';
  var CODE_TRIES = [
    { id: 'normal', text: 'Everything normal', lag: 0, secret: SITE_SECRET,
      why: 'Both sides mixed the same secret with the same time, so they got the same code. Nothing was sent between them.' },
    { id: 'offline', text: 'Phone in airplane mode', lag: 0, secret: SITE_SECRET,
      why: 'The phone needs only its stored secret and its own clock. An authenticator works with no signal at all.' },
    { id: 'slow', text: 'Phone clock 5 minutes slow', lag: 300, secret: SITE_SECRET,
      why: 'Same secret, different time, different code. If real codes keep failing, set the phone’s clock to automatic.' },
    { id: 'other', text: 'Phone scanned another QR code', lag: 0, secret: 'ANOTHER-ACCOUNT-KEY',
      why: 'The QR code is the secret. A different one gives different codes, so every account needs its own entry in the app.' },
    { id: 'old', text: 'Code copied 2 minutes ago', lag: 120, secret: SITE_SECRET,
      why: 'That code was right, then its time ran out. A stolen code is useful only for a moment, but a fast thief can still use it.' }
  ];

  var METHODS = [['text', 'Text message'], ['app', 'Authenticator app'], ['passkey', 'Passkey']];
  var EVENTS = [
    { id: 'password', icon: '🔓', text: 'Juno’s password leaks' },
    { id: 'number', icon: '📞', text: 'A thief takes over Juno’s phone number' },
    { id: 'fake', icon: '🎭', text: 'Juno signs in on a perfect fake website' },
    { id: 'lost', icon: '📱', text: 'Juno’s phone falls in a lake' }
  ];
  function holds(method, backup, event) {
    if (event === 'password') return { ok: true, why: method === 'passkey' ? 'There is no password to use: the site asks for the passkey.' : 'The thief has the password but not the code.' };
    if (event === 'number') return method === 'text' ? { ok: false, why: 'The codes now arrive on the thief’s phone.' } : { ok: true, why: 'Nothing is sent to the phone number.' };
    if (event === 'fake') {
      return method === 'passkey' ? { ok: true, why: 'A passkey works only on the real site’s address, so it offers nothing here.' }
        : { ok: false, why: 'Juno types a real code into the fake page, and the thief uses it at once.' };
    }
    if (backup) return { ok: true, why: 'The backup gets Juno in. Then the lost phone is removed from the account.' };
    return method === 'text' ? { ok: true, why: 'The phone company can move the number to a new phone.' }
      : { ok: false, why: method === 'app' ? 'The secrets were only on that phone. Juno is locked out.' : 'The only passkey was on that phone. Juno is locked out.' };
  }

  // Moving an account from one authenticator app to another. `early` is what goes wrong if it is done too soon.
  var MOVES = [
    { id: 'list', text: 'List the accounts in the old app' },
    { id: 'backup', text: 'Save the account’s backup codes', early: 'For which account? Find out what is in the old app first.' },
    { id: 'scan', text: 'In the account’s security settings, set up the new app', early: 'If this goes wrong halfway, there is no way back in. Something should come first.' },
    { id: 'test', text: 'Sign in with a code from the new app', early: 'The new app has no secret for this account yet, so it has no code to give.' },
    { id: 'delete', text: 'Delete the old entry', early: 'Locked out! The old app held the only copy known to work. Deleting comes last.' }
  ];
  function tryMove(doneCount, id) {
    var i = MOVES.findIndex(function (move) { return move.id === id; });
    return i === doneCount ? { ok: true } : { ok: false, why: MOVES[i].early };
  }

  /* ------------------------------------------------------------------ 4. real or fake */

  // The part of an address that says who owns it. Enough for the lesson's own .example addresses;
  // real suffixes such as .co.uk need a longer rule.
  function owner(address) {
    return address.replace(/^.*@/, '').replace(/\/.*$/, '').split('.').slice(-2).join('.');
  }

  var ACTIONS = [
    ['use', 'It’s fine. Do what it asks'],
    ['optout', 'Opt out of these messages'],
    ['check', 'Leave it. Check another way'],
    ['report', 'Report it, then delete']
  ];

  // best: the action to aim for · safe: other actions that also do no harm
  var MESSAGES = [
    { channel: 'email', type: 'Email', name: 'BrightBeats Music', from: 'news@mail.brightbeats.example',
      title: '20% off headphones this week', body: 'New drops, playlists and deals picked for you.',
      link: { text: 'Unsubscribe', to: 'brightbeats.example/preferences' },
      know: 'Juno joined BrightBeats last year and is tired of the ads.',
      trap: false, best: 'optout', safe: [],
      why: 'Juno knows the sender, and both addresses belong to brightbeats.example. Opting out stops the ads. Deleting them one by one doesn’t.' },
    { channel: 'email', type: 'Email', name: 'Lakeside School IT', from: 'help@lakeside-school.login-check.example',
      title: 'Your mailbox closes today', body: 'Sign in within 2 hours to keep your school email and files.',
      link: { text: 'lakeside-school.example/login', to: 'lakeside-school.login-check.example/login' },
      know: 'The school’s real site is lakeside-school.example.',
      trap: true, best: 'report', safe: ['check'],
      why: 'Read an address from the end. The owner here is login-check.example; “lakeside-school” is only a label stuck on the front. The link’s text shows one address and opens another.' },
    { channel: 'text', type: 'Text message', name: 'StudyDeck', from: '555-0142',
      title: 'Your StudyDeck code is 481 902', body: 'Enter it in the app to finish signing in. Don’t share it with anyone.',
      know: 'Juno pressed “Send me a code” in the StudyDeck app ten seconds ago.',
      trap: false, best: 'use', safe: [],
      why: 'Juno asked for this code and is typing it into the app that asked for it. That is what codes are for. Reporting every message would lock Juno out.' },
    { channel: 'text', type: 'Direct message', name: 'Sam (a friend)', from: 'Sam’s usual account',
      title: 'oops, can you help?', body: 'i sent my login code to your phone by accident 😅 can you tell me what it says?',
      know: 'A code Juno never asked for arrived one minute ago.',
      trap: true, best: 'check', safe: ['report'],
      why: 'That code is for Juno’s own account. Someone is signing in as Juno and may already be using Sam’s account. Call Sam, and never pass on a code.' },
    { channel: 'phone', type: 'Phone call', name: 'Recorded voice', from: 'Caller ID: your own area code',
      title: '“Press 9 to be removed from our list”', body: 'A recording about a car warranty. Juno is thirteen and has no car.',
      know: 'Juno never gave this company a number.',
      trap: true, best: 'report', safe: ['check'],
      why: 'Pressing 9 tells the robocaller that a person answers this number. Hang up, block and report. Caller ID can be faked, so a local number proves nothing.' },
    { channel: 'text', type: 'Text message', name: 'Unknown number', from: '555-0178',
      title: 'Your parcel is on hold', body: 'Pay a $1.99 fee today or it will be returned.',
      link: { text: 'Release my parcel', to: 'parcel-fee.example/pay' },
      know: 'Juno’s grandmother did say a present was in the mail.',
      trap: true, best: 'report', safe: ['check'],
      why: 'These texts go to millions of people, so some really are waiting for a parcel. A small fee is bait for the card number. Ask Grandma for the tracking number and look it up on the carrier’s own site.' },
    { channel: 'email', type: 'Email', name: 'PixelQuest', from: 'security@pixelquest.example',
      title: 'New sign-in from another city', body: 'Was this you? If not, review your account activity.',
      link: { text: 'Review activity', to: 'pixelquest.example/security' },
      know: 'Juno plays PixelQuest but hasn’t signed in today.',
      trap: false, best: 'check', safe: [],
      why: 'The addresses match, so it is probably real, but a sender’s name and address can be forged. Open the PixelQuest app yourself: if the alert is real, it will be there too. Don’t ignore it.' },
    { channel: 'phone', type: 'Phone call', name: '“Your cousin Leo”', from: 'Caller ID: unknown',
      title: '“I’m in trouble. Please don’t tell anyone”', body: 'It sounds exactly like Leo. He needs gift card numbers in the next ten minutes.',
      know: 'Leo posts plenty of videos with his voice in them.',
      trap: true, best: 'check', safe: ['report'],
      why: 'Software can copy a voice from a short clip, so a familiar voice is not proof. Secrecy, hurry and gift cards are the warning signs. Hang up, call Leo’s usual number and tell an adult.' },
    { channel: 'text', type: 'Text message', name: 'Bean Box Café', from: 'Short code 55501',
      title: 'Free cookie Friday!', body: 'Show this text at the counter. Reply STOP to end.',
      know: 'Juno signed up at the counter and doesn’t want the texts anymore.',
      trap: false, best: 'optout', safe: [],
      why: 'Juno chose this list and knows who runs it, so STOP works. Never send STOP to a stranger: any reply shows that the number is in use.' },
    { channel: 'email', type: 'Email', name: 'M. Ortiz', from: 'm.ortiz@lakeside-school.example',
      title: 'Thursday’s field trip', body: 'Please bring a packed lunch and a rain jacket. See you at 8:15.',
      know: 'Ms. Ortiz teaches Juno’s class and talked about the trip on Monday.',
      trap: false, best: 'use', safe: ['check'],
      why: 'The address belongs to the school, the news was expected, and it asks for nothing secret. Most messages are ordinary. Being careful doesn’t mean suspecting everyone.' }
  ];

  function judge(message, action) {
    if (action === message.best) return 'best';
    if (message.safe.indexOf(action) >= 0) return 'safe';
    return message.trap ? 'caught' : 'misjudged';
  }
  function tally(results) {   // results[i] is a judge() verdict, or undefined
    var out = { traps: 0, trapsHandled: 0, real: 0, realHandled: 0, missed: [] };
    MESSAGES.forEach(function (message, i) {
      var good = results[i] === 'best' || results[i] === 'safe';
      out[message.trap ? 'traps' : 'real']++;
      if (good) out[message.trap ? 'trapsHandled' : 'realHandled']++;
      else out.missed.push(i);
    });
    return out;
  }

  /* ------------------------------------------------------------------ 5a. app permissions */

  // Each permission is off (0), limited (1) or everything (2). `need` is the lowest level the app's job works at.
  var LIMITED = { location: 'While using', camera: 'While using', mic: 'While using', photos: 'Chosen photos', contacts: 'Chosen people' };
  var LEARNS = {
    location: ['', 'Where Juno is while the app is open', 'Where Juno sleeps, goes to school, and travels in between'],
    camera: ['', 'What the camera sees while the app is open', 'What the camera sees, even in the background'],
    mic: ['', 'Sound while the app is open', 'Sound nearby, even in the background'],
    photos: ['', 'The few photos Juno picks', 'Every photo, and often where and when it was taken'],
    contacts: ['', 'The people Juno picks', 'Names and numbers of friends and family who never agreed']
  };
  var APPS = [
    { id: 'light', name: 'BrightBeam Flashlight', job: 'Turns on the phone’s light',
      asks: { location: { need: 0 }, contacts: { need: 0 }, mic: { need: 0 }, photos: { need: 0 } } },
    { id: 'map', name: 'Trail Map', job: 'Shows where you are on a hiking trail',
      asks: { location: { need: 1, breaks: 'can’t show you on the map' }, contacts: { need: 0 }, camera: { need: 0 }, photos: { need: 0 } } },
    { id: 'chat', name: 'Loop Video Chat', job: 'Calls friends and sends them pictures',
      asks: { camera: { need: 1, breaks: 'friends can’t see you' }, mic: { need: 1, breaks: 'friends can’t hear you' },
        photos: { need: 1, breaks: 'can’t send a picture' }, location: { need: 0 } } }
  ];
  function reviewApp(app, levels) {
    var broken = [], extra = [], learns = [];
    Object.keys(app.asks).forEach(function (id) {
      var ask = app.asks[id], level = levels[id];
      if (level < ask.need) broken.push(ask.breaks);
      if (level > ask.need) extra.push(id);
      if (level > 0) learns.push({ id: id, text: LEARNS[id][level], extra: level > ask.need });
    });
    return { broken: broken, extra: extra, learns: learns, done: !broken.length && !extra.length };
  }

  /* ------------------------------------------------------------------ 5b. what posts add up to */

  var POSTS = [
    { id: 'team', icon: '🏐', text: 'We won! Team photo in our Lakeside School shirts.' },
    { id: 'stop', icon: '🚌', text: 'Same bus stop, same rain. (The street sign behind me says Elm St.)' },
    { id: 'birthday', icon: '🎂', text: 'Thirteen candles today!' },
    { id: 'door', icon: '🚪', text: 'We painted our front door! Number 118 has never looked better.' },
    { id: 'beach', icon: '🏖️', text: 'Whole family at the beach until the 21st.' },
    { id: 'dog', icon: '🐶', text: 'Biscuit learned to shake hands.' },
    { id: 'book', icon: '📖', text: 'Finished the whole series. That ending!' },
    { id: 'drawing', icon: '🎨', text: 'My dragon drawing, after four tries.' }
  ];
  var FACTS = [
    { id: 'school', text: 'Which school Juno goes to', from: ['team'] },
    { id: 'address', text: 'Juno’s home address', from: ['stop', 'door'] },
    { id: 'empty', text: 'When that home is empty', from: ['stop', 'door', 'beach'] },
    { id: 'password', text: 'A good guess at an old password: Biscuit + birth year', from: ['birthday', 'dog'] }
  ];
  function revealed(publicIds) {
    return FACTS.filter(function (fact) {
      return fact.from.every(function (id) { return publicIds.indexOf(id) >= 0; });
    });
  }
  function mostPublicPosts() {   // the largest set of public posts that gives nothing away
    var best = 0;
    for (var mask = 0; mask < 1 << POSTS.length; mask++) {
      var ids = POSTS.filter(function (_, i) { return mask >> i & 1; }).map(function (post) { return post.id; });
      if (ids.length > best && !revealed(ids).length) best = ids.length;
    }
    return best;
  }

  /* ------------------------------------------------------------------ 6. the privacy reset */

  var TASKS = [
    { id: 'email', text: 'Secure your main email and its recovery options.', time: '10 min' },
    { id: 'manager', text: 'Choose a trusted password manager and lock it well.', time: '15 min', adult: true },
    { id: 'replace', text: 'Replace weak, reused or leaked passwords, most important first.', time: '5 min each' },
    { id: 'second', text: 'Turn on passkeys or a second step; store backup codes safely.', time: '5 min each', adult: true },
    { id: 'unsub', text: 'Unsubscribe from newsletters you recognize and don’t want.', time: '10 min' },
    { id: 'spam', text: 'Report spam, then clear out old unwanted messages.', time: '10 min' },
    { id: 'calls', text: 'Turn on call and text filtering; consider the Do Not Call list.', time: '10 min', adult: true },
    { id: 'apps', text: 'Check each app’s permissions and who can see your profile.', time: '15 min' },
    { id: 'delete', text: 'Cancel unwanted subscriptions and delete unused accounts.', time: '20 min', adult: true },
    { id: 'public', text: 'See what is public about you and ask for removals.', time: '20 min', adult: true }
  ];
  var SIGNS = [
    { id: 'reuse', text: 'I use the same password, or a small change of it, in more than one place.', first: ['manager', 'replace'] },
    { id: 'email', text: 'My email has no second step, or I’m not sure.', first: ['email', 'second'] },
    { id: 'apps', text: 'I’ve never looked at what my apps can see.', first: ['apps'] },
    { id: 'noise', text: 'Spam, ads or junk calls bother me most days.', first: ['unsub', 'spam', 'calls'] },
    { id: 'old', text: 'I have accounts I don’t use anymore.', first: ['delete'] },
    { id: 'strangers', text: 'Strangers can see my posts, or I’m not sure.', first: ['public', 'apps'] },
    { id: 'codes', text: 'My login codes are in several apps, or I have no backup codes.', first: ['second'] }
  ];
  // Up to three tasks to start with: one per sign first, so no single worry fills the list. Email always outranks the rest.
  function startWith(signIds) {
    var signs = SIGNS.filter(function (sign) { return signIds.indexOf(sign.id) >= 0; });
    signs.sort(function (a, b) { return (b.id === 'email') - (a.id === 'email'); });
    var out = [];
    for (var round = 0; round < 3; round++) {
      signs.forEach(function (sign) {
        var id = sign.first[round];
        if (id && out.length < 3 && out.indexOf(id) < 0) out.push(id);
      });
    }
    return out;
  }

  root.DigitalPrivacyModel = {
    RATES: RATES, WORD_LIST: WORD_LIST, space: space, averageSeconds: averageSeconds, duration: duration, short: short,
    ACCOUNTS: ACCOUNTS, spread: spread, openedCount: openedCount, worstCase: worstCase,
    loginCode: loginCode, acceptsCode: acceptsCode, STEP: STEP, SITE_SECRET: SITE_SECRET, CODE_TRIES: CODE_TRIES,
    METHODS: METHODS, EVENTS: EVENTS, holds: holds, MOVES: MOVES, tryMove: tryMove,
    owner: owner, ACTIONS: ACTIONS, MESSAGES: MESSAGES, judge: judge, tally: tally,
    LIMITED: LIMITED, APPS: APPS, reviewApp: reviewApp,
    POSTS: POSTS, FACTS: FACTS, revealed: revealed, mostPublicPosts: mostPublicPosts,
    TASKS: TASKS, SIGNS: SIGNS, startWith: startWith
  };
})(typeof window !== 'undefined' ? window : globalThis);
