'use strict';
/* Stick Fight 2: menus, level map, shop (skins and power-ups), results and saving.
   Stick Fight coins are saved in this browser only. They are not arcade coins and can't be bought. */
const SAVE_KEY = 'stickfight.v2';
const S = (() => {
  const d = { coins: 0, owned: ['c_grey'], eq: { color: 'c_grey', face: '', theme: '' }, stars: [], best: 0, tut: 0, sound: 1, up: { heart: 0, reach: 0, super: 0, coins: 0 } };
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) { Object.assign(d, s); d.up = Object.assign({ heart: 0, reach: 0, super: 0, coins: 0 }, s.up); } else { const o = JSON.parse(localStorage.getItem('stickfight.v1')); if (o) { d.coins = o.coins || 0; d.owned = o.owned || d.owned; d.eq = o.eq || d.eq; d.sound = o.sound ?? 1; } } } catch (e) { }
  return d;
})();
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
AU.on = !!S.sound;

const SHOP = [
  { id: 'c_grey', cat: 'color', name: 'Grey', price: 0, body: '#9b9ba8' },
  { id: 'c_blue', cat: 'color', name: 'Blue', price: 60, body: '#2f7bff' },
  { id: 'c_green', cat: 'color', name: 'Green', price: 60, body: '#2ecc71' },
  { id: 'c_yellow', cat: 'color', name: 'Yellow', price: 60, body: '#ffd23f' },
  { id: 'c_orange', cat: 'color', name: 'Orange', price: 60, body: '#ff8a1f' },
  { id: 'c_purple', cat: 'color', name: 'Purple', price: 60, body: '#8e44ff' },
  { id: 'c_pink', cat: 'color', name: 'Pink', price: 60, body: '#ff5fb8' },
  { id: 'c_cyan', cat: 'color', name: 'Neon cyan', price: 90, body: '#22e4ff' },
  { id: 'c_white', cat: 'color', name: 'White', price: 90, body: '#f2f2f2' },
  { id: 'c_black', cat: 'color', name: 'Black', price: 90, body: '#2b2b33' },
  { id: 'c_gold', cat: 'color', name: 'Gold', price: 300, body: '#f5c542' },
  { id: 'c_rainbow', cat: 'color', name: 'Rainbow', price: 0, body: 'rainbow', lock: 'Beat Jack' },
  { id: 'f_headband', cat: 'face', name: 'Headband', price: 50, hat: 'headband' },
  { id: 'f_shades', cat: 'face', name: 'Sunglasses', price: 80, face: 'shades' },
  { id: 'f_tache', cat: 'face', name: 'Moustache', price: 70, face: 'tache' },
  { id: 'f_patch', cat: 'face', name: 'Eye patch', price: 70, face: 'patch' },
  { id: 'f_goggles', cat: 'face', name: 'Goggles', price: 80, face: 'goggles' },
  { id: 'f_mask', cat: 'face', name: 'Hero mask', price: 100, face: 'mask' },
  { id: 't_cowboy', cat: 'theme', name: 'Cowboy', price: 250, skin: { body: '#c98a4b', hat: 'cowboy', face: 'bandana' } },
  { id: 't_clown', cat: 'theme', name: 'Clown', price: 250, skin: { body: '#f2f2f2', limb: '#2f7bff', hat: 'clown', face: 'nose' } },
  { id: 't_ninja', cat: 'theme', name: 'Ninja', price: 350, skin: { body: '#26262e', hat: 'ninja', face: 'ninjamask' } },
  { id: 't_party', cat: 'theme', name: 'Pink Party', price: 350, skin: { body: '#ff6fc8', hat: 'tiara' } }
];
const UPGRADES = [
  { id: 'heart', name: 'Extra heart', desc: 'Start every fight with one more heart.', price: [150, 400] },
  { id: 'reach', name: 'Longer reach', desc: 'Hit baddies from further away.', price: [100, 250, 500] },
  { id: 'super', name: 'Faster super', desc: 'Your SUPER fills up quicker.', price: [120, 300, 600] },
  { id: 'coins', name: 'Coin magnet', desc: '+20% coins from every knockout.', price: [200, 450, 800] }
];
const item = id => SHOP.find(s => s.id === id);
function skinOf(color, face, theme) { const c = item(color) || item('c_grey'), f = item(face), t = item(theme); const sk = { body: c.body }; if (t) Object.assign(sk, t.skin); if (f) { if (f.face) sk.face = f.face; if (f.hat && !(t && t.skin.hat)) sk.hat = f.hat; } return sk; }
function playerSkin() { return skinOf(S.eq.color, S.eq.face, S.eq.theme); }

