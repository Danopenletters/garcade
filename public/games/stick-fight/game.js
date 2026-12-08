'use strict';
/* Stick Fight 2: the engine.
   Two-tap combat (tap left / tap right), automatic combo moves, ragdoll knockouts, paint splashes, juice and HUD.
   Places, enemy mixes and Jack live in levels.js; menus, shop and saving in screens.js. */
const H = 720, GY = 590;
let W = 1280;
const cv = document.getElementById('c'); let g = cv.getContext('2d');
let VW = 1, VH = 1, SC = 1, OX = 0, OY = 0, DPR = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2); VW = innerWidth; VH = innerHeight;
  W = Math.round(Math.max(760, Math.min(1600, H * VW / VH)));
  SC = Math.min(VW / W, VH / H); OX = (VW - W * SC) / 2; OY = (VH - H * SC) / 2;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR); cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
}
addEventListener('resize', resize); resize();

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const sign = v => v < 0 ? -1 : v > 0 ? 1 : 0;
const ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t), eout = t => 1 - (1 - t) * (1 - t);
let T = 0;
const RAIN = ['#ff3b3b', '#ff8a1f', '#ffd23f', '#2ecc71', '#22c3ff', '#2f7bff', '#8e44ff', '#ff4fb8'];

/* ---------- colour: the world is drawn through col(), grey until you win it back ---------- */
let SAT = 1;
const _cc = new Map();
function col(hex) {
  if (SAT >= .999 || hex[0] !== '#') return hex;
  const s = Math.round(SAT * 40) / 40, k = hex + s; let v = _cc.get(k); if (v) return v;
  const n = parseInt(hex.slice(1, 7), 16), r = n >> 16, gg = n >> 8 & 255, b = n & 255, l = .3 * r + .59 * gg + .11 * b;
  v = `rgb(${Math.round(l + (r - l) * s)},${Math.round(l + (gg - l) * s)},${Math.round(l + (b - l) * s)})`; _cc.set(k, v); return v;
}
function shade(hex, f) { if (hex[0] !== '#') return '#222'; const n = parseInt(hex.slice(1, 7), 16); const m = x => Math.round(f < 0 ? x * (1 + f) : x + (255 - x) * f); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(x => m(x).toString(16).padStart(2, '0')).join(''); }

/* ---------- sound and music (all synthesised) ---------- */
const AU = { c: null, on: true, nb: null, mus: null, sfx: null };
function ac() {
  if (!AU.c) { try { const c = AU.c = new (window.AudioContext || window.webkitAudioContext)(); const n = c.createBuffer(1, c.sampleRate * .6, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; AU.nb = n; AU.sfx = c.createGain(); AU.sfx.gain.value = .9; AU.sfx.connect(c.destination); AU.mus = c.createGain(); AU.mus.gain.value = .28; AU.mus.connect(c.destination); } catch (e) { } }
  if (AU.c && AU.c.state === 'suspended') AU.c.resume();
}
function tone(f1, f2, dur, type, vol, at, dest) { const c = AU.c, t = at || c.currentTime, o = c.createOscillator(), gn = c.createGain(); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(gn).connect(dest || AU.sfx); o.start(t); o.stop(t + dur + .02); }
function noise(dur, freq, vol, typ, at, dest) { const c = AU.c, t = at || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), gn = c.createGain(); s.buffer = AU.nb; f.type = typ || 'lowpass'; f.frequency.value = freq; gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(gn).connect(dest || AU.sfx); s.start(t); s.stop(t + dur); }
const _ls = {};
function sfx(k, p = 1) {
  if (!AU.on || !AU.c) return; const now = performance.now(); if (_ls[k] && now - _ls[k] < 35) return; _ls[k] = now;
  try {
    switch (k) {
      case 'hit': noise(.1, 2200, .5); tone(220 * p, 70, .12, 'sine', .45); break;
      case 'big': noise(.22, 1000, .7); tone(140 * p, 40, .25, 'sine', .6); tone(900 * p, 300, .08, 'square', .06); break;
      case 'whoosh': noise(.12, 3200, .16, 'highpass'); break;
      case 'miss': noise(.18, 700, .2, 'bandpass'); tone(200, 120, .15, 'triangle', .1); break;
      case 'clang': tone(1000, 760, .22, 'triangle', .25); tone(1500, 1150, .16, 'square', .05); break;
      case 'hurt': noise(.3, 600, .6); tone(160, 60, .35, 'sawtooth', .18); break;
      case 'coin': tone(1320 * p, 1320 * p, .06, 'square', .045); break;
      case 'boom': noise(.6, 500, .85); tone(90, 30, .5, 'sine', .6); break;
      case 'zap': tone(1400, 80, .4, 'sawtooth', .14); noise(.35, 4000, .35, 'highpass'); break;
      case 'super': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, .25, 'triangle', .14, AU.c.currentTime + i * .05)); noise(.8, 3000, .4, 'highpass'); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .35, 'triangle', .16, AU.c.currentTime + i * .13)); break;
      case 'lose': [392, 330, 262].forEach((f, i) => tone(f, f * .97, .4, 'triangle', .16, AU.c.currentTime + i * .18)); break;
      case 'star': tone(880 * p, 1760 * p, .18, 'triangle', .16); break;
      case 'deflect': tone(1800, 600, .15, 'square', .1); noise(.1, 5000, .3, 'highpass'); break;
      case 'warn': tone(760, 760, .08, 'square', .05); break;
      case 'click': tone(640, 640, .05, 'square', .05); break;
      case 'roar': noise(.9, 300, .8); tone(90, 55, .9, 'sawtooth', .22); break;
      case 'heart': [660, 880, 1100].forEach((f, i) => tone(f, f, .15, 'sine', .15, AU.c.currentTime + i * .07)); break;
      case 'shatter': noise(.5, 6000, .4, 'highpass'); tone(2200, 900, .3, 'triangle', .12); break;
    }
  } catch (e) { }
}
const MUS = { on: false, next: 0, step: 0 };
const BASS = [55, 55, 65.4, 49, 55, 55, 73.4, 65.4];
function music() {
  if (!AU.c || !MUS.on || !AU.on) return; const c = AU.c, st = 60 / 128 / 4;
  if (MUS.next < c.currentTime) MUS.next = c.currentTime + .05;
  while (MUS.next < c.currentTime + .2) {
    const s = MUS.step % 16, t = MUS.next, bar = (MUS.step >> 4) % 8, d = AU.mus;
    try {
      if (s % 4 === 0) { tone(150, 45, .16, 'sine', .9, t, d); }
      if (s === 4 || s === 12) noise(.12, 1800, .35, 'bandpass', t, d);
      if (s % 2 === 1) noise(.03, 8000, .12, 'highpass', t, d);
      if (s % 4 === 0 || s === 6 || s === 14) tone(BASS[bar] * (s === 14 ? 1.5 : 1), BASS[bar] * (s === 14 ? 1.5 : 1), .16, 'sawtooth', .18, t, d);
      if (MUS.hype && s % 4 === 2) tone(BASS[bar] * 8, BASS[bar] * 8, .08, 'square', .05, t, d);
    } catch (e) { }
    MUS.next += st; MUS.step++;
  }
}

/* ---------- input: tap the left or right half, or use the arrow keys ---------- */
const taps = [];
let onKey = null; // menus hook this
function tap(side) { ac(); if (G.scene === 'play' && !G.paused) taps.push(side); }
const KEYL = { ArrowLeft: 1, KeyA: 1, KeyJ: 1, KeyF: 1 }, KEYR = { ArrowRight: 1, KeyD: 1, KeyL: 1, KeyK: 1 };
addEventListener('keydown', e => {
  ac(); if (e.repeat) return;
  if (G.scene === 'play' && !G.paused) {
    if (KEYL[e.code]) { e.preventDefault(); tap(-1); return; }
    if (KEYR[e.code]) { e.preventDefault(); tap(1); return; }
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); superMove(); return; }
  }
  if (onKey) onKey(e);
});
// two invisible touch pads (left half, right half) sit over the game, so a tap's side never depends on screen maths
function sideOf(x) { const r = cv.getBoundingClientRect(); return x < r.left + r.width / 2 ? -1 : 1; }
let lastTouch = 0;
function padDown(side, e) { e.preventDefault(); e.stopPropagation(); ac(); if (e.type === 'touchstart') lastTouch = performance.now(); else if (performance.now() - lastTouch < 600) return; if (G.scene !== 'play' || G.paused) return; const n = e.changedTouches ? e.changedTouches.length : 1; for (let i = 0; i < n; i++) tap(side); G.padFlash = { side, t: .18 }; }
for (const [id, side] of [['padL', -1], ['padR', 1]]) {
  const el = document.getElementById(id); if (!el) continue;
  el.addEventListener('touchstart', e => padDown(side, e), { passive: false });
  el.addEventListener('pointerdown', e => padDown(side, e));
  el.addEventListener('contextmenu', e => e.preventDefault());
}

/* ---------- state ---------- */
const G = { scene: 'title', paused: false, enemies: [], bolts: [], parts: [], fx: [], decals: [], coinFx: [], player: null, cam: 0, zoom: 1, zoomT: 1, shake: 0, hitStop: 0, slow: 1, flashW: 0, flashR: 0, combo: 0, maxCombo: 0, kills: 0, total: 0, spawned: 0, runCoins: 0, shownCoins: 0, misses: 0, hurtN: 0, ended: null, banner: null, level: null, li: 0, mode: 'level', satT: 0, comboPop: 0 };

