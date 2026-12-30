import './kaleido-dsp.js';

class KaleidoWorklet extends AudioWorkletProcessor {
  constructor({ processorOptions }) {
    super();
    this.unit = new KaleidoDSP.Processor(sampleRate, processorOptions?.params);
    this.frames = 0; this.alive = true;
    this.port.onmessage = ({ data }) => { if (data === 'dispose') this.alive = false; else this.unit.set(data); };
  }
  process(inputs, outputs) {
    if (!this.alive) return false;
    const [l, r] = inputs[0], [outL, outR] = outputs[0];
    this.unit.process(l, r, outL, outR, outL.length);
    this.frames += outL.length;
    if (this.frames >= sampleRate / 20) { this.port.postMessage(this.unit.meter()); this.frames = 0; }
    return true;
  }
}
registerProcessor('music-lab-kaleido', KaleidoWorklet);
