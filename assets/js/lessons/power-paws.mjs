/* Power Paws Mobile Dog Gym, as a profile for the visit desk (visit-desk.mjs).
   Plan names, run counts and starting prices are the ones published on powerpawsmobile.com (December 2026). */
import { BREEDS, kindOf, portrait } from './power-paws-dogs.mjs';
import { dollars } from './visit-desk-core.mjs';

const PAW = '<path d="M12 11.6c-3 0-5.6 2.7-5.6 5.4 0 1.8 1.3 2.8 2.9 2.8 1 0 1.8-.5 2.7-.5s1.7.5 2.7.5c1.6 0 2.9-1 2.9-2.8 0-2.7-2.6-5.4-5.6-5.4Z"/><ellipse cx="5" cy="10.4" rx="2" ry="2.7" transform="rotate(-24 5 10.4)"/><ellipse cx="9.3" cy="6.4" rx="2" ry="2.9" transform="rotate(-6 9.3 6.4)"/><ellipse cx="14.7" cy="6.4" rx="2" ry="2.9" transform="rotate(6 14.7 6.4)"/><ellipse cx="19" cy="10.4" rx="2" ry="2.7" transform="rotate(24 19 10.4)"/>';
const first = c => c.owner.split(' ')[0] || 'there';
const dog = (name, kind, owner, area, plan, gap, bought, left, time, proofs, more) => ({ name, kind, owner, area, plan, gap, bought, left, time, proofs, ...more });

