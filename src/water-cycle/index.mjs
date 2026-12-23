import { initSimulation } from "./simulation.mjs";
import { initUsgsDiagram } from "./diagram.mjs";
import { initStatesLab } from "./states-lab.mjs";
import { initDropJourney } from "./drop-journey.mjs";
import { initDistributionChart } from "./distribution.mjs";
import { initTranspirationExplorer } from "./transpiration.mjs";

document.addEventListener('DOMContentLoaded', () => {
    const stageController = initStageSelector();
    initCycleHero(stageController);
    initSimulation(stageController);
    initUsgsDiagram();
    initStatesLab();
    initDropJourney();
    initDistributionChart();
    initTranspirationExplorer();
    initVocabularyFilter();
    initQuiz();
    initScavengerHunt();
    initContentsToggle();
    initKeyboardNavigation();
});

function initStageSelector() {
    const buttons = Array.from(document.querySelectorAll('.stage-btn'));
    const explanations = Array.from(document.querySelectorAll('.stage-explanation'));
    const pins = Array.from(document.querySelectorAll('[data-stage-pin]'));
    const stageData = [
        { name: 'Evaporation', state: 'Liquid to gas', driver: '☀️ Solar energy (happens at any temperature)' },
        { name: 'Condensation', state: 'Gas to liquid / ice', driver: '❄️ Cooling air below the dew point' },
        { name: 'Precipitation', state: 'Liquid or ice falling', driver: '⬇️ Gravity overcoming updrafts' },
        { name: 'Collection', state: 'Liquid or frozen surface water', driver: '⬇️ Gravity across land slopes' },
        { name: 'Infiltration', state: 'Liquid moving underground', driver: '⬇️ Gravity through porous soil & rock' },
        { name: 'Transpiration', state: 'Liquid to gas through plants', driver: '☀️ Sun-driven leaf evaporation & stomata' }
    ];

    let activeIndex = 0;

    function activate(index, userTriggered = false) {
        activeIndex = (index + stageData.length) % stageData.length;
        buttons.forEach((button, buttonIndex) => {
            const isActive = buttonIndex === activeIndex;
            button.classList.toggle('active', isActive);
            button.setAttribute('aria-pressed', String(isActive));
        });
        pins.forEach((pin) => {
            const isActive = Number(pin.dataset.stagePin) === activeIndex;
            pin.classList.toggle('is-active', isActive);
            pin.setAttribute('aria-pressed', String(isActive));
        });
        explanations.forEach((explanation, expIndex) => {
            explanation.hidden = expIndex !== activeIndex;
        });
        document.dispatchEvent(new CustomEvent('watercycle:stagechange', {
            detail: { index: activeIndex, userTriggered, ...stageData[activeIndex] }
        }));
    }

    buttons.forEach((button, index) => {
        button.addEventListener('click', () => activate(index, true));
    });
    pins.forEach((pin) => {
        pin.addEventListener('click', (event) => {
            event.stopPropagation();
            activate(Number(pin.dataset.stagePin), true);
        });
    });

    activate(0, false);

    return {
        getActiveIndex: () => activeIndex,
        getStageData: (index = activeIndex) => stageData[index],
        activate
    };
}

