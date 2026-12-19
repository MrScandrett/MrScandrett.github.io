// Seeded seamless cellulose grain. Store only the translucent fiber layer.
import sharp from 'sharp';
import { createCanvas } from '@napi-rs/canvas';
const size = 320;
let seed = 712;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const grain = Float32Array.from({length:size*size}, () => (random()+random()-1)*.135);
for (let i=0; i<19000; i++) {
  const x=random()*size, y=random()*size, angle=random()*Math.PI;
  const length=2+random()**3*22, strength=(random()-.55)*.15;
  for (let j=0;j<length;j++) {
    const px=Math.floor(x+j*Math.cos(angle)+size)%size;
    const py=Math.floor(y+j*Math.sin(angle)+Math.sin(j*.22)+size)%size;
    grain[py*size+px]+=strength*(1-j/length);
  }
}
const pixels=Buffer.alloc(size*size*4);
grain.forEach((value,i)=>{
  pixels.set(value<0?[83,66,29]:[255,255,255],i*4);
  pixels[4*i+3]=Math.min(255,Math.round(Math.abs(value)*145));
});
await sharp(pixels,{raw:{width:size,height:size,channels:4}})
  .webp({quality:70,alphaQuality:58}).toFile('assets/images/theme-patterns/naturalist-paper.webp');

// Build each specimen once. The pinnae and their smaller leaflets share
// the curved stem's local tangent, so the joints stay attached as it bends.

function fernSpecimen(index) {
  const sheet = createCanvas(920,1320);
  var g = sheet.getContext('2d'), seed = 875 + index * 437;
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  function stem(u) {
    return [310 + (index ? 190 : 430)*u*u + 30*Math.sin(u*5),1290-1210*u];
  }
  function leaflet(length,side) {
    g.save();
    g.scale(length,side*length);
    g.beginPath();
    g.moveTo(0,0);
    for (var k=1;k<=32;k++) {
      var x=k<=16 ? k/16 : 2-k/16;
      var width=Math.pow(Math.sin(Math.PI*Math.pow(x,.8)),.72)*(.19+random()*.04-(k%2)*.038);
      g.lineTo(x,x*x*.09+(k<16 ? width : -width));
    }
    g.closePath();
    g.fillStyle=index ? ['#74792e','#878837','#596a30','#788735'][Math.floor(random()*4)]
      : ['#315c3c','#406c3a','#507a41','#2e6143'][Math.floor(random()*4)];
    g.fill();
    g.save();
    g.clip();
    g.fillStyle='rgba(219,222,123,.23)';
    g.fillRect(0,0,1,.4);
    g.restore();
    g.beginPath();
    g.moveTo(0,0); g.quadraticCurveTo(.52,0,.94,.08);
    for (var v=1;v<=5;v++) {
      var a=v*.13;
      g.moveTo(a,a*a*.09); g.lineTo(a+.18,.2-a*.04);
      g.moveTo(a,a*a*.09); g.lineTo(a+.16,-.14+a*.14);
    }
    g.lineWidth=.013;
    g.strokeStyle='rgba(236,230,144,.67)';
    g.stroke();
    g.restore();
  }
  var count=index ? 42 : 52;
  for (var j=0;j<count;j++) {
    var u=.105+.89*j/count, side=j%2 ? 1 : -1;
    var p=stem(u), tangent=stem(u+.001);
    var length=(15+265*Math.pow(Math.sin(Math.PI*Math.pow(u,.69)),.94))*(.89+random()*.18);
    g.save();
    g.translate(p[0],p[1]);
    g.rotate(Math.atan2(tangent[1]-p[1],tangent[0]-p[0])+side*(1.53-.95*u+random()*.13));
    g.scale(1,side);
    var bend=(random()-.67)*.31;
    var pairs=Math.ceil(length/17);
    for (var n=0;n<2*pairs;n++) {
      var f=(n+1)/(2*pairs+2), dir=n%2 ? 1 : -1;
      g.save();
      g.translate(f*length,bend*f*f*length);
      g.rotate(Math.atan(2*bend*f)+dir*(1.27-.84*f+random()*.12));
      leaflet(Math.min(52,length*.39)*(.95+random()*.18)*Math.pow(1-f,.45),dir);
      g.restore();
    }
    g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(length*.5,0,length,bend*length);
    g.strokeStyle='#a7ad5c'; g.lineWidth=1.65; g.stroke();
    g.restore();
  }
  for (var s=0;s<160;s++) {
    var start=stem(s/160), end=stem((s+1)/160);
    g.beginPath(); g.moveTo(start[0],start[1]); g.lineTo(end[0],end[1]);
    g.lineCap='round'; g.lineWidth=10-9*s/160; g.strokeStyle='#546334'; g.stroke();
    g.lineWidth*=.44; g.strokeStyle='#c2b866'; g.stroke();
  }
  return sheet;
}


for (const id of [0,1]) {
  const specimen=fernSpecimen(id).toBuffer('image/png');
  const shade=await sharp(specimen).blur(5).linear([0,0,0,.27],[46,49,20,0]).png().toBuffer();
  await sharp({create:{width:940,height:1340,channels:4,background:'#00000000'}})
    .composite([{input:shade,left:13,top:16},{input:specimen,left:10,top:10}])
    .webp({quality:84,alphaQuality:78}).toFile('assets/images/theme-patterns/naturalist-fern-'+id+'.webp');
}

