/* Cabinet of curiosities: lesson photographs drifting out of the galaxy behind the homepage title.
 *
 * Pure ambience: no text, no links, hidden from assistive tech (it sits inside the
 * aria-hidden .home-atmosphere). Pictures are the public-domain entries of data/avatars.json
 * (lesson images the site already uses, as 192px thumbnails in assets/images/avatars/), so
 * nothing on screen needs a credit line. A new set each day, the same for the whole class.
 */
(() => {
  const host = document.querySelector('[data-home-curio]');
  if (!host) return;

  const KINDS = ['people', 'art', 'animals', 'inventions', 'space'];
  const COUNT = 6;
  // Outward headings (mostly sideways, so photos pass clear of the wordmark), and start times on
  // the 36 s flight that fall between the drawn subjects' (index-atmosphere.js uses odd seconds).
  const HEADINGS = [[0.9, -0.75], [-0.88, 0.8], [0.95, 0.45], [-0.93, -0.5], [0.82, 0.95], [-0.8, -0.9]];

  function rng(text) {
    let a = 2166136261;
    for (let i = 0; i < text.length; i++) a = Math.imul(a ^ text.charCodeAt(i), 16777619);
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rand) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  fetch('data/avatars.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then((data) => {
      const d = new Date();
      const rand = rng(`curio:${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
      const items = shuffle((Array.isArray(data) ? data : data.avatars || [])
        .filter((x) => x && /^[\w-]+$/.test(x.id || '') && KINDS.includes(x.group) && /public domain/i.test(x.license || '')), rand);
      // One of each kind first, then fill.
      const picked = KINDS.map((k) => items.find((x) => x.group === k)).filter(Boolean);
      for (const x of items) if (picked.length < COUNT && !picked.includes(x)) picked.push(x);
      if (picked.length < COUNT) return;
      host.replaceChildren(...shuffle(picked, rand).map((item, i) => {
        const plate = document.createElement('span');
        plate.className = 'home-curio-plate';
        plate.dataset.kind = item.group;
        plate.style.setProperty('--heading-x', String(HEADINGS[i][0]));
        plate.style.setProperty('--heading-y', String(HEADINGS[i][1]));
        plate.style.setProperty('--flight-delay', `-${i * 6 + 2}s`);
        const img = document.createElement('img');
        img.src = `assets/images/avatars/${item.id}.webp`;
        img.alt = '';
        img.width = 192;
        img.height = 192;
        img.decoding = 'async';
        img.setAttribute('fetchpriority', 'low');
        img.addEventListener('load', () => plate.classList.add('is-in'), { once: true });
        plate.append(img);
        return plate;
      }));
    })
    .catch(() => {});
})();
