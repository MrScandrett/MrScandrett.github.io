/* Instrument portraits for the traveling music lessons workspace: original layered shapes, lit from the
   left and shaded on the right, to match the dog portraits. Each drawing gets the body color `c` and a
   darker step of it `d`, so a student's chosen color still reads as the same instrument. */
const BRASS = '#e6ad3c', BRASS2 = '#b97d1c', STEEL = '#d9dee6', INK = '#26232b', WOOD = '#8a5433', IVORY = '#fffaf0', DARK = '#2a1420';
const shine = (d, o = .3) => `<path d="${d}" fill="#fff" opacity="${o}"/>`;
const shadow = (d, o = .16) => `<path d="${d}" fill="${DARK}" opacity="${o}"/>`;
const lines = (list, stroke = INK, w = .7) => `<path d="${list.join('')}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;
const tilt = (inner, a = 28) => `<g transform="rotate(${a} 50 50)">${inner}</g>`;

/** Guitar, ukulele and bass: a waisted body, a neck and pegs. */
const plucked = ({ strings = 6, scale = 1, hole = true, cut = false }) => (c, d) => {
  const body = cut ? 'M50 50C44 50 42 43 36 42C31 43 33 51 31 58C26 66 25 77 31 85Q39 93 50 91Q61 93 69 85C75 77 74 66 69 58C67 51 69 41 63 40C58 43 56 50 50 50Z' : 'M50 46C39 43 32 48 33 56C34 61 27 65 27 75C27 88 38 93 50 93C62 93 73 88 73 75C73 65 66 61 67 56C68 48 61 43 50 46Z';
  const right = cut ? 'M50 50C56 50 58 43 63 40C69 41 67 51 69 58C74 66 75 77 69 85Q61 93 50 91Z' : 'M50 46C61 43 68 48 67 56C66 61 73 65 73 75C73 88 62 93 50 93Z';
  return tilt(`<g transform="translate(50 50) scale(${scale}) translate(-50 -50)"><path d="${body}" fill="${d}" transform="translate(2.5 1.5)"/><path d="${body}" fill="${c}"/>${shadow(right)}${shine('M34 55C35 49 40 47 45 48C39 50 37 54 37 58C36 63 31 66 31 75C28 68 34 62 34 55Z')}
    <path d="M47 10h6v48h-6Z" fill="${WOOD}"/><path d="M50 10h3v48h-3Z" fill="${DARK}" opacity=".25"/><path d="M45 2h10l1 10H44Z" fill="${d}"/>${lines([18, 25, 31, 37, 42, 47].map(y => `M47 ${y}h6`), STEEL, .8)}
    ${hole ? `<circle cx="50" cy="65" r="8" fill="${IVORY}" opacity=".7"/><circle cx="50" cy="65" r="6.5" fill="${INK}"/>` : `<rect x="42" y="60" width="16" height="4" rx="1.5" fill="${INK}"/><rect x="42" y="69" width="16" height="4" rx="1.5" fill="${INK}"/><circle cx="64" cy="80" r="2.4" fill="${STEEL}"/>`}
    <rect x="42" y="79" width="16" height="4" rx="1.5" fill="${INK}"/>${lines(Array.from({ length: strings }, (_, i) => { const x = 48 + i * 4 / (strings - 1); return `M${x.toFixed(2)} 6V80`; }), '#f4f6fa', .45)}
    ${[4, 7.5, 11].slice(0, Math.ceil(strings / 2)).map(y => `<circle cx="42.5" cy="${y}" r="1.7" fill="${STEEL}"/><circle cx="57.5" cy="${y}" r="1.7" fill="${STEEL}"/>`).join('')}</g>`);
};
/** Violin, viola and cello. */
const bowed = scale => (c, d) => {
  const body = 'M50 44C41 41 35 45 36 52C37 56 41 57 41 61C41 65 33 66 32 76C32 88 40 92 50 91C60 92 68 88 68 76C67 66 59 65 59 61C59 57 63 56 64 52C65 45 59 41 50 44Z';
  return `<g transform="rotate(-20 50 50)"><path d="M80 8 77 92" stroke="${WOOD}" stroke-width="2.4" stroke-linecap="round"/><path d="M77.5 12 75 88" stroke="${IVORY}" stroke-width="1.6"/></g>` + tilt(`<g transform="translate(50 50) scale(${scale}) translate(-50 -50)"><path d="${body}" fill="${d}" transform="translate(2.5 1.5)"/><path d="${body}" fill="${c}"/>${shadow('M50 44C59 41 65 45 64 52C63 56 59 57 59 61C59 65 67 66 68 76C68 88 60 92 50 91Z')}${shine('M38 51C38 46 43 44 47 45C42 47 41 50 42 54Q38 54 38 51ZM35 76Q36 68 42 66Q38 71 38 80Q35 80 35 76Z')}
    <path d="M47.5 12h5l1 53h-7Z" fill="${INK}"/><path d="M47 13C43 10 44 3 50 3C56 3 57 10 53 13Z" fill="${d}"/><circle cx="50" cy="7" r="2" fill="${c}"/><path d="M42 11h4M54 11h4M42 16h4M54 16h4" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    ${lines(['M42 66q-3 4 0 8M58 66q3 4 0 8'], INK, 1.8)}<path d="M44 71h12l-1 3H45Z" fill="${IVORY}"/><path d="M47 78h6l1 11h-8Z" fill="${INK}"/>${lines([48.5, 49.5, 50.5, 51.5].map(x => `M${x} 12V79`), '#f4f6fa', .4)}</g>`);
};
/** Clarinet, flute and recorder: a tube with keys. */
const tube = ({ bell = 0, keys = STEEL, rings = STEEL, wide = 9 }) => (c, d) => tilt(`<path d="M${50 - wide / 2} 6h${wide}v74l${bell} 14H${50 - wide / 2 - bell}l${bell}-14Z" fill="${c}"/><path d="M50 6h${wide / 2}v74l${bell} 14H50Z" fill="${d}" opacity=".75"/>${shine(`M${50 - wide / 2 + 1.2} 8h1.8v70h-1.8Z`, .4)}
  ${[14, 40, 66, 80].map(y => `<rect x="${49 - wide / 2}" y="${y}" width="${wide + 2}" height="3" rx="1.2" fill="${rings}"/>`).join('')}${[22, 28, 34, 48, 54, 60, 72].map((y, i) => `<circle cx="50" cy="${y}" r="2.7" fill="${INK}" opacity=".5"/><circle cx="49.5" cy="${y - .6}" r="2.4" fill="${keys}"/>${i % 3 ? '' : `<path d="M52 ${y}h6v3" stroke="${keys}" stroke-width="1.6" fill="none"/>`}`).join('')}`, 38);

const ART = {
  piano: (c, d) => `<path d="M12 24q0-8 8-8h60q8 0 8 8v36H12Z" fill="${c}"/><path d="M50 16h30q8 0 8 8v36H50Z" fill="${DARK}" opacity=".18"/>${shine('M16 25q0-5 5-5h26v3H22q-3 0-3 3v28h-3Z', .35)}<path d="M36 26h28v16H36Z" fill="${IVORY}"/><path d="M50 26h14v16H50Z" fill="${DARK}" opacity=".08"/>${lines(['M39 31h9M39 35h9M39 39h7M53 31h8M53 35h8M53 39h6'], '#8b8792', 1)}
    <path d="M8 56h84v9H8Z" fill="${d}"/><path d="M10 65h80v13H10Z" fill="${IVORY}"/>${lines([18, 26, 34, 42, 50, 58, 66, 74, 82].map(x => `M${x} 65v13`), '#b9b2a6', .9)}${[16, 24, 40, 48, 56, 72, 80].map(x => `<rect x="${x}" y="65" width="4.6" height="8" rx=".8" fill="${INK}"/>`).join('')}<path d="M8 78h84v6H8Z" fill="${d}"/><path d="M12 84h8v10h-8ZM80 84h8v10h-8Z" fill="${d}"/>`,
  guitar: plucked({}), electric: plucked({ hole: false, cut: true }), bass: plucked({ hole: false, cut: true, strings: 4 }), ukulele: plucked({ strings: 4, scale: .86 }),
  violin: bowed(.92), cello: bowed(1.06),
  drums: (c, d) => `<ellipse cx="50" cy="91" rx="40" ry="4" fill="${DARK}" opacity=".15"/><path d="M14 26 18 88M86 26 82 88" stroke="${STEEL}" stroke-width="2"/><ellipse cx="17" cy="25" rx="16" ry="4" fill="${BRASS}"/><ellipse cx="14" cy="24" rx="8" ry="1.5" fill="#fff" opacity=".5"/><ellipse cx="83" cy="25" rx="16" ry="4" fill="${BRASS2}"/>
    <path d="M27 33h20v15q-10 5-20 0ZM53 33h20v15q-10 5-20 0Z" fill="${c}"/><path d="M38 33h9v16.5q-5 1.5-9 1.2ZM64 33h9v15q-5 2-9 2.5Z" fill="${d}"/><ellipse cx="37" cy="33" rx="10" ry="3.5" fill="${IVORY}"/><ellipse cx="63" cy="33" rx="10" ry="3.5" fill="${IVORY}"/><circle cx="50" cy="69" r="23" fill="${d}"/><circle cx="50" cy="69" r="20" fill="${IVORY}"/><path d="M50 49a20 20 0 0 1 0 40Z" fill="${DARK}" opacity=".08"/><circle cx="50" cy="69" r="7" fill="${c}"/>
    <path d="M8 62h20v12q-10 4-20 0Z" fill="${c}"/><path d="M18 62h10v12q-5 2-10 2Z" fill="${d}"/><ellipse cx="18" cy="62" rx="10" ry="3.2" fill="${IVORY}"/><path d="M72 60h20v16q-10 4-20 0Z" fill="${c}"/><path d="M82 60h10v16q-5 2-10 2Z" fill="${d}"/><ellipse cx="82" cy="60" rx="10" ry="3.2" fill="${IVORY}"/>`,
  voice: (c, d) => tilt(`<path d="M42 44h16l-4 48q-4 3-8 0Z" fill="${INK}"/><path d="M50 44h8l-4 48q-2 1.5-4 1.5Z" fill="#000" opacity=".35"/>${shine('M44.5 48h2l1.5 40h-1.5Z', .3)}<rect x="39" y="38" width="22" height="8" rx="3" fill="${c}"/><path d="M50 38h8a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3h-8Z" fill="${d}"/><circle cx="50" cy="23" r="18" fill="${STEEL}"/><path d="M50 5a18 18 0 0 1 0 36Z" fill="${DARK}" opacity=".22"/>${lines(['M34 16h32M32 23h36M34 30h32M41 8q-5 15 0 30M50 5v36M59 8q5 15 0 30'], '#8d95a3', 1)}${shine('M38 14q4-7 11-7-8 4-10 13Z', .7)}`),
  saxophone: (c, d) => `<path d="M30 16Q42 6 50 18L56 60Q59 78 69 74Q76 70 73 54L70 44H92L88 66Q83 94 62 93Q43 92 40 66L36 26Q34 20 28 23Z" fill="${c}"/><path d="M50 18 56 60Q59 78 69 74Q76 70 73 54L70 44H81L79 60Q78 88 62 93Q75 94 84 80L88 66 92 44H70L73 54Q76 70 69 74Q59 78 56 60Z" fill="${d}" opacity=".7"/><ellipse cx="81" cy="44" rx="12" ry="4" fill="${BRASS2}"/><ellipse cx="81" cy="44" rx="8" ry="2.3" fill="#5e3d08"/><path d="M31 15 18 20l-1 5 14-2Z" fill="${INK}"/>${shine('M39 24Q42 20 44 25L49 64Q51 76 57 82Q46 78 44 64Z', .4)}
    ${[30, 38, 46, 56, 64].map((y, i) => `<circle cx="${46 + i * 1.3}" cy="${y}" r="3.6" fill="${INK}" opacity=".35"/><circle cx="${45.4 + i * 1.3}" cy="${y - .7}" r="3.2" fill="${IVORY}"/>`).join('')}<path d="M53 26q6 6 5 22M60 80q8 4 14-3" stroke="${BRASS2}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  trumpet: (c, d) => tilt(`<path d="M4 45h62q14 0 26-15v36Q80 51 66 51H4Z" fill="${c}"/><path d="M4 48h62q14 0 26 0v18Q80 51 66 51H4Z" fill="${d}"/><path d="M92 30q5 18 0 36-4-18 0-36Z" fill="${BRASS2}"/><path d="M2 43h5v10H2Z" fill="${STEEL}"/><path d="M26 50v12q0 9 9 9h26q9 0 9-9V50" stroke="${d}" stroke-width="5" fill="none"/>${[38, 47, 56].map(x => `<rect x="${x}" y="36" width="7" height="32" rx="2.5" fill="${c}"/><path d="M${x + 3.5} 36h3.5v32h-3.5Z" fill="${DARK}" opacity=".22"/><path d="M${x + 2.5} 28h2v8h-2Z" fill="${STEEL}"/><rect x="${x + .5}" y="26" width="6" height="3" rx="1.5" fill="${IVORY}"/>`).join('')}${shine('M10 46.2h52q14 0 24-9-10 11-24 11H10Z', .5)}`, -14),
  clarinet: tube({ bell: 5 }), flute: tube({ keys: '#fff', rings: '#aeb6c4', wide: 8 }), recorder: tube({ bell: 1.5, keys: INK, rings: IVORY, wide: 10 })
};
const I = (name, also, art, color) => ({ name, also, art, color });
export const INSTRUMENTS = [
  I('Piano', 'keyboard|keys|organ', 'piano', '#7c4128'), I('Acoustic Guitar', 'guitar|classical guitar', 'guitar', '#dc9a4c'), I('Electric Guitar', 'electric', 'electric', '#c7402b'), I('Bass Guitar', 'bass', 'bass', '#2f74b5'), I('Ukulele', 'uke', 'ukulele', '#c98142'),
  I('Violin', 'fiddle|viola', 'violin', '#b3532a'), I('Cello', 'double bass|upright bass', 'cello', '#93401f'), I('Drums', 'drum|percussion|drum set', 'drums', '#c7402b'), I('Voice', 'singing|vocals|sing|choir', 'voice', '#cf4a5a'),
  I('Saxophone', 'sax|alto sax|tenor sax', 'saxophone', BRASS), I('Trumpet', 'cornet|horn|trombone|brass', 'trumpet', BRASS), I('Clarinet', 'oboe|bassoon', 'clarinet', '#3a3843'), I('Flute', 'piccolo', 'flute', '#cfd5df'), I('Recorder', 'whistle|tin whistle', 'recorder', '#c98f55')
];
const words = s => ' ' + String(s).toLowerCase().replace(/[^a-z]+/g, ' ').trim() + ' ';
/** The instrument that fits what was typed. The longest match wins, so "bass guitar" isn't a guitar. */
export function kindOf(typed) {
  const t = words(typed);
  let best = null, length = 0;
  for (const k of INSTRUMENTS) for (const w of [k.name.toLowerCase(), ...k.also.split('|')]) if (w.length > length && t.includes(` ${w} `)) { best = k; length = w.length; }
  return best;
}
const darker = hex => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * .72).toString(16).padStart(2, '0')).join('');
export function portrait(student) {
  const k = kindOf(student.kind), c = student.coat || k?.color || '#0f7a86';
  const note = () => `<path d="M34 24 78 14v50" fill="none" stroke="${c}" stroke-width="8" stroke-linejoin="round"/><path d="M34 24v52M78 14v50" stroke="${darker(c)}" stroke-width="6"/><ellipse cx="24" cy="77" rx="14" ry="10.5" transform="rotate(-18 24 77)" fill="${c}"/><ellipse cx="68" cy="66" rx="14" ry="10.5" transform="rotate(-18 68 66)" fill="${c}"/>${shine('M13 76q4-8 13-8-8 3-10 9Z', .5)}${shine('M57 65q4-8 13-8-8 3-10 9Z', .5)}`;
  return `<svg class="vd-face" viewBox="0 0 100 100" aria-hidden="true">${(k ? ART[k.art] : note)(c, darker(c))}</svg>`;
}
