'use strict';
/* Stick Fight: menus, the story, the map, the skin shop and saving.
   Stick Fight coins and skins are saved in this browser only. They are not arcade coins and can't be bought. */
const SAVE_KEY = 'stickfight.v1';
const S = (() => { const d = { coins: 0, owned: ['c_grey'], eq: { color: 'c_grey', face: '', theme: '' }, beaten: 0, boss: 0, story: 0, sound: 1 }; try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) Object.assign(d, s); } catch (e) { } return d; })();
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
AU.on = !!S.sound;

const SHOP = [
  { id: 'c_grey', cat: 'color', name: 'Grey', price: 0, body: '#9b9ba8' },
  { id: 'c_blue', cat: 'color', name: 'Blue', price: 20, body: '#2f7bff' },
  { id: 'c_green', cat: 'color', name: 'Green', price: 20, body: '#2ecc71' },
  { id: 'c_yellow', cat: 'color', name: 'Yellow', price: 20, body: '#ffd23f' },
  { id: 'c_orange', cat: 'color', name: 'Orange', price: 20, body: '#ff8a1f' },
  { id: 'c_purple', cat: 'color', name: 'Purple', price: 20, body: '#8e44ff' },
  { id: 'c_pink', cat: 'color', name: 'Pink', price: 20, body: '#ff5fb8' },
  { id: 'c_cyan', cat: 'color', name: 'Neon cyan', price: 25, body: '#22e4ff' },
  { id: 'c_white', cat: 'color', name: 'White', price: 25, body: '#f2f2f2' },
  { id: 'c_black', cat: 'color', name: 'Black', price: 25, body: '#2b2b33' },
  { id: 'c_gold', cat: 'color', name: 'Gold', price: 60, body: '#f5c542' },
  { id: 'c_rainbow', cat: 'color', name: 'Rainbow', price: 0, body: 'rainbow', lock: 'Beat Jack to unlock' },
  { id: 'f_headband', cat: 'face', name: 'Headband', price: 20, hat: 'headband' },
  { id: 'f_shades', cat: 'face', name: 'Sunglasses', price: 30, face: 'shades' },
  { id: 'f_tache', cat: 'face', name: 'Moustache', price: 25, face: 'tache' },
  { id: 'f_patch', cat: 'face', name: 'Eye patch', price: 25, face: 'patch' },
  { id: 'f_goggles', cat: 'face', name: 'Goggles', price: 30, face: 'goggles' },
  { id: 'f_mask', cat: 'face', name: 'Hero mask', price: 35, face: 'mask' },
  { id: 't_cowboy', cat: 'theme', name: 'Cowboy', price: 80, skin: { body: '#c98a4b', hat: 'cowboy', face: 'bandana' } },
  { id: 't_clown', cat: 'theme', name: 'Clown', price: 80, skin: { body: '#f2f2f2', limb: '#2f7bff', hat: 'clown', face: 'nose' } },
  { id: 't_ninja', cat: 'theme', name: 'Ninja', price: 100, skin: { body: '#26262e', hat: 'ninja', face: 'ninjamask' } },
  { id: 't_party', cat: 'theme', name: 'Pink Party', price: 100, skin: { body: '#ff6fc8', hat: 'tiara', sparkle: 1 } }
];
const item = id => SHOP.find(s => s.id === id);
function skinOf(color, face, theme) {
  const c = item(color) || item('c_grey'), f = item(face), t = item(theme);
  const sk = { body: c.body };
  if (t) Object.assign(sk, t.skin);
  if (f) { if (f.face) sk.face = f.face; if (f.hat && !(t && t.skin.hat)) sk.hat = f.hat; }
  return sk;
}
function playerSkin() { return skinOf(S.eq.color, S.eq.face, S.eq.theme); }

