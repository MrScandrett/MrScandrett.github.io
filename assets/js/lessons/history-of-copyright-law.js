(function () {
  'use strict';

  var COPYRIGHT_STOPS = [
    {
      year: '1557',
      shortLabel: '1557',
      title: '1557 · Stationers’ Company Royal Charter',
      summary: 'The English Crown grants the Stationers’ Company guild an exclusive monopoly to print books and seize illicit presses. Control belongs to printers and state censors—not individual authors.',
      termLabel: 'Perpetual guild monopoly',
      trigger: 'Movable-type printing press',
      lobby: 'Royal censorship & printer guild',
      yearsNumeric: 0,
      bar: 4,
      shortTerm: false,
      termSummary: '0 author years (guild monopoly)'
    },
    {
      year: '1710',
      shortLabel: '1710',
      title: '1710 · The Statute of Anne (Britain)',
      summary: 'Titled “An Act for the Encouragement of Learning,” Britain’s landmark law shifts rights from printer guilds to authors for 14 years (renewable once), creating the first statutory public domain.',
      termLabel: '14 years + 14 renewal',
      trigger: 'Book trade & Enlightenment literacy',
      lobby: 'Authors vs. London booksellers',
      yearsNumeric: 28,
      bar: 23,
      shortTerm: true,
      termSummary: 'Up to 28 years'
    },
    {
      year: '1790',
      shortLabel: '1790',
      title: '1790 · First U.S. Copyright Act',
      summary: 'Acting under the Constitution’s Progress Clause, the first Congress protects maps, charts, and books for 14 years, renewable once for 14 more if the author is alive.',
      termLabel: '14 years + 14 renewal',
      trigger: 'New republic publishing',
      lobby: 'Early American authors & Noah Webster',
      yearsNumeric: 28,
      bar: 23,
      shortTerm: true,
      termSummary: 'Up to 28 years'
    },
    {
      year: '1831',
      shortLabel: '1831',
      title: '1831 · First Major U.S. Revision',
      summary: 'Congress doubles the initial term to 28 years (with a 14-year renewal) and formally brings printed sheet music into federal copyright protection.',
      termLabel: '28 years + 14 renewal',
      trigger: 'Sheet music & national book market',
      lobby: 'Expanding publishing houses',
      yearsNumeric: 42,
      bar: 35,
      shortTerm: true,
      termSummary: 'Up to 42 years'
    },
    {
      year: '1886',
      shortLabel: '1886',
      title: '1886 · The Berne Convention',
      summary: 'Championed by novelist Victor Hugo, ten nations sign a treaty granting reciprocal copyright across borders without registration paperwork. (The U.S. does not join until 1989.)',
      termLabel: 'International treaty standard',
      trigger: 'Cross-border translation & piracy',
      lobby: 'Victor Hugo & international writers',
      yearsNumeric: 56,
      bar: 46,
      shortTerm: false,
      termSummary: 'Treaty reciprocity (later Life + 50)'
    },
    {
      year: '1909',
      shortLabel: '1909',
      title: '1909 · U.S. Industrial Media Revision',
      summary: 'Congress extends renewal to 28 years (56 total), introduces “work made for hire” for corporations, and creates compulsory mechanical licenses for player-piano rolls and recordings.',
      termLabel: '28 years + 28 renewal',
      trigger: 'Phonographs, film & mass print',
      lobby: 'Music publishers & early studios',
      yearsNumeric: 56,
      bar: 47,
      shortTerm: false,
      termSummary: 'Up to 56 years'
    },
    {
      year: '1976',
      shortLabel: '1976',
      title: '1976 · Modern Copyright Act & Codified Fair Use',
      summary: 'Copyright becomes automatic the moment a work is fixed in tangible form, shifts to Life + 50 years (75 corporate), and writes the four fair-use factors into 17 U.S.C. § 107.',
      termLabel: 'Life + 50 yrs (75 corporate)',
      trigger: 'Television, photocopiers & tape',
      lobby: 'Media studios vs. libraries & educators',
      yearsNumeric: 100,
      bar: 83,
      shortTerm: false,
      termSummary: 'Life + 50 yrs (~100 yr span)'
    },
    {
      year: '1998',
      shortLabel: '1998',
      title: '1998 · Sonny Bono Extension & DMCA',
      summary: 'Congress adds 20 more years (Life + 70; 95 corporate), freezing new U.S. public-domain entries until 2019, while the DMCA adds anti-circumvention rules and platform safe harbors.',
      termLabel: 'Life + 70 yrs (95 corporate)',
      trigger: 'Digital networks & MP3/DVD copying',
      lobby: 'Major studio & record-label coalitions',
      yearsNumeric: 120,
      bar: 100,
      shortTerm: false,
      termSummary: 'Life + 70 yrs (~120 yr span)'
    },
    {
      year: '2024+',
      shortLabel: '2024+',
      title: '2024+ · Public Domain Thaw & Generative AI',
      summary: 'The 20-year freeze ended in 2019; on Jan 1, 2024, 1928’s Steamboat Willie entered the U.S. public domain while later versions and trademarks stay separate. Meanwhile, courts debate AI training and authorship.',
      termLabel: 'Life + 70 yrs (AI unsettled)',
      trigger: 'Generative AI & digital platforms',
      lobby: 'Creators, AI firms & public advocates',
      yearsNumeric: 120,
      bar: 100,
      shortTerm: false,
      termSummary: 'Life + 70 yrs (1928 works now free)'
    }
  ];

  var PD_WORKS = [
    {
      id: 'frankenstein',
      label: 'Frankenstein (1818)',
      cols: [
        { heading: 'Under 1790 U.S. Rules (max 28 yrs)', year: '1846', detail: 'Published 1818 → public domain by 1846 (though British author Mary Shelley lacked U.S. protection until international treaties).' },
        { heading: 'Under 1909 U.S. Rules (max 56 yrs)', year: '1874', detail: 'Even with full 28 + 28 year renewals, a work from 1818 would enter the public domain by 1874.' },
        { heading: 'Under Current U.S. Law (Life + 70)', year: '1921', detail: 'Mary Shelley died in 1851; 1851 + 70 years = 1921. Long into the public domain today.' }
      ],
      note: 'Public domain takeaway: Anyone can print, translate, stage, or adapt Mary Shelley’s 1818 text—though a 2024 movie adaptation owns copyright in its own new script, visuals, and music.'
    },
    {
      id: 'steamboat',
      label: 'Steamboat Willie (1928)',
      cols: [
        { heading: 'Under 1790 U.S. Rules (max 28 yrs)', year: '1956', detail: 'Released in 1928 → would have entered the public domain in 1956, just 28 years later.' },
        { heading: 'Under 1909 Rules (at release)', year: '1984', detail: '1928 + 56 years = 1984. Congress extended existing corporate terms in 1976 (to 75 yrs) and 1998 (to 95 yrs).' },
        { heading: 'Actual U.S. Entry (95 yrs)', year: 'Jan 1, 2024', detail: '1928 + 95 years = end of 2023, opening to the U.S. public domain on January 1, 2024.' }
      ],
      note: 'Crucial distinction: Only the 1928 black-and-white Steamboat Willie film is in the public domain. Later Mickey Mouse versions (such as 1940’s Fantasia) remain under copyright, and Disney still holds active trademarks.'
    },
    {
      id: 'guthrie',
      label: 'This Land Is Your Land (1945)',
      cols: [
        { heading: 'Under 1790 U.S. Rules (max 28 yrs)', year: '1973', detail: 'First published as a mimeographed pamphlet in 1945 → 1945 + 28 = 1973.' },
        { heading: 'Under 1909 U.S. Rules (max 56 yrs)', year: '2001', detail: '1945 + 56 years = 2001—if properly renewed at year 28.' },
        { heading: 'Actual U.S. Timeline (95 yrs)', year: '2041', detail: 'Because it was published before 1978 and renewed, U.S. protection lasts 95 years (through 2040, opening Jan 1, 2041).' }
      ],
      note: 'History note: Although Guthrie opposed greedy enforcement, his publisher renewed the copyright. In 2020 a court case examined whether the original 1945 pamphlet had valid notice, highlighting how technical pre-1978 rules can be.'
    },
    {
      id: 'student-comic',
      label: 'Your Original Comic (2026)',
      cols: [
        { heading: 'Under 1790 U.S. Rules (max 28 yrs)', year: '2054', detail: 'If registered under 1790 law and renewed once, your comic would enter the public domain in 2054.' },
        { heading: 'Under 1909 U.S. Rules (max 56 yrs)', year: '2082', detail: 'Under the 1909 formula, your comic would remain protected until 2082.' },
        { heading: 'Under Current U.S. Law (Life + 70)', year: 'Life + 70 yrs', detail: 'Automatic the instant you draw it—no registration required to own copyright—and lasts your lifetime plus 70 years (well past 2150).' }
      ],
      note: 'Practical tip: Even though copyright is automatic in 2026, you can voluntarily apply a Creative Commons license (see Section 5) if you want classmates or the world to share and remix your comic.'
    }
  ];

  var IDEA_EXPRESSION_ITEMS = [
    {
      prompt: 'Baking recipe ingredient list vs. an illustrated cookbook essay',
      freePart: 'Free for everyone: The list of ingredients (flour, butter, sugar) and the bare steps to mix and bake.',
      protectedPart: 'Protected expression: The baker’s original personal story, descriptive jokes, custom layout, and photographs.'
    },
    {
      prompt: 'The law of gravity vs. a documentary explaining it',
      freePart: 'Free for everyone: Scientific facts, formulas (F = G·m₁m₂/r²), and historical dates.',
      protectedPart: 'Protected expression: The documentary’s original script, voiceover narration, custom animations, and camera shots.'
    },
    {
      prompt: '“A reluctant hero finds a magic sword” vs. exact scenes & dialogue',
      freePart: 'Free for everyone: General plot tropes, genres, stock characters, and themes (“scenes a faire”).',
      protectedPart: 'Protected expression: Specific character names, verbatim dialogue, world-building details, and exact sequence of scenes.'
    },
    {
      prompt: 'Bach’s 1720 violin score vs. a 2024 studio recording',
      freePart: 'Free for everyone: The 1720 musical composition itself—anyone may print the score or record a new performance.',
      protectedPart: 'Protected expression: The 2024 sound recording (℗), which protects the performer’s and studio’s specific audio capture.'
    }
  ];

  var FAIR_USE_CASES = [
    {
      title: 'The Meme Case',
      text: 'A user adds a humorous caption to a copyrighted movie screenshot and posts it on social media.',
      precedent: 'Real-world tension: Courts look closely at whether the meme comments on or parodies the movie itself (stronger Factor 1) versus merely using a famous movie face as free clip-art to illustrate an unrelated joke (weaker Factor 1).',
      factors: [
        {
          key: 'purpose',
          label: '1. Purpose & character of use',
          ownerArg: 'Simply uses our dramatic movie face to get laughs on a social feed without critiquing the film.',
          userArg: 'Noncommercial social commentary that gives the frame a new comedic meaning.',
          defaultVal: 1
        },
        {
          key: 'nature',
          label: '2. Nature of the copyrighted work',
          ownerArg: 'A commercial motion picture is highly creative fiction, near the core of copyright.',
          userArg: 'The film is already widely published and released to the public.',
          defaultVal: -1
        },
        {
          key: 'amount',
          label: '3. Amount & substantiality used',
          ownerArg: 'Takes the entire visual image of an iconic promotional frame.',
          userArg: 'A single still frame is 1/170,000th of a two-hour motion picture.',
          defaultVal: 1
        },
        {
          key: 'market',
          label: '4. Effect upon the potential market',
          ownerArg: 'Could interfere if studios license reaction stickers or GIF packs.',
          userArg: 'Nobody watches a still meme instead of buying a ticket or streaming the movie.',
          defaultVal: 0
        }
      ]
    },
    {
      title: 'The Workbook Photocopy',
      text: 'A school department photocopies an entire 400-page commercial math workbook for 30 students instead of buying copies.',
      precedent: 'Legal consensus: In cases like Basic Books v. Kinko’s and Princeton Univ. Press v. Michigan Document Services, systematic copying of full commercial coursebooks or workbooks—even for classrooms—fails fair use because it directly replaces book sales.',
      factors: [
        {
          key: 'purpose',
          label: '1. Purpose & character of use',
          ownerArg: 'Not transformative—the photocopies serve the exact same instructional purpose as the workbook.',
          userArg: 'Nonprofit classroom teaching is explicitly favored in the preamble of § 107.',
          defaultVal: 0
        },
        {
          key: 'nature',
          label: '2. Nature of the copyrighted work',
          ownerArg: 'Carefully structured exercises created specifically for school sale.',
          userArg: 'Factual math problems and educational drills rather than pure fiction.',
          defaultVal: -1
        },
        {
          key: 'amount',
          label: '3. Amount & substantiality used',
          ownerArg: '100% of the 400-page workbook was duplicated.',
          userArg: 'Students needed the full sequence of lessons for the semester.',
          defaultVal: -1
        },
        {
          key: 'market',
          label: '4. Effect upon the potential market',
          ownerArg: 'Directly replaces 30 paid workbook sales in the publisher’s primary market.',
          userArg: 'School budget constraints made buying new copies difficult.',
          defaultVal: -1
        }
      ]
    },
    {
      title: 'The Video Essay',
      text: 'A film student uses 45 seconds of short clips from a two-hour thriller inside a free 8-minute YouTube essay analyzing how lighting builds suspense.',
      precedent: 'Legal consensus: Criticism, commentary, and scholarship are core § 107 purposes. Using brief, necessary clips to illustrate visual analysis—without serving as a highlight reel for the movie—strongly favors fair use.',
      factors: [
        {
          key: 'purpose',
          label: '1. Purpose & character of use',
          ownerArg: 'Video platforms run ads and build channels using studio footage.',
          userArg: 'Transformative educational criticism: clips serve as visual evidence for lighting analysis.',
          defaultVal: 1
        },
        {
          key: 'nature',
          label: '2. Nature of the copyrighted work',
          ownerArg: 'Published commercial cinema is creative expression.',
          userArg: 'Released work being analyzed for its public artistic choices.',
          defaultVal: -1
        },
        {
          key: 'amount',
          label: '3. Amount & substantiality used',
          ownerArg: 'Includes several key suspense scenes from the film.',
          userArg: 'Only 45 seconds out of 7,200 seconds, tightly cropped to lighting cues.',
          defaultVal: 1
        },
        {
          key: 'market',
          label: '4. Effect upon the potential market',
          ownerArg: 'Studios might want a licensing fee for clip usage.',
          userArg: 'An 8-minute lecture does not substitute for watching a 2-hour thriller—and may spark interest.',
          defaultVal: 1
        }
      ]
    },
    {
      title: 'The Beat Sample',
      text: 'A producer loops an unchanged 4-second chorus hook from a hit pop song as the main backing beat of a commercial single without a sample license.',
      precedent: 'Legal consensus: In music sampling cases (such as Bridgeport Music v. Dimension Films and Grand Upright v. Warner), looping an un-parodied hook in a commercial track almost always requires clearing both the composition and master recording licenses.',
      factors: [
        {
          key: 'purpose',
          label: '1. Purpose & character of use',
          ownerArg: 'Commercial single using the hook for the exact same catchy musical appeal.',
          userArg: 'Combines the loop with new rap verses and drum programming.',
          defaultVal: -1
        },
        {
          key: 'nature',
          label: '2. Nature of the copyrighted work',
          ownerArg: 'Pop song composition and sound recording are squarely creative works.',
          userArg: 'Song is a widely distributed hit single.',
          defaultVal: -1
        },
        {
          key: 'amount',
          label: '3. Amount & substantiality used',
          ownerArg: 'Captures the qualitative “heart of the song” and repeats it throughout.',
          userArg: 'Quantitatively only 4 seconds out of a 3-minute track.',
          defaultVal: -1
        },
        {
          key: 'market',
          label: '4. Effect upon the potential market',
          ownerArg: 'Bypasses an active, well-established commercial sample-licensing market.',
          userArg: 'Listeners recognize the sample as part of a brand-new song.',
          defaultVal: -1
        }
      ]
    },
    {
      title: 'Magazine Portrait Remix',
      text: 'An artist applies bold screenprint colors to a rock photographer’s portrait of a musician and licenses that new image to a magazine for a commemorative cover.',
      precedent: 'Supreme Court precedent (Andy Warhol Foundation v. Goldsmith, 2023): Even when a visual remix looks stylistically distinct, licensing it for the same commercial purpose (a magazine story about the musician) weighs Factor 1 against fair use.',
      factors: [
        {
          key: 'purpose',
          label: '1. Purpose & character of use',
          ownerArg: 'Both images were licensed commercially to magazines to illustrate stories about the same musician.',
          userArg: 'Bold silkscreen stylization adds a famous pop-art visual signature.',
          defaultVal: -1
        },
        {
          key: 'nature',
          label: '2. Nature of the copyrighted work',
          ownerArg: 'Creative studio portrait shaped by lighting, pose, and camera choices.',
          userArg: 'Previously published photograph.',
          defaultVal: -1
        },
        {
          key: 'amount',
          label: '3. Amount & substantiality used',
          ownerArg: 'Preserves the recognizable facial outline, pose, and framing of the photo.',
          userArg: 'Strips out background shading and alters tonal contrast.',
          defaultVal: 0
        },
        {
          key: 'market',
          label: '4. Effect upon the potential market',
          ownerArg: 'Directly substitutes for licensing the photographer’s portrait to the magazine.',
          userArg: 'Collectors view the remix as a distinct artwork.',
          defaultVal: -1
        }
      ]
    }
  ];

  var PURPOSE_PROFILES = {
    merch: {
      overlayTitle: 'Commercial Merch · $18 Poster Print',
      overlayBody: 'Sold in an online shop as decorative wall art or stickers without commentary.',
      f1: 'Weak for fair use: Decorative merchandise uses the artwork for the exact same visual appeal as the original poster, while earning commercial revenue.',
      f3: 'Risky: Even cropped or recolored, the recognizable core design carries the commercial value of the poster.',
      f4: 'Harms market: Directly competes with the original artist’s own poster and sticker sales.',
      takeaway: 'Visual edits alone fail. As Warhol v. Goldsmith (2023) emphasized, a new look does not rescue a commercial use that shares the same purpose as the original.'
    },
    critique: {
      overlayTitle: 'Design Critique · Exhibition Essay',
      overlayBody: 'Annotated callout: “Notice how the diagonal prism beam steers the viewer’s eye from the headline to the date.”',
      f1: 'Stronger for fair use: Uses the image as evidence in scholarly or educational visual analysis—a transformative purpose under § 107.',
      f3: 'Watch the amount: Use only the resolution or cropped detail necessary for readers to follow your visual critique.',
      f4: 'Low market harm: A low-resolution essay figure with commentary does not replace buying a full-size wall poster.',
      takeaway: 'Adding genuine visual criticism creates a new purpose—though you still must weigh resolution, size, and market substitution.'
    },
    parody: {
      overlayTitle: 'Parody · “DARKNESS & CONFUSION NIGHT”',
      overlayBody: 'Satirical poster mocking the original exhibition’s overly dramatic science-fair hype.',
      f1: 'Stronger for fair use: Parody comments directly on the original work’s style or message (Campbell v. Acuff-Rose, 1994).',
      f3: 'Necessary borrowing: Parody is allowed to conjure up enough of the original so audiences recognize what is being mocked.',
      f4: 'Distinct market: Criticism or mockery rarely substitutes for the original creator’s celebratory poster.',
      takeaway: 'True parody targets the original work itself. Simply borrowing someone else’s art to poke fun at an unrelated topic (satire) is much harder to defend.'
    },
    news: {
      overlayTitle: 'School Newspaper · Event Coverage',
      overlayBody: 'Printed beside a 400-word student article reporting on STEAM Night attendance and optics demos.',
      f1: 'Favorable context: News reporting is listed in § 107’s preamble when the poster illustrates reporting about the event itself.',
      f3: 'Keep it proportional: A small thumbnail beside original journalism uses no more than needed to identify the event.',
      f4: 'Minimal market impact: A small news thumbnail does not compete with selling commemorative posters.',
      takeaway: 'Context matters: Illustrating news coverage of an exhibition is different from republishing the artwork as a standalone download.'
    }
  };

  var CC_TIERS = [
    {
      id: 'all-rights',
      label: '© All Rights Reserved',
      title: '© All Rights Reserved (Default Copyright)',
      summary: 'Created automatically the moment an original work is fixed. Without permission or a statutory exception like fair use, others may not copy, distribute, or adapt it.',
      credit: 'Required by ethics (not permission)',
      remix: 'No (unless Fair Use)',
      commercial: 'No without license',
      shareAlike: 'N/A',
      example: 'Example: A newly released feature film, pop single, or commercial textbook.'
    },
    {
      id: 'cc-by-nc-nd',
      label: 'CC BY-NC-ND',
      title: 'CC BY-NC-ND · Attribution, NonCommercial, NoDerivatives',
      summary: 'The most restrictive Creative Commons license. Others may download and share the exact original file with credit, but cannot sell it or distribute remixes.',
      credit: 'Yes (mandatory)',
      remix: 'No (share unedited only)',
      commercial: 'No',
      shareAlike: 'No',
      example: 'Example: A photographer allowing students to embed an unedited image in a free class slideshow.'
    },
    {
      id: 'cc-by-sa',
      label: 'CC BY-SA',
      title: 'CC BY-SA · Attribution-ShareAlike',
      summary: 'Allows copying, remixing, and even commercial use—on one condition: any adapted version you publish must carry the exact same CC BY-SA license.',
      credit: 'Yes (mandatory)',
      remix: 'Yes',
      commercial: 'Yes',
      shareAlike: 'Yes (same license)',
      example: 'Example: Wikipedia articles and Wikimedia diagrams—keeping shared knowledge open as it grows.'
    },
    {
      id: 'cc-by',
      label: 'CC BY',
      title: 'CC BY · Attribution Only',
      summary: 'One of the broadest open licenses. Anyone may share, adapt, and build upon the work—even commercially—as long as they credit the creator and note changes.',
      credit: 'Yes (mandatory)',
      remix: 'Yes',
      commercial: 'Yes',
      shareAlike: 'No',
      example: 'Example: The Gutenberg Museum press (dronepicr) and data center server photos (Tony Webster) in Section 2 are licensed CC BY 2.0.'
    },
    {
      id: 'cc0-pd',
      label: 'CC0 / Public Domain',
      title: 'CC0 & Public Domain · Free Cultural Commons',
      summary: 'No copyright restrictions remain—either because the term expired (Public Domain) or the creator waived all rights worldwide (CC0).',
      credit: 'Good practice (not legally required)',
      remix: 'Yes',
      commercial: 'Yes',
      shareAlike: 'No',
      example: 'Example: The Gutenberg Bible, Bach’s 1720 manuscript, and the 1928 film Steamboat Willie.'
    }
  ];

  var BRIEF_PRESETS = {
    gutenberg: {
      asset: 'Gutenberg Bible folio photograph (Library of Congress)',
      layer: '1455 printed book + faithful U.S. government/library scan',
      basis: 'Public Domain',
      credit: 'Library of Congress · Public domain.',
      evidence: 'Printed c. 1455 (centuries past copyright) and digitized by a public institution without new creative authorship.'
    },
    press: {
      asset: 'Wooden printing press replica photo by dronepicr',
      layer: 'Modern photograph of a historical replica at Gutenberg Museum Mainz',
      basis: 'Creative Commons License',
      credit: 'Photo by dronepicr / Gutenberg Museum Mainz · CC BY 2.0.',
      evidence: 'Creator granted advance permission under CC BY 2.0; attribution, link/credit, and license status are preserved.'
    },
    film: {
      asset: '12-second lighting clip from a 2019 feature film',
      layer: 'Published commercial motion picture excerpt',
      basis: 'Fair Use (17 U.S.C. § 107)',
      credit: 'Excerpt from [Film Title] (2019), used for noncommercial classroom critique.',
      evidence: 'Factor 1: nonprofit film critique; Factor 3: 12 seconds of a 2-hour film tied strictly to analysis; Factor 4: does not substitute for viewing the film.'
    }
  };

  /* ── DOM References ──────────────────────────────────────────── */
  var scrollSvg = document.getElementById('copyrightScroll');
  var yearSlider = document.getElementById('copyrightYear');
  var stopsContainer = document.getElementById('copyrightStops');
  var durationBar = document.getElementById('copyrightDurationBar');
  var termSummary = document.getElementById('copyrightTermSummary');
  var lawTitle = document.getElementById('copyrightLawTitle');
  var lawSummary = document.getElementById('copyrightLawSummary');
  var termChip = document.getElementById('copyrightTermChip');
  var triggerChip = document.getElementById('copyrightTriggerChip');
  var lobbyChip = document.getElementById('copyrightLobbyChip');
  var publicDomainBadge = document.getElementById('publicDomainBadge');

  var pdWorkButtons = document.getElementById('pdWorkButtons');
  var pdWorkResults = document.getElementById('pdWorkResults');
  var pdWorkNote = document.getElementById('pdWorkNote');

  var ideaLab = document.getElementById('ideaExpressionLab');

  var progressPill = document.getElementById('cpy-progress');
  var fairUseCases = document.getElementById('fairUseCases');
  var fairUseFactors = document.getElementById('fairUseFactors');
  var fairUseCaseTitle = document.getElementById('fairUseCaseTitle');
  var fairUseCaseText = document.getElementById('fairUseCaseText');
  var fairUseBeam = document.getElementById('fairUseBeam');
  var fairUseLeftPan = document.getElementById('fairUseLeftPan');
  var fairUseRightPan = document.getElementById('fairUseRightPan');
  var fairUseVerdict = document.getElementById('fairUseVerdict');
  var fairUseReason = document.getElementById('fairUseReason');
  var fairUsePrecedentText = document.getElementById('fairUsePrecedentText');

  var remixArtwork = document.getElementById('remixArtwork');
  var remixOverlay = document.getElementById('remixOverlay');
  var remixVisualTools = document.getElementById('remixVisualTools');
  var remixPurposeTools = document.getElementById('remixPurposeTools');
  var remixDiagFactor1 = document.getElementById('remixDiagFactor1');
  var remixDiagFactor3 = document.getElementById('remixDiagFactor3');
  var remixDiagFactor4 = document.getElementById('remixDiagFactor4');
  var remixDiagTakeaway = document.getElementById('remixDiagTakeaway');

  var ccButtons = document.getElementById('ccButtons');
  var ccTitle = document.getElementById('ccTitle');
  var ccSummary = document.getElementById('ccSummary');
  var ccCredit = document.getElementById('ccCredit');
  var ccRemix = document.getElementById('ccRemix');
  var ccCommercial = document.getElementById('ccCommercial');
  var ccShareAlike = document.getElementById('ccShareAlike');
  var ccExample = document.getElementById('ccExample');

  var briefForm = document.getElementById('cpy-brief-form');
  var briefAsset = document.getElementById('cpy-brief-asset');
  var briefLayer = document.getElementById('cpy-brief-layer');
  var briefBasis = document.getElementById('cpy-brief-basis');
  var briefCredit = document.getElementById('cpy-brief-credit');
  var briefEvidence = document.getElementById('cpy-brief-evidence');
  var briefPreview = document.getElementById('cpy-brief-preview');
  var briefStatus = document.getElementById('cpy-brief-status');

  if (!yearSlider) return;

  /* ── 1. Statutory Timeline Chart & Controls ─────────────────── */
  var CHART_LEFT = 68;
  var CHART_RIGHT = 995;
  var CHART_TOP = 34;
  var CHART_BOTTOM = 186;
  var MAX_YRS = 125;

  function xForStop(index) {
    return CHART_LEFT + (index / (COPYRIGHT_STOPS.length - 1)) * (CHART_RIGHT - CHART_LEFT);
  }

  function yForYears(yrs) {
    return CHART_BOTTOM - (Math.min(yrs, MAX_YRS) / MAX_YRS) * (CHART_BOTTOM - CHART_TOP);
  }

  function renderTimelineChart() {
    var gridTicks = [0, 28, 56, 95, 120];
    var gridSvg = gridTicks.map(function (yr) {
      var y = yForYears(yr).toFixed(1);
      var label = yr === 120 ? 'Life+70' : yr + 'y';
      return '<line class="cpy-axis-line" x1="' + CHART_LEFT + '" y1="' + y + '" x2="' + CHART_RIGHT + '" y2="' + y + '"></line>' +
        '<text class="cpy-axis-text" x="' + (CHART_LEFT - 10) + '" y="' + (Number(y) + 4) + '" text-anchor="end">' + label + '</text>';
    }).join('');

    var x1998 = xForStop(7);
    var x2024 = xForStop(8);
    var freezeBand = '<rect class="cpy-freeze-band" x="' + x1998.toFixed(1) + '" y="' + CHART_TOP + '" width="' + (x2024 - x1998).toFixed(1) + '" height="' + (CHART_BOTTOM - CHART_TOP) + '" rx="6"></rect>' +
      '<text class="cpy-freeze-label" x="' + ((x1998 + x2024) / 2).toFixed(1) + '" y="' + (CHART_TOP + 16) + '" text-anchor="middle">1999–2018 Freeze</text>';

    var points = COPYRIGHT_STOPS.map(function (stop, index) {
      return { x: xForStop(index), y: yForYears(stop.yearsNumeric), stop: stop, index: index };
    });

    var linePath = points.map(function (pt, idx) {
      return (idx === 0 ? 'M ' : 'L ') + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1);
    }).join(' ');

    var areaPath = linePath + ' L ' + points[points.length - 1].x.toFixed(1) + ' ' + CHART_BOTTOM + ' L ' + points[0].x.toFixed(1) + ' ' + CHART_BOTTOM + ' Z';

    var nodesSvg = points.map(function (pt) {
      var labelY = pt.y > CHART_TOP + 26 ? pt.y - 17 : pt.y + 24;
      return '<g class="cpy-tl-group" data-stop-node="' + pt.index + '" tabindex="0" role="button" aria-label="' + pt.stop.title + '">' +
        '<circle class="cpy-tl-hit" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="22"></circle>' +
        '<circle class="cpy-tl-node" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="8"></circle>' +
        '<text class="cpy-tl-year" x="' + pt.x.toFixed(1) + '" y="' + labelY.toFixed(1) + '" text-anchor="middle">' + pt.stop.shortLabel + '</text>' +
      '</g>';
    }).join('');

    scrollSvg.innerHTML = gridSvg + freezeBand +
      '<path class="cpy-term-area" d="' + areaPath + '"></path>' +
      '<path class="cpy-term-path" d="' + linePath + '"></path>' +
      nodesSvg;

    scrollSvg.querySelectorAll('[data-stop-node]').forEach(function (node) {
      function selectNode() {
        yearSlider.value = node.getAttribute('data-stop-node');
        updateTimeline();
      }
      node.addEventListener('click', selectNode);
      node.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          selectNode();
        }
      });
    });
  }

  function renderTimelineButtons() {
    stopsContainer.innerHTML = COPYRIGHT_STOPS.map(function (stop, index) {
      return '<button type="button" class="cpy-pill-btn" data-stop="' + index + '" aria-pressed="false">' + stop.shortLabel + '</button>';
    }).join('');

    stopsContainer.querySelectorAll('[data-stop]').forEach(function (button) {
      button.addEventListener('click', function () {
        yearSlider.value = button.dataset.stop;
        updateTimeline();
      });
    });
  }

  function updateTimeline() {
    var activeIndex = Number(yearSlider.value);
    var stop = COPYRIGHT_STOPS[activeIndex] || COPYRIGHT_STOPS[0];

    yearSlider.setAttribute('aria-valuetext', stop.title);
    stopsContainer.querySelectorAll('[data-stop]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.stop) === activeIndex));
    });

    durationBar.style.width = stop.bar + '%';
    termSummary.textContent = stop.termSummary;
    lawTitle.textContent = stop.title;
    lawSummary.textContent = stop.summary;
    termChip.textContent = 'Term: ' + stop.termLabel;
    triggerChip.textContent = 'Trigger: ' + stop.trigger;
    lobbyChip.textContent = 'Pressure: ' + stop.lobby;

    if (stop.year === '1557') {
      publicDomainBadge.textContent = 'No public domain yet: printer guilds controlled copies indefinitely';
    } else if (stop.shortTerm) {
      publicDomainBadge.textContent = 'Short limits returned most works to the public within a generation';
    } else {
      publicDomainBadge.textContent = 'Longer terms preserve revenue longer, but delay public-domain reuse';
    }

    scrollSvg.querySelectorAll('[data-stop-node]').forEach(function (group) {
      var isMatch = Number(group.getAttribute('data-stop-node')) === activeIndex;
      group.classList.toggle('is-active', isMatch);
      var circle = group.querySelector('.cpy-tl-node');
      if (circle) {
        circle.setAttribute('r', isMatch ? '11' : '8');
      }
    });
  }

  /* ── 2. Public Domain Work Tracker ──────────────────────────── */
  var activeWorkIndex = 0;

  function renderPdTracker() {
    pdWorkButtons.innerHTML = PD_WORKS.map(function (work, idx) {
      return '<button type="button" class="cpy-pill-btn" data-pd-work="' + idx + '" aria-pressed="' + (idx === activeWorkIndex) + '">' + work.label + '</button>';
    }).join('');

    pdWorkButtons.querySelectorAll('[data-pd-work]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeWorkIndex = Number(btn.dataset.pdWork);
        renderPdTracker();
      });
    });

    var current = PD_WORKS[activeWorkIndex];
    pdWorkResults.innerHTML = current.cols.map(function (col) {
      return '<article class="cpy-pd-col">' +
        '<strong>' + col.heading + '</strong>' +
        '<span class="cpy-pd-year">' + col.year + '</span>' +
        '<p>' + col.detail + '</p>' +
      '</article>';
    }).join('');
    pdWorkNote.textContent = current.note;
  }

  /* ── 3. Idea vs. Expression Quick-Check ─────────────────────── */
  function renderIdeaExpressionLab() {
    ideaLab.innerHTML = IDEA_EXPRESSION_ITEMS.map(function (item, index) {
      return '<button type="button" class="cpy-idea-card" data-idea-index="' + index + '" aria-expanded="false">' +
        '<span class="cpy-idea-prompt">' + item.prompt + '</span>' +
        '<span class="cpy-idea-hint">Reveal legal boundary &darr;</span>' +
        '<p class="cpy-idea-answer" hidden>' +
          '<strong>Free:</strong> ' + item.freePart.replace(/^Free for everyone:\s*/i, '') + '<br />' +
          '<strong>Protected:</strong> ' + item.protectedPart.replace(/^Protected expression:\s*/i, '') +
        '</p>' +
      '</button>';
    }).join('');

    ideaLab.querySelectorAll('[data-idea-index]').forEach(function (card) {
      card.addEventListener('click', function () {
        var expanded = card.getAttribute('aria-expanded') === 'true';
        var next = !expanded;
        card.setAttribute('aria-expanded', String(next));
        var answer = card.querySelector('.cpy-idea-answer');
        var hint = card.querySelector('.cpy-idea-hint');
        if (answer) answer.hidden = !next;
        if (hint) hint.textContent = next ? 'Hide boundary ↑' : 'Reveal legal boundary ↓';
      });
    });
  }

  /* ── 4. Fair Use Judge's Bench ──────────────────────────────── */
  var fairCaseIndex = 0;
  var caseFactorValues = FAIR_USE_CASES.map(function (item) {
    var obj = {};
    item.factors.forEach(function (f) { obj[f.key] = f.defaultVal; });
    return obj;
  });
  var weighedCases = { 0: false, 1: false, 2: false, 3: false, 4: false };

  function updateBenchProgress() {
    var count = Object.values(weighedCases).filter(Boolean).length;
    if (progressPill) {
      progressPill.textContent = 'Bench cases weighed: ' + count + ' / ' + FAIR_USE_CASES.length;
    }
  }

  function renderFairUseCases() {
    fairUseCases.innerHTML = FAIR_USE_CASES.map(function (item, index) {
      var label = item.title + (weighedCases[index] ? ' ✓' : '');
      return '<button class="cpy-pill-btn" type="button" aria-pressed="' + (index === fairCaseIndex) + '" data-case-index="' + index + '">' + label + '</button>';
    }).join('');

    fairUseCases.querySelectorAll('[data-case-index]').forEach(function (button) {
      button.addEventListener('click', function () {
        fairCaseIndex = Number(button.dataset.caseIndex);
        weighedCases[fairCaseIndex] = true;
        updateBenchProgress();
        renderFairUseCases();
        renderFairUseFactors();
        updateFairUseVerdict();
      });
    });
  }

  function renderFairUseFactors() {
    var selected = FAIR_USE_CASES[fairCaseIndex];
    var currentVals = caseFactorValues[fairCaseIndex];

    fairUseCaseTitle.textContent = selected.title;
    fairUseCaseText.textContent = selected.text;
    if (fairUsePrecedentText) {
      fairUsePrecedentText.textContent = selected.precedent;
    }

    fairUseFactors.innerHTML = selected.factors.map(function (factor) {
      var val = currentVals[factor.key];
      return '<div class="cpy-factor-item">' +
        '<span class="cpy-factor-title">' + factor.label + '</span>' +
        '<div class="cpy-factor-sides">' +
          '<div class="cpy-factor-side"><strong>Owner argues</strong>' + factor.ownerArg + '</div>' +
          '<div class="cpy-factor-side"><strong>User argues</strong>' + factor.userArg + '</div>' +
        '</div>' +
        '<div class="cpy-factor-actions" role="group" aria-label="Weigh ' + factor.label + '">' +
          '<button class="cpy-btn" type="button" data-factor="' + factor.key + '" data-value="1" aria-pressed="' + (val === 1) + '">Favors fair use</button>' +
          '<button class="cpy-btn" type="button" data-factor="' + factor.key + '" data-value="0" aria-pressed="' + (val === 0) + '">Contested</button>' +
          '<button class="cpy-btn" type="button" data-factor="' + factor.key + '" data-value="-1" aria-pressed="' + (val === -1) + '">Weighs against</button>' +
        '</div>' +
      '</div>';
    }).join('');

    fairUseFactors.querySelectorAll('[data-factor]').forEach(function (button) {
      button.addEventListener('click', function () {
        var key = button.dataset.factor;
        var val = Number(button.dataset.value);
        caseFactorValues[fairCaseIndex][key] = val;
        weighedCases[fairCaseIndex] = true;
        updateBenchProgress();
        renderFairUseCases();
        renderFairUseFactors();
        updateFairUseVerdict();
      });
    });
  }

  function updateFairUseVerdict() {
    var vals = caseFactorValues[fairCaseIndex];
    var favor = 0;
    var contested = 0;
    var against = 0;
    Object.values(vals).forEach(function (v) {
      if (v > 0) favor++;
      else if (v < 0) against++;
      else contested++;
    });

    // Negative rotation tilts left (Fair Use) down; positive tilts right (Infringement) down.
    var score = (against - favor); // -4 (all fair) to +4 (all against)
    var angle = Math.max(-18, Math.min(18, score * 4.5));
    var rad = (angle * Math.PI) / 180;
    var span = 104;
    var dxL = span * (1 - Math.cos(rad));
    var dyL = -span * Math.sin(rad);
    var dxR = -span * (1 - Math.cos(rad));
    var dyR = span * Math.sin(rad);

    if (fairUseBeam) {
      fairUseBeam.style.transform = 'rotate(' + angle.toFixed(2) + 'deg)';
    }
    if (fairUseLeftPan) {
      fairUseLeftPan.style.transform = 'translate(' + dxL.toFixed(2) + 'px, ' + dyL.toFixed(2) + 'px)';
    }
    if (fairUseRightPan) {
      fairUseRightPan.style.transform = 'translate(' + dxR.toFixed(2) + 'px, ' + dyR.toFixed(2) + 'px)';
    }

    if (favor >= 3 && against === 0) {
      fairUseVerdict.textContent = 'Your argument leans toward Fair Use (' + favor + ' favor, ' + contested + ' contested)';
    } else if (against >= 3 && favor === 0) {
      fairUseVerdict.textContent = 'Your argument raises strong infringement concerns (' + against + ' against, ' + contested + ' contested)';
    } else {
      fairUseVerdict.textContent = 'Balanced / contested argument (' + favor + ' favor, ' + contested + ' contested, ' + against + ' against)';
    }

    if (vals.purpose > 0 && vals.market < 0) {
      fairUseReason.textContent = 'Tension alert: You marked Purpose as favorable, but Market Effect weighs against. Courts pay special attention when a use substitutes in an existing licensing market.';
    } else if (vals.purpose < 0 && vals.amount > 0) {
      fairUseReason.textContent = 'Note: Taking only a small amount helps, yet even brief excerpts can lose if the purpose is non-transformative commercial copying.';
    } else {
      fairUseReason.textContent = 'Remember: Courts do not tally a fixed score. Be ready to explain which factor carries the strongest evidence in this specific context.';
    }
  }

  /* ── 5. Transformation Studio ───────────────────────────────── */
  var visualState = { crop: false, filter: false, collage: false };
  var currentPurpose = 'merch';

  function updateRemixStudio() {
    if (!remixArtwork) return;
    remixArtwork.classList.toggle('is-cropped', visualState.crop);
    remixArtwork.classList.toggle('is-filtered', visualState.filter);
    remixArtwork.classList.toggle('is-collage', visualState.collage);

    var profile = PURPOSE_PROFILES[currentPurpose] || PURPOSE_PROFILES.merch;
    var activeEdits = Object.keys(visualState).filter(function (k) { return visualState[k]; });
    var editNote = activeEdits.length
      ? ' Active surface edits: ' + activeEdits.join(', ') + '.'
      : ' No visual edits applied.';

    if (remixOverlay) {
      remixOverlay.innerHTML = '<strong>' + profile.overlayTitle + '</strong>' + profile.overlayBody;
    }
    if (remixDiagFactor1) remixDiagFactor1.textContent = profile.f1 + editNote;
    if (remixDiagFactor3) remixDiagFactor3.textContent = profile.f3;
    if (remixDiagFactor4) remixDiagFactor4.textContent = profile.f4;
    if (remixDiagTakeaway) remixDiagTakeaway.textContent = profile.takeaway;
  }

  if (remixVisualTools) {
    remixVisualTools.querySelectorAll('[data-tool]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tool = btn.dataset.tool;
        visualState[tool] = !visualState[tool];
        btn.setAttribute('aria-pressed', String(visualState[tool]));
        updateRemixStudio();
      });
    });
  }

  if (remixPurposeTools) {
    remixPurposeTools.querySelectorAll('[data-purpose]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentPurpose = btn.dataset.purpose;
        remixPurposeTools.querySelectorAll('[data-purpose]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        updateRemixStudio();
      });
    });
  }

  /* ── 6. Creative Commons Spectrum ───────────────────────────── */
  var activeCcIndex = 3; // Default to CC BY

  function renderCcSpectrum() {
    if (!ccButtons) return;
    ccButtons.innerHTML = CC_TIERS.map(function (tier, idx) {
      return '<button type="button" class="cpy-pill-btn" data-cc-index="' + idx + '" aria-pressed="' + (idx === activeCcIndex) + '">' + tier.label + '</button>';
    }).join('');

    ccButtons.querySelectorAll('[data-cc-index]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeCcIndex = Number(btn.dataset.ccIndex);
        renderCcSpectrum();
      });
    });

    var tier = CC_TIERS[activeCcIndex];
    ccTitle.textContent = tier.title;
    ccSummary.textContent = tier.summary;
    ccCredit.textContent = tier.credit;
    ccRemix.textContent = tier.remix;
    ccCommercial.textContent = tier.commercial;
    ccShareAlike.textContent = tier.shareAlike;
    ccExample.textContent = tier.example;
  }

  /* ── 7. Project Reuse Clearance Brief ───────────────────────── */
  function updateBriefPreview() {
    if (!briefPreview) return;
    var asset = (briefAsset.value || '').trim() || '[Work & creator]';
    var layer = (briefLayer.value || '').trim() || '[Version or rights layer]';
    var basis = briefBasis.value || 'Public Domain';
    var credit = (briefCredit.value || '').trim() || '[Creator · License]';
    var evidence = (briefEvidence.value || '').trim() || '[Why this reuse is permitted]';

    briefPreview.textContent =
      'Reuse Clearance Brief — Work: ' + asset +
      ' | Layer: ' + layer +
      ' | Legal Basis: ' + basis +
      ' | Evidence: ' + evidence +
      ' | Credit Line: ' + credit;
  }

  document.querySelectorAll('[data-brief-preset]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var preset = BRIEF_PRESETS[btn.dataset.briefPreset];
      if (!preset) return;
      briefAsset.value = preset.asset;
      briefLayer.value = preset.layer;
      briefBasis.value = preset.basis;
      briefCredit.value = preset.credit;
      briefEvidence.value = preset.evidence;
      if (briefStatus) briefStatus.textContent = 'Loaded sample preset.';
      updateBriefPreview();
    });
  });

  if (briefForm) {
    [briefAsset, briefLayer, briefBasis, briefCredit, briefEvidence].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', updateBriefPreview);
      el.addEventListener('change', updateBriefPreview);
    });

    briefForm.addEventListener('submit', function (event) {
      event.preventDefault();
      updateBriefPreview();
      var text = briefPreview.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          if (briefStatus) briefStatus.textContent = 'Copied brief to clipboard.';
        }).catch(function () {
          if (briefStatus) briefStatus.textContent = 'Brief ready to copy from the preview box above.';
        });
      } else if (briefStatus) {
        briefStatus.textContent = 'Brief ready to copy from the preview box above.';
      }
    });

    briefForm.addEventListener('reset', function (event) {
      event.preventDefault();
      briefAsset.value = '';
      briefLayer.value = '';
      briefBasis.selectedIndex = 0;
      briefCredit.value = '';
      briefEvidence.value = '';
      if (briefStatus) briefStatus.textContent = '';
      updateBriefPreview();
    });
  }

  /* ── Initialize Everything ──────────────────────────────────── */
  renderTimelineChart();
  renderTimelineButtons();
  updateTimeline();
  yearSlider.addEventListener('input', updateTimeline);

  renderPdTracker();
  renderIdeaExpressionLab();

  updateBenchProgress();
  renderFairUseCases();
  renderFairUseFactors();
  updateFairUseVerdict();

  updateRemixStudio();
  renderCcSpectrum();
  updateBriefPreview();
}());