// A pressed meadow specimen, with the veins drawn into each blade and ray.
async function savePlate(sheet,name,blur=0) {
  let image=sharp(sheet.toBuffer('image/png'));
  if (blur) image=image.blur(blur);
  await image.webp({quality:88,alphaQuality:85})
    .toFile('assets/images/theme-patterns/naturalist-'+name+'.webp');
}
const meadow=createCanvas(640,940);
const pen=meadow.getContext('2d');
function stroke(path,color,width) {
  pen.beginPath();
  path();
  pen.strokeStyle=color;
  pen.lineWidth=width;
  pen.stroke();
}
function blade(x,y,angle,length) {
  pen.save();
  pen.translate(x,y);
  pen.rotate(angle);
  pen.scale(length,length);
  pen.beginPath();
  pen.moveTo(0,0);
  pen.bezierCurveTo(.35,-.21,.69,-.05,1,-.17);
  pen.bezierCurveTo(.67,.02,.29,.19,0,0);
  pen.fillStyle=random()<.5?'#526936':'#7b843e';
  pen.fill();
  stroke(()=>{
    pen.moveTo(0,0); pen.quadraticCurveTo(.56,.03,1,-.17);
    for(let i=1;i<8;i++){
      const x=i*.1,y=.04*x-.2*x*x;
      pen.moveTo(x,y);pen.lineTo(x+.13,y-.084);
      pen.moveTo(x,y);pen.lineTo(x+.09,y+.042);
    }
  },'#d3c185',.005);
  pen.restore();
}
function bloom(x,y,r,blue) {
  pen.save();
  pen.translate(x,y); pen.rotate(random()*2);
  pen.scale(r,r*(.78+random()*.2));
  const rays=blue?23:16;
  for(let i=0;i<rays;i++){
    pen.save();
    pen.rotate((i+random()*.28)*2*Math.PI/rays);
    const length=.83+random()*.2;
    pen.scale(length,length);
    pen.beginPath();pen.moveTo(.12,0);
    pen.bezierCurveTo(.38,-.11,.95,-.26,1,-.07);
    pen.lineTo(.95,0);pen.lineTo(1,.055);
    pen.bezierCurveTo(.95,.24,.4,.1,.12,0);
    const grad=pen.createLinearGradient(.15,0,1,0);
    grad.addColorStop(0,blue?'#362747':'#b27324');
    grad.addColorStop(.67,blue?'#54478a':'#e8a42c');
    grad.addColorStop(1,blue?'#9184c6':'#ffd36a');
    pen.fillStyle=grad;pen.fill();
    pen.strokeStyle=blue?'#433658':'#af7029';pen.lineWidth=.009;pen.stroke();
    for(let j=-1;j<=1;j++) stroke(()=>{
      pen.moveTo(.21,0);pen.quadraticCurveTo(.56,j*.08,.93,j*.065);
    },'rgba(255,239,178,.48)',.008);
    pen.restore();
  }
  pen.fillStyle='#402529';pen.beginPath();pen.arc(0,0,.28,0,Math.PI*2);pen.fill();
  for(let i=0;i<155;i++){
    const a=i*2.39996,d=.022*Math.sqrt(i);
    pen.fillStyle=['#a45f21','#e5a43a','#643d1c','#392927'][Math.floor(random()*4)];
    pen.beginPath();pen.arc(Math.cos(a)*d,Math.sin(a)*d,.019,0,Math.PI*2);pen.fill();
  }
  pen.restore();
}
pen.shadowColor='rgba(61,47,14,.22)';pen.shadowOffsetY=4;pen.shadowOffsetX=2;
for(const [x,y,r,blue,bend] of [[515,135,92,true,70],[284,280,114,false,-80],[130,520,76,true,35],[490,536,100,false,80],[353,657,57,true,-28]]){
  const stemX=u=>x+(457-x)*u+4*bend*u*(1-u);
  const stemY=u=>y+(944-y)*u;
  stroke(()=>{pen.moveTo(x,y);pen.quadraticCurveTo((x+457)/2+2*bend,(y+944)/2,457,944);},'#526532',6);
  for(let i=0;i<6;i++){
    const u=.22+i*.13;
    blade(stemX(u),stemY(u),i%2?-.96:-2.28,66+random()*97);
  }
  bloom(x,y,r,blue);
}
await savePlate(meadow,'meadow');

// Out-of-focus canopy shadows tapered to transparency on the inner edges.
const shade=createCanvas(560,400);
const brush=shade.getContext('2d');
for(let i=0;i<68;i++){
  const x=random()*560,y=random()*400;
  brush.fillStyle='rgba(56,76,30,'+(.48*(1-x/560)*(1-y/400))+')';
  brush.beginPath();brush.ellipse(x,y,25+55*random(),12+random()*18,random()*2,0,Math.PI*2);brush.fill();
}
await savePlate(shade,'canopy',10);
