// What each part of the site saves in a browser, and where to open it. Drive sync and My Work
// (my-work.html) both read this list: a saved key or database that isn't named here is not copied.
//
//   keys   localStorage keys     dbs   IndexedDB databases     pages   addresses that write them
//
// The first tool that matches a key owns it, so "lessons", which takes the leftovers, stays last.

// Kept on this device only: how the site looks, layouts, caches, names, and things passed between pages.
const NOT_WORK = new RegExp("^(?:" + [
  "classroomos[-:.](?:theme|skin|board$|canvas-bg|environment|lighting-(?:mode|phase)|reduced?-|vr-|print-ink|sphere-|focus|kawaii|range|presentation|smart-wb|settings-tab|updates-filter|nav-|drive|moved-to|score-(?!marks|position)|shared-ssh|studio-group|student-meta|votd|song-handoff|presenter|composer-sidebar|class-queue|music-v1|contrast)",
  "classroomos:(?:brick-rally:muted|marble-studio:sound|forge:(?:show-size|cura)|layerlab:(?:opts|recent|wheel)|script-reader:prefs|first-sound-folded|harmony-level|piano-sound)",
].join("|") + ")");

export const TOOLS = [
  { id: "my-stuff", name: "My Stuff", icon: "⭐", href: "index.html", what: "Hearts, history and saved lesson answers", keys: /^classroomos:memory:v1$/ },
  { id: "library", name: "Library and comics", icon: "📚", href: "library.html", what: "Places in library books, shelves and comics", pages: /^(?:library|reader|comics-reader)\.html/,
    keys: /^(?:reader:(?:pos|marks|annotations):(?!local:|bible\.html)|library:(?:reading-history|want-to-read|liked|finished)$|comics:)/ },
  { id: "bible", name: "Bible", icon: "📖", href: "bible.html", what: "Chapters read, notes and reflections", pages: /^(?:bible\.html|lessons\/bible-studies\/)/,
    keys: /^(?:reader:(?:pos|marks|annotations):bible\.html|bible:progress|bible:highlight|bible-pathway-|epistles:|psalms:|proverbs:|classroomos:(?:daniel|prophet:))/ },
  { id: "music-lab", name: "Music Lab", icon: "🎛️", href: "music-lab.html", what: "Songs, recordings and synth sounds", pages: /^music-lab\.html/, keys: /^music-lab-synth-presets/, dbs: /^classroomos-music-lab-daw$/ },
  { id: "fake-book", name: "Fake Book", icon: "🎷", href: "lessons/music/theory/fake-book.html", what: "Tunes, arrangements and imported PDFs", pages: /fake-book/,
    keys: /^fakebook:(?:v1|imports|singer-presets|setups|pdf-workspaces|melody-view)/, dbs: /^fakebook-(?:imports|pdf)$/ },
  { id: "music-practice", name: "Music practice", icon: "🥁", href: "practice-room.html", what: "Practice records, beats, worksheets and score marks", pages: /^(?:practice-room\.html|lessons\/music\/)/,
    keys: /^(?:steam\.(?:music|rhythm)\.|stb-|rv-|drumLabPath|mm-compose|chord-progressions|drPracticeList|gcPracticeList|pcPracticeList|(?:guitar|piano)-studio-|classroomos[-:.](?:drum|groove|instrument|jam|chord|circle|fifths|composer-studio|music-|masterworks|piano-|guitar-|practice-room|score-|ear-names|trio-plan|performer-guide|saxophone|worksheet))/ },
  { id: "web-studio", name: "Web Studio", icon: "🌐", href: "lessons/web-design/web-studio.html", what: "Websites and web lessons", pages: /^(?:OSeditor\.html|remix\.html|lessons\/web-design\/)/,
    keys: /^(?:classroomos-(?:web-|first-site)|student-page-code|oseditor:autosave|page-remix:)/, dbs: /^classroomos-web-studio$/ },
  { id: "office", name: "OfficeOS", icon: "🗂️", href: "lessons/computer-science/office/office-os.html", what: "Documents, slides and spreadsheets", pages: /\/office\//,
    keys: /^(?:classroomos:office:|office:(?:complete|studio-imported))/, dbs: /^classroomos-(?:office|data-studio)$/ },
  { id: "portfolio", name: "Creative Portfolio", icon: "🖼️", href: "creative-portfolio.html", what: "Portfolio projects and their files", pages: /^creative-portfolio\.html/, dbs: /^classroomos-creative-portfolio$/ },
  { id: "comic-studio", name: "Comic Studio", icon: "💬", href: "lessons/2d-design/comics-and-manga.html", what: "Your comic", pages: /comic/, keys: /^classroomos-comic/, dbs: /^classroomos-comic-studio$/ },
  { id: "layer-lab", name: "Layer Lab", icon: "🧅", href: "lessons/2d-design/photo-editing-workshop.html", what: "Layered pictures", pages: /photo-editing|layer-lab/, keys: /^classroomos:layerlab:missions/, dbs: /^classroomos-layerlab/ },
  { id: "drawing", name: "Drawing and animation", icon: "🎨", href: "lessons/2d-design/vector-drawing-studio.html", what: "Drawings, posters, stick figures and origami", pages: /^lessons\/(?:2d-design|design)\//,
    keys: /^(?:classroom-(?:path-studio|pivot)|origami|classroomos[-:.](?:pivot|poster|typography|composition|design-studio|perspective|optical|green-screen|gs-checklist))/ },
  { id: "workbench", name: "Workbench", icon: "🛠️", href: "workbench.html", what: "3D scenes and imported models", pages: /^workbench\.html/, keys: /^classroomos:workbench/, dbs: /^classroomos-workbench$/ },
  { id: "forge", name: "Forge", icon: "⚙️", href: "forge.html", what: "Printable parts", pages: /^forge\.html/, keys: /^classroomos:forge:v1/, dbs: /^classroomos-forge$/ },
  { id: "sculpture", name: "Sculpture", icon: "🗿", href: "lessons/3d-design/sculpture/clay-sculpture.html", what: "Clay, pottery and marble", pages: /\/sculpture\//, keys: /^classroomos[-:]marble/, dbs: /^classroomos-clay-drafts$/ },
  { id: "three-d", name: "3D design lessons", icon: "🧊", href: "lessons/3d-design/3d-design.html", what: "Blueprints, code blocks and Blender progress", pages: /^lessons\/3d-design\//,
    keys: /^(?:codeblocks\.|classroomos[-:.](?:blueprint-v1|design3d|3d-studio|blender|codeblocks|profiles|print-fidgets|measure-and-fit|scale-models|desk-helper))/ },
  { id: "game-studio", name: "Game making", icon: "🎮", href: "game-studio.html", what: "Levels, sprites, characters and game projects", pages: /^(?:game-studio\.html|lessons\/game-studio\/)|game|sprite|pixel|rosetta/,
    keys: /^(?:rosetta2d:|classroomos[-:](?:game-|2d-|asset-|rosetta|sprite-studio|pixel-courier|godot|blueprint-game|pinball))/, dbs: /^classroomos-(?:game-studio|asset-bench)$/ },
  { id: "brick-rally", name: "Bricks", icon: "🧱", href: "lessons/computer-science/graphics-and-games/brick-rally.html", what: "Brick models and rally cars", pages: /brick/, keys: /^classroomos[.:]brick/, dbs: /^classroomos-brick-rally-scan$/ },
  { id: "circuits", name: "Circuits and robots", icon: "🤖", href: "lessons/engineering/arduino-and-electronics/pcb-maker.html", what: "Circuit boards, robot programs and sketches", pages: /^lessons\/engineering\//,
    keys: /^(?:nxt-|arduino-studio|grove-ide|rc-studio|ee-capstone|es-studio|rover\.academy|pid-control|ra-level|classroomos[-:.](?:pcb-maker|circuit|robot|dash-dot|schematic))/, dbs: /^classroomos-pcb-maker$/ },
  { id: "stage", name: "Stage and show tools", icon: "🎭", href: "lessons/technical-elements/technical-elements.html", what: "Cues, lighting, scripts and show files", pages: /^lessons\/technical-elements\//,
    keys: /^(?:stage-mapper:|steam_te_|classroomos[-:](?:lighting-lab|dmx|stage-|theatre|show-|script))/, dbs: /^classroomos-(?:production-binder|show-cue-desk)(?::|$)/ },
  { id: "solar-walk", name: "Solar System Walk", icon: "🪐", href: "vr/solar-system.html", what: "Light angles and expedition badges", pages: /^vr\/solar-system\.html$/, keys: /^classroomos:solar-walk:v1$/ },
  { id: "steam-gallery", name: "Student STEAM Museum", icon: "🏛️", href: "vr/showcase-gallery.html", what: "Exhibition picks and curator badges", pages: /^vr\/showcase-gallery\.html$/, keys: /^classroomos:steam-gallery:v1$/ },
  { id: "bark-park", name: "Bark Park", icon: "🐾", href: "apps/bark-park/index.html", what: "Treats, upgrades and park badges", pages: /^apps\/bark-park\/(?:index\.html)?$/, keys: /^barkpark_save_v1$/ },
  { id: "niwa", name: "Niwa: A Japanese Garden", icon: "🪴", href: "apps/niwa/index.html", what: "Your bonsai, raked sand and finished crafts", pages: /^apps\/niwa\/(?:index\.html)?$/, keys: /^classroomos:niwa:v1$/ },
  { id: "puzzles", name: "Daily puzzles", icon: "🧩", href: "index.html#home-puzzles", what: "Puzzles solved", pages: /^(?:index\.html)?$/, keys: /^classroomos:puzzles/ },
  { id: "lessons", name: "Other lessons", icon: "🎓", href: "steam-lessons.html", what: "Notes, progress and scores from other lessons", pages: /^lessons\//,
    keys: /^(?:classroomos[-:._]|classroom-food-lab|classroom_cuneiform|math-foundations|perceptron_lab|plato-cave|oz-reflection|gnca-|hms-|wtt-|gt-cyoa-|steam_cymatics|vscode-setup|vl-watched|bridge-lab|mother-earth-best)/ },
];

export const toolById = (id) => TOOLS.find((t) => t.id === id);
const PRIVATE_KEY = /(?:^|[-:._])(?:access[-_]?token|refresh[-_]?token|session[-_]?token|api[-_]?key|password|secret|credential|auth[-_]?token)(?:[-:._]|$)/i;
export const toolForKey = (key) => typeof key !== "string" || NOT_WORK.test(key) || PRIVATE_KEY.test(key) ? null : (TOOLS.find((t) => t.keys?.test(key)) || null);
export const toolForDb = (name) => TOOLS.find((t) => t.dbs?.test(name)) || null;
/** The tools a page can save to. `path` is relative to the site's root. */
export const toolsForPage = (path) => TOOLS.filter((t) => t.pages?.test(path)).map((t) => t.id);
