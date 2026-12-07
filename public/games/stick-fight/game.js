'use strict';
/* Stick Fight: the engine. Fighters, moves, combos, weapons, powers, enemies, effects and the HUD.
   Levels and Jack live in levels.js; menus, story, shop and saving in screens.js. */
const W = 1280, H = 720, GROUND = 620;
const cv = document.getElementById('c'); let g = cv.getContext('2d');
let VW = 1, VH = 1, SC = 1, OX = 0, OY = 0, DPR = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2); VW = innerWidth; VH = innerHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
  SC = Math.min(VW / W, VH / H); OX = (VW - W * SC) / 2; OY = (VH - H * SC) / 2;
}
addEventListener('resize', resize); resize();

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
const sign = v => v < 0 ? -1 : v > 0 ? 1 : 0;
let T = 0; // seconds since start, for wobbles

/* ---------- colour: the world is drawn through col(), which drains colour while SAT < 1 ---------- */
let SAT = 1;
const _cc = new Map();
function col(hex) {
  if (SAT >= .999 || hex[0] !== '#') return hex;
  const s = Math.round(SAT * 40) / 40, k = hex + s;
  let v = _cc.get(k); if (v) return v;
  const n = parseInt(hex.slice(1, 7), 16); const r = n >> 16, gg = n >> 8 & 255, b = n & 255;
  const l = .3 * r + .59 * gg + .11 * b;
  v = `rgb(${Math.round(l + (r - l) * s)},${Math.round(l + (gg - l) * s)},${Math.round(l + (b - l) * s)})`;
  _cc.set(k, v); return v;
}
function shade(hex, f) { // f<0 darker, f>0 lighter
  if (hex[0] !== '#') return '#222';
  const n = parseInt(hex.slice(1, 7), 16); let r = n >> 16, gg = n >> 8 & 255, b = n & 255;
  const m = x => Math.round(f < 0 ? x * (1 + f) : x + (255 - x) * f);
  return '#' + [m(r), m(gg), m(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

/* ---------- sound: small synth, no files ---------- */
const AU = { c: null, on: true, nb: null };
function ac() {
  if (!AU.c) { try { AU.c = new (window.AudioContext || window.webkitAudioContext)(); const n = AU.c.createBuffer(1, AU.c.sampleRate * .6, AU.c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; AU.nb = n; } catch (e) { } }
  if (AU.c && AU.c.state === 'suspended') AU.c.resume();
}
function tone(f1, f2, dur, type, vol) { const c = AU.c, t = c.currentTime, o = c.createOscillator(), gn = c.createGain(); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(gn).connect(c.destination); o.start(t); o.stop(t + dur + .02); }
function noise(dur, freq, vol, typ = 'lowpass') { const c = AU.c, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), gn = c.createGain(); s.buffer = AU.nb; f.type = typ; f.frequency.value = freq; gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(gn).connect(c.destination); s.start(t); s.stop(t + dur); }
let _lastS = {};
function sfx(k) {
  if (!AU.on || !AU.c) return;
  const now = performance.now(); if (_lastS[k] && now - _lastS[k] < 40) return; _lastS[k] = now;
  try {
    switch (k) {
      case 'hit': noise(.12, 1800, .45); tone(180, 60, .1, 'sine', .35); break;
      case 'big': noise(.25, 900, .65); tone(120, 40, .25, 'sine', .55); break;
      case 'swing': noise(.12, 3000, .12, 'highpass'); break;
      case 'jump': tone(300, 620, .12, 'sine', .1); break;
      case 'clang': tone(900, 700, .2, 'triangle', .22); tone(1400, 1100, .15, 'square', .05); break;
      case 'boom': noise(.6, 500, .85); tone(90, 30, .5, 'sine', .6); break;
      case 'zap': tone(1200, 80, .35, 'sawtooth', .14); noise(.3, 4000, .3, 'highpass'); break;
      case 'fire': noise(.4, 1200, .4, 'bandpass'); tone(200, 90, .3, 'sawtooth', .1); break;
      case 'laser': tone(1500, 300, .15, 'square', .08); break;
      case 'coin': tone(990, 990, .08, 'square', .07); setTimeout(() => AU.c && tone(1320, 1320, .12, 'square', .07), 70); break;
      case 'shield': tone(400, 900, .3, 'sine', .2); break;
      case 'buzz': tone(120, 110, .15, 'square', .08); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => AU.c && tone(f, f, .3, 'triangle', .16), i * 130)); break;
      case 'lose': [392, 330, 262].forEach((f, i) => setTimeout(() => AU.c && tone(f, f * .97, .35, 'triangle', .16), i * 180)); break;
      case 'warn': tone(700, 700, .12, 'square', .07); break;
      case 'splash': noise(.4, 1500, .5, 'bandpass'); break;
      case 'roar': noise(.9, 300, .8); tone(90, 55, .9, 'sawtooth', .22); break;
      case 'click': tone(620, 620, .05, 'square', .05); break;
      case 'grab': tone(260, 180, .1, 'triangle', .2); break;
      case 'whoosh': noise(.35, 900, .3, 'bandpass'); break;
    }
  } catch (e) { }
}

/* ---------- input: keyboard + touch buttons ---------- */
const held = {}; const presses = [];
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'crouch', KeyS: 'crouch', KeyJ: 'punch', KeyZ: 'punch', KeyK: 'kick', KeyX: 'kick', KeyL: 'grab', KeyC: 'grab', Digit1: 'p1', Digit2: 'p2', Digit3: 'p3', Digit4: 'p4', KeyU: 'p1', KeyI: 'p2', KeyO: 'p3', KeyP: 'p4', Escape: 'pause', Enter: 'ok' };
let onPress = null; // screens.js hooks this for menus
function press(a) { presses.push({ a, t: performance.now() }); if (onPress) onPress(a); }
addEventListener('keydown', e => {
  const a = KEYS[e.code]; ac(); if (!a) return;
  if (e.target && (e.target.tagName === 'BUTTON') && (a === 'ok' || a === 'jump') && G.scene !== 'play') return; // let buttons click
  e.preventDefault(); if (!e.repeat) press(a); held[a] = true;
});
addEventListener('keyup', e => { const a = KEYS[e.code]; if (a) held[a] = false; });
addEventListener('blur', () => { for (const k in held) held[k] = false; });
document.querySelectorAll('#touch button').forEach(b => {
  const a = b.dataset.a;
  const dn = e => { e.preventDefault(); ac(); held[a] = true; press(a); b.classList.add('dn'); };
  const up = e => { e.preventDefault(); held[a] = false; b.classList.remove('dn'); };
  b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  b.addEventListener('contextmenu', e => e.preventDefault());
});

/* ---------- game state ---------- */
const G = { scene: 'title', fighters: [], projs: [], parts: [], pickups: [], fx: [], player: null, level: null, li: 0, st: {}, floors: [], plats: [], spawnQ: [], spawnT: 0, maxOn: 2, atkTok: 0, runCoins: 0, kos: 0, ending: null, banner: null, paused: false, timeScale: 1, hitStop: 0, shake: 0, satTarget: 0, zeroG: false, airlockOpen: false, dropT: 0, hint: 0 };

/* ---------- particles and words ---------- */
function addP(o) { G.parts.push(Object.assign({ vx: 0, vy: 0, life: .6, max: .6, size: 4, grav: 0, type: 'dot', col: '#fff', rot: 0, vr: 0 }, o)); }
function burst(x, y, n, c, spd = 300, size = 4, life = .5, grav = 600) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = rnd(.3, 1) * spd, l = life * rnd(.6, 1.2); addP({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - spd * .3, life: l, max: l, size: size * rnd(.6, 1.3), col: Array.isArray(c) ? pick(c) : c, grav }); }
}
function dust(x, y, n = 8) { for (let i = 0; i < n; i++) { const l = rnd(.3, .6); addP({ x: x + rnd(-20, 20), y: y - 4, vx: rnd(-160, 160), vy: rnd(-90, -20), life: l, max: l, size: rnd(5, 10), col: 'rgba(220,220,230,.6)', type: 'puff' }); } }
function word(x, y, t, c = '#ffd23f', sz = 40) { G.parts.push({ type: 'word', x: clamp(x, 140, W - 140), y: clamp(y, 120, H - 40), t, col: c, sz, life: .9, max: .9, vx: 0, vy: -50, grav: 0, rot: rnd(-.12, .12), vr: 0 }); }
function num(x, y, n, c = '#fff') { G.parts.push({ type: 'num', x: x + rnd(-10, 10), y, t: String(n), col: c, sz: 22, life: .7, max: .7, vx: rnd(-30, 30), vy: -120, grav: 0, rot: 0, vr: 0 }); }
function banner(text, c = '#ffd23f', t = 1.6) { G.banner = { text, col: c, t, max: t }; }
const POW = ['POW!', 'BAM!', 'WHACK!', 'BOOF!', 'THWACK!'];

/* ---------- the stick man ---------- */
function mkFighter(o) {
  return Object.assign({ x: 640, y: GROUND, vx: 0, vy: 0, dir: 1, onGround: false, onPlat: false, team: 'hero', hp: 100, maxHp: 100, scale: 1, slow: 1, speed: 330, dmgMul: 1, armour: 0, maxArmour: 0, weapon: null, skin: { body: '#9b9ba8' }, act: null, stun: 0, downT: 0, downPending: false, invuln: 0, shield: 0, energy: 50, grabbing: null, grabbedBy: null, holdT: 0, thrown: false, thrower: null, crouch: false, walkP: 0, blinkT: rnd(1, 4), mood: '', dead: false, deadT: 0, alpha: 1, cool: rnd(.6, 1.4), think: 0, sink: 0, mud: false, quick: 0, intent: 0, jumpReq: false, dropT: 0, drift: 0, vine: null, vineCd: 0, hzCd: {}, pose: null, id: Math.random() }, o);
}
const STAND = { fa: [.55, 2.45], ba: [.3, 2.15], fl: [.22, .06], bl: [-.2, -.06], lean: .06 };
const CROUCH = { fa: [.75, 2.3], ba: [.5, 2.1], fl: [1.35, -.45], bl: [.85, -1.05], lean: .35 };
const AIRUP = { fa: [2.3, 2.7], ba: [1.9, 2.4], fl: [1.1, .1], bl: [.2, -.6], lean: .05 };
const AIRDN = { fa: [1.6, 2.2], ba: [1.2, 1.9], fl: [.6, .2], bl: [-.3, -.1], lean: .05 };
const HURT = { fa: [2.6, 3.0], ba: [2.2, 2.8], fl: [.35, .15], bl: [-.45, -.25], lean: -.45 };
const DOWN = { fa: [1.3, 1.5], ba: [1.0, 1.3], fl: [.12, .12], bl: [-.05, 0], lean: 0, rot: -1.45, hy: 10 };
const HOLD = { fa: [1.45, 1.55], ba: [1.35, 1.5], fl: [.3, .1], bl: [-.3, -.1], lean: .15 };
const CAST = { fa: [1.57, 1.57], ba: [1.5, 1.5], fl: [.35, .1], bl: [-.35, -.15], lean: .1 };
const VINE = { fa: [3.05, 3.1], ba: [2.95, 3.05], fl: [.25, .1], bl: [-.15, -.3], lean: 0 };
function legDrop(p) { return Math.max(Math.cos(p.fl[0]) * 27 + Math.cos(p.fl[1]) * 27, Math.cos(p.bl[0]) * 27 + Math.cos(p.bl[1]) * 27, 14); }
function lp(a, b, t) {
  const L = (x, y) => [lerp(x[0], y[0], t), lerp(x[1], y[1], t)];
  return { fa: L(a.fa, b.fa), ba: L(a.ba, b.ba), fl: L(a.fl, b.fl), bl: L(a.bl, b.bl), lean: lerp(a.lean || 0, b.lean || 0, t), rot: lerp(a.rot || 0, b.rot || 0, t), hy: lerp(a.hy ?? legDrop(a), b.hy ?? legDrop(b), t), spin: t < .5 ? a.spin : b.spin };
}
const P = (base, mod) => Object.assign({}, base, mod);
function K(keys) { return t => { for (let i = 1; i < keys.length; i++) if (t <= keys[i].t) { const a = keys[i - 1], b = keys[i]; return lp(a, b, ease((t - a.t) / ((b.t - a.t) || 1))); } const k = keys[keys.length - 1]; return lp(k, k, 0); }; }
const KONST = p => () => lp(p, p, 0);
function walkPose(p) { const s = Math.sin(p), th = .55 * s; return { fa: [.55 - .35 * s, 2.3], ba: [.3 + .35 * s, 2.0], fl: [th, th - .6 * Math.max(0, Math.sin(p - 1.2))], bl: [-th, -th - .6 * Math.max(0, Math.sin(p + 1.94))], lean: .12 }; }