/* ---------- overlays ---------- */
const $ = id => document.getElementById(id);
const OVS = ['title', 'map', 'story', 'shop', 'result', 'pause'];
let cur = 'title', backTo = 'title';
function show(id) {
  for (const o of OVS) $(o).classList.toggle('on', o === id);
  cur = id;
  if (id === 'title' || id === 'map' || id === 'story') { G.scene = 'title'; MUS.on = false; }
  document.querySelectorAll('.coins').forEach(e => e.textContent = S.coins);
  const playing = !id;
  $('hud').classList.toggle('on', playing);
  const beast = playing && G.mode === 'beast';
  $('bsuper').hidden = !G.touch || beast; document.body.classList.toggle('playing', playing && !beast); document.body.classList.toggle('beasting', beast); document.body.classList.toggle('touch', !!G.touch);
  if (id === 'story') buildStory();
  if (id === 'map') buildMap(); if (id === 'shop') buildShop(); if (id === 'title') buildTitle();
  if (playing) cv.focus();
}
function go(where, from) {
  sfx('click');
  if (where === 'play') { G.mode = 'level'; if (!S.tut) play(0); else show('map'); }
  else if (where === 'endless') { G.mode = 'endless'; play(-1); }
  else if (where === 'shop') { backTo = from || 'title'; show('shop'); }
  else if (where === 'back') { show(backTo); if (backTo === 'result') G.scene = 'result'; }
  else show(where);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go, cur); });
function play(i) { startRun(i < 0 ? 'endless' : 'level', Math.max(0, i)); show(null); }
function playBeast(i) { G.mode = 'beast'; startBeast(i); show(null); BI.left = BI.right = BI.down = BI.atk = BI.jmp = 0; }
function buildStory() {
  const box = $('stagel'); box.innerHTML = ''; S.bst = S.bst || [];
  STAGES.forEach((St, i) => {
    const open = i === 0 || (S.bst[i - 1] || 0) > 0, st = S.bst[i] || 0;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sg' + (open ? '' : ' lock');
    const c = document.createElement('canvas'); c.width = 320; c.height = 240; b.appendChild(c);
    const bossName = { thorn: 'Thornback', croc: 'Croc King', scorp: 'Scorpion Queen', jack: 'Jack' }[St.boss];
    b.insertAdjacentHTML('beforeend', `<span class="st">${open ? [0, 1, 2].map(k => `<i class="${k < st ? 'on' : ''}">★</i>`).join('') : '🔒'}</span><b>${i + 1}. ${St.title}</b><small>Become a ${BEASTS[St.beast].name.toLowerCase()} · Boss: ${bossName}</small>`);
    const og = g, os = SAT; g = c.getContext('2d'); SAT = 1; g.save(); g.scale(320 / W * 1.6, 240 / H * 1.15); g.translate(-W * .2, -40); try { THEMES[St.theme].draw(i * 300); } catch (e) { } g.restore(); g.save(); g.translate(160, 225); g.scale(1.15, 1.15); try { drawBeast({ form: St.beast, x: 0, y: 0, dir: 1, scale: 1, pose: pose(STAND), mood: 'angry', mouth: .6 }); } catch (e) { console.warn(e); } g.restore(); g = og; SAT = os;
    if (open) b.onclick = () => { sfx('click'); playBeast(i); };
    box.appendChild(b);
  });
}
$('bsound').onclick = () => { S.sound = S.sound ? 0 : 1; AU.on = !!S.sound; ac(); save(); buildTitle(); sfx('click'); };
$('bpause').onclick = () => pause(true);
$('presume').onclick = () => pause(false);
$('pquit').onclick = () => { S.coins += G.runCoins; G.runCoins = 0; save(); G.paused = false; show(G.mode === 'beast' ? 'story' : 'map'); };
$('bsuper').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ac(); superMove(); });
function pause(on) { if ((G.scene !== 'play' && G.scene !== 'beast') || G.ended) return; G.paused = on; MUS.on = !on; show(on ? 'pause' : null); }
onKey = e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if ((G.scene === 'play' || G.scene === 'beast') && !G.ended) { e.preventDefault(); pause(!G.paused); } else if (cur === 'shop') go('back'); }
};
addEventListener('touchstart', () => { if (!G.touch) { G.touch = true; if (cur === null) $('bsuper').hidden = false; } }, { passive: true });
if (matchMedia('(pointer:coarse)').matches) G.touch = true;
addEventListener('visibilitychange', () => { if (document.hidden && (G.scene === 'play' || G.scene === 'beast') && !G.paused && !G.ended) pause(true); });

/* ---------- title ---------- */
function buildTitle() {
  $('bsound').textContent = S.sound ? 'Sound on' : 'Sound off';
  $('tbest').textContent = S.best ? 'Best: ' + S.best : 'How many can you beat?';
  $('tstars').textContent = S.stars.reduce((a, b) => a + (b || 0), 0) + ' / 33 ★';
}

