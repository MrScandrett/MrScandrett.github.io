(function () {
  "use strict";

  const KNOWLEDGE_SIM = {
    mode: "centralized",
    selectedId: "water",
    disruptions: 0,
    sites: [
      { id: "alexandria", name: "Alexandria" },
      { id: "nairobi", name: "Nairobi" },
      { id: "mumbai", name: "Mumbai" },
      { id: "saopaulo", name: "São Paulo" },
      { id: "toronto", name: "Toronto" },
      { id: "reykjavik", name: "Reykjavík" }
    ],
    recordBlueprints: [
      { id: "water", icon: "◉", name: "Clean-water map" },
      { id: "medicine", icon: "+", name: "Medicine guide" },
      { id: "seeds", icon: "◇", name: "Seed catalog" },
      { id: "language", icon: "Aa", name: "Language archive" },
      { id: "engineering", icon: "△", name: "Bridge plans" },
      { id: "history", icon: "⌁", name: "Oral histories" }
    ],
    disruptionSites: ["alexandria", "nairobi", "toronto"],
    records: [],
    siteState: {},
    log(message, reset = false) {
      const eventLog = document.getElementById("eventLog");
      if (!eventLog) return;
      if (reset) eventLog.innerHTML = "";
      const item = document.createElement("li");
      item.textContent = message;
      eventLog.prepend(item);
      while (eventLog.children.length > 5) eventLog.lastChild.remove();
    },
    isSiteOnline(siteId) {
      return this.siteState[siteId] !== false;
    },
    availableCopies(record) {
      return record.copies.filter((siteId) => this.isSiteOnline(siteId));
    },
    accessibleRecords() {
      return this.records.filter((record) => this.availableCopies(record).length > 0);
    },
    locationsInUse() {
      return new Set(this.records.flatMap((record) => this.availableCopies(record))).size;
    },
    updateKpis() {
      const accessible = this.accessibleRecords().length;
      const availableCopies = this.records.reduce((sum, record) => sum + this.availableCopies(record).length, 0);
      document.getElementById("recordsSafeCount").textContent = `${accessible} / ${this.records.length}`;
      document.getElementById("copyCount").textContent = String(availableCopies);
      document.getElementById("locationCount").textContent = String(this.locationsInUse());
      document.getElementById("disruptionCount").textContent = `${this.disruptions} / 3`;
    },
    render() {
      document.getElementById("modeCentralized").classList.toggle("is-active", this.mode === "centralized");
      document.getElementById("modeDistributed").classList.toggle("is-active", this.mode === "distributed");
      const stage = document.getElementById("topologyStage");
      const recordsMarkup = this.records.map((record) => {
        const available = this.availableCopies(record);
        const copiesMarkup = record.copies.map((siteId, copyIndex) => {
          const site = this.sites.find((item) => item.id === siteId);
          const online = this.isSiteOnline(siteId);
          return `<span class="rescue-copy${online ? "" : " is-offline"}">${online ? "●" : "×"} ${site.name}${record.copies.filter((id, index) => id === siteId && index < copyIndex).length ? " copy" : ""}</span>`;
        }).join("");
        return `<button type="button" class="rescue-record${record.id === this.selectedId ? " is-selected" : ""}${available.length ? "" : " is-unavailable"}" data-record-id="${record.id}" aria-pressed="${record.id === this.selectedId}">
          <span class="rescue-record-head"><span class="rescue-record-icon">${record.icon}</span>${record.name}</span>
          <span class="rescue-copy-row">${copiesMarkup || '<span class="rescue-copy is-offline">No accessible copy</span>'}</span>
        </button>`;
      }).join("");
      const sitesMarkup = this.sites.map((site) => {
        const online = this.isSiteOnline(site.id);
        const copies = this.records.reduce((sum, record) => sum + record.copies.filter((id) => id === site.id).length, 0);
        return `<div class="rescue-site${online ? "" : " is-offline"}">${site.name}<small>${online ? `${copies} ${copies === 1 ? "copy" : "copies"}` : "offline"}</small></div>`;
      }).join("");
      const missionText = this.disruptions === 0
        ? "Choose a record and place backups before drawing a disruption."
        : this.disruptions < 3
          ? "Repair the weak spots, then draw the next disruption."
          : `${this.accessibleRecords().length} of 6 unique records remain accessible.`;
      stage.innerHTML = `<div class="rescue-board">
        <div class="rescue-mission"><strong>Community Recovery Collection</strong><span>${missionText}</span></div>
        <div class="rescue-records">${recordsMarkup}</div>
        <div class="rescue-sites" aria-label="Archive locations">${sitesMarkup}</div>
      </div>`;
      stage.querySelectorAll("[data-record-id]").forEach((button) => {
        button.addEventListener("click", () => {
          this.selectedId = button.dataset.recordId;
          this.render();
          const record = this.records.find((item) => item.id === this.selectedId);
          document.getElementById("labStatus").textContent = `${record.name} selected. It currently exists in ${new Set(record.copies).size} independent location${new Set(record.copies).size === 1 ? "" : "s"}.`;
        });
      });
      this.updateKpis();
    },
    backupSelected() {
      const record = this.records.find((item) => item.id === this.selectedId);
      if (!record || !this.availableCopies(record).length) {
        document.getElementById("labStatus").textContent = "That record has no accessible copy, so it cannot be backed up. Restart the scenario to try a different plan.";
        return;
      }
      let targetSite = "alexandria";
      if (this.mode === "distributed") {
        const copySites = new Set(record.copies);
        const candidates = this.sites.filter((site) => this.isSiteOnline(site.id) && !copySites.has(site.id));
        if (!candidates.length) {
          document.getElementById("labStatus").textContent = `${record.name} already has a copy at every available location.`;
          return;
        }
        const loadAt = (siteId) => this.records.reduce((sum, item) => sum + item.copies.filter((id) => id === siteId).length, 0);
        candidates.sort((a, b) => loadAt(a.id) - loadAt(b.id));
        targetSite = candidates[0].id;
      }
      record.copies.push(targetSite);
      const target = this.sites.find((site) => site.id === targetSite);
      if (this.mode === "centralized") {
        this.log(`${record.name}: another physical copy made inside Alexandria.`);
        document.getElementById("labStatus").textContent = `You now have ${record.copies.length} copies of ${record.name}, but all share Alexandria's building, power, and access risks. Copy count rose; location resilience did not.`;
      } else {
        this.log(`${record.name}: verified backup sent to ${target.name}.`);
        document.getElementById("labStatus").textContent = `${record.name} now exists in ${new Set(record.copies).size} independent locations. Its source label and checksum travel with the copy.`;
      }
      this.render();
    },
    disrupt() {
      if (this.disruptions >= this.disruptionSites.length) {
        document.getElementById("labStatus").textContent = "The three-event stress test is complete. Restart to compare another backup strategy.";
        return;
      }
      const siteId = this.disruptionSites[this.disruptions];
      const site = this.sites.find((item) => item.id === siteId);
      this.siteState[siteId] = false;
      this.disruptions += 1;
      const accessible = this.accessibleRecords().length;
      this.log(`Disruption ${this.disruptions}: ${site.name} is unavailable. ${accessible}/6 unique records remain accessible.`);
      if (accessible === 0) {
        document.getElementById("labStatus").textContent = `${site.name} went offline. Extra copies inside that same failure domain did not help: no record can currently be reached.`;
      } else if (accessible < this.records.length) {
        document.getElementById("labStatus").textContent = `${site.name} went offline. ${accessible} records survived elsewhere, but ${this.records.length - accessible} had no independent backup.`;
      } else {
        document.getElementById("labStatus").textContent = `${site.name} went offline, but every unique record remains accessible from another location. Redundancy worked.`;
      }
      this.render();
    },
    setMode(mode) {
      this.mode = mode;
      this.reset();
      this.log(mode === "centralized"
        ? "Single-site test started: all copies must remain inside Alexandria."
        : "Network test started: backups may move to independent locations.");
    },
    reset() {
      this.selectedId = "water";
      this.disruptions = 0;
      this.siteState = Object.fromEntries(this.sites.map((site) => [site.id, true]));
      this.records = this.recordBlueprints.map((record) => ({ ...record, copies: ["alexandria"] }));
      this.log("Six unique records begin in Alexandria. No independent backups exist yet.", true);
      document.getElementById("labStatus").textContent = this.mode === "centralized"
        ? "Select a record and make copies. Every new copy stays onsite, so watch the difference between more copies and more independent locations."
        : "Select records and send verified backups to independent locations before the first disruption.";
      this.render();
    },
    init() {
      this.reset();
    }
  };

  function shuffleArray(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  const FILTER_GAME = {
    mode: "alexandria",
    targetFact: "The Library of Alexandria's main weakness was centralization in one vulnerable institution.",
    alexandriaSources: [
      { title: "Head Librarian Notes", blurb: "Catalog report: one institution can preserve knowledge well, but concentrated collections are exposed to political instability.", credible: true, hit: true },
      { title: "Port Customs Ledger", blurb: "Records of copied scrolls arriving from across the Mediterranean.", credible: true, hit: false },
      { title: "Scholar's Commentary", blurb: "Classification matters because storing texts is useless without retrieval.", credible: true, hit: false },
      { title: "Court Rumor", blurb: "The library was infinite and could never be harmed.", credible: false, hit: false },
      { title: "Scribe Memo", blurb: "Translation and copying expand access, but the collection still depends on a single center.", credible: true, hit: false }
    ],
    internetSources: [],
    buildInternetSources() {
      const catalog = [
        {
          title: "University Archive Essay",
          blurb: "Peer-reviewed history: Alexandria's main structural weakness was concentrating scrolls in one institution exposed to war, funding cuts, and political instability.",
          credible: true,
          hit: true
        },
        {
          title: "Classics Lecture Notes",
          blurb: "Callimachus built the Pinakes, a 120-volume catalog proving that retrieval matters as much as raw storage.",
          credible: true,
          hit: false
        },
        {
          title: "Museum Papyrus Report",
          blurb: "Royal decrees required visiting ships to lend scrolls so scribes could copy them before returning the originals.",
          credible: true,
          hit: false
        },
        {
          title: "UNESCO Heritage Brief",
          blurb: "Papyrus decays within decades unless institutions continually fund recopying, climate care, and trained librarians.",
          credible: true,
          hit: false
        },
        {
          title: "Viral Thread",
          blurb: "Hot take: Alexandria failed simply because ancient readers got bored of heavy papyrus scrolls.",
          credible: false,
          hit: false
        },
        {
          title: "Top-10 Listicle",
          blurb: "10 Mind-Blowing Secrets They Hid in Alexandria (Number 4 Will Shock Your History Teacher!)",
          credible: false,
          hit: false
        },
        {
          title: "AI Summary Card",
          blurb: "Generated overview: the library was a medieval university in Rome that shut down in 1492 due to printing costs.",
          credible: false,
          hit: false
        },
        {
          title: "Anonymous Forum Reply",
          blurb: "Actually every single scroll was moved to Antarctica in secret tunnels before any fire started.",
          credible: false,
          hit: false
        },
        {
          title: "Short Video Clip",
          blurb: "60-second myth buster: humans would already be colonizing Mars if one building hadn't burned down.",
          credible: false,
          hit: false
        },
        {
          title: "Misattributed Quote Graphic",
          blurb: "Inspirational post claiming Aristotle wrote that Wi-Fi was invented in Alexandria.",
          credible: false,
          hit: false
        },
        {
          title: "SEO Blog Post",
          blurb: "Keyword-stuffed article repeating \"ancient books\" twenty times with zero citations or primary sources.",
          credible: false,
          hit: false
        },
        {
          title: "Nostalgia Repost",
          blurb: "Unsourced claim: everything written in the ancient world was automatically wiser and safer than modern books.",
          credible: false,
          hit: false
        },
        {
          title: "Rage-Bait Post",
          blurb: "Outrageous claim blaming one fictional librarian for throwing away half the collection for space.",
          credible: false,
          hit: false
        },
        {
          title: "Bot-Farm Recap",
          blurb: "Auto-translated blurb mixing up the Library of Alexandria with the Hanging Gardens of Babylon.",
          credible: false,
          hit: false
        },
        {
          title: "Sponsored Quiz",
          blurb: "Which Ancient Scroll Are You? Click through 18 ad slides before seeing any historical facts.",
          credible: false,
          hit: false
        },
        {
          title: "Conspiracy Podcast",
          blurb: "Three-hour episode arguing the library never existed and was invented by mapmakers.",
          credible: false,
          hit: false
        },
        {
          title: "Rumor Mill Snippet",
          blurb: "Unverified blog post claiming the collection held 50 million waterproof stone tablets.",
          credible: false,
          hit: false
        },
        {
          title: "Clickbait Reel",
          blurb: "You won't believe what archaeologists just found under Alexandria (caption links to unrelated crypto site).",
          credible: false,
          hit: false
        },
        {
          title: "Out-of-Context Screenshot",
          blurb: "Cropped textbook sentence presented without date, author, or chapter context.",
          credible: false,
          hit: false
        },
        {
          title: "Engagement Poll",
          blurb: "Vote now: Was the Library of Alexandria destroyed by pirates, aliens, or a volcano?",
          credible: false,
          hit: false
        },
        {
          title: "Copy-Paste Wiki Clone",
          blurb: "Ad-heavy mirror site with broken footnotes and an outdated 2004 vandalism edit still visible.",
          credible: false,
          hit: false
        },
        {
          title: "Sensationalized Headline",
          blurb: "Breaking: Scientists prove Alexandria held the secret to perpetual motion, article gives no study link.",
          credible: false,
          hit: false
        },
        {
          title: "Parody Account",
          blurb: "Satirical post from \"PtolemyOfficial\" bragging about charging overdue late fees on clay tablets.",
          credible: false,
          hit: false
        },
        {
          title: "Unsourced Comment Chain",
          blurb: "Heated argument in a comment section where nobody links an archive, historian, or primary text.",
          credible: false,
          hit: false
        }
      ];
      this.internetSources = shuffleArray(catalog);
    },
    currentSources() {
      return this.mode === "alexandria" ? this.alexandriaSources : this.internetSources;
    },
    render() {
      document.getElementById("filterAlexandriaBtn").classList.toggle("is-active", this.mode === "alexandria");
      document.getElementById("filterInternetBtn").classList.toggle("is-active", this.mode === "internet");
      const grid = document.getElementById("sourceGrid");
      grid.innerHTML = "";
      this.currentSources().forEach((source, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "atlas-source";
        button.innerHTML = `<strong>${source.title}</strong><br>${source.blurb}`;
        button.addEventListener("click", () => this.inspect(index));
        grid.appendChild(button);
      });
    },
    inspect(index) {
      const source = this.currentSources()[index];
      const result = document.getElementById("filterResult");
      const sourceButtons = document.querySelectorAll("#sourceGrid .atlas-source");
      const inspectedButton = sourceButtons[index];
      if (inspectedButton) {
        inspectedButton.classList.remove("is-reviewed-good", "is-reviewed-bad");
        inspectedButton.classList.add(source.credible ? "is-reviewed-good" : "is-reviewed-bad");
        inspectedButton.setAttribute("aria-label", `${source.title}: ${source.credible ? "credible source" : "unreliable source"}`);
      }
      if (source.hit) {
        result.innerHTML = `<strong>Signal found.</strong> ${source.blurb} This source answers the question directly.`;
      } else if (source.credible) {
        result.innerHTML = `<strong>Useful, but indirect.</strong> ${source.blurb} This is trustworthy context, but it does not fully answer the target question.`;
      } else {
        result.innerHTML = `<strong>Noise detected.</strong> ${source.blurb} This source adds confusion without reliable evidence.`;
      }
    },
    shuffle() {
      const items = shuffleArray(this.currentSources());
      if (this.mode === "alexandria") this.alexandriaSources = items;
      else this.internetSources = items;
      this.render();
      document.getElementById("filterResult").textContent = "Sources shuffled. Find the strongest signal again.";
    },
    reset() {
      this.buildInternetSources();
      this.mode = "alexandria";
      this.render();
      document.getElementById("filterResult").textContent = "Open a source and decide whether it helps you answer the question or adds noise.";
    },
    init() {
      this.buildInternetSources();
      this.render();
    }
  };

  function formatDataAmount(bytes) {
    const units = ["B", "KB", "MB", "GB", "TB", "PB", "EB", "ZB"];
    let value = bytes;
    let unitIndex = 0;
    while (value >= 1000 && unitIndex < units.length - 1) {
      value /= 1000;
      unitIndex += 1;
    }
    const decimals = value >= 100 ? 0 : value >= 10 ? 1 : 2;
    return `${value.toFixed(decimals)} ${units[unitIndex]}`;
  }

  function updateDataCounter() {
    const startedAt = Date.now();
    const target = document.getElementById("dataCounter");
    if (!target) return;
    // ~221 zettabytes of new data worldwide in 2026 (Statista) -> bytes/second
    const globalBytesPerSecond = (221e21) / (365.25 * 24 * 60 * 60);
    let timerId = null;

    const tick = () => {
      const seconds = Math.max(0, (Date.now() - startedAt) / 1000);
      target.textContent = formatDataAmount(seconds * globalBytesPerSecond);
    };

    const start = () => {
      tick();
      if (timerId === null && !document.hidden) {
        timerId = window.setInterval(tick, 250);
      }
    };

    const stop = () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    };

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });

    start();
  }

  const WORLD_DATA = {
    USA: { name: "United States", dataCenters: 5427, tier: 5, users: 324000000, usersPct: 93.1, usersYear: 2026, audience: true, note: "Hosts the world's largest data-center footprint by far, including about 44% of all installed data-center power capacity worldwide (roughly 54 of 122 GW). Also one of the top 3 destinations for new data-center investment in 2025." },
    DEU: { name: "Germany", dataCenters: 529, tier: 4, users: 78900000, usersPct: 93.5, usersYear: 2024, audience: true, note: "Europe's largest national data-center market by number of facilities." },
    GBR: { name: "United Kingdom", dataCenters: 523, tier: 4, note: "London is one of the world's biggest cloud and colocation hubs." },
    CHN: { name: "China", dataCenters: 449, tier: 3, users: 1300000000, usersPct: 90, usersYear: 2026, audience: true, note: "More internet users than any other country. Installed data-center capacity (about 32 GW) is growing roughly 19% a year through 2030 as AI computing scales up." },
    CAN: { name: "Canada", dataCenters: 337, tier: 3, note: "A cold climate and cheap hydropower make Canada attractive for new data centers." },
    FRA: { name: "France", dataCenters: 322, tier: 3, note: "One of the top 3 destinations worldwide for new data-center investment in 2025, alongside the U.S. and South Korea." },
    AUS: { name: "Australia", dataCenters: 314, tier: 3 },
    NLD: { name: "Netherlands", dataCenters: 298, tier: 3, note: "Amsterdam is one of Europe's key internet exchange points." },
    RUS: { name: "Russia", dataCenters: 251, tier: 2, users: 133000000, usersPct: 92.2, usersYear: 2023, audience: true },
    JPN: { name: "Japan", dataCenters: 222, tier: 2, users: 109000000, usersPct: 87, usersYear: 2023, audience: true },
    BRA: { name: "Brazil", dataCenters: 197, tier: 2, users: 183000000, usersPct: 84.2, usersYear: 2023, audience: true },
    MEX: { name: "Mexico", dataCenters: 173, tier: 2, users: 110000000, usersPct: 81.2, usersYear: 2023, audience: true },
    IND: { name: "India", dataCenters: 153, tier: 2, users: 1030000000, usersPct: 70, usersYear: 2026, audience: true, note: "Smartphones in the India region (India, Nepal, Bhutan) use about 37 GB of mobile data a month on average, the highest rate in the world." },
    CHE: { name: "Switzerland", dataCenters: 121, tier: 1 },
    SGP: { name: "Singapore", dataCenters: 99, tier: 1, note: "A major hosting hub for Southeast Asia despite its small size." },
    SWE: { name: "Sweden", dataCenters: 95, tier: 1 },
    IDN: { name: "Indonesia", dataCenters: 88, tier: 1, users: 212000000, usersPct: 69.2, usersYear: 2023, audience: true },
    NZL: { name: "New Zealand", dataCenters: 83, tier: 1 },
    BEL: { name: "Belgium", dataCenters: 81, tier: 1 },
    KOR: { name: "South Korea", tier: 0, note: "One of the top 3 destinations worldwide for new data-center investment in 2025. 5G users here average 50-70 GB of mobile data a month, among the highest rates on Earth." },
    ARE: { name: "United Arab Emirates", tier: 0, note: "One of the highest mobile-data-use countries in the world; 5G users average 50-70 GB a month." },
    PAK: { name: "Pakistan", tier: 0, users: 116000000, usersPct: 27.4, usersYear: 2023, audience: true, note: "A huge and fast-growing online population, but not yet a major data-hosting location. Most Pakistani internet traffic travels to servers elsewhere." },
    NGA: { name: "Nigeria", tier: 0, users: 107000000, usersPct: 39.2, usersYear: 2023, audience: true, note: "Africa's largest online population, with relatively little local data-center capacity." },
    EGY: { name: "Egypt", tier: 0, users: 96300000, usersPct: 72.7, usersYear: 2023, audience: true },
    VNM: { name: "Vietnam", tier: 0, users: 79800000, usersPct: 78.1, usersYear: 2023, audience: true },
    BGD: { name: "Bangladesh", tier: 0, users: 77700000, usersPct: 44.5, usersYear: 2023, audience: true },
    PHL: { name: "Philippines", tier: 0, users: 97500000, usersPct: 83.8, usersYear: 2023, audience: true }
  };

  function initWorldMap() {
    const svg = document.getElementById("worldMapSvg");
    const oceanLayer = document.getElementById("worldMapOcean");
    const countriesLayer = document.getElementById("worldMapCountries");
    const disputedLayer = document.getElementById("worldMapDisputed");
    const pinsLayer = document.getElementById("worldMapPins");
    if (!svg || !oceanLayer || !countriesLayer || !disputedLayer || !pinsLayer || !window.EarthEngine) return;

    const geo = window.EarthEngine.data();
    const projection = window.EarthEngine.projection("natural-earth", { extent: [[16, 16], [884, 464]] });
    const SVG_NS = "http://www.w3.org/2000/svg";

    const sphereD = window.EarthEngine.path(projection, { type: "Sphere" });
    if (sphereD) {
      const oceanPath = document.createElementNS(SVG_NS, "path");
      oceanPath.setAttribute("class", "map-ocean");
      oceanPath.setAttribute("d", sphereD);
      oceanPath.setAttribute("aria-hidden", "true");
      oceanLayer.appendChild(oceanPath);
    }

    const rankOf = (feature) => {
      const code = feature && feature.properties ? feature.properties.ADM0_A3 : "";
      const info = WORLD_DATA[code];
      if (!info) return 0;
      return info.audience ? 2 : 1;
    };

    const sortedFeatures = [...geo.countries.features].sort((a, b) => rankOf(a) - rankOf(b));
    sortedFeatures.forEach((feature) => {
      const d = window.EarthEngine.path(projection, feature);
      if (!d) return;
      const code = feature.properties ? feature.properties.ADM0_A3 : "";
      const info = WORLD_DATA[code];
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", d);
      if (info) {
        path.dataset.country = code;
        path.classList.add("map-hasdata", `map-tier-${info.tier}`);
        if (info.audience) path.classList.add("map-audience");
        path.setAttribute("tabindex", "0");
        path.setAttribute("role", "button");
        path.setAttribute("aria-label", info.name);
        path.addEventListener("click", () => selectCountry(code));
        path.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            selectCountry(code);
          }
        });
      }
      countriesLayer.appendChild(path);
    });

    if (geo.disputed && geo.disputed.features) {
      geo.disputed.features.forEach((feature) => {
        const d = window.EarthEngine.path(projection, feature);
        if (!d) return;
        const path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("class", "map-disputed");
        path.setAttribute("d", d);
        path.setAttribute("aria-hidden", "true");
        disputedLayer.appendChild(path);
      });
    }

    const sgpPoint = projection([103.8198, 1.3521]);
    if (sgpPoint) {
      const pin = document.createElementNS(SVG_NS, "circle");
      pin.setAttribute("class", "map-pin map-hasdata map-tier-1");
      pin.dataset.country = "SGP";
      pin.setAttribute("cx", sgpPoint[0].toFixed(2));
      pin.setAttribute("cy", sgpPoint[1].toFixed(2));
      pin.setAttribute("r", "6");
      pin.setAttribute("tabindex", "0");
      pin.setAttribute("role", "button");
      pin.setAttribute("aria-label", "Singapore");
      pin.addEventListener("click", () => selectCountry("SGP"));
      pin.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectCountry("SGP");
        }
      });
      pinsLayer.appendChild(pin);
    }
  }

  function selectCountry(code) {
    const info = WORLD_DATA[code];
    if (!info) return;
    const wrap = document.getElementById("worldMapWrap");
    if (wrap) {
      wrap.querySelectorAll(".is-selected").forEach((el) => el.classList.remove("is-selected"));
      wrap.querySelectorAll(`[data-country="${code}"]`).forEach((el) => {
        el.classList.add("is-selected");
        if (el.parentNode && el.parentNode.id === "worldMapCountries") {
          el.parentNode.appendChild(el);
        }
      });
    }

    const parts = [`<h3>${info.name}</h3>`];
    if (info.dataCenters) {
      parts.push(`<p><strong>${info.dataCenters.toLocaleString()}</strong> known data centers <span class="atlas-map-source-tag">(Cloudscene, Nov 2025)</span></p>`);
    }
    if (info.users) {
      const millions = Math.round(info.users / 1000000).toLocaleString();
      parts.push(`<p><strong>${millions} million</strong> internet users${info.usersPct ? ` (about ${info.usersPct}% of the population)` : ""} <span class="atlas-map-source-tag">(${info.usersYear})</span></p>`);
    }
    if (info.note) parts.push(`<p>${info.note}</p>`);
    if (!info.dataCenters && !info.users && !info.note) {
      parts.push("<p>No headline infrastructure or usage figures were compiled for this country in this lesson.</p>");
    }
    document.getElementById("mapDetail").innerHTML = parts.join("");
  }

  function openDataMap() {
    const overlay = document.getElementById("dataMapOverlay");
    overlay.hidden = false;
    document.body.style.overflow = "hidden";
    document.getElementById("dataMapClose").focus();
  }

  function closeDataMap() {
    const overlay = document.getElementById("dataMapOverlay");
    overlay.hidden = true;
    document.body.style.overflow = "";
    document.getElementById("dataHud").focus();
  }

  function initDataMapModal() {
    const hud = document.getElementById("dataHud");
    const overlay = document.getElementById("dataMapOverlay");
    const closeBtn = document.getElementById("dataMapClose");
    const dialog = overlay ? overlay.querySelector(".atlas-modal") : null;
    if (!hud || !overlay || !closeBtn) return;

    hud.addEventListener("click", openDataMap);
    closeBtn.addEventListener("click", closeDataMap);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) closeDataMap();
    });
    document.addEventListener("keydown", (event) => {
      if (overlay.hidden) return;
      if (event.key === "Escape") {
        closeDataMap();
        return;
      }
      if (event.key === "Tab" && dialog) {
        const focusables = [...dialog.querySelectorAll('button, [href], [tabindex="0"]')].filter(
          (el) => !el.disabled && !el.hidden
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  function updateReadingProgress() {
    const progress = window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const meter = document.getElementById("lessonProgress");
    if (meter) meter.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
  }

  function initChapterNav() {
    const links = [...document.querySelectorAll('.atlas-chapter-nav a[href^="#"]')];
    const sections = links
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      links.forEach((link) => {
        const current = link.getAttribute("href") === `#${visible.target.id}`;
        link.classList.toggle("is-current", current);
        if (current) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }, { rootMargin: "-22% 0px -58%", threshold: [0, 0.15, 0.4] });
    sections.forEach((section) => observer.observe(section));
  }

  function initExitTicket() {
    const form = document.getElementById("exitTicketForm");
    const response = document.getElementById("exitTicketResponse");
    if (!form || !response) return;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const choice = new FormData(form).get("exit-choice");
      if (!choice) {
        response.innerHTML = "<strong>Make a choice first.</strong> Which system preserves access without abandoning verification?";
      } else if (choice === "hybrid") {
        response.innerHTML = "<strong>Strong design.</strong> Multiple copies create resilience; verification and source records preserve trust. You combined the Internet’s redundancy with Alexandria’s curation.";
      } else if (choice === "centralize") {
        response.innerHTML = "<strong>Curated, but fragile.</strong> A trusted single copy still creates one point of failure. Add geographic redundancy to improve this design.";
      } else {
        response.innerHTML = "<strong>Resilient, but noisy.</strong> Many copies protect access, but without provenance or review, people cannot reliably separate signal from noise.";
      }
    });
  }

  document.getElementById("modeCentralized").addEventListener("click", () => {
    KNOWLEDGE_SIM.setMode("centralized");
  });
  document.getElementById("modeDistributed").addEventListener("click", () => {
    KNOWLEDGE_SIM.setMode("distributed");
  });
  document.getElementById("growKnowledgeBtn").addEventListener("click", () => KNOWLEDGE_SIM.backupSelected());
  document.getElementById("chaosEventBtn").addEventListener("click", () => KNOWLEDGE_SIM.disrupt());
  document.getElementById("restoreNetworkBtn").addEventListener("click", () => KNOWLEDGE_SIM.reset());

  document.getElementById("filterAlexandriaBtn").addEventListener("click", () => {
    FILTER_GAME.mode = "alexandria";
    FILTER_GAME.render();
    document.getElementById("filterResult").textContent = "Only a few sources appear, but most are trustworthy. Find the strongest evidence.";
  });
  document.getElementById("filterInternetBtn").addEventListener("click", () => {
    FILTER_GAME.mode = "internet";
    FILTER_GAME.render();
    document.getElementById("filterResult").textContent = "Now the signal is buried under many more voices. Find the one source that answers the question cleanly.";
  });
  document.getElementById("shuffleSourcesBtn").addEventListener("click", () => FILTER_GAME.shuffle());
  document.getElementById("resetSourcesBtn").addEventListener("click", () => FILTER_GAME.reset());

  window.addEventListener("scroll", updateReadingProgress, { passive: true });

  KNOWLEDGE_SIM.init();
  FILTER_GAME.init();
  initWorldMap();
  initDataMapModal();
  initChapterNav();
  initExitTicket();
  updateDataCounter();
  updateReadingProgress();
})();
