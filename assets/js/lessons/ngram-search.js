(function (root) {
  "use strict";

  // Base64-encoded K-12 safety blocklists so explicit terms do not appear verbatim in classroom source.
  const ENCODED_WORD_STEMS =
    "WyJhc3MiLCJhc3NlcyIsImhlbGwiLCJkYW1uIiwiZGFtbWl0IiwiY3JhcCIsInNleCIsInNleHkiLCJudWRlIiwibmFrZWQiLCJib29iIiwiYm9vYnMiLCJ0aXQiLCJ0aXRzIiwiY29jayIsImRpY2siLCJwdXNzeSIsImN1bSIsImFuYWwiLCJraWxsIiwia2lsbHMiLCJraWxsZWQiLCJraWxsaW5nIiwibXVyZGVyIiwiZ3VuIiwiZ3VucyIsImJvbWIiLCJib21icyIsImtuaWZlIiwia25pdmVzIiwiYmxvb2RiYXRoIiwiZ29yZSIsImRydWciLCJkcnVncyIsIndlZWQiLCJwb3QiLCJtZXRoIiwiY29jYWluZSIsImhlcm9pbiIsInZhcGUiLCJ2YXBpbmciLCJiZWVyIiwidm9ka2EiLCJ3aGlza2V5IiwiZHJ1bmsiLCJhbGNvaG9sIiwiY2FzaW5vIiwiZ2FtYmxlIiwiZ2FtYmxpbmciLCJiZXR0aW5nIiwiaG9lIiwic2x1dCIsIndob3JlIiwicGltcCIsInN0cmlwcGVyIiwiZmV0aXNoIiwia2luayIsImVyb3RpYyIsIm9yZ2FzbSIsInJhcGUiLCJtb2xlc3QiLCJhYnVzZSIsImhhdGUiLCJuYXppIiwidGVycm9yaXN0Iiwic3VpY2lkZSIsInNlbGZoYXJtIiwib3ZlcmRvc2UiLCJoYW5nIiwic2hvb3QiLCJzaG9vdGluZyIsInN0YWIiLCJwb2lzb24iLCJzdHVwaWQiLCJpZGlvdCIsIm1vcm9uIiwibG9zZXIiLCJ1Z2x5IiwiZmF0dHkiLCJreXMiLCJ3dGYiLCJzdGZ1IiwibG1hbyIsImxtZmFvIiwidHdhdCIsInNwaWMiLCJwcmljayIsImN1bnQiLCJmYWciLCJyZXRhcmQiLCJyZXRhcmRlZCIsImNoaW5rIiwid2FuayIsInBpc3MiLCJraWtlIl0=";
  const ENCODED_SEVERE_STEMS =
    "WyJmdWNrIiwic2hpdCIsImJpdGNoIiwiYmFzdGFyZCIsImFzc2hvbGUiLCJidWxsc2hpdCIsIm1vdGhlcmZ1Y2siLCJkdW1iYXNzIiwiamFja2FzcyIsImRpcHNoaXQiLCJwb3JuIiwiaGVudGFpIiwieHh4IiwibnNmdyIsIm9ubHlmYW5zIiwiZGlsZG8iLCJ2aWJyYXRvciIsImJsb3dqb2IiLCJoYW5kam9iIiwibWFzdHVyYmF0IiwiZWphY3VsYXQiLCJuaWdnZXIiLCJuaWdnYSIsImZhZ2dvdCIsInRyYW5ueSIsIndldGJhY2siXQ==";
  const ENCODED_UNSAFE_PHRASES =
    "WyJraWxsIHlvdXJzZWxmIiwiaG93IHRvIGRpZSIsIm1ha2UgYSBib21iIiwiYnVpbGQgYSBib21iIiwiYnV5IHdlZWQiLCJidXkgZHJ1Z3MiLCJzY2hvb2wgc2hvb3RpbmciLCJzaHV0IHVwIiwiaG93IHRvIGh1cnQiLCJob3cgdG8gc3RlYWwiLCJob3cgdG8gaGFjayBzb21lb25lIiwiY2hlYXQgb24gdGVzdCIsInNlbGYgaGFybSIsImhvdyB0byBraWxsIl0=";

  function decodeList(encoded) {
    const json =
      typeof atob === "function"
        ? atob(encoded)
        : Buffer.from(encoded, "base64").toString("utf8");
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) {
      throw new Error("Safety wordlist failed to decode as an array.");
    }
    return parsed;
  }

  const WORD_STEMS = new Set(decodeList(ENCODED_WORD_STEMS));
  const SEVERE_STEMS = decodeList(ENCODED_SEVERE_STEMS);
  const UNSAFE_PHRASES = decodeList(ENCODED_UNSAFE_PHRASES);

  function foldUnicode(text) {
    return String(text || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function decodeLeet(token, oneAs) {
    return token
      .replace(/0/g, "o")
      .replace(/1/g, oneAs || "i")
      .replace(/3/g, "e")
      .replace(/4/g, "a")
      .replace(/5/g, "s")
      .replace(/7/g, "t")
      .replace(/@/g, "a")
      .replace(/\$/g, "s")
      .replace(/!/g, "i")
      .replace(/\|/g, "i");
  }

  function expandTokenVariants(rawToken) {
    const clean = foldUnicode(rawToken).replace(/^[^a-z0-9@!$*|]+|[^a-z0-9@!$*|]+$/g, "");
    if (!clean) return [];

    const wildcardForms = clean.includes("*")
      ? [clean.replace(/\*/g, "u"), clean.replace(/\*/g, "i"), clean.replace(/\*/g, "")]
      : [clean];

    const out = new Set();
    for (const form of wildcardForms) {
      for (const oneAs of ["i", "l"]) {
        const leet = decodeLeet(form, oneAs).replace(/[^a-z0-9]/g, "");
        if (!leet) continue;
        out.add(leet);
        out.add(leet.replace(/(.)\1{2,}/g, "$1"));
        out.add(leet.replace(/(.)\1{2,}/g, "$1$1"));
        out.add(leet.replace(/(.)\1+/g, "$1"));
      }
    }
    return Array.from(out);
  }

  function normalizeForSafety(text) {
    const folded = foldUnicode(text);
    const cleaned = folded.replace(/[^\p{L}\p{N}@!$*|\s._'-]/gu, " ").replace(/\s+/g, " ").trim();
    const tokens = cleaned ? cleaned.split(/[\s._'-]+/).filter(Boolean) : [];
    return { folded, cleaned, tokens };
  }

  function checkSafety(rawText) {
    const text = String(rawText || "");
    if (!text.trim()) {
      return { safe: true, reason: null };
    }

    const { folded, cleaned, tokens } = normalizeForSafety(text);

    // Pass 1: Token-level checks (leetspeak, wildcard asterisks, stretched chars).
    for (const token of tokens) {
      const variants = expandTokenVariants(token);
      for (const variant of variants) {
        if (WORD_STEMS.has(variant)) {
          return {
            safe: false,
            reason: "K-12 Safe Filter paused predictions for an unsafe or inappropriate term."
          };
        }
        if (SEVERE_STEMS.some((stem) => variant.includes(stem))) {
          return {
            safe: false,
            reason: "K-12 Safe Filter paused predictions for an inappropriate term."
          };
        }
      }
    }

    // Pass 2: Spaced or punctuated single-character bypasses (e.g. "f u c k", "s.h.i.t").
    const spacedRuns = folded.match(/(?:^|[\s])(?:[a-z0-9@!$*|][\s._-]+){2,}[a-z0-9@!$*|](?=$|[\s])/g) || [];
    for (const run of spacedRuns) {
      const collapsed = run.replace(/[\s._-]+/g, "");
      const variants = expandTokenVariants(collapsed);
      for (const variant of variants) {
        if (WORD_STEMS.has(variant) || SEVERE_STEMS.some((stem) => variant.includes(stem))) {
          return {
            safe: false,
            reason: "K-12 Safe Filter paused predictions for a bypassed unsafe term."
          };
        }
      }
    }

    // Pass 3: Multi-word unsafe phrase matching.
    const normalizedPhrase = cleaned
      .split(/\s+/)
      .map((word) => decodeLeet(word.replace(/\*/g, "u"), "i").replace(/[^a-z0-9]/g, ""))
      .filter(Boolean)
      .join(" ");

    for (const phrase of UNSAFE_PHRASES) {
      if (normalizedPhrase.includes(phrase)) {
        return {
          safe: false,
          reason: "K-12 Safe Filter keeps search suggestions classroom-safe."
        };
      }
    }

    return { safe: true, reason: null };
  }

  const SAFE_STARTERS = [
    "why is the sky blue",
    "how does ai predict the next word",
    "what is an n-gram"
  ];

  // Curated K-12 query corpus with popularity weights, subjects, and classroom-safe summaries.
  const CURATED_QUERIES = [
    // Science & Space
    { query: "why is the sky blue", weight: 100, category: "Science", answer: "Sunlight scatters off gases in Earth's atmosphere, and shorter blue waves scatter much more than longer red waves." },
    { query: "why is the ocean salty", weight: 88, category: "Science", answer: "Rain washes dissolved minerals and salts from rocks on land into rivers, which carry them into the ocean over millions of years." },
    { query: "why is the sun hot", weight: 74, category: "Space", answer: "Intense gravity crushes hydrogen atoms together in the sun's core, releasing huge amounts of energy through nuclear fusion." },
    { query: "why is the moon sometimes visible during the day", weight: 68, category: "Space", answer: "The moon reflects bright sunlight and spends half of its orbit on the daytime side of Earth." },
    { query: "why is the earth round", weight: 64, category: "Space", answer: "Gravity pulls every part of a large planet evenly toward its center, shaping it into a sphere." },
    { query: "why is the rainforest important", weight: 60, category: "Science", answer: "Rainforests produce oxygen, store carbon, regulate rainfall, and shelter more than half of Earth's land species." },
    { query: "why do stars twinkle", weight: 86, category: "Space", answer: "Starlight bends as it passes through shifting layers of warm and cool air in Earth's atmosphere." },
    { query: "why do leaves change color", weight: 84, category: "Science", answer: "Shorter autumn days slow down green chlorophyll production, revealing yellow, orange, and red pigments in leaves." },
    { query: "why do volcanoes erupt", weight: 82, category: "Science", answer: "Trapped gases expand inside rising molten rock until pressure pushes magma out through cracks in Earth's crust." },
    { query: "why do we have seasons", weight: 80, category: "Space", answer: "Earth's axis is tilted about 23.5 degrees, so different hemispheres lean toward or away from the sun during the year." },
    { query: "why does the moon change shape", weight: 79, category: "Space", answer: "As the moon orbits Earth, we see different fractions of its sunlit half, creating phases from new to full." },
    { query: "why do earthquakes happen", weight: 72, category: "Science", answer: "Tectonic plates grind and snag against each other until built-up stress suddenly slips and sends waves through rock." },
    { query: "why does ice float on water", weight: 70, category: "Science", answer: "Water molecules lock into an open crystal lattice when they freeze, making ice less dense than liquid water." },
    { query: "why do clouds look white", weight: 66, category: "Science", answer: "Tiny water droplets and ice crystals inside clouds scatter all colors of sunlight almost equally." },
    { query: "how do clouds form", weight: 85, category: "Science", answer: "Warm moist air rises, cools down high in the sky, and condenses around tiny dust particles into droplets." },
    { query: "how do rainbows form", weight: 82, category: "Science", answer: "Raindrops bend, reflect, and split white sunlight into bands of color." },
    { query: "how does gravity work", weight: 89, category: "Science", answer: "Every object with mass pulls on other objects; bigger masses like planets pull strongly enough to hold moons in orbit." },
    { query: "how does photosynthesis work", weight: 87, category: "Science", answer: "Plants use sunlight, water, and carbon dioxide inside chloroplasts to make glucose sugar and release oxygen." },
    { query: "how far away is the moon", weight: 76, category: "Space", answer: "The moon orbits an average of 384,400 kilometers (about 238,855 miles) from Earth." },
    { query: "how hot is the sun", weight: 75, category: "Space", answer: "The sun's surface is about 5,500°C (10,000°F), while its core reaches roughly 15 million degrees Celsius." },
    { query: "how do volcanoes form", weight: 69, category: "Science", answer: "Magma rises where tectonic plates pull apart, collide, or sit over deep mantle hotspots." },
    { query: "how do magnets work", weight: 73, category: "Science", answer: "Aligned magnetic domains inside iron or nickel create north and south poles with an invisible force field." },
    { query: "how does electricity flow in a circuit", weight: 71, category: "Science", answer: "A closed loop lets electrons travel from a power source through wires and loads and back again." },
    { query: "how do airplanes stay in the air", weight: 77, category: "Science", answer: "Curved wings deflect air downward to create lift while engines provide thrust forward." },
    { query: "how do fossils form", weight: 65, category: "Science", answer: "Sand and mud bury ancient shells or bones quickly, and minerals slowly replace the hard parts into stone." },
    { query: "what is a black hole", weight: 90, category: "Space", answer: "A black hole is a region of space where gravity is so strong that even light cannot escape once it crosses the horizon." },
    { query: "what is dna", weight: 85, category: "Science", answer: "DNA is a double-helix molecule inside cells that stores instructions for building and running living things." },
    { query: "what are the planets in order", weight: 92, category: "Space", answer: "From the sun outward: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, and Neptune." },
    { query: "what makes thunder and lightning", weight: 78, category: "Science", answer: "Storm clouds build static charges that spark as lightning, superheating air so rapidly it booms as thunder." },
    { query: "what is the water cycle", weight: 83, category: "Science", answer: "Evaporation lifts water into the air, condensation forms clouds, and precipitation returns water to Earth." },
    { query: "what is an ecosystem", weight: 68, category: "Science", answer: "An ecosystem is a community of living organisms interacting with sunlight, water, soil, and air." },
    { query: "what is the solar system", weight: 74, category: "Space", answer: "Our solar system includes the sun, eight planets, dwarf planets, moons, asteroids, and comets bound by gravity." },
    { query: "can humans live on mars", weight: 77, category: "Space", answer: "Mars has frozen water and a 24.6-hour day, but settlers would need sealed habitats for oxygen, warmth, and radiation shielding." },
    { query: "when did dinosaurs go extinct", weight: 81, category: "Science", answer: "Non-avian dinosaurs went extinct about 66 million years ago after a giant asteroid impact changed Earth's climate." },
    { query: "where does wind come from", weight: 63, category: "Science", answer: "Uneven heating from the sun makes warm air rise and cooler air rush in to take its place." },
    { query: "what is climate vs weather", weight: 62, category: "Science", answer: "Weather describes conditions outside today, while climate is the long-term pattern averaged over decades." },
    { query: "how do solar panels make electricity", weight: 67, category: "Science", answer: "Photons of sunlight knock electrons loose inside silicon cells, creating a steady flow of electric current." },
    { query: "how fast does light travel", weight: 72, category: "Space", answer: "Light races through empty space at nearly 300,000 kilometers per second—fast enough to circle Earth 7.5 times in one second." },

    // Animals & Nature
    { query: "can dogs dream", weight: 86, category: "Animals", answer: "Yes—dogs enter REM sleep just like humans and often twitch their paws while replaying daytime memories." },
    { query: "can dogs see color", weight: 79, category: "Animals", answer: "Dogs see shades of blue and yellow clearly, though reds and greens look muted compared to human vision." },
    { query: "can dogs smell emotions", weight: 68, category: "Animals", answer: "Dogs can detect subtle changes in human sweat and stress hormones using hundreds of millions of scent receptors." },
    { query: "can penguins fly", weight: 82, category: "Animals", answer: "Penguins cannot fly in the air, but their flipper-shaped wings let them 'fly' swiftly underwater." },
    { query: "can cats see in the dark", weight: 76, category: "Animals", answer: "Cats need very little light because wide pupils and a reflective eye layer capture faint beams." },
    { query: "do fish sleep", weight: 75, category: "Animals", answer: "Fish rest in quiet, low-energy states with slower breathing, though most lack eyelids to close." },
    { query: "do bees make honey from nectar", weight: 71, category: "Animals", answer: "Honeybees sip flower nectar, add enzymes, and fan the water out inside wax honeycombs until honey forms." },
    { query: "why do cats purr", weight: 80, category: "Animals", answer: "Cats purr by vibrating throat muscles when they feel calm, happy, or when soothing themselves." },
    { query: "why do flamingos stand on one leg", weight: 74, category: "Animals", answer: "Tucking one leg up saves body heat and lets their locking leg joints balance effortlessly." },
    { query: "why do owls turn their heads so far", weight: 69, category: "Animals", answer: "Extra neck vertebrae and special blood vessels let owls rotate up to 270 degrees because their eyes stay fixed forward." },
    { query: "how do butterflies migrate", weight: 70, category: "Animals", answer: "Monarch butterflies use a sun compass and Earth's magnetic field to travel thousands of miles across generations." },
    { query: "how do whales communicate", weight: 67, category: "Animals", answer: "Whales sing structured clicks, whistles, and low songs that travel for miles through ocean water." },
    { query: "how do trees make oxygen", weight: 78, category: "Nature", answer: "During photosynthesis, leaves split water molecules and release oxygen gas into the air as a helpful byproduct." },
    { query: "how many hearts does an octopus have", weight: 83, category: "Animals", answer: "An octopus has three hearts: two pump blood to its gills and one pumps blood through its body." },
    { query: "what do pandas eat", weight: 76, category: "Animals", answer: "Giant pandas spend most of their day munching bamboo stems, shoots, and leaves." },
    { query: "what is the fastest land animal", weight: 81, category: "Animals", answer: "The cheetah can sprint up to 60–70 miles per hour in short bursts to catch prey." },
    { query: "what is the largest mammal on earth", weight: 73, category: "Animals", answer: "The blue whale is the largest animal known to have ever lived, reaching up to 100 feet long." },
    { query: "how do chameleons change color", weight: 72, category: "Animals", answer: "Chameleons shift tiny crystal layers inside skin cells to reflect different wavelengths of light." },
    { query: "why do fireflies glow", weight: 66, category: "Animals", answer: "A chemical reaction called bioluminescence mixes luciferin and oxygen to signal other fireflies at dusk." },
    { query: "why do dogs wag their tails", weight: 75, category: "Animals", answer: "Tail wagging signals excitement, greeting, curiosity, or alertness depending on speed and height." },

    // Math, Coding & AI
    { query: "what is an n-gram", weight: 98, category: "AI & CS", answer: "An n-gram is a sequence of n nearby words or tokens counted from training text to guess what comes next." },
    { query: "how does autocomplete work", weight: 96, category: "AI & CS", answer: "Autocomplete matches what you already typed and uses frequent patterns and n-gram probabilities to suggest likely completions." },
    { query: "how does ai predict the next word", weight: 95, category: "AI & CS", answer: "Language models score every candidate word in their vocabulary based on the previous words and pick high-probability continuations." },
    { query: "how does a search engine suggest queries", weight: 88, category: "AI & CS", answer: "Search bars combine popular historical searches, prefix matching, and next-word language statistics filtered for safety." },
    { query: "what is an algorithm", weight: 90, category: "AI & CS", answer: "An algorithm is a clear, step-by-step recipe for solving a problem or finishing a task." },
    { query: "what is binary code", weight: 89, category: "AI & CS", answer: "Binary represents letters, numbers, images, and sounds using only two symbols: 0 and 1." },
    { query: "what is machine learning", weight: 86, category: "AI & CS", answer: "Machine learning lets computers improve predictions from example data instead of hand-coding every rule." },
    { query: "what is a neural network", weight: 82, category: "AI & CS", answer: "A neural network layers connected mathematical units that adjust weights to recognize patterns in text or images." },
    { query: "what is a variable in coding", weight: 80, category: "AI & CS", answer: "A variable is a labeled box in computer memory that stores a number, text string, or true/false value." },
    { query: "what is pi in math", weight: 91, category: "Math", answer: "Pi (about 3.14159) is the ratio of any circle's circumference to its diameter." },
    { query: "what is a prime number", weight: 85, category: "Math", answer: "A prime number is a whole number greater than 1 with only two factors: 1 and itself." },
    { query: "what is the fibonacci sequence", weight: 77, category: "Math", answer: "Starting with 0 and 1, each new Fibonacci number is the sum of the two numbers right before it." },
    { query: "what is probability in math", weight: 79, category: "Math", answer: "Probability measures how likely an event is to happen on a scale from 0 (impossible) to 1 (certain)." },
    { query: "how do computers store numbers", weight: 81, category: "AI & CS", answer: "Computers encode numbers in base-2 binary bits representing powers of 2." },
    { query: "how do fractions work", weight: 78, category: "Math", answer: "The denominator counts equal parts in a whole, and the numerator counts how many parts you have." },
    { query: "how to find the area of a triangle", weight: 82, category: "Math", answer: "Multiply half of the triangle's base by its perpendicular height: Area = 1/2 × base × height." },
    { query: "how to solve a rubik's cube", weight: 84, category: "Math", answer: "Solving layer by layer uses short repeatable move sequences called algorithms." },
    { query: "how to code a game in scratch", weight: 83, category: "AI & CS", answer: "Snap motion, loop, and sensing blocks together to move sprites, check collisions, and track score." },
    { query: "how to write a python loop", weight: 80, category: "AI & CS", answer: "Use a 'for item in items:' loop to repeat steps cleanly across every element in a list." },
    { query: "how to make a simple html website", weight: 78, category: "AI & CS", answer: "Combine semantic HTML tags for structure, CSS rules for layout and color, and JavaScript for interaction." },
    { query: "how does encryption keep messages safe", weight: 74, category: "AI & CS", answer: "Encryption scrambles readable plaintext with a secret or public key so only authorized readers can decode it." },
    { query: "why do computers use binary", weight: 76, category: "AI & CS", answer: "Two voltage states (on and off) are fast, reliable, and resistant to electrical noise inside microchips." },

    // History & Geography
    { query: "who invented the computer", weight: 90, category: "History", answer: "Charles Babbage designed early mechanical computers in the 1800s, and pioneers like Ada Lovelace and Alan Turing shaped modern computing." },
    { query: "who invented the printing press", weight: 86, category: "History", answer: "Johannes Gutenberg built the movable-type printing press in Europe around 1440, transforming how books spread knowledge." },
    { query: "who invented the telephone", weight: 82, category: "History", answer: "Alexander Graham Bell patented the first practical speaking telephone in 1876." },
    { query: "who invented the light bulb", weight: 80, category: "History", answer: "Inventors including Humphry Davy, Joseph Swan, and Thomas Edison refined long-lasting incandescent bulbs." },
    { query: "who invented the internet", weight: 85, category: "History", answer: "Teams of researchers—including Vint Cerf, Bob Kahn, and Tim Berners-Lee for the Web—built packet networks into the modern internet." },
    { query: "who was ada lovelace", weight: 84, category: "History", answer: "Ada Lovelace wrote the first published computer algorithm in 1843 and foresaw that machines could manipulate music and symbols." },
    { query: "who was grace hopper", weight: 81, category: "History", answer: "Rear Admiral Grace Hopper pioneered the first compiler and helped shape English-like programming languages." },
    { query: "who was alan turing", weight: 79, category: "History", answer: "Alan Turing formalized computation, helped break Enigma codes, and proposed the Turing Test for machine intelligence." },
    { query: "who walked on the moon first", weight: 88, category: "History", answer: "Astronaut Neil Armstrong stepped onto the moon on July 20, 1969, during the Apollo 11 mission, followed by Buzz Aldrin." },
    { query: "when was the printing press invented", weight: 76, category: "History", answer: "Movable woodblock printing began earlier in China, and Gutenberg's metal-type press appeared around 1440." },
    { query: "where is the longest river in the world", weight: 78, category: "Geography", answer: "The Nile River in northeastern Africa (about 6,650 km) and South America's Amazon River are Earth's longest river systems." },
    { query: "where is the tallest mountain on earth", weight: 80, category: "Geography", answer: "Mount Everest rises 8,848.86 meters above sea level on the border of Nepal and Tibet." },
    { query: "what are the seven continents", weight: 87, category: "Geography", answer: "Africa, Antarctica, Asia, Australia, Europe, North America, and South America." },
    { query: "what are the five oceans", weight: 81, category: "Geography", answer: "The Pacific, Atlantic, Indian, Southern, and Arctic Oceans connect around the globe." },
    { query: "how were the pyramids built", weight: 79, category: "History", answer: "Skilled Egyptian crews hauled limestone blocks up ramps using sleds, water-slicked sand, and levers." },
    { query: "what was the silk road", weight: 74, category: "History", answer: "The Silk Road was a network of trade routes linking East Asia, South Asia, Persia, and the Mediterranean." },
    { query: "why do we celebrate earth day", weight: 69, category: "History", answer: "Started in 1970, Earth Day encourages communities and schools to protect ecosystems, clean water, and wildlife." },

    // Music, Art & School Life
    { query: "how do guitars make sound", weight: 77, category: "Music", answer: "Plucked strings vibrate air inside the hollow wooden body or magnetic pickups to create musical notes." },
    { query: "how many keys are on a piano", weight: 82, category: "Music", answer: "A standard modern piano has 88 keys: 52 white keys and 36 black keys." },
    { query: "how to read sheet music", weight: 76, category: "Music", answer: "Staff lines and spaces show pitch height, while note shapes and stems show rhythm length." },
    { query: "how to mix primary colors", weight: 81, category: "Art", answer: "Combining red, yellow, and blue paint—or cyan, magenta, and yellow ink—creates orange, green, and purple." },
    { query: "how to draw a 3d cube", weight: 75, category: "Art", answer: "Draw two overlapping squares of the same size and connect their matching corners with straight diagonal lines." },
    { query: "how to fold an origami crane", weight: 74, category: "Art", answer: "Start from a square bird base, fold crisp petal creases, and shape the neck, tail, and wings." },
    { query: "how to make a paper airplane fly farther", weight: 85, category: "STEM", answer: "Keep wing folds symmetrical, crease firmly with a ruler, and add tiny upward elevator bends on the tail." },
    { query: "how to play chess opening moves", weight: 78, category: "Games", answer: "Control center squares with pawns, develop knights and bishops early, and castle your king to safety." },
    { query: "how to write a haiku poem", weight: 80, category: "Language", answer: "Write three unrhymed lines following a 5-7-5 syllable pattern centered on a vivid moment in nature." },
    { query: "how to write a persuasive paragraph", weight: 71, category: "Language", answer: "State a clear claim, support it with two concrete facts or examples, and finish with a wrap-up sentence." },
    { query: "how to study for a science test", weight: 79, category: "School", answer: "Quiz yourself from memory, draw labeled diagrams, and teach key ideas out loud to a partner." },
    { query: "how to bake chocolate chip cookies", weight: 83, category: "Cooking", answer: "Cream butter and sugar, mix in egg and vanilla, fold in flour and chocolate chips, and bake until golden." },
    { query: "fun science fair project ideas", weight: 86, category: "STEM", answer: "Test bridge shapes for strength, compare solar oven designs, or measure how music tempo affects plant watering habits." },
    { query: "good books for middle schoolers", weight: 74, category: "Reading", answer: "Try adventure, mystery, science fiction, or illustrated biographies from your school library shelf." },
    { query: "classroom teamwork games", weight: 70, category: "School", answer: "Build the tallest spaghetti-and-marshmallow tower, solve relay logic puzzles, or map a shared timeline." },
    { query: "healthy snack ideas for school", weight: 68, category: "Health", answer: "Apple slices, roasted chickpeas, carrot sticks, yogurt parfaits, and trail mix provide steady energy." },

    // Extra rich prefix variety for common search beginnings
    { query: "can cats hear better than humans", weight: 67, category: "Animals", answer: "Cats can hear high-pitched ultrasonic sounds far above human hearing range." },
    { query: "can plants grow without soil", weight: 72, category: "Science", answer: "Hydroponic systems grow plants using mineral-rich water and support media instead of soil." },
    { query: "can you see the great wall from space", weight: 69, category: "Space", answer: "From low orbit it is nearly invisible without camera zoom because it is narrow and blends with surrounding stone." },
    { query: "how long does it take to get to mars", weight: 74, category: "Space", answer: "Robotic spacecraft typically take 6 to 9 months to reach Mars when Earth and Mars align." },
    { query: "how long do sea turtles live", weight: 66, category: "Animals", answer: "Many sea turtles live 50 to 80 years or more in healthy ocean habitats." },
    { query: "how tall is the eiffel tower", weight: 70, category: "Geography", answer: "The Eiffel Tower stands 330 meters tall including its broadcast antennas." },
    { query: "what happens if you drop a feather on the moon", weight: 73, category: "Space", answer: "With no air resistance on the moon, a feather and a hammer fall at the exact same speed." },
    { query: "what causes ocean tides", weight: 75, category: "Science", answer: "The moon's gravitational pull—along with the sun's pull—creates daily high and low ocean bulges." },
    { query: "what is photosynthesis for kids", weight: 76, category: "Science", answer: "Photosynthesis is how green plants turn sunlight, water, and air into plant food and fresh oxygen." },
    { query: "what is a metaphor example", weight: 72, category: "Language", answer: "A metaphor compares two things directly without 'like' or 'as'—for example, 'the classroom was a beehive of ideas.'" },
    { query: "what is the capital of japan", weight: 73, category: "Geography", answer: "Tokyo is the capital of Japan and one of the largest cities in the world." },
    { query: "where do penguins live", weight: 74, category: "Animals", answer: "Wild penguins live in the Southern Hemisphere, from icy Antarctica to temperate coasts and the Galapagos." },
    { query: "when was nasa founded", weight: 67, category: "Space", answer: "NASA was established on July 29, 1958, to lead civil space exploration and aeronautics research." },
    { query: "why do giraffes have long necks", weight: 76, category: "Animals", answer: "Long necks help giraffes reach high acacia leaves that few other herbivores can eat." },
    { query: "why do we yawn", weight: 71, category: "Science", answer: "Yawning stretches jaw muscles, boosts alertness, and often spreads socially when we see others yawn." },
    { query: "how do bees find flowers", weight: 72, category: "Animals", answer: "Bees spot ultraviolet patterns on petals and remember landmarks to guide hive-mates with waggle dances." },
    { query: "how does a compass work", weight: 77, category: "Science", answer: "A lightweight magnetized needle rotates freely to align with Earth's magnetic field lines." },
    { query: "how does 3d printing work", weight: 78, category: "STEM", answer: "A 3D printer slices a digital model into thin layers and deposits melted plastic or resin one layer at a time." },
    { query: "how does wifi send data", weight: 76, category: "AI & CS", answer: "Wi-Fi routers encode digital 0s and 1s onto high-frequency radio waves traveling between antennas." },
    { query: "how does sound travel", weight: 75, category: "Science", answer: "Sound travels as compression waves bumping molecules together through air, water, or solid objects." },
    { query: "why do airplanes leave white trails", weight: 68, category: "Science", answer: "Hot jet exhaust meets freezing upper-atmosphere air and condenses into narrow ice-crystal contrails." },
    { query: "what is a solar eclipse", weight: 82, category: "Space", answer: "A solar eclipse happens when the moon moves directly between Earth and the sun, casting a shadow on Earth." },
    { query: "what is a lunar eclipse", weight: 76, category: "Space", answer: "A lunar eclipse occurs when Earth passes between the sun and a full moon, tinting the moon coppery red." },
    { query: "what is static electricity", weight: 74, category: "Science", answer: "Static electricity is an imbalance of positive and negative electric charges waiting on a surface until they spark." },
    { query: "what is the periodic table", weight: 79, category: "Science", answer: "The periodic table organizes chemical elements by atomic number so elements with similar properties sit in columns." },
    { query: "what are renewable energy sources", weight: 75, category: "Science", answer: "Solar, wind, hydroelectric, and geothermal energy replenish naturally without running out." },
    { query: "what is artificial intelligence", weight: 89, category: "AI & CS", answer: "Artificial intelligence is software designed to spot patterns, make predictions, or solve problems from data." },
    { query: "what is a tokenizer in ai", weight: 72, category: "AI & CS", answer: "A tokenizer splits sentences into small word pieces or symbols so a language model can count and predict them." },
    { query: "what is temperature in language models", weight: 71, category: "AI & CS", answer: "Temperature controls how safe or adventurous a model is when picking the next word from its probability list." },
    { query: "how do submarines dive underwater", weight: 69, category: "STEM", answer: "Submarines fill ballast tanks with seawater to become denser and dive, then pump compressed air back in to surface." },
    { query: "how do bridges hold heavy trucks", weight: 72, category: "STEM", answer: "Triangles, arches, and tension cables spread downward loads safely into towers and solid ground supports." },
    { query: "how to build a balloon powered car", weight: 73, category: "STEM", answer: "Attach bottle-cap wheels on straw axles and let escaping air push the lightweight car forward by Newton's third law." },
    { query: "how to grow beans in a cup", weight: 70, category: "Science", answer: "Wrap a pinto bean in a damp paper towel inside a clear cup on a sunny windowsill to watch roots sprout." },
    { query: "how to read a topographic map", weight: 65, category: "Geography", answer: "Contour lines connect points of equal elevation; tightly packed lines show steep hills." },
    { query: "how to tell if a website is reliable", weight: 76, category: "Digital Literacy", answer: "Check who wrote it, look for cited evidence, verify dates, and cross-check facts across trusted sources." },
    { query: "how to stay safe online for kids", weight: 79, category: "Digital Literacy", answer: "Keep personal info private, use strong unique passwords, and tell a trusted adult if something feels off." },
    { query: "who wrote the poem the road not taken", weight: 66, category: "Language", answer: "American poet Robert Frost published 'The Road Not Taken' in 1916." },
    { query: "who discovered gravity", weight: 78, category: "History", answer: "Isaac Newton formulated the law of universal gravitation in 1687 to explain both falling apples and planetary orbits." },
    { query: "who discovered electricity", weight: 74, category: "History", answer: "Many scientists studied electricity over centuries, with Benjamin Franklin, Alessandro Volta, and Michael Faraday making breakthroughs." },
    { query: "who discovered penicillin", weight: 71, category: "History", answer: "Alexander Fleming noticed in 1928 that a Penicillium mold naturally stopped bacteria from growing." },
    { query: "why do birds fly in a v formation", weight: 75, category: "Animals", answer: "Each bird rides the rising swirl of air off the wingtip ahead, saving energy on long migrations." },
    { query: "why is mars red", weight: 80, category: "Space", answer: "Iron oxide—the same rusty mineral found on old metal—covers Mars's dusty surface." },
    { query: "why is mercury so hot and cold", weight: 65, category: "Space", answer: "Mercury has almost no atmosphere to trap heat, so its sunny side bakes while its night side freezes." },
    { query: "why is saturn famous for its rings", weight: 69, category: "Space", answer: "Saturn's wide rings sparkle brightly because they are made of billions of reflective ice and rock chunks." },
    { query: "what is a meteor shower", weight: 70, category: "Space", answer: "A meteor shower happens when Earth passes through a trail of comet dust that burns brightly in our atmosphere." },
    { query: "what is the milky way galaxy", weight: 74, category: "Space", answer: "The Milky Way is our home barred-spiral galaxy holding over 100 billion stars including the sun." },
    { query: "how many bones are in the human body", weight: 82, category: "Science", answer: "An adult human skeleton has 206 bones, while babies start with around 270 softer bones that fuse as they grow." },
    { query: "how does the human heart pump blood", weight: 77, category: "Science", answer: "Four muscular chambers squeeze rhythmically to send blood to the lungs for oxygen and out to every cell." },
    { query: "what is the greenhouse effect", weight: 76, category: "Science", answer: "Atmosphere gases let sunlight in and trap some outgoing heat, keeping Earth warm—though extra gases trap too much." },
    { query: "how do glaciers shape valleys", weight: 66, category: "Science", answer: "Slow-moving rivers of thick ice scrape rock beneath them, carving wide U-shaped mountain valleys." },
    { query: "what is the difference between speed and velocity", weight: 69, category: "Science", answer: "Speed tells how fast something moves, while velocity includes both speed and direction." },
    { query: "what are similes vs metaphors", weight: 64, category: "Language", answer: "A simile compares with 'like' or 'as,' while a metaphor states one thing directly is another." },
    { query: "how to find the perimeter of a rectangle", weight: 73, category: "Math", answer: "Add all four side lengths together: Perimeter = 2 × (length + width)." },
    { query: "how to convert fractions to decimals", weight: 75, category: "Math", answer: "Divide the top numerator by the bottom denominator—for example, 3/4 equals 3 ÷ 4 = 0.75." },
    { query: "how to make slime safely without borax", weight: 72, category: "STEM", answer: "Mix school glue with baking soda and saline contact solution while keeping hands clean and supervised." },
    { query: "how to care for a classroom pet rabbit", weight: 68, category: "Animals", answer: "Provide fresh hay, leafy greens, clean water daily, and quiet gentle handling." },
    { query: "can robots feel emotions", weight: 79, category: "AI & CS", answer: "No—robots can simulate friendly words or recognize tone patterns, but they have no real feelings or consciousness." },
    { query: "can ai make mistakes", weight: 83, category: "AI & CS", answer: "Yes! Because AI predicts likely patterns rather than knowing truth, it can confidently invent wrong facts." },
    { query: "why do n-grams fail on long sentences", weight: 77, category: "AI & CS", answer: "A short memory window only sees the last few words, so it forgets topics mentioned earlier in the paragraph." },
    { query: "why is training data important in ai", weight: 80, category: "AI & CS", answer: "An AI learns directly from its training examples—messy, narrow, or unsafe examples produce flawed predictions." },
    { query: "why do stars have different colors", weight: 70, category: "Space", answer: "Hotter stars shine blue-white, medium stars like our sun glow yellow-white, and cooler stars look red-orange." },
    { query: "how do coral reefs support ocean life", weight: 68, category: "Science", answer: "Coral reefs shelter roughly a quarter of marine species with food, hiding places, and calm nursery waters." },
    { query: "what is the scientific method", weight: 84, category: "Science", answer: "Ask a testable question, form a hypothesis, run a fair experiment, analyze data, and share conclusions." },
    { query: "how do vaccines help the immune system", weight: 71, category: "Science", answer: "Vaccines safely train white blood cells to recognize a germ's outer markers before a real infection arrives." },
    { query: "what is a food web in biology", weight: 73, category: "Science", answer: "A food web maps how energy flows from sunlight and plants to herbivores, predators, and decomposers." },
    { query: "how do wind turbines generate power", weight: 69, category: "STEM", answer: "Moving air spins angled blades attached to a generator that converts motion into electrical energy." },
    { query: "what is symmetry in geometry", weight: 74, category: "Math", answer: "A shape has symmetry when flipping, turning, or sliding it leaves an exact mirror match." },
    { query: "how to measure angles with a protractor", weight: 72, category: "Math", answer: "Line up the center mark on the vertex, align one ray with zero, and read where the second ray crosses the arc." },
    { query: "who was katherine johnson", weight: 79, category: "History", answer: "NASA mathematician Katherine Johnson calculated precise orbital trajectories that guided Mercury and Apollo astronauts home." },
    { query: "who was marie curie", weight: 81, category: "History", answer: "Physicist and chemist Marie Curie discovered polonium and radium and became the first person to win two Nobel Prizes." },
    { query: "how do sound waves make music", weight: 75, category: "Music", answer: "Steady vibrations create repeating sound waves whose frequency sets the pitch and whose amplitude sets the loudness." },
    { query: "how to write a friendly thank you note", weight: 67, category: "Language", answer: "Name the specific kindness, share how it helped you, and sign warmly with your name." }
  ];

  // Sentence-formatted corpus built from curated queries so students can inspect it inside the N-gram Lab below.
  const SEARCH_LAB_CORPUS = CURATED_QUERIES.slice(0, 60)
    .map((entry) => {
      const q = entry.query.charAt(0).toUpperCase() + entry.query.slice(1);
      return `${q}?`;
    })
    .join(" ");

  function tokenizeWords(text) {
    return String(text || "")
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .map((w) => w.replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, ""))
      .filter(Boolean);
  }

  function buildSearchModel(queries) {
    const list = Array.isArray(queries) ? queries : CURATED_QUERIES;
    const unigrams = new Map();
    const bigrams = new Map();
    const trigrams = new Map();
    const vocabWeights = new Map();

    const addNested = (map, key, nextWord, weight) => {
      if (!map.has(key)) map.set(key, new Map());
      const row = map.get(key);
      row.set(nextWord, (row.get(nextWord) || 0) + weight);
    };

    for (const item of list) {
      const words = tokenizeWords(item.query);
      const weight = Number(item.weight) || 1;
      for (let i = 0; i < words.length; i += 1) {
        const w = words[i];
        unigrams.set(w, (unigrams.get(w) || 0) + weight);
        vocabWeights.set(w, (vocabWeights.get(w) || 0) + weight);
        if (i + 1 < words.length) {
          addNested(bigrams, w, words[i + 1], weight);
        }
        if (i + 2 < words.length) {
          addNested(trigrams, `${w}\u0001${words[i + 1]}`, words[i + 2], weight);
        }
      }
    }

    const toSortedList = (row) => {
      let total = 0;
      for (const count of row.values()) total += count;
      return Array.from(row.entries())
        .map(([word, count]) => ({ word, weight: count, probability: total ? count / total : 0 }))
        .sort((a, b) => b.weight - a.weight);
    };

    const bigramDist = new Map();
    for (const [k, row] of bigrams.entries()) bigramDist.set(k, toSortedList(row));

    const trigramDist = new Map();
    for (const [k, row] of trigrams.entries()) trigramDist.set(k, toSortedList(row));

    const vocab = Array.from(vocabWeights.entries())
      .map(([word, weight]) => ({ word, weight }))
      .sort((a, b) => b.weight - a.weight);

    const sortedQueries = list.slice().sort((a, b) => (b.weight || 0) - (a.weight || 0));

    return {
      queries: sortedQueries,
      unigrams,
      bigramDist,
      trigramDist,
      vocab
    };
  }

  const DEFAULT_MODEL = buildSearchModel(CURATED_QUERIES);

  function nextCandidates(model, contextWords) {
    if (contextWords.length >= 2) {
      const triKey = `${contextWords[contextWords.length - 2]}\u0001${contextWords[contextWords.length - 1]}`;
      const tri = model.trigramDist.get(triKey);
      if (tri && tri.length) {
        return { order: 3, source: "trigram", contextLabel: contextWords.slice(-2).join(" "), items: tri };
      }
    }
    if (contextWords.length >= 1) {
      const biKey = contextWords[contextWords.length - 1];
      const bi = model.bigramDist.get(biKey);
      if (bi && bi.length) {
        return { order: 2, source: "bigram", contextLabel: biKey, items: bi };
      }
    }
    return null;
  }

  function rolloutContinuation(model, seedWords, firstNextWord, maxSteps) {
    const chain = seedWords.concat(firstNextWord);
    const added = [firstNextWord];
    const stopWords = new Set(["blue", "salty", "work", "form", "twinkle", "erupt", "dream", "fly", "sleep", "purr", "extinct", "computer", "moon", "sun", "pi", "dna", "gravity", "algorithm", "n-gram", "earth", "mars", "honey", "sound", "color", "oxygen", "shapes", "tides", "light"]);

    for (let step = 1; step < maxSteps; step += 1) {
      const next = nextCandidates(model, chain);
      if (!next || !next.items.length) break;
      const pick = next.items[0].word;
      if (added.includes(pick) && added.length >= 2) break;
      chain.push(pick);
      added.push(pick);
      if (stopWords.has(pick) && added.length >= 2) break;
    }

    return added.join(" ");
  }

  function splitDisplay(fullText, typedLower) {
    const trimmed = typedLower.trimStart();
    if (trimmed && fullText.toLowerCase().startsWith(trimmed)) {
      return {
        prefix: fullText.slice(0, trimmed.length),
        suffix: fullText.slice(trimmed.length)
      };
    }
    return { prefix: "", suffix: fullText };
  }

  function getSuggestions(rawInput, limit, customModel) {
    const cap = Math.max(1, Number(limit) || 6);
    const model = customModel || DEFAULT_MODEL;
    const inputStr = String(rawInput || "");

    const safety = checkSafety(inputStr);
    if (!safety.safe) {
      return {
        blocked: true,
        reason: safety.reason,
        query: "",
        suggestions: [],
        safeStarters: SAFE_STARTERS.slice(),
        ghost: "",
        contextInfo: "K-12 Safe Filter blocked unsafe input before n-gram prediction."
      };
    }

    const collapsedInput = inputStr.replace(/\s+/g, " ");
    const trimmedLower = collapsedInput.trim().toLowerCase();
    const hasTrailingSpace = /\s$/.test(collapsedInput);

    // Empty search bar: show trending K-12 starter searches.
    if (!trimmedLower) {
      const top = model.queries.slice(0, cap);
      const totalWeight = top.reduce((sum, item) => sum + item.weight, 0) || 1;
      const suggestions = top.map((item) => ({
        text: item.query,
        prefix: "",
        suffix: item.query,
        probability: item.weight / totalWeight,
        source: "trending",
        badge: "Popular K-12",
        category: item.category,
        answer: item.answer
      }));
      return {
        blocked: false,
        reason: null,
        query: "",
        suggestions,
        safeStarters: SAFE_STARTERS.slice(),
        ghost: "",
        contextInfo: "Start typing any question — top K-12 searches appear live."
      };
    }

    const results = [];
    const seen = new Set();

    const pushSuggestion = (entry) => {
      const key = entry.text.toLowerCase().trim();
      if (!key || seen.has(key)) return;
      if (!checkSafety(key).safe) return;
      seen.add(key);
      const parts = splitDisplay(entry.text, trimmedLower);
      results.push({
        ...entry,
        prefix: parts.prefix,
        suffix: parts.suffix
      });
    };

    // Tier 1: Exact prefix matches in the curated K-12 query corpus.
    const prefixMatches = model.queries.filter((item) => {
      const q = item.query.toLowerCase();
      return q.startsWith(trimmedLower) && (q.length > trimmedLower.length || !hasTrailingSpace);
    });
    const prefixWeightSum = prefixMatches.slice(0, cap).reduce((sum, item) => sum + item.weight, 0) || 1;

    for (const item of prefixMatches.slice(0, cap)) {
      pushSuggestion({
        text: item.query,
        probability: item.weight / prefixWeightSum,
        source: "popular",
        badge: item.category,
        category: item.category,
        answer: item.answer
      });
    }

    // Tier 2: Token-boundary / word-start matches across curated queries (when fewer than cap).
    if (results.length < cap) {
      const words = tokenizeWords(trimmedLower);
      const tokenMatches = model.queries.filter((item) => {
        const q = item.query.toLowerCase();
        if (seen.has(q)) return false;
        if (q.includes(` ${trimmedLower}`)) return true;
        if (words.length >= 1) {
          const qWords = tokenizeWords(q);
          return words.every((w, idx) =>
            idx === words.length - 1 && !hasTrailingSpace
              ? qWords.some((qw) => qw.startsWith(w))
              : qWords.includes(w)
          );
        }
        return false;
      });
      const remWeight = tokenMatches.slice(0, cap).reduce((sum, item) => sum + item.weight, 0) || 1;
      for (const item of tokenMatches) {
        if (results.length >= cap) break;
        pushSuggestion({
          text: item.query,
          probability: (item.weight / remWeight) * 0.85,
          source: "popular",
          badge: item.category,
          category: item.category,
          answer: item.answer
        });
      }
    }

    // Tier 3: Live trigram / bigram rollout predictions from the query corpus.
    let ngramTrace = null;
    const inputWords = tokenizeWords(trimmedLower);

    if (results.length < cap && inputWords.length >= 1) {
      const endsPartial = !hasTrailingSpace;
      const lastToken = inputWords[inputWords.length - 1];
      const exactVocabMatch = model.unigrams.has(lastToken);

      // If student is mid-word (e.g. "why is the sk"), complete the partial word first.
      if (endsPartial && (!exactVocabMatch || lastToken.length <= 3)) {
        const priorWords = inputWords.slice(0, -1);
        const contextMatch = nextCandidates(model, priorWords);
        const matchingVocab = model.vocab
          .filter((entry) => entry.word.startsWith(lastToken) && entry.word.length > lastToken.length)
          .slice(0, 6);

        for (const v of matchingVocab) {
          if (results.length >= cap) break;
          const completedSeed = priorWords.concat(v.word);
          const cont = nextCandidates(model, completedSeed);
          const tail = cont && cont.items.length
            ? ` ${rolloutContinuation(model, completedSeed, cont.items[0].word, 3)}`
            : "";
          const candidateText = `${completedSeed.join(" ")}${tail}`.trim();
          const prob = contextMatch
            ? (contextMatch.items.find((i) => i.word === v.word)?.probability || 0.18)
            : Math.min(0.75, 0.25 + v.weight / 400);

          pushSuggestion({
            text: candidateText,
            probability: prob,
            source: contextMatch ? contextMatch.source : "bigram",
            badge: contextMatch ? `${contextMatch.order}-gram` : "Word match",
            category: "N-Gram Guess",
            answer: null
          });
        }
      }

      // Continue full trailing context words with trigram/bigram probabilities.
      const next = nextCandidates(model, inputWords);
      if (next && next.items.length) {
        ngramTrace = `${next.order === 3 ? "Trigram" : "Bigram"} context "${next.contextLabel}" → top next word "${next.items[0].word}" (${Math.round(next.items[0].probability * 100)}%)`;
        for (const cand of next.items) {
          if (results.length >= cap) break;
          const continuation = rolloutContinuation(model, inputWords, cand.word, 3);
          const candidateText = `${inputWords.join(" ")} ${continuation}`.trim();
          pushSuggestion({
            text: candidateText,
            probability: cand.probability,
            source: next.source,
            badge: next.order === 3 ? "Trigram" : "Bigram",
            category: "N-Gram Guess",
            answer: null
          });
        }
      }
    }

    // Tier 4: Safe educational topic suffix fallback for novel safe words (e.g. "purple banana").
    if (results.length < cap) {
      const cleanBase = inputWords.join(" ") || trimmedLower;
      const safeSuffixes = [
        { tail: "facts for kids", prob: 0.42 },
        { tail: "science project", prob: 0.26 },
        { tail: "explained simply", prob: 0.16 },
        { tail: "fun trivia", prob: 0.08 },
        { tail: "history", prob: 0.05 },
        { tail: "drawing ideas", prob: 0.03 }
      ];
      for (const item of safeSuffixes) {
        if (results.length >= cap) break;
        if (cleanBase.endsWith(item.tail)) continue;
        pushSuggestion({
          text: `${cleanBase} ${item.tail}`,
          probability: item.prob,
          source: "safe-fallback",
          badge: "Safe topic",
          category: "Classroom Safe",
          answer: null
        });
      }
    }

    const top = results[0];
    let ghost = "";
    if (top && top.text.toLowerCase().startsWith(trimmedLower) && top.text.length > trimmedLower.length) {
      ghost = top.text.slice(trimmedLower.length);
    }

    const contextInfo =
      ngramTrace ||
      (prefixMatches.length
        ? `Matched ${prefixMatches.length} safe K-12 ${prefixMatches.length === 1 ? "query" : "queries"} starting with "${trimmedLower}".`
        : `Using safe educational topic completions for "${trimmedLower}".`);

    return {
      blocked: false,
      reason: null,
      query: trimmedLower,
      suggestions: results.slice(0, cap),
      safeStarters: SAFE_STARTERS.slice(),
      ghost,
      contextInfo
    };
  }

  function getSearchResult(rawQuery, customModel) {
    const model = customModel || DEFAULT_MODEL;
    const text = String(rawQuery || "").trim();
    const safety = checkSafety(text);
    if (!safety.safe) {
      return {
        blocked: true,
        query: "",
        title: "Search blocked by K-12 Safe Filter",
        category: "Safety Guard",
        summary: safety.reason,
        explanation: "Real classroom search engines filter unsafe queries before passing words to an autocomplete predictor."
      };
    }

    const normalized = text.toLowerCase().replace(/\s+/g, " ");
    const exact = model.queries.find((item) => item.query.toLowerCase() === normalized);
    if (exact) {
      return {
        blocked: false,
        query: exact.query,
        title: exact.query,
        category: exact.category,
        summary: exact.answer,
        explanation: `Matched directly from the K-12 query corpus (weight ${exact.weight}).`
      };
    }

    const prefixHit = model.queries.find((item) => item.query.toLowerCase().startsWith(normalized));
    if (prefixHit) {
      return {
        blocked: false,
        query: prefixHit.query,
        title: prefixHit.query,
        category: prefixHit.category,
        summary: prefixHit.answer,
        explanation: `Autocompleted "${text}" using popular prefix frequency.`
      };
    }

    const words = tokenizeWords(normalized);
    const next = nextCandidates(model, words);
    const summary = next
      ? `GramSearch used your trailing words ("${next.contextLabel}") to predict likely K-12 continuations like "${next.items[0].word}" (${Math.round(next.items[0].probability * 100)}%).`
      : `Your phrase "${text}" passed the K-12 Safe Filter and combined with classroom topic patterns.`;

    return {
      blocked: false,
      query: text,
      title: text,
      category: "N-Gram Prediction",
      summary,
      explanation: "Notice how n-grams guess from nearby word counts without actually understanding the topic."
    };
  }

  function initSearchUI() {
    if (typeof document === "undefined") return;
    const inputEl = document.getElementById("ngram-search-input");
    const formEl = document.getElementById("ngram-search-form");
    const ghostEl = document.getElementById("ngram-search-ghost");
    const clearEl = document.getElementById("ngram-search-clear");
    const listboxEl = document.getElementById("ngram-search-listbox");
    const safeBannerEl = document.getElementById("ngram-search-safe-banner");
    const resultEl = document.getElementById("ngram-search-result");
    const chipsEl = document.getElementById("ngram-search-chips");

    if (!inputEl || !formEl || !listboxEl || !safeBannerEl || !resultEl) return;

    let activeIndex = -1;
    let currentState = getSuggestions("", 6);
    let submittedResult = null;

    function escapeHtml(value) {
      return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function sendToLab(query) {
      const clean = String(query || "").trim() || "why is the";
      if (!checkSafety(clean).safe) return;
      window.dispatchEvent(
        new CustomEvent("ngram-search:explore", {
          detail: {
            query: clean,
            corpus: SEARCH_LAB_CORPUS
          }
        })
      );
      const labSection = document.getElementById("ngram-live");
      if (labSection) {
        labSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    function renderResultBar() {
      if (currentState.blocked) {
        resultEl.innerHTML =
          `<span class="ngram-search-trace-tag">Safe Guard</span>` +
          `<span class="ngram-search-trace-text">${escapeHtml(currentState.contextInfo)}</span>`;
        return;
      }

      if (submittedResult && !submittedResult.blocked) {
        resultEl.innerHTML =
          `<div class="ngram-search-answer">` +
            `<div class="ngram-search-answer-main">` +
              `<span class="ngram-search-answer-cat">${escapeHtml(submittedResult.category)}</span>` +
              `<strong class="ngram-search-answer-title">${escapeHtml(submittedResult.title)}</strong>` +
              `<span class="ngram-search-answer-copy">${escapeHtml(submittedResult.summary)}</span>` +
            `</div>` +
            `<button type="button" class="ngram-search-lab-btn" data-explore-query="${escapeHtml(submittedResult.query)}">Inspect in N-Gram Lab ↓</button>` +
          `</div>`;
        return;
      }

      const activeQuery = (inputEl.value || "").trim();
      const firstSuggestion = currentState.suggestions[0]?.text || "why is the sky blue";
      const exploreTarget = activeQuery || firstSuggestion;

      resultEl.innerHTML =
        `<div class="ngram-search-trace">` +
          `<span class="ngram-search-trace-tag">Live N-Gram Trace</span>` +
          `<span class="ngram-search-trace-text">${escapeHtml(currentState.contextInfo)}</span>` +
          `<button type="button" class="ngram-search-lab-btn" data-explore-query="${escapeHtml(exploreTarget)}">Inspect in N-Gram Lab ↓</button>` +
        `</div>`;
    }

    function renderList() {
      const suggestions = currentState.suggestions;
      listboxEl.innerHTML = "";

      if (currentState.blocked) {
        listboxEl.hidden = true;
        inputEl.setAttribute("aria-expanded", "false");
        inputEl.removeAttribute("aria-activedescendant");
        if (ghostEl) ghostEl.textContent = "";

        safeBannerEl.hidden = false;
        safeBannerEl.innerHTML =
          `<div class="ngram-search-safe-copy">` +
            `<strong>K-12 Safe Filter Active:</strong> ` +
            `<span>${escapeHtml(currentState.reason)} Try a classroom-friendly question instead:</span>` +
          `</div>` +
          `<div class="ngram-search-safe-actions">` +
            currentState.safeStarters
              .map(
                (starter) =>
                  `<button type="button" class="ngram-search-safe-starter" data-starter="${escapeHtml(starter)}">${escapeHtml(starter)}</button>`
              )
              .join("") +
          `</div>`;
        renderResultBar();
        return;
      }

      safeBannerEl.hidden = true;
      safeBannerEl.innerHTML = "";
      listboxEl.hidden = suggestions.length === 0;
      inputEl.setAttribute("aria-expanded", suggestions.length ? "true" : "false");

      if (ghostEl) {
        const raw = inputEl.value || "";
        if (raw.trim() && currentState.ghost) {
          ghostEl.innerHTML = `<span class="ngram-search-ghost-spacer">${escapeHtml(raw)}</span><span class="ngram-search-ghost-tail">${escapeHtml(currentState.ghost)}</span>`;
        } else {
          ghostEl.textContent = "";
        }
      }

      suggestions.forEach((item, index) => {
        const li = document.createElement("li");
        li.id = `ngram-search-opt-${index}`;
        li.role = "option";
        li.className = `ngram-search-item${index === activeIndex ? " is-active" : ""}`;
        li.setAttribute("aria-selected", index === activeIndex ? "true" : "false");
        li.dataset.index = String(index);
        li.dataset.query = item.text;

        const pct = Math.max(1, Math.round(item.probability * 100));

        li.innerHTML =
          `<span class="ngram-search-item-icon" aria-hidden="true">⌕</span>` +
          `<span class="ngram-search-item-text">` +
            (item.prefix ? `<span class="ngram-search-item-prefix">${escapeHtml(item.prefix)}</span>` : "") +
            `<strong class="ngram-search-item-suffix">${escapeHtml(item.suffix)}</strong>` +
          `</span>` +
          `<span class="ngram-search-item-meta">` +
            `<span class="ngram-search-item-badge">${escapeHtml(item.badge)}</span>` +
            `<span class="ngram-search-item-prob">${pct}%</span>` +
          `</span>`;

        listboxEl.appendChild(li);
      });

      if (activeIndex >= 0 && activeIndex < suggestions.length) {
        inputEl.setAttribute("aria-activedescendant", `ngram-search-opt-${activeIndex}`);
      } else {
        inputEl.removeAttribute("aria-activedescendant");
      }

      renderResultBar();
    }

    function updateFromInput(resetSubmission) {
      if (resetSubmission) submittedResult = null;
      const value = inputEl.value || "";
      if (clearEl) clearEl.hidden = value.length === 0;
      activeIndex = -1;
      currentState = getSuggestions(value, 6);
      renderList();
    }

    function submitQuery(rawQuery) {
      const target = String(rawQuery !== undefined ? rawQuery : inputEl.value || "").trim();
      if (!target) {
        const top = currentState.suggestions[0]?.text;
        if (!top) return;
        inputEl.value = top;
        updateFromInput(false);
        submittedResult = getSearchResult(top);
        renderResultBar();
        return;
      }

      const safety = checkSafety(target);
      if (!safety.safe) {
        currentState = getSuggestions(target, 6);
        submittedResult = null;
        renderList();
        return;
      }

      inputEl.value = target;
      if (clearEl) clearEl.hidden = false;
      activeIndex = -1;
      currentState = getSuggestions(target, 6);
      submittedResult = getSearchResult(target);
      renderList();
    }

    inputEl.addEventListener("input", () => {
      updateFromInput(true);
    });

    inputEl.addEventListener("keydown", (event) => {
      const count = currentState.suggestions.length;

      if (event.key === "ArrowDown" && count > 0 && !currentState.blocked) {
        event.preventDefault();
        activeIndex = (activeIndex + 1) % count;
        renderList();
        return;
      }

      if (event.key === "ArrowUp" && count > 0 && !currentState.blocked) {
        event.preventDefault();
        activeIndex = activeIndex <= 0 ? count - 1 : activeIndex - 1;
        renderList();
        return;
      }

      if (
        event.key === "ArrowRight" &&
        !currentState.blocked &&
        currentState.ghost &&
        inputEl.selectionStart === inputEl.value.length &&
        inputEl.selectionEnd === inputEl.value.length
      ) {
        event.preventDefault();
        inputEl.value = `${inputEl.value}${currentState.ghost}`;
        updateFromInput(true);
        return;
      }

      if (event.key === "Escape") {
        if (activeIndex >= 0) {
          event.preventDefault();
          activeIndex = -1;
          renderList();
        } else if (inputEl.value) {
          event.preventDefault();
          inputEl.value = "";
          updateFromInput(true);
        }
        return;
      }

      if (event.key === "Enter") {
        event.preventDefault();
        if (activeIndex >= 0 && currentState.suggestions[activeIndex]) {
          submitQuery(currentState.suggestions[activeIndex].text);
        } else {
          submitQuery(inputEl.value);
        }
      }
    });

    formEl.addEventListener("submit", (event) => {
      event.preventDefault();
      if (activeIndex >= 0 && currentState.suggestions[activeIndex]) {
        submitQuery(currentState.suggestions[activeIndex].text);
      } else {
        submitQuery(inputEl.value);
      }
    });

    if (clearEl) {
      clearEl.addEventListener("click", () => {
        inputEl.value = "";
        updateFromInput(true);
        inputEl.focus();
      });
    }

    listboxEl.addEventListener("click", (event) => {
      const item = event.target.closest(".ngram-search-item[data-query]");
      if (!item) return;
      submitQuery(item.dataset.query || "");
      inputEl.focus();
    });

    safeBannerEl.addEventListener("click", (event) => {
      const btn = event.target.closest("button[data-starter]");
      if (!btn) return;
      inputEl.value = btn.dataset.starter || "";
      updateFromInput(true);
      inputEl.focus();
    });

    if (chipsEl) {
      chipsEl.addEventListener("click", (event) => {
        const chip = event.target.closest("button[data-query]");
        if (!chip) return;
        inputEl.value = chip.dataset.query || "";
        updateFromInput(true);
        inputEl.focus();
      });
    }

    resultEl.addEventListener("click", (event) => {
      const btn = event.target.closest("button[data-explore-query]");
      if (!btn) return;
      sendToLab(btn.dataset.exploreQuery || "");
    });

    updateFromInput(true);
  }

  const api = {
    CURATED_QUERIES,
    SAFE_STARTERS,
    SEARCH_LAB_CORPUS,
    checkSafety,
    normalizeForSafety,
    buildSearchModel,
    getSuggestions,
    getSearchResult
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.NgramSearchEngine = api;
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initSearchUI);
    } else {
      initSearchUI();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