export default {
  id: 'power-paws', key: 'visitdesk:power-paws:v1', format: 'power-paws-workspace', name: 'Power Paws', tagline: 'Mobile Dog Gym', folder: 'power-paws', state: 'FL', goal: 300000, minutes: 20,
  words: {
    client: 'dog', clients: 'dogs', Client: 'Dog', Clients: 'Dogs', visit: 'run', visits: 'runs', Visit: 'Run', Visits: 'Runs', Kind: 'Breed', kind: 'breed', Owner: 'Owner', Effort: 'Pace', group: 'The pack', join: 'the pack',
    noKind: 'Good dog', praise: 'Good dogs!', parked: 'Park the van and give everyone a treat.', caughtUp: 'All caught up. Tails are wagging.', empty: 'Your pack starts here. Add your first dog.', firstOne: 'The first one is always fun.',
    name: 'Dog’s name', namePlace: '', color: 'Coat', colorAuto: 'Like the breed', minutes: 'Minutes on the slatmill', how: 'How did it go?', note: 'A line for the owner', notePlace: 'Big smile the whole way.', recap: 'recap', finished: n => `Good run, ${n}! The recap is ready to text.`,
    tight: 'That is tight for one van.', notes: 'Good to know', full: 'Bowl’s full! ', paid: 'is in the bowl.', last: 'Last run'
  },
  proof: { chip: 'Vaccines good', Title: 'Vaccines', filter: 'Needs vaccines', add: 'Add vaccine proof', update: 'Update vaccines', legend: 'Vaccines are good until', hint: 'Copy the dates from the vet record. Leave one empty until you have seen proof.',
    rule: c => `All three have to be current on the day of the run, or ${c.name} stays off the van.` },
  proofs: [['rabies', 'Rabies', /rabies/], ['bordetella', 'Bordetella', /bordetella|kennel/], ['dhpp', 'DHPP', /dhpp|dapp|distemper/]],
  plans: [
    { id: 'intro', name: 'Two intro runs', short: 'Intro', runs: 2, price: 8000 },
    { id: 'single', name: 'Single session', short: 'Single', runs: 1, price: 5500 },
    { id: 'm4', name: '4 runs a month', short: '4 runs', runs: 4, price: 20000 },
    { id: 'm8', name: '8 runs a month', short: '8 runs', runs: 8, price: 38000 },
    { id: 'm12', name: '12 runs a month', short: '12 runs', runs: 12, price: 54000 }
  ],
  starter: 'intro', usual: 'm8',
  costs: [['gas', '⛽', 'Gas'], ['van', '🚐', 'Van'], ['insurance', '🛡️', 'Insurance'], ['supplies', '🧽', 'Supplies'], ['equipment', '🔧', 'Slatmill & gear'], ['marketing', '📣', 'Marketing'],
    ['phone', '📱', 'Phone & apps'], ['pay', '🤝', 'Coach pay'], ['other', '🧾', 'Other']].map(([id, icon, name]) => ({ id, icon, name })),
  efforts: ['Easy trot', 'Steady run', 'Full send'],
  areas: ['West Palm Beach', 'Boca Raton', 'Delray Beach', 'Boynton Beach', 'Lake Worth', 'Wellington', 'Greenacres', 'Palm Beach Gardens', 'Jupiter', 'Royal Palm Beach'],
  colors: [['#c98a4b', 'Tan'], ['#3b3f4a', 'Black'], ['#e8c48a', 'Gold'], ['#8a4b2c', 'Brown'], ['#a7adb8', 'Gray'], ['#f3e9d6', 'Cream']],
  /** Texts to send. `by` is the business name from Set up. */
  messages: {
    way: (c, by) => `Hi ${first(c)}! ${by} is on the way for ${c.name}. See you in the driveway soon. 🐾`,
    recap: (c, by, run, left) => `${c.name} did great today! ` +
      [run.minutes && `${run.minutes} minutes on the slatmill`, run.effort && `pace: ${run.effort.toLowerCase()}`].filter(Boolean).join(', ').replace(/^./, x => x.toUpperCase()) +
      (run.minutes || run.effort ? '. ' : '') + (run.note ? run.note.replace(/([^.!?])$/, '$1.') + ' ' : '') +
      (left > 0 ? `${left} ${left === 1 ? 'run' : 'runs'} left on the plan. ` : left === 0 ? 'That was the last run on the plan. Want me to set up the next one? ' : '') + `– ${by} 🐾`,
    proof: (c, by, names) => `Hi ${first(c)}! Before ${c.name}'s next run I need current proof of ${names}. A photo of the vet record works. Thank you! – ${by}`,
    renew: (c, by) => `Hi ${first(c)}! ${c.name}'s plan is just about used up. Want me to set up the next one and hold your usual time? – ${by}`,
    owed: (c, by, cents) => `Hi ${first(c)}! A quick reminder that ${dollars(cents)} is open for ${c.name}'s runs. Thank you! – ${by}`
  },
  art: {
    kinds: BREEDS, kindOf, portrait, mark: PAW, van: ['#ffd23f', '#c92f1e', '#8f1c10'],
    /** The month's goal as a food bowl. share runs from 0 to 1. */
    gauge: share => `<svg class="vd-gauge" viewBox="0 0 220 140" aria-hidden="true"><defs><clipPath id="vdBowl"><path d="M26 32h168l-17 74H43Z"/></clipPath><pattern id="vdKibble" width="22" height="15" patternUnits="userSpaceOnUse"><rect width="22" height="15" fill="#a35c26"/><ellipse cx="7" cy="5" rx="6" ry="3.6" fill="#d28a45"/><ellipse cx="6" cy="4" rx="3" ry="1.2" fill="#eab57c"/><ellipse cx="18" cy="12" rx="6" ry="3.6" fill="#bb7234"/></pattern></defs>
      <ellipse cx="110" cy="131" rx="92" ry="7" fill="#5c2d00" opacity=".2"/><path d="M26 32h168l-17 74H43Z" fill="#fff"/><g clip-path="url(#vdBowl)"><rect y="${106 - 72 * share}" width="220" height="90" fill="url(#vdKibble)"/><path d="M110 30h90v80h-90Z" fill="#2a1420" opacity=".1"/></g>
      <rect x="14" y="24" width="192" height="11" rx="5.5" fill="#e8ebef"/><path d="M110 24h90.5a5.5 5.5 0 0 1 0 11H110Z" fill="#c3c8d0"/><path d="M42 104h136l14 26H28Z" fill="#c92f1e"/><path d="M110 104h68l14 26h-82Z" fill="#8f1c10" opacity=".5"/><g transform="translate(95 103) scale(1.2)" fill="#fff">${PAW}</g></svg>`.replace(/(\.\d)00/g, '$1')
  },
  sample: {
    cast: [
      dog('Biscuit', 'Golden Retriever', 'Dana Whitlock', 'Jupiter', 'm8', 4, 4, 5, '08:30', [210, 95, 210], { done: true, notes: 'Loves the slatmill. Peanut butter after.' }),
      dog('Rocket', 'Siberian Husky', 'Luis Ferrer', 'Palm Beach Gardens', 'm12', 2, 5, 7, '09:30', [160, 160, 40], { done: true }),
      dog('Mochi', 'Shiba Inu', 'Priya Raman', 'West Palm Beach', 'm4', 7, 4, 1, '10:45', [300, 18, 300]),
      dog('Tank', 'English Bulldog', 'Marcus Bell', 'Lake Worth', 'm4', 7, 3, 3, '12:30', [120, -6, 120], { notes: 'Short sessions. Watch his breathing.' }),
      dog('Olive', 'Labrador Retriever', 'Jo Castellano', 'Boynton Beach', 'm8', 4, 3, 6, '14:00', [80, 200, 80], { unpaid: true }),
      dog('Pepper', 'Black Lab', 'Jo Castellano', 'Boynton Beach', 'm8', 4, 3, 6, '14:30', [80, 200, 80]),
      dog('Ziggy', 'German Shepherd', 'Avery Stone', 'Wellington', 'm12', 3, 3, 9, '', [250, 130, 250]),
      dog('Waffles', 'Beagle mix', 'Sam Okafor', 'Delray Beach', 'intro', 5, 1, 2, '', [340, 340, 340], { unpaid: true })
    ],
    lines: ['Found a great rhythm after two minutes.', 'Big smile the whole way.', 'Took a water break, then finished strong.', 'A little shy at first, then all business.', ''],
    minutes: (k, i) => 15 + (k * 7 + i * 3) % 16,
    // day of the month, category, cents, note, and optionally the one month (0 = this one) it falls in
    costs: [['01', 'van', 48500, 'Van payment'], ['01', 'insurance', 18900, 'Business insurance'], ['03', 'phone', 6500, 'Phone plan'], ['11', 'supplies', 4500, 'Towels and cleaner'],
      ['05', 'gas', 5200, 'Fill-up'], ['12', 'gas', 5200, 'Fill-up'], ['19', 'gas', 5200, 'Fill-up'], ['26', 'gas', 5200, 'Fill-up'], ['15', 'equipment', 31000, 'Slatmill belt service', -2], ['09', 'marketing', 12000, 'Flyers for the dog park', -1]]
  }
};