function initCycleHero(stageController) {
    const referenceDiagram = document.getElementById('cycle-reference-diagram');
    const playPauseBtn = document.getElementById('cycle-play-pause-btn');
    const prevBtn = document.getElementById('cycle-prev-btn');
    const nextBtn = document.getElementById('cycle-next-btn');
    const stageReadout = document.getElementById('cycle-stage-readout');
    const stateReadout = document.getElementById('cycle-state-readout');
    const tempReadout = document.getElementById('cycle-temp-readout');
    if (!referenceDiagram) return;

    let activeIndex = stageController.getActiveIndex();
    let playing = false;

    function syncPlayButton() {
        if (!playPauseBtn) return;
        playPauseBtn.textContent = playing ? 'Pause Tour' : 'Start Auto-Tour';
        playPauseBtn.setAttribute('aria-pressed', String(playing));
    }

    function stopAutoTour() {
        if (!playing) return;
        playing = false;
        syncPlayButton();
    }

    function updateReadouts(index) {
        activeIndex = (index + 6) % 6;
        const active = stageController.getStageData(activeIndex);
        if (stageReadout) stageReadout.textContent = active.name;
        if (stateReadout) stateReadout.textContent = active.state;
        if (tempReadout) tempReadout.textContent = active.driver;
        referenceDiagram.dataset.stage = active.name.toLowerCase();
    }

    playPauseBtn?.addEventListener('click', () => {
        playing = !playing;
        syncPlayButton();
    });
    prevBtn?.addEventListener('click', () => {
        stopAutoTour();
        stageController.activate(activeIndex - 1, true);
    });
    nextBtn?.addEventListener('click', () => {
        stopAutoTour();
        stageController.activate(activeIndex + 1, true);
    });

    document.addEventListener('watercycle:stagechange', (event) => {
        if (event.detail.userTriggered) stopAutoTour();
        updateReadouts(event.detail.index);
    });

    updateReadouts(activeIndex);
    syncPlayButton();

    window.setInterval(() => {
        if (playing && !document.hidden) {
            stageController.activate(activeIndex + 1, false);
        }
    }, 5000);
}

/* ============================================================================
   VOCABULARY FILTER (#vocabulary)
   ============================================================================ */

function initVocabularyFilter() {
    const filterButtons = Array.from(document.querySelectorAll('[data-vocab-filter]'));
    const cards = Array.from(document.querySelectorAll('.vocab-card[data-vocab-cat]'));
    if (!filterButtons.length || !cards.length) return;

    filterButtons.forEach((button) => {
        button.addEventListener('click', () => {
            const filter = button.dataset.vocabFilter;
            filterButtons.forEach((btn) => {
                const active = btn === button;
                btn.classList.toggle('is-active', active);
                btn.classList.toggle('reset', !active);
                btn.setAttribute('aria-pressed', String(active));
            });
            cards.forEach((card) => {
                card.hidden = filter !== 'all' && card.dataset.vocabCat !== filter;
            });
        });
    });
}

/* ============================================================================
   QUICK CHECK QUIZ (#quiz — manual Next + missed-question review)
   ============================================================================ */

