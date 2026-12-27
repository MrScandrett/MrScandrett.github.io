/* Library comics catalog and classroom reading guides. */
(function () {
  'use strict';

  var root = document.getElementById('catalogComics');
  if (!root) return;

  var WANT_KEY = 'comics:want';
  var POS_KEY = 'comics:pos';
  function wc(q) { return 'https://search.worldcat.org/search?q=' + encodeURIComponent(q); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ── Catalog ── */
  // g: [minGrade, maxGrade] · kind: strip | book | graphic-novel | manga | magazine
  var SHELVES = [
    {
      id: 'stem',
      title: 'Start reading',
      blurb: 'Open a drawing study, an invention cartoon or a space adventure.',
      items: [
        {
          id: "hokusai-animals",
          artCredit: "Bird studies from Hokusai’s 1812 drawing manual. Bibliothèque nationale de France. Public domain.",
          artSource: "https://commons.wikimedia.org/wiki/File:Ryakuga_hayaoshie_-_Hokusai_-_btv1b7200132p_(15_of_54).jpg",
          t: "Hokusai’s Animal Sketches",
          by: "Katsushika Hokusai · 1812",
          g: [0, 12],
          kind: "book",
          c: "#2b5960",
          c2: "#9fd9bf",
          why: "Two pages from a Japanese drawing manual show how circles and triangles become birds and fish.",
          craft: "Trace the long-legged bird in the air, then find the same angles in the ink drawing.",
          inReader: "hokusai-animals",
          read: "comics-reader.html?comic=hokusai-animals",
          src: "Classroom reader",
        },
        {
          id: 'rube-goldberg',
          artCredit: "Rube Goldberg’s 1931 cartoon, The Self-Operating Napkin. Public domain in the United States.",
          artSource: "https://commons.wikimedia.org/wiki/File:Self-operating_napkin_(Rube_Goldberg_cartoon_with_caption).jpg",
          t: "The Self-Operating Napkin",
          by: "Rube Goldberg · 1931",
          g: [2, 12],
          inReader: "rube-goldberg",
          read: "comics-reader.html?comic=rube-goldberg",
          src: "Classroom reader",
          why: "How many steps should it take to wipe your chin? Trace a spoon, a parrot and a clock through Goldberg’s invention.",
          craft: "Follow the letters from the soup spoon to the napkin. Which link in the chain made you laugh?",
          kind: 'strip',
          c: '#6e4522',
          c2: '#d9a45b',
          lesson: { href: 'lessons/engineering/mechanical-and-civil-design/rube-goldberg.html', label: 'Explore lesson: Rube Goldberg Machines' }
        },
        {
          id: 'first-woman',
          artCredit: "Historical photograph of Buzz Aldrin on the Moon, July 1969. Neil Armstrong / NASA, AS11-40-5903. Public domain in the United States.",
          artSource: "https://www.nasa.gov/history/alsj/a11/images11.html",
          t: "First Woman: Dream to Reality",
          by: "NASA · 2021",
          why: "Fictional astronaut Callie Rodriguez and her robot work through setbacks on a lunar mission.",
          note: "Callie faces a family loss. Look for the people who help her keep going.",
          free: true,
          g: [3, 12],
          kind: 'graphic-novel',
          c: '#0b3d91',
          c2: '#64a5ff',
          read: 'https://commons.wikimedia.org/wiki/File:First_Woman_issue_1_Dream_to_Reality.pdf',
          src: 'Wikimedia Commons',
          craft: 'Notice how NASA blends realistic Artemis spacesuit and rover technical details into dramatic comic lighting.'
        },
      ]
    },
    {
      id: 'public-domain',
      title: 'Historical cartoons',
      blurb: 'Newspaper art, inventions and early comic books.',
      items: [
        {
          id: 'buster-brown-1903',
          artCredit: "R. F. Outcault, 1903 Sunday page, scan page 1. Public domain in the United States.",
          artSource: "https://commons.wikimedia.org/wiki/File:Buster_Brown_(Newspaper_Strip)_-_Year_1903.pdf",
          g: [6, 12],
          guided: true,
          note: "Historical Sunday pages feature misbehavior, punishment and period caricature. Choose one strip together before reading.",
          t: 'Buster Brown · 1903 Sunday pages',
          by: 'R. F. Outcault · 1903',
          kind: 'strip',
          c: '#8f3a1e',
          c2: '#e2a346',
          inReader: 'buster-brown-1903',
          read: 'comics-reader.html?comic=buster-brown-1903',
          src: 'Comics Reader',
          why: 'Full-color 1903 Sunday pages you can flip through page by page right inside ClassroomOS.',
          craft: 'Notice how Outcault uses big Sunday-broadsheet symmetry and a closing moral caption in the final panel.'
        },
        {
          id: 'little-nemo',
          artCredit: "Winsor McCay, final panel of the February 11, 1906 strip. Public domain in the United States.",
          artSource: "https://commons.wikimedia.org/wiki/File:Little_Nemo_1906-02-11_last_panel.jpg",
          lib: "Little Nemo in Slumberland Winsor McCay",
          guided: true,
          g: [6, 12],
          note: "Some pages use racial caricatures and frightening dream imagery. Select a page before projecting it.",
          t: 'Little Nemo in Slumberland',
          by: 'Winsor McCay · 1905–1914',
          kind: 'strip',
          c: '#234287',
          c2: '#6ea8fe',
          lesson: { href: 'lessons/humanities/history-of-copyright-law.html', label: 'Explore lesson: History of Copyright & the Public Domain' },
          why: 'Dream-world Sunday pages that invented much of comics’ visual language.',
          craft: 'Watch how McCay stretches panel height and width across the page as Nemo’s dream grows taller or tilts.'
        },
        {
          id: 'krazy-kat',
          artCredit: "George Herriman, detail of the September 7, 1918 strip. Public domain in the United States.",
          artSource: "https://commons.wikimedia.org/wiki/File:Krazy_Kat_and_Ignatz_1.png",
          lib: "Krazy Kat George Herriman",
          guided: true,
          note: "A mouse repeatedly throws a brick at the cat. Discuss how each character interprets the same action.",
          t: 'Krazy Kat',
          by: 'George Herriman · 1913–1944',
          g: [3, 12],
          kind: 'strip',
          c: '#9c4a1a',
          c2: '#f1b567',
          why: 'Surreal desert poetry in panels; a favorite of artists and poets.',
          craft: 'Look at how the Coconino County mesas change shape behind the characters between every single panel.'
        },
        {
          id: 'yellow-kid',
          lib: "Yellow Kid R F Outcault",
          guided: true,
          why: "A recurring newspaper character whose popularity helped give yellow journalism its name.",
          note: "Historical depictions of immigrant neighborhoods include caricatures. Discuss who gets to speak and how the paper portrays its subjects.",
          t: 'The Yellow Kid',
          by: 'R. F. Outcault · 1895–1898',
          g: [6, 12],
          kind: 'strip',
          c: '#8d6508',
          c2: '#f3d049',
          craft: 'Spot how dialogue sits directly on the Kid’s yellow nightshirt instead of inside separate speech balloons.'
        },
        {
          id: 'classics-illustrated',
          lib: "Classics Illustrated Moby Dick Gilberton",
          t: "Classics Illustrated: Moby Dick",
          why: "Follow Ahab’s pursuit of a whale and compare the panels with Melville’s descriptions.",
          guided: true,
          note: "Whaling scenes include harpoons and animal deaths. Choose the Moby Dick adaptation when requesting a copy.",
          by: 'Gilberton · 1941–1971',
          g: [4, 12],
          kind: 'book',
          c: '#7a2230',
          c2: '#e28895',
          craft: 'Compare how an adaptor compresses ten pages of prose description into one establishing splash panel.'
        },
        {
          id: 'true-comics',
          lib: "True Comics Parents Magazine Press",
          guided: true,
          note: "Wartime issues mix biography with propaganda. Select a specific story and discuss whose perspective it represents.",
          t: 'True Comics',
          by: 'Parents’ Magazine Press · 1941–1950',
          g: [3, 12],
          kind: 'magazine',
          c: '#2a4a78',
          c2: '#8db4ec',
          why: 'Nonfiction comic magazine about real scientists, inventors, and history.',
          craft: 'See how narrative caption boxes anchor factual timelines while portraits and scenes bring history alive.'
        }
      ]
    },
    {
      id: 'strips',
      title: 'Newspaper strips',
      blurb: 'The daily strips generations grew up with. Find a print collection at your library.',
      items: [
        {
          id: 'peanuts',
          lib: "Peanuts Charles Schulz",
          t: 'Peanuts',
          by: 'Charles M. Schulz · 1950–2000',
          g: [0, 12],
          kind: 'strip',
          c: '#99640b',
          c2: '#f6c344',
          why: 'Charlie Brown, Snoopy, and the gang: big feelings in four panels.',
          craft: 'Study Schulz’s nervous pen line and how a silent third panel sets up the emotional beat of panel four.'
        },
        {
          id: 'calvin-and-hobbes',
          lib: "Calvin and Hobbes Bill Watterson",
          t: 'Calvin and Hobbes',
          by: 'Bill Watterson · 1985–1995',
          g: [2, 12],
          kind: 'strip',
          c: '#a83420',
          c2: '#f38c5e',
          why: 'Imagination, science, and philosophy with a boy and his tiger.',
          craft: 'Notice how Watterson switches from simple ink silhouettes to full-watercolor fantasy when Calvin daydreams.'
        },
        {
          id: 'garfield',
          lib: "Garfield Jim Davis",
          t: 'Garfield',
          by: 'Jim Davis · 1978–',
          g: [0, 12],
          kind: 'strip',
          c: '#a85708',
          c2: '#ffb048',
          why: 'The lasagna-loving cat; a great model for timing a three-panel gag.',
          craft: 'Watch the classic 3-beat rhythm: setup in panel 1, pause/reaction in panel 2, punchline in panel 3.'
        },
        {
          id: 'foxtrot',
          lib: "FoxTrot Bill Amend",
          t: 'Foxtrot',
          by: 'Bill Amend · 1988–',
          g: [4, 12],
          kind: 'strip',
          c: '#356029',
          c2: '#89cf6d',
          why: 'Jason Fox’s math, coding, and science jokes make it a STEAM classroom favorite.',
          craft: 'See how real equations, Python snippets, and physics diagrams become visual punchlines.'
        },
        {
          id: 'phoebe',
          edition: 'https://www.simonandschuster.com/books/Phoebe-and-Her-Unicorn/Dana-Simpson/9781449446208',
          note: "The unicorn uses fictional magic. The friends also work through vanity and teasing.",
          lib: "Phoebe and Her Unicorn Dana Simpson",
          t: 'Phoebe and Her Unicorn',
          by: 'Dana Simpson · 2012–',
          g: [2, 8],
          kind: 'strip',
          c: '#743d8f',
          c2: '#da9cf7',
          why: 'Friendship strip with a vain, wonderful unicorn.',
          craft: 'Look at character contrast: expressive cartoon faces paired with deadpan dialogue timing.'
        }
      ]
    },
    {
      id: 'world-manga',
      title: 'Manga & global comics',
      blurb: 'Explore Japanese drawing and manga alongside European adventures.',
      items: [
        {
          id: 'hokusai-manga-1',
          artCredit: "Katsushika Hokusai, Hokusai Manga, volume 1, scan page 8. Public domain.",
          artSource: "https://commons.wikimedia.org/wiki/File:Hokusai_manga_-_(the_sketchbooks_of_Hokusai)_(IA_hokusaimangathes01kats).pdf",
          g: [9, 12],
          guided: true,
          note: "This full historical sketchbook includes human figure studies. Preview the plates you plan to share. The animal drawing selection is available separately.",
          t: 'Hokusai Manga · Volume 1 (1814)',
          by: 'Katsushika Hokusai · 1814',
          kind: 'manga',
          rtl: true,
          c: '#1f4c70',
          c2: '#7dc4ef',
          inReader: 'hokusai-manga-1',
          read: 'comics-reader.html?comic=hokusai-manga-1',
          src: 'Comics Reader',
          lesson: { href: 'lessons/2d-design/pioneers/katsushika-hokusai.html', label: 'Explore lesson: Katsushika Hokusai' },
          why: 'Woodblock-printed sketchbooks of figures, animals, and motion — read right-to-left in the Comics Reader.',
          craft: 'Notice how Hokusai captures dynamic motion with clean brush contours and dense grid layouts on each spread.'
        },
        {
          id: 'tintin',
          edition: 'https://www.hachettebookgroup.com/titles/herge/explorers-on-the-moon/9780316358460/',
          t: "Explorers on the Moon",
          lib: "Explorers on the Moon Hergé",
          g: [6, 12],
          guided: true,
          note: "Includes an armed confrontation and a character sacrificing his life. Discuss responsibility for the crew.",
          why: "Tintin’s crew explores the Moon and faces a dangerous journey home.",
          by: 'Hergé · 1929–1976',
          kind: 'book',
          c: '#19508f',
          c2: '#75b7ff',
          craft: 'Study Hergé’s ligne claire (“clear line”) style: uniform ink weight with zero cross-hatching, flat colors, and readable silhouettes.'
        },
        {
          id: 'asterix',
          note: "Slapstick fighting and a fictional magic potion feature in the village’s adventures.",
          t: 'Asterix',
          by: 'Goscinny & Uderzo · 1959–',
          g: [3, 12],
          kind: 'book',
          c: '#a3281b',
          c2: '#f48668',
          lib: 'Asterix Goscinny Uderzo',
          why: 'French wordplay and Roman history with an indomitable Gaulish village.',
          craft: 'Watch how Uderzo draws Roman armor and comic action with lively squash-and-stretch exaggeration.'
        },
        {
          id: 'chis-sweet-home',
          edition: 'https://kodansha.us/series/chis-sweet-home/volume-1/',
          note: "Start with the kitten’s face. What tells you she feels lost, curious or safe? Follow the reading direction printed in your edition.",
          t: 'Chi’s Sweet Home',
          by: 'Kanata Konami · 2004–2015',
          g: [0, 5],
          kind: 'manga',
          c: '#99581a',
          c2: '#f7c488',
          lib: 'Chi\'s Sweet Home Kanata Konami',
          why: 'Gentle full-color manga following a lost kitten adopted by a loving family — great for first-time manga readers.',
          craft: 'Notice how every chapter tells a complete emotional story from a kitten’s eye-level camera angle.'
        },
        {
          id: 'yotsuba',
          edition: 'https://yenpress.com/titles/9780316073875-yotsuba-vol-1',
          t: 'Yotsuba&!',
          by: 'Kiyohiko Azuma · 2003–',
          g: [2, 8],
          kind: 'manga',
          rtl: true,
          c: '#2f6e39',
          c2: '#8ade8e',
          lib: 'Yotsuba Kiyohiko Azuma',
          why: 'Curious five-year-old Yotsuba discovers everyday wonders like cicadas, air conditioners, and camping.',
          craft: 'Look at Azuma’s expressive reaction faces and crisp real-world backgrounds that make ordinary neighborhoods feel magical.'
        },
        {
          id: 'doraemon',
          guided: true,
          note: "Some stories use bullying, bathroom humor or embarrassment as a punchline. Select an episode before assigning it.",
          t: 'Doraemon',
          by: 'Fujiko F. Fujio · 1969–1996',
          g: [1, 8],
          kind: 'manga',
          rtl: true,
          c: '#185fa3',
          c2: '#6ec4ff',
          lib: 'Doraemon Fujiko F Fujio',
          why: 'A robotic cat from the future pulls inventive gadgets out of a four-dimensional pocket.',
          craft: 'Follow the reliable inventor’s story formula: problem → whimsical gadget → unexpected consequence.'
        },
        {
          id: 'astro-boy',
          guided: true,
          note: "Includes the death of a child and battles involving robots. Discuss how a community treats an outsider.",
          t: 'Astro Boy',
          by: 'Osamu Tezuka · 1952–1968',
          g: [3, 10],
          kind: 'manga',
          rtl: true,
          c: '#8f2424',
          c2: '#f27979',
          lib: 'Astro Boy Osamu Tezuka',
          why: 'Tezuka’s landmark sci-fi manga about a kindhearted robot boy navigating human society.',
          craft: 'Notice Tezuka’s “cinematic” pacing — zooming from wide cityscapes into close-ups across multiple panels.'
        }
      ]
    },
    {
      id: 'books',
      title: 'Comic books & series',
      blurb: 'Landmark series to borrow from your school or public library.',
      items: [
        {
          id: 'uncle-scrooge',
          guided: true,
          note: "Older adventures can caricature cultures the travelers encounter. Preview the particular story.",
          t: 'Uncle Scrooge & Donald Duck',
          by: 'Carl Barks · 1947–1966',
          g: [1, 12],
          kind: 'book',
          c: '#185c8c',
          c2: '#7bc6f7',
          lib: 'Carl Barks Uncle Scrooge library',
          lesson: { href: 'lessons/2d-design/pioneers/walt-disney.html', label: 'Explore lesson: Walt Disney’s Publishing & Studio Flywheel' },
          why: 'Treasure-hunting adventures that directly inspired Indiana Jones and DuckTales.',
          craft: 'Watch how Barks grounds wacky duck characters in painstakingly researched geography, ships, and physics.'
        },
        {
          id: 'archie',
          t: "Classic Archie digests",
          g: [6, 12],
          guided: true,
          note: "Teen dating and jealousy drive many jokes. Select a classic humor digest. Other Archie lines include horror.",
          by: 'Archie Comics · 1941–',
          kind: 'magazine',
          c: '#a6142c',
          c2: '#f77d91',
          lib: 'Archie comics digest',
          why: 'Riverdale’s teen comedy, sold in pocket digests at checkout counters for 80 years.',
          craft: 'Study how clean 5-page gag stories open with a clear premise and land cleanly on the bottom-right corner.'
        },
        {
          id: "action-bible",
          t: "The Action Bible",
          by: "Illustrated by Sergio Cariello · 2020 edition",
          g: [4, 12],
          kind: "graphic-novel",
          c: "#2b5960",
          c2: "#9fd9bf",
          why: "A comic retelling of biblical narratives, arranged in chronological order.",
          craft: "Read a scene beside the same passage in Scripture. Which details come from the text, and which did the illustrator supply?",
          lib: "The Action Bible Sergio Cariello 2020",
          guided: true,
          note: "Battles and the crucifixion are illustrated. Select the passage for your class before sharing.",
          guide: "https://davidccook.org/books/the-action-bible/"
        },
        {
          id: 'bone',
          guided: true,
          note: "Fantasy monsters, danger and battles grow more intense across the series. Preview the chosen volume.",
          t: 'Bone',
          by: 'Jeff Smith · 1991–2004',
          g: [3, 12],
          kind: 'graphic-novel',
          c: '#265930',
          c2: '#7ad489',
          lib: 'Bone Jeff Smith',
          why: 'Epic fantasy with cartoon cousins; a beloved gateway series for reluctant readers.',
          craft: 'Notice how Jeff Smith blends round, bouncy cartoon characters with realistic medieval backgrounds and dramatic shadows.'
        },
        {
          id: 'ms-marvel',
          edition: 'https://www.penguinrandomhouse.com/books/694386/ms-marvel-vol-1-no-normal-by-g-willow-wilson/9780785190219/',
          note: "Kamala is a Muslim teenager. Family expectations, faith and superhero fights shape her choices.",
          t: 'Ms. Marvel: No Normal',
          by: 'G. Willow Wilson & Adrian Alphona · 2014',
          g: [7, 12],
          kind: 'book',
          c: '#991234',
          c2: '#ff7d9d',
          lib: 'Ms. Marvel No Normal',
          why: 'Kamala Khan, a Jersey City teen, balances family, school, and sudden shapeshifting powers.',
          craft: 'Look for funny visual gags hidden inside background signs, storefront names, and notebook doodles.'
        },
        {
          id: 'superman-batman',
          t: "Superman Adventures",
          by: "DC Comics · 1996–2002",
          lib: "Superman Adventures volume 1 Scott McCloud Paul Dini",
          why: "Animated-series adventures in which Superman protects the people of Metropolis.",
          note: "Superhero fights and threats to bystanders. Ask what Superman does to protect someone smaller.",
          g: [3, 12],
          kind: 'book',
          c: '#18408a',
          c2: '#78aaff',
          craft: 'Compare animated-style geometric silhouettes and strong silhouette contrast in night vs. daylight scenes.'
        }
      ]
    },
    {
      id: 'graphic-novels',
      title: 'Modern graphic novels for young readers',
      blurb: 'Memoir, fantasy and science told in panels.',
      items: [
        {
          id: 'dog-man',
          edition: 'https://www.scholastic.com/newsroom/online-press-kits/world-of-dav-pilkey.html',
          note: "Cartoon fights and bathroom jokes. Ask which character shows kindness when someone makes a mistake.",
          t: 'Dog Man',
          by: 'Dav Pilkey · 2016–',
          g: [1, 5],
          kind: 'graphic-novel',
          c: '#1e5ca8',
          c2: '#72b7ff',
          lib: 'Dog Man Dav Pilkey',
          why: 'Silly, kind, and built to get brand-new readers turning pages fast.',
          craft: 'See how Pilkey mimics a kid’s stapled marker comic — proving great storytelling matters more than fancy tools.'
        },
        {
          id: 'hilda',
          note: "Trolls, giants and other creatures come from folklore. Ask how Hilda treats someone she initially fears.",
          t: 'Hilda',
          by: 'Luke Pearson · 2010–',
          g: [1, 6],
          kind: 'graphic-novel',
          c: '#216c8a',
          c2: '#7fd6f5',
          lib: 'Hilda Luke Pearson',
          why: 'A fearless girl explores a Scandinavian-inspired world of trolls, giants, and hidden folk.',
          craft: 'Observe the muted 4-color palette — teal, rust, ochre, and cream — that gives every page a cozy Nordic feel.'
        },
        {
          id: 'amulet',
          t: "Amulet: The Stonekeeper",
          by: "Kazu Kibuishi · 2008",
          lib: "Amulet The Stonekeeper Kazu Kibuishi",
          guided: true,
          note: "The story opens with a parent’s death and later puts the children’s mother in danger. Includes magic and frightening creatures.",
          g: [3, 8],
          kind: 'graphic-novel',
          c: '#35336e',
          c2: '#9a96f5',
          why: 'Fantasy quest with gorgeous, cinematic art and glowing mechanical worlds.',
          craft: 'Watch how Kibuishi uses atmospheric lighting and wide cinematic letterbox panels to pace quiet vs. action scenes.'
        },
        {
          id: 'smile',
          note: "A dental injury, teasing and friendship struggles are central to the memoir.",
          t: 'Smile',
          by: 'Raina Telgemeier · 2010',
          g: [3, 8],
          kind: 'graphic-novel',
          c: '#a82c56',
          c2: '#ff8fb4',
          lib: 'Smile Raina Telgemeier',
          why: 'A true story about braces, friendship, earthquakes, and surviving middle school.',
          craft: 'Notice how clear body posture and eyebrow expressions communicate embarrassment and relief without extra narration.'
        },
        {
          id: 'el-deafo',
          edition: 'https://www.abramsbooks.com/product/el-deafo_9781419712173/',
          note: "Cece describes hearing loss, loneliness and friendship. Ask when a classmate listens to what she needs.",
          t: 'El Deafo',
          by: 'Cece Bell · 2014',
          g: [2, 7],
          kind: 'graphic-novel',
          c: '#3e7830',
          c2: '#93de7f',
          award: 'Newbery Honor',
          lib: 'El Deafo Cece Bell',
          why: 'Newbery Honor memoir about growing up deaf, with a superhero hearing-aid persona.',
          craft: 'Look at how Bell changes speech-bubble outlines (faint gray, scrambled, or bold) so readers experience how sound feels.'
        },
        {
          id: 'new-kid',
          note: "Jordan encounters racial stereotyping and exclusion at school. Notice who makes room for him.",
          t: 'New Kid',
          by: 'Jerry Craft · 2019',
          g: [4, 8],
          kind: 'graphic-novel',
          c: '#9c5d10',
          c2: '#f7bf63',
          award: 'Newbery Medal',
          lib: 'New Kid Jerry Craft',
          why: 'First graphic novel to win the Newbery Medal, starring Jordan Banks, an aspiring cartoonist.',
          craft: 'Spot Jordan’s pencil sketchbook pages tucked between chapters to reveal thoughts he doesn’t say out loud.'
        },
        {
          id: 'science-comics',
          t: 'Science Comics',
          by: 'First Second · 2016–',
          g: [3, 8],
          kind: 'graphic-novel',
          c: '#a83d19',
          c2: '#ff986b',
          lib: 'Science Comics First Second',
          why: 'Nonfiction series on volcanoes, coral reefs, robots, bridges, dogs, and more.',
          craft: 'See how turning a volcano, bat, or robot into a tour guide turns complex science diagrams into memorable stories.'
        },
        {
          id: 'american-born-chinese',
          guided: true,
          note: "The Monkey King fable appears alongside deliberately hurtful racial caricatures. Discuss how the author uses exaggeration to confront prejudice.",
          guide: "https://academic.macmillan.com/academictrade/9781250811899/americanbornchinese/",
          t: 'American Born Chinese',
          by: 'Gene Luen Yang · 2006',
          g: [7, 12],
          kind: 'graphic-novel',
          c: '#99221e',
          c2: '#f27b74',
          award: 'Printz Award',
          lib: 'American Born Chinese Gene Luen Yang',
          why: 'Printz Award winner weaving three parallel storylines about identity, myth, and belonging.',
          craft: 'Notice how Yang subtly shifts line style and page layout across its three interwoven storylines until they converge.'
        },
        {
          id: 'march',
          edition: 'https://www.penguinrandomhouse.com/books/560278/march-book-one-by-john-lewis-andrew-aydin-nate-powell/paperback/',
          t: "March: Book One",
          by: "John Lewis, Andrew Aydin & Nate Powell · 2013",
          lib: "9781603093002",
          guided: true,
          note: "Includes racist language and violence against peaceful protesters. Discuss how Lewis’s faith shaped his practice of nonviolence.",
          why: "Lewis recalls growing up in Alabama and organizing Nashville lunch-counter sit-ins.",
          guide: "https://images.penguinrandomhouse.com/teachers_guides/9781603093002.pdf",
          g: [8, 12],
          kind: 'graphic-novel',
          c: '#262930',
          c2: '#a4abb8',
          craft: 'Look at how Powell uses stark black-and-white ink washes and hand-drawn sound lettering to convey historical weight.'
        }
      ]
    },
    {
      id: 'magazines',
      title: 'Comic magazines for kids',
      blurb: 'Magazines that carry comics alongside puzzles, wildlife, science, and stories.',
      items: [
        {
          id: 'highlights',
          lib: "Highlights for Children Goofus and Gallant",
          t: 'Highlights for Children',
          by: '1946–',
          g: [0, 6],
          kind: 'magazine',
          c: '#005e9c',
          c2: '#66c2ff',
          why: 'Home of Goofus and Gallant, Hidden Pictures, and the Timbertoes.',
          craft: 'Compare side-by-side two-panel contrast strips designed for instant comprehension by early readers.'
        },
        {
          id: 'ranger-rick',
          lib: "Ranger Rick National Wildlife Federation",
          t: 'Ranger Rick',
          by: 'National Wildlife Federation · 1967–',
          g: [1, 7],
          kind: 'magazine',
          c: '#2e6b29',
          c2: '#85db7b',
          why: 'Wildlife science with a raccoon guide and outdoor comic adventures.',
          craft: 'Notice how field-guide facts and habitat accuracy sit seamlessly inside animal character dialogue.'
        },
        {
          id: 'walt-disney-comics',
          guided: true,
          note: "These anthologies vary by issue and era. Preview the chosen story for dated caricatures.",
          t: 'Walt Disney’s Comics and Stories',
          by: 'Dell / Gold Key / others · 1940–',
          g: [0, 12],
          kind: 'magazine',
          c: '#18508c',
          c2: '#7abaff',
          lib: 'Walt Disney\'s Comics and Stories',
          lesson: { href: 'lessons/2d-design/pioneers/walt-disney.html', label: 'Explore lesson: Walt Disney & the Studio Flywheel' },
          why: 'One of the best-selling comic anthology magazines ever published.',
          craft: 'Study how anthology magazines balance 10-page lead stories with 1-page gag fillers to keep pacing lively.'
        },
        {
          id: 'nickelodeon-mag',
          t: 'Nickelodeon Magazine (archive)',
          by: '1993–2009',
          g: [3, 8],
          kind: 'magazine',
          c: '#b55200',
          c2: '#ffa347',
          lib: 'Nickelodeon Magazine comics',
          why: 'Each issue featured an eclectic comics section by indie cartoonists; search library anthologies.',
          craft: 'See how different artists drawing side-by-side in one anthology showcase wildly different line weights and humor.'
        },
        {
          id: 'boys-life',
          artCredit: "Cover of the March 1911 issue of Boys’ Life. Public domain in the United States.",
          artSource: "https://commons.wikimedia.org/wiki/File:BoysLifeMarch1911.png",
          lib: "Boys’ Life Boy Scouts of America magazine",
          guided: true,
          note: "Issues span many decades. Select the outdoor skills strip before sharing an issue.",
          t: 'Boys’ Life / Scout Life comics',
          by: 'Scouts of America · 1911–',
          g: [3, 10],
          kind: 'magazine',
          c: '#5a4a2a',
          c2: '#d6bc84',
          why: 'Look for illustrated outdoor skills and adventure stories in a library back issue.',
          craft: 'Look at step-by-step instructional comic strips that teach knots, camp craft, and first aid visually.'
        }
      ]
    }
  ];

  var KIND = {
    strip: 'Comic strip',
    book: 'Comic book',
    'graphic-novel': 'Graphic novel',
    manga: 'Manga',
    magazine: 'Comic magazine'
  };

  var CHIPS = [
    { id: 'all', label: 'All comics' },
    { id: 'free', label: 'Read free' },
    { id: 'reader', label: 'In reader' },
    { id: 'strip', label: 'Strips' },
    { id: 'book', label: 'Comic books' },
    { id: 'graphic-novel', label: 'Graphic novels' },
    { id: 'manga', label: 'Manga' },
    { id: 'magazine', label: 'Magazines' },
    { id: 'saved', label: 'My list' }
  ];

  var catalogNumber = 0;
  var byId = {};
  var shelfById = {};
  SHELVES.forEach(function (s) {
    shelfById[s.id] = s;
    s.items.forEach(function (it) {
      it.number = String(++catalogNumber).padStart(3, "0");
      it.shelfId = s.id;
      it.shelfTitle = s.title;
      byId[it.id] = it;
    });
  });

  function readStorage(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeStorage(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* ignore */ }
  }

  function getWantList() {
    var list = readStorage(WANT_KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function isWanted(id) {
    return getWantList().indexOf(id) !== -1;
  }

  function toggleWant(id) {
    var list = getWantList();
    var next = list.indexOf(id) !== -1 ? list.filter(function (x) { return x !== id; }) : list.concat([id]);
    writeStorage(WANT_KEY, next);
    return next;
  }

  function getReaderPos() {
    var pos = readStorage(POS_KEY, {});
    return pos && typeof pos === 'object' ? pos : {};
  }

  function gradeLabel(g) {
    var f = function (n) { return n === 0 ? 'K' : String(n); };
    return g[0] === g[1] ? 'Grade ' + f(g[0]) : 'Grades ' + f(g[0]) + '–' + f(g[1]);
  }

  // Editorial cover lines, separate from the published titles.
  var coverLines = {
    'yellow-kid': 'Extra!', 'classics-illustrated': 'Splash!', 'true-comics': 'History',
    peanuts: 'Sigh…', 'calvin-and-hobbes': 'Pounce!', garfield: 'Zzz…', foxtrot: 'Click!',
    phoebe: 'Sparkle!', tintin: 'Liftoff!', asterix: 'Bonk!', 'chis-sweet-home': 'Mew!',
    yotsuba: 'Wow!', doraemon: 'Pop!', 'astro-boy': 'Zoom!', 'uncle-scrooge': 'Clink!',
    archie: 'Oops!', 'action-bible': 'Faith', bone: 'Gulp!', 'ms-marvel': 'Stretch!',
    'superman-batman': 'Whoosh!', 'dog-man': 'Woof!', hilda: 'Explore!', amulet: 'Magic',
    smile: 'Grin!', 'el-deafo': 'Listen!', 'new-kid': 'Day one', 'science-comics': 'Why?',
    'american-born-chinese': 'Identity', march: 'Justice', highlights: 'Find it!',
    'ranger-rick': 'Wild!', 'walt-disney-comics': 'Quack!', 'nickelodeon-mag': 'Splat!'
  };

  function cover(it, size) {
    var saved = it.inReader && getReaderPos()[it.inReader];
    var progress = saved && saved.count ? Math.min(1, (saved.page + 1) / saved.count) : 0;
    var style = '--lc-c:' + it.c + ';--lc-c2:' + it.c2;
    var title = it.t.replace(/ \(archive\)$/, '');
    var longest = Math.max.apply(null, title.split(/\s+/).map(function (word) { return word.length; }));
    var scale = Math.min(22, 115 / longest, title.length > 22 ? 10 : title.length > 13 ? 13 : 22);
    var art = it.artSource
      ? '<img src="assets/images/comics/thumbnails/' + esc(it.id) + '.webp" alt="" loading="lazy" decoding="async" data-lc-fallback>'
      : '';

    return '<span class="lc-cover lc-thumbnail lc-cover--' + size + '" style="' + style + '" aria-hidden="true">' +
      '<span class="lc-jacket" style="--type:' + scale + 'cqi">' +
        '<span class="lc-imprint">' + esc(KIND[it.kind]) + ' <b>№ ' + it.number + '</b></span>' +
        '<span class="lc-lettering">' + esc(title) + '</span>' +
        '<span class="lc-panel"><b>' + esc(coverLines[it.id] || 'Archive') + '</b></span>' +
        '<span class="lc-byline">' + esc(it.by.split('·')[0].trim()) + '</span>' +
      '</span>' + art +
      (progress ? '<span class="lc-cover-progress" style="--p:' + progress + '"></span>' : '') +
    '</span>';
  }

  function artworkCredit(it) {
    if (!it.artSource) {
      var edition = it.edition ? ' <a href="' + esc(it.edition) + '" target="_blank" rel="noopener noreferrer">Publisher artwork ↗</a>' : '';
      return '<p class="lc-art-credit">Library-designed cover.' + edition + '</p>';
    }
    return '<p class="lc-art-credit">' + esc(it.artCredit) + ' <a href="' + esc(it.artSource) +
      '" target="_blank" rel="noopener noreferrer">Image source ↗</a></p>';
  }

  /* ── State ── */
  var grade = 'all';
  try {
    var lastGrade = sessionStorage.getItem('comics:grade');
    if (/^(?:[0-9]|1[0-2])$/.test(lastGrade)) grade = lastGrade;
  } catch (e) { /* storage unavailable */ }
  var guided = false;
  var chip = 'all';
  var query = '';
  var shelfView = null;


  function syncShelfHash() {
    var match = location.hash.match(/^#comics-([a-z-]+)$/);
    if (match && shelfById[match[1]]) shelfView = match[1];
    else shelfView = null;
  }
  syncShelfHash();

  /* ── Card ── */
  function card(it) {
    var pos = getReaderPos();
    var prog = it.inReader && pos[it.inReader] ? pos[it.inReader] : null;
    var saved = isWanted(it.id);
    var actionText = it.inReader
      ? (prog ? 'Continue · p. ' + (prog.page + 1) : (it.guided ? 'Preview historical scan' : 'Read here'))
      : (it.read ? 'Read at ' + it.src : 'Find at a library');

    return '<li class="lc-card">' +
      '<button type="button" class="lc-card-btn" data-lc-id="' + esc(it.id) + '" aria-label="' + esc(it.t + ', ' + it.by + ', ' + gradeLabel(it.g) + (it.guided ? ', read together' : '')) + '">' +
        cover(it, 'card') +
        '<span class="lc-card-meta" aria-hidden="true">' +
          '<strong class="lc-card-title">' + esc(it.t) + '</strong>' +
          '<small class="lc-card-by">' + esc(it.by.split('·')[0].trim()) + '</small>' +
          '<span class="lc-card-pills">' +
            '<span class="lc-pill">' + esc(gradeLabel(it.g)) + '</span>' +
            (it.guided ? '<span class="lc-pill">Teacher-guided</span>' : '') +
            (saved ? '<span class="lc-pill lc-pill--saved">Saved</span>' : '') +
          '</span>' +
          '<span class="lc-card-sub">' + esc(actionText) + '</span>' +
        '</span>' +
      '</button>' +
    '</li>';
  }

  /* ── Filtering ── */
  function matches(it, q, wantSet) {
    if (it.guided && !guided) return false;
    if (grade !== 'all' && (+grade < it.g[0] || +grade > it.g[1])) return false;
    if (chip === 'free' && !(it.free || it.inReader)) return false;
    else if (chip === 'reader' && !it.inReader) return false;
    else if (chip === 'saved' && !wantSet[it.id]) return false;
    else if (KIND[chip] && it.kind !== chip) return false;

    if (!q) return true;
    var hay = [it.t, it.by, it.note || '', it.why, it.craft, KIND[it.kind], it.award || '', it.src || '', it.rtl ? 'rtl right to left manga' : ''].join(' ').toLowerCase();
    return q.split(/\s+/).every(function (term) { return hay.indexOf(term) !== -1; });
  }

  function updateChipCounts() {
    var wantCount = getWantList().filter(function (id) { return byId[id]; }).length;
    var savedBtn = root.querySelector('#lcFilter option[value="saved"]');
    if (savedBtn) {
      savedBtn.textContent = wantCount ? 'My list (' + wantCount + ')' : 'My list';
    }
  }

  function updateScrollButtons() {
    root.querySelectorAll('.lc-shelf').forEach(function (sec) {
      var row = sec.querySelector('.lc-row');
      var prev = sec.querySelector('.lc-scroll-prev');
      var next = sec.querySelector('.lc-scroll-next');
      if (!row || !prev || !next) return;
      var maxScroll = row.scrollWidth - row.clientWidth;
      var hasOverflow = maxScroll > 8;
      prev.hidden = !hasOverflow;
      next.hidden = !hasOverflow;
      if (hasOverflow) {
        prev.disabled = row.scrollLeft <= 4;
        next.disabled = row.scrollLeft >= maxScroll - 4;
      }
    });
  }

  function readerUrl(url) {
    if (grade === 'all') return url;
    return url + (url.includes('?') ? '&' : '?') + 'grade=' + grade;
  }

  function render() {
    root.querySelector('.lc-spot-open-all').href = readerUrl('comics-reader.html');
    updateChipCounts();
    var q = query.trim().toLowerCase();
    var wantSet = {};
    getWantList().forEach(function (id) { wantSet[id] = true; });

    var clearBtn = root.querySelector('.lc-search-clear');
    if (clearBtn) clearBtn.hidden = !query;

    var resetBtn = root.querySelector('.lc-reset');
    var isFiltered = chip !== 'all' || !!q;
    if (resetBtn) resetBtn.hidden = !isFiltered;

    var container = root.querySelector('.lc-shelves');
    var total = 0;

    if (shelfView && shelfById[shelfView] && !q && chip === 'all') {
      var targetShelf = shelfById[shelfView];
      var shelfItems = targetShelf.items.filter(function (it) { return matches(it, '', wantSet); });
      total = shelfItems.length;
      container.innerHTML =
        '<div class="lc-page-bar">' +
          '<button type="button" class="lc-back" data-lc-back aria-label="Back to all comic shelves">‹</button>' +
          '<div>' +
            '<h3 class="lc-page-title">' + esc(targetShelf.title) + '</h3>' +
            '<p class="lc-page-blurb">' + esc(targetShelf.blurb) + ' · ' + total + (total === 1 ? ' title' : ' titles') + '</p>' +
          '</div>' +
        '</div>' +
        (total
          ? '<ul class="lc-grid">' + shelfItems.map(card).join('') + '</ul>'
          : '<div class="lc-empty"><p>No titles match your choices on this shelf. For historical collections, choose a grade and turn on teacher-guided titles.</p><button type="button" class="lc-btn-inline" data-lc-reset>Back to shelves</button></div>');
      root.querySelector('.lc-count').textContent = total + (total === 1 ? ' title' : ' titles');
      return;
    }

    if (q || chip !== 'all') {
      var hits = [];
      SHELVES.forEach(function (s) {
        s.items.forEach(function (it) {
          if (matches(it, q, wantSet)) hits.push(it);
        });
      });
      total = hits.length;
      if (total) {
        container.innerHTML =
          '<div class="lc-results">' +
            '<ul class="lc-grid">' + hits.map(card).join('') + '</ul>' +
          '</div>';
      } else {
        var emptyMsg = chip === 'saved'
          ? 'No saved comics match these choices. Open a title and choose “Want to Read” to save it on this device.'
          : 'No comics match. Try another title, grade or format.';
        container.innerHTML =
          '<div class="lc-empty">' +
            '<p>' + esc(emptyMsg) + '</p>' +
            '<button type="button" class="lc-btn-inline" data-lc-reset>Clear search &amp; format</button>' +
          '</div>';
      }
      root.querySelector('.lc-count').textContent = total + (total === 1 ? ' comic' : ' comics');
      return;
    }

    var html = SHELVES.map(function (s) {
      var items = s.items.filter(function (it) { return matches(it, '', wantSet); });
      total += items.length;
      if (!items.length) return '';
      return '<section class="lc-shelf' + (s.id === 'stem' ? ' lc-start' : '') + '" aria-labelledby="lc-' + s.id + '">' +
        '<div class="lc-shelf-bar">' +
          '<button type="button" class="lc-shelf-head" data-lc-shelf="' + esc(s.id) + '" aria-label="See all ' + items.length + ' in ' + esc(s.title) + '">' +
            '<h3 id="lc-' + s.id + '">' + esc(s.title) + '</h3>' +
            '<span class="lc-chev" aria-hidden="true">›</span>' +
            '<span class="lc-shelf-count">' + items.length + '</span>' +
          '</button>' +
          '<div class="lc-scroll-btns" aria-label="Scroll shelf">' +
            '<button type="button" class="lc-scroll-btn lc-scroll-prev" aria-label="Scroll ' + esc(s.title) + ' left" hidden>‹</button>' +
            '<button type="button" class="lc-scroll-btn lc-scroll-next" aria-label="Scroll ' + esc(s.title) + ' right" hidden>›</button>' +
          '</div>' +
        '</div>' +
        '<p class="lc-shelf-blurb">' + esc(s.blurb) + '</p>' +
        '<ul class="lc-row">' + items.map(card).join('') + '</ul>' +
      '</section>';
    }).join('');

    container.innerHTML = html || '<div class="lc-empty"><p>No comics match. Try another grade.</p><button type="button" class="lc-btn-inline" data-lc-reset>Clear search &amp; format</button></div>';
    root.querySelector('.lc-count').textContent = total + (total === 1 ? ' comic' : ' comics');
    requestAnimationFrame(updateScrollButtons);
  }

  /* ── Detail Sheet (<dialog class="lc-sheet">) ── */
  var sheet = document.createElement('dialog');
  sheet.className = 'lc-sheet';
  sheet.setAttribute('aria-labelledby', 'lcSheetTitle');
  document.body.appendChild(sheet);
  var sheetOpener = null;
  var activeSheetId = null;

  function openSheet(id, opener) {
    var it = byId[id];
    if (!it) return;
    sheetOpener = opener || null;
    activeSheetId = id;

    var pos = getReaderPos();
    var prog = it.inReader && pos[it.inReader] ? pos[it.inReader] : null;
    var wanted = isWanted(id);

    var pills = [
      '<span class="lc-pill">' + esc(KIND[it.kind]) + '</span>',
      '<span class="lc-pill">' + esc(gradeLabel(it.g)) + '</span>'
    ];
    if (it.rtl) pills.push('<span class="lc-pill">Reads right to left</span>');
    if (it.award) pills.push('<span class="lc-pill lc-pill--accent">' + esc(it.award) + '</span>');
    else if (it.free) pills.push('<span class="lc-pill lc-pill--accent">Free</span>');

    var actions = '';
    if (it.inReader) {
      var readerLabel = prog && prog.count
        ? 'Continue in Comics Reader · Page ' + (prog.page + 1) + ' of ' + prog.count + ' →'
        : (it.guided ? 'Preview historical scan →' : 'Read in Comics Reader →');
      actions += '<a class="lc-btn lc-btn--primary" href="' + esc(readerUrl(it.read)) + '">' + esc(readerLabel) + '</a>';
    } else if (it.read) {
      actions += '<a class="lc-btn lc-btn--primary" href="' + esc(it.read) + '" target="_blank" rel="noopener">Read free at ' + esc(it.src) + ' ↗</a>';
    } else {
      actions += '<a class="lc-btn lc-btn--primary" href="' + esc(wc(it.lib)) + '" target="_blank" rel="noopener">Find at a library (WorldCat) ↗</a>';

    }
    actions += '<button type="button" class="lc-btn" data-lc-want="' + esc(id) + '" aria-pressed="' + wanted + '">' +
      (wanted ? '✓ On your list' : '＋ Want to Read') + '</button>';

    sheet.innerHTML =
      '<button type="button" class="lc-sheet-close" aria-label="Close">✕</button>' +
      '<div class="lc-sheet-body">' +
        cover(it, 'sheet') +
        '<div class="lc-sheet-info">' +
          '<p class="lc-sheet-shelf">' + esc(it.shelfTitle) + '</p>' +
          '<h2 class="lc-sheet-title" id="lcSheetTitle" tabindex="-1">' + esc(it.t) + '</h2>' +
          '<p class="lc-sheet-author">' + esc(it.by) + '</p>' +
          '<p class="lc-sheet-tags">' + pills.join('') + '</p>' +
          '<p class="lc-sheet-desc">' + esc(it.why) + '</p>' +
          (it.note ? '<div class="lc-sheet-craft"><strong>' + (it.guided ? 'Read together' : 'Reading note') + '</strong><p>' + esc(it.note) + '</p></div>' : '') +
          '<div class="lc-sheet-actions">' + actions + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="lc-sheet-notes">' +
        artworkCredit(it) +
        (it.guide ? '<a class="lc-sheet-lesson" href="' + esc(it.guide) + '" target="_blank" rel="noopener">Publisher’s resource ↗</a>' : '') +
        (it.craft
          ? '<div class="lc-sheet-craft"><strong>Look at the art</strong><p>' + esc(it.craft) + '</p></div>'
          : '') +
        (it.lesson
          ? '<a class="lc-sheet-lesson" href="' + esc(it.lesson.href) + '">' + esc(it.lesson.label) + ' →</a>'
          : '') +
      '</div>';

    if (typeof sheet.showModal === 'function') {
      if (!sheet.open) sheet.showModal();
    } else {
      sheet.setAttribute('open', '');
    }
    sheet.querySelector('#lcSheetTitle').focus();
  }

  sheet.addEventListener('click', function (e) {
    if (e.target === sheet || e.target.closest('.lc-sheet-close')) {
      if (typeof sheet.close === 'function') sheet.close();
      else sheet.removeAttribute('open');
      return;
    }
    var wantBtn = e.target.closest('[data-lc-want]');
    if (wantBtn) {
      var id = wantBtn.dataset.lcWant;
      toggleWant(id);
      var pressed = isWanted(id);
      wantBtn.setAttribute('aria-pressed', String(pressed));
      wantBtn.textContent = pressed ? '✓ On your list' : '＋ Want to Read';
      render();
    }
  });

  sheet.addEventListener('close', function () {
    var target = sheetOpener && sheetOpener.isConnected ? sheetOpener : root.querySelector('[data-lc-id="' + activeSheetId + '"]');
    (target || searchInput).focus({ preventScroll: true });
    activeSheetId = null;
  });

  /* ── Initial Markup ── */
  root.innerHTML =
    '<header class="lc-header"><div><h1>Comics library</h1><p>Pick your grade, then choose a comic to read here or find at a library.</p></div>' +
      '<a class="lc-spot-open-all" href="comics-reader.html">Open comics reader</a></header>' +
    '<details class="lc-teacher lc-rights"><summary>Rights &amp; Attribution</summary>' +
      '<p>We design our own title cards. The credits below identify artwork used on cards and pages shown in the reader. A historical image’s status applies only to that image. New editions, translations and linked books may have separate rights.</p>' +
      '<p><a href="data/comics-rights.json">View the source records (JSON)</a></p>' +
      '<ol aria-live="polite"></ol></details>' +
    '<div class="lc-controls">' +
      '<div class="lc-search">' +
        '<span class="lc-search-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="1.15em" height="1.15em" style="display:block" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4.5 4.5"/></svg></span>' +
        '<input id="lcSearchInput" type="search" placeholder="Search comics by title, creator or topic…" autocomplete="off" aria-label="Search comics" />' +
        '<button type="button" class="lc-search-clear" aria-label="Clear comics search" hidden>×</button>' +
        '<kbd class="lc-search-kbd" aria-hidden="true">/</kbd>' +
      '</div>' +
      '<div class="lc-filter-rows">' +
        '<label>Grade <select id="lcGrade"><option value="all">All grades</option>' +
          Array.from({ length: 13 }, function (_, n) { return '<option value="' + n + '">' + (n || 'Kindergarten') + '</option>'; }).join('') +
        '</select></label>' +
        '<label>Show <select id="lcFilter">' + CHIPS.map(function (c) {
          return '<option value="' + c.id + '">' + c.label + '</option>';
        }).join('') + '</select></label>' +
        '<label class="lc-guided"><input type="checkbox" id="lcGuided"> Include teacher-guided titles</label>' +
        '<div class="lc-status-group">' +
          '<span class="lc-count" aria-live="polite"></span>' +
          '<button type="button" class="lc-reset" data-lc-reset hidden>Clear search &amp; format</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="lc-shelves"></div>' +
    '<details class="lc-teacher"><summary>For teachers and families</summary><p>Grades are suggested starting points. Guided titles include a reason to preview the specific volume or passage. Library links search for copies. Availability varies by library.</p><p>For discussion, ask who is treated as a neighbor, who gets overlooked, and which panel supports that reading.</p></details>';
  var rights = root.querySelector('.lc-rights');
  rights.addEventListener('toggle', async function () {
    if (!rights.open || rights.dataset.loaded) return;
    var list = rights.querySelector('ol');
    rights.dataset.loaded = 'pending';
    list.innerHTML = '<li>Loading credits…</li>';
    try {
      var response = await fetch('data/comics-rights.json');
      if (!response.ok) throw new Error();
      var records = await response.json();
      list.innerHTML = records.map(function (record) {
        var label = record.path.includes('/thumbnails/') ? 'Card' : 'Reader';
        return '<li><strong>' + label + '</strong> · ' + esc(record.credit) +
          ' <a href="' + esc(record.source) + '">' + esc(record.basis) + ' ↗</a></li>';
      }).join('');
      rights.dataset.loaded = 'true';
    } catch {
      delete rights.dataset.loaded;
      list.innerHTML = '<li>Credits unavailable. Close and reopen to try again.</li>';
    }
  });


  /* ── Events ── */
  var searchInput = root.querySelector('#lcSearchInput');

  function leaveShelf() {
    shelfView = null;
    if (/^#comics-/.test(location.hash)) history.replaceState(null, '', '#comics');
  }

  root.querySelector('#lcGrade').value = grade;
  root.querySelector('#lcGrade').addEventListener('change', function (e) {
    grade = e.target.value;
    try { sessionStorage.setItem('comics:grade', grade); } catch (err) { /* optional */ }
    render();
  });
  root.querySelector('#lcFilter').addEventListener('change', function (e) {
    leaveShelf();
    chip = e.target.value;
    render();
  });
  root.querySelector('#lcGuided').addEventListener('change', function (e) {
    guided = e.target.checked;
    render();
  });

  function resetFilters() {
    query = '';
    if (searchInput) searchInput.value = '';
    leaveShelf();
    chip = root.querySelector('#lcFilter').value = 'all';
    // Keep the chosen grade and reading guidance when clearing a search.
    render();
  }

  root.addEventListener('click', function (e) {
    if (e.target.closest('[data-lc-reset]')) {
      resetFilters();
      return;
    }

    var clearBtn = e.target.closest('.lc-search-clear');
    if (clearBtn) {
      query = '';
      if (searchInput) { searchInput.value = ''; searchInput.focus(); }
      render();
      return;
    }

    var shelfBtn = e.target.closest('[data-lc-shelf]');
    if (shelfBtn) {
      shelfView = shelfBtn.dataset.lcShelf;
      try { history.pushState({ lcShelf: shelfView }, '', '#comics-' + shelfView); } catch (err) { location.hash = 'comics-' + shelfView; }
      render();
      var back = root.querySelector('.lc-back');
      if (back) back.focus({ preventScroll: true });
      return;
    }

    if (e.target.closest('[data-lc-back]')) {
      shelfView = null;
      if (history.state && history.state.lcShelf) {
        history.back();
      } else {
        try { history.replaceState(history.state, '', location.pathname + location.search + '#comics'); } catch (err) { /* ignore */ }
        render();
      }
      return;
    }

    var scrollBtn = e.target.closest('.lc-scroll-btn');
    if (scrollBtn) {
      var sec = scrollBtn.closest('.lc-shelf');
      var row = sec && sec.querySelector('.lc-row');
      if (row) {
        var dir = scrollBtn.classList.contains('lc-scroll-next') ? 1 : -1;
        row.scrollBy({ left: dir * Math.max(260, row.clientWidth * 0.78), behavior: 'smooth' });
      }
      return;
    }

    var cardBtn = e.target.closest('[data-lc-id]');
    if (cardBtn) {
      openSheet(cardBtn.dataset.lcId, cardBtn);
    }
  });

  if (searchInput) {
    searchInput.addEventListener('input', function (e) {
      query = e.target.value;
      if (query.trim()) leaveShelf();
      render();
    });
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && query) {
        e.preventDefault();
        query = '';
        searchInput.value = '';
        render();
      }
    });
  }

  function showArtFallback(event) {
    if (event.target.matches('img[data-lc-fallback]')) event.target.remove();
  }
  root.addEventListener('error', showArtFallback, true);
  sheet.addEventListener('error', showArtFallback, true);

  root.addEventListener('scroll', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('lc-row')) {
      updateScrollButtons();
    }
  }, true);

  window.addEventListener('resize', updateScrollButtons);

  document.addEventListener('library:tab-change', function (e) {
    if (e.detail && e.detail.tab === 'comics') {
      syncShelfHash();
      render();
    }
  });

  if (!root.hidden) render();
})();
