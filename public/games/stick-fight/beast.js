'use strict';
/* Stick Fight: Beast mode (Story). Walk and jump through four stages, beat the orb carriers for power orbs,
   grow stronger with each one, become the stage's beast on the third, then fight a big boss.
   Uses the shared helpers from game.js (drawing, particles, sound) and levels.js (backgrounds). */
const STAGES = [
  { title: 'The Wild Forest', theme: 'forest', beast: 'bear', boss: 'thorn', slab: '#7a5a35', top: '#5fae45', mix: { grunt: 5, armour: 2, jumper: 2 } },
  { title: 'The Stinky Swamp', theme: 'swamp', beast: 'lizard', boss: 'croc', slab: '#5a4a2a', top: '#6a8a3a', mix: { grunt: 5, armour: 2, jumper: 1.5, brute: 1.2, laser: 1 } },
  { title: 'The Scorching Desert', theme: 'desert', beast: 'lion', boss: 'scorp', slab: '#b5763b', top: '#f0c070', mix: { grunt: 5, armour: 2, jumper: 2, brute: 1.5, laser: 1.2, sword: 1, axe: .8 } },
  { title: 'The Frozen Sea', theme: 'ice', beast: 'shark', boss: 'jack', slab: '#8fc4e6', top: '#ffffff', mix: { grunt: 4, armour: 2, jumper: 2, brute: 2, laser: 1.5, slider: 2, hammer: .8 } }
];
const FORMS = {
  human: { speed: 300, jump: 960, scale: 1, armor: 1, dmg: 1 },
  bear: { speed: 275, jump: 920, scale: 1.3, armor: .45, dmg: 2.2 },
  lizard: { speed: 390, jump: 1000, scale: 1.12, armor: .7, dmg: 1.7, double: 1 },
  lion: { speed: 370, jump: 1020, scale: 1.25, armor: .6, dmg: 1.9 },
  shark: { speed: 335, jump: 960, scale: 1.25, armor: .55, dmg: 2 }
};
const NEWMOVE = {
  bear: ['', 'Attack x3: MAUL!', 'NEW MOVE: Jump + Attack = GROUND POUND', 'NEW MOVE: Down + Attack = BEAR HUG'],
  lizard: ['', 'Attack x3: TONGUE LASH! · You can DOUBLE JUMP', 'NEW MOVE: Jump + Attack = TAIL SPIN', 'NEW MOVE: Down + Attack = LONG TONGUE'],
  lion: ['', 'Attack x3: POUNCE!', 'NEW MOVE: Jump + Attack = DIVING POUNCE', 'NEW MOVE: Down + Attack = ROAR'],
  shark: ['', 'Attack x3: TAIL SLAP!', 'NEW MOVE: Jump + Attack = DIVE UNDER THE ICE', 'NEW MOVE: Down + Attack = DIVE FROM THE GROUND']
};
const LV_SCALE = [0, .82, .94, 1.08], LV_DMG = [0, .72, .9, 1.1], LV_ARM = [0, .6, .85, 1];
const HELP = {
  human: 'Attack x3 for a combo · Jump + Attack: KICK SLAM · Down + Attack: SWEEP',
  bear: 'Attack x3: MAUL · Jump + Attack: GROUND POUND · Down + Attack: BEAR HUG',
  lizard: 'Attack x3: TONGUE LASH · Jump twice: DOUBLE JUMP · Jump + Attack: TAIL SPIN',
  lion: 'Attack x3: POUNCE · Jump + Attack: DIVING POUNCE · Down + Attack: ROAR',
  shark: 'Attack x3: TAIL SLAP · Jump + Attack or Down + Attack: DIVE UNDER THE ICE'
};
// attacks: box = [x, y, w, h] in front of the feet (facing right, before scaling)
const A = (o) => Object.assign({ dur: .3, hit: [.35, .65], box: [0, -120, 80, 70], dmg: 10, kx: 300, ky: -120, type: 'stun' }, o);
const ROAR_KEYS = K([P(STAND, { t: 0 }), P(STAND, { t: .3, fa: [1.2, .6], ba: [-1.2, -.6], lean: -.35 }), P(STAND, { t: .8, fa: [1.4, .8], ba: [-1.4, -.8], lean: -.4 }), P(STAND, { t: 1 })]);
const ATK = {
  human: {
    chain: [A({ dur: .22, keys: MOVES.punch.keys, box: [5, -118, 80, 50], dmg: 11 }), A({ dur: .26, keys: MOVES.kick.keys, box: [5, -96, 92, 54], dmg: 12 }), A({ dur: .34, keys: MOVES.roundhouse.keys, box: [-40, -140, 150, 70], dmg: 16, type: 'launch', kx: 520, ky: -420, name: 'ROUNDHOUSE!' })],
    air: A({ dur: .5, air: 1, keys: () => pose(P(STAND, { fa: [2.5, 2.9], ba: [2.2, 2.7], fl: [1.0, 1.0], bl: [-.5, -1.3], lean: -.35 })), box: [0, -70, 80, 80], hit: [0, 1], dmg: 14, type: 'launch', kx: 480, ky: -300, name: 'KICK SLAM!', dive: [520, 980] }),
    special: A({ dur: .3, keys: MOVES.sweep.keys, box: [0, -40, 100, 44], dmg: 9, type: 'launch', kx: 200, ky: -380, name: 'SWEEP!' })
  },
  bear: {
    chain: [A({ dur: .26, keys: MOVES.punch.keys, box: [0, -130, 110, 80], dmg: 11, mouth: .6 }), A({ dur: .28, keys: MOVES.faceSlap.keys, box: [0, -140, 115, 90], dmg: 12, mouth: .6 }), A({ dur: .42, keys: MOVES.gslam.keys, box: [-20, -150, 170, 160], dmg: 20, type: 'launch', kx: 700, ky: -650, name: 'MAUL!', shake: 16, mouth: 1 })],
    air: A({ dur: .5, air: 1, keys: () => pose(P(AIRUP, { fa: [3.0, 3.1], ba: [2.9, 3.0] })), hit: [2, 2], dmg: 22, name: 'GROUND POUND!', dive: [0, 1500], shock: 260, mouth: 1 }),
    special: A({ dur: .5, keys: MOVES.grabThrow.keys, box: [0, -150, 120, 150], hit: [.55, .75], dmg: 24, type: 'launch', kx: -800, ky: -700, name: 'BEAR HUG!', throw: 1, mouth: .8 })
  },
  lizard: {
    chain: [A({ dur: .2, keys: MOVES.punch.keys, box: [0, -120, 95, 60], dmg: 9, mouth: .5 }), A({ dur: .3, keys: MOVES.roundhouse.keys, box: [-120, -90, 240, 70], dmg: 11, name: 'TAIL WHIP!', type: 'launch', kx: 400, ky: -300 }), A({ dur: .4, keys: () => pose(P(STAND, { fa: [1.5, 1.5], ba: [.4, 2.0], lean: .35 })), box: [0, -140, 360, 70], hit: [.3, .55], dmg: 16, name: 'TONGUE LASH!', tongue: 1, mouth: 1, pull: 1 })],
    air: A({ dur: .4, air: 1, keys: MOVES.roundhouse.keys, box: [-120, -120, 240, 110], hit: [.2, .8], dmg: 12, name: 'TAIL SPIN!', type: 'launch', kx: 450, ky: -350 }),
    special: A({ dur: .4, keys: () => pose(P(STAND, { fa: [1.5, 1.5], ba: [.4, 2.0], lean: .35 })), box: [0, -140, 380, 70], hit: [.3, .55], dmg: 14, name: 'TONGUE LASH!', tongue: 1, mouth: 1, pull: 1 })
  },
  lion: {
    chain: [A({ dur: .2, keys: MOVES.punch.keys, box: [0, -130, 105, 70], dmg: 10, mouth: .4 }), A({ dur: .22, keys: MOVES.faceSlap.keys, box: [0, -140, 110, 80], dmg: 11, mouth: .5 }), A({ dur: .42, keys: () => pose(P(AIRUP, { fa: [1.6, 1.5], ba: [1.4, 1.3], lean: .9 })), box: [-20, -140, 160, 130], hit: [.1, .8], dmg: 18, name: 'POUNCE!', type: 'launch', kx: 650, ky: -500, lunge: 980, mouth: 1 })],
    air: A({ dur: .5, air: 1, keys: () => pose(P(AIRUP, { fa: [1.6, 1.5], ba: [1.4, 1.3], lean: 1.1 })), box: [-20, -120, 160, 130], hit: [0, 1], dmg: 18, name: 'DIVING POUNCE!', type: 'launch', kx: 600, ky: -500, dive: [650, 1100], mouth: 1 }),
    special: A({ dur: .7, keys: ROAR_KEYS, hit: [.25, .3], box: [-450, -260, 900, 280], dmg: 6, name: 'ROAR!', type: 'stun', stun: 1.6, kx: 500, ky: -200, shake: 14, roar: 1, mouth: 1 })
  },
  shark: {
    chain: [A({ dur: .22, keys: MOVES.punch.keys, box: [0, -140, 105, 70], dmg: 11, mouth: 1, name: 'CHOMP!' }), A({ dur: .24, keys: MOVES.kick.keys, box: [0, -110, 105, 70], dmg: 11, mouth: 1 }), A({ dur: .34, keys: MOVES.roundhouse.keys, box: [-60, -140, 180, 110], dmg: 18, name: 'TAIL SLAP!', type: 'launch', kx: 650, ky: -550 })],
    air: A({ dur: .5, air: 1, keys: () => pose(P(AIRUP, { lean: 1.2 })), hit: [2, 2], dmg: 0, dive: [300, 1400], swim: 1 }),
    special: A({ dur: .2, keys: () => pose(CROUCH), hit: [2, 2], dmg: 0, swim: 1 })
  }
};

let BS = null; // the running stage
function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
const BI = { left: 0, right: 0, down: 0, atk: 0, jmp: 0, jHeld: 0 };
const ZOOM = () => W < 900 ? .9 : 1;
const VWW = () => W / ZOOM();

