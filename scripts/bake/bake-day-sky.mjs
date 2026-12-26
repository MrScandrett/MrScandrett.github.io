// node scripts/bake/bake-day-sky.mjs [out.webp]: the Day theme's landscape and clouds, in one transparent atlas.
// Ray-marched offline in Chromium's WebGL2, so canvas-bg.js only composites finished pictures.
// Atlas 2048 × 1904: a 2048 × 560 valley, then 2 × 3 cells of 1024 × 448 (five cumulus, one cirrus).
// The sun is high on the right in every picture, matching the sun daylight() paints.
import { chromium } from 'playwright';
import sharp from 'sharp';
import { findChromium } from '../../lib/find-chromium.mjs';

const out = process.argv[2] || 'assets/images/theme-patterns/day-sky.webp';
const W = 2048, LAND = 560, CELL_W = 1024, CELL_H = 448, H = LAND + CELL_H * 3;

const common = `#version 300 es
precision highp float; precision highp int;
uniform vec2 size, offset; uniform float seed; out vec4 color;
const vec3 SUN = normalize(vec3(.62,.60,-.30));
float hash(ivec3 p){ uvec3 q=uvec3(p)*uvec3(1597334673u,3812015801u,2798796415u);
  uint n=(q.x^q.y^q.z)*1597334673u; n^=n>>15; n*=2246822519u; n^=n>>13; return float(n)/4294967295.; }
float noise(vec3 p){ ivec3 i=ivec3(floor(p)); vec3 f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  #define V(a,b,c) hash(i+ivec3(a,b,c))
  return mix(mix(mix(V(0,0,0),V(1,0,0),f.x),mix(V(0,1,0),V(1,1,0),f.x),f.y),
             mix(mix(V(0,0,1),V(1,0,1),f.x),mix(V(0,1,1),V(1,1,1),f.x),f.y),f.z); }
const mat3 R = mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float fbm(vec3 p,int n){ float a=.5,s=0.; for(int i=0;i<n;i++){ s+=a*noise(p); p=R*p*2.03+7.1; a*=.5; } return s; }
// Inverted cellular noise: the rounded cauliflower lobes of a growing cumulus.
float lobes(vec3 p){ ivec3 i=ivec3(floor(p)); vec3 f=fract(p); float d=1.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ ivec3 g=ivec3(x,y,z),c=i+g;
    vec3 o=vec3(hash(c),hash(c+57),hash(c+113)); vec3 r=vec3(g)+o-f; d=min(d,dot(r,r)); }
  return 1.-sqrt(d); }
vec3 tone(vec3 c){ c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
`;

