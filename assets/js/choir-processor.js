// Mono input. Estimate the first strong autocorrelation peak on a decimated grid.
// Humanize gives each voice its own fixed lateness, so exports repeat exactly.
const late = [0,.62,.27,.9,.45,.75];

class Choir extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ring = new Float32Array(32768);
    this.frames = this.pos = this.timer = this.mix = this.wet = this.gate = 0;
    this.human = this.mark = 0;
    this.breath = this.formant = 1;
    this.period = sampleRate / 220;
    this.stride = Math.max(1, Math.round(sampleRate / 8000));
    this.voices = [];
    this.port.onmessage = ({data}) => {
      if (data.dispose) this.disposed=true;
      if (data.record) this.take = [];
      if (data.finish && this.take) {
        this.port.postMessage({take:this.take});
        this.take = null;
      }
      if (!data.notes) return;
      this.mix = data.mix;
      this.preserve = data.preserve;
      this.hard = data.hard;
      this.human = data.human ?? 0;
      this.breath = data.breath ?? 1;
      // A longer throat resonates lower, so its grains play back slower.
      this.formant = 1/(data.throat ?? 1);
      this.lead ??= {phase:0,cycle:0,anchor:2,previous:2,hz:220,drift:1,late:0};
      this.glide = 1 - Math.exp(-1 / (sampleRate * data.glide));
      const held = this.voices.filter(v => v.held);
      const next = data.notes.map((note,i) => {
        const {level=1,pan=0,cents=0}=data.strips?.[i] || {};
        const target = 440 * 2 ** ((note - 69) / 12 + cents/1200);
        const gain = level/data.notes.length;
        return Object.assign(held[i] || {phase:0,cycle:0,anchor:2,previous:2,hz:target,drift:1,l:0,r:0,held:true,
          late:late[i]*this.human*sampleRate*.025, wait:late[i]*this.human*sampleRate*.06},
          {i, target, left:gain*Math.min(1,1-pan), right:gain*Math.min(1,1+pan)});
      });
      // Released voices fade out instead of clicking off.
      const released = this.voices.filter(v => !next.includes(v));
      for (const v of released) { v.held=false; v.left=v.right=v.wait=0; }
      this.voices = next.concat(released);
      this.held = next.length;
    };
  }

  detect() {
    const s = this.stride, x = this.ring, p = this.pos - 1;
    let energy = 0;
    for (let i=0; i<144; i++) energy += x[(p-i*s)&32767] ** 2;
    if (energy < 0.00014) return 0;
    let a = 0, b = 0;
    for (let lag=6; lag<=sampleRate/(70*s)+1; lag++) {
      let dot=0, power=0;
      for (let i=0; i<144; i++) {
        const y=x[(p-(i+lag)*s)&32767];
        dot += x[(p-i*s)&32767]*y;
        power += y*y;
      }
      const c = 2*dot/(energy+power);
      if (lag>=10 && b>0.76 && b>a && b>=c) {
        return s*(lag-1 + 0.5*(a-c)/(a-2*b+c));
      }
      a=b;
      b=c;
    }
    return 0;
  }

  // Follow the loudest point of each vocal cycle, where the vocal folds snap shut.
  // Stay on the current peak unless another is clearly taller, so the voice doesn't jump.
  findMark() {
    const p=this.period, now=this.pos;
    let guess=this.mark+Math.round((now-this.mark)/p)*p;
    if (guess>now) guess-=p;
    let best=now, near=Math.round(guess);
    for (let i=0;i<p;i++) if (this.ring[(now-i)&32767]>this.ring[best&32767]) best=now-i;
    for (let i=-6;i<=6;i++) {
      const at=Math.min(now,Math.round(guess)+i);
      if (this.ring[at&32767]>this.ring[near&32767]) near=at;
    }
    this.mark=this.ring[near&32767]>this.ring[best&32767]*.8 ? near : best;
  }

  read(delay) {
    const at = this.pos-delay, j = Math.floor(at);
    return this.ring[j&32767]*(1-(at-j)) + this.ring[(j+1)&32767]*(at-j);
  }

  shift(v,formant=1) {
    const step=v.hz*v.drift/sampleRate;
    v.phase += 1/this.period-step;
    v.phase -= Math.floor(v.phase);
    const d=2+v.late+v.phase*this.period;
    // A new grain starts at each target cycle. Between starts both grains run at
    // the formant speed, so pitch and vocal tract move separately.
    v.anchor += 1-formant;
    v.previous += 1-formant;
    v.cycle += step;
    if (v.cycle>=1) {
      v.cycle-=1;
      v.previous=v.anchor;
      // Center every grain on a vocal pulse. Faster grains catch up with the live input, so start them further back.
      const least=2+v.late+Math.max(0,formant-1)*2/step;
      const center=Math.min(1/step,this.period/formant)*formant;
      const off=(this.pos-least+center-this.mark)/this.period;
      v.anchor=least+(off-Math.floor(off))*this.period;
    }
    if (this.preserve) {
      // A grain spans two target cycles, or two source cycles if those are shorter.
      const half=Math.min(1,this.period/formant*step);
      const window=u=>u<2*half ? 0.5-0.5*Math.cos(u*Math.PI/half) : 0;
      return this.read(Math.max(1,v.anchor))*window(v.cycle)
        +this.read(Math.max(1,v.previous))*window(v.cycle+1);
    }
    return this.read(d)*v.phase+this.read(d+this.period)*(1-v.phase);
  }

  // Each voice wanders up to 12 cents on two slow, unrelated waves.
  wander() {
    const t=this.pos/sampleRate;
    for (const v of this.voices) {
      const cents=this.human*(7*Math.sin(t*(3.1+v.i*.37)+v.i*2)+5*Math.sin(t*(1.3+v.i*.23)+v.i));
      v.drift=2**(cents/1200);
      v.late+=(late[v.i]*this.human*sampleRate*.025-v.late)*.02;
    }
  }

  process(inputs, outputs) {
    if (this.disposed) return false;
    const input=inputs[0][0], [out,right]=outputs[0];
    this.voices=this.voices.filter(v=>v.held || v.l+v.r>1e-4);
    this.wander();
    for (let i=0; i<out.length; i++) {
      const dry=input?.[i] || 0;
      this.ring[this.pos&32767]=dry;
      if (--this.timer<=0) {
        this.timer=Math.round(sampleRate/80);
        const found=this.detect();
        if (found) {
          this.period=found;
          this.findMark();
          if (this.hard) this.lead.hz=440*2**(Math.round(12*Math.log2(sampleRate/found/440))/12);
        }
        this.voiced=!!found;
        if (!(this.frames++ % 8)) this.port.postMessage({hz:found ? sampleRate/found : 0});
      }
      this.wet += ((this.held ? this.mix : 0)-this.wet)*0.005;
      this.gate += ((this.voiced ? 1 : 0)-this.gate)*0.005;
      const lead=this.hard ? dry+(this.shift(this.lead)-dry)*this.gate : dry;
      let l=0,r=0;
      for (const v of this.voices) {
        if (v.wait>0) { v.wait--; continue; }
        v.hz += (v.target-v.hz)*this.glide;
        v.l += (v.left-v.l)*0.005;
        v.r += (v.right-v.r)*0.005;
        const x=this.shift(v,this.formant);
        l+=x*v.l;
        r+=x*v.r;
      }
      // Subtracting the previous cycle cancels the steady tone and leaves the air.
      const air=(dry-this.read(this.period))*0.5*this.breath;
      const wet=this.wet, gate=this.gate;
      const rest=lead*(1-wet)+dry*this.breath*wet*(1-gate)+air*wet*gate;
      out[i]=rest+l*wet*gate;
      if (right) right[i]=rest+r*wet*gate;
      this.pos++;
    }
    if (this.take) {
      this.take.push(right ? [out.slice(),right.slice()] : [out.slice()]);
      if (this.take.length*out.length>=sampleRate*60) {
        this.port.postMessage({take:this.take});
        this.take=null;
      }
    }
    return true;
  }
}
registerProcessor('live-choir', Choir);
