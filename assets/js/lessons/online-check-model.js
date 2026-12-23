/* online-check-model.js: the cases and rules behind "Is this real?", the online half of the Baloney Detection Kit.
 *
 * Pure data and arithmetic, no DOM (online-check.js draws it). Every post, person and site is made up, and every
 * address is under .example, which can never belong to a real site. The science in the cases is real.
 * Tests: node --test tests/online-check.test.mjs
 */
(function (root) {
  'use strict';

  // The lesson's own four questions, turned into things you do in a browser. The fourth is the decision itself.
  var CHECKS = [
    { id: 'source', question: 'Who says so?', move: 'Look up the source', address: 'search.example/who-runs-this' },
    { id: 'origin', question: 'What is the evidence?', move: 'Trace the original', address: 'search.example/first-seen' },
    { id: 'compare', question: 'What else could explain it?', move: 'Compare other reports', address: 'search.example/other-reports' }
  ];
  var NEEDED = 2;   // checks to open before deciding

  var VERDICTS = [
    { id: 'real', label: 'Real', hint: 'The evidence supports it' },
    { id: 'misleading', label: 'Misleading', hint: 'A real thing with a false story' },
    { id: 'fake', label: 'Fake', hint: 'Made up or false' },
    { id: 'unknown', label: 'Can’t tell yet', hint: 'Not enough evidence so far' }
  ];
  var SURE = [
    { id: 'low', label: 'A little sure' },
    { id: 'mid', label: 'Pretty sure' },
    { id: 'high', label: 'Very sure' }
  ];

  // decisive: the check that settles it. found[check] = [{ from, text }], what that check turns up.
  var CASES = [
    {
      id: 'shark', tab: 'Storm shark', scene: 'shark', answer: 'misleading', decisive: 'origin',
      by: 'StormWatch Clips', site: 'clips.example/harbor-shark', text: 'A SHARK swam past our bus stop window after last night’s flood! Share before they delete this!',
      found: {
        source: [
          { from: 'About this account', text: 'Started three weeks ago. It posts storm videos from many countries and never names who filmed them.' },
          { from: 'City news forum', text: '“This account posted the same kind of clip about a different town last week.”' }],
        origin: [
          { from: 'Oldest copy found', text: 'Posted four years ago by an aquarium: “Visitors enjoy our new ocean tunnel.” Here is the whole photo, before it was cropped.', scene: 'shark-wide' }],
        compare: [
          { from: 'Harbor Town Weather Office', text: 'Water reached the curb on two streets. It was about as deep as your ankle.' },
          { from: 'Local newspaper', text: 'Storm report with 14 photos. No shark is mentioned.' }]
      },
      why: 'The shark is real and so is the photo. The story attached to it is false: someone cropped out the aquarium.',
      habit: 'Trace a photo to its oldest copy. An old picture with a new caption is one of the easiest tricks to make.'
    },
    {
      id: 'octopus', tab: 'Three hearts', scene: 'octopus', answer: 'real', decisive: 'compare',
      by: 'WeirdAnimalz', site: 'fun.example/octopus', text: 'octopuses have THREE hearts and BLUE blood!!! no way',
      found: {
        source: [
          { from: 'About this account', text: 'A fan page run by a student. It does not say where its facts come from.' }],
        origin: [
          { from: 'Picture search', text: 'The picture is a drawing by the student who runs the page. It shows an octopus but proves nothing about hearts.' }],
        compare: [
          { from: 'University biology textbook', text: 'Two hearts pump blood through the gills. A third pumps it around the body.' },
          { from: 'Public aquarium', text: 'Octopus blood carries oxygen with a copper protein, hemocyanin, which looks blue.' }]
      },
      why: 'It sounds made up, and the page gives no sources, but independent experts agree. A weak source can still repeat a true fact.',
      habit: 'Surprising does not mean false. Check the claim itself, not only the person who posted it.'
    },
    {
      id: 'chick', tab: 'Baby peacock', scene: 'chick', answer: 'fake', decisive: 'origin',
      by: 'Cutest Creatures Daily', site: 'cute.example/baby-peacock', text: 'A one-day-old baby peacock! Nature is amazing. 214,000 likes',
      found: {
        source: [
          { from: 'About this account', text: 'Posts 40 animal pictures a day and sells posters of them. No photographer is ever named.' }],
        origin: [
          { from: 'Oldest copy found', text: 'From a digital art page. The artist’s caption says: “Made with an AI image generator.” Later copies left that out.' }],
        compare: [
          { from: 'Bird guide', text: 'Peafowl chicks hatch covered in brown and cream down. Males take about three years to grow the long, colorful train.' },
          { from: 'Farm video', text: 'A keeper holds a real day-old chick. It is small, brown and speckled.' }]
      },
      why: 'An AI tool made the picture. No real chick looks like this.',
      habit: 'Hunting for extra fingers or blurry edges works less and less as AI improves. Finding where a picture came from still works.'
    },
    {
      id: 'voice', tab: 'Principal’s voice', scene: 'voice', answer: 'fake', decisive: 'compare',
      by: 'Forwarded in a group chat', site: 'chat.example/class-group', text: 'Voice message: “This is Principal Reyes. School is closed tomorrow. Tell everyone.” It sounds just like her!',
      found: {
        source: [
          { from: 'Who sent it?', text: 'The person who shared it got it from a cousin, who got it from another chat. Nobody knows who sent it first.' }],
        origin: [
          { from: 'Search for the recording', text: 'No earlier copy found. That does not tell us whether it is real. A voice can be copied by AI from a short recording.' }],
        compare: [
          { from: 'School website', text: 'Updated tonight: “School is OPEN tomorrow. A false voice message is going around. We announce closings here and by text.”' },
          { from: 'School office phone line', text: 'The recorded message says school is open.' }]
      },
      why: 'The school’s own website and phone line both say the message is false. Sounding right is not proof.',
      habit: 'When a voice or video asks you to act, check through a website or number you already trust, not one in the message.'
    },
    {
      id: 'drink', tab: 'Flu drink', scene: 'drink', answer: 'fake', decisive: 'source',
      by: 'National Institute of Pure Wellness', site: 'pure-wellness.example/flu', text: 'STUDY: Our golden vinegar drink cures the flu in one day. Doctors are stunned.',
      found: {
        source: [
          { from: 'Business records', text: 'The “Institute” is a shop. It has no scientists or laboratory, and it sells the drink for $39.' },
          { from: 'Consumer advice site', text: 'Buyers report being charged every month after one order.' }],
        origin: [
          { from: 'Search for the study', text: 'The page links to a “study.” It is a survey of 12 customers, written by the shop. Nobody was tested for flu.' }],
        compare: [
          { from: 'Public health agency', text: 'Most people recover from flu in a few days to two weeks. Doctors can prescribe antiviral medicine for some patients. No drink cures it in a day.' }]
      },
      why: 'The group that made the claim also sells the product, and its “study” never tested anyone for flu.',
      habit: 'An official-sounding name is free. Ask who runs the site and what they gain if you believe them.'
    },
    {
      id: 'boom', tab: 'Loud boom', scene: 'boom', answer: 'unknown', decisive: 'compare',
      by: 'Neighborhood Alerts', site: 'alerts.example/boom', text: 'BREAKING, 6 minutes ago: That huge boom was a METEOR exploding over town!!',
      found: {
        source: [
          { from: 'About this page', text: 'Run by neighbors. It is often first with news, and it has had to correct itself a few times.' }],
        origin: [
          { from: 'Oldest post found', text: '“Did anyone else hear that? Maybe a meteor?” One person’s question became a statement when others copied it.' }],
        compare: [
          { from: 'Fire department', text: '“We have had many calls about a loud noise. We are looking into it.”' },
          { from: 'Other neighbors', text: 'Some say thunder. Some say a transformer. Some say a meteor. Nobody has a recording.' }]
      },
      why: 'People really heard something, but nobody knows the cause yet. “I don’t know yet” is the accurate answer.',
      habit: 'Early reports are often wrong. Wait, then check again when investigators have had time to work.'
    },
    {
      id: 'telescope', tab: 'Free telescopes', scene: 'telescope', answer: 'real', decisive: 'compare',
      by: 'Mill Creek Town Page', site: 'millcreek.example/news', text: 'you can now borrow a TELESCOPE from the libary for free. 2 weeks. just need a card',
      found: {
        source: [
          { from: 'About this page', text: 'Run by the town clerk since 2009. The design is old and there are spelling mistakes, but the town’s official site links to it.' }],
        origin: [
          { from: 'Picture search', text: 'The photo first appeared on this page. The library’s front desk is behind the telescope.' }],
        compare: [
          { from: 'Mill Creek Library catalog', text: '“Telescope, tabletop. 3 copies. 1 available. Loan period: 14 days.”' },
          { from: 'Astronomy club', text: '“We gave the library three telescopes to lend. Come to our star party!”' }]
      },
      why: 'The library’s own catalog lists the telescopes, and the club that donated them agrees.',
      habit: 'A plain page can be right and a beautiful page can be wrong. Judge the evidence, not the design.'
    }
  ];

  function byId(id) { return CASES.filter(function (c) { return c.id === id; })[0] || null; }
  function canDecide(opened) { return CHECKS.filter(function (c) { return opened[c.id]; }).length >= NEEDED; }

  // How the answer and the confidence fit together. Being unsure and wrong is a much smaller problem than being sure.
  function feedback(item, verdict, sure) {
    var right = verdict === item.answer;
    if (right) {
      return sure === 'low'
        ? { right: true, title: 'You got it.', note: 'You had good evidence, so you could be surer than you were.' }
        : { right: true, title: 'You got it.', note: 'Your confidence matched your evidence.' };
    }
    if (item.answer === 'unknown') return { right: false, title: 'Too soon to say.', note: 'Nothing you found settles it. Waiting is a real answer.' };
    return sure === 'high'
      ? { right: false, title: 'Look again.', note: 'You were very sure. Which check would have slowed you down?' }
      : { right: false, title: 'Look again.', note: 'You left room for doubt, which makes it easier to change your mind.' };
  }

  // results: { caseId: { gut, verdict } }
  function summary(results) {
    var out = { done: 0, gut: 0, checked: 0, changed: 0 };
    CASES.forEach(function (c) {
      var r = results[c.id];
      if (!r) return;
      out.done++;
      if (r.gut === c.answer) out.gut++;
      if (r.verdict === c.answer) out.checked++;
      if (r.gut !== r.verdict) out.changed++;
    });
    return out;
  }

  root.OnlineCheckModel = { CHECKS: CHECKS, NEEDED: NEEDED, VERDICTS: VERDICTS, SURE: SURE, CASES: CASES,
    byId: byId, canDecide: canDecide, feedback: feedback, summary: summary };
})(typeof window !== 'undefined' ? window : globalThis);
