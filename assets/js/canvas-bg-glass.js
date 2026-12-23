/* Lazy-loaded Rose Window surface for the Cathedral themes (canvas-bg.js, mode 'rosewindow').
 *
 * A window is three things, so this draws three things:
 *   1. The glazier's cartoon (paintWindow, 2D canvas, once per size): what colour each pane lets
 *      through, and a matte of what isn't glass (R = stone, G = shade, B = pane number).
 *   2. The light outside (shader `sky`): sun, passing cloud and swaying branches by day; the moon,
 *      stars and candles inside the church by night. The glass never changes, only the light does.
 *   3. What the light does indoors: quarter-size passes smear the lit panes away from the sun
 *      (shafts) and blur them (halo, and the colour thrown on the stone).
 */
(function () {
  'use strict';
  var TAU = Math.PI * 2;
  var RUBY = ['#b3071f', '#d3122c', '#8f0a2a', '#c41d18'];
  var BLUE = ['#0a2fa8', '#1247cf', '#08207a', '#1a63dc'];
  var AZURE = ['#2f8fe6', '#58b4f0', '#1c74c9'];
  var GOLD = ['#f2a50f', '#ffc22e', '#e58308', '#ffd45c'];
  var GREEN = ['#0b7a3c', '#159a52', '#3fae3a', '#075c38'];
  var VIOLET = ['#5b1a94', '#7a2fb5', '#43127a'];
  var PEARL = ['#f3ead0', '#e6ecdc', '#fff3d6', '#dde7ea'];

  function rng(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var v = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
      return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Where the windows go. Side lights live in the page margins; the rose sits behind the column. */
  function layout(w, h, margin) {
    var lights = [], count = margin < 92 ? 0 : Math.max(1, Math.min(3, Math.round(margin / 190)));
    var bay = count ? margin / count : 0;
    for (var i = 0; i < count; i++) {
      var lw = Math.min(bay * 0.8, 190), top = h * 0.1 + i * h * 0.035;
      [bay * (i + 0.5), w - bay * (i + 0.5)].forEach(function (cx) {
        lights.push({ x: cx - lw / 2, y: top, w: lw, h: h * 0.87 - top, kind: i });
      });
    }
    var inner = w - 2 * (count ? margin : 0);
    var r = Math.min(inner * 0.47, h * (inner > h ? 0.44 : 0.3));
    var rose = { x: w / 2, y: Math.max(r + 24, h * (inner > h ? 0.47 : 0.36)), r: r };
    if (inner <= h) {                                   // tall screens: three lights under the rose
      var lw3 = inner * 0.26, y3 = rose.y + r + 34;
      for (var k = -1; k <= 1; k++) lights.push({ x: w / 2 + k * inner * 0.31 - lw3 / 2, y: y3, w: lw3, h: h - y3 - 24, kind: k + 1 });
    }
    return { lights: lights, rose: rose };
  }

  function lancetPath(x, y, w, h, inset) {
    x += inset; w -= 2 * inset; y += inset * 1.25; h -= inset * 2.25;
    var spring = Math.min(h * 0.4, w * 0.95), p = new Path2D();
    p.moveTo(x, y + h); p.lineTo(x, y + spring);
    p.quadraticCurveTo(x + w * 0.04, y + spring * 0.36, x + w / 2, y);
    p.quadraticCurveTo(x + w * 0.96, y + spring * 0.36, x + w, y + spring);
    p.lineTo(x + w, y + h); p.closePath();
    return p;
  }
  function circlePath(x, y, r) { var p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; }
  function sector(r0, r1, a0, a1) { var p = new Path2D(); p.arc(0, 0, r1, a0, a1); p.arc(0, 0, r0, a1, a0, true); p.closePath(); return p; }
  function poly(points) { var p = new Path2D(); points.forEach(function (q, i) { if (i) p.lineTo(q[0], q[1]); else p.moveTo(q[0], q[1]); }); p.closePath(); return p; }

  function paintWindow(art, matte, w, h, scale, margin) {
    var random = rng(1194), plan = layout(w, h, margin);
    var A = art.getContext('2d'), M = matte.getContext('2d'), both = [A, M], queue = [];
    both.forEach(function (c) { c.setTransform(scale, 0, 0, scale, 0, 0); c.lineJoin = c.lineCap = 'round'; });
    A.fillStyle = '#000'; A.fillRect(0, 0, w, h);

    // Ashlar wall: every block its own shade, with mortar between.
    M.fillStyle = 'rgb(255,104,0)'; M.fillRect(0, 0, w, h);
    var course = Math.max(34, h / 19);
    for (var row = 0; row * course < h; row++) {
      for (var x = -random() * course * 2; x < w;) {
        var len = course * (1.5 + random() * 1.5), shade = 148 + random() * 34;
        M.fillStyle = 'rgb(255,' + Math.round(shade) + ',0)';
        M.fillRect(x + 1, row * course + 1, len - 2, course - 2);
        M.fillStyle = 'rgb(255,' + Math.round(shade + 18) + ',0)';
        M.fillRect(x + 1, row * course + 1, len - 2, 1.5);
        x += len;
      }
    }

    function at(fn) { both.forEach(function (c) { c.save(); fn(c); }); return function () { both.forEach(function (c) { c.restore(); }); }; }
    function pick(list) { return list[Math.floor(random() * list.length)]; }
    function pane(path, colour, lead) { queue.push({ path: path, colour: Array.isArray(colour) ? pick(colour) : colour, lead: lead || 2.6, m: A.getTransform() }); }
    // Glass first, then lead over every joint, so neighbours can't paint out each other's lead.
    function solder() {
      both.forEach(function (c) { c.save(); });
      queue.forEach(function (q) {
        A.setTransform(q.m); A.fillStyle = q.colour; A.fill(q.path);
        A.fillStyle = random() < 0.5 ? 'rgba(255,255,255,' + random() * 0.13 + ')' : 'rgba(0,0,20,' + random() * 0.3 + ')'; A.fill(q.path);
        M.setTransform(q.m); M.fillStyle = 'rgb(0,0,' + Math.round(70 + random() * 180) + ')'; M.fill(q.path);
      });
      queue.forEach(function (q) {
        A.setTransform(q.m); M.setTransform(q.m);
        var unit = 1 / (Math.hypot(q.m.a, q.m.b) / scale), lw = q.lead * unit;
        A.strokeStyle = 'rgba(10,4,14,.2)'; A.lineWidth = lw * 3.6; A.stroke(q.path);    // glass paint gathered at the edges
        A.lineWidth = lw * 2.1; A.stroke(q.path);
        A.strokeStyle = '#000'; A.lineWidth = lw; A.stroke(q.path);
        M.strokeStyle = 'rgb(0,60,0)'; M.lineWidth = lw; M.stroke(q.path);
      });
      queue.forEach(function (q) {                                                        // light along the rounded came
        M.setTransform(q.m); M.strokeStyle = 'rgb(0,190,0)';
        M.lineWidth = q.lead * 0.3 / (Math.hypot(q.m.a, q.m.b) / scale); M.stroke(q.path);
      });
      both.forEach(function (c) { c.restore(); });
      queue = [];
    }
    function tracery(path, width) {
      A.strokeStyle = '#000'; A.lineWidth = width; A.stroke(path);
      [[1, 62], [0.8, 128], [0.5, 188], [0.2, 232]].forEach(function (s) {
        M.strokeStyle = 'rgb(255,' + s[1] + ',0)'; M.lineWidth = width * s[0]; M.stroke(path);
      });
    }
    function reveal(path, width) {                                                        // stepped, splayed opening
      for (var i = 4; i >= 1; i--) {
        M.strokeStyle = 'rgb(255,' + [70, 214, 96, 188, 120][i] + ',0)'; M.lineWidth = width * i / 2; M.stroke(path);
      }
    }

    // Small pictures for the medallions: star, flower, flame, leaf.
    function emblem(kind, r) {
      var i, a, p;
      if (kind === 0) {
        for (i = 0; i < 8; i++) {
          a = i * TAU / 8;
          pane(poly([[0, 0], [Math.cos(a - 0.36) * r * 0.36, Math.sin(a - 0.36) * r * 0.36], [Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9], [Math.cos(a + 0.36) * r * 0.36, Math.sin(a + 0.36) * r * 0.36]]), i % 2 ? GOLD : PEARL, 1.7);
        }
      } else if (kind === 1) {
        for (i = 0; i < 6; i++) {
          a = i * TAU / 6 - Math.PI / 2;
          p = new Path2D(); p.ellipse(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, r * 0.4, r * 0.23, a, 0, TAU);
          pane(p, i % 2 ? PEARL : RUBY, 1.7);
        }
        pane(circlePath(0, 0, r * 0.2), GOLD, 1.7);
      } else if (kind === 2) {
        [[0.86, GOLD], [0.6, RUBY], [0.32, PEARL]].forEach(function (f) {
          var s = r * f[0]; p = new Path2D();
          p.moveTo(s * 0.08, -s); p.bezierCurveTo(s * 0.78, -s * 0.2, s * 0.72, s * 0.82, 0, s * 0.84); p.bezierCurveTo(-s * 0.76, s * 0.82, -s * 0.6, -s * 0.12, s * 0.08, -s);
          pane(p, f[1], 1.7);
        });
      } else {
        [-1, 1].forEach(function (side) {
          for (i = 0; i < 3; i++) {
            p = new Path2D(); p.ellipse(side * r * 0.34, r * (0.42 - i * 0.42), r * 0.36, r * 0.16, side * -0.65, 0, TAU); pane(p, i === 1 ? AZURE : GREEN, 1.7);
          }
        });
        p = new Path2D(); p.ellipse(0, -r * 0.6, r * 0.15, r * 0.3, 0, 0, TAU); pane(p, GOLD, 1.7);
      }
    }

    function lancet(b) {
      var frame = lancetPath(b.x, b.y, b.w, b.h, 0), field = lancetPath(b.x, b.y, b.w, b.h, b.w * 0.13);
      var cx = b.x + b.w / 2, i, j, step;
      M.save(); M.lineJoin = 'miter'; reveal(frame, b.w * 0.12); M.restore();
      // Border: ruby and blue slips with pearls between.
      var done = at(function (c) { c.clip(frame); });
      pane(frame, BLUE); solder();
      step = b.w * 0.2;
      for (i = 0; i * step < b.h + step; i++) {
        [b.x, b.x + b.w * 0.87].forEach(function (bx, side) {
          pane(poly([[bx, b.y + i * step], [bx + b.w * 0.13, b.y + i * step], [bx + b.w * 0.13, b.y + (i + 1) * step], [bx, b.y + (i + 1) * step]]), (i + side) % 2 ? RUBY : i % 4 ? BLUE : GREEN, 1.8);
        });
      }
      solder();
      for (i = 0; i * step < b.h; i++) [b.x + b.w * 0.065, b.x + b.w * 0.935].forEach(function (px) { pane(circlePath(px, b.y + i * step, b.w * 0.027), PEARL, 1.1); });
      solder(); done();
      // Field: a lattice of quarries in deep blue and azure, pearl at the crossings.
      done = at(function (c) { c.clip(field); });
      var q = b.w * 0.148, qh = q * 1.35;
      for (j = -1; j * qh < b.h + qh; j++) for (i = -4; i <= 4; i++) {
        var ox = cx + i * q + (j & 1 ? q / 2 : 0), oy = b.y + j * qh;
        pane(poly([[ox, oy - qh], [ox + q / 2, oy], [ox, oy + qh], [ox - q / 2, oy]]), (i + j * 2 + 40) % 5 === 0 ? RUBY : (j + 30) % 6 === 0 ? PEARL : (i * 3 + j + 60) % 4 === 0 ? GOLD : (i + j + 60) % 5 === 0 ? VIOLET : BLUE, 1.6);
      }
      solder(); done();
      tracery(field, 2.2);
      // Medallions climb the light.
      var r = b.w * 0.3, n = Math.max(1, Math.floor((b.h - b.w * 1.25) / (r * 2.55))), y0 = b.y + b.w * 0.98, gap = n > 1 ? (b.h - b.w * 1.45) / (n - 1) : 0;
      for (i = 0; i < n; i++) {
        done = at(function (c) { c.translate(cx, y0 + i * gap); });
        var ground = [RUBY, BLUE, VIOLET, GREEN][(i + b.kind) % 4];
        if (i % 2) for (j = 0; j < 4; j++) pane(circlePath(Math.cos(j * TAU / 4) * r * 0.5, Math.sin(j * TAU / 4) * r * 0.5, r * 0.62), ground);
        for (j = 0; j < 16; j++) pane(sector(r * 0.8, r, j * TAU / 16, (j + 1) * TAU / 16), j % 2 ? GOLD : RUBY, 1.6);
        solder();
        pane(circlePath(0, 0, r * 0.8), ground); solder();
        emblem((i + b.kind) % 4, r * 0.76); solder(); done();
      }
      // Iron saddle bars that really hold a tall light up.
      done = at(function (c) { c.clip(frame); });
      for (i = 1; i < 6; i++) { var bar = new Path2D(); bar.moveTo(b.x, b.y + b.h * i / 6); bar.lineTo(b.x + b.w, b.y + b.h * i / 6); A.strokeStyle = '#000'; A.lineWidth = 2.4; A.stroke(bar); M.strokeStyle = 'rgb(0,46,0)'; M.lineWidth = 2.4; M.stroke(bar); }
      done();
      tracery(frame, Math.max(4, b.w * 0.04));
    }

    function rose(b) {
      var R = b.r, i, j, a, p, N = 12;
      var done = at(function (c) { c.translate(b.x, b.y); c.scale(R / 100, R / 100); c.rotate(-Math.PI / 2); });

      reveal(circlePath(0, 0, 100), 9);
      // Ground behind everything, so no gap is ever clear.
      for (i = 0; i < 48; i++) pane(sector(0, 100, i * TAU / 48, (i + 1) * TAU / 48), i % 2 ? BLUE : VIOLET, 1.4);
      solder();
      for (i = 0; i < 72; i++) pane(sector(92, 100, i * TAU / 72, (i + 1) * TAU / 72), i % 3 === 0 ? GOLD : i % 3 === 1 ? RUBY : BLUE, 1.6);
      for (i = 0; i < N; i++) {
        a = (i + 0.5) * TAU / N;
        // Spandrels between the outer roundels.
        [-1, 1].forEach(function (s) { pane(sector(76, 92, a + s * 0.13 - 0.065, a + s * 0.13 + 0.065), AZURE, 1.6); });
      }
      solder();
      for (i = 0; i < N; i++) {
        a = i * TAU / N;
        // Petal lights: a long leaf in five pieces.
        both.forEach(function (c) { c.save(); c.rotate(a); });
        p = new Path2D(); p.moveTo(25, 0); p.bezierCurveTo(38, -7, 50, -15, 61, -11); p.quadraticCurveTo(69, -6, 69, 0); p.quadraticCurveTo(69, 6, 61, 11); p.bezierCurveTo(50, 15, 38, 7, 25, 0);
        both.forEach(function (c) { c.save(); c.clip(p); });
        [[24, 35, GOLD], [35, 44, i % 2 ? RUBY : AZURE], [44, 60, i % 2 ? BLUE : RUBY], [60, 71, i % 2 ? AZURE : GOLD]].forEach(function (s) {
          pane(poly([[s[0], -16], [s[1], -16], [s[1], 0], [s[0], 0]]), s[2], 1.5); pane(poly([[s[0], 0], [s[1], 0], [s[1], 16], [s[0], 16]]), s[2], 1.5);
        });
        solder();
        pane(circlePath(52, 0, 6), i % 2 ? PEARL : GOLD, 1.6); solder();
        pane(circlePath(52, 0, 2.6), i % 2 ? RUBY : BLUE, 1.2); solder();
        both.forEach(function (c) { c.restore(); });
        tracery(p, 2.1);
        both.forEach(function (c) { c.restore(); });
        // Outer roundels, each with a flower or a star.
        a = (i + 0.5) * TAU / N;
        both.forEach(function (c) { c.save(); c.rotate(a); c.translate(76, 0); });
        for (j = 0; j < 12; j++) pane(sector(10.6, 13.4, j * TAU / 12, (j + 1) * TAU / 12), j % 2 ? PEARL : GREEN, 1.3);
        pane(circlePath(0, 0, 10.6), i % 2 ? RUBY : BLUE, 1.5); solder();
        emblem(i % 2, 9.8); solder();
        tracery(circlePath(0, 0, 14), 2);
        both.forEach(function (c) { c.restore(); });
      }
      // Eye of the rose.
      pane(circlePath(0, 0, 25), BLUE); solder();
      for (i = 0; i < 24; i++) pane(sector(20.5, 25, i * TAU / 24, (i + 1) * TAU / 24), i % 2 ? GOLD : RUBY, 1.4);
      solder();
      for (i = 0; i < 8; i++) {
        a = i * TAU / 8; p = new Path2D(); p.ellipse(Math.cos(a) * 12.4, Math.sin(a) * 12.4, 7.6, 4.2, a, 0, TAU); pane(p, i % 2 ? AZURE : RUBY, 1.4);
      }
      pane(circlePath(0, 0, 6.4), GOLD, 1.6); solder();
      pane(circlePath(0, 0, 3), PEARL, 1.3); solder();
      tracery(circlePath(0, 0, 25), 2.2);
      tracery(circlePath(0, 0, 91.5), 1.6);
      tracery(circlePath(0, 0, 100), 4.4);
      done();

    }

    rose(plan.rose);
    plan.lights.forEach(lancet);
    // Where the candles stand: racks at the foot of the side lights, else along the bottom edge.
    var flames = [];
    var feet = margin >= 92 ? [margin / 2, w - margin / 2] : [w * 0.2, w * 0.8];
    var spread = margin >= 92 ? Math.min(margin * 0.8, 300) : w * 0.3;
    feet.forEach(function (fx) { for (var i = 0; i < 4; i++) flames.push([fx + (i - 1.5) * spread / 4, h - 34 - (i % 2) * 16]); });
    return { flames: flames, plan: plan };
  }

  var HEAD = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
    'varying vec2 uv; uniform vec2 size; uniform float time; uniform float night; uniform vec2 sun;\n';
  var NOISE = `
    float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.29+noise(p*4.3+3.)*.16;}`;
  // Light arriving at the outside of the glass. q is in window heights, y up.
  var SKY = NOISE + `
    vec3 sky(vec2 q){
      vec2 d=q-sun; float r=length(d);
      if(night<.5){
        float cloud=fbm(q*1.5+vec2(time*.035,time*.008));
        float open=smoothstep(.2,.66,cloud);                                   // sun in and out of cloud
        vec3 air=mix(vec3(.98,.88,.74),vec3(1.,.93,.78),smoothstep(1.3,0.,r));
        vec3 l=air*(.62+.5*open)+vec3(1.,.86,.6)*(1.5*exp(-r*r*3.2)+2.4*exp(-r*r*26.))*(.45+.7*open);
        // Branches outside, swaying: soft leaf shadow low in the window.
        vec2 b=q*vec2(5.,6.)+vec2(sin(time*.5+q.y*3.)*.22,cos(time*.37+q.x*4.)*.1);
        float leaf=smoothstep(.42,.66,fbm(b))*smoothstep(.78,.12,q.y);
        return l*(1.-.62*leaf);
      }
      float veil=fbm(q*1.8+vec2(time*.02,0.));
      vec3 l=vec3(.012,.024,.085)+vec3(.02,.05,.16)*smoothstep(.1,1.,q.y);
      l+=vec3(.42,.62,1.)*(1.05*exp(-r*r*7.)+.34*exp(-r*2.6))*(.6+.6*veil);
      l+=vec3(1.5,1.65,1.8)*smoothstep(.074,.05,r)*(.7+.4*fbm(d*16.));          // the moon, seen through the glass
      vec2 g=q*17.,c=floor(g); float s=hash(c);
      float star=smoothstep(.16,.0,length(fract(g)-.5-.3*vec2(hash(c+3.)-.5,hash(c+9.)-.5)))*step(.8,s);
      return l+vec3(.8,.9,1.2)*star*(.55+.45*sin(time*(.6+s*2.)+s*40.));
    }`;
  var VERTEX = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  // Pass 1, quarter size: only the light that gets through.
  var EMIT = HEAD + SKY + `
    uniform sampler2D art;
    void main(){vec2 q=vec2(uv.x*size.x/size.y,uv.y);vec3 g=texture2D(art,uv).rgb;gl_FragColor=vec4(min(g*g*sky(q)*.5,1.),1.);}`;
  var BLUR = HEAD + `
    uniform sampler2D art; uniform vec2 dir;
    void main(){vec3 c=vec3(0.);float n=0.;for(int i=-6;i<=6;i++){float f=float(i),k=exp(-f*f/16.);c+=texture2D(art,uv+dir*f).rgb*k;n+=k;}gl_FragColor=vec4(c/n,1.);}`;
  // Shafts: drag each lit pane away from the sun or moon.
  var RAYS = HEAD + NOISE + `
    uniform sampler2D art;
    void main(){vec2 s=vec2(sun.x*size.y/size.x,sun.y);vec2 d=(s-uv)*.62/28.;vec2 p=uv+d*hash(gl_FragCoord.xy*.37);
      vec3 c=vec3(0.);float k=1.,n=0.;
      for(int i=0;i<28;i++){if(p.x>0.&&p.x<1.&&p.y<1.)c+=texture2D(art,p).rgb*k;n+=k;k*=.955;p+=d;}
      gl_FragColor=vec4(c/n*1.7,1.);}`;
  var SCENE = HEAD + SKY + `
    uniform sampler2D art; uniform sampler2D matte; uniform sampler2D halo; uniform sampler2D rays;
    uniform float margin; uniform vec3 page; uniform float veilMax; uniform vec3 flames[8];
    void main(){
      vec2 px=uv*size; vec2 q=px/size.y;
      vec3 m=texture2D(matte,uv).rgb;
      vec3 bloom=texture2D(halo,uv).rgb*2., ray=texture2D(rays,uv).rgb*2.;
      ray=max(mix(vec3(dot(ray,vec3(.3,.59,.11))),ray,1.8),0.);                  // coloured light reads stronger on plain stone
      float stone=m.r, pane=smoothstep(.1,.24,m.b);
      // Hand-made glass: each sheet has its own reamy streaks, seeds and uneven thickness.
      float id=floor(m.b*255.+.5), ang=id*1.7; mat2 rot=mat2(cos(ang),sin(ang),-sin(ang),cos(ang));
      vec2 g=rot*px*vec2(.018,.085)+id;
      float ream=fbm(g); float seed=smoothstep(.1,.02,length(fract(rot*px*.07)-.5)-.06*hash(floor(rot*px*.07)))*step(.86,hash(floor(rot*px*.07)+id));
      vec2 bend=(vec2(noise(g+.6),noise(g+4.))-.5);
      vec3 glass=texture2D(art,uv+bend*1.6/size).rgb;
      glass=pow(max(glass*glass,vec3(.0006)),vec3(.82+.5*ream));
      vec3 light=sky(q+bend*.07);
      // Dim light: reds fade first and blues carry (the Purkinje shift).
      vec3 cold=vec3(glass.r*.42+glass.g*.02,glass.g*.75,glass.b*1.25+glass.g*.2+.006);
      vec3 col=mix(glass,cold,night)*light*mix(2.7,3.3,night);
      col+=mix(glass,cold,night)*seed*light*1.2;
      // Candlelight from inside: gathers low, wavers.
      vec3 warm=vec3(0.),fire=vec3(0.);
      if(night>.5){
        for(int i=0;i<8;i++){
          vec2 d=(px-flames[i].xy); float w=flames[i].z;
          warm+=vec3(1.,.46,.13)*w*(exp(-length(d*vec2(1.,.6))/120.)*.2+exp(-dot(d,d)/1500.)*.4);
          float sway=sin(time*5.+float(i)*2.3)*1.6*smoothstep(0.,26.,d.y);
          vec2 f=vec2((d.x-sway)/4.6,(d.y-7.)/(13.*w)); float body=smoothstep(1.,.35,length(vec2(f.x*(1.+.55*f.y),f.y)));
          fire+=mix(vec3(1.5,.55,.08),vec3(1.7,1.45,.95),body)*body;
          float wax=step(abs(d.x),5.5)*step(d.y,-5.)*step(-60.,d.y);
          fire+=wax*vec3(.75,.5,.28)*(.35+.75*exp((d.y+5.)/16.))*w;
        }
        col+=glass*warm*1.9+warm*.03;
      }
      col=mix(vec3(0.),col,pane);
      // Lead came: black against the light, catching a rim of it.
      float lead=(1.-stone)*(1.-pane);
      col+=lead*m.g*(mix(vec3(.10,.10,.12),vec3(.02,.03,.06),night)+bloom*.35+warm*.5);
      // Stone: pale limestone by day, blue shadow by night, always tinted by what the glass throws on it.
      float grain=.93+.14*noise(px*.45)+.07*(noise(px*.05)-.5);
      vec3 rock=mix(vec3(.93,.87,.76),vec3(.40,.39,.46),night)*m.g*1.22*grain;
      vec3 lit=mix(vec3(.36,.32,.28),vec3(.028,.04,.095),night)+bloom*mix(1.3,1.5,night)+ray*mix(4.6,2.2,night)+warm*1.5;
      col+=stone*rock*lit;
      // Haze in the air shows the shafts in front of everything.
      col+=ray*mix(.34,.42,night)+bloom*mix(.05,.22,night)+fire;
      col=1.-exp(-col*mix(1.5,1.75,night));
      col=pow(col,vec3(1./1.9));
      // The page is read here: ease the column back to the theme's own page colour.
      float inset=min(px.x,size.x-px.x);
      float u=margin<24.?1.:clamp(inset/margin*2.4-1.4,0.,1.); u=u*u*(3.-2.*u);
      col=mix(col,page,u*veilMax);
      col*=1.-.22*night*smoothstep(.55,1.1,length((uv-.5)*vec2(1.25,1.)))*(1.-u);
      gl_FragColor=vec4(col+(hash(gl_FragCoord.xy)-.5)/255.,1.);
    }`;

  function create() {
    var surface = document.createElement('canvas');
    var gl = surface.getContext('webgl', { alpha: false, antialias: false, depth: false });
    if (!gl || typeof Path2D !== 'function') return null;
    var programs = {}, textures = {}, small = [], scene = null, key = '', frames = 0;
    function build(fragment) {
      var program = gl.createProgram();
      [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]].forEach(function (s) {
        var shader = gl.createShader(s[0]); gl.shaderSource(shader, s[1]); gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program, shader);
      });
      gl.bindAttribLocation(program, 0, 'p'); gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      var at = {}, n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var name = gl.getActiveUniform(program, i).name; at[name.replace('[0]', '')] = gl.getUniformLocation(program, name); }
      return { program: program, at: at };
    }
    try { programs = { emit: build(EMIT), blur: build(BLUR), rays: build(RAYS), scene: build(SCENE) }; }
    catch (error) { if (window.console) console.warn('Rose Window shader:', error.message); return null; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    function texture() {
      var id = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, id);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
      return id;
    }
    textures.art = texture(); textures.matte = texture();
    for (var i = 0; i < 4; i++) small.push({ texture: texture(), buffer: gl.createFramebuffer() });

    function rebuild(w, h, scale, margin) {
      surface.width = Math.max(1, Math.round(w * scale)); surface.height = Math.max(1, Math.round(h * scale));
      var art = document.createElement('canvas'), matte = document.createElement('canvas');
      art.width = matte.width = surface.width; art.height = matte.height = surface.height;
      scene = paintWindow(art, matte, w, h, scale, margin);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      [['art', art], ['matte', matte]].forEach(function (t) { gl.bindTexture(gl.TEXTURE_2D, textures[t[0]]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t[1]); });
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      scene.sw = Math.max(1, Math.round(w / 4)); scene.sh = Math.max(1, Math.round(h / 4));
      small.forEach(function (s) {
        gl.bindTexture(gl.TEXTURE_2D, s.texture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, scene.sw, scene.sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, s.buffer); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.texture, 0);
      });
    }
    function pass(name, target, inputs, set) {
      var p = programs[name]; gl.useProgram(p.program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.buffer : null);
      gl.viewport(0, 0, target ? scene.sw : surface.width, target ? scene.sh : surface.height);
      Object.keys(inputs).forEach(function (input, unit) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, inputs[input]); gl.uniform1i(p.at[input], unit); });
      set(p.at); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    var api = {
      failed: false,
      stats: function () { return { frames: frames, width: surface.width, height: surface.height }; },
      /** seconds: animation clock. o: { night, margin, page:[r,g,b] 0..1, veil, x, y (-1..1 pointer), economy } */
      draw: function (ctx, w, h, seconds, o) {
        if (api.failed) return false;
        var margin = Math.round(o.margin / 8) * 8;
        // The cartoon holds fine lead lines, so it keeps device pixels within a fixed budget.
        var scale = Math.min(Math.max(1, Math.min(1.5, window.devicePixelRatio || 1)), Math.sqrt((o.economy ? 800000 : 2300000) / (w * h)));
        var next = [w, h, scale.toFixed(3), margin].join();
        if (next !== key) { key = next; rebuild(w, h, scale, margin); }
        var aspect = w / h, drift = Math.sin(seconds / 70);
        // The moon hangs behind the first side light (or in the rose) where its disc can be seen through the panes.
        var pier = scene.plan.lights[0], moonX = pier && margin >= 92 ? pier.x + pier.w / 2 : w * 0.4;
        var sun = o.night ? [moonX / h + drift * 0.02 + o.x * 0.02, 0.74 - o.y * 0.02] : [aspect * 0.86 + drift * 0.09 + o.x * 0.05, 0.93 - o.y * 0.04];
        function common(at) {
          gl.uniform2f(at.size, w, h); gl.uniform1f(at.time, seconds); gl.uniform1f(at.night, o.night ? 1 : 0); gl.uniform2f(at.sun, sun[0], sun[1]);
        }
        pass('emit', small[0], { art: textures.art }, common);
        pass('blur', small[1], { art: small[0].texture }, function (at) { gl.uniform2f(at.dir, 2.2 / scene.sw, 0); });
        pass('blur', small[2], { art: small[1].texture }, function (at) { gl.uniform2f(at.dir, 0, 2.2 / scene.sh); });
        pass('rays', small[3], { art: small[0].texture }, common);
        // Smooth out the sampling grain, or the shafts look dusty on the stone.
        pass('blur', small[1], { art: small[3].texture }, function (at) { gl.uniform2f(at.dir, 0.7 / scene.sw, 0); });
        pass('blur', small[3], { art: small[1].texture }, function (at) { gl.uniform2f(at.dir, 0, 0.7 / scene.sh); });
        pass('scene', null, { art: textures.art, matte: textures.matte, halo: small[2].texture, rays: small[3].texture }, function (at) {
          common(at);
          gl.uniform1f(at.margin, o.margin); gl.uniform3fv(at.page, o.page); gl.uniform1f(at.veilMax, o.veil);
          var data = new Float32Array(24);
          scene.flames.forEach(function (f, i) {
            var waver = 0.84 + 0.1 * Math.sin(seconds * 7.3 + i * 4) + 0.08 * Math.sin(seconds * 12.7 + i * 9) + 0.06 * Math.sin(seconds * 3.1 + i);
            data.set([f[0], h - f[1], waver], i * 3);
          });
          gl.uniform3fv(at.flames, data);
        });
        ctx.drawImage(surface, 0, 0, w, h);
        frames++;
        return true;
      }
    };
    surface.addEventListener('webglcontextlost', function (event) { event.preventDefault(); api.failed = true; });
    return api;
  }
  window.ClassroomOSGlass = { create: create, layout: layout };
})();