/* ---------- particles, words ---------- */
function addP(o) { G.parts.push(Object.assign({ vx: 0, vy: 0, life: .6, max: .6, size: 4, grav: 0, type: 'dot', col: '#fff', rot: 0, vr: 0 }, o)); }
function burst(x, y, n, c, spd = 300, size = 4, life = .5, grav = 700, type = 'dot') { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = rnd(.3, 1) * spd, l = life * rnd(.6, 1.2); addP({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - spd * .3, life: l, max: l, size: size * rnd(.6, 1.3), col: Array.isArray(c) ? pick(c) : c, grav, type, rot: rnd(0, 6), vr: rnd(-10, 10) }); } }
function dust(x, n = 8) { for (let i = 0; i < n; i++) { const l = rnd(.3, .6); addP({ x: x + rnd(-24, 24), y: GY - 4, vx: rnd(-180, 180), vy: rnd(-100, -20), life: l, max: l, size: rnd(6, 12), col: 'rgba(230,230,240,.55)', type: 'puff' }); } }
function word(x, y, t, c = '#ffd23f', sz = 40) { if (G.mode === 'beast' && typeof BS !== 'undefined' && BS) { const hw = VWW() / 2 - t.length * sz * .36 - 20; x = clamp(x, BS.cam - Math.max(0, hw), BS.cam + Math.max(0, hw)); y = Math.max(y, 150); } G.parts.push({ type: 'word', x, y, t, col: c, sz, life: .85, max: .85, vx: 0, vy: -70, grav: 0, rot: rnd(-.1, .1), vr: 0 }); }
function banner(text, c = '#ffd23f', t = 1.6, sub) { G.banner = { text, col: c, t, max: t, sub }; }
function splat(x, y, wall) {
  const c = pick(RAIN), blobs = []; const n = 5 + (Math.random() * 5 | 0);
  for (let i = 0; i < n; i++) blobs.push([rnd(-50, 50), rnd(-10, 10), rnd(6, 22)]);
  G.decals.push({ x, y, c, blobs, wall, a: 0 }); if (G.decals.length > 140) G.decals.shift();
}

/* ---------- the stick man: skeleton poses ---------- */
const STAND = { fa: [.55, 2.4], ba: [.3, 2.1], fl: [.24, .06], bl: [-.22, -.06], lean: .08 };
const CROUCH = { fa: [.75, 2.3], ba: [.5, 2.1], fl: [1.35, -.45], bl: [.85, -1.05], lean: .35 };
const AIRUP = { fa: [2.3, 2.7], ba: [1.9, 2.4], fl: [1.1, .1], bl: [.2, -.6], lean: .05 };
const HURT = { fa: [2.6, 3.0], ba: [2.2, 2.8], fl: [.35, .15], bl: [-.45, -.25], lean: -.45 };
const FLAIL = { fa: [2.9, 2.2], ba: [-2.4, -1.6], fl: [.9, .3], bl: [-.8, -.2], lean: -.2 };
const DOWN = { fa: [1.3, 1.5], ba: [1.0, 1.3], fl: [.12, .12], bl: [-.05, 0], lean: 0, rot: -1.45, hy: 11 };
const WIND = { fa: [-.9, 1.2], ba: [.9, 2.2], fl: [.4, .1], bl: [-.35, -.15], lean: -.25 };
const STRIKE = { fa: [1.6, 1.6], ba: [.2, 2.3], fl: [.45, .1], bl: [-.35, -.1], lean: .3 };
const AIM = { fa: [1.57, 1.57], ba: [1.4, 1.5], fl: [.3, .1], bl: [-.3, -.15], lean: .05 };
const ZOMBIE = { fa: [1.5, 1.6], ba: [1.4, 1.5], fl: [.2, .05], bl: [-.2, -.05], lean: .15 };
const LEG = 28;
function legDrop(p) { return Math.max(Math.cos(p.fl[0]) * LEG + Math.cos(p.fl[1]) * LEG, Math.cos(p.bl[0]) * LEG + Math.cos(p.bl[1]) * LEG, 14); }
function lp(a, b, t) { const L = (x, y) => [lerp(x[0], y[0], t), lerp(x[1], y[1], t)]; return { fa: L(a.fa, b.fa), ba: L(a.ba, b.ba), fl: L(a.fl, b.fl), bl: L(a.bl, b.bl), lean: lerp(a.lean || 0, b.lean || 0, t), rot: lerp(a.rot || 0, b.rot || 0, t), hy: lerp(a.hy ?? legDrop(a), b.hy ?? legDrop(b), t), spin: t < .5 ? a.spin : b.spin }; }
const P = (base, mod) => Object.assign({}, base, mod);
function K(keys) { return t => { for (let i = 1; i < keys.length; i++) if (t <= keys[i].t) { const a = keys[i - 1], b = keys[i]; return lp(a, b, ease((t - a.t) / ((b.t - a.t) || 1))); } const k = keys[keys.length - 1]; return lp(k, k, 0); }; }
const pose = p => lp(p, p, 0);
function walkPose(ph, lean = .14) { const s = Math.sin(ph), th = .6 * s; return { fa: [.6 - .45 * s, 2.2], ba: [.3 + .45 * s, 1.9], fl: [th, th - .7 * Math.max(0, Math.sin(ph - 1.2))], bl: [-th, -th - .7 * Math.max(0, Math.sin(ph + 1.94))], lean }; }

/* ---------- the player's moves: picked for you, so every tap looks great ---------- */
const MOVES = {
  punch: { dur: .17, hit: .45, limb: 'hand', keys: K([P(STAND, { t: 0, fa: [.9, 2.6] }), P(STAND, { t: .45, fa: [1.62, 1.62], ba: [.1, 2.4], lean: .3, fl: [.5, .1], bl: [-.45, -.1] }), P(STAND, { t: .75, fa: [1.62, 1.62], ba: [.1, 2.4], lean: .3, fl: [.5, .1], bl: [-.45, -.1] }), P(STAND, { t: 1 })]) },
  kick: { dur: .2, hit: .45, limb: 'foot', keys: K([P(STAND, { t: 0 }), { t: .45, fa: [.9, 2.3], ba: [-.6, 1.4], fl: [1.64, 1.64], bl: [-.12, -.05], lean: -.3 }, { t: .75, fa: [.9, 2.3], ba: [-.6, 1.4], fl: [1.64, 1.64], bl: [-.12, -.05], lean: -.3 }, P(STAND, { t: 1 })]) },
  lowPunch: { dur: .18, hit: .45, limb: 'hand', name: 'LOW PUNCH!', keys: K([P(CROUCH, { t: 0 }), P(CROUCH, { t: .45, fa: [.95, .95], lean: .5 }), P(CROUCH, { t: .75, fa: [.95, .95], lean: .5 }), P(STAND, { t: 1 })]) },
  sweep: { dur: .24, hit: .5, limb: 'foot', name: 'SWEEP!', keys: K([P(CROUCH, { t: 0 }), { t: .45, fa: [.2, .6], ba: [.4, .9], fl: [1.55, 1.6], bl: [1.25, -1.35], lean: .55 }, { t: .75, fa: [.2, .6], ba: [.4, .9], fl: [1.55, 1.6], bl: [1.25, -1.35], lean: .55 }, P(STAND, { t: 1 })]) },
  roundhouse: { dur: .3, hit: .5, limb: 'foot', aoe: 3, name: 'ROUNDHOUSE!', keys: K([P(STAND, { t: 0 }), P(STAND, { t: .25, spin: 1, lean: -.1, fl: [.6, .2] }), { t: .5, fa: [.4, 1.2], ba: [-.7, .6], fl: [2.2, 2.25], bl: [-.2, -.1], lean: -.55 }, { t: .8, fa: [.4, 1.2], ba: [-.7, .6], fl: [2.2, 2.25], bl: [-.2, -.1], lean: -.55 }, P(STAND, { t: 1 })]) },
  faceSlap: { dur: .28, hit: .55, limb: 'hand', name: 'SLAP!', wcol: '#ff4fb8', keys: K([P(STAND, { t: 0 }), { t: .3, fa: [2.7, 3.0], ba: [1.6, 1.6], fl: [.3, .1], bl: [-.3, -.1], lean: .15 }, { t: .55, fa: [1.3, .8], ba: [1.6, 1.6], fl: [.4, .1], bl: [-.4, -.1], lean: .3 }, { t: .8, fa: [1.3, .8], ba: [1.6, 1.6], fl: [.4, .1], bl: [-.4, -.1], lean: .3 }, P(STAND, { t: 1 })]) },
  knee: { dur: .26, hit: .5, limb: 'knee', name: 'KNEE!', keys: K([P(STAND, { t: 0 }), { t: .45, fa: [1.5, .7], ba: [1.3, .6], fl: [2.1, .45], bl: [-.1, 0], lean: .4 }, { t: .75, fa: [1.5, .7], ba: [1.3, .6], fl: [2.1, .45], bl: [-.1, 0], lean: .4 }, P(STAND, { t: 1 })]) },
  gslam: { dur: .42, hit: .72, limb: 'hand', air: 130, shock: 200, name: 'GROUND SLAM!', big: 1, keys: K([P(STAND, { t: 0 }), P(AIRUP, { t: .35, fa: [3.0, 3.1], ba: [2.9, 3.0] }), { t: .7, fa: [.2, .05], ba: [-.1, 0], fl: [1.5, .4], bl: [1.0, -.2], lean: .4 }, P(CROUCH, { t: .85 }), P(STAND, { t: 1 })]) },
  kslam: { dur: .3, hit: .6, limb: 'foot', air: 70, name: 'KICK SLAM!', keys: K([P(STAND, { t: 0 }), { t: .3, fa: [2.5, 2.9], ba: [2.2, 2.7], fl: [1.2, .3], bl: [-.5, -1.3], lean: -.2 }, { t: .6, fa: [2.5, 2.9], ba: [2.2, 2.7], fl: [1.0, 1.0], bl: [-.5, -1.3], lean: -.35 }, P(STAND, { t: 1 })]) },
  bslam: { dur: .44, hit: .72, limb: 'hand', air: 120, shock: 180, name: 'BODY SLAM!', big: 1, keys: K([P(STAND, { t: 0 }), P(AIRUP, { t: .35 }), { t: .7, fa: [2.4, 2.7], ba: [2.0, 2.4], fl: [.3, .1], bl: [-.3, -.1], lean: 1.45 }, P(CROUCH, { t: .85 }), P(STAND, { t: 1 })]) },
  grabThrow: { dur: .42, hit: .7, limb: 'hand', name: 'GRAB AND THROW!', big: 1, throw: 1, keys: K([P(STAND, { t: 0 }), { t: .3, fa: [1.45, 1.55], ba: [1.35, 1.5], fl: [.3, .1], bl: [-.3, -.1], lean: .2 }, { t: .7, fa: [-2.6, -2.9], ba: [-2.7, -3.0], fl: [.4, .1], bl: [-.4, -.2], lean: -.6 }, P(STAND, { t: 1 })]) },
  swing: { dur: .22, hit: .45, limb: 'tip', keys: K([{ t: 0, fa: [3.0, 3.3], ba: [.3, 2.0], fl: [.2, .05], bl: [-.25, -.1], lean: -.15 }, { t: .45, fa: [1.1, .9], ba: [.3, 2], fl: [.45, .05], bl: [-.35, -.1], lean: .4 }, { t: .75, fa: [1.1, .9], ba: [.3, 2], fl: [.45, .05], bl: [-.35, -.1], lean: .4 }, P(STAND, { t: 1 })]) }
};
const BASIC = ['punch', 'kick', 'punch', 'lowPunch', 'kick', 'sweep'];
const WEAP = { sword: { name: 'SWORD!', reach: 70, uses: 12, word: 'SLASH!' }, axe: { name: 'AXE!', reach: 55, uses: 10, word: 'CHOP!' }, hammer: { name: 'BIG HAMMER!', reach: 50, uses: 8, word: 'BONK!', chain: 1 } };