/* ---------- setup ---------- */
function startBeast(si) {
  const St = STAGES[si], vw = VWW();
  const zones = [0, 1, 2].map(i => ({ x0: 300 + i * (vw + 420), w: vw, waves: [3, 4, 5].map(n => n + si), wave: -1, done: false, orbWave: 1 }));
  const bossX0 = zones[2].x0 + vw + 520;
  const plats = [];
  for (const z of zones) plats.push({ x1: z.x0 + vw * .1, x2: z.x0 + vw * .3, y: GY - 150 }, { x1: z.x0 + vw * .66, x2: z.x0 + vw * .88, y: GY - 150 }, { x1: z.x0 + vw * .37, x2: z.x0 + vw * .59, y: GY - 290 });
  plats.push({ x1: bossX0 + 30, x2: bossX0 + 230, y: GY - 175 }, { x1: bossX0 + vw - 230, x2: bossX0 + vw - 30, y: GY - 175 });
  const crates = [];
  for (let i = 0; i < 3; i++) { const x = zones[i].x0 + vw + 140; crates.push({ x, y: GY, hp: 2, w: 62, h: 62 }, { x: x + 120, y: GY, hp: 2, w: 62, h: 62 }); }
  BS = { si, St, theme: THEMES[St.theme], zones, zi: 0, lock: null, bossX0, plats, crates, end: bossX0 + vw, enemies: [], projs: [], pickups: [], boss: null, cam: 0, deaths: 0, kills: 0, coins: 0, go: 0, ended: null, t: 0, slow: 1, zoomK: 1, satT: 0 };
  BS.player = mkBeastPlayer(); BS.player.x = 160; BS.cam = vw / 2;
  BS.checkpoint = 160;
  Object.assign(G, { scene: 'beast', mode: 'beast', parts: [], fx: [], decals: [], coinFx: [], combo: 0, maxCombo: 0, runCoins: 0, shownCoins: 0, banner: null, shake: 0, hitStop: 0, flashW: 0, flashR: 0, paused: false, ended: null });
  SAT = 0; BS.satT = 0;
  MUS.on = true; MUS.hype = false;
  banner(St.title.toUpperCase(), '#ffffff', 2.4, 'Clear each zone to win a power orb. Every orb makes you a stronger ' + BEASTS[St.beast].name + '!');
}
function mkBeastPlayer() { return { lvl: 0, x: 0, y: GY, vx: 0, vy: 0, dir: 1, onGround: true, surf: null, hp: 100, maxHp: 100, form: 'human', orbs: 0, state: 'idle', t: 0, atk: null, combo: 0, comboT: 0, inv: 1, jumps: 0, dropT: 0, pose: pose(STAND), mood: '', blinkT: 2, scale: 1, flash: 0, mouth: 0, skin: playerSkin(), alpha: 1 }; }
function formOf(p) { return FORMS[p.form]; }
function pScale(p) { return p.form === 'human' ? 1 : FORMS[p.form].scale * LV_SCALE[p.lvl]; }
function pDmg(p) { return p.form === 'human' ? 1 : FORMS[p.form].dmg * LV_DMG[p.lvl]; }
function pArmor(p) { return p.form === 'human' ? 1 : 1 - (1 - FORMS[p.form].armor) * LV_ARM[p.lvl]; }

/* ---------- input ---------- */
const BKEY = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down', ArrowUp: 'jmp', KeyW: 'jmp', Space: 'jmp', KeyJ: 'atk', KeyZ: 'atk', KeyK: 'atk', KeyX: 'atk', Enter: 'atk' };
addEventListener('keydown', e => { if (G.scene !== 'beast' || G.paused) return; const a = BKEY[e.code]; if (!a) return; e.preventDefault(); if (a === 'atk') { if (!e.repeat) BI.atk = 1; } else if (a === 'jmp') { if (!e.repeat) BI.jmp = 1; BI.jHeld = 1; } else BI[a] = 1; });
addEventListener('keyup', e => { const a = BKEY[e.code]; if (!a) return; if (a === 'jmp') BI.jHeld = 0; else if (a !== 'atk') BI[a] = 0; });
addEventListener('blur', () => { BI.left = BI.right = BI.down = BI.jHeld = 0; });
(() => {
  const zone = document.getElementById('joyzone'), knob = document.getElementById('joyknob'), base = document.getElementById('joybase');
  if (!zone) return;
  let id = null, ox = 0, oy = 0;
  const set = (dx, dy) => { const L = Math.hypot(dx, dy), m = 52, k = L > m ? m / L : 1; knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; BI.left = dx < -16 ? 1 : 0; BI.right = dx > 16 ? 1 : 0; BI.down = dy > 30 && Math.abs(dy) > Math.abs(dx) * .8 ? 1 : 0; };
  zone.addEventListener('touchstart', e => { e.preventDefault(); ac(); const t = e.changedTouches[0]; id = t.identifier; ox = t.clientX; oy = t.clientY; base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.classList.add('on'); set(0, 0); }, { passive: false });
  zone.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === id) set(t.clientX - ox, t.clientY - oy); }, { passive: false });
  const end = e => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; set(0, 0); base.classList.remove('on'); base.style.left = ''; base.style.top = ''; } };
  zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
  const btn = (el, on, off) => { if (!el) return; el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); ac(); on(); el.classList.add('dn'); }, { passive: false }); const up = e => { e.preventDefault(); off(); el.classList.remove('dn'); }; el.addEventListener('touchend', up); el.addEventListener('touchcancel', up); el.addEventListener('mousedown', e => { e.preventDefault(); on(); }); el.addEventListener('mouseup', off); };
  btn(document.getElementById('batk'), () => BI.atk = 1, () => { });
  btn(document.getElementById('bjmp'), () => { BI.jmp = 1; BI.jHeld = 1; }, () => BI.jHeld = 0);
})();

/* ---------- surfaces ---------- */
function bLand(x, prevY, y, drop) {
  let best = y >= GY ? GY : null, surf = best !== null ? 'ground' : null;
  if (!drop) for (const s of BS.plats) if (x >= s.x1 && x <= s.x2 && prevY <= s.y + 3 && y >= s.y && (best === null || s.y < best)) { best = s.y; surf = s; }
  return best === null ? null : { y: best, surf };
}
function bodyPhys(o, dt, grav = 2500) {
  const prevY = o.y; o.vy = Math.min(o.vy + grav * dt, 1800); o.x += o.vx * dt; o.y += o.vy * dt;
  o.onGround = false;
  if (o.vy >= 0) { const s = bLand(o.x, prevY, o.y, o.dropT > 0); if (s) { o.y = s.y; o.vy = 0; o.onGround = true; o.surf = s.surf; } }
  if (o.onGround && o.surf && o.surf !== 'ground' && (o.x < o.surf.x1 - 2 || o.x > o.surf.x2 + 2)) { o.onGround = false; o.surf = null; }
}
function camBounds() { const vw = VWW(); return BS.lock ? [BS.lock.x0, BS.lock.x0 + BS.lock.w] : [BS.cam - vw / 2, BS.cam + vw / 2]; }

