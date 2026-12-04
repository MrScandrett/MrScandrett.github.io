// greccio-nativity-data.mjs — what the Greccio 1223 scene contains and what each
// station teaches. Pure data, no DOM or Three.js, so tests/greccio-nativity.test.mjs
// can check it. Used by greccio-nativity.mjs (the 3D sim) on
// lessons/bible-studies/birth-of-jesus-nativity.html.
//
// Coordinates are metres, y up, Three.js convention. The rock shelter opens toward +z;
// its back wall is near z = -11. The clearing where the townspeople stood is z = -5…2,
// and the path climbs out of the woods toward +z.
//
// layer: '1223'   — what Thomas of Celano says was there on Christmas night 1223
//        'vision' — the vision Celano reports one man saw (shown only when switched on)
//        'later'  — figures later crèches added; none of them stood at Greccio

export const CAVE = { center: [0, 0, -7], radius: 4.4 };

/** Where the walker may stand: a rough box around the clearing, the path and the cave. */
export const BOUNDS = { minX: -14, maxX: 14, minZ: -10, maxZ: 22 };

/** The procession route, from the woods below up to the cave mouth. */
export const PATH = [
  [6, 26], [3, 20], [-3, 15], [-4.5, 10], [-1, 6], [1.5, 2], [0.5, -1.5]
];

/** Teleport points for the tour, in order. `view` = where you stand, `look` = what you face. */
export const STATIONS = [
  {
    id: 'path',
    layer: '1223',
    title: 'Up from the valley',
    view: [2.5, 14], look: [0, 1.6, -7],
    target: [3.2, 1.2, 16],
    text: [
      'Christmas Eve, 1223. People from the farms around Greccio, in the Rieti valley of central Italy, climb toward a rocky place in the woods.',
      'Thomas of Celano, who wrote Francis’s first biography about five years later, says they came with candles and torches to light up the night, and the woods rang with their singing.'
    ],
    source: 'Thomas of Celano, First Life of St. Francis §85 (c. 1229)'
  },
  {
    id: 'john',
    layer: '1223',
    title: 'John of Greccio, who built it',
    view: [-3.2, 1.5], look: [-2.6, 1.4, -2.6],
    target: [-2.6, 1.9, -2.6],
    text: [
      'About two weeks before Christmas, Francis asked a local nobleman and friend, John of Greccio, to prepare the place.',
      'Francis wanted to see with his own eyes how poor the baby of Bethlehem had been: laid in a manger, on hay, with an ox and a donkey nearby. John did what he asked.'
    ],
    source: 'Celano, First Life §84'
  },
  {
    id: 'manger',
    layer: '1223',
    title: 'The manger and the hay',
    view: [0.6, -4.4], look: [0, 0.6, -8.3],
    target: [0, 1.15, -8.3],
    text: [
      'At the centre is a manger: a feeding trough for animals, filled with hay. Luke 2:7 says Mary laid her newborn son in one.',
      'Celano describes no statue, no actors and no figure of Mary or Joseph. The manger itself was the scene. People had to picture the child for themselves.'
    ],
    source: 'Luke 2:7; Celano, First Life §85'
  },
  {
    id: 'animals',
    layer: '1223',
    title: 'An ox and a donkey',
    view: [-0.6, -5.4], look: [-2.4, 0.9, -8.6],
    target: [-2.4, 1.75, -8.6],
    text: [
      'Real animals stood by. Neither Gospel mentions them. They come from Isaiah 1:3, “The ox knows its owner, and the donkey its master’s manger,” which early Christians read alongside Luke.',
      'By Francis’s time the ox and donkey were in almost every painting of the Nativity. Greccio made them living ones.'
    ],
    source: 'Isaiah 1:3; Gospel of Pseudo-Matthew 14 (c. 7th century)'
  },
  {
    id: 'altar',
    layer: '1223',
    title: 'Mass over the manger',
    view: [1.4, -4.0], look: [0, 1.0, -9.6],
    target: [0, 1.6, -9.6],
    text: [
      'A priest celebrated the Christmas Mass right at the manger. Celano says the Mass was sung over it, so the feeding trough and the altar stood together.',
      'Bonaventure, writing about forty years later, adds that Francis first asked the Pope’s permission, so no one could call it an unlawful novelty.'
    ],
    source: 'Celano, First Life §85; Bonaventure, Major Life 10.7 (c. 1260)'
  },
  {
    id: 'francis',
    layer: '1223',
    title: 'Francis sings the Gospel',
    view: [1.65, -4.65], look: [1.4, 1.48, -6.4],
    target: [1.4, 2.05, -6.4],
    text: [
      'Francis was a deacon, not a priest, so his part was to sing the Gospel reading, Luke’s account of the birth, and then to preach.',
      'Celano says he called Jesus “the child of Bethlehem,” and said the word Bethlehem so tenderly it sounded like a lamb bleating.'
    ],
    source: 'Celano, First Life §86'
  },
  {
    id: 'torches',
    layer: '1223',
    title: 'A night lit like day',
    view: [0, 4.2], look: [0, 1.2, -8],
    target: [4.4, 2.9, -3.4],
    text: [
      'Celano says the night was lit up like day by the people’s candles and torches, and that the rocks echoed the singing.',
      'His summary of the night: Greccio became a new Bethlehem. The point was not a pretty display but to make people feel how near and how poor Christ’s birth had been.'
    ],
    source: 'Celano, First Life §85'
  },
  {
    id: 'town',
    layer: '1223',
    title: 'Greccio today',
    view: [4, 6], look: [24, 3, 34],
    target: [24, 8, 33],
    text: [
      'The lights across the valley stand for the hill town of Greccio. The rock where the manger stood is now inside a Franciscan sanctuary built into the cliff.',
      'Pope Francis signed a letter on the nativity scene, Admirabile signum, there on 1 December 2019. In 2023 Greccio marked 800 years since that first Christmas.'
    ],
    source: 'Santuario del Presepio, Greccio; Admirabile signum (2019)'
  },
  {
    id: 'vision',
    layer: 'vision',
    title: 'What one man said he saw',
    view: [-1.3, -5.7], look: [0.2, 0.9, -8.3],
    target: [0, 1.5, -8.3],
    text: [
      'Celano reports that a man there saw a lifeless-looking child lying in the manger, and saw Francis come near and wake him as if from deep sleep.',
      'Celano reads it as a sign: the child Jesus had been forgotten in many hearts, and Francis woke his memory again. This is a vision reported by one witness, not part of the setup.'
    ],
    source: 'Celano, First Life §86'
  },
  {
    id: 'holy-family',
    layer: 'later',
    title: 'Mary, Joseph and the child',
    view: [-0.4, -5.0], look: [0, 0.9, -8.3],
    target: [-1.0, 1.75, -7.7],
    text: [
      'Later crèches put Mary, Joseph and the baby in the manger. Luke names all three (Luke 2:16).',
      'Within a lifetime of Greccio, Arnolfo di Cambio carved figures like these for Santa Maria Maggiore in Rome (c. 1290), one of the oldest surviving sculpted nativity scenes.'
    ],
    source: 'Luke 2:4–7, 16; Arnolfo di Cambio, Santa Maria Maggiore'
  },
  {
    id: 'shepherds',
    layer: 'later',
    title: 'Shepherds from the fields',
    view: [-0.9, -3.4], look: [-2.6, 1.0, -6.8],
    target: [-3.1, 1.95, -7.3],
    text: [
      'Only Luke tells of the shepherds. An angel announces “good tidings of great joy,” and they hurry to Bethlehem to find the baby lying in a manger (Luke 2:8–20).',
      'Shepherds were ordinary working people. Luke makes them the first to hear the news.'
    ],
    source: 'Luke 2:8–20'
  },
  {
    id: 'magi',
    layer: 'later',
    title: 'The magi and the star',
    view: [0.9, -3.4], look: [2.9, 1.0, -6.6],
    target: [3.5, 2.1, -6.3],
    text: [
      'Only Matthew tells of the magi: wise men from the east who follow a star and bring gold, frankincense and myrrh (Matthew 2:1–12).',
      'Matthew never says there were three, or that they were kings, and he says they found the child in a house. Crèches bring shepherds and magi to one night, which no Gospel does.'
    ],
    source: 'Matthew 2:1–12'
  }
];

