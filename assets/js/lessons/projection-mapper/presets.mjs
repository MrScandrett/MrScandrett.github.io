/* Ready-made holiday shows for the Stage Mapper: a cue list per show, played on one full-frame
 * backdrop surface (the cyc or screen). Students re-pin the corners to their own stage, add
 * surfaces for flats, and rename cues to match the script. Every source id must be a KINDS key
 * (tests/projection-mapper.test.mjs checks). */

const backdrop = (W, H) => ({ id: 'cyc', name: 'Backdrop (cyc / screen)', shape: 'quad', source: 'black', corners: [[0, 0], [W, 0], [W, H], [0, H]] });

function show(title, cues, params = {}) {
  const W = 1920, H = 1080;
  return {
    format: 'stage-mapper', title, output: { w: W, h: H },
    surfaces: [backdrop(W, H)],
    params,
    cues: cues.map(([number, name, fade, source]) => ({
      id: `q${number}`, number, name, fade,
      states: { cyc: { source, opacity: 1, visible: true } },
    })),
  };
}

export const PRESET_SHOWS = {
  twas: {
    label: "'Twas the Night Before Christmas",
    make: () => show("'Twas the Night Before Christmas: A Christmas Eve Story", [
      ['1', 'Preshow: title card', 0, 'twasTitle'],
      ['2', 'Snow on the village', 4, 'xmasSnow'],
      ['3', "'Twas the night: the house", 5, 'xmasEve'],
      ['4', 'Stockings hung by the chimney', 3, 'xmasHearth'],
      ['5', 'Visions of sugar-plums', 4, 'nutFairy'],
      ['6', 'Out on the lawn: the sleigh', 4, 'xmasEve'],
      ['7', 'The first Christmas: the star', 6, 'bethlehemStar'],
      ['8', 'Glory to God in the highest', 3, 'nativityVerse'],
      ['9', 'Christmas morning lights', 2, 'xmasLights'],
      ['10', 'Finale: Merry Christmas to all', 4, 'twasEnd'],
      ['11', 'Blackout', 3, 'black'],
    ], { xmasSnow: { sky: 'village' } }),
  },
  nutcracker: {
    label: 'The Nutcracker',
    make: () => show('The Nutcracker', [
      ['1', 'Preshow: title card', 0, 'nutTitle'],
      ['2', 'Act 1: the Christmas party', 4, 'nutTree'],
      ['3', 'Midnight: the tree grows', 2, 'nutTreeGrow'],
      ['4', 'Waltz of the Snowflakes', 5, 'nutSnow'],
      ['5', 'Act 2: the Land of Sweets', 5, 'nutSweets'],
      ['6', 'Dance of the Sugar Plum Fairy', 4, 'nutFairy'],
      ['7', 'Curtain: title card', 4, 'nutTitle'],
      ['8', 'Blackout', 3, 'black'],
    ]),
  },
};
