/**
 * PCB Maker Studio Engine (pure logic, DOM-free, testable in Node).
 *
 * Units: millimeters (mm). 2D editor origin is top-left (0, 0) with +X right, +Y down.
 * Manufacturing exports (RS-274X Gerber & Excellon Drill) automatically convert to
 * standard bottom-left CAM origin (+X right, +Y up) for KiCad / JLCPCB / PCBWay / OSH Park.
 */

export const SOLDER_MASK_COLORS = [
  { id: 'green', name: 'Classic Green', hex: '#145a32', trace: '#1e8449', traceDim: '#104527', padHighlight: '#27ae60' },
  { id: 'black', name: 'Matte Black', hex: '#1c2024', trace: '#323a42', traceDim: '#14171a', padHighlight: '#4f5d6b' },
  { id: 'blue', name: 'Ocean Blue', hex: '#154360', trace: '#1f618d', traceDim: '#0f3045', padHighlight: '#2e86c1' },
  { id: 'red', name: 'Crimson Red', hex: '#7b241c', trace: '#a93226', traceDim: '#591913', padHighlight: '#cd6155' },
  { id: 'purple', name: 'OSH Purple', hex: '#4a235a', trace: '#6c3483', traceDim: '#361942', padHighlight: '#9b59b6' },
  { id: 'white', name: 'Studio White', hex: '#e8eaed', trace: '#c9cfd6', traceDim: '#d5dae0', padHighlight: '#9aa4af' },
];

export const SURFACE_FINISHES = [
  { id: 'enig', name: 'ENIG Gold', padHex: '#d4af37', rimHex: '#a3821b', extraCostPer5: 12 },
  { id: 'hasl', name: 'HASL Silver', padHex: '#b8c0c8', rimHex: '#7d8894', extraCostPer5: 0 },
];

export const DEFAULT_DESIGN_RULES = {
  minTraceWidth: 0.2,
  minClearance: 0.2,
  minPowerWidth: 0.5,
  minEdgeClearance: 0.4,
  minDrill: 0.3,
  minViaOuter: 0.6,
  copperOz: 1,
};

export const POWER_NETS = new Set(['GND', '+5V', '+3V3', 'VBUS', 'VBAT', 'VCC', 'VIN', '3V3', '5V']);

export const GRID_OPTIONS = [0.5, 1.0, 1.27, 2.54];
export const TRACE_WIDTH_OPTIONS = [0.2, 0.3, 0.4, 0.6, 0.8, 1.2];

export const FOOTPRINT_CATEGORIES = ['All', 'MCU', 'Power', 'Passive', 'I/O', 'Mech'];

/**
 * Pad schema:
 * { n: pinNumber, name: label, x, y (mm from center), w, h (mm), shape: 'rect'|'circle'|'oval'|'npth',
 *   drill: mm (0 for SMD), smd: bool, defaultNet?: string }
 */
