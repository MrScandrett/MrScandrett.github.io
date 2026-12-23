/* Interactive engines for Natsume Sōseki: The Modern Heart, Language & Solitude
 * Companion to lessons/language-literature/pioneers/natsume-soseki.html
 */
(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── 1. Sticky Jump-Nav Active Section Highlighter ───────────── */
  function initJumpNav() {
    var nav = document.getElementById('so-jump-nav');
    if (!nav || !window.IntersectionObserver) return;
    var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
    var targets = [];
    links.forEach(function (a) {
      var el = document.getElementById(a.getAttribute('href').slice(1));
      if (el) targets.push(el);
    });
    if (!targets.length) return;

    function setActive(id) {
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + id;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }

    var obs = new IntersectionObserver(function (entries) {
      var visible = entries
        .filter(function (e) { return e.isIntersecting; })
        .sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top; });
      if (visible.length) setActive(visible[0].target.id);
    }, { rootMargin: '-25% 0px -60% 0px', threshold: 0.01 });

    targets.forEach(function (el) { obs.observe(el); });
  }

  /* ── 2. Moonlit Translation Lab + Live Atmospheric Canvas ────── */
  function initMoonLab() {
    var modes = {
      soseki: {
        jp: '<ruby>月<rt>つき</rt></ruby>が<ruby>綺麗<rt>きれい</rt></ruby>ですね',
        romaji: 'Tsuki ga kirei desu ne · “The moon is beautiful tonight, isn’t it?”',
        direct: 20,
        yojo: 98,
        analysis: '<strong>The Teaching Point:</strong> Walking together beneath the evening sky, pointing out the moon invites shared presence without ego. It implies: <em>“Because you are here beside me, this evening’s quiet beauty is complete.”</em> It honors <em>yojō</em> (lingering emotional resonance) and <em>sasshi</em> (intuitive empathy), leaving space for the other person rather than demanding an immediate romantic transaction.'
      },
      literal: {
        jp: '<ruby>我<rt>われ</rt></ruby><ruby>君<rt>きみ</rt></ruby>を<ruby>愛<rt>あい</rt></ruby>す ／ <ruby>愛<rt>あい</rt></ruby>しています',
        romaji: 'Ware kimi o aisu / Aishiteimasu · “I love you.”',
        direct: 100,
        yojo: 15,
        analysis: '<strong>Why Sōseki Objected:</strong> Meiji Japanese people did not speak in blunt, Western-style declarative proclamations with explicit subject-verb-object mechanics. Stating “I love you” sounded stiff, theatrical, and uncomfortably transactional—like reading lines from an English grammar manual rather than conveying an authentic, vulnerable human sentiment.'
      },
      futabatei: {
        jp: '<ruby>死<rt>し</rt></ruby>んでもいいわ',
        romaji: 'Shindemo ii wa · “I could die right now without regrets.”',
        direct: 65,
        yojo: 88,
        analysis: '<strong>The Romantic Counter-Reply:</strong> Meiji novelist Futabatei Shimei is said to have avoided a literal translation of Turgenev’s “Yours!” and chosen this idiom of complete contentment (like English “I’m on top of the world”). It is an expression of joy, not a literal wish. Folklore pairs it with the moon line as a gentle reply. Like the moon story, this pairing is legend.'
      },
      modern: {
        jp: '<ruby>大好<rt>だいす</rt></ruby>きだよ ／ <ruby>好<rt>す</rt></ruby>きです',
        romaji: 'Daisuki da yo / Suki desu · “I really like you.”',
        direct: 80,
        yojo: 40,
        analysis: '<strong>Modern Everyday Usage:</strong> In contemporary colloquial Japanese, speakers still rarely use the formal verb <em>aisuru</em> (“to love”). Instead, they express affection through <em>suki</em> (“fondness / liking”). While more direct than Sōseki’s moonlit metaphor, Japanese emotional expression still retains a preference for gentler, less grandiose phrasing.'
      }
    };

    var labJp = document.getElementById('lab-jp');
    var labRomaji = document.getElementById('lab-romaji');
    var meterDirectVal = document.getElementById('meter-direct-val');
    var meterDirectBar = document.getElementById('meter-direct-bar');
    var meterYojoVal = document.getElementById('meter-yojo-val');
    var meterYojoBar = document.getElementById('meter-yojo-bar');
    var labAnalysis = document.getElementById('lab-analysis');

    var buttons = [
      { btn: document.getElementById('btn-mode-soseki'), key: 'soseki' },
      { btn: document.getElementById('btn-mode-literal'), key: 'literal' },
      { btn: document.getElementById('btn-mode-futabatei'), key: 'futabatei' },
      { btn: document.getElementById('btn-mode-modern'), key: 'modern' }
    ].filter(function (item) { return !!item.btn; });

    // Live atmospheric moon sky canvas
    var stage = document.getElementById('so-moon-stage');
    var canvas = document.getElementById('so-moon-canvas');
    var currentGlow = 0.98;
    var targetGlow = 0.98;
    var phaseTime = 0;
    var stars = [];
    for (var i = 0; i < 42; i++) {
      stars.push({
        x: ((i * 73) % 97) / 97,
        y: ((i * 41) % 71) / 100,
        r: (i % 3 === 0 ? 1.6 : 1.0),
        a: 0.25 + ((i * 19) % 60) / 100,
        s: 0.8 + (i % 5) * 0.35
      });
    }

    var kit = null;
    function drawSky(ctx, w, h, dt) {
      if (!ctx || !w || !h) return;
      phaseTime += dt;
      currentGlow += (targetGlow - currentGlow) * Math.min(1, dt * 4.2);

      // Sky gradient shifts softly warmer/richer with higher yojō
      var grad = ctx.createLinearGradient(0, 0, w * 0.8, h);
      grad.addColorStop(0, '#0c1524');
      grad.addColorStop(0.55, '#192a45');
      grad.addColorStop(1, '#26395a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Stars
      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        var twinkle = prefersReduced ? 1 : (0.7 + 0.3 * Math.sin(phaseTime * st.s + i));
        ctx.fillStyle = 'rgba(255, 245, 214, ' + (st.a * twinkle * (0.35 + 0.65 * currentGlow)).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Moon halo & disc on top right
      var mx = w - Math.min(82, w * 0.14);
      var my = Math.min(68, h * 0.22);
      var mr = Math.min(34, w * 0.06);
      var haloR = mr * (1.8 + 2.4 * currentGlow);
      var halo = ctx.createRadialGradient(mx, my, mr * 0.3, mx, my, haloR);
      halo.addColorStop(0, 'rgba(255, 246, 200, ' + (0.28 + 0.55 * currentGlow).toFixed(3) + ')');
      halo.addColorStop(0.4, 'rgba(235, 194, 108, ' + (0.1 + 0.24 * currentGlow).toFixed(3) + ')');
      halo.addColorStop(1, 'rgba(235, 194, 108, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = currentGlow > 0.3 ? '#fff3c4' : '#cbd5e1';
      ctx.globalAlpha = 0.55 + 0.45 * currentGlow;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Subtle crescent shadow when yojō is lower (literal/modern)
      if (currentGlow < 0.9) {
        var shadowOffset = (0.35 + currentGlow * 1.15) * mr;
        ctx.fillStyle = '#182842';
        ctx.beginPath();
        ctx.arc(mx - shadowOffset, my - 4, mr * 0.96, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gentle mist band drifting across bottom
      var drift = prefersReduced ? 0 : Math.sin(phaseTime * 0.25) * 18;
      ctx.fillStyle = 'rgba(220, 232, 248, ' + (0.03 + 0.05 * currentGlow).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h - 42);
      ctx.quadraticCurveTo(w * 0.28 + drift, h - 78, w * 0.58, h - 48);
      ctx.quadraticCurveTo(w * 0.84 - drift, h - 22, w, h - 54);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }

    if (stage && canvas && window.SimKit) {
      kit = window.SimKit.canvas2d(canvas, {
        box: stage,
        onResize: function (ctx, w, h) { drawSky(ctx, w, h, 0); }
      });
      if (!prefersReduced && window.SimKit.loop) {
        window.SimKit.loop(function (dt) {
          if (kit) drawSky(kit.ctx, kit.width, kit.height, Math.min(dt, 0.05));
        });
      }
    }

    buttons.forEach(function (item) {
      item.btn.addEventListener('click', function () {
        buttons.forEach(function (b) { b.btn.setAttribute('aria-pressed', 'false'); });
        item.btn.setAttribute('aria-pressed', 'true');
        var data = modes[item.key];
        targetGlow = data.yojo / 100;
        if (labJp) labJp.innerHTML = data.jp; // static ruby markup authored here
        if (labRomaji) labRomaji.textContent = data.romaji;
        if (meterDirectVal) meterDirectVal.textContent = data.direct + '%';
        if (meterDirectBar) meterDirectBar.style.width = data.direct + '%';
        if (meterYojoVal) meterYojoVal.textContent = data.yojo + '%';
        if (meterYojoBar) meterYojoBar.style.width = data.yojo + '%';
        if (labAnalysis) labAnalysis.innerHTML = data.analysis; // static copy authored here
        if (prefersReduced && kit) {
          currentGlow = targetGlow;
          drawSky(kit.ctx, kit.width, kit.height, 0);
        }
      });
    });
  }

  /* ── 3. Understatement Transformer ("Say It Without Saying It") ─ */
  function initUnderstatementLab() {
    var btns = Array.prototype.slice.call(document.querySelectorAll('[data-u-key]'));
    var bluntEl = document.getElementById('so-u-blunt');
    var yojoEl = document.getElementById('so-u-yojo');
    var whyEl = document.getElementById('so-u-why');
    if (!btns.length || !bluntEl || !yojoEl || !whyEl) return;

    var samples = {
      miss: {
        blunt: '“I really miss you.”',
        yojo: '“I walked past the bakery you like today, and the rain sounded louder than usual.”',
        why: 'Instead of naming the feeling directly, a sensory detail (the empty seat, the bakery, the rain) lets the listener feel the absence themselves.'
      },
      sorry: {
        blunt: '“I apologize for hurting your feelings.”',
        yojo: '“I kept thinking about the way the room went quiet after I spoke. I wish I could set that minute down and start over.”',
        why: 'Pointing to the shared moment—the quiet room—shows you actually noticed the other person’s heart, not just a checklist of manners.'
      },
      proud: {
        blunt: '“I am very proud of your hard work.”',
        yojo: '“Your lamp was still on at midnight all week. Look at how steady your hands were when you finally read it aloud.”',
        why: 'Specific observation honors quiet effort without sounding like a trophy speech.'
      },
      thanks: {
        blunt: '“Thank you for supporting me.”',
        yojo: '“The kettle was still warm when I came back from the station.”',
        why: 'Just like Sōseki’s moonlit walk, pointing to one humble, concrete thing reveals loyalty without making a loud claim.'
      }
    };

    function pick(key) {
      var s = samples[key];
      if (!s) return;
      btns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.uKey === key ? 'true' : 'false');
      });
      bluntEl.textContent = s.blunt;
      yojoEl.textContent = s.yojo;
      whyEl.textContent = s.why;
    }

    btns.forEach(function (b) {
      b.addEventListener('click', function () { pick(b.dataset.uKey); });
    });
    pick('miss');
  }

  /* ── 4. Bungakuron (F + f) Interactive Formula Studio ────────── */
  function initBungakuronStudio() {
    var canvas = document.getElementById('so-ff-canvas');
    var box = document.getElementById('so-ff-canvas-box');
    var fSlider = document.getElementById('so-ff-cap');
    var smallFSlider = document.getElementById('so-ff-low');
    var fValEl = document.getElementById('so-ff-cap-val');
    var smallFValEl = document.getElementById('so-ff-low-val');
    var formulaEl = document.getElementById('so-ff-formula');
    var classEl = document.getElementById('so-ff-class');
    var descEl = document.getElementById('so-ff-desc');
    var presetBtns = Array.prototype.slice.call(document.querySelectorAll('[data-ff-preset]'));

    if (!canvas || !box || !fSlider || !smallFSlider || !window.SimKit) return;

    var presets = [
      { key: 'kokoro', name: 'Kokoro (1914)', F: 78, f: 86, dx: 10, dy: 4, align: 'left', note: 'Sharp moral psychology paired with quiet, devastating grief.' },
      { key: 'cat', name: 'I Am a Cat (1905)', F: 82, f: 52, dx: -9, dy: 14, align: 'right', note: 'Wry intellectual satire observing human vanity through feline detachment.' },
      { key: 'kusamakura', name: 'Kusamakura (1906)', F: 64, f: 90, dx: 0, dy: -11, align: 'center', note: 'Painterly mountain meditation saturated with aesthetic feeling.' },
      { key: 'botchan', name: 'Botchan (1906)', F: 56, f: 78, dx: 8, dy: 4, align: 'left', note: 'Fast-moving moral comedy driven by spirited indignation and warmth.' },
      { key: 'report', name: 'Weather Report', F: 90, f: 16, dx: -10, dy: -10, align: 'right', note: 'Pure information: accurate facts (F), almost zero emotional resonance (f).' },
      { key: 'diary', name: 'Raw Outburst', F: 18, f: 88, dx: 10, dy: 4, align: 'left', note: 'Intense feeling (f) without intellectual shape (F)—hard for readers to enter.' }
    ];

    function classify(F, f) {
      if (F >= 50 && f >= 50) {
        return {
          label: 'Sōseki’s Literary Sweet Spot (Balanced F + f)',
          text: 'Clear intellectual focus (F) and deep emotional tone (f) lift each other—exactly what Sōseki defined in Bungakuron (1907) as living literature.'
        };
      }
      if (F >= 50 && f < 50) {
        return {
          label: 'Scholarly / Informational Writing (High F, Low f)',
          text: 'Rich in ideas, facts, or structure, yet emotionally cool—closer to a textbook, legal brief, or weather bulletin than a novel.'
        };
      }
      if (F < 50 && f >= 50) {
        return {
          label: 'Raw Emotion / Melodrama (Low F, High f)',
          text: 'Strong feeling without formal framing or reflection. A reader senses the heat immediately, yet the scene lacks clarity and staying power.'
        };
      }
      return {
        label: 'Flat Everyday Small Talk (Low F, Low f)',
        text: 'Neither a gripping idea nor a lingering feeling. Passing chatter that fades as soon as it is spoken.'
      };
    }

    var kit = null;
    function drawPlot(ctx, w, h) {
      if (!ctx || !w || !h) return;
      var night = document.documentElement.dataset.lighting === 'night';
      var bg = night ? '#18202c' : '#fffdf8';
      var gridCol = night ? 'rgba(157,194,240,0.18)' : 'rgba(29,53,87,0.14)';
      var ink = night ? '#e7eef6' : '#1d3557';
      var muted = night ? '#a7b7ca' : '#53626d';
      var gold = night ? '#e6b86a' : '#9a691e';
      var verm = night ? '#f08a78' : '#a83324';

      var padL = 54, padR = 24, padT = 28, padB = 46;
      var pw = Math.max(40, w - padL - padR);
      var ph = Math.max(40, h - padT - padB);

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Quadrant highlight for Literary Sweet Spot (top-right)
      ctx.fillStyle = night ? 'rgba(230,184,106,0.12)' : 'rgba(154,105,30,0.10)';
      ctx.fillRect(padL + pw * 0.5, padT, pw * 0.5, ph * 0.5);

      // Border & midlines
      ctx.strokeStyle = gridCol;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(padL, padT, pw, ph);
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(padL + pw * 0.5, padT);
      ctx.lineTo(padL + pw * 0.5, padT + ph);
      ctx.moveTo(padL, padT + ph * 0.5);
      ctx.lineTo(padL + pw, padT + ph * 0.5);
      ctx.stroke();
      ctx.setLineDash([]);

      // Quadrant labels
      ctx.font = '700 10.5px Inter, system-ui, sans-serif';
      ctx.fillStyle = muted;
      ctx.textAlign = 'left';
      ctx.fillText('RAW FEELING', padL + 8, padT + 16);
      ctx.fillText('FLAT SMALL TALK', padL + 8, padT + ph - 10);
      ctx.textAlign = 'right';
      ctx.fillStyle = gold;
      ctx.fillText('LITERATURE (F + f)', padL + pw - 8, padT + 16);
      ctx.fillStyle = muted;
      ctx.fillText('DRY REPORT', padL + pw - 8, padT + ph - 10);

      // Axes titles
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.font = '700 11.5px Inter, system-ui, sans-serif';
      ctx.fillText('F · Intellectual Focus / Form →', padL + pw / 2, h - 14);

      ctx.save();
      ctx.translate(18, padT + ph / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('f · Emotional Feeling →', 0, 0);
      ctx.restore();

      // Plot preset reference dots
      presets.forEach(function (p) {
        var px = padL + (p.F / 100) * pw;
        var py = padT + ph - (p.f / 100) * ph;
        ctx.fillStyle = night ? 'rgba(157,194,240,0.5)' : 'rgba(29,53,87,0.35)';
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = muted;
        ctx.font = '600 9.5px Inter, system-ui, sans-serif';
        ctx.textAlign = p.align || 'left';
        ctx.fillText(p.name.split(' (')[0], px + (p.dx || 8), py + (p.dy || 3));
      });

      // Active marker
      var F = Number(fSlider.value);
      var f = Number(smallFSlider.value);
      var ax = padL + (F / 100) * pw;
      var ay = padT + ph - (f / 100) * ph;

      ctx.fillStyle = night ? 'rgba(240,138,120,0.22)' : 'rgba(168,51,36,0.18)';
      ctx.beginPath();
      ctx.arc(ax, ay, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = verm;
      ctx.strokeStyle = bg;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ax, ay, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    function updateReadout(customNote) {
      var F = Number(fSlider.value);
      var f = Number(smallFSlider.value);
      if (fValEl) fValEl.textContent = String(F);
      if (smallFValEl) smallFValEl.textContent = String(f);
      if (formulaEl) formulaEl.textContent = 'Literature = F (' + F + ') + f (' + f + ')  →  Total Resonance: ' + Math.round((F + f) / 2) + '%';
      var res = classify(F, f);
      if (classEl) classEl.textContent = res.label;
      if (descEl) descEl.textContent = customNote || res.text;
      if (kit) drawPlot(kit.ctx, kit.width, kit.height);
    }

    kit = window.SimKit.canvas2d(canvas, {
      box: box,
      height: 310,
      onResize: function (ctx, w, h) { drawPlot(ctx, w, h); }
    });

    fSlider.addEventListener('input', function () {
      presetBtns.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      updateReadout();
    });
    smallFSlider.addEventListener('input', function () {
      presetBtns.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      updateReadout();
    });

    presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = presets.find(function (x) { return x.key === btn.dataset.ffPreset; });
        if (!p) return;
        fSlider.value = String(p.F);
        smallFSlider.value = String(p.f);
        presetBtns.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        updateReadout(p.name + ': ' + p.note);
      });
    });

    // Redraw on night/light toggle
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (kit) drawPlot(kit.ctx, kit.width, kit.height);
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lighting'] });
    }

    updateReadout(presets[0].name + ': ' + presets[0].note);
  }

  /* ── 5. Accessible Masterworks Tabs (Keyboard Arrows) ────────── */
  function initMasterworksTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.so-work-tab'));
    var panels = Array.prototype.slice.call(document.querySelectorAll('.so-work-panel'));
    if (!tabs.length || !panels.length) return;

    function select(n, focus) {
      tabs.forEach(function (t, i) {
        var on = i === n;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tabs[n].focus();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(i, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = tabs.length - 1;
        if (next !== null) {
          e.preventDefault();
          select(next, true);
        }
      });
    });

    select(0, false);
  }

  /* ── 6. Voice & Concept Quiz ─────────────────────────────────── */
  function initVoiceQuiz() {
    var promptEl = document.getElementById('so-q-prompt');
    var optsEl = document.getElementById('so-q-opts');
    var fbEl = document.getElementById('so-q-feedback');
    var scoreEl = document.getElementById('so-q-score');
    var meterEl = document.getElementById('so-q-meter');
    var nextBtn = document.getElementById('so-q-next');
    if (!promptEl || !optsEl || !fbEl || !scoreEl || !nextBtn) return;

    var items = [
      {
        prompt: 'An unnamed narrator watches a pompous teacher argue about Western fads and privately marvels at how seriously humans take themselves.',
        opts: ['I Am a Cat', 'Botchan', 'Kusamakura', 'Kokoro'],
        ans: 0,
        why: 'Sōseki uses a detached stray cat (speaking with the haughty pronoun wagahai) to puncture human vanity and pseudointellectual showmanship.'
      },
      {
        prompt: '“Approach everything rationally, and you become harsh. Pole along in the stream of emotions, and you will be swept away.”',
        opts: ['Botchan', 'Kusamakura', 'Light and Dark', 'Sanshirō'],
        ans: 1,
        why: 'From the famous opening of Kusamakura (1906), where a painter climbs into the mountains chasing aesthetic detachment (hininjō).'
      },
      {
        prompt: 'A blunt young math teacher gives corrupt colleagues biting nicknames like “Red Shirt” and refuses polite hypocrisy.',
        opts: ['Kokoro', 'I Am a Cat', 'Botchan', 'Sanshirō'],
        ans: 2,
        why: 'Botchan (1906) is Sōseki’s lively moral comedy pitting plainspoken honesty against smooth-talking bureaucracy.'
      },
      {
        prompt: 'Which term names Sōseki’s warning that Japan adopted Western systems mechanically from the outside, without organic inner growth?',
        opts: ['Yojō (余情)', 'Gaihatsuteki (外発的)', 'Sokuten Kyoshi', 'Bungakuron'],
        ans: 1,
        why: 'Gaihatsuteki (“externally induced”) captures Sōseki’s diagnosis of rushed Meiji modernization—contrasted with naihatsuteki (growth from within).'
      },
      {
        prompt: '“Follow Heaven, forsake the self”: Sōseki’s late-life ideal for answering the loneliness of the modern ego.',
        opts: ['Sokuten Kyoshi (則天去私)', 'Yojō (余情)', 'Stray sheep', 'Giri'],
        ans: 0,
        why: 'Sokuten Kyoshi urges humility before a wider moral order—respecting others’ dignity rather than feeding petty self-assertion.'
      },
      {
        prompt: 'In Sōseki’s 1907 formula Literature = F + f, what does a piece need besides clear intellectual form (F)?',
        opts: ['Foreign vocabulary', 'A tragic ending', 'Emotional feeling / tone (f)', 'Strict rhyme'],
        ans: 2,
        why: 'Sōseki argued that literature emerges when intellectual focus (F) and emotional resonance (f) combine.'
      }
    ];

    var idx = 0, correct = 0, answered = false, finished = false;

    function progress() {
      scoreEl.textContent = 'Question ' + (idx + 1) + ' of ' + items.length + ' · Correct: ' + correct;
      if (meterEl) {
        var pct = finished ? 100 : Math.round(((idx + (answered ? 1 : 0)) / items.length) * 100);
        meterEl.style.width = pct + '%';
      }
    }

    function render() {
      answered = false;
      var item = items[idx];
      promptEl.textContent = item.prompt;
      fbEl.textContent = 'Choose the best match.';
      fbEl.classList.remove('is-ok', 'is-no');
      nextBtn.hidden = true;
      optsEl.textContent = '';

      item.opts.forEach(function (label, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'so-btn';
        b.textContent = label;
        b.addEventListener('click', function () {
          if (answered || finished) return;
          answered = true;
          var ok = i === item.ans;
          if (ok) correct++;
          Array.prototype.slice.call(optsEl.querySelectorAll('button')).forEach(function (btn, bi) {
            btn.disabled = true;
            if (bi === i) btn.classList.add('solid');
          });
          fbEl.textContent = (ok ? 'Yes! ' : 'Not quite. ') + item.why;
          fbEl.classList.add(ok ? 'is-ok' : 'is-no');
          nextBtn.hidden = false;
          nextBtn.textContent = idx === items.length - 1 ? 'See results' : 'Next question';
          progress();
          nextBtn.focus();
        });
        optsEl.appendChild(b);
      });
      progress();
    }

    nextBtn.addEventListener('click', function () {
      if (finished) {
        finished = false; idx = 0; correct = 0;
        render();
        return;
      }
      if (idx === items.length - 1) {
        finished = true;
        promptEl.textContent = 'You matched ' + correct + ' of ' + items.length + ' Sōseki voices and concepts.';
        optsEl.textContent = '';
        fbEl.textContent = 'Try revisiting any work tab or concept card you missed, then play again.';
        fbEl.classList.remove('is-ok', 'is-no');
        nextBtn.textContent = 'Play again';
        progress();
        return;
      }
      idx++;
      render();
    });

    render();
  }

  initJumpNav();
  initMoonLab();
  initUnderstatementLab();
  initBungakuronStudio();
  initMasterworksTabs();
  initVoiceQuiz();
})();
