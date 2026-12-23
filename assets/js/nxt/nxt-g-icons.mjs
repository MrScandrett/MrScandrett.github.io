// NXT-G 2.0 inspired block metadata and inline SVG icons for the Sequence Beam editor.

export const BLOCK_META = {
  forward: {
    label: 'Move ↑',
    panelTitle: 'Move',
    category: 'action',
    tone: 'green',
    port: 'B C',
    unit: '°',
    min: 1,
    max: 720,
    presets: [90, 180, 193, 360, 720],
  },
  backward: {
    label: 'Move ↓',
    panelTitle: 'Move',
    category: 'action',
    tone: 'green',
    port: 'B C',
    unit: '°',
    min: 1,
    max: 720,
    presets: [90, 180, 193, 360, 720],
  },
  left: {
    label: 'Turn ↶',
    panelTitle: 'Move',
    category: 'action',
    tone: 'green',
    port: 'B C',
    unit: '°',
    min: 1,
    max: 720,
    presets: [96, 180, 193, 360, 720],
  },
  right: {
    label: 'Turn ↷',
    panelTitle: 'Move',
    category: 'action',
    tone: 'green',
    port: 'B C',
    unit: '°',
    min: 1,
    max: 720,
    presets: [96, 180, 193, 360, 720],
  },
  motorA: {
    label: 'Motor A',
    panelTitle: 'Motor A',
    category: 'action',
    tone: 'green',
    port: 'A',
    unit: '°',
    min: 1,
    max: 720,
    presets: [45, 90, 180, 360],
  },
  tone: {
    label: 'Sound',
    panelTitle: 'Sound',
    category: 'sound',
    tone: 'teal',
    port: '♫',
    unit: 'Hz',
    min: 200,
    max: 2000,
    presets: [
      [262, 'C4'],
      [330, 'E4'],
      [392, 'G4'],
      [440, 'A4'],
      [523, 'C5'],
      [659, 'E5'],
    ],
  },
  wait: {
    label: 'Wait',
    panelTitle: 'Wait · Time',
    category: 'flow',
    tone: 'orange',
    port: '◷',
    unit: 's',
    min: 1,
    max: 10,
    presets: [1, 2, 3, 5, 10],
  },
  touch: {
    label: 'Touch',
    panelTitle: 'Wait · Touch',
    category: 'flow',
    tone: 'orange',
    port: '1',
    unit: 's',
    min: 1,
    max: 10,
    presets: [1, 2, 3, 5, 10],
  },
};

function dualGearBase() {
  return `
    <g fill="#f7fafc" stroke="#1d2b22" stroke-width="1.35" stroke-linejoin="round">
      <circle cx="15" cy="18" r="8.2" fill="#e8eff5"/>
      <path d="M15 7.5v2.4M15 26.1v2.4M4.5 18h2.4M23.1 18h2.4M7.6 10.6l1.7 1.7M20.7 23.7l1.7 1.7M22.4 10.6l-1.7 1.7M9.3 23.7l-1.7 1.7" stroke-width="2.1" stroke-linecap="round"/>
      <circle cx="15" cy="18" r="3" fill="#2d7a2d"/>
      <circle cx="29.5" cy="24.5" r="6.2" fill="#dbe5ee"/>
      <path d="M29.5 16.5v2M29.5 30.5v2M21.5 24.5h2M35.5 24.5h2M23.9 18.9l1.4 1.4M33.7 28.7l1.4 1.4M35.1 18.9l-1.4 1.4M25.3 28.7l-1.4 1.4" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="29.5" cy="24.5" r="2.2" fill="#2d7a2d"/>
    </g>
  `;
}