export const FOOTPRINTS = {
  esp32_wroom: {
    type: 'esp32_wroom',
    label: 'ESP32-WROOM-32',
    category: 'MCU',
    refPrefix: 'U',
    defaultValue: 'ESP32-WROOM',
    mount: 'SMD',
    unitCost: 3.1,
    bodyW: 18,
    bodyH: 25.5,
    courtyardW: 20,
    courtyardH: 27,
    antennaKeepoutH: 6,
    desc: 'Dual-core Wi-Fi + Bluetooth microcontroller module with PCB antenna keep-out zone.',
    pads: [
      // Left side (simplified practical pinout, 1.27mm pitch)
      { n: '1', name: 'GND', x: -8.5, y: -3.81, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: 'GND' },
      { n: '2', name: '3V3', x: -8.5, y: -2.54, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: '+3V3' },
      { n: '3', name: 'EN', x: -8.5, y: -1.27, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: 'EN' },
      { n: '4', name: 'IO34', x: -8.5, y: 0, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: 'ADC1' },
      { n: '5', name: 'IO32', x: -8.5, y: 1.27, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: 'IO32' },
      { n: '6', name: 'IO25', x: -8.5, y: 2.54, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: 'PWM1' },
      { n: '7', name: 'IO26', x: -8.5, y: 3.81, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: 'LED1' },
      { n: '8', name: 'GND', x: -8.5, y: 5.08, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: 'GND' },
      // Right side
      { n: '9', name: 'IO21', x: 8.5, y: 5.08, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: 'SDA' },
      { n: '10', name: 'IO22', x: 8.5, y: 3.81, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: 'SCL' },
      { n: '11', name: 'TXD', x: 8.5, y: 2.54, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: 'TX' },
      { n: '12', name: 'RXD', x: 8.5, y: 1.27, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: 'RX' },
      { n: '13', name: 'IO18', x: 8.5, y: 0, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: 'SCK' },
      { n: '14', name: 'IO19', x: 8.5, y: -1.27, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: 'MISO' },
      { n: '15', name: 'IO23', x: 8.5, y: -2.54, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: 'MOSI' },
      { n: '16', name: 'GND', x: 8.5, y: -3.81, w: 1.8, h: 0.85, shape: 'rect', drill: 0, smd: true, defaultNet: 'GND' },
    ],
  },
  mcu_pico: {
    type: 'mcu_pico',
    label: 'RP2040 Mini (DIP-12)',
    category: 'MCU',
    refPrefix: 'U',
    defaultValue: 'RP2040-ZERO',
    mount: 'THT',
    unitCost: 2.4,
    bodyW: 16,
    bodyH: 20,
    courtyardW: 18,
    courtyardH: 22,
    desc: 'Compact dual-core ARM microcontroller header breakout (2.54mm breadboard-friendly pitch).',
    pads: [
      { n: '1', name: 'VBUS', x: -6.35, y: -6.35, w: 1.7, h: 1.7, shape: 'rect', drill: 0.9, smd: false, defaultNet: '+5V' },
      { n: '2', name: 'GND', x: -6.35, y: -3.81, w: 1.7, h: 1.7, shape: 'circle', drill: 0.9, smd: false, defaultNet: 'GND' },
      { n: '3', name: '3V3', x: -6.35, y: -1.27, w: 1.7, h: 1.7, shape: 'circle', drill: 0.9, smd: false, defaultNet: '+3V3' },
      { n: '4', name: 'GP0', x: -6.35, y: 1.27, w: 1.7, h: 1.7, shape: 'circle', drill: 0.9, smd: false, defaultNet: 'K1' },
      { n: '5', name: 'GP1', x: -6.35, y: 3.81, w: 1.7, h: 1.7, shape: 'circle', drill: 0.9, smd: false, defaultNet: 'K2' },
      { n: '6', name: 'GP2', x: -6.35, y: 6.35, w: 1.7, h: 1.7, shape: 'circle', drill: 0.9, smd: false, defaultNet: 'K3' },
      { n: '7', name: 'GP3', x: 6.35, y: 6.35, w: 1.7, h: 1.7, shape: 'circle', drill: 0.9, smd: false, defaultNet: 'K4' },
      { n: '8', name: 'GP4', x: 6.35, y: 3.81, w: 1.7, h: 1.7, shape: 'circle', drill: 0.9, smd: false, defaultNet: 'SDA' },
      { n: '9', name: 'GP5', x: 6.35, y: 1.27, w: 1.7, h: 1.7, shape: 'circle', drill: 0.9, smd: false, defaultNet: 'SCL' },
      { n: '10', name: 'GP6', x: 6.35, y: -1.27, w: 1.7, h: 1.7, shape: 'circle', drill: 0.9, smd: false, defaultNet: 'BUZZ' },
      { n: '11', name: 'GP26', x: 6.35, y: -3.81, w: 1.7, h: 1.7, shape: 'circle', drill: 0.9, smd: false, defaultNet: 'POT' },
      { n: '12', name: 'GND', x: 6.35, y: -6.35, w: 1.7, h: 1.7, shape: 'circle', drill: 0.9, smd: false, defaultNet: 'GND' },
    ],
  },
  dip8: {
    type: 'dip8',
    label: 'DIP-8 IC (ATtiny85 / Op-Amp)',
    category: 'MCU',
    refPrefix: 'U',
    defaultValue: 'ATtiny85',
    mount: 'THT',
    unitCost: 1.25,
    bodyW: 6.4,
    bodyH: 9.8,
    courtyardW: 9.5,
    courtyardH: 11.5,
    desc: 'Classic 8-pin through-hole socket footprint for ATtiny85, NE555 timers, or dual op-amps.',
    pads: [
      { n: '1', name: 'RST', x: -3.81, y: -3.81, w: 1.65, h: 1.65, shape: 'rect', drill: 0.8, smd: false, defaultNet: 'RST' },
      { n: '2', name: 'PB3', x: -3.81, y: -1.27, w: 1.65, h: 1.65, shape: 'circle', drill: 0.8, smd: false, defaultNet: 'IO3' },
      { n: '3', name: 'PB4', x: -3.81, y: 1.27, w: 1.65, h: 1.65, shape: 'circle', drill: 0.8, smd: false, defaultNet: 'IO4' },
      { n: '4', name: 'GND', x: -3.81, y: 3.81, w: 1.65, h: 1.65, shape: 'circle', drill: 0.8, smd: false, defaultNet: 'GND' },
      { n: '5', name: 'PB0', x: 3.81, y: 3.81, w: 1.65, h: 1.65, shape: 'circle', drill: 0.8, smd: false, defaultNet: 'LED1' },
      { n: '6', name: 'PB1', x: 3.81, y: 1.27, w: 1.65, h: 1.65, shape: 'circle', drill: 0.8, smd: false, defaultNet: 'PWM1' },
      { n: '7', name: 'PB2', x: 3.81, y: -1.27, w: 1.65, h: 1.65, shape: 'circle', drill: 0.8, smd: false, defaultNet: 'BTN' },
      { n: '8', name: 'VCC', x: 3.81, y: -3.81, w: 1.65, h: 1.65, shape: 'circle', drill: 0.8, smd: false, defaultNet: '+5V' },
    ],
  },
  soic8: {
    type: 'soic8',
    label: 'SOIC-8 (Sensor / Driver)',
    category: 'MCU',
    refPrefix: 'U',
    defaultValue: 'SOIC-8',
    mount: 'SMD',
    unitCost: 0.65,
    bodyW: 4.0,
    bodyH: 5.0,
    courtyardW: 7.4,
    courtyardH: 6.2,
    desc: 'Surface-mount 8-pin IC package (1.27mm pitch) for op-amps, flash chips, or FET drivers.',
    pads: [
      { n: '1', name: '1', x: -2.6, y: -1.905, w: 1.6, h: 0.65, shape: 'rect', drill: 0, smd: true, defaultNet: 'IN1' },
      { n: '2', name: '2', x: -2.6, y: -0.635, w: 1.6, h: 0.65, shape: 'rect', drill: 0, smd: true, defaultNet: 'IN2' },
      { n: '3', name: '3', x: -2.6, y: 0.635, w: 1.6, h: 0.65, shape: 'rect', drill: 0, smd: true, defaultNet: 'OUT1' },
      { n: '4', name: 'GND', x: -2.6, y: 1.905, w: 1.6, h: 0.65, shape: 'rect', drill: 0, smd: true, defaultNet: 'GND' },
      { n: '5', name: '5', x: 2.6, y: 1.905, w: 1.6, h: 0.65, shape: 'rect', drill: 0, smd: true, defaultNet: 'SDA' },
      { n: '6', name: '6', x: 2.6, y: 0.635, w: 1.6, h: 0.65, shape: 'rect', drill: 0, smd: true, defaultNet: 'SCL' },
      { n: '7', name: '7', x: 2.6, y: -0.635, w: 1.6, h: 0.65, shape: 'rect', drill: 0, smd: true, defaultNet: 'INT' },
      { n: '8', name: 'VCC', x: 2.6, y: -1.905, w: 1.6, h: 0.65, shape: 'rect', drill: 0, smd: true, defaultNet: '+3V3' },
    ],
  },
  usbc: {
    type: 'usbc',
    label: 'USB-C Receptacle',
    category: 'Power',
    refPrefix: 'J',
    defaultValue: 'USB-C',
    mount: 'SMD',
    unitCost: 0.55,
    bodyW: 9.0,
    bodyH: 7.4,
    courtyardW: 11.2,
    courtyardH: 8.6,
    desc: 'Reversible USB-C power & USB 2.0 receptacle. Place flush with the board edge!',
    pads: [
      { n: 'A1', name: 'GND', x: -3.2, y: 2.8, w: 0.85, h: 1.6, shape: 'rect', drill: 0, smd: true, defaultNet: 'GND' },
      { n: 'A4', name: 'VBUS', x: -1.6, y: 2.8, w: 0.85, h: 1.6, shape: 'rect', drill: 0, smd: true, defaultNet: '+5V' },
      { n: 'A6', name: 'D+', x: -0.45, y: 2.8, w: 0.55, h: 1.6, shape: 'rect', drill: 0, smd: true, defaultNet: 'USB_DP' },
      { n: 'A7', name: 'D-', x: 0.45, y: 2.8, w: 0.55, h: 1.6, shape: 'rect', drill: 0, smd: true, defaultNet: 'USB_DM' },
      { n: 'B4', name: 'VBUS', x: 1.6, y: 2.8, w: 0.85, h: 1.6, shape: 'rect', drill: 0, smd: true, defaultNet: '+5V' },
      { n: 'B1', name: 'GND', x: 3.2, y: 2.8, w: 0.85, h: 1.6, shape: 'rect', drill: 0, smd: true, defaultNet: 'GND' },
      { n: 'S1', name: 'SHLD', x: -4.4, y: -1.1, w: 1.4, h: 2.1, shape: 'oval', drill: 0.8, smd: false, defaultNet: 'GND' },
      { n: 'S2', name: 'SHLD', x: 4.4, y: -1.1, w: 1.4, h: 2.1, shape: 'oval', drill: 0.8, smd: false, defaultNet: 'GND' },
    ],
  },
  ams1117: {
    type: 'ams1117',
    label: 'AMS1117-3.3 (SOT-223)',
    category: 'Power',
    refPrefix: 'U',
    defaultValue: 'AMS1117-3.3',
    mount: 'SMD',
    unitCost: 0.22,
    bodyW: 6.5,
    bodyH: 3.6,
    courtyardW: 8.2,
    courtyardH: 8.6,
    desc: 'Linear voltage regulator converting 5V USB down to regulated 3.3V logic power.',
    pads: [
      { n: '1', name: 'GND', x: -2.3, y: 3.0, w: 1.1, h: 1.8, shape: 'rect', drill: 0, smd: true, defaultNet: 'GND' },
      { n: '2', name: 'OUT', x: 0, y: 3.0, w: 1.1, h: 1.8, shape: 'rect', drill: 0, smd: true, defaultNet: '+3V3' },
      { n: '3', name: 'IN', x: 2.3, y: 3.0, w: 1.1, h: 1.8, shape: 'rect', drill: 0, smd: true, defaultNet: '+5V' },
      { n: '4', name: 'TAB', x: 0, y: -3.0, w: 3.4, h: 1.8, shape: 'rect', drill: 0, smd: true, defaultNet: '+3V3' },
    ],
  },
  jst_ph2: {
    type: 'jst_ph2',
    label: 'JST-PH 2-Pin (LiPo)',
    category: 'Power',
    refPrefix: 'J',
    defaultValue: 'LiPo 3.7V',
    mount: 'THT',
    unitCost: 0.18,
    bodyW: 6.0,
    bodyH: 4.5,
    courtyardW: 7.4,
    courtyardH: 5.8,
    desc: 'Polarized 2.0mm battery connector used on IoT wearables and handheld gadgets.',
    pads: [
      { n: '1', name: '+', x: -1.0, y: 0, w: 1.4, h: 1.6, shape: 'rect', drill: 0.8, smd: false, defaultNet: 'VBAT' },
      { n: '2', name: '-', x: 1.0, y: 0, w: 1.4, h: 1.6, shape: 'circle', drill: 0.8, smd: false, defaultNet: 'GND' },
    ],
  },
  screw_2p: {
    type: 'screw_2p',
    label: 'Screw Terminal 2-Pin',
    category: 'Power',
    refPrefix: 'J',
    defaultValue: 'PWR IN',
    mount: 'THT',
    unitCost: 0.35,
    bodyW: 10.2,
    bodyH: 7.8,
    courtyardW: 11.6,
    courtyardH: 9.0,
    desc: 'High-current 5.08mm terminal block for motors, strips, or bare battery wires.',
    pads: [
      { n: '1', name: '+', x: -2.54, y: 0, w: 2.6, h: 2.6, shape: 'rect', drill: 1.3, smd: false, defaultNet: '+5V' },
      { n: '2', name: '-', x: 2.54, y: 0, w: 2.6, h: 2.6, shape: 'circle', drill: 1.3, smd: false, defaultNet: 'GND' },
    ],
  },
  r_0805: {
    type: 'r_0805',
    label: 'Resistor 0805 (SMD)',
    category: 'Passive',
    refPrefix: 'R',
    defaultValue: '330Ω',
    mount: 'SMD',
    unitCost: 0.02,
    bodyW: 2.0,
    bodyH: 1.25,
    courtyardW: 4.2,
    courtyardH: 2.4,
    desc: 'Hand-solderable surface-mount chip resistor (2.0 × 1.25 mm). Standard for modern startups.',
    pads: [
      { n: '1', name: '1', x: -1.0, y: 0, w: 1.1, h: 1.4, shape: 'rect', drill: 0, smd: true, defaultNet: 'NET1' },
      { n: '2', name: '2', x: 1.0, y: 0, w: 1.1, h: 1.4, shape: 'rect', drill: 0, smd: true, defaultNet: 'NET2' },
    ],
  },
  r_axial: {
    type: 'r_axial',
    label: 'Resistor Axial (THT)',
    category: 'Passive',
    refPrefix: 'R',
    defaultValue: '330Ω',
    mount: 'THT',
    unitCost: 0.04,
    bodyW: 6.4,
    bodyH: 2.4,
    courtyardW: 10.6,
    courtyardH: 3.6,
    desc: 'Quarter-watt through-hole resistor with 7.62mm lead spacing. Easiest for classroom soldering.',
    pads: [
      { n: '1', name: '1', x: -3.81, y: 0, w: 1.65, h: 1.65, shape: 'circle', drill: 0.8, smd: false, defaultNet: 'NET1' },
      { n: '2', name: '2', x: 3.81, y: 0, w: 1.65, h: 1.65, shape: 'circle', drill: 0.8, smd: false, defaultNet: 'NET2' },
    ],
  },
  c_0805: {
    type: 'c_0805',
    label: 'Capacitor 0805 (SMD)',
    category: 'Passive',
    refPrefix: 'C',
    defaultValue: '100nF',
    mount: 'SMD',
    unitCost: 0.03,
    bodyW: 2.0,
    bodyH: 1.25,
    courtyardW: 4.2,
    courtyardH: 2.4,
    desc: 'Ceramic decoupling capacitor. Place right next to every IC power pin to kill voltage noise.',
    pads: [
      { n: '1', name: '1', x: -1.0, y: 0, w: 1.1, h: 1.4, shape: 'rect', drill: 0, smd: true, defaultNet: '+3V3' },
      { n: '2', name: '2', x: 1.0, y: 0, w: 1.1, h: 1.4, shape: 'rect', drill: 0, smd: true, defaultNet: 'GND' },
    ],
  },
  c_elec: {
    type: 'c_elec',
    label: 'Cap Electrolytic 6.3mm',
    category: 'Passive',
    refPrefix: 'C',
    defaultValue: '100µF',
    mount: 'THT',
    unitCost: 0.14,
    bodyW: 6.3,
    bodyH: 6.3,
    courtyardW: 7.4,
    courtyardH: 7.4,
    desc: 'Bulk smoothing capacitor for power inputs. Check polarity stripe carefully!',
    pads: [
      { n: '1', name: '+', x: -1.27, y: 0, w: 1.7, h: 1.7, shape: 'rect', drill: 0.8, smd: false, defaultNet: '+5V' },
      { n: '2', name: '-', x: 1.27, y: 0, w: 1.7, h: 1.7, shape: 'circle', drill: 0.8, smd: false, defaultNet: 'GND' },
    ],
  },
  led_0805: {
    type: 'led_0805',
    label: 'LED 0805 (SMD)',
    category: 'I/O',
    refPrefix: 'D',
    defaultValue: 'GREEN',
    mount: 'SMD',
    unitCost: 0.04,
    bodyW: 2.0,
    bodyH: 1.25,
    courtyardW: 4.4,
    courtyardH: 2.6,
    desc: 'Compact surface-mount indicator LED. Mark cathode side clearly on silkscreen!',
    pads: [
      { n: '1', name: 'A', x: -1.05, y: 0, w: 1.1, h: 1.4, shape: 'rect', drill: 0, smd: true, defaultNet: 'LED_A' },
      { n: '2', name: 'K', x: 1.05, y: 0, w: 1.1, h: 1.4, shape: 'rect', drill: 0, smd: true, defaultNet: 'GND' },
    ],
  },
  led_5mm: {
    type: 'led_5mm',
    label: 'LED 5mm (THT)',
    category: 'I/O',
    refPrefix: 'D',
    defaultValue: 'RED',
    mount: 'THT',
    unitCost: 0.06,
    bodyW: 5.4,
    bodyH: 5.4,
    courtyardW: 6.4,
    courtyardH: 6.4,
    desc: 'Classic domed indicator LED. Square pad (pin 1) is the flat-edge cathode or anode convention—label it!',
    pads: [
      { n: '1', name: 'A', x: -1.27, y: 0, w: 1.65, h: 1.65, shape: 'rect', drill: 0.8, smd: false, defaultNet: 'LED_A' },
      { n: '2', name: 'K', x: 1.27, y: 0, w: 1.65, h: 1.65, shape: 'circle', drill: 0.8, smd: false, defaultNet: 'GND' },
    ],
  },
  sw_tact: {
    type: 'sw_tact',
    label: 'Tactile Button (6×6mm)',
    category: 'I/O',
    refPrefix: 'SW',
    defaultValue: 'RESET',
    mount: 'THT',
    unitCost: 0.12,
    bodyW: 6.2,
    bodyH: 6.2,
    courtyardW: 8.6,
    courtyardH: 6.8,
    desc: 'Momentary clicky pushbutton switch. Pins 1–2 and 3–4 bridge internally across the body.',
    internalGroups: [['1', '2'], ['3', '4']],
    pads: [
      { n: '1', name: '1', x: -3.25, y: -2.25, w: 1.75, h: 1.75, shape: 'circle', drill: 1.0, smd: false, defaultNet: 'BTN' },
      { n: '2', name: '2', x: 3.25, y: -2.25, w: 1.75, h: 1.75, shape: 'circle', drill: 1.0, smd: false, defaultNet: 'BTN' },
      { n: '3', name: '3', x: -3.25, y: 2.25, w: 1.75, h: 1.75, shape: 'circle', drill: 1.0, smd: false, defaultNet: 'GND' },
      { n: '4', name: '4', x: 3.25, y: 2.25, w: 1.75, h: 1.75, shape: 'circle', drill: 1.0, smd: false, defaultNet: 'GND' },
    ],
  },
  hdr_1x4: {
    type: 'hdr_1x4',
    label: 'Header 1×4 (I2C Sensor)',
    category: 'I/O',
    refPrefix: 'J',
    defaultValue: 'I2C',
    mount: 'THT',
    unitCost: 0.15,
    bodyW: 10.6,
    bodyH: 2.6,
    courtyardW: 11.4,
    courtyardH: 3.8,
    desc: 'Standard 2.54mm STEMMA/Qwiic-style 4-pin breakout for OLED screens, temp, or soil sensors.',
    pads: [
      { n: '1', name: 'VCC', x: -3.81, y: 0, w: 1.7, h: 1.7, shape: 'rect', drill: 1.0, smd: false, defaultNet: '+3V3' },
      { n: '2', name: 'GND', x: -1.27, y: 0, w: 1.7, h: 1.7, shape: 'circle', drill: 1.0, smd: false, defaultNet: 'GND' },
      { n: '3', name: 'SDA', x: 1.27, y: 0, w: 1.7, h: 1.7, shape: 'circle', drill: 1.0, smd: false, defaultNet: 'SDA' },
      { n: '4', name: 'SCL', x: 3.81, y: 0, w: 1.7, h: 1.7, shape: 'circle', drill: 1.0, smd: false, defaultNet: 'SCL' },
    ],
  },
  piezo: {
    type: 'piezo',
    label: 'Piezo Buzzer (12mm)',
    category: 'I/O',
    refPrefix: 'BZ',
    defaultValue: 'PIEZO',
    mount: 'THT',
    unitCost: 0.45,
    bodyW: 12.0,
    bodyH: 12.0,
    courtyardW: 13.0,
    courtyardH: 13.0,
    desc: 'Acoustic buzzer for alerts, startup chimes, and mini synthesizers.',
    pads: [
      { n: '1', name: '+', x: -3.25, y: 0, w: 1.9, h: 1.9, shape: 'rect', drill: 0.9, smd: false, defaultNet: 'BUZZ' },
      { n: '2', name: '-', x: 3.25, y: 0, w: 1.9, h: 1.9, shape: 'circle', drill: 0.9, smd: false, defaultNet: 'GND' },
    ],
  },
  pot_9mm: {
    type: 'pot_9mm',
    label: 'Potentiometer 9mm',
    category: 'I/O',
    refPrefix: 'RV',
    defaultValue: '10kΩ',
    mount: 'THT',
    unitCost: 0.48,
    bodyW: 9.6,
    bodyH: 9.6,
    courtyardW: 11.2,
    courtyardH: 11.8,
    desc: 'Rotary control knob footprint for volume, pitch, brightness, or tuning dials.',
    pads: [
      { n: '1', name: 'VCC', x: -2.5, y: 3.8, w: 1.8, h: 1.8, shape: 'rect', drill: 1.0, smd: false, defaultNet: '+3V3' },
      { n: '2', name: 'WIP', x: 0, y: 3.8, w: 1.8, h: 1.8, shape: 'circle', drill: 1.0, smd: false, defaultNet: 'POT' },
      { n: '3', name: 'GND', x: 2.5, y: 3.8, w: 1.8, h: 1.8, shape: 'circle', drill: 1.0, smd: false, defaultNet: 'GND' },
    ],
  },
  mount_m3: {
    type: 'mount_m3',
    label: 'M3 Mounting Hole',
    category: 'Mech',
    refPrefix: 'H',
    defaultValue: 'M3',
    mount: 'MECH',
    unitCost: 0.0,
    bodyW: 6.0,
    bodyH: 6.0,
    courtyardW: 6.4,
    courtyardH: 6.4,
    desc: '3.2mm non-plated corner hole for standoffs and 3D-printed enclosures.',
    pads: [
      { n: '1', name: 'HOLE', x: 0, y: 0, w: 5.6, h: 5.6, shape: 'npth', drill: 3.2, smd: false, defaultNet: '' },
    ],
  },
};

// Generic teaching footprints. Verify the land pattern against the actual
// manufacturer's drawing before ordering. New pads start unassigned.
for (const [size, bodyW, bodyH, offset, padW, padH] of [
  ['0603', 1.6, .8, .8, .9, .95],
  ['1206', 3.2, 1.6, 1.55, 1.3, 1.8],
]) {
  for (const family of ['r','c','led']) {
    const base = FOOTPRINTS[family + '_0805'];
    const type = family + '_' + size;
    FOOTPRINTS[type] = {
      ...base, type, label:base.label.replace('0805',size), bodyW, bodyH,
      courtyardW:2*offset+padW+1, courtyardH:padH+1,
      desc:'Generic '+size+' chip. Check the pad dimensions against your part.',
      pads:base.pads.map((p,i)=>({...p,x:i ? offset : -offset,y:0,w:padW,h:padH,defaultNet:''})),
    };
  }
}
for (const count of [2,3,5,6,8]) {
  const type = 'hdr_1x'+count;
  const bodyW = roundMm(count*2.54);
  FOOTPRINTS[type] = {
    ...FOOTPRINTS.hdr_1x4, type, label:'Header 1×'+count, defaultValue:'1×'+count,
    bodyW, courtyardW:bodyW+1, unitCost:roundMm(.04*count),
    desc:'Single row 2.54 mm jumper connector for breakout boards and sensors.',
    pads:Array.from({length:count},(_,i)=>({
      ...FOOTPRINTS.hdr_1x4.pads[i ? 1 : 0], n:String(i+1), name:'Pin '+(i+1),
      x:roundMm((i-(count-1)/2)*2.54), defaultNet:'',
    })),
  };
}
FOOTPRINTS.c_disc = {
  type:'c_disc',label:'Ceramic disc capacitor',category:'Passive',refPrefix:'C',defaultValue:'100nF',
  mount:'THT',unitCost:.06,bodyW:7,bodyH:3,courtyardW:8,courtyardH:4,
  desc:'Nonpolar through-hole capacitor, 5 mm lead spacing. Bypass and decoupling.',
  pads:[-2.5,2.5].map((x,i)=>({n:String(i+1),name:String(i+1),x,y:0,w:1.8,h:1.8,shape:'circle',drill:.8,smd:false,defaultNet:''})),
};

