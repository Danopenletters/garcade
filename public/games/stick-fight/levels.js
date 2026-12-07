'use strict';
/* Stick Fight: the ten places Greyson picked, each with its own dangers, plus Jack's cave.
   Every world colour goes through col(), so a level starts grey and its colour floods back when you win. */
function srand(s) { return () => (s = (s * 16807) % 2147483647, (s - 1) / 2147483646); }
function grad(y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), col(c))); return gr; }
function R(c, x, y, w, h) { g.fillStyle = col(c); g.fillRect(x, y, w, h); }
function C(c, x, y, r) { g.fillStyle = col(c); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function E(c, x, y, rx, ry, rot = 0) { g.fillStyle = col(c); g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); }
function PG(c, pts) { g.fillStyle = col(c); g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); }
function sky(...stops) { g.fillStyle = grad(0, H, stops); g.fillRect(0, 0, W, H); }
function ledge(c, x1, x2, y, h = 16) { R(shade(c, -.45), x1, y, x2 - x1, h); R(c, x1, y, x2 - x1, h - 5); }
function flame(x, y, s = 1) { const k = Math.sin(T * 18 + x) * .15; E('#ff8a1f', x, y - 10 * s, 9 * s, (16 + k * 20) * s); E('#ffd23f', x, y - 7 * s, 5 * s, (9 + k * 10) * s); }
function warnArrow(x, y, d, c = '#ff3b3b') { if ((T * 6 | 0) % 2) return; g.fillStyle = c; g.strokeStyle = '#000'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 30); g.lineTo(x + d * 46, y); g.lineTo(x, y + 30); g.closePath(); g.stroke(); g.fill(); }
const near = (f, x, r) => Math.abs(f.x - x) < r;
const live = () => G.fighters.filter(f => !f.dead);
const STARS = (() => { const r = srand(7); return Array.from({ length: 90 }, () => [r() * W, r() * 420, r() * 1.8 + .4]); })();