function initQuiz() {
    const questions = [
        ['Under the same sun and temperature, when does water evaporate faster?', ['Into dry air', 'Into 95% humid air', 'Only at 100°C', 'Only in winter'], 0, 'Drier air has a larger moisture difference from the water surface, allowing more net evaporation.'],
        ['Which two engines work together to keep Earth’s water cycle moving?', ['Wind and ocean tides', 'Solar energy and gravity', 'Moonlight and magnetism', 'Earth’s core and rivers'], 1, 'Solar energy lifts water by heating and evaporation, while gravity pulls precipitation, runoff, and groundwater downhill.'],
        ['What happens to rising water vapor before it forms a cloud?', ['It boils at 100°C', 'It cools below its dew point and condenses', 'It freezes instantly into solid hail', 'It sinks into aquifers'], 1, 'Rising air expands and cools until it reaches its dew point (saturation), forming visible droplets or ice crystals.'],
        ['Approximately what percentage of all water on Earth is freshwater?', ['96.5%', '50%', '2.5%', '0.3%'], 2, 'About 96.5% is in the oceans (plus 0.9% other saline water), leaving only 2.5% freshwater — mostly frozen or underground.'],
        ['Which process describes water soaking down into soil pores toward an aquifer?', ['Sublimation', 'Infiltration', 'Transpiration', 'Condensation'], 1, 'Infiltration moves surface water downward through soil and rock layers into groundwater storage.'],
        ['How do plants release water vapor back into the atmosphere?', ['Transpiration through leaf stomata', 'Deposition on roots', 'Melting xylem tubes', 'Runoff through bark'], 0, 'Roots draw soil water up through xylem and release invisible vapor through microscopic leaf pores called stomata.'],
        ['What happens when snow or ice turns directly into water vapor without melting first?', ['Deposition', 'Condensation', 'Sublimation', 'Percolation'], 2, 'Sublimation skips the liquid phase (solid → gas), while deposition goes the opposite way (gas → solid).'],
        ['Why can a warmer climate cause BOTH heavier downpours and worse droughts?', ['Warm air holds more vapor before saturating and dries soils faster', 'Oceans stop evaporating when temperatures rise', 'Gravity becomes stronger during summer heat waves', 'Clouds stop condensing over continents'], 0, 'Warmer air holds ~7% more water vapor per °C, drying land between storms while feeding heavier rainfall when storms form.']
    ];

    const container = document.getElementById('quiz-questions');
    const nextBtn = document.getElementById('quiz-next-btn');
    const results = document.getElementById('quiz-results');
    const reviewList = document.getElementById('quiz-review-list');
    const scoreCounter = document.getElementById('quiz-score-counter');
    const progressLabel = document.getElementById('quiz-progress-label');
    const progressBar = document.getElementById('quiz-progress-bar');
    const scoreMessage = document.getElementById('score-message');
    const retake = document.getElementById('retake-quiz-btn');
    if (!container || !nextBtn) return;

    let current = 0;
    let score = 0;
    let locked = false;
    let missed = [];

    function updateMeta() {
        if (scoreCounter) scoreCounter.textContent = `${score}/${questions.length} correct`;
        if (progressLabel) progressLabel.textContent = current < questions.length ? `Question ${current + 1} of ${questions.length}` : 'Quiz complete';
        if (progressBar) progressBar.style.width = `${(current / questions.length) * 100}%`;
    }

    function showResults() {
        container.hidden = true;
        nextBtn.hidden = true;
        results.hidden = false;
        if (progressBar) progressBar.style.width = '100%';
        if (scoreMessage) {
            scoreMessage.textContent = score >= 7
                ? `Strong work: ${score}/${questions.length}!`
                : `You scored ${score}/${questions.length}. Review any missed items below and try again.`;
        }
        if (reviewList) {
            reviewList.replaceChildren();
            if (!missed.length) {
                const p = document.createElement('p');
                p.textContent = 'Perfect score — you mastered every water-cycle concept in this check!';
                reviewList.appendChild(p);
            } else {
                missed.forEach((item) => {
                    const div = document.createElement('div');
                    div.className = 'quiz-review-item';
                    div.innerHTML = `<strong>${item.q}</strong><br>Answer: <em>${item.a}</em> — ${item.exp}`;
                    reviewList.appendChild(div);
                });
            }
        }
    }

    function renderQuestion() {
        const [question, answers, correctIndex, explanation] = questions[current];
        container.innerHTML = '';
        nextBtn.hidden = true;
        const card = document.createElement('div');
        card.className = 'quiz-question';
        card.innerHTML = `<h3>Question ${current + 1}</h3><p>${question}</p>`;
        const options = document.createElement('div');
        options.className = 'answer-options';
        const feedback = document.createElement('p');
        feedback.className = 'distribution-tooltip';
        feedback.setAttribute('aria-live', 'polite');
        feedback.hidden = true;

        answers.forEach((answer, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'answer-btn';
            button.textContent = answer;
            button.addEventListener('click', () => {
                if (locked) return;
                locked = true;
                const correct = index === correctIndex;
                if (correct) {
                    score += 1;
                } else {
                    missed.push({ q: question, a: answers[correctIndex], exp: explanation });
                }
                [...options.children].forEach((child, childIndex) => {
                    child.disabled = true;
                    if (childIndex === correctIndex) child.classList.add('correct');
                    if (childIndex === index && !correct) child.classList.add('incorrect');
                });
                feedback.hidden = false;
                feedback.textContent = `${correct ? 'Correct.' : 'Not quite.'} ${explanation}`;
                updateMeta();
                nextBtn.textContent = current + 1 < questions.length ? 'Next Question →' : 'See Results →';
                nextBtn.hidden = false;
                nextBtn.focus();
            });
            options.appendChild(button);
        });
        card.append(options, feedback);
        container.appendChild(card);
    }

    nextBtn.addEventListener('click', () => {
        current += 1;
        locked = false;
        if (current < questions.length) {
            renderQuestion();
            updateMeta();
        } else {
            showResults();
        }
    });

    retake?.addEventListener('click', () => {
        current = 0;
        score = 0;
        locked = false;
        missed = [];
        results.hidden = true;
        container.hidden = false;
        renderQuestion();
        updateMeta();
    });

    renderQuestion();
    updateMeta();
}