/* ---------- player ---------- */
function bPlayer(dt) {
  const p = BS.player, F = formOf(p); p.t += dt; p.inv -= dt; p.comboT -= dt; p.flash = Math.max(0, p.flash - dt); p.dropT -= dt; p.mouth = Math.max(0, p.mouth - dt * 3);
  p.blinkT -= dt; if (p.blinkT < -.12) p.blinkT = rnd(1.5, 4);
  p.scale = lerp(p.scale, pScale(p), Math.min(1, dt * 6));
  const free = p.state === 'idle' || p.state === 'run' || p.state === 'air';
  if (p.state === 'transform') { p.vx = 0; p.vy = 0; p.pose = pose(P(STAND, { fa: [2.6, 3.0], ba: [-2.6, -3.0], lean: -.2 })); p.mood = 'angry'; if (p.t > p.tDur) finishTransform(); return; }
  if (p.state === 'swim') { // the shark's dive: a fin moves through the floor, then bursts up
    p.inv = .2; const mv = (BI.right ? 1 : 0) - (BI.left ? 1 : 0); if (mv) p.dir = mv; p.x += p.dir * 560 * dt; p.y = GY; if (Math.random() < .6) addP({ x: p.x - p.dir * 30, y: GY - 4, vx: -p.dir * 120, vy: rnd(-200, -80), size: rnd(4, 8), life: .4, max: .4, col: BS.St.theme === 'ice' ? '#ffffff' : '#c9b48a', grav: 900 });
    if (p.t > .85 || BI.atk || BI.jmp) { BI.atk = 0; BI.jmp = 0; p.state = 'air'; p.vy = -1100; p.onGround = false; p.t = 0; p.mouth = 1; sfx('big'); G.shake = 12; word(p.x, GY - 220, 'SHARK ATTACK!', '#9cc3e6', 46); burst(p.x, GY, 26, ['#ffffff', '#9cc3e6'], 600, 6, .6); hitArea(p.x, GY - 80, 170, 26 * pDmg(p) / 2, 0, 'launch', -800); }
    clampToView(p); return;
  }
  // start actions
  if (free && BI.atk) {
    BI.atk = 0; const set = ATK[p.form];
    let a;
    const lv = p.form === 'human' ? 3 : p.lvl;
    if (!p.onGround) a = lv >= 2 ? set.air : set.chain[0];
    else if (BI.down) a = lv >= 3 ? set.special : set.chain[0];
    else { const idx = p.comboT > 0 ? (p.combo + 1) % 3 : 0; p.combo = idx; a = set.chain[idx]; }
    startPAtk(p, a);
  } else if (p.state === 'attack' && BI.atk && p.t > p.atk.dur * .45 && p.atk !== ATK[p.form].air) { p.buffer = 1; BI.atk = 0; }
  if (BI.jmp) {
    BI.jmp = 0;
    if (free || p.state === 'attack' && !p.atk.air && p.t > p.atk.dur * .5) {
      if (p.onGround) { if (BI.down && p.surf && p.surf !== 'ground') { p.dropT = .3; p.onGround = false; p.y += 2; } else { p.vy = -F.jump; p.onGround = false; p.jumps = 1; sfx('jump'); dust(p.x, 4); p.state = 'air'; } }
      else if (F.double && p.jumps < 2) { p.vy = -F.jump * .9; p.jumps = 2; sfx('jump'); burst(p.x, p.y, 10, '#8de39a', 200, 4, .4); }
    }
  }
  const mv = (BI.right ? 1 : 0) - (BI.left ? 1 : 0);
  if (p.state === 'attack') {
    const a = p.atk, k = p.t / a.dur;
    p.pose = a.keys(Math.min(1, k)); p.mood = 'angry'; if (a.mouth) p.mouth = Math.max(p.mouth, a.mouth);
    if (a.lunge && k < .7) p.vx = p.dir * a.lunge * (1 - k); else if (!a.air && !a.roar && !a.swim && k < .45) p.vx = p.dir * 240; else if (!a.air) p.vx *= Math.pow(.001, dt);
    if (a.air && p.t > .08 && a.dive) { p.vx = p.dir * a.dive[0]; p.vy = a.dive[1]; }
    if (!p.hitDone || a.hit[1] - a.hit[0] > .2) if (k >= a.hit[0] && k <= a.hit[1]) pAttackHits(p, a);
    if (a.tongue) p.tongue = k < .55 ? Math.sin(Math.min(1, k / .55) * Math.PI) : 0;
    bodyPhys(p, dt);
    if (a.air && p.onGround) { endPAtk(p); if (a.swim) { p.state = 'swim'; p.t = 0; sfx('whoosh'); } else if (a.shock) { G.shake = 20; sfx('boom'); dust(p.x, 24); G.fx.push({ type: 'ring', x: p.x, y: GY, r: 10, max: a.shock, life: .4, t: 0 }); hitArea(p.x, p.y - 40, a.shock, a.dmg * pDmg(p), 0, 'launch', -700); word(p.x, p.y - 200, a.name, '#ffd23f', 50); } else dust(p.x, 8); }
    else if (!a.air && k >= 1) { if (a.swim) { p.state = 'swim'; p.t = 0; p.atk = null; sfx('whoosh'); } else endPAtk(p); }
  } else if (p.state === 'hurt') {
    p.pose = pose(HURT); p.mood = 'wide'; p.vx *= Math.pow(.05, dt); bodyPhys(p, dt); if (p.t > .35) p.state = 'idle';
  } else {
    const target = mv * F.speed; p.vx += clamp(target - p.vx, -3600 * dt, 3600 * dt); if (mv) p.dir = mv;
    bodyPhys(p, dt);
    if (p.onGround) { p.jumps = 0; if (Math.abs(p.vx) > 40) { p.state = 'run'; p.ph = (p.ph || 0) + dt * Math.abs(p.vx) / 26 / p.scale; p.pose = pose(walkPose(p.ph)); } else { p.state = 'idle'; const b = Math.sin(T * 4) * .05; p.pose = pose(STAND); p.pose.fa[1] += b; p.pose.ba[1] -= b; } }
    else { p.state = 'air'; p.pose = pose(p.vy < 0 ? AIRUP : P(AIRUP, { fl: [.6, .2], bl: [-.3, -.1] })); }
    if (BI.jHeld === 0 && p.vy < -300 && p.state === 'air') p.vy += 2500 * dt * .8; // short hop when jump is let go
    p.mood = '';
  }
  clampToView(p);
  // pickups
  for (const it of BS.pickups) if (!it.got && Math.abs(it.x - p.x) < 50 * p.scale && it.y > p.y - 170 * p.scale && it.y < p.y + 30) collect(it);
}
function clampToView(p) { const [l, r] = camBounds(); const lo = BS.lock ? l + 30 : Math.max(30, l + 30), hi = BS.lock ? r - 30 : Math.min(BS.end - 30, r + 2000); p.x = clamp(p.x, lo, BS.boss ? r - 30 : hi); }
function startPAtk(p, a) {
  p.state = 'attack'; p.atk = a; p.t = 0; p.hitDone = false; p.hitSet = new Set(); p.buffer = 0;
  if (!a.air) p.vx *= .3;
  if (a.air && a.dive) p.vy = -260;
  if (a.roar) { sfx('roar'); G.shake = 14; word(p.x, p.y - 230, 'ROAR!', '#ffd23f', 64); G.fx.push({ type: 'ring', x: p.x, y: p.y - 120, r: 20, max: 460, life: .45, t: 0 }); }
  else sfx('whoosh');
  if (a.tongue) p.tongueLen = 0;
}
function endPAtk(p) {
  const was = p.atk; p.atk = null; p.state = 'idle'; p.tongue = 0;
  if (was && ATK[p.form].chain.includes(was)) p.comboT = .45;
  if (p.buffer) { p.buffer = 0; BI.atk = 1; }
}
function atkBox(p, a) { const s = p.scale, [x, y, w, h] = a.box; return { x: p.dir > 0 ? p.x + x * s : p.x - (x + w) * s, y: p.y + y * s, w: w * s, h: h * s }; }
function pAttackHits(p, a) {
  const box = atkBox(p, a), dmg = a.dmg * pDmg(p);
  if (!a.tongue && box.y + box.h < p.y + 6) box.h = p.y + 6 - box.y;
  let any = false;
  if (a.tongue) { let best = null, bd = 1e9; for (const e of BS.enemies) if (!e.dead && overlap(box, eBox(e)) && Math.abs(e.x - p.x) < bd && !p.hitSet.has(e)) { best = e; bd = Math.abs(e.x - p.x); } p.tongueX = best ? best.x : p.x + p.dir * box.w; if (best) { p.hitSet.add(best); hitEnemyB(best, dmg, p.dir, a); best.x = lerp(best.x, p.x + p.dir * 70 * p.scale, .8); any = true; } }
  else for (const e of BS.enemies) if (!e.dead && !p.hitSet.has(e) && overlap(box, eBox(e))) {
    p.hitSet.add(e); any = true;
    if (a.throw) { e.hp = Math.min(e.hp, dmg); hitEnemyB(e, dmg, -p.dir, a); }
    else hitEnemyB(e, dmg, a.roar ? sign(e.x - p.x) || 1 : p.dir, a);
  }
  for (const c of BS.crates) if (c.hp > 0 && !p.hitSet.has(c) && overlap(box, { x: c.x - c.w / 2, y: c.y - c.h, w: c.w, h: c.h })) { p.hitSet.add(c); c.hp--; sfx('hit'); burst(c.x, c.y - 30, 10, ['#c9955a', '#7a5232'], 300, 6, .5); if (c.hp <= 0) breakCrate(c); any = true; }
  for (const b of BS.projs) if (b.enemy && b.deflect && overlap(box, { x: b.x - 20, y: b.y - 20, w: 40, h: 40 })) { b.enemy = false; b.vx = -b.vx * 1.4; b.vy = -Math.abs(b.vy) * .3; sfx('deflect'); word(b.x, b.y - 40, 'DEFLECT!', '#22e4ff', 34); }
  if (BS.boss && !BS.boss.dead && !p.hitSet.has(BS.boss)) for (const hb of BS.boss.hurt()) if (overlap(box, hb)) { p.hitSet.add(BS.boss); bossDamage(BS.boss, dmg * (a.name ? 1.2 : 1), a); any = true; break; }
  if (any) { p.hitDone = true; if (a.name && !a.roar) word(p.x + p.dir * 90, p.y - 200 * p.scale, a.name, '#ffd23f', 40); if (a.shake) G.shake = Math.max(G.shake, a.shake); }
}
function hitArea(x, y, r, dmg, _, type, ky) { for (const e of BS.enemies) if (!e.dead && Math.abs(e.x - x) < r && Math.abs(e.y - (y + 40)) < 160) hitEnemyB(e, dmg, sign(e.x - x) || 1, { type, kx: 500, ky }); if (BS.boss && !BS.boss.dead) for (const hb of BS.boss.hurt()) if (hb.x < x + r && hb.x + hb.w > x - r && hb.y + hb.h > y - 120) { bossDamage(BS.boss, dmg, {}); break; } }
function hurtPlayerB(dmg, dir, type = 'stun', ky = -300) {
  const p = BS.player; if (p.inv > 0 || p.state === 'transform' || p.state === 'swim' || BS.ended) return false;
  dmg *= pArmor(p); p.hp -= dmg; p.inv = .9; p.flash = .15; G.flashR = .35; G.shake = Math.max(G.shake, 10); G.hitStop = .07; sfx('hurt');
  G.combo = 0; MUS.hype = false;
  burst(p.x, p.y - 90 * p.scale, 14, ['#ff4f7a', '#ffffff'], 380, 5, .5);
  if (p.state !== 'attack' || p.form === 'human' || dmg > 14) { p.state = 'hurt'; p.t = 0; p.atk = null; p.tongue = 0; p.vx = dir * 420; if (type === 'launch') { p.vy = ky; p.onGround = false; } }
  if (p.hp <= 0) playerDown();
  return true;
}
function playerDown() {
  const p = BS.player; BS.deaths++; G.flashW = .6; sfx('lose');
  banner('KNOCKED DOWN!', '#ff3b6b', 1.6, 'Back to the start of this fight. Your powers stay!');
  p.hp = p.maxHp; p.inv = 2.5; p.state = 'idle'; p.vx = p.vy = 0; p.y = GY - 300; p.x = BS.lock ? BS.lock.x0 + 120 : BS.checkpoint;
  for (const e of BS.enemies) if (!e.dead && Math.abs(e.x - p.x) < 300) e.x += 300;
}

/* ---------- orbs, crates, pickups ---------- */
function breakCrate(c) { sfx('big'); for (let i = 0; i < 6; i++) addP({ type: 'plate', x: c.x + rnd(-20, 20), y: c.y - rnd(10, 50), vx: rnd(-300, 300), vy: rnd(-600, -300), grav: 1500, life: 1, max: 1, size: 18, col: '#a0703a', rot: rnd(0, 6), vr: rnd(-10, 10) }); bCoins(5, c.x, c.y - 40); if (Math.random() < .5) BS.pickups.push({ kind: 'heart', x: c.x, y: c.y - 30, vy: -400, t: 0 }); }
function bCoins(n, x, y) { G.runCoins += n; for (let i = 0; i < Math.min(n, 8); i++) G.coinFx.push({ x: x + rnd(-20, 20), y: y + rnd(-20, 20), vx: rnd(-260, 260), vy: rnd(-520, -260), t: 0, v: i === 0 ? n - Math.min(n, 8) + 1 : 1 }); }
function collect(it) {
  const p = BS.player; it.got = 1;
  if (it.kind === 'heart') { p.hp = Math.min(p.maxHp, p.hp + 35); sfx('heart'); word(p.x, p.y - 220, '+HEALTH', '#2ecc71', 34); return; }
  if (it.kind === 'orb') {
    p.orbs = Math.min(3, p.orbs + 1); sfx('heart'); G.flashW = .3; burst(it.x, it.y, 30, RAIN, 500, 6, .8, 200, 'paint');
    p.state = 'transform'; p.t = 0; p.atk = null; p.tDur = p.orbs === 1 ? 1.4 : 1; p.vx = 0; BS.slow = .35; MUS.hype = true; sfx('roar'); banner('POWER UP!', '#ffd23f', 1);
    BS.go = 3;
  }
}
function finishTransform() {
  const p = BS.player; p.form = BS.St.beast; p.lvl = p.orbs; p.state = 'idle'; p.inv = 1; BS.slow = 1; p.hp = p.maxHp;
  G.flashW = 1; G.shake = 24; sfx('super'); for (let i = 0; i < 4; i++) burst(p.x, p.y - 100, 30, RAIN, 700, 8, 1, 300, 'paint');
  const nm = BEASTS[p.form].name;
  banner(p.lvl === 1 ? 'YOU ARE A ' + nm + '!' : p.lvl === 2 ? nm + ' LEVEL 2!' : 'MEGA ' + nm + '!', '#ffd23f', 3, NEWMOVE[p.form][p.lvl] + (p.lvl > 1 ? ' · Bigger and stronger!' : ''));
  BS.satT = Math.min(1, BS.satT + .15);
}

