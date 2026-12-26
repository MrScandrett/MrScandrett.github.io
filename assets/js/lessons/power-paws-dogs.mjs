/* Dog portraits for the Power Paws workspace: original layered shapes, shaded rather than outlined.
   Each breed is a recipe of head, ears, markings and colors, so a new breed is one line in BREEDS.
   Shapes are the left half of a 100 × 100 face; mirroring keeps every dog looking straight at you. */
const HEADS = {
  round: 'M50 21C36 20 26 28 25 43C24 58 28 71 37 79Q43 85 50 85Z',
  long: 'M50 23C38 22 31 28 30 42C30 55 37 63 38 75Q40 88 50 89Z',
  block: 'M50 23C36 21 24 25 23 42C22 56 21 70 28 78Q37 86 50 84Z',
  fox: 'M50 24C38 23 30 29 27 42C24 51 18 57 21 66C26 78 40 89 50 90Z',
  small: 'M50 26C35 25 25 34 25 47C25 60 34 75 43 81Q46 83 50 83Z'
};
// [the ear, its inside or fold, true when it hangs in front of the head]
const EARS = {
  prick: ['M29 43C23 28 21 14 24 6C34 12 42 21 46 29Z', 'M31 38C26 27 25 18 26.5 12C33 18 38 25 40 30Z'],
  bat: ['M30 46C17 37 8 20 10 9C24 9 39 19 44 31Z', 'M30 41C20 33 14 21 14.5 13C24 15 34 24 38 32Z'],
  floppy: ['M39 24C24 16 11 23 9 38C7 53 9 68 17 71C26 71 29 53 33 36Z', 'M36 26C28 34 27 57 18 71C27 70 30 52 34 36Z', true],
  long: ['M38 24C22 20 14 35 12 54C10 73 11 90 20 91C30 91 30 64 34 38Z', 'M36 27C27 38 29 72 21 91C30 90 31 62 34.5 38Z', true],
  fold: ['M42 24C29 14 16 18 10 29C12 40 16 47 21 48C28 45 32 36 38 29Z', 'M40 25C31 29 25 39 21 48C29 45 33 36 39 30Z', true],
  hair: ['M39 23C21 16 9 34 7 57L12 53L10 70L17 64L17 80L23 72L28 80C31 63 31 46 35 35Z', 'M36 27C27 38 28 58 23 72L28 80C32 62 32 46 35 35Z', true]
};
const both = p => `${p}<g transform="matrix(-1 0 0 1 100 0)">${p}</g>`;
const half = (d, fill, more = '') => `<path d="${d}" fill="${fill}"${more}/>`;
const shade = (d, amount = .1) => `<path d="${d}" transform="matrix(-1 0 0 1 100 0)" fill="#2a1420" opacity="${amount}"/>`;