const cloud = common + `
float puff(vec3 p,vec3 c,vec3 r){ return 1.-length((p-c)/r); }
float shape(vec3 p){
  float d=-1.; float k=seed*17.3;
  int n=5+int(mod(seed,3.));
  for(int i=0;i<n;i++){ float u=(float(i)+.5)/float(n)*2.-1.;
    float a=hash(ivec3(i,int(seed),3)), b=hash(ivec3(i,int(seed),9)), c=hash(ivec3(i,int(seed),21));
    float tall=(1.-u*u*.82)*(.34+.5*a);
    vec3 q=vec3(u*1.18+.16*(b-.5),tall*.42,.34*(c-.5));
    float e=puff(p,q,vec3(.30+.22*b,tall*.78+.05,.34+.14*c));
    float m=clamp(.5+.5*(e-d)/.22,0.,1.); d=mix(d,e,m)+.22*m*(1.-m); }
  return d; }
float density(vec3 p,bool fine){
  float base=p.y-.02-.035*noise(vec3(p.xz*4.,seed));
  if(base<-.05) return 0.;
  vec3 q=p*1.+vec3(seed*7.7,0.,seed*3.1);
  vec3 w=q+.10*vec3(fbm(q*2.6,3),fbm(q*2.6+9.,3),fbm(q*2.6+19.,3));
  float d=shape(p+.12*(vec3(fbm(q*2.2+3.,2),fbm(q*2.2+31.,2),0.)-.37));
  if(d<-.40) return 0.; float body=smoothstep(-.40,-.06,d);
  d+=body*(.62*(lobes(w*3.6)-.42)+.34*(lobes(w*8.1)-.42));
  if(fine) d+=body*.20*(lobes(w*17.)-.42)+.16*(fbm(w*25.,4)-.47);
  // Dry air frays the crown edges; the condensation level keeps the base flat.
  float edge=mix(.30,.13,clamp(p.y*2.5,0.,1.));
  return smoothstep(.0,edge,d-.10)*smoothstep(-.035,.05,base);
}
float phase(float c,float g){ float k=1.+g*g-2.*g*c; return (1.-g*g)/(k*sqrt(k))*.25; }
void main(){
  vec2 uv=(gl_FragCoord.xy+offset)/size;
  vec3 ro=vec3((uv.x-.5)*3.1,(uv.y-.085)*3.1*size.y/size.x,-1.);
  vec3 rd=normalize(vec3(0.,.10,1.)); ro.y-=.10;
  float jitter=hash(ivec3(gl_FragCoord.xy+offset,seed)), T=1.; vec3 L=vec3(0.);
  const int N=150; float dt=2./float(N);
  float mu=dot(rd,SUN);
  for(int i=0;i<N;i++){
    vec3 p=ro+rd*(float(i)+jitter)*dt; float d=density(p,true);
    if(d>.002){
      float tau=0.,st=.018,s=st*(.5+jitter*.5);
      for(int j=0;j<14;j++){ tau+=density(p+SUN*s,j<5)*st; st*=1.23; s+=st; }
      tau*=38.;
      // Three octaves of attenuation stand in for light scattered many times inside the cloud.
      float a=1.,b=1.,sun=0.; for(int o=0;o<4;o++){ sun+=a*exp(-tau*b)*mix(phase(mu,-.15*b),phase(mu,.55*b),.5); a*=.62; b*=.34; }
      float up=clamp(p.y*1.5,0.,1.);
      float open=exp(-5.*(density(p+vec3(0.,.07,0.),false)*.07+density(p+vec3(-.03,.18,0.),false)*.16));
      vec3 sky=mix(vec3(.27,.36,.52),vec3(.38,.52,.80),up)*(.22+.62*open);
      vec3 ground=vec3(.42,.43,.34)*.20*(1.-up);
      vec3 S=vec3(1.,.94,.83)*sun*5.2+sky+ground;
      float a1=1.-exp(-d*dt*34.); L+=T*a1*S; T*=1.-a1; if(T<.004) break;
    } }
  float A=1.-T; vec2 b=min(uv,1.-uv); A*=smoothstep(0.,.03,b.x)*smoothstep(0.,.03,b.y);
  color=vec4(A>.001?tone(L/max(1.-T,.001)*.74):vec3(1.),A);
}`;

const cirrus = common + `
void main(){
  vec2 uv=(gl_FragCoord.xy+offset)/size; vec2 p=(uv-.5)*vec2(4.6,2.);
  // Ice crystals fall from small heads and shear into long, curved streaks.
  p.y+=.16*sin(p.x*1.1+.6)+.10*p.x;
  vec2 w=p+.35*vec2(fbm(vec3(p*1.3,2.),4),fbm(vec3(p*1.3,8.),4));
  float streak=fbm(vec3(w.x*1.15,w.y*8.5,4.),7), fine=fbm(vec3(w.x*3.,w.y*34.,9.),5);
  float patches=smoothstep(.42,.68,fbm(vec3(w*vec2(.9,1.5),13.),5));
  float a=smoothstep(.40,.78,streak*.72+fine*.30)*patches;
  vec2 b=uv*(1.-uv)*4.; a*=smoothstep(0.,.55,b.x)*smoothstep(0.,.6,b.y);
  color=vec4(vec3(.985,.99,1.),a*.9);
}`;