export function matchesFootprint(fp, query, category, mount, used) {
  if (mount && mount!=='All' && fp.mount!==mount) return false;
  if (category==='On board') {
    if (!used.has(fp.type)) return false;
  } else if (category==='DC models') {
    if (!/^(r_|led_|pot_|sw_)/.test(fp.type)) return false;
  } else if (category!=='All' && category!==fp.category) return false;
  const normalize = s => s.toLowerCase().replace(/×/g,'x').replace(/Ω|ω/g,'ohm').replace(/µ/g,'u');
  const text = normalize([fp.type,fp.label,fp.category,fp.defaultValue,fp.desc,fp.mount,...fp.pads.map(p=>p.name)].join(' '));
  return normalize(query).trim().split(/\s+/).every(term=>text.includes(term));
}

export function snapMm(val, grid = 1.0) {
  const g = Math.max(0.1, Number(grid) || 1.0);
  return Math.round(val / g) * g;
}

export function roundMm(val) {
  return Math.round(val * 1000) / 1000;
}

/** Rotate local pad offsets to board coordinates. */
export function getPadWorldCoords(comp) {
  const fp = FOOTPRINT_LIST_BY_TYPE[comp.type];
  if (!fp) return [];
  const rad = ((comp.rot || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const flipX = comp.side === 'B' ? -1 : 1;
  return fp.pads.map((pad) => {
    const lx = pad.x * flipX;
    const ly = pad.y;
    const rx = lx * cos - ly * sin;
    const ry = lx * sin + ly * cos;
    const net = comp.padNets && Object.prototype.hasOwnProperty.call(comp.padNets, pad.n)
      ? comp.padNets[pad.n]
      : (pad.defaultNet || '');
    return {
      compId: comp.id,
      ref: comp.ref,
      padNum: pad.n,
      name: pad.name,
      x: roundMm(comp.x + rx),
      y: roundMm(comp.y + ry),
      w: pad.w,
      h: pad.h,
      rot: comp.rot || 0,
      shape: pad.shape,
      drill: pad.drill,
      smd: pad.smd,
      side: comp.side || 'F',
      net: String(net || '').trim(),
    };
  });
}

const FOOTPRINT_LIST_BY_TYPE = FOOTPRINTS;

export function getAllPads(project) {
  const out = [];
  for (const comp of project.components || []) {
    out.push(...getPadWorldCoords(comp));
  }
  return out;
}

export function getComponentBounds(comp) {
  const fp = FOOTPRINTS[comp.type];
  if (!fp) return { minX: comp.x - 2, maxX: comp.x + 2, minY: comp.y - 2, maxY: comp.y + 2 };
  const rot = Math.abs((comp.rot || 0) % 180);
  const swapped = rot >= 45 && rot <= 135;
  const hw = (swapped ? fp.bodyH : fp.bodyW) / 2;
  const hh = (swapped ? fp.bodyW : fp.bodyH) / 2;
  return {
    minX: roundMm(comp.x - hw),
    maxX: roundMm(comp.x + hw),
    minY: roundMm(comp.y - hh),
    maxY: roundMm(comp.y + hh),
  };
}

/** Build a 45-degree mitered orthogonal polyline between two points (KiCad-style routing). */
export function buildRoutedSegment(a, b, mode = '45', flip = false) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return [{ x: roundMm(a.x), y: roundMm(a.y) }];
  if (Math.abs(dx) < 0.001 || Math.abs(dy) < 0.001 || mode === 'free') {
    return [
      { x: roundMm(a.x), y: roundMm(a.y) },
      { x: roundMm(b.x), y: roundMm(b.y) },
    ];
  }
  if (mode === '90') {
    const mid = flip ? { x: a.x, y: b.y } : { x: b.x, y: a.y };
    return [
      { x: roundMm(a.x), y: roundMm(a.y) },
      { x: roundMm(mid.x), y: roundMm(mid.y) },
      { x: roundMm(b.x), y: roundMm(b.y) },
    ];
  }
  // 45° chamfered corner
  const adx = Math.abs(dx);
  const ady = Math.abs(dy);
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  if (Math.abs(adx - ady) < 0.001) {
    return [
      { x: roundMm(a.x), y: roundMm(a.y) },
      { x: roundMm(b.x), y: roundMm(b.y) },
    ];
  }
  const mid = adx > ady
    ? (flip
      ? { x: a.x + sx * (adx - ady), y: a.y }
      : { x: a.x + sx * ady, y: b.y })
    : (flip
      ? { x: a.x, y: a.y + sy * (ady - adx) }
      : { x: b.x, y: a.y + sy * adx });
  return [
    { x: roundMm(a.x), y: roundMm(a.y) },
    { x: roundMm(mid.x), y: roundMm(mid.y) },
    { x: roundMm(b.x), y: roundMm(b.y) },
  ];
}

export function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function segmentsIntersect(a1, a2, b1, b2) {
  const orient = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const onSeg = (p, q, r) =>
    q.x <= Math.max(p.x, r.x) + 1e-9 && q.x >= Math.min(p.x, r.x) - 1e-9 &&
    q.y <= Math.max(p.y, r.y) + 1e-9 && q.y >= Math.min(p.y, r.y) - 1e-9;
  const o1 = orient(a1, a2, b1);
  const o2 = orient(a1, a2, b2);
  const o3 = orient(b1, b2, a1);
  const o4 = orient(b1, b2, a2);
  if ((o1 > 0 && o2 < 0 || o1 < 0 && o2 > 0) && (o3 > 0 && o4 < 0 || o3 < 0 && o4 > 0)) return true;
  if (Math.abs(o1) < 1e-9 && onSeg(a1, b1, a2)) return true;
  if (Math.abs(o2) < 1e-9 && onSeg(a1, b2, a2)) return true;
  if (Math.abs(o3) < 1e-9 && onSeg(b1, a1, b2)) return true;
  if (Math.abs(o4) < 1e-9 && onSeg(b1, a2, b2)) return true;
  return false;
}

export function segmentToSegmentDist(a1, a2, b1, b2) {
  if (segmentsIntersect(a1, a2, b1, b2)) return 0;
  return Math.min(
    pointToSegmentDist(a1.x, a1.y, b1.x, b1.y, b2.x, b2.y),
    pointToSegmentDist(a2.x, a2.y, b1.x, b1.y, b2.x, b2.y),
    pointToSegmentDist(b1.x, b1.y, a1.x, a1.y, a2.x, a2.y),
    pointToSegmentDist(b2.x, b2.y, a1.x, a1.y, a2.x, a2.y),
  );
}

/** Collect all unique copper segments from traces. */
export function expandTraceSegments(project) {
  const segs = [];
  for (const tr of project.traces || []) {
    const pts = tr.points || [];
    for (let i = 0; i < pts.length - 1; i++) {
      segs.push({
        traceId: tr.id,
        layer: tr.layer || 'F.Cu',
        width: Number(tr.width) || 0.3,
        net: String(tr.net || '').trim(),
        a: pts[i],
        b: pts[i + 1],
      });
    }
  }
  return segs;
}

/**
 * Union-Find connectivity across pads, traces, vias, and optional B.Cu GND copper pour.
 * Returns { nets, ratsnest, totalPads, routedNets, unroutedCount }.
 */
export function computeConnectivity(project, fabrication = false) {
  const pads = getAllPads(project).filter((p) => p.net && p.shape !== 'npth');
  const segs = expandTraceSegments(project);
  const vias = project.vias || [];
  const gndPour = !fabrication && Boolean(project.board && project.board.groundPour);
  const tol = 0.45; // generous snap-connection tolerance for visual CAD editing

  const nodes = [];
  for (const p of pads) {
    nodes.push({ kind: 'pad', net: p.net, layer: p.smd ? (p.side === 'B' ? 'B.Cu' : 'F.Cu') : 'BOTH', x: p.x, y: p.y, pad: p });
  }
  for (const v of vias) {
    if (v.net) nodes.push({ kind: 'via', net: v.net, layer: 'BOTH', x: v.x, y: v.y, via: v });
  }
  for (const s of segs) {
    nodes.push({ kind: 'seg', net: s.net, layer: s.layer, seg: s });
  }

  if (fabrication) for (const node of nodes) {
    if (node.pad) node.geometry = aperture(node.pad);
    if (node.via) node.geometry = {x:node.x,y:node.y,dx:0,dy:0,radius:node.via.outer/2};
  }

  const parent = nodes.map((_, i) => i);
  const find = (i) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };

  const layersMatch = (l1, l2) => l1 === 'BOTH' || l2 === 'BOTH' || l1 === l2;
  const sameNetOrOpen = (n1, n2) => n1 && n2 && n1 === n2;

  // Connect internally bridged component pads (e.g., tactile switch 1-2 & 3-4)
  for (const comp of project.components || []) {
    const fp = FOOTPRINTS[comp.type];
    if (!fp?.internalGroups) continue;
    for (const grp of fp.internalGroups) {
      const idxs = [];
      for (let i = 0; i < pads.length; i++) {
        if (pads[i].compId === comp.id && grp.includes(pads[i].padNum)) idxs.push(i);
      }
      for (let k = 1; k < idxs.length; k++) {
        if (pads[idxs[0]].net === pads[idxs[k]].net) union(idxs[0], idxs[k]);
      }
    }
  }

  for (let i = 0; i < nodes.length; i++) {
    const A = nodes[i];
    // Connect THT/via GND nodes automatically when B.Cu GND copper pour is enabled
    if (gndPour && A.net === 'GND' && A.layer === 'BOTH') {
      for (let j = i + 1; j < nodes.length; j++) {
        const B = nodes[j];
        if (B.net === 'GND' && B.layer === 'BOTH') union(i, j);
      }
    }
    for (let j = i + 1; j < nodes.length; j++) {
      const B = nodes[j];
      if (!sameNetOrOpen(A.net, B.net)) continue;
      if (!layersMatch(A.layer, B.layer)) continue;

      if (fabrication) {
        if (copperGap(A,B) <= 1e-7) union(i,j);
        continue;
      }
      if (A.kind !== 'seg' && B.kind !== 'seg') {
        const dist = Math.hypot(A.x - B.x, A.y - B.y);
        const rA = A.pad ? Math.max(A.pad.w, A.pad.h) / 2 : (A.via?.outer || 0.6) / 2;
        const rB = B.pad ? Math.max(B.pad.w, B.pad.h) / 2 : (B.via?.outer || 0.6) / 2;
        if (dist <= rA + rB + 0.05) union(i, j);
      } else if (A.kind !== 'seg' && B.kind === 'seg') {
        const d = pointToSegmentDist(A.x, A.y, B.seg.a.x, B.seg.a.y, B.seg.b.x, B.seg.b.y);
        const rA = A.pad ? Math.max(A.pad.w, A.pad.h) / 2 : (A.via?.outer || 0.6) / 2;
        if (d <= rA + B.seg.width / 2 + tol) union(i, j);
      } else if (A.kind === 'seg' && B.kind !== 'seg') {
        const d = pointToSegmentDist(B.x, B.y, A.seg.a.x, A.seg.a.y, A.seg.b.x, A.seg.b.y);
        const rB = B.pad ? Math.max(B.pad.w, B.pad.h) / 2 : (B.via?.outer || 0.6) / 2;
        if (d <= rB + A.seg.width / 2 + tol) union(i, j);
      } else {
        const d = segmentToSegmentDist(A.seg.a, A.seg.b, B.seg.a, B.seg.b);
        if (d <= (A.seg.width + B.seg.width) / 2 + 0.1) union(i, j);
      }
    }
  }

  // Group pads by net and compute MST ratsnest airwires between disconnected islands
  const netMap = new Map();
  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    if (!netMap.has(p.net)) netMap.set(p.net, { name: p.net, pads: [], nodeIndices: [], islands: new Set() });
    const entry = netMap.get(p.net);
    entry.pads.push(p);
    entry.nodeIndices.push(i);
    entry.islands.add(find(i));
  }

  const ratsnest = [];
  const nets = [];
  for (const entry of netMap.values()) {
    const isPower = POWER_NETS.has(entry.name);
    const traceCount = (project.traces || []).filter((t) => t.net === entry.name).length;
    const islandCount = entry.islands.size;
    // Build MST across disconnected islands using Prim's algorithm
    if (islandCount > 1) {
      const grouped = new Map();
      for (let k = 0; k < entry.nodeIndices.length; k++) {
        const r = find(entry.nodeIndices[k]);
        if (!grouped.has(r)) grouped.set(r, []);
        grouped.get(r).push(entry.pads[k]);
      }
      const islandLists = [...grouped.values()];
      const connected = new Set([0]);
      while (connected.size < islandLists.length) {
        let best = null;
        for (const ci of connected) {
          for (let oi = 0; oi < islandLists.length; oi++) {
            if (connected.has(oi)) continue;
            for (const p1 of islandLists[ci]) {
              for (const p2 of islandLists[oi]) {
                const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
                if (!best || d < best.dist) {
                  best = { oi, net: entry.name, a: p1, b: p2, dist: d };
                }
              }
            }
          }
        }
        if (!best) break;
        connected.add(best.oi);
        ratsnest.push({
          net: best.net,
          x1: best.a.x,
          y1: best.a.y,
          x2: best.b.x,
          y2: best.b.y,
          ref1: `${best.a.ref}.${best.a.padNum}`,
          ref2: `${best.b.ref}.${best.b.padNum}`,
          dist: roundMm(best.dist),
        });
      }
    }
    nets.push({
      name: entry.name,
      padCount: entry.pads.length,
      traceCount,
      islandCount,
      routed: entry.pads.length <= 1 || islandCount === 1,
      isPower,
    });
  }

  nets.sort((a, b) => {
    if (a.routed !== b.routed) return a.routed ? 1 : -1;
    if (a.isPower !== b.isPower) return a.isPower ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return {
    nets,
    ratsnest,
    totalPads: pads.length,
    routedNets: nets.filter((n) => n.routed).length,
    unroutedCount: ratsnest.length,
  };
}

/**
 * Simplified IPC-2221 trace width / current capacity helper (external layers).
 * I = k * (dT^0.44) * (A^0.725), where A is cross-sectional area in mil^2, k = 0.048 external / 0.024 internal.
 */
export function ipc2221TraceCalc({ currentAmps = 1.0, copperOz = 1, tempRiseC = 10, internal = false } = {}) {
  const k = internal ? 0.024 : 0.048;
  const b = 0.44;
  const c = 0.725;
  const I = Math.max(0.01, Number(currentAmps) || 0.5);
  const dT = Math.max(1, Number(tempRiseC) || 10);
  const oz = Math.max(0.5, Number(copperOz) || 1);
  const thicknessMil = oz * 1.378; // 1 oz copper ≈ 35 µm ≈ 1.378 mil
  const areaMil2 = Math.pow(I / (k * Math.pow(dT, b)), 1 / c);
  const widthMil = areaMil2 / thicknessMil;
  const widthMm = widthMil * 0.0254;
  const resistanceOhmPerCm = (1.72e-6 * 1) / ((widthMm * 0.1) * (oz * 0.0035)); // copper rho @ 20C
  return {
    minWidthMm: roundMm(widthMm),
    minWidthMil: Math.round(widthMil * 10) / 10,
    recommendedMm: roundMm(Math.max(0.2, Math.ceil(widthMm * 10) / 10)),
    ohmPer10cm: roundMm(resistanceOhmPerCm * 10),
    voltageDropAt10cm: roundMm(resistanceOhmPerCm * 10 * I),
  };
}

export function ipc2221MaxCurrent({ widthMm = 0.3, copperOz = 1, tempRiseC = 10, internal = false } = {}) {
  const k = internal ? 0.024 : 0.048;
  const thicknessMil = Math.max(0.5, Number(copperOz) || 1) * 1.378;
  const widthMil = Math.max(0.05, Number(widthMm) || 0.3) / 0.0254;
  const areaMil2 = widthMil * thicknessMil;
  return roundMm(k * Math.pow(Math.max(1, tempRiseC), 0.44) * Math.pow(areaMil2, 0.725));
}

/** Run real-time Design Rule Check (DRC). */
export function runDRC(project, rulesInput = {}) {
  const rules = { ...DEFAULT_DESIGN_RULES, ...(project.rules || {}), ...rulesInput };
  const boardW = project.board.width;
  const boardH = project.board.height;
  const issues = [];
  const conn = computeConnectivity(project);
  const pads = getAllPads(project);
  const segs = expandTraceSegments(project);

  // 1. Unrouted airwires
  for (const r of conn.ratsnest) {
    issues.push({
      severity: 'error',
      code: 'UNROUTED',
      message: `Unrouted net ${r.net}: ${r.ref1} ↔ ${r.ref2} (${r.dist} mm)`,
      x: (r.x1 + r.x2) / 2,
      y: (r.y1 + r.y2) / 2,
      net: r.net,
    });
  }

  // 2. Trace-to-trace clearance on same layer, different nets
  const reportedPairs = new Set();
  for (let i = 0; i < segs.length; i++) {
    for (let j = i + 1; j < segs.length; j++) {
      const A = segs[i];
      const B = segs[j];
      if (A.layer !== B.layer) continue;
      if (A.net && B.net && A.net === B.net) continue;
      if (A.traceId === B.traceId) continue;
      const dist = segmentToSegmentDist(A.a, A.b, B.a, B.b);
      const clearance = dist - (A.width + B.width) / 2;
      if (clearance < rules.minClearance - 0.005) {
        const key = `${A.traceId}:${B.traceId}`;
        if (!reportedPairs.has(key)) {
          reportedPairs.add(key);
          issues.push({
            severity: 'error',
            code: 'CLEARANCE',
            message: clearance <= 0
              ? `Short circuit on ${A.layer}: ${A.net || 'unnamed'} crosses ${B.net || 'unnamed'}!`
              : `Clearance ${roundMm(clearance)} mm < ${rules.minClearance} mm on ${A.layer} (${A.net || '?'} / ${B.net || '?'})`,
            x: (A.a.x + A.b.x + B.a.x + B.b.x) / 4,
            y: (A.a.y + A.b.y + B.a.y + B.b.y) / 4,
            net: A.net,
          });
        }
      }
    }
  }

  // 3. Trace-to-pad clearance
  for (const seg of segs) {
    for (const pad of pads) {
      if (pad.shape === 'npth') continue;
      const padLayerMatch = !pad.smd || (pad.side === 'B' ? 'B.Cu' : 'F.Cu') === seg.layer;
      if (!padLayerMatch) continue;
      if (seg.net && pad.net && seg.net === pad.net) continue;
      const d = pointToSegmentDist(pad.x, pad.y, seg.a.x, seg.a.y, seg.b.x, seg.b.y);
      const padR = Math.min(pad.w, pad.h) / 2;
      const gap = d - seg.width / 2 - padR;
      if (gap < rules.minClearance - 0.01) {
        issues.push({
          severity: 'error',
          code: 'PAD_CLEARANCE',
          message: gap <= 0
            ? `Trace ${seg.net || '?'} touches pad ${pad.ref}.${pad.padNum} (${pad.net || 'unassigned'})`
            : `Trace ${seg.net || '?'} too close to ${pad.ref}.${pad.padNum} (${roundMm(gap)} mm)`,
          x: pad.x,
          y: pad.y,
          net: seg.net,
        });
        break;
      }
    }
  }

  // 4. Component out-of-bounds & overlaps
  const comps = project.components || [];
  for (const c of comps) {
    const b = getComponentBounds(c);
    if (b.minX < 0 || b.minY < 0 || b.maxX > boardW || b.maxY > boardH) {
      // Allow USB-C edge overhang slightly on top/bottom/left/right
      const isEdgeConn = c.type === 'usbc';
      const slack = isEdgeConn ? 2.0 : 0.0;
      if (b.minX < -slack || b.minY < -slack || b.maxX > boardW + slack || b.maxY > boardH + slack) {
        issues.push({
          severity: 'error',
          code: 'EDGE',
          message: `${c.ref} (${c.type}) extends outside the ${boardW}×${boardH} mm board outline`,
          x: c.x,
          y: c.y,
        });
      }
    }
  }
  for (let i = 0; i < comps.length; i++) {
    for (let j = i + 1; j < comps.length; j++) {
      const A = comps[i];
      const B = comps[j];
      if ((A.side || 'F') !== (B.side || 'F')) continue;
      const bA = getComponentBounds(A);
      const bB = getComponentBounds(B);
      const overlap = bA.minX < bB.maxX - 0.1 && bA.maxX > bB.minX + 0.1 &&
        bA.minY < bB.maxY - 0.1 && bA.maxY > bB.minY + 0.1;
      if (overlap) {
        issues.push({
          severity: 'warning',
          code: 'OVERLAP',
          message: `Body overlap between ${A.ref} and ${B.ref}`,
          x: (A.x + B.x) / 2,
          y: (A.y + B.y) / 2,
        });
      }
    }
  }

  // 5. Power trace width check
  const checkedThin = new Set();
  for (const tr of project.traces || []) {
    if (tr.net && POWER_NETS.has(tr.net) && Number(tr.width) < rules.minPowerWidth) {
      if (!checkedThin.has(tr.net)) {
        checkedThin.add(tr.net);
        const p = tr.points?.[0] || { x: boardW / 2, y: boardH / 2 };
        issues.push({
          severity: 'warning',
          code: 'POWER_WIDTH',
          message: `Power net ${tr.net} uses ${tr.width} mm trace (recommend ≥ ${rules.minPowerWidth} mm)`,
          x: p.x,
          y: p.y,
          net: tr.net,
        });
      }
    }
    // Acid trap / acute angle check
    const pts = tr.points || [];
    for (let i = 1; i < pts.length - 1; i++) {
      const v1x = pts[i - 1].x - pts[i].x;
      const v1y = pts[i - 1].y - pts[i].y;
      const v2x = pts[i + 1].x - pts[i].x;
      const v2y = pts[i + 1].y - pts[i].y;
      const l1 = Math.hypot(v1x, v1y);
      const l2 = Math.hypot(v2x, v2y);
      if (l1 > 0.1 && l2 > 0.1) {
        const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
        const angle = (Math.acos(dot) * 180) / Math.PI;
        if (angle < 89) {
          issues.push({
            severity: 'warning',
            code: 'ACUTE_ANGLE',
            message: `Sharp ${Math.round(angle)}° bend on ${tr.net || 'trace'} — use 45° corners`,
            x: pts[i].x,
            y: pts[i].y,
            net: tr.net,
          });
        }
      }
    }
  }

  // 6. Friendly Startup Manufacturing Readiness tips
  const hasMcu = comps.some((c) => FOOTPRINTS[c.type]?.category === 'MCU');
  const hasCap = comps.some((c) => c.type.startsWith('c_'));
  if (hasMcu && !hasCap) {
    issues.push({
      severity: 'info',
      code: 'DECOUPLING',
      message: 'No decoupling capacitor found — add a 100nF C-0805 near your MCU power pin',
      x: boardW / 2,
      y: boardH / 2,
    });
  }
  const hasMount = comps.some((c) => c.type === 'mount_m3');
  if (!hasMount) {
    issues.push({
      severity: 'info',
      code: 'MOUNTING',
      message: 'No M3 mounting holes — add corner holes if the board mounts in an enclosure',
      x: 4,
      y: 4,
    });
  }
  if (!String(project.board.title || '').trim()) {
    issues.push({
      severity: 'info',
      code: 'SILKSCREEN',
      message: 'Add a board title & revision on silkscreen so prototypes are traceable',
      x: boardW / 2,
      y: boardH - 3,
    });
  }

  const errors = issues.filter((i) => i.severity === 'error').length;
  const warnings = issues.filter((i) => i.severity === 'warning').length;
  const infos = issues.filter((i) => i.severity === 'info').length;
  return { issues, errors, warnings, infos, passed: errors === 0, connectivity: conn };
}

/** Generate BOM grouped by footprint + value. */
export function generateBOM(project) {
  const groups = new Map();
  for (const c of project.components || []) {
    const fp = FOOTPRINTS[c.type];
    if (!fp || fp.mount === 'MECH') continue;
    const key = `${c.type}__${c.value || fp.defaultValue}`;
    if (!groups.has(key)) {
      groups.set(key, {
        refs: [],
        footprint: fp.label,
        type: c.type,
        value: c.value || fp.defaultValue,
        mount: fp.mount,
        qty: 0,
        unitCost: fp.unitCost,
      });
    }
    const g = groups.get(key);
    g.refs.push(c.ref);
    g.qty += 1;
  }
  return [...groups.values()].map((g) => ({
    ...g,
    refsText: g.refs.sort().join(', '),
    lineCost: roundMm(g.qty * g.unitCost),
  }));
}

/** Startup unit-economics estimator (5 proto, 100 pilot, 1000 production). */
export function estimateBoardCost(project) {
  const bom = generateBOM(project);
  const partsUnit = bom.reduce((s, g) => s + g.lineCost, 0);
  const smdCount = bom.filter((g) => g.mount === 'SMD').reduce((s, g) => s + g.qty, 0);
  const thtCount = bom.filter((g) => g.mount === 'THT').reduce((s, g) => s + g.qty, 0);
  const areaCm2 = Math.max(4, (project.board.width * project.board.height) / 100);
  const finishExtra = project.board.finish === 'enig' ? 12 : 0;
  const maskExtra = project.board.solderMask === 'green' ? 0 : 2;
  const baseFab5 = 5 + (areaCm2 > 100 ? (areaCm2 - 100) * 0.08 : 0) + finishExtra + maskExtra;

  const tiers = [
    { qty: 5, label: 'Prototype (5 pcs)', fabTotal: baseFab5, assemblySetup: 10 + (smdCount > 0 ? 8 : 0), partDiscount: 1.0, solderPerJoint: 0.03 },
    { qty: 100, label: 'Pilot Batch (100 pcs)', fabTotal: baseFab5 * 3.8 + areaCm2 * 0.45, assemblySetup: 45, partDiscount: 0.72, solderPerJoint: 0.012 },
    { qty: 1000, label: 'Production (1,000 pcs)', fabTotal: baseFab5 * 11 + areaCm2 * 2.1, assemblySetup: 110, partDiscount: 0.48, solderPerJoint: 0.005 },
  ].map((t) => {
    const pcbPer = t.fabTotal / t.qty;
    const partsPer = partsUnit * t.partDiscount;
    const asmPer = t.assemblySetup / t.qty + (smdCount * 2.2 + thtCount * 2.5) * t.solderPerJoint;
    const unitTotal = pcbPer + partsPer + asmPer;
    return {
      qty: t.qty,
      label: t.label,
      pcbPer: roundMm(pcbPer),
      partsPer: roundMm(partsPer),
      asmPer: roundMm(asmPer),
      unitTotal: Math.round(unitTotal * 100) / 100,
      batchTotal: Math.round(unitTotal * t.qty * 100) / 100,
    };
  });

  return { areaCm2: roundMm(areaCm2), smdCount, thtCount, partsUnit: roundMm(partsUnit), tiers };
}

function csvText(value) {
  const text = String(value).replace(/"/g, '""');
  return '"' + (/^\s*[=+@-]/.test(text) ? "'" : '') + text + '"';
}

export function generateBOMCSV(project) {
  const rows = [['Ref', 'Value', 'Footprint', 'Mount', 'Qty', 'Est_Unit_USD', 'Est_Line_USD']];
  for (const g of generateBOM(project)) {
    rows.push([csvText(g.refsText), csvText(g.value), csvText(g.footprint), g.mount, g.qty, g.unitCost.toFixed(2), g.lineCost.toFixed(2)]);
  }
  return rows.map((r) => r.join(',')).join('\n') + '\n';
}

export function generateCentroidCSV(project) {
  const rows = [['Designator', 'Mid X (mm)', 'Mid Y (mm)', 'Layer', 'Rotation', 'Package']];
  for (const c of project.components || []) {
    const fp = FOOTPRINTS[c.type];
    if (!fp || fp.mount === 'MECH') continue;
    const yBottomLeft = roundMm(project.board.height - c.y);
    rows.push([
      c.ref,
      roundMm(c.x).toFixed(3),
      yBottomLeft.toFixed(3),
      c.side === 'B' ? 'Bottom' : 'Top',
      (c.rot || 0).toFixed(1),
      `"${fp.label}"`,
    ]);
  }
  return rows.map((r) => r.join(',')).join('\n') + '\n';
}

/** Format millimeter value as Gerber 4.4 integer string (units = mm, 4 decimal places). */
function fmtGerberCoord(mm) {
  return Math.round(mm * 10000).toString();
}

function buildGerberHeader(layerName, board) {
  return [
    `G04 PCB Maker Studio - ${String(board.title || 'Custom PCB').replace(/[^a-zA-Z0-9 ._-]/g,'_')} Rev ${String(board.rev || '1.0').replace(/[^a-zA-Z0-9 ._-]/g,'_')} - Layer ${layerName}*`,
    'G04 Generated in ClassroomOS (units: mm, format 4.4, bottom-left origin)*',
    '%FSLAX44Y44*%',
    '%MOMM*%',
    '%LPD*%',
  ];
}

function roundedRectPoints(w, h, r) {
  const cr = Math.max(0, Math.min(r, w / 2 - 0.1, h / 2 - 0.1));
  if (cr < 0.05) {
    return [
      { x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }, { x: 0, y: 0 },
    ];
  }
  const pts = [];
  const corners = [
    { cx: cr, cy: cr, start: 180, end: 270 },
    { cx: w - cr, cy: cr, start: 270, end: 360 },
    { cx: w - cr, cy: h - cr, start: 0, end: 90 },
    { cx: cr, cy: h - cr, start: 90, end: 180 },
  ];
  for (const k of corners) {
    for (let s = 0; s <= 4; s++) {
      const a = ((k.start + ((k.end - k.start) * s) / 4) * Math.PI) / 180;
      pts.push({ x: roundMm(k.cx + cr * Math.cos(a)), y: roundMm(k.cy + cr * Math.sin(a)) });
    }
  }
  pts.push(pts[0]);
  return pts;
}

// CAM geometry uses the actual exported aperture orientation. A round/oval
// aperture is a point/line swept by a disk. Rectangles retain their corners.
function aperture(p) {
  const swap = Math.abs(p.rot % 180) === 90;
  const w = (swap ? p.h : p.w) / 2, h = (swap ? p.w : p.h) / 2;
  const radius = p.shape === 'rect' ? 0 : Math.min(w,h);
  return { x:p.x, y:p.y, dx:w-radius, dy:h-radius, radius };
}

function copperGap(a,b) {
  if (a.seg && b.seg) return segmentToSegmentDist(a.seg.a,a.seg.b,b.seg.a,b.seg.b) - (a.seg.width+b.seg.width)/2;
  if (b.seg) return copperGap(b,a);
  const q = b.geometry;
  if (!a.seg) {
    const p = a.geometry;
    return Math.hypot(Math.max(0,Math.abs(p.x-q.x)-p.dx-q.dx),Math.max(0,Math.abs(p.y-q.y)-p.dy-q.dy))-p.radius-q.radius;
  }
  const {x,y,dx,dy,radius} = q;
  const inside = p => Math.abs(p.x-x)<=dx && Math.abs(p.y-y)<=dy;
  const {a:start,b:end,width} = a.seg;
  if (inside(start) || inside(end)) return -radius-width/2;
  const corners = [{x:x-dx,y:y-dy},{x:x+dx,y:y-dy},{x:x+dx,y:y+dy},{x:x-dx,y:y+dy}];
  return Math.min(...corners.map((c,i)=>segmentToSegmentDist(start,end,c,corners[(i+1)%4])))-radius-width/2;
}

function drillFile(project, hits, plated) {
  const tools = new Map();
  for (const hit of hits) {
    const size = hit.drill.toFixed(3);
    if (!tools.has(size)) tools.set(size,[]);
    tools.get(size).push(hit);
  }
  const lines = ['M48', '; PCB Maker Studio ' + (plated ? 'PTH' : 'NPTH'), 'METRIC,TZ'];
  let i = 0;
  for (const size of tools.keys()) lines.push('T'+(++i)+'C'+size);
  lines.push('%');
  i = 0;
  for (const group of tools.values()) {
    lines.push('T'+(++i));
    for (const p of group) lines.push('X'+p.x.toFixed(3)+'Y'+(project.board.height-p.y).toFixed(3));
  }
  return [...lines,'M30',''].join('\n');
}

export function fabricationReview(project) {
  const {board,components,traces,vias} = project;
  const rules = {...DEFAULT_DESIGN_RULES,...project.rules};
  const pads = getAllPads(project);
  const plated = [...pads.filter(p=>p.drill>0 && p.shape!=='npth'), ...vias];
  const mechanical = pads.filter(p=>p.shape==='npth');
  const issues = runDRC(project).issues.filter(i=>!['UNROUTED','PAD_CLEARANCE'].includes(i.code));
  const flag = (code,message,p,severity='error') => issues.push({code,message,severity,x:p?.x,y:p?.y,net:p?.net});
  const strict = computeConnectivity(project,true);
  for (const r of strict.ratsnest) issues.push({
    severity:'error', code:'OPEN', wire:r, net:r.net, x:r.x1, y:r.y1,
    message:r.net+' · Route '+r.ref1+' to '+r.ref2+' with copper. Check both layers.',
  });
  if (board.groundPour) flag('POUR','Ground pour is a preview only. Export checks use explicit copper.',null,'warning');
  if (project.silkTexts?.length || components.some(c=>c.side==='B')) flag('SILK','Only front component outlines are exported. Review omitted labels and back artwork.',null,'warning');
  if (!pads.some(p=>p.shape!=='npth')) flag('EMPTY','No electrical pads. Add parts before ordering a circuit board.',null,'warning');
  const refs = new Set();
  for (const c of components) {
    const ref = c.ref.trim().toUpperCase();
    if (!ref || refs.has(ref)) flag('REFERENCE','Give each part a unique reference. Check '+(ref || 'blank reference')+'.',c);
    refs.add(ref);
    if (c.rot % 90 && FOOTPRINTS[c.type]?.pads.some(p=>p.shape==='rect'||p.shape==='oval')) flag('ROTATION',c.ref+' needs a quarter-turn orientation for CAM export.',c);
    for (const group of FOOTPRINTS[c.type]?.internalGroups || []) {
      const nets = new Set(pads.filter(p=>p.compId===c.id && group.includes(p.padNum) && p.net).map(p=>p.net));
      if (nets.size>1) flag('BRIDGE',c.ref+' internally connects different nets. Check pins '+group.join(', ')+'.',c);
    }
  }
  const outline = roundedRectPoints(board.width,board.height,board.cornerRadius ?? 2);
  function edge(p,radius,label) {
    const at = {x:p.x,y:p.y};
    if (at.x<0 || at.y<0 || at.x>board.width || at.y>board.height || outline.slice(1).some((b,i)=>{
      const a = outline[i];
      return (b.x-a.x)*(at.y-a.y)-(b.y-a.y)*(at.x-a.x) < (radius+rules.minEdgeClearance-1e-6)*Math.hypot(b.x-a.x,b.y-a.y);
    })) flag('EDGE_GAP',label+' needs '+rules.minEdgeClearance+' mm from the routed edge.',p);
  }
  const features = [...pads,...vias].map(p=>{
    const label = p.compId ? p.ref+'.'+p.padNum : 'Via '+p.id;
    const geometry = p.compId ? aperture(p) : {x:p.x,y:p.y,dx:0,dy:0,radius:p.outer/2};
    if (p.shape==='npth') geometry.radius=p.drill/2;
    const {dx,dy,radius} = geometry;
    const before = issues.length;
    for (const sx of [-1,1]) for (const sy of [-1,1]) {
      if (before===issues.length) edge({x:p.x+sx*dx,y:p.y+sy*dy,net:p.net},radius,label);
    }
    if (!p.compId && p.outer<rules.minViaOuter) flag('VIA_SIZE',label+' needs an outer diameter of at least '+rules.minViaOuter+' mm.',p);
    if (p.drill>0 || !p.compId) {
      if (!(p.drill>=rules.minDrill)) flag('DRILL',label+' needs at least a '+rules.minDrill+' mm drill.',p);
      if (p.shape!=='npth' && (Math.min(p.w ?? p.outer,p.h ?? p.outer)-p.drill)/2 < 0.1-1e-6)
        flag('RING',label+' has less than 0.10 mm copper around its drill. Enlarge the pad or via.',p);
    }
    return {p,label,geometry,layer:p.smd?p.side:null};
  });
  for (const [i,a] of features.entries()) for (let j=0;j<i;j++) {
    const b=features[j];
    if (a.layer && b.layer && a.layer!==b.layer) continue;
    const dist=Math.hypot(a.p.x-b.p.x,a.p.y-b.p.y);
    if (a.p.drill && b.p.drill && dist <= (a.p.drill+b.p.drill)/2) flag('DRILL_OVERLAP',a.label+' and '+b.label+' have overlapping drills.',a.p);
    if (a.p.net && a.p.net===b.p.net && a.p.shape!=='npth' && b.p.shape!=='npth') continue;
    if (copperGap(a,b)<rules.minClearance-1e-6) flag('PAD_GAP','Separate '+a.label+' and '+b.label+' by at least '+rules.minClearance+' mm.',a.p);
  }
  for (const t of traces) {
    if (t.points.length<2 || !t.points.some(p=>p.x!==t.points[0].x || p.y!==t.points[0].y) || t.width<rules.minTraceWidth) flag('TRACE_SIZE',t.id+' needs two points and at least '+rules.minTraceWidth+' mm width.',t.points[0]);
    if (!t.net) flag('UNNAMED',t.id+' has no net. Verify its purpose.',t.points[0],'warning');
    for (const point of t.points) edge(point,t.width/2,t.id);
  }
  for (const seg of expandTraceSegments(project)) for (const f of features) {
    if (f.layer && !seg.layer.startsWith(f.layer)) continue;
    if (seg.net && f.p.net===seg.net && f.p.shape!=='npth') continue;
    if (copperGap({seg},f)<rules.minClearance-1e-6) flag('TRACE_GAP',seg.traceId+' needs more clearance from '+f.label+'.',f.p);
  }
  const rank = {error:0,warning:1,info:2};
  issues.sort((a,b)=>rank[a.severity]-rank[b.severity]);
  const errors = issues.filter(i=>i.severity==='error').length;
  const warnings = issues.filter(i=>i.severity==='warning').length;
  const report = [
    board.title+' · Rev '+board.rev, errors+' errors · '+warnings+' warnings',
    board.width+' × '+board.height+' mm · '+plated.length+' plated drills · '+mechanical.length+' unplated drills',
    'Minimums (mm) — trace '+rules.minTraceWidth+', gap '+rules.minClearance+', edge '+rules.minEdgeClearance+', drill '+rules.minDrill+', annular ring 0.10.',
    'Educational preflight. Check the files in a CAM viewer and confirm tolerances with the fabricator.',
    ...issues.map(i=>i.severity.toUpperCase()+' ['+i.code+'] '+i.message+(Number.isFinite(i.x)?' ('+roundMm(i.x)+', '+roundMm(i.y)+' mm from top left)':'')),
  ].join('\n')+'\n';
  return {issues,errors,warnings,report,plated,mechanical,open:strict.ratsnest};
}

/** Generate complete RS-274X Gerber & Excellon Drill fileset for manufacturing preview/export. */
export function generateManufacturingFiles(project) {
  const board = project.board;
  const W = board.width;
  const H = board.height;
  const pads = getAllPads(project);
  const vias = project.vias || [];

  const buildCopperOrMask = (layer, isMask = false) => {
    const lines = buildGerberHeader(isMask ? layer.replace('.Cu','.Mask') : layer, board);
    const apertures = new Map();
    let nextD = 10;
    const getAp = (def) => {
      if (!apertures.has(def)) apertures.set(def, nextD++);
      return apertures.get(def);
    };
    const body = [];
    const expansion = isMask ? 0.1 : 0.0;

    // Pads
    for (const p of pads) {
      if (p.shape === 'npth') continue;
      if (p.smd && (p.side === 'B' ? 'B.Cu' : 'F.Cu') !== (layer.startsWith('B') ? 'B.Cu' : 'F.Cu')) continue;
      const swap = Math.abs(p.rot % 180) === 90;
      const pw = roundMm((swap ? p.h : p.w) + expansion);
      const ph = roundMm((swap ? p.w : p.h) + expansion);
      const def = p.shape === 'circle'
        ? `C,${pw.toFixed(4)}`
        : (p.shape === 'oval' ? `O,${pw.toFixed(4)}X${ph.toFixed(4)}` : `R,${pw.toFixed(4)}X${ph.toFixed(4)}`);
      const dCode = getAp(def);
      const gx = fmtGerberCoord(p.x);
      const gy = fmtGerberCoord(H - p.y);
      body.push(`D${dCode}*`);
      body.push(`X${gx}Y${gy}D03*`);
    }

    // Vias & Traces (copper layers only)
    if (!isMask) {
      for (const v of vias) {
        const dCode = getAp(`C,${(v.outer || 0.6).toFixed(4)}`);
        body.push(`D${dCode}*`);
        body.push(`X${fmtGerberCoord(v.x)}Y${fmtGerberCoord(H - v.y)}D03*`);
      }
      for (const tr of project.traces || []) {
        if (tr.layer !== layer) continue;
        const pts = tr.points || [];
        if (pts.length < 2) continue;
        const dCode = getAp(`C,${(Number(tr.width) || 0.3).toFixed(4)}`);
        body.push(`D${dCode}*`);
        body.push(`X${fmtGerberCoord(pts[0].x)}Y${fmtGerberCoord(H - pts[0].y)}D02*`);
        for (let i = 1; i < pts.length; i++) {
          body.push(`X${fmtGerberCoord(pts[i].x)}Y${fmtGerberCoord(H - pts[i].y)}D01*`);
        }
      }
    }

    for (const [def, code] of apertures.entries()) {
      lines.push(`%ADD${code}${def}*%`);
    }
    lines.push(...body, 'M02*');
    return lines.join('\n') + '\n';
  };

  // Edge.Cuts outline
  const edgeLines = buildGerberHeader('Edge.Cuts', board);
  edgeLines.push('%ADD10C,0.1000*%');
  edgeLines.push('D10*');
  const outline = roundedRectPoints(W, H, board.cornerRadius ?? 2);
  edgeLines.push(`X${fmtGerberCoord(outline[0].x)}Y${fmtGerberCoord(H - outline[0].y)}D02*`);
  for (let i = 1; i < outline.length; i++) {
    edgeLines.push(`X${fmtGerberCoord(outline[i].x)}Y${fmtGerberCoord(H - outline[i].y)}D01*`);
  }
  edgeLines.push('M02*');

  // F.SilkS component boxes
  const silkLines = buildGerberHeader('F.SilkS', board);
  silkLines.push('%ADD10C,0.1500*%');
  silkLines.push('D10*');
  for (const c of project.components || []) {
    if (c.side === 'B') continue;
    const b = getComponentBounds(c);
    silkLines.push(`X${fmtGerberCoord(b.minX)}Y${fmtGerberCoord(H - b.minY)}D02*`);
    silkLines.push(`X${fmtGerberCoord(b.maxX)}Y${fmtGerberCoord(H - b.minY)}D01*`);
    silkLines.push(`X${fmtGerberCoord(b.maxX)}Y${fmtGerberCoord(H - b.maxY)}D01*`);
    silkLines.push(`X${fmtGerberCoord(b.minX)}Y${fmtGerberCoord(H - b.maxY)}D01*`);
    silkLines.push(`X${fmtGerberCoord(b.minX)}Y${fmtGerberCoord(H - b.minY)}D01*`);
  }
  silkLines.push('M02*');

  const review = fabricationReview(project);
  const slug = String(board.title || 'custom-pcb').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom-pcb';
  return {
    slug, review,
    files: {
      [`${slug}-F_Cu.gtl`]: buildCopperOrMask('F.Cu', false),
      [`${slug}-B_Cu.gbl`]: buildCopperOrMask('B.Cu', false),
      [`${slug}-F_Mask.gts`]: buildCopperOrMask('F.Cu', true),
      [`${slug}-B_Mask.gbs`]: buildCopperOrMask('B.Cu', true),
      [`${slug}-F_SilkS.gto`]: silkLines.join('\n') + '\n',
      [`${slug}-Edge_Cuts.gm1`]: edgeLines.join('\n') + '\n',
      [`${slug}-PTH.drl`]: drillFile(project, review.plated, true),
      ...(review.mechanical.length ? { [`${slug}-NPTH.drl`]: drillFile(project, review.mechanical, false) } : {}),
      [`${slug}-Preflight.txt`]: review.report,
      [`${slug}-BOM.csv`]: generateBOMCSV(project),
      [`${slug}-PickAndPlace.csv`]: generateCentroidCSV(project),
    },
  };
}

/** Pure-JS STORE-method ZIP writer (zero external dependencies, browser & Node compatible). */
const CRC32_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipBytes(fileMap) {
  const enc = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const [name, content] of Object.entries(fileMap)) {
    const nameBytes = enc.encode(name);
    const data = typeof content === 'string' ? enc.encode(content) : content;
    const crc = crc32(data);

    const lh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true); // store (uncompressed)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);

    const ch = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    ch.set(nameBytes, 46);

    localParts.push(lh, data);
    centralParts.push(ch);
    offset += lh.length + data.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, centralParts.length, true);
  ev.setUint16(10, centralParts.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const total = offset + centralSize + eocd.length;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const p of [...localParts, ...centralParts, eocd]) {
    out.set(p, pos);
    pos += p.length;
  }
  return out;
}