/* ---------- moves ---------- */
const WEAP = {
  sword: { name: 'Sword', dur: .3, dmg: 11, reach: 96, kx: 300, ky: -100, type: 'stun', uses: 12, word: 'SLASH!' },
  axe: { name: 'Axe', dur: .42, dmg: 15, reach: 90, kx: 380, ky: -220, type: 'down', uses: 10, word: 'CHOP!' },
  hammer: { name: 'Big hammer', dur: .6, dmg: 20, reach: 98, kx: 620, ky: -380, type: 'launch', uses: 8, word: 'BONK!' },
  laser: { name: 'Laser gun', dur: .3, uses: 8, shoot: 1 },
  bomb: { name: 'Bouncy bomb', dur: .4, uses: 3, toss: 1 }
};
const SWING = K([{ t: 0, fa: [3.0, 3.3], ba: [.3, 2.0], fl: [.2, .05], bl: [-.25, -.1], lean: -.1 }, { t: .45, fa: [1.1, .9], ba: [.3, 2], fl: [.35, .05], bl: [-.3, -.1], lean: .35 }, { t: .7, fa: [1.1, .9], ba: [.3, 2], fl: [.35, .05], bl: [-.3, -.1], lean: .35 }, P(STAND, { t: 1 })]);
const ACTS = {
  punch: { dur: .26, keys: K([P(STAND, { t: 0 }), P(STAND, { t: .3, fa: [1.6, 1.6], ba: [.2, 2.3], lean: .22 }), P(STAND, { t: .65, fa: [1.6, 1.6], ba: [.2, 2.3], lean: .22 }), P(STAND, { t: 1 })]), hit: { t0: .25, t1: .65, x: 8, y: -100, w: 52, h: 28, dmg: 6, kx: 200, ky: -60, type: 'stun', stun: .3, height: 'high' }, pow: 1 },
  kick: { dur: .36, keys: K([P(STAND, { t: 0 }), { t: .35, fa: [.9, 2.3], ba: [-.5, 1.4], fl: [1.62, 1.62], bl: [-.12, -.05], lean: -.3 }, { t: .7, fa: [.9, 2.3], ba: [-.5, 1.4], fl: [1.62, 1.62], bl: [-.12, -.05], lean: -.3 }, P(STAND, { t: 1 })]), hit: { t0: .3, t1: .7, x: 10, y: -74, w: 60, h: 30, dmg: 8, kx: 320, ky: -120, type: 'stun', stun: .35, height: 'mid' }, pow: 1 },
  lowPunch: { dur: .26, crouch: 1, keys: K([P(CROUCH, { t: 0 }), P(CROUCH, { t: .3, fa: [.9, .9], lean: .45 }), P(CROUCH, { t: .65, fa: [.9, .9], lean: .45 }), P(CROUCH, { t: 1 })]), hit: { t0: .25, t1: .65, x: 5, y: -60, w: 54, h: 30, dmg: 6, kx: 180, ky: -40, type: 'stun', stun: .3, height: 'low' }, word: 'LOW PUNCH!' },
  sweep: { dur: .48, crouch: 1, keys: K([P(CROUCH, { t: 0 }), { t: .35, fa: [.2, .6], ba: [.4, .9], fl: [1.55, 1.6], bl: [1.25, -1.35], lean: .55 }, { t: .7, fa: [.2, .6], ba: [.4, .9], fl: [1.55, 1.6], bl: [1.25, -1.35], lean: .55 }, P(CROUCH, { t: 1 })]), hit: { t0: .3, t1: .7, x: 0, y: -32, w: 80, h: 32, dmg: 7, kx: 120, ky: -220, type: 'down', height: 'low' }, word: 'SWEEP!' },
  roundhouse: { dur: .5, keys: K([P(STAND, { t: 0 }), P(STAND, { t: .22, spin: 1, lean: -.1, fl: [.6, .2] }), { t: .45, fa: [.4, 1.2], ba: [-.7, .6], fl: [2.25, 2.3], bl: [-.2, -.1], lean: -.55 }, { t: .75, fa: [.4, 1.2], ba: [-.7, .6], fl: [2.25, 2.3], bl: [-.2, -.1], lean: -.55 }, P(STAND, { t: 1 })]), hit: { t0: .4, t1: .75, x: -45, y: -132, w: 140, h: 62, dmg: 12, kx: 480, ky: -280, type: 'launch', height: 'high', both: 1 }, word: 'ROUNDHOUSE!' },
  faceSlap: { dur: .55, keys: K([P(STAND, { t: 0 }), { t: .25, fa: [2.7, 3.0], ba: [1.6, 1.6], fl: [.3, .1], bl: [-.3, -.1], lean: .15 }, { t: .55, fa: [1.3, .8], ba: [1.6, 1.6], fl: [.3, .1], bl: [-.3, -.1], lean: .28 }, { t: .75, fa: [1.3, .8], ba: [1.6, 1.6], fl: [.3, .1], bl: [-.3, -.1], lean: .28 }, P(STAND, { t: 1 })]), hit: { t0: .45, t1: .7, x: 8, y: -122, w: 56, h: 40, dmg: 10, kx: 260, ky: -40, type: 'stun', stun: .8, height: 'high' }, word: 'SLAP!', wcol: '#ff5fb8' },
  knee: { dur: .45, keys: K([P(STAND, { t: 0 }), { t: .4, fa: [1.5, .7], ba: [1.3, .6], fl: [2.05, .45], bl: [-.1, 0], lean: .38 }, { t: .7, fa: [1.5, .7], ba: [1.3, .6], fl: [2.05, .45], bl: [-.1, 0], lean: .38 }, P(STAND, { t: 1 })]), hit: { t0: .35, t1: .7, x: 8, y: -116, w: 50, h: 52, dmg: 13, kx: 300, ky: -330, type: 'launch', height: 'high' }, word: 'KNEE!' },
  grab: { dur: .3, keys: K([P(STAND, { t: 0 }), P(HOLD, { t: .5 }), P(HOLD, { t: 1 })]), ev: [[.45, f => tryGrab(f)]] },
  throw: { dur: .45, keys: K([P(HOLD, { t: 0 }), { t: .45, fa: [2.9, 3.1], ba: [2.8, 3.0], fl: [.4, .1], bl: [-.4, -.2], lean: -.35 }, P(STAND, { t: 1 })]), ev: [[.4, f => doThrow(f)]] },
  gslam: { dur: .5, air: 1, keepV: 1, untilLand: 1, keys: KONST({ fa: [.15, .05], ba: [-.1, 0], fl: [1.5, .4], bl: [1.0, -.2], lean: .35 }), onStart: f => { f.vy = -260; f.vx *= .3; }, tick: (f, a) => { if (a.t > .12) f.vy = 1300; }, onLand: f => { shock(f, 135, 12, 'launch', -380); word(f.x, f.y - 120, 'SLAM!', '#ffd23f', 52); } },
  kslam: { dur: .5, air: 1, keepV: 1, untilLand: 1, keys: KONST({ fa: [2.5, 2.9], ba: [2.2, 2.7], fl: [.75, .75], bl: [-.5, -1.3], lean: -.35 }), onStart: f => { f.vx = f.dir * 620; f.vy = -200; }, tick: (f, a) => { if (a.t > .1) f.vy = 950; }, hit: { t0: 0, t1: 1, x: 6, y: -64, w: 56, h: 64, dmg: 12, kx: 420, ky: -260, type: 'launch', height: 'mid' }, onLand: f => { shock(f, 70, 6, 'stun', -150); }, word: 'KICK SLAM!' },
  bslam: { dur: .5, air: 1, keepV: 1, untilLand: 1, keys: KONST({ fa: [2.4, 2.7], ba: [2.0, 2.4], fl: [.3, .1], bl: [-.3, -.1], lean: 1.45 }), onStart: f => { f.vy = -300; f.vx = f.dir * 360; }, tick: (f, a) => { if (a.t > .12) f.vy = 1000; }, hit: { t0: 0, t1: 1, x: -10, y: -92, w: 112, h: 92, dmg: 12, kx: 250, ky: -200, type: 'down', height: 'mid' }, onLand: f => { shock(f, 105, 14, 'down', -250); f.downT = .35; word(f.x, f.y - 110, 'BODY SLAM!', '#ff8a1f', 46); } },
  swing: { dur: .4, keys: SWING },
  shoot: { dur: .3, keys: K([P(STAND, { t: 0 }), P(CAST, { t: .3, ba: [.3, 2.1] }), P(CAST, { t: .8, ba: [.3, 2.1] }), P(STAND, { t: 1 })]), ev: [[.3, f => fireLaser(f)]] },
  toss: { dur: .4, keys: K([P(STAND, { t: 0 }), { t: .35, fa: [3.0, 3.1], ba: [.3, 2], fl: [.2, .05], bl: [-.3, -.1], lean: -.2 }, { t: .65, fa: [1.8, 1.6], ba: [.3, 2], fl: [.35, .05], bl: [-.3, -.1], lean: .25 }, P(STAND, { t: 1 })]), ev: [[.55, f => tossBomb(f)]] },
  cast: { dur: .4, keys: K([P(STAND, { t: 0 }), P(CAST, { t: .3 }), P(CAST, { t: .8 }), P(STAND, { t: 1 })]) },
  getup: { dur: .4, keys: K([P(DOWN, { t: 0 }), P(CROUCH, { t: .6 }), P(STAND, { t: 1 })]) },
  // Jack's moves
  bpunch: { dur: .55, keys: K([P(STAND, { t: 0 }), P(STAND, { t: .4, fa: [2.6, 2.9], lean: -.1 }), P(STAND, { t: .6, fa: [.95, .95], lean: .45 }), P(STAND, { t: .8, fa: [.95, .95], lean: .45 }), P(STAND, { t: 1 })]), hit: { t0: .55, t1: .8, x: 5, y: -58, w: 58, h: 56, dmg: 7, kx: 520, ky: -360, type: 'launch' } },
  bstomp: { dur: .9, keys: K([P(STAND, { t: 0 }), { t: .45, fl: [1.9, 1.2], bl: [-.1, 0], fa: [2.4, 2.8], ba: [2.2, 2.6], lean: -.15 }, P(STAND, { t: .58, fl: [.3, .1] }), P(STAND, { t: 1 })]), ev: [[.55, f => jackStomp(f)]] },
  bcharge: { dur: 1.35, keepV: 1, keys: K([P(STAND, { t: 0 }), P(CROUCH, { t: .25, fa: [.4, .6], ba: [.2, .4] }), { t: .32, fa: [.9, 1.1], ba: [.7, .9], fl: [.6, .1], bl: [-.6, -.3], lean: .55 }, { t: .95, fa: [.9, 1.1], ba: [.7, .9], fl: [.6, .1], bl: [-.6, -.3], lean: .55 }, P(STAND, { t: 1 })]), tick: (f, a) => jackCharge(f, a), hit: { t0: .3, t1: .95, x: -10, y: -64, w: 58, h: 64, dmg: 8, kx: 650, ky: -420, type: 'launch' } },
  bblast: { dur: .8, keys: K([P(STAND, { t: 0 }), P(CAST, { t: .4 }), P(CAST, { t: .85 }), P(STAND, { t: 1 })]), ev: [[.45, f => jackBlast(f)]] }
};

