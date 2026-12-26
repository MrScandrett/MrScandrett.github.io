// Language Foundations Lab: letters and sounds, phonics, words and sentences.
// Loaded by lessons/language-literature/languages/language-foundations-lab.html
    /* ── Panel tabs (open/close lives in lesson-layout.js) ─── */
    (function () {
      const tabs    = document.querySelectorAll(".ll-tab");

      function showPane(id) {
        document.querySelectorAll(".ll-pane").forEach(p => p.classList.remove("ll-active"));
        const pane = document.getElementById(id);
        if (pane) pane.classList.add("ll-active");
        tabs.forEach(t => t.setAttribute("aria-selected", t.dataset.pane === id ? "true" : "false"));
      }

      tabs.forEach(tab => tab.addEventListener("click", () => showPane(tab.dataset.pane)));
    })();

    /* ── Speech synthesis ─────────────────────────────── */
    const speak = text => {
      if (!("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      utt.rate = 0.82;
      window.speechSynthesis.speak(utt);
    };

    /* ── Alphabet & Sound Lab ─────────────────────────── */
    const SOUNDS = [
      { letter:"A", phoneme:"/a/",  word:"apple",    hint:"Short vowel — mouth opens wide.",                              choices:["apple","ball","cat","moon","ship"],    speech:"a, apple"    },
      { letter:"B", phoneme:"/b/",  word:"ball",     hint:"A voiced lip-pop. Feel your lips close.",                     choices:["apple","ball","fan","sun","rain"],     speech:"b, ball"     },
      { letter:"C", phoneme:"/k/",  word:"cat",      hint:"A hard /k/ at the back of the throat.",                      choices:["ant","ball","cat","dog","egg"],        speech:"k, cat"      },
      { letter:"D", phoneme:"/d/",  word:"dog",      hint:"A voiced stop — tongue behind top teeth.",                   choices:["cat","dog","fan","log","map"],         speech:"d, dog"      },
      { letter:"E", phoneme:"/e/",  word:"egg",      hint:"Short vowel — mid front of the mouth.",                      choices:["ant","egg","ice","oak","up"],          speech:"e, egg"      },
      { letter:"F", phoneme:"/f/",  word:"fan",      hint:"Upper teeth on lower lip — breath only, no voice.",          choices:["fan","man","pan","ran","van"],         speech:"f, fan"      },
      { letter:"G", phoneme:"/g/",  word:"goat",     hint:"A voiced stop at the back of the throat.",                   choices:["boat","coat","goat","note","road"],    speech:"g, goat"     },
      { letter:"H", phoneme:"/h/",  word:"hat",      hint:"A gentle breath — no contact between mouth parts.",          choices:["bat","cat","hat","mat","sat"],         speech:"h, hat"      },
      { letter:"I", phoneme:"/ɪ/",  word:"insect",   hint:"Short vowel — slightly open, middle front.",                 choices:["ant","egg","insect","oak","up"],       speech:"i, insect"   },
      { letter:"J", phoneme:"/dʒ/", word:"jar",      hint:"A voiced affricate — combines d and zh sounds.",             choices:["bar","car","far","jar","star"],        speech:"j, jar"      },
      { letter:"K", phoneme:"/k/",  word:"kite",     hint:"Same sound as C — tongue meets the soft palate.",            choices:["bite","kite","mite","site","white"],   speech:"k, kite"     },
      { letter:"L", phoneme:"/l/",  word:"leaf",     hint:"Tongue tip behind top teeth, sides open for air.",           choices:["beef","leaf","reef","teal","teeth"],   speech:"l, leaf"     },
      { letter:"M", phoneme:"/m/",  word:"moon",     hint:"Lips closed — sound travels through the nose.",              choices:["boon","moon","noon","soon","tune"],    speech:"m, moon"     },
      { letter:"N", phoneme:"/n/",  word:"nest",     hint:"Tongue behind top teeth — sound through the nose.",          choices:["best","fest","nest","rest","test"],    speech:"n, nest"     },
      { letter:"O", phoneme:"/ɒ/",  word:"octopus",  hint:"Short vowel — round lips, mid-back mouth.",                  choices:["ant","egg","ice","octopus","up"],      speech:"o, octopus"  },
      { letter:"P", phoneme:"/p/",  word:"pen",      hint:"A voiceless lip-pop — no throat vibration.",                 choices:["den","hen","men","pen","ten"],         speech:"p, pen"      },
      { letter:"Q", phoneme:"/kw/", word:"queen",    hint:"Always paired with U — produces a /kw/ blend.",              choices:["bean","green","queen","seen","teen"],  speech:"kw, queen"   },
      { letter:"R", phoneme:"/r/",  word:"rain",     hint:"Tongue curls back slightly — one of the trickiest sounds.",  choices:["cane","lane","mane","pain","rain"],    speech:"r, rain"     },
      { letter:"S", phoneme:"/s/",  word:"sun",      hint:"A voiceless hiss — air streams past the tongue tip.",        choices:["bun","fun","gun","run","sun"],         speech:"s, sun"      },
      { letter:"T", phoneme:"/t/",  word:"top",      hint:"A voiceless stop — tongue behind top teeth, then a pop.",    choices:["cop","hop","mop","pop","top"],         speech:"t, top"      },
      { letter:"U", phoneme:"/ʌ/",  word:"umbrella", hint:"Short vowel — central, relaxed jaw.",                        choices:["ant","egg","ice","oak","umbrella"],    speech:"u, umbrella" },
      { letter:"V", phoneme:"/v/",  word:"van",      hint:"Like F but voiced — teeth still rest on the lower lip.",     choices:["ban","can","fan","pan","van"],         speech:"v, van"      },
      { letter:"W", phoneme:"/w/",  word:"web",      hint:"Lips round then quickly open — a glide consonant.",          choices:["bed","fed","led","red","web"],         speech:"w, web"      },
      { letter:"X", phoneme:"/ks/", word:"fox",      hint:"Usually /ks/ — two sounds packed into one letter.",          choices:["box","dog","fox","lock","top"],        speech:"ks, fox"     },
      { letter:"Y", phoneme:"/j/",  word:"yarn",     hint:"A palatal glide — tongue near the roof of the mouth.",       choices:["barn","earn","fern","learn","yarn"],   speech:"y, yarn"     },
      { letter:"Z", phoneme:"/z/",  word:"zebra",    hint:"A voiced hiss — buzzy, like a bee.",                         choices:["cobra","parrot","rabbit","snake","zebra"], speech:"z, zebra"},
    ];

    let activeSound = SOUNDS[0];

    const alphaGrid    = document.getElementById("alphaGrid");
    const soundLetter  = document.getElementById("soundLetter");
    const soundPhoneme = document.getElementById("soundPhoneme");
    const soundHint    = document.getElementById("soundHint");
    const soundChoices = document.getElementById("soundChoices");
    const soundFb      = document.getElementById("soundFb");
    const soundSpeakBtn= document.getElementById("soundSpeakBtn");

    function renderAlpha() {
      alphaGrid.innerHTML = SOUNDS.map(s =>
        `<button class="lf-alpha-btn" type="button" data-letter="${s.letter}" aria-pressed="${s.letter === activeSound.letter}">${s.letter}</button>`
      ).join("");
    }

    function renderSoundInfo() {
      soundLetter.textContent  = activeSound.letter;
      soundPhoneme.textContent = `${activeSound.phoneme} as in ${activeSound.word}`;
      soundHint.textContent    = activeSound.hint;
      soundFb.className        = "lf-fb neutral";
      soundFb.textContent      = `${activeSound.letter} says ${activeSound.phoneme}. Which word starts with this sound?`;
      soundChoices.innerHTML = [...activeSound.choices].sort(() => 0.5 - Math.random()).map(w =>
        `<button class="lf-choice" type="button" data-word="${w}">${w}</button>`
      ).join("");
    }

    alphaGrid.addEventListener("click", e => {
      const btn = e.target.closest("[data-letter]");
      if (!btn) return;
      activeSound = SOUNDS.find(s => s.letter === btn.dataset.letter);
      speak(activeSound.speech);
      renderAlpha();
      renderSoundInfo();
    });

    soundChoices.addEventListener("click", e => {
      const btn = e.target.closest("[data-word]");
      if (!btn || btn.classList.contains("correct") || btn.classList.contains("wrong")) return;
      const ok = btn.dataset.word === activeSound.word;
      btn.classList.add(ok ? "correct" : "wrong");
      soundFb.className = `lf-fb ${ok ? "" : "err"}`;
      soundFb.textContent = ok
        ? `Correct! "${activeSound.word}" starts with ${activeSound.letter} (${activeSound.phoneme}).`
        : "Try another word.";
      if (ok) speak(activeSound.word);
    });

    soundSpeakBtn.addEventListener("click", () => speak(activeSound.speech));

    renderAlpha();
    renderSoundInfo();

    /* ── Phonics Builder ──────────────────────────────── */
    const PHONICS = {
      cat:  ["c","a","t"],
      sun:  ["s","u","n"],
      ship: ["sh","i","p"],
      chin: ["ch","i","n"],
      that: ["th","a","t"],
      frog: ["f","r","o","g"],
    };
    const PH_EXTRA = ["wh","ck","b","e","d","m","x"];

    let phTarget = "cat";
    let phBuilt  = [];

    const phTilesEl  = document.getElementById("phonicsTiles");
    const phOutputEl = document.getElementById("phonicsOutput");
    const phTargetEl = document.getElementById("phonicsTarget");
    const phChipsEl  = document.getElementById("phonicsTargets");
    const phFbEl     = document.getElementById("phonicsFb");

    function renderPhonics() {
      phTargetEl.textContent = phTarget;
      const tiles = [...new Set([...PHONICS[phTarget], ...PH_EXTRA])];
      phTilesEl.innerHTML = tiles.map((t, i) =>
        `<button class="lf-tile" type="button" data-tile="${t}" data-idx="${i}">${t}</button>`
      ).join("");
      phOutputEl.innerHTML = phBuilt.length
        ? phBuilt.map(t => `<span class="lf-tile placed">${t}</span>`).join("")
        : `<span class="lf-output-hint">Tap tiles to build the word →</span>`;
      phChipsEl.innerHTML = Object.keys(PHONICS).map(w =>
        `<button class="lf-chip${w === phTarget ? " on" : ""}" type="button" data-ph-target="${w}">${w}</button>`
      ).join("");
    }

    function checkPhonics() {
      if (phBuilt.join("") === phTarget) {
        phFbEl.className = "lf-fb";
        phFbEl.textContent = `${PHONICS[phTarget].join(" + ")} = ${phTarget} ✓`;
        speak(phTarget);
      } else if (phBuilt.length >= PHONICS[phTarget].length) {
        phFbEl.className = "lf-fb err";
        phFbEl.textContent = "That order doesn't make the word — reset and try again.";
      }
    }

    phTilesEl.addEventListener("click", e => {
      const btn = e.target.closest("[data-tile]");
      if (!btn || btn.classList.contains("used")) return;
      phBuilt.push(btn.dataset.tile);
      btn.classList.add("used");
      phOutputEl.innerHTML = phBuilt.map(t => `<span class="lf-tile placed">${t}</span>`).join("");
      checkPhonics();
    });

    phChipsEl.addEventListener("click", e => {
      const chip = e.target.closest("[data-ph-target]");
      if (!chip) return;
      phTarget = chip.dataset.phTarget;
      phBuilt  = [];
      phFbEl.className = "lf-fb neutral";
      phFbEl.textContent = `Build "${phTarget}" from left to right.`;
      renderPhonics();
    });

    document.getElementById("phonicsReset").addEventListener("click", () => {
      phBuilt = [];
      phFbEl.className = "lf-fb neutral";
      phFbEl.textContent = `Build "${phTarget}" from left to right.`;
      renderPhonics();
    });

    renderPhonics();

    /* ── Word Workshop ────────────────────────────────── */
    const WB_TILES      = ["s","u","n","c","l","a","p","r","o","b","t","mu","sic","ro","bot"];
    const WB_CHALLENGES = ["sun","clap","robot","music"];
    let wbTarget = "sun";
    let wbBuilt  = [];

    const wbBankEl   = document.getElementById("wordBank");
    const wbOutputEl = document.getElementById("workshopOutput");
    const wbChipsEl  = document.getElementById("wordChallenges");
    const wbFbEl     = document.getElementById("workshopFb");

    function renderWorkshop() {
      wbBankEl.innerHTML = WB_TILES.map(t =>
        `<button class="lf-tile" type="button" data-wb-tile="${t}">${t}</button>`
      ).join("");
      wbOutputEl.innerHTML = wbBuilt.length
        ? wbBuilt.map(t => `<span class="lf-tile placed">${t}</span>`).join("")
        : `<span class="lf-output-hint">Tap letters to spell a word →</span>`;
      wbChipsEl.innerHTML = WB_CHALLENGES.map(w =>
        `<button class="lf-chip${w === wbTarget ? " on" : ""}" type="button" data-wb-target="${w}">${w}</button>`
      ).join("");
    }

    wbBankEl.addEventListener("click", e => {
      const btn = e.target.closest("[data-wb-tile]");
      if (!btn) return;
      wbBuilt.push(btn.dataset.wbTile);
      wbOutputEl.innerHTML = wbBuilt.map(t => `<span class="lf-tile placed">${t}</span>`).join("");
      if (wbBuilt.join("") === wbTarget) {
        wbFbEl.className = "lf-fb";
        wbFbEl.textContent = `You built "${wbTarget}" ✓`;
        speak(wbTarget);
      }
    });

    wbChipsEl.addEventListener("click", e => {
      const chip = e.target.closest("[data-wb-target]");
      if (!chip) return;
      wbTarget = chip.dataset.wbTarget;
      wbBuilt  = [];
      wbFbEl.className = "lf-fb neutral";
      wbFbEl.textContent = `Try building "${wbTarget}".`;
      renderWorkshop();
    });

    document.getElementById("workshopReset").addEventListener("click", () => {
      wbBuilt = [];
      wbFbEl.className = "lf-fb neutral";
      wbFbEl.textContent = `Try building "${wbTarget}".`;
      renderWorkshop();
    });

    renderWorkshop();

    /* ── Syllable Lab ─────────────────────────────────── */
    const SYL_WORDS = [
      { word:"cat",       beats:["cat"],                count:1 },
      { word:"robot",     beats:["ro","bot"],            count:2 },
      { word:"music",     beats:["mu","sic"],            count:2 },
      { word:"computer",  beats:["com","pu","ter"],      count:3 },
      { word:"animal",    beats:["an","i","mal"],        count:3 },
      { word:"alphabet",  beats:["al","pha","bet"],      count:3 },
    ];

    document.getElementById("sylGrid").innerHTML = SYL_WORDS.map(item => `
      <article class="lf-syl-card">
        <p class="lf-syl-word">${item.word}</p>
        <div class="lf-beats">${item.beats.map(b => `<span class="lf-beat">${b}</span>`).join("")}</div>
        <div class="lf-claps">
          ${Array(item.count).fill('<span class="lf-clap-dot"></span>').join("")}
          <span class="lf-clap-lbl">${item.count} beat${item.count > 1 ? "s" : ""}</span>
        </div>
      </article>
    `).join("");

    /* ── Sentence Machine ─────────────────────────────── */
    const SENTENCES = [
      ["The","cat","runs."],
      ["I","see","the","moon."],
      ["The","robot","can","jump."],
      ["We","read","every","day."],
      ["The","small","robot","can","jump","over","the","red","box."],
    ];
    let sentIdx   = 0;
    let sentBuilt = [];

    const sentBankEl   = document.getElementById("sentenceBank");
    const sentLineEl   = document.getElementById("sentenceLine");
    const sentChipsEl  = document.getElementById("sentenceTargets");
    const sentFbEl     = document.getElementById("sentenceFb");

    function renderSentence() {
      const shuffled = [...SENTENCES[sentIdx]].sort(() => 0.5 - Math.random());
      sentBankEl.innerHTML = shuffled.map(w =>
        `<button class="lf-word-tile" type="button" data-sw="${w}">${w}</button>`
      ).join("");
      sentLineEl.innerHTML = sentBuilt.length
        ? sentBuilt.map(w => `<span class="lf-word-tile placed">${w}</span>`).join("")
        : `<span style="color: var(--text-muted, #64748b); font-size:0.8rem; font-style:italic;">Tap words to place them →</span>`;
      sentChipsEl.innerHTML = SENTENCES.map((words, i) =>
        `<button class="lf-chip${i === sentIdx ? " on" : ""}" type="button" data-st="${i}">${words.join(" ")}</button>`
      ).join("");
    }

    sentBankEl.addEventListener("click", e => {
      const btn = e.target.closest("[data-sw]");
      if (!btn) return;
      sentBuilt.push(btn.dataset.sw);
      btn.remove();
      sentLineEl.innerHTML = sentBuilt.map(w => `<span class="lf-word-tile placed">${w}</span>`).join("");
      if (sentBuilt.join(" ") === SENTENCES[sentIdx].join(" ")) {
        sentFbEl.className = "lf-fb";
        sentFbEl.textContent = "Sentence is correct ✓";
        speak(sentBuilt.join(" "));
      } else if (sentBuilt.length >= SENTENCES[sentIdx].length) {
        sentFbEl.className = "lf-fb err";
        sentFbEl.textContent = "Word order is off — reset and try again.";
      }
    });

    sentChipsEl.addEventListener("click", e => {
      const chip = e.target.closest("[data-st]");
      if (!chip) return;
      sentIdx   = Number(chip.dataset.st);
      sentBuilt = [];
      sentFbEl.className = "lf-fb neutral";
      sentFbEl.textContent = `Build: ${SENTENCES[sentIdx].join(" ")}`;
      renderSentence();
    });

    document.getElementById("sentenceReset").addEventListener("click", () => {
      sentBuilt = [];
      sentFbEl.className = "lf-fb neutral";
      sentFbEl.textContent = `Build: ${SENTENCES[sentIdx].join(" ")}`;
      renderSentence();
    });

    renderSentence();

    /* ── Read-Speak-Write Loop ────────────────────────── */
    document.getElementById("loopSpeakBtn").addEventListener("click", () => speak("moon"));

    const traceEl  = document.getElementById("traceWord");
    const useEl    = document.getElementById("sentenceUse");
    const loopFbEl = document.getElementById("loopFb");

    [traceEl, useEl].forEach(input => {
      input.addEventListener("input", () => {
        const traced = traceEl.value.trim().toLowerCase() === "moon";
        const used   = useEl.value.toLowerCase().includes("moon");
        if (traced && used) {
          loopFbEl.className = "lf-fb";
          loopFbEl.textContent = "Loop complete: you read, spoke, wrote, and used the word ✓";
        } else if (traced) {
          loopFbEl.className = "lf-fb neutral";
          loopFbEl.textContent = 'Good — now use "moon" in a sentence.';
        } else if (used) {
          loopFbEl.className = "lf-fb neutral";
          loopFbEl.textContent = 'Good — now type "moon" in the Write box.';
        } else {
          loopFbEl.className = "lf-fb neutral";
          loopFbEl.textContent = 'Read it → say it → type "moon" → use it in a sentence.';
        }
      });
    });
