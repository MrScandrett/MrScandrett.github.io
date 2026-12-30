#!/usr/bin/env node
/* Writes src/KaleidoTables.h (algorithms, controls and programs) from assets/js/kaleido-dsp.js, so both list the same.
 *   node software/music-lab-studio/tools/make-kaleido.mjs [--check] */
import { createRequire } from 'node:module';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const here = import.meta.dirname, DSP = createRequire(import.meta.url)(path.join(here, '../../../assets/js/kaleido-dsp.js')), file = path.join(here, '../src/KaleidoTables.h');
const text = s => JSON.stringify(s), keys = Object.keys(DSP.PROGRAMS[0].params);
const control = c => `{ ${text(c.label)}, ${c.min}, ${c.max}, ${c.value}, ${text(c.unit)}, ${c.step}, ${!!c.log}, ${c.names ? `names${DSP.ALGORITHMS ? listOf(c.names) : ''}` : 'nullptr'} }`;
const lists = [];
function listOf(names) { let i = lists.findIndex(l => l.join() === names.join()); if (i < 0) i = lists.push(names) - 1; return i; }
const algorithms = DSP.ALGORITHMS.map(a => `    { ${text(a.name)}, ${text(a.about)}, ${a.controls.length}, { ${a.controls.map(control).join(',\n        ')} } }`);
const globals = keys.map(k => DSP.GLOBALS[k] ? control(DSP.GLOBALS[k]) : '{}');
const out = `#pragma once
// Written by tools/make-kaleido.mjs from assets/js/kaleido-dsp.js. Change that file, not this one.
#include <array>

namespace kaleido
{
struct Control { const char* label = ""; double low = 0, high = 0, normal = 0; const char* unit = ""; double step = 1; bool log = false; const char* const* names = nullptr; };
struct Algorithm { const char *name, *about; int count; Control controls[6]; };
struct Program { const char *group, *name; std::array<double, ${keys.length}> values; };
${lists.map((l, i) => `inline constexpr const char* names${i}[] { ${l.map(text).join(', ')} };`).join('\n')}
inline constexpr const char* targetsPerEngine = "7";
/** The settings, in the order every array of them uses. */
inline constexpr int numKeys = ${keys.length};
inline constexpr const char* keys[numKeys] { ${keys.map(text).join(', ')} };
enum Key { ${keys.map(k => 'k' + k[0].toUpperCase() + k.slice(1)).join(', ')} };
/** Limits of the settings that mean the same in every algorithm; the others are blank here. */
inline constexpr Control globals[numKeys] {
    ${globals.join(',\n    ')} };
inline constexpr Algorithm algorithms[] {
${algorithms.join(',\n')} };
inline constexpr Program programs[] {
${DSP.PROGRAMS.map(p => `    { ${text(p.group)}, ${text(p.name)}, { ${keys.map(k => p.params[k]).join(', ')} } }`).join(',\n')} };
inline constexpr int scales[5][7] { ${DSP.SCALES.map(s => `{ ${s[1].join(', ')} }`).join(', ')} };
}
`.replace('inline constexpr const char* targetsPerEngine = "7";\n', '');
if (process.argv.includes('--check')) { if (!existsSync(file) || readFileSync(file, 'utf8') !== out) { console.error('KaleidoTables.h is out of date: run node software/music-lab-studio/tools/make-kaleido.mjs'); process.exit(1); } }
else writeFileSync(file, out);