/* ---------- overlays ---------- */
const $ = id => document.getElementById(id);
const OVS = ['title', 'story', 'map', 'shop', 'help', 'result', 'pause'];
let cur = 'title', stack = [];
function show(id, push) {
  if (push && cur) stack.push(cur); else if (!push) stack = [];
  for (const o of OVS) $(o).classList.toggle('on', o === id);
  cur = id;
  if (id === 'title' || id === 'map') G.scene = 'title';
  else if (id === 'story') G.scene = 'story';
  else if (id === 'result') G.scene = 'result';
  document.querySelectorAll('.coins').forEach(e => e.textContent = S.coins);
  $('hudbtns').style.display = id ? 'none' : 'flex'; document.body.classList.toggle('playing', !id);
  $('touch').classList.toggle('on', !id && !!G.touch);
  if (id === 'map') buildMap();
  if (id === 'shop') buildShop();
  if (!id) cv.focus();
  else { const b = $(id).querySelector('.btn.hot, .btn'); if (b && !G.touch) setTimeout(() => b.focus({ preventScroll: true }), 30); }
}
function back() { const p = stack.pop(); show(p || 'title', false); }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]'); if (!b) return; ac(); sfx('click');
  const go = b.dataset.go;
  if (go === 'play') { if (!S.story) startStory(INTRO, () => show('map')); else show('map'); }
  else if (go === 'story') startStory(INTRO, () => show('title'));
  else if (go === 'back') back();
  else if (go === 'title' || go === 'map') show(go);
  else show(go, true);
});
$('bsound').onclick = () => { S.sound = S.sound ? 0 : 1; AU.on = !!S.sound; ac(); $('bsound').textContent = 'Sound: ' + (S.sound ? 'on' : 'off'); save(); sfx('click'); };
$('bsound').textContent = 'Sound: ' + (S.sound ? 'on' : 'off');
$('bpause').onclick = () => togglePause();
$('presume').onclick = () => togglePause();
$('pquit').onclick = () => { S.coins += G.runCoins; G.runCoins = 0; save(); G.level = null; G.paused = false; show('map'); };
function togglePause() {
  if (G.scene !== 'play' || G.ending) return;
  if (!G.paused && cur === null) { G.paused = true; show('pause'); }
  else if (cur === 'pause') { G.paused = false; show(null); }
}
onPress = a => {
  if (cur === 'story' && (a === 'ok' || a === 'jump' || a === 'punch')) nextSlide();
  else if (a === 'pause') { if (cur === null || cur === 'pause') togglePause(); else if (cur === 'help' || cur === 'shop') back(); }
};
addEventListener('touchstart', () => { if (!G.touch) { G.touch = true; if (cur === null) $('touch').classList.add('on'); } }, { passive: true });
if (matchMedia('(pointer:coarse)').matches) G.touch = true;
addEventListener('visibilitychange', () => { if (document.hidden && G.scene === 'play' && cur === null && !G.ending) togglePause(); });

/* ---------- map ---------- */
function withCtx(ctx, w, h, sat, fn) { const og = g, os = SAT; g = ctx; SAT = sat; g.save(); g.setTransform(w / W, 0, 0, h / H, 0, 0); try { fn(); } catch (e) { console.warn(e); } g.restore(); g = og; SAT = os; }
function buildMap() {
  const box = $('mapl'); box.innerHTML = '';
  LEVELS.forEach((L, i) => {
    const done = i < S.beaten, open = i <= S.beaten && (i < 10 || S.beaten >= 10);
    const b = document.createElement('button'); b.className = 'lv' + (open ? '' : ' lock') + (L.boss ? ' boss' : ''); b.type = 'button';
    const c = document.createElement('canvas'); c.width = 320; c.height = 180; b.appendChild(c);
    b.insertAdjacentHTML('beforeend', `<span class="st">${done ? '★ Colour back' : open ? 'Fight!' : '🔒'}</span><b>${L.boss ? "Jack's Cave" : (i + 1) + '. ' + L.title}<small>${L.boss ? 'The final battle' : done ? 'Beaten. Play again?' : open ? (i + 1) + (i ? ' enemies' : ' enemy') : 'Beat the last place first'}</small></b>`);
    withCtx(c.getContext('2d'), 320, 180, done ? 1 : 0, () => L.bg.call(L, {}));
    if (open) b.onclick = () => { ac(); sfx('click'); startLevel(i); show(null); G.scene = 'play'; };
    box.appendChild(b);
  });
}