/* ---------- player ---------- */
function reach() { return 170 + (S.up.reach || 0) * 18 + (G.player && G.player.weapon ? WEAP[G.player.weapon.type].reach : 0); }
function mkPlayer() { return { x: 0, y: GY, dir: 1, state: 'idle', t: 0, move: null, target: null, hearts: maxHearts(), invuln: 0, superM: 0, weapon: null, skin: playerSkin(), scale: 1, trail: [], ghosts: [], queue: [], pose: pose(STAND), mood: '', blinkT: 2, air: 0, flash: 0 }; }
function maxHearts() { return 3 + (S.up.heart || 0); }
function nearestOnSide(s, R) {
  const p = G.player; let best = null, bd = 1e9;
  for (const e of G.enemies) { if (e.dead || e.spawnT > 0) continue; const dx = (e.x - p.x) * s, ex = 26 * e.scale; if (dx > -30 && dx <= R + ex && dx < bd) { best = e; bd = dx; } }
  for (const b of G.bolts) { if (b.hero) continue; const dx = (b.x - p.x) * s; if (dx > -10 && dx <= R && dx < bd) { best = b; bd = dx; } }
  return best;
}
function doTap(s) {
  const p = G.player; p.dir = s;
  const t = nearestOnSide(s, reach()) || nearestOnSide(s, reach() * 1.6); // a bit early still counts: you dash in
  if (!t) { // a miss: you lunge and wobble, and the combo breaks
    p.state = 'whiff'; p.t = 0; p.sx = p.x; p.tx = p.x + s * 70; G.misses++;
    if (G.combo >= 5) word(p.x, GY - 190, 'COMBO LOST', '#9aa0b8', 26);
    G.combo = 0; sfx('miss'); word(p.x + s * 60, GY - 150, 'MISS', '#c9cde0', 30); return;
  }
  if (t.isBolt) { // knock a laser shot straight back
    p.state = 'attack'; p.move = MOVES.punch; p.mname = 'punch'; p.t = 0; p.sx = p.x; p.tx = p.x; p.target = null; p.hitDone = true;
    t.hero = true; t.vx = -t.vx * 1.6; sfx('deflect'); word(t.x, t.y - 40, 'DEFLECT!', '#22e4ff', 38); burst(t.x, t.y, 12, ['#22e4ff', '#ffffff'], 300, 4, .3, 0);
    addCombo(); return;
  }
  const name = pickMove(t), m = MOVES[name];
  p.state = 'attack'; p.move = m; p.mname = name; p.t = 0; p.target = t; p.hitDone = false; p.trail.length = 0;
  p.sx = p.x; p.tx = t.x - s * (44 + 24 * t.scale); if ((p.tx - p.sx) * s < 0) p.tx = p.sx;
  t.lockT = m.dur; if (t.state === 'wind') t.state = 'walk';
  p.invuln = Math.max(p.invuln, m.dur + .05);
  sfx('whoosh');
}
function pickMove(t) {
  const p = G.player, c = G.combo, s = p.dir;
  if (t.boss) return ['kick', 'roundhouse', 'knee', 'faceSlap', 'punch', 'gslam'][c % 6];
  if (p.weapon) return 'swing';
  if (t.kind === 'brute') return t.hp >= 3 ? 'kick' : t.hp === 2 ? 'knee' : 'gslam';
  if (t.armour > 0) return 'faceSlap';
  if (t.y < GY - 40) return 'kslam';
  if (c > 0 && c % 12 === 11) return 'bslam';
  if (c > 0 && c % 8 === 7) return 'grabThrow';
  const R = reach(); let n = 0; for (const e of G.enemies) if (!e.dead && (e.x - p.x) * s > -20 && (e.x - p.x) * s <= R + 40) n++;
  if (n >= 2) return 'roundhouse';
  return BASIC[c % BASIC.length];
}
function addCombo() {
  G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); G.comboPop = 1;
  const p = G.player; p.superM = Math.min(100, p.superM + 6 * (1 + (S.up.super || 0) * .3));
  if (G.combo % 30 === 0) { if (p.hearts < maxHearts()) { p.hearts++; sfx('heart'); word(p.x, GY - 220, '+1 HEART', '#ff4f7a', 40); } else word(p.x, GY - 220, G.combo + ' COMBO!', '#ffd23f', 44); }
  else if (G.combo === 10 || G.combo === 20 || G.combo === 50 || G.combo === 100) { banner(G.combo + ' COMBO!', '#ffd23f', 1, G.combo >= 20 ? 'Coins x' + mult() : 'Coins x2'); sfx('star', 1.2); }
  MUS.hype = G.combo >= 10;
}
const mult = () => G.combo >= 50 ? 4 : G.combo >= 20 ? 3 : G.combo >= 10 ? 2 : 1;
function playerHit() {
  const p = G.player, m = p.move, s = p.dir, t = p.target; p.hitDone = true;
  if (!t || t.dead) return;
  let targets = [t];
  if (m.aoe) { const R = reach() + 40; for (const e of G.enemies) if (e !== t && !e.dead && !e.boss && targets.length < m.aoe && (e.x - p.x) * s > -20 && (e.x - p.x) * s <= R) targets.push(e); }
  const big = !!m.big || p.mname === 'roundhouse' || p.mname === 'knee';
  for (const e of targets) hitEnemy(e, 1, s, { big, mname: p.mname });
  if (m.shock) { G.fx.push({ type: 'ring', x: p.x, y: GY, r: 10, max: m.shock, life: .35, t: 0 }); dust(p.x, 16); for (const e of G.enemies) if (!e.dead && !e.boss && e !== t && Math.abs(e.x - p.x) < m.shock) hitEnemy(e, 1, sign(e.x - p.x) || s, { big: true }); }
  const wd = p.weapon ? WEAP[p.weapon.type].word : m.name;
  if (wd && (m.big || G.parts.filter(q => q.type === 'word' && q.life > q.max - .3).length < 1)) word(t.x, t.y - 170 * t.scale, wd, m.wcol || '#ffd23f', m.big ? 48 : 34);
  if (p.weapon && --p.weapon.uses <= 0) { word(p.x, GY - 200, 'BROKEN!', '#c9d1d9', 30); burst(p.x + s * 40, GY - 90, 12, ['#ffffff', '#c9d1d9'], 260, 4); p.weapon = null; }
  const pitch = 1 + Math.min(1, G.combo / 40);
  sfx(big ? 'big' : 'hit', pitch);
  G.hitStop = Math.max(G.hitStop, big ? .09 : .045); G.shake = Math.max(G.shake, big ? 12 : 5);
  if (big) { G.zoom = 1.06; }
  const ix = t.x - s * 18 * t.scale, iy = t.y - 85 * t.scale;
  G.fx.push({ type: 'impact', x: ix, y: iy, r: big ? 70 : 46, life: .14, t: 0, rot: rnd(0, 6) });
  burst(ix, iy, big ? 16 : 9, ['#ffffff', '#ffd23f', '#ffe9a8'], big ? 520 : 380, 4, .35, 400);
}