function startAct(f, name, extra) {
  const d = ACTS[name]; if (!d) return;
  f.act = Object.assign({ name, def: d, t: 0, dur: d.dur * (f.slow || 1), hitSet: new Set(), ev: {}, landed: false }, extra || {});
  if (d.onStart) d.onStart(f, f.act);
  if (name !== 'getup' && name !== 'cast' && name !== 'grab') sfx('swing');
}
function weaponAttack(f) {
  const w = f.weapon, d = WEAP[w.type];
  if (d.shoot) startAct(f, 'shoot');
  else if (d.toss) startAct(f, 'toss');
  else startAct(f, 'swing', { dur: d.dur * (f.slow || 1), hit: { t0: .3, t1: .65, x: 0, y: -142, w: d.reach, h: 132, dmg: d.dmg, kx: d.kx, ky: d.ky, type: d.type, stun: .4, height: 'mid' }, word: d.word });
  if (f.team === 'hero') { w.uses--; }
}
function breakWeaponIfEmpty(f) { if (f.weapon && f.weapon.uses <= 0) { burst(f.x + f.dir * 30, f.y - 90, 10, ['#ffffff', '#c9d1d9'], 220, 3); word(f.x, f.y - 150, 'BROKEN!', '#c9d1d9', 30); f.weapon = null; } }

function hb(f) { const s = f.scale; const crouched = (f.crouch && !f.act) || (f.act && f.act.def.crouch); const h = (f.downT > 0 ? 34 : crouched ? 86 : 122) * s; return { x: f.x - 19 * s, y: f.y - h + f.sink, w: 38 * s, h }; }
function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
function foes(a, b) { if (a.team === b.team) return false; return a.team === 'hero' || b.team === 'hero' || a.team === 'mummy' || b.team === 'mummy'; }
function alive(f) { return !f.dead && G.fighters.includes(f); }

function doHits(f, a, h) {
  const s = f.scale;
  const rx = f.dir > 0 ? f.x + h.x * s : f.x - (h.x + h.w) * s;
  const r = { x: rx, y: f.y + h.y * s, w: h.w * s, h: h.h * s };
  for (const t of G.fighters) {
    if (t === f || t.dead || a.hitSet.has(t) || !foes(f, t) || t.downT > 0) continue;
    if (h.height === 'high' && ((t.crouch && !t.act) || (t.act && t.act.def.crouch))) continue;
    if (!overlap(r, hb(t))) continue;
    a.hitSet.add(t);
    const dx = h.both ? (sign(t.x - f.x) || f.dir) : f.dir;
    if (hurt(t, h.dmg * f.dmgMul, dx, h.kx, h.ky, h.type, h.stun, f) && f.team === 'hero' && a.hitSet.size === 1) {
      const wd = a.word || a.def.word;
      if (wd) word(t.x, t.y - 150 * t.scale, wd, a.def.wcol || '#ffd23f', 42);
      else if (a.def.pow && Math.random() < .3) word(t.x, t.y - 140 * t.scale, pick(POW), '#ffffff', 30);
    }
  }
}

function hurt(t, dmg, dx, kx = 200, ky = -80, type = 'stun', stun = .3, src = null) {
  if (t.dead || t.invuln > 0 || G.ending) return false;
  const bx = t.x, by = t.y - 70 * t.scale;
  if (t.shield > 0) { sfx('clang'); burst(bx, by, 8, '#22e4ff', 260); t.vx = dx * 120; return false; }
  if (t.armour > 0) {
    t.armour -= dmg; dmg *= .35; sfx('clang'); burst(bx, by, 6, ['#c9d1d9', '#ffffff'], 300, 3);
    if (t.armour <= 0) { t.armour = 0; armourOff(t); }
  } else sfx(dmg >= 12 ? 'big' : 'hit');
  t.hp -= dmg; num(bx, by - 40 * t.scale, Math.max(1, Math.round(dmg)), t.team === 'hero' ? '#ff6b6b' : '#ffffff');
  burst(bx, by, dmg >= 12 ? 14 : 8, ['#ffffff', '#ffd23f', t.team === 'hero' ? '#ff6b6b' : '#ff2fa8'], dmg >= 12 ? 420 : 300, 4, .4, 500);
  G.hitStop = Math.max(G.hitStop, dmg >= 12 ? .075 : .04); G.shake = Math.max(G.shake, dmg >= 12 ? 8 : 3);
  if (src && src.team === 'hero' && src !== t) src.energy = Math.min(100, src.energy + 5);
  if (t.boss) { t.flashT = .12; onBossHurt(t); if (t.hp <= 0) ko(t, dx); return true; }
  if (t.weapon && !t.boss && (type !== 'stun' || dmg >= 10)) dropWeapon(t, dx);
  if (t.grabbedBy) { t.grabbedBy.grabbing = null; t.grabbedBy = null; }
  if (t.grabbing) { t.grabbing.grabbedBy = null; t.grabbing = null; }
  t.act = null; t.mood = 'wide';
  if (t.hp <= 0) { ko(t, dx); return true; }
  const big = t.scale > 1.2;
  t.vx = dx * kx * (big ? .5 : 1);
  if (ky) { t.vy = ky * (big ? .6 : 1); if (ky < -150) t.onGround = false; }
  if (type === 'stun') t.stun = Math.max(t.stun, stun * (big ? .6 : 1));
  else if (type === 'down' || type === 'launch') { if (big && Math.random() < .5) t.stun = .5; else { t.downPending = true; t.stun = .18; } }
  if (t.team === 'hero') t.invuln = .35;
  return true;
}
function armourOff(t) {
  word(t.x, t.y - 160 * t.scale, 'ARMOUR OFF!', '#c9d1d9', 34);
  for (let i = 0; i < 4; i++) addP({ type: 'plate', x: t.x + rnd(-14, 14), y: t.y - rnd(60, 120) * t.scale, vx: rnd(-260, 260), vy: rnd(-520, -260), grav: 1400, life: 1.2, max: 1.2, size: 12 * t.scale, col: '#aab4c0', rot: rnd(0, 6), vr: rnd(-12, 12) });
}
function dropWeapon(t, dx) { G.pickups.push({ kind: t.weapon.type, uses: t.team === 'hero' ? t.weapon.uses : WEAP[t.weapon.type].uses, x: t.x, y: t.y - 90 * t.scale, vx: dx * 260, vy: -460, landed: false, chute: false, life: 14 }); t.weapon = null; }
function ko(t, dx) {
  t.dead = true; t.hp = 0; t.mood = 'ko'; t.act = null; t.vx = dx * (t.boss ? 0 : 520); t.vy = t.boss ? 0 : -620; t.onGround = false; t.shield = 0;
  if (t.boss) { jackDown(t); return; }
  if (t.team === 'army') {
    G.kos++; G.runCoins++; sfx('coin'); addP({ type: 'coin', x: t.x, y: t.y - 100 * t.scale, vx: 0, vy: -240, grav: 0, life: .9, max: .9, size: 14 });
    word(t.x, t.y - 170 * t.scale, pick(['K.O.!', 'KNOCKOUT!', 'BYE BYE!']), '#22e4ff', 46);
    if (Math.random() < .14) G.pickups.push({ kind: 'heart', x: t.x, y: t.y - 60, vx: 0, vy: -300, landed: false, life: 12 });
  } else if (t.team === 'mummy') word(t.x, t.y - 150, 'BACK TO BED!', '#f1e3c0', 34);
  if (t.team === 'hero') { t.vx = dx * 300; loseLevel(); }
}

/* ---------- grab and throw ---------- */
function tryGrab(f) {
  if (f.grabbing) return;
  let best = null, bd = 1e9;
  for (const t of G.fighters) {
    if (t === f || t.dead || !foes(f, t) || t.downT > 0 || t.grabbedBy) continue;
    const dx = (t.x - f.x) * f.dir, dy = Math.abs(t.y - f.y);
    if (dx > -10 && dx < 78 * f.scale + 10 * t.scale && dy < 70 && dx < bd) { best = t; bd = dx; }
  }
  if (!best) return;
  if (best.boss || best.scale > f.scale * 1.3) { word(best.x, best.y - 160 * best.scale, 'TOO BIG!', '#ffffff', 32); return; }
  f.grabbing = best; best.grabbedBy = f; best.act = null; best.stun = 0; f.holdT = 1.6; sfx('grab');
  if (f.team === 'hero') word(best.x, best.y - 150, 'GRAB!', '#22e4ff', 30);
}
function doThrow(f) {
  const t = f.grabbing; if (!t) return;
  f.grabbing = null; t.grabbedBy = null;
  t.vx = f.dir * 880; t.vy = -540; t.onGround = false; t.thrown = true; t.thrower = f; t.stun = 0; t.dir = -f.dir; t.mood = 'wide';
  sfx('whoosh'); if (f.team === 'hero') word(f.x + f.dir * 60, f.y - 150, 'THROW!', '#ffd23f', 40);
}
function shock(f, r, dmg, type, ky) {
  dust(f.x, f.y, 16); G.shake = Math.max(G.shake, 9); sfx('big');
  G.fx.push({ type: 'ring', x: f.x, y: f.y, r: 10, max: r, life: .3, t: 0 });
  for (const t of G.fighters) {
    if (t === f || t.dead || !foes(f, t) || t.downT > 0) continue;
    if (Math.abs(t.x - f.x) < r && Math.abs(t.y - f.y) < 70) hurt(t, dmg * f.dmgMul, sign(t.x - f.x) || 1, 260, ky, type, .5, f);
  }
}

/* ---------- powers ---------- */
const POWERS = [null, { name: 'Fire blast', cost: 25 }, { name: 'Lightning', cost: 45 }, { name: 'Super jump', cost: 20 }, { name: 'Shield', cost: 35 }];
function usePower(f, n) {
  const p = POWERS[n]; if (!p) return;
  const free = !f.act && f.stun <= 0 && f.downT <= 0 && !f.grabbedBy && !f.dead;
  if (!free || f.energy < p.cost || (n === 3 && !f.onGround)) { sfx('buzz'); G.energyFlash = .4; return; }
  f.energy -= p.cost;
  if (n === 1) { startAct(f, 'cast'); sfx('fire'); G.projs.push({ kind: 'fire', x: f.x + f.dir * 50, y: f.y - 88, vx: f.dir * 760, vy: 0, r: 20, team: 'hero', src: f, dmg: 20, life: 1.6 }); word(f.x, f.y - 150, 'FIRE BLAST!', '#ff8a1f', 38); }
  if (n === 2) {
    startAct(f, 'cast'); sfx('zap'); word(f.x, f.y - 150, 'LIGHTNING!', '#ffe14d', 42);
    const ts = G.fighters.filter(t => !t.dead && foes(f, t)).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x)).slice(0, 3);
    for (const t of ts) { boltFx(t.x, t.y - 60 * t.scale); hurt(t, 25, sign(t.x - f.x) || 1, 150, -200, 'stun', 1.1, f); }
    if (!ts.length) boltFx(f.x + f.dir * 200, GROUND);
    G.flash = .25;
  }
  if (n === 3) { f.vy = -1500; f.onGround = false; f.superJ = true; sfx('jump'); dust(f.x, f.y, 14); word(f.x, f.y - 150, 'SUPER JUMP!', '#22e4ff', 40); }
  if (n === 4) { f.shield = 4; sfx('shield'); word(f.x, f.y - 150, 'SHIELD!', '#22e4ff', 40); }
}
function boltFx(x, y) { const pts = []; let px = x + rnd(-60, 60); for (let yy = -20; yy < y; yy += 40) { pts.push([px, yy]); px += rnd(-28, 28); } pts.push([x, y]); G.fx.push({ type: 'bolt', pts, life: .35, t: 0 }); burst(x, y, 14, ['#ffe14d', '#ffffff', '#22e4ff'], 380, 4, .5); }
function fireLaser(f) { sfx('laser'); G.projs.push({ kind: 'bolt', x: f.x + f.dir * 58 * f.scale, y: f.y - 88 * f.scale, vx: f.dir * 1150, vy: 0, r: 7, team: f.team, src: f, dmg: 9, life: 1.2 }); }
function tossBomb(f) { G.projs.push({ kind: 'bomb', x: f.x + f.dir * 30, y: f.y - 120, vx: f.dir * 560, vy: -520, r: 12, team: f.team, src: f, fuse: 1.7, life: 5 }); }

