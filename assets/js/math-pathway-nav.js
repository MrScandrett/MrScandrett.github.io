(function () {
  "use strict";

  const script = document.currentScript;
  const main = document.querySelector("main");
  const map = document.querySelector("#module-math .math-progression-map");
  if (!script || (!main && !map)) return;

  const siteRoot = new URL("../../", script.src);
  const lessonPath = decodeURI(location.pathname.slice(siteRoot.pathname.length));
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("css/lessons/math-pathway.css", new URL("../", script.src)).href;
  if (!map) document.head.appendChild(stylesheet);

  const MEMORY_KEY = "classroomos:memory:v1";
  const CHECKS_KEY = "classroomos:math-checks:v1";

  const node = (tag, className, content) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content) element.textContent = content;
    return element;
  };
  const pageUrl = (path) => new URL(path, siteRoot).href;

  function loadVisitedLessons() {
    try {
      const raw = JSON.parse(localStorage.getItem(MEMORY_KEY));
      return (raw && raw.lessons && typeof raw.lessons === "object") ? raw.lessons : {};
    } catch (e) {
      return {};
    }
  }

  function loadSelfChecks() {
    try {
      const raw = JSON.parse(localStorage.getItem(CHECKS_KEY));
      return (raw && typeof raw === "object") ? raw : {};
    } catch (e) {
      return {};
    }
  }

  function saveSelfCheck(key, checked) {
    try {
      const checks = loadSelfChecks();
      if (checked) checks[key] = Date.now();
      else delete checks[key];
      localStorage.setItem(CHECKS_KEY, JSON.stringify(checks));
    } catch (e) {
      /* ignore private-mode storage restrictions */
    }
  }

  const VISITS_KEY = "classroomos:math-visits:v1";
  function visits() {
    try {
      return JSON.parse(localStorage.getItem(VISITS_KEY)) || {};
    } catch { return {}; }
  }

  const PRACTICE_KEY = "classroomos:math-practice:v1";
  function practiceCounts() {
    try { return JSON.parse(localStorage.getItem(PRACTICE_KEY)) || {}; }
    catch { return {}; }
  }

  function renderMap({ levels, steps, guides }) {
    const cards = [...map.querySelectorAll(".math-progression-step")];
    const action = map.querySelector(".math-progression-start");
    const status = map.querySelector(".math-progression-head small");
    const panel = node("div", "math-skill-panel");
    panel.id = "math-skill-panel";
    panel.hidden = true;
    map.append(panel);
    const grid = map.parentElement;
    const catalogToggle = node("button", "math-catalog-toggle", "Browse all lessons");
    catalogToggle.type = "button";
    catalogToggle.setAttribute("aria-pressed", "false");
    const actions = node("div", "math-progression-actions");
    action.before(actions);
    actions.append(action, catalogToggle);
    const stepsWrap = map.querySelector(".math-progression-steps");
    const tileAnchor = () => cards.some(card => card.hash === location.hash);
    let catalogRequested = tileAnchor();
    let selected;
    function syncCatalog() {
      // The site-wide search and grade/device filters operate on the original
      // tiles, so always reveal those results rather than hiding matches.
      const filtered = Boolean(grid.querySelector(".tile.grade-hidden, .tile.lesson-hidden"));
      const browsing = catalogRequested || filtered;
      grid.classList.toggle("math-catalog-open", browsing);
      catalogToggle.setAttribute("aria-pressed", String(browsing));
      catalogToggle.disabled = filtered;
      catalogToggle.textContent = filtered ? "Showing filtered lessons" : browsing ? "Back to learning path" : "Browse all lessons";
      stepsWrap.hidden = browsing;
      panel.hidden = browsing;
    }
    catalogToggle.addEventListener("click", () => {
      catalogRequested = !catalogRequested;
      syncCatalog();
    });
    window.addEventListener("hashchange", () => {
      if (tileAnchor()) {
        catalogRequested = true;
        syncCatalog();
        document.getElementById(location.hash.slice(1))?.scrollIntoView({block: "start"});
      }
    });
    const observer = new MutationObserver(records => {
      if (records.some(record => record.target.classList.contains("tile"))) syncCatalog();
    });
    observer.observe(grid, { subtree: true, attributes: true, attributeFilter: ["class"] });
    // Keep the mode switch ahead of the generic chapter browser.
    const shelf = grid.querySelector(".shelf-nav");
    if (shelf) map.after(shelf);

    const progressLabels = cards.map(card => {
      const label = node("span", "math-stage-progress");
      card.append(label);
      return label;
    });

    function refresh() {
      const history = visits();
      const explored = { ...loadVisitedLessons(), ...history };
      const checks = loadSelfChecks();
      const practice = practiceCounts();
      const count = s => practice[s.page]?.length || 0;
      const mastered = s => count(s) >= 3;
      const ready = s => checks[s.page] || mastered(s);
      const seen = step => isStepVisited(step, explored, checks);
      const last = steps.filter(s => history[s.page]).sort((a,b) => history[b.page] - history[a.page])[0];
      const next = last && ready(last)
        ? steps.slice(steps.indexOf(last) + 1).find(s => !ready(s)) : last;
      const target = next || steps.find(s => !ready(s)) || steps[0];
      action.href = pageUrl(target.page);
      action.textContent = (last === next && last ? "Resume" : last ? "Up next" : "Start") + " · " + target.title + " →";
      status.textContent = steps.filter(seen).length + " of " + steps.length + " explored · " +
        steps.filter(s => checks[s.page]).length + " self-checked · " + steps.filter(mastered).length + " practice badge" + (steps.filter(mastered).length === 1 ? "" : "s") + " in this browser.";
      if (selected === undefined) selected = Math.max(0, levels.findIndex(level => level.id === target.level));
      cards.forEach((card, i) => {
        const group = steps.filter(s => s.level === levels[i].id);
        card.setAttribute("aria-expanded", String(selected === i));
        progressLabels[i].textContent = group.length + " steps" + (group.some(seen) ? " · " + group.filter(seen).length + " explored" : "");
      });
      panel.replaceChildren();
      const level = levels[selected];
      const group = steps.filter(s => s.level === level.id);
      const heading = node("div", "math-stage-heading");
      heading.append(node("h3", "", level.name), node("p", "", level.outcome));
      panel.append(heading);
      let offset = 0;
      for (const unit of level.units || [{ title: "Lessons", steps: group.length }]) {
        const unitSection = node("div", "math-stage-unit");
        unitSection.append(node("h4", "", unit.title));
        const list = node("ol", "math-stage-list");
        list.start = offset + 1;
        unitSection.append(list);
        panel.append(unitSection);
        group.slice(offset, offset + unit.steps).forEach((step, index) => {
        const i = offset + index;
        const guide = guides[step.page];
        const item = node("li", "math-stage-lesson");
        const line = node("div", "math-stage-lesson-line");
        const link = node("a", "math-stage-lesson-link", step.title);
        link.href = pageUrl(step.page);
        const state = mastered(step) ? "✓ Practice badge" : count(step) ? count(step) + "/3 practice" : checks[step.page] ? "✓ Self-checked" : seen(step) ? "Explored" : "";
        if (step === target) item.classList.add("math-stage-next");
        line.append(node("span", "math-stage-number", String(i + 1)), link);
        if (step === target || state) line.append(node("span", "math-stage-state", step === target ? (last === next && last ? "Resume" : "Up next") : state));
        const row = node("details", "math-stage-details");
        const summary = node("summary", "", "Goal & review");
        summary.setAttribute("aria-label", "Goal and review for " + step.title);
        row.append(summary, node("p", "", guide.goal));
        item.append(line, row);
        list.append(item);
        const workshop = {
          "math-foundations-lab.html#counting": "Number bonds",
          "math-foundations-lab.html#place-value": "Regrouping",
          "math-foundations-lab.html#multiplication": "Written arithmetic",
          "math-foundations-lab.html#fractions": "Fraction operations",
          "math-foundations-lab.html#integers": "Signed numbers",
          "math-foundations-lab.html#equations": "Equations and inequalities",
          "fractions-decimals-percents.html": "Decimal arithmetic",
          "proportional-reasoning.html": "Ratio and percent workshop",
          "multiplication.html": "Long multiplication",
          "division.html": "Long division"
        }[step.page.split("/").pop()];
        if (workshop) {
          const activity = node("a", "", workshop + " →");
          const url = new URL(link.href);
          url.searchParams.set("workshop", "1");
          if (step.page.endsWith("/fractions-decimals-percents.html")) url.searchParams.set("activity","dadd");
          activity.href = url.href;
          row.append(document.createTextNode(" · "), activity);
        }
        const algebra = {
          "linear-equations-slope.html": {balance:"Variables on both sides",distribute:"Distribute and solve"},
          "algebra-tiles-factoring.html": {sum:"Add polynomials",difference:"Subtract polynomials",product:"Multiply binomials",factor:"Factor and solve"},
          "completing-the-square.html": {roots:"Quadratic formula",discriminant:"Classify roots",transform:"Transform a parabola"}
        }[step.page.split("/").pop()];
        for (const [id,title] of Object.entries(algebra || {})) {
          const activity = node("a", "", title);
          activity.href = link.href + "?workshop=1&activity=" + id;
          row.append(document.createTextNode(" · "), activity);
        }
        if (step.page.endsWith("/smart-blackboard.html")) {
          for (const [id,title] of Object.entries({construct:"Construction",triangle:"Triangle inequality",motion:"Transformations",proof:"Proofs",box:"Surface area & volume"})) {
            const lab = node("a", "", title);
            lab.href = link.href + "?lab=" + id;
            row.append(document.createTextNode(" · "), lab);
          }
        }
        if (count(step)) row.append(node("small", "", " · " + count(step) + "/3 independent" + (checks[step.page] ? " · Self-checked" : "")));
        if (guide.prereqLinks?.length) {
          const review = node("div", "math-skill-review", "Review first");
          for (const item of guide.prereqLinks) {
            const a = node("a", "", item.title);
            a.href = pageUrl(item.page);
            review.append(a);
          }
          row.append(review);
        }
        });
        offset += unit.steps;
      }
      if (selected < levels.length - 1) {
        const proceed = node("button", "math-stage-proceed button-primary", levels[selected + 1].id === 6 ? "Explore extensions →" : "Next stage: " + levels[selected + 1].name + " →");
        proceed.type = "button";
        proceed.addEventListener("click", () => {
          selected++;
          refresh();
          cards[selected].focus();
        });
        panel.append(proceed);
      }
      syncCatalog();
    }
    cards.forEach((card, i) => {
      card.setAttribute("aria-controls", panel.id);
      card.addEventListener("click", event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        selected = i;
        refresh();
      });
    });
    refresh();
    grid.classList.add("math-guided-ready");
    window.addEventListener("pageshow", refresh);
    window.addEventListener("storage", e => {
      if ([VISITS_KEY, CHECKS_KEY, PRACTICE_KEY, null].includes(e.key)) refresh();
    });
  }

  function isStepVisited(step, visitedMap, selfChecks) {
    return Boolean(visitedMap[step.page] || selfChecks[step.page]);
  }

  function createScratchpad() {
    const isLab = lessonPath.endsWith("math-foundations-lab.html");
    if (isLab) return null; // math-foundations-lab has per-station notebooks

    const box = node("details", "math-scratchpad");
    box.setAttribute("data-no-print", "");
    const summary = node("summary", "math-scratchpad-summary");
    summary.append(
      node("span", "math-scratchpad-title", "Math scratchpad"),
      node("span", "math-scratchpad-hint", "Grid / Lined paper")
    );
    box.append(summary);

    const body = node("div", "math-scratchpad-body");
    const toolbar = node("div", "math-scratchpad-toolbar");
    const toolsGroup = node("div", "math-scratchpad-group");

    const penBtn = node("button", "math-scratchpad-btn is-active", "Pen");
    penBtn.type = "button";
    const accentBtn = node("button", "math-scratchpad-btn", "Highlight");
    accentBtn.type = "button";
    const eraserBtn = node("button", "math-scratchpad-btn", "Eraser");
    eraserBtn.type = "button";
    const paperBtn = node("button", "math-scratchpad-btn", "Paper: Grid");
    paperBtn.type = "button";
    const undoBtn = node("button", "math-scratchpad-btn", "Undo");
    undoBtn.type = "button";
    const clearBtn = node("button", "math-scratchpad-btn", "Clear");
    clearBtn.type = "button";

    toolsGroup.append(penBtn, accentBtn, eraserBtn, paperBtn, undoBtn, clearBtn);
    toolbar.append(toolsGroup);

    const sheet = node("div", "math-scratchpad-sheet is-grid");
    const canvas = document.createElement("canvas");
    canvas.className = "math-scratchpad-canvas";
    canvas.setAttribute("aria-label", "Math scratchpad drawing canvas. Use the notes field next to it for keyboard work.");
    sheet.append(canvas);

    const notesWrap = node("div", "math-scratchpad-notes");
    const notesLabel = node("label", "math-scratchpad-notes-label", "Keyboard Scratchpad & Notes");
    const notesArea = document.createElement("textarea");
    notesArea.className = "math-scratchpad-textarea";
    notesArea.rows = 6;
    notesArea.placeholder = "Type equations, intermediate steps, or predictions here...\nExample:\n  1) Estimate: ...\n  2) Calculate: ...\n  3) Check: ...";
    notesLabel.append(notesArea);
    notesWrap.append(notesLabel);

    const workspace = node("div", "math-scratchpad-workspace");
    workspace.append(sheet, notesWrap);
    body.append(toolbar, workspace);
    box.append(body);

    let tool = "pen";
    let strokes = [];
    let activeStroke = null;
    let drawing = false;
    let dpr = 1;
    let width = 0;
    let height = 220;
    let ctx = null;

    function resize() {
      const rect = sheet.getBoundingClientRect();
      if (!rect.width) return;
      width = rect.width;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redraw();
    }

    function redraw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const inkColor = getComputedStyle(box).getPropertyValue("--math-ink").trim() || "#17233a";
      const blueColor = getComputedStyle(box).getPropertyValue("--math-blue").trim() || "#3157a4";
      strokes.forEach((stroke) => {
        ctx.save();
        if (stroke.tool === "eraser") {
          ctx.globalCompositeOperation = "destination-out";
          ctx.lineWidth = 18;
          ctx.strokeStyle = "#000";
        } else if (stroke.tool === "accent") {
          ctx.globalCompositeOperation = "source-over";
          ctx.lineWidth = 8;
          ctx.strokeStyle = blueColor;
          ctx.globalAlpha = 0.35;
        } else {
          ctx.globalCompositeOperation = "source-over";
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = inkColor;
        }
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        stroke.points.forEach((pt, idx) => {
          const x = pt.x * width;
          const y = pt.y * height;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.restore();
      });
    }

    function setTool(nextTool, activeBtn) {
      tool = nextTool;
      [penBtn, accentBtn, eraserBtn].forEach((b) => b.classList.toggle("is-active", b === activeBtn));
    }

    penBtn.addEventListener("click", () => setTool("pen", penBtn));
    accentBtn.addEventListener("click", () => setTool("accent", accentBtn));
    eraserBtn.addEventListener("click", () => setTool("eraser", eraserBtn));
    paperBtn.addEventListener("click", () => {
      const isGrid = sheet.classList.toggle("is-grid");
      sheet.classList.toggle("is-lined", !isGrid);
      paperBtn.textContent = isGrid ? "Paper: Grid" : "Paper: Lined";
    });
    undoBtn.addEventListener("click", () => {
      strokes.pop();
      redraw();
    });
    clearBtn.addEventListener("click", () => {
      strokes = [];
      redraw();
    });

    function getPoint(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(1, (e.clientX - rect.left) / (rect.width || 1))),
        y: Math.max(0, Math.min(1, (e.clientY - rect.top) / (rect.height || 1)))
      };
    }

    canvas.addEventListener("pointerdown", (e) => {
      if (!ctx) resize();
      drawing = true;
      activeStroke = { tool, points: [getPoint(e)] };
      strokes.push(activeStroke);
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      redraw();
      e.preventDefault();
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drawing || !activeStroke) return;
      activeStroke.points.push(getPoint(e));
      redraw();
      e.preventDefault();
    });
    const stopDrawing = () => {
      drawing = false;
      activeStroke = null;
    };
    canvas.addEventListener("pointerup", stopDrawing);
    canvas.addEventListener("pointercancel", stopDrawing);

    box.addEventListener("toggle", () => {
      if (box.open) requestAnimationFrame(resize);
    });
    window.addEventListener("resize", () => {
      if (box.open) resize();
    });

    return box;
  }

  fetch(pageUrl("data/math-pathway.json"))
    .then((response) => {
      if (!response.ok) throw new Error("Math pathway data unavailable");
      return response.json();
    })
    .then((data) => {
      function loadApplications() {
        const applications = node("script");
        applications.src = pageUrl("assets/js/math-in-action.js");
        document.head.append(applications);
      }
      if (map) {
        renderMap(data);
        loadApplications();
        return;
      }
      const baseGuide = data.guides && data.guides[lessonPath];
      const steps = data.steps || [];
      if (!baseGuide || !steps.length) return;

      const indices = steps.reduce((found, step, index) => {
        if (step.page.split("#")[0] === lessonPath) found.push(index);
        return found;
      }, []);
      if (!indices.length) return;

      const practice = node("div", "math-practice");
      practice.hidden = true;
      main.append(practice);
      loadApplications();
      function showPractice() {
        practice.hidden = atHub() || !window.MathPractice;
        if (practice.hidden) {
          delete practice.dataset.page;
          practice.replaceChildren();
          return;
        }
        const page = steps[currentIndex()].page;
        if (practice.dataset.page === page) return;
        practice.dataset.page = page;
        window.MathPractice.mount(practice, page);
      }
      if (!window.MathPractice) {
        const loader = node("script");
        loader.src = pageUrl("assets/js/math-practice.js");
        loader.onload = showPractice;
        document.head.append(loader);
      }

      const guidePanel = node("details", "math-lesson-guide");
      guidePanel.append(node("summary", "math-tools-summary", "Lesson guide & tools"));
      main.append(guidePanel);

      const scratchpad = createScratchpad();
      if (scratchpad) guidePanel.append(scratchpad);

      const body = node("div", "math-lesson-guide-body");
      const overview = node("div", "math-lesson-guide-overview");
      overview.append(node("h2", "", "What you will learn"));
      const goalEl = node("p", "math-lesson-guide-goal");
      overview.append(goalEl);
      const readiness = node("p", "math-lesson-guide-readiness");
      const prereqLinksWrap = node("div", "math-guide-prereqs");
      overview.append(readiness, prereqLinksWrap);
      body.append(overview);

      const action = node("div", "math-lesson-guide-action");
      action.append(node("strong", "", "Start here"));
      const startText = node("p", "");
      const startLink = node("a", "math-lesson-guide-start", "Go to the first task");
      action.append(startText, startLink);
      body.append(action);
      guidePanel.append(body);

      const checkRow = node("div", "math-lesson-guide-check");
      const checkLabel = node("label", "math-lesson-guide-check-toggle");
      const checkInput = document.createElement("input");
      checkInput.type = "checkbox";
      checkInput.className = "math-lesson-guide-checkbox";
      const checkText = node("span", "math-lesson-guide-check-text");
      const checkBadge = node("span", "math-lesson-guide-check-badge", "Mark ready");
      checkLabel.append(checkInput, checkText, checkBadge);
      checkRow.append(checkLabel);
      guidePanel.append(checkRow);

      let reviewEl = null;
      if (baseGuide.review) {
        reviewEl = node("p", "math-lesson-guide-review");
        reviewEl.append(document.createTextNode("Source check · " + baseGuide.review.scope + " · " + baseGuide.review.date + " · "));
        const source = node("a", "", baseGuide.review.source);
        source.href = baseGuide.review.url;
        reviewEl.append(source);
        guidePanel.append(reviewEl);
      }

      const nav = node("nav", "math-pathway");
      nav.setAttribute("aria-label", "Continue learning mathematics");
      guidePanel.append(nav);

      function currentIndex() {
        const exact = indices.find((index) => steps[index].page === lessonPath + location.hash);
        return exact === undefined ? indices[0] : exact;
      }

      function resolveGuide() {
        const keyed = data.guides && data.guides[lessonPath + location.hash];
        return keyed || baseGuide;
      }

      function makeStepLink(step, label, visited) {
        const link = node("a", "math-pathway-step" + (visited ? " is-visited" : ""));
        link.href = pageUrl(step.page);
        const meta = node("small", "");
        meta.textContent = label + (visited ? " · Visited ✓" : "");
        link.append(meta);
        link.append(node("strong", "", step.title));
        return link;
      }

      function syncCheckState(stepKey, isLab) {
        const checks = loadSelfChecks();
        const checked = isLab
          ? Boolean(checks[stepKey])
          : Boolean(checks[stepKey] || checks[lessonPath]);
        checkInput.checked = checked;
        checkBadge.textContent = checked ? "Self-checked ✓" : "I can explain this";
        checkRow.classList.toggle("is-checked", checked);
      }

      function atHub() {
        return indices.length > 1 && !indices.some(i => steps[i].page === lessonPath + location.hash);
      }

      function recordVisit() {
        if (atHub()) return;
        const page = steps[currentIndex()].page;
        try {
          localStorage.setItem(VISITS_KEY, JSON.stringify({ ...visits(), [page]: Date.now() }));
        } catch { /* Lessons remain usable without storage. */ }
      }

      checkInput.addEventListener("change", () => {
        const step = steps[currentIndex()];
        if (!atHub()) saveSelfCheck(step.page, checkInput.checked);
        render();
      });

      function render() {
        const index = currentIndex();
        const step = steps[index];
        const level = data.levels.find((item) => item.id === step.level);
        if (!level) return;
        const activeGuide = resolveGuide();
        const visitedMap = { ...loadVisitedLessons(), ...visits() };
        const selfChecks = loadSelfChecks();
        const isLab = lessonPath.endsWith("math-foundations-lab.html");
        const isLabHub = atHub();
        showPractice();
        checkRow.hidden = isLabHub;
        checkInput.disabled = isLabHub;

        const sameLevel = steps.filter((item) => item.level === step.level);
        const levelPos = sameLevel.indexOf(step) + 1;
        const visitedInLevel = sameLevel.filter((item) => isStepVisited(item, visitedMap, selfChecks)).length;

        syncCheckState(isLabHub ? lessonPath : step.page, isLab && !isLabHub);

        goalEl.textContent = activeGuide.goal;

        readiness.replaceChildren(
          node("strong", "", "Helpful to know: "),
          document.createTextNode(activeGuide.prerequisite)
        );

        prereqLinksWrap.replaceChildren();
        const prereqList = Array.isArray(activeGuide.prereqLinks) ? activeGuide.prereqLinks : [];
        if (prereqList.length) {
          prereqLinksWrap.hidden = false;
          prereqLinksWrap.append(node("span", "math-guide-prereqs-label", "Builds on:"));
          prereqList.forEach((item) => {
            const pill = node("a", "math-guide-prereq-pill", item.title);
            pill.href = pageUrl(item.page);
            prereqLinksWrap.append(pill);
          });
        } else {
          prereqLinksWrap.hidden = true;
        }

        startLink.href = "#" + activeGuide.anchor;
        startText.textContent = activeGuide.start;

        checkText.replaceChildren(
          node("strong", "", "Before you leave: "),
          document.createTextNode(activeGuide.check)
        );

        nav.replaceChildren();
        const head = node("div", "math-pathway-head");
        const name = node("div");
        name.append(node("strong", "", isLabHub ? "Choose a station to continue" : "Level " + level.id + " · " + level.name + " (" + level.grades + ")"));
        if (location.protocol !== "file:") {
          const badge = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          badge.setAttribute("aria-hidden", "true");
          badge.setAttribute("focusable", "false");
          badge.setAttribute("viewBox", "0 0 32 32");
          badge.style.cssText = "display:inline-block;width:1.35em;height:1.35em;vertical-align:-.3em;margin-inline-end:.4em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round";
          const symbol = document.createElementNS(badge.namespaceURI, "use");
          symbol.setAttribute("href", pageUrl("assets/images/themes/department-emblems.svg#module-math"));
          badge.append(symbol);
          name.firstChild.prepend(badge);
        }
        const subText = isLabHub
          ? "Pick your starting point and follow any station link."
          : "Lesson " + levelPos + " of " + sameLevel.length + " in this level" + (visitedInLevel > 0 ? " · " + visitedInLevel + " of " + sameLevel.length + " explored" : "");
        name.append(node("span", "", subText));
        head.append(name);

        const actionsWrap = node("div", "math-pathway-actions");
        const all = node("a", "math-pathway-browse", "Browse all math lessons");
        all.href = pageUrl("steam-lessons.html#module-math");
        actionsWrap.append(all);
        head.append(actionsWrap);
        nav.append(head);

        if (!isLabHub) {
          const pct = sameLevel.length ? Math.round((visitedInLevel / sameLevel.length) * 100) : 0;
          const progressTrack = node("div", "math-pathway-progress-bar");
          progressTrack.setAttribute("aria-hidden", "true");
          const progressFill = node("div", "math-pathway-progress-fill");
          progressFill.style.width = pct + "%";
          progressTrack.append(progressFill);
          nav.append(progressTrack);

          const links = node("div", "math-pathway-links");
          const prevStep = steps[index - 1];
          const nextStep = steps[index + 1];
          if (prevStep) {
            const prevLevel = data.levels.find((l) => l.id === prevStep.level);
            const prevLabel = prevStep.level !== step.level && prevLevel
              ? "Previous level · L" + prevLevel.id + " (" + prevLevel.grades + ")"
              : "Previous idea";
            links.append(makeStepLink(prevStep, prevLabel, isStepVisited(prevStep, visitedMap, selfChecks)));
          }
          if (nextStep) {
            const nextLevel = data.levels.find((l) => l.id === nextStep.level);
            const nextLabel = nextStep.level !== step.level && nextLevel
              ? "Level up → L" + nextLevel.id + " · " + nextLevel.name
              : "Next idea";
            links.append(makeStepLink(nextStep, nextLabel, isStepVisited(nextStep, visitedMap, selfChecks)));
          }
          nav.append(links);
        }

        const drawer = node("details", "math-pathway-map");
        const summary = node("summary", "math-pathway-map-summary");
        summary.append(
          node("span", "math-pathway-map-title", "View all " + sameLevel.length + " lessons in " + level.name),
          node("span", "math-pathway-map-progress", visitedInLevel + " / " + sameLevel.length + " explored")
        );
        drawer.append(summary);

        const list = node("ol", "math-pathway-map-list");
        sameLevel.forEach((lvlStep, idx) => {
          const li = node("li", "math-pathway-map-item");
          const isCurrent = lvlStep.page === step.page;
          const visited = isStepVisited(lvlStep, visitedMap, selfChecks);
          if (isCurrent) li.classList.add("is-current");
          if (visited) li.classList.add("is-visited");
          const a = node("a", "math-pathway-map-link");
          a.href = pageUrl(lvlStep.page);
          if (isCurrent) a.setAttribute("aria-current", "page");
          const num = node("span", "math-pathway-map-num", visited && !isCurrent ? "✓" : String(idx + 1));
          const titleSpan = node("span", "math-pathway-map-label", lvlStep.title);
          a.append(num, titleSpan);
          li.append(a);
          list.append(li);
        });
        drawer.append(list);

        const levelSwitcher = node("div", "math-pathway-levels");
        levelSwitcher.append(node("span", "math-pathway-levels-label", "Jump to another level:"));
        data.levels.forEach((lvl) => {
          const firstInLvl = steps.find((s) => s.level === lvl.id);
          if (!firstInLvl) return;
          const pill = node("a", "math-pathway-level-pill" + (lvl.id === level.id ? " is-active" : ""), "L" + lvl.id + " · " + lvl.name);
          pill.href = pageUrl(firstInLvl.page);
          pill.title = lvl.name + " (" + lvl.grades + ")";
          levelSwitcher.append(pill);
        });
        drawer.append(levelSwitcher);
        nav.append(drawer);
      }

      recordVisit();
      render();
      window.addEventListener("hashchange", () => { recordVisit(); render(); });
      window.addEventListener("math:station-clear", render);
      window.addEventListener("classroomos:memorychange", render);
    })
    .catch((error) => {
      console.warn("Mathematics pathway could not load:", error);
    });
})();
