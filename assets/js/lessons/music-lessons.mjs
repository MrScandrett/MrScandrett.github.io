/* Traveling music lessons, as a profile for the visit desk (visit-desk.mjs).
   The prices, students and parents are made up: a teacher sets their own under Set up. */
import { INSTRUMENTS, kindOf, portrait } from './music-lessons-instruments.mjs';
import { dollars } from './visit-desk-core.mjs';

const NOTE = '<path d="M8.4 5.2 20 2.8v12.7a3.3 2.7 0 1 1-2.3-2.5V7.2l-7 1.5v9a3.3 2.7 0 1 1-2.3-2.5Z"/>';
const first = c => c.owner.split(' ')[0] || 'there';
const student = (name, kind, owner, area, plan, gap, bought, left, time, more) => ({ name, kind, owner, area, plan, gap, bought, left, time, ...more });

export default {
  id: 'music-lessons', key: 'visitdesk:music-lessons:v1', format: 'music-lessons-workspace', name: 'Traveling Music Lessons', tagline: 'Lessons that come to you', folder: 'music-lessons', state: '', goal: 300000, minutes: 45,
  words: {
    client: 'student', clients: 'students', Client: 'Student', Clients: 'Students', visit: 'lesson', visits: 'lessons', Visit: 'Lesson', Visits: 'Lessons', Kind: 'Instrument', kind: 'instrument', Owner: 'Parent or payer', Effort: 'Practice', group: 'The studio', join: 'the studio',
    noKind: 'Music student', praise: 'Bravo!', parked: 'Case closed. Take a bow.', caughtUp: 'All caught up. Sounding good.', empty: 'Your studio starts here. Add your first student.', firstOne: 'The first one is always exciting.',
    name: 'Student’s name', namePlace: '', color: 'Color', colorAuto: 'Like the real one', minutes: 'Minutes of lesson', how: 'How was practice this week?', note: 'What to practice next', notePlace: 'Measures 9 to 16, hands apart, slowly.', recap: 'practice note', finished: n => `Nice lesson, ${n}! The practice note is ready to text.`,
    tight: 'That is tight for the drive between homes.', notes: 'Working on, and good to know', full: 'In the red! ', paid: 'is in the case.', last: 'Last time'
  },
  proofs: [],
  plans: [
    { id: 'trial', name: 'Trial lesson', short: 'Trial', runs: 1, price: 3000 },
    { id: 'single', name: 'Single lesson', short: 'Single', runs: 1, price: 6000 },
    { id: 'p4', name: '4 lessons', short: '4 lessons', runs: 4, price: 22000 },
    { id: 'p8', name: '8 lessons', short: '8 lessons', runs: 8, price: 42000 },
    { id: 'p12', name: '12 lessons', short: '12 lessons', runs: 12, price: 60000 }
  ],
  starter: 'trial', usual: 'p4', single: 'single',
  costs: [['gas', '⛽', 'Gas'], ['car', '🚗', 'Car'], ['books', '📖', 'Books & music'], ['gear', '🎸', 'Strings & gear'], ['repair', '🔧', 'Repairs & tuning'], ['insurance', '🛡️', 'Insurance'],
    ['recital', '🎭', 'Recitals'], ['marketing', '📣', 'Marketing'], ['phone', '📱', 'Phone & apps'], ['other', '🧾', 'Other']].map(([id, icon, name]) => ({ id, icon, name })),
  efforts: ['Getting started', 'Coming along', 'Ready to perform'],
  areas: [],
  colors: [['#b3532a', 'Cherry'], ['#2f3340', 'Black'], ['#e0ab5a', 'Honey'], ['#2f74b5', 'Blue'], ['#b8bdc9', 'Silver'], ['#f1e8da', 'Ivory']],
  messages: {
    way: (c, by) => `Hi ${first(c)}! ${by} here, on the way for ${c.name}'s lesson. See you soon. 🎵`,
    recap: (c, by, run, left) => `${c.name} had a good lesson today. ` + (run.effort ? `Practice this week: ${run.effort.toLowerCase()}. ` : '') + (run.note ? `For next time: ${run.note.replace(/([^.!?])$/, '$1.')} ` : '') +
      (left > 0 ? `${left} ${left === 1 ? 'lesson' : 'lessons'} left on the plan. ` : left === 0 ? 'That was the last lesson on the plan. Want me to set up the next one? ' : '') + `– ${by} 🎵`,
    renew: (c, by) => `Hi ${first(c)}! ${c.name}'s lesson plan is just about used up. Want me to set up the next one and hold your usual time? – ${by}`,
    owed: (c, by, cents) => `Hi ${first(c)}! A quick reminder that ${dollars(cents)} is open for ${c.name}'s lessons. Thank you! – ${by}`
  },
  art: {
    kinds: INSTRUMENTS, kindOf, portrait, mark: NOTE, van: ['#f7c873', '#0f6673', '#083f49'],
    /** The month's goal as a level meter. share runs from 0 to 1. */
    gauge: share => {
      const at = a => [110 + 82 * Math.cos(a), 112 + 82 * Math.sin(a)].map(n => n.toFixed(1)).join(' '), from = -Math.PI * .86, to = -Math.PI * .14, red = from + (to - from) * .8;
      return `<svg class="vd-gauge" viewBox="0 0 220 140" aria-hidden="true"><ellipse cx="110" cy="134" rx="100" ry="5" fill="#04252c" opacity=".25"/><rect x="8" y="6" width="204" height="126" rx="16" fill="#0f6673"/><path d="M110 6h86a16 16 0 0 1 16 16v94a16 16 0 0 1-16 16h-86Z" fill="#04252c" opacity=".22"/><rect x="18" y="16" width="184" height="96" rx="8" fill="#fff3d6"/><path d="M110 16h84a8 8 0 0 1 8 8v80a8 8 0 0 1-8 8h-84Z" fill="#7a4a10" opacity=".07"/>
      <path d="M${at(from)}A82 82 0 0 1 ${at(red)}" fill="none" stroke="#2b3440" stroke-width="6"/><path d="M${at(red)}A82 82 0 0 1 ${at(to)}" fill="none" stroke="#cf3d22" stroke-width="10"/>
      <g transform="rotate(${(-64.8 + 129.6 * share).toFixed(1)} 110 112)"><path d="M108.5 112 110 38l1.5 74Z" fill="#1c222b" stroke="#1c222b" stroke-width="1.5"/></g><path d="M82 112a28 20 0 0 1 56 0Z" fill="#083f49"/><path d="M110 92a28 20 0 0 1 28 20h-28Z" fill="#04252c" opacity=".4"/><circle cx="110" cy="122" r="4" fill="#f7c873"/></svg>`;
    }
  },
  sample: {
    cast: [
      student('Nora', 'Piano', 'Helen Brandt', 'Maple Falls', 'p8', 7, 2, 5, '14:00', { done: true, notes: 'Minuet in G. Recital piece by spring.' }),
      student('Theo', 'Violin', 'Ravi Menon', 'Maple Falls', 'p4', 7, 3, 1, '15:00', { done: true }),
      student('Ruby', 'Acoustic Guitar', 'Carla Ortiz', 'Cedar Point', 'p4', 7, 3, 3, '16:00', { notes: 'Changing G to C without stopping.' }),
      student('Eli', 'Drums', 'Tom Whitaker', 'Cedar Point', 'p8', 7, 2, 7, '17:00', { unpaid: true, notes: 'Practice pad only after 7.' }),
      student('June', 'Ukulele', 'Mei Lin', 'Oak Harbor', 'p4', 7, 2, 2, '18:15'),
      student('Kai', 'Saxophone', 'Mei Lin', 'Oak Harbor', 'p4', 7, 2, 2, '18:50'),
      student('Sofia', 'Voice', 'Sofia Reyes', 'Birch Hollow', 'p12', 7, 1, 6, '', { notes: 'Adult student. Warm up low and slow.' }),
      student('Max', 'Trumpet', 'Dan Kowalski', 'Birch Hollow', 'trial', 7, 1, 1, '', { unpaid: true })
    ],
    lines: ['First line hands apart, then together, slowly.', 'Count out loud in measures 9 to 16.', 'Five minutes of scales before the song.', 'Play it for someone at home.', ''],
    minutes: (k, i) => i % 3 ? 45 : 30,
    costs: [['01', 'insurance', 4200, 'Liability insurance'], ['03', 'phone', 5500, 'Phone plan'], ['04', 'gas', 3600, 'Fill-up'], ['14', 'gas', 3600, 'Fill-up'], ['24', 'gas', 3600, 'Fill-up'], ['08', 'books', 6400, 'Method books'],
      ['16', 'gear', 3850, 'Strings, reeds and picks'], ['20', 'recital', 15000, 'Recital hall deposit', -1], ['10', 'repair', 9500, 'Violin bow rehair', -2]]
  }
};
