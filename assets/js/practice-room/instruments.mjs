// Small instrument diagrams. The two plucked instruments share a body outline.
function strings(short) {
  return `<g transform="rotate(42 36 32)">
    <path fill="${short ? '#ea9767' : '#e9b559'}" d="M36 25C23 22 27 36 23 39C9 54 25 62 36 62S63 54 49 39C45 36 49 22 36 25Z"/>
    <circle cx="36" cy="42" r="6" fill="#29374c"/>
    <path fill="#986044" d="M33 34V${short ? 16 : 8}h6V34Z"/>
    <path fill="#be7644" d="M33 16L30 ${short ? 8 : 1}H42L39 16Z"/>
    <path d="M29 52h14M31 11h-3m13 0h3M30 6h-3m15 0h3${short ? '' : 'M31 15h-3m13 0h3'}"/>
    <path stroke="#fff1cd" stroke-width="1" d="M35 16v35m2 0V16"/></g>`;
}
const shapes = {
  piano: '<rect x="4" y="10" width="64" height="44" rx="4" fill="#405775"/><path fill="white" d="M8 23h56v27H8Z"/><path d="M16 23v27m8 0V23m8 0v27m8 0V23m8 0v27m8 0V23"/><path stroke-width="5" d="M16 24v13m8 0V24m16 0v13m8 0V24m8 0v13"/><path stroke="#ffcc78" d="M10 17h12m32 0h7"/>',
  guitar: strings(false), ukulele: strings(true),
  violin: '<g transform="rotate(30 36 32)"><path fill="#d88443" d="M36 20Q19 19 27 35Q35 40 24 42Q16 61 36 61T48 42Q37 40 45 35Q53 19 36 20Z"/><path fill="#29374c" d="M34 5h4l2 30h-8ZM32 51h8l-4 10Z"/><path d="M31 43h10M30 7h12M30 12h12M36 33v18"/><path stroke="#ffe0ad" d="M55 4v51"/><path d="M58 4v54h-4"/></g>',
  sax: '<path fill="#f6c953" d="M9 10Q31 -4 34 16L40 44Q45 52 50 43L45 29L65 24L61 46C56 65 31 64 29 45L27 16Q26 7 11 15Z"/><path stroke-width="5" d="M7 15l9 -5"/><ellipse cx="55" cy="26" rx="12" ry="4" fill="#a86732" transform="rotate(-15 55 26)"/><path stroke-width="4" d="M26 23h7m-6 7h7m-6 7h7"/>',
  drums: '<path fill="#d96955" d="M8 27v21c0 14 56 14 56 0V27Z"/><ellipse fill="#fff6dc" cx="36" cy="27" rx="28" ry="10"/><path stroke="#fff6dc" d="M12 35l9 18 9-13 12 15 11-17 7 12"/><path stroke-width="4" d="M6 4l34 25M65 4L28 30"/>',
  kalimba: '<rect x="13" y="7" width="46" height="51" rx="6" fill="#e7a563"/><circle cx="36" cy="46" r="8" fill="#604032"/><path d="M16 21h40"/><path stroke="#f7f5ec" stroke-width="4" d="M18 11v14m6-14v18m6-18v22m6-22v26m6-26v22m6-22v18m6-18v14"/>',
  any: '<rect x="23" y="4" width="26" height="38" rx="13" fill="#70beb9"/><path stroke-width="4" d="M16 29a20 20 0 0 0 40 0M36 50v9m-12 0h24M23 18h7m-7 7h7m12 0h7m-7-7h7"/>'
};
export function instrumentIcon(id) {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 72 64');
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = `<g fill="none" stroke="#24334b" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${shapes[id]}</g>`;
  return icon;
}