const land = common + `
float cheap(vec2 p){ return fbm(vec3(p*.00042,3.),5); }
float ground(vec2 p,int oct){
  float far=smoothstep(4200.,12500.,p.y);
  float hills=230.*fbm(vec3(p*.00075,5.),oct);
  float ridge=0.,a=.5; vec3 q=vec3(p*.00016,11.);
  for(int i=0;i<oct;i++){ float n=1.-abs(2.*noise(q)-1.); ridge+=a*n*n; q=R*q*2.05+3.; a*=.47; }
  float side=smoothstep(300.,2600.,abs(p.x-500.*sin(p.y*.0006)));
  return hills-95.+side*130.+far*(2300.*ridge-420.); }
float woods(vec2 p){ return smoothstep(.47,.53,fbm(vec3(p*.0021,21.),5)+.00015*(ground(p,3)-60.)); }
// Each crown is a rounded bump on a jittered grid, so woods catch the light as trees do.
float crowns(vec2 p,out float tint){ p/=13.; ivec2 i=ivec2(floor(p)); vec2 f=fract(p); float h=0.; tint=0.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ ivec3 c=ivec3(i+ivec2(x,y),5); float k=hash(c+40);
    vec2 r=vec2(x,y)+vec2(hash(c),hash(c+9))*.8+.1-f; float b=sqrt(max(0.,1.-dot(r,r)/(.48+.3*k)))*(.55+.45*k);
    if(b>h){ h=b; tint=k; } } return h; }
float surface(vec3 q){ if(q.z>7000.) return ground(q.xz,9)+12.*woods(q.xz);
  float g=ground(q.xz,9); float t; float m=woods(q.xz);
  return g+m*(4.+13.*crowns(q.xz,t)); }
// Away from the ground, skip the crowns and fine octaves and use a safe lower bound.
float above(vec3 p){ float h=p.y-max(-2.,ground(p.xz,4)+60.); return h>60.?h:p.y-max(-2.,surface(p)); }
float shade(vec3 p){ float s=1.,t=6.; for(int i=0;i<56;i++){ vec3 q=p+SUN*t; float h=above(q); if(h<0.) return 0.; s=min(s,14.*h/t+.1); t+=max(5.,h*.6); if(t>2600.)break; } return clamp(s,0.,1.); }
const float LAKE=-2.;
vec3 sky(float y){ return mix(vec3(.80,.89,.97),vec3(.20,.43,.82),pow(clamp(y,0.,1.),.55)); }
vec3 pixel(vec2 frag,out float A){
  vec2 uv=frag/size; vec3 ro=vec3(120.,390.,-250.);
  vec3 rd=normalize(vec3((uv.x-.5)*1.42,(uv.y-.66)*1.42*size.y/size.x,1.));
  float t=120.,prev=t; bool hit=false; vec3 p;
  for(int i=0;i<640;i++){ p=ro+rd*t; if(p.y>1700.&&rd.y>0.)break; float h=above(p); if(h<.0006*t){ hit=true; break; }
    prev=t; t+=max(.00000025*t*t+.0012*t,h*.4); if(t>26000.)break; }
  A=hit?1.:0.; if(!hit) return vec3(.8,.89,.97);
  float a=prev,b=t; for(int i=0;i<7;i++){ float m=(a+b)*.5; p=ro+rd*m; if(p.y<max(LAKE,surface(p))) b=m; else a=m; } p=ro+rd*b; t=b;
  vec3 c; float water=surface(p);
  if(p.y<=LAKE+.15&&water<LAKE+.2){
    vec2 w=vec2(fbm(vec3(p.xz*vec2(.05,.016),1.),4),fbm(vec3(p.xz*vec2(.05,.016),7.),4))-.47;
    vec3 n=normalize(vec3(w.x*.10,1.,w.y*.10)),r=reflect(rd,n);
    c=sky(r.y)*.80+vec3(1.,.95,.82)*1.5*pow(max(0.,dot(r,SUN)),60.);
  } else {
    float e=max(1.2,.0011*t); vec2 d=vec2(e,0.);
    vec3 n=normalize(vec3(surface(p-d.xyy)-surface(p+d.xyy),2.*e,surface(p-d.yyx)-surface(p+d.yyx)));
    float m=woods(p.xz),k; float crown=crowns(p.xz,k);
    float field=fbm(vec3(p.xz*.0042,31.),4), dry=fbm(vec3(p.xz*vec2(.03,.011),2.),4);
    vec3 grass=mix(vec3(.150,.225,.052),vec3(.30,.30,.095),smoothstep(.36,.66,field))*(.72+.6*dry);
    vec3 tree=mix(vec3(.034,.075,.024),vec3(.085,.135,.034),k)*(.55+.7*crown);
    c=mix(grass,tree,m);
    float high=smoothstep(430.,860.,p.y+140.*fbm(vec3(p.xz*.004,2.),4)); c=mix(c,vec3(.23,.22,.20),high*smoothstep(.95,.72,n.y));
    float sun=max(0.,dot(n,SUN)); if(sun>0.) sun*=shade(p+n*2.);
    float ao=m>.5?.45+.55*crown:1.;
    c*=vec3(1.,.93,.78)*sun*3.3+vec3(.36,.52,.86)*(.5+.5*n.y)*ao*.62+vec3(.22,.24,.12)*.3;
  }
  // Air scatters blue light in and red light out: distance turns the ridges blue, then pale.
  vec3 ext=exp(-max(0.,t-250.)*vec3(.000085,.000118,.000175));
  return c*ext+vec3(.36,.55,.84)*(1.-ext);
}
void main(){ vec3 c=vec3(0.); float A=0.; vec2 f=gl_FragCoord.xy+offset;
  for(int i=0;i<4;i++){ float a; vec3 s=pixel(f+vec2(float(i&1),float(i>>1))*.5-.25,a); c+=s*a; A+=a; }
  color=vec4(A>0.?tone(c/A*.80):vec3(.8,.88,.95),A*.25); }`;

