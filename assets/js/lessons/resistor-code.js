/* ResistorCode: the color code tables and what a set of bands means, for the Resistor Color Code lesson.
 * No page needed: tests/resistor-code.test.mjs. */
window.ResistorCode = (function () {
  const colors = [
    { key: 'black', label: 'Black', value: 0, color: '#111111' },
    { key: 'brown', label: 'Brown', value: 1, color: '#7c4a21' },
    { key: 'red', label: 'Red', value: 2, color: '#dc2626' },
    { key: 'orange', label: 'Orange', value: 3, color: '#f97316' },
    { key: 'yellow', label: 'Yellow', value: 4, color: '#facc15' },
    { key: 'green', label: 'Green', value: 5, color: '#16a34a' },
    { key: 'blue', label: 'Blue', value: 6, color: '#2563eb' },
    { key: 'violet', label: 'Violet', value: 7, color: '#7c3aed' },
    { key: 'gray', label: 'Gray', value: 8, color: '#94a3b8' },
    { key: 'white', label: 'White', value: 9, color: '#f8fafc' }
  ];

  const multipliers = [
    { key: 'black', label: 'Black ×1', value: 1, color: '#111111' },
    { key: 'brown', label: 'Brown ×10', value: 10, color: '#7c4a21' },
    { key: 'red', label: 'Red ×100', value: 100, color: '#dc2626' },
    { key: 'orange', label: 'Orange ×1k', value: 1000, color: '#f97316' },
    { key: 'yellow', label: 'Yellow ×10k', value: 10000, color: '#facc15' },
    { key: 'green', label: 'Green ×100k', value: 100000, color: '#16a34a' },
    { key: 'blue', label: 'Blue ×1M', value: 1000000, color: '#2563eb' },
    { key: 'violet', label: 'Violet ×10M', value: 10000000, color: '#7c3aed' },
    { key: 'gray', label: 'Gray ×100M', value: 100000000, color: '#94a3b8' },
    { key: 'white', label: 'White ×1G', value: 1000000000, color: '#f8fafc' },
    { key: 'gold', label: 'Gold ×0.1', value: 0.1, color: '#d4af37' },
    { key: 'silver', label: 'Silver ×0.01', value: 0.01, color: '#c0c0c0' }
  ];

  const tolerances = [
    { key: 'gold', label: 'Gold ±5%', value: 5, color: '#d4af37' },
    { key: 'silver', label: 'Silver ±10%', value: 10, color: '#c0c0c0' },
    { key: 'brown', label: 'Brown ±1%', value: 1, color: '#7c4a21' },
    { key: 'red', label: 'Red ±2%', value: 2, color: '#dc2626' },
    { key: 'green', label: 'Green ±0.5%', value: 0.5, color: '#16a34a' },
    { key: 'blue', label: 'Blue ±0.25%', value: 0.25, color: '#2563eb' },
    { key: 'violet', label: 'Violet ±0.1%', value: 0.1, color: '#7c3aed' },
    { key: 'gray', label: 'Gray ±0.05%', value: 0.05, color: '#94a3b8' }
  ];
  const ppmOptions = [
    { key: 'black', label: 'Black 250 ppm/°C', value: 250, color: '#111111' },
    { key: 'green', label: 'Green 20 ppm/°C', value: 20, color: '#16a34a' },
    { key: 'gray', label: 'Gray 1 ppm/°C', value: 1, color: '#94a3b8' },
    { key: 'brown', label: 'Brown 100 ppm/°C', value: 100, color: '#7c4a21' },
    { key: 'red', label: 'Red 50 ppm/°C', value: 50, color: '#dc2626' },
    { key: 'orange', label: 'Orange 15 ppm/°C', value: 15, color: '#f97316' },
    { key: 'yellow', label: 'Yellow 25 ppm/°C', value: 25, color: '#facc15' },
    { key: 'blue', label: 'Blue 10 ppm/°C', value: 10, color: '#2563eb' },
    { key: 'violet', label: 'Violet 5 ppm/°C', value: 5, color: '#7c3aed' }
  ];

  function formatResistance(value) {
    const scale = value >= 1e9 ? 1e9 : value >= 1e6 ? 1e6 : value >= 1e3 ? 1e3 : 1;
    const unit = scale === 1e9 ? 'GΩ' : scale === 1e6 ? 'MΩ' : scale === 1e3 ? 'kΩ' : 'Ω';
    return Number((value / scale).toPrecision(12)).toLocaleString('en-US', {maximumFractionDigits: 8}) + ' ' + unit;
  }

  // bands: 4, 5 or 6 color names, left to right. Gives ohms, with the tolerance range.
  function readBands(bands) {
    const value = (table, key) => table.find(item => item.key === key).value;
    const digitCount = bands.length === 4 ? 2 : 3;
    const digits = bands.slice(0, digitCount).map(key => value(colors, key)).join('');
    const resistance = Number(digits) * value(multipliers, bands[digitCount]);
    const tolerance = value(tolerances, bands[digitCount + 1]);
    return { digits, resistance, tolerance, low: resistance * (1 - tolerance / 100), high: resistance * (1 + tolerance / 100) };
  }

  return { colors, multipliers, tolerances, ppmOptions, formatResistance, readBands };
})();