/* ---------- enemies ---------- */
function eBox(e) { const s = e.scale; return e.state === 'down' ? { x: e.x - 50 * s, y: e.y - 40 * s, w: 100 * s, h: 40 * s } : { x: e.x - 24 * s, y: e.y - 128 * s, w: 48 * s, h: 128 * s }; }
function mkEnemyB(kind, x, li) {
  const e = { kind, x, y: GY, vx: 0, vy: 0, dir: -1, onGround: true, hp: 30, armour: 0, state: 'walk', t: 0, scale: 1, skin: ARMY, speed: 160 + li * 14, reach: 72, windT: Math.max(.4, .7 - li * .06), cool: rnd(.2, .8), ph: rnd(0, 6), mood: 'angry', blinkT: rnd(1, 3), rot: 0, alpha: 1, flash: 0, dmg: 8 + li * 2, dropT: 0 };
  if (kind === 'brute') { e.scale = 1.45; e.hp = 90; e.speed *= .65; e.reach = 100; e.dmg *= 1.8; }
  if (kind === 'armour') { e.armour = 25; e.skin = Object.assign({}, ARMY, { hat: 'helmet', chest: 1 }); }
  if (kind === 'jumper') { e.skin = Object.assign({}, ARMY, { hat: 'ninja', hatCol: '#111114' }); e.speed *= 1.2; e.hp = 25; }
  if (kind === 'laser') { e.weapon = 'laser'; e.hp = 25; }
  if (kind === 'sword' || kind === 'axe' || kind === 'hammer') { e.weapon = kind; e.reach = 100; e.hp = 35; e.dmg *= 1.3; }
  if (kind === 'slider') { e.speed *= 1.7; e.skin = Object.assign({}, ARMY, { hat: 'beanie' }); e.hp = 25; }
  if (kind === 'carrier') { e.skin = { body: '#e8f6ff', limb: '#9fd8ff', line: '#3a6a9a' }; e.hp = 40; e.speed = 250; e.mood = 'wide'; e.carrier = 1; }
  e.maxHp = e.hp; return e;
}
function spawnWave(z) {
  const n = z.waves[z.wave], li = BS.si * 2 + z.wave;
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? -1 : 1, fromTop = Math.random() < .35;
    const x = fromTop ? z.x0 + rnd(.15, .85) * z.w : side > 0 ? z.x0 + z.w + 40 + i * 50 : z.x0 - 40 - i * 50;
    const e = mkEnemyB(wpick(BS.St.mix), x, li); if (fromTop) { e.y = -100 - i * 80; e.vy = 0; e.onGround = false; }
    e.spawnDelay = i * .35; BS.enemies.push(e);
  }
}
function hitEnemyB(e, dmg, dir, a = {}) {
  if (e.dead) return;
  e.flash = .12; G.hitStop = Math.max(G.hitStop, dmg >= 18 ? .085 : .05); G.shake = Math.max(G.shake, dmg >= 18 ? 10 : 4);
  const big = dmg >= 18 || a.type === 'launch';
  sfx(big ? 'big' : 'hit', 1 + Math.min(1, G.combo / 30));
  G.fx.push({ type: 'impact', x: e.x - dir * 10, y: e.y - 80 * e.scale, r: big ? 66 : 44, life: .14, t: 0, rot: rnd(0, 6) });
  burst(e.x, e.y - 80 * e.scale, big ? 14 : 8, ['#ffffff', '#ffd23f', '#ffe9a8'], big ? 520 : 360, 4, .35, 400);
  G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); G.comboPop = 1; G.comboT = 2; MUS.hype = G.combo >= 10;
  if (e.armour > 0) { e.armour -= dmg; sfx('clang'); if (e.armour <= 0) { e.skin = ARMY; word(e.x, e.y - 190, 'ARMOUR OFF!', '#dfe6ee', 30); for (let i = 0; i < 4; i++) addP({ type: 'plate', x: e.x, y: e.y - rnd(70, 130), vx: dir * rnd(150, 420), vy: rnd(-600, -300), grav: 1500, life: 1.1, max: 1.1, size: 14, col: '#aab4c0', rot: rnd(0, 6), vr: rnd(-12, 12) }); } dmg *= .35; }
  e.hp -= dmg;
  if (e.hp <= 0) return killB(e, dir, big);
  if (a.stun) { e.state = 'dizzy'; e.t = 0; e.stunT = a.stun; e.vx = dir * 200; return; }
  if (big && e.kind !== 'brute') { e.state = 'down'; e.t = 0; e.lt = 0; e.rot = 0; e.vx = dir * Math.abs(a.kx || 400) * .8; e.vy = a.ky || -400; e.onGround = false; }
  else { e.state = 'hurt'; e.t = 0; e.vx = dir * (e.kind === 'brute' ? 70 : 150); }
}
function killB(e, dir, big) {
  e.dead = true; e.state = 'dead'; e.t = 0; e.mood = 'ko'; e.vx = dir * rnd(900, 1250) * (big ? 1.2 : 1); e.vy = rnd(-950, -650); e.spin = dir * rnd(9, 15); e.bounce = 0; e.onGround = false;
  BS.kills++; const m = G.combo >= 20 ? 3 : G.combo >= 10 ? 2 : 1;
  bCoins((e.kind === 'brute' ? 3 : 1) * m, e.x, e.y - 90 * e.scale);
  burst(e.x, e.y - 80 * e.scale, 22, RAIN, 520, 6, .7, 800, 'paint'); splat(e.x + dir * rnd(60, 150), GY + rnd(4, 26));
  if (e.carrier) { BS.pickups.push({ kind: 'orb', x: e.x, y: e.y - 80, vy: -500, t: 0 }); word(e.x, e.y - 200, 'POWER ORB!', '#ffd23f', 44); sfx('star'); }
  else if (Math.random() < .08) BS.pickups.push({ kind: 'heart', x: e.x, y: e.y - 60, vy: -400, t: 0 });
  if (e.y < GY - 60) word(e.x, e.y - 160, 'AIR KO!', '#ff8a1f', 34);
}
function bEnemy(e, dt) {
  const p = BS.player;
  e.flash = Math.max(0, e.flash - dt); e.blinkT -= dt; if (e.blinkT < -.12) e.blinkT = rnd(1.5, 4); e.dropT -= dt;
  if (e.spawnDelay > 0) { e.spawnDelay -= dt; return; }
  if (e.dead) {
    e.t += dt; e.vy += 2600 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.spin * dt;
    if (Math.abs(e.vx) > 600 && e.t < .7) for (const o of BS.enemies) if (o !== e && !o.dead && Math.abs(o.x - e.x) < 46 * o.scale && Math.abs(o.y - e.y) < 120) { hitEnemyB(o, 30, sign(e.vx), { type: 'launch', kx: 700, ky: -600 }); word(o.x, o.y - 200, 'STRIKE!', '#22e4ff', 40); }
    if (e.y >= GY && e.vy > 0) { e.y = GY; e.bounce++; if (e.bounce === 1) dust(e.x, 6); e.vy *= -.25; e.vx *= .45; e.spin = 0; e.rot = 0; if (e.bounce > 1) { e.vy = 0; e.vx *= .5; } }
    if (e.t > 1.1) e.alpha -= dt * 3; return;
  }
  e.t += dt;
  const dx = p.x - e.x, dist = Math.abs(dx), dy = p.y - e.y, d = sign(dx) || e.dir;
  const walk = sp => { e.vx = sp; e.ph += dt * Math.abs(sp) / 24 / e.scale; };
  if (e.state === 'down') { bodyPhys(e, dt); if (!e.onGround) { e.rot = lerp(e.rot, -.5 * (sign(e.vx) || 1), Math.min(1, dt * 6)); e.lt = 0; } else { if (!e.lt) dust(e.x, 4); e.rot = 0; e.vx *= Math.pow(.01, dt); e.lt = (e.lt || 0) + dt; } if (e.lt > .7) { e.state = 'getup'; e.t = 0; } return; }
  if (e.state === 'getup') { e.vx = 0; bodyPhys(e, dt); if (e.t > .35) { e.state = 'walk'; e.t = 0; } return; }
  if (e.state === 'hurt') { e.vx *= Math.pow(.02, dt); bodyPhys(e, dt); if (e.t > .32) { e.state = 'walk'; e.t = 0; } return; }
  if (e.state === 'dizzy') { e.vx *= Math.pow(.02, dt); bodyPhys(e, dt); if (Math.random() < .2) addP({ x: e.x + rnd(-20, 20), y: e.y - 150, vx: 0, vy: -20, size: 5, life: .4, max: .4, col: '#ffd23f', type: 'star' }); if (e.t > e.stunT) { e.state = 'walk'; e.t = 0; } return; }
  e.vx = 0;
  if (e.carrier) { // runs away and hops between ledges
    if (e.state !== 'flee') { e.state = 'flee'; e.fdir = -d; }
    if (dist < 260) e.fdir = -d; const z = BS.lock; if (z) { if (e.x < z.x0 + 50) e.fdir = 1; if (e.x > z.x0 + z.w - 50) e.fdir = -1; }
    walk(e.fdir * e.speed); e.dir = e.fdir; if (e.onGround && Math.random() < dt * .8) { e.vy = -950; e.onGround = false; }
    if (Math.random() < .4) addP({ x: e.x + rnd(-14, 14), y: e.y - rnd(20, 120), vx: 0, vy: -40, size: rnd(3, 5), life: .5, max: .5, col: pick(RAIN), type: 'star' });
    bodyPhys(e, dt); return;
  }
  if (BS.lock && !e.entered) { const c = BS.lock.x0 + BS.lock.w / 2; e.dir = sign(c - e.x) || 1; walk(e.dir * Math.max(e.speed, 180)); bodyPhys(e, dt); const L = BS.lock.x0 + 40, Rr = BS.lock.x0 + BS.lock.w - 40; if (e.x > L && e.x < Rr) e.entered = 1; return; }
  const same = Math.abs(dy) < 50;
  switch (e.state) {
    case 'walk':
      e.dir = d;
      if (e.kind === 'laser') { if (!same) walk(d * e.speed * .7); else if (dist > 420) walk(d * e.speed); else if (dist < 260) walk(-d * e.speed); else if (e.cool <= 0) { e.state = 'aim'; e.t = 0; } e.cool -= dt; break; }
      if (dy < -60 && e.onGround) { if (dist < 140 && (e.kind === 'jumper' || Math.random() < dt * 1.2)) { e.vy = -1000; e.onGround = false; e.vx = d * 200; } else walk(d * e.speed * (dist > 40 ? 1 : 0)); break; }
      if (dy > 60 && e.onGround && e.surf && e.surf !== 'ground') { walk(d * e.speed); if (dist < 60) e.dropT = .3; break; }
      if (dist > e.reach * e.scale * .9) walk(d * e.speed); else { e.cool -= dt; if (e.cool <= 0 && same) { e.state = 'wind'; e.t = 0; sfx('warn'); } }
      break;
    case 'wind': if (e.t > e.windT) { e.state = 'strike'; e.t = 0; const box = { x: e.dir > 0 ? e.x : e.x - e.reach * e.scale - 20, y: e.y - 130 * e.scale, w: e.reach * e.scale + 20, h: 130 * e.scale }; const pb = pBox(p); if (overlap(box, pb)) hurtPlayerB(e.dmg, e.dir, e.kind === 'brute' || e.weapon === 'hammer' ? 'launch' : 'stun', -420); } break;
    case 'strike': if (e.t > .3) { e.state = 'walk'; e.t = 0; e.cool = rnd(.7, 1.5); e.x -= e.dir * 30; } break;
    case 'aim': e.dir = d; if (e.t > .8) { BS.projs.push({ kind: 'bolt', x: e.x + d * 50, y: e.y - 98, vx: d * 480, vy: 0, enemy: true, deflect: true, dmg: 10, life: 4 }); sfx('zap'); e.state = 'walk'; e.t = 0; e.cool = rnd(1.4, 2.2); } break;
  }
  bodyPhys(e, dt);
  if (BS.lock) { const L = BS.lock.x0 + 40, Rr = BS.lock.x0 + BS.lock.w - 40; if (e.x > L && e.x < Rr) e.entered = 1; e.x = e.entered ? clamp(e.x, L, Rr) : clamp(e.x, BS.lock.x0 - 160, BS.lock.x0 + BS.lock.w + 160); }
}
function pBox(p) { const s = p.scale; return { x: p.x - 26 * s, y: p.y - 130 * s, w: 52 * s, h: 130 * s }; }
function bSpacing() {
  const al = BS.enemies.filter(e => !e.dead && !e.carrier && e.state !== 'down' && e.onGround && !(e.spawnDelay > 0));
  for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) { const a = al[i], b = al[j]; if (Math.abs(a.y - b.y) > 20) continue; const min = 34 * (a.scale + b.scale), dx = b.x - a.x; if (Math.abs(dx) < min) { const push = (min - Math.abs(dx)) / 2 * (sign(dx) || 1); a.x -= push; b.x += push; } }
}

