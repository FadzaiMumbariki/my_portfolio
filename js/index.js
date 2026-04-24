'use strict';
/* ════════════════════════════════════════════════════════════════════
   🌍  LAYER 1 — ROTATING EARTH WITH ATMOSPHERE & CODE SATELLITES
════════════════════════════════════════════════════════════════════ */
(function EarthScene() {
  const canvas = document.getElementById('bgEarth');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, cx, cy, R, t = 0;

  /* ── Simplified continent outlines as polylines (normalised 0-1) ── */
  const CONTINENTS = [
    // Africa
    [[.50,.28],[.48,.32],[.46,.38],[.45,.44],[.47,.52],[.50,.58],[.53,.56],[.55,.50],
     [.56,.44],[.55,.38],[.53,.32],[.51,.28]],
    // Europe
    [[.48,.20],[.47,.22],[.48,.24],[.50,.23],[.52,.22],[.53,.20],[.51,.18],[.49,.18]],
    // Asia
    [[.55,.18],[.58,.16],[.65,.14],[.72,.16],[.76,.20],[.78,.26],[.76,.30],[.72,.32],
     [.68,.30],[.64,.28],[.60,.24],[.57,.20]],
    // North America
    [[.22,.16],[.20,.20],[.18,.26],[.20,.32],[.24,.36],[.28,.34],[.30,.28],[.28,.22],[.24,.16]],
    // South America
    [[.28,.40],[.26,.46],[.26,.54],[.28,.60],[.32,.62],[.34,.56],[.33,.48],[.31,.42],[.28,.40]],
    // Australia
    [[.72,.44],[.70,.46],[.70,.50],[.73,.52],[.76,.50],[.76,.46],[.73,.44]],
  ];

  /* ── Orbit rings data ── */
  const ORBITS = [
    { rx: 1.35, ry: 0.38, tilt: 0.3,  speed: 0.0008, phase: 0,    size: 3, color: '#00ff9f' },
    { rx: 1.55, ry: 0.45, tilt: -0.5, speed: 0.0006, phase: 2.1,  size: 2, color: '#00b4d8' },
    { rx: 1.75, ry: 0.50, tilt: 0.7,  speed: 0.0011, phase: 4.2,  size: 2, color: '#f7c948' },
  ];

  /* ── Shooting code comets ── */
  const COMETS = Array.from({length:5},()=>makeComet());
  function makeComet() {
    return {
      x: Math.random() * 2000, y: -30,
      vx: (Math.random()-.5)*1.2, vy: 1.5 + Math.random()*2,
      alpha: .6+Math.random()*.4,
      label: ['const ƒ(){}','git push','npm i','build ✓','ship it!','</>','{}','0x1A3F','deploy()'][Math.floor(Math.random()*9)],
      tail: [],
    };
  }

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    cx = W / 2;
    cy = H / 2;
    R  = Math.min(W, H) * 0.30;
  }
  resize();
  window.addEventListener('resize', resize);

  /* ── Helpers ── */
  function latLonTo3D(lat, lon) {
    const phi   = (90 - lat)  * Math.PI / 180;
    const theta = (lon + 180) * Math.PI / 180;
    return {
      x: -Math.sin(phi) * Math.cos(theta),
      y:  Math.cos(phi),
      z:  Math.sin(phi) * Math.sin(theta),
    };
  }
  function project(x3, y3, z3, rot) {
    // rotate around Y axis
    const cosR = Math.cos(rot), sinR = Math.sin(rot);
    const rx = x3 * cosR + z3 * sinR;
    const ry = y3;
    const rz = -x3 * sinR + z3 * cosR;
    return { sx: cx + rx * R, sy: cy - ry * R, z: rz };
  }

  /* ── Draw star field ── */
  const STARS = Array.from({length:180}, () => ({
    x: Math.random(), y: Math.random(),
    r: Math.random() * 1.4 + 0.3,
    a: Math.random() * 0.8 + 0.1,
    tw: Math.random() * Math.PI * 2,
    tws: 0.01 + Math.random() * 0.02,
  }));

  function drawStars() {
    STARS.forEach(s => {
      s.tw += s.tws;
      const alpha = s.a * (0.6 + 0.4 * Math.sin(s.tw));
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.fill();
    });
  }

  /* ── Draw Earth ── */
  function drawEarth(rot) {
    // Deep space glow behind earth
    const outerGlow = ctx.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 1.9);
    outerGlow.addColorStop(0,   'rgba(0,60,120,0.18)');
    outerGlow.addColorStop(0.4, 'rgba(0,30,80,0.10)');
    outerGlow.addColorStop(1,   'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.9, 0, Math.PI * 2);
    ctx.fillStyle = outerGlow;
    ctx.fill();

    // Clip to sphere
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();

    // Ocean gradient
    const oceanGrad = ctx.createRadialGradient(
      cx - R * 0.35, cy - R * 0.35, R * 0.1,
      cx, cy, R
    );
    oceanGrad.addColorStop(0,   '#1a6fa8');
    oceanGrad.addColorStop(0.35,'#0e4d7a');
    oceanGrad.addColorStop(0.7, '#082e52');
    oceanGrad.addColorStop(1,   '#041a30');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    // Continents
    CONTINENTS.forEach(poly => {
      ctx.beginPath();
      let first = true;
      poly.forEach(([u, v]) => {
        // u,v → lat/lon
        const lon = (u - 0.5) * 360;
        const lat = (0.5 - v) * 180;
        const p3  = latLonTo3D(lat, lon);
        const { sx, sy, z } = project(p3.x, p3.y, p3.z, rot);
        if (z > -0.1) { // visible hemisphere
          if (first) { ctx.moveTo(sx, sy); first = false; }
          else ctx.lineTo(sx, sy);
        }
      });
      ctx.closePath();
      ctx.fillStyle   = 'rgba(34,160,90,0.75)';
      ctx.strokeStyle = 'rgba(60,220,120,0.4)';
      ctx.lineWidth   = 0.8;
      ctx.fill();
      ctx.stroke();
    });

    // Grid lines (latitude/longitude)
    ctx.strokeStyle = 'rgba(0,255,159,0.07)';
    ctx.lineWidth   = 0.6;
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath(); let first = true;
      for (let lon = -180; lon <= 180; lon += 4) {
        const p3 = latLonTo3D(lat, lon);
        const { sx, sy, z } = project(p3.x, p3.y, p3.z, rot);
        if (z > 0) { first ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy); first = false; }
        else first = true;
      }
      ctx.stroke();
    }
    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath(); let first = true;
      for (let lat = -80; lat <= 80; lat += 3) {
        const p3 = latLonTo3D(lat, lon);
        const { sx, sy, z } = project(p3.x, p3.y, p3.z, rot);
        if (z > 0) { first ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy); first = false; }
        else first = true;
      }
      ctx.stroke();
    }

    // Atmosphere halo (inside clip)
    const atmoInner = ctx.createRadialGradient(cx, cy, R * 0.82, cx, cy, R);
    atmoInner.addColorStop(0,   'rgba(0,180,255,0)');
    atmoInner.addColorStop(0.7, 'rgba(0,180,255,0.04)');
    atmoInner.addColorStop(1,   'rgba(0,180,255,0.12)');
    ctx.fillStyle = atmoInner;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    // Light/shadow terminator
    const shadow = ctx.createRadialGradient(
      cx + R * 0.5, cy - R * 0.2, R * 0.1,
      cx, cy, R
    );
    shadow.addColorStop(0,   'rgba(0,0,0,0)');
    shadow.addColorStop(0.5, 'rgba(0,0,0,0.05)');
    shadow.addColorStop(1,   'rgba(0,0,0,0.60)');
    ctx.fillStyle = shadow;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    ctx.restore();

    // Atmosphere glow ring (outside)
    const atmoGlow = ctx.createRadialGradient(cx, cy, R, cx, cy, R * 1.22);
    atmoGlow.addColorStop(0,   'rgba(0,160,255,0.22)');
    atmoGlow.addColorStop(0.5, 'rgba(0,100,200,0.06)');
    atmoGlow.addColorStop(1,   'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.22, 0, Math.PI * 2);
    ctx.fillStyle = atmoGlow;
    ctx.fill();

    // Specular highlight
    const spec = ctx.createRadialGradient(
      cx - R * 0.3, cy - R * 0.3, 0,
      cx - R * 0.3, cy - R * 0.3, R * 0.5
    );
    spec.addColorStop(0,   'rgba(255,255,255,0.10)');
    spec.addColorStop(0.4, 'rgba(255,255,255,0.03)');
    spec.addColorStop(1,   'rgba(255,255,255,0)');
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = spec; ctx.fillRect(cx-R,cy-R,R*2,R*2);
    ctx.restore();
  }

  /* ── Draw orbital rings + satellites ── */
  function drawOrbits() {
    ORBITS.forEach(o => {
      const angle = t * o.speed + o.phase;

      // Ring ellipse
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(o.tilt);
      ctx.beginPath();
      ctx.ellipse(0, 0, R * o.rx, R * o.ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${o.color === '#00ff9f' ? '0,255,159' : o.color === '#00b4d8' ? '0,180,216' : '247,201,72'},.12)`;
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Satellite dot
      const sx = Math.cos(angle) * R * o.rx;
      const sy = Math.sin(angle) * R * o.ry;

      // Glow
      const grd = ctx.createRadialGradient(sx, sy, 0, sx, sy, o.size * 5);
      grd.addColorStop(0, o.color);
      grd.addColorStop(1, 'transparent');
      ctx.beginPath();
      ctx.arc(sx, sy, o.size * 5, 0, Math.PI * 2);
      ctx.fillStyle = grd; ctx.globalAlpha = 0.3; ctx.fill(); ctx.globalAlpha = 1;

      // Core dot
      ctx.beginPath();
      ctx.arc(sx, sy, o.size, 0, Math.PI * 2);
      ctx.fillStyle = o.color;
      ctx.fill();

      // Tail
      for (let i = 1; i <= 8; i++) {
        const ta = angle - i * 0.08;
        const tx = Math.cos(ta) * R * o.rx;
        const ty = Math.sin(ta) * R * o.ry;
        ctx.beginPath();
        ctx.arc(tx, ty, o.size * (1 - i/9), 0, Math.PI * 2);
        ctx.fillStyle = o.color;
        ctx.globalAlpha = (1 - i/9) * 0.4;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    });
  }

  /* ── Draw code comets ── */
  function drawComets() {
    COMETS.forEach((c, idx) => {
      c.tail.unshift({ x: c.x, y: c.y });
      if (c.tail.length > 20) c.tail.pop();
      c.x += c.vx; c.y += c.vy;
      if (c.y > H + 60) COMETS[idx] = makeComet();

      // Tail
      c.tail.forEach((pt, i) => {
        ctx.fillStyle = `rgba(0,255,159,${(1 - i/c.tail.length) * 0.15})`;
        ctx.fillRect(pt.x - 0.5, pt.y, 1, 3);
      });

      // Label
      ctx.font = '11px "Share Tech Mono", monospace';
      ctx.fillStyle = `rgba(0,255,159,${c.alpha * 0.55})`;
      ctx.fillText(c.label, c.x, c.y);

      // Bright head
      ctx.beginPath();
      ctx.arc(c.x, c.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0,255,159,${c.alpha})`;
      ctx.fill();
    });
  }

  /* ── Connection beams from earth to orbit ── */
  function drawDataBeams(rot) {
    const BEAMS = [
      { lat: -18, lon: 31, label: 'ZW' },   // Zimbabwe
      { lat: 37,  lon: -122, label: 'US' },  // USA
      { lat: 51,  lon: 0,  label: 'UK' },    // UK
      { lat: 35,  lon: 139, label: 'JP' },   // Japan
    ];
    BEAMS.forEach(b => {
      const p3 = latLonTo3D(b.lat, b.lon);
      const { sx, sy, z } = project(p3.x, p3.y, p3.z, rot);
      if (z < 0.1) return;

      // Pulsing dot on surface
      const pulse = 0.5 + 0.5 * Math.sin(t * 0.003 + b.lon);
      ctx.beginPath();
      ctx.arc(sx, sy, 3 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0,255,159,${0.8 * pulse})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx, sy, 7 * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0,255,159,${0.3 * pulse})`;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Label
      ctx.font = 'bold 8px "Share Tech Mono", monospace';
      ctx.fillStyle = `rgba(0,255,159,${0.6 * z})`;
      ctx.fillText(b.label, sx + 6, sy - 4);
    });
  }

  /* ── Main render loop ── */
  function render() {
    t++;
    const rot = t * 0.002; // slow rotation

    ctx.clearRect(0, 0, W, H);

    // Deep space bg
    const spaceBg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W,H));
    spaceBg.addColorStop(0,   '#020510');
    spaceBg.addColorStop(0.4, '#010308');
    spaceBg.addColorStop(1,   '#000002');
    ctx.fillStyle = spaceBg;
    ctx.fillRect(0, 0, W, H);

    drawStars();
    drawOrbits();
    drawEarth(rot);
    drawDataBeams(rot);
    drawComets();

    requestAnimationFrame(render);
  }
  render();
})();

/* ════════════════════════════════════════════════════════════════════
   💻  LAYER 2 — FALLING SYNTAX-COLOURED CODE RAIN
════════════════════════════════════════════════════════════════════ */
(function CodeRain() {
  const canvas = document.getElementById('bgCode');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const TOKENS = [
    { t:'const',          c:[198,120,221], w:'bold'   },
    { t:'function',       c:[198,120,221], w:'bold'   },
    { t:'return',         c:[198,120,221], w:'bold'   },
    { t:'async',          c:[198,120,221], w:'bold'   },
    { t:'await',          c:[198,120,221], w:'bold'   },
    { t:'class',          c:[198,120,221], w:'bold'   },
    { t:'import',         c:[198,120,221], w:'bold'   },
    { t:'export default', c:[198,120,221], w:'bold'   },
    { t:'"fadzai.dev"',   c:[152,195,121], w:'normal' },
    { t:"'Zimbabwe'",     c:[152,195,121], w:'normal' },
    { t:'`build ${v}`',   c:[152,195,121], w:'normal' },
    { t:'useState()',     c:[97,175,239],  w:'normal' },
    { t:'useEffect()',    c:[97,175,239],  w:'normal' },
    { t:'fetchData()',    c:[97,175,239],  w:'normal' },
    { t:'deployApp()',    c:[97,175,239],  w:'normal' },
    { t:'Promise.all()',  c:[97,175,239],  w:'normal' },
    { t:'true',           c:[209,154,102], w:'bold'   },
    { t:'false',          c:[209,154,102], w:'bold'   },
    { t:'null',           c:[209,154,102], w:'bold'   },
    { t:'200 OK',         c:[209,154,102], w:'normal' },
    { t:'// ship it!',    c:[92,99,112],   w:'normal' },
    { t:'// v2.0 ✓',      c:[92,99,112],   w:'normal' },
    { t:'{ }',            c:[198,199,195], w:'normal' },
    { t:'=>',             c:[198,199,195], w:'normal' },
    { t:'===',            c:[198,199,195], w:'normal' },
    { t:'git push',       c:[0,255,159],   w:'normal' },
    { t:'npm build',      c:[0,255,159],   w:'normal' },
    { t:'> compiled ✓',   c:[0,255,159],   w:'normal' },
    { t:'fadzai.dev',     c:[0,255,159],   w:'bold'   },
    { t:'<Component />',  c:[224,108,117], w:'normal' },
    { t:'<div>',          c:[224,108,117], w:'normal' },
    { t:'01001111',       c:[0,255,159],   w:'normal' },
    { t:'10110101',       c:[0,180,216],   w:'normal' },
  ];

  let W, H, cols = [];
  const FS = 12, CW = 160;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    const n = Math.floor(W / CW);
    if (cols.length !== n) {
      cols = Array.from({length: n}, (_, i) => ({
        x:     i * CW + Math.random() * 80,
        y:     Math.random() * -H,
        speed: 0.4 + Math.random() * 0.7,
        tok:   TOKENS[Math.floor(Math.random()*TOKENS.length)],
        a:     0.035 + Math.random() * 0.075,
        delay: Math.random() * 5000,
        live:  false,
      }));
      cols.forEach(c => setTimeout(() => c.live = true, c.delay));
    }
  }
  resize();
  window.addEventListener('resize', resize);

  function frame() {
    ctx.clearRect(0, 0, W, H);
    cols.forEach(c => {
      if (!c.live) return;
      c.y += c.speed;
      if (c.y > H + 30) {
        c.y = -FS * 2;
        c.tok   = TOKENS[Math.floor(Math.random()*TOKENS.length)];
        c.a     = 0.035 + Math.random() * 0.075;
        c.speed = 0.4 + Math.random() * 0.7;
        c.x     = Math.floor(c.x / CW) * CW + Math.random() * 80;
      }
      const [r,g,b] = c.tok.c;
      ctx.font = `${c.tok.w} ${FS}px "Share Tech Mono",monospace`;
      ctx.fillStyle = `rgba(${r},${g},${b},${c.a})`;
      ctx.fillText(c.tok.t, c.x, c.y);
      // bright leading character
      ctx.fillStyle = `rgba(${r},${g},${b},${c.a * 2.2})`;
      ctx.fillText(c.tok.t[0] || '.', c.x, c.y - FS);
    });
    requestAnimationFrame(frame);
  }
  frame();
})();

/* ════════════════════════════════════════════════════════════════════
   🌐  HERO PARTICLE NETWORK
════════════════════════════════════════════════════════════════════ */
(function Particles() {
  const wrap = document.getElementById('heroParticles');
  if (!wrap) return;
  const cv = document.createElement('canvas');
  wrap.appendChild(cv);
  const ctx = cv.getContext('2d');
  let W, H;
  const N = 55;
  let mouse = {x:-999,y:-999};
  const pts = Array.from({length:N},()=>({
    x:Math.random()*2000, y:Math.random()*1000,
    vx:(Math.random()-.5)*.35, vy:(Math.random()-.5)*.35,
    r:Math.random()*1.8+.5, a:Math.random()*.3+.05,
    p:Math.random()*Math.PI*2,
  }));

  function resize(){ W=cv.width=wrap.offsetWidth; H=cv.height=wrap.offsetHeight; }
  resize(); window.addEventListener('resize',resize);
  document.addEventListener('mousemove',e=>{const r=wrap.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top;});

  function draw(){
    ctx.clearRect(0,0,W,H);
    pts.forEach(p=>{
      p.x+=p.vx; p.y+=p.vy; p.p+=.018;
      if(p.x<0)p.x=W; if(p.x>W)p.x=0;
      if(p.y<0)p.y=H; if(p.y>H)p.y=0;
      const dx=p.x-mouse.x,dy=p.y-mouse.y,d=Math.hypot(dx,dy);
      if(d<100){p.x+=dx/d*1.4;p.y+=dy/d*1.4;}
      const pu=Math.sin(p.p)*.3+.7;
      ctx.beginPath();ctx.arc(p.x,p.y,p.r*pu,0,Math.PI*2);
      ctx.fillStyle=`rgba(0,255,159,${p.a*pu})`;ctx.fill();
    });
    for(let i=0;i<N;i++) for(let j=i+1;j<N;j++){
      const dx=pts[i].x-pts[j].x,dy=pts[i].y-pts[j].y,d=Math.hypot(dx,dy);
      if(d<130){
        ctx.beginPath();ctx.moveTo(pts[i].x,pts[i].y);ctx.lineTo(pts[j].x,pts[j].y);
        ctx.strokeStyle=`rgba(0,255,159,${.08*(1-d/130)})`;ctx.lineWidth=.5;ctx.stroke();
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
})();

/* ════════════════════════════════════════════════════════════════════
   🖱  CUSTOM CYBER CURSOR
════════════════════════════════════════════════════════════════════ */
(function Cursor(){
  const ring=document.createElement('div');
  ring.id='cyberCursorRing';
  const dot=document.createElement('div');
  dot.id='cyberCursorDot';
  document.body.append(ring,dot);
  let mx=0,my=0,rx=0,ry=0;
  ring.style.cssText='width:32px;height:32px;border:1.5px solid rgba(0,255,159,.6);transition:width .2s,height .2s,background .2s,border-color .2s';
  document.addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;});
  (function loop(){rx+=(mx-rx)*.12;ry+=(my-ry)*.12;ring.style.left=rx+'px';ring.style.top=ry+'px';dot.style.left=mx+'px';dot.style.top=my+'px';requestAnimationFrame(loop);})();
  document.querySelectorAll('a,button,.pcard,.tl-card,.testi-card,.skill-col').forEach(el=>{
    el.addEventListener('mouseenter',()=>{ring.style.width='52px';ring.style.height='52px';ring.style.background='rgba(0,255,159,.07)';ring.style.borderColor='#00ff9f';});
    el.addEventListener('mouseleave',()=>{ring.style.width='32px';ring.style.height='32px';ring.style.background='transparent';ring.style.borderColor='rgba(0,255,159,.6)';});
  });
})();

/* ════════════════════════════════════════════════════════════════════
   ⚡  HERO NAME GLITCH
════════════════════════════════════════════════════════════════════ */
(function Glitch(){
  const n=document.querySelector('.hero-name');
  if(!n)return;
  function g(){n.classList.add('glitching');setTimeout(()=>n.classList.remove('glitching'),260);setTimeout(g,3200+Math.random()*4000);}
  setTimeout(g,2500);
})();

/* ════════════════════════════════════════════════════════════════════
   ⌨  TYPED TERMINAL OUTPUT
════════════════════════════════════════════════════════════════════ */
const phrases=['Full-Stack Developer','React & Node.js Engineer','UI/UX Enthusiast','Open-Source Contributor','Problem Solver'];
let pIdx=0,cIdx=0,deleting=false;
const typedEl=document.getElementById('typedOutput');
if(typedEl){
  function tw(){
    const ph=phrases[pIdx];
    if(!deleting){typedEl.textContent=ph.slice(0,++cIdx);if(cIdx===ph.length){deleting=true;setTimeout(tw,2000);return;}}
    else{typedEl.textContent=ph.slice(0,--cIdx);if(cIdx===0){deleting=false;pIdx=(pIdx+1)%phrases.length;}}
    setTimeout(tw,deleting?40:85);
  }
  setTimeout(tw,1200);
}

/* ════════════════════════════════════════════════════════════════════
   📡  STATUS TEXT TYPING
════════════════════════════════════════════════════════════════════ */
const statusEl=document.getElementById('statusText');
if(statusEl){const msg='SYSTEM_ONLINE // OPEN_TO_WORK';let si=0;const iv=setInterval(()=>{statusEl.textContent=msg.slice(0,++si);if(si>=msg.length)clearInterval(iv);},55);}

/* ════════════════════════════════════════════════════════════════════
   📊  SCROLL PROGRESS BAR
════════════════════════════════════════════════════════════════════ */
const pb=document.createElement('div');
pb.style.cssText='position:fixed;top:0;left:0;height:2px;background:linear-gradient(90deg,#00ff9f,#00b4d8,#00ff9f);background-size:200%;z-index:10000;width:0%;transition:width .1s;box-shadow:0 0 8px #00ff9f';
document.body.prepend(pb);

/* ════════════════════════════════════════════════════════════════════
   📌  STICKY NAV
════════════════════════════════════════════════════════════════════ */
const nav=document.getElementById('nav');
window.addEventListener('scroll',()=>{
  nav.classList.toggle('stuck',window.scrollY>60);
  pb.style.width=(window.scrollY/(document.body.scrollHeight-window.innerHeight)*100)+'%';
});

/* ════════════════════════════════════════════════════════════════════
   🔗  ACTIVE NAV LINKS
════════════════════════════════════════════════════════════════════ */
const sectionObs=new IntersectionObserver(entries=>{
  entries.forEach(e=>{if(e.isIntersecting)document.querySelectorAll('.nl').forEach(l=>l.classList.toggle('active',l.getAttribute('href')==='#'+e.target.id));});
},{rootMargin:'-40% 0px -55% 0px'});
document.querySelectorAll('section[id]').forEach(s=>sectionObs.observe(s));

/* ════════════════════════════════════════════════════════════════════
   ☰  HAMBURGER / DRAWER
════════════════════════════════════════════════════════════════════ */
const hamburger=document.getElementById('hamburger'),drawer=document.getElementById('drawer'),drawerBd=document.getElementById('drawerBd'),drawerClose=document.getElementById('drawerClose');
function openDrawer(){drawer.classList.add('open');drawerBd.classList.add('show');hamburger.classList.add('open');hamburger.setAttribute('aria-expanded','true');drawer.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';}
function closeDrawer(){drawer.classList.remove('open');drawerBd.classList.remove('show');hamburger.classList.remove('open');hamburger.setAttribute('aria-expanded','false');drawer.setAttribute('aria-hidden','true');document.body.style.overflow='';}
hamburger.addEventListener('click',()=>drawer.classList.contains('open')?closeDrawer():openDrawer());
drawerClose.addEventListener('click',closeDrawer);
drawerBd.addEventListener('click',closeDrawer);
document.querySelectorAll('.dl').forEach(l=>l.addEventListener('click',closeDrawer));
document.addEventListener('keydown',e=>e.key==='Escape'&&(closeDrawer(),closeModal()));

/* ════════════════════════════════════════════════════════════════════
   👁  SCROLL REVEAL
════════════════════════════════════════════════════════════════════ */
const revealObs=new IntersectionObserver(entries=>{entries.forEach((e,i)=>{if(e.isIntersecting){setTimeout(()=>e.target.classList.add('visible'),i*90);revealObs.unobserve(e.target);}});},{threshold:.08});
document.querySelectorAll('.reveal').forEach(el=>revealObs.observe(el));

/* ════════════════════════════════════════════════════════════════════
   🔬  SECTION SCAN ENTRANCE
════════════════════════════════════════════════════════════════════ */
const secObs=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('sec-entered');secObs.unobserve(e.target);}});},{threshold:.05});
document.querySelectorAll('.sec').forEach(s=>secObs.observe(s));

/* ════════════════════════════════════════════════════════════════════
   🔠  TITLE SCRAMBLE
════════════════════════════════════════════════════════════════════ */
const SC='ABCDEFGHIJKLMNOPQRSTUVWXYZ_0123456789◈▣◉▲◇◆';
function scramble(el){const orig=el.textContent;let f=0;const iv=setInterval(()=>{el.textContent=orig.split('').map((ch,i)=>{if(ch===' '||ch==='_')return ch;if(f/20>i/orig.length)return ch;return SC[Math.floor(Math.random()*SC.length)];}).join('');if(++f>20){el.textContent=orig;clearInterval(iv);}},40);}
const tObs=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){scramble(e.target);tObs.unobserve(e.target);}});},{threshold:.6});
document.querySelectorAll('.sec-title').forEach(t=>tObs.observe(t));

/* ════════════════════════════════════════════════════════════════════
   🃏  3D CARD TILT
════════════════════════════════════════════════════════════════════ */
document.querySelectorAll('.pcard').forEach(card=>{
  card.addEventListener('mousemove',e=>{const r=card.getBoundingClientRect();const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.transform=`perspective(700px) rotateX(${-y*8}deg) rotateY(${x*8}deg) translateY(-5px) scale(1.02)`;card.style.transition='transform .08s ease';card.style.setProperty('--glow-x',(x+.5)*100+'%');card.style.setProperty('--glow-y',(y+.5)*100+'%');});
  card.addEventListener('mouseleave',()=>{card.style.transform='';card.style.transition='transform .5s var(--ease),box-shadow .3s,border-color .3s';});
});

/* ════════════════════════════════════════════════════════════════════
   ↔  TIMELINE SLIDE-IN
════════════════════════════════════════════════════════════════════ */
const tlObs=new IntersectionObserver(entries=>{entries.forEach((e,i)=>{if(e.isIntersecting){setTimeout(()=>{e.target.style.opacity='1';e.target.style.transform='translateX(0)';},i*150);tlObs.unobserve(e.target);}});},{threshold:.15});
document.querySelectorAll('.tl-item').forEach(item=>{item.style.cssText='opacity:0;transform:translateX(-28px);transition:opacity .6s ease,transform .6s cubic-bezier(0.16,1,0.3,1)';tlObs.observe(item);});

/* ════════════════════════════════════════════════════════════════════
   🔢  COUNTER ANIMATION
════════════════════════════════════════════════════════════════════ */
const cntObs=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){const el=e.target,t=parseInt(el.dataset.t);let s=null;const step=ts=>{if(!s)s=ts;const p=Math.min((ts-s)/1400,1);el.textContent=Math.floor((1-Math.pow(1-p,3))*t);if(p<1)requestAnimationFrame(step);else el.textContent=t;};requestAnimationFrame(step);cntObs.unobserve(el);}});},{threshold:.5});
document.querySelectorAll('.astat-n').forEach(c=>cntObs.observe(c));

/* ════════════════════════════════════════════════════════════════════
   📈  SKILL BARS
════════════════════════════════════════════════════════════════════ */
const barObs=new IntersectionObserver(entries=>{entries.forEach((e,i)=>{if(e.isIntersecting){setTimeout(()=>e.target.style.width=e.target.dataset.w+'%',i*100+200);barObs.unobserve(e.target);}});},{threshold:.3});
document.querySelectorAll('.sb-fill').forEach(b=>barObs.observe(b));

/* ════════════════════════════════════════════════════════════════════
   🪐  HERO MOUSE PARALLAX
════════════════════════════════════════════════════════════════════ */
document.addEventListener('mousemove',e=>{
  const x=(e.clientX/window.innerWidth-.5)*20,y=(e.clientY/window.innerHeight-.5)*20;
  document.querySelectorAll('.hero-orb').forEach((o,i)=>{o.style.transform=`translate(${x*(i%2?1:-1)}px,${y*(i%2?1:-1)}px)`;o.style.transition='transform .6s ease';});
});

/* ════════════════════════════════════════════════════════════════════
   🪟  PROJECT MODAL
════════════════════════════════════════════════════════════════════ */
const mo=document.getElementById('modalOverlay'),mt=document.getElementById('modalTitle'),md=document.getElementById('modalDesc'),ml=document.getElementById('modalLangs'),mg=document.getElementById('modalGh'),me=document.getElementById('modalEmoji'),mc=document.getElementById('modalClose');
function openModal(card){me.textContent=card.dataset.emoji||'◈';mt.textContent='';md.textContent=card.dataset.desc;mg.href=card.dataset.github||'#';ml.innerHTML='';card.dataset.langs.split(',').forEach(l=>{const s=document.createElement('span');s.textContent=l.trim();ml.appendChild(s);});mo.classList.add('open');document.body.style.overflow='hidden';setTimeout(()=>{mt.textContent=card.dataset.title;scramble(mt);},80);mc.focus();}
function closeModal(){mo.classList.remove('open');document.body.style.overflow='';}
document.querySelectorAll('.btn-rm').forEach(b=>b.addEventListener('click',()=>openModal(b.closest('.pcard'))));
mc.addEventListener('click',closeModal);
mo.addEventListener('click',e=>{if(e.target===mo)closeModal();});

/* ════════════════════════════════════════════════════════════════════
   📬  CONTACT FORM
════════════════════════════════════════════════════════════════════ */
const form=document.getElementById('contactForm'),formOk=document.getElementById('formOk');
function se(id,m){const e=document.getElementById(id);if(e)e.textContent=m;}
function ce(id){const e=document.getElementById(id);if(e)e.textContent='';}
if(form){
  form.addEventListener('submit',e=>{
    const n=document.getElementById('fname'),em=document.getElementById('femail'),msg=document.getElementById('fmsg');
    let ok=true;
    ['fnameErr','femailErr','fmsgErr'].forEach(ce);[n,em,msg].forEach(el=>el.classList.remove('err'));
    if(!n.value.trim()){se('fnameErr','// ERR: Name required');n.classList.add('err');ok=false;}
    if(!em.value.trim()||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value)){se('femailErr','// ERR: Valid email required');em.classList.add('err');ok=false;}
    if(!msg.value.trim()){se('fmsgErr','// ERR: Message required');msg.classList.add('err');ok=false;}
    if(!ok){e.preventDefault();return;}
    const btn=form.querySelector('.form-btn');btn.textContent='> TRANSMITTING...';btn.disabled=true;
    setTimeout(()=>formOk.classList.add('show'),800);
  });
  ['fname','femail','fmsg'].forEach(id=>{const el=document.getElementById(id);if(el)el.addEventListener('input',()=>{el.classList.remove('err');ce(id+'Err');});});
}

/* ════════════════════════════════════════════════════════════════════
   🔗  SMOOTH SCROLL + FOOTER FLICKER
════════════════════════════════════════════════════════════════════ */
document.querySelectorAll('a[href^="#"]').forEach(a=>{a.addEventListener('click',e=>{const t=document.querySelector(a.getAttribute('href'));if(t){e.preventDefault();t.scrollIntoView({behavior:'smooth',block:'start'});}});});
document.querySelectorAll('.footer-nav a').forEach(a=>{a.addEventListener('mouseenter',()=>{let f=0;const iv=setInterval(()=>{a.style.opacity=f%2===0?'0.2':'1';if(++f>5){clearInterval(iv);a.style.opacity='1';}},50);});});