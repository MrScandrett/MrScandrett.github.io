(function () {
  "use strict";

  var subjectLabels = {
    "math": "Math · Explore patterns",
    "space": "Space · Visit a planet",
    "physics": "Physics · Explore motion",
    "chemistry": "Chemistry · Explore elements",
    "lifesci": "Biology · Look inside a cell",
    "earth": "Earth science · Explore a globe",
    "engineering": "Engineering · Build a circuit",
    "fabrication": "Fabrication · Fold paper",
    "technical-elements": "Stagecraft · Plan a show",
    "design2d": "2D design · Draw",
    "design3d": "3D design · Sculpt",
    "cs": "Coding · Write a program",
    "ai": "AI & machine learning · Train a neuron",
    "robotics": "Robotics · Drive Dash",
    "web": "The Internet · Build a page",
    "gamedev": "Game design · Make a game",
    "art": "Art · Explore a painting",
    "music": "Music · Play a rhythm",
    "language": "Language & media · Analyze a message",
    "systems": "History & economics · Explore trade",
    "bible": "Bible · Explore Scripture"
};
  var directory = document.getElementById("catalog-module-directory");
  var browser = document.getElementById("catalog-browser");
  var backButton = document.getElementById("catalog-directory-button");
  var actions = document.getElementById("catalog-browser-actions");
  var previousButton = document.getElementById("catalog-previous-button");
  var nextButton = document.getElementById("catalog-next-button");
  var status = document.getElementById("catalog-browser-status");
  if (!directory || !browser || !backButton || !actions || !previousButton || !nextButton || !status) return;

  var sections = Array.prototype.slice.call(document.querySelectorAll(".module-section"));
  var volumeNames = {
    "1": ["Volume I · Foundations", "Mathematical thinking and the sky", "#3157a4"],
    "2": ["Volume II · Physical science", "Matter, forces, waves, and energy", "#1f4e79"],
    "3": ["Volume III · Life and Earth", "Living systems and a changing planet", "#287a58"],
    "4": ["Volume IV · Engineering and design", "Build, test, fabricate, and produce", "#c75a1b"],
    "5": ["Volume V · Computing and AI", "Code, games, algorithms, and machines", "#7046b3"],
    "6": ["Volume VI · Arts and society", "Design, language, history, and belief", "#8a3f55"]
  };
  var moduleColors = {
    math: "#818cf8", science: "#2588b5", engineering: "#c56d0a",
    technical: "#8750b5", technology: "#5269d4", art: "#c84782", bridge: "#2b827b"
  };
  var k2Summaries = {
    "module-math": "Play with numbers, shapes, patterns, and measuring.",
    "module-space": "Explore the Moon, planets, stars, and sky.",
    "module-physics": "Try motion, light, sound, and simple forces.",
    "module-lifesci": "Discover living things and how they grow.",
    "module-earth": "Explore weather, water, rocks, and our planet.",
    "module-engineering": "Build, test, and improve useful things.",
    "module-fabrication": "Make designs with materials and tools.",
    "module-technical-elements": "Explore sound, light, and stage technology.",
    "module-design3d": "Make and explore shapes in three dimensions.",
    "module-cs": "Give computers instructions and solve puzzles.",
    "module-ai": "Find out how computers follow rules, play games, and learn from examples.",
    "module-robotics": "Build robots and teach them to sense, think, and move.",
    "module-web": "Find out how computers talk to each other, stay safe online, and make your own web pages.",
    "module-gamedev": "Make games with stories, art, and code.",
    "module-music": "Explore rhythm, melody, instruments, and sound.",
    "module-language": "Tell stories and think about what messages mean.",
    "module-systems": "Explore how people live, work, and share.",
    "module-bible": "Read Bible stories and ask big questions."
  };
  var activeId = "";
  var selectedVolume = "all";

  function text(node, selector) {
    var match = node.querySelector(selector);
    return match ? match.textContent.trim() : "";
  }

  Object.keys(volumeNames).forEach(function (volume) {
    var members = sections.filter(function (section) { return section.dataset.compendiumVolume === volume; });
    if (!members.length) return;

    var row = document.createElement("section");
    row.className = "catalog-volume-row";
    row.dataset.catalogVolume = volume;
    row.style.setProperty("--catalog-volume-color", volumeNames[volume][2]);

    var label = document.createElement("div");
    label.className = "catalog-volume-label";
    label.innerHTML = '<span class="catalog-volume-number" aria-hidden="true">' + ["I", "II", "III", "IV", "V", "VI"][Number(volume) - 1] + '</span>' +
      '<span class="catalog-volume-copy"><strong>' + volumeNames[volume][0].split(" · ")[1] + '</strong><small>' + volumeNames[volume][1] + '</small></span>' +
      '<span class="catalog-volume-summary"></span>';

    var modules = document.createElement("div");
    modules.className = "catalog-volume-modules";
    modules.style.setProperty("--catalog-columns", String(Math.min(3, members.length)));

    members.forEach(function (section) {
      var button = document.createElement("button");
      var title = subjectLabels[section.id.slice(7)] || text(section, ".module-banner-title");
      var count = text(section, ".module-banner-count");
      var subtitle = text(section, ".module-banner-sub");
      var icon = text(section, ".module-banner-icon");
      if (location.protocol !== "file:") {
        icon = '<svg class="department-emblem" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false">' +
          '<use href="assets/images/themes/department-emblems.svg#' + section.id + '"/></svg>';
        var slot = section.querySelector(".module-banner-icon");
        if (slot) {
          slot.setAttribute("aria-hidden", "true");
          slot.innerHTML = icon;
        }
      }
      var theme = section.dataset.themeArea || "science";
      button.type = "button";
      button.className = "catalog-module-button";
      button.dataset.moduleTarget = section.id;
      button.dataset.themeArea = theme;
      button.dataset.originalCount = count;
      button.dataset.originalSubtitle = subtitle;
      button.title = subtitle; // the atlas rows hide the description; hover still gives it
      button.style.setProperty("--module-color", moduleColors[theme] || "var(--accent)");
      button.innerHTML = '<span class="catalog-module-icon" aria-hidden="true">' + icon + '</span>' +
        '<span class="catalog-module-copy"><strong>' + title + '</strong><span class="catalog-module-sub">' + subtitle + '</span>' +
        '<small class="catalog-module-count">' + count + '</small></span>' +
        '<span class="catalog-module-action">Open lessons <span aria-hidden="true">↗</span></span>';
      button.addEventListener("click", function () { showModule(section.id, true); });
      modules.appendChild(button);
    });

    row.appendChild(label);
    row.appendChild(modules);
    directory.appendChild(row);
  });

  function setDrawer(section, open) {
    var banner = section.querySelector(".module-banner");
    var drawer = banner ? banner.nextElementSibling : null;
    if (!banner || !drawer) return;
    banner.removeAttribute("role");
    banner.removeAttribute("aria-expanded");
    banner.tabIndex = -1;
    banner.classList.toggle("open", open);
    drawer.style.maxHeight = open ? "none" : "0";
  }

  function scrollToShelf(section, behavior) {
    var browserStyle = window.getComputedStyle(browser);
    var top = parseFloat(browserStyle.top) || 0;
    var gap = parseFloat(browserStyle.marginBottom) || 0;
    var sectionTop = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: Math.max(0, sectionTop - browser.getBoundingClientRect().height - gap - top - 8),
      behavior: behavior
    });
  }

  // Resolve both a subject URL and an authored chapter permalink. Chapter
  // anchors are explicitly opted in so unrelated page fragments are untouched.
  function catalogHashTarget() {
    var target = document.getElementById(location.hash.slice(1));
    if (!target) return null;
    if (target.classList.contains("module-section")) return { section: target, anchor: null };
    if (!target.hasAttribute("data-catalog-anchor")) return null;
    var section = target.closest(".module-section");
    return section ? { section: section, anchor: target } : null;
  }

  function scrollToCatalogAnchor(anchor, focus) {
    if (!anchor || !anchor.getClientRects().length) return false;
    var style = window.getComputedStyle(browser);
    var offset = (parseFloat(style.top) || 0) + browser.offsetHeight + 12;
    var heading = anchor.querySelector("strong") || anchor;
    if (focus) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    window.scrollTo({
      top: Math.max(0, anchor.getBoundingClientRect().top + window.scrollY - offset),
      behavior: "instant"
    });
    return true;
  }

  function showDirectory(shouldFocus) {
    var hadSubject = Boolean(activeId);
    activeId = "";
    document.body.classList.add("catalog-directory-view");
    document.body.classList.remove("catalog-module-view");
    actions.hidden = true;
    directory.hidden = false;
    sections.forEach(function (section) {
      section.classList.remove("catalog-active-module");
      setDrawer(section, false);
    });
    directory.querySelectorAll(".catalog-module-button").forEach(function (button) {
      button.removeAttribute("aria-current");
    });
    status.textContent = "Choose a subject to see its lessons.";
    if (hadSubject) window.dispatchEvent(new CustomEvent("catalogsubjectchange", { detail: { section: null } }));
    if (history.replaceState && catalogHashTarget()) history.replaceState(null, "", location.pathname + location.search);
    if (shouldFocus) {
      browser.scrollIntoView({ behavior: "smooth", block: "start" });
      var first = directory.querySelector(".catalog-module-button:not([hidden])");
      if (first) first.focus({ preventScroll: true });
    }
  }

  function showModule(id, shouldScroll, fromPrevNext) {
    var section = document.getElementById(id);
    if (!section || !section.classList.contains("module-section")) return;
    // A subject is a complete shelf. Clear the older volume filter before
    // opening it so previous/next navigation can never land on a hidden shelf.
    if (typeof window.setCompendiumVolume === "function" && selectedVolume !== "all") {
      window.setCompendiumVolume("all", { source: "module-browser" });
    }
    section.hidden = false;
    section.classList.remove("volume-collapsed");
    var changedSubject = activeId !== id;
    activeId = id;
    document.body.classList.remove("catalog-directory-view");
    document.body.classList.add("catalog-module-view");
    actions.hidden = false;
    directory.hidden = true;
    sections.forEach(function (candidate) {
      var active = candidate === section;
      candidate.classList.toggle("catalog-active-module", active);
      setDrawer(candidate, active);
    });
    directory.querySelectorAll(".catalog-module-button").forEach(function (button) {
      if (button.dataset.moduleTarget === id) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
    if (changedSubject) window.dispatchEvent(new CustomEvent("catalogsubjectchange", { detail: { section: section } }));
    var volume = section.dataset.compendiumVolume;
    var volumeTitle = volumeNames[volume] ? volumeNames[volume][0] : "Lesson library";
    status.textContent = volumeTitle + " → " + text(section, ".module-banner-title") + " · " + text(section, ".module-banner-count") + ".";
    var availableSections = sections.filter(function (candidate) {
      var button = directory.querySelector('[data-module-target="' + candidate.id + '"]');
      return button && !button.hidden;
    });
    if (!availableSections.length) availableSections = [section];
    var activeIndex = availableSections.indexOf(section);
    var previous = availableSections[(activeIndex - 1 + availableSections.length) % availableSections.length];
    var next = availableSections[(activeIndex + 1) % availableSections.length];
    previousButton.dataset.moduleTarget = previous.id;
    nextButton.dataset.moduleTarget = next.id;
    previousButton.setAttribute("aria-label", "Previous subject: " + text(previous, ".module-banner-title"));
    nextButton.setAttribute("aria-label", "Next subject: " + text(next, ".module-banner-title"));
    // Opening a shelf from the directory is a real history step, so Back
    // returns to the directory instead of leaving the page. Prev/next and
    // reloads just update the current entry.
    var hashTarget = catalogHashTarget();
    var shelfHash = !shouldScroll && hashTarget && hashTarget.section === section && hashTarget.anchor
      ? location.hash : "#" + id;
    if (history.pushState && shouldScroll && !fromPrevNext && !(history.state && history.state.catalogModule)) {
      history.pushState({ catalogModule: id }, "", shelfHash);
    } else if (history.replaceState) {
      history.replaceState({ catalogModule: id }, "", shelfHash);
    }
    if (shouldScroll) {
      var previousFocus = document.activeElement;
      var banner = section.querySelector(".module-banner");
      window.requestAnimationFrame(function () {
        if (activeId !== id || document.activeElement !== previousFocus) return;
        if (banner) banner.focus({ preventScroll: true });
        scrollToShelf(section, "instant");
      });
    }
  }

  function refreshView() {
    var subject = document.getElementById("lesson-subject-filter");
    var selectedTheme = subject ? subject.value : "all";
    var grade = document.getElementById("lesson-grade-filter");
    var selectedGrade = grade ? grade.value : "all";
    // All subjects at once is a one-screen atlas of compact rows. One volume, or
    // K-2 with its large print, has the room for the full description cards.
    directory.classList.toggle("is-atlas", selectedVolume === "all" && selectedGrade !== "k2");
    var visibleButtons = 0;
    directory.querySelectorAll(".catalog-module-button").forEach(function (button) {
      var row = button.closest(".catalog-volume-row");
      var section = document.getElementById(button.dataset.moduleTarget);
      var matches = section ? Array.prototype.filter.call(section.querySelectorAll(".tile"), function (tile) {
        return !tile.classList.contains("grade-hidden") && !tile.classList.contains("lesson-hidden");
      }).length : 0;
      var volumeMatches = selectedVolume === "all" || (row && row.dataset.catalogVolume === selectedVolume);
      var visible = matches > 0 && volumeMatches && (selectedTheme === "all" || button.dataset.themeArea === selectedTheme);
      button.hidden = !visible;
      var count = button.querySelector(".catalog-module-count");
      if (count) count.textContent = selectedGrade === "all" ? button.dataset.originalCount :
        matches + (matches === 1 ? " lesson" : " lessons") + " for " + grade.options[grade.selectedIndex].text;
      var subtitle = button.querySelector(".catalog-module-sub");
      if (subtitle) subtitle.textContent = selectedGrade === "k2" ?
        (k2Summaries[button.dataset.moduleTarget] || button.dataset.originalSubtitle) : button.dataset.originalSubtitle;
      if (visible) visibleButtons += 1;
    });
    directory.querySelectorAll(".catalog-volume-row").forEach(function (row) {
      var volumeMatches = selectedVolume === "all" || row.dataset.catalogVolume === selectedVolume;
      var visibleCount = row.querySelectorAll(".catalog-module-button:not([hidden])").length;
      row.hidden = !volumeMatches || !visibleCount;
      row.classList.toggle("catalog-volume-single", visibleCount === 1);
      var summary = row.querySelector(".catalog-volume-summary");
      if (summary) summary.textContent = visibleCount + (visibleCount === 1 ? " subject" : " subjects");
    });
    if (activeId) {
      var activeButton = directory.querySelector('[data-module-target="' + activeId + '"]');
      if (activeButton && activeButton.hidden) showDirectory(false);
      else {
        showModule(activeId, false);
        var activeSection = document.getElementById(activeId);
        var visibleLessons = activeSection ? Array.prototype.filter.call(activeSection.querySelectorAll(".tile"), function (tile) {
          return !tile.classList.contains("grade-hidden") && !tile.classList.contains("lesson-hidden");
        }).length : 0;
        var filterStatus = document.getElementById("lesson-filter-status");
        var grade = document.getElementById("lesson-grade-filter");
        if (filterStatus && grade) {
          var gradeText = grade.value === "all" ? "all learning levels" : "grades " + grade.options[grade.selectedIndex].text;
          filterStatus.textContent = "Showing " + visibleLessons + " lessons in this shelf for " + gradeText + ".";
        }
      }
    } else {
      status.textContent = visibleButtons
        ? visibleButtons + (visibleButtons === 1 ? " subject" : " subjects") + " available."
        : "No subjects match. Try another grade, volume, or search.";
    }
  }

  backButton.addEventListener("click", function () {
    // If we pushed the shelf entry, step back through history so the
    // directory entry (and its scroll spot) is reused.
    if (history.state && history.state.catalogModule && history.length > 1) history.back();
    else showDirectory(true);
  });
  previousButton.addEventListener("click", function () { showModule(previousButton.dataset.moduleTarget, true, true); });
  nextButton.addEventListener("click", function () { showModule(nextButton.dataset.moduleTarget, true, true); });
  // Chapter jumps stay within the current shelf history entry. This keeps
  // the directory Back button working after visiting several chapters.
  document.addEventListener("click", function (event) {
    var link = event.target.closest && event.target.closest("a[data-catalog-jump]");
    if (!link) return;
    if (link.getAttribute("aria-disabled") === "true") {
      event.preventDefault();
      return;
    }
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    var anchor = document.getElementById(link.hash.slice(1));
    if (!anchor || !anchor.hasAttribute("data-catalog-anchor")) return;
    var section = anchor.closest(".module-section");
    if (!section || !anchor.getClientRects().length) return;
    event.preventDefault();
    if (history.replaceState) history.replaceState({ catalogModule: section.id }, "", "#" + anchor.id);
    scrollToCatalogAnchor(anchor, true);
  });
  window.addEventListener("hashchange", function () {
    var target = catalogHashTarget();
    if (target) {
      showModule(target.section.id, false);
      if (target.anchor) window.requestAnimationFrame(function () {
        if (!scrollToCatalogAnchor(target.anchor, true)) scrollToShelf(target.section, "instant");
      });
    } else if (!location.hash) showDirectory(false);
  });
  window.addEventListener("compendiumvolumechange", function (event) {
    selectedVolume = event.detail && event.detail.volume ? String(event.detail.volume) : "all";
    if (event.detail && event.detail.userInitiated && activeId) {
      showDirectory(false);
      browser.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    refreshView();
  });
  window.refreshCatalogModuleView = refreshView;

  var initialTarget = catalogHashTarget();
  if (initialTarget) showModule(initialTarget.section.id, false);
  else showDirectory(false);
  refreshView();

  // A direct subject URL lands at the subject controls; a chapter permalink
  // lands at that chapter after the active shelf has been opened and laid out.
  if (initialTarget) {
    window.addEventListener("load", function () {
      var entry = performance.getEntriesByType("navigation")[0];
      if (entry && entry.type === "back_forward") return;
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          if (activeId !== initialTarget.section.id) return;
          if (!scrollToCatalogAnchor(initialTarget.anchor, false)) scrollToShelf(initialTarget.section, "instant");
        });
      });
    }, { once: true });
  }

  // Remember where the reader was on this page so Back from a lesson lands
  // on the same spot (the shelf is rebuilt on load, so the browser's own
  // scroll restore often lands in the wrong place).
  var scrollKey = "steam-lessons:scroll";
  function saveScroll() {
    try {
      sessionStorage.setItem(scrollKey, JSON.stringify({ hash: location.hash, y: window.scrollY }));
    } catch (e) { /* storage blocked: fall back to browser behaviour */ }
  }
  window.addEventListener("pagehide", saveScroll);
  document.addEventListener("click", function (event) {
    if (event.target.closest && event.target.closest("a[href]")) saveScroll();
  }, true);
  try {
    var nav = performance.getEntriesByType("navigation")[0];
    var saved = JSON.parse(sessionStorage.getItem(scrollKey) || "null");
    if (nav && nav.type === "back_forward" && saved && saved.hash === location.hash) {
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      window.requestAnimationFrame(function () { window.scrollTo(0, saved.y); });
    }
  } catch (e) { /* ignore */ }
})();