/* ---------- surfaces ---------- */
function landSurface(x, prevY, y, drop) {
  let best = null;
  for (const s of G.floors) if (x >= s.x1 && x <= s.x2 && prevY <= s.y + 3 && y >= s.y && (!best || s.y < best.y)) best = { y: s.y, plat: false, s };
  if (!drop) for (const s of G.plats) if (x >= s.x1 && x <= s.x2 && prevY <= s.y + 3 && y >= s.y && (!best || s.y < best.y)) best = { y: s.y, plat: true, s };
  return best;
}
function supportAt(x, y) { for (const s of G.floors) if (x >= s.x1 && x <= s.x2 && Math.abs(s.y - y) < 8) return true; for (const s of G.plats) if (x >= s.x1 && x <= s.x2 && Math.abs(s.y - y) < 8) return true; return false; }
function safeX(pref) { let best = 640, bd = 1e9; for (const s of G.floors) { const x = clamp(pref, s.x1 + 40, s.x2 - 40); const d = Math.abs(x - pref); if (s.x2 - s.x1 > 100 && d < bd) { bd = d; best = x; } } return best; }

/* ---------- fighter update ---------- */
function updateFighter(f, dt) {
  const L = G.level;
  f.invuln = Math.max(0, f.invuln - dt); f.shield = Math.max(0, f.shield - dt); f.vineCd -= dt; f.dropT -= dt;
  for (const k in f.hzCd) f.hzCd[k] -= dt;
  if (f.team === 'hero' && !f.dead) f.energy = Math.min(100, f.energy + 2.5 * dt);
  f.blinkT -= dt; if (f.blinkT < -.12) f.blinkT = rnd(1.5, 4.5);
  if (f.dead) { f.deadT += f.onGround ? dt : dt * .3; if (f.deadT > .9) f.alpha = Math.max(0, f.alpha - dt * 2); }

  // control
  if (!f.dead) {
    if (f.team === 'hero') playerControl(f, dt);
    else if (f.boss) bossControl(f, dt);
    else aiControl(f, dt);
  } else f.intent = 0;
  if (f.stun > 0) f.stun -= dt;
  if (f.downT > 0 && f.onGround) { f.downT -= dt; if (f.downT <= 0) { startAct(f, 'getup'); f.invuln = Math.max(f.invuln, .45); } }
  if (f.downPending && f.onGround && f.stun <= 0) { f.downPending = false; f.downT = f.team === 'hero' ? .6 : .9; }

  // action
  if (f.act) {
    const a = f.act, d = a.def; a.t += dt;
    const ft = Math.min(1, a.t / a.dur);
    if (d.ev) for (const [et, fn] of d.ev) if (ft >= et && !a.ev[et]) { a.ev[et] = 1; fn(f, a); }
    if (d.tick) d.tick(f, a, dt);
    const h = a.hit || d.hit;
    if (h && f.act === a && ft >= h.t0 && ft <= h.t1) doHits(f, a, h);
    if (f.act === a) {
      if (d.untilLand) { if (f.onGround && a.t > .08) { f.act = null; if (d.onLand) d.onLand(f, a); } else if (a.t > 1.6) f.act = null; }
      else if (a.t >= a.dur) { f.act = null; if (a.name === 'swing' || a.name === 'shoot' || a.name === 'toss') breakWeaponIfEmpty(f); }
    }
  }
  if (f.grabbing) { f.holdT -= dt; if (f.holdT <= 0 || f.grabbing.dead) { if (f.grabbing) f.grabbing.grabbedBy = null; f.grabbing = null; } }

  physics(f, dt);

  // thrown bodies hit their friends
  if (f.thrown) {
    for (const o of G.fighters) if (o !== f && !o.dead && o.team === f.team && o.downT <= 0 && overlap(hb(f), hb(o))) { hurt(o, 10, sign(f.vx) || 1, 380, -300, 'launch', .5, f.thrower); word(o.x, o.y - 150, 'CRASH!', '#ff8a1f', 36); }
    if (f.onGround) { f.thrown = false; if (!f.dead) { f.invuln = 0; hurt(f, 12 * (f.thrower ? f.thrower.dmgMul : 1), sign(f.vx) || 1, 120, -120, 'down', .5, f.thrower); } }
  }

  // pose and mood
  let pose;
  if (f.vine) pose = lp(VINE, VINE, 0);
  else if (f.grabbedBy) pose = lp(HURT, HURT, 0);
  else if (f.dead) pose = f.onGround ? lp(DOWN, DOWN, 0) : lp(HURT, HURT, 0);
  else if (f.act) pose = f.act.def.keys ? f.act.def.keys(Math.min(1, f.act.t / f.act.dur)) : lp(STAND, STAND, 0);
  else if (f.downT > 0) pose = lp(DOWN, DOWN, 0);
  else if (f.stun > 0 || f.thrown) pose = lp(HURT, HURT, 0);
  else if (f.grabbing) pose = lp(HOLD, HOLD, 0);
  else if (!f.onGround) pose = f.vy < 0 ? lp(AIRUP, AIRUP, 0) : lp(AIRDN, AIRDN, 0);
  else if (f.crouch) pose = lp(CROUCH, CROUCH, 0);
  else if (Math.abs(f.vx) > 40) { f.walkP += dt * Math.abs(f.vx) / 26 / f.scale; const w = walkPose(f.walkP); pose = lp(w, w, 0); }
  else { const b = Math.sin(T * 3 + f.id * 9) * .04; pose = lp(STAND, STAND, 0); pose.fa[1] += b; pose.ba[1] -= b; }
  f.pose = pose;
  if (f.dead) f.mood = 'ko';
  else if (f.stun > 0 || f.downT > 0 || f.thrown || f.grabbedBy) f.mood = 'wide';
  else if (f.act && f.act.name !== 'getup' || f.team === 'army' || f.team === 'mummy') f.mood = 'angry';
  else f.mood = '';
}

function physics(f, dt) {
  const L = G.level;
  if (f.grabbedBy) { const gb = f.grabbedBy; f.x = gb.x + gb.dir * 44 * gb.scale; f.y = gb.y - 18; f.vx = f.vy = 0; f.onGround = false; f.drift = 0; return; }
  if (f.vine) { vinePhysics(f, dt); return; }
  const grav = 2300 * (L.grav || 1) * (G.zeroG ? .12 : 1);
  const mud = f.mud ? .45 : 1, qs = f.quick > 0 ? .35 : 1;
  const controlled = !f.dead && f.stun <= 0 && f.downT <= 0 && !f.thrown && !(f.act && f.act.def.keepV);
  if (controlled) {
    let target = f.intent * f.speed * mud * qs * (f.crouch ? 0 : 1);
    if (f.act && f.onGround) target = 0;
    const accel = f.onGround ? (L.ice ? 900 : 4200) : 1700;
    const diff = target - f.vx, mx = accel * dt; f.vx += clamp(diff, -mx, mx);
  } else if (!(f.act && f.act.def.keepV)) {
    if (f.onGround) f.vx *= Math.pow(L.ice ? .5 : .015, dt); else f.vx *= Math.pow(.75, dt);
  }
  f.vy = Math.min(f.vy + grav * dt, 1600);
  const prevY = f.y;
  f.x += (f.vx + f.drift) * dt; f.y += f.vy * dt; f.drift = 0;
  // walls
  if (L.walls) {
    const lw = 34 * f.scale, rw = G.airlockOpen ? 1e9 : W - 34 * f.scale;
    if (f.x < lw) { f.x = lw; if (f.vx < -300 && (f.thrown || f.dead)) { f.vx = -f.vx * .35; G.shake = Math.max(G.shake, 4); } else f.vx = Math.max(0, f.vx); }
    if (f.x > rw) { f.x = rw; if (f.vx > 300 && (f.thrown || f.dead)) { f.vx = -f.vx * .35; G.shake = Math.max(G.shake, 4); } else f.vx = Math.min(0, f.vx); }
  }
  if (f.y < -400) { f.y = -400; f.vy = Math.max(0, f.vy); }
  if (L.ceil && f.y - 122 * f.scale < L.ceil && !f.dead) { f.y = L.ceil + 122 * f.scale; if (f.vy < 0) f.vy = 0; }
  const was = f.onGround;
  f.onGround = false; f.onPlat = false; f.surf = null;
  if (f.vy >= 0) {
    const s = landSurface(f.x, prevY, f.y, f.dropT > 0 || f.dead && f.y > GROUND);
    if (s) {
      f.y = s.y; if (!was && f.vy > 600) { dust(f.x, f.y, 6); }
      if (f.superJ) { f.superJ = false; shock(f, 150, 15, 'launch', -420); }
      f.vy = 0; f.onGround = true; f.onPlat = s.plat; f.surf = s.s;
    }
  }
  if (f.y > H + 160) fellOut(f);
}
function fellOut(f) {
  if (f.dead) { f.alpha = 0; return; }
  if (f.team === 'hero') {
    if (G.ending) { respawn(f); return; }
    f.hp -= 25; word(640, 300, 'OOPS!', '#ff6b6b', 60); sfx('lose');
    if (f.hp <= 0) { f.hp = 0; ko(f, 1); f.alpha = 0; return; }
    respawn(f);
  } else if (f.boss) { f.x = 640; f.y = -100; f.vy = 0; }
  else { f.dead = true; f.alpha = 0; if (f.team === 'army') { G.kos++; G.runCoins++; sfx('coin'); word(clamp(f.x, 100, W - 100), 560, 'OUT!', '#22e4ff', 44); } }
}
function respawn(f) { f.x = safeX(640); f.y = -60; f.vx = 0; f.vy = 0; f.invuln = 1.6; f.act = null; f.stun = 0; f.downT = 0; f.downPending = false; f.thrown = false; f.vine = null; f.grabbedBy = null; f.grabbing = null; f.quick = 0; }

/* ---------- vines (forest) ---------- */
function tryVine(f) {
  const vs = G.st.vines; if (!vs || f.onGround || f.vineCd > 0 || f.act) return;
  for (const v of vs) {
    const hx = f.x, hy = f.y - 112;
    const L = Math.hypot(hx - v.x, hy - v.y1);
    if (L < v.len + 10 && L > 120 && Math.abs(hx - (v.x + Math.sin(v.a) * L)) < 26) {
      const a = Math.atan2(hx - v.x, hy - v.y1);
      f.vine = { v, a, w: (f.vx * Math.cos(a) - f.vy * Math.sin(a)) / L * .9, L };
      f.vx = f.vy = 0; sfx('grab'); return;
    }
  }
}
function vinePhysics(f, dt) {
  const vn = f.vine, inp = (held.right ? 1 : 0) - (held.left ? 1 : 0);
  vn.w += (-9.5 * Math.sin(vn.a) + inp * 3.2) * dt; vn.w *= Math.pow(.8, dt); vn.w = clamp(vn.w, -3.2, 3.2);
  vn.a = clamp(vn.a + vn.w * dt, -1.25, 1.25); vn.v.a = vn.a;
  f.x = vn.v.x + Math.sin(vn.a) * vn.L; f.y = vn.v.y1 + Math.cos(vn.a) * vn.L + 112;
  if (inp) f.dir = inp;
  f.onGround = false;
}
function leaveVine(f, jump) {
  const vn = f.vine; if (!vn) return;
  f.vx = vn.w * vn.L * Math.cos(vn.a) * 1.1; f.vy = -vn.w * vn.L * Math.sin(vn.a) - (jump ? 560 : 0);
  f.vine = null; f.vineCd = .45; vn.v.a = 0;
}

