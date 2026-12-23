/* Natural history plates. Source and adaptation credits are in the homepage footer. */
(() => {
  const host = document.querySelector('[data-home-curio]');
  if (!host) return;
  const stage = host.parentElement;
  const commons = 'https://upload.wikimedia.org/wikipedia/commons/';
  const horseMovie = commons + 'transcoded/1/18/Muybridge_race_horse.webm/Muybridge_race_horse.webm.480p.vp9.webm';
  const tigerPhoto = commons + 'd/d6/Javan-Tiger-Panthera-tigris-sondaica_(white_background).jpg';
  const sources = [
    ['horse', 'images/video-library/muybridge-galloping-horse.webp'],
    ['condor', 'thumbs/andean-condor.jpg'],
    ['earth', 'images/avatars/blue-marble.webp'],
    ['rex', 'images/kpg-ledger/trex-triceratops.webp'],
    ['tiger', 'images/avatars/full-moon.webp'],
    ['jupiter', 'images/avatars/jupiter.webp']
  ];

  // Use a small working surface. Discard the background before scaling the subject.
  function isolate(source, kind, canvas = document.createElement('canvas')) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    if (kind === 'rex') {
      // Trace the silhouette in Knight's painting, feathering the cropped tail.
      canvas.width = 215;
      canvas.height = 150;
      ctx.translate(-85, -10);
      ctx.clip(new Path2D('M89 50Q85 42 104 23Q105 10 131 14Q146 15 149 37Q202 21 230 41Q266 67 301 82L301 119L248 105L266 128L269 140L248 142L246 137L255 134L226 108L207 98L191 124L180 149L160 157L135 156L141 151L157 146L165 113L165 93L147 83L137 60L125 55L103 61L93 57L110 38Z'));
      ctx.drawImage(source, 0, 0, 300, 190);
      const fade = ctx.createLinearGradient(260, 0, 300, 0);
      fade.addColorStop(0, 'black');
      fade.addColorStop(1, 'transparent');
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = fade;
      ctx.fillRect(85, 10, 215, 150);
      return canvas;
    }
    const bird = kind === 'condor';
    const horse = kind === 'horse';
    const width = bird ? 240 : 320;
    const height = bird ? 120 : horse ? 180 : 168;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    if (bird) ctx.drawImage(source, -143, -30, 600, 400);
    else ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = frame.data;
    let count = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      // Blue sky, pale photographic backdrop, or white paper.
      const opacity = bird ? (40 - (b - r)) / 32 :
        horse ? (193 - g) / 46 : (251 - Math.min(r, g, b)) / 22;
      pixels[i + 3] = horse && (i < 4 * 320 * 4 || i >= 4 * 320 * 171) ? 0 : 255 * opacity;
      if (pixels[i + 3] > 128) count++;
      if (horse) {
        // Reject narrow registration lines on the photographic grid.
        if (pixels[i - 9] === 0 && pixels[i + 13] > 190) pixels[i + 3] = 0;
        pixels[i] = Math.min(188, r * 1.26 + 36);
        pixels[i + 1] = Math.min(169, g * 1.14 + 19);
        pixels[i + 2] = Math.min(139, b + 9);
      }
    }
    if (horse) {
      // Restore white trousers enclosed by the darker rider and saddle.
      for (let y = 24; y < 90; y++) {
        let start = -1;
        for (let x = 114; x < 220; x++) {
          const i = (y * width + x) * 4;
          if (pixels[i + 3] < 160) continue;
          if (start >= 0 && x - start < 39) {
            for (let j = start + 1; j < x; j++) pixels[(y * width + j) * 4 + 3] = 255;
          }
          start = x;
        }
      }
    }
    // Avoid flashing a rectangular frame on a title card or dark transition.
    const coverage = count / (canvas.width * canvas.height);
    if (coverage < .035 || coverage > .79) return null;
    ctx.putImageData(frame, 0, 0);
    return canvas;
  }

  const plates = sources.map(([kind, path], i) => {
    const plate = document.createElement('span');
    plate.className = 'home-curio-plate';
    plate.dataset.kind = kind;
    plate.style.setProperty('--side', i % 2 ? -1 : 1);
    plate.style.setProperty('--rise', i % 3 === 1 ? -1 : 1);
    plate.style.setProperty('--flight-delay', (i * 4 - 6.6) + 's');
    const img = new Image();
    img.alt = '';
    img.onload = () => {
      if (plate.firstChild && kind !== "horse") return;
      const planet = ['earth', 'jupiter', 'tiger'].includes(kind);
      const art = planet ? img : isolate(img, kind);
      if (!art) return;
      plate.classList.toggle('is-planet', planet);
      plate.prepend(art);
      plate.classList.add('is-in');
    };
    plate.loadArt = () => { img.src = 'assets/' + path; };
    host.append(plate);
    return plate;
  });

  // One persistent screen for the running horse, with the local still underneath.
  const video = document.createElement('video');
  video.crossOrigin = 'anonymous';
  video.muted = video.loop = video.playsInline = true;
  const work = document.createElement('canvas');
  const screen = document.createElement('canvas');
  screen.width = 320;
  screen.height = 180;
  const output = screen.getContext('2d');
  let wake, timer, loaded = false, started = false, unavailable = false;
  function stop() {
    clearTimeout(timer);
    video.pause();
    screen.remove();
    plates[0].classList.remove('is-playing');
  }
  function draw() {
    if (video.paused) return;
    try {
      const frame = isolate(video, 'horse', work);
      if (frame) {
        output.clearRect(0, 0, 320, 180);
        output.drawImage(frame, 0, 0);
        if (!screen.parentNode) {
          plates[0].append(screen);
          plates[0].classList.add('is-playing', 'is-in');
        }
      }
      timer = setTimeout(draw, 66);
    } catch {
      unavailable = true;
      stop();
    }
  }
  video.onplaying = () => { clearTimeout(timer); draw(); };
  video.onerror = () => { unavailable = true; stop(); };
  function sync() {
    clearTimeout(wake);
    if (!stage.classList.contains('has-discovery') || stage.classList.contains('is-compact')) return stop();
    if (!loaded) {
      loaded = true;
      plates.forEach(plate => plate.loadArt());
    }
    if (!stage.classList.contains('is-drifting') ||
        navigator.connection?.saveData || document.hidden) return stop();
    if (!started) {
      started = true;
      const tiger = new Image();
      tiger.crossOrigin = 'anonymous';
      tiger.onload = () => {
        try {
          const art = isolate(tiger, 'tiger');
          if (!art) return;
          plates[4].classList.remove('is-planet');
          plates[4].replaceChildren(art);
          plates[4].classList.add('is-in');
        } catch { /* Keep the local Moon if cross-origin pixels are unavailable. */ }
      };
      tiger.src = tigerPhoto;
      video.preload = 'none';
      video.src = horseMovie;
    }
    // Follow the actual CSS clock, including negative start delays and restarts.
    const flight = plates[0].getAnimations().find(a => a.animationName === 'home-atmo-flight');
    if (!flight || flight.currentTime == null) return;
    const phase = (flight.currentTime - flight.effect.getTiming().delay) % 24000;
    if (phase < 8650) {
      if (!unavailable && output && video.paused) video.play().catch(stop);
      wake = setTimeout(sync, 8660 - phase);
    } else {
      stop();
      wake = setTimeout(sync, 24010 - phase);
    }
  }
  plates[0].addEventListener('animationstart', sync);
  plates[0].addEventListener('animationiteration', sync);
  new MutationObserver(sync).observe(stage, { attributes: true, attributeFilter: ['class'] });
  sync();
})();