/* ---------- map ---------- */
function unlocked(i) { return i === 0 || (S.stars[i - 1] || 0) > 0; }
function buildMap() {
  const box = $('mapl'); box.innerHTML = '';
  LEVELS.forEach((L, i) => {
    const open = unlocked(i), st = S.stars[i] || 0;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'lv' + (open ? '' : ' lock') + (L.boss ? ' boss' : '');
    const c = document.createElement('canvas'); c.width = 320; c.height = 180; b.appendChild(c);
    b.insertAdjacentHTML('beforeend', `<span class="num">${L.boss ? '★' : i + 1}</span><b>${L.title}</b><span class="st">${open ? [0, 1, 2].map(k => `<i class="${k < st ? 'on' : ''}">★</i>`).join('') : '🔒'}</span>`);
    const og = g, os = SAT; g = c.getContext('2d'); SAT = st ? 1 : 0; g.save(); g.scale(320 / W, 180 / H); try { THEMES[L.theme].draw(i * 300); } catch (e) { console.warn(e); } g.restore(); g = og; SAT = os;
    if (open) b.onclick = () => { sfx('click'); play(i); };
    box.appendChild(b);
  });
}

/* ---------- shop ---------- */
let tab = 'up';
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; [...$('tabs').children].forEach(x => x.classList.toggle('on', x === b)); $('smsg').textContent = ''; buildShop(); sfx('click'); });
const owns = it => S.owned.includes(it.id) || (it.price === 0 && !it.lock);
function wearing(it) { return it.cat === 'color' ? S.eq.color === it.id && !S.eq.theme : S.eq[it.cat] === it.id; }
function preview(c, sk, s = 1.1) { const og = g, os = SAT; g = c.getContext('2d'); SAT = 1; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.translate(c.width / 2, c.height - 12); g.scale(s, s); try { drawFig({ x: 0, y: 0, dir: 1, scale: 1, pose: pose(STAND), skin: sk, mood: '', blinkT: 2 }, { noShadow: 1 }); } catch (e) { console.warn(e); } g = og; SAT = os; }
function buildShop() {
  const box = $('items'); box.innerHTML = '';
  if (tab === 'up') {
    for (const u of UPGRADES) {
      const lv = S.up[u.id] || 0, max = u.price.length, price = u.price[lv];
      const b = document.createElement('button'); b.type = 'button'; b.className = 'it up' + (lv >= max ? ' eq' : '');
      b.innerHTML = `<div class="upic">${{ heart: '❤️', reach: '👊', super: '⚡', coins: '🧲' }[u.id]}</div><b>${u.name}</b><small>${u.desc}</small><div class="pips">${u.price.map((_, k) => `<i class="${k < lv ? 'on' : ''}"></i>`).join('')}</div><span>${lv >= max ? 'Maxed out!' : `<i class="coin"></i>${price}`}</span>`;
      b.onclick = () => { if (lv >= max) return; if (S.coins < price) { need(price); return; } S.coins -= price; S.up[u.id] = lv + 1; save(); sfx('heart'); buildShop(); $('smsg').textContent = u.name + ' upgraded!'; };
      box.appendChild(b);
    }
  } else for (const it of SHOP.filter(s => s.cat === tab)) {
    const own = owns(it), w = wearing(it);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'it' + (w ? ' eq' : '') + (it.lock && !own ? ' no' : '');
    const c = document.createElement('canvas'); c.width = 150; c.height = 190; b.appendChild(c);
    b.insertAdjacentHTML('beforeend', `<b>${it.name}</b><span>${w ? 'Wearing' : own ? 'Tap to wear' : it.lock ? '🔒 ' + it.lock : `<i class="coin"></i>${it.price}`}</span>`);
    preview(c, it.cat === 'color' ? skinOf(it.id, '', '') : it.cat === 'face' ? skinOf('c_grey', it.id, '') : skinOf('c_grey', '', it.id));
    b.onclick = () => buyOrWear(it);
    box.appendChild(b);
  }
  document.querySelectorAll('.coins').forEach(e => e.textContent = S.coins);
  preview($('pv'), playerSkin(), 1.25);
}
function need(price) { $('smsg').textContent = `You need ${price - S.coins} more coins. Go and win some fights!`; sfx('warn'); }
function buyOrWear(it) {
  const own = owns(it); let msg = '';
  if (!own) { if (it.lock) { $('smsg').textContent = it.lock + ' to unlock this!'; sfx('warn'); return; } if (S.coins < it.price) return need(it.price); S.coins -= it.price; S.owned.push(it.id); sfx('heart'); msg = 'You got ' + it.name + '!'; }
  else sfx('click');
  if (it.cat === 'color') { S.eq.color = it.id; S.eq.theme = ''; }
  else if (S.eq[it.cat] === it.id && own) S.eq[it.cat] = '';
  else S.eq[it.cat] = it.id;
  save(); buildShop(); $('smsg').textContent = msg;
}
function nextGoal() {
  const ups = UPGRADES.filter(u => (S.up[u.id] || 0) < u.price.length).map(u => ({ name: u.name, price: u.price[S.up[u.id] || 0] }));
  const sk = SHOP.filter(it => !owns(it) && !it.lock).map(it => ({ name: it.name, price: it.price }));
  const all = ups.concat(sk).sort((a, b) => a.price - b.price); if (!all.length) return '';
  const can = all.filter(a => a.price <= S.coins);
  if (can.length) return `You can buy <b>${can[can.length - 1].name}</b> in the shop!`;
  return `Only <b>${all[0].price - S.coins}</b> more coins for <b>${all[0].name}</b>!`;
}

