// Lines a recording up with a score, bar by bar, and saves it on the score so students can compare the two.
//   node scripts/score-import/align-recording.mjs <score-id> <track-id> <audio file> [--by "Name"] [--when 1921] [--until 33] [--dry-run]
// The track must already be in data/recording-library.json (it comes from a composer lesson, with its credit and license). Needs ffmpeg.
// --until: the second where this piece ends, for a file that goes on into another one.
// Only the bar times are saved, never the audio. Read the report: a poor match is refused.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import '../../assets/js/music-notation.js';
import '../../assets/js/score-engine.js';
import { align, RATE } from './align-core.mjs';
import { orderText } from '../../src/score-engine/performances.mjs';

const at = p => fileURLToPath(new URL('../../' + p, import.meta.url)), args = process.argv.slice(2), flag = n => { const i = args.indexOf('--' + n); return i < 0 ? null : args[i + 1]; };
const [id, trackId, file] = args, LIB = at('data/score-library.json'); let text = readFileSync(LIB, 'utf8');
const score = JSON.parse(text).scores[id], track = JSON.parse(readFileSync(at('data/recording-library.json'))).tracks.find(t => t.id === trackId);
if (!score || !track || !file) { console.error('Usage: align-recording.mjs <score-id> <track-id> <audio file>'); process.exit(1); }
const model = globalThis.ScoreEngine.prepare({ ...structuredClone(score), id }); globalThis.ScoreEngine.analyse(model);
const raw = execFileSync('ffmpeg', ['-v', 'error', ...(flag('until') ? ['-t', flag('until')] : []), '-i', file, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 2 ** 30 }), samples = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
const got = align(model, samples), unsure = got.trust.flatMap((t, i) => t < 1 && i < got.trust.length - 1 ? [i] : []), lost = got.trust.filter(t => !t).length / got.trust.length;
const pace = got.order.map((b, i) => (got.bars[i + 1] - got.bars[i]) / model.staves[0].bars[b].length).slice(0, -1).sort((a, b) => a - b), mid = pace[pace.length >> 1], wild = pace.filter(p => p > mid * 2 || p < mid / 2).length / pace.length;
console.log(`${id} ← ${trackId}: ${got.order.length} of ${model.order.length} bars, match ${got.cost.toFixed(3)}${got.other == null ? '' : `, next best repeats +${got.other.toFixed(3)}`}, pitch ${got.turn}, unsure ${unsure.length}, lost ${(lost * 100).toFixed(0)}%, wild ${(wild * 100).toFixed(0)}%`);
// Tried on 18 right and 9 wrong pairs: the right ones left at most 8% of the bars unsure, the wrong ones at least 28%.
if (unsure.length / got.order.length > 0.18 || lost > 0.1 || wild > 0.12) { console.error('  Not saved: the recording does not follow this score closely enough.'); process.exit(2); }
const head = track.credit.split(' · ')[0].replace(/^Recording by /, '').replace(/, via .*/, ''), by = flag('by') || (/uncredited|public domain|^CC |recording$/i.test(head) ? 'Uncredited performer' : head);
const entry = { track: trackId, by, ...(flag('when') ? { when: flag('when') } : {}), title: track.title, credit: track.credit, source: track.source, src: track.src, ...(track.fallback ? { fallback: track.fallback } : {}), ...(track.classroomCopy ? { local: track.classroomCopy } : {}), order: orderText(got.order), bars: got.bars, ...(unsure.length ? { unsure } : {}) };
if (args.includes('--dry-run')) { console.log(got.bars.slice(1).map((t, i) => (t - got.bars[i]).toFixed(1)).join(' ')); process.exit(0); }
const list = [...(score.recordings || []).filter(r => r.track !== trackId), entry], begin = text.indexOf('\n    ' + JSON.stringify(id) + ': {'), end = text.indexOf('\n    }', begin);
let body = text.slice(begin, end).replace(/\n {6}"recordings": \[\n(?: {8}.*\n)* {6}\],/, '');
body = body.replace('\n      "staves":', () => '\n      "recordings": [\n' + list.map(r => '        ' + JSON.stringify(r)).join(',\n') + '\n      ],\n      "staves":');
text = text.slice(0, begin) + body + text.slice(end); if (!JSON.parse(text).scores[id].recordings) throw new Error('could not place it in the file'); writeFileSync(LIB, text);
