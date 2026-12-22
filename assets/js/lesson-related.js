/*
 * Cross-references from other lessons back to the Constellations lesson.
 * Loaded by lesson-print-button.js, which every lesson already includes, so a new
 * link only needs an entry in LINKS below. Keyed by path under /lessons/.
 * Lessons with their own hand-written "Continue Exploring" block (Constellations)
 * have no entry here.
 */
(function () {
  'use strict';

  var CONSTELLATIONS = 'cosmology/constellations.html';
  var KHAYYAM = 'language-literature/pioneers/omar-khayyam.html';
  var PRACTICE = 'humanities/how-to-practice.html';
  var PRACTICE_TITLE = 'Practice: How to Get Good at Anything';

  var LINKS = {
    'humanities/psychology-of-polymaths.html': [
      [PRACTICE, PRACTICE_TITLE, 'Range needs depth: how deliberate practice, retrieval and spacing make the hours in your anchor field count.']
    ],
    'music/instruments/piano.html': [
      [PRACTICE, PRACTICE_TITLE, 'Loop the hard bars slowly, space your sessions, and plan a 30-minute practice that actually sticks.']
    ],
    'music/instruments/guitar.html': [
      [PRACTICE, PRACTICE_TITLE, 'Deliberate practice for chord changes: slow and clean first, then raise the metronome.']
    ],
    'music/instruments/ukulele.html': [
      [PRACTICE, PRACTICE_TITLE, 'Turn strumming time into real progress with short, focused, spaced sessions.']
    ],
    'music/instruments/kalimba.html': [
      [PRACTICE, PRACTICE_TITLE, 'Play it from memory first: retrieval practice and a session plan for any instrument.']
    ],
    'music/instruments/drums.html': [
      [PRACTICE, PRACTICE_TITLE, 'Rudiments are deliberate practice in pure form. Learn why, and how to plan each session.']
    ],
    'music/instruments/violin-fingerboard.html': [
      [PRACTICE, PRACTICE_TITLE, 'The violin study behind the 10,000-hour rule, and what it really found.']
    ],
    'music/theory/sheet-music-trainer.html': [
      [PRACTICE, PRACTICE_TITLE, 'Why quick-fire note drills work: retrieval, spacing and the forgetting curve.']
    ],
    'music/theory/fake-book.html': [
      [PRACTICE, PRACTICE_TITLE, 'Get more from every play-along with deliberate practice, variation and recording yourself.']
    ],
    'computer-science/algorithms-and-ai/chess-ai-core.html': [
      [PRACTICE, PRACTICE_TITLE, 'How masters see chunks, not pieces, and how to train with puzzles and reviewed games.']
    ],
    'computer-science/algorithms-and-ai/chess-origins-how-to-play.html': [
      [PRACTICE, PRACTICE_TITLE, 'From knowing the moves to playing well: how chess masters actually practise.']
    ],
    'computer-science/foundations/python-foundations.html': [
      [PRACTICE, PRACTICE_TITLE, 'Rewrite it from a blank file: retrieval practice and a session plan for learning to code.']
    ],
    '2d-design/drawing-foundations.html': [
      [PRACTICE, PRACTICE_TITLE, 'Draw the thing you avoid, from a reference, slowly: deliberate practice for artists.']
    ],
    'mathematics/foundations/math-foundations-lab.html': [
      [PRACTICE, PRACTICE_TITLE, 'Mix problem types and test yourself: the study habits that triple math scores a week later.']
    ],
    'mathematics/foundations/multiplication.html': [
      [PRACTICE, PRACTICE_TITLE, 'Facts stick through retrieval and spacing, not rereading. Plan your practice.']
    ],
    'mathematics/advanced-and-calculus/rubiks-cube-math.html': [
      [PRACTICE, PRACTICE_TITLE, 'Speedcubers are chunking machines: how practice turns algorithms into instant patterns.']
    ],
    'language-literature/languages/language-foundations-lab.html': [
      [PRACTICE, PRACTICE_TITLE, 'Spaced review beats cramming: watch the forgetting curve and plan your vocabulary practice.']
    ],
    'humanities/productivity-10-80-10.html': [
      [PRACTICE, PRACTICE_TITLE, 'Apply 10-80-10 to practice: recall warm-up, deliberate edge work, review and log.']
    ],
    'humanities/when-tools-think.html': [
      [PRACTICE, PRACTICE_TITLE, 'What the reps build that a tool cannot: deliberate practice, retrieval and desirable difficulty.']
    ],
    'music/pioneers/charlie-parker.html': [
      [PRACTICE, PRACTICE_TITLE, 'The cymbal, the woodshed, and the science of how practice builds mastery.']
    ],
    'music/pioneers/django-reinhardt.html': [
      [PRACTICE, PRACTICE_TITLE, 'Rebuilding a technique around two fingers: what deliberate practice can do.']
    ],
    'music/pioneers/paganini.html': [
      [PRACTICE, PRACTICE_TITLE, 'Not a deal with the devil: what research says about practice and virtuosity.']
    ],
    'music/pioneers/mozart.html': [
      [PRACTICE, PRACTICE_TITLE, 'Prodigy or practice? Outliers, the 10,000-hour rule, and what the research says.']
    ],
    'humanities/pioneers/leonardo-da-vinci.html': [
      [PRACTICE, PRACTICE_TITLE, 'The notebooks are a practice log. Learn the methods that make practice work.']
    ],
    'humanities/nobel-prize.html': [
      [PRACTICE, PRACTICE_TITLE, 'Decades of practice behind every prize: how experts actually train.']
    ],
    'computer-science/artificial-intelligence/ngram-predictor.html': [
      ['computer-science/artificial-intelligence/seq2seq-attention.html', 'Seq2Seq: Encoders, Decoders & Attention', 'From counting the last two words to reading the whole sentence: how neural translators work.'],
      ['computer-science/artificial-intelligence/attention-is-all-you-need.html', 'Attention Is All You Need: The Transformer', 'The next-word predictor grown up: the 2017 architecture behind GPT.']
    ],
    'computer-science/algorithms-and-ai/life-lab.html': [
      ['computer-science/artificial-intelligence/growing-neural-cellular-automata.html', 'Growing Neural Cellular Automata', 'Run Life backwards: start from the shape you want and train the local rule that grows it, then cut it and watch it heal.']
    ],
    'computer-science/artificial-intelligence/perceptron-lab.html': [
      ['computer-science/artificial-intelligence/seq2seq-attention.html', 'Seq2Seq: Encoders, Decoders & Attention', 'Stack neurons into a network that reads and writes sentences, then give it attention.']
    ],
    'computer-science/artificial-intelligence/ai-hacking.html': [
      ['computer-science/artificial-intelligence/attention-is-all-you-need.html', 'Attention Is All You Need: The Transformer', 'Look inside the model you are defending: how a Transformer reads every word of a prompt at once.']
    ],
    'engineering/mechanical-and-civil-design/hydra-matic-transmission.html': [
      ['engineering/mechanical-and-civil-design/mechanical-drives.html', 'Mechanical Drives: How Motors Move Things', 'Planetary sets are one of eighteen drives: run them beside worms, harmonic drives, belts, chains and ball screws.']
    ],
    'engineering/mechanical-and-civil-design/simple-machines-lab.html': [
      ['engineering/mechanical-and-civil-design/mechanical-drives.html', 'Mechanical Drives: How Motors Move Things', 'The screw and the wheel grown up: see how gears, belts and leadscrews carry a motor\'s power to a load.']
    ],
    'computer-science/robotics/robot-build-studio.html': [
      ['engineering/mechanical-and-civil-design/mechanical-drives.html', 'Mechanical Drives: How Motors Move Things', 'Choose the gearbox for your robot: compare planetary, harmonic, cycloidal and worm drives on backlash, torque and holding.']
    ],
    'physics/waves-and-sound/sound-and-vibration.html': [
      ['physics/waves-and-sound/binaural-beats.html', 'Binaural Beats: Two Ears, Two Tones', 'Send a different tone to each ear and compare it with ordinary acoustic beats and a same-tone control.'],
      ['physics/waves-and-sound/types-of-waves.html', 'Types of Waves', 'Sound is one kind of wave: compare it side by side with transverse, surface and electromagnetic waves.']
    ],
    'physics/waves-and-sound/point-wave.html': [
      ['physics/waves-and-sound/types-of-waves.html', 'Types of Waves', 'Transverse, longitudinal or surface? Watch how the medium itself moves as a wave passes.']
    ],
    'earth-science/structural-geology-modeler.html': [
      ['physics/waves-and-sound/types-of-waves.html', 'Types of Waves', 'Read P and S waves on a seismograph to locate a quake, and see how S-waves revealed the liquid outer core.']
    ],
    'technical-elements/audio-engineering/cymatics.html': [
      ['physics/waves-and-sound/physics-of-music.html', 'Physics of Music', 'Harmonics, resonance and tuning: the standing waves on a string that match the ones on a Chladni plate.'],
      ['physics/waves-and-sound/binaural-beats.html', 'Binaural Beats: Two Ears, Two Tones', 'From sound you can see to sound your brain assembles: compare beats in the air with beats between the ears.']
    ],
    'physics/waves-and-sound/physics-of-music.html': [
      ['technical-elements/audio-engineering/cymatics.html', 'Cymatics: The Geometry of Sound', 'See standing waves and resonant modes made visible in sand, water and slime on a vibrating plate.'],
      ['physics/waves-and-sound/binaural-beats.html', 'Binaural Beats: Two Ears, Two Tones', 'Take the interference lab further: what happens when each tone goes to a different ear?']
    ],
    'physics/waves-and-sound/digital-signal-processing.html': [
      ['mathematics/advanced-and-calculus/fourier-series.html', 'Fourier Series & Transform', 'Decompose any wave into sine components and explore epicycles, complex winding, and 2D image compression.'],
      ['physics/waves-and-sound/physics-of-music.html', 'Physics of Music', 'Connect harmonic spectra to plucked strings, standing waves, and musical tuning ratios.'],
      ['technical-elements/audio-engineering/eq-problem-frequency.html', 'Audio Equalizers: Find & Fix Problem Frequencies', 'Put digital filtering into studio practice with 7 equalizer architectures and real-time sweep-and-cut.']
    ],
    'life-sciences/human-ear-anatomy.html': [
      ['physics/waves-and-sound/binaural-beats.html', 'Binaural Beats: Two Ears, Two Tones', 'Put both ears to work: a listening lab on how the brain compares the signals from each side.']
    ],
    'language-literature/pioneers/arnaut-daniel.html': [[KHAYYAM, 'Omar Khayyam & the Rubáiyát', 'Another poem built on a rule: the AABA rubāʿī, read in three layers from the Persian to FitzGerald, plus a quatrain forge.']],
    'mathematics/algebra/completing-the-square.html': [[KHAYYAM, 'Omar Khayyam: Cubics by Conics', 'Al-Khwarizmi completed the square with geometry; two centuries later Khayyam solved cubics where a parabola meets a circle.']],
    'cosmology/apollo-moon-landing.html': [['computer-science/pioneers/margaret-hamilton.html', 'Margaret Hamilton: Software for the Moon', 'Investigate Apollo guidance software and compare overload recovery policies in a computer workload lab.']],
    'computer-science/pioneers/grace-hopper.html': [['computer-science/pioneers/margaret-hamilton.html', 'Margaret Hamilton: Software for the Moon', 'Continue from programming languages to dependable real-time flight software.']],
    'cosmology/pioneers/tycho-brahe.html': [[CONSTELLATIONS, 'Constellations: Cassiopeia and SN 1572', 'Find Cassiopeia on the star map, see where Tycho’s “new star” blazed in 1572, and read about the supernova remnant it left behind.']],
    'cosmology/uraniborg.html': [[CONSTELLATIONS, 'Constellations: the sky Brahe measured', 'Explore the star patterns Brahe catalogued, plus the Cassiopeia supernova of 1572.']],
    'cosmology/keplers-laws.html': [[CONSTELLATIONS, 'Constellations: the zodiac and the ecliptic', 'The planets Kepler tracked wander along the ecliptic through the twelve zodiac constellations.']],
    'cosmology/heliocentrism.html': [[CONSTELLATIONS, 'Constellations: the fixed stars', 'The stars that stayed “fixed” behind the wandering planets. Learn each constellation’s history and the light of its stars.']],
    'cosmology/planetary-system.html': [[CONSTELLATIONS, 'Constellations: where planets were found', 'Uranus was found in Gemini and Pluto near Delta Geminorum. Explore the zodiac band where the planets travel.']],
    'cosmology/solar-system/kuiper-belt.html': [[CONSTELLATIONS, 'Constellations: Gemini, home of Pluto’s discovery', 'Clyde Tombaugh found Pluto among the stars of Gemini in 1930. See the twins and their neighbors.']],
    'cosmology/universe-expansion.html': [[CONSTELLATIONS, 'Constellations: Virgo and the first quasar', 'Virgo holds a cluster of over a thousand galaxies and 3C 273, whose redshift revealed the first quasar.']],
    'cosmology/origins-of-the-universe.html': [[CONSTELLATIONS, 'Constellations: where the elements were forged', 'Cassiopeia A, Betelgeuse and Antares show how stars cook and scatter the heavy elements.']],
    'cosmology/event-horizon-telescope.html': [[CONSTELLATIONS, 'Constellations: aim at M87 and Sgr A*', 'M87 lies in Virgo and Sagittarius A* in Sagittarius. Learn to find the constellations the EHT targeted.']],
    'cosmology/roman-space-telescope.html': [[CONSTELLATIONS, 'Constellations: where exoplanets live', 'Kepler’s field is in Cygnus, TRAPPIST-1 in Aquarius, and 55 Cancri in Cancer.']],
    'cosmology/seti-search.html': [[CONSTELLATIONS, 'Constellations: the Wow! signal in Sagittarius', 'The 1977 Wow! signal came from the direction of Sagittarius. Explore that region of the sky.']],
    'cosmology/arecibo-message.html': [[CONSTELLATIONS, 'Constellations: learn the sky it was aimed into', 'Practice star-hopping across the northern sky with an interactive map.']],
    'cosmology/pale-blue-dot.html': [[CONSTELLATIONS, 'Constellations: the neighborhood of the pale blue dot', 'Every star in a constellation is another sun. Find their distances, temperatures and histories.']],
    'earth-science/seasons-and-the-heavens.html': [[CONSTELLATIONS, 'Constellations: the zodiac, precession and Spica', 'See how the equinox point has drifted from Aries into Pisces, and how Hipparchus discovered precession from Spica.']],
    'physics/modern-and-thermal/speed-of-light.html': [[CONSTELLATIONS, 'Constellations: every star is a look back in time', 'Betelgeuse is about 700 ly away, Deneb about 2,600. Click stars to see the age of the light you’re seeing.']],
    'chemistry/periodic-table.html': [[CONSTELLATIONS, 'Constellations: elements in starlight', 'Helium was found in the Sun before Earth. Read the spectra of Betelgeuse, Rigel, Cassiopeia A and more.']],
    'mathematics/foundations/numbers.html': [
      ['computer-science/security/cryptography-enigma.html', 'Cryptography & the Enigma Machine', 'See how prime numbers, modular arithmetic, and binary encodings protect secret messages.'],
      ['humanities/quadrivium.html', 'The Medieval Quadrivium', 'Explore how arithmetic, geometry, music, and astronomy were taught as four branches of number.']
    ],
    'mathematics/foundations/clocks-and-time.html': [
      [KHAYYAM, 'Omar Khayyam: A Calendar That Beats Yours', 'Race the Julian, Gregorian and Jalali calendars and find the leap rule 8/33 hiding in a continued fraction.'],
      ['cosmology/heliocentrism.html', 'Heliocentrism — The Sun at the Center', 'Connect sundials, solar days, and orbital periods to our changing model of the Solar System.'],
      ['physics/mechanics/pendulum.html', 'The Pendulum Lab', 'Discover why Galileo and Huygens used pendulum period to build the first accurate mechanical clocks.']
    ],
    'mathematics/foundations/measuring-length.html': [
      ['engineering/arduino-and-electronics/multimeter-lab.html', 'Multimeter Lab: Measuring Electricity', 'Put SI units (volts, amperes, ohms) to work on a live virtual circuit bench.']
    ],
    'mathematics/foundations/proportional-reasoning.html': [
      ['engineering/arduino-and-electronics/ohms-law.html', 'Ohm’s Law: Voltage, Current & Resistance', 'See direct and inverse proportionality in action inside an electrical circuit.'],
      ['physics/mechanics/levers.html', 'Levers & Mechanical Advantage', 'Balance torque with proportional distances from the fulcrum.']
    ],
    'mathematics/geometry-and-trigonometry/pythagoras.html': [
      ['humanities/school-of-athens.html', 'The School of Athens', 'Meet Pythagoras, Euclid, and Hypatia in Raphael’s fresco of classical mathematics and philosophy.'],
      ['physics/mechanics/vectors.html', 'Vectors: Magnitude & Direction', 'Use the Pythagorean theorem to combine perpendicular velocity and force components.']
    ],
    'mathematics/geometry-and-trigonometry/pi.html': [
      ['physics/mechanics/wheel-and-axle.html', 'Wheel & Axle Mechanics', 'See how circumference (2πr) translates rotational turns into linear distance.']
    ],
    'mathematics/geometry-and-trigonometry/soh-cah-toa.html': [
      ['physics/mechanics/vectors.html', 'Vectors: Resolving Forces with Sine & Cosine', 'Use SOH-CAH-TOA to split angled forces and velocities into horizontal and vertical components.']
    ],
    'mathematics/geometry-and-trigonometry/unit-circle-waves.html': [
      ['physics/waves-and-sound/sound-and-vibration.html', 'Sound & Vibration', 'Hear how sine waves on the unit circle become musical pitch, amplitude, and phase.'],
      ['physics/waves-and-sound/physics-of-music.html', 'The Physics of Music', 'Connect trigonometric wave frequency ratios to musical intervals and harmony.']
    ],
    'mathematics/advanced-and-calculus/fourier-series.html': [
      ['physics/waves-and-sound/digital-signal-processing.html', 'Digital Signal Processing (DSP)', 'Apply Fourier transforms to filter audio, sample signals, and analyze real-world waveforms.'],
      ['physics/waves-and-sound/physics-of-music.html', 'The Physics of Music & Overtones', 'See how harmonic overtones give each musical instrument its distinct timbre.']
    ],
    'mathematics/advanced-and-calculus/slope-of-a-curve.html': [
      ['physics/mechanics/kinematics.html', 'Kinematics: Position, Velocity & Acceleration', 'Watch instantaneous slope become velocity and acceleration in real physical motion.'],
      ['engineering/arduino-and-electronics/pid-control.html', 'PID Control Systems', 'See how the Derivative (D) term uses instantaneous slope to damp oscillations in robots.']
    ],
    'mathematics/advanced-and-calculus/time-derivatives-snap-crackle-pop.html': [
      ['physics/mechanics/kinematics.html', 'Kinematics Lab', 'Connect position, velocity, and acceleration curves to real-time motion experiments.'],
      ['engineering/arduino-and-electronics/pid-control.html', 'PID Control Lab', 'Explore how engineers control velocity, acceleration, and jerk in physical actuators.']
    ],
    'mathematics/advanced-and-calculus/eulers-number.html': [
      ['engineering/arduino-and-electronics/capacitors-rc-time.html', 'Capacitors & RC Time Constants', 'Watch e⁻ᵗ/RC govern how every capacitor charges and discharges in real circuits.']
    ],
    'mathematics/algebra/equations-iceberg.html': [
      ['physics/mechanics/newtons-laws.html', 'Newton’s Laws of Motion', 'Experiment with F = ma and see how physical equations predict real motion.'],
      ['cosmology/keplers-laws.html', 'Kepler’s Laws of Planetary Motion', 'Explore T² ∝ a³ and see how algebraic power laws govern planetary orbits.']
    ]
  };

  var script = document.currentScript;
  var path = location.pathname.replace(/^.*\/lessons\//, '');
  var entries = LINKS[path];
  if (!entries || !script || !script.src) return;

  var base = new URL('../../lessons/', script.src).href;

  function build() {
    if (document.querySelector('.lesson-related')) return;

    var style = document.createElement('style');
    style.textContent =
      '.lesson-related{max-width:960px;margin:2rem auto;padding:1rem 1.25rem;border:1px solid rgba(128,128,128,.4);' +
      'border-radius:12px;background:rgba(128,128,128,.1);color:inherit;font:inherit;line-height:1.5}' +
      '.lesson-related h2{font-size:1rem;margin:0 0 .5rem;color:inherit}' +
      '.lesson-related a{color:inherit;font-weight:700;text-decoration:underline}' +
      '.lesson-related p{margin:.15rem 0 .6rem;color:inherit}' +
      '@media print{.lesson-related{display:none}}';
    document.head.appendChild(style);

    var box = document.createElement('aside');
    box.className = 'lesson-related';
    box.setAttribute('aria-labelledby', 'lesson-related-title');
    var h = document.createElement('h2');
    h.id = 'lesson-related-title';
    h.textContent = 'Related lessons';
    box.appendChild(h);

    entries.forEach(function (e) {
      var p = document.createElement('p');
      var a = document.createElement('a');
      a.href = base + e[0];
      a.textContent = e[1] + ' →';
      p.appendChild(a);
      p.appendChild(document.createElement('br'));
      p.appendChild(document.createTextNode(e[2]));
      box.appendChild(p);
    });

    // Where <main> is the sim's flex row (.ll-stage), a block added to it squeezes the sim: use the scrolling column inside.
    var host = document.querySelector('main.ll-stage > .ll-sim, main:not(.ll-stage)') || document.querySelector('main') || document.body;
    host.appendChild(box);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build, { once: true });
  } else {
    build();
  }
}());