/* ---------- enemies ---------- */
const ARMY = { body: '#d62828', limb: '#18181d', line: '#08080b' };
function mkEnemy(kind, side, li) {
  const p = G.player, L = G.level || {};
  const e = { kind, x: p.x + side * (W / 2 + 60 + rnd(0, 60)), y: GY, vx: 0, vy: 0, dir: -side, side, scale: 1, hp: 1, armour: 0, state: 'walk', t: 0, speed: 150 + li * 9, windT: Math.max(.45, .78 - li * .028), reachE: 70, skin: ARMY, ph: rnd(0, 6), lockT: 0, rot: 0, alpha: 1, flash: 0, mood: 'angry', blinkT: rnd(1, 3), id: Math.random(), spawnT: 0 };
  if (G.tut) e.windT = 1.8;
  if (kind === 'brute') { e.scale = 1.45; e.hp = 3; e.speed *= .62; e.reachE = 96; e.windT += .1; }
  if (kind === 'armour') { e.armour = 1; e.skin = Object.assign({}, ARMY, { hat: 'helmet', chest: 1 }); }
  if (kind === 'jumper') { e.skin = Object.assign({}, ARMY, { hat: 'ninja', hatCol: '#111114' }); e.speed *= 1.15; }
  if (kind === 'laser') { e.weapon = 'laser'; e.speed *= .9; e.stop = rnd(360, 440); }
  if (kind === 'sword' || kind === 'axe' || kind === 'hammer') { e.weapon = kind; e.reachE = 96; }
  if (kind === 'mummy') { e.hp = 2; e.speed *= .55; e.skin = { body: '#e9dcb8', limb: '#d8c79c', line: '#6a5a35', wraps: 1 }; e.mood = ''; e.windT += .15; }
  if (kind === 'slider') { e.speed *= 1.9; e.skin = Object.assign({}, ARMY, { hat: 'beanie' }); }
  if (L.speedMul) e.speed *= L.speedMul;
  return e;
}
function hitEnemy(e, dmg, s, o = {}) {
  if (e.dead) return;
  if (e.boss) return jackHit(e, s, o);
  e.flash = .12;
  if (e.armour > 0) { e.armour = 0; e.state = 'stag'; e.t = 0; e.vx = s * 300; sfx('clang'); word(e.x, e.y - 190, 'ARMOUR OFF!', '#dfe6ee', 32); for (let i = 0; i < 4; i++) addP({ type: 'plate', x: e.x, y: e.y - rnd(70, 130), vx: s * rnd(150, 420), vy: rnd(-600, -300), grav: 1500, life: 1.1, max: 1.1, size: 14, col: '#aab4c0', rot: rnd(0, 6), vr: rnd(-12, 12) }); addCombo(); return; }
  e.hp -= dmg;
  if (e.hp > 0) { e.state = 'stag'; e.t = 0; e.vx = s * (e.kind === 'brute' ? 220 : 380); addCombo(); return; }
  kill(e, s, o);
}
function kill(e, s, o = {}) {
  e.dead = true; e.state = 'dead'; e.t = 0; e.mood = 'ko'; e.bounce = 0; e.lockT = 0;
  const gm = (G.level && G.level.grav) || 1;
  e.vx = s * rnd(950, 1300) * (o.big ? 1.25 : 1) * (e.kind === 'brute' ? .7 : 1); e.vy = rnd(-950, -650) * (o.big ? 1.15 : 1) * (gm < 1 ? .8 : 1); e.spin = s * rnd(9, 15); e.chain = o.chain || 0;
  if (o.throwOver) { e.vx = -s * 1400; e.vy = -900; e.spin = -s * 16; }
  G.kills++; addCombo();
  const v = mult() * (e.kind === 'brute' ? 3 : e.kind === 'armour' || e.kind === 'mummy' ? 2 : 1) * (1 + (S.up.coins || 0) * .2);
  coins(Math.round(v), e.x, e.y - 90 * e.scale);
  burst(e.x, e.y - 80 * e.scale, 22, RAIN, 520, 6, .7, 800, 'paint');
  splat(e.x + s * rnd(60, 160), GY + rnd(4, 26));
  if (e.weapon && e.weapon !== 'laser' && !G.player.weapon) { G.player.weapon = { type: e.weapon, uses: WEAP[e.weapon].uses }; word(G.player.x, GY - 230, 'GOT ' + WEAP[e.weapon].name, '#22e4ff', 34); sfx('star'); }
  if (o.chain) { const w = ['DOUBLE!', 'TRIPLE!', 'MEGA!', 'ULTRA!'][Math.min(3, o.chain - 1)]; word(e.x, e.y - 220, w, '#22e4ff', 50); G.zoom = 1.05; }
  if (e.y < GY - 50) word(e.x, e.y - 160, 'AIR KO!', '#ff8a1f', 36);
  if (G.level && G.level.onKill) G.level.onKill(e);
  G.satT = G.total ? Math.min(1, G.kills / G.total) : Math.min(1, G.kills / 40);
}
function coins(n, x, y) {
  G.runCoins += n;
  for (let i = 0; i < Math.min(n, 8); i++) G.coinFx.push({ x: x + rnd(-20, 20), y: y + rnd(-20, 20), vx: rnd(-260, 260), vy: rnd(-520, -260), t: 0, v: i === 0 ? n - Math.min(n, 8) + 1 : 1 });
}
function hurtPlayer(e) {
  const p = G.player; if (p.invuln > 0 || G.ended || p.state === 'attack') return false;
  p.hearts--; G.hurtN++; p.invuln = 1.3; p.state = 'hurt'; p.t = 0; p.sx = p.x; p.tx = p.x - (e ? sign(e.x - p.x) : p.dir) * 60;
  if (G.combo >= 5) word(p.x, GY - 200, 'COMBO LOST', '#9aa0b8', 26);
  G.combo = 0; MUS.hype = false; G.flashR = .5; G.shake = 16; G.hitStop = .12; sfx('hurt');
  burst(p.x, GY - 90, 16, ['#ff4f7a', '#ffffff'], 380, 5, .5);
  for (const o of G.enemies) if (!o.dead && !o.boss && Math.abs(o.x - p.x) < 220) { o.x += sign(o.x - p.x || 1) * 110; o.state = 'walk'; o.t = 0; }
  if (p.hearts <= 0) endRun(false);
  return true;
}
function updEnemy(e, dt) {
  if (e.boss && !e.dead) return updJack(e, dt);
  const p = G.player, gm = (G.level && G.level.grav) || 1;
  e.flash = Math.max(0, e.flash - dt); e.blinkT -= dt; if (e.blinkT < -.12) e.blinkT = rnd(1.5, 4);
  if (e.dead) {
    e.t += dt; e.vy += 2600 * gm * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.spin * dt;
    if (Math.abs(e.vx) > 600 && e.t < .7) for (const o of G.enemies) if (o !== e && !o.dead && !o.boss && Math.abs(o.x - e.x) < 46 * o.scale && Math.abs(o.y - e.y) < 110) { const c = (e.chain || 0) + 1; if (o.kind === 'brute' && o.hp > 1) hitEnemy(o, 1, sign(e.vx)); else kill(o, sign(e.vx), { chain: c }); }
    if (e.y >= GY && e.vy > 0) { e.y = GY; e.bounce++; if (e.bounce === 1) { dust(e.x, 6); G.shake = Math.max(G.shake, 4); } e.vy *= -.32; e.vx *= .45; e.spin *= .4; if (e.bounce > 2) { e.vy = 0; e.vx *= .5; } }
    if (e.t > 1.1) e.alpha -= dt * 3;
    return;
  }
  if (e.spawnT > 0) { e.spawnT -= dt; return; }
  if (e.lockT > 0) { e.lockT -= dt; return; }
  e.t += dt;
  const dx = p.x - e.x, dist = Math.abs(dx), d = sign(dx) || e.dir;
  if (e.state !== 'jump') e.dir = d;
  const walk = sp => { e.x += d * sp * dt; e.ph += dt * sp / 24 / e.scale; };
  switch (e.state) {
    case 'walk':
      if (e.kind === 'laser') { if (dist > e.stop) walk(e.speed); else if (dist < e.stop - 120) walk(-e.speed); else { e.state = 'aim'; e.t = 0; } break; }
      if (e.kind === 'jumper' && !e.jumped && dist < 230 && dist > 90) { e.state = 'jump'; e.t = 0; e.jumped = true; const land = p.x + d * rnd(150, 200); e.vx = (land - e.x) / .7; e.vy = -980 * Math.sqrt(gm); e.y -= 1; word(e.x, e.y - 160, 'HUP!', '#ffffff', 26); break; }
      if (dist > e.reachE) walk(e.speed); else { e.state = 'wind'; e.t = 0; sfx('warn'); }
      break;
    case 'wind': if (dist > e.reachE + 40) { e.state = 'walk'; break; } if (e.t >= e.windT) { e.state = 'strike'; e.t = 0; if (dist <= e.reachE + 40) hurtPlayer(e); } break;
    case 'strike': if (e.t > .3) { e.state = 'back'; e.t = 0; } break;
    case 'back': walk(-e.speed * 1.2); if (e.t > .35) { e.state = 'walk'; e.t = 0; } break;
    case 'stag': e.x += e.vx * dt; e.vx *= Math.pow(.02, dt); if (e.t > .32) { e.state = 'walk'; e.t = 0; } break;
    case 'jump': e.vy += 2600 * gm * dt; e.x += e.vx * dt; e.y += e.vy * dt; if (e.y >= GY && e.vy > 0) { e.y = GY; e.vy = 0; e.state = 'walk'; e.t = 0; dust(e.x, 5); } break;
    case 'aim': if (dist < e.stop - 160) { e.state = 'walk'; break; } if (e.t > .85) { G.bolts.push({ isBolt: 1, x: e.x + d * 50, y: GY - 98, vx: d * 430, hero: false, life: 5 }); sfx('zap'); e.state = 'cool'; e.t = 0; } break;
    case 'cool': if (e.t > 1.8) { e.state = 'walk'; e.t = 0; } break;
  }
  if (e.state !== 'jump') e.y = GY;
}
function spacing() { // enemies queue up on each side instead of stacking
  const p = G.player;
  for (const s of [-1, 1]) {
    const row = G.enemies.filter(e => !e.dead && !e.boss && e.state !== 'jump' && sign(e.x - p.x) === s).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
    for (let i = 1; i < row.length; i++) { const a = row[i - 1], b = row[i]; const min = Math.abs(a.x - p.x) + 40 * (a.scale + b.scale) * .5 + 14; if (Math.abs(b.x - p.x) < min) b.x = p.x + s * min; }
  }
}

/* ---------- super: the rainbow storm ---------- */
function superMove() {
  const p = G.player; if (!p || G.ended || G.scene !== 'play' || G.paused) return;
  if (p.superM < 100) { sfx('warn'); G.superNag = .5; return; }
  p.superM = 0; sfx('super'); G.flashW = .5; G.shake = 20; G.zoom = 1.08; G.slowT = .6;
  banner('RAINBOW STORM!', '#ffffff', 1.2);
  for (const e of G.enemies) {
    if (e.dead || Math.abs(e.x - p.x) > W) continue;
    G.fx.push({ type: 'bolt', pts: boltPts(e.x, e.y - 80 * e.scale), life: .4, t: 0, col: pick(RAIN) });
    if (e.boss) { jackHit(e, sign(e.x - p.x) || 1, { big: true }); jackHit(e, sign(e.x - p.x) || 1, { big: true }); }
    else { e.armour = 0; e.hp = 1; hitEnemy(e, 1, sign(e.x - p.x) || 1, { big: true }); }
  }
  for (const b of G.bolts) if (!b.hero) b.life = 0;
  for (let i = 0; i < 6; i++) G.fx.push({ type: 'bolt', pts: boltPts(p.x + rnd(-W / 2, W / 2), GY), life: .35, t: 0, col: pick(RAIN) });
}
function boltPts(x, y) { const pts = []; let px = x + rnd(-60, 60); for (let yy = -20; yy < y; yy += 40) { pts.push([px, yy]); px += rnd(-30, 30); } pts.push([x, y]); return pts; }

