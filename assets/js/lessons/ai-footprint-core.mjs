// The maths behind the "What Does AI Cost the Planet?" calculator. No DOM here, so tests can run it.
// Every range is low to high from published studies; `middle` is their geometric midpoint, not an average.

export const TASKS = {
  text: { label: 'Text question', one: 'text question', many: 'text questions', low: 0.032, high: 1.86,
    why: 'Low: a small open model. High: a very large one. Google measured 0.24 Wh for a middle-of-the-pack Gemini prompt.', source: 'MIT Technology Review, 2025; Google, 2025' },
  report: { label: 'Long report', one: 'long report', many: 'long reports', low: 2.5, high: 40,
    why: 'Low: about 10,000 tokens (a long chapter). High: about 100,000 tokens (a whole book). These are estimates, not measurements.', source: 'Epoch AI, 2025' },
  image: { label: 'AI image', one: 'image', many: 'images', low: 0.086, high: 11.49,
    why: 'Low: a fast model built for few steps. High: the hungriest model in a 2023 test. Bigger pictures usually take more energy.', source: 'Bertazzini et al., 2025; Luccioni et al., 2023' },
  video: { label: '5-second video', one: '5-second video', many: '5-second videos', low: 30.3, high: 944,
    why: 'Low: a grainy 2024 model. High: its sharper, smoother replacement. Only one model family was tested.', source: 'MIT Technology Review, 2025' },
};

// Grams of CO2-equivalent per kWh, 2025, life-cycle (Ember, via Our World in Data).
export const GRIDS = {
  world: { label: 'World average', g: 458 },
  norway: { label: 'Norway', g: 28 },
  france: { label: 'France', g: 41 },
  uk: { label: 'United Kingdom', g: 217 },
  usa: { label: 'United States', g: 384 },
  china: { label: 'China', g: 525 },
  poland: { label: 'Poland', g: 589 },
  india: { label: 'India', g: 670 },
};

// Litres evaporated on site per kWh, and how the choice changes electricity use.
export const COOLING = {
  evaporative: { label: 'Evaporating water', litres: 1.15, energy: 1 },
  mixed: { label: 'Typical US mix', litres: 0.36, energy: 1 },
  dry: { label: 'Dry (fans and chillers)', litres: 0, energy: 1.15 },
};

export const PLANT_WATER = 4.52; // litres per kWh used at US power plants, national average, 2023

const range = (low, high) => ({ low, high, middle: Math.sqrt(low * high) });
const scale = (r, k) => ({ low: r.low * k, high: r.high * k, middle: r.middle * k });

export function footprint({ task = 'text', perDay = 1, people = 1, days = 1, grid = 'world', cooling = 'mixed', plantWater = false, ownWh = null } = {}) {
  const t = TASKS[task], c = COOLING[cooling];
  const uses = perDay * people * days;
  const each = ownWh > 0 ? range(ownWh, ownWh) : range(t.low, t.high);
  const energy = scale(each, uses * c.energy);                    // Wh
  const water = scale(energy, c.litres + (plantWater ? PLANT_WATER : 0)); // Wh x L/kWh = mL
  const carbon = scale(energy, GRIDS[grid].g / 1000);             // g CO2e
  return { uses, energy, water, carbon };
}

// Everyday things to measure against. `value` is in Wh, mL or g.
export const RULERS = {
  energy: { from: -2, to: 14, marks: [
    { value: 22, label: 'phone charge', one: 'phone charge', many: 'phone charges' },
    { value: 29600, label: 'home, 1 day', one: 'day of electricity for a US home', many: 'days of electricity for a US home' },
    { value: 10791000, label: 'home, 1 year', one: 'year of electricity for a US home', many: 'years of electricity for a US home', minor: true },
    { value: 10791e6, label: '1,000 homes, 1 year', one: 'year of electricity for 1,000 US homes', many: 'years of electricity for 1,000 US homes' }] },
  water: { from: -2, to: 14, marks: [
    { value: 0.05, label: 'one drop', one: 'drop', many: 'drops', minor: true },
    { value: 5, label: 'teaspoon', one: 'teaspoon', many: 'teaspoons' },
    { value: 59800, label: 'one shower', one: 'average US shower', many: 'average US showers' },
    { value: 2.5e9, label: 'Olympic pool', one: 'Olympic pool', many: 'Olympic pools' }] },
  carbon: { from: -3, to: 14, marks: [
    { value: 2.5, label: 'drive 10 m', one: 'ten-meter car trip', many: 'ten-meter car trips', minor: true },
    { value: 400, label: 'drive 1 mile', one: 'mile of driving', many: 'miles of driving' },
    { value: 4.6e6, label: 'one car, 1 year', one: 'year of driving one US car', many: 'years of driving one US car' },
    { value: 4.6e9, label: '1,000 cars, 1 year', one: 'year of driving 1,000 US cars', many: 'years of driving 1,000 US cars' }] },
};

// Position of a value on a log ruler, 0 to 100.
export function place(ruler, value) {
  if (!(value > 0)) return 0;
  return Math.max(0, Math.min(100, (Math.log10(value) - ruler.from) / (ruler.to - ruler.from) * 100));
}

export function number(n) {
  if (n === 0) return '0';
  if (n >= 1e9) return `${number(n / 1e9)} billion`;
  if (n >= 1e6) return `${number(n / 1e6)} million`;
  const digits = n >= 100 ? -Math.floor(Math.log10(n)) + 1 : Math.max(0, 1 - Math.floor(Math.log10(n)));
  const rounded = Number(n.toPrecision(2));
  return rounded.toLocaleString('en-US', { maximumFractionDigits: Math.max(0, digits) });
}

const UNITS = {
  energy: [[1e9, 'GWh'], [1e6, 'MWh'], [1e3, 'kWh'], [0, 'Wh']],
  water: [[1e9, 'million liters'], [1e3, 'liters'], [0, 'mL']],
  carbon: [[1e6, 'tonnes'], [1e3, 'kg'], [0, 'g']],
};
export function amount(kind, value) {
  const [size, unit] = UNITS[kind].find(([s]) => value >= s);
  return `${number(value / (size || 1))} ${unit}`;
}

// The largest everyday thing that fits into the middle value at least once.
export function compare(kind, r) {
  if (!(r.high > 0)) return null;
  const marks = RULERS[kind].marks;
  const mark = [...marks].reverse().find(m => r.middle >= m.value) || marks[0];
  return { mark, low: r.low / mark.value, middle: r.middle / mark.value, high: r.high / mark.value };
}

// "about 1 mile of driving (range 0.13 to 7.7)"
export function comparison(kind, r) {
  const c = compare(kind, r);
  if (!c) return '';
  const n = number(c.middle);
  const text = `About ${n} ${n === '1' ? c.mark.one : c.mark.many}`;
  return r.low === r.high ? `${text}.` : `${text} at the midpoint, with a range of ${number(c.low)} to ${number(c.high)}.`;
}
