// node scripts/bake/bake-ivy.mjs — two distinct corner sprays in one transparent atlas.
import sharp from 'sharp';
let seed = 519;
const rand = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296;
const outline = 'M0 0 Q-8 -10 -26 -2 Q-20 6 -20 14 Q-25 22 -39 26 Q-18 32 -14 29 Q-5 44 0 69 Q6 46 16 28 Q25 30 37 23 Q24 20 20 12 Q19 3 25 -4 Q10 -8 0 0Z';
const veins = ['M0 0 Q-2 26 0 64','M0 1 Q-11 19 -34 25','M0 1 Q12 18 33 23',
  'M0 0 Q-8 4 -23 -1','M0 0 Q11 3 22 -3'];
for (const sign of [-1,1]) {
  for(let j=0;j<5;j++){
    const y=12+j*8;
    veins.push(`M0 ${y} q${sign*6} 9 ${sign*(15-j*2)} 11`);
  }
}
const defs = `<defs>
<linearGradient id="blade" x2=".8" y2="1"><stop stop-color="#253319"/><stop offset=".42" stop-color="#789341"/><stop offset=".53" stop-color="#476327"/><stop offset="1" stop-color="#182c19"/></linearGradient>
<path id="leaf" d="${outline}"/>
<g id="ivy"><use xlink:href="#leaf" fill="url(#blade)" stroke="#afba6d" stroke-width=".65"/>
<path d="M0 0 Q-8 -10 -26 -2 Q-20 6 -20 14 Q-25 22 -39 26 Q-18 32 -14 29 Q-5 44 0 69 Q-3 27 0 0" fill="#122e21" opacity=".36"/>
${veins.map((d,i)=>`<path d="${d}" fill="none" stroke="#e0db94" stroke-width="${i===0?1.5:i<5?1:.55}" opacity="${i<5?.7:.37}"/>`).join('')}
</g></defs>`;
function vine(x,y,endX,endY,n,width,angle){
  let path='', leaves='';
  const phase=rand()*6;
  for(let i=0;i<=n;i++){
    const t=i/n, size=width*(1-.6*t)*(.75+.44*rand());
    const X=x+(endX-x)*t+Math.sin(t*9+phase)*17;
    const Y=y+(endY-y)*t+Math.cos(t*10+phase)*10;
    path+=`${i?'L':'M'}${X} ${Y}`;
    const turn=angle+(i%2?1:-1)*(25+rand()*56);
    leaves+=`<g transform="translate(${X} ${Y}) rotate(${turn}) scale(${size*(.65+.4*rand())} ${size})">
    <path d="M0 0 Q-5 11 0 23" fill="none" stroke="#90784a" stroke-width="3"/>
    <use xlink:href="#leaf" x="5" y="28" opacity=".5"/>
    <use xlink:href="#ivy" y="21"/>
    <use xlink:href="#leaf" y="21" fill="${rand()<.5?'#f3cd53':'#041e1b'}" opacity="${rand()*.32}"/></g>`;
  }
  return `<g fill="none" stroke-linejoin="round"><path d="${path}" stroke="#1e170e" stroke-width="6"/><path d="${path}" stroke="#937647" stroke-width="2"/></g>${leaves}`;
}
const sprays=[
  vine(5,-15,328,20,17,.88,-37)+vine(10,-6,27,485,23,1,0)+vine(84,-10,59,242,12,.88,-10),
  vine(8,-10,13,345,17,.86,5)+vine(-8,3,261,43,14,1,-55)+vine(29,5,117,145,8,.85,-28)
];
const parts=await Promise.all(sprays.map(s=>sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="800" height="1120" viewBox="0 0 400 560">${defs}${s}</svg>`)).resize(600).png().toBuffer()));
await sharp({create:{width:1200,height:840,channels:4,background:'#0000'}})
  .composite(parts.map((input,i)=>({input,left:i*600,top:0})))
  .webp({quality:87}).toFile('assets/images/theme-patterns/ivy.webp');
