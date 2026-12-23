/* USDA Soil Survey Manual (2017), ch. 3, pp. 122–125.
 * Basic texture groups only; sand-size subclasses require additional data.
 * https://www.nrcs.usda.gov/sites/default/files/2022-09/SSM-ch3.pdf
 */
(() => {
  'use strict';

  // Largest-remainder rounding keeps the three displayed mass fractions at 100.
  function normalizeTexture(values) {
    const safe = values.map(v => Math.max(0, Number(v) || 0));
    const sum = safe.reduce((a, b) => a + b, 0);
    if (!sum) return [34, 33, 33];
    const scaled = safe.map(v => v / sum * 100);
    const whole = scaled.map(Math.floor);
    const order = [0, 1, 2].sort((a, b) => (scaled[b] - whole[b]) - (scaled[a] - whole[a]));
    let remainder = 100 - whole.reduce((a, b) => a + b, 0);
    for (const i of order) {
      if (remainder <= 0) break;
      whole[i]++;
      remainder--;
    }
    return whole;
  }

  function textureClass(sand, silt, clay) {
    if (silt + 1.5 * clay < 15) return 'Sand';
    if (silt + 2 * clay < 30) return 'Loamy Sand';
    if (clay < 7 && silt < 50 || clay >= 7 && clay < 20 && sand > 52) return 'Sandy Loam';
    if (clay >= 7 && clay < 27 && silt >= 28 && silt < 50 && sand <= 52) return 'Loam';
    if (silt >= 80 && clay < 12) return 'Silt';
    if (silt >= 50 && clay < 27) return 'Silt Loam';
    if (clay >= 20 && clay < 35 && silt < 28 && sand > 45) return 'Sandy Clay Loam';
    if (clay >= 27 && clay < 40 && sand > 20 && sand <= 45) return 'Clay Loam';
    if (clay >= 27 && clay < 40 && sand <= 20) return 'Silty Clay Loam';
    if (clay >= 35 && sand > 45) return 'Sandy Clay';
    if (clay >= 40 && silt >= 40) return 'Silty Clay';
    if (clay >= 40 && sand <= 45 && silt < 40) return 'Clay';
    throw new RangeError("Texture requires valid sand, silt and clay percentages totaling 100.");
  }

  // Illustrative exposure steps, NOT calibrated rates. Percent of initial rock.
  function weatheringStep({ remaining, loose, dissolved, cycles }, rock, agent) {
    if (remaining <= 0) return { remaining, loose, dissolved, cycles };
    let amount = 14;
    if (rock === 'limestone' && agent === 'acid-rain') amount = 32;
    if (rock === 'granite' && agent === 'freeze-thaw') amount = 22;
    if (rock === 'basalt' && agent === 'oxidation') amount = 26;
    if (rock === 'sandstone' && agent === 'freeze-thaw') amount = 24;
    const removed = Math.min(remaining, amount);
    // Simplified pure-carbonate end member: dissolved rock goes into solution.
    const intoSolution = rock === 'limestone' && agent === 'acid-rain' ? removed : 0;
    return {
      remaining: remaining - removed,
      loose: loose + removed - intoSolution,
      dissolved: dissolved + intoSolution,
      cycles: cycles + 1
    };
  }

  globalThis.RocksSoilCore = Object.freeze({ normalizeTexture, textureClass, weatheringStep });
})();
