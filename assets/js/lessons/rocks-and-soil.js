  (()=>{
    /* =========================================================================
       1. HORIZONS INTERACTIVE DATA & LOGIC
       ========================================================================= */
    const { normalizeTexture, textureClass, weatheringStep } = RocksSoilCore;
    const horizonsData = {
      O: {
        title: "O Horizon: Organic Surface Layer",
        desc: "In soils with an O horizon, leaves and other organic remains decompose at the surface. Fungi, microbes and soil animals help recycle nutrients. Organic matter can help soil retain water.",
        organic: "Mostly organic", bio: "Often high", water: "Variable; often high", agri: "Organic inputs",
        note: "Cultivation can mix surface organic material into the A horizon, producing a plow layer called Ap."
      },
      A: {
        title: "A Horizon: Topsoil",
        desc: "Mineral grains mix with organic matter near the surface. Roots, microbes and soil animals often help form aggregates, creating spaces for air and water.",
        organic: "Mixed with minerals", bio: "Often high", water: "Depends on structure and texture", agri: "Root growth and nutrients",
        note: "Erosion can remove topsoil faster than it develops. Not every A horizon is loam or equally fertile."
      },
      E: {
        title: "E Horizon: Leached Layer",
        desc: "This often pale mineral layer has lost some clay, iron, aluminum or organic compounds as water moves through the soil.",
        organic: "Often relatively low", bio: "Variable", water: "Depends on texture", agri: "Leaching zone",
        note: "E stands for eluviation, the removal of material from a horizon. Many soil profiles have no E horizon."
      },
      B: {
        title: "B Horizon: Subsoil",
        desc: "This altered mineral horizon may accumulate materials transferred from above, or develop a distinct color and structure through weathering.",
        organic: "Usually less than A", bio: "Variable; deep roots possible", water: "Depends on pores and minerals", agri: "Rooting and water storage",
        note: "A reddish color can indicate iron oxides. Some B horizons accumulate clay, but others do not."
      },
      C: {
        title: "C Horizon: Parent Material",
        desc: "Material with relatively little soil development, such as fractured rock, transported sediment or soft weathered rock. It may contain roots and microbes.",
        organic: "Often low", bio: "Usually less than surface", water: "Variable", agri: "Parent mineral material",
        note: "Parent material may come from local bedrock or from elsewhere, carried by water, wind, ice or gravity."
      },
      R: {
        title: "R Layer: Hard Bedrock",
        desc: "Continuous, hard rock beneath the soil. It may be fractured or chemically altered in places. It is not itself a soil horizon.",
        organic: "Generally very low", bio: "Possible in fractures", water: "Depends on fractures and rock", agri: "Underlying rock",
        note: "Bedrock may be exposed at the surface or buried far below it. Water may move through pores, cracks and solution openings."
      }
    };

    const horizonBtns = document.querySelectorAll('.horizon-btn');
    const hTitle = document.getElementById('hDetailTitle');
    const hDesc = document.getElementById('hDetailDesc');
    const hOrg = document.getElementById('hDetailOrganic');
    const hBio = document.getElementById('hDetailBio');
    const hWater = document.getElementById('hDetailWater');
    const hAgri = document.getElementById('hDetailAgri');
    const hNote = document.getElementById('hDetailNote');

    horizonBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        horizonBtns.forEach(b => b.setAttribute('aria-pressed', 'false'));
        btn.setAttribute('aria-pressed', 'true');
        const code = btn.dataset.h;
        const d = horizonsData[code];
        if (!d) return;
        hTitle.textContent = d.title;
        hDesc.textContent = d.desc;
        hOrg.textContent = d.organic;
        hBio.textContent = d.bio;
        hWater.textContent = d.water;
        hAgri.textContent = d.agri;
        hNote.textContent = d.note;
      });
    });

    /* =========================================================================
       2. WEATHERING SIMULATOR CANVAS & MECHANICS (PHYSICALLY-BASED REALISM)
       ========================================================================= */
    const canvas = document.getElementById('weatheringCanvas');
    const ctx = canvas.getContext('2d');
    let animId = null;

    let rockIntegrity = 100;
    let looseMaterial = 0;
    let dissolvedMaterial = 0;
    let cycles = 0;
    let particles = [];
    let cracks = [];
    let iceCrystals = [];
    let effervescenceBubbles = [];
    let oxidationHalos = [];
    let talusMound = [];
    let simTime = 0;

    // Generate natural multi-faceted rock boulder silhouette
    function generateBoulderContour(scale = 1.0) {
      const pts = [];
      const numPts = 28;
      // Fixed pseudo-random seed table for reproducible organic rock geometry
      const offsets = [
        0.98, 1.04, 1.12, 1.08, 0.95, 0.88, 0.92, 1.06, 1.14, 1.10, 1.02, 0.94,
        0.89, 0.85, 0.92, 1.02, 1.10, 1.15, 1.08, 0.98, 0.91, 0.87, 0.94, 1.05,
        1.12, 1.08, 0.99, 0.95
      ];
      for (let i = 0; i < numPts; i++) {
        const ang = (i / numPts) * Math.PI * 2;
        const radX = 145 * scale * offsets[i];
        const radY = 105 * scale * offsets[(i + 7) % numPts];
        pts.push({
          x: Math.cos(ang) * radX,
          y: Math.sin(ang) * radY
        });
      }
      return pts;
    }

    let boulderPoints = generateBoulderContour(1.0);

    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = rect.width * dpr;
      canvas.height = (rect.height || 360) * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawWeatheringScene();
    }
    window.addEventListener('resize', resizeCanvas);

    function initRock() {
      rockIntegrity = 100;
      looseMaterial = 0;
      dissolvedMaterial = 0;
      cycles = 0;
      particles = [];
      cracks = [];
      iceCrystals = [];
      effervescenceBubbles = [];
      oxidationHalos = [];
      talusMound = [];
      boulderPoints = generateBoulderContour(1.0);
      updateHud();
      drawWeatheringScene();
    }

    function updateHud() {
      document.getElementById('hudIntegrity').textContent = Math.max(0, Math.round(rockIntegrity)) + '%';
      document.getElementById('hudGravel').textContent = looseMaterial + '%';
      document.getElementById('hudSoil').textContent = dissolvedMaterial + '%';
      document.getElementById('hudYears').textContent = cycles;
      document.getElementById('startWeatheringBtn').disabled = rockIntegrity <= 0;
    }

    function drawWeatheringScene() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      simTime += 0.016;

      const rockType = document.getElementById('rockSelect').value;
      const agent = document.getElementById('agentSelect').value;

      // 1. Dynamic Environment Backdrop
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
      if (agent === 'freeze-thaw') {
        // Frosty alpine sky
        skyGrad.addColorStop(0, '#697f8a');
        skyGrad.addColorStop(0.5, '#a4b2b4');
        skyGrad.addColorStop(1, '#d4d5c9');
      } else if (agent === 'acid-rain') {
        // Stormy overcast sky with acidic rain
        skyGrad.addColorStop(0, '#536971');
        skyGrad.addColorStop(0.5, '#7e9091');
        skyGrad.addColorStop(1, '#a6aeaa');
      } else if (agent === 'oxidation') {
        // Arid desert sunrise / oxygenating sun
        skyGrad.addColorStop(0, '#889eaa');
        skyGrad.addColorStop(0.5, '#cfb48f');
        skyGrad.addColorStop(1, '#e6cd9c');
      } else {
        // Hydrolysis temperate humid sky
        skyGrad.addColorStop(0, '#849ea7');
        skyGrad.addColorStop(0.5, '#bdc4ac');
        skyGrad.addColorStop(1, '#e0d7b6');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h * 0.72);

      // Distant mountain ridgelines with atmospheric aerial perspective
      ctx.save();
      ctx.fillStyle = agent === 'freeze-thaw' ? '#74868a' : agent === 'oxidation' ? '#918266' : '#788576';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.52);
      for (let x = 0; x <= w; x += 30) {
        const peakY = h * 0.44 + Math.sin(x * 0.015) * 22 + Math.cos(x * 0.035) * 14;
        ctx.lineTo(x, peakY);
      }
      ctx.lineTo(w, h * 0.72);
      ctx.lineTo(0, h * 0.72);
      ctx.fill();

      // Atmospheric Weather Phenomena
      if (agent === 'freeze-thaw') {
        // Falling snowflakes / frost crystals
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        for (let s = 0; s < 30; s++) {
          const sx = (s * 41 + simTime * 25) % w;
          const sy = (s * 33 + simTime * 45) % (h * 0.72);
          ctx.beginPath();
          ctx.arc(sx, sy, Math.sin(s) * 1.2 + 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (agent === 'acid-rain') {
        // Slanted acidic rain streaks
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1.2;
        for (let r = 0; r < 25; r++) {
          const rx = (r * 37 + simTime * 90) % w;
          const ry = (r * 29 + simTime * 140) % (h * 0.72);
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 8, ry + 16);
          ctx.stroke();
        }
      }
      ctx.restore();

      // 2. Stratified Soil Ground Cross-Section (O, A, B horizons visible)
      const groundY = h * 0.72;
      const soilGrad = ctx.createLinearGradient(0, groundY, 0, h);
      soilGrad.addColorStop(0, '#1c1917'); // O-horizon: dark organic humus topsoil
      soilGrad.addColorStop(0.18, '#3d2614'); // A-horizon: rich mineral loam
      soilGrad.addColorStop(0.55, '#78350f'); // B-horizon: clay/iron accumulation subsoil
      soilGrad.addColorStop(1, '#292524'); // C-horizon: weathered bedrock saprolite
      ctx.fillStyle = soilGrad;
      ctx.fillRect(0, groundY, w, h - groundY);
      const soilDepth = h - groundY;
      const drawMaterial = globalThis.RocksSoilVisuals?.drawMaterial;
      if (drawMaterial) {
        drawMaterial(ctx, 'topsoil', 0, groundY, w, soilDepth * .34);
        drawMaterial(ctx, 'subsoil', 0, groundY + soilDepth * .34, w, soilDepth * .35);
        drawMaterial(ctx, 'parent', 0, groundY + soilDepth * .69, w, soilDepth * .31);
        const shade = ctx.createLinearGradient(0, groundY, 0, h);
        shade.addColorStop(0,'rgba(40,30,21,.05)');
        shade.addColorStop(1,'rgba(29,23,20,.38)');
        ctx.fillStyle=shade;ctx.fillRect(0,groundY,w,soilDepth);
      }

      // Soil horizon boundary lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, groundY + soilDepth * .34); ctx.lineTo(w, groundY + soilDepth * .34);
      ctx.moveTo(0, groundY + soilDepth * .69); ctx.lineTo(w, groundY + soilDepth * .69);
      ctx.stroke();

      // Horizon labels on the side
      ctx.save();
      ctx.font = '600 11px Inter, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = '#150e08';
      ctx.shadowBlur = 4;
      ctx.fillStyle = '#fff9e1';
      ctx.fillText('Topsoil', 12, groundY + soilDepth * .17);
      ctx.fillText('Subsoil', 12, groundY + soilDepth * .515);
      ctx.fillText('Parent material', 12, groundY + soilDepth * .845);
      ctx.restore();

      // 3. Accumulated Talus Apron / Scree Cone at Boulder Base
      if (talusMound.length > 0) {
        ctx.save();
        talusMound.forEach(t => {
          ctx.fillStyle = t.color;
          ctx.beginPath();
          if (t.isAngular) {
            ctx.rect(t.x - t.size * 0.5, t.y - t.size * 0.5, t.size, t.size);
          } else {
            ctx.arc(t.x, t.y, t.size * 0.5, 0, Math.PI * 2);
          }
          ctx.fill();
        });
        ctx.restore();
      }

      // 4. Center illustrated faceted boulder
      const scale = Math.sqrt(rockIntegrity / 100) * Math.min(1, w / 350, h / 320);
      const cx = w * 0.5;
      // Keep the changing silhouette grounded on the soil surface.
      const cy = groundY - (Math.max(...boulderPoints.map(p => p.y)) - 25) * scale + 2;

      if (rockIntegrity > 0) {
      // Contact ambient occlusion shadow under boulder
      const shadowGrad = ctx.createRadialGradient(cx, groundY - 5, 20, cx, groundY - 5, 160 * scale);
      shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
      shadowGrad.addColorStop(0.6, 'rgba(0, 0, 0, 0.45)');
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(cx, groundY - 5, 165 * scale, 22 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, cy);

      // Base shading gradient across the boulder volume
      const rockSunGrad = ctx.createLinearGradient(-120 * scale, -90 * scale, 120 * scale, 90 * scale);
      if (rockType === 'granite') {
        rockSunGrad.addColorStop(0, '#c7c2be');
        rockSunGrad.addColorStop(0.35, '#9e9690');
        rockSunGrad.addColorStop(0.7, '#6b6661');
        rockSunGrad.addColorStop(1, '#3b3734');
      } else if (rockType === 'basalt') {
        rockSunGrad.addColorStop(0, '#475569');
        rockSunGrad.addColorStop(0.3, '#334155');
        rockSunGrad.addColorStop(0.7, '#1e293b');
        rockSunGrad.addColorStop(1, '#090d16');
      } else if (rockType === 'sandstone') {
        rockSunGrad.addColorStop(0, '#fcd34d');
        rockSunGrad.addColorStop(0.35, '#d97706');
        rockSunGrad.addColorStop(0.7, '#b45309');
        rockSunGrad.addColorStop(1, '#78350f');
      } else if (rockType === 'limestone') {
        rockSunGrad.addColorStop(0, '#f1f5f9');
        rockSunGrad.addColorStop(0.35, '#cbd5e1');
        rockSunGrad.addColorStop(0.7, '#94a3b8');
        rockSunGrad.addColorStop(1, '#475569');
      }

      // Draw faceted boulder contour path
      ctx.beginPath();
      boulderPoints.forEach((pt, idx) => {
        const px = pt.x * scale;
        const py = pt.y * scale - 25 * scale;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fillStyle = rockSunGrad;
      ctx.fill();

      // Clip to boulder boundary to paint authentic mineral textures
      ctx.save();
      ctx.clip();

      // Cached procedural mineral texture, shaded to reveal the volume.
      const textured = drawMaterial?.(ctx, rockType, -176*scale, -148*scale, 352*scale, 260*scale);
      if (textured) {
        const light = ctx.createLinearGradient(-120*scale,-100*scale,110*scale,95*scale);
        light.addColorStop(0,'rgba(255,241,214,.30)');
        light.addColorStop(.32,'rgba(255,244,232,.06)');
        light.addColorStop(.63,'rgba(39,34,29,.23)');
        light.addColorStop(1,'rgba(21,24,21,.76)');
        ctx.fillStyle=light;
        ctx.fillRect(-176*scale,-148*scale,352*scale,260*scale);
        for (let i=0;i<boulderPoints.length;i+=4) {
          const a=boulderPoints[i], b=boulderPoints[(i+4)%boulderPoints.length];
          ctx.beginPath();
          ctx.moveTo(a.x*scale,(a.y-25)*scale);
          ctx.lineTo(b.x*scale,(b.y-25)*scale);
          ctx.lineTo((a.x+b.x)*.18*scale,((a.y+b.y)*.18-25)*scale);
          ctx.closePath();
          ctx.fillStyle=i<12?'rgba(9,14,13,.10)':'rgba(255,243,218,.08)';
          ctx.fill();
        }
      }
      // Fallback vector material if local textures fail to load.
      else if (rockType === 'granite') {
        // Phaneritic coarse crystalline texture (Quartz, Pink Feldspar, White Plagioclase, Biotite Mica)
        // 1. Salmon-pink potassium feldspar phenocrysts
        ctx.fillStyle = 'rgba(244, 162, 97, 0.45)';
        for (let i = 0; i < 40; i++) {
          const fx = ((i * 37) % 240 - 120) * scale;
          const fy = ((i * 29) % 180 - 90) * scale;
          ctx.beginPath();
          ctx.ellipse(fx, fy, (12 + (i % 6) * 2) * scale, (8 + (i % 4) * 2) * scale, (i * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
        // 2. Translucent glassy quartz crystals
        ctx.fillStyle = 'rgba(241, 245, 249, 0.55)';
        for (let i = 0; i < 50; i++) {
          const qx = ((i * 47) % 250 - 125) * scale;
          const qy = ((i * 31) % 190 - 95) * scale;
          ctx.beginPath();
          ctx.arc(qx, qy, (4 + (i % 4)) * scale, 0, Math.PI * 2);
          ctx.fill();
        }
        // 3. Black sparkling biotite mica flakes (with specular sparkle)
        for (let i = 0; i < 70; i++) {
          const mx = ((i * 53) % 260 - 130) * scale;
          const my = ((i * 43) % 200 - 100) * scale;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(mx, my, (5 + (i % 3)) * scale, (2 + (i % 2)) * scale);
          // Specular glint
          if (i % 12 === 0) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(mx + 1, my, 1.5, 1.5);
          }
        }
      } else if (rockType === 'basalt') {
        // Extrusive volcanic basalt with vesicular gas bubbles & olivine crystals
        // 1. Gas vesicles (elliptical cavities)
        for (let i = 0; i < 55; i++) {
          const vx = ((i * 43) % 240 - 120) * scale;
          const vy = ((i * 37) % 180 - 90) * scale;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.beginPath();
          ctx.ellipse(vx, vy, (4 + (i % 4)) * scale, (3 + (i % 3)) * scale, 0.3, 0, Math.PI * 2);
          ctx.fill();
          // Cavity rim highlight
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
        // 2. Translucent olive-green olivine phenocrysts
        ctx.fillStyle = 'rgba(132, 204, 22, 0.65)';
        for (let i = 0; i < 30; i++) {
          const ox = ((i * 61) % 230 - 115) * scale;
          const oy = ((i * 47) % 170 - 85) * scale;
          ctx.beginPath();
          ctx.arc(ox, oy, (3 + (i % 3)) * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (rockType === 'sandstone') {
        // Clastic sedimentary sandstone with rhythmic cross-bedding laminations
        for (let y = -100; y <= 90; y += 6) {
          const wave = Math.sin(y * 0.08) * 8 * scale;
          ctx.strokeStyle = (y % 12 === 0) ? 'rgba(180, 83, 9, 0.45)' : 'rgba(254, 215, 170, 0.35)';
          ctx.lineWidth = 2.5 * scale;
          ctx.beginPath();
          ctx.moveTo(-130 * scale, (y + wave) * scale);
          ctx.lineTo(130 * scale, (y - wave * 0.5) * scale);
          ctx.stroke();
        }
        // Quartz sand grains
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        for (let i = 0; i < 90; i++) {
          const sx = ((i * 39) % 240 - 120) * scale;
          const sy = ((i * 31) % 180 - 90) * scale;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.5 * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (rockType === 'limestone') {
        // Bioclastic marine carbonate with fossil fragments and stylolite seams
        // Fossil fragments (crinoid rings & shell cross-sections)
        ctx.strokeStyle = 'rgba(241, 245, 249, 0.65)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 35; i++) {
          const fx = ((i * 51) % 230 - 115) * scale;
          const fy = ((i * 41) % 170 - 85) * scale;
          ctx.beginPath();
          ctx.arc(fx, fy, (5 + (i % 4) * 2) * scale, 0, Math.PI * 1.4);
          ctx.stroke();
        }
        // Dark stylolite suture line
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        let sx = -110 * scale, sy = 5 * scale;
        ctx.moveTo(sx, sy);
        while (sx < 110 * scale) {
          sx += (8 + (sx % 5)) * scale;
          sy += Math.sin(sx * 0.2) * 5 * scale;
          ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      // 5. Active Weathering Visual Phenomena Overlay on Rock
      // A) Chemical Oxidation Halos (Rust Creep)
      if (oxidationHalos.length > 0) {
        oxidationHalos.forEach(h => {
          const rustGrad = ctx.createRadialGradient(h.x * scale, h.y * scale, 2, h.x * scale, h.y * scale, h.radius * scale);
          rustGrad.addColorStop(0, 'rgba(185, 28, 28, 0.75)'); // Brick hematite
          rustGrad.addColorStop(0.5, 'rgba(217, 119, 6, 0.55)'); // Golden limonite
          rustGrad.addColorStop(1, 'rgba(217, 119, 6, 0)');
          ctx.fillStyle = rustGrad;
          ctx.beginPath();
          ctx.arc(h.x * scale, h.y * scale, h.radius * scale, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // B) Freeze-Thaw Dendritic Ice Needles in Fissures
      if (agent === 'freeze-thaw' && cracks.length > 0) {
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
        ctx.lineWidth = 2.2;
        cracks.forEach(c => {
          ctx.beginPath();
          ctx.moveTo(c.x1 * scale, c.y1 * scale - 25 * scale);
          ctx.lineTo(c.x2 * scale, c.y2 * scale - 25 * scale);
          ctx.stroke();
        });
        // Frost frostwork on top facets
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.fillRect(-80 * scale, -95 * scale, 160 * scale, 12 * scale);
      }

      // C) Chemical Dissolution Effervescence Bubbles (Acid Rain / Carbonation)
      if (agent === 'acid-rain' && effervescenceBubbles.length > 0) {
        effervescenceBubbles.forEach(b => {
          ctx.fillStyle = 'rgba(254, 249, 195, 0.75)';
          ctx.beginPath();
          ctx.arc(b.x * scale, b.y * scale - 25 * scale, b.r * scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 0.5;
          ctx.stroke();
        });
      }

      ctx.restore(); // end clip

      // Boulder border & fracture cleavage edges
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      boulderPoints.forEach((pt, idx) => {
        const px = pt.x * scale;
        const py = pt.y * scale - 25 * scale;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();

      // Deep structural fracture cracks
      ctx.strokeStyle = '#05070a';
      ctx.lineWidth = 2.5;
      cracks.forEach(c => {
        ctx.beginPath();
        ctx.moveTo(c.x1 * scale, c.y1 * scale - 25 * scale);
        ctx.lineTo(c.x2 * scale, c.y2 * scale - 25 * scale);
        ctx.stroke();
        // Branch
        ctx.strokeStyle = 'rgba(10, 15, 25, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const mx = (c.x1 + c.x2) * 0.5 * scale;
        const my = (c.y1 + c.y2) * 0.5 * scale - 25 * scale;
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + Math.sin(c.x1) * 16 * scale, my + Math.cos(c.y1) * 16 * scale);
        ctx.stroke();
      });

      ctx.restore(); // end translate boulder
      }

      // 6. Falling and Dynamic Debris Particles
      particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        if (p.isAngular) {
          ctx.rect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
        } else {
          ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
        }
        ctx.fill();
      });

      // Update falling particle physics
      particles.forEach(p => {
        p.vy += 0.45; // gravity
        p.x += p.vx;
        p.y += p.vy;
        if (p.y >= groundY - 5) {
          p.y = groundY - Math.random() * 8;
          p.vy = -p.vy * 0.25; // bounce
          p.vx *= 0.6;
          // Add to permanent talus mound
          if (talusMound.length < 180) {
            talusMound.push({
              x: p.x,
              y: p.y,
              size: p.size,
              color: p.color,
              isAngular: p.isAngular
            });
          }
        }
      });
      // Filter out settled particles
      particles = particles.filter(p => p.y < groundY - 4 || Math.abs(p.vy) > 0.5);

      // Float effervescence bubbles upwards
      effervescenceBubbles.forEach(b => {
        b.y -= 0.6;
        b.x += Math.sin(simTime * 5 + b.y) * 0.3;
      });
      effervescenceBubbles = effervescenceBubbles.filter(b => b.y > -80);
    }

    // Animation Loop for live physical weathering
    function startWeatheringLoop() {
      function frame() {
        drawWeatheringScene();
        animId = SimKit.frame('#weatheringCanvas', frame);
      }
      if (animId) SimKit.frame.cancel('#weatheringCanvas', animId);
      animId = SimKit.frame('#weatheringCanvas', frame);
    }
    startWeatheringLoop();

    function applyWeatheringStep() {
      if (rockIntegrity <= 0) return;

      const rockType = document.getElementById('rockSelect').value;
      const agent = document.getElementById('agentSelect').value;
      const prevLoose = looseMaterial;
      const next = weatheringStep({
        remaining: rockIntegrity, loose: looseMaterial, dissolved: dissolvedMaterial, cycles
      }, rockType, agent);
      rockIntegrity = next.remaining;
      looseMaterial = next.loose;
      dissolvedMaterial = next.dissolved;
      cycles = next.cycles;

      // Deform boulder contour by chipping away points
      const chipIdx = Math.floor(Math.random() * boulderPoints.length);
      boulderPoints[chipIdx].x *= 0.88;
      boulderPoints[chipIdx].y *= 0.88;
      boulderPoints[(chipIdx + 1) % boulderPoints.length].x *= 0.92;

      // Spawn structural cracks
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * 55;
      cracks.push({
        x1: Math.cos(angle) * r,
        y1: Math.sin(angle) * r,
        x2: Math.cos(angle + 0.6) * (r + 48),
        y2: Math.sin(angle + 0.6) * (r + 48)
      });

      // Spawn Agent-Specific Weathering Phenomena
      if (agent === 'oxidation') {
        for (let i = 0; i < 4; i++) {
          oxidationHalos.push({
            x: (Math.random() - 0.5) * 160,
            y: (Math.random() - 0.5) * 120,
            radius: Math.random() * 25 + 15
          });
        }
      }

      if (agent === 'acid-rain' && rockType === 'limestone') {
        for (let i = 0; i < 28; i++) {
          effervescenceBubbles.push({
            x: (Math.random() - 0.5) * 180,
            y: (Math.random() - 0.5) * 100,
            r: Math.random() * 2.5 + 1.2
          });
        }
      }

      // Spawn falling debris particles with authentic granular colors
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const groundY = h * 0.72;

      let colorPalette = ['#d4a359', '#967d5e', '#a85832', '#64748b'];
      if (rockType === 'sandstone') colorPalette = ['#d97706', '#f59e0b', '#b45309', '#fed7aa'];
      else if (rockType === 'basalt') colorPalette = ['#334155', '#1e293b', '#64748b', '#78350f'];
      else if (rockType === 'limestone') colorPalette = ['#cbd5e1', '#94a3b8', '#e2e8f0', '#64748b'];

      for (let i = 0; i < (looseMaterial > prevLoose ? 24 : 0); i++) {
        const isAngular = Math.random() > 0.35;
        particles.push({
          x: w * 0.5 + (Math.random() - 0.5) * 160,
          y: groundY - 60 + (Math.random() * 30),
          vx: (Math.random() - 0.5) * 4.5,
          vy: -Math.random() * 3 - 1,
          size: isAngular ? Math.random() * 6 + 3 : Math.random() * 3 + 1.2,
          color: colorPalette[Math.floor(Math.random() * colorPalette.length)],
          isAngular: isAngular
        });
      }

      updateHud();
    }

    document.getElementById('startWeatheringBtn').addEventListener('click', applyWeatheringStep);
    document.getElementById('resetWeatheringBtn').addEventListener('click', initRock);
    document.getElementById('rockSelect').addEventListener('change', initRock);
    document.getElementById('agentSelect').addEventListener('change', () => { effervescenceBubbles = []; });

    /* =========================================================================
       3. USDA SOIL TEXTURE TRIANGLE INTERACTIVE WITH MICROSCOPIC MORPHOLOGY SWATCH
       ========================================================================= */
    const triCanvas = document.getElementById('triangleCanvas');
    const tCtx = triCanvas.getContext('2d');
    const sandSlider = document.getElementById('sandSlider');
    const siltSlider = document.getElementById('siltSlider');
    const claySlider = document.getElementById('claySlider');
    const sandVal = document.getElementById('sandVal');
    const siltVal = document.getElementById('siltVal');
    const clayVal = document.getElementById('clayVal');

    let currentSand = 40;
    let currentSilt = 40;
    let currentClay = 20;

    const textureProperties = {
      "Sand": [95, 12, 95, 90, "Mostly coarse grains. Often drains quickly when loose, with relatively low water and cation retention."],
      "Loamy Sand": [85, 25, 85, 90, "Sand dominates, with smaller amounts of silt and clay."],
      "Sandy Loam": [72, 40, 78, 85, "A sandy mixture containing enough finer grains to affect water retention."],
      "Loam": [60, 65, 70, 80, "A mixture of sand, silt and clay. Structure and organic matter also influence how it supports plants."],
      "Silt Loam": [55, 60, 65, 75, "Silt is abundant; the sample often feels smooth and can be susceptible to surface erosion."],
      "Silt": [50, 55, 60, 70, "Very high silt content; often feels floury when dry and smooth when moist."],
      "Sandy Clay Loam": [45, 70, 55, 50, "A sand-rich texture with substantial clay."],
      "Clay Loam": [40, 75, 50, 50, "A mixture with substantial clay and intermediate sand and silt content."],
      "Silty Clay Loam": [35, 80, 45, 45, "A silt-rich texture with substantial clay."],
      "Sandy Clay": [25, 85, 35, 30, "High clay and sand content; often sticky when wet and gritty when rubbed."],
      "Silty Clay": [25, 85, 30, 25, "High clay and silt content; often smooth and cohesive when wet."],
      "Clay": [15, 90, 25, 20, "High clay content. Behavior varies with mineralogy: not all clays swell or hold nutrients equally."]
    };

    function classifySoil(sand, silt, clay) {
      const name = textureClass(sand, silt, clay);
      const [drain, cec, air, work, desc] = textureProperties[name];
      return { name, drain, cec, air, work, desc };
    }

    function updateClassification() {
      [currentSand, currentSilt, currentClay] = normalizeTexture([currentSand, currentSilt, currentClay]);
      sandSlider.value = currentSand;
      siltSlider.value = currentSilt;
      claySlider.value = currentClay;
      sandVal.textContent = Math.round(currentSand) + '%';
      siltVal.textContent = Math.round(currentSilt) + '%';
      clayVal.textContent = Math.round(currentClay) + '%';

      const info = classifySoil(currentSand, currentSilt, currentClay);
      document.getElementById('soilClassTitle').textContent = info.name;
      document.getElementById('soilClassDesc').textContent = info.desc;

      document.getElementById('meterDrainVal').textContent = info.drain > 70 ? "Faster" : info.drain > 40 ? "Moderate" : "Slower";
      document.getElementById('meterDrainBar').style.width = info.drain + '%';

      document.getElementById('meterNutrientVal').textContent = info.cec > 75 ? "Higher" : info.cec > 40 ? "Moderate" : "Lower";
      document.getElementById('meterNutrientBar').style.width = info.cec + '%';

      document.getElementById('meterAirVal').textContent = info.air > 70 ? "Higher" : info.air > 40 ? "Moderate" : "Lower";
      document.getElementById('meterAirBar').style.width = info.air + '%';

      document.getElementById('meterWorkVal').textContent = info.work > 70 ? "Often easy" : info.work > 40 ? "Moderate" : "Often harder";
      document.getElementById('meterWorkBar').style.width = info.work + '%';

      drawTriangle();
    }

    function drawTriangle() {
      const w = triCanvas.width;
      const h = triCanvas.height;
      tCtx.clearRect(0, 0, w, h);

      // Equilateral triangle vertices:
      // Top: 100% Clay
      // Bottom-Left: 100% Sand
      // Bottom-Right: 100% Silt
      const top = { x: w * 0.5, y: 35 };
      const bl = { x: 50, y: h - 45 };
      const br = { x: w - 50, y: h - 45 };

      // Background triangle
      tCtx.beginPath();
      tCtx.moveTo(top.x, top.y);
      tCtx.lineTo(br.x, br.y);
      tCtx.lineTo(bl.x, bl.y);
      tCtx.closePath();
      tCtx.fillStyle = '#f1f5f9';
      tCtx.fill();
      tCtx.strokeStyle = '#475569';
      tCtx.lineWidth = 2.5;
      tCtx.stroke();

      // Interior grid lines (every 20%)
      tCtx.strokeStyle = '#cbd5e1';
      tCtx.lineWidth = 1;
      for (let p = 20; p <= 80; p += 20) {
        const frac = p / 100;
        // Clay lines (horizontal)
        const y = bl.y - frac * (bl.y - top.y);
        const x1 = bl.x + frac * (top.x - bl.x);
        const x2 = br.x - frac * (br.x - top.x);
        tCtx.beginPath();
        tCtx.moveTo(x1, y);
        tCtx.lineTo(x2, y);
        tCtx.stroke();
      }

      // Vertex Labels
      tCtx.font = "bold 13px Inter, sans-serif";
      tCtx.textAlign = "center";
      tCtx.fillStyle = "#a85832";
      tCtx.fillText("100% CLAY", top.x, top.y - 12);

      tCtx.textAlign = "left";
      tCtx.fillStyle = "#d4a359";
      tCtx.fillText("100% SAND", bl.x - 20, bl.y + 25);

      tCtx.textAlign = "right";
      tCtx.fillStyle = "#967d5e";
      tCtx.fillText("100% SILT", br.x + 20, br.y + 25);

      // Current Point Calculation (Barycentric coordinates)
      // Point P = sand * bl + silt * br + clay * top (normalized to 1)
      const s = currentSand / 100;
      const si = currentSilt / 100;
      const c = currentClay / 100;

      const px = s * bl.x + si * br.x + c * top.x;
      const py = s * bl.y + si * br.y + c * top.y;

      // Draw active point
      tCtx.beginPath();
      tCtx.arc(px, py, 9, 0, Math.PI * 2);
      tCtx.fillStyle = '#dc2626';
      tCtx.fill();
      tCtx.strokeStyle = '#ffffff';
      tCtx.lineWidth = 3;
      tCtx.stroke();

      tCtx.beginPath();
      tCtx.arc(px, py, 14, 0, Math.PI * 2);
      tCtx.strokeStyle = 'rgba(220, 38, 38, 0.4)';
      tCtx.lineWidth = 2;
      tCtx.stroke();

      // 4. Schematic particle morphology swatch (not to scale)
      const lensR = 38;
      const lensX = w - lensR - 18;
      const lensY = lensR + 16;

      tCtx.save();
      // Drop shadow for the microscope lens
      tCtx.shadowColor = 'rgba(0, 0, 0, 0.25)';
      tCtx.shadowBlur = 10;
      tCtx.fillStyle = '#0f172a';
      tCtx.beginPath();
      tCtx.arc(lensX, lensY, lensR, 0, Math.PI * 2);
      tCtx.fill();
      tCtx.shadowBlur = 0;

      // Clip lens interior
      tCtx.beginPath();
      tCtx.arc(lensX, lensY, lensR - 2, 0, Math.PI * 2);
      tCtx.clip();

      // Background matrix inside microscope lens
      const lensBg = tCtx.createRadialGradient(lensX, lensY, 4, lensX, lensY, lensR);
      lensBg.addColorStop(0, '#2d1b0d');
      lensBg.addColorStop(1, '#180e07');
      tCtx.fillStyle = lensBg;
      tCtx.fillRect(lensX - lensR, lensY - lensR, lensR * 2, lensR * 2);

      // Microscopic Clay platelets & cohesive shrink-swell fissures
      if (c > 0.15) {
        tCtx.fillStyle = 'rgba(180, 83, 9, 0.65)';
        tCtx.fillRect(lensX - lensR, lensY - lensR, lensR * 2, lensR * 2);
        // Drying shrinkage fissures if clay is high
        if (c > 0.35) {
          tCtx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
          tCtx.lineWidth = 1.2;
          for (let f = 0; f < 6; f++) {
            tCtx.beginPath();
            tCtx.moveTo(lensX - 25 + f * 9, lensY - 20);
            tCtx.lineTo(lensX - 22 + f * 9, lensY + 20);
            tCtx.stroke();
          }
        }
      }

      // Microscopic Silt powdery micro-aggregates
      const numSilt = Math.round(si * 90);
      tCtx.fillStyle = 'rgba(214, 191, 152, 0.75)';
      for (let i = 0; i < numSilt; i++) {
        const sx = lensX + ((i * 29) % 64 - 32);
        const sy = lensY + ((i * 23) % 64 - 32);
        tCtx.beginPath();
        tCtx.arc(sx, sy, 1.2, 0, Math.PI * 2);
        tCtx.fill();
      }

      // Microscopic Sand grains (Coarse quartz grains with specular facets and pore spaces)
      const numSand = Math.round(s * 22);
      for (let i = 0; i < numSand; i++) {
        const qx = lensX + ((i * 37) % 60 - 30);
        const qy = lensY + ((i * 47) % 60 - 30);
        const grR = (3.5 + (i % 4) * 1.5);
        // Translucent quartz grain
        tCtx.fillStyle = 'rgba(254, 240, 138, 0.85)';
        tCtx.beginPath();
        tCtx.arc(qx, qy, grR, 0, Math.PI * 2);
        tCtx.fill();
        tCtx.strokeStyle = 'rgba(180, 83, 9, 0.7)';
        tCtx.lineWidth = 1;
        tCtx.stroke();
        // Quartz specular glint
        tCtx.fillStyle = '#ffffff';
        tCtx.fillRect(qx - 1, qy - 1, 1.5, 1.5);
      }
      tCtx.restore();

      // Microscope lens metal bezel
      tCtx.strokeStyle = '#d97706';
      tCtx.lineWidth = 3;
      tCtx.beginPath();
      tCtx.arc(lensX, lensY, lensR, 0, Math.PI * 2);
      tCtx.stroke();

      tCtx.font = 'bold 9px Inter, sans-serif';
      tCtx.fillStyle = '#0f172a';
      tCtx.textAlign = 'center';
      tCtx.fillText('Grain sketch', lensX, lensY + lensR + 13);
    }

    sandSlider.addEventListener('input', e => {
      currentSand = parseFloat(e.target.value);
      const rem = 100 - currentSand;
      const ratio = (currentSilt + currentClay) > 0 ? currentSilt / (currentSilt + currentClay) : 0.5;
      currentSilt = rem * ratio;
      currentClay = rem * (1 - ratio);
      siltSlider.value = Math.round(currentSilt);
      claySlider.value = Math.round(currentClay);
      updateClassification();
    });

    siltSlider.addEventListener('input', e => {
      currentSilt = parseFloat(e.target.value);
      const rem = 100 - currentSilt;
      const ratio = (currentSand + currentClay) > 0 ? currentSand / (currentSand + currentClay) : 0.5;
      currentSand = rem * ratio;
      currentClay = rem * (1 - ratio);
      sandSlider.value = Math.round(currentSand);
      claySlider.value = Math.round(currentClay);
      updateClassification();
    });

    claySlider.addEventListener('input', e => {
      currentClay = parseFloat(e.target.value);
      const rem = 100 - currentClay;
      const ratio = (currentSand + currentSilt) > 0 ? currentSand / (currentSand + currentSilt) : 0.5;
      currentSand = rem * ratio;
      currentSilt = rem * (1 - ratio);
      sandSlider.value = Math.round(currentSand);
      siltSlider.value = Math.round(currentSilt);
      updateClassification();
    });

    document.querySelectorAll('[data-texture]').forEach(button => {
      button.addEventListener('click', () => {
        [currentSand, currentSilt, currentClay] = button.dataset.texture.split(',').map(Number);
        sandSlider.value = currentSand;
        siltSlider.value = currentSilt;
        claySlider.value = currentClay;
        updateClassification();
      });
    });

    // Click on triangle to set coordinate
    triCanvas.addEventListener('click', e => {
      const rect = triCanvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (triCanvas.width / rect.width);
      const y = (e.clientY - rect.top) * (triCanvas.height / rect.height);

      const top = { x: triCanvas.width * 0.5, y: 35 };
      const bl = { x: 50, y: triCanvas.height - 45 };
      const br = { x: triCanvas.width - 50, y: triCanvas.height - 45 };

      // Barycentric coordinate solve:
      const detT = (br.y - bl.y) * (top.x - bl.x) + (bl.x - br.x) * (top.y - bl.y);
      const l1 = ((br.y - bl.y) * (x - bl.x) + (bl.x - br.x) * (y - bl.y)) / detT;
      const l2 = ((bl.y - top.y) * (x - bl.x) + (top.x - bl.x) * (y - bl.y)) / detT;
      const l3 = 1 - l1 - l2;

      // l1 = clay, l2 = silt, l3 = sand
      if (l1 >= 0 && l2 >= 0 && l3 >= 0) {
        currentClay = Math.min(100, Math.max(0, l1 * 100));
        currentSilt = Math.min(100, Math.max(0, l2 * 100));
        currentSand = Math.min(100, Math.max(0, l3 * 100));
        sandSlider.value = Math.round(currentSand);
        siltSlider.value = Math.round(currentSilt);
        claySlider.value = Math.round(currentClay);
        updateClassification();
      }
    });

    /* =========================================================================
       6. FIELD FEEL TEST CHALLENGE / DIAGNOSTIC QUIZ
       ========================================================================= */
    const samples = [
      {
        name: "Sample #1: Georgia Piedmont Subsoil",
        scenario: "You take a moist walnut-sized soil ball and squeeze it between your thumb and forefinger. It forms a cohesive ribbon longer than 6 cm. When rubbed in your wet palm, it feels sticky, but neither grittiness nor smoothness predominates.",
        clues: ["Ball test: Very tight cohesive ball", "Ribbon length: > 5 cm", "Palm feel: Sticky; neither very gritty nor very smooth"],
        ans: "clay",
        expl: "A long ribbon and neither a very gritty nor very smooth feel suggest clay rather than sandy clay or silty clay."
      },
      {
        name: "Sample #2: Atlantic Barrier Island Dune",
        scenario: "You scoop up damp soil and attempt to squeeze it in your palm. As soon as you open your hand, the ball shatters and falls apart into individual mineral particles. When rubbed between fingers, it feels extremely abrasive and scratchy.",
        clues: ["Ball test: Crumbles immediately", "Ribbon length: 0 cm (Cannot form ribbon)", "Palm feel: Very gritty"],
        ans: "sand",
        expl: "A properly moistened sample that will not hold a ball and feels very gritty is likely sand."
      },
      {
        name: "Sample #3: Iowa Corn Belt Mollisol",
        scenario: "You squeeze a moist sample into a firm ball. It ribbons out smoothly to about 3.5 cm before breaking under gravity. When moistened in your palm, it feels both slightly gritty and smooth, offering an even balance of textures.",
        clues: ["Ball test: Holds ball well", "Ribbon length: 2.5 to 5 cm", "Palm feel: Balanced grit and smoothness"],
        ans: "clay-loam",
        expl: "A medium ribbon (2.5–5 cm) and an even balance of gritty and smooth feel point to clay loam."
      },
      {
        name: "Sample #4: Mississippi River Loess Bluff",
        scenario: "You take a damp sample that forms a moderate ribbon about 2 cm long. When rubbed with water in your palm, it feels exceptionally silky and soft, like wet flour or velvet makeup, with zero scratchy grit.",
        clues: ["Ball test: Forms weak ball", "Ribbon length: < 2.5 cm", "Palm feel: Silky, floury, velvety smooth"],
        ans: "silt-loam",
        expl: "A smooth feel with a short ribbon suggests silt loam."
      }
    ];

    let currentSampleIdx = 0;
    let quizScore = 0;

    function renderSample(idx) {
      const s = samples[idx];
      document.getElementById('sampleName').textContent = s.name;
      document.getElementById('sampleScenario').textContent = s.scenario;
      document.getElementById('sampleClues').replaceChildren(...s.clues.map(clue => {
        const item = document.createElement('li');
        item.textContent = clue;
        return item;
      }));
      document.getElementById('quizFeedback').textContent = '';
      document.getElementById('nextSampleBtn').style.display = 'none';
      document.getElementById('nextSampleBtn').textContent = 'Next sample →';

      const btns = document.querySelectorAll('.quiz-opt');
      btns.forEach(b => {
        b.className = 'quiz-opt';
        b.disabled = false;
      });
    }

    document.querySelectorAll('.quiz-opt').forEach(btn => {
      btn.addEventListener('click', e => {
        const choice = btn.dataset.ans;
        const s = samples[currentSampleIdx];
        const isCorrect = choice === s.ans;

        document.querySelectorAll('.quiz-opt').forEach(b => b.disabled = true);

        if (isCorrect) {
          btn.classList.add('correct');
          quizScore++;
          document.getElementById('quizFeedback').innerHTML = `<span style="color:#15803d;">✓ ${s.expl}</span>`;
        } else {
          btn.classList.add('incorrect');
          document.querySelector(`.quiz-opt[data-ans="${s.ans}"]`)?.classList.add('correct');
          document.getElementById('quizFeedback').innerHTML = `<span style="color:#b91c1c;">✗ Incorrect. The correct answer is <b>${s.ans.toUpperCase()}</b>. ${s.expl}</span>`;
        }

        document.getElementById('quizScore').textContent = `Score: ${quizScore} / ${samples.length}`;

        const nextButton = document.getElementById('nextSampleBtn');
        nextButton.textContent = currentSampleIdx < samples.length - 1 ? 'Next sample →' : 'Try again';
        nextButton.style.display = 'inline-block';
      });
    });

    document.getElementById('nextSampleBtn').addEventListener('click', () => {
      currentSampleIdx++;
      if (currentSampleIdx >= samples.length) {
        currentSampleIdx = 0;
        quizScore = 0;
        document.getElementById('quizScore').textContent = 'Score: 0 / ' + samples.length;
      }
      renderSample(currentSampleIdx);
      document.querySelector('.quiz-opt').focus();
    });

    // Initializations
    resizeCanvas();
    initRock();
    updateClassification();
    renderSample(0);

  })();
