(() => {
  'use strict';
  const root = document.querySelector('#ventures');

  const stories = [
    {
      name:'Millbrook Motors', place:'Michigan', era:'1903–1927', person:'Henry Ford',
      link:'../../engineering/pioneers/henry-ford.html',
      cost:3, market:22, sensitivity:2.0, maxPrice:12, startPrice:7,
      pitch:'Start in a backyard brick shed and grow into a roaring assembly complex.',
      lesson:'Ford’s moving assembly line cut production time. What happened to workers when the line set the pace?',
      hqs:[
        {name:'Backyard Brick Shed', blurb:'Hand tools behind your house on a dirt lane', cost:0, overhead:4, baseCap:5, maxStaff:2, prestige:0},
        {name:'Mack Ave. Wagon Shop', blurb:'Two-bay carriage shop with timber doors', cost:28, overhead:8, baseCap:10, maxStaff:4, prestige:3},
        {name:'Highland Park Plant', blurb:'Daylight brick factory & moving assembly line', cost:55, overhead:13, baseCap:16, maxStaff:6, prestige:6},
        {name:'River Rouge Complex', blurb:'Industrial campus with twin smokestacks', cost:95, overhead:18, baseCap:24, maxStaff:8, prestige:10}
      ],
      roles:[
        {name:'Shop Mechanic', cost:10, wage:1, cap:3, buyers:0, costDelta:0, color:'#327ba2'},
        {name:'Dealer & Showman', cost:12, wage:1, cap:0, buyers:3, costDelta:0, color:'#d99b26'},
        {name:'Line Foreman', cost:15, wage:2, cap:2, buyers:0, costDelta:-0.5, color:'#c85a53'}
      ],
      rounds:[
        [1903,'The backyard shed','You built one car behind the house, and a neighbor wants a second. Investors want proof you can build for real.', 'Test every bolt by hand', 'Build a wooden frame jig', 'A local doctor orders a reliable runabout.', 'Rain turns the dirt lane to mud.'],
        [1908,'The country car','Farmers need repairs miles from town. A dealer wants a cheaper model by spring.', 'Supply spare parts', 'Standardize every bolt', 'A muddy county fair brings farmers to your booth.', 'A rail delay keeps dealers away.'],
        [1913,'A moving line','The chassis now travels past each crew. Workers say the pace leaves little time to check fittings.', 'Rotate and train crews', 'Add a second conveyor', 'A road club orders a fleet.', 'A steel shortage slows deliveries.'],
        [1914,'Five-dollar payroll','Skilled mechanics keep leaving. Who gets the next share of your budget?', 'Raise daily wages', 'Buy faster presses', 'A rival closes for repairs.', 'A rival offers free servicing.'],
        [1927,'A change of gears','Drivers want comfort. Dealers still have orders for the old model.', 'Redesign the cabin', 'Finish the old run', 'New roads open upstate.', 'Buyers wait for next year’s model.']
      ]
    },
    {
      name:'Relay Computer Co.', place:'California', era:'1976–2001', person:'Steve Jobs',
      link:'../pioneers/steve-jobs.html',
      cost:4, market:19, sensitivity:1.4, maxPrice:14, startPrice:9,
      pitch:'Begin at a California garage workbench and scale to an iconic tech campus.',
      lesson:'Early personal computers reached hobbyists first. How did interfaces and industrial design change who could use them?',
      hqs:[
        {name:'Los Altos Garage', blurb:'Soldering bench in a California home garage', cost:0, overhead:4, baseCap:5, maxStaff:2, prestige:0},
        {name:'Cupertino Strip-Mall Office', blurb:'First rented office suite & assembly tables', cost:28, overhead:8, baseCap:10, maxStaff:4, prestige:3},
        {name:'Silicon Valley Design Lab', blurb:'Skylit industrial design studio & QA line', cost:55, overhead:13, baseCap:16, maxStaff:6, prestige:6},
        {name:'Infinite Tech Campus', blurb:'Solar-roofed glass campus & flagship showroom', cost:95, overhead:18, baseCap:24, maxStaff:8, prestige:10}
      ],
      roles:[
        {name:'Circuit Builder', cost:10, wage:1, cap:3, buyers:0, costDelta:0, color:'#327ba2'},
        {name:'UX & Demo Guide', cost:12, wage:1, cap:0, buyers:3, costDelta:0, color:'#d99b26'},
        {name:'Supply Engineer', cost:15, wage:2, cap:2, buyers:0, costDelta:-0.5, color:'#c85a53'}
      ],
      rounds:[
        [1976,'The California garage','Your bare circuit board works on a wooden garage bench. A local shop wants fifty, but few buyers own a soldering iron.', 'Assemble and test boards', 'Pre-wire power kits', 'A hobby club newsletter prints your garage address.', 'Memory chips arrive late from the supplier.'],
        [1977,'Out of the garage','Orders are spilling into the driveway. A plastic case and keyboard could turn hobbyists into families.', 'Polish the retail case', 'Rent assembly tables', 'A computer faire crowd packs your booth.', 'Early power supplies run hot.'],
        [1984,'Point and click','A mouse and picture menus make the new machine easier to learn. Demos take staff time.', 'Run hands-on demos', 'Expand dealer shipments', 'Teachers visit the showroom.', 'Buyers stick with familiar software.'],
        [1998,'The comeback','Three nearly identical desktops confuse shoppers. A retailer offers more shelf space.', 'Simplify the lineup', 'Stock every store', 'A design magazine features your case.', 'A price war breaks out.'],
        [2001,'Music in motion','Your pocket player holds hundreds of tracks. Finding one on a tiny screen takes too long.', 'Test a new dial', 'Reserve more drives', 'College radio covers the launch.', 'A new disc player undercuts you.']
      ]
    },
    {
      name:'Firefly Pictures', place:'Hollywood', era:'1923–1955', person:'Walt Disney',
      link:'../../2d-design/pioneers/walt-disney.html',
      cost:2, market:24, sensitivity:2.2, maxPrice:11, startPrice:6,
      pitch:'Start with a borrowed garage camera and grow into a studio and storybook park.',
      lesson:'Animation studios expanded from shorts into features and parks. How does owning a story affect what a studio can build next?',
      hqs:[
        {name:'Hollywood Back-Room', blurb:'Borrowed garage camera & two rented desks', cost:0, overhead:4, baseCap:5, maxStaff:2, prestige:0},
        {name:'Hyperion Ave. Studio', blurb:'Two-story Spanish stucco cartoon studio', cost:28, overhead:8, baseCap:10, maxStaff:4, prestige:3},
        {name:'Burbank Soundstage Lot', blurb:'Soundstage, ink wing & multiplane tower', cost:55, overhead:13, baseCap:16, maxStaff:6, prestige:6},
        {name:'Lantern Park & Empire', blurb:'Full film lot plus a glowing storybook park', cost:95, overhead:18, baseCap:24, maxStaff:8, prestige:10}
      ],
      roles:[
        {name:'Inker & Animator', cost:10, wage:1, cap:3, buyers:0, costDelta:0, color:'#327ba2'},
        {name:'Story & Publicity', cost:12, wage:1, cap:0, buyers:3, costDelta:0, color:'#d99b26'},
        {name:'Camera Technician', cost:15, wage:2, cap:2, buyers:0, costDelta:-0.5, color:'#c85a53'}
      ],
      rounds:[
        [1923,'Garage camera & two desks','With almost no cash, you set up a camera in a Hollywood back-room. A theater wants a weekly cartoon reel.', 'Polish the pilot reel', 'Reuse painted sets', 'A matinee crowd cheers your opening short.', 'A projector breaks downtown.'],
        [1928,'Sound & a new star','Your distributor owns the old cast. A synchronized-sound short with a brand-new star could reset everything.', 'Create your own cast', 'License a ready series', 'Sound equipment reaches more theaters.', 'Small theaters postpone sound upgrades.'],
        [1937,'The feature gamble','Can a lantern maker’s quest hold an audience for an hour? The studio has staked its future on opening night.', 'Screen a rough cut', 'Hire another ink crew', 'Reviewers praise the musical score.', 'A snowstorm empties theaters.'],
        [1940,'Multiplane magic','Flat backgrounds look stiff. Engineers propose a tall multiplane camera tower to give painted scenes real depth.', 'Test layered glass depth', 'Streamline cel painting', 'Critics rave about the lifelike world.', 'Overseas bookings drop sharply.'],
        [1955,'Beyond the screen','Families can walk through the lantern village. Long lines wind past the entrance.', 'Add shade and rest areas', 'Build a second tram', 'A holiday fills the hotels.', 'Rain closes the parade route.']
      ]
    }
  ];

  let index, story, cash, trust, hq, staff, bonusCap, history, choice, price, seenNews, flash;
  let design, research, tint, page, accepted = false;
  let zoom = 1, x = 0, y = 0, drag, timer, minutes = 480, speed = 1, panel = 0, beat = 0;

  const get = selector => root.querySelector(selector);
  const currentHq = () => story.hqs[hq];
  const headcount = () => 1 + staff.length;
  const wages = () => staff.reduce((s, r) => s + story.roles[r].wage, 0);
  const fixedCost = (withOffer = accepted) => currentHq().overhead + wages() + (withOffer ? 5 : 0);
  const staffCap = () => staff.reduce((s, r) => s + story.roles[r].cap, 0);
  const staffBuyers = () => staff.reduce((s, r) => s + story.roles[r].buyers, 0);
  const staffCostDelta = () => staff.reduce((s, r) => s + story.roles[r].costDelta, 0);
  const totalCapacity = () => currentHq().baseCap + staffCap() + bonusCap;
  const eraBonus = () => history.length * 3;
  const fee = () => accepted ? 5 : 0;

  // Render the company parcel driven by HQ tier (0..3) and team headcount (1..8).
  function district(i, preview = false) {
    const s = stories[i];
    const hqTier = preview ? 0 : hq;
    const totalWorkers = preview ? 1 : headcount();
    const workerRoles = preview ? [] : staff;
    const visitors = preview ? 1 : trust;
    const [sky, haze, far, grass, wall, shade, roof, trim] = [
      ['#bd6260','#ffd18c','#93504b','#889259','#d27748','#853f35','#504550','#ffe3a4'],
      ['#42869d','#ffe7af','#577d89','#74a672','#ffedc7','#ab9782','#30616c','#8affdf'],
      ['#30295c','#ed89a0','#57376c','#447c6e','#faad74','#9d4857','#704478','#ffe578']
    ][i];
    const hqLabel = s.hqs[hqTier].name;
    const repeat = (n, f) => Array.from({length:n}, (_, j) => f(j)).join('');
    const point = (px, py, pz = 0) => [200 + px - py, 49 + (px + py) / 2 - pz];
    const at = (px, py, pz, body) => `<g transform="translate(${point(px, py, pz)})">${body}</g>`;
    const path = (d, c) => `<path d="${d}" fill="${c}"/>`;
    const rect = (rx, ry, rw, rh, c) => `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="${c}"/>`;
    const dot = (cx, cy, r, c) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>`;
    const box = (bx, by, bz, bw, bd, bh, top, left, right) => at(bx, by, bz,
      path(`M${-bd} ${bd/2}l${bw} ${bw/2}v${-bh}l${-bw} ${-bw/2}Z`, left) +
      path(`M${bw} ${bw/2}l${-bd} ${bd/2}v${-bh}l${bd} ${-bd/2}Z`, right) +
      path(`M0 ${-bh}l${bw} ${bw/2}l${-bd} ${bd/2}l${-bw} ${-bw/2}Z`, top));
    const ink = '#202b3c';
    const result = !preview && flash === 'hq';
    const animHq = art => result ? `<g class="v-build">${art}</g>` : art;

    const tree = (tx, ty) => at(tx, ty, 0,
      rect(-2, -15, 4, 15, '#684135') + dot(0, -18, 10, '#204f4c') +
      dot(-3, -21, 8, '#428169') + dot(-5, -24, 5, '#9eb966'));
    const palm = (tx, ty) => at(tx, ty, 0,
      path('M-2 0 Q2 -15 0 -30 L3 -30 Q5 -15 1 0Z', '#7c533b') +
      path('M1 -29 Q-13 -35 -16 -24 Q-7 -27 1 -27Z', '#2d6b56') +
      path('M1 -29 Q14 -36 17 -25 Q8 -28 1 -27Z', '#3b8566') +
      path('M1 -30 Q-6 -41 2 -43 Q7 -37 1 -29Z', '#57a479') +
      path('M0 -28 Q-10 -22 -11 -16 Q-4 -22 1 -27Z', '#255c4a'));
    const orangeTree = (tx, ty) => at(tx, ty, 0,
      rect(-2, -13, 4, 13, '#684135') + dot(0, -18, 11, '#2c6e49') +
      dot(-4, -20, 7, '#4c956c') + dot(-5, -18, 2, '#f97316') +
      dot(4, -15, 2, '#f97316') + dot(1, -23, 1.8, '#fb923c'));

    const car = box(0, 0, 0, 28, 13, 7, trim, wall, shade) +
      box(6, 1, 7, 14, 11, 7, roof, ink, ink) +
      [5, 22].map(cx => at(cx, 13, 0, dot(0, 0, 4, ink) + dot(0, 0, 1.6, trim))).join('');

    const building = (bx, by, bw, bd, bh, opts = {}) => {
      let b = box(bx + 5, by, 0, bw + 5, bd, 1, '#243c4344', grass, grass) +
        box(bx, by, 0, bw, bd, bh, opts.roof || roof, opts.wall || wall, opts.shade || shade);
      for (let k = 4; k < bw - 7; k += 11) {
        for (let z = 6; z < bh - 6; z += 14) {
          b += at(bx + k, by + bd, z, `<g transform="skewY(26.565)">${rect(0, -8, 8, 9, ink) + rect(1, -7, 6, 6, trim) + rect(3, -7, 1, 6, shade)}</g>`);
        }
      }
      for (let k = 4; k < bd - 6; k += 10) {
        b += at(bx + bw, by + k, bh - 5, `<g transform="skewY(-26.565)">${rect(-7, 0, 7, 9, ink) + rect(-6, 1, 5, 6, trim)}</g>`);
      }
      b += box(bx - 2, by - 2, bh, bw + 4, bd + 4, 3, opts.roof || roof, ink, ink);
      if (opts.chimney) {
        b += box(bx + 7, by + 7, bh + 3, 8, 8, 25, ink, wall, shade) +
          at(bx + 11, by + 11, bh + 28, repeat(3, j => `<g class="v-smoke" style="animation-delay:-${j}s">${dot(0, 0, 6, '#fff1cf')}</g>`));
      } else if (opts.solar) {
        b += repeat(3, j => box(bx + 4 + j * 10, by + 4, bh + 3, 8, 14, 2, '#62b6be', ink, ink));
      } else if (opts.skylight) {
        b += box(bx + 5, by + 5, bh + 3, 20, 8, 4, shade, wall, ink);
      }
      return b;
    };

    const wheel = at(104, 48, 42,
      path('M-23 42L0 -5 23 42H16L0 9 -16 42Z', ink) +
      '<g class="v-spin"><circle r="36" stroke="#ffdb84" stroke-width="3" fill="none"/>' +
      repeat(12, j => `<g transform="rotate(${j * 30})"><path d="M0 0V36" stroke="#ffda90"/>${dot(0, 36, 5, j % 2 ? trim : '#ff7567')}</g>`) +
      dot(0, 0, 7, trim) + '</g>');

    // Horizon skyline scales gently from rural foothills (Tier 0) to city skyline (Tier 3).
    const backdrop = hqTier === 0
      ? path('M0 105 Q65 72 135 92 T270 84 T400 94 L400 112 L0 112Z', far) +
        path('M0 110 Q95 88 210 102 T400 98 L400 115 L0 115Z', grass)
      : hqTier === 1
      ? path('M0 105 Q80 82 170 98 T400 92 L400 112 L0 112Z', far) +
        repeat(10, j => rect(j * 42 + 6, 72 + (j * 17) % 18, 22, 34, far) + rect(j * 42 + 10, 77 + (j * 17) % 18, 6, 3, haze))
      : hqTier === 2
      ? repeat(18, j => rect(j * 23, 52 + (j * 29) % 34, 19, 58, far) + rect(j * 23 + 3, 58 + (j * 29) % 34, 7, 3, haze))
      : repeat(27, j => rect(j * 16, 38 + (j * 31) % 39, 17, 65, far) + rect(j * 16 + 3, 45 + (j * 31) % 39, 8, 3, haze));

    // Street / driveway / highway scales with HQ tier.
    const ground = hqTier === 0
      ? rect(0, 88, 400, 132, grass) +
        box(-100, 136, 0, 460, 26, 1, i === 1 ? '#646e78' : '#7b634b', ink, ink) + // quiet lane
        box(-4, -4, 0, 142, 134, 2, grass, '#597a54', '#466142') + // yard grass
        (i === 1
          ? box(14, 92, 2, 38, 44, 0.5, '#cbd5e1', '#94a3b8', '#64748b') // California concrete driveway
          : i === 0
          ? box(18, 86, 2, 30, 50, 0.5, '#a48a6c', '#856e53', '#6b5741') // dirt driveway
          : box(14, 82, 2, 34, 54, 0.5, '#c6b08e', '#9c8669', '#7d6951')) // sandy Hollywood path
      : hqTier === 1
      ? rect(0, 88, 400, 132, grass) +
        box(-100, 134, 0, 460, 32, 1, '#4a5260', ink, ink) +
        box(-4, -4, 0, 142, 134, 3, '#b8a88a', '#85705a', '#685748')
      : rect(0, 88, 400, 132, grass) +
        box(-100, 134, 0, 460, 38, 1, '#414655', ink, ink) +
        repeat(18, j => box(-92 + j * 26, 152, 1, 13, 2, 0, '#fedc98', ink, ink)) +
        box(-4, -4, 0, 142, 134, 4, '#cbb590', '#95755e', '#735b50');

    // Architecture per scenario & HQ tier (0 = Garage/Shed/Back-Room -> 3 = Empire).
    let architecture = '';
    if (i === 1) {
      // Steve Jobs · California
      if (hqTier === 0) {
        // Los Altos ranch house + open California garage with workbench & boxes
        architecture =
          palm(-14, 40) + palm(144, 15) + orangeTree(146, 56) + tree(-10, 96) +
          box(8, 16, 2, 74, 42, 20, '#9c6644', '#f4e8d1', '#c7b89e') + // main ranch house
          at(24, 58, 9, `<g transform="skewY(26.565)">${rect(0, -10, 16, 10, '#2e4a5b') + rect(1, -9, 14, 8, '#fde68a') + rect(7, -9, 2, 8, '#2e4a5b')}</g>`) +
          box(18, 22, 22, 9, 9, 10, '#a0522d', '#8c3f23', '#6b2f1a') + // house chimney
          animHq(
            box(10, 56, 2, 46, 36, 22, '#7c553b', '#e9dec8', '#b8ab96') + // attached single-car garage
            at(16, 92, 2, `<g transform="skewY(26.565)">${
              rect(0, -17, 34, 17, '#131d2a') +
              rect(0, -17, 34, 4, '#e2e8f0') +
              rect(0, -14, 34, 1, '#94a3b8') +
              dot(17, -11, 2.5, '#fef08a') +
              rect(4, -6, 26, 6, '#9c6644') +
              rect(8, -8, 12, 2, '#22c55e')
            }</g>`) +
            box(58, 74, 2, 9, 9, 7, '#d4a373', '#bc8a5f', '#9c6644') + // cardboard parts boxes
            box(60, 75, 9, 7, 7, 5, '#e6ccb2', '#ddb892', '#b08968')
          ) +
          tree(98, 28);
      } else if (hqTier === 1) {
        architecture =
          palm(-14, 36) + palm(144, 20) + orangeTree(146, 62) +
          animHq(
            box(8, 32, 0, 70, 42, 25, '#475569', '#f1f5f9', '#cbd5e1') +
            box(6, 30, 25, 74, 46, 3, '#334155', ink, ink) +
            at(16, 74, 6, `<g transform="skewY(26.565)">${rect(0, -12, 46, 13, '#1e3a4c') + rect(2, -11, 42, 11, '#8affdf') + rect(20, -11, 2, 11, '#1e3a4c')}</g>`) +
            box(18, 71, 26, 38, 4, 6, '#0f172a', '#2563eb', '#1d4ed8') // strip-mall sign bar
          ) +
          tree(104, 35);
      } else if (hqTier === 2) {
        architecture =
          palm(-14, 35) + palm(146, 20) + orangeTree(148, 68) +
          animHq(building(10, 8, 56, 30, 34, {solar:true})) +
          building(6, 40, 62, 40, 34, {skylight:true}) +
          tree(108, 42);
      } else {
        architecture =
          palm(-14, 35) + palm(146, 20) + orangeTree(148, 68) +
          building(12, 3, 48, 27, 32, {solar:true}) +
          building(65, 3, 48, 26, 46, {solar:true}) +
          building(6, 35, 63, 43, 36, {solar:true}) +
          animHq(building(82, 35, 43, 38, 34, {solar:true}));
      }
    } else if (i === 0) {
      // Henry Ford · Michigan
      if (hqTier === 0) {
        architecture =
          repeat(3, j => tree(-12, 32 + j * 30)) + tree(144, 24) + tree(146, 62) +
          box(12, 10, 2, 56, 32, 24, '#5c4d42', '#e2d9c8', '#b8ae9e') + // Detroit clapboard house
          animHq(
            box(16, 52, 2, 42, 34, 22, '#45322e', '#b94a39', '#7f2f24') + // backyard brick shed
            at(22, 86, 2, `<g transform="skewY(26.565)">${
              rect(0, -16, 26, 16, '#1a110e') +
              dot(13, -11, 2.2, '#fde68a') +
              rect(0, -16, 2, 16, '#5c4033') +
              rect(24, -16, 2, 16, '#5c4033')
            }</g>`) +
            box(60, 68, 2, 10, 10, 7, '#a16207', '#713f12', '#422006') + // spare parts crate
            at(20, 96, 2, car) // prototype quadricycle/Model A in yard
          ) +
          tree(100, 26);
      } else if (hqTier === 1) {
        architecture =
          repeat(3, j => tree(-12, 32 + j * 30)) + tree(145, 22) +
          animHq(
            building(8, 34, 60, 42, 28, {skylight:true}) +
            box(22, 72, 0, 26, 6, 17, '#3f2e26', '#291d18', '#1f1511')
          ) +
          tree(104, 34);
      } else if (hqTier === 2) {
        architecture =
          repeat(4, j => tree(-12, 36 + j * 27)) + repeat(3, j => tree(149, j * 25)) +
          animHq(building(12, 3, 48, 27, 32, {chimney:true})) +
          building(6, 35, 63, 43, 36, {chimney:true}) +
          tree(108, 45);
      } else {
        architecture =
          repeat(4, j => tree(-12, 36 + j * 27)) + repeat(3, j => tree(149, j * 25)) +
          building(12, 3, 48, 27, 32, {chimney:true}) +
          building(65, 3, 48, 26, 46, {chimney:true}) +
          building(6, 35, 63, 43, 36, {chimney:true}) +
          animHq(building(82, 35, 43, 38, 34, {chimney:true}));
      }
    } else {
      // Walt Disney · Hollywood
      if (hqTier === 0) {
        architecture =
          palm(-14, 38) + palm(144, 18) + tree(-10, 94) +
          box(14, 14, 2, 50, 28, 18, '#8d5b4c', '#f3dfc1', '#cbb18e') + // Hollywood bungalow
          animHq(
            box(10, 48, 2, 46, 34, 22, '#704478', '#faad74', '#9d4857') + // back-room garage studio
            at(16, 82, 2, `<g transform="skewY(26.565)">${
              rect(0, -16, 28, 16, '#141923') +
              dot(14, -11, 2.5, '#fef08a') +
              rect(5, -6, 18, 6, '#9c6644')
            }</g>`) +
            box(18, 78, 23, 30, 4, 5, '#ffe578', '#832f28', '#5e1d18') + // hand-painted studio sign
            at(64, 72, 2, rect(-1, -12, 2, 12, ink) + rect(-5, -18, 10, 7, '#334155') + dot(-2, -19, 3, ink) + dot(3, -19, 3, ink)) // movie camera on tripod
          ) +
          tree(100, 26);
      } else if (hqTier === 1) {
        architecture =
          palm(-14, 38) + palm(144, 22) + tree(104, 34) +
          animHq(building(8, 34, 62, 42, 30, {skylight:true}));
      } else if (hqTier === 2) {
        architecture =
          palm(-14, 36) + palm(146, 20) +
          animHq(building(12, 3, 52, 28, 34, {skylight:true})) +
          building(6, 35, 63, 43, 36, {skylight:true}) +
          box(84, 24, 0, 10, 10, 42, '#475569', '#334155', '#1e293b'); // multiplane camera tower
      } else {
        architecture =
          palm(-14, 36) + palm(146, 20) +
          building(12, 3, 48, 27, 32, {skylight:true}) +
          building(65, 3, 48, 26, 46, {skylight:true}) +
          building(6, 35, 63, 43, 36, {skylight:true}) +
          animHq(wheel);
      }
    }

    const person = (coat, j, worker = false) =>
      rect(-3, -5, 2, 5, ink) + rect(1, -5, 2, 5, ink) +
      rect(-4, -12, 8, 8, coat) + dot(0, -15, 4, j % 2 ? '#ad6949' : '#ffca92') +
      rect(-4, -19, 9, 3, worker && hqTier >= 2 && i === 0 ? '#ffbd32' : ink) +
      (worker ? `<g class="v-arm" style="animation-delay:-${j * 0.3}s">${rect(-8, -10, 6, 3, coat)}</g>` : '');

    const goods = [
      rect(-6, -4, 12, 5, wall) + dot(-4, 1, 2, ink) + dot(4, 1, 2, ink),
      rect(-5, -7, 10, 8, wall) + rect(-4, -6, 8, 5, ink) + rect(-3, -5, 5, 2, trim),
      dot(0, -4, 5, ink) + dot(0, -4, 3, trim) + dot(0, -4, 1, ink)
    ][i];

    // Production workspace & workers (1 solo founder in Tier 0 -> up to 8 staff across Tier 3).
    const founderColor = i === 1 ? '#1e293b' : i === 0 ? '#78350f' : '#4338ca';
    const allCoats = [founderColor, ...workerRoles.map(r => s.roles[r].color)];
    const renderWorker = (wx, wy, wz, coat, j) => {
      const anim = !preview && flash === 'staff' && j === totalWorkers - 1;
      const body = person(coat, j, true);
      return at(wx, wy, wz, anim ? `<g class="v-build">${body}</g>` : body);
    };

    let productionZone = '';
    if (hqTier === 0) {
      // Humble workbench / table with solo founder (+ optional 1st helper)
      productionZone =
        box(70, 98, 2, 34, 10, 6, '#b47b48', '#7c512c', '#5e3b1f') +
        allCoats.slice(0, 2).map((coat, j) => renderWorker(76 + j * 18, 95, 3, coat, j)).join('') +
        at(78, 103, 9, `<g data-goods="0">${goods}</g>`);
    } else if (hqTier === 1) {
      // Office / workshop assembly tables for up to 4 workers
      productionZone =
        box(66, 99, 4, 56, 9, 5, '#cbd5e1', shade, roof) +
        allCoats.slice(0, 4).map((coat, j) => renderWorker(71 + j * 13, 96, 5, coat, j)).join('') +
        repeat(2, j => at(76 + j * 22, 104, 10, `<g data-goods="${j}">${goods}</g>`));
    } else {
      // Full factory / design lab / studio line for up to 8 workers
      const extraStations = hqTier === 2 ? 1 : 2;
      productionZone =
        repeat(extraStations, j =>
          box(77 + j * 13, 83, 4, 10, 16, 10, roof, shade, ink) +
          box(78 + j * 13, 85, 14, 8, 8, 4, trim, wall, shade)) +
        box(65, 101, 4, 65, 8, 4, ink, shade, roof) +
        repeat(13, j => box(66 + j * 5, 101, 8, 1, 8, 1, '#b1c4bf', ink, ink)) +
        allCoats.slice(0, 5).map((coat, j) => renderWorker(68 + j * 13, 98, 5, coat, j)).join('') +
        allCoats.slice(5, 8).map((coat, j) => renderWorker(74 + j * 17, 79, 5, coat, j + 5)).join('') +
        repeat(3, j => at(70 + j * 21, 105, 10, `<g data-goods="${j}">${goods}</g>`));
    }

    // Completed inventory display & customer counters
    const finishedRow = hqTier >= 2
      ? (i === 0
          ? at(17, 92, 5, car)
          : i === 1
          ? repeat(3, j => box(10 + j * 17, 90, 4, 14, 11, 8, wall, shade, ink) + box(12 + j * 17, 91, 12, 10, 6, 9, wall, ink, shade) + at(14 + j * 17, 97, 15, rect(0, -4, 5, 4, trim)))
          : repeat(6, j => box(7 + j * 9, 78, 18, 9, 13, 4, j % 2 ? trim : '#ff6262', j % 2 ? trim : shade, ink)))
      : '';

    const counter = repeat(visitors - 1, j =>
      box(9 + j * 13, 107, 4, 11, 9, 9, trim, wall, shade) +
      at(14 + j * 13, 110, 15, dot(0, -2, 3, trim)));

    const queue = repeat(preview ? 3 : 10, j =>
      at(120 - j * 12, 124, 4, `<g data-buyer="${j}" class="v-customer" style="animation-delay:-${j * 0.24}s">${person([trim, '#bc4743', '#45578b', '#218376'][j % 4], j)}</g>`));

    const traffic = hqTier >= 2 ? at(9, 145, 3, '<g class="v-drive">' + car + '</g>') : '';

    return `<div class="v-scene"><svg viewBox="0 0 400 220" role="img" aria-label="${hqLabel}, ${totalWorkers} ${totalWorkers === 1 ? 'person working' : 'people working'} and ${visitors - 1} customer counters">
      <defs><linearGradient id="dawn${i}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/></linearGradient></defs>
      ${rect(0, 0, 400, 110, 'url(#dawn' + i + ')') + dot(310, 41, 24, trim)}
      <g class="v-cloud">${repeat(7, j => rect(j * 67 - 30, 10 + j * 17 % 37, 35 + j * 3, 3, '#fff6d54a'))}</g>
      ${backdrop}
      ${ground}
      ${architecture}
      ${finishedRow}
      ${counter + productionZone + queue}
      ${traffic}
      </svg><span>${preview ? 'Start: ' + hqLabel : hqLabel} · ${preview ? s.rounds[0][0] : totalWorkers + '/' + s.hqs[hqTier].maxStaff + ' team · HQ ' + (hqTier + 1) + '/4'}</span></div>`;
  }

  function pizzeriaScene() {
    const repeat = (n, f) => Array.from({length:n}, (_, j) => f(j)).join('');
    const point = (px, py, pz = 0) => [200 + px - py, 49 + (px + py) / 2 - pz];
    const at = (px, py, pz, body) => `<g transform="translate(${point(px, py, pz)})">${body}</g>`;
    const path = (d, c) => `<path d="${d}" fill="${c}"/>`;
    const rect = (rx, ry, rw, rh, c) => `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="${c}"/>`;
    const dot = (cx, cy, r, c) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>`;
    const box = (bx, by, bz, bw, bd, bh, top, left, right) => at(bx, by, bz,
      path(`M${-bd} ${bd/2}l${bw} ${bw/2}v${-bh}l${-bw} ${-bw/2}Z`, left) +
      path(`M${bw} ${bw/2}l${-bd} ${bd/2}v${-bh}l${bd} ${-bd/2}Z`, right) +
      path(`M0 ${-bh}l${bw} ${bw/2}l${-bd} ${bd/2}l${-bw} ${-bw/2}Z`, top));
    const ink = '#202b3c';
    const sky = '#8d3b3c', haze = '#ffcf86', far = '#69343a', grass = '#627d58';
    const brickL = '#b74238', brickR = '#822b25', roof = '#42363d', trim = '#ffe4a3';
    const person = (coat, j) =>
      rect(-3, -5, 2, 5, ink) + rect(1, -5, 2, 5, ink) +
      rect(-4, -12, 8, 8, coat) + dot(0, -15, 4, j % 2 ? '#ad6949' : '#ffca92') +
      rect(-4, -19, 9, 3, ink);
    const tree = (tx, ty) => at(tx, ty, 0,
      rect(-2, -15, 4, 15, '#684135') + dot(0, -18, 10, '#204f4c') +
      dot(-3, -21, 8, '#428169') + dot(-5, -24, 5, '#9eb966'));

    const backdrop = path('M0 105 Q65 78 135 92 T270 84 T400 94 L400 112 L0 112Z', far) +
      repeat(9, j => rect(j * 46 + 8, 72 + (j * 17) % 18, 24, 34, far) + rect(j * 46 + 12, 77 + (j * 17) % 18, 7, 3, haze));
    const ground = rect(0, 88, 400, 132, grass) +
      box(-100, 134, 0, 460, 30, 1, '#414655', ink, ink) +
      repeat(14, j => box(-92 + j * 30, 148, 1, 13, 2, 0, '#fedc98', ink, ink)) +
      box(-4, -4, 0, 142, 134, 3, '#c8b698', '#957a5e', '#735e4a');
    const shop =
      tree(-12, 34) + tree(144, 24) + tree(108, 32) +
      box(14, 22, 2, 68, 52, 34, roof, brickL, brickR) +
      box(12, 20, 36, 72, 56, 4, roof, ink, ink) +
      // glowing shop window
      at(22, 74, 8, `<g transform="skewY(26.565)">${rect(0, -16, 42, 16, ink) + rect(2, -14, 38, 12, '#fde68a') + rect(19, -14, 2, 12, ink)}</g>`) +
      // red and white striped awning
      repeat(6, j => box(18 + j * 9, 74, 24, 9, 12, 5, j % 2 ? '#fff4e6' : '#dc2626', j % 2 ? '#e5d4be' : '#b91c1c', '#7f1d1d')) +
      // rooftop pizza sign
      box(28, 36, 40, 32, 6, 12, '#fff5e1', '#f43636', '#991b1b') +
      at(44, 42, 48, dot(0, 0, 5, '#fbbf24') + dot(-2, -1, 1.3, '#dc2626') + dot(2, 1, 1.3, '#dc2626') + dot(1, -2, 1.2, '#dc2626')) +
      // brick oven chimney with animated smoke
      box(66, 26, 40, 10, 10, 18, ink, brickL, brickR) +
      at(71, 31, 58, repeat(3, j => `<g class="v-smoke" style="animation-delay:-${j}s">${dot(0, 0, 6, '#fff1cf')}</g>`)) +
      // outdoor delivery crates
      box(90, 62, 3, 12, 12, 9, '#f3c677', '#c28b43', '#8a5a2b') +
      box(92, 63, 12, 10, 10, 7, '#fde68a', '#d97706', '#92400e');
    const customers = repeat(4, j =>
      at(96 - j * 15, 118, 4, `<g class="v-customer" style="animation-delay:-${j * 0.28}s">${person([trim, '#dc2626', '#2563eb', '#16a34a'][j % 4], j)}</g>`));

    return `<div class="v-scene"><svg viewBox="0 0 400 220" role="img" aria-label="Corner brick pizzeria with striped awning, smoking oven chimney, delivery crates, and waiting customers">
      <defs><linearGradient id="dawnPizza" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/></linearGradient></defs>
      ${rect(0, 0, 400, 110, 'url(#dawnPizza)') + dot(310, 41, 24, trim)}
      <g class="v-cloud">${repeat(7, j => rect(j * 67 - 30, 10 + j * 17 % 37, 35 + j * 3, 3, '#fff6d54a'))}</g>
      ${backdrop + ground + shop + customers}
      </svg><span>Start: Corner Pizza Counter · Student Venture</span></div>`;
  }

  function show(content, focus = true) {
    clearInterval(timer);
    drag = null;
    root.innerHTML = content;
    const footer = root.querySelector('footer');
    if (footer && !get('.v-map') && !get('.v-embed-frame')) footer.insertAdjacentHTML('beforeend', '<button data-motion>' + (root.classList.contains('still') ? 'Resume motion' : 'Pause motion') + '</button>');
    const heading = root.querySelector('h2');
    heading.tabIndex = -1;
    if (focus) heading.focus({preventScroll:true});
  }

  function menu(focus) {
    show(`<header><small>Management tycoons · Entrepreneurship</small>
      <h2>Choose an entrepreneurship tycoon</h2>
      <p>Play three historical founder campaigns (start with 25 credits and scale to 200) or run Matthew’s Pizzeria in real time with orders, inventory, rent, and wages.</p></header>
      <div class="shelf">${stories.map((s, i) => `<article>${district(i, true)}
      <div class="copy"><small>${s.place} · ${s.era}</small><h3>${s.name}</h3>
      <p>${s.pitch}</p><p>Inspired by <a href="${s.link}">${s.person}</a></p>
      <button class="go" data-start="${i}">Start in ${s.hqs[0].name} →</button></div></article>`).join('')}
      <article>${pizzeriaScene()}
      <div class="copy"><small>Student Venture · Local Shop</small><h3>Matthew’s Pizzeria</h3>
      <p>Manage a neighborhood pizza kitchen: balance ingredient deliveries, bake timing, daily rent, staff wages, and rush events.</p>
      <p>Built by <a href="../../../apps/matthew/index.html">Matthew (Microschool)</a></p>
      <button class="go" data-student-game="matthew">Open Matthew’s Pizzeria →</button></div></article></div>
      <footer><a href="#starter-workshop">Play &amp; edit Lemonade Stand</a> · <a href="#lemonade-engine-app">Open Tycoon Studio</a></footer>`, focus);
  }

  function openStudentGame(slug) {
    if (slug !== 'matthew') return;
    show(`<div class="v-head"><small>Student Management Tycoon · Local Entrepreneurship</small>
      <div class="stats">Real-Time Kitchen · Inventory &amp; Cash Flow · Rent &amp; Wages · Upgrades</div></div>
      <div class="v-embed-meta"><h2>Matthew’s Pizzeria</h2>
      <p>Open the shop, fulfill customer orders on time, restock crates after hours, hire staff, and manage daily rent.</p></div>
      <div class="v-embed-wrap"><iframe class="v-embed-frame" src="../../../apps/matthew/index.html" title="Matthew's Pizzeria — Playable Restaurant Management Tycoon"></iframe></div>
      <footer><button data-menu>Change company</button><a href="../../../apps/matthew/index.html" target="_blank" rel="noopener noreferrer">Open full page ↗</a>
      <span>Compare this real-time service model with the turn-based Lemonade Stand &amp; Founder economies below.</span></footer>`);
  }

  // Each branch has a permanent process improvement and an optional advanced part.
  const labs = [
    {title:'Motor car', fields:['Body','Engine'], parts:[['Runabout','Touring','Coach'],['Standard','Twin','Economy']], tech:['Passenger surveys','Enclosed cabin','Parts gauges','Fuel metering']},
    {title:'Home computer', fields:['Interface','Memory'], parts:[['Keys','Control pad','Dial'],['Base','Expanded','Compact']], tech:['Usability tests','Rotary controls','Board layout','Chip integration']},
    {title:'Firefly character', fields:['Wings','Lighting'], parts:[['Round','Leaf','Double'],['Flat','Glow','Stencil']], tech:['Audience tests','Layered artwork','Reusable cels','Mask printing']}
  ];
  const colors = ['#ffb653', '#69dccb', '#ff8886'];
  const paints = ['Amber', 'Jade', 'Coral'];

  function lab() {
    if (index === 1) {
      if (history.length === 0) return {...labs[1], title:'Circuit board'};
      if (history.length >= 4) return {...labs[1], title:'Pocket player', fields:['Interface','Storage']};
    }
    return labs[index];
  }

  const cost = () => Math.max(1, Math.round((story.cost - Number(research.includes(2)) + staffCostDelta() + [0, 1, 2][design[0]] + [0, 1, index === 2 ? -0.5 : -1][design[1]]) * 2) / 2);
  const appeal = () => 2 * Number(research.includes(0)) + [0, 3, 7][design[0]] + [0, 2, -1][design[1]];
  function model() {
    return [paints[tint], ...design.map((v, k) => lab().parts[k][v]), lab().title].join(' · ');
  }

  function drawing() {
    const [a, b] = design, c = colors[tint], ink = '#102534';
    const rect = (rx, ry, rw, rh, f) => `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="3" fill="${f}"/>`;
    const circle = (cx, cy, r, f) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}"/>`;
    const many = (n, f) => Array.from({length:n}, (_, j) => f(j)).join('');
    let art;
    if (index === 0) {
      art = rect(27, 42, 122, 19, c) + rect(20, 38, 41, 19, c) + rect(25, 33, 6, 7, '#fff4cb') +
        rect(62, 16, 4, 30, c) + rect(67, 20, 18 + 20 * a, 23, '#91cddb') +
        (a ? rect(58, 13, 51 + 20 * a, 6, c) + rect(85, 18, 4, 25, c) + rect(102 + 20 * a, 18, 6, 26, c) : '') +
        many([3, 6, 2][b], j => rect(27 + j * 5, 42, 2, 10, ink)) +
        [46, 125].map(cx => circle(cx, 61, 15, ink) + circle(cx, 61, 10, '#f3deb9') + circle(cx, 61, 6, c)).join('');
    } else if (index === 1) {
      if (history.length === 0) {
        // Bare garage circuit board
        art = rect(26, 14, 128, 54, '#15803d') + rect(32, 20, 116, 42, '#166534') +
          many([4, 7, 3][b], j => rect(38 + j * 12, 24, 8, 13, ink) + rect(39 + j * 12, 37, 6, 3, c)) +
          (a === 2 ? circle(124, 48, 10, ink) + circle(124, 48, 4, c) : rect(38, 45, 72, 9, c)) +
          many(8, j => rect(34 + j * 14, 62, 5, 6, '#fbbf24'));
      } else {
        const pocket = history.length >= 4;
        art = rect(50, 6, 80, 65, c) + rect(57, 12, 66, 28, ink) +
          many([4, 8, 3][b], j => rect(62 + j * 7, 20, 5, 14 - j % 3 * 4, c)) +
          (a === 2 ? circle(90, 55, 13, ink) + circle(90, 55, 5, c) : a ? rect(86, 43, 8, 23, ink) + rect(78, 51, 24, 7, ink) : many(8, j => rect(60 + j * 8, 50, 5, 8, ink))) +
          (pocket ? '' : rect(38, 70, 104, 7, '#eee2cb') + rect(132, 16, 19, 54, c) + rect(135, 24, 12, 4, ink));
      }
    } else {
      art = (b === 1 ? circle(90, 53, 29, c + '55') : '') +
        [-1, 1].map(d => `<g transform="translate(90 44) scale(${d} 1)"><ellipse cx="26" cy="-5" rx="${a === 1 ? 32 : 24}" ry="${a === 1 ? 9 : 16}" transform="rotate(-22)" fill="#aff1eb"/>${a === 2 ? circle(31, 14, 13, '#76bbb5') : ''}</g>`).join('') +
        circle(90, 53, 18, c) + circle(90, 29, 15, ink) + circle(84, 28, 4, 'white') + circle(96, 28, 4, 'white') +
        (b === 2 ? rect(73, 50, 34, 5, ink) : '') + circle(77, 12, 4, c) + circle(103, 12, 4, c);
    }
    return `<svg viewBox="0 0 180 82" role="img" aria-label="${model()}">${art}</svg>`;
  }

  function workshop() {
    const l = lab(), points = Math.max(0, Math.min(4, history.length + 1) - research.length);
    const effects = [['Base', '+1 cost / +3 buyers', '+2 cost / +7 buyers'], ['Base', '+1 cost / +2 buyers', index === 2 ? '−0.5 cost / −1 buyer' : '−1 cost / −1 buyer']];
    get('.v-lab').innerHTML = (page === 1
      ? `<div class="v-sample">${drawing()}<div>${l.title}<br>${colors.map((c, j) => `<button data-tint="${j}" aria-label="${paints[j]}" aria-pressed="${j === tint}" style="color:${c}">●</button>`).join('')}</div></div>
      ${l.fields.map((field, k) => `<small>${field}</small><div class="v-parts">${l.parts[k].map((name, j) => {
        const locked = j === 2 && !research.includes(2 * k + 1);
        return `<button data-part="${k}:${j}" aria-pressed="${design[k] === j}" ${locked ? 'disabled' : ''}>${name}<span>${locked ? 'Needs ' + l.tech[2 * k + 1] : effects[k][j]}</span></button>`;
      }).join('')}</div>`).join('')}`
      : `<p>${points} research point(s) left. Earn one each round. Upgrades last for this campaign.</p>
      ${[0, 2].map(k => `<div class="v-branch">${[k, k + 1].map(j => {
        const owned = research.includes(j), locked = j % 2 && !research.includes(j - 1);
        const effect = ['+2 buyers', 'Unlock ' + l.parts[0][2], '−1 batch cost', 'Unlock ' + l.parts[1][2]][j];
        return `<button data-tech="${j}" ${owned || locked || !points ? 'disabled' : ''}>${l.tech[j]}<span>${effect}</span>${owned ? '✓ Learned' : locked ? 'Requires ' + l.tech[j - 1] : 'Spend 1 point'}</button>`;
      }).join(' → ')}</div>`).join('')}`) +
      '<div class="v-summary" role="status"></div><button class="go" data-page="0">Back to launch →</button>';
    preview();
  }

  function officePanel() {
    const cur = currentHq();
    const next = story.hqs[hq + 1];
    const desksFull = headcount() >= cur.maxStaff;
    const roleCounts = story.roles.map((_, idx) => staff.filter(r => r === idx).length);
    const crewSummary = ['You (Founder)', ...story.roles.map((r, idx) => roleCounts[idx] ? `${roleCounts[idx]}× ${r.name}` : '')].filter(Boolean).join(' · ');

    const ladderHtml = `<div class="v-ladder" aria-label="Headquarters progression">${story.hqs.map((item, idx) => {
      const cls = idx === hq ? 'is-now' : idx < hq ? 'is-done' : 'is-lock';
      return `<span class="${cls}">${idx < hq ? '✓ ' : ''}${item.name}</span>`;
    }).join('')}</div>`;

    const upgradeHtml = next
      ? `<button class="v-hq-btn" data-upgrade-hq ${cash < next.cost ? 'disabled' : ''}>
          Move up to ${next.name} · −${next.cost} credits
          <span>${next.blurb} · Cap ${next.baseCap} (${next.baseCap - cur.baseCap >= 0 ? '+' : ''}${next.baseCap - cur.baseCap}), Max team ${next.maxStaff}, +${next.prestige - cur.prestige} prestige, ${next.overhead}/rd overhead${cash < next.cost ? ' · Need ' + (next.cost - cash) + ' more credits' : ''}</span>
        </button>`
      : `<div class="v-hq-max">★ Flagship HQ reached: ${cur.name} (${cur.maxStaff} desks · +${cur.prestige} prestige)</div>`;

    const rolesHtml = `<div class="v-crew"><strong>Team · ${headcount()} / ${cur.maxStaff} desks · Wages ${wages()}/rd</strong><p>${crewSummary}</p></div>
      <div class="v-parts">${story.roles.map((r, idx) => {
        const disabled = desksFull || cash < r.cost;
        const perks = [r.cap ? `+${r.cap} cap` : '', r.buyers ? `+${r.buyers} buyers` : '', r.costDelta ? `${r.costDelta} unit cost` : ''].filter(Boolean).join(', ');
        const reason = desksFull ? 'Upgrade HQ for more desks' : cash < r.cost ? `Need ${r.cost} cr` : `${perks} · ${r.wage}/rd wage`;
        return `<button data-hire="${idx}" ${disabled ? 'disabled' : ''}>Hire ${r.name} · ${r.cost} cr<span>${reason}</span></button>`;
      }).join('')}</div>`;

    get('.v-lab').innerHTML = ladderHtml + upgradeHtml + rolesHtml +
      `<div class="v-summary" role="status"></div><button class="go" data-page="0">Back to launch →</button>`;
    preview();
  }

  const ford = ['The Henry Ford · Chronology', 'https://www.thehenryford.org/collections/explore/popular-research-topics/ford-motor-co-chronology-1903-2003'];
  const museum = ['Computer History Museum', 'https://computerhistory.org/apple-timeline/'];
  const studio = ['D23 · Disney History', 'https://d23.com/disney-history/'];

  const issues = [
    [
      ['A workshop behind the house', 'Henry Ford built his early prototypes in a small brick shed on Bagley Avenue before founding Ford Motor Company in 1903. Why start small before building a factory?', ford, 'A neighborhood carriage builder offers a Sunday test track.'],
      ['A car for the country road', 'Ford introduced the Model T in 1908. What would a farmer need if the nearest mechanic lived a day away?', ford, 'The county fair offers a demonstration plot.', 'Your early jig fits a neighboring shop’s tools. Rent its bench.'],
      ['The chassis comes to the crew', 'In 1913 Ford began moving chassis past workers at Highland Park. Who controls the pace when the line moves?', ['The Henry Ford · Assembly photographs', 'https://www.thehenryford.org/collections/explore/sets/detail/henry-ford-assembly-line'], 'Farmers who bought spare parts invite you to a field day.', 'A parts supplier offers an extra conveyor section.'],
      ['A five-dollar day', 'In 1914 Ford introduced a five-dollar workday for eligible workers. How much does replacing experienced staff cost?', ford, 'Your trained crews offer public maintenance classes.', 'The second conveyor can run an extra shift.'],
      ['The last Model T rolls out', 'In 1927 Ford ended Model T production and introduced the Model A. When should a factory retire a successful design?', ford, 'Long-serving mechanics offer a reunion road show.', 'Your faster presses can handle a rush order for panels.']
    ],
    [
      ['A computer in the garage', 'Steve Wozniak and Steve Jobs assembled the first Apple-1 boards in a Los Altos, California garage in 1976. Why did hobbyists buy bare boards before complete home computers existed?', ['Computer History Museum · 1976', 'https://www.computerhistory.org/timeline/1976/'], 'A Silicon Valley hobby club offers a demo table at its meeting.'],
      ['Moving to a real office', 'By 1977 Apple had outgrown the garage and moved into an office suite on Stevens Creek Boulevard in Cupertino to ship the Apple II. What changes when a founder hires a team?', museum, 'Local electronics buyers ask for a storefront demo.', 'A nearby plastics shop offers overnight casing runs.'],
      ['A mouse on the desktop', 'Apple introduced the Macintosh in 1984. Its graphical interface let people point at objects. Which commands became easier to learn?', museum, 'Owners of your early computers offer to host a demonstration.', 'Your kit supplier has extra packing benches for rent.'],
      ['The family computer gets color', 'Apple introduced the iMac in 1998. How might a distinctive case help a shopper compare machines?', ['Computer History Museum · Core, p. 21', 'https://computerhistory.org/wp-content/uploads/2019/08/core-2009.pdf#page=21'], 'Your demo instructors invite parents to a trial class.', 'Your regional dealers offer warehouse space for final assembly.'],
      ['A music library in a pocket', 'Apple announced the iPod in October 2001. Read the release. Which claim could you test with a stopwatch?', ['Apple · Original press release', 'https://www.apple.com/newsroom/2001/10/23Apple-Presents-iPod/'], 'Fans of your single desktop offer to exhibit the player.', 'Stores can share their stockrooms for packing players.']
    ],
    [
      ['A camera in the garage', 'In 1923 Walt and Roy Disney started in Hollywood with two desks, a borrowed camera in a garage, and a contract for the Alice Comedies. Why might a distributor want to see a pilot first?', studio, 'A neighborhood theater offers a Saturday preview.'],
      ['Sound changes the contract', 'After losing control of an earlier cartoon character, Disney released a synchronized sound short in 1928. Who owns the cast when a contract ends?', studio, 'A critic remembers your polished debut and invites a screening.', 'The painted sets free up a room for a second camera.'],
      ['An evening of animation', 'Disney premiered a feature-length animated film in 1937. How long must a studio pay artists before selling its first ticket?', studio, 'Your original cast can headline a traveling puppet show.', 'Your licensing partner can supply extra film prints.'],
      ['Layers of glass and depth', 'By 1940 Disney had built a dedicated Burbank lot and multiplane camera rigs to give Pinocchio and Fantasia deep camera moves. How does a tool change what an artist can tell?', studio, 'An animation society invites your crew to demonstrate depth shots.', 'Your ink wing can run a night shift for extra reels.'],
      ['A story becomes a place', 'Disneyland opened in California in 1955. What must a storyteller plan when visitors choose their own path?', studio, 'Families from your test screening volunteer to host opening night.', 'Your extra artists can paint signs for another entrance.']
    ]
  ];

  function dispatch(n) {
    const [title, text, [source, url], invite, extra] = issues[index][n];
    const prior = history[n - 1];
    const boost = prior?.choice === 1;
    const lead = boost && extra ? extra : invite;
    const effect = boost && extra ? '+3 capacity' : '+3 buyers';
    const mast = ['The Motor Gazette', 'Silicon Valley Bulletin', 'The Picture Post'][index];
    const report = `<div class="v-paper edition-${index}"><b>${mast}</b>
      <div>Classroom edition · ${story.rounds[n][0]} · Historical record</div>
      <h3>${title}</h3><p>${text}</p><a href="${url}" target="_blank" rel="noopener noreferrer">${source} ↗</a></div>`;
    return {report, lead, effect, boost: !!(boost && extra)};
  }

  function readIssue() {
    seenNews = true;
    updateBadges();
    const {report, lead, effect} = dispatch(history.length);
    get('.v-lab').innerHTML = report + `<small>Fictional offer · This launch only</small>
      <p>${history.length ? 'After “' + history.at(-1).action + '” — ' : ''}${lead}</p>
      <div class="row"><button data-offer="1" aria-pressed="${accepted}" ${cash < 5 ? 'disabled' : ''}>Accept · −5 credits<span>${effect}</span></button>
      <button data-offer="0" aria-pressed="${!accepted}">Pass · Free</button></div>
      <div class="v-summary" role="status"></div><button class="go" data-page="0">Plan launch →</button>`;
    showOffer();
  }

  function showOffer() {
    const baseline = estimate(0, false), offer = estimate(0, true);
    get('.v-summary').textContent = cash < 5
      ? 'You need at least 5 credits to accept this offer.'
      : `At current settings, expected net with offer: ${offer.net} · without: ${baseline.net}. ${accepted ? 'Accepted' : 'Passed'}.`;
  }

  function canAffordGrowth() {
    const next = story.hqs[hq + 1];
    const canHq = next && cash >= next.cost;
    const canStaff = headcount() < currentHq().maxStaff && story.roles.some(r => cash >= r.cost);
    return !!(canHq || canStaff);
  }

  function updateBadges() {
    const hqBtn = get('.v-switch [data-page="4"]');
    const newsBtn = get('.v-switch [data-page="3"]');
    if (hqBtn) hqBtn.innerHTML = 'HQ &amp; Team' + (canAffordGrowth() ? '<span class="v-dot" aria-label="Affordable upgrade available"></span>' : '');
    if (newsBtn) newsBtn.innerHTML = 'News' + (!seenNews ? '<span class="v-dot" aria-label="Unread dispatch"></span>' : '');
  }

  function changePage(n) {
    page = n;
    get('.v-plan').hidden = !!n;
    get('.v-lab').hidden = !n;
    root.querySelectorAll('.v-switch button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.page === n));
    if (n === 3) readIssue();
    else if (n === 4) officePanel();
    else if (n) workshop();
    else { get('.v-lab').replaceChildren(); preview(); }
  }

  function start(i) {
    design = [0, 0]; research = []; tint = 0;
    zoom = speed = 1; x = y = panel = 0; minutes = 480;
    index = i;
    story = stories[i];
    cash = 25; trust = 1; hq = 0; staff = []; bonusCap = 0;
    history = []; price = story.startPrice; seenNews = false; flash = null;
    plan();
  }

  function camera(scale, dx, dy) {
    const frame = get('.v-map');
    const clamp = (v, n) => Math.max(-n, Math.min(n, v));
    zoom = Math.max(1, Math.min(3, scale));
    x = clamp(dx, frame.clientWidth * (zoom - 1) / 2);
    y = clamp(dy, frame.clientHeight * (zoom - 1) / 2);
    frame.style.transform = `translate(${x}px,${y}px) scale(${zoom})`;
    frame.style.setProperty('--inverse', 1 / zoom);
    frame.classList.toggle('magnified', zoom > 1);
    get('[data-camera="reset"]').textContent = Math.round(100 * zoom) + '%';
  }

  root.addEventListener('pointerdown', e => {
    const map = e.target.closest('.magnified');
    if (!map || e.target.closest('button') || e.button !== 0) return;
    map.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId, left:e.clientX - x, top:e.clientY - y};
  });
  root.addEventListener('pointermove', e => {
    if (drag && drag.id === e.pointerId) camera(zoom, e.clientX - drag.left, e.clientY - drag.top);
  });
  root.addEventListener('lostpointercapture', () => drag = null);
  root.addEventListener('keydown', e => {
    if (!e.target.matches('.v-port')) return;
    const dir = {ArrowUp:[0,24], ArrowDown:[0,-24], ArrowLeft:[24,0], ArrowRight:[-24,0]}[e.key];
    if (dir) { e.preventDefault(); camera(zoom, x + dir[0], y + dir[1]); }
  });
  window.addEventListener('resize', () => { if (get('.v-map')) camera(zoom, x, y); });

  function clock(tick = false) {
    const paused = root.classList.contains('still');
    get('[data-clock]').textContent = 'Shift ' + (1 + Math.floor((minutes - 480) / 600)) + ' · ' + String(8 + Math.floor(((minutes - 480) % 600) / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
    if (tick) return;
    root.querySelectorAll('[data-speed]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.speed === (paused ? 0 : speed)));
    get('.v-map').getAnimations?.({subtree:true}).forEach(a => a.updatePlaybackRate(speed));
  }

  const chains = [
    ['Stamp', 'Assemble', 'Deliver'],
    ['Wire', 'Test', 'Ship'],
    ['Draw', 'Edit', 'Screen']
  ];

  function flow() {
    const planning = !!get('[data-sell]');
    const {buyers, sold} = planning ? estimate() : history.at(-1);
    const done = planning || beat >= sold + 2;
    const counts = chains[index].map((_, j) => planning ? sold : Math.min(sold, Math.max(0, beat - j)));
    const waiting = buyers - (planning ? 0 : counts[2]);
    root.querySelectorAll('[data-buyer]').forEach((el, j) => {
      el.style.display = j < waiting ? '' : 'none';
      el.classList.toggle('unserved', j >= waiting - (buyers - sold));
    });
    root.querySelectorAll('[data-goods]').forEach((el, j) => {
      el.style.visibility = (planning ? sold > 0 : beat > j && beat <= sold + j) ? 'visible' : 'hidden';
    });
    const status = planning ? 'Plan' : done ? 'Final' : 'Replay';
    const text = chains[index].map((name, j) => name + ' ' + counts[j]).join(' → ');
    get('.v-flow').textContent = status + ' · ' + text + ' · ' + waiting + (done && !planning ? ' missed' : ' in line') + (waiting > 10 ? ' (10 shown)' : '');
    get('.v-map').classList.toggle('v-idle', !sold || (!planning && done));
  }

  function inspect(n) {
    panel = n;
    const last = history.at(-1);
    const planning = !!get('[data-sell]');
    const est = planning ? estimate() : null;
    const limit = planning ? est.limit : last.limit;
    const demand = planning ? est.buyers : last.buyers;
    const notes = [
      `Production · ${currentHq().name}: ${limit} cap (${currentHq().baseCap} HQ + ${staffCap()} team + ${bonusCap + (planning && choice === 1 ? 3 : 0)} era). Unit cost ${cost()}; fixed ${fixedCost()} (${currentHq().overhead} HQ + ${wages()} wages${accepted ? ' + 5 offer' : ''}).`,
      `Market · ${demand} ${planning ? 'expected buyers before events' : 'buyers after events'} (+${currentHq().prestige} HQ prestige, +${staffBuyers()} team). ${demand > limit ? (demand - limit) + ' more than capacity.' : (limit - demand) + ' production slots unused.'}`,
      last
        ? `Accounts · Cash ${cash}/200 cr (net ${cash - 25 >= 0 ? '+' : ''}${cash - 25} since start). HQ ${hq + 1}/4 (${currentHq().name}) · Team ${headcount()}/${currentHq().maxStaff}.`
        : `Accounts · Opening cash 25 cr. Goal: 200 cr, 3 trust, and at least HQ tier 3. Start in ${currentHq().name} and earn your way up!`
    ];
    get('.v-note').textContent = notes[n];
    root.querySelectorAll('[data-panel]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.panel === n));
  }

  function refreshWorld() {
    const stats = get('.v-head .stats');
    if (stats) stats.innerHTML = `${cash}/200 cr　 ${trust}/3 trust　 HQ ${hq + 1}/4　 Team ${headcount()}/${currentHq().maxStaff}　 Cap ${totalCapacity()}`;
    const map = get('.v-map');
    const oldScene = map && map.querySelector('.v-scene');
    if (oldScene) {
      oldScene.outerHTML = district(index);
      camera(zoom, x, y);
    }
    const slider = get('input[type=range]');
    if (slider) {
      slider.min = Math.ceil(cost());
      price = Math.max(price, Math.ceil(cost()));
      slider.value = price;
      const out = get('output');
      if (out) out.textContent = price;
    }
    updateBadges();
    flow();
    inspect(panel);
    flash = null;
  }

  function screen(round, body, aside) {
    const labels = ['Production', 'Market', 'Accounts'];
    show(`<div class="v-head"><small>${story.name} · ${round[0]} · ${currentHq().name}</small>
      <div class="stats">${cash}/200 cr　 ${trust}/3 trust　 HQ ${hq + 1}/4　 Team ${headcount()}/${currentHq().maxStaff}　 Cap ${totalCapacity()}</div></div>
      <div class="desk"><div class="v-left" tabindex="-1">
      <button type="button" data-jump="orders">Go to decisions ↓</button>
      <div class="v-tools"><b data-clock></b>
      ${[0, 1, 2, 4].map(s => `<button data-speed="${s}">${s ? s + '×' : 'Pause'}</button>`).join('')}
      <button data-camera="out" aria-label="Zoom out">−</button><button data-camera="reset" aria-label="Reset view"></button><button data-camera="in" aria-label="Zoom in">+</button></div>
      <div class="v-port" tabindex="0" aria-label="Company grounds. Zoom in, then drag or use arrow keys to pan.">
      <div class="v-map">${district(index)}
      ${labels.map((l, k) => `<button class="v-pin" style="left:${[44, 38, 65][k]}%;top:${[32, 65, 49][k]}%" aria-label="Inspect ${l}" data-panel="${k}">${k + 1}</button>`).join('')}</div></div>
      <div class="v-flow"></div>
      <div class="v-tabs">${labels.map((l, k) => `<button data-panel="${k}">${k + 1} · ${l}</button>`).join('')}</div>
      <div class="v-note" role="status"></div></div>
      <div class="v-orders" tabindex="-1"><button type="button" data-jump="left">↑ Company view</button><small>${story.rounds.map(r => r === round ? '[' + r[0] + ']' : r[0]).join(' → ')}</small>
      <h2>${round[1]}</h2>${choice === null ? '<div class="v-switch"><button data-page="0" aria-pressed="true">Launch</button><button data-page="4">HQ &amp; Team</button><button data-page="1">Design</button><button data-page="2">R&amp;D</button><button data-page="3">News</button></div>' : ''}
      <div class="v-plan"><p>${aside}</p>${body}</div><div class="v-lab" hidden></div></div></div>
      <footer><button data-menu>Change company</button><a href="${story.link}">${story.person}’s story</a>
      <span>Earn credits in Launch, then upgrade your HQ and hire staff in HQ &amp; Team.</span></footer>`);
    beat = 0;
    updateBadges();
    flow();
    camera(zoom, x, y);
    inspect(panel);
    clock();
    timer = setInterval(() => {
      if (document.hidden || root.classList.contains('still')) return;
      if (!get('[data-sell]') && beat < history.at(-1).sold + 2) {
        beat += speed;
        flow();
      }
      minutes += speed;
      clock(true);
    }, 1000);
  }

  function plan() {
    choice = null; page = 0; accepted = false; seenNews = false; flash = null;
    const r = story.rounds[history.length];
    screen(r, `<small>Decision ${history.length + 1} of ${story.rounds.length} · Fixed ${fixedCost()} cr (${currentHq().name})</small>
      <div class="row"><button data-choice="0" aria-pressed="false">${r[3]}<span>+1 trust · +2 buyers</span></button>
      <button data-choice="1" aria-pressed="false">${r[4]}<span>+3 permanent capacity</span></button></div>
      <div class="v-spec"></div><label>Price · <output>${price}</output> credits
      <input type="range" min="${Math.ceil(cost())}" max="${story.maxPrice}" value="${price}"></label>
      <p id="forecast" aria-live="polite">Choose an investment to preview sales, or open HQ &amp; Team to expand.</p>
      <button class="go" data-sell disabled>Launch →</button>`, r[2] + ` Raising price by 1 loses ${story.sensitivity} buyers.`);
    preview();
  }

  function estimate(shock = 0, withOffer = accepted) {
    const extra = withOffer && history.at(-1)?.choice === 1 && issues[index][history.length][4];
    const buyers = Math.max(0, Math.round(
      story.market + eraBonus() + currentHq().prestige + staffBuyers() +
      (withOffer && !extra ? 3 : 0) + appeal() + 2 * (trust + (choice === 0 ? 1 : 0)) -
      story.sensitivity * price + shock
    ));
    const limit = totalCapacity() + (choice === 1 ? 3 : 0) + (extra ? 3 : 0);
    const sold = Math.min(buyers, limit);
    const fixed = fixedCost(withOffer);
    const net = Math.round((sold * (price - cost()) - fixed) * 10) / 10;
    return {buyers, sold, limit, net, fixed};
  }

  function preview() {
    flow();
    inspect(panel);
    const est = estimate();
    const spec = `${model()} · ${cost()} cost · Cap ${est.limit} · ${est.buyers} buyers @ ${price} cr`;
    get('.v-spec').textContent = spec + (accepted ? ' · Offer: ' + dispatch(history.length).effect + ' (−5 cr)' : '');
    if (get('.v-summary')) {
      get('.v-summary').textContent = `${currentHq().name} (${headcount()}/${currentHq().maxStaff} team) · Cap ${est.limit} · ${est.buyers} buyers · Fixed ${est.fixed} cr · Est. net ${est.net >= 0 ? '+' : ''}${est.net} cr`;
    }
    if (choice === null) return;
    root.querySelector('#forecast').textContent = `Forecast · ${est.buyers} buyers, ${est.sold} sales, ${est.net >= 0 ? '+' : ''}${est.net} credits after ${est.fixed} fixed. An event may shift demand by 3.`;
    root.querySelector('[data-sell]').disabled = false;
  }

  function sell() {
    const r = story.rounds[history.length];
    const shock = Math.random() < 0.5 ? -3 : 3;
    const {buyers, sold, net, limit, fixed} = estimate(shock);
    const {lead, effect} = dispatch(history.length);
    if (choice === 0) trust++; else bonusCap += 3;
    cash = Math.round((cash + net) * 10) / 10;
    history.push({
      choice, limit, fee:fee(), fixed, hqName:currentHq().name, team:headcount(),
      lead, effect, shock, model:model(), cost:cost(), year:r[0], action:r[3 + choice], price, buyers, sold, net
    });
    const done = history.length === story.rounds.length || cash < 0;
    screen(r, `<small>${r[3 + choice]} · Results</small><p>${history.at(-1).model}</p><h3>${net >= 0 ? '+' : ''}${net} credits</h3>
      <p>${sold} batches × (${price} price − ${cost()} cost) − ${fixed} fixed = ${net}</p>
      <p>${buyers > sold ? `${buyers - sold} buyers left empty-handed. Upgrade HQ, hire staff, or raise price.` : buyers < limit ? `${limit - buyers} slots went unused. A lower price or marketing hire could draw more buyers.` : 'Demand exactly matched capacity.'}</p>
      <button class="go" data-next>${done ? 'See final ledger' : 'Continue to ' + story.rounds[history.length][0]} →</button>`,
      `${accepted ? effect + ' for 5 credits. ' : ''}${r[shock > 0 ? 5 : 6]} Demand ${shock > 0 ? '+3' : '−3'}. You reached ${buyers} buyers.`);
  }

  function ledger() {
    let result;
    if (cash < 0) result = 'Out of working capital';
    else if (hq >= 3 && cash >= 260 && trust >= 3) result = 'Rags to riches empire!';
    else if (cash >= 200 && trust >= 3 && hq >= 2) result = 'A business built to last';
    else if (hq < 2) result = 'Still too small to scale';
    else if (trust < 3) result = 'Trust fell short';
    else result = 'Cash fell short';

    show(`<small>${story.name} / Final ledger</small><h2>${result}</h2>
      <div class="stats">${cash} / 200 cr · ${trust} / 3 trust · ${story.hqs[0].name} → ${currentHq().name} · Team ${headcount()}</div>
      ${history.map((h, n) => `<p><strong>${h.year}</strong> (${h.hqName}, ${h.team} team) · ${h.action} · ${h.sold}/${h.buyers} served @ ${h.price} · Net ${h.net >= 0 ? '+' : ''}${h.net}</p><details class="v-back"><summary>Read the ${h.year} edition and review your decision</summary>${dispatch(n).report}<p>Fictional offer · ${h.lead} ${h.fee ? h.effect + ' for 5 credits' : 'Passed'}.</p><p>Market event · ${story.rounds[n][h.shock > 0 ? 5 : 6]} Demand ${h.shock > 0 ? '+3' : '−3'}.</p></details>`).join('')}
      <p>${hq < 2 ? 'Move out of the ' + story.hqs[hq].name + ' into at least tier 3 HQ to scale up next run. ' : ''}${story.lesson}</p>
      <p><a href="${story.link}">Read about ${story.person}</a> and identify one difference from your fictional company.</p>
      <div class="row"><button class="go" data-start="${index}">Replay</button><button data-menu>Choose another company</button></div>`);
  }

  function upgradeHq() {
    const next = story.hqs[hq + 1];
    if (!next || cash < next.cost) return;
    cash = Math.round((cash - next.cost) * 10) / 10;
    hq++;
    flash = 'hq';
    refreshWorld();
    officePanel();
    const target = get('[data-upgrade-hq]') || get('.v-switch [data-page="4"]');
    if (target) target.focus({preventScroll:true});
  }

  function hire(roleIdx) {
    const r = story.roles[roleIdx];
    if (!r || headcount() >= currentHq().maxStaff || cash < r.cost) return;
    cash = Math.round((cash - r.cost) * 10) / 10;
    staff.push(roleIdx);
    flash = 'staff';
    refreshWorld();
    officePanel();
    const target = get(`[data-hire="${roleIdx}"]`);
    if (target && !target.disabled) target.focus({preventScroll:true});
    else get('.v-switch [data-page="4"]')?.focus({preventScroll:true});
  }

  root.addEventListener('input', e => {
    if (e.target.type !== 'range') return;
    price = Number(e.target.value);
    root.querySelector('output').textContent = price;
    preview();
  });

  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if ('jump' in d) {
      const section = get(d.jump === 'orders' ? '.v-orders' : '.v-left');
      section.focus({preventScroll:true});
      section.scrollIntoView({block:'start'});
      return;
    }
    if ('upgradeHq' in d) return upgradeHq();
    if ('hire' in d) return hire(+d.hire);
    if ('offer' in d) {
      accepted = d.offer === '1' && cash >= 5;
      root.querySelectorAll('[data-offer]').forEach(el => el.setAttribute('aria-pressed', el === b));
      preview();
      showOffer();
      return;
    }
    if ('page' in d) {
      changePage(+d.page);
      get('.v-switch [data-page="' + page + '"]').focus({preventScroll:true});
      return;
    }
    if ('part' in d || 'tint' in d || 'tech' in d) {
      if (b.disabled) return;
      if ('part' in d) {
        const [k, j] = d.part.split(':').map(Number);
        design[k] = j;
      } else if ('tint' in d) tint = +d.tint;
      else research.push(+d.tech);
      const slider = get('input[type=range]');
      slider.min = Math.ceil(cost());
      price = Math.max(price, Math.ceil(cost()));
      slider.value = price;
      get('output').textContent = price;
      const key = Object.keys(d)[0];
      workshop();
      const next = get('[data-' + key + '="' + d[key] + '"]');
      (next.disabled ? get('.v-switch [data-page="2"]') : next).focus({preventScroll:true});
      return;
    }
    if ('panel' in d) return inspect(+d.panel);
    if ('camera' in d) return camera(d.camera === 'reset' ? 1 : zoom + (d.camera === 'in' ? 0.5 : -0.5), x, y);
    if ('speed' in d) {
      root.classList.toggle('still', d.speed === '0');
      if (+d.speed) speed = +d.speed;
      return clock();
    }
    if ('motion' in d) {
      b.textContent = root.classList.toggle('still') ? 'Resume motion' : 'Pause motion';
      return;
    }
    if ('start' in d) start(Number(d.start));
    if ('studentGame' in d) openStudentGame(d.studentGame);
    if ('menu' in d) menu(true);
    if ('choice' in d) {
      choice = Number(d.choice);
      root.querySelectorAll('[data-choice]').forEach(el => el.setAttribute('aria-pressed', String(el === b)));
      preview();
      return;
    }
    if ('sell' in d && choice !== null) sell();
    if ('next' in d) (history.length === story.rounds.length || cash < 0) ? ledger() : plan();
    if (root.getBoundingClientRect().top < 0) root.closest('section').scrollIntoView();
  });

  menu(false);
})();
