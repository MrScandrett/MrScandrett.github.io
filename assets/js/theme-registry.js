/**
 * theme-registry.js — single source of truth for theme identity.
 *
 * Everything that used to know the list of themes by heart (theme-lighting.js's
 * FOUC-avoiding engine, nav-mobile.js's settings panel, canvas-bg.js's accent
 * colors) reads it from here instead. Load this before both theme-lighting.js
 * and nav-mobile.js.
 */
(function (root) {
  /* `pair` joins the day and night versions of one theme. The picker shows a pair once, and the
   * Day / Night buttons switch between its two ids. */
  var THEMES = [
    { id: "day",         label: "Day",         detail: "A bright valley under drifting clouds — the default ClassroomOS look.",      tone: "light", pair: "night", swatch: ["#dff1ff", "#6eb6ff"],                     accentRGB: [0, 113, 227], mandelSwatch: ["#020b17", "#004b99", "#0071e3", "#7cd0ff"] },
    { id: "sakura",      label: "Sakura",      detail: "Cherry blossom pink with a soft spring glow.",           tone: "light", swatch: ["#fff7fb", "#ff85b2"],                     accentRGB: [220, 80, 150], mandelSwatch: ["#13020b", "#731346", "#ff6b9d", "#ffd4e5"] },
    { id: "diamond",     label: "Diamond",     detail: "Brilliant silver facets with flashes of spectral color.",              tone: "light", swatch: ["#d3f5f8", "#087985"],                     accentRGB: [80, 190, 255], mandelSwatch: ["#020d18", "#004c66", "#00c6ff", "#d0f8ff"] },
    { id: "emerald",     label: "Emerald",     detail: "A single emerald with deep green facets and shifting light.",          tone: "light", swatch: ["#89ffb1", "#005637"],                     accentRGB: [50, 180, 100], mandelSwatch: ["#021308", "#0a4d29", "#22c55e", "#a7f3d0"] },
    { id: "topaz",       label: "Honey",       detail: "Golden honeycomb, sunlit wax and slow-moving bees.", tone: "light", swatch: ["#ffedbe", "#ffb900"],                     accentRGB: [255, 185, 0], mandelSwatch: ["#140b01", "#663d00", "#ff9f00", "#ffe875"] },
    { id: "goldfish",    label: "Goldfish",    detail: "Saturated goldfish orange with graceful swimming fish and a scale-textured glow.",  tone: "light", swatch: ["#ffe2c6", "#ff6a1a"],                     accentRGB: [255, 106, 26], mandelSwatch: ["#140601", "#8c2c04", "#ff6a1a", "#ffc233"] },
    { id: "cobblestone", label: "Cobblestone", detail: "Light grey stone tones — quiet and understated.",        tone: "light", swatch: ["#c4c7ca", "#8a8d91"],                     accentRGB: [138, 141, 145], mandelSwatch: ["#0a0b0d", "#33373d", "#8a8d91", "#e2e6eb"] },
    { id: "bark",        label: "Bark",        detail: "Ridged tree bark with ivy and filtered sunlight.",        tone: "dark",  swatch: ["#2d1c11", "#d99a54"],                     accentRGB: [217, 154, 84], mandelSwatch: ["#120a05", "#4a2c14", "#c48238", "#fcd385"] },
    { id: "night",       label: "Night",       detail: "The same valley by moonlight — easy on the eyes after dark.",          tone: "dark",  pair: "day", swatch: ["#445c93", "#111827"],                     accentRGB: [105, 168, 255], mandelSwatch: ["#03050d", "#142247", "#3b82f6", "#a5c9ff"] },
    {"id": "cosmos", "label": "Cosmos", "detail": "A ringed planet against a deep indigo star field.", "tone": "dark", "swatch": ["#0b1129", "#91dcff", "#ffd59b"], "accentRGB": [145, 220, 255], "mandelSwatch": ["#0b1129", "#544baf", "#91dcff", "#ffd59b"]},
    {"id": "naturalist", "label": "Naturalist", "detail": "Fern specimens, ivory paper and forest green ink.", "tone": "light", "swatch": ["#eff0da", "#245c43", "#fff9da"], "accentRGB": [36, 92, 67], "mandelSwatch": ["#142e25", "#527851", "#c79a46", "#fff9da"]},
    {"id": "renaissance", "label": "Renaissance", "detail": "Compass constructions in red chalk on warm parchment.", "tone": "light", "swatch": ["#f6e7ca", "#923c25", "#ffeccb"], "accentRGB": [146, 60, 37], "mandelSwatch": ["#331b17", "#923c25", "#d79546", "#ffeccb"]},
    { id: "vaporwave",   label: "Vaporwave",   detail: "Pastel twilight, tiled horizons, and soft CRT phosphor.",         tone: "dark",  swatch: ["#271a46", "#efafcb", "#ade8df"],          accentRGB: [239, 175, 203], mandelSwatch: ["#07000d", "#590059", "#ff007f", "#00ffff"] },
    { id: "mandelbrot",  label: "Mandelbrot",  detail: "A slowly revolving fractal spiral in violet and molten gold.", tone: "dark",  swatch: ["#100620", "#6a0dad", "#ff8c00"],  accentRGB: [255, 140, 0], mandelSwatch: ["#100620", "#5b0e9b", "#ff8c00", "#ffd23f"] },
    {"id": "blueprint", "label": "Blueprint", "detail": "Precision drafting grid and rotating gears.", "tone": "dark", "swatch": ["#082f54", "#92edff", "#bdf6ff"], "accentRGB": [146, 237, 255], "mandelSwatch": ["#082f54", "#14578e", "#92edff", "#bdf6ff"]},
    {"id": "oceanic-day", "label": "Oceanic", "detail": "A living sea: turtles, dolphins and sharks in the sun by day, the glowing abyss by night.", "tone": "light", "pair": "oceanic", "swatch": ["#bfeaf3", "#00718c", "#f2fcff"], "accentRGB": [0, 96, 122], "mandelSwatch": ["#04283b", "#00718c", "#4fc3dd", "#f2fcff"]},
    {"id": "oceanic", "label": "Oceanic", "detail": "A living sea: turtles, dolphins and sharks in the sun by day, the glowing abyss by night.", "tone": "dark", "pair": "oceanic-day", "swatch": ["#021320", "#59efdb", "#98fff0"], "accentRGB": [89, 239, 219], "mandelSwatch": ["#021320", "#076477", "#59efdb", "#98fff0"]},
    {"id": "cathedral-day", "label": "Cathedral", "detail": "Stained glass: sun pouring onto pale stone by day, moon and candles by night.", "tone": "light", "pair": "cathedral", "swatch": ["#efe6d4", "#a3122e", "#1c4fb8"], "accentRGB": [163, 18, 46], "mandelSwatch": ["#2a1030", "#1c4fb8", "#a3122e", "#ffd067"]},
    {"id": "cathedral", "label": "Cathedral", "detail": "Stained glass: sun pouring onto pale stone by day, moon and candles by night.", "tone": "dark", "pair": "cathedral-day", "swatch": ["#0d1230", "#ffc56b", "#ffe0a8"], "accentRGB": [255, 197, 107], "mandelSwatch": ["#0d1230", "#2a3f9c", "#ffc56b", "#ffe0a8"]},
    {"id": "analog", "label": "Analog", "detail": "Walnut, brushed aluminum, turning tape reels and amber VU meters.", "tone": "dark", "swatch": ["#231c18", "#ffb460", "#ffd9a0"], "accentRGB": [255, 180, 96], "mandelSwatch": ["#231c18", "#754128", "#ffb460", "#ffd9a0"]},
    {"id": "planetarium", "label": "Planetarium", "detail": "A rotating northern sky chart with nine constellation patterns and an engraved brass meridian.", "tone": "dark", "swatch": ["#091e2c", "#f8d59a", "#ffeace"], "accentRGB": [248, 213, 154], "mandelSwatch": ["#091e2c", "#21536b", "#f8d59a", "#ffeace"]},
    {"id": "autumn", "label": "Autumn", "detail": "Scarlet and golden maples drifting through afternoon light.", "tone": "light", "swatch": ["#f6e3c4", "#893213", "#682508"], "accentRGB": [137, 50, 19], "mandelSwatch": ["#f6e3c4", "#e3a76b", "#893213", "#682508"]},
    {"id": "snowfall", "label": "Snowfall", "detail": "Snow drifting over blue spruce.", "tone": "light", "swatch": ["#dcebf6", "#205784", "#123f69"], "accentRGB": [32, 87, 132], "mandelSwatch": ["#dcebf6", "#a6c5e2", "#205784", "#123f69"]},
    { id: "lavalamp",    label: "Lava Lamp",   detail: "Hypnotic molten red wax drifting with glowing neon depth.", tone: "dark",  swatch: ["#18040b", "#ff1a40", "#ff6b81"],  accentRGB: [255, 42, 77], mandelSwatch: ["#18040b", "#7a081a", "#ff1a40", "#ff8ca3"] }
  ];

  // Picker samples use the same readable palette as the page, not decorative swatch colors.
  var PREVIEWS = {
    cosmos: ["#0b1129", "#182342", "#f2f5ff", "#91dcff", "#09142a"],
    naturalist: ["#eff0da", "#fffef4", "#213b31", "#245c43", "#ffffff"],
    renaissance: ["#f6e7ca", "#fff8e9", "#422a20", "#923c25", "#ffffff"],
    blueprint: ["#082f54", "#103e65", "#edfaff", "#92edff", "#082639"],
    "oceanic-day": ["#bfeaf3", "#f2fcff", "#06283b", "#00607a", "#ffffff"],
    oceanic: ["#021320", "#06293a", "#e1ffff", "#59efdb", "#002c31"],
    "cathedral-day": ["#efe6d4", "#fffaf0", "#2b1a33", "#981530", "#ffffff"],
    cathedral: ["#0d1230", "#1a2148", "#f7f0e2", "#ffc56b", "#2a1605"],
    analog: ["#231c18", "#382d24", "#fff2dc", "#ffb460", "#281700"],
    planetarium: ["#091e2c", "#122e40", "#eff9ff", "#f8d59a", "#172129"],
    autumn: ["#f6e3c4", "#fff8ec", "#472319", "#893213", "#ffffff"],
    snowfall: ["#dcebf6", "#f7fcff", "#16304b", "#205784", "#ffffff"],
    day: ["#e9f2fb", "#ffffff", "#1d1d1f", "#0066cc", "#ffffff"],
    night: ["#111a2b", "#1b2742", "#f1f5fc", "#69a8ff", "#09111f"],
    sakura: ["#ffdeeb", "#ffffff", "#5d1224", "#c93372", "#ffffff"],
    diamond: ["#d3f5f8", "#ffffff", "#12343b", "#087985", "#ffffff"],
    emerald: ["#daf5e2", "#ffffff", "#1a3a2a", "#237947", "#ffffff"],
    topaz: ["#ffedbe", "#ffffff", "#5c3c00", "#8a5a00", "#ffffff"],
    goldfish: ["#ffe2c6", "#ffffff", "#5c2c0a", "#c74300", "#ffffff"],
    cobblestone: ["#c4c7ca", "#ffffff", "#2c2c2c", "#55575b", "#ffffff"],
    bark: ["#2d1c11", "#3a2a1c", "#f0e0d0", "#d99a54", "#241a12"],
    vaporwave: ["#271a46", "#302940", "#fff7fb", "#ade8df", "#162a30"],
    mandelbrot: ["#100620", "#140a24", "#f5eefc", "#ff8c00", "#1a0a00"],
    lavalamp: ["#18040b", "#160206", "#fff0f3", "#ff2a4d", "#0d0003"]
  };
  /* Theme → Skin → Background: each theme suggests a skin and a background.
   * A visitor's pinned choice wins (skin-registry.js, canvas-bg.js). */
  var DEFAULT_SKIN = { blueprint: "machinist", oceanic: "underwater", "oceanic-day": "underwater", cathedral: "illuminated", "cathedral-day": "illuminated", analog: "studio", planetarium: "museum", autumn: "glass", snowfall: "minimal", goldfish: "underwater" };
  var DEFAULT_BACKGROUND = { cosmos: "orbit", naturalist: "herbarium", renaissance: "drafting",
    blueprint: "schematic",
    oceanic: "abyss",
    "oceanic-day": "abyss",
    cathedral: "rosewindow",
    "cathedral-day": "rosewindow",
    analog: "meters",
    planetarium: "atlas",
    autumn: "maples",
    snowfall: "flurries",
    day: "daylight", night: "starlight", vaporwave: "harbor", emerald: "facets", diamond: "prism", bark: "ivy", cobblestone: "cloister", sakura: "petals", topaz: "hive", goldfish: "goldfish", mandelbrot: "mandelbrot", lavalamp: "lavalamp" };

  THEMES.forEach(function (theme) {
    theme.defaultSkin = DEFAULT_SKIN[theme.id] || "glass";
    theme.defaultBackground = DEFAULT_BACKGROUND[theme.id] || "particles";
    theme.preview = PREVIEWS[theme.id];
    theme.family = ["oceanic", "oceanic-day", "cathedral", "cathedral-day", "analog", "cosmos", "vaporwave", "mandelbrot", "lavalamp"].indexOf(theme.id) >= 0 ? "expressive" : "quiet";
  });

  /* Retired/renamed ids that may still be sitting in a visitor's localStorage
   * or an old bookmark — route them to their replacement instead of falling
   * back to Day. */
  var ALIASES = { morning: "day", dusk: "day", kiwi: "emerald", mango: "topaz", "lava-lamp": "lavalamp", "lava_lamp": "lavalamp" };

  var byId = {};
  var ids = [];
  THEMES.forEach(function (theme) {
    byId[theme.id] = theme;
    ids.push(theme.id);
  });

  function isValid(id) {
    return Object.prototype.hasOwnProperty.call(byId, id);
  }

  function normalize(id) {
    if (Object.prototype.hasOwnProperty.call(ALIASES, id)) return ALIASES[id];
    return isValid(id) ? id : "day";
  }

  function get(id) {
    return byId[normalize(id)] || byId.day;
  }

  function getLabel(id) {
    return get(id).label;
  }

  /** The same theme in the other light (day <-> night), or null if it only has one. */
  function getCounterpart(id) {
    return get(id).pair || null;
  }

  function getAccentRGB(id) {
    return get(id).accentRGB;
  }

  function getSwatch(id) {
    return get(id).swatch;
  }

  function getMandelSwatch(id) {
    return get(id).mandelSwatch || byId.mandelbrot.mandelSwatch;
  }

  function isDark(id) {
    return get(id).tone === "dark";
  }

  // Shared pages load this registry even when nav-mobile supplies the lighting
  // fallback. Keep presentation behavior in one place for both entry points.
  var PRESENTATION_KEY = "classroomos-presentation";
  function syncPresentation(initial) {
    if (!root.document) return;
    var param = initial ? new URLSearchParams(root.location && root.location.search ? root.location.search : "").get("present") : null;
    if (param === "1" || param === "on" || param === "true") {
      try { root.localStorage.setItem(PRESENTATION_KEY, "on"); } catch (_) {}
    } else if (param === "0" || param === "off" || param === "false") {
      try { root.localStorage.setItem(PRESENTATION_KEY, "off"); } catch (_) {}
    }
    var enabled = false;
    try { enabled = root.localStorage.getItem(PRESENTATION_KEY) === "on"; } catch (_) {}
    if (param === "1" || param === "on" || param === "true") enabled = true;
    else if (param === "0" || param === "off" || param === "false") enabled = false;
    var independent = document.documentElement.dataset.themeScope === "independent" ||
      (document.body && document.body.dataset.themeScope === "independent");
    enabled = enabled && !independent;
    document.documentElement.toggleAttribute("data-classroom-presentation", enabled);
    root.dispatchEvent(new CustomEvent("classroomos:presentationchange", { detail: { enabled: enabled } }));
  }
  function setPresentation(enabled) {
    // A shared presentation link is an initial choice, not a permanent lock.
    try {
      var url = new URL(root.location.href);
      if (url.searchParams.has("present")) {
        url.searchParams.delete("present");
        root.history.replaceState(root.history.state, "", url.href);
      }
    } catch (_) {}
    try { root.localStorage.setItem(PRESENTATION_KEY, enabled ? "on" : "off"); } catch (_) {
      // A session-only preference still works when storage is unavailable.
      document.documentElement.toggleAttribute("data-classroom-presentation", !!enabled);
      root.dispatchEvent(new CustomEvent("classroomos:presentationchange", { detail: { enabled: !!enabled } }));
      return;
    }
    syncPresentation();
  }
  function loadSurfaces() {
    if (!root.document || document.documentElement.dataset.themeScope === "independent" ||
        (document.body && document.body.dataset.themeScope === "independent") ||
        document.querySelector('link[data-classroomos-theme-surfaces]')) return;
    var source = document.currentScript;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = source ? new URL("../css/components/theme-surfaces.css", source.src).href : "/assets/css/components/theme-surfaces.css";
    link.dataset.classroomosThemeSurfaces = "true";
    document.head.appendChild(link);
  }

  /* Marks lesson pages before first paint, so their reading text gets --font-read (classroom-home.css). */
  if (root.document && root.location && /\/lessons\//.test(root.location.pathname)) {
    document.documentElement.setAttribute("data-lesson-page", "");
  }

  /* First skin apply, synchronously in <head>, so the page never paints in the
   * wrong skin. skin-registry.js (loaded right after) owns the full logic and
   * corrects anything this fast path got wrong. */
  function bootSkin() {
    var html = document.documentElement;
    if (html.dataset.themeScope === "independent") return;
    var source = document.currentScript;
    if (!source || !source.src) return;
    var pinned = null, theme = "day";
    try {
      pinned = root.localStorage.getItem("classroomos-skin");
      if (root.localStorage.getItem("classroomos-lighting-mode") === "manual") theme = normalize(root.localStorage.getItem("classroomos-lighting-phase"));
    } catch (_) {}
    var id = pinned && /^[a-z][a-z0-9-]*$/.test(pinned) ? pinned : get(theme).defaultSkin;
    html.setAttribute("data-skin", id);
    if (id !== "glass") {
      ["skin-core", id].forEach(function (name) {
        var link = document.createElement("link");
        link.rel = "stylesheet";
        link.media = "screen";
        link.href = new URL("../css/skins/" + name + ".css", source.src).href;
        link.setAttribute(name === "skin-core" ? "data-classroomos-skin-core" : "data-classroomos-skin", "");
        document.head.appendChild(link);
      });
    }
    // The full skin API is only fetched when a skin is in play, so Liquid Glass
    // pages pay no extra request. nav-mobile.js loads it when the Skin tab opens.
    var registryUrl = new URL("skin-registry.js", source.src).href;
    function loadSkinRegistry() {
      if (document.querySelector("script[data-classroomos-skins]")) return;
      var script = document.createElement("script");
      script.src = registryUrl;
      script.dataset.classroomosSkins = "true";
      document.head.appendChild(script);
    }
    if (pinned || id !== "glass") { loadSkinRegistry(); return; }
    if (typeof MutationObserver !== "function") return;
    var watcher = new MutationObserver(function () {
      if (get(html.dataset.theme).defaultSkin === "glass") return;
      watcher.disconnect();
      loadSkinRegistry();
    });
    watcher.observe(html, { attributes: true, attributeFilter: ["data-theme"] });
  }

  function applyBoardMode() {
    var override = new URLSearchParams(root.location.search).get("board");
    try {
      if (override === "1" || override === "0") root.localStorage.setItem("classroomos-board", override);
      else override = root.localStorage.getItem("classroomos-board");
    } catch (_) {}

    // Embedded browsers don't always include the model in their user agent.
    var agent = root.navigator.userAgent;
    var largeAndroidDisplay = /Android/i.test(agent) &&
      Math.max(root.screen.width, root.screen.height) >= 1280 &&
      Math.min(root.screen.width, root.screen.height) >= 720;
    var enabled = override === "1" || (override !== "0" && (/TT-6521Q/i.test(agent) || largeAndroidDisplay));
    if (enabled && document.documentElement.dataset.themeScope !== "independent") {
      document.documentElement.setAttribute("data-classroom-board", "");
    }
  }

  var api = {
    THEMES: THEMES,
    IDS: ids,
    ALIASES: ALIASES,
    isValid: isValid,
    normalize: normalize,
    get: get,
    getLabel: getLabel,
    getCounterpart: getCounterpart,
    getAccentRGB: getAccentRGB,
    getSwatch: getSwatch,
    getMandelSwatch: getMandelSwatch,
    getDefaultSkin: function (id) { return get(id).defaultSkin; },
    getDefaultBackground: function (id) { return get(id).defaultBackground; },
    isPresentation: function () { return !!root.document && document.documentElement.hasAttribute("data-classroom-presentation"); },
    setPresentation: setPresentation,
    togglePresentation: function () { setPresentation(!api.isPresentation()); },
    isDark: isDark
  };

  root.ClassroomOSThemeRegistry = api;
  if (root.document) {
    applyBoardMode();
    // A shared launcher on every themed page; audio lives in the persistent listening shell.
    var musicSource = document.currentScript;
    if (musicSource && !document.querySelector('script[data-site-music]')) {
      var musicScript = document.createElement('script');
      musicScript.type = 'module';
      musicScript.src = new URL('site-music.mjs', musicSource.src).href;
      musicScript.dataset.siteMusic = 'true';
      document.head.appendChild(musicScript);
    }
    syncPresentation(true);
    loadSurfaces();
    bootSkin();
    root.addEventListener("storage", function (event) {
      if (event.key === PRESENTATION_KEY || event.key === null) syncPresentation();
    });
  }
})(typeof window !== "undefined" ? window : this);
