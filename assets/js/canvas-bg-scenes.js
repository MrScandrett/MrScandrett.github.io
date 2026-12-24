/* Theme scenes for canvas-bg.js, loaded the first time a theme uses one of them:
 * orbit, herbarium, drafting, schematic, meters, atlas, maples and flurries.
 * canvas-bg.js owns the loop, the canvas and the shared brushes; `host` hands them over, and sync()
 * copies its live state before each frame. Tests: node --test tests/canvas-bg.test.mjs */
(function () {
  'use strict';
  window.ClassroomOSCanvasScenes = function (host) {
  var ctx, canvas, w, h, t, economy, view, env, currentBg;
  var wash = host.wash, facet = host.facet, circle = host.circle, scenery = host.scenery, starlight = host.starlight;
  var currentTheme = host.currentTheme, canAnimate = host.canAnimate, drawStudy = host.drawStudy, mirror = host.mirror;
  var scriptBase = host.scriptBase;
  function sync() {
    var now = host.state();
    ctx = now.ctx; canvas = now.canvas; w = now.w; h = now.h; t = now.t;
    economy = now.economy; view = now.view; env = now.env; currentBg = now.bg;
  }

  // Draw the far side of the rings and the moon before the planet so
  // their near-side passes can cross the illuminated limb.
  // Artwork credits and projection details in assets/textures/solar-system/README.md.
  var orbitImages = {};
  function orbitImage(file) {
    if (!orbitImages[file]) {
      var image = orbitImages[file] = new Image();
      image.onload = function () {
        sync();
        if (currentBg === 'orbit' && canvas && env.motion === 'still' && env.intensity && canAnimate()) {
          drawStudy();
          mirror();
        }
      };
      image.src = scriptBase + 'assets/textures/solar-system/' + file + '.webp';
    }
    var loaded = orbitImages[file];
    return loaded.complete && loaded.naturalWidth ? loaded : null;
  }

  // Local east-left projections from lessons/constellations.js. Positions on the
  // canvas are composed independently, not a sky chart for a particular date.
  var orbitFigures = [
    // Orion, Big Dipper, Cassiopeia. Each point stores x, y and visual magnitude.
    [[[-5, -8,.42],[2.5,-7,1.64],[-1.4,1,1.74],[0,.5,1.69],[1,-.4,2.23],[-3,9,2.06],[5,7,.13]], [[0,2,3,4,1],[2,5,6,4]]],
    [[[11,-6,1.79],[11,0,2.37],[4,2,2.44],[1,-2,3.31],[-4,-1,1.77],[-8,0,2.23],[-12,6,1.86]], [[0,1,2,3,0],[3,4,5,6]]],
    [[[7,1,2.28],[3,3.5,2.24],[1,-.7,2.15],[-2.6,-.2,2.68],[-6,-3.7,3.35]], [[0,1,2,3,4]]]
  ];
  function orbitFigure(index, x, y, scale) {
    var points = orbitFigures[index][0];
    ctx.save();
    ctx.translate(x + view.x * 3, y + view.y * 3);
    ctx.strokeStyle = 'rgba(162,206,255,.42)';
    ctx.lineWidth = .85;
    ctx.beginPath();
    orbitFigures[index][1].forEach(function (path) {
      path.forEach(function (id, i) {
        var p = points[id];
        if (i) ctx.lineTo(p[0]*scale, p[1]*scale);
        else ctx.moveTo(p[0]*scale, p[1]*scale);
      });
    });
    ctx.stroke();
    points.forEach(function (p, i) {
      var px = p[0]*scale, py = p[1]*scale, r = 2.6 - p[2]*.36;
      var warm = i === 0 && index !== 2;
      ctx.globalAlpha = .58 + .15*Math.sin(t*.014 + i*7 + index);
      wash(px, py, r*5, warm ? '#ff9454' : '#7bbaff');
      ctx.globalAlpha = 1;
      ctx.fillStyle = warm ? '#ffdcaa' : '#f5fbff';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI*2);
      ctx.fill();
    });
    ctx.restore();
  }

  function orbitGalaxies() {
    var galaxy = orbitImage('orbit-andromeda');
    var field = !economy && orbitImage('orbit-deep-field');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    if (field) {
      var span = Math.min(w*.78,h*.86);
      ctx.globalAlpha = .37;
      ctx.drawImage(field,w*.73-span/2,h*.73-span/2,span,span);
    }
    if (galaxy) {
      var width = Math.min(w*.39,h*.5);
      ctx.globalAlpha = .72;
      ctx.translate(w*.39+view.x,h*.16+view.y);
      ctx.rotate(-.34);
      ctx.drawImage(galaxy,-width/2,-width*.25,width,width*galaxy.naturalHeight/galaxy.naturalWidth);
    }
    ctx.restore();
  }

  // Compressed circular orbits. One axis follows the same light as the globe.
  // Intersect the moon's shadow ray with the visible hemisphere in planet radii.
  function orbitSatellites(world,seconds,radius,front) {
    if (world==='mars') return;
    var count = world==='jupiter' ? 2 : 1;
    var sx=-.81, sy=-.39, sz=Math.sqrt(1-sx*sx-sy*sy);
    var bx=.565, by=-.35, bz=-(sx*bx+sy*by)/sz;
    var norm=Math.hypot(bx,by,bz);
    var alignment={earth:51,jupiter:91,saturn:9}[world];
    for (var i=0;i<count;i++) {
      var phase=(seconds-alignment)*Math.PI*2/(i ? 31 : 24)+i*2;
      var distance=world==='saturn' ? 2.56 : i ? 2.15 : 1.72;
      var a=distance*Math.cos(phase), b=distance*Math.sin(phase);
      var x=a*sx+b*bx/norm, y=a*sy+b*by/norm, z=a*sz+b*bz/norm;
      if ((z>=0)!==front) continue;
      var size=world==='earth' ? .19 : i ? .067 : .103;
      var moon=world==='earth' && orbitImage('orbit-moon');
      if (world==='earth' && !moon) continue;
      ctx.save();
      ctx.scale(radius,radius);
      if (front && a>0 && Math.abs(b)<1) {
        var depth=a-Math.sqrt(1-b*b);
        if (z-depth*sz>0) {
          ctx.save();
          ctx.beginPath(); ctx.arc(0,0,1,0,Math.PI*2); ctx.clip();
          ctx.translate(x-depth*sx,y-depth*sy);
          ctx.rotate(.45);
          ctx.scale(1.3,1);
          var shadow=ctx.createRadialGradient(0,0,0,0,0,size*1.45);
          shadow.addColorStop(0,'rgba(0,2,15,.94)');
          shadow.addColorStop(.48,'rgba(0,2,15,.78)');
          shadow.addColorStop(1,'rgba(0,2,15,0)');
          ctx.fillStyle=shadow; ctx.fillRect(-2,-2,4,4);
          ctx.restore();
        }
      }
      ctx.translate(x,y);
      if (moon) ctx.drawImage(moon,-size,-size,size*2,size*2);
      else {
        var surface=ctx.createRadialGradient(-size*.57,-size*.38,0,0,0,size);
        surface.addColorStop(0,i ? '#fff7de' : '#ffdf99');
        surface.addColorStop(.55,i ? '#aaa29a' : '#b07946');
        surface.addColorStop(1,'#141324');
        ctx.fillStyle=surface;
        ctx.beginPath(); ctx.arc(0,0,size,0,Math.PI*2); ctx.fill();
      }
      if (a<0 && Math.abs(b)<1) {
        ctx.globalAlpha*=Math.min(1,(1-Math.abs(b))*5)*.93;
        ctx.fillStyle='#080b18';
        ctx.beginPath(); ctx.arc(0,0,size,0,Math.PI*2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function orbitFlyby(seconds) {
    var elapsed = (seconds + 23) % 70;
    var probe = elapsed < 35;
    var u = (elapsed % 35) / (probe ? 19 : 9);
    if (u >= 1 || env.motion === 'still') return;
    ctx.save();
    if (probe) {
      var body = orbitImage('orbit-voyager');
      var size = Math.min(w,h)*(.22+.15*Math.sin(Math.PI*u));
      if (body) {
        ctx.translate((w+size)*u-size/2,h*(.76-.32*u));
        ctx.rotate(-.23+.38*u);
        ctx.drawImage(body,-size*.43,-size*.41,size,size*596/720);
      }
    } else {
      ctx.translate(w*(1.08-1.35*u), h*(.06+.4*u));
      ctx.rotate(Math.atan2(-.4*h,1.35*w));
      var length = Math.min(220,w*.27);
      for (var i=0; i<2; i++) {
        var tail = ctx.createLinearGradient(0,0,length,0);
        tail.addColorStop(0, i ? '#fce6ba' : '#a1dfff');
        tail.addColorStop(.28, i ? 'rgba(255,213,159,.14)' : 'rgba(107,198,255,.38)');
        tail.addColorStop(1,'transparent');
        facet(0,0,length,-5,length,i ? 26 : 5,tail);
        ctx.rotate(.06);
      }
      wash(0,0,14,'#9cdeff');
      wash(0,0,5,'#fff');
    }
    ctx.restore();
  }

  // Cache the inverse projection. Only longitude changes as a world turns.
  // The terminator, atmosphere and ring shadow stay fixed relative to the sun.
  var orbitGlobes = {};
  function makeOrbitGlobe(world, map, clouds) {
    var sheet = document.createElement('canvas');
    sheet.width = 1024;
    sheet.height = 512;
    var g = sheet.getContext('2d');
    g.drawImage(map,0,0,1024,512);
    var source = g.getImageData(0,0,1024,512).data;
    if (clouds) {
      g.drawImage(clouds,0,0,1024,512);
      var cloud = g.getImageData(0,0,1024,512).data;
      for (var k=0; k<source.length; k+=4) {
        var opacity = cloud[k]/255;
        for (var channel=0; channel<3; channel++) source[k+channel] += (255-source[k+channel])*opacity;
      }
    }
    var size = 320, sat = world === 'saturn';
    sheet.width = sheet.height = size;
    var frame = g.createImageData(size,size), pixels = frame.data;
    var offset = new Uint32Array(size*size), light = new Float32Array(size*size);
    var haze = new Uint8ClampedArray(pixels.length);
    var tilt = sat ? .32 : .12, sin = Math.sin(tilt), cos = Math.cos(tilt);
    var tint = {earth:[65,168,255], mars:[215,89,39], jupiter:[130,99,76], saturn:[154,131,89]}[world];
    for (var j=0; j<size; j++) for (var i=0; i<size; i++) {
      var x=(i+.5)*2/size-1, y=(j+.5)*2/size-1, z2=1-x*x-y*y;
      if (z2<=0) continue;
      var z=Math.sqrt(z2), lat=y*cos-z*sin, n=j*size+i;
      var u=.5+Math.atan2(x,y*sin+z*cos)/(2*Math.PI);
      var v=.5+Math.asin(lat)/Math.PI;
      offset[n]=Math.floor(v*512)*1024+Math.floor(u*1024);
      var dot=-.81*x-.39*y+.438*z;
      light[n]=.065+1.21*Math.sqrt(Math.max(0,dot));
      if (sat && lat>0) {
        var d=lat/(.438*sin+.39*cos), hit=Math.hypot(x-.81*d,(y-.39*d)/sin);
        if (hit>1.171 && hit<2.331 && Math.abs(hit-1.95)>.038) light[n]*=.49;
      }
      var scatter=Math.pow(1-z,3)*Math.sqrt(Math.max(0,dot+.09));
      for (var c=0;c<3;c++) haze[4*n+c]=[3,5,13][c]+scatter*tint[c];
      pixels[4*n+3]=Math.min(255,z2*size*64);
    }
    var last=-1;
    return function (seconds) {
      var speed={earth:5,mars:4.8,jupiter:12,saturn:11}[world];
      var longitude=Math.floor(seconds*15)*speed/15;
      var shift=Math.floor(longitude), fraction=longitude-shift;
      if (longitude!==last) {
        last=longitude;
        for (var a=0; a<offset.length; a++) {
          if (!light[a]) continue;
          var p=a*4, b=4*((offset[a]&~1023) | ((offset[a]-shift)&1023));
          var left=(b&4095)===0 ? b+4092 : b-4;
          for (var ch=0;ch<3;ch++) {
            var value=source[b+ch]+fraction*(source[left+ch]-source[b+ch]);
            pixels[p+ch]=value*light[a]+haze[p+ch];
          }
        }
        g.putImageData(frame,0,0);
      }
      return sheet;
    };
  }

  function turningWorld(world,seconds) {
    if (economy || env.motion==='still' || (window.location && window.location.protocol==='file:')) return null;
    if (!orbitGlobes[world]) {
      var surface=orbitImage(world==='earth' ? 'earth-day-1k' : world+'-1k');
      var clouds=world==='earth' && orbitImage('earth-clouds-1k');
      if (!surface || (world==='earth' && !clouds) || (world==='saturn' && !orbitImage('orbit-rings'))) return null;
      orbitGlobes[world]=makeOrbitGlobe(world,surface,clouds);
    }
    return orbitGlobes[world](seconds);
  }

  function orbitRocks(seconds) {
    var phase=(seconds+51)%70;
    if (phase>13 || env.motion==='still' || economy) return;
    // Irregular rotating latitude rings, shaded per triangle in camera space.
    for (var rock=0;rock<3;rock++) {
      var u=(phase-rock*1.3)/(8+rock);
      if (u<0 || u>1) continue;
      var radius=Math.min(w,h)*[.041,.015,.009][rock];
      ctx.save();
      ctx.translate((w+radius*4)*u-radius*2,h*(.68-.31*u+.055*rock));
      ctx.rotate(-.46);
      ctx.scale(radius*1.24,radius*.87);
      var prev=[], faces=[];
      var rows=rock ? 9 : 16, cols=rock ? 15 : 27;
      for (var row=0;row<=rows;row++) {
        var ring=[], lat=Math.PI*(row/rows-.5);
        for (var col=0;col<cols;col++) {
          var az=col*Math.PI*2/cols, angle=az+seconds*(.53+rock*.22);
          var rough=Math.sin((row*47+col*23+rock)*12.9898)*43758.545;
          var r=1+(.11*Math.sin(3*az+lat*4)+.06*Math.cos(5*az-lat)+.095*(rough-Math.floor(rough)-.5))*Math.cos(lat);
          ring.push([r*Math.cos(lat)*Math.sin(angle),r*Math.sin(lat),r*Math.cos(lat)*Math.cos(angle)]);
        }
        if (row) for (var i=0;i<cols;i++) {
          var next=(i+1)%cols;
          faces.push([prev[i],prev[next],ring[i]],[ring[i],prev[next],ring[next]]);
        }
        prev=ring;
      }
      faces.forEach(function (face) {
        var a=face[0], b=face[1], c=face[2];
        var x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2];
        var dx=c[0]-a[0], dy=c[1]-a[1], dz=c[2]-a[2];
        var nx=y*dz-z*dy, ny=z*dx-x*dz, nz=x*dy-y*dx;
        if (nz<=0) return;
        var l=16+157*Math.max(0,(-.54*nx-.74*ny+.4*nz)/Math.hypot(nx,ny,nz));
        ctx.fillStyle=ctx.strokeStyle='rgb('+Math.round(l*1.08)+','+Math.round(l)+','+Math.round(l*.88+6)+')';
        ctx.lineWidth=.65/radius;
        ctx.beginPath();
        ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.lineTo(c[0],c[1]);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      ctx.restore();
    }
  }

  function orbitalStudy() {
    var seconds = t / 60;
    var sky = orbitImage('milky-way-1k');
    ctx.save();
    if (sky) {
      var width = Math.max(w,2*h);
      ctx.globalAlpha = .57;
      ctx.drawImage(sky,(w-width)/2,(h-width/2)/2,width,width/2);
    }
    orbitGalaxies();
    var dust = orbitImage('orbit-orion');
    if (dust) {
      var span = Math.min(w*.94,h*1.18);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = .46;
      ctx.translate(w*.24+view.x*5,h*.51+view.y*4);
      ctx.rotate(-.48);
      ctx.drawImage(dust,-span/2,-span*.37,span,span*.74);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    starlight();
    ctx.restore();
    var unit = Math.min(w/120,h/82);
    orbitFigure(0,.105*w,.31*h,unit);
    orbitFigure(1,.22*w,.81*h,unit*1.16);
    orbitFigure(2,.87*w,.78*h,unit);
    var worlds = ['saturn','earth','jupiter','mars'];
    var slot = Math.floor(seconds/40), progress = seconds%40;
    // Release the previous globe's pixel buffers after each transition.
    if (progress < 34 && Object.keys(orbitGlobes).length > 1) {
      Object.keys(orbitGlobes).forEach(function (key) {
        if (key !== worlds[slot%worlds.length]) delete orbitGlobes[key];
      });
    }
    var r = Math.min(w*.105,h*.147);
    for (var i=0; i<2; i++) {
      if (i && progress < 34) break;
      var world = worlds[(slot+i)%worlds.length];
      var rotating = turningWorld(world,seconds);
      var globe = rotating || orbitImage('orbit-'+world);
      if (!globe) continue;
      var fade = Math.max(0,(progress-35)/5);
      ctx.save();
      ctx.globalAlpha = i ? fade : 1-fade;
      ctx.translate(Math.min(w*.79,w-r*2.4-8)+view.x*6, h*.265+view.y*5+Math.sin(seconds*.08)*h*.012);
      ctx.rotate(world === 'saturn' ? -.31 : -.18);
      var radius = world === 'mars' ? r*.73 : r;
      var half = rotating ? radius : radius*globe.naturalWidth/globe.naturalHeight;
      orbitSatellites(world,seconds,radius,false);
      var halo = ctx.createRadialGradient(-radius*.09,-radius*.06,radius*.78,0,0,radius*1.2);
      halo.addColorStop(0,world==='earth' ? '#67caff' : world==='mars' ? '#e37848' : '#f7cf95');
      halo.addColorStop(.62,'rgba(95,151,221,.08)');
      halo.addColorStop(1,'transparent');
      ctx.fillStyle=halo;
      ctx.fillRect(-radius*1.2,-radius*1.2,radius*2.4,radius*2.4);
      ctx.drawImage(globe,-half,-radius,half*2,radius*2);
      if (rotating && world==='saturn') {
        ctx.drawImage(orbitImages['orbit-rings'],-radius*2.4,-radius,radius*4.8,radius*2);
      }
      orbitSatellites(world,seconds,radius,true);
      ctx.restore();
    }
    orbitFlyby(seconds);
    orbitRocks(seconds);
  }

  // Detailed fern plates are built offline by scripts/build/build-naturalist.mjs.
  var herbariumArt = [];
  function fernPlate(index) {
    if (!herbariumArt[index]) {
      var plate=herbariumArt[index]=new Image();
      plate.onload=function () {
        sync();
        if (currentBg==='herbarium' && canvas && canAnimate() && env.motion==='still') {
          drawStudy();
          mirror();
        }
      };
      var name=typeof index==='number' ? 'fern-'+index : index;
      plate.src=scriptBase+'assets/images/theme-patterns/naturalist-'+name+'.webp';
    }
    return herbariumArt[index];
  }

  function herbariumLight(clock) {
    var shade=fernPlate('canopy');
    if (!shade.complete || !shade.naturalWidth) return;
    var width=Math.min(w*.75,h*1.14);
    ctx.save();
    ctx.globalAlpha=.44;
    ctx.drawImage(shade,-width*.09,-width*.07+Math.cos(clock*.31)*width*.016,width,width*.715);
    ctx.translate(w,h);
    ctx.rotate(Math.PI);
    ctx.globalAlpha=.32;
    ctx.drawImage(shade,-width*.12,-width*.08+Math.sin(clock*.27)*width*.018,width,width*.715);
    ctx.restore();
  }

  // Botanical ink study of a nodding grass panicle.
  function herbariumGrass() {
    var size=Math.min(w*.37,h*.49);
    ctx.save();
    ctx.translate(-size*.06,size*.025);
    ctx.scale(size/300,size/300);
    ctx.rotate(.21);
    ctx.strokeStyle='#615631';
    ctx.globalAlpha=.64;
    ctx.lineWidth=1.35;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(170,-14,287,35); ctx.stroke();
    for (var j=0;j<13;j++) {
      var u=.19+.059*j;
      ctx.save();
      ctx.translate(340*u-53*u*u,63*u*u-28*u);
      ctx.rotate(.33*u+(j%2 ? .66 : -.57));
      var stem=97-58*u;
      ctx.lineWidth=.85;
      ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(stem*.64,-5,stem,9); ctx.stroke();
      for (var k=0;k<5;k++) {
        var f=.36+.155*k;
        ctx.save();
        ctx.translate(stem*(1.28*f-.28*f*f),19*f*f-10*f);
        ctx.rotate(f*.43+(k%2 ? -.44 : .47));
        ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(9,-8,24,-2);
        ctx.quadraticCurveTo(8,5,0,0);ctx.moveTo(0,0);ctx.lineTo(34,-4);ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function meadowButterfly(clock,scale) {
    if (economy || env.motion==='still') return;
    var u=((clock+37)%42)/15;
    if (u>=1) return;
    var glide=Math.sin(Math.PI*u);
    var flap=.23+.77*Math.abs(Math.cos(clock*9+.8*Math.sin(clock*4)));
    ctx.save();
    ctx.translate(w+scale*(.2-.72*glide+.055*Math.sin(clock*1.75)),
      h-scale*(.25+.69*glide+.06*Math.sin(clock*2.4)));
    ctx.rotate((u-.5)*4+.29*Math.sin(clock*2));
    var size=Math.max(15,scale*.063);
    ctx.scale(size,size);
    for (var side=-1;side<=1;side+=2) {
      ctx.save();ctx.scale(side*flap,1);
      ctx.fillStyle='#d67821';ctx.strokeStyle='#2d2019';ctx.lineWidth=.095;
      ctx.beginPath();ctx.moveTo(0,0);
      ctx.bezierCurveTo(.33,-.65,1.15,-1.02,1,-.5);
      ctx.bezierCurveTo(.91,-.17,.84,.03,.56,.1);
      ctx.bezierCurveTo(1,.47,.44,1,.07,.33);
      ctx.closePath();ctx.fill();ctx.stroke();
      ctx.lineWidth=.036;
      ctx.beginPath();
      for (var i=0;i<5;i++) {
        ctx.moveTo(.04,.03);ctx.quadraticCurveTo(.38,-.19,.97-.069*i,-.59+.15*i);
        ctx.moveTo(.09,.11);ctx.lineTo(.64-.078*i,.21+.096*i);
      }
      ctx.stroke();
      ctx.fillStyle='#ffefcf';
      for(var j=0;j<5;j++){
        ctx.beginPath();ctx.arc(.989-.045*j,-.56+.114*j,.034,0,2*Math.PI);ctx.fill();
      }
      ctx.beginPath();ctx.moveTo(0,-.17);ctx.quadraticCurveTo(.07,-.45,.25,-.54);ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle='#30271d';
    ctx.beginPath();ctx.ellipse(0,.06,.075,.43,0,0,2*Math.PI);ctx.fill();
    ctx.restore();
  }

  function fernStudy() {
    var clock=t/60;
    herbariumLight(clock);
    herbariumGrass();
    for (var i=0;i<2;i++) {
      var art=fernPlate(i);
      if (!art.complete || !art.naturalWidth) continue;
      var height=Math.min(h*.83,w*.98)*(i ? .75 : 1);
      var scale=height/art.height;
      ctx.save();
      if (i) { ctx.translate(w,h); ctx.rotate(Math.PI); }
      ctx.translate(w*.025,h+height*.04);
      ctx.rotate((i ? .17 : -.04)+.005*Math.sin(t/240+i));
      ctx.globalAlpha=i ? .77 : 1;
      ctx.drawImage(art,-320*scale,-height,art.width*scale,height);
      ctx.restore();
    }
    var bouquet=fernPlate('meadow');
    var span=Math.min(w*.53,h*.54);
    if (bouquet.complete && bouquet.naturalWidth) {
      ctx.drawImage(bouquet,w-span*.65,h-span*.97,span*640/940,span);
      meadowButterfly(clock,span);
    }
  }

  function rosetteStudy() {
    var r = Math.min(w * 0.19, h * 0.2);
    ctx.translate(w - r * 0.94, h - r * 1.1);
    ctx.strokeStyle = '#844427';
    ctx.lineWidth = 1;
    var turn = Math.PI * 2;
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, r * [1, 2, 2.06][i], 0, turn);
      ctx.stroke();
    }
    var sweep = (t / 210) % 6;
    for (var j = 0; j < 6; j++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(2.2 * r, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r, 0, r, 0, turn);
      ctx.strokeStyle = '#ad6949';
      ctx.stroke();
      if (j === Math.floor(sweep)) {
        var a = turn * (sweep - j);
        ctx.beginPath();
        ctx.arc(r, 0, r, 0, a);
        ctx.lineTo(r, 0);
        ctx.strokeStyle = '#692410';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.lineWidth = 1;
        wash(r + r * Math.cos(a), r * Math.sin(a), 9, '#b24312');
      }
      ctx.rotate(turn / 6);
    }
  }

  // Cache the cabinet and dial engraving. Only the flanges and needles move.
  var studioPlate;
  function tapeDeck() {
    var radius = Math.min(w * .174, h * .184, Math.max(106, w * .104));
    var inset = radius * 1.09, axis = h * .39, meter = h * .79;
    var tau = Math.PI * 2;
    var c = ctx;
    function metal(x, y, dx, dy, colors) {
      var g = c.createLinearGradient(x, y, x + dx, y + dy);
      colors.forEach(function (color, i) { g.addColorStop(i / (colors.length - 1), color); });
      return g;
    }
    function disk(x, y, r, color) {
      c.beginPath(); c.arc(x, y, r, 0, tau); c.fillStyle = color; c.fill();
    }
    function line(x, y, endX, endY, width, color) {
      c.beginPath(); c.moveTo(x, y); c.lineTo(endX, endY);
      c.strokeStyle = color; c.lineWidth = width; c.stroke();
    }
    function station(side, y) {
      c.save();
      c.translate(side ? w - inset : inset, y);
      c.scale(radius / 100, radius / 100);
    }
    var steel = ['#403932', '#e4daca', '#857f76', '#fff2d8', '#57534f'];
    if (!studioPlate || studioPlate.width !== w || studioPlate.height !== h) {
      studioPlate = document.createElement('canvas');
      studioPlate.width = w; studioPlate.height = h;
      c = studioPlate.getContext('2d');
      var seed = 73;
      function noise() {
        seed = seed * 16807 % 2147483647;
        return seed / 2147483647;
      }
      c.fillStyle = metal(0, 0, w, 0, ['#39190f', '#99512b', '#422318', '#281813', '#422318', '#99512b', '#39190f']);
      c.fillRect(0, 0, w, h);
      // Long, uneven walnut fibres around the recessed transport.
      for (var i = 0; i < w * 1.45; i++) {
        var x = noise() * w, bend = 9 * Math.sin(x / 38);
        c.beginPath(); c.moveTo(x, 0);
        c.bezierCurveTo(x + bend, h * .28, x - 2 * bend, h * .67, x + bend, h);
        c.lineWidth = .3 + noise() * 2;
        c.strokeStyle = noise() < .6 ? 'rgba(22,6,2,.19)' : 'rgba(255,173,93,.12)';
        c.stroke();
      }
      var top = axis - radius * 1.14, height = radius * 2.62;
      c.fillStyle = '#100d0b'; c.fillRect(0, top - 4, w, height + 10);
      c.fillStyle = metal(0, top, 0, height, ['#c8baa4', '#5a554f', '#252220', '#48413b', '#191715']);
      c.fillRect(0, top, w, height);
      for (i = 0; i < height * 3; i++) {
        x = noise() * w;
        line(x, top + i / 3, x + noise() * w * .4, top + i / 3, .6, noise() < .5 ? '#ffffff15' : '#00000026');
      }
      var tapeY = axis + radius * 1.23;
      line(inset, tapeY, w - inset, tapeY, 3, '#120a06');
      for (var side = 0; side < 2; side++) {
        station(side, axis);
        disk(0, 4, 102, '#100c0a');
        disk(0, 0, 97, '#26201c');
        var roll = side ? 58 : 76;
        for (i = roll; i > 24; i -= 1.4) disk(0, 0, i, noise() < .5 ? '#512d1d' : '#432215');
        var sign = side ? 1 : -1;
        var angle = Math.acos((roll + 9) / 114);
        line(sign * roll * Math.sin(angle), roll * Math.cos(angle), -sign * 9 * Math.sin(angle), 114 - 9 * Math.cos(angle), 3, '#21120b');
        disk(0, 114, 10, '#0c0908');
        disk(0, 114, 7, metal(-7, 107, 14, 14, steel));
        disk(0, 114, 3, '#191613');
        c.restore();

        station(side, meter);
        var glow = c.createRadialGradient(0, 0, 10, 0, 0, 114);
        glow.addColorStop(0, '#ffc26099'); glow.addColorStop(1, '#ff9c2300');
        c.fillStyle = glow; c.fillRect(-115, -115, 230, 230);
        c.fillStyle = metal(0, -42, 0, 84, steel); c.fillRect(-79, -42, 158, 84);
        c.fillStyle = '#100f0d'; c.fillRect(-77, -40, 154, 80);
        c.fillStyle = metal(0, -32, 0, 64, ['#965022', '#ffcd78', '#ffe7a5', '#cb782e']);
        c.fillRect(-69, -32, 138, 64);
        for (i = -12; i <= 12; i++) {
          var a = i * .061, length = i % 3 ? 4 : 9;
          line(80 * Math.sin(a), 60 - 80 * Math.cos(a), (80 + length) * Math.sin(a),
            60 - (80 + length) * Math.cos(a), i % 3 ? 1 : 2, i >= 6 ? '#ad2917' : '#392418');
        }
        c.fillStyle = '#412412'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center';
        c.fillText('VU', 0, 13);
        c.font = 'bold 8px sans-serif';
        c.fillText('−20', -54, 12); c.fillText('0', 25, -5); c.fillText('+3', 52, 12);
        c.restore();
      }
      var shade = metal(0, 0, w, 0, ['#140f0a00', '#19130fbb', '#19130fee', '#19130fbb', '#140f0a00']);
      c.fillStyle = shade; c.fillRect(0, 0, w, h);
      c = ctx;
    }
    c.drawImage(studioPlate, 0, 0);
    for (var channel = 0; channel < 2; channel++) {
      station(channel, axis);
      // Both reels pull at the same tape speed, with different pack radii.
      var finish = metal(-90, -70, 180, 140, steel);
      c.rotate(-t * .00095 * 76 / (channel ? 58 : 76) + channel);
      c.beginPath(); c.arc(0, 0, 97, 0, tau);
      c.arc(0, 0, 88, 0, tau, true);
      c.fillStyle = finish; c.fill();
      for (var spoke = 0; spoke < 3; spoke++) {
        c.rotate(tau / 3);
        c.beginPath(); c.moveTo(10, -17); c.lineTo(91, -9);
        c.lineTo(91, 9); c.lineTo(10, 17); c.closePath(); c.fill();
        disk(72, 0, 3, '#463932');
      }
      disk(0, 0, 26, '#201c18'); disk(0, 0, 22, finish);
      disk(0, 0, 13, '#151312'); disk(0, 0, 6, finish);
      c.restore();
      station(channel, meter);
      var swing = .28 * Math.sin(t / 33) + .14 * Math.sin(t / 14 + channel * .55);
      line(30 * Math.sin(swing), 30, 83 * Math.sin(swing), 60 - 83 * Math.cos(swing), 1.7, '#41180f');
      c.restore();
    }
  }

  function mechanism() {
    var unit = Math.min(w / 5, h / 4);
    ctx.translate(w - unit * 3.1, h - unit * 1.2);
    ctx.scale(unit, unit);
    ctx.strokeStyle = '#b4f6ff';
    ctx.lineWidth = 0.013;
    ctx.save();
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = 0.005;
    ctx.beginPath();
    for (var n = -20; n <= 16; n++) {
      ctx.moveTo(-4, n / 5); ctx.lineTo(4, n / 5);
      ctx.moveTo(n / 5, -4); ctx.lineTo(n / 5, 2);
    }
    ctx.stroke();
    ctx.restore();
    for (var i = 0; i < 2; i++) {
      ctx.save();
      ctx.translate(i * 2, 0);
      ctx.rotate((i ? -1 : 1) * t / 270 + i * Math.PI / 20);
      circle(0, 0, 0.9);
      circle(0, 0, 0.16, null);
      circle(0, 0, 0.78);
      ctx.beginPath();
      for (var j = 0; j < 20; j++) {
        ctx.moveTo(0.89, -0.092); ctx.lineTo(1.08, -0.058);
        ctx.lineTo(1.08, 0.058); ctx.lineTo(0.89, 0.092);
        ctx.rotate(Math.PI / 10);
      }
      ctx.stroke();
      for (var m = 0; m < 6; m++) {
        circle(0.49, 0, 0.16);
        ctx.rotate(Math.PI / 3);
      }
      ctx.restore();
    }
  }

  // Northern patterns from lessons/constellations.js, rounded to 0.01°.
  // [name, [right ascension in degrees, declination, magnitude, spectral type][], edges]
  var northPatterns = [
    ["Ursa Major",[[165.93,61.75,1.79,"K"],[165.46,56.38,2.37,"A"],[178.46,53.69,2.44,"A"],[183.86,57.03,3.31,"A"],[193.51,55.96,1.77,"A"],[200.98,54.93,2.23,"A"],[206.89,49.31,1.86,"B"]],[[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6]]],
    ["Cassiopeia",[[10.13,56.54,2.24,"K"],[2.29,59.15,2.28,"F"],[14.18,60.72,2.15,"B"],[21.45,60.24,2.68,"A"],[28.6,63.67,3.35,"B"]],[[1,0],[0,2],[2,3],[3,4]]],
    ["Cygnus",[[310.36,45.28,1.25,"A"],[305.56,40.26,2.23,"F"],[311.55,33.97,2.48,"K"],[296.24,45.13,2.86,"B"],[292.68,27.96,3.05,"K"]],[[0,1],[1,2],[1,3],[1,4]]],
    ["Aries",[[31.79,23.46,2.01,"K"],[28.66,20.81,2.65,"A"],[28.38,19.29,3.86,"A"],[47.91,19.73,4.37,"G"]],[[2,1],[1,0],[0,3]]],
    ["Taurus",[[68.98,16.51,0.86,"K"],[81.57,28.61,1.65,"B"],[84.41,21.14,3.03,"B"],[67.15,19.18,3.53,"G"],[64.95,15.63,3.65,"G"],[65.73,17.54,3.76,"G"]],[[0,1],[0,2],[0,3],[3,5],[5,4]]],
    ["Gemini",[[113.65,31.89,1.58,"A"],[116.33,28.03,1.14,"K"],[99.43,16.4,1.92,"A"],[110.03,21.98,3.53,"F"],[100.98,25.13,2.98,"G"],[106.03,20.57,3.79,"G"],[95.74,22.51,2.87,"M"],[93.72,22.51,3.28,"M"]],[[0,1],[0,4],[4,6],[6,7],[1,3],[3,2],[3,5],[5,4]]],
    ["Cancer",[[124.13,9.19,3.52,"K"],[134.62,11.86,4.25,"A"],[130.82,21.47,4.65,"A"],[131.17,18.15,3.94,"K"],[131.67,28.76,4.02,"G"]],[[0,3],[3,1],[3,2],[2,4]]],
    ["Pisces",[[15.7,31.8,5.5,"B"],[18.44,24.58,4.66,"K"],[19.87,27.26,4.75,"A"],[22.87,15.35,3.62,"G"],[26.35,9.16,4.26,"G"],[30.51,2.76,3.82,"A"],[28.39,3.19,4.6,"G"],[25.36,5.49,4.44,"K"],[22.55,6.14,4.84,"K"],[15.74,7.89,4.28,"G"],[12.07,7.3,5.91,"G"],[5.15,8.19,5.37,"K"],[359.83,6.86,4.03,"F"],[354.99,5.63,4.12,"F"],[356.6,3.49,5.02,"M"],[355.51,1.78,4.51,"A"],[351.73,1.26,4.94,"A"],[349.29,3.28,3.7,"G"],[350.09,5.38,5.07,"K"],[351.99,6.38,4.3,"K"]],[[0,1],[0,2],[2,1],[1,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,13]]],
    ["Leo",[[152.09,11.97,1.35,"B"],[154.99,19.84,2.01,"K"],[154.17,23.42,3.43,"F"],[146.46,23.77,2.98,"K"],[177.26,14.57,2.14,"A"],[168.53,20.52,2.56,"A"],[168.56,15.43,3.34,"A"]],[[3,2],[2,1],[1,0],[0,6],[6,5],[5,4],[1,5]]]
  ];
  var atlasPlate;
  function engraveAtlas(size) {
    var plate = document.createElement('canvas');
    plate.width = plate.height = size;
    var pen = plate.getContext('2d'), tau = Math.PI * 2;
    pen.translate(size / 2, size / 2);
    pen.scale(size / 1000, size / 1000);
    function ring(r, ink, weight) {
      pen.beginPath(); pen.arc(0, 0, r, 0, tau);
      pen.strokeStyle = ink; pen.lineWidth = weight; pen.stroke();
    }
    // Polar equidistant map, increasing right ascension clockwise around the north pole.
    function project(star) {
      var a = star[0] * Math.PI / 180, distance = (90 - star[1]) * 5;
      return [distance * Math.sin(a), -distance * Math.cos(a)];
    }
    var enamel = pen.createRadialGradient(0, 0, 0, 0, 0, 498);
    enamel.addColorStop(0, '#15435a'); enamel.addColorStop(.75, '#0b293f'); enamel.addColorStop(1, '#031322');
    pen.beginPath(); pen.arc(0, 0, 498, 0, tau); pen.fillStyle = enamel; pen.fill();
    pen.textAlign = 'center';
    for (var i = 1; i <= 6; i++) ring(75 * i, i === 6 ? '#f4cb88' : '#8cd5dc66', 1.4);
    for (var hour = 0; hour < 24; hour++) {
      pen.save(); pen.rotate(hour * tau / 24);
      pen.beginPath(); pen.moveTo(0, -12); pen.lineTo(0, -450);
      pen.strokeStyle = hour % 6 ? '#85cacf55' : '#f4cb8899'; pen.stroke();
      pen.fillStyle = '#f9dda2'; pen.font = '22px Georgia, serif';
      pen.fillText(hour + 'h', 0, -461);
      pen.restore();
    }
    // Northern half of the ecliptic, sampled by ecliptic longitude.
    pen.beginPath();
    var tilt = 23.44 * Math.PI / 180;
    for (var degree = 0; degree <= 180; degree++) {
      var lon = degree * Math.PI / 180;
      var point = project([Math.atan2(Math.sin(lon) * Math.cos(tilt), Math.cos(lon)) * 180 / Math.PI,
        Math.asin(Math.sin(lon) * Math.sin(tilt)) * 180 / Math.PI]);
      if (degree) pen.lineTo(point[0], point[1]);
      else pen.moveTo(point[0], point[1]);
    }
    pen.strokeStyle = '#e49552aa'; pen.lineWidth = 3; pen.stroke();
    var colors = { O: '#b0c4ff', B: '#ccd9ff', A: '#eaf0ff', F: '#fff6ee', G: '#ffe8c4', K: '#ffcc88', M: '#ff9966' };
    northPatterns.forEach(function (group) {
      var points = group[1].map(project);
      pen.beginPath();
      group[2].forEach(function (pair) {
        var from = points[pair[0]], to = points[pair[1]];
        pen.moveTo(from[0], from[1]); pen.lineTo(to[0], to[1]);
      });
      pen.strokeStyle = '#aedff5ce'; pen.lineWidth = 2; pen.stroke();
      points.forEach(function (p, j) {
        var star = group[1][j], r = Math.max(2.6, 8 - star[2]);
        pen.fillStyle = colors[star[3]] || '#fff6ee';
        pen.beginPath(); pen.arc(p[0], p[1], r, 0, tau); pen.fill();
      });
    });
    ring(490, '#d8a760', 3);
    return plate;
  }

  function starAtlas() {
    var tau = Math.PI * 2, r = Math.min(w * .32, h * .41);
    var x = w - r * 1.04, y = Math.max(r * 1.08, h * .36);
    // Dome ribs and an engraved horizon rail frame the open reading area.
    var vault = ctx.createRadialGradient(x, y, r, x, y, Math.max(w, h));
    vault.addColorStop(0, '#265773'); vault.addColorStop(.54, '#0a2235'); vault.addColorStop(1, '#030e1b');
    ctx.fillStyle = vault; ctx.fillRect(0, 0, w, h);
    for (var rib = 0; rib < 5; rib++) {
      ctx.beginPath(); ctx.ellipse(w / 2, h * .96, w * (.12 + rib * .112), h * 1.03, 0, Math.PI, tau);
      ctx.lineWidth = 9; ctx.strokeStyle = '#020e1a77'; ctx.stroke();
      ctx.lineWidth = 1.4; ctx.strokeStyle = '#f8d59a55'; ctx.stroke();
    }
    ctx.fillStyle = '#d7a65c88'; ctx.fillRect(0, h * .96, w, 2);
    for (var tick = 0; tick < w; tick += 6) ctx.fillRect(tick, h * .96, 1, tick % 30 ? 5 : 12);
    ctx.translate(x, y);
    ctx.scale(r / 500, r / 500);
    var brass = ctx.createLinearGradient(-300, -400, 300, 400);
    ['#66401f', '#ffe5a4', '#986030', '#e2b36a', '#73502d', '#ffdf94', '#633f22'].forEach(function (color, i) {
      brass.addColorStop(i / 6, color);
    });
    ctx.strokeStyle = '#020d19'; ctx.lineWidth = 14; circle(0, 5, 492, brass);
    ctx.lineWidth = 3; circle(0, 0, 484); circle(0, 0, 444);
    ctx.save();
    for (var mark = 0; mark < 180; mark++) {
      ctx.fillStyle = '#39200e'; ctx.fillRect(-1, -483, mark % 5 ? 2 : 4, mark % 5 ? 11 : 24);
      ctx.rotate(tau / 180);
    }
    ctx.restore();
    var size = Math.min(economy ? 768 : 1440, Math.ceil(r * 3));
    if (!atlasPlate || atlasPlate.width !== size) atlasPlate = engraveAtlas(size);
    ctx.save();
    ctx.rotate(.36 - t / 3200);
    ctx.drawImage(atlasPlate, -445, -445, 890, 890);
    ctx.restore();
    // Stationary brass meridian and sighting index above the rotating plate.
    ctx.strokeStyle = brass; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(0, 0, 156, 488, -.41, 0, tau); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-17, -450); ctx.lineTo(17, -450); ctx.lineTo(0, -408);
    ctx.closePath(); ctx.fillStyle = brass; ctx.fill();
    ctx.strokeStyle = '#38210f'; circle(0, 0, 12, brass);
  }

  function paintWinter(g, random, scene) {
    var sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#699acc');
    sky.addColorStop(.42, '#cee3f6');
    sky.addColorStop(.64, '#ffe1ce');
    sky.addColorStop(1, '#effaff');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    var unit = Math.min(w, h), sx = w * .83, sy = h * .35;
    var halo = g.createRadialGradient(sx, sy, 0, sx, sy, unit * .43);
    halo.addColorStop(0, '#fffef3');
    halo.addColorStop(.09, '#fffef3');
    halo.addColorStop(.1, '#ffddad');
    halo.addColorStop(.44, '#ffe3c29c');
    halo.addColorStop(1, '#ffead500');
    g.fillStyle = halo;
    g.fillRect(0, 0, w, h);

    // Stagger the ridges and leave an opening in the valley.
    for (var layer = 0; layer < 3; layer++) {
      g.fillStyle = ['#adbed7', '#88a6c3', '#688fa9'][layer];
      g.beginPath();
      g.moveTo(0, h);
      for (var x = 0; x <= w + 3; x += 3) {
        var y = h * (.66 + layer * .09 - .16 * Math.abs(2*x/w - 1));
        y += unit * (.04*Math.sin(x/112 + layer*4) + .017*Math.cos(x/43 + layer));
        g.lineTo(x, y - random() * (3 + layer*3));
      }
      g.lineTo(w, h);
      g.fill();
      var mist = g.createLinearGradient(0, h*(.5 + layer*.09), 0, h*(.71 + layer*.09));
      mist.addColorStop(0, '#eef8ff00');
      mist.addColorStop(1, '#eef8ff');
      g.fillStyle = mist;
      g.fillRect(0, 0, w, h);
    }

    function spruce(x, base, size, near) {
      var detail = size > 145 && near;
      var breadth = .145 + random()*.067;
      var lean = (random() - .5)*.044;
      var tiers = Math.min(32, 12 + Math.floor(size/20));
      g.save();
      g.translate(x, base - size);
      g.scale(size, size);
      g.fillStyle = near ? '#483f40' : '#516e82';
      g.beginPath();
      g.moveTo(lean, 0);
      g.lineTo(-.009, 1);
      g.lineTo(.009, 1);
      g.fill();

      // Shaded interior foliage shows through gaps between snow shelves.
      g.fillStyle = near ? '#184354' : '#67899e';
      g.beginPath();
      g.moveTo(lean, .012);
      for (var sign = -1; sign <= 1; sign += 2) {
        for (var step = 0; step <= 80; step++) {
          var z = .02 + .86*(sign < 0 ? step : 80-step)/80;
          var spread = breadth*Math.pow(z, .86)*(.4 + random()*.47);
          g.lineTo(lean*(1-z) + sign*spread, z);
          if (sign < 0 && step === 80) g.lineTo(0, .927);
        }
      }
      g.fill();

      // Lower whorls sit behind the tips of the branches above them.
      for (var j = tiers; j >= 0; j--) {
        var level = .017 + .83*(j + random()*.42)/tiers;
        var radius = breadth*Math.pow(level, .76);
        var origin = lean*(1-level) + .003*Math.sin(j*.51);
        var thickness = .009 + .032*Math.sqrt(level);
        var first = random() < .5 ? -1 : 1;
        for (var arm = 0; arm < (detail ? 3 : 2); arm++) {
          var side = arm === 0 ? first : arm === 1 ? -first : random() < .5 ? -1 : 1;
          var length = radius*(arm === 2 ? .16 + random()*.46 : .68 + random()*.53);
          var sag = thickness*(.55 + random()*.75) + length*(.1 + random()*.3);
          var light = side > 0 && random() > .22;
          var tufts = detail ? 12 : 5;
          g.save();
          g.translate(origin, level + random()*.013);
          g.scale(side, 1);
          // Loaded boughs bend down, then curve back up at the growing tip.
          g.fillStyle = near ? (light ? '#215665' : '#10394c') : '#517489';
          g.beginPath();
          g.moveTo(-.006, 0);
          g.quadraticCurveTo(length*.58, sag*1.2, length, sag*.79);
          for (var k = tufts; k >= 0; k--) {
            var f = k/tufts;
            var y = sag*f*(2.4 - 1.61*f);
            var fringe = thickness*(1.12 - .64*f)*(.55 + random());
            g.lineTo(length*f + fringe*.38, y + fringe);
            g.lineTo(length*f - .004, y + fringe*.29);
          }
          g.fill();
          if (detail) {
            g.strokeStyle = light ? '#398080' : '#205564';
            g.lineWidth = .0016;
            g.beginPath();
            for (var n = 0; n < 24; n++) {
              var u = random(), ax = u*length, ay = sag*u*(2.4 - 1.61*u);
              var needle = thickness*(.35 + random())*(1 - .54*u);
              g.moveTo(ax, ay);
              g.lineTo(ax + needle*(.25 + random()*.65), ay + needle);
            }
            g.stroke();
          }
          // Snow collects in overlapping pillows, with a blue underside.
          var load = thickness*(.32 + random()*.36);
          for (var m = 0; m < (detail ? 7 : 3); m++) {
            var v = m/(detail ? 7 : 3);
            if (random() < .14) continue;
            var px = length*v, py = sag*v*(2.4 - 1.61*v);
            var depth = load*(.5 + random()*.66)*(1 - .55*v);
            var width = length/(detail ? 5 : 2.4) + depth*.45;
            for (var cap = 0; cap < (detail ? 2 : 1); cap++) {
              g.fillStyle = !near ? '#b6d0e1' : detail && !cap ? '#769bb7' : light ? '#fff6e6' : '#d5e9f7';
              g.beginPath();
              g.ellipse(px, py - depth*cap*.48, width*.78, depth*.63, .65 - v*.84, 0, 2*Math.PI);
              g.fill();
            }
          }
          g.restore();
        }
      }
      g.restore();
    }
    for (var row = 0; row < 2; row++) {
      for (var tx = 0; tx < w; tx += 12 + random()*30) {
        var edge = Math.pow(Math.abs(2*tx/w - 1), 3);
        var height = unit * (.07 + edge*.38) * (.4 + random()*.7);
        spruce(tx, h*(.87 + row*.08) - edge*unit*.08, height, row);
      }
      g.fillStyle = row ? '#edf8ff' : '#c1dbef';
      g.beginPath();
      g.moveTo(0, h);
      g.lineTo(0, h*(.78 + row*.08));
      g.quadraticCurveTo(w*.55, h*(.96 + row*.07), w, h*(.78 + row*.08));
      g.lineTo(w, h);
      g.fill();
    }
    function foregroundTree(x, base, height) {
      g.fillStyle = '#b8d1e6';
      g.beginPath();
      g.ellipse(x - height*.08, base, height*.24, height*.017, -.04, 0, Math.PI*2);
      g.fill();
      spruce(x, base, height, true);
      g.fillStyle = '#f5fbff';
      g.beginPath();
      g.ellipse(x, base + height*.008, height*.073, height*.019, 0, 0, Math.PI*2);
      g.fill();
    }
    foregroundTree(w*.035, h*.96, unit*.63);
    foregroundTree(w*.96, h*.98, unit*.48);
    var veil = g.createLinearGradient(0, 0, w, 0);
    veil.addColorStop(0, '#e3f2ff00');
    veil.addColorStop(.28, '#e3f2ffad');
    veil.addColorStop(.72, '#e3f2ffad');
    veil.addColorStop(1, '#e3f2ff00');
    g.fillStyle = veil;
    g.fillRect(0, 0, w, h);
    scene.flakes = [];
    var count = Math.min(360, Math.max(90, w*h/3600)) * (economy ? .5 : 1);
    for (var i = 0; i < count; i++) {
      scene.flakes.push({x: random()*w, y: random()*(h+20), depth: random(), phase: random()*6.28});
    }
  }

  function flurries() {
    var scene = scenery('winter', paintWinter);
    ctx.drawImage(scene.plate, 0, 0, w, h);
    ctx.fillStyle = '#fff';
    var breeze = 12*Math.sin(t/220);
    for (var i = 0; i < scene.flakes.length; i++) {
      var flake = scene.flakes[i], d = flake.depth;
      var x = flake.x + breeze + (5 + 16*d)*Math.sin(t/(68 + d*46) + flake.phase);
      var y = (flake.y + t*(.22 + .76*d)) % (h+20) - 10;
      ctx.globalAlpha = .48 + .5*d;
      ctx.beginPath();
      ctx.arc(x, y, .65 + 2.5*d*d, 0, Math.PI*2);
      ctx.fill();
    }
  }

  // Cache the canopy and four leaf textures with the scene.
  function paintMaples(plate, random, scene) {
    scene.leaves = [
      ['#761c18','#c33516','#ff962b'], ['#a4450c','#f39812','#ffe480'],
      ['#631626','#9c221f','#e65523'], ['#923512','#e55c11','#ffc446']
    ].map(function(colors) {
      var leaf = document.createElement('canvas');
      leaf.width = leaf.height = 128;
      var g = leaf.getContext('2d');
      g.translate(64,64);
      g.scale(3,3);
      var ink = g.createLinearGradient(-8,10,6,-17);
      colors.forEach(function(c,i) { ink.addColorStop(i/2,c); });
      g.beginPath(); g.moveTo(0, 8);
      var edge = [11, 9, 9, 6, 18, -1, 14, -2, 15, -9, 9, -6, 8, -9, 5, -5, 5, -13, 3, -11, 0, -19];
      for (var a = 0; a < edge.length; a += 2) g.lineTo(edge[a], edge[a + 1]);
      for (var b = edge.length - 4; b >= 0; b -= 2) g.lineTo(-edge[b], edge[b + 1]);
      g.closePath();
      g.fillStyle = ink;
      g.fill();
      g.save();
      g.clip();
      g.fillStyle = 'rgba(91,26,12,.15)';
      g.fillRect(-20,-20,20,32);
      for (var k = 0; k < 65; k++) {
        g.beginPath();
        g.arc(random()*34-17,random()*29-19,.12+random()*.6,0,Math.PI*2);
        g.fill();
      }
      g.strokeStyle = 'rgba(255,230,147,.68)';
      g.lineWidth = .36;
      g.beginPath();
      [[0,-18],[14,-8],[-14,-8],[16,-1],[-16,-1],[5,-13],[-5,-13]].forEach(function(tip) {
        g.moveTo(0,Math.abs(tip[0]) === 5 ? -5 : 8);
        g.lineTo(tip[0],tip[1]);
      });
      g.stroke();
      g.restore();
      g.strokeStyle = '#783514';
      g.lineWidth = .7;
      g.beginPath();
      g.moveTo(0,8);
      g.quadraticCurveTo(-1,14,2,19);
      g.stroke();
      return leaf;
    });
    if (currentTheme() !== 'autumn') return;
    var span = Math.min(w*.3,h*.53,450);
    for (var side = 0; side < 2; side++) {
      plate.save();
      plate.translate(side ? w : 0,0);
      plate.scale(side ? -1 : 1,1);
      for (var branch = 0; branch < 9; branch++) {
        var angle = .09 + branch%5*.34 + random()*.13;
        var length = span*(.65+.35*random())*(branch < 5 ? 1 : .76);
        var x = Math.cos(angle)*length, y = Math.sin(angle)*length;
        plate.globalAlpha = branch < 5 ? .24 : .58;
        plate.strokeStyle = '#652811';
        plate.beginPath();
        plate.moveTo(-5,0);
        for (var n = 1; n <= 10; n++) {
          var u = n/10, bx = x*u, by = y*u*u;
          plate.lineWidth = (1.1-u)*span*.018;
          plate.lineTo(bx,by);
          plate.stroke();
          plate.beginPath();
          plate.moveTo(bx,by);
          for (var m = 0; m < 3; m++) {
            var size = span*(.08+random()*.11);
            plate.save();
            plate.translate(bx+(random()-.5)*size,by+(random()-.5)*size*1.6);
            plate.rotate(Math.PI+(random()-.5)*2.7);
            plate.drawImage(scene.leaves[Math.floor(random()*4)],-size/2,-size/2,size,size);
            plate.restore();
          }
        }
      }
      plate.restore();
    }
  }

  function maples() {
    var autumn = currentTheme() === 'autumn';
    var scene = scenery(autumn ? 'autumn' : 'maples',paintMaples);
    if (autumn) ctx.drawImage(scene.plate,0,0,w,h);
    var count = Math.min(26,Math.max(9,Math.round(w/57)));
    if (economy) count = Math.ceil(count/2);
    for (var i = 1; i <= count; i++) {
      var depth = (i*.41421)%1;
      var phase = t/(195+75*depth)+i*2.4;
      var fall = (i*.618+t*(.000086+depth*.000115))%1;
      var x = (i*.75487%1)*w+Math.sin(phase)*Math.min(43,w*.06);
      var size = 13+34*depth;
      ctx.save();
      ctx.globalAlpha = (.34+depth*.58)*(.45+.55*Math.min(1,Math.abs(x/w-.5)*3));
      ctx.translate(x,(h+80)*fall-40);
      ctx.rotate(i+.76*Math.sin(phase)+.22*Math.sin(phase*1.8));
      ctx.scale(.72+.27*Math.cos(phase*1.45),1);
      ctx.drawImage(scene.leaves[i%4],-size/2,-size/2,size,size);
      ctx.restore();
    }
  }

  var scenes = {
    orbit: orbitalStudy, herbarium: fernStudy, drafting: rosetteStudy,
    schematic: mechanism, meters: tapeDeck, atlas: starAtlas, maples: maples, flurries: flurries
  };
  return {
    draw: function (id) { sync(); scenes[id](); },
    // Free the big plates and globes of scenes the visitor has left.
    leave: function (next) {
      if (next !== 'atlas') atlasPlate = null;
      if (next !== 'meters') studioPlate = null;
      if (next !== 'orbit') orbitGlobes = {};
    }
  };
  };
}());