export function blockIconSvg(type) {
  switch (type) {
    case 'forward':
      return `<svg viewBox="0 0 42 36" width="38" height="32" aria-hidden="true">${dualGearBase()}<path d="M31 4l6.5 7.5h-4V19h-5v-7.5h-4z" fill="#ff8f2b" stroke="#221204" stroke-width="1.3" stroke-linejoin="round"/></svg>`;
    case 'backward':
      return `<svg viewBox="0 0 42 36" width="38" height="32" aria-hidden="true">${dualGearBase()}<path d="M31 20l6.5-7.5h-4V5h-5v7.5h-4z" fill="#ff8f2b" stroke="#221204" stroke-width="1.3" stroke-linejoin="round"/></svg>`;
    case 'left':
      return `<svg viewBox="0 0 42 36" width="38" height="32" aria-hidden="true">${dualGearBase()}<path d="M36 16a7 7 0 0 0-11-5.8L22.5 8v7h7l-2.3-2.3a3.8 3.8 0 0 1 5.6 3.3z" fill="#ff8f2b" stroke="#221204" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
    case 'right':
      return `<svg viewBox="0 0 42 36" width="38" height="32" aria-hidden="true">${dualGearBase()}<path d="M22 16a7 7 0 0 1 11-5.8L35.5 8v7h-7l2.3-2.3a3.8 3.8 0 0 0-5.6 3.3z" fill="#ff8f2b" stroke="#221204" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
    case 'motorA':
      return `<svg viewBox="0 0 42 36" width="38" height="32" aria-hidden="true">
        <g stroke="#1d2b22" stroke-width="1.4" stroke-linejoin="round">
          <circle cx="19" cy="19" r="10.5" fill="#e8eff5"/>
          <path d="M19 5.5v3M19 29.5v3M5.5 19h3M29.5 19h3M9.5 9.5l2.1 2.1M26.4 26.4l2.1 2.1M28.5 9.5l-2.1 2.1M11.6 26.4l-2.1 2.1" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="19" cy="19" r="4" fill="#2d7a2d"/>
          <path d="M27 7a9 9 0 0 1 9 8.5l2.5-1.5-2.8 6-4.5-4.8 2.2.8A6 6 0 0 0 27 10z" fill="#ff8f2b" stroke="#221204" stroke-width="1.1"/>
        </g>
      </svg>`;
    case 'tone':
      return `<svg viewBox="0 0 42 36" width="38" height="32" aria-hidden="true">
        <path d="M6 14h6l8-6v20l-8-6H6z" fill="#eef4f8" stroke="#16302b" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M24 13a7 7 0 0 1 0 10M27.5 9.5a11.5 11.5 0 0 1 0 17" fill="none" stroke="#eef4f8" stroke-width="2" stroke-linecap="round"/>
        <circle cx="33.5" cy="24.5" r="3" fill="#ff9a38" stroke="#1e1307" stroke-width="1.1"/>
        <path d="M36 24.5V11l4 1.5" fill="none" stroke="#ff9a38" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    case 'wait':
      return `<svg viewBox="0 0 42 36" width="38" height="32" aria-hidden="true">
        <path d="M12 6h18M12 30h18" stroke="#23170b" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M14 7c0 6 7 8 7 11s-7 5-7 11h14c0-6-7-8-7-11s7-5 7-11z" fill="#fff8ee" stroke="#23170b" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M16 28c1.3-3 3.5-4.5 5-4.5s3.7 1.5 5 4.5z" fill="#e66f15"/>
        <path d="M17.5 11h7c-.7 2.2-2.1 3.4-3.5 4.2-1.4-.8-2.8-2-3.5-4.2z" fill="#e66f15"/>
      </svg>`;
    case 'touch':
      return `<svg viewBox="0 0 42 36" width="38" height="32" aria-hidden="true">
        <rect x="6" y="13" width="18" height="15" rx="2.5" fill="#dfe6ed" stroke="#23170b" stroke-width="1.4"/>
        <rect x="9" y="16" width="12" height="9" rx="1" fill="#4f5c68"/>
        <path d="M24 17h9v7h-9z" fill="#ff7f1f" stroke="#23170b" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M33 15v11" stroke="#23170b" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M10 6h10M10 10h10M12 6l3 2-3 2M18 6l-3 2 3 2" stroke="#23170b" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    default:
      return '';
  }
}

export function categoryIconSvg(cat) {
  switch (cat) {
    case 'all':
      return `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="#43a03a" stroke="#1d4d18" stroke-width="1.5"/></svg>`;
    case 'action':
      return `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" fill="#43a03a" stroke="#1d4d18" stroke-width="1.4"/><circle cx="10" cy="12" r="4" fill="#eef5ed" stroke="#1d4d18" stroke-width="1.2"/><circle cx="16.5" cy="14" r="2.6" fill="#eef5ed" stroke="#1d4d18" stroke-width="1.2"/></svg>`;
    case 'sound':
      return `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" fill="#238570" stroke="#104439" stroke-width="1.4"/><path d="M7 10h3l4-3v10l-4-3H7z" fill="#eef8f5"/><path d="M16 9.5a4 4 0 0 1 0 5" fill="none" stroke="#eef8f5" stroke-width="1.6" stroke-linecap="round"/></svg>`;
    case 'flow':
      return `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 5h12l4 7-4 7H4l3.5-7z" fill="#f0801e" stroke="#6c3105" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
    default:
      return '';
  }
}

export function startBlockSvg() {
  return `<svg viewBox="0 0 38 44" width="32" height="36" aria-hidden="true">
    <rect x="3" y="3" width="32" height="38" rx="4" fill="#d9dfe6" stroke="#5c6977" stroke-width="1.5"/>
    <rect x="7" y="8" width="24" height="24" rx="2.5" fill="#f0801e" stroke="#7a3705" stroke-width="1.3"/>
    <path d="M16 14l9 6-9 6z" fill="#fff"/>
    <circle cx="11" cy="36" r="1.8" fill="#6b7785"/>
    <circle cx="19" cy="36" r="1.8" fill="#6b7785"/>
    <circle cx="27" cy="36" r="1.8" fill="#6b7785"/>
  </svg>`;
}

export function loopIconSvg() {
  return `<svg viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">
    <path d="M6 11a8 8 0 0 1 14.5-3.2L22 5.5v6h-6l2.1-2A5.2 5.2 0 0 0 8.8 11z" fill="#fff"/>
    <path d="M22 17a8 8 0 0 1-14.5 3.2L6 22.5v-6h6l-2.1 2a5.2 5.2 0 0 0 9.3-1.5z" fill="#fff"/>
  </svg>`;
}
