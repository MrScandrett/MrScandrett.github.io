/* calendar.mjs: garden time (pure). A garden year is 96 days: 24 solar terms (sekki) of 4 days, beginning with Risshun,
 * the first day of spring in the old calendar. Real sekki last about 15 days; the order and names are the real ones. */
export const TERM_DAYS = 4, SEASON_DAYS = 24, YEAR_DAYS = 96;
export const SEASONS = [{ id: 'spring', en: 'Spring', jp: '春' }, { id: 'summer', en: 'Summer', jp: '夏' }, { id: 'autumn', en: 'Autumn', jp: '秋' }, { id: 'winter', en: 'Winter', jp: '冬' }];
export const TERMS = [
  ['立春', 'Risshun', 'Spring begins'], ['雨水', 'Usui', 'Snow turns to rain'], ['啓蟄', 'Keichitsu', 'Insects wake'], ['春分', 'Shunbun', 'Spring equinox'], ['清明', 'Seimei', 'Clear and bright'], ['穀雨', 'Kokuu', 'Rain for the grain'],
  ['立夏', 'Rikka', 'Summer begins'], ['小満', 'Shōman', 'Everything fills out'], ['芒種', 'Bōshu', 'Rice planting, early rains'], ['夏至', 'Geshi', 'Summer solstice'], ['小暑', 'Shōsho', 'Small heat'], ['大暑', 'Taisho', 'Great heat'],
  ['立秋', 'Risshū', 'Autumn begins'], ['処暑', 'Shosho', 'The heat fades'], ['白露', 'Hakuro', 'White dew'], ['秋分', 'Shūbun', 'Autumn equinox'], ['寒露', 'Kanro', 'Cold dew'], ['霜降', 'Sōkō', 'First frost'],
  ['立冬', 'Rittō', 'Winter begins'], ['小雪', 'Shōsetsu', 'Light snow'], ['大雪', 'Taisetsu', 'Heavy snow'], ['冬至', 'Tōji', 'Winter solstice'], ['小寒', 'Shōkan', 'Small cold'], ['大寒', 'Daikan', 'Great cold'],
].map(([jp, romaji, en]) => ({ jp, romaji, en }));

const wrap = (v, n) => ((v % n) + n) % n;
export const yearPart = (day) => wrap(day, YEAR_DAYS) / YEAR_DAYS;                     // 0 is the first day of spring
export const termOf = (day) => Math.floor(wrap(day, YEAR_DAYS) / TERM_DAYS);
export const seasonOf = (day) => SEASONS[Math.floor(wrap(day, YEAR_DAYS) / SEASON_DAYS)];
/* 0 in the depth of winter to 1 at the height of summer. The peak is late in summer's terms, as in Japan. */
export const warmth = (day) => 0.5 - 0.5 * Math.cos((yearPart(day) - 0.94) * Math.PI * 2);
const bump = (x, a, b, c, d) => (x <= a || x >= d ? 0 : x < b ? (x - a) / (b - a) : x > c ? (d - x) / (d - c) : 1);
/* How the season shows, each 0 to 1. `part` is yearPart(). */
export const signs = (day) => {
  const p = yearPart(day);
  return { blossom: bump(p, 0.09, 0.14, 0.2, 0.26), leaf: bump(p, 0.13, 0.24, 0.68, 0.79), turn: bump(p, 0.54, 0.66, 0.9, 1.01), snow: Math.max(bump(p, 0.78, 0.86, 0.97, 1.0001), p < 0.03 ? 1 - p / 0.03 : 0) * 0.999 };
};
const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
/* Rain falls on whole days. Bōshu and Geshi are the plum rains, when it rains every other day. */
export const rains = (day) => { const t = termOf(day); return hash(Math.floor(day)) < (t === 8 || t === 9 ? 0.5 : t >= 19 && t <= 23 ? 0.04 : 0.12); };
export const ageWords = (days) => { const y = Math.floor(days / YEAR_DAYS), d = Math.floor(days - y * YEAR_DAYS); return `${y ? `${y} year${y > 1 ? 's' : ''}, ` : ''}${d} day${d === 1 ? '' : 's'}`; };