/* ---------- projectiles ---------- */
function bProjs(dt) {
  const p = BS.player;
  for (const b of BS.projs) {
    b.life -= dt; b.t = (b.t || 0) + dt;
    if (b.delay > 0) { b.delay -= dt; continue; }
    b.vy += (b.grav || 0) * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.kind === 'shock' && Math.random() < .5) dust(b.x, 1);
    if (b.groundAt !== undefined && b.y >= b.groundAt) { b.life = 0; burst(b.x, b.groundAt, 12, b.col ? [b.col, '#ffffff'] : ['#ffffff', '#cccccc'], 300, 5, .4); sfx('hit'); }
    if (b.enemy) { const pb = pBox(p); if (b.x > pb.x - (b.r || 14) && b.x < pb.x + pb.w + (b.r || 14) && b.y > pb.y - (b.r || 14) && b.y < pb.y + pb.h + (b.r || 14)) { if (hurtPlayerB(b.dmg || 10, sign(b.vx) || (p.x > b.x ? 1 : -1), b.launch ? 'launch' : 'stun', -500) || !b.pierce) if (!b.pierce) b.life = 0; } }
    else { for (const e of BS.enemies) if (!e.dead && overlap({ x: b.x - 16, y: b.y - 16, w: 32, h: 32 }, eBox(e))) { hitEnemyB(e, 30, sign(b.vx), { type: 'launch', kx: 600, ky: -500 }); b.life = 0; break; } if (BS.boss && b.life > 0) for (const hb of BS.boss.hurt()) if (overlap({ x: b.x - 16, y: b.y - 16, w: 32, h: 32 }, hb)) { bossDamage(BS.boss, 30, {}); b.life = 0; break; } }
  }
  BS.projs = BS.projs.filter(b => b.life > 0);
}

/* ---------- zones and flow ---------- */
function bFlow(dt) {
  const p = BS.player, vw = VWW();
  if (!BS.lock && !BS.boss) {
    const z = BS.zones[BS.zi];
    if (z && !z.done && p.x > z.x0 + vw * .5 - 60) { BS.lock = z; z.wave = 0; spawnWave(z); BS.checkpoint = z.x0 + 100; BS.go = 0; }
    if (!z && p.x > BS.bossX0 + vw * .35) startBoss();
  }
  if (BS.lock && !BS.boss) {
    const z = BS.lock, alive = BS.enemies.filter(e => !e.dead).length;
    if (alive === 0 && !BS.enemies.some(e => e.spawnDelay > 0)) {
      if (z.wave < z.waves.length - 1) { z.wave++; spawnWave(z); if (z.wave === z.waves.length - 1) banner('LAST WAVE!', '#ff8a1f', 1); }
      else { z.done = true; BS.lock = null; BS.zi++; BS.satT = Math.min(.75, BS.satT + .25); sfx('win'); banner('ZONE CLEAR!', '#2ecc71', 1.4, 'Grab the power orb!'); spawnOrb(); BS.checkpoint = z.x0 + z.w + 60; for (let i = 0; i < 5; i++) burst(BS.cam + rnd(-400, 400), rnd(200, 450), 20, RAIN, 400, 6, 1, 300, 'paint'); }
    }
  }
  BS.go = Math.max(0, BS.go - dt * .3); if (BS.pickups.some(it => it.kind === 'orb')) BS.go = 0;
}

function spawnOrb() { const p = BS.player, vw = VWW(); BS.pickups.push({ kind: 'orb', float: 1, x: clamp(p.x + p.dir * 180, BS.cam - vw / 2 + 120, BS.cam + vw / 2 - 120), y: -60, t: 0 }); sfx('star'); }