/* ---------- results ---------- */
function finishRun(win) {
  const i = G.levelIndex, L = G.level, endless = G.mode === 'endless';
  let stars = 0, bonus = 0; const oldBest = S.best || 0;
  if (endless) S.best = Math.max(oldBest, G.kills);
  else if (win) {
    stars = G.hurtN === 0 ? 3 : G.hurtN <= 2 ? 2 : 1;
    bonus = L.boss ? 250 : 20 + i * 6 + stars * 10;
    S.stars[i] = Math.max(S.stars[i] || 0, stars);
    if (i === 0) S.tut = 1;
    if (L.boss && !S.owned.includes('c_rainbow')) S.owned.push('c_rainbow');
  }
  const got = G.runCoins + bonus; S.coins += got; save();
  $('rtitle').textContent = endless ? G.kills + ' beaten!' : win ? (L.boss ? 'You beat Jack!' : 'Colour is back!') : 'Knocked out!';
  $('rstars').innerHTML = endless ? (G.kills > oldBest ? '<span class="newbest">New best!</span>' : `<span class="newbest dim">Best: ${S.best}</span>`) : [0, 1, 2].map(k => `<i class="${k < stars ? 'on' : ''}" style="animation-delay:${.25 + k * .3}s">★</i>`).join('');
  if (!endless && win) for (let k = 0; k < stars; k++) setTimeout(() => sfx('star', 1 + k * .25), 300 + k * 300);
  const third = win && !endless ? (G.hurtN === 0 ? ['Perfect', 'no hits taken'] : [G.hurtN, G.hurtN === 1 ? 'hit taken' : 'hits taken']) : [G.misses, 'misses'];
  $('rstats').innerHTML = `<div><b>${G.kills}</b>knockouts</div><div><b>${G.maxCombo}</b>best combo</div><div><b>${third[0]}</b>${third[1]}</div>`;
  $('rearn').innerHTML = `<i class="coin"></i> +${got} coins` + (bonus ? ` <small>(${G.runCoins} from knockouts + ${bonus} for winning)</small>` : '');
  $('rgoal').innerHTML = L.boss && win ? 'The <b>Rainbow</b> colour is now yours in the shop!' : (win && !endless && stars < 3 ? 'Win without getting hit for 3 stars! ' : '') + nextGoal();
  const btns = [];
  if (endless) btns.push('<button class="btn hot" id="ragain">Go again</button>');
  else if (win && i < 10) btns.push(`<button class="btn hot" id="rnext">${i === 9 ? 'Fight Jack! ▶' : 'Next level ▶'}</button>`, '<button class="btn ghost" id="ragain">Replay</button>');
  else btns.push(`<button class="btn hot" id="ragain">${win ? 'Play again' : 'Try again'}</button>`);
  btns.push('<button class="btn sun" data-go="shop">Shop</button><button class="btn ghost" data-go="map">Levels</button>');
  $('rbtns').innerHTML = btns.join('');
  if ($('rnext')) $('rnext').onclick = () => { sfx('click'); play(i + 1); };
  if ($('ragain')) $('ragain').onclick = () => { sfx('click'); play(endless ? -1 : i); };
  show('result'); G.scene = 'result';
}

/* ---------- loop ---------- */
let last = performance.now(), bsReady = null;
function frame(now) {
  const dt = Math.min(.033, (now - last) / 1000); last = now; T += dt;
  if (G.scene === 'play' && !G.paused) step(dt);
  else if (G.scene === 'beast' && !G.paused) beastStep(dt);
  if (G.touch && G.player) { const r = G.scene === 'play' && G.player.superM >= 100 && !G.ended; if (r !== bsReady) { bsReady = r; $('bsuper').classList.toggle('ready', r); } }
  music();
  render(dt);
  requestAnimationFrame(frame);
}
show('title');
requestAnimationFrame(frame);