const MARKS = {
  muzzle: c => both(half('M50.3 50C42 49 35 56 32 65C32 75 40 84 50.3 84Z', c)),
  narrow: c => both(half('M50.3 50C45 51 41 60 40 70Q41 88 50.3 88Z', c)),
  blaze: c => both(half('M50.3 23L46 23C44 34 47.5 43 44 54L50.3 58Z', c)),
  mask: c => both(half('M50.3 46C48 40 44 34 38 36C31 39 28 48 28 58C31 72 41 86 50.3 86Z', c)),
  cheeks: c => both(half('M50.3 57C44 50 34 52 24 58C20 63 25 73 33 79Q43 90 50.3 90Z', c)),
  jowls: c => both(half('M50.3 52C41 51 34 57 30 68C28 78 33 86 40 85Q46 84 50.3 76Z', c)),
  brows: c => both(`<ellipse cx="40.5" cy="37" rx="3.6" ry="2.5" transform="rotate(-24 40.5 37)" fill="${c}"/>`),
  goggles: c => both(`<ellipse cx="39" cy="46" rx="7.5" ry="7" transform="rotate(20 39 46)" fill="${c}"/>`),
  patch: c => `<ellipse cx="61" cy="45" rx="9.5" ry="11" transform="rotate(-14 61 45)" fill="${c}"/>`,
  saddle: c => both(half('M50.3 23C38 22 30 29 28 43C33 37 41 34 44 42C46 48 48 50 50.3 50Z', c)),
  spots: c => [[35, 33, 3.5, 2.6], [57, 29, 4, 3], [66, 58, 3, 2.4], [31, 58, 2.6, 3.2], [47, 41, 2, 2.6], [64, 70, 2.6, 2], [37, 72, 2.6, 1.8], [70, 45, 2, 3]].map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" transform="rotate(${x * 7 % 60} ${x} ${y})" fill="${c}"/>`).join(''),
  curls: c => [[50, 20, 9], [38, 23, 8], [62, 23, 8], [30, 32, 7], [70, 32, 7], [44, 28, 7], [56, 28, 7]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${i > 4 ? ' opacity=".75"' : ''}/>`).join(''),
  beard: c => both(half('M50.3 58C40 56 33 60 31 68L34 75L35 82L40 82L42 89L46 87L50.3 95Z', c)),
  wrinkles: c => both(`<path d="M50 31Q43 29 38 34M50 36Q45 34 41 38" stroke="${c}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`)
};

// name, other words people type, head, ears, coat, ear, ear inside, markings, mouth, eye color, muzzle shift
const PINK = '#f27f7b', DARK = '#33323c', CREAM = '#f7eedb', WHITE = '#ffffff';
const B = (name, also, head, ears, coat, ear, inner, marks, open = true, iris = '#7a4524') => ({ name, also, head, ears, coat, ear, inner, marks, open, iris });
export const BREEDS = [
  B('Golden Retriever', 'golden', 'round', 'floppy', '#f0a94b', '#dd8f34', '#c47a26', [['muzzle', '#f8c987'], ['brows', '#f8c987']]),
  B('Labrador Retriever', 'lab|labrador', 'round', 'floppy', '#ecc98d', '#d8ab66', '#bf9150', [['muzzle', '#f6e0b6']]),
  B('Black Lab', 'black labrador', 'round', 'floppy', '#3b3a45', '#2b2a34', '#1f1e27', [['muzzle', '#4d4c59']]),
  B('Chocolate Lab', 'chocolate labrador', 'round', 'floppy', '#8a5233', '#6f3f26', '#58301c', [['muzzle', '#a0663f']]),
  B('Siberian Husky', 'husky|malamute', 'fox', 'prick', '#4a4d5b', '#3b3d49', PINK, [['mask', CREAM]], true, '#4aa3d8'),
  B('German Shepherd', 'shepherd|gsd|malinois', 'long', 'prick', '#dd9440', '#4a3a36', PINK, [['saddle', '#4a3a36'], ['narrow', '#4a3a36']], true),
  B('Shiba Inu', 'shiba|akita', 'fox', 'prick', '#eb9738', '#d98127', CREAM, [['cheeks', CREAM], ['brows', CREAM]]),
  B('Welsh Corgi', 'corgi|pembroke|cardigan', 'fox', 'bat', '#e4933d', '#cc7a2a', PINK, [['blaze', WHITE], ['cheeks', WHITE]]),
  B('Border Collie', 'collie|australian shepherd|aussie', 'long', 'fold', DARK, '#26252e', '#191820', [['blaze', WHITE], ['narrow', WHITE]]),
  B('Beagle', 'foxhound|coonhound|hound', 'round', 'floppy', '#c97a3c', '#8f4c24', '#743a19', [['blaze', CREAM], ['muzzle', CREAM]]),
  B('Basset Hound', 'basset|bloodhound', 'long', 'long', '#c5763a', '#8f4c24', '#743a19', [['blaze', CREAM], ['narrow', CREAM]], false),
  B('Dachshund', 'wiener|sausage|doxie', 'long', 'long', '#8d4a28', '#6f361b', '#582812', [['narrow', '#b5693a'], ['brows', '#b5693a']], false),
  B('English Bulldog', 'bulldog|bull dog', 'block', 'fold', '#ead9bf', '#c79f73', '#ab8357', [['jowls', '#fbf3e4'], ['wrinkles', '#c9ab84']], false),
  B('French Bulldog', 'frenchie|french|boston terrier|boston', 'block', 'bat', '#55535f', '#45434e', PINK, [['blaze', '#efe6ee'], ['jowls', '#efe6ee']], false),
  B('Pug', 'pug', 'block', 'fold', '#eed1a8', '#43363a', '#2e2428', [['jowls', '#5b4847'], ['wrinkles', '#c49f74']], false),
  B('Boxer', 'boxer|mastiff', 'block', 'fold', '#c2834a', '#6a4028', '#4f2d1a', [['goggles', '#4f3327'], ['blaze', WHITE], ['jowls', WHITE]], false),
  B('Pit Bull', 'pitbull|pit|bully|staffordshire|staffy', 'block', 'fold', '#8b93a3', '#6d7585', '#585f6e', [['blaze', WHITE], ['muzzle', WHITE]]),
  B('Rottweiler', 'rottie|rottweiler', 'block', 'fold', '#34333c', '#24232b', '#18171d', [['jowls', '#c97b35'], ['brows', '#c97b35']], false),
  B('Doberman', 'dobermann|doberman pinscher|pinscher', 'long', 'prick', '#34333c', '#24232b', '#b0683a', [['narrow', '#b0683a'], ['brows', '#b0683a']], false),
  B('Cane Corso', 'corso|great dane|dane', 'block', 'prick', '#4a4e59', '#3a3d47', '#6b4a4d', [['jowls', '#686d7a']], false, '#d9a03c'),
  B('Dalmatian', 'dalmatian', 'round', 'floppy', '#fbfaf8', '#3b3a45', '#2b2a34', [['spots', '#3b3a45']], true),
  B('Chihuahua', 'chi|chihuahua', 'small', 'bat', '#d99a55', '#c08240', PINK, [['muzzle', '#f3d5a8'], ['brows', '#f3d5a8']]),
  B('Jack Russell Terrier', 'jack russel|jack russell|jrt|rat terrier', 'long', 'fold', '#fbf6ec', '#c17a3d', '#a3622c', [['patch', '#c17a3d'], ['narrow', WHITE]]),
  B('Poodle', 'poodle|toy poodle', 'round', 'hair', '#e8d9c6', '#d3bfa6', '#bda588', [['curls', '#f3e8d9'], ['muzzle', '#f3e8d9']]),
  B('Goldendoodle', 'doodle|labradoodle|bernedoodle|cockapoo|cavapoo|aussiedoodle|maltipoo', 'round', 'hair', '#dda25c', '#c3853f', '#aa6f2e', [['curls', '#ebb978'], ['muzzle', '#f2cd98']]),
  B('Schnauzer', 'schnauzer|airedale|terrier', 'long', 'fold', '#7d828e', '#636874', '#4f535d', [['brows', '#eef0f3'], ['beard', '#eef0f3']], false),
  B('Yorkshire Terrier', 'yorkie|yorkshire|silky', 'small', 'hair', '#cf8b46', '#75675f', '#5e524b', [['muzzle', '#e5ae6d'], ['brows', '#e5ae6d']]),
  B('Shih Tzu', 'shih|lhasa|havanese|maltese|bichon', 'round', 'hair', '#fbf5ec', '#cfa477', '#b88b5e', [['patch', '#d9b083'], ['beard', WHITE]]),
  B('Cavalier King Charles Spaniel', 'cavalier|king charles', 'round', 'hair', '#a9552c', '#8a4120', '#713216', [['blaze', WHITE], ['muzzle', WHITE]]),
  B('Cocker Spaniel', 'cocker|spaniel|setter', 'round', 'hair', '#c98343', '#a9652c', '#8f5221', [['muzzle', '#e0a566']]),
  B('Bernese Mountain Dog', 'bernese|berner|saint bernard|st bernard|st. bernard|newfoundland', 'round', 'floppy', '#34333c', '#26252e', '#191820', [['blaze', WHITE], ['muzzle', WHITE], ['brows', '#c97b35']]),
  B('Pointer', 'pointer|vizsla|weimaraner|ridgeback', 'long', 'floppy', '#b7683a', '#97502a', '#7c3f1f', [['narrow', '#cd8353']], false, '#d9a03c'),
  B('Greyhound', 'greyhound|whippet|italian greyhound', 'long', 'fold', '#6b707d', '#565b67', '#454953', [['narrow', '#858a97']], false)
];
const MUTT = ear => B('Good dog', '', 'round', ear, '#c98a4b', '#ad7036', '#925b29', [['muzzle', '#efcf9f'], ['brows', '#efcf9f']]);

const words = s => ' ' + String(s).toLowerCase().replace(/[^a-z.]+/g, ' ').trim() + ' ';
/** The portrait that fits a typed breed. The longest matching name wins, so "French Bulldog" isn't a Bulldog. */
export function kindOf(typed) {
  const t = words(typed);
  let best = null, length = 0;
  if (t.trim()) for (const b of BREEDS) for (const w of [b.name.toLowerCase(), ...b.also.split('|')]) if (w.length > length && t.includes(` ${w} `)) { best = b; length = w.length; }
  return best;
}

const mix = (hex, to, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + parseInt(to.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

/** SVG for a dog. `coat` recolors the breed; without one it wears its natural colors. */
export function portrait(dog) {
  let b = kindOf(dog.kind) ?? MUTT('floppy');
  if (dog.coat) b = { ...b, coat: dog.coat, ear: mix(dog.coat, '#2a1420', .2), inner: b.inner === PINK ? PINK : mix(dog.coat, '#2a1420', .36), marks: b.marks.map(([k, c]) => [k, ['muzzle', 'narrow', 'jowls', 'curls', 'brows', 'beard'].includes(k) && c !== WHITE && c !== CREAM ? mix(dog.coat, '#ffffff', .32) : c]) };
  const head = HEADS[b.head], [ear, inside, front] = EARS[b.ears], y = { long: 5, small: 1, fox: 3 }[b.head] ?? 0;
  const ears = both(half(ear, b.ear) + half(inside, b.inner));
  const eye = both(`<path d="M32.5 47Q38 39.5 45 46Q39 52.5 32.5 47Z" fill="#fff"/><circle cx="39.3" cy="46" r="3.9" fill="${b.iris}"/><circle cx="39.3" cy="46" r="2.7" fill="#1d1519"/><path d="M31.5 47Q38 38.5 45.5 45.5" fill="none" stroke="#1d1519" stroke-width="1.5" stroke-linecap="round"/>`) + '<circle cx="40.6" cy="44.6" r="1.1" fill="#fff"/><circle cx="62" cy="44.6" r="1.1" fill="#fff"/>';
  const mouth = b.open ? `<path d="M34 67Q43 72 50 67Q57 72 66 67Q62 82 50 82.5Q38 82 34 67Z" fill="#3a1f27"/><path d="M42.5 75.5Q46 71.5 50 73.5Q54 71.5 57.5 75.5Q58 87 50 87.5Q42 87 42.5 75.5Z" fill="#f27f7b"/><path d="M50 74V82" stroke="#cf5a5c" stroke-width="1.2" stroke-linecap="round"/>`
    : '<path d="M50 66V71Q43 76 37 72M50 71Q57 76 63 72" fill="none" stroke="#3a1f27" stroke-width="1.9" stroke-linecap="round"/>';
  return `<svg class="vd-face" viewBox="0 0 100 100" aria-hidden="true">${front ? '' : ears}${both(half(head, b.coat, ` stroke="${b.coat}" stroke-width=".6"`))}${b.marks.map(([k, c]) => MARKS[k](c)).join('')}${shade(head)}${front ? ears : ''}${shade(ear, .12)}
    ${both('<path d="M45.5 50Q45 58 40 62Q44 55 43.5 50Z" fill="#2a1420" opacity=".13"/>')}${eye}<g transform="translate(0 ${y})">${mouth}<path d="M41.5 58.5Q50 53 58.5 58.5Q59 64 50 67Q41 64 41.5 58.5Z" fill="#2b2026"/><path d="M45 58.2Q50 55.8 55 58.2Q50 59.8 45 58.2Z" fill="#fff" opacity=".28"/></g></svg>`;
}