const browser = await chromium.launch({ executablePath: findChromium(), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('console', m => console.log(m.text()));
async function render(source, width, height, seed) {
  // Small tiles keep each draw well inside the GPU watchdog.
  const data = await page.evaluate(async ({ source, width, height, seed }) => {
    const size = 16, c = new OffscreenCanvas(size, size), gl = c.getContext('webgl2', { premultipliedAlpha: false });
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1);}'], [gl.FRAGMENT_SHADER, source]]) {
      const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    gl.linkProgram(program); gl.useProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    const at = n => gl.getUniformLocation(program, n), all = new Uint8Array(width * height * 4), px = new Uint8Array(size * size * 4);
    gl.uniform2f(at('size'), width, height); gl.uniform1f(at('seed'), seed);
    for (let y = 0; y < height; y += size) for (let x = 0; x < width; x += size) {
      gl.uniform2f(at('offset'), x, y); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, px);
      if (gl.isContextLost()) throw new Error(`GPU watchdog stopped tile ${x},${y}`);
      if (x === 0) await new Promise(done => setTimeout(done, 5));
      for (let j = 0; j < size && y + j < height; j++) all.set(px.subarray(j * size * 4, (j * size + Math.min(size, width - x)) * 4), ((height - 1 - y - j) * width + x) * 4);
    }
    let s = ''; for (let i = 0; i < all.length; i += 32768) s += String.fromCharCode(...all.subarray(i, i + 32768));
    return btoa(s);
  }, { source, width, height, seed });
  return sharp(Buffer.from(data, 'base64'), { raw: { width, height, channels: 4 } }).png().toBuffer();
}
const parts = [{ input: await render(land, W, LAND, 0), left: 0, top: 0 }];
const seeds = [3, 7, 11, 19, 28];
for (let i = 0; i < 6; i++) parts.push({
  input: await render(i < 5 ? cloud : cirrus, CELL_W, CELL_H, seeds[i] || 0),
  left: i % 2 * CELL_W, top: LAND + (i >> 1) * CELL_H
});
await browser.close();
const atlas = sharp({ create: { width: W, height: H, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 0 } } }).composite(parts);
await atlas.webp({ quality: 74, alphaQuality: 80, effort: 6 }).toFile(out);
