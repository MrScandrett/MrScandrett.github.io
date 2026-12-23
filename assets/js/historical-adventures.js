/* Historical Text Adventures ("Behind the Wheel of History")
   Wave 1: Tutankhamun's Tomb (1922), Shackleton's Endurance (1915-16),
   Escape from Pompeii (79 CE), Apollo 13: Lifeboat in Space (1970).

   Registers each story into window.ADV_PRESETS (for the Adventure Lab & BFS
   checker) and mounts either the 4-card showcase shelf (#chronicles) or an
   embedded playable chapter ([data-adventure="<id>"]). */
(function () {
  'use strict';

  var scriptSrc = (document.currentScript && document.currentScript.src) || '';
  var SITE_ROOT = scriptSrc ? new URL('../../', scriptSrc).href : '';
  function rootUrl(rel) {
    if (!rel) return '#';
    return SITE_ROOT ? new URL(rel, SITE_ROOT).href : rel;
  }

  var ADVENTURES = [
    {
      id: 'tut',
      label: "🏺 Tutankhamun's Tomb (1922)",
      title: "Tutankhamun's Tomb",
      place: 'Valley of the Kings, Egypt',
      era: 'November 1922',
      figure: 'Howard Carter & Egyptian crew',
      pitch: 'Uncover 16 buried steps, verify the intact royal seals, test 3,300-year-old tomb air, and preserve the treasures without damage.',
      lessonUrl: 'lessons/humanities/tutankhamuns-tomb.html',
      lessonTitle: "Tutankhamun's Tomb: Archaeology & Preservation",
      relatedUrl: 'lessons/language-literature/egyptian-hieroglyphs.html',
      relatedTitle: 'Learning Egyptian Hieroglyphs',
      palette: { sky: '#c97b3e', haze: '#f3d295', ground: '#b68952', wall: '#d9b578', dark: '#1a1512', accent: '#f5c469' },
      milestones: [
        { flag: 'seal_verified', label: 'Verify royal necropolis seal' },
        { flag: 'air_tested', label: 'Test tomb air with candle' },
        { flag: 'documented', label: 'Photograph & wax-stabilize' },
        { flag: 'tomb_recorded', label: 'Catalog Burial & Treasury' }
      ],
      dispatches: [
        {
          room: 'staircase',
          flag: 'seal_verified',
          title: 'Telegram to Lord Carnarvon',
          date: 'November 6, 1922 · Luxor',
          source: 'Griffith Institute · Howard Carter Diaries',
          sourceUrl: 'https://www.griffith.ox.ac.uk/discoveringtut/',
          summary: 'When Carter\'s crew uncovered the sealed doorway at the bottom of 16 steps, he reburied the stairs and waited three weeks for Lord Carnarvon and Egyptian officials rather than breaking in alone.',
          question: 'Why did Carter verify the royal necropolis seal and wait for witnesses instead of opening the doorway immediately?'
        },
        {
          room: 'sealed_door',
          flag: 'air_tested',
          title: '"Yes, wonderful things!"',
          date: 'November 26, 1922 · Antechamber Breach',
          source: 'Griffith Institute · Nov 26 Journal Entry',
          sourceUrl: 'https://www.griffith.ox.ac.uk/discoveringtut/',
          summary: 'Before widening the breach, Carter inserted an iron rod and a lit candle to test for foul gases escaping after 3,300 years. Only when the flame steadied did he peer inside by candlelight.',
          question: 'What physical hazard does a candle flame test for in a sealed underground chamber?'
        },
        {
          room: 'antechamber',
          flag: 'documented',
          title: 'Ten Years to Clear Four Rooms',
          date: '1922–1932 · Conservation Protocol',
          source: 'Metropolitan Museum · Harry Burton Photos',
          sourceUrl: 'https://www.metmuseum.org/about-the-met/collection-areas/egyptian-art/tutankhamun-archive',
          summary: 'Carter teamed with photographer Harry Burton and chemist Alfred Lucas to photograph every item in place and stabilize fragile beads and gilded wood with melted paraffin wax before lifting anything.',
          question: 'How does recording an artifact\'s exact position change what archaeologists can learn compared to simply collecting gold?'
        },
        {
          room: 'burial_chamber',
          flag: 'tomb_recorded',
          title: 'Four Nested Shrines in a Painted Room',
          date: 'February 17, 1923 · Burial Chamber Opening',
          source: 'Griffith Institute · Carter Excavation Cards',
          sourceUrl: 'https://www.griffith.ox.ac.uk/discoveringtut/',
          summary: 'Behind the plaster wall guarded by two black ka-statues stood four gilded wooden shrines nested inside one another with barely 40 centimeters of clearance, enclosing a yellow quartzite sarcophagus and three coffins.',
          question: 'Why did dismantling the Burial Chamber shrines take over two full field seasons before Carter could lift the innermost gold coffin?'
        }
      ],
      debrief: 'Every major step in KV62 depended on patience, Egyptian excavators led by foremen like Ahmed Gerigar, chemical conservation, and systematic photography. Nearly 5,400 objects were cataloged over ten seasons.',
      config: {
        title: "Tutankhamun's Tomb (1922)",
        intro: 'November 1922, Valley of the Kings. Your Egyptian excavation crew has cleared away ancient workmen\'s huts and struck a rock-cut step beneath the sand. Every choice tests whether you act as a careful archaeologist—or rush and ruin 3,300 years of history. Type help if you are stuck.',
        start: 'dig_camp',
        rooms: {
          dig_camp: {
            name: 'Excavation Camp',
            text: 'Canvas tents shade crates of glass plates and wooden labels. Below the trench, stone steps descend into the limestone bedrock.',
            exits: { down: 'staircase' },
            items: ['notebook', 'matches'],
            sounds: ['Dust devils swirl across the limestone cliffs.', 'A foreman calls from the trench below.']
          },
          staircase: {
            name: 'Sunken Staircase (16 Steps)',
            text: 'Sixteen steep steps end at a plastered doorway stamped with oval necropolis seals—a jackal over nine bound captives. A passage beyond leads down into darkness.',
            extra: [
              { if: 'seal_verified', text: 'Your notebook confirms the royal seal of Tutankhamun (Nebkheperure) is intact at the bottom.' }
            ],
            exits: { up: 'dig_camp', down: 'corridor' },
            items: ['candle', 'seal']
          },
          corridor: {
            name: 'Descending Rubble Passage',
            darkText: 'The narrow rock-cut passage is pitch black. You need a lit candle to search the shelves safely and find the doorway ahead.',
            dark: ['candle', 'candle_lit'],
            text: 'Thirty feet of sloping limestone corridor cleared of ancient stone fill. Photography crates line the wall. Ahead north stands the second sealed doorway.',
            exits: { up: 'staircase', north: 'sealed_door' },
            items: ['camera']
          },
          sealed_door: {
            name: 'Inner Sealed Doorway',
            text: 'You face the plastered barrier of the Antechamber. Warm, ancient air seeps through a hairline gap near the top corner.',
            extra: [
              { if: '!air_tested', text: 'Before widening the breach, you must verify the outer seal and test the escaping air for stagnant gases.' },
              { if: 'air_tested', text: 'The breach glows warm gold: gilded couches, inlaid chests, and life-sized guardian statues crowd the room north.' }
            ],
            exits: {
              south: 'corridor',
              north: {
                to: 'antechamber',
                needs: 'air_tested',
                locked: 'Do not break in blindly. Confirm the royal seal at the staircase with your notebook, then test the air at this doorway with a lit candle.'
              }
            },
            items: ['wax']
          },
          antechamber: {
            name: 'The Antechamber',
            text: 'Three gilded animal-headed couches, dismantled royal chariots, and alabaster vessels fill the room. Two black guardian statues flank a sealed partition wall to the east.',
            extra: [
              { if: 'documented', text: 'Every piece is numbered, photographed in situ, and wax-consolidated. The partition east is carefully opened.' }
            ],
            exits: {
              south: 'sealed_door',
              east: {
                to: 'burial_chamber',
                needs: 'documented',
                locked: 'Moving chariots without photographing their positions and stabilizing fragile beadwork with paraffin wax would destroy priceless evidence.'
              }
            },
            items: ['chariot']
          },
          burial_chamber: {
            name: 'The Burial Chamber',
            text: 'A towering shrine clad in hammered gold and blue faience fills nearly the entire painted chamber. Beyond an open doorway east, a jackal guardian sits in shadow.',
            exits: { west: 'antechamber', east: 'treasury' },
            items: ['shrine']
          },
          treasury: {
            name: 'The Treasury',
            text: 'A gilded shrine of Anubis rests upon carrying poles before a chest housing the king\'s alabaster canopic jars. Electric floodlamps wired down the corridor gleam off hammered gold and blue faience—the result of careful conservation.',
            exits: { west: 'burial_chamber' },
            items: ['anubis']
          }
        },
        items: {
          notebook: { name: 'field notebook', words: ['notebook', 'notes', 'book'], text: 'Carter\'s seal chart showing the royal cartouche of Nebkheperure (Tutankhamun) and inspector marks.' },
          matches: { name: 'matches', words: ['match', 'box'], text: 'A tin box of expedition matches.' },
          candle: { name: 'iron candle', words: ['candle', 'holder'], text: 'A long iron rod fitted with a wax candle for testing tomb air and lighting tight passages.' },
          seal: { name: 'royal seal', words: ['seal', 'stamp', 'cartouche'], fixed: true, fixedText: 'It is stamped into the ancient plaster.', text: 'Clay impressions stamped into plaster: a jackal above nine captives.' },
          camera: { name: 'plate camera', words: ['camera', 'glass'], text: 'Harry Burton\'s large-format glass-plate camera for recording every object before it moves.' },
          wax: { name: 'paraffin wax kit', words: ['wax', 'kit', 'cotton'], text: 'Heated paraffin wax and fine brushes used to lock crumbling gilt and linen in place.' },
          chariot: { name: 'gilded chariot', words: ['chariot', 'couches'], fixed: true, fixedText: 'Too fragile to carry without cranes and trays.', text: 'Dismantled royal chariot wheels wrapped in tarnished gold leaf.' },
          shrine: { name: 'golden shrine', words: ['shrine', 'sarcophagus'], fixed: true, fixedText: 'It fills the Burial Chamber.', text: 'Four nested gilded shrines protecting the quartzite sarcophagus.' },
          anubis: { name: 'Anubis shrine', words: ['anubis', 'jackal'], fixed: true, fixedText: 'It belongs to the Treasury.', text: 'A black resin-coated wooden Anubis statue inlaid with alabaster and gold.' }
        },
        synonyms: {
          ignite: 'light',
          check: 'decode',
          inspect: 'decode',
          photograph: 'preserve',
          stabilize: 'preserve',
          catalog: 'record',
          break: 'rush',
          force: 'rush'
        },
        actions: [
          {
            verb: ['light', 'use'],
            noun: 'candle',
            needs: ['candle', 'matches'],
            set: 'candle_lit',
            once: true,
            text: 'You strike a match and light the candle. Golden light pushes back the dark passage.'
          },
          {
            verb: ['decode', 'examine', 'read'],
            noun: ['seal', 'notebook'],
            room: 'staircase',
            needs: 'notebook',
            set: 'seal_verified',
            once: true,
            done: 'You have already logged the intact royal necropolis seals.',
            text: 'Matching the plaster stamp to your notebook, you verify Tutankhamun\'s intact royal seal! You rebury the trench and wire Lord Carnarvon and the Antiquities Service so witnesses are present.'
          },
          {
            verb: ['rush', 'open'],
            noun: ['door', 'seal', 'breach'],
            room: 'sealed_door',
            text: 'Wait—ancient tombs can trap suffocating gases, and smashing plaster ruins seal evidence. Test the air with your lit candle instead (`test air`).'
          },
          {
            verb: ['test', 'use'],
            noun: ['air', 'candle', 'door'],
            room: 'sealed_door',
            needs: ['candle', 'candle_lit', 'seal_verified'],
            set: 'air_tested',
            once: true,
            fail: 'First verify the royal seal at the staircase with your notebook, and make sure your candle is lit.',
            text: 'Warm air rushes out and makes the candle flicker—then burn steady! You widen a peephole. "Can you see anything?" asks Carnarvon. "Yes, wonderful things!"'
          },
          {
            verb: ['preserve', 'use'],
            noun: ['room', 'camera', 'wax', 'chariot'],
            room: 'antechamber',
            needs: ['camera', 'wax'],
            set: 'documented',
            once: true,
            fail: 'You need both Harry Burton\'s plate camera (from the passage) and the paraffin wax kit (by the sealed door).',
            text: 'Burton exposes glass plates of every chariot and chest in situ while you consolidate fragile textiles with melted wax. Only then do you open the way to the Burial Chamber.'
          },
          {
            verb: ['record', 'preserve', 'use'],
            noun: ['tomb', 'treasury', 'anubis', 'camera'],
            room: 'treasury',
            needs: 'documented',
            set: 'tomb_recorded',
            once: true,
            text: 'Every chamber—from Antechamber to Burial Chamber and Treasury—is numbered, photographed, and preserved intact for Egypt and the world.'
          }
        ],
        win: {
          room: 'treasury',
          needs: 'tomb_recorded',
          text: 'Discovery complete! By verifying the seals, testing the tomb air, photographing in situ, and conserving fragile materials, you protected Tutankhamun\'s tomb for future generations.'
        }
      }
    },

    {
      id: 'endurance',
      label: "🧊 Shackleton's Endurance (1915)",
      title: "Shackleton's Endurance",
      place: 'Weddell Sea & South Georgia',
      era: '1915–1916',
      figure: 'Ernest Shackleton, Frank Worsley & 27 crew',
      pitch: 'Abandon a ship crushed in Antarctic pack ice, navigate 800 miles of storm-tossed sea in a 22-foot lifeboat, and bring all 28 men home.',
      lessonUrl: 'lessons/humanities/pioneers/ernest-shackleton.html',
      lessonTitle: "Shackleton's Endurance: Navigation & Survival",
      relatedUrl: 'lessons/humanities/pioneers/magellan.html',
      relatedTitle: 'Magellan & Elcano: A World of Water',
      palette: { sky: '#365e78', haze: '#b8d7e4', ground: '#dcebf2', wall: '#5c412d', dark: '#0b1b26', accent: '#7ee0c6' },
      milestones: [
        { flag: 'reached_elephant', label: 'Reach Elephant Island' },
        { flag: 'caird_ready', label: 'Refit the James Caird' },
        { flag: 'landfall', label: 'Navigate 800 mi by sextant' },
        { flag: 'crossed_ridge', label: 'Cross South Georgia glacier' }
      ],
      dispatches: [
        {
          room: 'ice_camp',
          flag: 'reached_elephant',
          title: 'Two Pounds of Personal Gear',
          date: 'October 27, 1915 · Weddell Sea',
          source: 'Scott Polar Research Institute · Endurance Archive',
          sourceUrl: 'https://www.spri.cam.ac.uk/museum/diaries/endurance/',
          summary: 'When pack ice crushed the Endurance, Shackleton ordered every man to abandon gold coins and heavy keepsakes—keeping only warm clothing, sledging rations, Frank Hurley\'s photo plates, and Leonard Hussey\'s banjo for morale.',
          question: 'Why did Shackleton keep a 12-pound banjo while ordering men to drop coins and books on the ice?'
        },
        {
          room: 'james_caird',
          flag: 'landfall',
          title: 'Four Split-Second Sun Sights',
          date: 'April–May 1916 · Scotia Sea',
          source: 'Royal Geographical Society · Worsley Log',
          sourceUrl: 'https://www.rgs.org/schools/teaching-resources/endurance',
          summary: 'Sailing 800 miles in hurricane-force seas inside a 22-foot boat, Captain Frank Worsley got only four brief glimpses of the sun through storm clouds. A 1-degree error meant missing South Georgia completely.',
          question: 'Why is dead reckoning alone unreliable across 800 miles of gale-driven ocean currents?'
        },
        {
          room: 'glacier_ridge',
          flag: 'crossed_ridge',
          title: '36 Hours Across Unmapped Ice',
          date: 'May 19–20, 1916 · South Georgia',
          source: 'Antarctic Heritage Trust · Crossing Record',
          sourceUrl: 'https://nzaht.org/explore-antarctica/shackletons-endurance/',
          summary: 'With three men left behind on the far shore, Shackleton, Worsley, and Tom Crean marched 36 hours nonstop with a single 50-foot rope, sliding down an ice slope in the dark before reaching Stromness whaling station.',
          question: 'All 28 crew survived nearly two years in Antarctica. Which leadership choices made that outcome possible?'
        }
      ],
      debrief: 'Every single member of the Endurance expedition survived—not by conquering the South Pole, but by adapting their goal, trusting specialist navigation and carpentry, and never leaving anyone behind.',
      config: {
        title: "Shackleton's Endurance (1915)",
        intro: 'October 1915, Weddell Sea. Millions of tons of grinding pack ice are crushing your wooden ship Endurance. Keep your crew of 28 alive by salvaging the essential tools, sailing 800 miles of open ocean, and crossing an unmapped mountain range. Type help if you are stuck.',
        start: 'crushed_deck',
        rooms: {
          crushed_deck: {
            name: 'Crushed Deck of Endurance',
            text: 'Timbers groan like cannon fire as ice ridges tilt the deck. Three lifeboats rest on the floe outside. Stairs descend into the dark flooding hold.',
            exits: { down: 'lower_hold', out: 'ice_camp' },
            items: ['lantern', 'matches', 'banjo'],
            sounds: ['Pack ice screeches against the oak hull.', 'Wind drives snow across the rigging.']
          },
          lower_hold: {
            name: 'Flooding Navigation Hold',
            darkText: 'Freezing black water sloshes below deck. You cannot locate the navigation case or climbing rope without a lit storm lantern.',
            dark: ['lantern', 'lantern_lit'],
            text: 'Your storm lantern glints off brass instruments and coiled hemp rope lashed above the rising waterline.',
            exits: { up: 'crushed_deck' },
            items: ['sextant', 'rope']
          },
          ice_camp: {
            name: 'Ocean Camp on the Pack Ice',
            text: 'The Endurance has sunk beneath the floes. Twenty-eight men huddle beside three lifeboats as the ice breaks into churning black ocean north toward Elephant Island.',
            extra: [
              { if: 'reached_elephant', text: 'The three boats are provisioned for open-sea rowing north.' }
            ],
            exits: {
              in: 'crushed_deck',
              north: {
                to: 'elephant_island',
                needs: 'reached_elephant',
                locked: 'You cannot survive the open Weddell Sea without Worsley\'s sextant, carpentry tools, and launching the boats.'
              }
            },
            items: ['tools']
          },
          elephant_island: {
            name: 'Elephant Island Gravel Spit',
            text: 'Bare volcanic cliffs and freezing spray. No ship passes here. Twenty-two men will shelter beneath two upturned boats while six prepare the 22-foot James Caird for an 800-mile dash north to South Georgia.',
            extra: [
              { if: 'caird_ready', text: 'Carpenter McNeish has decked over the James Caird with canvas and sledge runners.' }
            ],
            exits: {
              south: 'ice_camp',
              north: {
                to: 'james_caird',
                needs: 'caird_ready',
                locked: 'An open 22-foot lifeboat will swamp in Southern Ocean gales. Refit the James Caird with carpentry tools first.'
              }
            },
            items: ['caird']
          },
          james_caird: {
            name: 'Aboard the James Caird',
            text: 'Sixty-foot greybeards slam the little decked boat as ice coats the canvas. South Georgia lies east across 800 miles of storm—or endless empty ocean if you miss.',
            extra: [
              { if: 'landfall', text: 'Worsley\'s sun sight locks onto King Haakon Bay on South Georgia\'s coast!' }
            ],
            exits: {
              south: 'elephant_island',
              east: {
                to: 'glacier_ridge',
                needs: 'landfall',
                locked: 'Heavy clouds hide South Georgia. You must sight the sun with the sextant to fix your latitude before steering east.'
              }
            },
            items: ['compass']
          },
          glacier_ridge: {
            name: 'South Georgia Glacier Ridge',
            text: 'Three exhausted men—Shackleton, Worsley, and Crean—stand atop an unmapped knife-edge ridge of snow and ice. Stromness whaling station lies east down a steep frozen slope.',
            extra: [
              { if: 'crossed_ridge', text: 'Sliding down 1,500 feet roped together, you spot the iron roofs of Stromness below.' }
            ],
            exits: {
              west: 'james_caird',
              east: {
                to: 'stromness',
                needs: 'crossed_ridge',
                locked: 'Night is falling and crevasses cut the slope. Rope together and cross the glacier carefully.'
              }
            },
            items: ['glacier']
          },
          stromness: {
            name: 'Stromness Whaling Station',
            text: 'At 7:00 a.m. a steam whistle cuts through the morning mist—the first outside sound in 17 months. Manager Thoralf Sorlle prepares a rescue ship for the men still waiting on Elephant Island.',
            exits: { west: 'glacier_ridge' },
            items: ['whistle']
          }
        },
        items: {
          lantern: { name: 'storm lantern', words: ['lantern', 'lamp'], text: 'A brass storm lantern filled with kerosene.' },
          matches: { name: 'waterproof matches', words: ['matches', 'match'], text: 'Matches sealed in a waxed tin.' },
          banjo: { name: 'Hussey\'s banjo', words: ['banjo'], fixed: true, fixedText: 'Leonard Hussey carries it for camp morale.', text: 'Shackleton insisted on keeping this 12-pound banjo as "vital mental medicine" for the crew.' },
          sextant: { name: 'brass sextant', words: ['sextant', 'chronometer'], text: 'Frank Worsley\'s brass sextant and chronometer—your only way to find latitude and longitude.' },
          rope: { name: 'climbing rope', words: ['rope', 'hemp'], text: 'Fifty feet of strong hemp rope saved from the ship\'s rigging.' },
          tools: { name: 'carpentry tools', words: ['tools', 'saw', 'canvas'], text: 'Chippy McNeish\'s saw, nails, canvas, and oil paint for decking over a lifeboat.' },
          caird: { name: 'James Caird boat', words: ['caird', 'boat'], fixed: true, fixedText: 'It sits lashed on the shingle beach.', text: 'The stoutest of the three lifeboats, 22.5 feet long.' },
          compass: { name: 'boat compass', words: ['compass', 'helm'], fixed: true, fixedText: 'Mounted by the tiller.', text: 'A liquid-filled binnacle compass bouncing with every wave.' },
          glacier: { name: 'glacier slope', words: ['glacier', 'ridge', 'slope'], fixed: true, fixedText: 'Pure blue ice dropping into mist.', text: 'An unmapped alpine ridge separating King Haakon Bay from Stromness.' },
          whistle: { name: 'steam whistle', words: ['whistle', 'station'], fixed: true, fixedText: 'Mounted on the whaling factory boiler.', text: 'The 7 a.m. factory whistle calling workers—proof of rescue!' }
        },
        synonyms: {
          ignite: 'light',
          build: 'refit',
          repair: 'refit',
          navigate: 'sight',
          measure: 'sight',
          descend: 'cross',
          slide: 'cross',
          blow: 'ring',
          sound: 'ring',
          report: 'ring'
        },
        actions: [
          {
            verb: ['light', 'use'],
            noun: 'lantern',
            needs: ['lantern', 'matches'],
            set: 'lantern_lit',
            once: true,
            text: 'The storm lantern flares bright orange, illuminating the freezing hold below.'
          },
          {
            verb: ['launch', 'salvage', 'use'],
            noun: ['boats', 'camp', 'gear', 'tools'],
            room: 'ice_camp',
            needs: ['sextant', 'tools'],
            set: 'reached_elephant',
            once: true,
            fail: 'You need Worsley\'s sextant from the lower hold and the carpentry tools here on the floe before launching.',
            text: 'All 28 men haul the three boats over buckling ice floes and row through freezing spray to rocky Elephant Island.'
          },
          {
            verb: ['refit', 'use'],
            noun: ['boat', 'caird', 'tools'],
            room: 'elephant_island',
            needs: ['tools', 'reached_elephant'],
            set: 'caird_ready',
            once: true,
            text: 'McNeish builds a raised canvas-and-wood deck, seals seams with seal blood and paint, and ballsasts the hull with beach boulders.'
          },
          {
            verb: ['guess', 'sail'],
            noun: ['course', 'blindly'],
            room: 'james_caird',
            text: 'Steering by guesswork in a 5-knot current would send you past South Georgia into the empty Atlantic. Wait for a break in the clouds and `sight sun` with the sextant!'
          },
          {
            verb: ['sight', 'use'],
            noun: ['sun', 'sextant', 'compass'],
            room: 'james_caird',
            needs: ['sextant', 'caird_ready'],
            set: 'landfall',
            once: true,
            text: 'Two men hold Worsley upright as he snaps a split-second solar angle through torn clouds. His calculation hits South Georgia right on target!'
          },
          {
            verb: ['cross', 'use'],
            noun: ['glacier', 'ridge', 'rope'],
            room: 'glacier_ridge',
            needs: ['rope', 'landfall'],
            set: 'crossed_ridge',
            once: true,
            text: 'Coiling the 50-foot rope beneath them as a sled, Shackleton, Worsley, and Crean toboggan down 1,500 feet of ice in minutes and drop safely toward Stromness.'
          },
          {
            verb: ['ring', 'use'],
            noun: ['whistle', 'station'],
            room: 'stromness',
            needs: 'crossed_ridge',
            set: 'rescued',
            once: true,
            text: 'You reach the whaling manager\'s door. Relief ships set out—and on August 30, 1916, every single one of the 28 men is rescued alive!'
          }
        ],
        win: {
          room: 'stromness',
          needs: 'rescued',
          text: 'All 28 men came home! Shackleton\'s teamwork, Worsley\'s split-second sextant navigation, and McNeish\'s boatwork turned catastrophe into one of history\'s greatest rescues.'
        }
      }
    },

    {
      id: 'pompeii',
      label: '🌋 Escape from Pompeii (79 CE)',
      title: 'Escape from Pompeii',
      place: 'Bay of Naples, 79 CE',
      era: 'August / Autumn 79 CE',
      figure: 'Citizens of Pompeii & Pliny the Younger',
      pitch: 'Navigate ash-dark streets as Mount Vesuvius erupts, avoid collapsing pumice-laden roofs, read the coastal winds, and reach the rescue ships.',
      lessonUrl: 'lessons/humanities/pompeii-vesuvius.html',
      lessonTitle: 'Pompeii & Vesuvius: Eruption Physics & Testimony',
      relatedUrl: 'lessons/earth-science/volcano-simulator.html',
      relatedTitle: 'Volcano Simulator',
      palette: { sky: '#52251d', haze: '#c76838', ground: '#63534b', wall: '#d6a57c', dark: '#1c100f', accent: '#f59e0b' },
      milestones: [
        { flag: 'protected', label: 'Protect against falling pumice' },
        { flag: 'torch_lit', label: 'Light torch for ash-darkness' },
        { flag: 'wind_read', label: 'Read harbor wind & sea' },
        { flag: 'embarked', label: 'Board rescue galley at shore' }
      ],
      dispatches: [
        {
          room: 'atrium',
          flag: 'protected',
          title: 'Pliny the Younger · Letter 6.16',
          date: '79 CE · Misenum & Stabiae',
          source: 'Letters of Pliny the Younger (Epistulae VI.16)',
          sourceUrl: 'https://www.attalus.org/old/pliny6.html#16',
          summary: 'Pliny wrote to historian Tacitus describing how his uncle and hosts tied feather pillows over their heads with linen napkins as protection against falling pumice stones while escaping collapsing courtyards.',
          question: 'Why was escaping into the open safer than staying inside a tiled Roman house during sustained pumice fall?'
        },
        {
          room: 'marine_gate',
          flag: 'wind_read',
          title: 'Noon Turned to Midnight',
          date: '79 CE · Bay of Naples',
          source: 'Letters of Pliny the Younger (Epistulae VI.20)',
          sourceUrl: 'https://www.attalus.org/old/pliny6.html#20',
          summary: 'Pliny described darkness "like a closed room without a lamp" at midday, while the sea suddenly sucked backward off the shore—a classic volcanic tsunami/ground-uplift cue—and onshore winds blocked ships from sailing back out.',
          question: 'What clues in the sky and shoreline warned observers that the eruption was entering an even deadlier phase?'
        }
      ],
      debrief: 'Vesuvius buried Pompeii in two stages: hours of accumulating pumice that collapsed roofs, followed by fast, superheated pyroclastic surges. Reading those physical cues made the difference between escaping and staying trapped.',
      config: {
        title: 'Escape from Pompeii (79 CE)',
        intro: 'Midday, 79 CE. Mount Vesuvius has torn open in a towering pine-shaped cloud of ash and white-hot pumice. Ash is turning noon into midnight across Pompeii. Protect your family, avoid deadly traps, and reach the rescue ships before the pyroclastic surge arrives. Type help if you are stuck.',
        start: 'forum',
        rooms: {
          forum: {
            name: 'The Pompeii Forum',
            text: 'Marble columns tremble as white pumice pebbles clatter onto the paving stones. A family atrium house lies east; the cobbled Via dell\'Abbondanza runs south toward the city gates.',
            exits: { east: 'atrium', south: 'via_street' },
            items: ['tablets', 'flint', 'cloud'],
            sounds: ['Pumice stones rattle like hail on terracotta tiles.', 'A deep rumble shakes the colonnade.']
          },
          atrium: {
            name: 'Atrium House',
            text: 'The tiled roof already bows under drifts of grey pumice. Cushion pillows and linen strips sit by the doorway. Stairs descend to a vaulted wine cellar below; the Forum is west.',
            extra: [
              { if: 'protected', text: 'Pillows are tied securely over your heads with linen strips to deflect falling stones.' }
            ],
            exits: { west: 'forum', down: 'cellar' },
            items: ['pillows', 'torch', 'roof']
          },
          cellar: {
            name: 'Vaulted Wine Cellar',
            darkText: 'Ash blocks the cellar vents—it is pitch dark down here. You need a lit torch to find the harbor cloth stored on the rack.',
            dark: ['torch', 'torch_lit'],
            text: 'Clay amphorae line the cool stone walls. Hanging near the steps is a dyed harbor wind pennant.',
            exits: { up: 'atrium' },
            items: ['pennant']
          },
          via_street: {
            name: "Via dell'Abbondanza",
            text: 'Ash falls so thick you cannot see across the street. Citizens call out in the dark as carts block the wheel ruts. The Forum is north; the Marine Gate leads west toward the sea.',
            exits: {
              north: 'forum',
              west: {
                to: 'marine_gate',
                needs: ['protected', 'torch_lit'],
                locked: 'Falling fist-sized pumice and total ash-darkness block the street! Tie pillows over your heads at the atrium house and light a torch first.'
              }
            },
            items: []
          },
          marine_gate: {
            name: 'Marine Gate & Harbor',
            text: 'Through the swirling ash you see the Bay of Naples churning violently. The water pulls abruptly away from the piers, leaving fish stranded on wet sand. A coastal road leads south toward Stabiae.',
            extra: [
              { if: 'wind_read', text: 'Your pennant shows strong onshore winds pinning ships at Stabiae—that is where Pliny\'s rescue ships have landed.' }
            ],
            exits: {
              east: 'via_street',
              south: {
                to: 'stabiae_shore',
                needs: 'wind_read',
                locked: 'Chaos grips the pier. Test the wind with your harbor pennant before deciding which coastal path leads to safety.'
              }
            },
            items: ['surf']
          },
          stabiae_shore: {
            name: 'Stabiae Beach',
            text: 'Black ash blankets the beach south of Pompeii. Behind you, a glowing wall of superheated gas begins racing down the mountain flank. A Roman rescue galley rides the swell offshore.',
            extra: [
              { if: 'embarked', text: 'Rowers haul the galley close enough to wade aboard.' }
            ],
            exits: {
              north: 'marine_gate',
              out: {
                to: 'rescue_galley',
                needs: 'embarked',
                locked: 'The rowers cannot spot you through the ash wall. Signal the ship with your torch and carry Pliny\'s wax tablets aboard.'
              }
            },
            items: ['galley']
          },
          rescue_galley: {
            name: "Aboard Pliny's Rescue Galley",
            text: 'Oars dip in unison as the galley pulls away into open water, leaving the suffocating cloud behind. You open your wax tablets to record what happened so history will remember.',
            exits: { in: 'stabiae_shore' },
            items: []
          }
        },
        items: {
          tablets: { name: 'wax tablets', words: ['tablets', 'stylus', 'wax'], text: 'Hinged wooden wax tablets for recording eyewitness notes—just as Pliny the Younger did.' },
          flint: { name: 'flint and tinder', words: ['flint', 'tinder', 'spark'], text: 'Iron striker, flint, and dry flax tinder.' },
          cloud: { name: 'eruption plume', words: ['cloud', 'plume', 'vesuvius'], fixed: true, fixedText: 'It towers miles above Mount Vesuvius.', text: 'A vast ash column shaped like an umbrella pine rising twelve miles into the sky.' },
          pillows: { name: 'pillows and linen', words: ['pillows', 'pillow', 'linen'], text: 'Feather cushions and long linen strips that can be tied over your head against falling stones.' },
          torch: { name: 'pitch torch', words: ['torch', 'oil'], text: 'A resin-soaked wooden torch ready to light.' },
          roof: { name: 'sagging roof', words: ['roof', 'tiles'], fixed: true, fixedText: 'The wooden beams groan under pumice.', text: 'Terracotta tiles bowing inward under deep volcanic pumice—staying indoors is deadly.' },
          pennant: { name: 'wind pennant', words: ['pennant', 'cloth', 'flag'], text: 'A lightweight dyed linen pennant used by harbor pilots to read wind shifts.' },
          surf: { name: 'retreating sea', words: ['surf', 'sea', 'waves'], fixed: true, fixedText: 'The shoreline surges back and forth.', text: 'The bay pulls sharply away from the beach before surging back—a dangerous coastal warning.' },
          galley: { name: 'rescue galley', words: ['galley', 'ship', 'oars'], fixed: true, fixedText: 'It rides the swell fifty yards offshore.', text: 'A Roman trireme dispatched from the fleet at Misenum to evacuate survivors.' }
        },
        synonyms: {
          ignite: 'light',
          wear: 'tie',
          bind: 'tie',
          check: 'read',
          hide: 'shelter',
          stay: 'shelter',
          board: 'signal'
        },
        actions: [
          {
            verb: ['light', 'use'],
            noun: 'torch',
            needs: ['torch', 'flint'],
            set: 'torch_lit',
            once: true,
            text: 'Sparks catch the pitch! A bright orange torch cuts through the choking ash-darkness.'
          },
          {
            verb: ['shelter', 'wait'],
            noun: ['cellar', 'house', 'indoors'],
            room: 'cellar',
            text: 'Dangerous choice! In 79 CE, families who sheltered in cellars were suffocated by volcanic gases or crushed under pumice-laden roofs. Head back up and escape to the coast!'
          },
          {
            verb: ['tie', 'use'],
            noun: ['pillows', 'linen'],
            room: 'atrium',
            needs: 'pillows',
            set: 'protected',
            once: true,
            text: 'You bind feather pillows tightly over your heads with linen strips. Pumice stones bounce harmlessly off as you leave the groaning roof behind.'
          },
          {
            verb: ['read', 'use'],
            noun: ['wind', 'pennant', 'surf'],
            room: 'marine_gate',
            needs: ['pennant', 'protected', 'torch_lit'],
            set: 'wind_read',
            once: true,
            text: 'The pennant snaps inland toward the south. Ships cannot sail straight out from Pompeii harbor, so survivors are boarding galleys along the beach at Stabiae!'
          },
          {
            verb: ['signal', 'use'],
            noun: ['ship', 'galley', 'torch', 'tablets'],
            room: 'stabiae_shore',
            needs: ['tablets', 'wind_read'],
            set: 'embarked',
            once: true,
            text: 'You sweep your torch overhead. The lookout spots the flame, rowers pull for the beach, and you splash aboard clutching your wax tablets!'
          }
        ],
        win: {
          room: 'rescue_galley',
          needs: 'embarked',
          text: 'You escaped Mount Vesuvius! Reading the collapsing roofs, protecting against pumice, following the harbor winds, and recording what you saw saved both lives and history.'
        }
      }
    },

    {
      id: 'apollo13',
      label: '🚀 Apollo 13: Lifeboat in Space (1970)',
      title: 'Apollo 13: Lifeboat in Space',
      place: '200,000 Miles from Earth',
      era: 'April 13–17, 1970',
      figure: 'Lovell, Swigert, Haise & Mission Control',
      pitch: 'Turn Lunar Module Aquarius into a lifeboat after an oxygen tank explodes, build a square-to-round CO2 adapter, ration power under 12 amps, and align reentry.',
      lessonUrl: 'lessons/cosmology/apollo-13.html',
      lessonTitle: 'Apollo 13: Power Budgets & Free-Return Orbit',
      relatedUrl: 'lessons/cosmology/apollo-moon-landing.html',
      relatedTitle: 'How America Got to the Moon',
      palette: { sky: '#08111e', haze: '#254a6e', ground: '#1a2735', wall: '#8f9aa6', dark: '#04080f', accent: '#60a5fa' },
      milestones: [
        { flag: 'odyssey_saved', label: 'Save Odyssey reentry batteries' },
        { flag: 'co2_fixed', label: 'Build square-to-round CO2 filter' },
        { flag: 'amps_safe', label: 'Cut power draw under 12 amps' },
        { flag: 'burn_complete', label: 'Align manual terminator burn' }
      ],
      dispatches: [
        {
          room: 'odyssey',
          flag: 'odyssey_saved',
          title: '"Houston, We\'ve Had a Problem"',
          date: 'April 13, 1970 · 55:54:53 GET',
          source: 'NASA Apollo 13 Flight Journal',
          sourceUrl: 'https://www.nasa.gov/mission/apollo-13/',
          summary: 'When Oxygen Tank 2 exploded 200,000 miles from Earth, Command Module Odyssey\'s fuel cells began dying. Flight Director Gene Kranz ordered Odyssey powered down so its small reentry batteries could stay charged for splashdown.',
          question: 'Why couldn\'t the crew simply stay inside Odyssey for the four-day trip home?'
        },
        {
          room: 'aquarius',
          flag: 'co2_fixed',
          title: 'The "Mailbox" CO2 Adapter',
          date: 'April 15, 1970 · Mission Control Fix',
          source: 'NASA Johnson Space Center History',
          sourceUrl: 'https://www.nasa.gov/history/alsj/a13/a13.html',
          summary: 'Lunar Module Aquarius was built for two astronauts for two days, not three astronauts for four days. Odyssey\'s square CO2 canisters would not fit Aquarius\'s round ports—so Mission Control designed an adapter using flight-plan covers, duct tape, plastic bags, and suit hoses.',
          question: 'What happens to a crew inside a sealed spacecraft if exhaled carbon dioxide is not scrubbed?'
        },
        {
          room: 'power_panel',
          flag: 'amps_safe',
          title: 'Twelve Amps and 38°F Cold',
          date: 'April 15–16, 1970 · Power Rationing',
          source: 'NASA Apollo 13 Technical Debrief',
          sourceUrl: 'https://www.nasa.gov/history/alsj/a13/a13.html',
          summary: 'Engineers trimmed Aquarius\'s electrical load from over 50 amps down to just 12 amps—less power than a household hairdryer. Cabin temperatures plunged near freezing, and condensation beaded on every switch.',
          question: 'How did cutting cabin heat and computers buy extra days of survival margin?'
        }
      ],
      debrief: 'Apollo 13 became NASA\'s "successful failure": engineers on the ground and three astronauts in space improvised life-support hardware, trimmed power to 12 amps, and flew home using Earth\'s day-night line as a manual gunsight.',
      config: {
        title: 'Apollo 13: Lifeboat in Space (1970)',
        intro: '55 hours into flight, 200,000 miles from Earth. A bang rocks Command Module Odyssey: O2 Tank 2 has ruptured, and fuel cells are failing. Turn Lunar Module Aquarius into a lifeboat and bring Lovell, Swigert, and Haise safely home. Type help if you are stuck.',
        start: 'odyssey',
        rooms: {
          odyssey: {
            name: 'Command Module Odyssey',
            text: 'Master alarms flash across the instrument panel. O2 Tank 2 reads zero, and Tank 1 is bleeding down. A docking tunnel leads north to Lunar Module Aquarius.',
            extra: [
              { if: 'odyssey_saved', text: 'Odyssey is powered down cold—saving its precious reentry batteries for splashdown.' }
            ],
            exits: { north: 'tunnel' },
            items: ['checklist', 'canister', 'gauges'],
            sounds: ['Warning tones chime softly over the comm loop.', 'Houston CAPCOM: "Stand by, Thirteen, we are checking telemetry."']
          },
          tunnel: {
            name: 'Docking Tunnel',
            text: 'A narrow zero-gravity cylinder joining Odyssey (south) and Lunar Module Aquarius (north).',
            exits: { south: 'odyssey', north: 'aquarius' },
            items: ['flashlight']
          },
          aquarius: {
            name: 'Lunar Module Aquarius',
            text: 'Your cramped two-person lunar lander must now keep three astronauts alive around the Moon and home. A round CO2 scrubber port hums on the bulkhead. A ladder goes down to the unpowered equipment bay, the power bus panel is east, and the alignment window is west.',
            extra: [
              { if: 'co2_fixed', text: 'The duct-taped cardboard "mailbox" adapter pulls cabin air smoothly through a square Odyssey LiOH canister!' }
            ],
            exits: {
              south: 'tunnel',
              down: 'stowage',
              east: {
                to: 'power_panel',
                needs: 'odyssey_saved',
                locked: 'Power down Odyssey\'s fuel cells first using the checklist in the Command Module so reentry power is not drained.'
              },
              west: {
                to: 'coas_window',
                needs: ['co2_fixed', 'amps_safe'],
                locked: 'Do not attempt the manual burn until CO2 is scrubbed (`build scrubber`) and Aquarius power draw is trimmed below 12 amps (`cut power`).'
              }
            },
            items: ['scrubber']
          },
          stowage: {
            name: 'Unpowered Equipment Bay',
            darkText: 'With cabin lights off to save amps, the equipment lockers are pitch dark. Turn on your flashlight first.',
            dark: ['flashlight', 'light_on'],
            text: 'Your flashlight beam sweeps across stowed flight plans, grey duct tape, plastic stowage bags, and spare suit hoses.',
            exits: { up: 'aquarius' },
            items: ['kit']
          },
          power_panel: {
            name: 'Aquarius Power Bus Panel',
            text: 'Circuit breakers glow beside an ammeter reading 48 amps—way too high to last four days back to Earth. You must shed non-essential loads.',
            extra: [
              { if: 'amps_safe', text: 'Breakers pulled: draw is down to 11.8 amps. Cabin air is 38°F, but the batteries will last all the way home.' }
            ],
            exits: { west: 'aquarius' },
            items: ['breakers']
          },
          coas_window: {
            name: 'Optical Alignment Window',
            text: 'Outside the triangular window, a bright crescent Earth hangs against black space along the day-night terminator line. Reentry into the Pacific corridor waits down below once the course burn succeeds.',
            extra: [
              { if: 'burn_complete', text: 'The 14-second manual burn locks you squarely inside the 2-degree reentry corridor!' }
            ],
            exits: {
              east: 'aquarius',
              down: {
                to: 'pacific_splashdown',
                needs: 'burn_complete',
                locked: 'If your angle is off by two degrees, Odyssey will burn up or skip off the atmosphere. Align on Earth\'s terminator and fire the manual burn first!'
              }
            },
            items: ['terminator']
          },
          pacific_splashdown: {
            name: 'Pacific Ocean Splashdown',
            text: 'After four minutes of tense radio blackout, three orange-and-white parachutes bloom over the South Pacific! Recovery helicopters hover beside USS Iwo Jima as all three astronauts step out safe.',
            exits: { up: 'coas_window' },
            items: []
          }
        },
        items: {
          checklist: { name: 'emergency checklist', words: ['checklist', 'manual', 'list'], text: 'The LM Lifeboat checklist: Step 1—shut down Odyssey to preserve reentry batteries. Step 2—cut LM load below 12 amps.' },
          canister: { name: 'square canister', words: ['canister', 'lioh', 'filter'], text: 'A square Command Module lithium-hydroxide canister that absorbs CO2—if you can fit it to a round LM port.' },
          gauges: { name: 'telemetry gauges', words: ['gauges', 'panel', 'o2'], fixed: true, fixedText: 'Built into the Command Module console.', text: 'O2 Tank 2: 0 PSI. Cryo Tank 1 dropping fast.' },
          flashlight: { name: 'utility flashlight', words: ['flashlight', 'light', 'torch'], text: 'A compact crew flashlight for reading switches in powered-down cabins.' },
          kit: { name: 'tape and hose kit', words: ['kit', 'tape', 'cardboard', 'hose'], text: 'Grey duct tape, stiff flight-plan covers, plastic bags, and a lunar suit hose—everything Mission Control used to invent the "mailbox".' },
          scrubber: { name: 'round CO2 port', words: ['scrubber', 'port', 'co2'], fixed: true, fixedText: 'Bolted to the Lunar Module bulkhead.', text: 'Aquarius\'s round CO2 scrubber intake. The CO2 warning light blinks red.' },
          breakers: { name: 'circuit breakers', words: ['breakers', 'panel', 'amps', 'power'], fixed: true, fixedText: 'Wired into the Lunar Module bus.', text: 'Cabin heater, guidance computer, and radar breakers drawing 48 amps.' },
          terminator: { name: 'Earth terminator', words: ['terminator', 'earth', 'window'], fixed: true, fixedText: 'A razor-sharp line of sunrise across Earth.', text: 'Earth\'s bright crescent line—Lovell\'s manual gunsight reference without a powered guidance computer.' }
        },
        synonyms: {
          'switch on': 'turn on',
          shut: 'power down',
          assemble: 'build',
          fix: 'build',
          ration: 'cut',
          trim: 'cut',
          fire: 'align',
          keep: 'keep heat'
        },
        actions: [
          {
            verb: ['turn on', 'use'],
            noun: 'flashlight',
            needs: 'flashlight',
            set: 'light_on',
            once: true,
            text: 'The utility flashlight clicks on, lighting the stowed emergency gear.'
          },
          {
            verb: ['power down', 'seal', 'use'],
            noun: ['odyssey', 'gauges', 'checklist'],
            room: 'odyssey',
            needs: 'checklist',
            set: 'odyssey_saved',
            once: true,
            text: 'You power down Odyssey\'s main buses and close the hatch seals on its small reentry batteries. Time to move into Aquarius.'
          },
          {
            verb: ['build', 'use'],
            noun: ['scrubber', 'canister', 'kit', 'co2'],
            room: 'aquarius',
            needs: ['canister', 'kit'],
            set: 'co2_fixed',
            once: true,
            fail: 'You need both a square LiOH canister from Odyssey and the tape-and-hose kit from the dark equipment bay below.',
            text: 'Following Mission Control\'s steps, you tape cardboard, plastic, and a suit hose around the square canister. The "mailbox" hisses cleanly—CO2 levels drop!'
          },
          {
            verb: ['keep heat', 'heat'],
            noun: ['cabin', 'heaters', 'heat', 'power'],
            room: 'power_panel',
            text: 'Leaving cabin heaters and guidance radar on draws 48 amps—your batteries would die 30 hours before reaching Earth! Pull the breakers to cut power under 12 amps (`cut power`).'
          },
          {
            verb: ['cut', 'ration', 'use'],
            noun: ['power', 'breakers', 'amps'],
            room: 'power_panel',
            needs: ['odyssey_saved', 'checklist'],
            set: 'amps_safe',
            once: true,
            text: 'You pull breaker after breaker until total draw settles at 11.8 amps. Frost forms on the cabin walls at 38°F, but the batteries will survive.'
          },
          {
            verb: ['align', 'use'],
            noun: ['burn', 'terminator', 'window'],
            room: 'coas_window',
            needs: ['co2_fixed', 'amps_safe'],
            set: 'burn_complete',
            once: true,
            text: 'Holding Earth\'s bright crescent steady in the window reticle, Lovell fires a 14-second manual burn while Swigert times it on a wristwatch. Back on course!'
          }
        ],
        win: {
          room: 'pacific_splashdown',
          needs: 'burn_complete',
          text: 'Splashdown in the Pacific! By saving Odyssey\'s batteries, improvising the CO2 "mailbox", rationing power below 12 amps, and flying by Earth\'s horizon, all three astronauts returned safely.'
        }
      }
    }
  ];

  // Register Wave 1 historical adventures at the top of ADV_PRESETS if loaded on Text Adventure Builder.
  if (typeof window.ADV_PRESETS === 'object' && window.ADV_PRESETS) {
    var combined = {};
    ADVENTURES.forEach(function (adv) {
      combined[adv.id] = { label: adv.label, config: adv.config };
    });
    Object.keys(window.ADV_PRESETS).forEach(function (k) {
      combined[k] = window.ADV_PRESETS[k];
    });
    window.ADV_PRESETS = combined;
  }

  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // A fixed low-resolution stage keeps the same scale on the shelf and in play.
  function renderCardArt(adv) {
    return renderPlayScene(adv, {room: adv.config.start, flags: {}, inv: []}, true);
  }

  function renderPlayScene(adv, state, cover = false) {
    const r = state.room, f = state.flags, room = adv.config.rooms[r];
    const dark = room.dark && !room.dark.every(k => state.inv.includes(k) || f[k]);
    const ice = adv.id === 'endurance', space = adv.id === 'apollo13';
    const ink = '#101522', gold = '#ffcc72', snow = '#e4f6f4';
    const id = 'plate-' + adv.id + (cover ? '-cover' : '-' + r);
    let seed = 17;
    for (const ch of r) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rand = n => Math.floor(((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296) * n);
    const label = dark ? 'Pitch dark' : cover ? adv.title : room.name;
    let s = '<svg viewBox="0 0 320 140" role="img" aria-label="' + label.replace(/&/g,'&amp;') + '" shape-rendering="crispEdges">';
    function gradient(key, colors, radial = false) {
      const tag = radial ? 'radialGradient' : 'linearGradient';
      s += '<defs><'+tag+' id="'+id+key+'" '+(radial ? '' : 'x2="0" y2="1"')+'>';
      colors.forEach((color,i) => {
        s += '<stop offset="'+i/(colors.length-1)+'" stop-color="'+(color || '#ff982b')+'" stop-opacity="'+(color ? 1 : 0)+'"/>';
      });
      s += '</'+tag+'></defs>';
      return 'url(#'+id+key+')';
    }
    function box(x,y,w,h,c) { s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`; }
    function path(d,c) { s += `<path d="${d}" fill="${c}"/>`; }
    function disc(x,y,a,c) { s += `<circle cx="${x}" cy="${y}" r="${a}" fill="${c}"/>`; }
    function group(x,y,scale=1,cls='') { s += `<g transform="translate(${x} ${y}) scale(${scale})"><g class="${cls}">`; }
    function end() { s += '</g></g>'; }
    function sky(...colors) { box(0,0,320,140,gradient('sky',colors)); }
    const light = gradient('light',['#ffda80',null],true);
    function glow(x,y,size) {
      group(x,y,1,size<60 && !space ? 'chr-flame' : 'chr-anim-pulse');
      disc(0,0,size,light);
      end();
    }
    function water(c) {
      box(0,89,320,51,c);
      group(0,0,1,"chr-swell");
      for(let i=0;i<145;i++) box(rand(320),89+rand(51),2+rand(20),1,i%3?'#ffffff35':'#08132266');
      end();
    }
    function crate(x,y,w) {
      box(x,y,w,18,'#462825');
      box(x+2,y+2,w-4,13,'#ad6739');
      for(let j=3;j<w;j+=7) box(x+j,y+1,2,15,'#683528');
      box(x,y,w,2,gold);
    }
    function tent(x,y,k) {
      group(x,y,k);
      path('M0 0L20 -30H58L79 0Z','#b46334');
      path('M0 0L20 -30L42 0Z','#ffe2a7');
      path('M11 0L20 -22L30 0Z','#412630');
      path('M20 -30H58L62 -25H24Z',gold);
      end();
    }
    function person(x,y,k=1) {
      group(x,y,k);
      disc(0,-15,3,ink);
      path('M-3 -12H3L5 -5H3V0H1L0 -5L-2 0H-4L-3 -5H-5Z',ink);
      box(-3,-13,5,1,'#db7642');
      end();
    }
    function chamber(color) {
      sky('#21151e',color,'#160e19');
      for(let y=0;y<102;y+=12)
        for(let x=-rand(40);x<320;x+=40) box(x,y,39,11,rand(2)?'#ffbd6820':'#00000024');
      for(const x of [0,320]) {
        group(x,0);
        const d = x ? -1 : 1;
        path(`M0 0h${84*d}l${-31*d} 98L0 140Z`,'#1e131b');
        for(let j=0;j<6;j++) box(d*(46+j*5)-3,0,6,106-j*6,'#442525');
        end();
      }
      for(let x=-300;x<700;x+=48) path(`M160 67L${x} 140h5Z`,'#100b1555');
    }
    if(dark) {
      sky('#060611','#211a22','#060611');
      s += '<text x="160" y="66" text-anchor="middle" fill="#ffc979" font-family="monospace" font-size="12">PITCH DARK</text>';
      s += '<text x="160" y="85" text-anchor="middle" fill="#dae1ed" font-size="9">Light your '+room.dark[0]+'.</text>';
      return s+'</svg>';
    }
    if(adv.id === 'tut') {
      if(r==='dig_camp') {
        sky('#71394b','#f78e48','#ffe89d','#ac5330');
        glow(203,47,73);
        disc(203,47,18,'#fff3bd');
        path('M0 28L60 43L89 28H116L166 67L217 76L273 40H320V140H0Z','#bd5736');
        path('M0 4L50 15L75 51L130 75L195 93L256 74L290 18L320 10V140H0Z','#773336');
        for(let j=0;j<58;j++) {
          const x=rand(320);
          box(x,90-Math.abs(x-176)*.43+rand(15),2+rand(6),34,'#e8864344');
        }
        path('M0 86L153 103L320 78V140H0Z','#dc8744');
        tent(186,97,.65);
        tent(37,114,1.45);
        person(170,108,1.3);
        person(181,107);
        crate(233,100,32);
        crate(258,113,38);
        path('M0 114L129 127L203 123L320 130V140H0Z','#401e28');
      } else {
        chamber('#b9692f');
        glow(146,65,82);
        if(['staircase','corridor','sealed_door'].includes(r)) {
          group(160,r==='staircase'?21:r==='corridor'?34:9,r==='sealed_door'?1.32:r==='corridor'?.72:.85);
          box(-39,0,78,89,'#442019');
          box(-33,6,66,82,f.air_tested?ink:'#d78d4e');
          if(!f.air_tested) for(let j=0;j<9;j++){
            const x=j%3*19-19,y=21+Math.floor(j/3)*22;
            disc(x,y,6,'#85452b'); disc(x,y,4,'#eaae65'); box(x-1,y-3,2,6,'#663428');
          }
          end();
          if(r==='staircase') for(let j=0;j<8;j++) {
            box(76+j*6,91+j*6,168-j*12,6,'#583026');
            box(76+j*6,91+j*6,168-j*12,2,'#e4a85f');
          }
        } else {
          const shrine=r==='burial_chamber';
          for(let j=0;j<6;j++) box(87+4*j,(shrine?13:73)+j*3,146-j*8,(shrine?100:40)-j*5,[gold,'#985123','#265060'][j%3]);
          if(shrine) {
            for(let x=113;x<207;x+=7) box(x,36,4,58,x%2?gold:'#cb7929');
            box(159,30,3,79,ink);
          } else if(r==='treasury') {
            path('M110 73L121 63H177L185 39L201 36L217 45L196 47L195 68L220 73ZM185 41L181 18L191 36L194 15L199 40Z',ink);
            box(194,39,3,2,gold); box(181,51,15,4,gold);
          } else {
            for(const x of [88,226]){
              disc(x,88,30,gold); disc(x,88,27,'#52271b');
              for(let a=0;a<180;a+=30) s+=`<path transform="rotate(${a} ${x} 88)" d="M${x-1} 60h2v56h-2Z" fill="#ffc45c"/>`;
            }
            crate(133,60,54);
          }
        }
        if(f.candle_lit) { glow(40,95,46); box(38,99,5,29,gold);disc(40,94,4,'#fffdda'); }
      }
    } else if(ice) {
      sky('#122840','#54869e','#ffc7a0','#bcebed');
      disc(77,49,14,'#ffedce');
      for(let j=0;j<13;j++){
        const x=rand(350)-20,y=r==='glacier_ridge'?rand(62):45+rand(38);
        path(`M${x-57} 95L${x} ${y}l53 ${95-y}Z`,'#486883');
        path(`M${x-57} 95L${x} ${y}l-9 26l-4 -6Z`,snow);
      }
      water('#14344e');
      if(r!=='james_caird') {
        for(let j=0;j<55;j++){
          const x=rand(340)-35,y=94+rand(49);
          path(`M${x} ${y}l32 -6l23 9l-44 5Z`,j%3?'#93c5d9':snow);
        }
      }
      if(r==='crushed_deck'||r==='james_caird') {
        const ship=r==='crushed_deck';
        group(163,96,ship?1:.67,ship?'':'chr-anim-bob');
        s+='<g transform="rotate(-6)">';
        for(const x of ship?[-45,0,43]:[0]){
          const y=x?-64:-81;
          box(x,y,3,-y,ink);
          for(const a of [-66,-21,17,69]) path(`M${x} ${y}L${a} 0h1Z`,ink);
          if(ship) for(let j=0;j<3;j++) box(x-16,y+12+j*12,33,2,ink);
          else path('M4 -76L58 -12L4 -20ZM-4 -67L-48 -13L-4 -18Z',snow);
        }
        path('M-84 -9L74 -5L94 -15L65 12H-62Z',ink);
        box(-68,-7,140,2,'#cf7742');
        box(-33,-18,29,11,'#483333');
        for(let x=-30;x<-6;x+=6) box(x,-16,3,4,gold);
        s+='</g>';end();
      } else if(r==='lower_hold') {
        chamber('#814527');crate(87,84,65);crate(166,93,62);glow(130,46,56);
        box(126,37,9,17,gold);disc(203,68,19,gold);disc(203,68,15,ink);
      } else if(r==='stromness') {
        for(let x=80;x<245;x+=41){
          box(x,72,38,31,'#733531');path(`M${x-4} 72l23 -14l23 14Z`,snow);
          for(let a=5;a<35;a+=9) box(x+a,81,5,8,gold);
        }
        box(188,28,8,44,ink);
      } else {
        if(r==='ice_camp') {tent(50,102,.9);tent(120,105,.7);tent(181,106,1);}
        if(r==='elephant_island'){
          path('M0 0L74 20L84 65L146 112H0Z',ink);
          path('M178 95H285L267 110H191Z','#692f28');
          if(f.caird_ready) box(184,90,94,6,snow);
        }
        for(let j=0;j<3;j++) person(128+j*15,117-j*3,1.35);
      }
    } else if(adv.id==='pompeii') {
      sky('#281c32','#ae4140','#ff9245','#441e2a');
      glow(164,55,90);
      group(0,0,1,'chr-plume');
      for(let j=0;j<86;j++){
        const y=rand(55);
        disc(161+rand(124-y*2)-62+y,y,6+rand(11),j%3?'#322335':'#49283a');
      }
      end();
      path('M22 102L124 69L148 53H177L202 71L314 102Z','#361f2c');
      path('M113 78L149 53H176L189 66L167 56L155 64L158 56Z','#ed6541');
      for(let x=0;x<320;x+=13) {
        const y=78+rand(13);
        box(x,y,14,30,'#622e32');box(x,y,13,2,'#ca5740');
      }
      box(0,98,320,42,'#442535');
      if(['rescue_galley','stabiae_shore','marine_gate'].includes(r)) {
        water('#302739');
        group(r==='rescue_galley'?168:211,106,r==='rescue_galley'?1:.53,'chr-anim-bob');
        path('M-92 -30L-71 -8H72L88 -22L79 1L96 4L-64 6Z',ink);
        box(-68,-7,146,3,gold);box(0,-78,3,79,gold);
        path('M-38 -62H40Q56 -43 38 -22H-38Q-24 -43 -38 -62Z','#d69468');
        for(let x=-60;x<64;x+=9)path(`M${x} -2l-16 19h3l15 -19Z`,'#ea9561');
        end();
        if(r==='stabiae_shore')path('M0 92L153 140H0Z',ink);
        if(r==='marine_gate')path('M0 0H320V140H260V85C260 0 60 0 60 85V140H0Z',ink);
      } else if(r==='cellar') {
        chamber('#713123');
        for(let x=70;x<258;x+=32){
          group(x,112);
          path('M0 0Q-26 -31 -6 -37V-48H6V-37Q26 -31 0 0Z','#af5033');
          box(-9,-49,18,4,gold);box(-12,-29,24,4,ink);end();
        }
      } else if(r==='via_street') {
        for(const x of [0,320]){
          group(x,0,x?-1:1);
          if(x)s+='<g transform="scale(1 -1)">';
          path('M0 11L126 77V99L0 140Z','#241827');
          for(let j=0;j<5;j++)box(10+j*24,53+j*8,17-j*3,64-j*14,'#8c3834');
          if(x)s+='</g>';
          end();
        }
        person(113,116,1.6);person(182,103);
      } else {
        for(const x of [17,53,89,231,267,303]){
          box(x-8,38,16,77,'#713639');box(x+1,38,6,77,'#ea9866');
          for(const y of [37,111])box(x-13,y,26,6,'#bd674e');
        }
        for(const x of [0,214])box(x,26,106,12,'#361e2c');
        if(r==='atrium'){
          box(0,0,320,38,ink);
          path('M108 97H212L256 132H64Z','#a95645');
          path('M114 101H206L234 125H86Z','#482e42');
        } else {person(128,114);person(144,112,1.3);}
      }
      if(f.torch_lit){box(37,87,5,53,ink);glow(39,81,50);disc(39,81,5,gold);}
    } else {
      sky('#020714','#101c38');
      for(let i=0;i<165;i++) box(rand(320),rand(140),1,1,i%4?'#738595':snow);
      disc(215,67,46,'#60cfea');disc(215,67,44,'#296cb4');
      for(let j=0;j<60;j++){
        const y=rand(76)-38,w=Math.floor(Math.sqrt(42*42-y*y));
        box(215-w+rand(w),67+y,rand(w),2,'#dcffff99');
      }
      disc(202,61,44,'#080f23');
      if(r==='pacific_splashdown'){
        skyOcean();
      } else if(cover) {
        group(134,77,1,'chr-anim-bob');
        s+='<g transform="rotate(-17)">';
        path('M-91 -13L-65 -7V7L-91 13Z','#687c96');
        box(-67,-20,52,40,'#acbdd1');box(-67,6,52,14,'#546481');
        for(let x=-62;x<-15;x+=9)box(x,-20,2,39,'#364968');
        path('M-14 -20L17 -6V6L-14 20Z',snow);
        box(15,-5,20,10,'#798fae');
        path('M31 -10L47 -23L65 -12V15L46 24L31 8Z','#b6c9da');
        box(41,-10,10,9,ink);box(63,-24,29,48,'#be7529');
        for(let j=0;j<48;j++) box(63+rand(25),rand(44)-24,4,4,gold);
        s+='</g>';end();
      } else if(r==='tunnel') {
        for(let a=174;a>18;a-=12){
          disc(160,70,a,'#273449');disc(160,70,a-4,'#748099');disc(160,70,a-6,ink);
        }
        glow(160,70,40);
      } else {
        const panel=r==='power_panel', safe=panel?f.amps_safe:f.odyssey_saved;
        if(r==='coas_window') {
          path('M0 0H320V140H0ZM82 119H281L245 12H176Z','#27344a');
          box(199,42,1,50,snow);box(175,67,49,1,snow);
        } else {
          if(panel||r==='stowage')box(0,0,320,140,'#162136');
          else path('M0 0H320V140H0ZM140 80H267L251 12H169Z','#34435b');
          for(let x=5;x<320;x+=53) for(let y=5;y<140;y+=44){
            if(!panel && r!=='stowage' && y<90 && x>=111 && x<270)continue;
            box(x,y,50,41,'#77879a');box(x+2,y+2,46,37,'#263143');
            if(r==='stowage'){box(x+5,y+4,40,32,'#b8b8a9');box(x+18,y+4,6,32,ink);continue;}
            for(let j=0;j<6;j++){
              const lit = !rand(3);
              if (lit) group(0,0,1,'chr-lamp');
              box(x+6+j*7,y+6,4,4,lit ? (safe?'#6effc9':'#ff664a') : '#93b1b8');
              if (lit) end();
              box(x+6+j*7,y+30,3,6,snow);
            }
            for(const a of [14,35]){
              disc(x+a,y+20,9,ink);disc(x+a,y+20,6,'#53677b');
              path(`M${x+a} ${y+20}l${rand(9)-4} -6l2 1Z`,snow);
            }
          }
          if(panel||r==='aquarius'){
            box(98,49,124,42,ink);
            s+='<text x="160" y="75" text-anchor="middle" font-family="monospace" font-size="15" fill="#8dfacd">'+(panel?(safe?'≤12 A':'48 A'):(f.co2_fixed?'CO₂ FILTER OK':'AQUARIUS'))+'</text>';
          }
          if(r==='odyssey'&&!safe)glow(36,11,32);
        }
      }
      function skyOcean(){
        box(0,0,320,140,gradient('ocean',['#3577aa','#fce4ba']));
        water('#165787');
        for(const x of [95,160,225]){
          group(x,x===160?7:22);
          path('M-32 28Q-30 -19 0 0Q30 -19 32 28Z','#ef522b');
          path('M-18 28Q-16 0 0 0Q16 0 18 28H7L0 0L-7 28Z',snow);
          end();
          for(const a of [-30,30])path(`M${x+a} ${x===160?35:50}L160 92h1Z`,snow);
        }
        path('M135 109L151 85H169L185 109Z',ink);box(129,108,62,5,'#fd693d');
      }
    }
    // Fine grain stays fixed between commands. Only the atmosphere moves.
    for(let j=0;j<310;j++)box(rand(320),rand(140),rand(4)+1,1,j%2?'#fff2cd19':'#07091722');
    if (adv.id==='tut' && r==='dig_camp') {
      group(0,0,1,'chr-sand');
      for(let i=0;i<38;i++) box(rand(350)-20,107+rand(30),rand(20)+4,1,'#ffe5a74d');
      end();
    }
    if(!space){
      const outside=ice && r!=='lower_hold';
      group(0,0,1,outside?'chr-snow':'chr-dust');
      for(let j=0;j<65;j++)box(rand(340)-10,rand(160)-10,1+rand(2),1,outside?snow:'#ffcb7988');
      end();
    }
    return s+'</svg>';
  }

  function requirementsMet(state, needs) {
    return [].concat(needs || []).every(key => state.inv.includes(key) || state.flags[key]);
  }

  function renderGraphMap(adv, S, visited) {
    var cfg = adv.config;
    var rooms = cfg.rooms;
    var ids = Object.keys(rooms);
    var coords = {};
    var used = {};
    var DIRS = {
      n: [0, -1], north: [0, -1], fore: [0, -1], up: [0.6, -1],
      s: [0, 1], south: [0, 1], aft: [0, 1], down: [-0.6, 1],
      e: [1, 0], east: [1, 0], out: [1, 0],
      w: [-1, 0], west: [-1, 0], in: [-1, 0]
    };
    function claim(id, gx, gy) {
      var k = gx + ',' + gy;
      if (!used[k]) { used[k] = id; coords[id] = [gx, gy]; return; }
      for (var r = 1; r <= 5; r++) {
        var deltas = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1]];
        for (var i = 0; i < deltas.length; i++) {
          var ck = (gx + deltas[i][0] * r) + ',' + (gy + deltas[i][1] * r);
          if (!used[ck]) { used[ck] = id; coords[id] = [gx + deltas[i][0] * r, gy + deltas[i][1] * r]; return; }
        }
      }
      coords[id] = [gx, gy];
    }
    var q = [cfg.start];
    var seen = {};
    seen[cfg.start] = true;
    claim(cfg.start, 0, 0);
    while (q.length) {
      var cur = q.shift();
      var base = coords[cur];
      var ex = rooms[cur].exits || {};
      Object.keys(ex).forEach(function (dir) {
        var val = ex[dir];
        var to = typeof val === 'string' ? val : val.to;
        if (!to || !rooms[to] || seen[to]) return;
        seen[to] = true;
        var vec = DIRS[dir.toLowerCase()] || [1, 0];
        claim(to, Math.round(base[0] + vec[0]), Math.round(base[1] + vec[1]));
        q.push(to);
      });
    }
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    ids.forEach(function (id) {
      var c = coords[id] || [0, 0];
      if (c[0] < minX) minX = c[0];
      if (c[0] > maxX) maxX = c[0];
      if (c[1] < minY) minY = c[1];
      if (c[1] > maxY) maxY = c[1];
    });
    var cw = 132, ch = 66, nw = 108, nh = 36, px = 26, py = 24;
    var vw = Math.max(380, (maxX - minX) * cw + nw + px * 2);
    var vh = Math.max(175, (maxY - minY) * ch + nh + py * 2);
    function center(id) {
      var c = coords[id] || [0, 0];
      return [px + (c[0] - minX) * cw + nw / 2, py + (c[1] - minY) * ch + nh / 2];
    }
    var edges = [];
    ids.forEach(function (id) {
      var ex = rooms[id].exits || {};
      var a = center(id);
      Object.keys(ex).forEach(function (dir) {
        var val = ex[dir];
        var to = typeof val === 'string' ? val : val.to;
        if (!rooms[to]) return;
        var b = center(to);
        var locked = typeof val === 'object' && !requirementsMet(S, val.needs);
        edges.push('<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + (locked ? '#f59e0b' : '#4a7688') + '" stroke-width="2" ' + (locked ? 'stroke-dasharray="4 3"' : '') + '/>');
      });
    });
    var nodes = ids.map(function (id) {
      var c = center(id);
      var isCur = id === S.room;
      var isWin = cfg.win && cfg.win.room === id;
      var isVis = !!visited[id];
      var fill = isCur ? '#0f5132' : isVis ? '#173442' : '#0f1c24';
      var stroke = isCur ? '#7ee0c6' : isWin ? '#f5c469' : '#486b79';
      var label = rooms[id].name.length > 16 ? rooms[id].name.slice(0, 15) + '…' : rooms[id].name;
      return '<g><rect x="' + (c[0] - nw / 2) + '" y="' + (c[1] - nh / 2) + '" width="' + nw + '" height="' + nh + '" rx="7" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (isCur ? 2.5 : 1.5) + '"/>' +
        '<text x="' + c[0] + '" y="' + (c[1] + 4) + '" text-anchor="middle" fill="' + (isCur ? '#e4fff6' : '#d6e4e0') + '" font-family="system-ui, sans-serif" font-size="10.5" font-weight="' + (isCur ? '700' : '600') + '">' +
        label.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</text></g>';
    });
    return '<svg viewBox="0 0 ' + vw + ' ' + vh + '" role="img" aria-label="Room map for ' + adv.title + '">' +
      edges.join('') + nodes.join('') + '</svg>';
  }

  // Coordinates reference the 320 × 140 scene. Portable objects use their
  // original anchor until collected, then a spare slot if dropped elsewhere.
  const anchors = {
    notebook:[84,101], matches:[255,107], candle:[67,93], seal:[160,51],
    camera:[218,102], wax:[82,103], chariot:[88,85], shrine:[160,70], anubis:[188,50],
    lantern:[96,86], banjo:[180,80], sextant:[199,70], rope:[92,91], tools:[166,99],
    caird:[231,96], compass:[163,94], glacier:[211,65], whistle:[192,48],
    tablets:[69,104], flint:[253,105], cloud:[161,32], pillows:[72,93],
    torch:[249,94], roof:[163,24], pennant:[169,76], surf:[168,116], galley:[211,95],
    checklist:[44,66], canister:[265,106], gauges:[125,111], flashlight:[159,71],
    scrubber:[170,72], kit:[136,66], breakers:[78,66], terminator:[234,68]
  };

  // Two-tone enamel sprites. Paths share a 24-unit grid.
  const gear = {
    notebook:['M4 2H20V22H4Z','M7 2H9V22H7ZM11 6H18V11H11Z'],
    matches:['M2 8H19V21H2Z','M5 11H16V17H5ZM20 2H23V16H20Z'],
    candle:['M4 19H20V22H4ZM9 10H15V19H9Z','M12 1L15 6L12 9L9 6Z'],
    camera:['M2 7H22V20H2ZM7 4H15V7H7Z','M8 11H16V17H8ZM18 9H21V11H18Z'],
    wax:['M2 9H22V21H2Z','M5 3H14V13H5ZM16 6H20V13H16Z'],
    lantern:['M5 6H19V20H5ZM8 2H16V6H8ZM3 20H21V23H3Z','M8 9H16V18H8Z'],
    sextant:['M12 2L23 18L12 22L1 18ZM12 8L6 16H18Z','M4 4H20V7H4ZM11 6H13V21H11Z'],
    rope:['M3 5L12 1L21 5V17L12 21L3 17ZM7 8V14L12 17L17 14V8L12 5Z','M4 10H20V13H4ZM17 16L22 21L20 23L15 18Z'],
    tools:['M3 3H16V9H3ZM8 9H12V22H8Z','M15 10H22V22H15Z'],
    tablets:['M1 4H23V21H1Z','M4 7H10V18H4ZM14 7H20V18H14Z'],
    flint:['M2 18L6 9L14 8L19 18L10 22Z','M18 1L20 6L24 7L20 9L18 13L16 9L12 7L16 6Z'],
    pillows:['M2 4L12 6L22 4L20 12L22 20L12 18L2 20L4 12Z','M10 5H14V19H10Z'],
    torch:['M6 8H18L14 14V23H10V14Z','M12 1L17 6L14 11H9L7 5L10 7Z'],
    pennant:['M4 2H7V23H4Z','M7 3L23 8L7 14Z'],
    checklist:['M4 3H20V22H4Z','M8 1H16V6H8ZM7 9H17V11H7ZM7 14H17V16H7Z'],
    canister:['M3 3H21V21H3Z','M6 6H18V8H6ZM6 11H18V13H6ZM6 16H18V18H6Z'],
    flashlight:['M3 6H9L13 9H22V15H13L9 18H3Z','M3 6H6V18H3ZM14 9H18V12H14Z'],
    kit:['M2 6H22V22H2ZM8 2H16V6H8Z','M2 11H22V14H2ZM10 9H14V17H10Z']
  };
  function sprite(key) {
    const [base, detail] = gear[key] || ['M12 1L23 12L12 23L1 12Z','M11 6H13V9H11ZM11 11H13V18H11Z'];
    return `<svg aria-hidden="true" viewBox="0 0 24 24" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="${base}"/><path fill="#bd6038" d="${detail}"/></svg>`;
  }

  // Fictional guides, separate from the historical records in Field Dispatch.
  const guides = {
    tut:['Excavation assistant','#a45a38','#dfad64','M3 11L8 8L11 3H21L25 8L29 11Z',
      'A seal can tell you who owned a tomb. Compare its markings with your notes before opening a doorway.'],
    endurance:['Deckhand','#d69871','#6597af','M6 13V6L11 2H21L26 6V13ZM8 18L14 22H18L24 18L22 25H10Z',
      'Check the hold before you leave the ship. Navigation gear and climbing equipment will matter at different points in the journey.'],
    pompeii:['Town resident','#c58258','#d86749','M6 14V7L9 7V4H14V2H21V5H25V8H27V16H23V10H18V8H14V11H9V14Z',
      'Watch what falls from the sky and what happens to the water. Each clue changes which path is safe in this story.'],
    apollo13:['Flight controller','#97543b','#a6d9ce','M6 16V7L11 3H22L26 8V17H23V10H9V17ZM24 16H26V21H18V19H24Z',
      'Track the crew’s air supply and the electrical load separately. Solving one problem still leaves the other.']
  };
  function portrait(id) {
    const [,skin,coat,hat] = guides[id];
    return `<svg aria-hidden="true" viewBox="0 0 32 32" shape-rendering="crispEdges">
      <path fill="#15212b" d="M0 0H32V32H0Z"/>
      <path fill="${coat}" d="M1 32V28L11 23H21L31 28V32Z"/>
      <path fill="${skin}" d="M8 7H24V19L19 25H13L8 19Z"/>
      <path fill="#fff" opacity=".17" d="M9 10H16V23H13L9 18Z"/>
      <path fill="#291e22" d="M11 13H14V15H11ZM18 13H21V15H18ZM14 19H18V20H14Z"/>
      <path fill="${id==='tut'?coat:'#392f35'}" d="${hat}"/>
      <path fill="#fff" opacity=".4" d="M8 8H24V9H8ZM4 28H10V30H4Z"/></svg>`;
  }

  // Render the ambience once per location. Crossfade the extra half-second
  // into the beginning so even the filtered noise loops without a hard seam.
  function roomSound(ctx, story, state) {
    const rate = 16000, length = rate * 12, overlap = rate / 2;
    const buffer = ctx.createBuffer(1, length, rate);
    const out = buffer.getChannelData(0);
    const r = state.room, flags = state.flags;
    const sea = ['james_caird','elephant_island','stromness','marine_gate','stabiae_shore','rescue_galley','pacific_splashdown'].includes(r);
    const cabin = story === 'apollo13' && !sea;
    const wind = story === 'endurance' && r !== 'lower_hold';
    const ash = story === 'pompeii';
    const sand = r === 'dig_camp' || r === 'staircase';
    const interior = ['cellar','lower_hold','atrium'].includes(r);
    const reduced = flags.amps_safe || (r === 'odyssey' && flags.odyssey_saved);
    const tau = 2 * Math.PI;
    let bass = 0, mid = 0, air = 0, crackle = 0;
    for (let i=0; i<length+overlap; i++) {
      const t = i/rate, n = Math.random()*2-1;
      bass += .028*(n-bass);
      mid += .14*(n-mid);
      air += .47*(n-air);
      const gust = .58 + .24*Math.sin(tau*t/6) + .15*Math.sin(tau*t*5/12);
      let value = .065*bass;
      if (cabin) {
        // Cabin fans and electrical harmonics, heard from inside the craft.
        value += (reduced ? .42 : 1) * (.043*mid + .013*Math.sin(tau*96*t) + .006*Math.sin(tau*193*t));
        if (r === 'odyssey' && !reduced && t%3 < .16) {
          value += .016*Math.sin(tau*710*t)*Math.sin(Math.PI*(t%3)/.16);
        }
      }
      if (wind || sand) value += gust * ((wind ? .24 : .14)*mid + .034*air);
      if (wind) value += .012*gust*gust*Math.sin(tau*315*t+38*Math.sin(tau*t/6));
      if (sea) {
        const swell = .5+.5*Math.sin(tau*t/4+.3*Math.sin(tau*t/6));
        value += swell*swell*(.14*air+.14*mid);
      }
      if (ash) value += (.22+.35*gust)*bass + .04*mid;
      if (ash || flags.candle_lit || flags.lantern_lit) {
        if (Math.random()<.00035) crackle = ash ? .095 : .042;
        value += n*crackle;
        crackle *= .989;
      }
      if (interior) value *= .48;
      if (i<length) out[i] = value;
      else {
        const j = i-length, mix = j/overlap;
        out[j] = value*(1-mix)+out[j]*mix;
      }
    }
    return buffer;
  }

  function soundControl(readState) {
    const Context = window.AudioContext || window.webkitAudioContext;
    const button = h('button','chr-sound');
    button.type = 'button';
    button.hidden = !Context;
    let ctx, current, signature;
    function label() {
      button.textContent = ctx ? 'Sound on' : 'Sound off';
      button.setAttribute('aria-pressed',String(!!ctx));
    }
    function stop() {
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('pagehide',stop);
      if (ctx) ctx.close().catch(() => {});
      ctx = current = signature = null;
      label();
    }
    function failed() {
      stop();
      button.textContent = 'Retry sound';
    }
    function visibility() {
      const audio = ctx;
      (document.hidden ? audio.suspend() : audio.resume()).catch(() => {
        if (audio === ctx) failed();
      });
    }
    function sync() {
      if (!ctx) return;
      const [story,state] = readState();
      const key = [story,state.room,...['candle_lit','lantern_lit','odyssey_saved','amps_safe'].map(k=>!!state.flags[k])].join('/');
      if (key === signature) return;
      try {
        const source = ctx.createBufferSource(), gain = ctx.createGain();
        source.buffer = roomSound(ctx,story,state);
        source.loop = true;
        source.connect(gain);
        gain.connect(ctx.destination);
        const now = ctx.currentTime;
        gain.gain.setValueAtTime(0,now);
        gain.gain.linearRampToValueAtTime(.72,now+.65);
        source.start(now);
        if (current) {
          const level = current.gain.gain;
          const value = level.value;
          level.cancelScheduledValues(now);
          level.setValueAtTime(value,now);
          level.linearRampToValueAtTime(0,now+.6);
          current.source.stop(now+.62);
        }
        current = {source,gain};
        signature = key;
      } catch { failed(); }
    }
    button.onclick = () => {
      if (ctx) return stop();
      try {
        ctx = new Context();
        label();
        document.addEventListener('visibilitychange',visibility);
        window.addEventListener('pagehide',stop);
        visibility();
        sync();
      } catch { failed(); }
    };
    label();
    return {button,sync,stop};
  }

  // These invented dilemmas belong to the playable history layer. Keep the
  // editable puzzle graphs and their reachability checks deterministic.
  const dilemmas = {
    tut: {
      triggers: ['seal_verified','documented'],
      opening: 'The seal is legible. Your assistant has time for one extra record before the crew moves on. What should it capture?',
      prepare: [
        ['Trace the seal marks','You can identify tiny details in a broken stamp.'],
        ['Sketch the doorway to scale','You can place each stamp in its original position.']
      ],
      events: [
        'A tray of loose seal fragments arrives with a torn label. The curator needs a name.',
        'Dust obscures part of the photograph. The surveyor needs the position of each impression.'
      ],
      plans: [
        ['Identify the royal stamp','A name recovered','The tracing preserves the royal name. The precise location of the impression remains uncertain.','The sketch shows several impressions, but the fine lettering is missing. The museum leaves the name unconfirmed.'],
        ['Reconstruct the seal positions','A doorway reconstructed','The scale sketch lets the team rebuild the pattern of seals across the entrance. Some lettering remains unclear.','You can read the name, but the tracing has no scale or coordinates. The reconstruction leaves the seal positions blank.']
      ],
      question:'What would a photograph with a scale and a location label have preserved?'
    },
    endurance: {
      triggers:['reached_elephant','landfall'],
      opening:'One dry pouch remains in the departing boat. Which extra record should travel with you?',
      prepare:[
        ['Pack a duplicate navigation log','You have a spare copy of the course and observations.'],
        ['Pack a sketch of the island camp','You have a drawing of the landing place and shelters.']
      ],
      events:[
        'Spray has washed the ink from several pages of the voyage log.',
        'The relief crew needs landmarks to identify the landing place.'
      ],
      plans:[
        ['Chart the voyage for relief crews','A route others can study','Your duplicate log fills in the missing observations. The crew can compare the planned course with the actual crossing.','You reconstruct the voyage from memory. The relief crew marks several stretches as uncertain.'],
        ['Prepare a landing guide','A camp easy to recognize','The shelter sketch gives the relief crew landmarks to recognize from offshore. The voyage log still has gaps.','Your notes describe the coast in words. The relief crew must rely on a lookout to recognize the camp.']
      ],
      question:'How does a record made for navigation differ from one made for a rescue team?'
    },
    pompeii: {
      triggers:['protected','wind_read'],
      opening:'Two neighbors offer to help. You can organize one group before leaving the atrium.',
      prepare:[
        ['Pair neighbors for a headcount','Each person knows whose arrival to check.'],
        ['Ask messengers to mark the route','People following later will find signs at the turns.']
      ],
      events:[
        'Ash hides the street behind you. Families at the gate ask who is still missing.',
        'Several families behind you need directions through the ash.'
      ],
      plans:[
        ['Check who reached the shore','Everyone accounted for','The pairs check in together. You board with a complete list of your group.','You count the crowd, but without assigned partners you cannot tell who arrived by another route.'],
        ['Guide those coming behind','A marked trail to the harbor','The messengers relay your directions along the marked route. Another group finds the shore before departure.','Your call reaches the nearest group. Beyond the first turn, the ash hides the unmarked street.']
      ],
      question:'How would you check whether a message reached everyone who needed it?'
    },
    apollo13: {
      triggers:['odyssey_saved','co2_fixed'],
      opening:'Mission Control offers one extra rehearsal before the next radio handoff. What should the crew practice?',
      prepare:[
        ['Rehearse the checklist aloud','The crew has assigned a reader and a second person to verify each step.'],
        ['Draw the cabin connections','The crew has a labeled sketch of the improvised equipment.']
      ],
      events:[
        'Static cuts out part of the restart sequence during a radio handoff.',
        'Two copies of the filter diagram arrive in Houston with conflicting labels.'
      ],
      plans:[
        ['Confirm the restart sequence','A verified restart plan','The rehearsed readback catches a missing step. The team has a verified sequence ready for reentry.','The crew and Houston repeat the sequence line by line. The extra radio session costs the crew a rest break.'],
        ['Document the filter assembly','A repair others can repeat','The labeled drawing clears up the connections. The next shift can reproduce the assembly without another call.','The crew describes each connection by radio. Houston finishes the drawing after a second call.']
      ],
      question:'Which details are easier to check aloud, and which need a diagram?'
    }
  };

  function nextDecision(story, state) {
    const arc = dilemmas[story];
    const {choices, event} = state.branch;
    const step = choices.length;
    if (state.over || step >= 2 || !state.flags[arc.triggers[step]]) return null;
    return {
      prompt: step ? arc.events[event] + ' ' + arc.prepare[choices[0]][1] : arc.opening,
      options: step ? arc.plans : arc.prepare
    };
  }

  function resolveDecision(story, state, index) {
    const arc = dilemmas[story];
    const branch = state.branch;
    branch.choices.push(index);
    state.turns++;
    if (branch.choices.length === 1) {
      branch.event = Math.floor(Math.random() * arc.events.length);
      return arc.prepare[index][1];
    }
    const plan = arc.plans[index];
    const prepared = branch.choices[0] === index;
    branch.title = prepared ? plan[1] : {
      tut:'An incomplete record', endurance:'A rescue by memory',
      pompeii:'Unanswered calls', apollo13:'An extra radio session'
    }[story];
    if (branch.event === index && !prepared) state.turns += 2;
    branch.result = plan[prepared ? 2 : 3];
    if (branch.event !== index) {
      branch.result += ' The team still needs to ' + arc.plans[branch.event][0].toLowerCase() + '.';
    } else if (!prepared) {
      branch.result += ' The team spends two extra turns working around the missing preparation.';
    }
    return branch.result;
  }

  function mount(root, opts) {
    if (!root) return null;
    opts = opts || {};
    var mode = opts.mode || (root.dataset.adventure ? 'embed' : 'shelf');
    var initialId = opts.adventureId || root.dataset.adventure || null;
    var onOpenLab = opts.onOpenLab || null;

    var wrap = h('div', 'chr-app');
    root.replaceChildren(wrap);

    const status = h('div', 'chr-sr');
    status.setAttribute('role', 'status');
    root.appendChild(status);
    let draft = '';
    var activeAdv = null;
    var engine = null;
    var S = null;
    var visited = {};
    var logEntries = [];
    var cmdHist = [];
    var cmdPos = 0;
    var activeTab = 'scene';
    var seenDispatchCount = 0;
    const sound = soundControl(() => [activeAdv.id,S]);
    let lastScene = '';

    function byId(id) {
      for (var i = 0; i < ADVENTURES.length; i++) {
        if (ADVENTURES[i].id === id) return ADVENTURES[i];
      }
      return null;
    }

    function unlockedDispatches(adv, state) {
      return adv.dispatches.filter(function (d) {
        return visited[d.room] || (d.flag && state.flags && state.flags[d.flag]);
      });
    }

    function milestoneDone(adv, state) {
      return adv.milestones.filter(function (m) { return state.flags && state.flags[m.flag]; }).length;
    }

    function startAdventure(id) {
      var adv = byId(id);
      if (!adv) return;
      if (typeof window.AdventureEngine !== 'function') {
        wrap.textContent = 'AdventureEngine script is required before historical-adventures.js.';
        return;
      }
      activeAdv = adv;
      wrap.dataset.story = id;
      cmdHist = [];
      cmdPos = 0;
      draft = '';
      engine = window.AdventureEngine(null, adv.config);
      S = engine.initial();
      S.branch = {choices:[]};
      visited = {};
      visited[S.room] = true;
      logEntries = [];
      if (adv.config.intro) logEntries.push({ c: 'intro', t: adv.config.intro });
      var initOut = engine.exec(S, 'look');
      // Keep turn counter at 0 on initial room description.
      initOut.S.turns = 0;
      S = initOut.S;
      logEntries = logEntries.concat(initOut.out);
      activeTab = 'scene';
      seenDispatchCount = unlockedDispatches(adv, S).length;
      renderPlay();
    }

    function runCommand(raw) {
      const typing = document.activeElement === wrap.querySelector('.chr-form input');
      var cmd = String(raw || '').trim();
      if (!cmd || !engine || !S || S.over) return;
      const decision = nextDecision(activeAdv.id,S);
      if (decision) {
        const index = decision.options.findIndex(([label],i) =>
          cmd === String(i+1) || cmd.toLowerCase() === label.toLowerCase());
        if (index < 0) {
          status.textContent = 'Choose 1 or 2 to continue.';
          wrap.querySelector('.chr-decision button').focus();
          return;
        }
        const consequence = resolveDecision(activeAdv.id,S,index);
        logEntries.push({c:'cmd',t:'> ' + decision.options[index][0]}, {c:'branch',t:consequence});
        draft = '';
        renderPlay(true,typing);
        status.textContent = consequence;
        return;
      }
      if (cmdHist[cmdHist.length - 1] !== cmd) cmdHist.push(cmd);
      cmdPos = cmdHist.length;
      logEntries.push({ c: 'cmd', t: '> ' + cmd });
      var res = engine.exec(S, cmd);
      S = res.S;
      visited[S.room] = true;
      logEntries = logEntries.concat(res.out);
      if (logEntries.length > 250) logEntries = logEntries.slice(-250);
      draft = '';
      const upcoming = nextDecision(activeAdv.id,S);
      if (S.over || upcoming) activeTab = 'scene';
      renderPlay(true, typing);
      status.textContent = res.out.map(entry => entry.t).join(' ') + (upcoming ? ' ' + upcoming.prompt : '');
    }

    function computeQuickCommands() {
      return engine.options(S, true).filter(cmd => !cmd.startsWith('go '));
    }

    function guideHint(firstHint) {
      const room = activeAdv.config.rooms[S.room];
      if (!requirementsMet(S,room.dark)) return room.darkText;
      const hints = {
        air_tested:'At the inner doorway, look for a way to check the air through the gap before opening the door.',
        documented:'The corridor holds equipment for recording what you see. Look near the inner door for supplies to protect fragile objects.',
        tomb_recorded:'Follow the chambers east and finish your catalog in the Treasury.',
        caird_ready:'The carpenter needs his tools on Elephant Island. How could you make an open boat safer in rough seas?',
        landfall:'A brief glimpse of the sun is enough for a navigator with a sextant.',
        crossed_ridge:'The rope from the hold could help all three explorers descend the ridge together.',
        torch_lit:'Look for a torch in the atrium and a spark in the forum.',
        wind_read:'The cellar holds something that moves in the wind. Bring it to the Marine Gate.',
        embarked:'Bring the tablets from the forum to the beach. How could you attract attention from offshore?',
        co2_fixed:'Find the square canister in Odyssey and search the stowage compartment for material to join it to the round port in Aquarius.',
        amps_safe:'Check the east panel in Aquarius. Which electrical loads can the crew live without?',
        burn_complete:'Look west from Aquarius for a line between day and night that could guide the spacecraft.'
      };
      const next = activeAdv.milestones.find(m => !S.flags[m.flag]);
      if (next) return hints[next.flag] || firstHint;
      return {endurance:'Head east to Stromness and listen for the station whistle.',
        pompeii:'The ship has seen you. Use the exit marked Out to board.',
        apollo13:'Use the downward route from the alignment window to return home.'}[activeAdv.id] || firstHint;
    }

    function inspect(key) {
      const item = activeAdv.config.items[key];
      const [role,,,,hint] = guides[activeAdv.id];
      const card = h('dialog','chr-inspect');
      card.setAttribute('aria-label', item ? item.name : role);
      const heading = h('div','chr-inspect-title');
      heading.innerHTML = item ? sprite(key) : portrait(activeAdv.id);
      heading.appendChild(h('strong',null,item ? item.name : role));
      card.appendChild(heading);
      card.appendChild(h('small',null,item ? (item.fixed ? 'Scene detail' : S.inv.includes(key) ? 'In your inventory' : 'Available here') : 'Fictional guide · Gameplay hint'));
      card.appendChild(h('p',null,item ? item.text : guideHint(hint)));
      const close = h('button',null,'Close');
      close.type = 'button';
      close.onclick = () => card.close();
      card.appendChild(close);
      if (item && !S.over && !item.fixed && !S.inv.includes(key)) {
        const take = h('button','chr-go','Take ' + item.name);
        take.type = 'button';
        take.onclick = () => {
          card.close();
          runCommand('take ' + item.name);
        };
        card.appendChild(take);
      }
      card.onclose = () => card.remove();
      wrap.appendChild(card);
      card.showModal();
    }

    function itemButton(key, carried) {
      const name = activeAdv.config.items[key].name;
      const button = h('button',carried ? 'chr-inv-item' : 'chr-marker');
      button.type = 'button';
      button.dataset.item = key;
      button.title = 'Inspect ' + name;
      button.setAttribute('aria-label',button.title);
      button.innerHTML = sprite(key);
      if (carried) button.appendChild(h('span',null,name));
      button.onclick = () => inspect(key);
      return button;
    }

    function placeObjects(scene, room) {
      if (!requirementsMet(S,room.dark)) return;
      const occupied = [];
      const keys = S.where[S.room];
      const native = key => (room.items || []).includes(key);
      // Reserve existing landmarks before placing dropped gear.
      for (const key of [...keys.filter(native), ...keys.filter(k => !native(k))]) {
        const marker = itemButton(key,false);
        const points = native(key) ? [anchors[key]] : [];
        for (const y of [108,32,70]) for (const x of [34,282,155,96,219]) points.push([x,y]);
        const [x,y] = points.find(([x,y]) => occupied.every(([a,b]) =>
          Math.abs(a-x) >= 52 || Math.abs(b-y) >= 36)) || points[0];
        occupied.push([x,y]);
        marker.style.left = x/320*100 + '%';
        marker.style.top = y/140*100 + '%';
        scene.appendChild(marker);
      }
    }

    function routes() {
      const nav = h('nav', 'chr-routes');
      nav.setAttribute('aria-label', 'Travel from this room');
      const arrows = {north:'↑',south:'↓',east:'→',west:'←',up:'⬆',down:'⬇',in:'↳',out:'↗'};
      for (const [dir, exit] of Object.entries(engine.exitsOf(S.room))) {
        const locked = !requirementsMet(S, exit.needs);
        const btn = h('button', locked ? 'blocked' : '');
        btn.type = 'button';
        btn.dataset.dir = dir;
        btn.appendChild(h('strong', null, (arrows[dir] || '') + ' ' + dir + (locked ? ' · Locked' : '')));
        btn.appendChild(h('span', null, engine.rooms[exit.to].name));
        btn.onclick = () => runCommand('go ' + dir);
        nav.appendChild(btn);
      }
      return nav;
    }

    function renderShelf() {
      sound.stop();
      lastScene = '';
      activeAdv = null;
      delete wrap.dataset.story;
      var header = h('header');
      header.appendChild(h('span', 'chr-eyebrow', 'Text Adventure Chronicles · Behind the Wheel of History'));
      header.appendChild(h('h2', null, 'Choose your expedition'));
      header.appendChild(h('p', 'chr-lead', 'Pick a story. Tap a scene marker to inspect an object. Choose an action or type a command. Each expedition has seven locations to explore.'));
      wrap.replaceChildren(header);

      var shelf = h('div', 'chr-shelf');
      ADVENTURES.forEach(function (adv) {
        var card = h('article', 'chr-card');
        var art = h('div', 'chr-card-art');
        art.innerHTML = renderCardArt(adv);
        art.appendChild(h('span', 'chr-card-badge', adv.era));
        card.appendChild(art);

        var body = h('div', 'chr-card-body');
        body.appendChild(h('span', 'chr-card-meta', adv.place));
        body.appendChild(h('h3', null, adv.title));
        body.appendChild(h('p', null, adv.pitch));

        var links = h('div', 'chr-card-links');
        var lessonLink = h('a', null, 'Read lesson ↗');
        lessonLink.href = rootUrl(adv.lessonUrl);
        links.appendChild(lessonLink);
        body.appendChild(links);

        var btn = h('button', 'chr-go', 'Start adventure →');
        btn.type = 'button';
        btn.dataset.advStart = adv.id;
        btn.setAttribute('aria-label', 'Start ' + adv.title);
        card.dataset.story = adv.id;
        btn.addEventListener('click', function () { startAdventure(adv.id); wrap.querySelector('h2').focus(); });
        body.appendChild(btn);

        card.appendChild(body);
        shelf.appendChild(card);
      });
      wrap.appendChild(shelf);

      var footer = h('div', 'chr-footer');
      var starterA = h('a', null, 'Starter code & walkthrough ↓');
      starterA.href = '#starter-workshop';
      var labA = h('a', null, 'Open Adventure Lab & BFS Checker ↓');
      labA.href = '#lab';
      footer.appendChild(starterA);
      footer.appendChild(labA);
      var motionBtn = h('button', 'chr-motion-btn', wrap.classList.contains('still') ? 'Resume motion' : 'Pause motion');
      motionBtn.type = 'button';
      motionBtn.addEventListener('click', function () {
        wrap.classList.toggle('still');
        motionBtn.textContent = wrap.classList.contains('still') ? 'Resume motion' : 'Pause motion';
      });
      footer.appendChild(motionBtn);
      wrap.appendChild(footer);
    }

    function renderPlay(focusInput, typing) {
      var adv = activeAdv;
      var roomObj = adv.config.rooms[S.room];
      const decision = nextDecision(adv.id,S);
      var unlocked = unlockedDispatches(adv, S);
      var hasNewDispatch = activeTab !== 'dispatch' && unlocked.length > seenDispatchCount;
      if (activeTab === 'dispatch') seenDispatchCount = unlocked.length;

      wrap.replaceChildren();

      // Top bar
      var head = h('div', 'chr-head');
      var titleBox = h('div', 'chr-head-title');
      titleBox.appendChild(h('span', 'chr-eyebrow', adv.place + ' · ' + adv.era));
      titleBox.appendChild(h('h2', null, adv.title));
      titleBox.querySelector('h2').tabIndex = -1;
      head.appendChild(titleBox);

      var stats = h('div', 'chr-stats');
      stats.appendChild(h('span', 'chr-chip', '📍 ' + roomObj.name));
      stats.appendChild(h('span', 'chr-chip', '⏱ Turn ' + S.turns));
      stats.appendChild(h('span', 'chr-chip goal', '★ ' + milestoneDone(adv, S) + '/' + adv.milestones.length + ' milestones'));
      stats.appendChild(sound.button);
      sound.sync();
      head.appendChild(stats);
      wrap.appendChild(head);
      const next = adv.milestones.find(m => !S.flags[m.flag]);
      const finish = {endurance:'Reach Stromness and ring the whistle', pompeii:'Board the rescue galley', apollo13:'Return to Earth', tut:'Finish the survey'};
      const goal = h('div', 'chr-objective');
      goal.appendChild(h('strong', null, S.over ? 'Result' : decision ? 'Decision' : 'Next goal'));
      goal.appendChild(h('span', null, S.over ? S.branch.title || S.end : decision ? 'Choose a response below' : next ? next.label : finish[adv.id]));
      wrap.appendChild(goal);

      // Mobile jump button
      var jumpBtn = h('button', 'chr-jump-btn', 'Actions ↓');
      jumpBtn.type = 'button';
      jumpBtn.addEventListener('click', function () {
        wrap.querySelector('.chr-log').focus();
      });
      if (!S.over) goal.appendChild(jumpBtn);

      // Two-column desk
      var desk = h('div', 'chr-desk');

      // Left stage: Scene / Map / Field Dispatch
      var stage = h('section', 'chr-stage');
      stage.setAttribute('aria-label', 'Scene and historical evidence');

      var tabs = h('div', 'chr-tabs');
      tabs.setAttribute('role', 'tablist');
      [
        ['scene', 'Scene'],
        ['map', 'Map (' + Object.keys(visited).length + '/' + Object.keys(adv.config.rooms).length + ')'],
        ['dispatch', 'Field Dispatch (' + unlocked.length + '/' + adv.dispatches.length + ')']
      ].forEach(function (pair) {
        var tb = h('button', null, pair[1]);
        tb.type = 'button';
        tb.setAttribute('role', 'tab');
        tb.setAttribute('aria-selected', String(activeTab === pair[0]));
        tb.setAttribute('aria-pressed', String(activeTab === pair[0]));
        tb.tabIndex = activeTab === pair[0] ? 0 : -1;
        tb.onkeydown = e => {
          const keys = ['ArrowLeft','ArrowRight','Home','End'];
          if (!keys.includes(e.key)) return;
          e.preventDefault();
          const buttons = Array.from(tabs.children);
          const i = buttons.indexOf(tb);
          buttons[e.key === 'Home' ? 0 : e.key === 'End' ? 2 : (i + (e.key === 'ArrowRight' ? 1 : 2)) % 3].click();
        };
        tb.dataset.chrTab = pair[0];
        if (pair[0] === 'dispatch' && hasNewDispatch) {
          tb.appendChild(h('span', 'chr-badge-dot'));
        }
        tb.addEventListener('click', function () {
          activeTab = pair[0];
          if (activeTab === 'dispatch') seenDispatchCount = unlocked.length;
          draft = inp.value;
          renderPlay();
          wrap.querySelector('[aria-selected="true"]').focus({preventScroll:true});
        });
        tabs.appendChild(tb);
      });
      stage.appendChild(tabs);

      if (activeTab === 'scene') {
        var sceneWrap = h('div', 'chr-scene-wrap');
        const sceneKey = adv.id + '/' + S.room + '/' + requirementsMet(S,roomObj.dark);
        if (lastScene !== sceneKey) sceneWrap.classList.add('chr-arrive');
        lastScene = sceneKey;
        sceneWrap.innerHTML = renderPlayScene(adv, S);
        if (!decision) placeObjects(sceneWrap, roomObj);
        stage.appendChild(sceneWrap);

        var bar = h('div', 'chr-scene-bar');
        bar.appendChild(h('span', null, roomObj.name));
        const guide = h('button','chr-guide');
        guide.type = 'button';
        guide.innerHTML = portrait(adv.id);
        guide.appendChild(h('span',null,'Ask for a hint'));
        guide.onclick = () => inspect(null);
        if (!S.over && !decision) bar.appendChild(guide);
        else bar.appendChild(h('span', null, adv.figure));
        stage.appendChild(bar);

        var mGrid = h('div', 'chr-milestones');
        adv.milestones.forEach(function (m) {
          var done = !!(S.flags && S.flags[m.flag]);
          mGrid.appendChild(h('div', 'chr-mile' + (done ? ' done' : ''), (done ? '✓ ' : '○ ') + m.label));
        });
        const progress = h('details','chr-progress');
        progress.appendChild(h('summary',null,'Mission checklist'));
        progress.appendChild(mGrid);
        stage.appendChild(progress);
      } else if (activeTab === 'map') {
        var mapPanel = h('div', 'chr-map-panel');
        mapPanel.innerHTML = renderGraphMap(adv, S, visited);
        mapPanel.appendChild(h('p', 'chr-map-legend', 'Teal border = your current room · Gold border = destination · Dashed orange line = locked until a historical step is solved.'));
        stage.appendChild(mapPanel);
      } else {
        var dPanel = h('div', 'chr-dispatch-panel');
        if (!unlocked.length) {
          dPanel.appendChild(h('p', 'chr-dispatch-locked', 'Explore rooms and solve historical decisions to unlock primary-source dispatches.'));
        } else {
          unlocked.forEach(function (d) {
            var card = h('article', 'chr-dispatch-card');
            card.appendChild(h('small', null, d.date + ' · Primary Record'));
            card.appendChild(h('h4', null, d.title));
            card.appendChild(h('p', null, d.summary));
            card.appendChild(h('p', null, 'Think like a historian: ' + d.question));
            var srcA = h('a', null, d.source + ' ↗');
            srcA.href = d.sourceUrl;
            srcA.target = '_blank';
            srcA.rel = 'noopener noreferrer';
            card.appendChild(srcA);
            dPanel.appendChild(card);
          });
          if (unlocked.length < adv.dispatches.length) {
            dPanel.appendChild(h('p', 'chr-dispatch-locked', (adv.dispatches.length - unlocked.length) + ' more primary-source dispatch(es) unlock further along the route.'));
          }
        }
        stage.appendChild(dPanel);
      }
      if (!S.over && !decision) stage.appendChild(routes());
      desk.appendChild(stage);

      // Right terminal: Inventory + Story Log + Quick Actions + Parser Input
      var term = h('section', 'chr-terminal');
      term.setAttribute('aria-label', 'Command parser and story log');

      var invRow = h('div', 'chr-inv-row');
      invRow.appendChild(h('span', null, '🎒 Carrying:'));
      if (!S.inv.length) {
        invRow.appendChild(h('span', 'chr-inv-item', 'empty-handed'));
      } else {
        S.inv.forEach(function (itId) {
          invRow.appendChild(itemButton(itId,true));
        });
      }
      term.appendChild(invRow);

      var logBox = h('div', 'chr-log');
      logBox.tabIndex = 0;
      logBox.setAttribute('role', 'region');
      logBox.setAttribute('aria-label', 'Story and command history');
      logEntries.forEach(function (entry) {
        var cls = entry.c ? 'chr-l-' + entry.c : null;
        logBox.appendChild(h('p', cls, entry.t));
      });
      term.appendChild(logBox);

      if (decision) {
        const panel = h('section','chr-decision');
        panel.setAttribute('aria-label','Simulated decision');
        panel.appendChild(h('strong',null,'Simulation · Decision ' + (S.branch.choices.length+1) + ' of 2'));
        panel.appendChild(h('p',null,decision.prompt));
        decision.options.forEach(([label],i) => {
          const button = h('button',null,(i+1) + '. ' + label);
          button.type = 'button';
          button.onclick = () => runCommand(String(i+1));
          if (!S.branch.choices.length) button.appendChild(h('span',null,decision.options[i][1]));
          if (S.branch.choices.length && i === S.branch.event && i !== S.branch.choices[0]) {
            button.appendChild(h('small',null,' +2 turns'));
          }
          panel.appendChild(button);
        });
        term.appendChild(panel);
        logBox.classList.add('chr-brief');
      } else if (!S.over) {
        const quickRow = h('div', 'chr-quick');
        computeQuickCommands().forEach(cmd => {
          const qb = h('button', cmd.startsWith('take ') ? '' : 'chr-q-act', cmd);
          qb.type = 'button';
          qb.onclick = () => runCommand(cmd);
          quickRow.appendChild(qb);
        });
        if (quickRow.children.length) term.appendChild(quickRow);
      }

      var form = h('form', 'chr-form');
      var inpId = 'chr-cmd-' + adv.id + '-' + Math.floor(Math.random() * 1e5);
      var lbl = h('label', null, 'What do you do?');
      lbl.htmlFor = inpId;
      var inp = h('input');
      inp.id = inpId;
      inp.value = draft;
      inp.type = 'text';
      inp.autocomplete = 'off';
      inp.spellcheck = false;
      inp.placeholder = decision ? 'Type 1 or 2' : 'look, take, go north, help…';
      inp.disabled = !!S.over;
      var goBtn = h('button', 'chr-go', 'Enter ⏎');
      goBtn.type = 'submit';
      goBtn.disabled = !!S.over;

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var val = inp.value.trim();
        if (!val) return;
        inp.value = '';
        runCommand(val);
      });
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowUp' && cmdPos > 0) {
          cmdPos--;
          inp.value = cmdHist[cmdPos] || '';
          e.preventDefault();
        } else if (e.key === 'ArrowDown' && cmdPos < cmdHist.length) {
          cmdPos++;
          inp.value = cmdHist[cmdPos] || '';
          e.preventDefault();
        }
      });
      form.appendChild(lbl);
      form.appendChild(inp);
      form.appendChild(goBtn);
      term.appendChild(form);

      var utils = h('div', 'chr-utils');
      [['look', 'Look'], ['inventory', 'Inventory'], ['help', 'Help']].forEach(function (u) {
        var ub = h('button', null, u[1]);
        ub.type = 'button';
        ub.disabled = !!S.over;
        ub.addEventListener('click', function () { runCommand(u[0]); });
        if (!decision) utils.appendChild(ub);
      });
      var restartBtn = h('button', null, '↺ Restart');
      restartBtn.type = 'button';
      restartBtn.addEventListener('click', function () { startAdventure(adv.id); wrap.querySelector('h2').focus(); });
      utils.appendChild(restartBtn);
      term.appendChild(utils);

      desk.appendChild(term);
      wrap.appendChild(desk);

      // Scroll log to bottom
      logBox.scrollTop = logBox.scrollHeight;

      if (S.over === 'win') {
        var deb = h('section', 'chr-debrief');
        deb.setAttribute('aria-label', 'Historical debrief');
        deb.appendChild(h('h3', null, '🏆 Mission Complete in ' + S.turns + ' Turns'));
        deb.appendChild(h('p', null, S.end || adv.config.win.text));
        const arc = dilemmas[adv.id], branch = S.branch;
        if (branch.result) {
          deb.appendChild(h('h4',null,'Simulated ending · ' + branch.title));
          const choices = h('ol','chr-review');
          choices.appendChild(h('li',null,arc.prepare[branch.choices[0]][0]));
          choices.appendChild(h('li',null,arc.events[branch.event] + ' You chose to ' + arc.plans[branch.choices[1]][0].toLowerCase() + '.'));
          deb.appendChild(choices);
          deb.appendChild(h('p',null,branch.result));
          deb.appendChild(h('strong',null,arc.question));
        }
        deb.appendChild(h('h4',null,'Historical record'));
        deb.appendChild(h('p', null, adv.debrief));
        var dActs = h('div', 'chr-debrief-actions');
        var replay = h('button', 'chr-go', 'Play again');
        replay.type = 'button';
        replay.addEventListener('click', function () { startAdventure(adv.id); wrap.querySelector('h2').focus(); });
        dActs.appendChild(replay);
        if (mode === 'shelf') {
          var back = h('button', null, 'Choose another history');
          back.type = 'button';
          back.addEventListener('click', renderShelf);
          dActs.appendChild(back);
        }
        var lessonA = h('a', null, 'Explore ' + adv.lessonTitle + ' →');
        lessonA.href = rootUrl(adv.lessonUrl);
        dActs.appendChild(lessonA);
        deb.appendChild(dActs);
        wrap.appendChild(deb);
      }

      // Footer links
      var foot = h('div', 'chr-footer');
      if (mode === 'shelf') {
        var backBtn = h('button', null, '← All 4 histories');
        backBtn.type = 'button';
        backBtn.addEventListener('click', renderShelf);
        foot.appendChild(backBtn);

        if (typeof onOpenLab === 'function') {
          var labBtn = h('button', null, '✎ Edit JSON in Adventure Lab');
          labBtn.type = 'button';
          labBtn.addEventListener('click', function () { onOpenLab(adv.id); });
          foot.appendChild(labBtn);
        }
      } else {
        var remixA = h('a', null, 'Remix & verify this map in Text Adventure Builder →');
        remixA.href = rootUrl('lessons/computer-science/graphics-and-games/text-adventure-builder.html?adventure=' + adv.id + '#lab');
        foot.appendChild(remixA);
      }
      var lLink = h('a', null, adv.lessonTitle + ' ↗');
      lLink.href = rootUrl(adv.lessonUrl);
      foot.appendChild(lLink);

      if (adv.relatedUrl) {
        var rLink = h('a', null, 'Pair with: ' + adv.relatedTitle + ' ↗');
        rLink.href = rootUrl(adv.relatedUrl);
        foot.appendChild(rLink);
      }

      var mBtn = h('button', 'chr-motion-btn', wrap.classList.contains('still') ? 'Resume motion' : 'Pause motion');
      mBtn.type = 'button';
      mBtn.addEventListener('click', function () {
        wrap.classList.toggle('still');
        mBtn.textContent = wrap.classList.contains('still') ? 'Resume motion' : 'Pause motion';
      });
      foot.appendChild(mBtn);
      wrap.appendChild(foot);

      if (focusInput && S.over) {
        const result = wrap.querySelector('.chr-debrief') || goal;
        result.tabIndex = -1;
        result.focus();
      }
      if (focusInput && decision) {
        const panel = term.querySelector('.chr-decision');
        (typing ? inp : panel.querySelector('button')).focus({preventScroll:true});
        if (panel.scrollIntoView) panel.scrollIntoView({block:'nearest'});
      } else if (focusInput && !S.over) {
        const target = !typing && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 900px), (pointer: coarse)').matches ? logBox : inp;
        target.focus({preventScroll:true});
        if (target === logBox && logBox.getBoundingClientRect().top > window.innerHeight - 96) {
          logBox.scrollIntoView({block:'center'});
        }
      }
    }

    if (initialId && byId(initialId)) {
      startAdventure(initialId);
    } else {
      renderShelf();
    }

    return {
      open: startAdventure,
      shelf: renderShelf,
      state: function () { return S; },
      run: runCommand
    };
  }

  window.HISTORICAL_ADVENTURES = ADVENTURES;
  window.HistoricalAdventures = {
    list: ADVENTURES,
    mount: mount
  };

  // Auto-mount on lesson pages containing [data-adventure="<id>"]
  document.querySelectorAll('[data-adventure]').forEach(function (el) {
    if (!el.dataset.adventure) return;
    mount(el, { mode: 'embed', adventureId: el.dataset.adventure });
  });
})();
