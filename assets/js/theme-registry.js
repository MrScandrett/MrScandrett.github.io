/**
 * theme-registry.js — single source of truth for theme identity.
 *
 * Everything that used to know the list of themes by heart (theme-lighting.js's
 * FOUC-avoiding engine, nav-mobile.js's settings panel, canvas-bg.js's accent
 * colors) reads it from here instead. Load this before both theme-lighting.js
 * and nav-mobile.js.
 */
(function (root) {
  var THEMES = [
    {"id": "cosmos", "label": "Cosmos", "detail": "A ringed planet against a deep indigo star field.", "tone": "dark", "swatch": ["#0b1129", "#91dcff", "#ffd59b"], "accentRGB": [145, 220, 255], "mandelSwatch": ["#0b1129", "#544baf", "#91dcff", "#ffd59b"]},
    {"id": "naturalist", "label": "Naturalist", "detail": "Fern specimens, ivory paper and forest green ink.", "tone": "light", "swatch": ["#eff0da", "#245c43", "#fff9da"], "accentRGB": [36, 92, 67], "mandelSwatch": ["#142e25", "#527851", "#c79a46", "#fff9da"]},
    {"id": "renaissance", "label": "Renaissance", "detail": "Compass constructions in red chalk on warm parchment.", "tone": "light", "swatch": ["#f6e7ca", "#923c25", "#ffeccb"], "accentRGB": [146, 60, 37], "mandelSwatch": ["#331b17", "#923c25", "#d79546", "#ffeccb"]},
    { id: "day",         label: "Day",         detail: "Clean and bright — the default ClassroomOS look.",      tone: "light", swatch: ["#dff1ff", "#6eb6ff"],                     accentRGB: [0, 113, 227], mandelSwatch: ["#020b17", "#004b99", "#0071e3", "#7cd0ff"] },
    { id: "sakura",      label: "Sakura",      detail: "Cherry blossom pink with a soft spring glow.",           tone: "light", swatch: ["#fff7fb", "#ff85b2"],                     accentRGB: [220, 80, 150], mandelSwatch: ["#13020b", "#731346", "#ff6b9d", "#ffd4e5"] },
    { id: "diamond",     label: "Diamond",     detail: "Icy teal blue — crisp, cool, and focused.",              tone: "light", swatch: ["#d3f5f8", "#087985"],                     accentRGB: [80, 190, 255], mandelSwatch: ["#020d18", "#004c66", "#00c6ff", "#d0f8ff"] },
    { id: "emerald",     label: "Emerald",     detail: "Fresh leaf green — calm and easy on the eyes.",          tone: "light", swatch: ["#f4fff7", "#50db82"],                     accentRGB: [50, 180, 100], mandelSwatch: ["#021308", "#0a4d29", "#22c55e", "#a7f3d0"] },
    { id: "topaz",       label: "Honey",       detail: "Warm amber — like afternoon sunlight through a window.", tone: "light", swatch: ["#ffedbe", "#ffb900"],                     accentRGB: [255, 185, 0], mandelSwatch: ["#140b01", "#663d00", "#ff9f00", "#ffe875"] },
    { id: "goldfish",    label: "Goldfish",    detail: "Saturated goldfish orange with graceful swimming fish and a scale-textured glow.",  tone: "light", swatch: ["#ffe2c6", "#ff6a1a"],                     accentRGB: [255, 106, 26], mandelSwatch: ["#140601", "#8c2c04", "#ff6a1a", "#ffc233"] },
    { id: "cobblestone", label: "Cobblestone", detail: "Light grey stone tones — quiet and understated.",        tone: "light", swatch: ["#c4c7ca", "#8a8d91"],                     accentRGB: [138, 141, 145], mandelSwatch: ["#0a0b0d", "#33373d", "#8a8d91", "#e2e6eb"] },
    { id: "bark",        label: "Bark",        detail: "Warm dark wood tones with a rough bark texture.",        tone: "dark",  swatch: ["#2d1c11", "#d99a54"],                     accentRGB: [217, 154, 84], mandelSwatch: ["#120a05", "#4a2c14", "#c48238", "#fcd385"] },
    { id: "night",       label: "Night",       detail: "Easy on the eyes after dark — full dark mode.",          tone: "dark",  swatch: ["#445c93", "#111827"],                     accentRGB: [105, 168, 255], mandelSwatch: ["#03050d", "#142247", "#3b82f6", "#a5c9ff"] },
    { id: "vaporwave",   label: "Vaporwave",   detail: "Pastel twilight, tiled horizons, and soft CRT phosphor.",         tone: "dark",  swatch: ["#271a46", "#efafcb", "#ade8df"],          accentRGB: [239, 175, 203], mandelSwatch: ["#07000d", "#590059", "#ff007f", "#00ffff"] },
    { id: "mandelbrot",  label: "Mandelbrot",  detail: "A slowly revolving fractal spiral in violet and molten gold.", tone: "dark",  swatch: ["#100620", "#6a0dad", "#ff8c00"],  accentRGB: [255, 140, 0], mandelSwatch: ["#100620", "#5b0e9b", "#ff8c00", "#ffd23f"] },
    { id: "lavalamp",    label: "Lava Lamp",   detail: "Hypnotic molten red wax drifting with glowing neon depth.", tone: "dark",  swatch: ["#18040b", "#ff1a40", "#ff6b81"],  accentRGB: [255, 42, 77], mandelSwatch: ["#18040b", "#7a081a", "#ff1a40", "#ff8ca3"] }
  ];

  // Picker samples use the same readable palette as the page, not decorative swatch colors.
  var PREVIEWS = {
    cosmos: ["#0b1129", "#182342", "#f2f5ff", "#91dcff", "#09142a"],
    naturalist: ["#eff0da", "#fffef4", "#213b31", "#245c43", "#ffffff"],
    renaissance: ["#f6e7ca", "#fff8e9", "#422a20", "#923c25", "#ffffff"],
    day: ["#e9f2fb", "#ffffff", "#1d1d1f", "#0066cc", "#ffffff"],
    night: ["#111a2b", "#2c2c2e", "#f5f5f7", "#69a8ff", "#09111f"],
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
  var DEFAULT_SKIN = { goldfish: "underwater" };
  var DEFAULT_BACKGROUND = { cosmos: "orbit", naturalist: "herbarium", renaissance: "drafting", 
    day: "daylight", night: "starlight", vaporwave: "harbor", emerald: "canopy", diamond: "prism", bark: "study", cobblestone: "cloister", sakura: "petals", topaz: "hive", goldfish: "goldfish", mandelbrot: "mandelbrot", lavalamp: "lavalamp" };

  THEMES.forEach(function (theme) {
    theme.defaultSkin = DEFAULT_SKIN[theme.id] || "glass";
    theme.defaultBackground = DEFAULT_BACKGROUND[theme.id] || "particles";
    theme.preview = PREVIEWS[theme.id];
    theme.family = ["cosmos", "vaporwave", "mandelbrot", "lavalamp"].indexOf(theme.id) >= 0 ? "expressive" : "quiet";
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
  function syncPresentation() {
    if (!root.document) return;
    var param = new URLSearchParams(root.location && root.location.search ? root.location.search : "").get("present");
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
    syncPresentation();
    loadSurfaces();
    bootSkin();
    root.addEventListener("storage", function (event) {
      if (event.key === PRESENTATION_KEY || event.key === null) syncPresentation();
    });
  }
})(typeof window !== "undefined" ? window : this);