/* ---------- the player ---------- */
const PC = { pend: null, jumpReq: 0 };
function playerControl(f, dt) {
  const now = performance.now();
  for (const p of presses) {
    const a = p.a;
    if (a === 'punch' || a === 'kick' || a === 'grab') {
      if (f.grabbedBy) { f.grabbedBy.holdT -= .25; continue; }
      if (!PC.pend) PC.pend = { set: new Set([a]), t: p.t }; else PC.pend.set.add(a);
    } else if (a === 'jump') PC.jumpReq = now;
    else if (a.length === 2 && a[0] === 'p' && G.ending == null) usePower(f, +a[1]);
  }
  presses.length = 0;
  const free = !f.act && f.stun <= 0 && f.downT <= 0 && !f.grabbedBy && !f.thrown && !G.ending;
  f.crouch = free && !!held.crouch && f.onGround && !f.grabbing;
  let mv = (held.right ? 1 : 0) - (held.left ? 1 : 0);
  if (!free) mv = 0;
  f.intent = mv;
  if (free && mv && !f.grabbing && !f.vine) f.dir = mv;
  if (f.vine) { if (PC.jumpReq && now - PC.jumpReq < 150) { leaveVine(f, true); PC.jumpReq = 0; } else if (held.crouch) leaveVine(f, false); PC.pend = null; return; }
  if (PC.jumpReq && now - PC.jumpReq < 160 && free) {
    if (f.onGround) {
      if (held.crouch && f.onPlat) { f.dropT = .3; f.onGround = false; f.y += 2; }
      else { f.vy = -860 * (f.quick > 0 ? .55 : f.mud ? .8 : 1); f.onGround = false; sfx('jump'); dust(f.x, f.y, 4); }
      PC.jumpReq = 0;
    }
  }
  if (!f.onGround && free) tryVine(f);
  if (PC.pend) {
    const age = now - PC.pend.t;
    if (free && (PC.pend.set.size >= 2 || age > 70)) { resolveAttack(f, PC.pend.set); PC.pend = null; }
    else if (age > 320) PC.pend = null;
  }
}
function resolveAttack(f, set) {
  const Pp = set.has('punch'), Kk = set.has('kick'), Gg = set.has('grab');
  if (f.grabbing) { if (Gg) return startAct(f, 'throw'); if (Kk) return startAct(f, 'knee'); return startAct(f, 'punch'); }
  if (!f.onGround) { if (Pp) return startAct(f, 'gslam'); if (Kk) return startAct(f, 'kslam'); if (Gg) return startAct(f, 'bslam'); }
  if (held.crouch) { if (Pp) return startAct(f, 'lowPunch'); if (Kk) return startAct(f, 'sweep'); }
  if (Pp && Kk) return startAct(f, 'roundhouse');
  if (Pp && Gg) return startAct(f, 'faceSlap');
  if (Kk && Gg) return startAct(f, 'knee');
  if (Pp) return f.weapon ? weaponAttack(f) : startAct(f, 'punch');
  if (Kk) return startAct(f, 'kick');
  if (Gg) return startAct(f, 'grab');
}

/* ---------- Jack's army ---------- */
function mkArmy(li, o = {}) {
  const big = !!o.big, s = big ? 1.45 : 1;
  const f = mkFighter({ team: 'army', scale: s, slow: big ? 1.35 : 1, speed: big ? 160 : 205 + li * 9, dmgMul: (big ? 2 : 1) * (1 + li * .04), skin: { body: '#d62828', limb: '#1b1b1f', line: '#0b0b0e' }, dir: -1 });
  f.hp = f.maxHp = big ? 90 + li * 7 : 32 + li * 3;
  if (o.arm) { f.armour = f.maxArmour = 22 + li * 3; f.skin = Object.assign({}, f.skin, { hat: 'helmet', chest: 1 }); }
  if (o.weap) f.weapon = { type: o.weap, uses: 99 };
  return f;
}
function mkMummy() {
  const f = mkFighter({ team: 'mummy', speed: 120, dmgMul: 1.2, skin: { body: '#e9dcb8', limb: '#d8c79c', line: '#8a7a55', wraps: 1 }, dir: 1 });
  f.hp = f.maxHp = 45; return f;
}
function nearestFoe(f) { let b = null, bd = 1e9; for (const t of G.fighters) if (t !== f && !t.dead && foes(f, t)) { const d = Math.abs(t.x - f.x) + Math.abs(t.y - f.y); if (d < bd) { bd = d; b = t; } } return b; }
function tokenOk() { if (G.atkTok > 0) return false; G.atkTok = .32; return true; }
function aiControl(f, dt) {
  f.intent = 0; f.crouch = false;
  const free = !f.act && f.stun <= 0 && f.downT <= 0 && !f.grabbedBy && !f.thrown;
  if (!free || G.ending) { if (G.ending && free) f.intent = 0; return; }
  if (f.grabbing) { if (f.holdT < 1.05) startAct(f, 'throw'); return; }
  const tgt = f.team === 'mummy' ? nearestFoe(f) : G.player; if (!tgt || tgt.dead) return;
  const dx = tgt.x - f.x, adx = Math.abs(dx), dy = tgt.y - f.y;
  f.think -= dt; f.cool -= dt;
  let want = 0;
  const wd = f.weapon && WEAP[f.weapon.type];
  if (wd && wd.shoot) {
    f.dir = sign(dx) || f.dir;
    if (adx < 240) want = -sign(dx); else if (adx > 460) want = sign(dx);
    if (f.cool <= 0 && Math.abs(dy) < 50 && tokenOk()) { weaponAttack(f); f.cool = rnd(1.3, 2.2); }
  } else {
    const reach = (wd && wd.reach ? wd.reach * .85 : 60) * f.scale + 14;
    if (adx > reach) want = sign(dx);
    if (f.onGround) f.dir = sign(dx) || f.dir;
    if (adx <= reach + 12 && Math.abs(dy) < 70 * f.scale && f.cool <= 0 && tgt.downT <= 0 && tokenOk()) { chooseAttack(f); f.cool = rnd(.8, 1.5) * (f.scale > 1.2 ? 1.3 : 1) * Math.max(.55, 1 - G.li * .04) * (f.team === 'mummy' ? 1.4 : 1); }
  }
  if (f.onGround) {
    if (dy < -90 && adx < 220 && f.think <= 0 && tgt.onGround) { f.jumpReq = true; f.think = rnd(.9, 1.6); }
    if (want) { const ahead = f.x + want * 46 * f.scale; if (!supportAt(ahead, f.y)) { if (tgt.onGround && dy > -140 && dy < 140 && dx * want > 80 && f.team !== 'mummy') f.jumpReq = true; else want = 0; } }
    if (dy > 60 && f.onPlat && adx < 200) f.dropT = .3;
    if (G.level.avoid && want) { const bad = G.level.avoid(f.x + want * 60, f); if (bad) want = 0; }
  }
  if (f.jumpReq && f.onGround) { f.vy = -860 * (f.quick > 0 ? .55 : f.mud ? .8 : 1) * (f.scale > 1.2 ? .92 : 1); f.onGround = false; }
  f.jumpReq = false;
  f.intent = want;
  // pick up weapons lying around
  if (!f.weapon && f.team === 'army' && G.li >= 3) for (const p of G.pickups) if (p.landed && p.kind !== 'heart' && Math.abs(p.x - f.x) < 34 && Math.abs(p.y - f.y) < 60) { f.weapon = { type: p.kind, uses: 99 }; p.life = 0; break; }
}
function chooseAttack(f) {
  if (f.weapon && !WEAP[f.weapon.type].shoot && !WEAP[f.weapon.type].toss && Math.random() < .7) return weaponAttack(f);
  const li = G.li, o = ['punch', 'punch', 'kick'];
  if (f.team === 'mummy') return startAct(f, 'punch');
  if (li >= 2) o.push('lowPunch', 'sweep');
  if (li >= 3) o.push('roundhouse', 'faceSlap', 'knee');
  if (li >= 4 && f.scale < 1.2 && Math.random() < .25) return startAct(f, 'grab');
  if (!f.onGround) return startAct(f, 'kslam');
  startAct(f, pick(o));
}