/* ---------- shop ---------- */
let tab = 'color';
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; [...$('tabs').children].forEach(x => x.classList.toggle('on', x === b)); buildShop(); sfx('click'); });
function equipped(it) { return it.cat === 'color' ? S.eq.color === it.id && !S.eq.theme : S.eq[it.cat] === it.id; }
function buildShop() {
  const box = $('items'); box.innerHTML = '';
  for (const it of SHOP.filter(s => s.cat === tab)) {
    const owned = S.owned.includes(it.id) || it.price === 0 && !it.lock;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'it' + (equipped(it) ? ' eq' : '') + (it.lock && !owned ? ' no' : '');
    const c = document.createElement('canvas'); c.width = 160; c.height = 200; b.appendChild(c);
    b.insertAdjacentHTML('beforeend', `<b>${it.name}</b><span>${equipped(it) ? 'Wearing' : owned ? 'Owned: tap to wear' : it.lock ? '🔒 ' + it.lock : `<i class="coin"></i>${it.price}`}</span>`);
    const sk = it.cat === 'color' ? skinOf(it.id, '', '') : it.cat === 'face' ? skinOf('c_grey', it.id, '') : skinOf('c_grey', '', it.id);
    const f = mkFighter({ skin: sk, x: W / 2, y: H - 30, scale: 1, dir: 1, onGround: false }); f.pose = lp(STAND, STAND, 0); f.blinkT = 3;
    { const og = g, os = SAT; g = c.getContext('2d'); SAT = 1; g.setTransform(1, 0, 0, 1, 0, 0); g.translate(80, 190); g.scale(1.25, 1.25); f.x = 0; f.y = 0; try { drawFighter(f, true); } catch (e) { console.warn(e); } g = og; SAT = os; }
    b.onclick = () => buyOrWear(it);
    box.appendChild(b);
  }
  document.querySelectorAll('.coins').forEach(e => e.textContent = S.coins);
}
function buyOrWear(it) {
  ac(); const msg = $('smsg');
  const owned = S.owned.includes(it.id) || it.price === 0 && !it.lock;
  if (!owned) {
    if (it.lock) { msg.textContent = it.lock + '!'; sfx('buzz'); return; }
    if (S.coins < it.price) { msg.textContent = `You need ${it.price - S.coins} more coins. Win fights to earn them!`; sfx('buzz'); return; }
    S.coins -= it.price; S.owned.push(it.id); sfx('coin'); msg.textContent = `You got ${it.name}!`;
  } else { sfx('click'); msg.textContent = ''; }
  if (it.cat === 'color') { S.eq.color = it.id; if (S.eq.theme) { S.eq.theme = ''; msg.textContent += ' (Theme taken off so you can see your colour.)'; } }
  else if (S.eq[it.cat] === it.id && owned) { S.eq[it.cat] = ''; msg.textContent = it.name + ' taken off.'; }
  else S.eq[it.cat] = it.id;
  save(); buildShop();
  if (G.player && G.level) G.player.skin = playerSkin();
}

/* ---------- results ---------- */
function finishLevel(win) {
  const i = G.levelIndex, L = G.level;
  const reward = win ? 10 + i * 3 : 0, got = G.runCoins + reward;
  S.coins += got; G.runCoins = 0;
  if (win) S.beaten = Math.max(S.beaten, i + 1);
  save();
  $('rtitle').textContent = win ? 'Colour is back!' : 'Knocked out!';
  $('rtxt').textContent = win ? `${L.title} is bright again. ${i < 9 ? `${9 - i} more place${9 - i === 1 ? '' : 's'} before Jack's cave.` : "Now find Jack in his cave!"}` : "Jack's army won this time. Have another go!";
  $('rearn').innerHTML = `<i class="coin"></i> +${got} Stick Fight coins${G.kos ? ` <small style="color:#cfc6f0;font-size:16px">(${G.kos} knockouts${win ? ` + ${reward} for winning` : ''})</small>` : ''}`;
  const btns = [];
  if (win && i < 10) btns.push(`<button class="btn hot" id="rnext">${i === 9 ? "Go to Jack's cave ▶" : 'Next: ' + LEVELS[i + 1].title + ' ▶'}</button>`);
  if (!win) btns.push('<button class="btn hot" id="ragain">Try again</button>');
  btns.push('<button class="btn sun" data-go="shop">Skin shop</button><button class="btn ghost" data-go="map">Map</button>');
  $('rbtns').innerHTML = btns.join('');
  if ($('rnext')) $('rnext').onclick = () => { sfx('click'); startLevel(i + 1); show(null); G.scene = 'play'; };
  if ($('ragain')) $('ragain').onclick = () => { sfx('click'); startLevel(i); show(null); G.scene = 'play'; };
  show('result'); G.scene = 'result';
}
function finishBoss() {
  S.coins += G.runCoins + 100; G.runCoins = 0; S.boss = 1; S.beaten = Math.max(S.beaten, 11);
  if (!S.owned.includes('c_rainbow')) S.owned.push('c_rainbow');
  save();
  startStory(ENDING, () => {
    $('rtitle').textContent = 'You saved the colours!';
    $('rtxt').textContent = 'Jack is beaten and the whole world is bright again. The Rainbow colour is waiting for you in the skin shop.';
    $('rearn').innerHTML = '<i class="coin"></i> +100 Stick Fight coins for beating Jack';
    $('rbtns').innerHTML = '<button class="btn sun" data-go="shop">Skin shop</button><button class="btn hot" data-go="map">Play any place</button>';
    G.level = null; show('result'); G.scene = 'title';
  });
}

