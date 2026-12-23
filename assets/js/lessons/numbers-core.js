/* NumbersCore: the DOM-free arithmetic and number wording behind the Numbers lesson's labs
 * (lessons/mathematics/foundations/numbers.html). Moved unchanged out of numbers.js, which needs this file
 * first. Tested in tests/numbers-core.test.mjs. */
var NumbersCore = (function () {
  'use strict';

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a;
  }

  function isPrime(n) {
    if (n < 2) return false;
    if (n === 2) return true;
    if (n % 2 === 0) return false;
    for (let i = 3; i * i <= n; i += 2) {
      if (n % i === 0) return false;
    }
    return true;
  }

  function getFactors(n) {
    const f = [];
    for (let i = 1; i * i <= n; i += 1) {
      if (n % i === 0) {
        f.push(i);
        if (i !== n / i) f.push(n / i);
      }
    }
    return f.sort((a, b) => a - b);
  }

  function primeFactors(n) {
    const r = [];
    let d = 2;
    let rem = n;
    while (d * d <= rem) {
      while (rem % d === 0) {
        r.push(d);
        rem /= d;
      }
      d += 1;
    }
    if (rem > 1) r.push(rem);
    return r;
  }

  function integerNumberWord(n) {
    if (n < 0) return `negative ${integerNumberWord(-n)}`;
    const ones = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
    const teens = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    if (n < 10) return ones[n];
    if (n < 20) return teens[n - 10];
    if (n < 100) {
      const ten = Math.floor(n / 10);
      const one = n % 10;
      return one ? `${tens[ten]}-${ones[one]}` : tens[ten];
    }
    if (n < 1000) {
      const hundred = Math.floor(n / 100);
      const rem = n % 100;
      return rem ? `${ones[hundred]} hundred ${integerNumberWord(rem)}` : `${ones[hundred]} hundred`;
    }
    return String(n);
  }

  function denomOrdinalWord(d, plural) {
    const map = {
      2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'],
      5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 7: ['seventh', 'sevenths'],
      8: ['eighth', 'eighths'], 9: ['ninth', 'ninths'], 10: ['tenth', 'tenths'],
      12: ['twelfth', 'twelfths'], 15: ['fifteenth', 'fifteenths'],
      16: ['sixteenth', 'sixteenths'], 18: ['eighteenth', 'eighteenths'],
      20: ['twentieth', 'twentieths'], 21: ['twenty-first', 'twenty-firsts'],
      24: ['twenty-fourth', 'twenty-fourths'], 25: ['twenty-fifth', 'twenty-fifths'],
      27: ['twenty-seventh', 'twenty-sevenths'], 28: ['twenty-eighth', 'twenty-eighths'],
      30: ['thirtieth', 'thirtieths']
    };
    if (map[d]) return map[d][plural ? 1 : 0];
    return `${d}th${plural ? 's' : ''}`;
  }

  function fractionName(numerator, denominator) {
    if (numerator === 0) return `zero ${denomOrdinalWord(denominator, true)}`;
    if (numerator === denominator) return 'one whole';
    if (numerator > denominator) {
      const wholes = Math.floor(numerator / denominator);
      const rem = numerator % denominator;
      return rem ? `${wholes} and ${fractionName(rem, denominator)}` : `${wholes} wholes`;
    }
    if (numerator === 1) return `one ${denomOrdinalWord(denominator, false)}`;
    return `${integerNumberWord(numerator)} ${denomOrdinalWord(denominator, true)}`;
  }

  function fractionLevel(denominator, numerator) {
    if ([2, 3, 4].includes(denominator) && numerator <= 1) return 'Level 1';
    if (denominator <= 5 && numerator <= denominator) return 'Level 2';
    return 'Level 3';
  }

  function generateSequence(step = 1, start = 0, length = 11) {
    return Array.from({ length }, (_, i) => start + i * step);
  }

  function integerStepLevel(step) {
    if ([1, 2, 5, 10].includes(step)) return 'Level 1';
    if ([3, 4, 20, 25].includes(step)) return 'Level 2';
    return 'Level 3';
  }

  function getDecimalData(value) {
    const hundredths = Math.round(value * 100);
    const ones = Math.floor(hundredths / 100);
    const rem = hundredths % 100;
    const tenths = Math.floor(rem / 10);
    const remHundredths = rem % 10;
    const g = gcd(hundredths, 100);
    return {
      value: hundredths / 100,
      ones,
      hundredths,
      tenths,
      remHundredths,
      simpN: hundredths / g,
      simpD: 100 / g
    };
  }

  function decimalWordLabel(data) {
    if (data.hundredths === 0) return 'zero hundredths';
    if (data.hundredths === 100) return 'one whole';
    if (data.hundredths % 10 === 0) {
      return `${integerNumberWord(data.tenths)} tenth${data.tenths === 1 ? '' : 's'}`;
    }
    return `${integerNumberWord(data.hundredths)} hundredth${data.hundredths === 1 ? '' : 's'}`;
  }

  function getRatioData(a, b) {
    const g = gcd(a, b);
    return { a, b, simplifiedA: a / g, simplifiedB: b / g };
  }

  function ratioLevel(a, b) {
    if (a <= 5 && b <= 5) return 'Level 1';
    if (a <= 12 && b <= 12) return 'Level 2';
    return 'Level 3';
  }

  function describeModFamily(multiplier) {
    if (Math.abs(multiplier - 2) < 0.16) return 'Family: Cardioid threshold';
    if (Math.abs(multiplier - 3) < 0.16) return 'Family: Nephroid threshold';
    if (Math.abs(multiplier - 4) < 0.16) return 'Family: 3-cusped epicycloid';
    if (multiplier < 2) return 'Family: Star lattice';
    if (multiplier < 6) return 'Family: Petal curve';
    if (multiplier < 15) return 'Family: Orbital web';
    return 'Family: Resonant mesh';
  }

  return {
    gcd, isPrime, getFactors, primeFactors, integerNumberWord, denomOrdinalWord, fractionName, fractionLevel, generateSequence, integerStepLevel, getDecimalData, decimalWordLabel, getRatioData, ratioLevel, describeModFamily
  };
})();