/* ---------- bosses ---------- */
function startBoss() {
  const vw = VWW(), x0 = BS.bossX0, kind = BS.St.boss;
  BS.lock = { x0, w: vw }; BS.checkpoint = x0 + 120;
  const b = { kind, x: x0 + vw + 300, y: GY, dir: -1, t: 0, state: 'intro', flash: 0, dizzy: 0, ph: 0, phase: 1, x0, w: vw, cool: 1.5 };
  if (kind === 'thorn') Object.assign(b, { name: 'THORNBACK', sub: "Jack's forest guardian", hp: 700, half: 200, hurt: () => { const s = b.dir; return [{ x: b.x - 200, y: b.y - 280, w: 400, h: 280 }, { x: s > 0 ? b.x + 150 : b.x - 330, y: b.y - 280, w: 180, h: 200 }]; } });
  if (kind === 'croc') Object.assign(b, { name: 'CROC KING', sub: 'Ruler of the swamp', hp: 850, half: 240, hurt: () => { const s = b.dir; return [{ x: b.x - 240, y: b.y - 170, w: 480, h: 170 }, { x: s > 0 ? b.x + 200 : b.x - 450, y: b.y - 170, w: 250, h: 110 }]; } });
  if (kind === 'scorp') Object.assign(b, { name: 'SCORPION QUEEN', sub: 'Queen of the dunes', hp: 950, half: 230, hurt: () => { const r = [{ x: b.x - 170, y: b.y - 190, w: 340, h: 190 }]; if (b.tipX !== undefined) r.push({ x: b.x + b.tipX * b.dir - 50, y: b.y + b.tipY - 50, w: 100, h: 100 }); return r; } });
  if (kind === 'jack') Object.assign(b, { name: 'JACK', sub: 'The colour thief himself', hp: 1200, half: 60, y: -600, scale: 3.1, skin: { body: '#c1121f', limb: '#111114', hand: '#111114', line: '#000000', hat: 'crown', cape: 1 }, mood: 'angry', blinkT: 2, alpha: 1, rot: 0, hurt: () => [{ x: b.x - 70, y: b.y - 380, w: 140, h: 380 }] });
  b.maxHp = b.hp; BS.boss = b; MUS.hype = true;
  for (const e of BS.enemies) if (!e.dead) killB(e, 1, true);
}
function bossDamage(b, dmg, a) {
  if (b.dead || b.state === 'intro') return;
  dmg *= b.dizzy > 0 ? 1.6 : 1; b.hp -= dmg; b.flash = .1;
  G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); G.comboPop = 1; G.comboT = 2;
  G.hitStop = Math.max(G.hitStop, .06); G.shake = Math.max(G.shake, 8); sfx('big', 1 + Math.min(1, G.combo / 30));
  const hb = b.hurt()[0]; G.fx.push({ type: 'impact', x: clamp(BS.player.x + BS.player.dir * 90, hb.x, hb.x + hb.w), y: BS.player.y - 100 * BS.player.scale, r: 70, life: .14, t: 0, rot: rnd(0, 6) });
  burst(clamp(BS.player.x + BS.player.dir * 90, hb.x, hb.x + hb.w), BS.player.y - 100, 14, ['#ffffff', '#ffd23f', pick(RAIN)], 500, 5, .4, 400, 'paint');
  if (Math.random() < .3) bCoins(1, b.x, b.y - 200);
  if (b.phase === 1 && b.hp < b.maxHp * .5) { b.phase = 2; G.shake = 20; sfx('roar'); banner(b.name + ' IS ANGRY!', '#ff3b3b', 1.4); if (b.kind === 'thorn') b.thorns = 1; }
  if (b.hp <= 0) bossDie(b);
}
function bossDie(b) {
  b.dead = true; b.state = 'dead'; b.t = 0; BS.slow = .3; G.zoom = 1.1; sfx('roar'); banner(b.name + ' DEFEATED!', '#ffd23f', 2.2);
  BS.ended = { t: 0, win: true }; BS.satT = 1; MUS.hype = false;
  for (const e of BS.enemies) if (!e.dead) killB(e, 1, true);
}
function bBoss(dt) {
  const b = BS.boss; if (!b) return; const p = BS.player;
  b.t += dt; b.flash = Math.max(0, b.flash - dt); b.dizzy = Math.max(0, b.dizzy - dt);
  if (b.dead) { if (Math.random() < .5) burst(b.x + rnd(-200, 200), b.y - rnd(40, 300), 16, RAIN, 500, 7, .9, 200, 'paint'); if (b.t > 1.5) b.alpha = Math.max(0, (b.alpha ?? 1) - dt); b.ph += dt * 2; return; }
  const fast = b.phase === 2 ? 1.35 : 1, dx = p.x - b.x, d = sign(dx) || b.dir, L = b.x0 + 60, Rr = b.x0 + b.w - 60;
  const hitP = (box, dmg, type = 'launch', ky = -600) => { if (overlap(box, pBox(p))) hurtPlayerB(dmg, sign(p.x - b.x) || 1, type, ky); };
  const front = (w, h, off = 0) => b.dir > 0 ? { x: b.x + off, y: b.y - h, w, h } : { x: b.x - off - w, y: b.y - h, w, h };
  if (b.state === 'intro') {
    if (b.kind === 'jack') { b.y = Math.min(GY, b.y + 1200 * dt); b.x = lerp(b.x, Rr - 200, dt * 2); b.pose = pose(AIRUP); if (b.y >= GY && !b.landed) { b.landed = 1; G.shake = 26; dust(b.x, 30); sfx('roar'); banner(b.name, '#ff3b3b', 2.4, b.sub); } }
    else { b.x = Math.max(Rr - 220, b.x - 260 * dt); b.ph += dt * 4; if (b.x <= Rr - 220 && !b.landed) { b.landed = 1; G.shake = 20; sfx('roar'); banner(b.name, '#ff3b3b', 2.4, b.sub); b.mouth = 1; b.jaw = 1; b.claw = 1; } }
    if (b.landed && b.t > 2.8) { b.state = 'idle'; b.t = 0; b.mouth = 0; b.jaw = 0; b.claw = 0; }
    return;
  }
  b.cool -= dt * fast;
  const pick2 = () => { b.t = 0; };
  if (b.kind === 'thorn') {
    if (b.state === 'idle') { b.dir = d; b.head = lerp(b.head || 0, 0, dt * 4); if (Math.abs(dx) > 300) { b.x += d * 90 * fast * dt; b.ph += dt * 3; }
      if (b.cool <= 0) { b.state = Math.abs(dx) < 330 ? 'tusk' : pick(['charge', 'charge', 'thorns']); pick2(); if (b.state === 'charge') word(b.x, b.y - 330, 'CHARGE!', '#ff3b3b', 44); if (b.state === 'thorns') b.thorns = 1; } }
    else if (b.state === 'tusk') { b.head = b.t < .5 ? lerp(0, -.5, b.t / .5) : lerp(-.5, .5, Math.min(1, (b.t - .5) / .15)); b.mouth = .6; if (b.t > .55 && !b.done) { b.done = 1; hitP(front(260, 260, 120), 20); G.shake = 10; sfx('big'); } if (b.t > 1.1) { b.state = 'idle'; b.cool = rnd(.8, 1.4); b.done = 0; } }
    else if (b.state === 'charge') { if (b.t < .8) { b.head = .5; if (Math.random() < .5) dust(b.x - b.dir * 150, 2); } else { b.x += b.dir * 880 * fast * dt; b.ph += dt * 14; hitP(front(200, 250, 100), 22); if (b.x < L + 160 || b.x > Rr - 160) { b.x = clamp(b.x, L + 160, Rr - 160); b.state = 'idle'; b.dizzy = 2.2; b.cool = 2.4; G.shake = 24; sfx('boom'); word(b.x, b.y - 330, 'BONK! DIZZY!', '#ffd23f', 48); } } }
    else if (b.state === 'thorns') { if (b.t > .7 && !b.done) { b.done = 1; sfx('zap'); const n = b.phase === 2 ? 8 : 5; for (let i = 0; i < n; i++) { const tx = clamp(p.x + (i - (n - 1) / 2) * 120 + rnd(-30, 30), L, Rr); BS.projs.push({ kind: 'thorn', x: tx, y: -60, vx: 0, vy: 900, enemy: true, dmg: 12, delay: .6 + i * .12, mark: tx, groundAt: GY, col: '#7a9a3a', life: 4 }); } } if (b.t > 1.4) { b.state = 'idle'; b.thorns = b.phase === 2 ? 1 : 0; b.cool = rnd(.8, 1.4); b.done = 0; } }
    if (b.dizzy > 0) { b.head = .3; if (Math.random() < .3) addP({ x: b.x + b.dir * 200 + rnd(-30, 30), y: b.y - 320, vx: 0, vy: -20, size: 7, life: .5, max: .5, col: '#ffd23f', type: 'star' }); }
  }
  if (b.kind === 'croc') {
    if (b.state === 'idle') { b.dir = d; b.jaw = lerp(b.jaw || 0, 0, dt * 4); b.tail = lerp(b.tail || 0, 0, dt * 3); if (Math.abs(dx) > 380) { b.x += d * 80 * fast * dt; b.ph += dt * 3; }
      if (b.cool <= 0) { b.state = Math.abs(dx) < 520 ? pick(['snap', 'snap', 'sweep']) : pick(['spit', 'snap']); pick2(); } }
    else if (b.state === 'snap') { if (b.t < .7) b.jaw = b.t / .7; else if (b.t < .95) { b.jaw = Math.max(0, 1 - (b.t - .7) * 6); b.x += b.dir * 1100 * dt; hitP(front(300, 160, 200), 24); } else if (!b.done) { b.done = 1; G.shake = 14; sfx('big'); if (b.x < L + 260 || b.x > Rr - 260) { b.dizzy = 1.8; word(b.x, b.y - 260, 'STUCK!', '#ffd23f', 44); } b.x = clamp(b.x, L + 250, Rr - 250); } if (b.t > 1.6) { b.state = 'idle'; b.cool = rnd(.6, 1.2); b.done = 0; } }
    else if (b.state === 'sweep') { if (b.t < .6) { b.tail = -b.t / .6 * .6; } else if (b.t < 1) { b.tail = lerp(-.6, 1.4, (b.t - .6) / .4); const bx = b.dir > 0 ? b.x - 640 : b.x + 160; hitP({ x: bx, y: b.y - 70, w: 480, h: 70 }, 18, 'launch', -700); } else b.tail = lerp(1.4, 0, Math.min(1, (b.t - 1) * 2)); if (b.t > 1.4) { b.state = 'idle'; b.cool = rnd(.6, 1.1); } if (b.t > .5 && b.t < .6) word(b.x, b.y - 260, 'TAIL SWEEP! JUMP!', '#ffd23f', 36); }
    else if (b.state === 'spit') { b.jaw = Math.min(1, b.t * 2); if (b.t > .6 && !b.done) { b.done = 1; sfx('whoosh'); const n = b.phase === 2 ? 4 : 3; for (let i = 0; i < n; i++) { const tx = p.x + (i - (n - 1) / 2) * 150, mx = b.x + b.dir * 400, tt = 1.1; BS.projs.push({ kind: 'mud', x: mx, y: b.y - 120, vx: (tx - mx) / tt, vy: -(GY - b.y + 120) / tt - 1300 * tt / 2, grav: 1300, enemy: true, dmg: 12, groundAt: GY, col: '#6a5030', life: 4, r: 22 }); } } if (b.t > 1.3) { b.state = 'idle'; b.cool = rnd(.7, 1.2); b.done = 0; } }
  }
  if (b.kind === 'scorp') {
    const idleTip = [110 + Math.sin(T * 2) * 10, -360];
    if (b.state === 'idle') { b.dir = d; b.claw = lerp(b.claw || 0, 0, dt * 4); b.tipX = idleTip[0]; b.tipY = idleTip[1]; if (Math.abs(dx) > 340) { b.x += d * 120 * fast * dt; b.ph += dt * 6; } else if (Math.abs(dx) < 220) { b.x -= d * 140 * dt; b.ph += dt * 6; }
      if (b.cool <= 0) { b.state = Math.abs(dx) < 420 && Math.random() < .5 ? 'pinch' : 'sting'; pick2(); if (b.state === 'sting') { b.mark = clamp(p.x, L, Rr); b.stings = b.phase === 2 ? 2 : 1; } } }
    else if (b.state === 'pinch') { b.claw = b.t < .5 ? b.t / .5 : Math.max(0, 1 - (b.t - .5) * 6); if (b.t > .5 && !b.done) { b.done = 1; hitP(front(260, 220, 200), 20); sfx('clang'); } if (b.t > 1) { b.state = 'idle'; b.cool = rnd(.6, 1.2); b.done = 0; } }
    else if (b.state === 'sting') { const lx = (b.mark - b.x) * b.dir; if (b.t < .8) { b.tipX = lerp(idleTip[0], lx, b.t / .8 * .3); b.tipY = lerp(idleTip[1], -470, b.t / .8); } else if (b.t < .95) { const k = (b.t - .8) / .15; b.tipX = lerp(idleTip[0] + (lx - idleTip[0]) * .3, lx, k); b.tipY = lerp(-470, -30, k); } else { b.tipX = lx; b.tipY = -30; if (!b.done) { b.done = 1; G.shake = 16; sfx('boom'); dust(b.mark, 14); hitP({ x: b.mark - 70, y: GY - 160, w: 140, h: 160 }, 26); b.dizzy = 1.2; word(b.mark, GY - 200, 'HIT THE STINGER!', '#7cff5a', 34); } }
      if (b.t > 2.2) { b.done = 0; if (--b.stings > 0) { b.t = 0; b.mark = clamp(p.x, L, Rr); } else { b.state = 'idle'; b.cool = rnd(.7, 1.2); } } }
  }
  if (b.kind === 'jack') {
    b.blinkT -= dt; if (b.blinkT < -.12) b.blinkT = rnd(1.5, 4); b.glow = b.phase === 2;
    if (b.state === 'idle') { b.dir = d; if (Math.abs(dx) > 260) { b.x += d * 110 * fast * dt; b.ph = (b.ph || 0) + dt * 110 / 24 / 3; b.pose = walkPose(b.ph, .15); } else b.pose = pose(STAND);
      if (b.cool <= 0) { const opts = ['slam', 'beam', 'rain']; if (b.phase === 2) opts.push('summon', 'beam'); b.state = Math.abs(dx) < 300 ? 'slam' : pick(opts); pick2(); } }
    else if (b.state === 'slam') { b.pose = b.t < .7 ? lp(STAND, P(STAND, { fa: [3.0, 3.1], ba: [-3.0, -3.1], lean: -.2 }), ease(Math.min(1, b.t / .7))) : pose(P(CROUCH, { fa: [.4, .2], ba: [-.4, -.2], lean: .5 })); if (b.t > .75 && !b.done) { b.done = 1; G.shake = 26; sfx('boom'); dust(b.x, 30); hitP({ x: b.x - 260, y: GY - 200, w: 520, h: 200 }, 24); for (const s of [-1, 1]) BS.projs.push({ kind: 'shock', x: b.x + s * 150, y: GY - 20, vx: s * 620 * fast, vy: 0, enemy: true, pierce: 1, dmg: 14, launch: 1, life: 1.6, r: 26 }); } if (b.t > 1.4) { b.state = 'idle'; b.cool = rnd(.6, 1.1); b.done = 0; } }
    else if (b.state === 'beam') { b.pose = pose(P(STAND, { fa: [1.57, 1.57], ba: [1.5, 1.5], lean: .1 })); if (b.t < 1) { if (Math.random() < .6) addP({ x: b.x + b.dir * 150 + rnd(-30, 30), y: GY - 60 + rnd(-30, 30), vx: 0, vy: 0, size: 6, life: .3, max: .3, col: pick(RAIN), type: 'star' }); if (b.t > .6 && b.t < .7) word(b.x, b.y - 420, 'RAINBOW BEAM! JUMP!', '#ffd23f', 36); } else if (b.t < 1.5) { b.beam = 1; const bx = b.dir > 0 ? b.x + 100 : b.x0; hitP({ x: bx, y: GY - 70, w: b.dir > 0 ? b.x0 + b.w - bx : b.x - 100 - b.x0, h: 70 }, 18, 'launch', -600); } else b.beam = 0; if (b.t > 1.8) { b.state = 'idle'; b.cool = rnd(.6, 1); b.beam = 0; } }
    else if (b.state === 'rain') { b.pose = pose(P(STAND, { fa: [3.0, 3.1], ba: [-3.0, -3.1] })); if (b.t > .5 && !b.done) { b.done = 1; sfx('zap'); const n = b.phase === 2 ? 8 : 6; for (let i = 0; i < n; i++) { const tx = clamp(p.x + (i - (n - 1) / 2) * 140 + rnd(-40, 40), L, Rr); BS.projs.push({ kind: 'crystal', x: tx, y: -60, vx: 0, vy: 1000, enemy: true, dmg: 13, delay: .5 + i * .1, mark: tx, groundAt: GY, col: RAIN[i % 8], life: 4 }); } } if (b.t > 1.3) { b.state = 'idle'; b.cool = rnd(.7, 1.2); b.done = 0; } }
    else if (b.state === 'summon') { b.pose = pose(P(STAND, { fa: [2.6, 2.9], ba: [-2.6, -2.9], lean: -.2 })); if (b.t > .5 && !b.done) { b.done = 1; sfx('roar'); for (const s of [-1, 1]) { const e = mkEnemyB(pick(['grunt', 'armour', 'jumper']), s > 0 ? b.x0 + b.w + 40 : b.x0 - 40, 7); BS.enemies.push(e); } } if (b.t > 1.1) { b.state = 'idle'; b.cool = 1; b.done = 0; } }
  }
  b.x = clamp(b.x, L + 120, Rr - 120);
}

/* ---------- step ---------- */
function beastStep(dtRaw) {
  if (G.hitStop > 0) { G.hitStop -= dtRaw; dtRaw *= .06; }
  const dt = dtRaw * BS.slow;
  BS.t += dt;
  const p = BS.player;
  bPlayer(dt);
  for (const e of BS.enemies) bEnemy(e, dt);
  bSpacing();
  BS.enemies = BS.enemies.filter(e => e.alpha > 0);
  bProjs(dt); bBoss(dt); bFlow(dt);
  for (const it of BS.pickups) { if (it.float) { it.y = lerp(it.y, GY - 95, Math.min(1, dt * 2.2)); const dx = p.x - it.x; if (Math.abs(dx) < 600 && it.y > GY - 200) it.x += sign(dx) * Math.min(Math.abs(dx), 320 * dt); } else if (it.vy !== undefined && !it.landed) { it.vy += 1500 * dt; it.y += it.vy * dt; const s = bLand(it.x, it.y - it.vy * dt, it.y + 20, false); if (s && it.vy > 0) { it.y = s.y - 20; it.landed = 1; } } it.t += dt; }
  BS.pickups = BS.pickups.filter(it => !it.got);
  const vw = VWW();
  const target = BS.lock ? BS.lock.x0 + vw / 2 : Math.max(vw / 2, p.x + p.dir * 80);
  BS.cam = lerp(BS.cam, Math.min(target, BS.end - vw / 2), Math.min(1, dt * (BS.lock ? 4 : 5)));
  G.cam = BS.cam;
  G.zoom = lerp(G.zoom, 1, Math.min(1, dt * 4)); G.shake = Math.max(0, G.shake - dtRaw * 40); G.flashW = Math.max(0, G.flashW - dtRaw * 2); G.flashR = Math.max(0, G.flashR - dtRaw * 1.6); G.comboPop = Math.max(0, G.comboPop - dtRaw * 5);
  G.comboT = (G.comboT || 0) - dt; if (G.comboT <= 0 && G.combo) { G.combo = 0; MUS.hype = false; }
  if (G.banner) { G.banner.t -= dtRaw; if (G.banner.t <= 0) G.banner = null; }
  SAT = lerp(SAT, BS.satT, Math.min(1, dtRaw * 2));
  for (const pa of G.parts) { pa.life -= dt; pa.vy += (pa.grav || 0) * dt; pa.x += pa.vx * dt; pa.y += pa.vy * dt; pa.rot += (pa.vr || 0) * dt; if (pa.type === 'puff') { pa.vx *= Math.pow(.1, dt); pa.vy *= Math.pow(.3, dt); } if (pa.type === 'paint' && pa.y > GY + 10) { pa.y = GY + 10; pa.vx = 0; pa.vy = 0; pa.grav = 0; } }
  G.parts = G.parts.filter(pa => pa.life > 0); if (G.parts.length > 700) G.parts.splice(0, G.parts.length - 700);
  for (const f of G.fx) f.t += dt; G.fx = G.fx.filter(f => f.t < f.life);
  for (const d of G.decals) d.a = Math.min(1, d.a + dt * 6);
  if (BS.ended) { BS.ended.t += dtRaw; if (BS.ended.t > 1.2) BS.slow = lerp(BS.slow, 1, dtRaw * 2); if (BS.ended.t > 4 && !BS.ended.done) { BS.ended.done = 1; MUS.on = false; finishBeast(); } }
}