/** Export a clean SVG snapshot for pitch decks / documentation. */
export function exportBoardSVG(project) {
  const b = project.board;
  const mask = SOLDER_MASK_COLORS.find((c) => c.id === b.solderMask) || SOLDER_MASK_COLORS[0];
  const finish = SURFACE_FINISHES.find((f) => f.id === b.finish) || SURFACE_FINISHES[0];
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pad = 4;
  const lines = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${b.width + pad * 2} ${b.height + pad * 2}" width="${(b.width + pad * 2) * 8}" height="${(b.height + pad * 2) * 8}">`,
    `  <title>${esc(b.title || 'Custom PCB')} Rev ${esc(b.rev || '1.0')}</title>`,
    `  <rect x="0" y="0" width="${b.width}" height="${b.height}" rx="${b.cornerRadius || 2}" fill="${mask.hex}" stroke="#d4af37" stroke-width="0.2"/>`,
  ];
  for (const tr of project.traces || []) {
    if (!tr.points || tr.points.length < 2) continue;
    const pts = tr.points.map((p) => `${p.x},${p.y}`).join(' ');
    const color = tr.layer === 'B.Cu' ? '#2c72b8' : mask.trace;
    lines.push(`  <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="${tr.width || 0.3}" stroke-linecap="round" stroke-linejoin="round" opacity="${tr.layer === 'B.Cu' ? 0.55 : 0.95}"/>`);
  }
  const silkColor = b.solderMask === 'white' ? '#1f2933' : '#f4f6f8';
  for (const c of project.components || []) {
    const fp = FOOTPRINTS[c.type];
    if (!fp) continue;
    if (c.type !== 'mount_m3') {
      lines.push(`  <g transform="translate(${c.x},${c.y}) rotate(${c.rot || 0})">`);
      lines.push(`    <rect x="${-fp.bodyW / 2}" y="${-fp.bodyH / 2}" width="${fp.bodyW}" height="${fp.bodyH}" rx="0.4" fill="none" stroke="${silkColor}" stroke-width="0.18"/>`);
      lines.push(`    <text x="0" y="${-fp.bodyH / 2 - 0.6}" text-anchor="middle" font-family="monospace" font-size="1.5" fill="${silkColor}">${esc(c.ref)}</text>`);
      lines.push('  </g>');
    }
  }
  for (const p of getAllPads(project)) {
    if (p.shape === 'npth') {
      lines.push(`  <circle cx="${p.x}" cy="${p.y}" r="${p.drill / 2}" fill="#1a1d21" stroke="${finish.padHex}" stroke-width="0.2"/>`);
      continue;
    }
    if (p.shape === 'circle') {
      lines.push(`  <circle cx="${p.x}" cy="${p.y}" r="${p.w / 2}" fill="${finish.padHex}"/>`);
    } else {
      lines.push(`  <rect x="${p.x - p.w / 2}" y="${p.y - p.h / 2}" width="${p.w}" height="${p.h}" rx="${p.shape === 'oval' ? 0.5 : 0.15}" transform="rotate(${p.rot || 0} ${p.x} ${p.y})" fill="${finish.padHex}"/>`);
    }
    if (p.drill > 0) lines.push(`  <circle cx="${p.x}" cy="${p.y}" r="${p.drill / 2}" fill="#1a1d21"/>`);
  }
  for (const v of project.vias || []) {
    lines.push(`  <circle cx="${v.x}" cy="${v.y}" r="${(v.outer || 0.6) / 2}" fill="${finish.padHex}"/>`);
    lines.push(`  <circle cx="${v.x}" cy="${v.y}" r="${(v.drill || 0.3) / 2}" fill="#1a1d21"/>`);
  }
  for (const t of project.silkTexts || []) {
    lines.push(`  <text x="${t.x}" y="${t.y}" font-family="monospace" font-size="${t.size || 2.2}" font-weight="700" fill="${silkColor}">${esc(t.text)}</text>`);
  }
  lines.push('</svg>');
  return lines.join('\n') + '\n';
}