const LEVELS = [
/* 1 ---------------------------------------------------------------- ROOFTOPS */
{
  title: 'Rooftops', hint: 'Watch out for the wind and the helicopter. Duck!',
  floors: [{ x1: 140, x2: 1140, y: 620 }], plats: [{ x1: 250, x2: 390, y: 545 }, { x1: 880, x2: 1040, y: 472 }],
  city: (() => { const r = srand(11); const a = []; let x = -20; while (x < W) { const w = 60 + r() * 90, h = 120 + r() * 260; a.push([x, w, h, r()]); x += w + 6; } return a; })(),
  bg(st) {
    sky('#141640', '#3a2a6e', '#7a3d8a');
    for (const [x, y, r] of STARS) C('#ffffff', x, y, r);
    C('#fff3c4', 1080, 120, 50); g.save(); g.beginPath(); g.arc(1080, 120, 50, 0, 7); g.clip(); C('#1f1d50', 1102, 106, 44); g.restore();
    for (const [x, w, h, k] of this.city) { R('#262a58', x, 620 - h - 40, w, h + 40); for (let yy = 620 - h - 20; yy < 600; yy += 26) for (let xx = x + 10; xx < x + w - 12; xx += 22) if ((xx * 7 + yy * 3 + (k * 100 | 0)) % 5 < 2) R('#ffd23f', xx, yy, 10, 14); }
    // billboard on the deck
    R('#4a3a2a', 900, 472, 10, 148); R('#4a3a2a', 1010, 472, 10, 148);
    R('#1d1238', 880, 330, 160, 134); g.strokeStyle = col('#ff2fa8'); g.lineWidth = 5; g.strokeRect(886, 336, 148, 122);
    g.font = '28px Bungee, Impact'; g.textAlign = 'center'; g.fillStyle = col('#22e4ff'); g.fillText("G'S", 960, 390); g.fillStyle = col('#ffd23f'); g.fillText('ARCADE', 960, 430);
    ledge('#8d6e4f', 872, 1048, 472, 14);
    // roof
    R('#3f4260', 140, 620, 1000, 100); R('#6c7086', 130, 610, 1020, 14);
    for (let y = 640; y < 720; y += 22) for (let x = 140 + (y % 44 ? 0 : 30); x < 1140; x += 60) R('#35385a', x, y, 56, 18);
    // air-con box
    R('#8d99ae', 255, 545, 130, 75); R('#6b7790', 255, 545, 130, 8); C('#5a6378', 320, 585, 26); g.strokeStyle = col('#8d99ae'); g.lineWidth = 3; for (let i = 0; i < 4; i++) { const a = T * 9 + i * 1.57; g.beginPath(); g.moveTo(320, 585); g.lineTo(320 + Math.cos(a) * 22, 585 + Math.sin(a) * 22); g.stroke(); }
  },
  init(st) { st.windT = 6; st.wind = 0; st.heliT = 11; },
  tick(st, dt) {
    if (!G.ending) { st.windT -= dt; st.heliT -= dt; }
    if (st.windT <= 0 && !st.windOn) { st.windOn = 4.2; st.wind = pick([-1, 1]) * 175; banner('WIND!', '#22e4ff', 1.4); G.banner.sub = st.wind > 0 ? 'blowing right →' : '← blowing left'; sfx('whoosh'); }
    if (st.windOn) { st.windOn -= dt; for (const f of live()) f.drift += st.wind * (f.scale > 1.2 ? .6 : 1); if (Math.random() < .6) addP({ x: st.wind > 0 ? 0 : W, y: rnd(150, 640), vx: st.wind * 6, vy: 0, size: rnd(16, 40), life: .4, max: .4, col: 'rgba(255,255,255,.5)', type: 'drop' }); if (st.windOn <= 0) { st.windOn = 0; st.windT = rnd(8, 11); } }
    if (st.heliT <= 0 && !st.heli) { const d = pick([-1, 1]); st.heli = { d, x: d > 0 ? -260 : W + 260, warn: 1.6 }; banner('HELICOPTER! DUCK!', '#ff8a1f', 1.6); }
    if (st.heli) {
      const h = st.heli;
      if (h.warn > 0) { h.warn -= dt; if ((h.warn * 6 | 0) !== ((h.warn + dt) * 6 | 0)) sfx('warn'); }
      else {
        h.x += h.d * 560 * dt;
        const box = { x: h.x - 110, y: GROUND - 130, w: 220, h: 38 };
        for (const f of live()) if (overlap(box, hb(f)) && !(f.hzCd.heli > 0)) { f.hzCd.heli = 1; hurt(f, 14, h.d, 450, -300, 'launch', .5); word(f.x, f.y - 150, 'WHIRR!', '#ff8a1f', 36); }
        if (h.x < -300 || h.x > W + 300) { st.heli = null; st.heliT = rnd(11, 15); }
      }
    }
  },
  front(st) {
    const h = st.heli; if (!h) return;
    if (h.warn > 0) { warnArrow(h.d > 0 ? 40 : W - 40, GROUND - 110, h.d); return; }
    g.save(); g.translate(h.x, GROUND - 112); g.scale(h.d, 1);
    R('#3a3a46', -130, -40, 90, 10); R('#2f7bff', -60, -70, 120, 54); C('#2f7bff', 60, -43, 27); C('#bfe6ff', 66, -48, 16); R('#3a3a46', -40, -16, 4, 10); R('#3a3a46', 30, -16, 4, 10); R('#3a3a46', -60, -8, 110, 6);
    R('#3a3a46', -4, -84, 8, 16); const b = Math.sin(T * 60) * 120; R('#1b1b1f', -b, -88, b * 2 || 2, 5); R('#1b1b1f', -150, -44 + Math.sin(T * 50) * 12, 6, 24);
    g.restore();
  }
},
/* 2 ---------------------------------------------------------------- SHOP ROOF */
{
  title: 'The Shop Roof', hint: 'Steam vents blast you up. The sign sparks!',
  floors: [{ x1: 90, x2: 1190, y: 620 }], plats: [{ x1: 480, x2: 800, y: 482 }],
  city: (() => { const r = srand(23); const a = []; let x = -30; while (x < W) { const w = 80 + r() * 110, h = 100 + r() * 220; a.push([x, w, h, ['#9fb3c8', '#c8d6e5', '#b7a9d6', '#f2c2a0'][r() * 4 | 0]]); x += w + 10; } return a; })(),
  bg(st) {
    sky('#5cc3ff', '#bde9ff', '#e8f7ff'); C('#fff3c4', 170, 110, 56);
    for (let i = 0; i < 4; i++) { const x = (i * 380 + T * 14) % (W + 300) - 150, y = 90 + i % 2 * 70; E('#ffffff', x, y, 70, 24); E('#ffffff', x + 40, y - 14, 46, 24); }
    for (const [x, w, h, c] of this.city) { R(c, x, 620 - h - 20, w, h + 20); for (let yy = 620 - h; yy < 600; yy += 30) for (let xx = x + 12; xx < x + w - 14; xx += 26) R('#e8f7ff', xx, yy, 12, 16); }
    // the sign
    const spark = st.sparkOn > 0;
    R('#555566', 520, 330, 12, 152); R('#555566', 748, 330, 12, 152);
    R('#1d1238', 470, 300, 340, 120); g.strokeStyle = col('#ff2fa8'); g.lineWidth = 6; g.strokeRect(476, 306, 328, 108);
    g.save(); g.font = '78px Bungee, Impact'; g.textAlign = 'center'; g.shadowColor = col('#ff2fa8'); g.shadowBlur = spark ? 30 : 12; g.fillStyle = col(spark && (T * 20 | 0) % 2 ? '#ffffff' : '#ff2fa8'); g.fillText('SHOP', 640, 392); g.restore();
    // catwalk
    ledge('#8b8b9a', 480, 800, 482, 14); g.strokeStyle = col('#6c6c7a'); g.lineWidth = 3; g.beginPath(); for (let x = 490; x <= 790; x += 30) { g.moveTo(x, 482); g.lineTo(x, 455); } g.moveTo(480, 455); g.lineTo(800, 455); g.stroke();
    if (spark) { g.strokeStyle = '#ffe14d'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); let x = rnd(490, 790), y = 482; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += rnd(-20, 20); y -= rnd(8, 16); g.lineTo(x, y); } g.stroke(); } }
    // roof
    R('#7c7c88', 90, 620, 1100, 100); R('#a4a4b0', 80, 610, 1120, 14);
    const r = srand(3); for (let i = 0; i < 90; i++) R('#6a6a76', 100 + r() * 1080, 630 + r() * 80, 4, 3);
    for (const v of [300, 980]) { R('#9aa0aa', v - 34, 590, 68, 30); R('#5a606a', v - 28, 594, 56, 6); R('#5a606a', v - 28, 604, 56, 6); }
  },
  init(st) { st.vents = [{ x: 300, t: 2 }, { x: 980, t: 4.5 }]; st.sparkT = 7; st.sparkOn = 0; },
  tick(st, dt) {
    for (const v of st.vents) {
      if (!G.ending) v.t -= dt;
      if (v.t < 1.2 && v.t > 0 && Math.random() < .3) addP({ x: v.x + rnd(-20, 20), y: 590, vx: 0, vy: -80, size: 8, life: .5, max: .5, col: 'rgba(255,255,255,.6)', type: 'puff' });
      if (v.t <= 0) {
        if (v.t > -1.1) { for (let i = 0; i < 3; i++) addP({ x: v.x + rnd(-24, 24), y: 590, vx: rnd(-40, 40), vy: rnd(-700, -500), size: rnd(10, 18), life: .6, max: .6, col: 'rgba(255,255,255,.7)', type: 'puff' }); if (v.t + dt > 0) sfx('whoosh');
          for (const f of live()) if (near(f, v.x, 42) && f.y > 560 && !(f.hzCd['v' + v.x] > 0)) { f.hzCd['v' + v.x] = 1; f.vy = -1150; f.onGround = false; hurt(f, 6, sign(f.x - v.x) || 1, 80, -1150, 'stun', .4); word(f.x, f.y - 150, 'STEAM!', '#ffffff', 34); } }
        else v.t = rnd(5, 7);
      }
    }
    if (!G.ending) st.sparkT -= dt;
    if (st.sparkT <= 0 && !st.sparkOn) { st.sparkOn = 2.2; st.warned = 0; }
    if (st.sparkOn > 0) {
      st.sparkOn -= dt;
      if (st.sparkOn > 1.6) { if (!st.warned) { st.warned = 1; banner('SIGN SPARKING!', '#ffe14d', 1.2); } }
      else { if (Math.random() < .2) sfx('zap'); for (const f of live()) if (f.onGround && f.surf && f.surf.x1 === 480 && !(f.hzCd.sign > 0)) { f.hzCd.sign = .6; hurt(f, 6, sign(f.x - 640) || 1, 120, -380, 'stun', .5); burst(f.x, f.y - 60, 10, ['#ffe14d', '#ffffff'], 300, 3); } }
      if (st.sparkOn <= 0) { st.sparkOn = 0; st.sparkT = rnd(7, 10); }
    }
  }
},
/* 3 ---------------------------------------------------------------- FOREST */
{
  title: 'The Forest', hint: 'Trees fall down! Jump onto a vine to swing.',
  walls: 1, floors: [{ x1: 0, x2: 1280, y: 620 }], plats: [{ x1: 120, x2: 320, y: 480 }, { x1: 960, x2: 1160, y: 480 }],
  trees: [330, 640, 950],
  bg(st) {
    sky('#a8dcff', '#d8f3c8', '#e9f7d9');
    for (let i = 0; i < 9; i++) { const x = i * 160 + 40; R('#7aa86a', x - 8, 280, 16, 340); C('#8fc77f', x, 280, 70); C('#7fbf6f', x + 40, 310, 55); }
    // big edge trees with branches
    for (const [x, d] of [[50, 1], [1230, -1]]) { R('#6b4f2f', x - 40, 0, 80, 620); PG('#6b4f2f', [x, 480, x + d * 290, 482, x + d * 290, 494, x, 500]); C('#3fae5a', x + d * 230, 470, 40); }
    ledge('#7a5a35', 120, 320, 480, 12); ledge('#7a5a35', 960, 1160, 480, 12);
    for (const x of this.trees) { if (st.fall && st.fall.x === x) continue; this.tree(x, 0, 0); }
    // vines
    for (const v of (st.vines || [{ x: 500, y1: 0, len: 380, a: 0 }, { x: 780, y1: 0, len: 380, a: 0 }])) { const ex = v.x + Math.sin(v.a) * v.len, ey = v.y1 + Math.cos(v.a) * v.len; g.strokeStyle = col('#2e7d32'); g.lineWidth = 7; g.beginPath(); g.moveTo(v.x, v.y1); g.quadraticCurveTo((v.x + ex) / 2 + 10, (v.y1 + ey) / 2, ex, ey); g.stroke(); for (let k = .2; k < 1; k += .2) E('#43a047', lerp(v.x, ex, k) + 8, lerp(v.y1, ey, k), 9, 5, .5); }
    R('#7a5232', 0, 628, W, 92); R('#5b8c3a', 0, 612, W, 18);
    for (let x = 0; x < W; x += 26) PG('#6fae45', [x, 614, x + 8, 600, x + 14, 614]);
  },
  tree(x, ang, d) {
    g.save(); g.translate(x, 616); g.rotate(ang * d);
    R('#6b4f2f', -16, -300, 32, 300); C('#2f8f46', 0, -320, 70); C('#3fae5a', -40, -280, 50); C('#3fae5a', 40, -290, 52); C('#56c26e', 10, -350, 40);
    g.restore();
  },
  init(st) { st.vines = [{ x: 500, y1: 0, len: 380, a: 0 }, { x: 780, y1: 0, len: 380, a: 0 }]; st.treeT = 5; },
  tick(st, dt) {
    for (const v of st.vines) if (!G.fighters.some(f => f.vine && f.vine.v === v)) v.a *= Math.pow(.2, dt);
    if (!G.ending) st.treeT -= dt;
    if (st.treeT <= 0 && !st.fall) { const x = pick(this.trees), p = G.player; st.fall = { x, d: p && p.x > x ? 1 : -1, warn: 1.7, ang: 0, lie: 0 }; banner('TIMBER!', '#ff8a1f', 1.3); sfx('warn'); }
    const fl = st.fall; if (!fl) return;
    if (fl.warn > 0) { fl.warn -= dt; return; }
    if (fl.ang < 1.5708) { fl.v = (fl.v || .5) + dt * 7; fl.ang = Math.min(1.5708, fl.ang + fl.v * dt);
      if (fl.ang >= 1.5708) { G.shake = 14; sfx('boom'); dust(fl.x + fl.d * 150, 620, 20); const a = Math.min(fl.x, fl.x + fl.d * 360), b = Math.max(fl.x, fl.x + fl.d * 360);
        for (const f of live()) if (f.x > a && f.x < b && f.y > 560 && f.y < 640) { hurt(f, 18, fl.d, 220, -300, 'down', .5); word(f.x, f.y - 140, 'SQUASH!', '#ff8a1f', 38); } } return; }
    fl.lie += dt; if (fl.lie > 1.4) { st.fall = null; st.treeT = rnd(7, 10); }
  },
  front(st) {
    const fl = st.fall; if (!fl) return;
    if (fl.warn > 0) { g.fillStyle = 'rgba(255,40,40,.28)'; const a = fl.d > 0 ? fl.x : fl.x - 360; g.fillRect(a, 600, 360, 24); this.tree(fl.x + Math.sin(T * 40) * 3, 0, fl.d); return; }
    g.globalAlpha = fl.lie > 1 ? 1 - (fl.lie - 1) / .4 : 1; this.tree(fl.x, fl.ang, fl.d); g.globalAlpha = 1;
  }
},
/* 4 ---------------------------------------------------------------- CASTLE */
{
  title: 'The Castle', hint: 'Time your run past the axe. Duck the cannonballs!',
  walls: 1, floors: [{ x1: 0, x2: 1280, y: 620 }], plats: [{ x1: 70, x2: 260, y: 480 }, { x1: 1020, x2: 1210, y: 480 }],
  bg(st) {
    R('#6d6f7c', 0, 0, W, H);
    for (let y = 0; y < 620; y += 40) for (let x = (y / 40 % 2) * 40 - 40; x < W; x += 80) { g.strokeStyle = col('#5a5c68'); g.lineWidth = 3; g.strokeRect(x, y, 80, 40); }
    for (const x of [380, 900]) { R('#3a3c48', x - 60, 120, 120, 200); C('#3a3c48', x, 120, 60); g.fillStyle = grad(60, 320, ['#5cc3ff', '#bde9ff']); g.fillRect(x - 48, 130, 96, 186); g.beginPath(); g.arc(x, 130, 48, Math.PI, 0); g.fill(); R('#3a3c48', x - 3, 70, 6, 250); R('#3a3c48', x - 48, 220, 96, 6); }
    for (const x of [200, 640, 1080]) { R('#c0392b', x - 40, 60, 80, 150); PG('#c0392b', [x - 40, 210, x, 240, x + 40, 210]); C('#ffd23f', x, 130, 22); C('#c0392b', x, 130, 12); }
    for (const x of [100, 520, 760, 1180]) { R('#4a3a2a', x - 5, 300, 10, 40); flame(x, 300); }
    ledge('#8a8c99', 70, 260, 480); ledge('#8a8c99', 1020, 1210, 480);
    for (const x of [70, 1210]) R('#5a5c68', x - 10, 496, 20, 124);
    R('#4d4f5a', 0, 620, W, 100); for (let x = 0; x < W; x += 64) R('#43454f', x, 620, 3, 100);
    // cannons
    for (const [x, d] of [[0, 1], [W, -1]]) { g.save(); g.translate(x, 515); g.scale(d, 1); R('#1b1b1f', 0, -16, 56, 32); C('#1b1b1f', 56, 0, 18); R('#5a3a1a', -4, 10, 40, 20); g.restore(); }
    // the axe pendulum
    const a = st.axeA || 0, px = 640 + Math.sin(a) * 470, py = 60 + Math.cos(a) * 470;
    g.strokeStyle = col('#3a3c48'); g.lineWidth = 7; g.beginPath(); g.moveTo(640, 60); g.lineTo(px, py); g.stroke(); C('#3a3c48', 640, 60, 12);
    g.save(); g.translate(px, py); g.rotate(-a); PG('#c9d1d9', [-62, -10, 62, -10, 52, 30, 0, 48, -52, 30]); PG('#8a949f', [-62, -10, 62, -10, 58, 0, -58, 0]); g.restore();
  },
  init(st) { st.axeA = 0; st.canT = 3.5; st.side = 1; },
  tick(st, dt) {
    const w = 2 * Math.PI / 3.4; st.ph = (st.ph || 0) + dt; st.axeA = .95 * Math.sin(st.ph * w); const av = .95 * w * Math.cos(st.ph * w);
    const bx = 640 + Math.sin(st.axeA) * 470, by = 60 + Math.cos(st.axeA) * 470 + 10;
    for (const f of live()) { const b = hb(f); const cx = clamp(bx, b.x, b.x + b.w), cy = clamp(by, b.y, b.y + b.h); if ((cx - bx) ** 2 + (cy - by) ** 2 < 50 * 50 && !(f.hzCd.axe > 0)) { f.hzCd.axe = 1; hurt(f, 16, sign(av) || 1, 520, -380, 'launch', .5); word(f.x, f.y - 150, 'CHOP!', '#c9d1d9', 38); } }
    if (!G.ending) st.canT -= dt;
    if (st.canT < .8 && !st.canWarn) { st.canWarn = 1; sfx('warn'); }
    if (st.canT <= 0) { const d = st.side; G.projs.push({ kind: 'cannon', x: d > 0 ? 70 : W - 70, y: 512, vx: d * 720, vy: 0, r: 14, team: null, life: 3 }); sfx('boom'); burst(d > 0 ? 80 : W - 80, 512, 10, ['#ffffff', '#cccccc'], 200, 8, .5, 0); G.shake = 5; st.side = -d; st.canT = rnd(3.6, 5); st.canWarn = 0; }
  },
  front(st) { if (st.canT < .8 && (T * 8 | 0) % 2) { const x = st.side > 0 ? 80 : W - 80; C('#ff8a1f', x, 515, 16); } }
},
/* 5 ---------------------------------------------------------------- THE MOON */
{
  title: 'The Moon', hint: 'Super-high jumps! Run from the meteor shadows.',
  grav: .42, floors: [{ x1: 60, x2: 1220, y: 620 }], plats: [{ x1: 280, x2: 420, y: 500 }, { x1: 860, x2: 1000, y: 500 }, { x1: 560, x2: 720, y: 400 }],
  bg(st) {
    sky('#07071a', '#1a1440', '#3a2a6e');
    for (const [x, y, r] of STARS) C('#ffffff', x, y, r * (.6 + .4 * Math.sin(T * 2 + x)));
    C('#2f7bff', 220, 150, 64); E('#2ecc71', 200, 130, 26, 18, .4); E('#2ecc71', 250, 175, 18, 12, -.3); E('#ffffff', 230, 105, 30, 6);
    R('#9a9aae', 60, 628, 1160, 92); E('#b8b8c8', 640, 640, 640, 40);
    R('#b8b8c8', 60, 616, 1160, 14);
    for (const [x, r] of [[200, 30], [470, 20], [770, 34], [1080, 24]]) { E('#8a8aa0', x, 650, r, r * .3); E('#a2a2b6', x, 648, r * .8, r * .2); }
    for (const p of this.plats) { PG('#8a8aa0', [p.x1, p.y, p.x2, p.y, p.x2 - 10, p.y + 40, p.x1 + 10, p.y + 40]); R('#b8b8c8', p.x1, p.y, p.x2 - p.x1, 8); }
    // flag
    R('#dddddd', 1150, 480, 4, 136); R('#ff2fa8', 1154, 482, 50, 30); g.font = '16px Bungee'; g.fillStyle = col('#ffffff'); g.textAlign = 'left'; g.fillText('G', 1170, 504);
  },
  init(st) { st.metT = 3; },
  tick(st, dt) {
    if (G.ending) return;
    st.metT -= dt;
    if (st.metT <= 0) {
      st.metT = rnd(2.4, 3.6); const p = G.player; const tx = clamp(Math.random() < .55 && p ? p.x + rnd(-80, 80) : rnd(120, 1160), 100, 1180);
      const d = pick([-1, 1]), time = 1.5; G.projs.push({ kind: 'meteor', x: tx - d * 380, y: -120, vx: d * 380 / time, vy: (GROUND + 120) / time, ty: GROUND, r: 22, team: null, life: 4 }); sfx('whoosh');
    }
  }
},
/* 6 ---------------------------------------------------------------- SPACE ROCKET */
{
  title: 'The Space Rocket', hint: 'Hold on when the airlock opens! Gravity switches off.',
  walls: 1, ceil: 60, floors: [{ x1: 0, x2: 1280, y: 620 }], plats: [{ x1: 220, x2: 470, y: 482 }, { x1: 790, x2: 1040, y: 482 }],
  bg(st) {
    R('#2b3648', 0, 0, W, H);
    for (let x = 0; x < W; x += 160) { R('#3a4a5e', x + 6, 70, 148, 540); for (const yy of [80, 590]) for (const xx of [x + 16, x + 144]) C('#6a7a8e', xx, yy, 4); }
    for (const x of [260, 640, 1000]) { C('#7d8a9a', x, 220, 66); C('#05051a', x, 220, 54); g.save(); g.beginPath(); g.arc(x, 220, 54, 0, 7); g.clip(); for (const [sx, sy, r] of STARS) { const y = (sy * 2 + T * (st.liftT > 0 ? 40 : 300)) % 440; C('#ffffff', x - 60 + sx % 120, 160 + y % 120, r); } g.restore(); }
    R('#7d8a9a', 0, 360, W, 10); R('#7d8a9a', 0, 382, W, 6);
    for (let x = 30; x < W; x += 120) { R('#ffd23f', x, 40, 60, 14); R('#1b1b1f', x + 15, 40, 15, 14); R('#1b1b1f', x + 45, 40, 15, 14); }
    R('#1e2633', 0, 0, W, 60);
    ledge('#8a98aa', 220, 470, 482); ledge('#8a98aa', 790, 1040, 482);
    R('#556677', 0, 620, W, 100); for (let x = 0; x < W; x += 50) R('#4a5a6a', x, 620, 4, 100);
    // airlock
    const open = st.alOpen || 0;
    R('#05051a', 1220, 330, 60, 290); for (const [sx, sy] of STARS.slice(0, 20)) C('#ffffff', 1222 + sx % 56, 330 + sy % 280, 1.5);
    const dy = open * 290;
    g.save(); g.beginPath(); g.rect(1214, 330, 66, 290); g.clip();
    R('#8a98aa', 1214, 330 - dy, 66, 290); for (let y = 340; y < 620; y += 40) { R('#ffd23f', 1214, y - dy, 66, 20); R('#1b1b1f', 1214, y + 20 - dy, 66, 20); }
    g.restore();
    const warn = st.alWarn > 0 || open > 0; C(warn && (T * 6 | 0) % 2 ? '#ff3b3b' : '#552222', 1246, 310, 12);
    g.font = '18px Bungee'; g.textAlign = 'center'; g.fillStyle = col('#ffd23f'); g.fillText('AIRLOCK', 1180, 300);
  },
  init(st) { st.liftT = 3.5; st.zgT = 10; st.alT = 15; st.alOpen = 0; st.alWarn = 0; banner('3... 2... 1... LIFT OFF!', '#ff8a1f', 2.2); },
  tick(st, dt) {
    if (st.liftT > 0) { st.liftT -= dt; G.shake = Math.max(G.shake, 4); for (const f of live()) f.drift += Math.sin(T * 13 + f.id * 5) * 90; }
    if (!G.ending) { st.zgT -= dt; st.alT -= dt; }
    if (st.zgT <= 0 && !st.zgOn) { st.zgOn = 4.5; G.zeroG = true; banner('GRAVITY OFF!', '#22e4ff', 1.4); G.banner.sub = 'Everyone floats!'; sfx('shield'); }
    if (st.zgOn) { st.zgOn -= dt; if (st.zgOn <= 0) { st.zgOn = 0; G.zeroG = false; st.zgT = rnd(12, 15); banner('GRAVITY BACK ON!', '#ffffff', 1); } }
    if (st.alT <= 0 && !st.alWarn && !st.alOn) { st.alWarn = 2; banner('AIRLOCK OPENING!', '#ff3b3b', 1.6); G.banner.sub = 'Run left and hold on!'; }
    if (st.alWarn > 0) { st.alWarn -= dt; if ((st.alWarn * 4 | 0) !== ((st.alWarn + dt) * 4 | 0)) sfx('warn'); if (st.alWarn <= 0) { st.alOn = 3.4; sfx('whoosh'); } }
    if (st.alOn) {
      st.alOn -= dt; st.alOpen = Math.min(1, st.alOpen + dt * 3); G.airlockOpen = st.alOpen > .6;
      for (const f of live()) { const k = f.x / W; f.drift += (240 + 420 * k * k * k) * (f.boss || f.scale > 1.2 ? .6 : 1); if (f.x > 1262) { if (f.team === 'hero') word(640, 300, 'SUCKED OUT!', '#ff6b6b', 50); fellOut(f); } }
      if (Math.random() < .7) addP({ x: rnd(0, 1100), y: rnd(100, 620), vx: 900, vy: 0, size: rnd(10, 30), life: .5, max: .5, col: 'rgba(255,255,255,.45)', type: 'drop' });
      if (st.alOn <= 0) { st.alOn = 0; st.alT = rnd(12, 15); }
    } else { st.alOpen = Math.max(0, st.alOpen - dt * 2); if (st.alOpen < .6) G.airlockOpen = false; }
  }
},
/* 7 ---------------------------------------------------------------- SWAMP */
{
  title: 'The Swamp', hint: "Don't fall in. Crocodiles! Logs sink if you stand still.",
  walls: 1, water: 660, floors: [{ x1: 470, x2: 810, y: 620, mud: 1 }], plats: [],
  bg(st) {
    sky('#7fae8f', '#c6dcae', '#dfe9c4');
    for (const [x, s] of [[120, 1], [420, .8], [880, 1.1], [1150, .9]]) { g.strokeStyle = col('#4a5a3a'); g.lineWidth = 14 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 640); g.lineTo(x + 10, 640 - 320 * s); g.moveTo(x + 6, 640 - 200 * s); g.lineTo(x + 70 * s, 640 - 280 * s); g.moveTo(x + 8, 640 - 250 * s); g.lineTo(x - 60 * s, 640 - 330 * s); g.stroke(); }
    for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(255,255,255,${.12 + i * .05})`; g.fillRect(0, 420 + i * 60 + Math.sin(T + i) * 10, W, 40); }
    // water
    R('#3f6b4a', 0, 636, W, 84); g.strokeStyle = col('#6a9a72'); g.lineWidth = 2; for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 646 + Math.sin(T * 2 + x) * 3); g.lineTo(x + 20, 646 + Math.sin(T * 2 + x + 1) * 3); g.stroke(); }
    for (const x of [60, 420, 850, 1230]) { E('#4caf50', x, 640, 24, 7); C('#ff9fd8', x + 6, 636, 5); }
    // mud island
    E('#5a4a2a', 640, 640, 190, 34); R('#6b5a3a', 470, 618, 340, 22); for (let i = 0; i < 5; i++) { const x = 500 + i * 70, b = (T * 1.5 + i * .37) % 1; E('#8a7550', x, 622 - b * 4, 6 * b + 2, 3 * b + 1); }
    for (const l of (st.logs || [])) this.log(l);
    if (!st.logs) { this.log({ x1: 70, x2: 390, y: 620 }); this.log({ x1: 890, x2: 1210, y: 620 }); }
    for (const c of (st.crocs || [])) { const k = Math.sin(Math.min(1, c.t / .6) * Math.PI); g.save(); g.translate(c.x, 660 - k * 70); PG('#3a7d44', [-50, 30, -10, -40, 30, -30, 60, 30]); PG('#2e6b36', [-40, 30, 0, 10, 50, 30]); C('#ffd23f', 0, -24, 6); C('#000000', 2, -24, 3); for (let i = 0; i < 5; i++) PG('#ffffff', [-6 + i * 10, -8, -1 + i * 10, 2, 4 + i * 10, -8]); g.restore(); }
  },
  log(l) { const y = l.y; R('#5a3a1a', l.x1, y, l.x2 - l.x1, 24); R('#7a5232', l.x1, y, l.x2 - l.x1, 10); E('#c9955a', l.x1 + 4, y + 12, 8, 12); E('#c9955a', l.x2 - 4, y + 12, 8, 12); if (l.meter > 1.3 && l.state === 'up') for (let i = 0; i < 2; i++) if (Math.random() < .3) addP({ x: rnd(l.x1, l.x2), y: y + 20, vx: 0, vy: -40, size: 4, life: .4, max: .4, col: 'rgba(200,255,220,.7)', type: 'puff' }); },
  init(st) { st.logs = [{ x1: 70, x2: 390, y: 620, base: 620, meter: 0, state: 'up', t: 0 }, { x1: 890, x2: 1210, y: 620, base: 620, meter: 0, state: 'up', t: 0 }]; G.floors.push(...st.logs); st.crocs = []; },
  tick(st, dt) {
    for (const f of G.fighters) if (f.onGround && f.surf && f.surf.mud) f.mud = true;
    for (const l of st.logs) {
      const on = G.fighters.some(f => !f.dead && f.onGround && f.surf === l);
      if (l.state === 'up') { l.meter = on ? l.meter + dt : Math.max(0, l.meter - dt * .6); if (l.meter > 2.4) { l.state = 'sink'; sfx('splash'); } }
      else if (l.state === 'sink') { l.y += 140 * dt; if (l.y > 700) { l.state = 'under'; l.t = 2; } }
      else if (l.state === 'under') { l.t -= dt; if (l.t <= 0) l.state = 'rise'; }
      else { l.y -= 160 * dt; if (l.y <= l.base) { l.y = l.base; l.state = 'up'; l.meter = 0; } }
    }
    for (const c of st.crocs) c.t += dt; st.crocs = st.crocs.filter(c => c.t < .7);
  },
  splash(f, st) {
    sfx('splash'); burst(f.x, 650, 16, ['#6a9a72', '#bfe6c8', '#ffffff'], 380, 5, .6);
    st.crocs.push({ x: f.x, t: 0 });
    const tgt = [235, 640, 1045].sort((a, b) => Math.abs(a - f.x) - Math.abs(b - f.x))[0];
    f.invuln = 0; hurt(f, 15, sign(tgt - f.x) || 1, 0, 0, 'stun', .4);
    if (!f.dead) { word(f.x, 520, 'CROC BITE!', '#2ecc71', 40); f.y = 650; f.vy = -1250; f.vx = clamp((tgt - f.x) * 1.7, -520, 520); f.stun = .5; f.onGround = false; }
    else { f.alpha = 0; }
  },
  avoid(x, f) { return x > 380 && x < 480 || x > 800 && x < 900; }
},
/* 8 ---------------------------------------------------------------- DESERT */
{
  title: 'The Desert', hint: 'Cactuses hurt. Quicksand pulls you down. Sandstorms!',
  walls: 1, floors: [{ x1: 0, x2: 1280, y: 620 }], plats: [{ x1: 520, x2: 640, y: 500 }, { x1: 660, x2: 780, y: 470 }],
  sand: [{ x1: 290, x2: 430 }, { x1: 850, x2: 990 }], cacti: [150, 1130],
  bg(st) {
    sky('#ffb84d', '#ffd98a', '#ffeec2'); C('#fff3c4', 1050, 150, 70);
    PG('#e8b25e', [0, 520, 200, 440, 420, 500, 700, 420, 980, 500, 1280, 430, 1280, 620, 0, 620]);
    PG('#d39a4a', [820, 470, 880, 390, 940, 470]); PG('#c48a3a', [880, 390, 940, 470, 900, 470]);
    PG('#dca04f', [0, 580, 300, 520, 640, 570, 1000, 520, 1280, 570, 1280, 620, 0, 620]);
    for (const p of this.plats) { R('#b5763b', p.x1, p.y, p.x2 - p.x1, 620 - p.y); R('#c98a4b', p.x1, p.y, p.x2 - p.x1, 10); for (let y = p.y + 30; y < 620; y += 30) R('#a8682f', p.x1, y, p.x2 - p.x1, 3); }
    R('#f0c070', 0, 620, W, 100); R('#e6b25e', 0, 612, W, 12);
    for (let x = 20; x < W; x += 60) { g.strokeStyle = col('#d8a450'); g.lineWidth = 2; g.beginPath(); g.moveTo(x, 660); g.quadraticCurveTo(x + 15, 652, x + 30, 660); g.stroke(); }
    for (const s of this.sand) { E('#b98440', (s.x1 + s.x2) / 2, 626, (s.x2 - s.x1) / 2, 14); g.strokeStyle = col('#9a6a2a'); g.lineWidth = 2; for (let i = 1; i < 4; i++) { g.beginPath(); g.ellipse((s.x1 + s.x2) / 2, 626, (s.x2 - s.x1) / 2 * i / 4, 3.5 * i, 0, T * i, T * i + 4); g.stroke(); } }
    for (const x of this.cacti) { R('#2e8a3e', x - 14, 500, 28, 120); C('#2e8a3e', x, 500, 14); R('#2e8a3e', x - 44, 540, 30, 14); R('#2e8a3e', x - 44, 510, 14, 40); C('#2e8a3e', x - 37, 510, 7); R('#2e8a3e', x + 14, 560, 30, 14); R('#2e8a3e', x + 30, 530, 14, 40); C('#2e8a3e', x + 37, 530, 7); g.strokeStyle = col('#e8f5c8'); g.lineWidth = 1.5; for (let y = 510; y < 610; y += 14) { g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x - 20, y - 3); g.moveTo(x + 14, y + 6); g.lineTo(x + 20, y + 3); g.stroke(); } }
  },
  init(st) { st.stormT = 8; },
  tick(st, dt) {
    for (const f of G.fighters) {
      const inSand = !f.dead && f.onGround && !f.onPlat && this.sand.some(s => f.x > s.x1 && f.x < s.x2);
      if (inSand) { f.quick += dt; f.sink = Math.min(30, f.quick * 18); if (f.quick > 1.4) { f.qT = (f.qT || 0) - dt; if (f.qT <= 0) { f.qT = .8; if (hurt(f, 4, 0, 0, 0, 'stun', .05) && f.team === 'hero') word(f.x, f.y - 140, 'SINKING!', '#ffd23f', 30); } } }
      else { f.quick = 0; f.sink = Math.max(0, f.sink - dt * 80); }
      for (const x of this.cacti) if (!f.dead && Math.abs(f.x - x) < 30 + 16 * f.scale && f.y > 500 && !(f.hzCd.cac > 0)) { f.hzCd.cac = .9; hurt(f, 8, sign(f.x - x) || 1, 420, -300, 'stun', .4); word(f.x, f.y - 140, 'OUCH!', '#2ecc71', 36); }
    }
    if (!G.ending) st.stormT -= dt;
    if (st.stormT <= 0 && !st.storm) { st.storm = 4.5; st.dir = pick([-1, 1]); banner('SANDSTORM!', '#ffb84d', 1.4); G.banner.sub = st.dir > 0 ? 'blowing right →' : '← blowing left'; sfx('whoosh'); }
    if (st.storm) { st.storm -= dt; for (const f of live()) f.drift += st.dir * 165 * (f.scale > 1.2 ? .6 : 1); for (let i = 0; i < 3; i++) addP({ x: st.dir > 0 ? rnd(-50, 200) : rnd(1080, 1330), y: rnd(100, 660), vx: st.dir * rnd(700, 1000), vy: rnd(-30, 30), size: rnd(2, 4), life: 1.4, max: 1.4, col: '#e0b060', type: 'dot' }); if (st.storm <= 0) { st.storm = 0; st.stormT = rnd(10, 13); } }
  },
  front(st) { if (st.storm) { g.fillStyle = `rgba(230,180,100,${.28 * Math.min(1, st.storm)})`; g.fillRect(0, 0, W, H); } },
  avoid(x, f) { return this.cacti.some(c => Math.abs(x - c) < 40); }
},
/* 9 ---------------------------------------------------------------- EGYPT */
{
  title: 'Egypt', hint: 'Spikes! A rolling boulder! And the mummies wake up...',
  walls: 1, floors: [{ x1: 0, x2: 1280, y: 620 }], plats: [{ x1: 170, x2: 350, y: 480 }, { x1: 930, x2: 1110, y: 480 }],
  spikes: [{ x1: 420, x2: 560, off: 0 }, { x1: 720, x2: 860, off: 2.4 }],
  bg(st) {
    R('#c9a15a', 0, 0, W, H);
    for (let y = 0; y < 620; y += 50) for (let x = (y / 50 % 2) * 60 - 60; x < W; x += 120) { g.strokeStyle = col('#a8823e'); g.lineWidth = 3; g.strokeRect(x, y, 120, 50); }
    const r = srand(5);
    for (let i = 0; i < 26; i++) { const x = 140 + r() * 1000, y = 80 + r() * 300, k = r() * 4 | 0, c = ['#7a5a2a', '#2f7bff', '#d62828', '#2e8a3e'][r() * 4 | 0];
      if (k === 0) { E(c, x, y, 16, 8); C('#c9a15a', x, y, 5); C(c, x, y, 3); R(c, x - 4, y + 8, 3, 12); }
      else if (k === 1) { C(c, x, y, 9); PG(c, [x + 6, y, x + 22, y + 4, x + 6, y + 6]); R(c, x - 3, y + 8, 6, 18); }
      else if (k === 2) { R(c, x, y, 6, 30); R(c, x - 8, y, 22, 6); }
      else { PG(c, [x, y + 20, x + 12, y, x + 24, y + 20]); } }
    for (const x of [300, 980]) { R('#4a3a2a', x - 5, 300, 10, 40); flame(x, 300); }
    // sarcophagi
    for (const [x, i] of [[90, 0], [1190, 1]]) { const o = (st.lids || [0, 0])[i]; R('#3a2a1a', x - 42, 400, 84, 220); g.save(); g.translate(x + (i ? 42 : -42), 400); g.rotate((i ? 1 : -1) * o * 1.3); g.translate(i ? -42 : 42, 0); R('#d4a72c', -42, 0, 84, 220); R('#2f7bff', -42, 0, 84, 70); for (let y = 10; y < 70; y += 14) R('#ffd23f', -42, y, 84, 6); E('#e8c070', 0, 46, 22, 26); C('#000000', -8, 42, 3); C('#000000', 8, 42, 3); for (let y = 90; y < 210; y += 22) R('#b8861c', -36, y, 72, 8); g.restore(); }
    ledge('#b5874a', 170, 350, 480); ledge('#b5874a', 930, 1110, 480);
    R('#a8823e', 0, 620, W, 100); for (let x = 0; x < W; x += 80) R('#8e6c30', x, 620, 4, 100);
    for (const s of this.spikes) { const ph = ((st.sp || 0) + s.off) % 4.8; const warn = ph > 2.8 && ph < 3.8, up = ph >= 3.8; R(warn ? '#ff7a3a' : '#8e6c30', s.x1, 616, s.x2 - s.x1, 8); const h = up ? 44 : warn ? 8 : 0; if (h) for (let x = s.x1 + 6; x < s.x2; x += 18) PG('#c9d1d9', [x, 620, x + 7, 620 - h, x + 14, 620]); }
  },
  init(st) { st.sp = 0; st.ballT = 9; st.lids = [0, 0]; st.woke = 0; },
  tick(st, dt) {
    st.sp += dt;
    for (const s of this.spikes) { const ph = (st.sp + s.off) % 4.8; if (ph >= 3.8) for (const f of live()) if (f.onGround && !f.onPlat && f.x > s.x1 - 8 && f.x < s.x2 + 8 && !(f.hzCd.sp > 0)) { f.hzCd.sp = 1; hurt(f, 12, sign(f.x - (s.x1 + s.x2) / 2) || 1, 160, -720, 'launch', .5); word(f.x, f.y - 140, 'SPIKES!', '#c9d1d9', 36); } }
    for (let i = 0; i < 2; i++) if (st.woke > i && st.lids[i] < 1) st.lids[i] = Math.min(1, st.lids[i] + dt * 1.5);
    if (!G.ending && !this.boss) {
      const total = st.total || 1, left = G.spawnQ.length + G.fighters.filter(f => f.team === 'army' && !f.dead).length;
      if (st.woke < 2 && left <= total * (st.woke ? .35 : .7)) { const i = st.woke++; const m = mkMummy(); m.x = i ? 1150 : 130; m.y = GROUND; m.dir = i ? -1 : 1; G.fighters.push(m); banner('THE MUMMY WAKES UP!', '#f1e3c0', 1.6); sfx('roar'); }
      st.ballT -= dt;
      if (st.ballT <= 0 && !st.ballWarn) { st.ballWarn = 1.6; st.ballD = pick([-1, 1]); banner('BOULDER! JUMP!', '#c9a15a', 1.4); }
      if (st.ballWarn > 0) { st.ballWarn -= dt; if (st.ballWarn <= 0) { const d = st.ballD; G.projs.push({ kind: 'ball', x: d > 0 ? -70 : W + 70, y: GROUND - 55, vx: d * 560, vy: 0, r: 55, team: null, life: 6 }); sfx('boom'); st.ballT = rnd(10, 13); } }
    }
  },
  front(st) { if (st.ballWarn > 0) warnArrow(st.ballD > 0 ? 40 : W - 40, GROUND - 60, st.ballD); },
  avoid(x, f) { const ph = s => ((G.st.sp || 0) + s.off) % 4.8; return this.spikes.some(s => x > s.x1 && x < s.x2 && ph(s) > 2.6); }
},
/* 10 --------------------------------------------------------------- ANTARCTICA */
{
  title: 'Antarctica', hint: 'Slippery ice! Cracks, penguins and snowballs.',
  walls: 1, ice: 1, water: 660, floors: [{ x1: 0, x2: 1280, y: 620 }], plats: [{ x1: 230, x2: 370, y: 500 }, { x1: 910, x2: 1050, y: 500 }],
  bg(st) {
    sky('#9fd8ff', '#d6efff', '#f2fbff');
    PG('#dff3ff', [0, 500, 160, 300, 300, 450, 470, 240, 660, 470, 860, 280, 1050, 460, 1200, 330, 1280, 420, 1280, 620, 0, 620]);
    PG('#a9d8f5', [470, 240, 540, 470, 660, 470]); PG('#a9d8f5', [860, 280, 920, 460, 1050, 460]); PG('#ffffff', [470, 240, 430, 300, 500, 290]); PG('#ffffff', [860, 280, 830, 330, 890, 320]);
    // water under the ice and the ice itself
    R('#2b6fa8', 0, 630, W, 90);
    for (const s of G.scene === 'play' && G.level === this ? G.floors : this.floors) { R('#bfe6fa', s.x1, 618, s.x2 - s.x1, 102); R('#e8f7ff', s.x1, 614, s.x2 - s.x1, 10); g.strokeStyle = col('#ffffff'); g.lineWidth = 3; for (let x = s.x1 + 40; x < s.x2 - 40; x += 160) { g.beginPath(); g.moveTo(x, 640); g.lineTo(x + 40, 630); g.stroke(); } }
    const h = st.hole; if (h && h.state === 'crack') { g.strokeStyle = '#1b3a5a'; g.lineWidth = 2.5; const k = Math.min(1, 1 - h.t / 2); const r = srand(h.x1 | 0); for (let i = 0; i < 6; i++) { let x = h.x1 + r() * (h.x2 - h.x1), y = 618; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4 * k; j++) { x += (r() - .5) * 40; y += r() * 14; g.lineTo(x, y); } g.stroke(); } }
    for (const p of this.plats) { R('#a9d8f5', p.x1, p.y, p.x2 - p.x1, 120); R('#e8f7ff', p.x1, p.y, p.x2 - p.x1, 10); R('#ffffff', p.x1 + 10, p.y + 20, 8, 60); }
  },
  front(st) {
    for (let i = 0; i < 40; i++) { const x = (i * 97 + T * 30 * (1 + i % 3)) % W, y = (i * 53 + T * (40 + i % 5 * 15)) % H; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x, y, 3, 3); }
    if (st.pengWarn > 0) warnArrow(st.pengD > 0 ? 40 : W - 40, GROUND - 30, st.pengD, '#ffffff');
  },
  init(st) { st.crackT = 5; st.pengT = 7; st.snowT = 2; st.hole = null; },
  tick(st, dt) {
    if (!G.ending) { st.crackT -= dt; st.pengT -= dt; st.snowT -= dt; }
    if (st.crackT <= 0 && !st.hole) { const p = G.player, x1 = clamp((Math.random() < .5 && p ? p.x - 85 : rnd(120, 1000)), 80, 1030); st.hole = { x1, x2: x1 + 170, state: 'crack', t: 2 }; sfx('warn'); }
    const h = st.hole;
    if (h) {
      h.t -= dt;
      if (h.state === 'crack' && h.t <= 0) { h.state = 'open'; h.t = 4; sfx('splash'); G.floors = [{ x1: 0, x2: h.x1, y: 620 }, { x1: h.x2, x2: W, y: 620 }]; burst((h.x1 + h.x2) / 2, 620, 20, ['#ffffff', '#bfe6fa'], 380, 6, .6); }
      else if (h.state === 'open' && h.t <= 0) { st.hole = null; G.floors = [{ x1: 0, x2: W, y: 620 }]; st.crackT = rnd(5, 8); }
    }
    if (st.pengT <= 0 && !st.pengWarn) { st.pengWarn = 1.1; st.pengD = pick([-1, 1]); }
    if (st.pengWarn > 0) { st.pengWarn -= dt; if (st.pengWarn <= 0) { const d = st.pengD; G.projs.push({ kind: 'peng', x: d > 0 ? -40 : W + 40, y: GROUND - 18, vx: d * 640, vy: 0, r: 24, team: null, life: 4 }); sfx('whoosh'); st.pengT = rnd(6, 9); } }
    if (st.snowT <= 0) { const d = pick([-1, 1]); G.projs.push({ kind: 'snow', x: d > 0 ? -10 : W + 10, y: rnd(470, 590), vx: d * 640, vy: -80, r: 10, team: null, life: 3 }); st.snowT = rnd(1.2, 2.2); }
  },
  splash(f, st) {
    sfx('splash'); burst(f.x, 650, 16, ['#ffffff', '#bfe6fa', '#2b6fa8'], 380, 5, .6);
    f.invuln = 0; hurt(f, 12, 1, 0, 0, 'stun', .4);
    if (!f.dead) { word(f.x, 520, 'BRRR! FREEZING!', '#bfe6fa', 38); const h = st.hole, tx = h ? (f.x < (h.x1 + h.x2) / 2 ? h.x1 - 70 : h.x2 + 70) : f.x; f.y = 650; f.vy = -1200; f.vx = clamp((tx - f.x) * 2.4, -560, 560); f.stun = .5; f.onGround = false; }
    else f.alpha = 0;
  },
  avoid(x, f) { const h = G.st.hole; return h && h.state === 'open' && x > h.x1 - 10 && x < h.x2 + 10; }
},
/* BOSS -------------------------------------------------------------- JACK'S CAVE */
{
  title: "Jack's Cave", hint: 'Every hit smashes a crystal and frees a colour!', boss: 1,
  walls: 1, floors: [{ x1: 0, x2: 1280, y: 620 }], plats: [{ x1: 110, x2: 290, y: 480 }, { x1: 990, x2: 1170, y: 480 }],
  crystals: [[140, 300, '#ff3b3b'], [330, 170, '#ff8a1f'], [520, 110, '#ffd23f'], [760, 110, '#2ecc71'], [950, 170, '#2f7bff'], [1140, 300, '#5b3fd9'], [640, 260, '#c04bff']],
  bg(st) {
    R('#1c1430', 0, 0, W, H);
    PG('#2e2442', [0, 0, 1280, 0, 1280, 620, 1180, 520, 1220, 300, 1100, 120, 900, 60, 640, 40, 380, 60, 180, 120, 60, 300, 100, 520, 0, 620]);
    PG('#3a2d55', [0, 0, 300, 0, 200, 80, 120, 40, 60, 160, 0, 200]); PG('#3a2d55', [1280, 0, 980, 0, 1080, 80, 1160, 40, 1220, 160, 1280, 200]);
    for (let x = 60; x < W; x += 110) PG('#3a2d55', [x, 0, x + 26, 60 + (x * 7 % 50), x + 52, 0]);
    const cs = st.crystals || this.crystals.map(c => ({ x: c[0], y: c[1], col: c[2], broken: false }));
    for (const c of cs) {
      g.save(); g.translate(c.x, c.y);
      if (c.broken) { g.fillStyle = '#4a3d66'; g.beginPath(); g.moveTo(-18, 20); g.lineTo(-8, 4); g.lineTo(0, 14); g.lineTo(10, 0); g.lineTo(18, 20); g.closePath(); g.fill(); }
      else { g.shadowColor = c.col; g.shadowBlur = 24 + 8 * Math.sin(T * 3 + c.x); g.fillStyle = c.col; g.beginPath(); g.moveTo(0, -46); g.lineTo(22, -6); g.lineTo(12, 22); g.lineTo(-12, 22); g.lineTo(-22, -6); g.closePath(); g.fill(); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(0, -40); g.lineTo(8, -8); g.lineTo(0, 16); g.lineTo(-6, -6); g.closePath(); g.fill(); }
      g.restore();
    }
    ledge('#4a3d66', 110, 290, 480); ledge('#4a3d66', 990, 1170, 480);
    R('#3a3050', 0, 620, W, 100); R('#4a3d66', 0, 612, W, 12);
    for (let x = 0; x < W; x += 90) PG('#2e2442', [x, 720, x + 30, 650, x + 60, 720]);
  },
  init(st) {
    st.crystals = this.crystals.map(c => ({ x: c[0], y: c[1], col: c[2], broken: false })); st.smashed = 0;
    const j = mkFighter({ team: 'army', boss: true, scale: 2.6, slow: 1.6, speed: 150, dmgMul: 2.4, x: 960, y: -400, dir: -1, skin: { body: '#c1121f', limb: '#111114', hand: '#111114', line: '#000000', hat: 'crown', cape: 1 } });
    j.hp = j.maxHp = 650; j.introT = 2.4; j.cool = 1.5; G.jack = j; G.fighters.push(j);
    banner('JACK!', '#ff3b3b', 2.4); G.banner.sub = 'Smash his stolen colours back out of him!';
    setTimeout(() => { if (G.jack === j) { sfx('roar'); G.shake = 18; } }, 700);
  }
}];
LEVELS.forEach((L, i) => { L.name = L.boss ? "JACK'S CAVE" : `${i + 1}. ${L.title.toUpperCase()}`; });

/* ---------- running a level ---------- */
function buildSpawns(li) {
  const n = li + 1, q = [];
  for (let i = 0; i < n; i++) {
    const o = {};
    if (li >= 2 && (i === 1 || Math.random() < .16 + li * .025)) o.big = true;
    if (li >= 1 && Math.random() < .22 + li * .035) o.arm = true;
    if (li >= 3 && Math.random() < .26 + li * .03) o.weap = pick(li >= 5 ? ['sword', 'axe', 'hammer', 'laser'] : ['sword', 'axe', 'hammer']);
    q.push(o);
  }
  return q;
}
function spawnArmy(o) {
  const f = mkArmy(G.li, o), p = G.player;
  let x = 640;
  for (let i = 0; i < 12; i++) { x = safeX(rnd(120, W - 120)); if (!p || Math.abs(x - p.x) > 280) break; }
  if (G.level.avoid) for (let i = 0; i < 8 && G.level.avoid(x, f); i++) x = safeX(rnd(120, W - 120));
  f.x = x; f.y = -80 - Math.random() * 60; f.invuln = 1; f.dir = p && p.x < x ? -1 : 1;
  G.fighters.push(f);
  return f;
}
function startLevel(i) {
  const L = LEVELS[i];
  Object.assign(G, { level: L, li: Math.min(i, 9), levelIndex: i, st: {}, fighters: [], projs: [], parts: [], pickups: [], fx: [], ending: null, banner: null, timeScale: 1, zeroG: false, airlockOpen: false, runCoins: 0, kos: 0, jack: null, hitStop: 0, shake: 0, flash: 0, paused: false });
  G.floors = L.floors.map(o => Object.assign({}, o)); G.plats = L.plats.map(o => Object.assign({}, o));
  SAT = 0; G.satTarget = 0;
  const p = mkFighter({ team: 'hero', skin: playerSkin(), dir: 1 }); p.x = safeX(L.boss ? 300 : 260); p.y = GROUND; p.energy = 50;
  G.player = p; G.fighters.push(p);
  G.spawnQ = L.boss ? [] : buildSpawns(i); G.st.total = G.spawnQ.length;
  G.maxOn = i < 2 ? 2 : i < 5 ? 3 : 4; G.spawnT = 0; G.hint = i === 0 ? 10 : 0;
  banner(L.name, '#ffffff', 2.4); G.banner.sub = L.hint;
  if (L.init) L.init(G.st);
  PC.pend = null; presses.length = 0;
}
function levelTick(dt) {
  const L = G.level, st = G.st;
  st.time = (st.time || 0) + dt;
  if (!G.ending) {
    if (st.time > 1.8 && !L.boss) {
      G.spawnT -= dt; const on = G.fighters.filter(f => f.team === 'army' && !f.dead).length;
      if (G.spawnQ.length && on < G.maxOn && G.spawnT <= 0) { spawnArmy(G.spawnQ.shift()); G.spawnT = 1.1; }
    }
    st.dropT = (st.dropT ?? 5) - dt; if (st.dropT <= 0) { skyDrop(); st.dropT = rnd(9, 14); }
  }
  for (const f of G.fighters) f.mud = false;
  if (L.tick) L.tick(st, dt);
  if (L.water) for (const f of G.fighters) if (f.y > L.water && !f.grabbedBy && f.alpha > 0) { if (f.dead) { f.alpha = 0; burst(f.x, 650, 10, '#ffffff', 300, 4); } else L.splash(f, st); }
}
function drawLevel() { G.level.bg(G.st); }
function drawLevelFront() { if (G.level.front) G.level.front(G.st); }

function checkEnd(dt) {
  const E_ = G.ending;
  if (!E_) {
    if (!G.level.boss && !G.spawnQ.length && !G.fighters.some(f => f.team === 'army' && !f.dead) && (G.st.time || 0) > 2.5) winLevel();
    return;
  }
  E_.t += dt / Math.max(.3, G.timeScale);
  if (E_.type === 'win') {
    if (E_.t > .7) G.timeScale = 1;
    if (E_.t > 1.1 && !E_.col) {
      E_.col = 1; G.satTarget = 1; G.satSpeed = 1; sfx('win'); banner('COLOUR IS BACK!', '#2ecc71', 2.2); G.banner.sub = G.level.title + ' is bright again!';
      for (let i = 0; i < 8; i++) setTimeout(() => burst(rnd(150, 1130), rnd(150, 450), 24, ['#ff3b3b', '#ff8a1f', '#ffd23f', '#2ecc71', '#2f7bff', '#8e44ff', '#ff5fb8'], 420, 6, 1, 300), i * 160);
    }
    if (E_.t > 4 && !E_.done) { E_.done = 1; finishLevel(true); }
  } else if (E_.type === 'lose') {
    if (E_.t > 2.2 && !E_.done) { E_.done = 1; G.timeScale = 1; finishLevel(false); }
  } else if (E_.type === 'boss') {
    const j = G.jack;
    E_.b = (E_.b || 0) - dt;
    if (E_.t < 2.6 && E_.b <= 0) { E_.b = .12; burst(j.x + rnd(-80, 80), j.y - rnd(40, 280), 18, ['#ff3b3b', '#ff8a1f', '#ffd23f', '#2ecc71', '#2f7bff', '#8e44ff'], 460, 7, .9, 200); j.flashT = .06; sfx('hit'); }
    if (E_.t > 1.2 && !E_.col) { E_.col = 1; G.timeScale = 1; while (G.st.smashed < 7) smashCrystal(); G.satTarget = 1; G.satSpeed = .8; for (const f of G.fighters) if (f.team === 'army' && !f.boss && !f.dead) { f.dead = true; f.alpha = 0; burst(f.x, f.y - 60, 14, '#ffffff', 300); } }
    if (E_.t > 2.6) j.alpha = Math.max(0, j.alpha - dt * 1.5);
    if (E_.t > 2.6 && !E_.crown) { E_.crown = 1; sfx('boom'); G.shake = 12; word(j.x, j.y - 200, 'POOF!', '#ffffff', 70); }
    if (E_.t > 5 && !E_.done) { E_.done = 1; finishBoss(); }
  }
}
function winLevel() {
  G.ending = { type: 'win', t: 0 }; G.timeScale = .35;
  banner('LAST ONE STANDING!', '#ffd23f', 1.2);
  for (const f of G.fighters) if (f.team === 'mummy' && !f.dead) { f.dead = true; f.alpha = 0; burst(f.x, f.y - 60, 20, ['#e9dcb8', '#d8c79c'], 300, 6); }
  G.projs = G.projs.filter(p => p.team === 'hero');
}
function loseLevel() { if (G.ending) return; G.ending = { type: 'lose', t: 0 }; G.timeScale = .5; banner('KNOCKED OUT!', '#ff3b3b', 2); sfx('lose'); }

/* ---------- Jack ---------- */
function bossControl(f, dt) {
  f.intent = 0;
  if (G.ending || f.dead) return;
  const p = G.player; if (!p || p.dead) return;
  if (f.introT > 0) { f.introT -= dt; return; }
  if (f.stun > 0) { if (Math.random() < .2) addP({ x: f.x + rnd(-30, 30), y: f.y - 320, vx: 0, vy: -20, size: 6, life: .4, max: .4, col: '#ffd23f', type: 'star' }); return; }
  const dx = p.x - f.x, adx = Math.abs(dx), ph2 = f.hp < f.maxHp * .5;
  if (ph2 && !G.st.summoned) { G.st.summoned = 1; f.glow = 1; f.speed = 205; sfx('roar'); banner('JACK IS ANGRY!', '#ff3b3b', 1.8); G.banner.sub = 'He called his army!'; G.shake = 16; spawnArmy({ arm: true }); spawnArmy({ big: true }); f.cool = 1.6; return; }
  if (f.act) return;
  f.dir = sign(dx) || f.dir; f.cool -= dt;
  if (f.cool <= 0) {
    const a = adx < 250 ? pick(['bpunch', 'bpunch', 'bstomp']) : adx < 650 ? pick(['bcharge', 'bblast', 'bstomp', 'bblast']) : pick(['bblast', 'bcharge']);
    startAct(f, a); f.cool = ph2 ? rnd(.6, 1.1) : rnd(1, 1.7);
    if (a === 'bcharge') word(f.x, f.y - 330, 'CHARGE!', '#ff3b3b', 44);
  } else if (adx > 210) f.intent = sign(dx);
}
function jackCharge(f, a) {
  const ft = a.t / a.dur;
  if (ft < .3) { f.vx = 0; return; }
  if (ft < .95) {
    f.vx = f.dir * (f.hp < f.maxHp * .5 ? 1000 : 850); if (Math.random() < .5) dust(f.x - f.dir * 60, f.y, 2);
    const lw = 34 * f.scale + 2;
    if (f.dir < 0 && f.x <= lw || f.dir > 0 && f.x >= W - lw) { f.act = null; f.vx = 0; f.stun = 1.5; G.shake = 18; sfx('boom'); word(f.x, f.y - 330, 'BONK! DIZZY!', '#ffd23f', 50); rocks(f, 3); }
  } else f.vx *= .85;
}
function jackStomp(f) {
  G.shake = 16; sfx('boom'); dust(f.x, f.y, 24); word(f.x, f.y - 330, 'STOMP!', '#ff3b3b', 50);
  for (const d of [-1, 1]) G.projs.push({ kind: 'shock', x: f.x + d * 70, y: GROUND - 8, vx: d * 620, vy: 0, r: 30, src: f, dmg: 8, life: 1.8 });
  rocks(f, f.hp < f.maxHp * .5 ? 4 : 3);
}
function rocks(f, n) {
  const p = G.player;
  for (let i = 0; i < n; i++) {
    const x = i === 0 && p ? clamp(p.x + rnd(-30, 30), 60, W - 60) : rnd(80, W - 80);
    let ty = GROUND; for (const s of G.plats) if (x >= s.x1 && x <= s.x2) ty = Math.min(ty, s.y);
    G.projs.push({ kind: 'rock', x, y: -40, vx: 0, vy: 0, ty: ty - 14, r: 18, src: f, dmg: 7, delay: .6 + i * .3, life: 6 });
  }
}
function jackBlast(f) { sfx('zap'); word(f.x, f.y - 330, 'RAINBOW BLAST!', '#ffd23f', 40); G.projs.push({ kind: 'wave', x: f.x + f.dir * 110, y: GROUND - 113, vx: f.dir * 560, vy: 0, r: 22, src: f, dmg: 9, life: 3 }); }
function onBossHurt(j) { const k = Math.min(7, Math.floor((1 - j.hp / j.maxHp) * 8)); while (G.st.smashed < k) smashCrystal(); }
function smashCrystal() {
  const st = G.st, c = st.crystals[st.smashed++]; if (!c) return;
  c.broken = true; sfx('clang'); sfx('coin'); G.shake = Math.max(G.shake, 8);
  burst(c.x, c.y, 40, [c.col, '#ffffff'], 520, 7, 1, 200);
  for (let i = 0; i < 16; i++) addP({ x: c.x, y: c.y, vx: rnd(-200, 200), vy: rnd(-700, -400), size: 8, life: 1.5, max: 1.5, col: c.col, type: 'star' });
  word(c.x, c.y + 60, 'COLOUR FREED!', c.col, 32);
  G.satTarget = st.smashed / 8; G.satSpeed = 1.5;
}
function jackDown(j) { G.ending = { type: 'boss', t: 0 }; G.timeScale = .4; sfx('roar'); banner('YOU BEAT JACK!', '#ffd23f', 3); j.glow = 0; G.projs = []; }
