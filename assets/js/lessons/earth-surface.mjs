import {BIOMES, COLS, ROWS, N, tileLonLat} from './gaia-engine.mjs';
import {clamp,computeLocalProbe} from './climate-model.mjs';

export const surfaceKeys = {
  day:'Modeled surface · Green regrowth · Tan vegetation loss · Orange fire · Blue flooding',
  change:'Vegetation since start · Brown loss · Green gain',
  pollution:'Pollution index · Violet low · Amber elevated · Red high',
  hazards:'Orange active fire · Blue flooded coast · 3° regional estimates',
  heat:'Change from preindustrial · Blue cooling · Yellow +1°C · Red +4°C',
  ice:'Pale cyan sea ice · White land ice',
  night:'NASA Black Marble · Modern city lights, independent of simulation year'
};

const ice = b => b===BIOMES.POLAR_ICE || b===BIOMES.SEA_ICE;

// North-first equirectangular pixels. The map and WebGL sampler share this
// exact RGBA field. Transparency preserves the NASA base image underneath.
export function surfacePixels(g,baseline,mode,out) {
  out.fill(0);
  if (mode==='night') return;
  const heatByBand = [];
  for(let i=0;i<N;i++) {
    const b=g.biome[i], delta=g.veg[i]-baseline[i], p=g.pollution[i];
    let rgb,alpha=0;
    if(mode==='heat') {
      const {lat,lon}=tileLonLat(i%COLS,Math.floor(i/COLS));
      const band = 2*Math.floor(i/COLS)+g.isLand[i];
      const t=heatByBand[band] ??= computeLocalProbe({lat,lon,isLand:!!g.isLand[i],state:g.climateState,climate:g.climate}).localAnomaly;
      rgb=t<0 ? [62,165,253] : [255,clamp(248-49*t,48,248),60];
      alpha=0.18+0.63*clamp(Math.abs(t)/4,0,1);
    } else if(mode==='pollution') {
      rgb=p<0.25?[157,129,224]:p<0.6?[255,191,60]:[255,65,49];
      alpha=Math.min(0.91,Math.sqrt(p)*1.2);
    } else if(mode==='change') {
      rgb=delta>0?[43,224,119]:[225,132,56];
      alpha=g.isLand[i]?Math.min(0.9,Math.abs(delta)*3):0;
    } else if(mode==='ice' || (mode==='day' && ice(b))) {
      rgb=b===BIOMES.SEA_ICE?[180,226,241]:[242,247,250];
      alpha=ice(b)?(mode==='day'?0.68:0.95):0;
    } else if(g.flooded[i]) {
      rgb=[36,150,238]; alpha=0.97;
    } else if(g.fire[i]>0.05) {
      rgb=[255,83,10]; alpha=1;
    } else if(mode==='day') {
      const cover=g.isLand[i]?Math.min(0.6,Math.abs(delta)*1.6):0;
      const haze=p*0.42;
      alpha=cover+haze*(1-cover);
      if(alpha>0) {
        const tint=delta>0?[40,116,63]:[181,137,87];
        rgb=tint.map((v,k)=>(v*cover*(1-haze)+[187,166,139][k]*haze)/alpha);
      }
    }
    if(!alpha) continue;
    const j=i*4;
    out[j]=rgb[0]; out[j+1]=rgb[1]; out[j+2]=rgb[2]; out[j+3]=255*alpha;
  }
}

export function createSurface(canvas=document.createElement('canvas')) {
  canvas.width=COLS; canvas.height=ROWS;
  const ctx=canvas.getContext('2d');
  const image=ctx.createImageData(COLS,ROWS);
  let baseline,previous,version=0,layer;
  function update(g,mode,reset=false,dirty=false) {
    if(reset || !baseline) baseline=g.veg.slice();
    if(!dirty && !reset && previous===g && layer===mode) return;
    surfacePixels(g,baseline,mode,image.data);
    ctx.putImageData(image,0,0);
    previous=g;
    layer=mode;
    version++;
  }
  return {canvas,update,get version(){return version;},get layer(){return layer;},
    change(i){return Math.round(100*(previous.veg[i]-baseline[i]));}};
}