/* ---------- render ---------- */
function drawBeastWorld(dt) {
  const p = BS.player, z = ZOOM() * G.zoom, vw = VWW();
  const shx = G.shake ? rnd(-G.shake, G.shake) : 0, shy = G.shake ? rnd(-G.shake, G.shake) : 0;
  g.save();
  g.translate(W / 2 + shx, GY + 60 + shy); g.scale(z, z); g.translate(-W / 2, -(GY + 60));
  BS.theme.draw(BS.cam);
  g.save(); g.translate(W / 2 - BS.cam, 0);
  // platforms
  for (const s of BS.plats) { if (s.x2 < BS.cam - vw || s.x1 > BS.cam + vw) continue; const w = s.x2 - s.x1; g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse((s.x1 + s.x2) / 2, GY + 4, w / 2, 8, 0, 0, 7); g.fill(); g.fillStyle = col(shade(BS.St.slab, -.5)); g.beginPath(); g.roundRect ? g.roundRect(s.x1 - 4, s.y - 4, w + 8, 34, 10) : g.rect(s.x1 - 4, s.y - 4, w + 8, 34); g.fill(); g.fillStyle = col(BS.St.slab); g.beginPath(); g.roundRect ? g.roundRect(s.x1, s.y, w, 26, 8) : g.rect(s.x1, s.y, w, 26); g.fill(); g.fillStyle = col(BS.St.top); g.beginPath(); g.roundRect ? g.roundRect(s.x1, s.y - 3, w, 10, 5) : g.rect(s.x1, s.y - 3, w, 10); g.fill(); g.fillStyle = 'rgba(0,0,0,.18)'; for (let x = s.x1 + 20; x < s.x2 - 10; x += 34) g.fillRect(x, s.y + 12, 16, 4); }
  for (const c of BS.crates) if (c.hp > 0) { const x = c.x - c.w / 2, y = c.y - c.h; g.fillStyle = '#3a2410'; g.fillRect(x - 3, y - 3, c.w + 6, c.h + 6); g.fillStyle = c.hp < 2 ? '#9a6a34' : '#b07a3e'; g.fillRect(x, y, c.w, c.h); g.strokeStyle = '#6a4420'; g.lineWidth = 5; g.strokeRect(x + 5, y + 5, c.w - 10, c.h - 10); g.beginPath(); g.moveTo(x + 6, y + 6); g.lineTo(x + c.w - 6, y + c.h - 6); g.stroke(); }
  for (const d of G.decals) { if (Math.abs(d.x - BS.cam) > vw) continue; g.globalAlpha = d.a * .92; g.fillStyle = d.c; for (const [bx, by, r] of d.blobs) { g.beginPath(); g.ellipse(d.x + bx, d.y + by * .4, r * 1.6, r * .45, 0, 0, 7); g.fill(); } } g.globalAlpha = 1;
  // projectile warnings
  for (const b of BS.projs) if (b.mark !== undefined && (b.delay > 0 || b.y < GY - 40)) { g.fillStyle = `rgba(255,40,60,${.3 + .2 * Math.sin(T * 20)})`; g.beginPath(); g.ellipse(b.mark, GY + 4, 46, 11, 0, 0, 7); g.fill(); }
  if (BS.boss && BS.boss.state === 'sting' && BS.boss.t < .95) { g.fillStyle = `rgba(124,255,90,${.35 + .25 * Math.sin(T * 24)})`; g.beginPath(); g.ellipse(BS.boss.mark, GY + 4, 74, 14, 0, 0, 7); g.fill(); }
  for (const it of BS.pickups) { const bob = Math.sin(T * 4 + it.x) * 6; if (it.kind === 'orb') { const gr = g.createRadialGradient(it.x, it.y + bob, 2, it.x, it.y + bob, 46); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, `hsla(${T * 200 % 360},95%,65%,.9)`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(it.x, it.y + bob, 46, 0, 7); g.fill(); } else { heartPath(it.x, it.y + bob, 1.2); g.fillStyle = '#ff3b6b'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#000'; g.stroke(); } }
  // boss behind fighters
  const b = BS.boss;
  if (b) drawBossB(b);
  for (const e of BS.enemies) if (e.dead && !(e.spawnDelay > 0)) { e.pose = pose(e.bounce >= 1 ? DOWN : FLAIL); drawFig(e); }
  for (const e of BS.enemies) if (!e.dead && !(e.spawnDelay > 0)) drawEnemyB(e);
  // player
  if (!(p.inv > 0 && p.state !== 'attack' && p.state !== 'transform' && p.state !== 'swim' && (T * 14 | 0) % 2)) drawPlayerB(p);
  for (const pr of BS.projs) drawProjB(pr);
  drawFx(); drawParts();
  g.restore();
  if (BS.theme.front) BS.theme.front(BS.cam);
  g.restore();
  const vg = g.createRadialGradient(W / 2, H * .55, H * .45, W / 2, H * .55, W * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (G.flashR > 0) { g.fillStyle = `rgba(255,30,60,${G.flashR * .5})`; g.fillRect(0, 0, W, H); }
  if (G.flashW > 0) { g.fillStyle = `rgba(255,255,255,${G.flashW})`; g.fillRect(0, 0, W, H); }
  drawBeastHUD(dt);
}
function drawPlayerB(p) {
  if (p.state === 'swim') { const x = p.x, y = GY; g.fillStyle = '#3b5a7c'; g.strokeStyle = '#122238'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - p.dir * 30, y); g.quadraticCurveTo(x - p.dir * 10, y - 60, x + p.dir * 20, y - 70); g.quadraticCurveTo(x + p.dir * 10, y - 30, x + p.dir * 30, y); g.closePath(); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x - 50, y - 3, 100, 5); return; }
  if (p.state === 'transform') { const k = Math.min(1, p.t / 1.6); for (let i = 0; i < 3; i++) addP({ x: p.x + rnd(-60, 60), y: p.y - rnd(0, 40), vx: 0, vy: -rnd(200, 500), size: rnd(4, 8), life: .6, max: .6, col: pick(RAIN), type: 'star' }); aura(p.x, p.y - 90, 120 + k * 120, 'rgba(255,240,170,A)', .4 + k * .5); }
  if (p.form === 'human') { if (p.orbs > 0) aura(p.x, p.y - 80 * p.scale, (70 + p.orbs * 25) * p.scale, p.orbs === 1 ? 'rgba(34,228,255,A)' : 'rgba(255,210,63,A)', .25 + .1 * Math.sin(T * 6)); drawFig(p); if (p.flash > 0) drawFig(p, { ghost: '#ffffff', alpha: p.flash * 6 }); }
  else { p.aura = p.lvl >= 3; const pts = drawBeast(p); if (p.tongue > 0 && p.form === 'lizard') { const mx = pts.mouth[0], my = pts.mouth[1], tx = lerp(mx, p.tongueX || mx + p.dir * 340, p.tongue); g.strokeStyle = '#7a1424'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(mx, my); g.quadraticCurveTo((mx + tx) / 2, my - 20, tx, my + 6); g.stroke(); g.strokeStyle = '#ff6f8f'; g.lineWidth = 7; g.stroke(); oval(tx, my + 6, 11, 9, '#ff6f8f'); } }
}
function drawEnemyB(e) {
  let ps;
  if (e.state === 'hurt') ps = pose(HURT);
  else if (e.state === 'down') ps = pose(e.onGround ? DOWN : HURT);
  else if (e.state === 'getup') ps = lp(DOWN, STAND, ease(Math.min(1, e.t / .35)));
  else if (e.state === 'dizzy') ps = pose(P(HURT, { lean: -.2 + Math.sin(T * 8) * .2 }));
  else if (e.state === 'wind') ps = lp(STAND, WIND, ease(Math.min(1, e.t / e.windT)));
  else if (e.state === 'strike') ps = pose(e.weapon && e.weapon !== 'laser' ? P(STRIKE, { fa: [1.1, .9], lean: .45 }) : STRIKE);
  else if (e.state === 'aim') ps = pose(AIM);
  else if (!e.onGround) ps = pose(AIRUP);
  else if (Math.abs(e.vx) > 20) ps = walkPose(e.ph, e.carrier ? .35 : .18);
  else ps = pose(STAND);
  e.pose = ps;
  if (e.carrier) aura(e.x, e.y - 70, 90, 'rgba(160,220,255,A)', .45 + .15 * Math.sin(T * 8));
  if (e.state === 'wind' || e.state === 'aim') { const k = Math.min(1, e.t / (e.state === 'aim' ? .8 : e.windT)); g.save(); g.globalAlpha = .35 + .4 * k; g.fillStyle = '#ff2a4a'; g.beginPath(); g.ellipse(e.x, e.y + 3, 40 * e.scale, 10 * e.scale, 0, 0, 7); g.fill(); g.restore(); }
  drawFig(e); if (e.flash > 0) drawFig(e, { ghost: '#ffffff', alpha: Math.min(1, e.flash * 6) });
  const top = e.y - 170 * e.scale;
  if (e.state === 'wind' || e.state === 'aim') { const k = Math.min(1, e.t / (e.state === 'aim' ? .8 : e.windT)); g.font = `${26 + k * 14}px Bungee, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = '#000'; g.strokeText('!', e.x, top - 10); g.fillStyle = k > .7 ? '#ff2a4a' : '#ffd23f'; g.fillText('!', e.x, top - 10); }
  if (e.maxHp > 30 && e.hp < e.maxHp && !e.carrier) { g.fillStyle = '#000'; g.fillRect(e.x - 32, top + 6, 64, 9); g.fillStyle = '#ff3b3b'; g.fillRect(e.x - 30, top + 8, 60 * Math.max(0, e.hp / e.maxHp), 5); }
}
function drawBossB(b) {
  g.save(); g.globalAlpha = b.alpha ?? 1;
  if (b.dead) { g.translate(b.x, b.y); g.rotate(Math.sin(T * 30) * .02); g.translate(-b.x, -b.y); }
  if (b.kind === 'thorn') drawThornback(b);
  else if (b.kind === 'croc') drawCroc(b);
  else if (b.kind === 'scorp') drawScorpion(b);
  else if (b.kind === 'jack') {
    aura(b.x, b.y - 200, 300, b.phase === 2 ? 'rgba(255,60,90,A)' : 'rgba(255,200,80,A)', .3 + .1 * Math.sin(T * 5));
    if (b.beam) { const x1 = b.x + b.dir * 110, x2 = b.dir > 0 ? b.x0 + b.w + 100 : b.x0 - 100; const y = GY - 36; for (let i = 0; i < 6; i++) { g.strokeStyle = RAIN[(i + (T * 20 | 0)) % 8]; g.lineWidth = 60 - i * 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y); g.stroke(); } g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y); g.stroke(); }
    b.flashT = b.flash; drawFig(b); if (b.flash > 0) drawFig(b, { ghost: '#ffffff', alpha: b.flash * 6 });
  }
  g.restore();
  if (b.dizzy > 0 && b.kind !== 'thorn') for (let i = 0; i < 3; i++) { const a = T * 6 + i * 2.1, x = b.x + Math.cos(a) * 60, y = b.y - (b.kind === 'jack' ? 420 : 260) + Math.sin(a) * 14; g.fillStyle = '#ffd23f'; g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-9, -2.5, 18, 5); g.fillRect(-2.5, -9, 5, 18); g.restore(); }
}
function drawProjB(b) {
  if (b.delay > 0) return;
  if (b.kind === 'bolt') { g.strokeStyle = b.enemy ? '#ff2fa8' : '#22e4ff'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(b.x - sign(b.vx) * 46, b.y); g.lineTo(b.x, b.y); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); }
  else if (b.kind === 'thorn') { g.save(); g.translate(b.x, b.y); g.fillStyle = '#1a2a08'; g.beginPath(); g.moveTo(-12, -40); g.lineTo(0, 14); g.lineTo(12, -40); g.fill(); g.fillStyle = '#b8e060'; g.beginPath(); g.moveTo(-8, -36); g.lineTo(0, 8); g.lineTo(8, -36); g.fill(); g.restore(); }
  else if (b.kind === 'mud') { oval(b.x, b.y, 24, 20, '#2a1a08'); oval(b.x, b.y, 20, 16, '#6a5030'); oval(b.x - 6, b.y - 6, 6, 4, '#8a7050'); }
  else if (b.kind === 'crystal') { g.save(); g.translate(b.x, b.y); g.shadowColor = b.col; g.shadowBlur = 20; g.fillStyle = b.col; g.beginPath(); g.moveTo(0, 24); g.lineTo(14, -6); g.lineTo(0, -40); g.lineTo(-14, -6); g.closePath(); g.fill(); g.restore(); }
  else if (b.kind === 'shock') { g.fillStyle = 'rgba(255,90,90,.85)'; g.beginPath(); g.moveTo(b.x - 30, GY); g.quadraticCurveTo(b.x, GY - 80, b.x + 30, GY); g.fill(); g.fillStyle = 'rgba(255,220,120,.9)'; g.beginPath(); g.moveTo(b.x - 16, GY); g.quadraticCurveTo(b.x, GY - 44, b.x + 16, GY); g.fill(); }
}
function drawBeastHUD(dt) {
  const p = BS.player;
  // portrait + health + orbs
  g.fillStyle = '#000'; g.beginPath(); g.arc(52, 54, 38, 0, 7); g.fill(); g.fillStyle = p.form === 'human' ? '#2a1d4d' : BEASTS[p.form].fur; g.beginPath(); g.arc(52, 54, 33, 0, 7); g.fill();
  g.save(); g.translate(52, 88); g.scale(.5, .5); g.translate(0, 0);
  if (p.form === 'human') drawFig({ x: 0, y: 30, dir: 1, scale: 1, pose: pose(STAND), skin: p.skin, mood: '', blinkT: 2 }, { noShadow: 1 }); else { const f = { form: p.form, x: 0, y: 110, dir: 1, scale: 1, pose: pose(STAND), mood: 'angry' }; g.save(); g.beginPath(); g.arc(0, -68, 66, 0, 7); g.clip(); drawBeast(f); g.restore(); }
  g.restore();
  const hk = clamp(p.hp / p.maxHp, 0, 1); g.fillStyle = '#000'; g.fillRect(96, 26, 266, 26); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(99, 29, 260, 20); const hg = g.createLinearGradient(99, 0, 359, 0); hg.addColorStop(0, hk > .3 ? '#2ecc71' : '#ff3b3b'); hg.addColorStop(1, hk > .3 ? '#a8f0c0' : '#ff8a8a'); g.fillStyle = hg; g.fillRect(99, 29, 260 * hk, 20);
  txt(p.form === 'human' ? 'YOU' : (p.lvl >= 3 ? 'MEGA ' : '') + BEASTS[p.form].name + (p.lvl < 3 ? ' LV' + p.lvl : ''), 104, 70, 16, '#ffffff', 'left');
  for (let i = 0; i < 3; i++) { const x = 250 + i * 36, y = 72, on = i < p.orbs; g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); if (on) { const gr = g.createRadialGradient(x, y, 1, x, y, 13); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, `hsl(${(T * 200 + i * 90) % 360},95%,60%)`); g.fillStyle = gr; } else g.fillStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); }
  // stage + go arrow
  txt(BS.St.title.toUpperCase(), W / 2, 30, 20, '#ffffff', 'center');
  if (!BS.boss) { const done = BS.zones.filter(z => z.done).length; for (let i = 0; i < 4; i++) { const x = W / 2 - 54 + i * 36; g.fillStyle = '#000'; g.beginPath(); g.arc(x, 60, 10, 0, 7); g.fill(); g.fillStyle = i < done ? '#2ecc71' : i === 3 ? '#ff3b3b' : 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(x, 60, 7, 0, 7); g.fill(); } }
  if (BS.go > 0 && !BS.lock && (T * 3 | 0) % 2) txt('GO →', W - 150, H / 2, 54, '#2ecc71', 'center');
  // coins + combo
  G.shownCoins = Math.min(G.runCoins, G.shownCoins);
  const cx = W - 70;
  g.fillStyle = '#ffd23f'; g.strokeStyle = '#8a5a00'; g.lineWidth = 4; g.beginPath(); g.arc(cx - 70, 104, 15, 0, 7); g.fill(); g.stroke(); txt(String(G.shownCoins), cx - 48, 105, 26, '#ffd23f', 'left');
  const z = ZOOM() * G.zoom, scx = x => (x - BS.cam) * z + W / 2, scy = y => (y - GY - 60) * z + GY + 60;
  for (const c of G.coinFx) { c.t += dt; let x, y; if (c.t < .35) { c.vy += 1800 * dt; c.x += c.vx * dt; c.y += c.vy * dt; x = scx(c.x); y = scy(c.y); c.sx = x; c.sy = y; } else { const k = Math.min(1, (c.t - .35) / .35); x = lerp(c.sx, cx - 70, ease(k)); y = lerp(c.sy, 104, ease(k)); if (k >= 1 && !c.done) { c.done = 1; G.shownCoins += c.v; sfx('coin', 1 + Math.random() * .2); } } if (!c.done) { g.fillStyle = '#ffd23f'; g.strokeStyle = '#8a5a00'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 11 * Math.abs(Math.cos(T * 10 + c.vx)) + 2, 11, 0, 0, 7); g.fill(); g.stroke(); } }
  G.coinFx = G.coinFx.filter(c => !c.done); if (!G.coinFx.length) G.shownCoins = G.runCoins;
  if (G.combo >= 3) { const s = 1 + G.comboPop * .35; g.save(); g.translate(W - 120, H * .36); g.scale(s, s); g.rotate(-.06); txt(String(G.combo), 0, 0, 58, G.combo >= 20 ? '#ff4fb8' : G.combo >= 10 ? '#ffd23f' : '#ffffff', 'center'); txt('HITS', 0, 40, 18, '#ffffff', 'center'); g.restore(); }
  // boss bar
  const b = BS.boss; if (b && !b.dead && b.state !== 'intro') { const bw = Math.min(620, W * .6), bx = W / 2 - bw / 2, by = H - 46; txt(b.name, W / 2, by - 18, 22, '#ffffff', 'center'); g.fillStyle = '#000'; g.fillRect(bx - 4, by - 4, bw + 8, 26); const gr = g.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, '#ff3b3b'); gr.addColorStop(1, b.phase === 2 ? '#ff8a1f' : '#ff4fb8'); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(bx, by, bw, 18); g.fillStyle = gr; g.fillRect(bx, by, bw * Math.max(0, b.hp / b.maxHp), 18); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(bx + bw * .5 - 1, by, 3, 18); }
  if (G.banner) { const bn = G.banner, k = bn.t / bn.max; g.save(); g.globalAlpha = Math.min(1, k * 5, (1 - k) * 10 + .3); g.translate(W / 2, H * .3); const s = 1 + Math.max(0, k - .85) * 3; g.scale(s, s); txt(bn.text, 0, 0, 56, bn.col, 'center'); if (bn.sub) { const lines = bn.sub.split(' · '); lines.forEach((l, i) => txt(l, 0, 48 + i * 28, lines.length > 1 ? 20 : 24, '#ffffff', 'center', 'Fredoka')); } g.restore(); }
  if (BS.si === 0 && BS.t < 9 && !G.banner) { g.save(); g.globalAlpha = Math.min(1, (9 - BS.t)); txt(G.touch ? 'Left thumb: move · Right: ATTACK and JUMP' : 'Move ← →   Jump ↑ / Space   Attack J   Down + Attack = special', W / 2, H - 90, 22, '#ffffff', 'center', 'Fredoka'); g.restore(); }
}

/* ---------- results ---------- */
function finishBeast() {
  const si = BS.si, stars = BS.deaths === 0 ? 3 : BS.deaths <= 2 ? 2 : 1, bonus = 100 + si * 60 + stars * 25, last = si === STAGES.length - 1;
  S.bst = S.bst || []; S.bst[si] = Math.max(S.bst[si] || 0, stars);
  if (last && !S.owned.includes('c_rainbow')) S.owned.push('c_rainbow');
  const got = G.runCoins + bonus; S.coins += got; save();
  $('rtitle').textContent = last ? 'You saved the colours!' : 'Stage clear!';
  $('rstars').innerHTML = [0, 1, 2].map(k => `<i class="${k < stars ? 'on' : ''}" style="animation-delay:${.25 + k * .3}s">★</i>`).join('');
  for (let k = 0; k < stars; k++) setTimeout(() => sfx('star', 1 + k * .25), 300 + k * 300);
  $('rstats').innerHTML = `<div><b>${BS.kills}</b>knockouts</div><div><b>${G.maxCombo}</b>best combo</div><div><b>${BS.deaths === 0 ? 'Perfect' : BS.deaths}</b>${BS.deaths === 0 ? 'never knocked down' : 'knock-downs'}</div>`;
  $('rearn').innerHTML = `<i class="coin"></i> +${got} coins <small>(${G.runCoins} from knockouts + ${bonus} for beating ${BS.boss ? BS.boss.name : 'the boss'})</small>`;
  $('rgoal').innerHTML = last ? 'Jack is beaten! The <b>Rainbow</b> colour is yours in the shop.' : `Next: <b>${STAGES[si + 1].title}</b>, where you become a <b>${BEASTS[STAGES[si + 1].beast].name}</b>!`;
  const btns = [];
  if (!last) btns.push('<button class="btn hot" id="rnext">Next stage ▶</button>');
  btns.push('<button class="btn ghost" id="ragain">Replay</button><button class="btn sun" data-go="shop">Shop</button><button class="btn ghost" data-go="story">Stages</button>');
  $('rbtns').innerHTML = btns.join('');
  if ($('rnext')) $('rnext').onclick = () => { sfx('click'); playBeast(si + 1); };
  $('ragain').onclick = () => { sfx('click'); playBeast(si); };
  show('result'); G.scene = 'result';
}