export const LAYERS = {
  '1223': 'Greccio, 1223',
  vision: 'Celano’s reported vision',
  later: 'Added by later nativity scenes'
};

/** Times of night: sky colours, light strengths and what is happening. */
export const TIMES = {
  dusk: {
    label: 'Dusk: gathering',
    sky: ['#24345a', '#c9875a'], fog: '#2a2f45', fogDensity: 0.018,
    ambient: 0.8, moon: 0.6, flames: 0.55, stars: 0.35,
    note: 'Families leave the farms and climb toward the rock with lights.'
  },
  midnight: {
    label: 'Midnight: the Christmas Mass',
    sky: ['#050913', '#12203d'], fog: '#0a1020', fogDensity: 0.022,
    ambient: 0.55, moon: 0.54, flames: 1, stars: 1,
    note: 'Torches ring the clearing; Francis sings the Gospel and preaches.'
  },
  dawn: {
    label: 'Dawn: going home',
    sky: ['#4a6a96', '#e8b87e'], fog: '#8d93a6', fogDensity: 0.012,
    ambient: 1.7, moon: 1.6, flames: 0.25, stars: 0,
    note: 'Celano says everyone went home full of joy.'
  }
};

/** Keep a standing point inside the walkable area. */
export function clampToBounds(x, z, bounds = BOUNDS) {
  return [
    Math.min(bounds.maxX, Math.max(bounds.minX, x)),
    Math.min(bounds.maxZ, Math.max(bounds.minZ, z))
  ];
}

/** True if a point on the ground is inside the rock shelter's floor. */
export function insideCave(x, z, cave = CAVE) {
  const dx = x - cave.center[0];
  const dz = z - cave.center[2];
  return dz <= 0 && Math.hypot(dx, dz) < cave.radius;
}

/** Stations that are visible with the given layers switched on. */
export function stationsFor(layers) {
  return STATIONS.filter(s => s.layer === '1223' || layers[s.layer]);
}