export function serializeProject(project) {
  return JSON.stringify(project, null, 2);
}

/** A saved number, or the fallback only when there isn't one: 0 is a real position. */
const savedNumber = (value, fallback) => (value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) ? Number(value) : fallback);

export function parseProject(jsonStr) {
  const data = JSON.parse(jsonStr);
  if (!data || !data.board || !Array.isArray(data.components)) {
    throw new Error('Invalid PCB project file: missing board or components array.');
  }
  for (const c of data.components) {
    if (!Object.hasOwn(FOOTPRINTS,c.type)) throw new Error('Unknown footprint '+c.type+'. Open this file in a compatible PCB Maker version.');
  }
  return {
    version: 1,
    board: {
      title: String(data.board.title || 'Custom PCB'),
      rev: String(data.board.rev || '1.0'),
      width: Math.max(15, Math.min(200, Number(data.board.width) || 60)),
      height: Math.max(15, Math.min(160, Number(data.board.height) || 40)),
      cornerRadius: Math.max(0, Math.min(12, savedNumber(data.board.cornerRadius, 2))),
      solderMask: SOLDER_MASK_COLORS.some((m) => m.id === data.board.solderMask) ? data.board.solderMask : 'green',
      finish: SURFACE_FINISHES.some((f) => f.id === data.board.finish) ? data.board.finish : 'enig',
      groundPour: Boolean(data.board.groundPour),
      copperOz: Number(data.board.copperOz) === 2 ? 2 : 1,
    },
    rules: { ...DEFAULT_DESIGN_RULES, ...(data.rules || {}) },
    components: data.components.map((c, idx) => ({
      id: String(c.id || `c${idx + 1}`),
      ref: String(c.ref || `X${idx + 1}`),
      type: c.type,
      value: String(c.value || ''),
      x: savedNumber(c.x, 10),
      y: savedNumber(c.y, 10),
      rot: Number(c.rot) || 0,
      side: c.side === 'B' ? 'B' : 'F',
      padNets: { ...(c.padNets || {}) },
      ...(c.sheet && [c.sheet.x, c.sheet.y].every(v => Number.isFinite(v) && v >= 0 && v <= 30000)
        ? { sheet: { x: c.sheet.x, y: c.sheet.y } } : {}),
    })),
    traces: Array.isArray(data.traces) ? data.traces.map((t, idx) => ({
      id: String(t.id || `t${idx + 1}`),
      layer: t.layer === 'B.Cu' ? 'B.Cu' : 'F.Cu',
      width: Math.max(0.15, Math.min(4, Number(t.width) || 0.3)),
      net: String(t.net || ''),
      points: Array.isArray(t.points) ? t.points.map((p) => ({ x: roundMm(Number(p.x) || 0), y: roundMm(Number(p.y) || 0) })) : [],
    })) : [],
    vias: Array.isArray(data.vias) ? data.vias.map((v, idx) => ({
      id: String(v.id || `v${idx + 1}`),
      x: roundMm(Number(v.x) || 0),
      y: roundMm(Number(v.y) || 0),
      drill: Math.max(0.2, Number(v.drill) || 0.3),
      outer: Math.max(0.4, Number(v.outer) || 0.6),
      net: String(v.net || ''),
    })) : [],
    silkTexts: Array.isArray(data.silkTexts) ? data.silkTexts.map((s, idx) => ({
      id: String(s.id || `s${idx + 1}`),
      x: roundMm(Number(s.x) || 0),
      y: roundMm(Number(s.y) || 0),
      text: String(s.text || ''),
      size: Math.max(1, Math.min(10, Number(s.size) || 2.0)),
      rot: Number(s.rot) || 0,
      layer: s.layer === 'B.SilkS' ? 'B.SilkS' : 'F.SilkS',
    })) : [],
    // Parts of the outer shell (pcb-maker-shell.mjs): where each one sits. The 3D models are kept beside the project.
    shells: Array.isArray(data.shells) ? data.shells.filter((e) => /^m[0-9a-z]{6,20}$/.test(e?.asset)).slice(0, 4).map((e, idx) => ({
      id: `e${idx + 1}`,
      asset: String(e.asset),
      name: String(e.name || `Shell ${idx + 1}`).slice(0, 60),
      unit: ['mm', 'cm', 'in', 'm'].includes(e.unit) ? e.unit : 'mm',
      x: roundMm(savedNumber(e.x, 0)),
      y: roundMm(savedNumber(e.y, 0)),
      z: roundMm(savedNumber(e.z, 0)),
      rx: savedNumber(e.rx, 0),
      ry: savedNumber(e.ry, 0),
      rz: savedNumber(e.rz, 0),
      solid: Math.max(10, Math.min(100, savedNumber(e.solid, 35))),
      hidden: e.hidden === true,
    })) : [],
  };
}

