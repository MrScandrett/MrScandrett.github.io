import {upright} from './rhythm-sounds.mjs';
export function leadBank(lead) {
  return lead === 'reed' ? 'sax' : lead;
}

// Keep the original synth available for cold starts, missing files and extreme registers.
export function requestsFor(queue, opts, shift) {
  const banks = new Map();
  function add(name, pitch) {
    if (!Number.isFinite(pitch)) return;
    if (!banks.has(name)) banks.set(name, new Set());
    banks.get(name).add(pitch);
  }
  for (const e of queue) {
    if (e.kind === 'bass' && !upright(opts)) add('bass', e.m);
    if (e.kind === 'pno') e.ms.forEach(m => add('piano', m));
    if (e.kind === 'score') add('piano', e.m + shift);
    if ((e.kind === 'mel' || e.kind === 'harmony') && !['band','click'].includes(opts.mode))
      add(leadBank(opts.lead), e.m);
  }
  return Array.from(banks, ([instrument, pitches]) => ({instrument, pitches: [...pitches]}));
}