/* ---------- projectiles and pickups ---------- */
function updateProjs(dt) {
  for (const p of G.projs) {
    p.life -= dt; p.t = (p.t || 0) + dt;
    if (p.kind === 'bomb') {
      p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.fuse -= dt;
      const s = landSurface(p.x, p.y - p.vy * dt, p.y + p.r, false);
      if (s && p.vy > 0) { p.y = s.y - p.r; p.vy = -Math.abs(p.vy) * .62; p.vx *= .85; if (Math.abs(p.vy) > 120) sfx('click'); }
      if (G.level.walls && (p.x < 30 || p.x > W - 30)) p.vx = -p.vx;
      if (p.fuse <= 0) { explode(p.x, p.y, 115, 26, p.src); p.life = 0; }
      continue;
    }
    if (p.kind === 'rock' || p.kind === 'meteor') {
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.vy += (p.kind === 'rock' ? 1800 : 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y >= p.ty) { if (p.kind === 'meteor') explode(p.x, p.ty, 100, 16, null); else { burst(p.x, p.ty, 10, ['#6b5a8a', '#3a3050'], 300, 5, .5); sfx('hit'); } p.life = 0; continue; }
    } else if (p.kind === 'snow') { p.vy += 300 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    else if (p.kind === 'ball' || p.kind === 'peng') { p.x += p.vx * dt; p.rot = (p.rot || 0) + p.vx * dt / p.r; if (p.x < -120 || p.x > W + 120) p.life = 0; }
    else { p.x += p.vx * dt; p.y += p.vy * dt; }
    if (p.kind === 'fire' && Math.random() < .8) addP({ x: p.x - p.vx * .02, y: p.y + rnd(-8, 8), vx: -p.vx * .1, vy: rnd(-60, -20), size: rnd(6, 12), life: .3, max: .3, col: pick(['#ff8a1f', '#ffd23f', '#ff3b3b']), type: 'puff' });
    if (p.kind === 'wave' && Math.random() < .9) addP({ x: p.x, y: p.y + rnd(-22, 22), vx: -p.vx * .2, vy: 0, size: 6, life: .35, max: .35, col: `hsl(${(T * 400 + rnd(0, 360)) % 360},95%,60%)`, type: 'dot' });
    if (G.level.walls && p.kind !== 'ball' && p.kind !== 'peng' && p.kind !== 'cannon' && (p.x < 0 || p.x > W)) { p.life = 0; burst(clamp(p.x, 10, W - 10), p.y, 6, '#ffffff', 200, 3); }
    // hits
    for (const t of G.fighters) {
      if (t.dead || t.downT > 0 && p.kind !== 'ball') continue;
      if (p.src) { if (p.src === t || !foes(p.src, t)) continue; } else if (p.team && p.team === t.team) continue;
      if (p.hit && p.hit.has(t)) continue;
      const b = hb(t);
      const cx = clamp(p.x, b.x, b.x + b.w), cy = clamp(p.y, b.y, b.y + b.h);
      if ((cx - p.x) ** 2 + (cy - p.y) ** 2 > p.r * p.r) continue;
      const dx = sign(p.vx) || sign(t.x - p.x) || 1;
      const PD = { fire: [20, 450, -320, 'launch'], bolt: [9, 220, -80, 'stun'], cannon: [15, 420, -260, 'down'], snow: [4, 200, -60, 'stun'], wave: [14, 480, -320, 'launch'], ball: [22, 600, -500, 'launch'], peng: [8, 300, -260, 'down'], rock: [12, 150, -100, 'down'], shock: [11, 300, -420, 'launch'] }[p.kind];
      if (!PD) continue;
      if (p.kind === 'shock' && !t.onGround) continue;
      const dmg = p.dmg || PD[0];
      hurt(t, dmg * (p.src && p.src.dmgMul && p.kind !== 'fire' ? p.src.dmgMul / (p.src.boss ? 1.6 : 1) : 1), dx, PD[1], PD[2], PD[3], .5, p.src);
      if (p.kind === 'fire') { burst(p.x, p.y, 16, ['#ff8a1f', '#ffd23f', '#ff3b3b'], 380, 5, .5); }
      if (p.kind === 'peng' && t.team === 'hero') word(t.x, t.y - 150, 'PENGUIN!', '#ffffff', 34);
      if (['fire', 'bolt', 'cannon', 'snow', 'rock'].includes(p.kind)) { p.life = 0; break; }
      (p.hit = p.hit || new Set()).add(t);
    }
  }
  G.projs = G.projs.filter(p => p.life > 0 && p.y < H + 200);
}
function explode(x, y, r, dmg, src) {
  sfx('boom'); G.shake = Math.max(G.shake, 14); G.flash = .12;
  burst(x, y, 30, ['#ff8a1f', '#ffd23f', '#ff3b3b', '#ffffff'], 520, 7, .6, 300);
  G.fx.push({ type: 'ring', x, y, r: 10, max: r * 1.2, life: .35, t: 0 });
  word(x, y - 70, 'BOOM!', '#ff8a1f', 54);
  for (const t of G.fighters) { if (t.dead || t === src) continue; const d = Math.hypot(t.x - x, t.y - 60 * t.scale - y); if (d < r + 20 * t.scale) hurt(t, dmg, sign(t.x - x) || 1, 520, -480, 'launch', .5, src); }
}
function updatePickups(dt) {
  const p0 = G.player;
  for (const p of G.pickups) {
    p.life -= dt;
    if (!p.landed) {
      p.vy = Math.min(p.vy + (p.chute ? 300 : 1500) * dt, p.chute ? 150 : 1200); const py = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(.6, dt);
      if (G.level.walls) p.x = clamp(p.x, 40, W - 40);
      const s = landSurface(p.x, py, p.y, false); if (s && p.vy >= 0) { p.y = s.y; p.landed = true; p.chute = false; p.surf = s.s; }
      if (p.y > H + 100) p.life = 0;
    } else if (p.surf && (Math.abs(p.surf.y - p.y) > 4 || p.x < p.surf.x1 || p.x > p.surf.x2 || p.surf.gone)) { p.landed = false; p.vy = 0; }
    if (p0 && !p0.dead && p.life > 0 && Math.abs(p.x - p0.x) < 42 && p.y > p0.y - 130 && p.y < p0.y + 20) {
      if (p.kind === 'heart') { p0.hp = Math.min(p0.maxHp, p0.hp + 25); p.life = 0; sfx('coin'); word(p0.x, p0.y - 150, '+25 HEALTH', '#2ecc71', 32); }
      else if (!p0.weapon && p.landed) { p0.weapon = { type: p.kind, uses: p.uses || WEAP[p.kind].uses }; p.life = 0; sfx('grab'); word(p0.x, p0.y - 150, WEAP[p.kind].name.toUpperCase() + '!', '#ffd23f', 32); }
    }
  }
  G.pickups = G.pickups.filter(p => p.life > 0);
}
function skyDrop() {
  const li = G.li, kinds = ['sword', 'hammer', 'axe', 'laser', 'bomb'];
  if (G.pickups.filter(p => p.kind !== 'heart').length >= 2) return;
  let x = rnd(200, W - 200); for (let i = 0; i < 8 && Math.abs(x - G.player.x) < 120; i++) x = rnd(200, W - 200);
  G.pickups.push({ kind: pick(kinds), x, y: -40, vx: 0, vy: 0, landed: false, chute: true, life: 16 });
  sfx('warn');
}

/* ---------- drawing ---------- */
function drawWeapon(type, x, y, ang, sc = 1) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(sc, sc); g.lineJoin = 'round';
  if (type === 'sword') { g.fillStyle = '#7a4a1f'; g.fillRect(-7, -3.5, 16, 7); g.fillStyle = '#ffd23f'; g.fillRect(7, -11, 6, 22); g.fillStyle = '#e8eef5'; g.beginPath(); g.moveTo(13, -4.5); g.lineTo(70, -3.5); g.lineTo(80, 0); g.lineTo(70, 3.5); g.lineTo(13, 4.5); g.closePath(); g.fill(); g.strokeStyle = '#6c7a88'; g.lineWidth = 2; g.stroke(); }
  else if (type === 'axe') { g.fillStyle = '#8a5a2b'; g.fillRect(-8, -3.5, 66, 7); g.fillStyle = '#c9d1d9'; g.beginPath(); g.moveTo(42, -4); g.quadraticCurveTo(58, -30, 72, -24); g.lineTo(66, 0); g.lineTo(72, 24); g.quadraticCurveTo(58, 30, 42, 4); g.closePath(); g.fill(); g.strokeStyle = '#59636e'; g.lineWidth = 2.5; g.stroke(); }
  else if (type === 'hammer') { g.fillStyle = '#8a5a2b'; g.fillRect(-8, -4, 62, 8); g.fillStyle = '#4b4f58'; g.fillRect(48, -20, 28, 40); g.fillStyle = '#7d838f'; g.fillRect(48, -20, 28, 9); g.strokeStyle = '#1b1b1f'; g.lineWidth = 2.5; g.strokeRect(48, -20, 28, 40); }
  else if (type === 'laser') { g.fillStyle = '#2b2b38'; g.fillRect(-6, -8, 38, 14); g.fillRect(-6, 0, 10, 16); g.fillStyle = '#22e4ff'; g.fillRect(32, -5, 14, 8); g.fillStyle = '#ff2fa8'; g.fillRect(6, -5, 14, 4); }
  else if (type === 'bomb') { g.fillStyle = '#20202a'; g.beginPath(); g.arc(10, 0, 12, 0, 7); g.fill(); g.fillStyle = '#5a5a6a'; g.beginPath(); g.arc(6, -4, 4, 0, 7); g.fill(); g.strokeStyle = '#c99a5a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(10, -12); g.quadraticCurveTo(14, -20, 20, -20); g.stroke(); g.fillStyle = (T * 10 | 0) % 2 ? '#ffd23f' : '#ff8a1f'; g.beginPath(); g.arc(21, -20, 3.5, 0, 7); g.fill(); }
  g.restore();
}
function bodyColour(sk, f) { return sk.body === 'rainbow' ? `hsl(${(T * 120 + (f ? f.x * .3 : 0)) % 360},90%,60%)` : sk.body; }
function drawFighter(f, opts) {
  const s = f.scale, p = f.pose || lp(STAND, STAND, 0), d = (p.spin ? -1 : 1) * f.dir, sk = f.skin || {};
  const body = bodyColour(sk, f), limb = sk.limb || body, line = sk.line || (body[0] === '#' ? shade(body, -.6) : '#2a2a35');
  g.save();
  let a = f.alpha; if (f.invuln > 0 && f.team === 'hero' && !f.dead && ((f.invuln * 16) | 0) % 2) a *= .45;
  g.globalAlpha = a;
  g.translate(f.x, f.y + f.sink);
  // ground shadow
  if (f.onGround && !opts) { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(0, 2, 24 * s, 5 * s, 0, 0, 7); g.fill(); }
  g.scale(s, s);
  if (f.flashT > 0) g.filter = 'brightness(2.2)';
  g.translate(0, -p.hy); if (p.rot) g.rotate(p.rot * d);
  const lean = p.lean || 0;
  const seg = (x, y, an, len) => [x + Math.sin(an) * len * d, y + Math.cos(an) * len];
  const neck = [Math.sin(lean) * 40 * d, -Math.cos(lean) * 40], sh = [Math.sin(lean) * 34 * d, -Math.cos(lean) * 34], hd = [Math.sin(lean) * 55 * d, -Math.cos(lean) * 55];
  const leg = l => { const k = seg(0, 0, l[0], 27); return [k, seg(k[0], k[1], l[1], 27)]; };
  const arm = l => { const e = seg(sh[0], sh[1], l[0] + lean, 23); return [e, seg(e[0], e[1], l[1] + lean, 22)]; };
  const FL = leg(p.fl), BL = leg(p.bl), FA = arm(p.fa), BA = arm(p.ba);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const stroke = (pts, c, w) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.strokeStyle = line; g.lineWidth = w + 4.5; g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const hand = (pt, c) => { g.fillStyle = line; g.beginPath(); g.arc(pt[0], pt[1], 7, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(pt[0], pt[1], 4.8, 0, 7); g.fill(); };
  // cape (Jack)
  if (sk.cape) {
    const cx = sh[0], cy = sh[1]; const fl = Math.sin(T * 5) * 8;
    const gr = g.createLinearGradient(cx, cy, cx - d * 30, cy + 90); ['#ff3b3b', '#ff8a1f', '#ffd23f', '#2ecc71', '#2f7bff', '#8e44ff'].forEach((c, i) => gr.addColorStop(i / 5, c));
    g.fillStyle = gr; g.beginPath(); g.moveTo(cx - d * 4, cy - 4); g.quadraticCurveTo(cx - d * 40, cy + 40, cx - d * (46 + fl), cy + 92); g.lineTo(cx - d * (10 + fl * .5), cy + 98); g.quadraticCurveTo(cx - d * 8, cy + 40, cx + d * 6, cy); g.closePath(); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke();
  }
  stroke([sh, BA[0], BA[1]], limb, 9); hand(BA[1], sk.hand || limb);
  stroke([[0, 0], BL[0], BL[1]], limb, 10);
  stroke([[0, 0], neck], body, 12);
  if (sk.wraps) { g.strokeStyle = 'rgba(138,122,85,.7)'; g.lineWidth = 1.5; for (let i = 0; i < 5; i++) { const t = (i + .5) / 5; g.beginPath(); g.moveTo(neck[0] * t - 6, neck[1] * t); g.lineTo(neck[0] * t + 6, neck[1] * t - 3); g.stroke(); } }
  if (sk.chest && f.armour > 0) { g.save(); g.translate(neck[0] * .5, neck[1] * .5); g.rotate(lean * d); g.fillStyle = '#aab4c0'; g.strokeStyle = '#3a414b'; g.lineWidth = 2; g.beginPath(); g.roundRect ? g.roundRect(-11, -18, 22, 34, 6) : g.rect(-11, -18, 22, 34); g.fill(); g.stroke(); g.fillStyle = '#d9e1ea'; g.fillRect(-7 + d * 2, -14, 5, 26); g.restore(); }
  stroke([[0, 0], FL[0], FL[1]], limb, 10);
  // head
  const hx = hd[0], hy = hd[1];
  if (sk.hat === 'clown') for (let i = 0; i < 7; i++) { const an = -2.6 + i * .52; g.fillStyle = ['#ff3b3b', '#ff8a1f', '#ffd23f', '#2ecc71', '#2f7bff', '#8e44ff', '#ff5fb8'][i]; g.beginPath(); g.arc(hx + Math.cos(an) * 14 - d * 2, hy + Math.sin(an) * 14, 9, 0, 7); g.fill(); }
  g.fillStyle = line; g.beginPath(); g.arc(hx, hy, 16.5, 0, 7); g.fill();
  g.fillStyle = body; g.beginPath(); g.arc(hx, hy, 14, 0, 7); g.fill();
  if (sk.wraps) { g.strokeStyle = 'rgba(138,122,85,.7)'; g.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(hx - 13, hy + i * 5); g.lineTo(hx + 13, hy + i * 5 - 3); g.stroke(); } }
  const face = sk.face;
  if (face === 'ninjamask') { g.save(); g.beginPath(); g.arc(hx, hy, 14, 0, 7); g.clip(); g.fillStyle = '#111116'; g.fillRect(hx - 16, hy + 1, 32, 16); g.restore(); }
  if (face === 'bandana') { g.fillStyle = '#d62828'; g.beginPath(); g.moveTo(hx - 13, hy + 2); g.lineTo(hx + 14, hy + 2); g.lineTo(hx + d * 4, hy + 17); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(hx - 4, hy + 6, 2, 2); g.fillRect(hx + 4, hy + 5, 2, 2); }
  if (face === 'mask') { g.fillStyle = '#8e44ff'; g.beginPath(); g.ellipse(hx + d * 5, hy - 3, 13, 6.5, 0, 0, 7); g.fill(); }
  // eyes (no mouth)
  const e1 = [hx + d * 1.5, hy - 3], e2 = [hx + d * 9, hy - 3];
  const mood = f.mood, blink = f.blinkT < 0 && mood !== 'ko' && mood !== 'wide';
  for (const e of [e1, e2]) {
    if (mood === 'ko') { g.strokeStyle = '#111'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(e[0] - 3, e[1] - 3); g.lineTo(e[0] + 3, e[1] + 3); g.moveTo(e[0] + 3, e[1] - 3); g.lineTo(e[0] - 3, e[1] + 3); g.stroke(); continue; }
    if (blink) { g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(e[0] - 3.5, e[1]); g.lineTo(e[0] + 3.5, e[1]); g.stroke(); continue; }
    const wide = mood === 'wide', rx = wide ? 4.6 : 3.7, ry = wide ? 5.8 : 4.8;
    g.fillStyle = sk.eyeW || '#ffffff'; g.beginPath(); g.ellipse(e[0], e[1], rx, ry, 0, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1.3; g.stroke();
    g.fillStyle = sk.pupil || '#111'; g.beginPath(); g.arc(e[0] + d * 1.2, e[1] + .5, wide ? 1.6 : 2.1, 0, 7); g.fill();
  }
  if (mood === 'angry' && !blink) { g.fillStyle = face === 'mask' ? '#8e44ff' : body; g.beginPath(); g.moveTo(e1[0] - 5 * d, e1[1] - 6.5); g.lineTo(e2[0] + 5 * d, e2[1] - 6.5); g.lineTo(e2[0] + 5 * d, e2[1] - 6.5); g.lineTo(hx + d * 5.2, hy - 2.2); g.closePath(); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(e1[0] - 4 * d, e1[1] - 6); g.lineTo(hx + d * 5.2, hy - 2.6); g.lineTo(e2[0] + 4 * d, e2[1] - 6); g.stroke(); }
  if (face === 'shades') { g.fillStyle = '#111'; g.beginPath(); g.ellipse(e1[0], e1[1], 5.5, 4.2, 0, 0, 7); g.ellipse(e2[0], e2[1], 5.5, 4.2, 0, 0, 7); g.fill(); g.fillRect(Math.min(e1[0], e2[0]), e1[1] - 1.5, Math.abs(e2[0] - e1[0]), 2.5); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(e2[0] - 3, e2[1] - 2.5, 2, 2); }
  if (face === 'goggles') { g.strokeStyle = '#ff8a1f'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx - 14, hy - 4); g.lineTo(hx + 14, hy - 4); g.stroke(); g.fillStyle = 'rgba(34,228,255,.45)'; g.strokeStyle = '#333'; g.lineWidth = 2; for (const e of [e1, e2]) { g.beginPath(); g.arc(e[0], e[1], 5.6, 0, 7); g.fill(); g.stroke(); } }
  if (face === 'patch') { g.fillStyle = '#111'; g.beginPath(); g.ellipse(e2[0], e2[1], 5.4, 5.8, 0, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(hx - 14 * d, hy - 9); g.lineTo(e2[0], e2[1]); g.lineTo(hx + 14 * d, hy + 2); g.stroke(); }
  if (face === 'tache') { g.fillStyle = '#4a2a12'; g.beginPath(); g.ellipse(hx + d * 3, hy + 6, 5.5, 2.6, -.3 * d, 0, 7); g.ellipse(hx + d * 10, hy + 6, 5.5, 2.6, .3 * d, 0, 7); g.fill(); }
  if (face === 'nose') { g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(hx + d * 12, hy + 3, 4.5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(hx + d * 11, hy + 1.5, 1.4, 0, 7); g.fill(); }
  const hat = sk.hat;
  if (hat === 'cowboy') { g.fillStyle = '#7a4a1f'; g.beginPath(); g.ellipse(hx, hy - 12, 24, 5, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(hx - 12, hy - 12); g.quadraticCurveTo(hx - 13, hy - 31, hx, hy - 28); g.quadraticCurveTo(hx + 13, hy - 31, hx + 12, hy - 12); g.fill(); g.fillStyle = '#3a220d'; g.fillRect(hx - 12, hy - 17, 24, 4); }
  if (hat === 'ninja' || hat === 'headband') { const c = hat === 'ninja' ? '#d62828' : '#22e4ff'; g.fillStyle = c; g.save(); g.beginPath(); g.arc(hx, hy, 14.5, 0, 7); g.clip(); g.fillRect(hx - 16, hy - 13, 32, 6); g.restore(); g.strokeStyle = c; g.lineWidth = 3.5; g.beginPath(); g.moveTo(hx - d * 13, hy - 10); g.quadraticCurveTo(hx - d * 24, hy - 12 + Math.sin(T * 9) * 4, hx - d * 32, hy - 4 + Math.sin(T * 9 + 1) * 5); g.moveTo(hx - d * 13, hy - 9); g.quadraticCurveTo(hx - d * 22, hy - 2, hx - d * 29, hy + 6 + Math.sin(T * 8) * 4); g.stroke(); }
  if (hat === 'tiara') { g.fillStyle = '#ffd23f'; g.strokeStyle = '#b8860b'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(hx - 11, hy - 11); g.lineTo(hx - 8, hy - 21); g.lineTo(hx - 3, hy - 14); g.lineTo(hx, hy - 25); g.lineTo(hx + 3, hy - 14); g.lineTo(hx + 8, hy - 21); g.lineTo(hx + 11, hy - 11); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ff2fa8'; g.beginPath(); g.arc(hx, hy - 17, 2.8, 0, 7); g.fill(); }
  if (hat === 'helmet' && f.armour > 0) { g.fillStyle = '#aab4c0'; g.strokeStyle = '#3a414b'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy - 2, 16, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fill(); g.stroke(); g.fillRect(hx - 2, hy - 18, 4, 12); g.fillStyle = '#d9e1ea'; g.fillRect(hx - d * 9, hy - 12, 4, 8); }
  if (hat === 'crown') {
    const cs = ['#ff3b3b', '#ff8a1f', '#ffd23f', '#2ecc71', '#2f7bff', '#8e44ff'];
    for (let i = 0; i < 6; i++) { g.fillStyle = cs[i]; g.beginPath(); g.moveTo(hx - 15 + i * 5, hy - 11); g.lineTo(hx - 12.5 + i * 5, hy - 30 - (i % 2) * 5); g.lineTo(hx - 10 + i * 5, hy - 11); g.closePath(); g.fill(); }
    g.fillStyle = '#ffd23f'; g.fillRect(hx - 15, hy - 15, 30, 6); g.strokeStyle = '#000'; g.lineWidth = 1.5; g.strokeRect(hx - 15, hy - 15, 30, 6);
    if (f.glow) { g.fillStyle = `rgba(255,255,255,${.4 + .4 * Math.sin(T * 20)})`; g.beginPath(); g.arc(hx, hy - 22, 10, 0, 7); g.fill(); }
  }
  // front arm and weapon
  stroke([sh, FA[0], FA[1]], limb, 9);
  if (f.weapon) drawWeapon(f.weapon.type, FA[1][0], FA[1][1], Math.atan2(FA[1][1] - FA[0][1], FA[1][0] - FA[0][0]), 1 / Math.max(1, s * .8));
  hand(FA[1], sk.hand || limb);
  g.filter = 'none';
  g.restore();
  // shield bubble
  if (f.shield > 0) { g.save(); g.globalAlpha = f.shield < 1 ? (T * 10 | 0) % 2 ? .3 : .7 : .7; g.strokeStyle = '#22e4ff'; g.lineWidth = 4; g.fillStyle = 'rgba(34,228,255,.15)'; g.beginPath(); g.ellipse(f.x, f.y - 62 * s, 48 * s, 74 * s, 0, 0, 7); g.fill(); g.stroke(); g.restore(); }
  if (sk.sparkle && Math.random() < .25 && !opts) addP({ x: f.x + rnd(-25, 25), y: f.y - rnd(10, 130), vx: 0, vy: -20, size: rnd(2, 4), life: .5, max: .5, col: pick(['#ffffff', '#ffd23f', '#ff9fd8']), type: 'star' });
}
function drawPickup(p) {
  const bob = p.landed ? Math.sin(T * 4 + p.x) * 3 : 0;
  if (p.life < 3 && (T * 8 | 0) % 2) return;
  if (p.chute) { g.fillStyle = '#ffffff'; g.strokeStyle = '#333'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y - 70, 34, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ff2fa8'; g.beginPath(); g.arc(p.x, p.y - 70, 34, Math.PI * 1.33, Math.PI * 1.66); g.lineTo(p.x, p.y - 70); g.fill(); g.beginPath(); g.moveTo(p.x - 34, p.y - 70); g.lineTo(p.x - 4, p.y - 14); g.moveTo(p.x + 34, p.y - 70); g.lineTo(p.x + 4, p.y - 14); g.stroke(); }
  if (p.kind === 'heart') { g.fillStyle = '#ff3b6b'; g.strokeStyle = '#000'; g.lineWidth = 2.5; const x = p.x, y = p.y - 18 + bob; g.beginPath(); g.moveTo(x, y + 10); g.bezierCurveTo(x - 20, y - 4, x - 10, y - 18, x, y - 8); g.bezierCurveTo(x + 10, y - 18, x + 20, y - 4, x, y + 10); g.fill(); g.stroke(); return; }
  g.save(); g.shadowColor = '#ffd23f'; g.shadowBlur = p.landed ? 14 : 0;
  drawWeapon(p.kind, p.x - 30, p.y - 14 + bob, -.25, 1); g.restore();
}
function drawProj(p) {
  if (p.kind === 'fire') { g.fillStyle = '#ff8a1f'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(p.x + sign(p.vx) * 4, p.y, p.r * .6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x + sign(p.vx) * 6, p.y, p.r * .3, 0, 7); g.fill(); }
  else if (p.kind === 'bolt') { g.strokeStyle = p.team === 'hero' ? '#22e4ff' : '#ff2fa8'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x - sign(p.vx) * 36, p.y); g.lineTo(p.x, p.y); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
  else if (p.kind === 'bomb') { drawWeapon('bomb', p.x - 10, p.y, 0, 1); if (p.fuse < .6 && (T * 16 | 0) % 2) { g.fillStyle = 'rgba(255,60,60,.6)'; g.beginPath(); g.arc(p.x, p.y, 15, 0, 7); g.fill(); } }
  else if (p.kind === 'cannon') { g.fillStyle = '#1b1b1f'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.fillStyle = '#555'; g.beginPath(); g.arc(p.x - 4, p.y - 4, 4, 0, 7); g.fill(); }
  else if (p.kind === 'snow') { g.fillStyle = '#ffffff'; g.strokeStyle = '#a9d8f5'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.stroke(); }
  else if (p.kind === 'wave') { for (let i = 0; i < 6; i++) { g.strokeStyle = ['#ff3b3b', '#ff8a1f', '#ffd23f', '#2ecc71', '#2f7bff', '#8e44ff'][i]; g.lineWidth = 6; g.beginPath(); g.arc(p.x - sign(p.vx) * 30, p.y, 16 + i * 5, -1.1, 1.1); if (p.vx < 0) { g.beginPath(); g.arc(p.x - sign(p.vx) * 30, p.y, 16 + i * 5, Math.PI - 1.1, Math.PI + 1.1); } g.stroke(); } }
  else if (p.kind === 'shock') { g.fillStyle = 'rgba(255,90,90,.85)'; g.beginPath(); g.moveTo(p.x - 26, p.y); g.quadraticCurveTo(p.x, p.y - 60, p.x + 26, p.y); g.fill(); g.fillStyle = 'rgba(255,220,120,.9)'; g.beginPath(); g.moveTo(p.x - 14, p.y); g.quadraticCurveTo(p.x, p.y - 34, p.x + 14, p.y); g.fill(); }
  else if (p.kind === 'rock' || p.kind === 'meteor') {
    if (p.delay > 0 || p.y < p.ty - 10) { g.fillStyle = 'rgba(255,40,40,.35)'; g.beginPath(); g.ellipse(p.x + (p.kind === 'meteor' ? (p.ty - p.y) / p.vy * p.vx || 0 : 0), p.ty, p.kind === 'meteor' ? 60 : 30, 9, 0, 0, 7); g.fill(); }
    if (p.delay > 0) return;
    if (p.kind === 'meteor') { g.fillStyle = 'rgba(255,138,31,.5)'; g.beginPath(); g.arc(p.x - p.vx * .05, p.y - p.vy * .05, p.r * 1.4, 0, 7); g.fill(); g.fillStyle = '#7a4a2b'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(p.x + 5, p.y - 5, p.r * .35, 0, 7); g.fill(); }
    else { g.fillStyle = '#5a4a72'; g.strokeStyle = '#1c1430'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283; g.lineTo(p.x + Math.cos(an) * p.r * (.8 + (i % 3) * .12), p.y + Math.sin(an) * p.r * (.8 + (i % 2) * .15)); } g.closePath(); g.fill(); g.stroke(); }
  }
  else if (p.kind === 'ball') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot || 0); g.fillStyle = col('#9a8a6a'); g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.strokeStyle = col('#5a4a30'); g.lineWidth = 4; g.stroke(); g.beginPath(); g.moveTo(-p.r * .6, -10); g.lineTo(p.r * .5, 14); g.moveTo(-10, p.r * .5); g.lineTo(20, -p.r * .4); g.stroke(); g.restore(); }
  else if (p.kind === 'peng') drawPenguin(p.x, p.y, sign(p.vx));
}
function drawPenguin(x, y, d) { g.save(); g.translate(x, y); g.rotate(d * 1.35); g.fillStyle = '#1b1b24'; g.beginPath(); g.ellipse(0, -24, 16, 26, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(d * 4, -20, 10, 19, 0, 0, 7); g.fill(); g.fillStyle = '#ff9a1f'; g.beginPath(); g.moveTo(d * 10, -44); g.lineTo(d * 22, -40); g.lineTo(d * 10, -37); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(d * 6, -44, 3.5, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(d * 7, -44, 1.6, 0, 7); g.fill(); g.restore(); }
function drawParts(dt) {
  for (const p of G.parts) {
    const k = Math.max(0, p.life / p.max);
    if (p.type === 'word' || p.type === 'num') {
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); const sc = p.type === 'word' ? (k > .85 ? 1 + (k - .85) * 4 : 1) : 1; g.scale(sc, sc);
      g.globalAlpha = Math.min(1, k * 3); g.font = `${p.sz}px Bungee, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = p.type === 'word' ? 7 : 5; g.strokeStyle = '#000'; g.lineJoin = 'round'; g.strokeText(p.t, 0, 0); g.fillStyle = p.col; g.fillText(p.t, 0, 0); g.restore(); continue;
    }
    g.globalAlpha = Math.min(1, k * 2);
    if (p.type === 'puff') { g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size * (1.6 - k * .6), 0, 7); g.fill(); }
    else if (p.type === 'plate') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.col; g.strokeStyle = '#3a414b'; g.lineWidth = 2; g.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * .66); g.strokeRect(-p.size / 2, -p.size / 3, p.size, p.size * .66); g.restore(); }
    else if (p.type === 'coin') { g.fillStyle = '#ffd23f'; g.strokeStyle = '#8a5a00'; g.lineWidth = 3; g.beginPath(); g.ellipse(p.x, p.y, p.size * Math.abs(Math.cos(T * 8)) + 2, p.size, 0, 0, 7); g.fill(); g.stroke(); }
    else if (p.type === 'star') { g.fillStyle = p.col; g.save(); g.translate(p.x, p.y); g.rotate(T * 3); g.fillRect(-p.size, -p.size / 4, p.size * 2, p.size / 2); g.fillRect(-p.size / 4, -p.size, p.size / 2, p.size * 2); g.restore(); }
    else if (p.type === 'drop') { g.fillStyle = p.col; g.fillRect(p.x, p.y, 2, p.size); }
    else { g.fillStyle = p.col; g.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); }
  }
  g.globalAlpha = 1;
}
function updateParts(dt) {
  for (const p of G.parts) { p.life -= dt; p.vy += (p.grav || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += (p.vr || 0) * dt; if (p.type === 'puff') { p.vx *= Math.pow(.1, dt); p.vy *= Math.pow(.3, dt); } }
  G.parts = G.parts.filter(p => p.life > 0);
  if (G.parts.length > 600) G.parts.splice(0, G.parts.length - 600);
  for (const f of G.fx) f.t += dt; G.fx = G.fx.filter(f => f.t < f.life);
}
function drawFx() {
  for (const f of G.fx) {
    const k = f.t / f.life;
    if (f.type === 'ring') { g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.lineWidth = 6 * (1 - k) + 1; g.beginPath(); g.ellipse(f.x, f.y - 4, lerp(f.r, f.max, k), lerp(f.r, f.max, k) * .28, 0, 0, 7); g.stroke(); }
    if (f.type === 'bolt') { g.lineJoin = 'round'; for (const [w, c] of [[14, 'rgba(34,228,255,.5)'], [6, '#ffe14d'], [2.5, '#ffffff']]) { g.strokeStyle = c; g.lineWidth = w * (1 - k * .6); g.beginPath(); f.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); } }
  }
}

/* ---------- HUD ---------- */
function bar(x, y, w, h, k, c, bg = 'rgba(0,0,0,.55)') { g.fillStyle = '#000'; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = bg; g.fillRect(x, y, w, h); g.fillStyle = c; g.fillRect(x, y, w * clamp(k, 0, 1), h); }
function txt(t, x, y, sz, c = '#fff', al = 'left', font = 'Fredoka') { g.font = `${font === 'Bungee' ? '' : '700 '}${sz}px ${font === 'Bungee' ? 'Bungee, Impact' : 'Fredoka, sans-serif'}`; g.textAlign = al; g.textBaseline = 'middle'; g.lineWidth = Math.max(3, sz / 5); g.strokeStyle = '#000'; g.lineJoin = 'round'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); }
function drawHUD() {
  const p = G.player; if (!p) return;
  // health and energy
  txt('YOU', 24, 30, 22, '#ffffff', 'left', 'Bungee');
  const hk = p.hp / p.maxHp; bar(84, 18, 280, 22, hk, hk > .5 ? '#2ecc71' : hk > .25 ? '#ffd23f' : '#ff3b3b');
  bar(84, 50, 280, 12, p.energy / 100, G.energyFlash > 0 && (T * 14 | 0) % 2 ? '#ff3b3b' : '#22e4ff');
  const icons = ['🔥', '⚡', '⤒', '🛡'];
  for (let i = 1; i <= 4; i++) {
    const ok = p.energy >= POWERS[i].cost, x = 84 + (i - 1) * 72;
    g.fillStyle = ok ? 'rgba(34,228,255,.9)' : 'rgba(80,80,100,.7)'; g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath(); g.roundRect ? g.roundRect(x, 72, 64, 26, 8) : g.rect(x, 72, 64, 26); g.fill(); g.stroke();
    txt(i + ' ' + ['Fire', 'Zap', 'Jump', 'Shield'][i - 1], x + 32, 86, 14, ok ? '#120a26' : '#cfcfe0', 'center');
  }
  if (p.weapon) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(380, 18, 130, 62); g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.strokeRect(380, 18, 130, 62); drawWeapon(p.weapon.type, 400, 46, -.2, .9); txt('x' + p.weapon.uses, 498, 64, 18, '#ffd23f', 'right'); }
  // level and enemies left
  if (G.level) {
    txt(G.level.name, 640, 26, 26, '#ffffff', 'center', 'Bungee');
    if (!G.level.boss) { const left = G.spawnQ.length + G.fighters.filter(f => f.team === 'army' && !f.dead).length; txt(left ? `Jack's army left: ${left}` : 'All beaten!', 640, 58, 18, '#ff8080', 'center'); }
  }
  // coins
  const coins = S.coins + G.runCoins; g.fillStyle = '#ffd23f'; g.strokeStyle = '#8a5a00'; g.lineWidth = 3; g.beginPath(); g.arc(1110, 30, 13, 0, 7); g.fill(); g.stroke(); txt(String(coins), 1132, 31, 24, '#ffd23f');
  // boss bar
  const j = G.jack;
  if (j && !j.dead) {
    txt('JACK', 640, 662, 24, '#ffffff', 'center', 'Bungee');
    const gr = g.createLinearGradient(340, 0, 940, 0); ['#ff3b3b', '#ff8a1f', '#ffd23f', '#2ecc71', '#2f7bff', '#8e44ff'].forEach((c, i) => gr.addColorStop(i / 5, c));
    bar(340, 680, 600, 20, j.hp / j.maxHp, gr);
  }
  // level 1 tips
  if (G.li === 0 && G.hint > 0) { g.globalAlpha = Math.min(1, G.hint); const tips = G.touch ? 'Use the buttons: Punch, Kick, Grab. Press two together for combos!' : 'Move ← →   Jump ↑   Crouch ↓   Punch J   Kick K   Grab L   Powers 1 2 3 4'; txt(tips, 640, 124, 22, '#ffffff', 'center'); txt('Press two attack buttons together for combos!', 640, 156, 18, '#ffd23f', 'center'); g.globalAlpha = 1; }
  // banner
  if (G.banner) { const b = G.banner, k = b.t / b.max; g.save(); g.globalAlpha = Math.min(1, k * 4, (1 - k) * 8 + .2); g.translate(640, 250); const sc = 1 + Math.max(0, (k - .85)) * 3; g.scale(sc, sc); txt(b.text, 0, 0, 58, b.col, 'center', 'Bungee'); if (b.sub) txt(b.sub, 0, 54, 24, '#ffffff', 'center'); g.restore(); }
}

/* ---------- frame ---------- */
let last = performance.now();
function frame(now) {
  let dt = Math.min(.033, (now - last) / 1000); last = now; T += dt;
  if (G.scene === 'play' && !G.paused) step(dt);
  render(dt);
  requestAnimationFrame(frame);
}
function step(dtRaw) {
  if (G.hitStop > 0) { G.hitStop -= dtRaw; dtRaw *= .1; }
  const dt = dtRaw * G.timeScale;
  G.atkTok -= dt; G.hint -= dt * .12; G.energyFlash = (G.energyFlash || 0) - dt; G.flash = Math.max(0, (G.flash || 0) - dt);
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
  SAT = lerp(SAT, G.satTarget, Math.min(1, dt * (G.satSpeed || 2)));
  if (Math.abs(SAT - G.satTarget) < .004) SAT = G.satTarget;
  levelTick(dt);
  for (const f of G.fighters.slice()) updateFighter(f, dt);
  // keep fighters from standing inside each other
  const fs = G.fighters.filter(f => !f.dead && !f.grabbedBy && f.downT <= 0 && !f.vine);
  for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) {
    const a = fs[i], b = fs[j]; const min = 22 * (a.scale + b.scale), dx = b.x - a.x;
    if (Math.abs(dx) < min && Math.abs(a.y - b.y) < 60 * Math.max(a.scale, b.scale)) { const push = (min - Math.abs(dx)) * .5 * (sign(dx) || 1); const wa = b.boss ? 1 : a.boss ? 0 : .5; a.x -= push * wa * 2 * .5; b.x += push * (1 - wa) * 2 * .5; }
  }
  updateProjs(dt); updatePickups(dt); updateParts(dt);
  G.fighters = G.fighters.filter(f => !(f.dead && f.alpha <= 0) || f === G.player);
  for (const f of G.fighters) if (f.flashT > 0) f.flashT -= dt;
  G.shake = Math.max(0, G.shake - dt * 30);
  checkEnd(dt);
}
function render(dt) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0b0618'; g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(DPR * SC, 0, 0, DPR * SC, DPR * OX, DPR * OY);
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
  if (G.scene === 'play' || G.scene === 'result' && G.level) {
    const sx = G.shake ? rnd(-G.shake, G.shake) : 0, sy = G.shake ? rnd(-G.shake, G.shake) : 0; g.translate(sx, sy);
    drawLevel();
    for (const p of G.pickups) drawPickup(p);
    const order = G.fighters.slice().sort((a, b) => (b.dead - a.dead) || (a.team === 'hero') - (b.team === 'hero') || (b.scale - a.scale));
    for (const f of order) drawFighter(f);
    for (const p of G.projs) drawProj(p);
    drawLevelFront();
    drawFx(); drawParts(dt);
    g.translate(-sx, -sy);
    if (G.flash > 0) { g.fillStyle = `rgba(255,255,255,${G.flash * 2})`; g.fillRect(0, 0, W, H); }
    drawHUD();
  } else drawMenuScene(dt);
  g.restore();
}