/* ---------- the story ---------- */
const RAIN = ['#ff3b3b', '#ff8a1f', '#ffd23f', '#2ecc71', '#2f7bff', '#8e44ff'];
function world(sat) {
  const os = SAT; SAT = sat;
  sky('#5cc3ff', '#bde9ff'); C('#ffd23f', 1080, 120, 60);
  for (let i = 0; i < 6; i++) { g.strokeStyle = col(RAIN[i]); g.lineWidth = 16; g.beginPath(); g.arc(640, 640, 520 - i * 16, Math.PI, 0); g.stroke(); }
  PG('#3fae5a', [0, 560, 250, 470, 520, 540, 800, 460, 1100, 540, 1280, 480, 1280, 720, 0, 720]);
  R('#2e8a3e', 0, 610, W, 110);
  const r = srand(9); for (let i = 0; i < 40; i++) C(['#ff5fb8', '#ffd23f', '#ffffff', '#ff3b3b'][i % 4], r() * W, 625 + r() * 80, 5);
  SAT = os;
}
function people(colours, y, wave) {
  colours.forEach((c, i) => { const f = mkFighter({ skin: { body: c }, x: 200 + i * 220, y, dir: i % 2 ? -1 : 1, onGround: true }); f.pose = wave ? lp(P(STAND, { fa: [2.5 + Math.sin(T * 6 + i) * .3, 2.9], ba: [-2.5 - Math.sin(T * 6 + i) * .3, -2.9] }), STAND, 0) : lp(HURT, HURT, 0); f.mood = wave ? '' : 'wide'; f.blinkT = 2; drawFighter(f, true); });
}
function bigJack(x, y, s, glow) { const j = mkFighter({ skin: { body: '#c1121f', limb: '#111114', hand: '#111114', line: '#000000', hat: 'crown', cape: 1 }, x, y, scale: s, dir: -1, onGround: true }); j.pose = lp(P(STAND, { fa: [2.4, 2.9], ba: [-2.4, -2.9], lean: -.1 }), STAND, 0); j.mood = 'angry'; j.glow = glow; j.blinkT = 2; drawFighter(j, true); }
const INTRO = [
  { text: 'Once, the whole world was bursting with colour.', draw: t => { world(1); people(['#ff3b3b', '#2f7bff', '#ffd23f', '#2ecc71', '#ff5fb8'], 620, 1); } },
  { text: "Then Jack came. He's a giant stick man with a rainbow crown, and he wanted every colour for himself.", draw: t => { const s = Math.max(0, 1 - t / 3); world(s); people(['#ff3b3b', '#2f7bff', '#ffd23f', '#2ecc71', '#ff5fb8'], 620, 0); bigJack(640, 620, 3, 1); for (let i = 0; i < 18; i++) { const k = (t * .7 + i / 18) % 1, a = i / 18 * 6.283; addPathDot(640 + Math.cos(a) * 600 * (1 - k), 180 + Math.sin(a) * 300 * (1 - k), RAIN[i % 6]); } } },
  { text: 'He stole them all. Rooftops, forests, castles, even the moon: everything went grey. And he left his red and black army to guard it.', draw: t => { const os = SAT; SAT = 0; LEVELS[0].bg.call(LEVELS[0], {}); SAT = os; [260, 470, 810, 1020].forEach((x, i) => { const f = mkArmy(3, { big: i === 1 }); f.x = x; f.y = 620; f.dir = x < 640 ? 1 : -1; f.onGround = true; f.pose = lp(STAND, STAND, 0); f.mood = 'angry'; drawFighter(f, true); }); } },
  { text: "Only one stick man was left to stop him. You! Win back the colours in 10 places, then find Jack in his cave.", draw: t => { const os = SAT; SAT = 0; LEVELS[2].bg.call(LEVELS[2], {}); SAT = os; const f = mkFighter({ skin: playerSkin(), x: 640, y: 640, scale: 2.4, onGround: true }); f.pose = lp(STAND, STAND, 0); f.mood = 'angry'; f.blinkT = Math.sin(T * 1.3) > .97 ? -1 : 1; drawFighter(f, true); } }
];
const ENDING = [
  { text: "Every crystal is smashed, and all the colours fly home!", draw: t => { const os = SAT; SAT = Math.min(1, t / 2.5); LEVELS[10].bg.call(LEVELS[10], { crystals: LEVELS[10].crystals.map(c => ({ x: c[0], y: c[1], col: c[2], broken: true })) }); SAT = os; for (let i = 0; i < 70; i++) addPathDot((i * 97 + Math.sin(t * 2 + i) * 30) % W, H - ((t * 260 + i * 53) % (H + 60)), RAIN[i % 6]); } },
  { text: 'The world is bright again. You saved the colours! The Rainbow colour is yours in the skin shop.', draw: t => { world(1); people(['#ff3b3b', '#2f7bff', '#ffd23f', '#2ecc71', '#ff5fb8'], 620, 1); const f = mkFighter({ skin: { body: 'rainbow' }, x: 640, y: 612, scale: 1.8, onGround: true }); f.pose = lp(P(STAND, { fa: [2.5, 2.8], ba: [-2.5, -2.8] }), STAND, 0); f.blinkT = 2; drawFighter(f, true); } }
];
const storyDots = [];
function addPathDot(x, y, c) { storyDots.push([x, y, c]); }
let story = null;
function startStory(slides, done) { story = { slides, i: 0, t: 0, done }; $('stxt').textContent = slides[0].text; show('story'); G.scene = 'story'; }
function nextSlide() {
  if (!story) return; sfx('click');
  story.i++; story.t = 0;
  if (story.i >= story.slides.length) { const d = story.done; story = null; if (story === null && d) { if (!S.story) { S.story = 1; save(); } d(); } return; }
  $('stxt').textContent = story.slides[story.i].text;
}
$('snext').onclick = () => nextSlide();
$('sskip').onclick = () => { if (!story) return; story.i = story.slides.length - 1; nextSlide(); };