/** Built-in startup hardware presets — real custom PCB layouts students can explore, edit, and export! */
export const PRESETS = {
  smart_plant: {
    label: 'Smart Plant Sensor (ESP32 IoT)',
    summary: 'Wi-Fi soil & climate sensor node with USB-C, 3.3V regulator, decoupling caps, I2C header, status LED, and reset switch.',
    project: {
      version: 1,
      board: {
        title: 'SPROUT-SENSE',
        rev: '1.2',
        width: 72,
        height: 46,
        cornerRadius: 3,
        solderMask: 'green',
        finish: 'enig',
        groundPour: true,
        copperOz: 1,
      },
      rules: { ...DEFAULT_DESIGN_RULES },
      components: [
        { id: 'h1', ref: 'H1', type: 'mount_m3', value: 'M3', x: 4, y: 4, rot: 0, side: 'F', padNets: {} },
        { id: 'h2', ref: 'H2', type: 'mount_m3', value: 'M3', x: 68, y: 4, rot: 0, side: 'F', padNets: {} },
        { id: 'h3', ref: 'H3', type: 'mount_m3', value: 'M3', x: 4, y: 42, rot: 0, side: 'F', padNets: {} },
        { id: 'h4', ref: 'H4', type: 'mount_m3', value: 'M3', x: 68, y: 42, rot: 0, side: 'F', padNets: {} },
        { id: 'j1', ref: 'J1', type: 'usbc', value: 'USB-C', x: 4.5, y: 23, rot: -90, side: 'F', padNets: { A1: 'GND', B1: 'GND', S1: 'GND', S2: 'GND', A4: '+5V', B4: '+5V', A6: '', A7: '' } },
        { id: 'u2', ref: 'U2', type: 'ams1117', value: 'AMS1117-3.3', x: 18, y: 23, rot: -90, side: 'F', padNets: { '1': 'GND', '2': '+3V3', '3': '+5V', '4': '+3V3' } },
        { id: 'c1', ref: 'C1', type: 'c_elec', value: '100µF', x: 14, y: 12, rot: 0, side: 'F', padNets: { '1': '+5V', '2': 'GND' } },
        { id: 'c2', ref: 'C2', type: 'c_0805', value: '100nF', x: 25, y: 16, rot: 90, side: 'F', padNets: { '1': '+3V3', '2': 'GND' } },
        { id: 'u1', ref: 'U1', type: 'esp32_wroom', value: 'ESP32-WROOM', x: 42, y: 21, rot: 0, side: 'F', padNets: { '1': 'GND', '2': '+3V3', '3': 'EN', '4': '', '5': '', '6': '', '7': 'LED1', '8': 'GND', '9': 'SDA', '10': 'SCL', '11': '', '12': '', '13': '', '14': '', '15': '', '16': 'GND' } },
        { id: 'sw1', ref: 'SW1', type: 'sw_tact', value: 'RESET', x: 24, y: 35, rot: 0, side: 'F', padNets: { '1': 'EN', '2': 'EN', '3': 'GND', '4': 'GND' } },
        { id: 'r1', ref: 'R1', type: 'r_0805', value: '330Ω', x: 34, y: 38, rot: 0, side: 'F', padNets: { '1': 'LED1', '2': 'LED_A' } },
        { id: 'd1', ref: 'D1', type: 'led_0805', value: 'GREEN', x: 42, y: 38, rot: 0, side: 'F', padNets: { '1': 'LED_A', '2': 'GND' } },
        { id: 'j2', ref: 'J2', type: 'hdr_1x4', value: 'I2C SOIL', x: 62, y: 25, rot: 90, side: 'F', padNets: { '1': '+3V3', '2': 'GND', '3': 'SDA', '4': 'SCL' } },
      ],
      traces: [
        // +5V USB-C (route around A6/A7 data pins!) -> C1 -> U2.IN
        { id: 't1', layer: 'F.Cu', width: 0.6, net: '+5V', points: [{ x: 7.3, y: 24.6 }, { x: 9.2, y: 24.6 }, { x: 9.2, y: 21.4 }, { x: 7.3, y: 21.4 }] },
        { id: 't2', layer: 'F.Cu', width: 0.6, net: '+5V', points: [{ x: 9.2, y: 21.4 }, { x: 9.2, y: 15.53 }, { x: 12.73, y: 12 }] },
        { id: 't3', layer: 'F.Cu', width: 0.6, net: '+5V', points: [{ x: 12.73, y: 12 }, { x: 12.73, y: 18.0 }, { x: 15.43, y: 20.7 }, { x: 21.0, y: 20.7 }] },
        // +3V3 U2.TAB(15,23) -> U2.OUT(21,23) on B.Cu under +5V? No, U2 is clean horizontally!
        { id: 't4', layer: 'F.Cu', width: 0.6, net: '+3V3', points: [{ x: 15.0, y: 23.0 }, { x: 21.0, y: 23.0 }] },
        { id: 't5', layer: 'F.Cu', width: 0.6, net: '+3V3', points: [{ x: 21.0, y: 23.0 }, { x: 22.8, y: 23.0 }, { x: 22.8, y: 15.0 }, { x: 25.0, y: 15.0 }] },
        { id: 't6', layer: 'F.Cu', width: 0.5, net: '+3V3', points: [{ x: 25.0, y: 15.0 }, { x: 28.0, y: 15.0 }, { x: 31.46, y: 18.46 }, { x: 33.5, y: 18.46 }] },
        { id: 't7', layer: 'B.Cu', width: 0.6, net: '+3V3', points: [{ x: 25.0, y: 15.0 }, { x: 31.19, y: 15.0 }, { x: 37.38, y: 21.19 }, { x: 62.0, y: 21.19 }] },
        // EN reset switch (27.25,32.75) -> U1.3 (33.5,19.73)
        { id: 't8', layer: 'F.Cu', width: 0.3, net: 'EN', points: [{ x: 27.25, y: 32.75 }, { x: 29.8, y: 30.2 }, { x: 29.8, y: 20.6 }, { x: 30.67, y: 19.73 }, { x: 33.5, y: 19.73 }] },
        // LED1 U1.7 (33.5,24.81) -> R1.1 (33,38)
        { id: 't9', layer: 'F.Cu', width: 0.3, net: 'LED1', points: [{ x: 33.5, y: 24.81 }, { x: 31.6, y: 24.81 }, { x: 31.6, y: 36.6 }, { x: 33.0, y: 38.0 }] },
        { id: 't10', layer: 'F.Cu', width: 0.3, net: 'LED_A', points: [{ x: 35.0, y: 38.0 }, { x: 40.95, y: 38.0 }] },
        // I2C SDA (50.5,26.08 -> 62,26.27) & SCL (50.5,24.81 -> 62,28.81 via B.Cu to avoid crossing!)
        { id: 't11', layer: 'F.Cu', width: 0.3, net: 'SDA', points: [{ x: 50.5, y: 26.08 }, { x: 58.0, y: 26.08 }, { x: 58.19, y: 26.27 }, { x: 62.0, y: 26.27 }] },
        { id: 't12', layer: 'F.Cu', width: 0.3, net: 'SCL', points: [{ x: 50.5, y: 24.81 }, { x: 56.0, y: 24.81 }] },
        { id: 't12b', layer: 'B.Cu', width: 0.3, net: 'SCL', points: [{ x: 56.0, y: 24.81 }, { x: 56.0, y: 28.81 }, { x: 62.0, y: 28.81 }] },
        // GND star tie-ins via B.Cu copper pour vias
        { id: 't13', layer: 'F.Cu', width: 0.5, net: 'GND', points: [{ x: 7.3, y: 26.2 }, { x: 6.1, y: 27.4 }, { x: 3.4, y: 27.4 }] },
        { id: 't14', layer: 'F.Cu', width: 0.5, net: 'GND', points: [{ x: 7.3, y: 19.8 }, { x: 6.1, y: 18.6 }, { x: 3.4, y: 18.6 }] },
        { id: 't15', layer: 'F.Cu', width: 0.5, net: 'GND', points: [{ x: 21.0, y: 25.3 }, { x: 21.0, y: 28.5 }] },
        { id: 't16', layer: 'F.Cu', width: 0.5, net: 'GND', points: [{ x: 25.0, y: 17.0 }, { x: 27.5, y: 17.0 }] },
        { id: 't17', layer: 'F.Cu', width: 0.5, net: 'GND', points: [{ x: 33.5, y: 17.19 }, { x: 31.2, y: 17.19 }] },
        { id: 't18', layer: 'F.Cu', width: 0.5, net: 'GND', points: [{ x: 33.5, y: 26.08 }, { x: 36.2, y: 26.08 }] },
        { id: 't19', layer: 'F.Cu', width: 0.5, net: 'GND', points: [{ x: 43.05, y: 38.0 }, { x: 46.0, y: 38.0 }] },
        { id: 't20', layer: 'F.Cu', width: 0.5, net: 'GND', points: [{ x: 50.5, y: 17.19 }, { x: 53.0, y: 17.19 }] },
      ],
      vias: [
        { id: 'v1', x: 25.0, y: 15.0, drill: 0.3, outer: 0.6, net: '+3V3' },
        { id: 'v2', x: 56.0, y: 24.81, drill: 0.3, outer: 0.6, net: 'SCL' },
        { id: 'v3', x: 21.0, y: 28.5, drill: 0.3, outer: 0.6, net: 'GND' },
        { id: 'v4', x: 27.5, y: 17.0, drill: 0.3, outer: 0.6, net: 'GND' },
        { id: 'v5', x: 31.2, y: 17.19, drill: 0.3, outer: 0.6, net: 'GND' },
        { id: 'v6', x: 36.2, y: 26.08, drill: 0.3, outer: 0.6, net: 'GND' },
        { id: 'v7', x: 46.0, y: 38.0, drill: 0.3, outer: 0.6, net: 'GND' },
        { id: 'v8', x: 53.0, y: 17.19, drill: 0.3, outer: 0.6, net: 'GND' },
      ],
      silkTexts: [
        { id: 's1', x: 10, y: 6.2, text: 'SPROUT-SENSE v1.2', size: 2.6, rot: 0, layer: 'F.SilkS' },
        { id: 's2', x: 35, y: 42.5, text: 'STEAM LAB HARDWARE', size: 1.7, rot: 0, layer: 'F.SilkS' },
        { id: 's3', x: 57, y: 19, text: 'I2C', size: 1.9, rot: 0, layer: 'F.SilkS' },
      ],
    },
  },
  led_badge: {
    label: 'LED Startup Badge (THT Starter)',
    summary: 'Beginner-friendly through-hole keychain badge: LiPo connector, tactile switch, resistors, and dual glowing LEDs.',
    project: {
      version: 1,
      board: {
        title: 'MAKER-BADGE',
        rev: '1.0',
        width: 52,
        height: 36,
        cornerRadius: 6,
        solderMask: 'purple',
        finish: 'enig',
        groundPour: true,
        copperOz: 1,
      },
      rules: { ...DEFAULT_DESIGN_RULES },
      components: [
        { id: 'h1', ref: 'H1', type: 'mount_m3', value: 'M3', x: 6, y: 18, rot: 0, side: 'F', padNets: {} },
        { id: 'j1', ref: 'J1', type: 'jst_ph2', value: 'LiPo 3.7V', x: 13, y: 26, rot: 0, side: 'F', padNets: { '1': 'VBAT', '2': 'GND' } },
        { id: 'sw1', ref: 'SW1', type: 'sw_tact', value: 'GLOW', x: 24, y: 22, rot: 0, side: 'F', padNets: { '1': 'VBAT', '2': 'VBAT', '3': 'SW_OUT', '4': 'SW_OUT' } },
        { id: 'r1', ref: 'R1', type: 'r_axial', value: '220Ω', x: 32, y: 11, rot: 0, side: 'F', padNets: { '1': 'SW_OUT', '2': 'LED1_A' } },
        { id: 'd1', ref: 'D1', type: 'led_5mm', value: 'RED', x: 43, y: 11, rot: 90, side: 'F', padNets: { '1': 'LED1_A', '2': 'GND' } },
        { id: 'r2', ref: 'R2', type: 'r_axial', value: '220Ω', x: 36, y: 25, rot: 0, side: 'F', padNets: { '1': 'SW_OUT', '2': 'LED2_A' } },
        { id: 'd2', ref: 'D2', type: 'led_5mm', value: 'BLUE', x: 45, y: 25, rot: 90, side: 'F', padNets: { '1': 'LED2_A', '2': 'GND' } },
      ],
      traces: [
        { id: 't1', layer: 'F.Cu', width: 0.8, net: 'VBAT', points: [{ x: 12, y: 26 }, { x: 12, y: 19.75 }, { x: 20.75, y: 19.75 }] },
        { id: 't2', layer: 'F.Cu', width: 0.4, net: 'SW_OUT', points: [{ x: 27.25, y: 24.25 }, { x: 29.5, y: 24.25 }, { x: 29.5, y: 12.31 }, { x: 28.19, y: 11 }] },
        { id: 't3', layer: 'F.Cu', width: 0.4, net: 'SW_OUT', points: [{ x: 29.5, y: 24.25 }, { x: 30.25, y: 25 }, { x: 32.19, y: 25 }] },
        { id: 't4', layer: 'F.Cu', width: 0.4, net: 'LED1_A', points: [{ x: 35.81, y: 11 }, { x: 41.73, y: 11 }, { x: 43, y: 9.73 }] },
        { id: 't5', layer: 'F.Cu', width: 0.4, net: 'LED2_A', points: [{ x: 39.81, y: 25 }, { x: 43.73, y: 25 }, { x: 45, y: 23.73 }] },
        { id: 't6', layer: 'B.Cu', width: 0.6, net: 'GND', points: [{ x: 14, y: 26 }, { x: 31, y: 26 }, { x: 31.5, y: 26.5 }, { x: 44.77, y: 26.5 }, { x: 45, y: 26.27 }] },
        { id: 't7', layer: 'B.Cu', width: 0.6, net: 'GND', points: [{ x: 45, y: 26.27 }, { x: 44.5, y: 26.27 }, { x: 43, y: 24.77 }, { x: 43, y: 12.27 }] },
      ],
      vias: [],
      silkTexts: [
        { id: 's1', x: 8, y: 7, text: 'MAKER-BADGE', size: 2.5, rot: 0, layer: 'F.SilkS' },
        { id: 's2', x: 11, y: 32.5, text: 'REV 1.0 · ENIG', size: 1.7, rot: 0, layer: 'F.SilkS' },
      ],
    },
  },
  macro_synth: {
    label: 'Mini Synth Macro Pad (RP2040)',
    summary: '4-button pocket MIDI/synth startup prototype with RP2040 header, piezo speaker, and pitch potentiometer.',
    project: {
      version: 1,
      board: {
        title: 'POCKET-SYNTH',
        rev: '0.9',
        width: 78,
        height: 54,
        cornerRadius: 4,
        solderMask: 'black',
        finish: 'enig',
        groundPour: true,
        copperOz: 1,
      },
      rules: { ...DEFAULT_DESIGN_RULES },
      components: [
        { id: 'h1', ref: 'H1', type: 'mount_m3', value: 'M3', x: 4.5, y: 4.5, rot: 0, side: 'F', padNets: {} },
        { id: 'h2', ref: 'H2', type: 'mount_m3', value: 'M3', x: 73.5, y: 4.5, rot: 0, side: 'F', padNets: {} },
        { id: 'h3', ref: 'H3', type: 'mount_m3', value: 'M3', x: 4.5, y: 49.5, rot: 0, side: 'F', padNets: {} },
        { id: 'h4', ref: 'H4', type: 'mount_m3', value: 'M3', x: 73.5, y: 49.5, rot: 0, side: 'F', padNets: {} },
        { id: 'u1', ref: 'U1', type: 'mcu_pico', value: 'RP2040-ZERO', x: 39, y: 17, rot: 0, side: 'F', padNets: { '1': '+5V', '2': 'GND', '3': '+3V3', '4': 'K1', '5': 'K2', '6': 'K3', '7': 'K4', '8': '', '9': '', '10': 'BUZZ', '11': 'POT', '12': 'GND' } },
        { id: 'rv1', ref: 'RV1', type: 'pot_9mm', value: '10kΩ PITCH', x: 64, y: 16, rot: 0, side: 'F', padNets: { '1': '+3V3', '2': 'POT', '3': 'GND' } },
        { id: 'bz1', ref: 'BZ1', type: 'piezo', value: 'PIEZO', x: 16, y: 16, rot: 0, side: 'F', padNets: { '1': 'BUZZ', '2': 'GND' } },
        { id: 'sw1', ref: 'SW1', type: 'sw_tact', value: 'DO', x: 16, y: 39, rot: 0, side: 'F', padNets: { '1': 'K1', '2': 'K1', '3': 'GND', '4': 'GND' } },
        { id: 'sw2', ref: 'SW2', type: 'sw_tact', value: 'RE', x: 31, y: 39, rot: 0, side: 'F', padNets: { '1': 'K2', '2': 'K2', '3': 'GND', '4': 'GND' } },
        { id: 'sw3', ref: 'SW3', type: 'sw_tact', value: 'MI', x: 46, y: 39, rot: 0, side: 'F', padNets: { '1': 'K3', '2': 'K3', '3': 'GND', '4': 'GND' } },
        { id: 'sw4', ref: 'SW4', type: 'sw_tact', value: 'SO', x: 61, y: 39, rot: 0, side: 'F', padNets: { '1': 'K4', '2': 'K4', '3': 'GND', '4': 'GND' } },
        { id: 'c1', ref: 'C1', type: 'c_0805', value: '100nF', x: 28, y: 14, rot: 90, side: 'F', padNets: { '1': '+3V3', '2': 'GND' } },
      ],
      traces: [
        { id: 't1', layer: 'F.Cu', width: 0.35, net: 'K1', points: [{ x: 32.65, y: 18.27 }, { x: 29.0, y: 21.92 }, { x: 19.25, y: 31.67 }, { x: 19.25, y: 36.75 }] },
        { id: 't2', layer: 'F.Cu', width: 0.35, net: 'K2', points: [{ x: 32.65, y: 20.81 }, { x: 27.75, y: 25.71 }, { x: 27.75, y: 36.75 }] },
        { id: 't3', layer: 'F.Cu', width: 0.35, net: 'K3', points: [{ x: 32.65, y: 23.35 }, { x: 32.65, y: 26.65 }, { x: 42.75, y: 36.75 }] },
        { id: 't4', layer: 'F.Cu', width: 0.35, net: 'K4', points: [{ x: 45.35, y: 23.35 }, { x: 57.75, y: 35.75 }, { x: 57.75, y: 36.75 }] },
        { id: 't5', layer: 'B.Cu', width: 0.35, net: 'BUZZ', points: [{ x: 45.35, y: 15.73 }, { x: 36.0, y: 6.38 }, { x: 22.37, y: 6.38 }, { x: 12.75, y: 16.0 }] },
        { id: 't6', layer: 'F.Cu', width: 0.35, net: 'POT', points: [{ x: 45.35, y: 13.19 }, { x: 57.39, y: 13.19 }, { x: 64.0, y: 19.8 }] },
        { id: 't7', layer: 'F.Cu', width: 0.5, net: '+3V3', points: [{ x: 32.65, y: 15.73 }, { x: 30.2, y: 13.28 }, { x: 28.28, y: 13.28 }, { x: 28.0, y: 13.0 }] },
        { id: 't8', layer: 'B.Cu', width: 0.6, net: '+3V3', points: [{ x: 32.65, y: 15.73 }, { x: 35.0, y: 18.08 }, { x: 35.0, y: 26.5 }, { x: 54.8, y: 26.5 }, { x: 61.5, y: 19.8 }] },
        { id: 't9', layer: 'F.Cu', width: 0.5, net: 'GND', points: [{ x: 28.0, y: 15.0 }, { x: 28.0, y: 17.5 }] },
      ],
      vias: [
        { id: 'v1', x: 28.0, y: 17.5, drill: 0.3, outer: 0.6, net: 'GND' },
      ],
      silkTexts: [
        { id: 's1', x: 25.5, y: 50.6, text: 'POCKET-SYNTH v0.9', size: 2.3, rot: 0, layer: 'F.SilkS' },
        { id: 's2', x: 14.3, y: 46.2, text: 'DO', size: 2.0, rot: 0, layer: 'F.SilkS' },
        { id: 's3', x: 29.4, y: 46.2, text: 'RE', size: 2.0, rot: 0, layer: 'F.SilkS' },
        { id: 's4', x: 44.5, y: 46.2, text: 'MI', size: 2.0, rot: 0, layer: 'F.SilkS' },
        { id: 's5', x: 59.3, y: 46.2, text: 'SO', size: 2.0, rot: 0, layer: 'F.SilkS' },
      ],
    },
  },
  power_module: {
    label: 'USB-C 3.3V Power Module',
    summary: 'Clean benchtop power supply PCB converting USB-C 5V into regulated 3.3V with indicator LED and screw terminals.',
    project: {
      version: 1,
      board: {
        title: 'VOLT-BLOCK',
        rev: '2.0',
        width: 56,
        height: 36,
        cornerRadius: 2.5,
        solderMask: 'blue',
        finish: 'hasl',
        groundPour: true,
        copperOz: 2,
      },
      rules: { ...DEFAULT_DESIGN_RULES, copperOz: 2 },
      components: [
        { id: 'h1', ref: 'H1', type: 'mount_m3', value: 'M3', x: 4, y: 4, rot: 0, side: 'F', padNets: {} },
        { id: 'h2', ref: 'H2', type: 'mount_m3', value: 'M3', x: 52, y: 4, rot: 0, side: 'F', padNets: {} },
        { id: 'h3', ref: 'H3', type: 'mount_m3', value: 'M3', x: 4, y: 32, rot: 0, side: 'F', padNets: {} },
        { id: 'h4', ref: 'H4', type: 'mount_m3', value: 'M3', x: 52, y: 32, rot: 0, side: 'F', padNets: {} },
        { id: 'j1', ref: 'J1', type: 'usbc', value: 'USB-C', x: 4.5, y: 18, rot: -90, side: 'F', padNets: { A1: 'GND', B1: 'GND', S1: 'GND', S2: 'GND', A4: '+5V', B4: '+5V', A6: '', A7: '' } },
        { id: 'c1', ref: 'C1', type: 'c_elec', value: '100µF', x: 17, y: 18, rot: 0, side: 'F', padNets: { '1': '+5V', '2': 'GND' } },
        { id: 'u1', ref: 'U1', type: 'ams1117', value: 'AMS1117-3.3', x: 28, y: 18, rot: -90, side: 'F', padNets: { '1': 'GND', '2': '+3V3', '3': '+5V', '4': '+3V3' } },
        { id: 'c2', ref: 'C2', type: 'c_0805', value: '10µF', x: 37, y: 12, rot: 0, side: 'F', padNets: { '1': '+3V3', '2': 'GND' } },
        { id: 'r1', ref: 'R1', type: 'r_0805', value: '470Ω', x: 37, y: 24, rot: 0, side: 'F', padNets: { '1': '+3V3', '2': 'LED_A' } },
        { id: 'd1', ref: 'D1', type: 'led_0805', value: 'BLUE', x: 43, y: 24, rot: 0, side: 'F', padNets: { '1': 'LED_A', '2': 'GND' } },
        { id: 'j2', ref: 'J2', type: 'screw_2p', value: '3.3V OUT', x: 48, y: 18, rot: 90, side: 'F', padNets: { '1': '+3V3', '2': 'GND' } },
      ],
      traces: [
        // Route +5V behind J1.A6/A7 data pads via x=9.5
        { id: 't1', layer: 'F.Cu', width: 0.6, net: '+5V', points: [{ x: 7.3, y: 19.6 }, { x: 9.5, y: 19.6 }, { x: 9.5, y: 16.4 }, { x: 7.3, y: 16.4 }] },
        { id: 't2', layer: 'F.Cu', width: 0.8, net: '+5V', points: [{ x: 9.5, y: 18.0 }, { x: 15.73, y: 18.0 }] },
        { id: 't3', layer: 'F.Cu', width: 0.8, net: '+5V', points: [{ x: 15.73, y: 18.0 }, { x: 15.73, y: 14.0 }, { x: 29.3, y: 14.0 }, { x: 31.0, y: 15.7 }] },
        { id: 't4', layer: 'F.Cu', width: 1.0, net: '+3V3', points: [{ x: 25.0, y: 18.0 }, { x: 31.0, y: 18.0 }] },
        { id: 't5', layer: 'F.Cu', width: 0.8, net: '+3V3', points: [{ x: 31.0, y: 18.0 }, { x: 36.0, y: 18.0 }, { x: 36.0, y: 12.0 }] },
        { id: 't6', layer: 'F.Cu', width: 0.6, net: '+3V3', points: [{ x: 36.0, y: 18.0 }, { x: 36.0, y: 24.0 }] },
        { id: 't7', layer: 'F.Cu', width: 1.0, net: '+3V3', points: [{ x: 36.0, y: 18.0 }, { x: 45.46, y: 18.0 }, { x: 48.0, y: 15.46 }] },
        { id: 't8', layer: 'F.Cu', width: 0.4, net: 'LED_A', points: [{ x: 38.0, y: 24.0 }, { x: 41.95, y: 24.0 }] },
        { id: 't9', layer: 'F.Cu', width: 0.6, net: 'GND', points: [{ x: 7.3, y: 14.8 }, { x: 6.1, y: 13.6 }, { x: 3.4, y: 13.6 }] },
        { id: 't10', layer: 'F.Cu', width: 0.6, net: 'GND', points: [{ x: 7.3, y: 21.2 }, { x: 6.1, y: 22.4 }, { x: 3.4, y: 22.4 }] },
        { id: 't11', layer: 'F.Cu', width: 0.6, net: 'GND', points: [{ x: 31.0, y: 20.3 }, { x: 31.0, y: 23.0 }] },
        { id: 't12', layer: 'F.Cu', width: 0.6, net: 'GND', points: [{ x: 38.0, y: 12.0 }, { x: 40.5, y: 12.0 }] },
        { id: 't13', layer: 'F.Cu', width: 0.6, net: 'GND', points: [{ x: 44.05, y: 24.0 }, { x: 48.0, y: 20.54 }] },
      ],
      vias: [
        { id: 'v1', x: 31.0, y: 23.0, drill: 0.3, outer: 0.6, net: 'GND' },
        { id: 'v2', x: 40.5, y: 12.0, drill: 0.3, outer: 0.6, net: 'GND' },
      ],
      silkTexts: [
        { id: 's1', x: 10, y: 6.2, text: 'VOLT-BLOCK 2oz Cu', size: 2.3, rot: 0, layer: 'F.SilkS' },
        { id: 's2', x: 12, y: 31, text: '5V IN -> 3.3V OUT', size: 1.9, rot: 0, layer: 'F.SilkS' },
      ],
    },
  },
  challenge_route: {
    label: 'Challenge: Route the Blink Board',
    summary: 'Practice PCB routing! All parts are placed cleanly — follow the yellow ratsnest airwires and clear the DRC to 0 errors.',
    project: {
      version: 1,
      board: {
        title: 'AT-BLINK',
        rev: '0.1',
        width: 50,
        height: 34,
        cornerRadius: 3,
        solderMask: 'red',
        finish: 'hasl',
        groundPour: true,
        copperOz: 1,
      },
      rules: { ...DEFAULT_DESIGN_RULES },
      components: [
        { id: 'h1', ref: 'H1', type: 'mount_m3', value: 'M3', x: 4, y: 4, rot: 0, side: 'F', padNets: {} },
        { id: 'h2', ref: 'H2', type: 'mount_m3', value: 'M3', x: 46, y: 4, rot: 0, side: 'F', padNets: {} },
        { id: 'j1', ref: 'J1', type: 'jst_ph2', value: '5V IN', x: 9, y: 17, rot: 90, side: 'F', padNets: { '1': '+5V', '2': 'GND' } },
        { id: 'u1', ref: 'U1', type: 'dip8', value: 'ATtiny85', x: 24, y: 17, rot: 0, side: 'F', padNets: { '1': '', '2': '', '3': '', '4': 'GND', '5': 'LED1', '6': '', '7': 'BTN', '8': '+5V' } },
        { id: 'c1', ref: 'C1', type: 'c_0805', value: '100nF', x: 28, y: 7, rot: 0, side: 'F', padNets: { '1': '+5V', '2': 'GND' } },
        { id: 'r1', ref: 'R1', type: 'r_axial', value: '330Ω', x: 37, y: 19, rot: 0, side: 'F', padNets: { '1': 'LED1', '2': 'LED_A' } },
        { id: 'd1', ref: 'D1', type: 'led_5mm', value: 'RED', x: 44, y: 26, rot: 0, side: 'F', padNets: { '1': 'LED_A', '2': 'GND' } },
        { id: 'sw1', ref: 'SW1', type: 'sw_tact', value: 'MODE', x: 14, y: 27, rot: 0, side: 'F', padNets: { '1': 'BTN', '2': 'BTN', '3': 'GND', '4': 'GND' } },
      ],
      traces: [],
      vias: [],
      silkTexts: [
        { id: 's1', x: 12, y: 5.5, text: 'ROUTE ME!', size: 2.3, rot: 0, layer: 'F.SilkS' },
      ],
    },
  },
  blank: {
    label: 'Blank Custom Board',
    summary: 'Fresh 60 × 40 mm FR-4 canvas with 4 corner mounting holes. Invent your own hardware startup board!',
    project: {
      version: 1,
      board: {
        title: 'MY-HARDWARE',
        rev: '1.0',
        width: 60,
        height: 40,
        cornerRadius: 3,
        solderMask: 'green',
        finish: 'enig',
        groundPour: true,
        copperOz: 1,
      },
      rules: { ...DEFAULT_DESIGN_RULES },
      components: [
        { id: 'h1', ref: 'H1', type: 'mount_m3', value: 'M3', x: 4, y: 4, rot: 0, side: 'F', padNets: {} },
        { id: 'h2', ref: 'H2', type: 'mount_m3', value: 'M3', x: 56, y: 4, rot: 0, side: 'F', padNets: {} },
        { id: 'h3', ref: 'H3', type: 'mount_m3', value: 'M3', x: 4, y: 36, rot: 0, side: 'F', padNets: {} },
        { id: 'h4', ref: 'H4', type: 'mount_m3', value: 'M3', x: 56, y: 36, rot: 0, side: 'F', padNets: {} },
      ],
      traces: [],
      vias: [],
      silkTexts: [
        { id: 's1', x: 10, y: 6.2, text: 'MY-HARDWARE v1.0', size: 2.5, rot: 0, layer: 'F.SilkS' },
      ],
    },
  },
};

export const PRESET_ORDER = ['smart_plant', 'led_badge', 'macro_synth', 'power_module', 'challenge_route', 'blank'];

export function clonePreset(key) {
  const entry = PRESETS[key] || PRESETS.smart_plant;
  return JSON.parse(JSON.stringify(entry.project));
}
