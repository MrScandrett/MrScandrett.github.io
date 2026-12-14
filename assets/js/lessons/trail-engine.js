/* ═════════════════════════════════════════════════════════════
   TrailEngine: the finished game used by the Trail Lab.
   Self-contained on purpose: "Download as a game file" serialises this
   function with toString(), so it must not reach for anything outside itself.
   ═════════════════════════════════════════════════════════════ */
function TrailEngine(root, cfg) {
  if (root._trail) root._trail.destroy();
  var C = JSON.parse(JSON.stringify(cfg));
  function need(ok, msg) { if (!ok) throw new Error(msg); }

  // ---- validate, with messages a student can act on ----
  need(typeof C.title === 'string' && C.title, '"title" must be a phrase in quotes.');
  need(typeof C.goalMiles === 'number' && C.goalMiles > 0, '"goalMiles" must be a number above 0.');
  need(Array.isArray(C.party) && C.party.length >= 1 && C.party.length <= 8, '"party" must be a list of 1 to 8 names.');
  var R = C.resources || {};
  need(R.food, '"resources" must include a "food" entry (it is what travelers eat each day).');
  var rkeys = Object.keys(R);
  rkeys.forEach(function (k) {
    need(typeof R[k].start === 'number', 'Resource "' + k + '" needs a numeric "start".');
    need(typeof R[k].label === 'string', 'Resource "' + k + '" needs a "label".');
  });
  var unit = C.unit || 'miles';
  var PACES = (C.paces && C.paces.length) ? C.paces : [
    { label: 'Steady', miles: 15, cost: 0 }, { label: 'Strenuous', miles: 20, cost: 2 }, { label: 'Grueling', miles: 26, cost: 5 }];
  var RATIONS = (C.rations && C.rations.length) ? C.rations : [
    { label: 'Filling', per: 2, health: 2 }, { label: 'Meager', per: 1.5, health: 0 }, { label: 'Bare bones', per: 1, health: -3 }];
  PACES.forEach(function (p) { need(typeof p.miles === 'number' && p.miles > 0, 'Every pace needs "miles" above 0.'); p.cost = p.cost || 0; });
  RATIONS.forEach(function (r) { need(typeof r.per === 'number' && r.per >= 0, 'Every ration needs a number "per" (food per person per day).'); r.health = r.health || 0; });
  var EVENTS = C.events || [];
  EVENTS.forEach(function (e, n) {
    need(typeof e.text === 'string' && typeof e.weight === 'number' && e.weight > 0, 'Event ' + (n + 1) + ' needs "text" and a "weight" above 0.');
    Object.keys(e.effects || {}).forEach(function (k) {
      need(k === 'health' || k === 'days' || k === 'miles' || R[k], 'Event ' + (n + 1) + ' changes "' + k + '", which is not a resource.');
    });
    if (e.fixWith) need(R[e.fixWith], 'Event ' + (n + 1) + ' has "fixWith": "' + e.fixWith + '", which is not a resource.');
  });
  var LM = (C.landmarks || []).slice().sort(function (a, b) { return a.at - b.at; });
  LM.forEach(function (l, n) {
    need(typeof l.name === 'string' && typeof l.at === 'number', 'Landmark ' + (n + 1) + ' needs a "name" and a number "at".');
    need(l.at > 0 && l.at < C.goalMiles, 'Landmark "' + l.name + '" must be between 0 and goalMiles.');
    need(!l.type || l.type === 'shop' || l.type === 'river' || l.type === 'info' || l.type === 'decision', 'Landmark "' + l.name + '": type must be "shop", "river", "info" or "decision".');
    if (l.type === "decision") {
      need(Array.isArray(l.options) && l.options.length >= 2 && l.options.some(o => o.food === 0), "Include two options and one free of supplies at " + l.name);
      l.options.forEach(o => need(o.label && Number.isInteger(o.days) && o.days >= 0 && Number.isFinite(o.food) && o.food >= 0, "Check label, days and food at " + l.name));
    }
  });
  // News from the wider world. Each item: where you hear it, what it says, and how it lands.
  var NEWS = (C.news || []).slice().sort(function (a, b) { return a.at - b.at; });
  NEWS.forEach(function (n, i) {
    need(typeof n.headline === 'string' && typeof n.at === 'number' && n.at >= 0 && n.at < C.goalMiles, 'News ' + (i + 1) + ' needs a "headline" and an "at" from 0 to below goalMiles.');
    (n.react || []).forEach(function (r) { need(Array.isArray(r) && Number.isFinite(r[0]) && typeof r[1] === 'string', 'News "' + n.headline + '": each "react" is [mood change, "what they say"].'); });
    (n.choices || []).forEach(function (o) { need(typeof o.label === 'string' && (o.food || 0) >= 0, 'News "' + n.headline + '": each choice needs a "label".'); });
    need(!n.choices || n.choices.some(function (o) { return !o.food; }), 'News "' + n.headline + '": include one choice that costs no supplies.');
  });
  var hasMood = NEWS.length > 0;
  var startMood = typeof C.mood === 'number' ? C.mood : 65;
  var hasMoney = !!R.money;
  var sellable = rkeys.filter(function (k) { return typeof R[k].price === 'number'; });
  var HUNT = C.hunt === false ? null : { label: 'Hunt', max: 100 };
  if (HUNT && C.hunt) { HUNT.label = C.hunt.label || HUNT.label; HUNT.max = C.hunt.max || HUNT.max; }
  var W = Object.assign({ ford: 'Ford it', float: 'Caulk and float', ferry: 'Pay for a ferry', wait: 'Wait a day' }, C.words || {});
  var deadline = C.deadline || 9999;
  var eventChance = typeof C.eventChance === 'number' ? C.eventChance : 0.4;

  // ---- tiny seeded random, so a bug can be replayed ----
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var rng = (C.seed != null) ? mulberry(C.seed) : Math.random;

  // ---- styles (injected once, scoped with .tr-) ----
  if (!document.getElementById('tr-style')) {
    var st = document.createElement('style'); st.id = 'tr-style';
    st.textContent = [
      '.tr{position:relative;background:#f4ecd8;color:#2b1d12;border:2px solid #7c4a1e;border-radius:14px;padding:.8rem;font:14px/1.45 system-ui,sans-serif;box-sizing:border-box}',
      '.tr *{box-sizing:border-box}',
      '.tr h3{margin:0;font-size:1.05rem;color:#5b3512}.tr-top{display:flex;justify-content:space-between;gap:.5rem;flex-wrap:wrap;align-items:baseline}',
      '.tr-track{position:relative;height:34px;margin:.9rem .4rem .4rem;border-bottom:3px dashed #7c4a1e}',
      '.tr-dot{position:absolute;bottom:-7px;width:10px;height:10px;border-radius:50%;background:#7c4a1e;transform:translateX(-5px)}',
      '.tr-dot.done{background:#15803d}.tr-dot.river{background:#1d4ed8}.tr-dot.shop{background:#b45309}',
      '.tr-car{position:absolute;bottom:2px;font-size:22px;transform:translateX(-50%);transition:left .35s}',
      '.tr-next{font-size:.8rem;color:#5b3512;margin:.2rem 0 .5rem}',
      '.tr-res{display:flex;flex-wrap:wrap;gap:.35rem;margin-bottom:.5rem}.tr-chip{background:#fff8e6;border:1px solid #c9a56a;border-radius:8px;padding:.15rem .5rem;font-weight:600;font-size:.82rem}',
      '.tr-party{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:.3rem;margin-bottom:.5rem}',
      '.tr-p{background:#fff8e6;border:1px solid #c9a56a;border-radius:8px;padding:.2rem .4rem;font-size:.78rem}.tr-p.dead{opacity:.5}',
      '.tr-hp{height:6px;border-radius:3px;background:#e5d3ae;margin-top:2px;overflow:hidden}.tr-hp i{display:block;height:100%;background:#16a34a}',
      '.tr-ctl{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;margin-bottom:.5rem}.tr-ctl label{font-size:.76rem;font-weight:700}',
      '.tr select{font:inherit;font-size:.8rem;padding:.2rem .3rem;border:1px solid #c9a56a;border-radius:6px;background:#fff;color:#2b1d12}',
      '.tr button{font:inherit;font-size:.82rem;font-weight:700;border:0;border-radius:8px;padding:.4rem .8rem;background:#7c4a1e;color:#fff;cursor:pointer}',
      '.tr button:disabled{opacity:.45;cursor:not-allowed}.tr button.alt{background:#fff8e6;color:#5b3512;border:1.5px solid #c9a56a}',
      '.tr button:focus-visible,.tr select:focus-visible{outline:3px solid #2563eb;outline-offset:2px}',
      '.tr-log{background:#fffdf5;border:1px solid #c9a56a;border-radius:8px;padding:.4rem .6rem;height:9.5rem;overflow:auto;font-size:.8rem;white-space:pre-wrap}',
      '.tr-log div{padding:1px 0}.tr-log .bad{color:#b91c1c}.tr-log .good{color:#15803d}',
      '.tr-modal{position:absolute;inset:0;background:rgba(43,29,18,.78);border-radius:12px;display:flex;align-items:center;justify-content:center;padding:.8rem;z-index:5}',
      '.tr-box{background:#f4ecd8;border:2px solid #7c4a1e;border-radius:12px;padding:1rem;max-width:30rem;width:100%;max-height:100%;overflow:auto}',
      '.tr-box h4{margin:0 0 .35rem;font-size:1.05rem;color:#5b3512}.tr-box p{margin:0 0 .6rem}.tr-btns{display:flex;flex-wrap:wrap;gap:.4rem}',
      '.tr-shop{display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding:.25rem 0;border-bottom:1px dotted #c9a56a}',
      '.tr-bar{position:relative;height:22px;background:#e5d3ae;border-radius:11px;margin:.6rem 0;overflow:hidden}.tr-zone{position:absolute;left:42%;width:16%;top:0;bottom:0;background:#86efac}.tr-mark{position:absolute;top:0;bottom:0;width:6px;background:#7c2d12;left:0}'
    ].join('');
    // Self-contained so the HUD follows the game into standalone downloads.
    st.textContent += `
      .tr.tr-retro {
        --ink:#301b11; --base:#fff1aa; --frame:#743c1b; --edge:#e2a04a; --accent:#833316;
        --type:TrailType,"Courier New",monospace; --head:Georgia,serif;
        --btn:#fff8df; --on-frame:#fff; --panel:#fff6; --good:#165229; --bad:#932515;
        background:var(--base); color:var(--ink); color-scheme:light;
        border:6px double var(--frame); border-radius:0; padding:9px;
        box-shadow:inset 0 0 0 7px var(--edge),inset 0 0 0 9px var(--frame);
        font:700 15px/1.2 var(--type); display:flex; flex-direction:column;
      }
      .tr-retro.tr[data-visual=desert]{--base:#ffdfab;--frame:#733235;--edge:#d57843;--accent:#822840}
      .tr-retro.tr[data-visual=river]{--base:#e6e6bd;--frame:#264e50;--edge:#83a890;--accent:#185157}
      .tr-retro.tr[data-route=zambezi]{--base:#e8efae;--frame:#244622;--edge:#94ae47;--accent:#36571d}
      .tr-retro.tr[data-route=gold]{--base:#f5dfa0;--frame:#543929;--edge:#cc8b21;--accent:#764017}
      .tr-retro.tr[data-visual=space]{--base:#dfdef6;--frame:#373353;--edge:#938abe;--accent:#702f45}
      .tr-retro.tr[data-visual=flight]{--base:#e4eced;--frame:#2d485b;--edge:#8eafbd;--accent:#883323}
      .tr-retro.tr[data-visual=ocean]{--base:#c9eee1;--frame:#164c5d;--edge:#55a6aa;--accent:#075067}
      .tr.tr-retro > *{min-width:0;margin:0;box-sizing:border-box;overflow-wrap:anywhere}
      .tr.tr-retro .tr-top{align-items:center;padding:5px 10px;border-bottom:3px double var(--frame)}
      .tr.tr-retro h3,.tr.tr-retro .tr-box h4,.tr-retro :is(.tr-party,.tr-res)::before{
        font: bold 1.27em/1.1 var(--head);letter-spacing:.035em;color:var(--ink);text-align:center
      }
      .tr-retro h3{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:2px 8px}.tr-retro h3 .tr-era{flex-basis:100%}
      .tr-emblem{width:22px;height:22px;fill:var(--accent);flex:none}
      .tr-retro .tr-scene{position:relative;background:var(--frame);align-self:stretch}
      .tr-scene svg{display:block;width:100%;height:auto;image-rendering:pixelated}
      .tr-retro .tr-scene-caption{text-align:center;padding:5px;border-block:2px solid var(--frame);font-size:14px}
      .tr.tr-retro .tr-log{height:8rem;background:var(--panel);border:0;border-radius:0;color:inherit;font:inherit;padding:6px 10px;scrollbar-color:var(--frame) var(--base)}
      .tr-retro .tr-log div+div{border-top:1px dotted var(--frame);margin-top:4px;padding-top:4px}
      .tr.tr-retro .tr-log .bad{color:var(--bad)}.tr.tr-retro .tr-log .good{color:var(--good)}\n      .tr.tr-retro .tr-log .news{color:var(--accent);text-transform:uppercase;letter-spacing:.03em}
      .tr-retro .tr-res,.tr-retro .tr-party{display:grid;grid-template-columns:1fr;gap:2px;padding:6px 10px;border-top:2px solid var(--frame)}
      .tr-retro .tr-party{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 10px}
      .tr-retro .tr-res::before{content:"Supplies"}.tr-retro .tr-party::before{content:"Health";grid-column:1/-1}
      .tr.tr-retro :is(.tr-chip,.tr-p){background:none;border:0;color:inherit;font:inherit;padding:0}
      .tr-chip b{float:right;color:var(--accent)}
      .tr-retro .tr-hp{height:4px;background:#0002;border-radius:0}.tr-retro .tr-hp i{background:var(--frame)}
      .tr.tr-retro .tr-track{height:6px;background:linear-gradient(90deg,var(--frame) var(--progress),#0002 var(--progress));margin:19px 16px 6px;border:0}
      .tr-retro .tr-car{font-size:14px;color:var(--accent)}
      .tr-retro .tr-dot{width:8px;height:8px;bottom:-1px;transform:translateX(-4px) rotate(45deg);border-radius:0;background:var(--frame)}
      .tr-retro .tr-dot.done{background:var(--accent)}
      .tr.tr-retro .tr-next{padding:4px 10px 8px;color:inherit;font:inherit;text-align:center}
      .tr-retro .tr-settings{display:grid;grid-template-columns:auto minmax(0,1fr);padding:8px;border-top:2px solid var(--frame)}
      .tr.tr-retro .tr-ctl label{font:inherit;color:inherit}
      .tr.tr-retro :is(button,select),.tr.tr-retro button.alt {
        background:var(--btn);color:var(--ink);border:3px double var(--frame);border-radius:0;
        min-width:0;min-height:34px;padding:4px 6px;font:inherit;box-shadow:2px 2px var(--frame)
      }
      .tr.tr-retro :focus-visible{outline:3px solid #155bb0;outline-offset:1px}
      .tr.tr-retro button:enabled:hover,.tr.tr-retro .tr-btns button:only-child{background:var(--frame);color:var(--on-frame)}
      .tr.tr-retro .tr-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(80px,1fr));padding:6px;gap:4px;border-top:2px solid var(--frame)}
      .tr.tr-retro .tr-actions button{background:none;border:0;box-shadow:none;padding:4px 0;display:grid;justify-items:center;gap:4px}
      .tr-actions svg{width:46px;height:46px;background:#fffcdf;border:3px double var(--frame);border-radius:50%;box-shadow:3px 1px var(--frame)}
      .tr-actions span{display:block;width:100%;background:var(--btn);color:var(--ink);border:1px solid var(--frame);padding:1px 3px;font:bold 14px var(--head)}
      .tr-actions button:enabled:is(:hover,:focus-visible) span,.tr-actions button[aria-pressed=true] span{background:var(--frame);color:var(--on-frame)}
      .tr-actions button:enabled:active svg{transform:translate(2px,1px);box-shadow:none}
      .tr-retro .tr-tools{padding:5px 8px;border-top:2px solid var(--frame)}
      .tr.tr-retro .tr-modal{background:#27140466;border-radius:0;padding:8px;align-items:flex-start}
      .tr.tr-retro .tr-box{position:sticky;top:8px;max-height:min(100%,68dvh);background:var(--base);color:var(--ink);border:6px double var(--frame);border-radius:0;box-shadow:4px 4px var(--frame);padding:12px}
      .tr.tr-retro .tr-box p{color:inherit;font:inherit}
      .tr-retro .tr-shop{flex-wrap:wrap;border-color:var(--frame)}
      .tr-retro .tr-btns{margin-top:10px}.tr-retro .tr-btns button{flex:1 1 9rem}
      @container (min-width:740px){
        .tr.tr-retro{display:grid;grid-template-columns:112px minmax(0,1fr) minmax(265px,30%);
          grid-template-areas:"title title title" "actions scene supplies" "actions scene crew" "actions caption crew" "actions log settings" "actions log track" "actions log next" "tools tools tools";
          grid-template-rows:auto auto 1fr auto auto auto auto auto}
        .tr-retro .tr-top{grid-area:title}.tr-retro .tr-scene{grid-area:scene;align-self:center}
        .tr-retro .tr-scene-caption{grid-area:caption}
        .tr.tr-retro .tr-log{grid-area:log;height:100%;min-height:110px;contain:size}
        .tr.tr-retro .tr-actions{grid-area:actions;grid-template-columns:1fr;align-content:space-evenly;border:0;border-right:3px double var(--frame)}
        .tr-retro .tr-res{grid-area:supplies;border-top:0}.tr-retro .tr-party{grid-area:crew}
        .tr-retro .tr-settings{grid-area:settings}.tr-retro .tr-track{grid-area:track}.tr-retro .tr-next{grid-area:next}
        .tr-retro .tr-tools{grid-area:tools}
        .tr.tr-retro .tr-modal{grid-area:log;position:relative;inset:auto;background:var(--base);align-items:center;padding:0}
        .tr.tr-retro .tr-box{max-height:clamp(190px,32dvh,330px);position:relative;top:0;max-width:none;border:0;box-shadow:none;padding:8px 12px}
        .tr-retro:has(> .tr-modal) .tr-log{visibility:hidden}
        .tr-retro .tr-shop{padding:2px 0}
        .tr-retro :is(.tr-res,.tr-party,.tr-settings){border-left:2px solid var(--frame)}
      }
      @container (max-width:739px){
        .tr-retro .tr-tools{order:2}
        .tr.tr-retro :is(button,select){min-height:44px}
        .tr.tr-retro .tr-actions{grid-template-columns:repeat(2,1fr)}
        .tr-retro .tr-res{grid-template-columns:repeat(2,minmax(0,1fr));column-gap:12px}
        .tr-retro .tr-res::before{grid-column:1/-1}
      }
    `;
    // One look per adventure: paper, ink, lettering and frame.
    st.textContent += `
      .tr.tr-retro[data-look] { background-color:var(--base); background-image:var(--texture,none); background-size:var(--grain,auto); }
      .tr.tr-retro[data-look=oregon] { --base:#f3e3bd; --ink:#33210f; --frame:#6b3f1d; --edge:#d9a65b; --accent:#8a3a12; --head:Rockwell,"Roboto Slab",Georgia,serif;
        --texture:radial-gradient(ellipse at 12% 8%,#b9853a2e,transparent 40%),radial-gradient(ellipse at 88% 92%,#8a54202e,transparent 45%),repeating-linear-gradient(91deg,#6b3f1d0a 0 2px,transparent 2px 7px); }
      .tr.tr-retro[data-look=rome] { --base:#fff0cb; --ink:#382118; --frame:#63251f; --edge:#cf9a47; --accent:#862e20; --type:Georgia,serif; }
      .tr.tr-retro[data-look=magellan] { --base:#f7e9c8; --ink:#102f39; --frame:#163f51; --edge:#c79951; --accent:#15526a; }
      .tr.tr-retro[data-look=gold] { --base:#f2dfa6; --ink:#2c1c0c; --frame:#3b2a16; --edge:#c8941c; --accent:#7a2e0e; --head:Copperplate,"Copperplate Gothic Light",Rockwell,serif;
        --texture:radial-gradient(#8a5a1426 1px,transparent 1.5px),linear-gradient(#fff3 0,transparent 30%); --grain:7px 7px,100% 100%; }
      .tr.tr-retro[data-look=gold] h3 { text-transform:uppercase; letter-spacing:.08em; }
      .tr.tr-retro[data-look=corps] { --base:#efe6cf; --ink:#2a2118; --frame:#4a2f22; --edge:#9c7a55; --accent:#274a73; --head:Baskerville,"Libre Baskerville",Georgia,serif;
        --texture:repeating-linear-gradient(transparent 0 23px,#274a7326 23px 24px); border:8px solid var(--frame); border-radius:4px 14px 14px 4px; }
      .tr.tr-retro[data-look=corps] h3, .tr.tr-retro[data-look=corps] .tr-scene-caption { font-style:italic; }
      .tr.tr-retro[data-look=zambezi] { --base:#e4e2c4; --ink:#1e2a1b; --frame:#24402a; --edge:#a8863c; --accent:#6b3a16; --head:Didot,"Bodoni 72",Georgia,serif;
        --texture:repeating-linear-gradient(0deg,#24402a0d 0 1px,transparent 1px 4px),repeating-linear-gradient(90deg,#24402a0d 0 1px,transparent 1px 4px); }
      .tr.tr-retro[data-look=earhart] { --base:#1b252b; --ink:#f4e9c9; --frame:#c29a57; --edge:#3c4a53; --accent:#ffb347; --btn:#2a373f; --on-frame:#14181a; --panel:#0e151a; --good:#9fe0a5; --bad:#ff9d86;
        --head:Futura,"Century Gothic",sans-serif; color-scheme:dark;
        --texture:radial-gradient(circle,#c29a57 0 2px,transparent 3px),linear-gradient(160deg,#ffffff12,transparent 40%); --grain:56px 56px,100% 100%; border-radius:18px; }
      .tr.tr-retro[data-look=earhart] h3 { text-transform:uppercase; letter-spacing:.14em; }
      .tr.tr-retro[data-look=mars] { --base:#0d1524; --ink:#d3eef8; --frame:#4cc3d9; --edge:#1b2c46; --accent:#ff9a6c; --btn:#15243c; --on-frame:#06121c; --panel:#08101d; --good:#8ff0b4; --bad:#ff9d9d;
        --type:ui-monospace,"SF Mono",Menlo,monospace; --head:ui-monospace,"SF Mono",Menlo,monospace; color-scheme:dark; border:1px solid var(--frame); border-radius:10px;
        --texture:linear-gradient(#4cc3d914 1px,transparent 1px),linear-gradient(90deg,#4cc3d914 1px,transparent 1px); --grain:22px 22px; font-size:14px; }
      .tr.tr-retro[data-look=silk] { --base:#f6e4c3; --ink:#2b1640; --frame:#1f3a6e; --edge:#c8962f; --accent:#9c2a1b; --head:Palatino,"Palatino Linotype","Book Antiqua",serif;
        --texture:linear-gradient(45deg,#c8962f1f 25%,transparent 25% 75%,#c8962f1f 75%),linear-gradient(45deg,#c8962f1f 25%,transparent 25% 75%,#c8962f1f 75%); --grain:18px 18px;
        border:7px solid var(--frame); outline:3px solid var(--edge); outline-offset:-11px; padding:13px; }
      .tr.tr-retro[data-look=silk] .tr-scene { border-radius:48px 48px 0 0; overflow:hidden; }
      .tr.tr-retro[data-look=sub] { --base:#06232c; --ink:#cdf5e8; --frame:#38a39c; --edge:#0f3c47; --accent:#ffd166; --btn:#0d3640; --on-frame:#04181e; --panel:#031a21; --good:#9ff0c4; --bad:#ffab91;
        --head:"Trebuchet MS",Verdana,sans-serif; color-scheme:dark; border-radius:26px;
        --texture:radial-gradient(circle at 50% -10%,#3fd0c933,transparent 55%),radial-gradient(#cdf5e81f 1px,transparent 2px); --grain:100% 100%,37px 41px; }
      .tr.tr-retro[data-look=sub] .tr-scene { border-radius:40px; overflow:hidden; border:4px solid var(--frame); }
      .tr.tr-retro :is(.tr-res,.tr-party)::before { color:var(--accent); }
      /* The site sets fonts through --font-sans, so each look sets that too. */
      .tr.tr-retro { --font-sans:var(--type); }
      .tr.tr-retro[data-look=gold] { --type:Rockwell,"Roboto Slab","Bookman Old Style",Georgia,serif; }
      .tr.tr-retro[data-look=corps] { --type:Baskerville,"Libre Baskerville",Georgia,serif; }
      .tr.tr-retro[data-look=zambezi] { --type:Georgia,"Times New Roman",serif; }
      .tr.tr-retro[data-look=earhart] { --type:Futura,"Century Gothic","Trebuchet MS",sans-serif; }
      .tr.tr-retro[data-look=silk] { --type:Palatino,"Palatino Linotype","Book Antiqua",serif; }
      .tr.tr-retro[data-look=sub] { --type:"Trebuchet MS",Verdana,sans-serif; }
      .tr.tr-retro :is(h3,h4,h5,.tr-react b,.tr-actions span) { --font-sans:var(--head); }
      .tr.tr-retro :is(.tr-era,.tr-story,.tr-lag,.tr-react li,.tr-react q,details,details p,.tr-satchel div) { --font-sans:Georgia,serif; }
      .tr.tr-retro .tr-news-modal[data-channel=paper] :is(h4,.tr-story) { --font-sans:"Times New Roman",Georgia,serif; }
      .tr.tr-retro .tr-news-modal[data-channel=letter] .tr-story { --font-sans:Baskerville,Georgia,serif; }
      .tr.tr-retro .tr-news-modal[data-channel=telegram] :is(h4,.tr-story) { --font-sans:"American Typewriter","Courier New",monospace; }
      .tr.tr-retro .tr-news-modal[data-channel=transmission] :is(h4,.tr-story,.tr-lag,.tr-react q) { --font-sans:ui-monospace,Menlo,monospace; }
      .tr.tr-retro select { color-scheme:inherit; }
      .tr-era { display:block; font:italic 12px/1.3 Georgia,serif; opacity:.85; }
      .tr-who { font-size:11px; font-weight:400; opacity:.85; }
      .tr-mood { font-size:12px; } .tr-mood.low { color:var(--bad); } .tr-mood.high { color:var(--good); }

      /* News: each way of hearing has its own paper, voice and type. */
      .tr.tr-retro > .tr-modal.tr-news-modal { position:absolute; inset:0; grid-area:auto; background:#160d07d9; display:flex; align-items:flex-start; justify-content:center; padding:12px; z-index:8; overflow:auto; }
      .tr.tr-retro > .tr-news-modal .tr-box { position:relative; top:0; max-height:none; height:auto; overflow:visible; width:100%; max-width:40rem; margin:0 auto; border:0; border-radius:2px; padding:14px 18px; box-shadow:0 14px 40px #0008; }
      .tr.tr-retro:has(> .tr-news-modal) .tr-log { visibility:visible; }
      .tr-retro:has(> .tr-news-modal) { min-height:640px; }
      .tr-via { display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; font:700 12px/1.3 ui-monospace,Menlo,monospace; letter-spacing:.1em; text-transform:uppercase; opacity:.8; }
      .tr.tr-retro .tr-news-modal h4 { font:800 clamp(20px,4.4cqw,30px)/1.12 var(--head); margin:10px 0; text-align:center; color:inherit; }
      .tr.tr-retro .tr-box p.tr-story { font:400 16px/1.55 var(--font-sans,Georgia),serif; margin:0 0 10px; }
      .tr.tr-retro .tr-box p.tr-lag { font:italic 400 13px/1.4 Georgia,serif; border-block:1px solid currentColor; padding:6px 0; margin:0 0 10px; }
      .tr.tr-retro ul.tr-react { list-style:none; margin:0 0 10px; padding:0; }
      .tr-react li { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:2px 10px; padding:6px 0; border-top:1px dotted currentColor; font:400 15px/1.4 Georgia,serif; }
      .tr-react b { font:700 13px/1.3 var(--head); } .tr-react q { grid-column:1/-1; }
      .tr-react .low { color:var(--shift-down,#8f2414); } .tr-react .high { color:var(--shift-up,#14532d); }
      @media (prefers-reduced-motion:no-preference) {
        .tr-react li { animation:tr-in .5s both; } .tr-news-modal .tr-box { animation:tr-drop .35s ease-out both; }
        @keyframes tr-in { from { opacity:0; transform:translateY(6px); } }
        @keyframes tr-drop { from { opacity:0; transform:translateY(-14px) rotate(-1deg); } }
      }
      .tr-news-modal details, .tr-satchel details { font:400 14px/1.5 Georgia,serif; margin:0 0 10px; }
      .tr-news-modal summary, .tr-satchel summary { cursor:pointer; font-weight:700; }
      .tr.tr-retro :is(.tr-news-modal,.tr-satchel) details p { font:400 14px/1.5 Georgia,serif; }
      .tr-news-modal[data-channel] .tr-box { background:#f4efe2; color:#1c1712; color-scheme:light; }
      .tr-news-modal[data-channel=paper] .tr-box { background:repeating-linear-gradient(0deg,#0000000a 0 1px,transparent 1px 3px),#efeadd; font-family:Georgia,serif; border-top:8px double #1c1712; border-bottom:8px double #1c1712; }
      .tr.tr-retro .tr-news-modal[data-channel=paper] h4 { font-family:"Times New Roman",Georgia,serif; text-transform:uppercase; border-block:3px double #1c1712; padding:8px 0; }
      .tr-news-modal[data-channel=paper] .tr-story { column-width:15rem; column-rule:1px solid #1c171266; text-align:justify; hyphens:auto; }
      .tr-news-modal[data-channel=letter] .tr-box { background:repeating-linear-gradient(transparent 0 27px,#3b6ea52e 27px 28px),#f6edd3; color:#22304a; transform:rotate(-.4deg); }
      .tr-news-modal[data-channel=letter] .tr-story { font:italic 17px/28px "Baskerville",Georgia,serif; }
      .tr-news-modal[data-channel=telegram] .tr-box { background:#ecd9a0; border:2px solid #5a4318; outline:6px solid #ecd9a0; }
      .tr-news-modal[data-channel=telegram] :is(h4,.tr-story) { font-family:"American Typewriter","Courier New",monospace !important; text-transform:uppercase; }
      .tr.tr-retro .tr-news-modal[data-channel=radio] .tr-box { background:radial-gradient(circle at 50% 0,#6b3d20,#2a160b 70%); color:#ffe9b8; border-radius:90px 90px 8px 8px; color-scheme:dark; --shift-down:#ffab91; --shift-up:#b4f0b0; }
      .tr.tr-retro .tr-news-modal[data-channel=transmission] .tr-box { background:#04101c; color:#bdf3ff; border:1px solid #4cc3d9; box-shadow:0 0 30px #4cc3d955; color-scheme:dark; --shift-down:#ffab91; --shift-up:#9ff0c4; }
      .tr-news-modal[data-channel=transmission] :is(h4,.tr-story,.tr-lag) { font-family:ui-monospace,Menlo,monospace !important; }
      .tr-news-modal:is([data-channel=rider],[data-channel=talk]) .tr-box { background:radial-gradient(ellipse at 50% 100%,#ffb45a55,transparent 70%),#f3e6c9; border-radius:16px; }
      .tr-news-modal:is([data-channel=rider],[data-channel=talk]) .tr-story::before { content:"“"; font:700 44px/0 Georgia,serif; vertical-align:-14px; margin-right:4px; }
      .tr-news-modal .tr-btns button, .tr-news-modal .tr-btns button:only-child { background:transparent !important; color:inherit !important; border:3px double currentColor !important; box-shadow:none !important; }
      .tr-news-modal .tr-btns button:enabled:hover { background:#8884 !important; }
      .tr-satchel article { border-top:2px solid var(--frame); padding:8px 0; }
      .tr.tr-retro .tr-satchel h5 { margin:0 0 4px; font:700 16px/1.25 var(--head); }
    `;
    document.head.appendChild(st);
  }

  // Original, code-drawn pixel scenery travels with exported games.
  var visual = C.visual || ({ '🚀': 'space', '🐪': 'desert', '🛟': 'ocean' }[C.vehicle]) || 'prairie';
  if (['prairie', 'space', 'desert', 'ocean', 'river', 'flight'].indexOf(visual) < 0) visual = 'prairie';
  var landscape;
  var route = C.landscape || ({'Coloma':'gold','Howland Island':'earhart','Pacific coast':'corps','Kebrabasa rapids':'zambezi'})[C.goalName];
  var LOOKS = ['rome', 'magellan', 'oregon', 'gold', 'corps', 'zambezi', 'earhart', 'mars', 'silk', 'sub'];
  var look = LOOKS.indexOf(C.look) >= 0 ? C.look : LOOKS.indexOf(route) >= 0 ? route :
    ({ prairie: 'oregon', space: 'mars', desert: 'silk', ocean: 'sub', river: 'corps', flight: 'earhart' })[visual];
  function scene() {
    if (landscape) {
      landscape.update();
      el.sceneCaption.textContent = (S.over ? 'JOURNEY ENDED' : 'ON THE TRAIL') + ' / ' + C.start + ' → ' + C.goalName;
      return;
    }
    var enhanced = root.isConnected && typeof TrailLandscape === 'function' && window.trailPhotos &&
      ['gold','earhart','corps','zambezi'].includes(route) && window.IntersectionObserver && window.requestAnimationFrame;

    var palettes = {
      river: ['#ffc985','#fff4bc','#739286','#234d46','#398795'],
      flight: ['#79bedb','#fff4bc','#699aa1','#336d83','#235570'],
      prairie: ['#93c9d0', '#f9edbc', '#728e79', '#344d3c', '#b6a36b'],
      desert: ['#182a4a', '#ffe2a3', '#b68a63', '#795c4b', '#d5ac73'],
      space: ['#101a32', '#f5dba3', '#764d56', '#452f44', '#b57761'],
      ocean: ['#102d48', '#98e3db', '#20516a', '#123e51', '#326673']
    };
    var c = palettes[visual], parts = [];
    function rect(x,y,w,h,color) { parts.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+color+'"/>'); }
    rect(0,0,480,180,c[0]);
    if (visual === 'space' || visual === 'desert' || visual === 'ocean') {
      for (var i=0;i<38;i++) rect((i*71+17)%480,(i*29+9)%105,i%4===0?2:1,1,c[1]);
    }
    rect(386,19,22,22,c[1]); rect(382,23,30,14,c[1]);
    // Broken ridgelines, sunlit slopes and bands of atmospheric haze.
    if (!enhanced && visual !== 'prairie') {
      var rock = mulberry(83);
      for(var layer=0;layer<5;layer++) rect(0,28+layer*17,480,17,'#ffc87a0'+(layer+2));
      for(var n=0;n<2;n++){
        var ridge='M0 150', facets='';
        for(var x=0;x<480;x+=3){
          var u=x+Math.floor(S.miles*(n+1)*.25);
          var y=Math.floor(89+n*32+(18-n*9)*Math.sin(u*.037+n)+6*Math.cos(u*.095)+rock()*4);
          ridge+='V'+y+'h3';
          if(Math.cos(u*.037+n)<-.3) facets+='M'+x+' '+y+'h3v'+Math.floor(3+rock()*10)+'h-3z';
        }
        path(c[2+n],ridge+'V150Z'); path('#ffe6ab29',facets);
      }
    }
    rect(0,143,480,37,c[4]);
    var offset = Math.floor(S.miles * 2) % 48;
    for (var j=0;j<13;j++) { rect(j*48-offset,158+(j%3)*6,14,2,c[3]); rect(j*43-offset,147+(j%2)*4,3,2,c[1]); }
    // Keep art variation independent of the expedition's event dice.
    function path(fill,d) { parts.push('<path fill="'+fill+'" d="'+d+'"/>'); }
    if (!enhanced && visual === 'prairie') {
      parts.length = 0;
      var noise = mulberry(1848);
      ['#477ba1','#548fae','#67a4ba','#83b9c3','#a7caca','#d6d8bc','#ffdaa1'].forEach(function(color,i){
        rect(0,i*14,480,14,color);
      });
      rect(0,98,480,82,'#c9a254');
      [18,64,121,306,421].forEach(function(x,i){
        parts.push('<g transform="translate('+x+' '+(13+(i*19)%38)+')">');
        path('#bfd4cd','M0 12h8V7h8V4h12V0h16v5h8v5h11v4h12v3H0z');
        path('#fff2cd','M6 12V8h11V4h11V0h16v4h7v4H36V6H25v4H13v2z');
        rect(-8,19,43,1,'#ffedc6'); parts.push('</g>');
      });
      for(var band=0;band<3;band++){
        var profile = 'M0 134';
        for(var px=0;px<480;px+=2){
          var u=px+Math.floor(S.miles*(band+1)*.1);
          var top=Math.round(78+band*18+(14-band*4)*Math.sin(u*.032+band*2)+5*Math.cos(u*.079)+noise()*3);
          profile+='V'+top+'h2';
        }
        path(['#83939b','#627d7c','#677547'][band],profile+'V134Z');
      }
      path('#a6a550','M0 116l112 8 101-7 124 9 143-12v41H0z');
      path('#dcb15e','M0 139l155-12 108 7 217-5v51H0z');
      path('#efc580','M0 143l132-3 242 3 106-5v11l-149 4-331-2z');
      for(var i=0;i<210;i++){
        var x=(Math.floor(noise()*480)+480-Math.floor(S.miles*(1+i%3))%480)%480;
        var y=122+Math.floor(noise()*58);
        rect(x,y,2+i%10,1,y<138?'#d8bd65':i%2?'#b17a42':'#ffda89');
        if(y>156 && i%3===0){
          parts.push('<g transform="translate('+x+' '+y+')">');
          path('#686331','M0 0l-4-7 5 4v-8l2 8 5-4-3 7z');
          rect(1,-12,2,4,'#fff0a3'); parts.push('</g>');
        }
      }
      for(var i=0;i<9;i++){
        var x=(i*79+480-offset)%480, y=119+i%4*3;
        parts.push('<g transform="translate('+x+' '+y+')">');
        path('#354f40','M0 0v-5h-8l5-7h-3l5-8h-2l4-9 5 9H4l5 8H6l5 7H3v5z');
        path('#587246','M1-28v11h-4l3-5h-1zM0-16v5h-5z'); parts.push('</g>');
      }
    }
    var backdrop = parts.length;
    if (look === 'magellan') {
      path('#563126','M141 112h193l-26 35H174z');
      rect(158,119,163,5,'#db9b53');
      [184,232,280].forEach(function(x,i){
        var top = i === 1 ? 16 : 35;
        rect(x,top,4,114-top,'#432c26');
        rect(x-23,top+7,50,4,'#54372a');
        parts.push('<path fill="#fff0c4" d="M'+(x-19)+' '+(top+11)+'h40q-10 30 1 57h-41q-9-28 0-57"/>');
        rect(x-1,top+22,5,30,'#ad4230'); rect(x-9,top+29,21,5,'#ad4230');
      });
    } else if (route === 'zambezi' && visual === 'river') {
      parts.push('<path fill="#362c2b" d="M125 132h210l-22 19H152z"/>');
      rect(145,126,174,7,'#c58046'); rect(164,102,122,24,'#efe0b9');
      rect(155,98,140,6,'#704232'); rect(248,66,13,32,'#332d31');
      rect(245,65,19,5,'#a14936');
      for (var k=0;k<6;k++) rect(171+k*19,108,12,12,'#293e42');
      parts.push('<circle cx="186" cy="135" r="18" fill="#8d3d27" stroke="#e0a05e" stroke-width="4"/><path class="wheel" d="M170 135h32M186 119v32M174 123l24 24M174 147l24-24" stroke="#edbc7a" stroke-width="3"/>');
    } else if (visual === 'river') {
      parts.push('<path fill="#432d29" d="M135 132h188l-26 19H156z"/>');
      for (var k=0;k<3;k++) {
        var x=166+k*47;
        rect(x,109,17,24,'#b87343'); rect(x+2,96,13,13,'#623e32');
        rect(x-4,94,24,4,c[1]);rect(x+3,90,11,4,'#805133');rect(x+11,101,2,2,'#1b1a19');
        parts.push('<path stroke="#f3ce88" stroke-width="5" d="M'+(x+22)+' 115l-31 42"/>');
      }
    } else if (visual === 'flight') {
      parts.push('<path fill="#eff5eb" d="M135 73l-9-31h14l22 22h114l24 8v8l-29 6H163z"/><path fill="#b7cdd4" d="M207 70l-34-48h21l58 48-58 52h-21z"/>');
      rect(271,66,13,7,c[3]);
      rect(154,77,133,3,'#b83c2c');
      for(var w=0;w<5;w++) rect(179+w*14,68,7,5,'#2d414d');
      rect(133,58,7,25,'#bb3e2a');
      rect(172,22,21,5,'#bb3e2a'); rect(172,117,21,5,'#bb3e2a');
      [49,91].forEach(function(y){rect(211,y,39,10,'#be4834');rect(250,y-10,3,30,'#30475d');});
    } else if (visual === 'prairie') {
      path('#56332c80','M142 148l25-5h167l16 3-53 3-84-1-38 4z');
      if (look === 'rome') {
        for (var a=-Math.floor(S.miles*2)%48;a<480;a+=48) {
          parts.push('<g transform="translate('+a+' 51)">');
          path('#b16c48','M0 71V0h48v71h-6V36a18 18 0 0 0-36 0v35z');
          rect(0,2,48,4,'#efbc80'); rect(0,11,48,3,'#804532');
          parts.push('</g>');
        }
        rect(0,137,480,17,'#ae9480');
        for(var j=0;j<48;j++) rect(j*21%480,138+8*(j%2),19,6,'#ddc6a5');
        [168,192,216].forEach(function(x){
          parts.push('<g transform="translate('+x+' 81)">');
          path('#733529','M3 0h14v5h-3v5q14 5-4 29Q-8 15 6 10V5H3z');
          path('#e18a46','M7 6h5v6q11 4-2 22Q-3 16 7 12z');
          rect(4,17,12,4,'#923d27'); parts.push('</g>');
        });
      } else {
      // Canvas hoops, forward opening, plank bed and iron tires.
      path('#53372e','M159 115V90l5-12 10-7h43l10 6 6 13v25z');
      path('#c09869','M161 110V90l6-12 8-5h41l10 7 5 10v20z');
      [161,178,195].forEach(function(x){
        parts.push('<g transform="translate('+x+' 73)">');
        path('#f4dfaf','M0 34V17L5 5 13 0h15l-7 7-4 12v16z');
        path('#fff7d4','M2 20L6 6 13 1h12l-6 5-9 3z');
        path('#d3b384','M1 33l15-7v8z'); parts.push('</g>');
      });
      path('#493331','M214 110V89l4-9 7 4 4 9v17z');
      }
      rect(157,110,82,24,'#61372b');
      for(var i=0;i<4;i++) rect(160,111+i*5,77,4,i?'#a85e36':'#ecaa57');
      [162,198,231].forEach(function(x){rect(x,111,3,23,'#493537');rect(x,113,2,2,'#ffcf89');});
      rect(233,128,89,3,'#58332a');
      [177,219].forEach(function(x){
        parts.push('<g class="wheel"><circle cx="'+x+'" cy="138" r="10" fill="#573427" stroke="#251d1b" stroke-width="3"/><path d="M'+x+' 129v18m-9-9h18m-15-6l12 12m0-12l-12 12" stroke="#edba76" stroke-width="2"/>');
        rect(x-2,136,5,5,'#362831');rect(x-1,137,2,2,'#ffc375');parts.push('</g>');
      });
      [262,306].forEach(function(x,i){
        parts.push('<g transform="translate('+x+' 116)">');
        path('#4b302b','M2 8l-4 15 4-3 2-7 6 5 3 12h4l-2-14h9l6 14h4l-4-18z');
        path(i?'#b97042':'#dfb97b','M0 8l4-6h15l5-4h7l6 7-6 10-5 2-2 12h-4l1-11H9L6 29H2l2-13z');
        path('#ffdf9d','M3 6l2-3h15l5-4h5l-5 5-12 2z');
        path('#71402e','M4 9l6 3 9-3-3 7H9l-4 5z');
        path('#432f2b','M26 0l4-3 4 18-4 2z');
        path('#f5d69a','M32 3l-5-4-1-6 4 5 7 1 6-5-2 7-3 2 5 8-7 2-5-6z');
        rect(35,4,2,2,'#291f27');rect(37,10,7,4,'#593934');
        rect(2,28,5,3,'#392932');rect(20,28,5,3,'#392932');parts.push('</g>');
      });
    } else if (visual === 'desert') {
      [175,240,305].forEach(function(x){rect(x,118,37,16,'#d6b17b');rect(x+7,111,15,10,'#d6b17b');rect(x+32,101,7,23,'#d6b17b');rect(x+34,99,14,8,'#d6b17b');rect(x+4,133,4,14,'#d6b17b');rect(x+28,133,4,14,'#d6b17b');rect(x+8,118,19,10,'#a34d40');rect(x+42,102,2,2,'#182a4a');});
      rect(209,126,31,1,c[1]);rect(274,126,31,1,c[1]);
    } else if (visual === 'space') {
      rect(175,82,92,26,'#d7dfdc');rect(185,76,60,38,'#d7dfdc');rect(250,87,27,16,'#f5dba3');rect(205,83,16,14,'#447d92');rect(209,86,8,7,'#93c9d0');rect(180,69,25,7,'#a8524c');rect(180,114,25,7,'#a8524c');rect(162,86,13,18,'#a8524c');rect(145-(S.day%3)*4,90,17,10,'#efb65c');rect(136-(S.day%3)*4,93,9,4,'#f9edbc');
    } else {
      rect(174,84,113,35,'#ddb756');rect(182,77,94,49,'#ddb756');rect(196,65,28,12,'#ddb756');rect(206,55,7,12,'#ddb756');rect(206,53,22,5,'#ddb756');[202,230,258].forEach(function(x){rect(x,91,16,16,'#102d48');rect(x+3,94,10,10,'#98e3db');});rect(164,87,10,28,'#98a5a4');rect(155,99,9,4,'#98a5a4');
      for(var b=0;b<5;b++) rect(144-b*19,90-((S.day*3+b*13)%45),3,3,'#98e3db');
      [40,94,375,430].forEach(function(x){rect(x,137,4,15,c[1]);rect(x-5,130,4,13,c[1]);rect(x+5,126,4,17,c[1]);});
    }
    if (visual === 'flight') {
      path('#829baa','M154 80h132l-18 6H163zM174 122l64-55 14 3-58 52z');
      path('#fffef2','M133 45h5l23 20h108l6 2H158zM178 27h5l36 39h-7z');
      rect(174,117,20,5,'#bd4631'); rect(173,22,21,5,'#bd4631');
      [49,91].forEach(function(y){
        rect(211,y+7,37,4,'#813631'); rect(214,y+1,30,2,'#ff9963');
        rect(242,y,5,11,'#394550'); rect(247,y+3,8,5,'#d1dbd6');
      });
      rect(278,66,2,7,'#e3e5d8');
    } else if (visual === 'river') {
      path('#975335', route === 'zambezi' ? 'M208 134h107l-5 4H208zM207 142h98l-5 4H207z' : 'M140 134h175l-5 4H145zM150 142h155l-5 4H154z');
      rect(205,149,91,2,'#da9055');
      if(route==='zambezi'){
        rect(161,104,127,3,'#bd926e');rect(249,71,3,27,'#82584b');
        for(var i=0;i<13;i++) rect(211+i*8,118,2,11,'#f6e4b8');
        rect(210,118,100,2,'#84432a');rect(183,132,7,7,'#402b2a');
      } else {
        [166,213,260].forEach(function(x,i){
          rect(x,109,17,22,['#a2442a','#546b70','#986036'][i]);
          rect(x,109,4,22,'#34232c77'); rect(x+2,97,13,3,'#382829');
          rect(x+10,104,7,3,'#cb895f');rect(x+3,111,8,11,'#ddaa72');
          rect(x+9,118,10,5,'#eec493');
          parts.push('<path stroke="#ffdc90" stroke-width="4" d="M'+(x+22)+' 115l-31 42"/>');
        });
      }
    } else if (visual === 'space') {
      path('#758598','M175 99h70l22-4v13h-22v6h-60v-6h-10z');
      rect(186,78,56,3,'#fff8e3');rect(232,82,3,28,'#9faeb4');
      rect(179,87,8,16,'#834046');rect(152,90,21,8,'#ffb24d');rect(159,92,14,4,'#fff7bc');
      rect(251,88,20,3,'#fffdee');rect(204,102,20,2,'#3c475d');
    } else if (visual === 'ocean') {
      path('#a96532','M174 107h113v12h-11v7h-94v-7h-8z');
      rect(185,79,87,4,'#fff1a1');rect(197,67,25,3,'#fff1a1');
      rect(188,118,79,3,'#723f36');
      [202,230,258].forEach(function(x){
        rect(x-2,89,20,20,'#975631');rect(x,91,16,16,'#18384b');
        rect(x+2,93,12,10,'#377c90');rect(x+3,94,7,3,'#afeadd');
      });
    } else if (visual === 'desert') {
      [175,240,305].forEach(function(x){
        parts.push('<g transform="translate('+x+' 118)">');
        path('#995737','M0 10h7v3h21l5-6 2 9H0zM7 16l7 12h4l-6-12zM26 16l9 12h4l-7-12z');
        path('#edbd7b','M0 4l6-6 5-6h8l5 7 8 1 1-12 4 4-1 13H0z');
        rect(8,0,20,11,'#9b3731');rect(8,7,20,2,'#f8b953');
        rect(36,-18,2,2,'#342631');rect(43,-14,6,2,'#794035');
        rect(4,27,6,3,'#5c3b31');rect(28,27,6,3,'#5c3b31');parts.push('</g>');
      });
    }
    el.scene.innerHTML = '<svg viewBox="0 0 480 180" role="img" aria-label="'+(look === 'rome' ? 'Oil cart passing a Roman aqueduct' : look === 'magellan' ? 'Three-masted sailing ship' : {flight:'Twin-engine airplane in flight',river:'A crew paddling a river boat',prairie:'A covered wagon and oxen crossing the prairie',desert:'A camel caravan crossing the desert',space:'A spacecraft approaching Mars',ocean:'A submarine exploring the deep sea'}[visual])+'" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">'+parts.join('')+'</svg>';
    if (enhanced) {
      var svg = el.scene.querySelector('svg');
      if (route === 'zambezi') svg.setAttribute('aria-label','A paddle steamer on the Zambezi');
      landscape = TrailLandscape(el.scene, route, function () { return S; }, window.trailPhotos(route));
      if (landscape) svg.innerHTML = parts.slice(backdrop).join('');
    }
    el.sceneCaption.textContent = (S.over ? 'JOURNEY ENDED' : 'ON THE TRAIL') + ' / ' + (C.start || 'Departure') + ' → ' + (C.goalName || 'Destination');
  }

  // ---- state ----
  var S, timers = [], destroyed = false;
  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function h(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function fmt(n) { return String(r1(n)); }
  function pick(a) { return a[Math.floor(rng() * a.length)]; }
  function alive() { var o = []; S.hp.forEach(function (v, i) { if (v > 0) o.push(i); }); return o; }
  function say(t, cls) { S.log.unshift({ t: 'Day ' + S.day + ': ' + t, c: cls || '' }); if (S.log.length > 60) S.log.pop(); }
  function hurt(i, n) {
    if (S.hp[i] <= 0) return;
    S.hp[i] = Math.max(0, Math.min(100, S.hp[i] + n));
    if (S.hp[i] === 0) { say(C.party[i] + ' has died.', 'bad'); cheerAll(-18); }
  }
  function newGame() {
    S = { day: 1, miles: 0, res: {}, hp: C.party.map(function () { return 100; }), pace: 0, ration: 0, idx: 0, mood: C.party.map(function () { return startMood; }), newsIdx: 0, heard: [], log: [], over: false, modal: false, auto: false };
    rkeys.forEach(function (k) { S.res[k] = R[k].start; });
    say('Your journey begins' + (C.start ? ' in ' + C.start : '') + '. ' + (C.goalName ? 'Goal: ' + C.goalName + '.' : ''));
    draw();
    later(checkNews, 0);
    if (hasMoney && sellable.length) shop({ name: C.start || 'the starting point', markup: 1, departure: true }, 'Outfit your crew');
  }

  // ---- mood ----
  function moodWord(v) { return v >= 75 ? 'Hopeful' : v >= 45 ? 'Steady' : v >= 25 ? 'Uneasy' : 'Despairing'; }
  function cheer(i, n) { S.mood[i] = Math.max(0, Math.min(100, S.mood[i] + n)); }
  function cheerAll(n) { alive().forEach(function (i) { cheer(i, n); }); }
  function moodAverage() { var a = alive(); return a.length ? a.reduce(function (s, i) { return s + S.mood[i]; }, 0) / a.length : startMood; }

  // ---- news from the wider world ----
  var soundOn = false, audio;
  var VIA = { paper: 'Newspaper', letter: 'A letter', telegram: 'Telegram', radio: 'On the radio', rider: 'From a passing rider', talk: 'Word of mouth', transmission: 'Incoming transmission' };
  // Synthesised so exported games need no sound files.
  function cue(channel) {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!soundOn || !Ctx) return;
    audio = audio || new Ctx(); audio.resume();
    var now = audio.currentTime;
    function tone(at, hz, length, type) {
      var o = audio.createOscillator(), g = audio.createGain(); o.type = type || 'sine'; o.frequency.value = hz;
      g.gain.setValueAtTime(0.09, now + at); g.gain.exponentialRampToValueAtTime(0.001, now + at + length);
      o.connect(g); g.connect(audio.destination); o.start(now + at); o.stop(now + at + length);
    }
    function hiss(at, length, hz) {
      var buf = audio.createBuffer(1, Math.ceil(audio.sampleRate * length), audio.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      var src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
      src.buffer = buf; f.type = 'bandpass'; f.frequency.value = hz; g.gain.value = 0.12;
      src.connect(f); f.connect(g); g.connect(audio.destination); src.start(now + at);
    }
    var i;
    if (channel === 'paper' || channel === 'letter') { hiss(0, 0.25, 3200); hiss(0.3, 0.18, 2600); }
    else if (channel === 'telegram') for (i = 0; i < 9; i++) tone(i * 0.11, 720, i % 3 ? 0.05 : 0.09, 'square');
    else if (channel === 'radio') { hiss(0, 0.9, 1400); tone(0.55, 392, 0.3); tone(0.85, 523, 0.45); }
    else if (channel === 'transmission') { tone(0, 880, 0.12); tone(0.2, 880, 0.12); tone(0.4, 1320, 0.4); }
    else if (channel === 'rider') for (i = 0; i < 8; i++) tone(i * 0.14 + (i % 2) * 0.04, 90, 0.08, 'triangle');
    else { tone(0, 294, 0.5, 'triangle'); tone(0.18, 370, 0.6, 'triangle'); }
  }
  function checkNews() {
    if (destroyed || !S || S.over || S.modal) return;
    var n = NEWS[S.newsIdx];
    if (!n || S.miles < n.at) return;
    S.newsIdx++; S.heard.push(n); S.auto = false;
    showNews(n);
  }
  function lagLine(n) { return (n.happened ? 'It happened ' + n.happened + '. ' : '') + (n.heard ? 'You are hearing it: ' + n.heard + '.' : ''); }
  function realHistory(n, open) {
    var d = h('details'); d.open = !!open; d.appendChild(h('summary', null, 'What really happened'));
    d.appendChild(h('p', null, n.fact));
    if (n.search) d.appendChild(h('p', null, 'Check it with a second source. Search: “' + n.search + '”.'));
    return d;
  }
  function showNews(n) {
    var shifts = [];
    alive().forEach(function (i) { var r = (n.react || [])[i]; if (r) { cheer(i, r[0]); shifts.push({ i: i, by: r[0], line: r[1] }); } });
    say('NEWS — ' + n.headline, 'news');
    var choices = n.choices && n.choices.length ? n.choices : [{ label: 'Carry the news with you' }];
    var m = modal(n.headline, n.body || '', choices.map(function (o) {
      var cost = o.food ? ' · −' + o.food + ' ' + R.food.label : '';
      var mood = o.mood ? ' · mood ' + (o.mood > 0 ? '+' : '') + o.mood : '';
      return { label: o.label + cost + mood, disabled: S.res.food < (o.food || 0), fn: function () {
        S.res.food = r1(S.res.food - (o.food || 0));
        cheerAll(o.mood || 0);
        say(o.label + '.', o.mood < 0 ? 'bad' : 'good');
        m.close();
        el.go.focus({ preventScroll: true });
      } };
    }));
    var wrap = m.box.parentNode;
    wrap.className += ' tr-news-modal'; wrap.dataset.channel = VIA[n.channel] ? n.channel : 'talk';
    var via = h('div', 'tr-via'); via.appendChild(h('span', null, VIA[n.channel] || VIA.talk)); via.appendChild(h('span', null, n.heard || ''));
    m.box.insertBefore(via, m.box.firstChild);
    m.text.className = 'tr-story';
    if (n.happened || n.heard) m.body.appendChild(h('p', 'tr-lag', lagLine(n)));
    var list = h('ul', 'tr-react'); list.setAttribute('aria-label', 'How your travelers take it');
    shifts.forEach(function (r, k) {
      var li = h('li'); li.style.animationDelay = (0.5 + k * 0.45) + 's';
      li.appendChild(h('b', null, C.party[r.i]));
      li.appendChild(h('span', r.by < 0 ? 'low' : r.by > 0 ? 'high' : '', (r.by > 0 ? '▲ ' : r.by < 0 ? '▼ ' : '') + moodWord(S.mood[r.i])));
      li.appendChild(h('q', null, r.line)); list.appendChild(li);
    });
    m.body.appendChild(list);
    if (n.fact) m.body.appendChild(realHistory(n));
    var snd = h('button', 'alt', soundOn ? 'News sounds: on' : 'News sounds: off'); snd.type = 'button';
    snd.onclick = function () { soundOn = !soundOn; snd.textContent = 'News sounds: ' + (soundOn ? 'on' : 'off'); cue(n.channel); };
    m.body.appendChild(snd);
    var first = m.row.querySelector('button:not(:disabled)');
    if (first) first.focus({ preventScroll: true });
    cue(n.channel);
    wrap.scrollTop = 0;
    if (wrap.scrollIntoView && root.isConnected && S.day > 1) wrap.scrollIntoView({ block: 'nearest' });
  }
  function showSatchel() {
    if (S.modal) return;
    S.auto = false;
    var m = modal('News you have heard', S.heard.length ? 'Newest first. Each one reached you late, some by days and some by years.' : 'No news has reached you yet.', [{ label: 'Back to the trail', fn: function () { m.close(); } }]);
    m.body.className = 'tr-satchel';
    S.heard.slice().reverse().forEach(function (n) {
      var a = h('article'); a.appendChild(h('h5', null, n.headline)); a.appendChild(h('div', null, lagLine(n)));
      if (n.fact) a.appendChild(realHistory(n));
      m.body.appendChild(a);
    });
  }

  // ---- UI ----
  var el = {};
  function build() {
    root.replaceChildren();
    var box = h('div', 'tr tr-retro'); box.dataset.visual = visual; box.dataset.route = route || visual; box.dataset.look = look; root.appendChild(box); el.box = box;
    var top = h('div', 'tr-top'); top.appendChild(h('h3', null, C.title)); el.day = h('span'); top.appendChild(el.day); box.appendChild(top);
    if (C.era) top.firstChild.appendChild(h('small', 'tr-era', C.era));
    // 16-pixel trail badges. Use fixed geometry only, never student text.
    var badges = {
      prairie:'M7 0h2v5h3v2H9v2h5v2H9v5H7v-5H2V9h5V7H4V5h3zM2 2h3v3H2zM11 2h3v3h-3zM0 6h3v3H0zM13 6h3v3h-3z',
      desert:'M0 13h2v-3h2V7h2v3h2v3h2v-2h2v2h4v2H0zM10 1h4v1h1v4h-1v1h-4V6H9V2h1z',
      ocean:'M7 0h2v2h2v4H9v7h2v-2h-1V9h6v5h-2v-1h-1v2h-3v1H6v-1H3v-2H2v1H0V9h6v2H5v2h2V6H5V2h2zM7 3v2h2V3z',
      space:'M6 2h2V0h2v2h2v3h1v6H5V5h1zM8 5v3h3V5zM2 9h2v5H2zM14 9h2v5h-2zM7 12h4v2h-1v2H8v-2H7z',
      flight:'M7 0h2v2h1v4h2v1h2v1h2v2h-6v3h2v2H4v-2h2v-3H0V8h2V7h2V6h2V2h1z',
      river:'M7 0h2v3h2v2h2v2h-3v2h3v2h2v2H9v3H7v-3H1v-2h2V9h3V7H3V5h2V3h2z',
      zambezi:'M1 14h2v-3H2V6h2V4h3V2h4V1h5v5h-1v4h-2v2h-3v2H5v2H1zM5 11h2V9h2V7h2V5H9v2H7v2H5z',
      gold:'M1 11h2V7h5V3h5v4h1v3h2v4H0v-3zM2 1h1v2h2v1H3v2H2V4H0V3h2z'
    };
    var badge = route === 'gold' || route === 'zambezi' ? route : visual;
    top.firstChild.insertAdjacentHTML('afterbegin','<svg class="tr-emblem" aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill-rule="evenodd" d="'+badges[badge]+'"/></svg>');
    el.scene = h('div', 'tr-scene'); box.appendChild(el.scene);
    el.sceneCaption = h('div', 'tr-scene-caption'); box.appendChild(el.sceneCaption);
    el.track = h('div', 'tr-track'); box.appendChild(el.track);
    LM.forEach(function (l) { var d = h('span', 'tr-dot ' + (l.type || '')); d.style.left = (l.at / C.goalMiles * 100) + '%'; d.title = l.name + ' (' + l.at + ' ' + unit + ')'; l._dot = d; el.track.appendChild(d); });
    el.car = h('span', 'tr-car', '▼'); el.track.appendChild(el.car);
    el.next = h('div', 'tr-next'); box.appendChild(el.next);
    el.res = h('div', 'tr-res'); box.appendChild(el.res);
    el.party = h('div', 'tr-party'); box.appendChild(el.party);
    var ctl = h('div', 'tr-ctl tr-settings'); box.appendChild(ctl);
    var l1 = h('label', null, 'Pace'); el.pace = h('select'); l1.htmlFor = el.pace.id = 'tr-pace-' + Math.floor(Math.random() * 1e6);
    PACES.forEach(function (p, i) { var o = h('option', null, p.label + ' (' + p.miles + '/day)'); o.value = i; el.pace.appendChild(o); });
    el.pace.onchange = function () { S.pace = +el.pace.value; };
    var l2 = h('label', null, visual === 'flight' ? 'Fuel' : 'Rations'); el.ration = h('select'); l2.htmlFor = el.ration.id = 'tr-ration-' + Math.floor(Math.random() * 1e6);
    RATIONS.forEach(function (p, i) { var o = h('option', null, p.label + ' (' + p.per + ' each)'); o.value = i; el.ration.appendChild(o); });
    el.ration.onchange = function () { S.ration = +el.ration.value; };
    ctl.appendChild(l1); ctl.appendChild(el.pace); ctl.appendChild(l2); ctl.appendChild(el.ration);
    var btns = h('div', 'tr-ctl tr-actions'); box.appendChild(btns);
    function command(label,art) {
      var button = h('button', 'alt');
      button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" shape-rendering="crispEdges">'+art+'</svg>';
      button.appendChild(h('span', null, label));
      return button;
    }
    el.go = command('Travel','<path fill="#396374" d="M3 11h18v2H3zM11 3h2v18h-2zM5 5l9 5 5 9-9-5z"/><path fill="#ac3524" d="M20 4l-6 10-4-4z"/><path fill="#c8a451" d="M4 20l6-10 4 4z"/>'); el.go.type = 'button'; el.go.onclick = function () { S.auto = false; travel(); };
    el.auto = command('Auto-travel','<path fill="#86542d" d="M10 3h3v18h-3z"/><path fill="#bb4224" d="M4 5h13l4 3-4 3H4z"/><path fill="#527549" d="M18 12H6l-3 3 3 3h12z"/>'); el.auto.type = 'button'; el.auto.onclick = function () { S.auto = !S.auto; if (S.auto) autoStep(); draw(); };
    el.rest = command('Rest','<path fill="#303b62" d="M4 11l4-6 8-1-4 5 1 6 6 1-5 4-7-2z"/><path fill="#dc8a27" d="M17 5h2v2h2v2h-2v2h-2V9h-2V7h2z"/>'); el.rest.type = 'button'; el.rest.onclick = function () { S.auto = false; dayPass('rest'); };
    btns.appendChild(el.go); btns.appendChild(el.auto); btns.appendChild(el.rest);
    if (HUNT) { el.hunt = command(HUNT.label,'<path fill="#754222" d="M5 14h14v4H5zM4 8h4v7H4zM3 6h2v3H3zM7 5h2v4H7zM6 17h2v4H6zM16 17h2v4h-2zM17 12h4v3h-4z"/><path fill="#b88648" d="M8 12h8v4H8z"/>'); el.hunt.type = 'button'; el.hunt.onclick = function () { S.auto = false; startHunt(); }; btns.appendChild(el.hunt); }
    if (hasMood) { el.satchel = command('News','<path fill="#5b3b23" d="M3 5h18v15H3z"/><path fill="#fff1c4" d="M5 7h14v11H5z"/><path fill="#8a2f18" d="M7 9h10v2H7z"/><path fill="#5b3b23" d="M7 13h4v3H7zM13 13h4v1h-4zM13 15h4v1h-4z"/>'); el.satchel.type = 'button'; el.satchel.onclick = showSatchel; btns.appendChild(el.satchel); }
    root.style.containerType = 'inline-size';
    el.log = h('div', 'tr-log'); el.log.setAttribute('role', 'log'); el.log.setAttribute('aria-live', 'polite'); box.appendChild(el.log);
  }
  function draw() {
    if (destroyed) return;
    scene();
    el.day.textContent = 'Day ' + S.day + (deadline < 9999 ? ' of ' + deadline : '');
    el.track.style.setProperty('--progress', (S.miles / C.goalMiles * 100) + '%');
    el.car.style.left = Math.min(100, S.miles / C.goalMiles * 100) + '%';
    LM.forEach(function (l, i) { l._dot.classList.toggle('done', i < S.idx); });
    var nx = LM[S.idx];
    el.next.textContent = Math.round(S.miles) + ' of ' + C.goalMiles + ' ' + unit + '.  ' +
      (nx ? 'Next: ' + nx.name + ' in ' + Math.max(0, Math.round(nx.at - S.miles)) + '.' : 'Next: ' + (C.goalName || 'the finish') + ' in ' + Math.max(0, Math.round(C.goalMiles - S.miles)) + '.');
    el.res.replaceChildren();
    rkeys.forEach(function (k) { var chip = h('span', 'tr-chip', (R[k].icon || '') + ' ' + R[k].label + ' ');
      chip.appendChild(h('b', null, fmt(S.res[k])));
      el.res.appendChild(chip); });
    el.party.replaceChildren();
    C.party.forEach(function (n, i) {
      var p = h('div', 'tr-p' + (S.hp[i] <= 0 ? ' dead' : '')); p.appendChild(h('div', null, (S.hp[i] <= 0 ? '🪦 ' : '') + n + ' · ' + S.hp[i]));
      var bar = h('div', 'tr-hp'); var fill = h('i'); fill.style.width = S.hp[i] + '%'; if (S.hp[i] < 35) fill.style.background = '#dc2626'; bar.appendChild(fill); p.appendChild(bar);
      if (C.crew && C.crew[i]) p.appendChild(h('div', 'tr-who', C.crew[i]));
      if (hasMood && S.hp[i] > 0) p.appendChild(h('div', 'tr-mood' + (S.mood[i] < 45 ? ' low' : S.mood[i] >= 75 ? ' high' : ''), 'Mood: ' + moodWord(S.mood[i])));
      el.party.appendChild(p);
    });
    el.log.replaceChildren();
    S.log.slice(0, 14).forEach(function (l) { el.log.appendChild(h('div', l.c, l.t)); });
    var busy = S.over || S.modal;
    el.go.disabled = el.rest.disabled = el.auto.disabled = busy;
    if (el.hunt) el.hunt.disabled = busy;
    if (el.satchel) { el.satchel.disabled = S.modal; el.satchel.lastChild.textContent = 'News (' + S.heard.length + ')'; }
    el.auto.lastChild.textContent = S.auto ? 'Stop auto' : 'Auto-travel';
    el.auto.setAttribute('aria-pressed', String(S.auto));
    el.pace.value = S.pace; el.ration.value = S.ration;
  }

  // ---- modal ----
  function modal(title, text, buttons) {
    S.modal = true; draw();
    var m = h('div', 'tr-modal'); m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', title);
    var b = h('div', 'tr-box'); b.appendChild(h('h4', null, title));
    var p = h('p', null, text); b.appendChild(p);
    var body = h('div'); b.appendChild(body);
    var row = h('div', 'tr-btns'); b.appendChild(row);
    (buttons || []).forEach(function (bt) {
      var x = h('button', bt.alt ? 'alt' : null, bt.label); x.type = 'button'; if (bt.disabled) x.disabled = true;
      x.onclick = function () { bt.fn(); }; row.appendChild(x);
    });
    m.appendChild(b); el.box.appendChild(m);
    var first = row.querySelector('button:not(:disabled)'); if (first) first.focus();
    return { box: b, text: p, body: body, row: row, close: function () { if (m.parentNode) m.parentNode.removeChild(m); S.modal = false; draw(); later(checkNews, 0); } };
  }

  // ---- one day ----
  function foodNeed() { return RATIONS[S.ration].per * alive().length; }
  function dayPass(mode) {
    if (S.over || S.modal) return;
    var al = alive(), rt = RATIONS[S.ration], ps = PACES[S.pace];
    var need = r1(rt.per * al.length);
    if (visual === 'flight' && S.res.food < need) {
      finish(false, 'Too little fuel for this leg.', 0);
      draw();
      return;
    }
    if (S.res.food >= need) { S.res.food = r1(S.res.food - need); al.forEach(function (i) { hurt(i, rt.health + (mode === 'rest' ? 8 : 0)); }); if (mode === 'rest') cheerAll(3); }
    else { S.res.food = 0; say('Out of ' + R.food.label.toLowerCase() + '! Everyone is suffering.', 'bad'); al.forEach(function (i) { hurt(i, -12); }); cheerAll(-6); }
    // Time takes the edge off: low spirits creep back toward where they started.
    al.forEach(function (i) { if (S.mood[i] < startMood) cheer(i, 2); });
    // Spirits show in the body: worry wears people down, hope holds them up.
    if (hasMood) al.forEach(function (i) { if (S.mood[i] < 25) hurt(i, -2); else if (S.mood[i] >= 75) hurt(i, 1); });
    if (mode === 'travel') {
      al.forEach(function (i) { hurt(i, -ps.cost); });
      var stop = LM[S.idx] ? LM[S.idx].at : C.goalMiles;
      var heart = hasMood && moodAverage() < 35 ? 0.85 : 1;
      S.miles = Math.min(S.miles + ps.miles * (0.8 + rng() * 0.4) * heart, stop, C.goalMiles);
    }
    if (rng() < (mode === 'travel' ? eventChance : eventChance / 2) && alive().length) runEvent();
    S.day++;
    if (!endCheck()) { landmarkCheck(); checkNews(); }
    draw();
  }
  function travel() { dayPass('travel'); }
  function autoStep() {
    if (destroyed) return;
    if (!S.auto || S.over || S.modal) { S.auto = false; draw(); return; }
    var before = S.log.length ? S.log[0].t : '', logLen = S.log.length;
    travel();
    if (S.log[0] && S.log[0].t !== before) S.auto = false;
    draw();
    if (S.auto) later(autoStep, 420);
  }
  function summary(eff) {
    var parts = [];
    Object.keys(eff).forEach(function (k) {
      var v = eff[k], name = k === 'health' ? 'health' : k === 'days' ? (v === 1 ? 'day' : 'days') : k === 'miles' ? unit : R[k].label;
      parts.push((v > 0 ? '+' : '') + v + ' ' + name);
    });
    return parts.length ? ' (' + parts.join(', ') + ')' : '';
  }
  function runEvent() {
    if (!EVENTS.length) return;
    var total = EVENTS.reduce(function (s, e) { return s + e.weight; }, 0), roll = rng() * total, ev = EVENTS[EVENTS.length - 1];
    for (var n = 0; n < EVENTS.length; n++) { roll -= EVENTS[n].weight; if (roll <= 0) { ev = EVENTS[n]; break; } }
    var who = pick(alive()), eff = ev.effects || {}, fixed = false;
    var text = ev.text.replace('{who}', C.party[who]);
    if (ev.fixWith && S.res[ev.fixWith] >= 1) { S.res[ev.fixWith] -= 1; fixed = true; text += ' You used a spare (' + R[ev.fixWith].label + ') and lost no time!'; }
    var bad = false;
    Object.keys(eff).forEach(function (k) {
      var v = eff[k];
      if (v < 0 || (k === 'days' && v > 0)) bad = true;
      if (k === 'health') { if (ev.everyone) alive().forEach(function (i) { hurt(i, v); }); else hurt(who, v); }
      else if (k === 'days') { if (!fixed) { S.day += v; S.res.food = Math.max(0, r1(S.res.food - foodNeed() * v)); } }
      else if (k === 'miles') { if (!fixed) S.miles = Math.max(0, S.miles + v); }
      else S.res[k] = Math.max(0, r1(S.res[k] + v));
    });
    say(text + (fixed ? '' : summary(eff)), fixed ? 'good' : (bad ? 'bad' : 'good'));
    cheerAll(fixed || !bad ? 3 : -3);
    S.auto = false;
  }

  // ---- landmarks ----
  function landmarkCheck() {
    var l = LM[S.idx];
    if (!l || S.miles < l.at) return;
    S.idx++;
    if (l.type === 'decision') {
      S.auto = false;
      var prompt = modal(l.name, l.text, l.options.map(function (o) {
        var label = o.label + (o.days ? ' · +' + o.days + ' days' : '') +
          (o.food ? ' · −' + o.food + ' ' + R.food.label : '');
        return { label: label, disabled: S.res.food < o.food, fn: function () {
          S.day += o.days;
          S.res.food -= o.food;
          say(l.name + ' — ' + label);
          prompt.close();
          endCheck();
          draw();
          if (!S.over) el.go.focus({ preventScroll: true });
        }};
      }));
    }
    else if (l.type === 'shop') { say('You reached ' + l.name + '.'); shop(l, l.name); }
    else if (l.type === 'river') { say('You reached ' + l.name + '.'); river(l); }
    else {
      say('You reached ' + l.name + '. ' + (l.text || ''), 'good');
      var m = modal(l.name, l.text || 'You made it this far.', [{ label: 'Continue', fn: function () { m.close(); } }]);
    }
  }
  function shop(l, title) {
    var markup = l.markup || 1;
    var m = modal(title, l.departure ? 'Keep your starting gear or stock up before leaving ' + l.name + '.' : (l.text ? l.text + ' ' : '') + 'Buy supplies' + (markup > 1 ? ' (prices are higher out here).' : '.'), []);
    function paint() {
      m.body.replaceChildren();
      m.body.appendChild(h('p', null, (R.money.icon || '') + ' ' + R.money.label + ': ' + fmt(S.res.money)));
      sellable.forEach(function (k) {
        var lot = R[k].lot || 1, cost = r1(R[k].price * lot * markup);
        var row = h('div', 'tr-shop'); row.appendChild(h('span', null, R[k].label + ': ' + fmt(S.res[k])));
        var b = h('button', 'alt', 'Buy ' + lot + ' · ' + cost); b.type = 'button'; b.disabled = S.res.money < cost;
        b.onclick = function () { S.res.money = r1(S.res.money - cost); S.res[k] = r1(S.res[k] + lot); paint(); draw(); S.modal = true; };
        row.appendChild(b); m.body.appendChild(row);
      });
    }
    paint();
    var done = h('button', null, l.departure ? '▶ Start journey' : 'Continue journey'); done.type = 'button'; done.onclick = function () { m.close(); };
    m.row.appendChild(done); done.focus();
  }
  function river(l) {
    var depth = l.depth || 3, ferry = l.ferry != null ? l.ferry : depth * 8;
    function cross(risk, days, label) {
      S.day += days;
      if (rng() < risk) {
        S.res.food = Math.floor(S.res.food / 2); hurt(pick(alive()), -25);
        say(label + ': it went badly. Half your ' + R.food.label.toLowerCase() + ' was lost and someone was hurt.', 'bad'); cheerAll(-8);
      } else { say(label + ': you got across safely.', 'good'); cheerAll(4); }
      m.close(); endCheck(); draw();
    }
    var m = modal(l.name, (l.text ? l.text + ' ' : '') + 'The danger here is level ' + depth + '. How will you get across?', []);
    function add(label, fn, disabled) { var b = h('button', null, label); b.type = 'button'; b.disabled = !!disabled; b.onclick = fn; m.row.appendChild(b); return b; }
    add(W.ford + ' (free, ' + Math.round(Math.min(0.9, depth * 0.12) * 100) + '% risk)', function () { cross(Math.min(0.9, depth * 0.12), 0, W.ford); });
    add(W.float + ' (1 day, ' + Math.round(Math.min(0.9, depth * 0.05 + 0.05) * 100) + '% risk)', function () { cross(Math.min(0.9, depth * 0.05 + 0.05), 1, W.float); });
    if (hasMoney) add(W.ferry + ' (' + ferry + ' ' + R.money.label + ', safe)', function () { S.res.money = r1(S.res.money - ferry); cross(0, 0, W.ferry); }, S.res.money < ferry);
    add(W.wait, function () { depth = Math.max(1, depth + (rng() < 0.5 ? -1 : 1)); S.day++; S.res.food = Math.max(0, r1(S.res.food - foodNeed())); say('You waited a day. The danger is now level ' + depth + '.'); m.close(); if (!endCheck()) river(l); draw(); });
  }

  // ---- hunting mini-game: stop the marker in the green zone ----
  function startHunt() {
    if (S.over || S.modal) return;
    var shots = 3, total = 0, pos = 0, dir = 1, timer;
    var m = modal(HUNT.label, 'Press the button when the marker is over the green zone. 3 shots.', []);
    var bar = h('div', 'tr-bar'), zone = h('div', 'tr-zone'), mark = h('div', 'tr-mark'); bar.appendChild(zone); bar.appendChild(mark); m.body.appendChild(bar);
    var out = h('p', null, 'Shots left: 3'); m.body.appendChild(out);
    timer = setInterval(function () { pos += dir * 2.2; if (pos >= 100 || pos <= 0) dir = -dir; mark.style.left = 'calc(' + pos + '% - 3px)'; }, 16); timers.push(timer);
    var shoot = h('button', null, 'Shoot!'); shoot.type = 'button'; m.row.appendChild(shoot); shoot.focus();
    shoot.onclick = function () {
      var d = Math.abs(pos - 50), g = d <= 8 ? HUNT.max / 3 : d <= 22 ? HUNT.max / 6 : 0;
      total += g; shots--;
      out.textContent = (g ? 'Hit! +' + Math.round(g) : 'Missed.') + '  Shots left: ' + shots;
      if (shots === 0) {
        clearInterval(timer); shoot.disabled = true; total = Math.round(total);
        var done = h('button', null, 'Bring it back'); done.type = 'button'; m.row.appendChild(done); done.focus();
        out.textContent += '  You gather ' + total + ' ' + R.food.label + '.';
        done.onclick = function () { S.res.food = r1(S.res.food + total); say(HUNT.label + ': +' + total + ' ' + R.food.label + '.', total ? 'good' : 'bad'); m.close(); dayPass('hunt'); };
      }
    };
  }

  // ---- ending ----
  function endCheck() {
    if (S.over) return true;
    var al = alive().length, lose = null;
    if (!al) lose = 'Everyone has died. The journey is over.';
    else if (C.strictDeadline && S.day > deadline) lose = 'The expedition missed its deadline.';
    else if (visual === 'flight' && S.res.food <= 0 && S.miles < C.goalMiles) lose = 'Fuel exhausted. Try a different power setting or route.';
    else if (S.miles >= C.goalMiles) {
      var score = al * 200 + Math.floor(S.res.food / 5) + Math.floor(S.res.money || 0) + Math.max(0, deadline < 9999 ? deadline - S.day : 0);
      finish(true, 'You reached ' + (C.goalName || 'the end') + ' on day ' + S.day + ' with ' + al + ' of ' + C.party.length + ' travelers.', score); return true;
    } else if (S.day > deadline) lose = 'You ran out of time before reaching ' + (C.goalName || 'the end') + '.';
    if (lose) { finish(false, lose, 0); return true; }
    return false;
  }
  function finish(win, text, score) {
    S.over = true; S.auto = false; say(text, win ? 'good' : 'bad');
    var m = modal(win ? '🎉 You made it!' : 'Game over', text + (C.question ? ' ' + C.question : '') + (win ? ' Score: ' + score + '.' : ''), [{ label: 'Play again', fn: function () { newGame(); } }]);
    m.row.querySelector('button').onclick = function () { m.close(); newGame(); };
    if (C.later && C.later.length) {
      var d = h('details', 'tr-satchel'); d.appendChild(h('summary', null, 'News that had not reached you yet'));
      C.later.forEach(function (l) { var p = h('p'); p.appendChild(h('b', null, l[0] + ': ')); p.appendChild(document.createTextNode(l[1])); d.appendChild(p); });
      m.body.appendChild(d);
    }
    if (S.heard.length) { var b = h('button', 'alt', 'Reread your news'); b.type = 'button'; b.onclick = function () { m.close(); S.modal = false; showSatchel(); }; m.row.appendChild(b); }
  }

  root._trail = { destroy: function () { destroyed = true; if (audio) audio.close(); if (landscape) landscape.destroy(); timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); root.replaceChildren(); root._trail = null; }, state: function () { return S; }, travel: travel };
  build(); newGame();
}