/* ---------- menu backdrop ---------- */
const menuHero = mkFighter({ x: 960, y: GROUND, scale: 1.9, dir: -1, onGround: true });
const menuFoe = mkArmy(2, { arm: false }); Object.assign(menuFoe, { x: 320, y: GROUND, scale: 1.9, dir: 1, onGround: true });
function drawMenuScene(dt) {
  if (G.scene === 'story' && story) {
    story.t += dt; storyDots.length = 0;
    story.slides[story.i].draw(story.t);
    for (const [x, y, c] of storyDots) { g.save(); g.shadowColor = c; g.shadowBlur = 14; g.fillStyle = c; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.restore(); }
    return;
  }
  const os = SAT; SAT = .12; LEVELS[0].bg.call(LEVELS[0], {}); SAT = os;
  menuHero.skin = playerSkin();
  for (const f of [menuHero, menuFoe]) { const b = Math.sin(T * 3 + f.x) * .05; f.pose = lp(STAND, STAND, 0); f.pose.fa[1] += b; f.pose.ba[1] -= b; f.blinkT -= dt; if (f.blinkT < -.12) f.blinkT = rnd(1.5, 4); f.mood = f === menuFoe ? 'angry' : ''; drawFighter(f); }
  g.fillStyle = 'rgba(11,6,24,.45)'; g.fillRect(0, 0, W, H);
}

show('title');
requestAnimationFrame(frame);
