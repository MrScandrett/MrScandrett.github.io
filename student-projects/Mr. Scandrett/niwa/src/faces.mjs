/* faces.mjs: who is speaking. Small kokeshi-doll portraits for the dialogue window, drawn from a few numbers each. */
const PEOPLE = {
  Hana: { robe: '#5d7f5c', trim: '#e9dfc8', hair: '#2a2024', skin: '#f3d3b3', style: 'bun', mood: 'kind', bloom: '#f4a9bd' },
  'Aunt Chiyo': { robe: '#903645', trim: '#e3bd62', hair: '#8d8a90', skin: '#f0cfae', style: 'bun', mood: 'cross', bloom: '#e3bd62', glasses: true },
  'Cousin Ren': { robe: '#354970', trim: '#dfe6f2', hair: '#1c1a22', skin: '#eec39a', style: 'spiky', mood: 'cross' },
  'Uncle Isao': { robe: '#65412b', trim: '#d8b98a', hair: '#4a4448', skin: '#e5b58c', style: 'bald', mood: 'cross', beard: true },
};
export function portrait(name) {
  const p = PEOPLE[name]; if (!p) return ''; const line = `stroke="#1a1420" stroke-width="2.4" stroke-linecap="round" fill="none"`, cross = p.mood === 'cross';
  const back = p.style === 'bun' ? `<circle cx="50" cy="17" r="11" fill="${p.hair}"/><path d="M19 52a31 33 0 0 1 62 0v10H19z" fill="${p.hair}"/>` : p.style === 'spiky' ? `<path d="M17 50 12 32l13 4 2-18 14 10 9-16 9 16 14-10 2 18 13-4-5 18z" fill="${p.hair}"/>` : `<path d="M19 56a31 30 0 0 1 62 0z" fill="${p.hair}"/>`;
  const fringe = p.style === 'bun' ? `<path d="M23 48c2-18 14-23 27-23s25 5 27 23c-9-3-20-9-27-16-7 7-18 13-27 16z" fill="${p.hair}"/>` : p.style === 'spiky' ? `<path d="M23 45c3-15 14-20 27-20s24 5 27 20l-10-7-4 7-9-9-8 9-6-8-7 8z" fill="${p.hair}"/>` : '';
  const brows = cross ? `<path d="M31 45l11 5M69 45l-11 5" ${line}/>` : `<path d="M32 46q5-3 10 0M58 46q5-3 10 0" ${line} stroke-width="1.8"/>`;
  const eyes = cross ? '<circle cx="38" cy="55" r="2.8" fill="#1a1420"/><circle cx="62" cy="55" r="2.8" fill="#1a1420"/>' : `<path d="M32 55q5-5 10 0M58 55q5-5 10 0" ${line}/>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M8 100c2-20 18-27 42-27s40 7 42 27z" fill="${p.robe}"/><path d="M33 75l17 20 17-20" fill="none" stroke="${p.trim}" stroke-width="6"/>${back}<ellipse cx="50" cy="52" rx="28" ry="27" fill="${p.skin}"/>${fringe}${brows}${eyes}<circle cx="31" cy="63" r="4.5" fill="#e8806f" opacity=".45"/><circle cx="69" cy="63" r="4.5" fill="#e8806f" opacity=".45"/>${p.glasses ? `<g ${line} stroke-width="1.6"><circle cx="38" cy="55" r="7.5"/><circle cx="62" cy="55" r="7.5"/><path d="M45.500 55h9"/></g>` : ''}${p.beard ? `<path d="M39 64q11-5 22 0-3 5-11 2-8 3-11-2z" fill="${p.hair}"/>` : ''}<path d="${cross ? 'M44 71q6-5 12 0' : 'M44 67q6 5 12 0'}" ${line} stroke-width="2"/>${p.bloom ? `<g fill="${p.bloom}"><circle cx="74" cy="27" r="4"/><circle cx="81" cy="31" r="4"/><circle cx="79" cy="39" r="4"/><circle cx="71" cy="39" r="4"/><circle cx="68" cy="32" r="4"/></g><circle cx="74.500" cy="34" r="2.600" fill="#fff3c4"/>` : ''}</svg>`;
}