/* ---------- drawing a stick man ---------- */
function bodyCol(sk, f) { return sk.body === 'rainbow' ? `hsl(${(T * 120 + (f.x || 0) * .3) % 360},90%,60%)` : sk.body; }
function drawWeapon(type, x, y, ang, sc = 1) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(sc, sc); g.lineJoin = 'round';
  if (type === 'sword') { g.fillStyle = '#7a4a1f'; g.fillRect(-7, -3.5, 16, 7); g.fillStyle = '#ffd23f'; g.fillRect(7, -11, 6, 22); g.fillStyle = '#eef3f8'; g.beginPath(); g.moveTo(13, -5); g.lineTo(78, -3.5); g.lineTo(90, 0); g.lineTo(78, 3.5); g.lineTo(13, 5); g.closePath(); g.fill(); g.strokeStyle = '#6c7a88'; g.lineWidth = 2; g.stroke(); }
  else if (type === 'axe') { g.fillStyle = '#8a5a2b'; g.fillRect(-8, -4, 70, 8); g.fillStyle = '#d5dce3'; g.beginPath(); g.moveTo(44, -4); g.quadraticCurveTo(62, -34, 78, -26); g.lineTo(70, 0); g.lineTo(78, 26); g.quadraticCurveTo(62, 34, 44, 4); g.closePath(); g.fill(); g.strokeStyle = '#59636e'; g.lineWidth = 2.5; g.stroke(); }
  else if (type === 'hammer') { g.fillStyle = '#8a5a2b'; g.fillRect(-8, -4.5, 66, 9); g.fillStyle = '#4b4f58'; g.fillRect(50, -24, 32, 48); g.fillStyle = '#80868f'; g.fillRect(50, -24, 32, 10); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(50, -24, 32, 48); }
  else if (type === 'laser') { g.fillStyle = '#2b2b38'; g.fillRect(-6, -9, 42, 15); g.fillRect(-6, 0, 11, 17); g.fillStyle = '#ff2fa8'; g.fillRect(36, -6, 14, 9); g.fillStyle = '#22e4ff'; g.fillRect(6, -6, 16, 4); }
  g.restore();
}
function drawFig(f, o = {}) {
  const s = f.scale || 1, p = f.pose || pose(STAND), d = (p.spin ? -1 : 1) * f.dir, sk = o.skin || f.skin || {};
  const body = o.ghost ? o.ghost : bodyCol(sk, f), limb = o.ghost ? o.ghost : (sk.limb || body), line = o.ghost ? o.ghost : (sk.line || (body[0] === '#' ? shade(body, -.62) : '#24242e'));
  const out = {};
  g.save(); g.globalAlpha = (f.alpha ?? 1) * (o.alpha ?? 1);
  if (!o.ghost && !o.noShadow && f.y > GY - 400) { const k = clamp(1 - (GY - f.y) / 300, .2, 1); g.fillStyle = `rgba(0,0,0,${.28 * k})`; g.beginPath(); g.ellipse(f.x, GY + 3, 30 * s * k, 7 * s * k, 0, 0, 7); g.fill(); }
  g.translate(f.x, f.y); g.scale(s, s);
  const hy = p.hy;
  g.translate(0, -hy);
  if (f.rot) g.rotate(f.rot); if (p.rot) g.rotate(p.rot * d);
  const lean = p.lean || 0;
  const seg = (x, y, an, len) => [x + Math.sin(an) * len * d, y + Math.cos(an) * len];
  const neck = [Math.sin(lean) * 42 * d, -Math.cos(lean) * 42], sh = [Math.sin(lean) * 36 * d, -Math.cos(lean) * 36], hd = [Math.sin(lean) * 60 * d, -Math.cos(lean) * 60];
  const leg = l => { const k = seg(0, 0, l[0], LEG); return [k, seg(k[0], k[1], l[1], LEG)]; };
  const arm = l => { const e = seg(sh[0], sh[1], l[0] + lean, 24); return [e, seg(e[0], e[1], l[1] + lean, 23)]; };
  const FL = leg(p.fl), BL = leg(p.bl), FA = arm(p.fa), BA = arm(p.ba);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const st = (pts, c, w) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (!o.ghost) { g.strokeStyle = line; g.lineWidth = w + 5; g.stroke(); } g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const hand = (pt, c, r = 6.5) => { g.fillStyle = line; g.beginPath(); g.arc(pt[0], pt[1], r + 2.5, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(pt[0], pt[1], r, 0, 7); g.fill(); };
  if (sk.cape) { const cx = sh[0], cy = sh[1], fl = Math.sin(T * 5) * 10; const gr = g.createLinearGradient(cx, cy, cx - d * 30, cy + 100); RAIN.forEach((c, i) => gr.addColorStop(i / 7, c)); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - d * 4, cy - 4); g.quadraticCurveTo(cx - d * 44, cy + 44, cx - d * (50 + fl), cy + 100); g.lineTo(cx - d * (10 + fl * .5), cy + 106); g.quadraticCurveTo(cx - d * 8, cy + 44, cx + d * 6, cy); g.closePath(); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2.5; g.stroke(); }
  st([sh, BA[0], BA[1]], o.ghost || limb[0] !== '#' ? limb : shade(limb, -.15), 11); hand(BA[1], sk.hand || limb);
  st([[0, 0], BL[0], BL[1]], o.ghost || limb[0] !== '#' ? limb : shade(limb, -.15), 12.5);
  st([[0, 0], neck], body, 17);
  if (!o.ghost) { g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 4; g.beginPath(); g.moveTo(neck[0] * .2 + d * 3, neck[1] * .2); g.lineTo(neck[0] * .85 + d * 3, neck[1] * .85); g.stroke(); }
  if (sk.wraps && !o.ghost) { g.strokeStyle = 'rgba(106,90,53,.6)'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { const t = (i + .5) / 5; g.beginPath(); g.moveTo(neck[0] * t - 8, neck[1] * t); g.lineTo(neck[0] * t + 8, neck[1] * t - 4); g.stroke(); } }
  if (sk.chest && f.armour > 0 && !o.ghost) { g.save(); g.translate(neck[0] * .5, neck[1] * .5); g.rotate(lean * d); g.fillStyle = '#aab4c0'; g.strokeStyle = '#2a3038'; g.lineWidth = 2.5; g.beginPath(); g.roundRect ? g.roundRect(-13, -20, 26, 38, 7) : g.rect(-13, -20, 26, 38); g.fill(); g.stroke(); g.fillStyle = '#e3e9f0'; g.fillRect(-8 + d * 2, -15, 5, 28); g.restore(); }
  st([[0, 0], FL[0], FL[1]], limb, 12.5);
  const hx = hd[0], hyy = hd[1];
  if (sk.hat === 'clown' && !o.ghost) for (let i = 0; i < 7; i++) { const an = -2.6 + i * .52; g.fillStyle = RAIN[i]; g.beginPath(); g.arc(hx + Math.cos(an) * 17 - d * 2, hyy + Math.sin(an) * 17, 10, 0, 7); g.fill(); }
  g.fillStyle = line; g.beginPath(); g.arc(hx, hyy, 21, 0, 7); g.fill();
  g.fillStyle = body; g.beginPath(); g.arc(hx, hyy, 17.5, 0, 7); g.fill();
  if (!o.ghost) {
    g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(hx - d * 5, hyy - 7, 6, 0, 7); g.fill();
    if (sk.wraps) { g.strokeStyle = 'rgba(106,90,53,.6)'; g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(hx - 16, hyy + i * 6); g.lineTo(hx + 16, hyy + i * 6 - 4); g.stroke(); } }
    drawFace(f, sk, hx, hyy, d, body);
  }
  st([sh, FA[0], FA[1]], limb, 11);
  if (f.weapon && !o.ghost) drawWeapon(typeof f.weapon === 'string' ? f.weapon : f.weapon.type, FA[1][0], FA[1][1], Math.atan2(FA[1][1] - FA[0][1], FA[1][0] - FA[0][0]), 1 / Math.max(1, s * .8));
  hand(FA[1], sk.hand || limb);
  g.restore();
  // world positions of the striking limbs (for motion smears)
  const W2 = pt => { let x = pt[0], y = pt[1] - hy; return [f.x + x * s, f.y + y * s]; };
  out.hand = W2(FA[1]); out.foot = W2(FL[1]); out.knee = W2(FL[0]);
  const wa = Math.atan2(FA[1][1] - FA[0][1], FA[1][0] - FA[0][0]); out.tip = [out.hand[0] + Math.cos(wa) * 80 * s, out.hand[1] + Math.sin(wa) * 80 * s];
  return out;
}
function drawFace(f, sk, hx, hy, d, body) {
  const face = sk.face, mood = f.mood;
  if (face === 'ninjamask') { g.save(); g.beginPath(); g.arc(hx, hy, 17.5, 0, 7); g.clip(); g.fillStyle = '#111116'; g.fillRect(hx - 20, hy + 1, 40, 20); g.restore(); }
  if (face === 'bandana') { g.fillStyle = '#d62828'; g.beginPath(); g.moveTo(hx - 16, hy + 3); g.lineTo(hx + 17, hy + 3); g.lineTo(hx + d * 5, hy + 21); g.closePath(); g.fill(); }
  if (face === 'mask') { g.fillStyle = '#8e44ff'; g.beginPath(); g.ellipse(hx + d * 6, hy - 4, 16, 8, 0, 0, 7); g.fill(); }
  const e1 = [hx + d * 2, hy - 4], e2 = [hx + d * 11, hy - 4];
  const blink = f.blinkT < 0 && mood !== 'ko' && mood !== 'wide';
  for (const e of [e1, e2]) {
    if (mood === 'ko') { g.strokeStyle = '#111'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(e[0] - 3.5, e[1] - 3.5); g.lineTo(e[0] + 3.5, e[1] + 3.5); g.moveTo(e[0] + 3.5, e[1] - 3.5); g.lineTo(e[0] - 3.5, e[1] + 3.5); g.stroke(); continue; }
    if (blink) { g.strokeStyle = '#111'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(e[0] - 4, e[1]); g.lineTo(e[0] + 4, e[1]); g.stroke(); continue; }
    const wide = mood === 'wide', rx = wide ? 5.6 : 4.6, ry = wide ? 7 : 6;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(e[0], e[1], rx, ry, 0, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1.6; g.stroke();
    g.fillStyle = '#111'; g.beginPath(); g.arc(e[0] + d * 1.5, e[1] + .6, wide ? 1.9 : 2.6, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(e[0] + d * 2.4, e[1] - .8, .9, 0, 7); g.fill();
  }
  if (mood === 'angry' && !blink) { g.fillStyle = face === 'mask' ? '#8e44ff' : body; g.beginPath(); g.moveTo(e1[0] - 6 * d, e1[1] - 8.5); g.lineTo(e2[0] + 6 * d, e2[1] - 8.5); g.lineTo(hx + d * 6.5, hy - 2.5); g.closePath(); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(e1[0] - 5 * d, e1[1] - 7.5); g.lineTo(hx + d * 6.5, hy - 3); g.lineTo(e2[0] + 5 * d, e2[1] - 7.5); g.stroke(); }
  if (face === 'shades') { g.fillStyle = '#111'; g.beginPath(); g.ellipse(e1[0], e1[1], 6.8, 5.2, 0, 0, 7); g.ellipse(e2[0], e2[1], 6.8, 5.2, 0, 0, 7); g.fill(); g.fillRect(Math.min(e1[0], e2[0]), e1[1] - 2, Math.abs(e2[0] - e1[0]), 3); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(e2[0] - 3.5, e2[1] - 3, 2.5, 2.5); }
  if (face === 'goggles') { g.strokeStyle = '#ff8a1f'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(hx - 17, hy - 5); g.lineTo(hx + 17, hy - 5); g.stroke(); g.fillStyle = 'rgba(34,228,255,.45)'; g.strokeStyle = '#333'; g.lineWidth = 2.4; for (const e of [e1, e2]) { g.beginPath(); g.arc(e[0], e[1], 7, 0, 7); g.fill(); g.stroke(); } }
  if (face === 'patch') { g.fillStyle = '#111'; g.beginPath(); g.ellipse(e2[0], e2[1], 6.6, 7, 0, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(hx - 17 * d, hy - 11); g.lineTo(e2[0], e2[1]); g.lineTo(hx + 17 * d, hy + 2); g.stroke(); }
  if (face === 'tache') { g.fillStyle = '#4a2a12'; g.beginPath(); g.ellipse(hx + d * 4, hy + 7, 6.5, 3, -.3 * d, 0, 7); g.ellipse(hx + d * 12, hy + 7, 6.5, 3, .3 * d, 0, 7); g.fill(); }
  if (face === 'nose') { g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(hx + d * 14, hy + 3, 5.5, 0, 7); g.fill(); }
  const hat = sk.hat;
  if (hat === 'cowboy') { g.fillStyle = '#7a4a1f'; g.beginPath(); g.ellipse(hx, hy - 14, 29, 6, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(hx - 14, hy - 14); g.quadraticCurveTo(hx - 15, hy - 37, hx, hy - 33); g.quadraticCurveTo(hx + 15, hy - 37, hx + 14, hy - 14); g.fill(); g.fillStyle = '#3a220d'; g.fillRect(hx - 14, hy - 20, 28, 5); }
  if (hat === 'ninja' || hat === 'headband') { const c = sk.hatCol || (hat === 'ninja' ? '#d62828' : '#22e4ff'); g.fillStyle = c; g.save(); g.beginPath(); g.arc(hx, hy, 18, 0, 7); g.clip(); g.fillRect(hx - 20, hy - 15, 40, 7); g.restore(); g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(hx - d * 16, hy - 12); g.quadraticCurveTo(hx - d * 28, hy - 14 + Math.sin(T * 9) * 4, hx - d * 38, hy - 4 + Math.sin(T * 9 + 1) * 6); g.moveTo(hx - d * 16, hy - 11); g.quadraticCurveTo(hx - d * 26, hy - 2, hx - d * 34, hy + 8 + Math.sin(T * 8) * 5); g.stroke(); }
  if (hat === 'beanie') { g.fillStyle = '#2f7bff'; g.beginPath(); g.arc(hx, hy - 4, 18.5, Math.PI, 0); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(hx - 19, hy - 8, 38, 6); g.beginPath(); g.arc(hx, hy - 24, 6, 0, 7); g.fill(); }
  if (hat === 'tiara') { g.fillStyle = '#ffd23f'; g.strokeStyle = '#b8860b'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(hx - 13, hy - 13); g.lineTo(hx - 9, hy - 25); g.lineTo(hx - 4, hy - 17); g.lineTo(hx, hy - 30); g.lineTo(hx + 4, hy - 17); g.lineTo(hx + 9, hy - 25); g.lineTo(hx + 13, hy - 13); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ff2fa8'; g.beginPath(); g.arc(hx, hy - 20, 3.4, 0, 7); g.fill(); }
  if (hat === 'helmet' && f.armour > 0) { g.fillStyle = '#aab4c0'; g.strokeStyle = '#2a3038'; g.lineWidth = 2.5; g.beginPath(); g.arc(hx, hy - 2, 20, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fill(); g.stroke(); g.fillRect(hx - 2.5, hy - 22, 5, 14); g.fillStyle = '#e3e9f0'; g.fillRect(hx - d * 11, hy - 15, 5, 10); }
  if (hat === 'crown') { for (let i = 0; i < 6; i++) { g.fillStyle = RAIN[i]; g.beginPath(); g.moveTo(hx - 18 + i * 6, hy - 13); g.lineTo(hx - 15 + i * 6, hy - 36 - (i % 2) * 6); g.lineTo(hx - 12 + i * 6, hy - 13); g.closePath(); g.fill(); } g.fillStyle = '#ffd23f'; g.fillRect(hx - 18, hy - 18, 36, 7); g.strokeStyle = '#000'; g.lineWidth = 1.5; g.strokeRect(hx - 18, hy - 18, 36, 7); }
}

/* ---------- step ---------- */
function updPlayer(dt) {
  const p = G.player; p.t += dt; p.invuln -= dt; p.blinkT -= dt; if (p.blinkT < -.12) p.blinkT = rnd(1.5, 4);
  const prevX = p.x;
  if (p.state === 'attack') {
    const m = p.move, k = p.t / m.dur;
    p.x = lerp(p.sx, p.tx, eout(Math.min(1, k / m.hit)));
    p.air = m.air ? Math.sin(Math.min(1, k / m.hit) * Math.PI * .5) * m.air * (k < m.hit ? 1 : Math.max(0, 1 - (k - m.hit) * 4)) : 0;
    if (!p.hitDone && k >= m.hit) {
      if (m.throw && p.target && !p.target.dead && !p.target.boss) { const t = p.target; t.armour = 0; t.hp = 1; hitEnemy(t, 1, p.dir, { big: true, throwOver: true }); word(t.x, t.y - 170, 'GRAB AND THROW!', '#22e4ff', 44); p.hitDone = true; sfx('big'); G.hitStop = .08; G.shake = 12; }
      else playerHit();
    }
    p.pose = m.keys(Math.min(1, k)); p.mood = 'angry';
    if (k >= 1) { p.state = 'idle'; p.air = 0; }
  } else if (p.state === 'whiff') {
    const k = p.t / .34; p.x = lerp(p.sx, p.tx, eout(Math.min(1, k * 2)));
    p.pose = lp(P(STAND, { fa: [1.6, 1.6], lean: .5, fl: [.6, .1], bl: [-.6, -.2] }), pose(STAND), clamp((k - .5) * 2, 0, 1)); p.mood = 'wide';
    if (k >= 1) p.state = 'idle';
  } else if (p.state === 'hurt') {
    const k = p.t / .35; p.x = lerp(p.sx, p.tx, eout(Math.min(1, k))); p.pose = pose(HURT); p.mood = 'wide'; if (k >= 1) p.state = 'idle';
  } else { const b = Math.sin(T * 4) * .05; p.pose = pose(STAND); p.pose.fa[1] += b; p.pose.ba[1] -= b; p.mood = ''; }
  p.y = GY - p.air;
  if (Math.abs(p.x - prevX) > 4) p.ghosts.push({ x: p.x, y: p.y, pose: p.pose, dir: p.dir, life: .16 });
  for (const gh of p.ghosts) gh.life -= dt; p.ghosts = p.ghosts.filter(gh => gh.life > 0);
  if (p.state === 'idle' && p.queue.length) doTap(p.queue.shift());
}
function step(dt) {
  if (G.hitStop > 0) { G.hitStop -= dt; dt *= .06; }
  if (G.slowT > 0) { G.slowT -= dt; dt *= .4; }
  dt *= G.slow;
  const p = G.player;
  for (const s of taps) { if (G.ended) break; if (p.state === 'idle') doTap(s); else if (p.state === 'attack' && p.queue.length < 2) p.queue.push(s); }
  taps.length = 0;
  updPlayer(dt);
  for (const e of G.enemies) updEnemy(e, dt);
  spacing();
  G.enemies = G.enemies.filter(e => e.alpha > 0 && !(e.dead && Math.abs(e.x - p.x) > W * 1.6));
  for (const b of G.bolts) {
    b.x += b.vx * dt; b.life -= dt;
    if (!b.hero && Math.abs(b.x - p.x) < 26 && p.air < 60) { if (p.state !== 'attack') hurtPlayer(null); b.life = 0; }
    if (b.hero) for (const e of G.enemies) if (!e.dead && Math.abs(e.x - b.x) < 30 * e.scale) { b.life = 0; if (e.boss) jackHit(e, sign(b.vx), { big: true }); else { e.armour = 0; e.hp = 1; hitEnemy(e, 1, sign(b.vx), { big: true }); } break; }
  }
  G.bolts = G.bolts.filter(b => b.life > 0);
  G.cam = lerp(G.cam, p.x, Math.min(1, dt * 7));
  G.zoom = lerp(G.zoom, 1, Math.min(1, dt * 6));
  G.shake = Math.max(0, G.shake - dt * 40); G.flashW = Math.max(0, G.flashW - dt * 2); G.flashR = Math.max(0, G.flashR - dt * 1.6); G.comboPop = Math.max(0, G.comboPop - dt * 5);
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
  SAT = lerp(SAT, G.satT, Math.min(1, dt * 2.5));
  for (const pa of G.parts) { pa.life -= dt; pa.vy += (pa.grav || 0) * dt; pa.x += pa.vx * dt; pa.y += pa.vy * dt; pa.rot += (pa.vr || 0) * dt; if (pa.type === 'puff') { pa.vx *= Math.pow(.1, dt); pa.vy *= Math.pow(.3, dt); } if (pa.type === 'paint' && pa.y > GY + 10) { pa.y = GY + 10; pa.vx = 0; pa.vy = 0; pa.grav = 0; } }
  G.parts = G.parts.filter(pa => pa.life > 0); if (G.parts.length > 700) G.parts.splice(0, G.parts.length - 700);
  for (const f of G.fx) f.t += dt; G.fx = G.fx.filter(f => f.t < f.life);
  for (const d of G.decals) d.a = Math.min(1, d.a + dt * 6);
  levelTick(dt);
}

/* ---------- render ---------- */
const BASEZ = () => W < 900 ? 1.12 : 1.3;
const sx = x => (x - G.cam) * G.zoom * BASEZ() + W / 2;
const sy = y => (y - GY - 30) * G.zoom * BASEZ() + GY + 30;
function render(dt) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#07040f'; g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(DPR * SC, 0, 0, DPR * SC, DPR * OX, DPR * OY);
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
  if (G.mode === 'beast' && BS && (G.scene === 'beast' || G.scene === 'result')) drawBeastWorld(dt);
  else if (G.scene === 'play' || G.scene === 'result') drawWorld(dt); else drawMenu(dt);
  g.restore();
}
function drawWorld(dt) {
  const p = G.player, L = G.level;
  const shx = G.shake ? rnd(-G.shake, G.shake) : 0, shy = G.shake ? rnd(-G.shake, G.shake) : 0;
  g.save();
  const z = G.zoom * BASEZ(); g.translate(W / 2 + shx, GY + 30 + shy); g.scale(z, z); g.translate(-W / 2, -(GY + 30));
  L.theme.draw(G.cam);
  g.save(); g.translate(W / 2 - G.cam, 0);
  // paint decals
  for (const d of G.decals) { if (Math.abs(d.x - G.cam) > W) continue; g.globalAlpha = d.a * .92; g.fillStyle = d.c; for (const [bx, by, r] of d.blobs) { g.beginPath(); if (d.wall) g.arc(d.x + bx, d.y + by * 2, r, 0, 7); else g.ellipse(d.x + bx, d.y + by * .4, r * 1.6, r * .45, 0, 0, 7); g.fill(); } }
  g.globalAlpha = 1;
  // reach markers on the ground
  if (p && !G.ended) { const R = reach(); g.fillStyle = 'rgba(255,255,255,.22)'; for (const s of [-1, 1]) { g.fillRect(p.x + s * R - 2, GY + 6, 4, 18); g.fillRect(p.x + s * R - (s > 0 ? 18 : -2), GY + 22, 16, 3); } }
  for (const e of G.enemies) if (e.dead) { e.pose = pose(e.bounce > 2 ? DOWN : FLAIL); if (e.bounce > 2) e.rot = lerp(e.rot, 0, .2); drawFig(e); }
  for (const e of G.enemies) if (!e.dead) drawEnemy(e);
  if (p) {
    for (const gh of p.ghosts) drawFig({ x: gh.x, y: gh.y, dir: gh.dir, pose: gh.pose, scale: 1 }, { ghost: 'rgba(255,255,255,1)', alpha: gh.life * 2.2 });
    if (!(p.invuln > 0 && p.state !== 'attack' && (T * 14 | 0) % 2)) { const pts = drawFig(p); if (p.state === 'attack') { const m = p.move, k = p.t / m.dur; if (k > m.hit * .4 && k < m.hit + .3) p.trail.push(pts[p.weapon ? 'tip' : m.limb]); if (p.trail.length > 7) p.trail.shift(); } else p.trail.length = 0; }
    drawTrail(p.trail);
  }
  for (const b of G.bolts) { g.strokeStyle = b.hero ? '#22e4ff' : '#ff2fa8'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(b.x - sign(b.vx) * 46, b.y); g.lineTo(b.x, b.y); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); }
  drawFx(); drawParts();
  g.restore();
  if (L.theme.front) L.theme.front(G.cam);
  g.restore();
  // vignette and flashes
  const vg = g.createRadialGradient(W / 2, H * .55, H * .45, W / 2, H * .55, W * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (G.flashR > 0) { g.fillStyle = `rgba(255,30,60,${G.flashR * .5})`; g.fillRect(0, 0, W, H); }
  if (G.flashW > 0) { g.fillStyle = `rgba(255,255,255,${G.flashW})`; g.fillRect(0, 0, W, H); }
  drawHUD(dt);
}
function drawEnemy(e) {
  const p = G.player;
  if (e.spawnT > 0) return;
  let ps;
  if (e.lockT > 0 || e.state === 'stag') ps = pose(HURT);
  else if (e.state === 'wind') { const k = Math.min(1, e.t / e.windT); ps = lp(STAND, e.kind === 'mummy' ? ZOMBIE : WIND, ease(k)); }
  else if (e.state === 'strike') ps = pose(e.weapon && e.weapon !== 'laser' ? P(STRIKE, { fa: [1.1, .9], lean: .45 }) : STRIKE);
  else if (e.state === 'jump') ps = pose(AIRUP);
  else if (e.state === 'aim' || e.state === 'cool') ps = pose(AIM);
  else if (e.kind === 'slider' && e.state === 'walk') ps = pose(P(STAND, { lean: .5, fl: [.9, .2], bl: [-.7, -.2], fa: [2.2, 2.6], ba: [-1.4, -1.8] }));
  else { const w = walkPose(e.ph, e.kind === 'mummy' ? .2 : .18); if (e.kind === 'mummy') { w.fa = [1.5, 1.6]; w.ba = [1.4, 1.5]; } ps = w; }
  e.pose = ps;
  const inRange = Math.abs(e.x - p.x) <= reach() + 26 * e.scale && !G.ended;
  if (e.state === 'wind' || e.state === 'aim') { const k = Math.min(1, e.t / (e.state === 'aim' ? .85 : e.windT)); g.save(); g.globalAlpha = .35 + .4 * k; g.fillStyle = '#ff2a4a'; g.beginPath(); g.ellipse(e.x, GY + 3, 40 * e.scale, 10 * e.scale, 0, 0, 7); g.fill(); g.restore(); }
  drawFig(e); if (e.flash > 0) drawFig(e, { ghost: '#ffffff', alpha: Math.min(1, e.flash * 6) });
  const top = e.y - 170 * e.scale;
  if (e.state === 'wind' || e.state === 'aim') { const k = Math.min(1, e.t / (e.state === 'aim' ? .85 : e.windT)); const sz = 26 + k * 14; g.font = `${sz}px Bungee, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = '#000'; g.strokeText('!', e.x, top - 10); g.fillStyle = k > .7 ? '#ff2a4a' : '#ffd23f'; g.fillText('!', e.x, top - 10); }
  else if (inRange) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(e.x - 9, top + 4); g.lineTo(e.x + 9, top + 4); g.lineTo(e.x, top + 15); g.closePath(); g.fill(); }
  if (e.kind === 'brute' && e.hp > 1) for (let i = 0; i < e.hp; i++) { g.fillStyle = '#ffd23f'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(e.x - (e.hp - 1) * 9 + i * 18, top - 4, 6, 0, 7); g.fill(); g.stroke(); }
  if (e.kind === 'mummy' && e.hp > 1) { g.fillStyle = '#f1e3c0'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(e.x, top + 6, 6, 0, 7); g.fill(); g.stroke(); }
}
function drawTrail(tr) {
  if (tr.length < 2) return;
  g.lineCap = 'round';
  for (let i = 1; i < tr.length; i++) { const k = i / tr.length; g.strokeStyle = `rgba(255,255,255,${.75 * k})`; g.lineWidth = 22 * k; g.beginPath(); g.moveTo(tr[i - 1][0], tr[i - 1][1]); g.lineTo(tr[i][0], tr[i][1]); g.stroke(); }
  for (let i = 1; i < tr.length; i++) { const k = i / tr.length; g.strokeStyle = `rgba(255,210,63,${.9 * k})`; g.lineWidth = 8 * k; g.beginPath(); g.moveTo(tr[i - 1][0], tr[i - 1][1]); g.lineTo(tr[i][0], tr[i][1]); g.stroke(); }
}
function drawFx() {
  for (const f of G.fx) {
    const k = f.t / f.life;
    if (f.type === 'ring') { g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.lineWidth = 8 * (1 - k) + 1; g.beginPath(); g.ellipse(f.x, f.y, lerp(f.r, f.max, eout(k)), lerp(f.r, f.max, eout(k)) * .22, 0, 0, 7); g.stroke(); }
    if (f.type === 'impact') { g.save(); g.translate(f.x, f.y); g.rotate(f.rot); const r = f.r * (.6 + k * .7); g.fillStyle = `rgba(255,255,255,${1 - k})`; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, rr = i % 2 ? r * .38 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); g.fillStyle = `rgba(255,210,63,${1 - k})`; g.beginPath(); g.arc(0, 0, r * .3, 0, 7); g.fill(); g.restore(); }
    if (f.type === 'bolt') { g.lineJoin = 'round'; for (const [w, c] of [[18, f.col + '88'], [7, f.col], [3, '#ffffff']]) { g.strokeStyle = c; g.lineWidth = w * (1 - k * .5); g.beginPath(); f.pts.forEach((pt, i) => i ? g.lineTo(pt[0], pt[1]) : g.moveTo(pt[0], pt[1])); g.stroke(); } }
  }
}
function drawParts() {
  for (const p of G.parts) {
    const k = Math.max(0, p.life / p.max);
    if (p.type === 'word') {
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); const sc = k > .82 ? 1 + (k - .82) * 5 : 1; g.scale(sc, sc); g.globalAlpha = Math.min(1, k * 3);
      g.font = `${p.sz}px Bungee, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = '#000'; g.lineJoin = 'round'; g.strokeText(p.t, 0, 0); g.fillStyle = p.col; g.fillText(p.t, 0, 0); g.restore(); continue;
    }
    g.globalAlpha = Math.min(1, k * 2);
    if (p.type === 'puff') { g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size * (1.6 - k * .6), 0, 7); g.fill(); }
    else if (p.type === 'paint') { g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size, 0, 7); g.fill(); }
    else if (p.type === 'plate') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.col; g.strokeStyle = '#2a3038'; g.lineWidth = 2; g.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * .66); g.strokeRect(-p.size / 2, -p.size / 3, p.size, p.size * .66); g.restore(); }
    else if (p.type === 'star') { g.fillStyle = p.col; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillRect(-p.size, -p.size / 4, p.size * 2, p.size / 2); g.fillRect(-p.size / 4, -p.size, p.size / 2, p.size * 2); g.restore(); }
    else if (p.type === 'streak') { g.fillStyle = p.col; g.fillRect(p.x, p.y, p.size * 6, 2); }
    else { g.fillStyle = p.col; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillRect(-p.size / 2, -p.size / 2, p.size, p.size); g.restore(); }
  }
  g.globalAlpha = 1;
}
function txt(t, x, y, sz, c = '#fff', al = 'left', font = 'Bungee') { g.font = `${font === 'Bungee' ? '' : '700 '}${sz}px ${font === 'Bungee' ? 'Bungee, Impact, sans-serif' : 'Fredoka, sans-serif'}`; g.textAlign = al; g.textBaseline = 'middle'; g.lineWidth = Math.max(4, sz / 4.5); g.strokeStyle = '#000'; g.lineJoin = 'round'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); }
function heartPath(x, y, s) { g.beginPath(); g.moveTo(x, y + 10 * s); g.bezierCurveTo(x - 22 * s, y - 6 * s, x - 11 * s, y - 20 * s, x, y - 9 * s); g.bezierCurveTo(x + 11 * s, y - 20 * s, x + 22 * s, y - 6 * s, x, y + 10 * s); }
function drawHUD(dt) {
  const p = G.player, L = G.level; if (!p) return;
  // hearts
  for (let i = 0; i < maxHearts(); i++) { const full = i < p.hearts, x = 40 + i * 46, y = 42, s = full && G.flashR > 0 && i === p.hearts ? 1.3 : 1; heartPath(x, y, 1.15 * s); g.fillStyle = full ? '#ff3b6b' : 'rgba(0,0,0,.45)'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#000'; g.stroke(); if (full) { g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x - 8, y - 6, 4, 0, 7); g.fill(); } }
  if (p.weapon) { drawWeapon(p.weapon.type, 30, 96, -.15, .75); txt('x' + p.weapon.uses, 112, 100, 20, '#ffd23f', 'left', 'Fredoka'); }
  // progress
  if (G.mode === 'level' && !L.boss) {
    const bw = Math.min(360, W * .3), bx = W / 2 - bw / 2;
    txt(L.title, W / 2, 30, 22, '#ffffff', 'center');
    g.fillStyle = '#000'; g.fillRect(bx - 3, 50, bw + 6, 16); const gr = g.createLinearGradient(bx, 0, bx + bw, 0); RAIN.forEach((c, i) => gr.addColorStop(i / 7, c)); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(bx, 53, bw, 10); g.fillStyle = gr; g.fillRect(bx, 53, bw * Math.min(1, G.kills / G.total), 10);
  } else if (G.mode === 'endless') { txt('ENDLESS', W / 2, 28, 20, '#22e4ff', 'center'); txt(String(G.kills), W / 2, 66, 40, '#ffffff', 'center'); txt('BEST ' + Math.max(S.best || 0, G.kills), W / 2, 100, 16, '#ffd23f', 'center', 'Fredoka'); }
  else if (L.boss && G.jack) { txt('JACK', W / 2, 28, 24, '#ffffff', 'center'); for (let i = 0; i < 7; i++) { const x = W / 2 - 3 * 34 + i * 34, y = 64, on = i >= G.jack.phase; g.save(); g.translate(x, y); g.fillStyle = on ? RAIN[i] : 'rgba(80,70,110,.8)'; g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -16); g.lineTo(10, -2); g.lineTo(6, 13); g.lineTo(-6, 13); g.lineTo(-10, -2); g.closePath(); g.fill(); g.stroke(); g.restore(); } }
  // coins
  G.shownCoins = Math.min(G.runCoins, G.shownCoins);
  const cx = W - 70;
  g.fillStyle = '#ffd23f'; g.strokeStyle = '#8a5a00'; g.lineWidth = 4; g.beginPath(); g.arc(cx - 70, 104, 15, 0, 7); g.fill(); g.stroke();
  txt(String(G.shownCoins), cx - 48, 105, 26, '#ffd23f', 'left');
  for (const c of G.coinFx) {
    c.t += dt; let x, y;
    if (c.t < .35) { c.vy += 1800 * dt; c.x += c.vx * dt; c.y += c.vy * dt; x = sx(c.x); y = sy(c.y); c.sx = x; c.sy = y; }
    else { const k = Math.min(1, (c.t - .35) / .35); x = lerp(c.sx, cx - 70, ease(k)); y = lerp(c.sy, 104, ease(k)); if (k >= 1 && !c.done) { c.done = 1; G.shownCoins += c.v; sfx('coin', 1 + Math.random() * .2); } }
    if (!c.done) { g.fillStyle = '#ffd23f'; g.strokeStyle = '#8a5a00'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 11 * Math.abs(Math.cos(T * 10 + c.vx)) + 2, 11, 0, 0, 7); g.fill(); g.stroke(); }
  }
  G.coinFx = G.coinFx.filter(c => !c.done); if (!G.coinFx.length) G.shownCoins = G.runCoins;
  // combo
  if (G.combo >= 2) { const s = 1 + G.comboPop * .35; g.save(); g.translate(W - 120, H * .38); g.scale(s, s); g.rotate(-.06); txt(String(G.combo), 0, 0, 64, G.combo >= 20 ? '#ff4fb8' : G.combo >= 10 ? '#ffd23f' : '#ffffff', 'center'); txt('COMBO', 0, 44, 20, '#ffffff', 'center'); if (mult() > 1) txt('COINS x' + mult(), 0, 74, 18, '#22e4ff', 'center', 'Fredoka'); g.restore(); }
  // super meter
  const mw = Math.min(320, W * .3), mx = W / 2 - mw / 2, my = H - 34, full = p.superM >= 100;
  g.fillStyle = '#000'; g.fillRect(mx - 4, my - 4, mw + 8, 22);
  const sg = g.createLinearGradient(mx, 0, mx + mw, 0); RAIN.forEach((c, i) => sg.addColorStop(i / 7, c)); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(mx, my, mw, 14); g.fillStyle = full ? sg : '#22e4ff'; g.fillRect(mx, my, mw * p.superM / 100, 14);
  if (full) { g.save(); g.globalAlpha = .5 + .5 * Math.sin(T * 10); txt(G.touch ? 'SUPER READY! TAP IT ↑' : 'SPACE = SUPER!', W / 2, my - 22, 22, '#ffffff', 'center'); g.restore(); }
  else txt('SUPER', W / 2, my - 18, 15, G.superNag > 0 ? '#ff3b6b' : 'rgba(255,255,255,.75)', 'center', 'Fredoka');
  G.superNag = (G.superNag || 0) - dt;
  if (G.padFlash && G.padFlash.t > 0) { G.padFlash.t -= dt; const k = G.padFlash.t / .18, gr = g.createLinearGradient(G.padFlash.side < 0 ? 0 : W, 0, W / 2, 0); gr.addColorStop(0, `rgba(255,255,255,${.22 * k})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(G.padFlash.side < 0 ? 0 : W / 2, 0, W / 2, H); }
  // banner
  if (G.banner) { const b = G.banner, k = b.t / b.max; g.save(); g.globalAlpha = Math.min(1, k * 5, (1 - k) * 10 + .3); g.translate(W / 2, H * .32); const s = 1 + Math.max(0, k - .85) * 3; g.scale(s, s); txt(b.text, 0, 0, 60, b.col, 'center'); if (b.sub) txt(b.sub, 0, 52, 24, '#ffffff', 'center', 'Fredoka'); g.restore(); }
  // tutorial hint
  if (G.tut && !G.ended) {
    const t = G.enemies.filter(e => !e.dead && e.spawnT <= 0).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    if (t) {
      const s = sign(t.x - p.x), inR = Math.abs(t.x - p.x) <= reach() + 26;
      g.save(); g.globalAlpha = inR ? .9 : .45; g.fillStyle = s < 0 ? 'rgba(34,228,255,.18)' : 'rgba(255,47,168,.18)'; g.fillRect(s < 0 ? 0 : W / 2, 0, W / 2, H); g.restore();
      const x = s < 0 ? W * .22 : W * .78, bob = Math.sin(T * 8) * 8;
      txt(inR ? (G.touch ? (s < 0 ? 'TAP LEFT!' : 'TAP RIGHT!') : (s < 0 ? 'PRESS ←' : 'PRESS →')) : 'WAIT FOR IT...', x, H * .5 + bob, inR ? 48 : 30, inR ? '#ffffff' : '#c9cde0', 'center');
      if (inR) txt(G.touch ? 'tap this side of the screen' : 'or tap/click this side', x, H * .5 + 46, 20, '#ffffff', 'center', 'Fredoka');
    }
  }
}
