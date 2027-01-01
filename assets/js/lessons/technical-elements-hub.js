(function () {
  'use strict';

  var STORAGE_KEY = 'steam_te_production_checklist_v1';

  var PHASES = {
    '1': {
      title: 'Phase 01 · Script Breakdown & Ground Plan (Weeks 8–5)',
      summary: 'Read the libretto and score line by line to inventory every scenic shift, prop handoff, costume quick-change, and sightline corridor before build begins.',
      deliverable: 'Primary Deliverable: Marked Script + Scaled Ground Plan + Master Cue Skeleton',
      checklistAnchor: '#check-group-1',
      links: [
        { label: 'Show Binder', href: 'stagecraft/show-binder.html' },
        { label: 'Script Reader', href: 'stagecraft/script-reader.html' },
        { label: 'Stage Plotting & Ground Plans', href: 'stagecraft/stage-plotting.html' },
        { label: 'Theatre Cue Sheets', href: 'stagecraft/theatre-cue-sheets.html' }
      ]
    },
    '2': {
      title: 'Phase 02 · Light Plot & Scenic Throw Math (Weeks 5–3)',
      summary: 'Draft McCandless 45° key/fill lighting areas, assign non-overlapping DMX512 universes/addresses, and verify projector throw distance so performers never walk through the beam.',
      deliverable: 'Primary Deliverable: Hookup & DMX Patch Sheet + Projector Placement Plot',
      checklistAnchor: '#check-group-2',
      links: [
        { label: 'Stage Lighting Design Lab', href: 'stagecraft/stage-lighting-design-lab.html' },
        { label: 'DMX Lighting & Addressing', href: 'stagecraft/dmx-patch-lab.html' },
        { label: 'Projection Throw Ratio Lab', href: 'stagecraft/projection-throw-ratio-lab.html' },
        { label: 'Projection Mapping', href: 'stagecraft/projection-mapping.html' }
      ]
    },
    '3': {
      title: 'Phase 03 · Audio Chain, RF & Console Prep (Weeks 4–2)',
      summary: 'Diagnose room reverberation, coordinate intermodulation-free UHF wireless frequencies, build console scribble strips and DCA groups, and ring out stage monitors at show volume.',
      deliverable: 'Primary Deliverable: RF Frequency Chart + Console Patch & Scene File',
      checklistAnchor: '#check-group-3',
      links: [
        { label: 'Live Audio Signal Chain', href: 'audio-engineering/live-audio-signal-chain.html' },
        { label: 'Room Acoustics & Reverb', href: 'audio-engineering/room-acoustics.html' },
        { label: 'Digital Mixing Console Lab', href: 'audio-engineering/digital-mixing-console.html' },
        { label: 'Wireless Mic & RF Coordination', href: 'audio-engineering/wireless-mic-rf-coordination.html' },
        { label: 'Live Sound Reinforcement', href: 'audio-engineering/live-sound-reinforcement.html' }
      ]
    },
    '4': {
      title: 'Phase 04 · Paper Tech, Dry Tech & Q2Q (Tech Week)',
      summary: 'Align every department on cue numbers during Paper Tech, run transitions cleanly without performers in Dry Tech, and lock exact downbeat timing in Cue-to-Cue and Sitzprobe.',
      deliverable: 'Primary Deliverable: Locked Stage Manager Prompt Book & Department Cue Stacks',
      checklistAnchor: '#check-group-4',
      links: [
        { label: 'Theatre Cue Sheets', href: 'stagecraft/theatre-cue-sheets.html' },
        { label: 'Show Cue Desk', href: 'audio-engineering/show-cue-desk.html' },
        { label: 'Projection Mapping', href: 'stagecraft/projection-mapping.html' }
      ]
    },
    '5': {
      title: 'Phase 05 · Calling the Show & Broadcast (Performance)',
      summary: 'Execute preshow battery/comms checks, mix dialogue line-by-line on DCA faders, lock archival camera exposure & Kelvin balance for spotlights, and call Standby and GO.',
      deliverable: 'Primary Deliverable: Consistent Opening-to-Closing Performances & Archival Capture',
      checklistAnchor: '#check-group-4',
      links: [
        { label: 'Theatre Cue Sheets (Booth Caller)', href: 'stagecraft/theatre-cue-sheets.html' },
        { label: 'Camera Exposure Triangle', href: 'camera/camera-exposure-triangle.html' },
        { label: 'White Balance & Color Temp', href: 'camera/white-balance-color-temperature.html' },
        { label: 'Show Binder (Show Reports)', href: 'stagecraft/show-binder.html' }
      ]
    }
  };

  var SCENES = {
    pirates: {
      header: 'THE PIRATES OF PENZANCE — ACT I, SCENE 1 (Rocky Seashore on the Coast of Cornwall)',
      direction: '[OVERTURE BAR 244 — CURTAIN RISES on Pirate Chorus pouring sherry on rocks SL & SR. FREDERIC stands DR; RUTH kneels SL.]',
      speaker: 'PIRATE KING (entering upstage through R.C. rocky arch on orchestral fanfare):',
      dialogue: '"Oh, better far to live and die / Under the brave black flag I fly!"',
      takeaway: 'Pre-Production Insight: Because the Pirate King sings immediately from Upstage Right-Center (R.C.) on top of a rocky platform, Scenic must bolt a 6 ft step unit behind the R.C. arch, Lighting needs a dedicated FOH 26° Leko key special (LX 3), and Sound must unmute Wireless Mic 3 two bars before his entrance (MIC 3) while keeping Apron Choir Mics below the feedback threshold.',
      depts: [
        { key: 'scenic', tag: 'SCENIC / DECK', title: 'R.C. Rocky Arch & Step Unit', desc: 'Anchor 6 ft rock platform at UR/UC with non-slip treads and 4 ft clear landing behind the arch for a running entrance.', labLabel: 'Open Stage Plotting →', labHref: 'stagecraft/stage-plotting.html' },
        { key: 'props', tag: 'PROPS', title: 'Pirate Tankards & Sherry Flagons', desc: 'Pre-set 12 pewter tankards on SL prop table; preset Pirate King telescope and cutlass on UR prop table.', labLabel: 'Open Show Binder →', labHref: 'stagecraft/show-binder.html' },
        { key: 'lighting', tag: 'LIGHTING (LX)', title: 'LX 1 Seashore Wash → LX 3 R.C. Special', desc: 'Warm amber sunlight key (45° McCandless) + cool cyan sea cyc; build +20% FOH special on R.C. arch for Pirate King.', labLabel: 'Open Lighting Design Lab →', labHref: 'stagecraft/stage-lighting-design-lab.html' },
        { key: 'audio', tag: 'AUDIO / RF', title: 'DCA 1 Chorus + MIC 3 Pirate King', desc: 'Check Pirate King forehead lavalier on UHF Ch 14; engage 100 Hz HPF on 3 apron boundary mics to reject boot thumps.', labLabel: 'Open Wireless RF Lab →', labHref: 'audio-engineering/wireless-mic-rf-coordination.html' },
        { key: 'camera', tag: 'PROJECTION / CAMERA', title: 'Cornwall Horizon & Spot Exposure', desc: 'Lock archival camera to −1.0 EV spot-metered on R.C. special so the bright coastal sky drop does not silhouette faces.', labLabel: 'Open Exposure Lab →', labHref: 'camera/camera-exposure-triangle.html' },
        { key: 'sm', tag: 'STAGE MANAGEMENT', title: 'Prompt Book Sequence: LX 1 / FLY 1 / LX 3', desc: 'Call "Standby FLY 1 & LX 1" at bar 236 of Overture; call "SND 2, MIC 3, LX 3 — GO" as Pirate King steps onto R.C. rock.', labLabel: 'Open Theatre Cue Sheets →', labHref: 'stagecraft/theatre-cue-sheets.html' }
      ]
    },
    // The next two shows, with their characters and lyrics, were written for this lesson.
    bakers: {
      header: 'THE NIGHT SHIFT BAKERS — ACT I ("FOUR O\'CLOCK RISE" — Rosa\'s Bakery, Before Dawn)',
      direction: '[ROSA climbs onto the rolling bread table at center stage as 18 Bakers surge downstage in three dance lines.]',
      speaker: 'ROSA & BAKERS:',
      dialogue: '"Four o\'clock and the ovens are hot! / Give that dough every ounce you\'ve got!"',
      takeaway: 'Pre-Production Insight: High-energy dance musicals put maximum stress on deck safety, wireless beltpacks, and shutter speed. Any rolling table that someone stands on MUST have locking caster brakes actuated by Deck Crew, wireless packs need neoprene sweat pouches, and vocal compressors need a 4:1 ratio so an 18-voice unison belt does not clip the main bus.',
      depts: [
        { key: 'scenic', tag: 'SCENIC / DECK', title: 'Locking Table Casters & Dance Apron', desc: 'Spike the bread table at CS with blue tape; deck crew engages double wheel-locks on arrival; keep 5 ft downstage dance lane clear.', labLabel: 'Open Stage Plotting →', labHref: 'stagecraft/stage-plotting.html' },
        { key: 'props', tag: 'PROPS', title: 'Sealed Flour Sacks & Rolling Pins', desc: 'Stage 18 stitched-shut canvas flour sacks, filled with foam, in SL & SR wings; verify zero loose flour on the dance floor during tap/leap counts.', labLabel: 'Open Script Reader →', labHref: 'stagecraft/script-reader.html' },
        { key: 'lighting', tag: 'LIGHTING (LX)', title: 'High-Contrast Amber Side & Rim Light', desc: 'Cut soft wash by 30%; fire sharp golden side-light from 1st Electric and strong cool rim light to carve out dance silhouettes.', labLabel: 'Open Lighting Design Lab →', labHref: 'stagecraft/stage-lighting-design-lab.html' },
        { key: 'audio', tag: 'AUDIO / RF', title: 'Sweat-Proof Beltpacks & 4:1 Vocal Bus', desc: 'Tape Rosa\'s earset with medical tape behind ear; set the Vocal group compressor to 4:1 ratio, 10 ms attack for unison chorus belt.', labLabel: 'Open Compression Lab →', labHref: 'audio-engineering/audio-compression.html' },
        { key: 'camera', tag: 'PROJECTION / CAMERA', title: 'Giant Clock Projection & 1/250s Stills', desc: 'Project a giant bakery clock ticking toward dawn via 0.8:1 short-throw lens above actors; use fast shutter for freeze-frame leaps.', labLabel: 'Open Projection Throw Lab →', labHref: 'stagecraft/projection-throw-ratio-lab.html' },
        { key: 'sm', tag: 'STAGE MANAGEMENT', title: 'Deck Brake Verification Before GO', desc: 'Require A2/Deck Chief visual thumbs-up that CS table brakes are locked before calling "LX 14 — GO" for Rosa\'s table climb.', labLabel: 'Open Theatre Cue Sheets →', labHref: 'stagecraft/theatre-cue-sheets.html' }
      ]
    },
    moon: {
      header: 'THE GREENHOUSE ON THE MOON — ACT II ("ONE GREEN SPARK" — The Hidden Garden Reveal)',
      direction: '[The grey moon-base wall flies out (FLY 4) as fog rolls across the deck and a hidden garden lights up in saturated magenta, gold, and cyan.]',
      speaker: 'DR. IMANI VALE (CS):',
      dialogue: '"I planted a seed in the dust and the dark, / and waited a year for one green spark."',
      takeaway: 'Pre-Production Insight: A magical scenic reveal requires synchronized multi-department timing (Fly + Lighting + Projection + Audio FX). Calling the fly batten 2 seconds before the lighting crossfade lets the audience watch the dull base wall rise and give way to the glowing garden right on the harp glissando.',
      depts: [
        { key: 'scenic', tag: 'SCENIC / DECK', title: 'Fly Batten 4 & Wagon Reveal', desc: 'Fly out grey moon-base drop on Line Set 4; roll garden wagon into CS spike marks during 6-second transition.', labLabel: 'Open Stage Plotting →', labHref: 'stagecraft/stage-plotting.html' },
        { key: 'props', tag: 'PROPS', title: 'Watering Can & Glowing Seed Pod', desc: 'Stage Dr. Vale\'s empty watering can and battery-lit seed pod on SR prop table with glow-tape outline for dark wing pickup.', labLabel: 'Open Show Binder →', labHref: 'stagecraft/show-binder.html' },
        { key: 'lighting', tag: 'LIGHTING (LX)', title: '6-Second Split Crossfade (LX 28)', desc: 'Fade out cold industrial steel-blue front wash; bring up saturated magenta/emerald cyc and warm 3000K followspot on Dr. Vale.', labLabel: 'Open DMX Patch Lab →', labHref: 'stagecraft/dmx-patch-lab.html' },
        { key: 'audio', tag: 'AUDIO / RF', title: 'Pre-Fader Pit Monitor & Hall Reverb', desc: 'Send Dr. Vale\'s vocal + flute/harp stem to stage wedge (Pre-Fader Aux 1) and add +4 dB lush hall reverb tail (Post-Fader FX 1).', labLabel: 'Open Analog Mixer Lab →', labHref: 'audio-engineering/audio-mixer-signal-flow.html' },
        { key: 'camera', tag: 'PROJECTION / CAMERA', title: 'Lock Camera WB Against Saturated Gels', desc: 'Keep broadcast camera locked at 3200K manual white balance so Auto WB does not neutralize the magenta/cyan garden colors.', labLabel: 'Open White Balance Lab →', labHref: 'camera/white-balance-color-temperature.html' },
        { key: 'sm', tag: 'STAGE MANAGEMENT', title: 'Split Cue Sequence: FLY 4 → LX 28', desc: 'Call "FLY 4 — GO" on harp pickup; 2 beats later call "LX 28, SND 19, PROJ 6 — GO" as the drop clears actor head height.', labLabel: 'Open Theatre Cue Sheets →', labHref: 'stagecraft/theatre-cue-sheets.html' }
      ]
    },
    ensemble: {
      header: 'ENSEMBLE MUSICAL — SCENE TRANSITION (25-Second Wing Quick-Change & Mic Swap)',
      direction: '[BLACKOUT / TRANSITION VAMP (8 bars at 120 BPM = 16 seconds). Lead actress exits SL in peasant cloak and re-enters SR 25 seconds later in royal ballgown.]',
      speaker: 'A2 & STAGE MANAGER (ON CLEAR-COM):',
      dialogue: '"Quick-change complete SL — Lead crossing behind cyc — Lead clear in SR wing!"',
      takeaway: 'Pre-Production Insight: Fast transitions are won or lost in pre-production wing choreography. Never ask an actor in a 25-second quick-change to cross behind the set AND change clothes—place a lighted Quick-Change Booth in the exit wing, mute the hairline mic during Velcro/zipper noise, and route a clear 48-inch crossover corridor behind the cyclorama.',
      depts: [
        { key: 'scenic', tag: 'SCENIC / DECK', title: '48-Inch Upstage Crossover Corridor', desc: 'Maintain a completely unobstructed, dimly lit blue-LED crossover path behind the cyc with zero cables or prop crates.', labLabel: 'Open Stage Plotting →', labHref: 'stagecraft/stage-plotting.html' },
        { key: 'props', tag: 'COSTUMES / QC', title: 'SL Quick-Change Booth & Rigged Dress', desc: 'Pre-rig ballgown concentric puddle on SL QC booth floor; two dressers assigned (one on zipper/hooks, one on shoes/tiara).', labLabel: 'Open Script Reader →', labHref: 'stagecraft/script-reader.html' },
        { key: 'lighting', tag: 'LIGHTING (LX)', title: 'Blue Wing Running Lights', desc: 'Keep 15% blue work/running lights focused strictly into SL/SR wing booths with barn doors shuttered off the stage floor.', labLabel: 'Open Lighting Design Lab →', labHref: 'stagecraft/stage-lighting-design-lab.html' },
        { key: 'audio', tag: 'AUDIO / RF', title: 'Mute Mic During Velcro & Zipper Shift', desc: 'A1 mutes Lead Channel 1 on the console the instant she clears the SL leg so 800 audience members do not hear Velcro ripping!', labLabel: 'Open Digital Console Lab →', labHref: 'audio-engineering/digital-mixing-console.html' },
        { key: 'camera', tag: 'PROJECTION / CAMERA', title: 'Downstage Traveler Transition Loop', desc: 'Project animated storybook turn onto closed mid-stage traveler curtain while deck crew shifts furniture upstage.', labLabel: 'Open Projection Mapping →', labHref: 'stagecraft/projection-mapping.html' },
        { key: 'sm', tag: 'STAGE MANAGEMENT', title: 'Stopwatch Transition & Unmute Call', desc: 'Track 25-second quick-change on booth stopwatch; A2 confirms "Lead clear in SR wing" on headset before SM calls "MIC 1, LX 42 — GO."', labLabel: 'Open Show Cue Desk →', labHref: 'audio-engineering/show-cue-desk.html' }
      ]
    }
  };

  function esc(str) {
    return String(str || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- 1. Curriculum Search & Discipline Filter ---------- */
  function initPathwayFilter() {
    var searchInput = document.getElementById('hub-search');
    var clearBtn = document.getElementById('hub-search-clear');
    var countEl = document.getElementById('hub-filter-count');
    var emptyEl = document.getElementById('hub-filter-empty');
    var resetBtn = document.getElementById('hub-filter-reset');
    var filterBtns = Array.prototype.slice.call(document.querySelectorAll('#hub-filter-bar [data-filter]'));
    var unitCards = Array.prototype.slice.call(document.querySelectorAll('#hub-pathway-grid .te-unit-card'));
    var labLinks = Array.prototype.slice.call(document.querySelectorAll('#hub-pathway-grid .te-unit-link'));
    if (!searchInput || !labLinks.length) return;

    var activeFilter = 'all';
    var totalCount = labLinks.length;

    function applyFilter() {
      var query = searchInput.value.trim().toLowerCase();
      var terms = query ? query.split(/\s+/) : [];
      var shown = 0;

      if (clearBtn) clearBtn.hidden = !query;

      labLinks.forEach(function (link) {
        var cat = link.dataset.category || '';
        var isDesk = link.dataset.desk === 'true';
        var matchesCat = activeFilter === 'all' ||
          (activeFilter === 'desk' ? isDesk : cat === activeFilter);
        var haystack = (link.textContent + ' ' + (link.dataset.keywords || '')).toLowerCase();
        var matchesQuery = terms.every(function (t) { return haystack.indexOf(t) !== -1; });
        var visible = matchesCat && matchesQuery;
        link.hidden = !visible;
        if (visible) shown += 1;
      });

      unitCards.forEach(function (card) {
        var anyVisible = Array.prototype.some.call(card.querySelectorAll('.te-unit-link'), function (l) {
          return !l.hidden;
        });
        card.hidden = !anyVisible;
      });

      if (countEl) countEl.textContent = 'Showing ' + shown + ' of ' + totalCount;
      if (emptyEl) emptyEl.hidden = shown > 0;
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeFilter = btn.dataset.filter || 'all';
        filterBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        applyFilter();
      });
    });

    searchInput.addEventListener('input', applyFilter);
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && searchInput.value) {
        searchInput.value = '';
        applyFilter();
      }
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        searchInput.value = '';
        applyFilter();
        searchInput.focus();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        searchInput.value = '';
        activeFilter = 'all';
        filterBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.dataset.filter === 'all'));
        });
        applyFilter();
        searchInput.focus();
      });
    }

    applyFilter();
  }

  /* ---------- 2. Interactive 5-Phase Roadmap ---------- */
  function initRoadmap() {
    var phaseBtns = Array.prototype.slice.call(document.querySelectorAll('#hub-phase-btns [data-phase]'));
    var detailEl = document.getElementById('hub-phase-detail');
    if (!phaseBtns.length || !detailEl) return;

    function renderPhase(phaseId) {
      var data = PHASES[phaseId] || PHASES['1'];
      phaseBtns.forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(btn.dataset.phase === phaseId));
      });
      detailEl.innerHTML =
        '<div class="te-phase-detail-head">' +
          '<strong>' + esc(data.title) + '</strong>' +
          '<a class="te-dept-lab-link" style="padding-top:0;margin-top:0;" href="' + esc(data.checklistAnchor) + '">Jump to Phase Checklist ↓</a>' +
        '</div>' +
        '<p style="margin:0 0 0.35rem;">' + esc(data.summary) + '</p>' +
        '<p style="margin:0;color:var(--te-accent);font-size:0.78rem;font-weight:700;">' + esc(data.deliverable) + '</p>' +
        '<div class="te-phase-detail-links">' +
          data.links.map(function (l) {
            return '<a href="' + esc(l.href) + '">' + esc(l.label) + ' →</a>';
          }).join('') +
        '</div>';
    }

    phaseBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        renderPhase(btn.dataset.phase);
      });
    });

    renderPhase('1');
  }

  /* ---------- 3. Interactive Pre-Production Script Breakdown Lab ---------- */
  function initBreakdown() {
    var sceneBtns = Array.prototype.slice.call(document.querySelectorAll('#hub-scene-btns [data-scene]'));
    var deptBtns = Array.prototype.slice.call(document.querySelectorAll('#hub-dept-filter [data-dept]'));
    var scriptEl = document.getElementById('hub-script-excerpt');
    var gridEl = document.getElementById('hub-dept-grid');
    var takeawayEl = document.getElementById('hub-scene-takeaway');
    if (!sceneBtns.length || !scriptEl || !gridEl || !takeawayEl) return;

    var activeScene = 'pirates';
    var activeDept = 'all';

    function renderScene() {
      var data = SCENES[activeScene] || SCENES.pirates;

      sceneBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.scene === activeScene));
      });

      scriptEl.innerHTML =
        '<div class="te-script-header">' + esc(data.header) + '</div>' +
        '<div class="te-script-direction">' + esc(data.direction) + '</div>' +
        '<div class="te-script-cue"><strong>' + esc(data.speaker) + '</strong> ' + esc(data.dialogue) + '</div>';

      gridEl.innerHTML = data.depts.map(function (d) {
        var cls = 'te-dept-box';
        if (activeDept !== 'all') {
          cls += d.key === activeDept ? ' is-highlighted' : ' is-dimmed';
        }
        return '<div class="' + cls + '">' +
          '<span>' + esc(d.tag) + '</span>' +
          '<h4>' + esc(d.title) + '</h4>' +
          '<p>' + esc(d.desc) + '</p>' +
          '<a class="te-dept-lab-link" href="' + esc(d.labHref) + '">' + esc(d.labLabel) + '</a>' +
        '</div>';
      }).join('');

      takeawayEl.textContent = data.takeaway;
    }

    sceneBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeScene = btn.dataset.scene || 'pirates';
        renderScene();
      });
    });

    deptBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeDept = btn.dataset.dept || 'all';
        deptBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        renderScene();
      });
    });

    renderScene();
  }

  /* ---------- 4. Checklist Persistence + Progress + Undoable Reset ---------- */
  function initChecklist() {
    var checkboxes = Array.prototype.slice.call(document.querySelectorAll('#hub-checklist input[type="checkbox"]'));
    var statusEl = document.getElementById('hub-checklist-status');
    var fillEl = document.getElementById('hub-progress-fill');
    var textEl = document.getElementById('hub-progress-text');
    var navBadgeEl = document.getElementById('hub-nav-check-badge');
    var resetBtn = document.getElementById('hub-check-reset');
    var printBtn = document.getElementById('hub-check-print');
    if (!checkboxes.length || !statusEl) return;

    var undoSnapshot = null;

    function loadState() {
      try {
        var raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        checkboxes.forEach(function (cb) {
          cb.checked = Boolean(raw[cb.dataset.check]);
        });
      } catch (e) {}
    }

    function updateGroupCounts() {
      var groups = Array.prototype.slice.call(document.querySelectorAll('#hub-checklist .te-checklist-group'));
      groups.forEach(function (group) {
        var items = Array.prototype.slice.call(group.querySelectorAll('input[type="checkbox"]'));
        var done = items.filter(function (cb) { return cb.checked; }).length;
        var badge = group.querySelector('.te-group-count');
        if (badge) {
          badge.textContent = done + '/' + items.length;
          badge.classList.toggle('is-complete', done === items.length && items.length > 0);
        }
      });
    }

    function saveAndRenderState() {
      var map = {};
      var done = 0;
      checkboxes.forEach(function (cb) {
        map[cb.dataset.check] = cb.checked;
        if (cb.checked) done += 1;
      });
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
      } catch (e) {}

      var total = checkboxes.length;
      var pct = total ? Math.round((done / total) * 100) : 0;

      if (fillEl) fillEl.style.width = pct + '%';
      if (textEl) textEl.textContent = done + ' / ' + total + ' (' + pct + '%)';
      if (navBadgeEl) navBadgeEl.textContent = done + '/' + total;
      updateGroupCounts();

      statusEl.className = 'te-readout te-hub-checklist-readout ' + (done === total ? 'good' : done >= 8 ? 'warn' : '');
      var msg = 'Production Readiness: ' + done + ' of ' + total + ' milestones complete (' + pct + '%). ' +
        (done === total
          ? 'All departments are green-lit for Opening Night — House may open on Stage Manager’s call!'
          : done === 0
            ? 'Start in Pre-Production by checking off your Script Breakdown and Ground Plan as your crew completes each step.'
            : 'Keep advancing through Pre-Production, Hang/Focus, RF/Audio Check, and Tech Week.');

      statusEl.innerHTML = '<span>' + esc(msg) + '</span>' +
        (undoSnapshot ? '<button id="hub-check-undo" class="te-button" type="button">Undo reset</button>' : '');

      var undoBtn = document.getElementById('hub-check-undo');
      if (undoBtn && undoSnapshot) {
        undoBtn.addEventListener('click', function () {
          var snap = undoSnapshot;
          undoSnapshot = null;
          checkboxes.forEach(function (cb) {
            cb.checked = Boolean(snap[cb.dataset.check]);
          });
          saveAndRenderState();
        });
      }
    }

    checkboxes.forEach(function (cb) {
      cb.addEventListener('change', function () {
        undoSnapshot = null;
        saveAndRenderState();
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        var anyChecked = checkboxes.some(function (cb) { return cb.checked; });
        if (!anyChecked) return;
        undoSnapshot = {};
        checkboxes.forEach(function (cb) {
          undoSnapshot[cb.dataset.check] = cb.checked;
          cb.checked = false;
        });
        saveAndRenderState();
      });
    }

    if (printBtn) {
      printBtn.addEventListener('click', function () {
        window.print();
      });
    }

    loadState();
    saveAndRenderState();
  }

  /* ---------- 5. Sticky Section Nav Scroll-Spy ---------- */
  function initScrollSpy() {
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.te-hub-jumpnav a[data-nav-section]'));
    if (!navLinks.length) return;

    function setActive(id) {
      navLinks.forEach(function (a) {
        a.setAttribute('aria-current', a.dataset.navSection === id ? 'true' : 'false');
      });
    }

    navLinks.forEach(function (a) {
      a.addEventListener('click', function () {
        setActive(a.dataset.navSection);
      });
    });

    if (typeof IntersectionObserver !== 'function') return;
    var sections = navLinks.map(function (a) {
      return document.getElementById(a.dataset.navSection);
    }).filter(Boolean);

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-25% 0px -62% 0px', threshold: 0 });

    sections.forEach(function (sec) { observer.observe(sec); });
  }

  initPathwayFilter();
  initRoadmap();
  initBreakdown();
  initChecklist();
  initScrollSpy();
})();