/* ============================================================================
   SCAVENGER HUNT (#scavenger — flexible validation, Enter key, non-spoiling hints)
   ============================================================================ */

function initScavengerHunt() {
    const validators = [
        {
            test: (v) => includesAll(v, ['evaporat', 'condens', 'precipit', 'infiltrat', 'transpir']) && (v.includes('collect') || v.includes('runoff')),
            hint: 'Make sure you include all 6 stages: E…, C…, P…, Collection (or Runoff), I…, and T….',
            sample: 'Evaporation, condensation, precipitation, collection, infiltration, and transpiration.'
        },
        {
            test: (v) => (v.includes('sun') || v.includes('solar')) && (v.includes('gravity') || v.includes('heat') || v.includes('warm') || v.includes('energy') || v.includes('evaporat') || v.includes('drive')),
            hint: 'Name the Sun (providing heat/energy to lift vapor) and check "Two Engines" for gravity pulling water downhill!',
            sample: 'The Sun and gravity drive the cycle: solar energy heats water to drive evaporation and winds, while gravity pulls rain and runoff downhill.'
        },
        {
            test: (v) => (v.includes('96.5') || v.includes('97') || v.includes('97.5') || v.includes('96')) && (v.includes('2.5') || v.includes('3%') || v.includes('1%')),
            hint: 'Include both percentages: oceans (~96.5%–97%) and total freshwater (2.5%).',
            sample: 'Oceans hold 96.5% of Earth’s water (about 97.4% including other saltwater), and only 2.5% is freshwater.'
        },
        {
            test: (v) => (v.includes('plant') || v.includes('leaf') || v.includes('leaves') || v.includes('tree') || v.includes('stoma')) &&
                         (v.includes('ocean') || v.includes('lake') || v.includes('river') || v.includes('surface') || v.includes('water bod') || v.includes('puddle') || v.includes('soil')),
            hint: 'Mention both sources: open water surfaces (oceans/lakes) vs. plants/leaves releasing vapor.',
            sample: 'Evaporation comes from open water bodies like oceans and lakes, while transpiration comes from plants releasing vapor through leaves.'
        },
        {
            test: (v) => (v.includes('cool') || v.includes('cold') || v.includes('dew point') || v.includes('temperature drop')) &&
                         (v.includes('droplet') || v.includes('liquid') || v.includes('cloud') || v.includes('fog') || v.includes('ice')),
            hint: 'Explain what causes it (vapor cooling below its dew point) and what forms (liquid droplets or clouds).',
            sample: 'Cooling air causes invisible water vapor to condense into tiny liquid droplets or ice crystals, forming clouds and fog.'
        },
        {
            test: (v) => (v.includes('underground') || v.includes('beneath') || v.includes('soil') || v.includes('rock') || v.includes('aquifer')) &&
                         (v.includes('fresh') || v.includes('drink') || v.includes('farm') || v.includes('crop') || v.includes('slow') || v.includes('centur') || v.includes('thousand') || v.includes('replenish') || v.includes('important') || v.includes('supply')),
            hint: 'Describe where groundwater is stored (underground/soil/aquifers) AND why we must use it carefully (slow recharge / vital drinking & farm supply).',
            sample: 'Groundwater is freshwater stored underground in soil and rock aquifers; it supplies drinking water and farms, and deep aquifers can take centuries to replenish.'
        }
    ];

    const scoreCounter = document.getElementById('hunt-score-counter');
    const progressLabel = document.getElementById('hunt-progress-label');
    const progressBar = document.getElementById('hunt-progress-bar');
    const correct = new Set();

    function checkItem(index) {
        const input = document.querySelector(`.hunt-input[data-hunt="${index}"]`);
        const feedback = document.getElementById(`hunt-feedback-${index}`);
        const value = (input?.value || '').trim().toLowerCase();
        if (!value) {
            feedback.className = 'hunt-feedback incorrect';
            feedback.textContent = 'Type an answer first, or use "Reveal Relevant Section" for clues.';
            return;
        }
        const ok = validators[index].test(value);
        if (ok) correct.add(index);
        feedback.className = `hunt-feedback ${ok ? 'correct' : 'incorrect'}`;
        feedback.textContent = ok
            ? `Correct! ${validators[index].sample}`
            : `Almost — ${validators[index].hint}`;
        if (scoreCounter) scoreCounter.textContent = `${correct.size}/6 correct`;
        if (progressLabel) progressLabel.textContent = correct.size === 6 ? 'All scavenger clues solved!' : `Solved ${correct.size} of 6`;
        if (progressBar) progressBar.style.width = `${(correct.size / 6) * 100}%`;
    }

    document.querySelectorAll('[data-hunt-check]').forEach((button) => {
        button.addEventListener('click', () => checkItem(Number(button.dataset.huntCheck)));
    });

    document.querySelectorAll('.hunt-input').forEach((input) => {
        input.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                checkItem(Number(input.dataset.hunt));
            }
        });
    });

    document.querySelectorAll('[data-hunt-reveal]').forEach((button) => {
        button.addEventListener('click', () => {
            const index = Number(button.dataset.huntReveal);
            const feedback = document.getElementById(`hunt-feedback-${index}`);
            if (feedback) {
                feedback.className = 'hunt-feedback';
                feedback.textContent = `Sample answer: ${validators[index].sample}`;
            }
        });
    });

    document.querySelectorAll('[data-hint-target]').forEach((button) => {
        button.addEventListener('click', () => {
            document.querySelector(button.dataset.hintTarget)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
}

function initContentsToggle() {
    const toggle = document.getElementById('toc-toggle');
    const toc = document.getElementById('water-cycle-toc');
    if (!toggle || !toc) return;
    toggle.addEventListener('click', () => {
        const expanded = toggle.getAttribute('aria-expanded') === 'true';
        toggle.setAttribute('aria-expanded', String(!expanded));
        toc.classList.toggle('is-open', !expanded);
    });
    toc.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            toggle.setAttribute('aria-expanded', 'false');
            toc.classList.remove('is-open');
        });
    });
    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !toc.classList.contains('is-open')) return;
        toggle.setAttribute('aria-expanded', 'false');
        toc.classList.remove('is-open');
        toggle.focus();
    });
    document.addEventListener('pointerdown', (event) => {
        if (!toc.classList.contains('is-open') || toc.contains(event.target) || toggle.contains(event.target)) return;
        toggle.setAttribute('aria-expanded', 'false');
        toc.classList.remove('is-open');
    });
}

function initKeyboardNavigation() {
    document.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        if (event.target.closest('input, select, textarea, button, a')) return;
        const buttons = Array.from(document.querySelectorAll('.stage-btn'));
        const activeIndex = buttons.findIndex((button) => button.classList.contains('active'));
        if (activeIndex === -1) return;
        const next = event.key === 'ArrowRight' ? activeIndex + 1 : activeIndex - 1;
        buttons[(next + buttons.length) % buttons.length].click();
    });
}

function includesAll(value, parts) {
    return parts.every((part) => value.includes(part));
}
