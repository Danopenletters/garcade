'use strict';
/* Stick Fight: Beast mode art. Shaded, muscular were-beasts built on the same skeleton as the stick men
   (so every move animates), plus the big bosses. All drawn with canvas paths, gradients and rim light. */
const BEASTS = {
  bear: { bulk: 1.35, name: 'BEAR', fur: '#8a5530', dark: '#5e3719', light: '#bf8752', belly: '#d6a876', line: '#241005', claw: '#f2ecdc' },
  lizard: { bulk: 1.05, name: 'LIZARD', fur: '#44b25a', dark: '#22713a', light: '#8de39a', belly: '#e6e28c', line: '#0c3618', claw: '#d8f5b0' },
  lion: { bulk: 1.2, name: 'LION', fur: '#e3a43c', dark: '#a8701e', light: '#f8d27e', belly: '#f7e2ad', line: '#382006', claw: '#fff6e0', mane: ['#7a3c0e', '#a95416', '#cf7620'] },
  shark: { bulk: 1.2, name: 'SHARK', fur: '#5f86b0', dark: '#3b5a7c', light: '#9cc3e6', belly: '#f4f8fc', line: '#122238', claw: '#ffffff' }
};
function capsule(a, b, ra, rb, o) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  g.moveTo(a[0] + nx * (ra + o), a[1] + ny * (ra + o)); g.lineTo(b[0] + nx * (rb + o), b[1] + ny * (rb + o)); g.lineTo(b[0] - nx * (rb + o), b[1] - ny * (rb + o)); g.lineTo(a[0] - nx * (ra + o), a[1] - ny * (ra + o)); g.closePath();
  g.moveTo(a[0] + ra + o, a[1]); g.arc(a[0], a[1], ra + o, 0, 7); g.moveTo(b[0] + rb + o, b[1]); g.arc(b[0], b[1], rb + o, 0, 7);
}
function limb(a, b, ra, rb, c, line, hl = .24) {
  g.fillStyle = line; g.beginPath(); capsule(a, b, ra, rb, 3.4); g.fill();
  g.fillStyle = c; g.beginPath(); capsule(a, b, ra, rb, 0); g.fill();
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  g.strokeStyle = `rgba(255,255,255,${hl})`; g.lineCap = 'round'; g.lineWidth = Math.min(ra, rb) * .5; g.beginPath(); g.moveTo(a[0] + nx * ra * .45, a[1] + ny * ra * .45); g.lineTo(b[0] + nx * rb * .45, b[1] + ny * rb * .45); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.moveTo(a[0] - nx * ra * .5, a[1] - ny * ra * .5); g.lineTo(b[0] - nx * rb * .5, b[1] - ny * rb * .5); g.stroke();
}
function blob(x, y, r, c, line) { g.fillStyle = line; g.beginPath(); g.arc(x, y, r + 3.4, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function oval(x, y, rx, ry, c, rot = 0) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); }
function claws(h, ang, c, line, n = 3, len = 9) {
  for (let i = 0; i < n; i++) { const a = ang + (i - (n - 1) / 2) * .38, bx = h[0] + Math.cos(a) * 7, by = h[1] + Math.sin(a) * 7; g.fillStyle = line; g.beginPath(); g.moveTo(bx + Math.cos(a + 1.57) * 3.6, by + Math.sin(a + 1.57) * 3.6); g.lineTo(bx + Math.cos(a) * (len + 2), by + Math.sin(a) * (len + 2)); g.lineTo(bx - Math.cos(a + 1.57) * 3.6, by - Math.sin(a + 1.57) * 3.6); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(bx + Math.cos(a + 1.57) * 2.2, by + Math.sin(a + 1.57) * 2.2); g.lineTo(bx + Math.cos(a) * len, by + Math.sin(a) * len); g.lineTo(bx - Math.cos(a + 1.57) * 2.2, by - Math.sin(a + 1.57) * 2.2); g.fill(); }
}
function aura(x, y, r, c, a = .45) { const gr = g.createRadialGradient(x, y, r * .2, x, y, r); gr.addColorStop(0, c.replace('A', a)); gr.addColorStop(1, c.replace('A', 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }

/* ---------- the were-beasts ---------- */
function drawBeast(f) {
  const B = BEASTS[f.form], s = f.scale, p = f.pose, d = f.dir * (p.spin ? -1 : 1), L = B.line;
  g.save(); g.globalAlpha = f.alpha ?? 1;
  if (f.y > GY - 400) { const k = clamp(1 - (GY - f.y) / 300, .25, 1); g.fillStyle = `rgba(0,0,0,${.3 * k})`; g.beginPath(); g.ellipse(f.x, GY + 4, 44 * s * k, 9 * s * k, 0, 0, 7); g.fill(); }
  if (f.aura) aura(f.x, f.y - 80 * s, 120 * s, 'rgba(255,240,170,A)', .25 + .1 * Math.sin(T * 6));
  g.translate(f.x, f.y); g.scale(s, s);
  if (f.flash > 0) g.filter = 'brightness(2.4)';
  const TL = 30, hy = p.hy !== undefined && p.rot ? p.hy : Math.max(Math.cos(p.fl[0]) * TL + Math.cos(p.fl[1]) * TL, Math.cos(p.bl[0]) * TL + Math.cos(p.bl[1]) * TL, 16);
  g.translate(0, -hy); if (f.rot) g.rotate(f.rot); if (p.rot) g.rotate(p.rot * d);
  const ln = p.lean || 0, ux = Math.sin(ln) * d, uy = -Math.cos(ln), fx = Math.cos(ln) * d, fy = Math.sin(ln);
  const sh = [ux * 40, uy * 40], neck = [ux * 47, uy * 47], hd = [ux * 66, uy * 66];
  const seg = (o, a, len) => [o[0] + Math.sin(a) * len * d, o[1] + Math.cos(a) * len];
  const K1 = seg([0, 0], p.fl[0], TL), F1 = seg(K1, p.fl[1], TL), K2 = seg([0, 0], p.bl[0], TL), F2 = seg(K2, p.bl[1], TL);
  const E1 = seg(sh, p.fa[0] + ln, 26), H1 = seg(E1, p.fa[1] + ln, 25), E2 = seg(sh, p.ba[0] + ln, 26), H2 = seg(E2, p.ba[1] + ln, 25);
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  beastTail(f, B, d);
  limb(sh, E2, 11 * B.bulk, 9 * B.bulk, B.dark, L); limb(E2, H2, 9 * B.bulk, 8, B.dark, L); blob(H2[0], H2[1], 8, B.dark, L); claws(H2, ang(E2, H2), B.claw, L);
  limb([0, 0], K2, 14 * B.bulk, 10 * B.bulk, B.dark, L); limb(K2, F2, 10, 7.5, B.dark, L); beastFoot(F2, d, B, B.dark);
  // torso with belly and back details
  const k = B.bulk; limb([0, 0], neck, 18 * k, 26 * k, B.fur, L, .3);
  const mid = [ux * 24, uy * 24];
  g.save(); g.translate(mid[0] + fx * 9, mid[1] + fy * 9); g.rotate(ln * d); g.fillStyle = B.belly; g.beginPath(); g.ellipse(0, 0, 10 * B.bulk, 20, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(-7, i * 9); g.lineTo(7, i * 9); g.stroke(); } g.restore();
  if (f.form === 'shark') { const b1 = [mid[0] + ux * 10 - fx * 18, mid[1] + uy * 10 - fy * 18], b2 = [mid[0] - ux * 12 - fx * 18, mid[1] - uy * 12 - fy * 18], tip = [mid[0] + ux * 6 - fx * 52, mid[1] + uy * 6 - fy * 52]; g.fillStyle = L; g.beginPath(); g.moveTo(b1[0], b1[1]); g.quadraticCurveTo(tip[0] + ux * 20, tip[1] + uy * 20, tip[0], tip[1]); g.lineTo(b2[0], b2[1]); g.closePath(); g.lineWidth = 7; g.strokeStyle = L; g.stroke(); g.fillStyle = B.dark; g.fill(); }
  if (f.form === 'lizard') for (let i = 0; i < 4; i++) { const t = .2 + i * .22, bx = ux * 47 * t - fx * 22, by = uy * 47 * t - fy * 22; g.fillStyle = B.dark; g.beginPath(); g.moveTo(bx + ux * 6, by + uy * 6); g.lineTo(bx - fx * 12, by - fy * 12); g.lineTo(bx - ux * 6, by - uy * 6); g.fill(); }
  limb([0, 0], K1, 15 * k, 10.5 * k, B.fur, L); limb(K1, F1, 10.5, 8, B.fur, L); beastFoot(F1, d, B, B.fur);
  beastHead(f, B, hd, d, ln);
  limb(sh, E1, 12.5 * k, 10 * k, B.fur, L); limb(E1, H1, 10 * k, 8.5, B.fur, L); blob(H1[0], H1[1], 9, B.fur, L); claws(H1, ang(E1, H1), B.claw, L, 3, 11);
  g.filter = 'none'; g.restore();
  const Wp = pt => [f.x + pt[0] * s, f.y + (pt[1] - hy) * s];
  return { hand: Wp(H1), foot: Wp(F1), head: Wp(hd), mouth: Wp([hd[0] + fx * 26, hd[1] + fy * 26]) };
}
function beastFoot(F, d, B, c) { g.fillStyle = B.line; g.beginPath(); g.ellipse(F[0] + d * 7, F[1] + 1, 15, 8.5, 0, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(F[0] + d * 7, F[1] + 1, 12, 6, 0, 0, 7); g.fill(); claws([F[0] + d * 14, F[1] + 3], d > 0 ? 0 : Math.PI, B.claw, B.line, 3, 7); }
function beastTail(f, B, d) {
  const L = B.line, sw = Math.sin(T * 4 + (f.x || 0) * .01);
  if (f.form === 'bear') blob(-d * 16, -4, 8, B.dark, L);
  if (f.form === 'lion') { g.strokeStyle = L; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(-d * 8, 0); g.bezierCurveTo(-d * 50, 20, -d * 62, -10 + sw * 8, -d * 74, -30 + sw * 10); g.stroke(); g.strokeStyle = B.fur; g.lineWidth = 4.5; g.stroke(); blob(-d * 76, -33 + sw * 10, 8, B.mane[0], L); }
  if (f.form === 'lizard') { let prev = [-d * 8, 2]; for (let k = 1; k <= 7; k++) { const pt = [-d * (8 + k * 15), 4 + k * 5 + Math.sin(T * 4 + k * .7) * 3 * k / 7]; limb(prev, pt, 12 - k * 1.3, 11 - k * 1.4, B.fur, L, .15); prev = pt; } }
  if (f.form === 'shark') { const a = [-d * 10, 2], b = [-d * 38, 8 + sw * 4]; limb(a, b, 11, 6, B.fur, L); g.fillStyle = L; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(b[0] - d * 28, b[1] - 34 + sw * 4); g.lineTo(b[0] - d * 12, b[1] + 2); g.lineTo(b[0] - d * 24, b[1] + 30 + sw * 4); g.closePath(); g.lineWidth = 7; g.strokeStyle = L; g.stroke(); g.fillStyle = B.dark; g.fill(); }
}
function beastHead(f, B, hd, d, ln) {
  const L = B.line, m = clamp(f.mouth || 0, 0, 1), angry = f.mood !== 'ko';
  g.save(); g.translate(hd[0], hd[1]); g.rotate(ln * d * .5); g.scale(d, 1);
  const eye = (x, y, r = 4.6, yellow) => { if (f.mood === 'ko') { g.strokeStyle = '#111'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke(); return; } oval(x, y, r + 1.6, r * .9 + 1.6, L); oval(x, y, r, r * .85, yellow ? '#ffd23f' : '#ffffff'); oval(x + 1.2, y + .4, yellow ? 1.3 : 2.3, yellow ? r * .75 : 2.3, '#111'); oval(x + 2, y - 1.4, 1, 1, '#ffffff'); if (angry) { g.strokeStyle = L; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 7, y - 8); g.lineTo(x + 6, y - 4); g.stroke(); } };
  const teeth = (x1, x2, y, dir) => { g.fillStyle = '#ffffff'; for (let x = x1; x < x2; x += 5) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2.5, y + dir * 6); g.lineTo(x + 5, y); g.fill(); } };
  if (f.form === 'bear') {
    blob(-7, -20, 8, B.dark, L); blob(12, -21, 8, B.dark, L); oval(-7, -20, 4, 4, '#d88a8a'); oval(12, -21, 4, 4, '#d88a8a');
    blob(0, 0, 21, B.fur, L); oval(-6, -7, 8, 6, 'rgba(255,255,255,.18)');
    oval(15, 7, 13, 10, B.light);
    if (m > .05) { oval(17, 14, 10, 2 + 8 * m, '#5a1010'); teeth(9, 25, 13, 1); oval(17, 16 + 6 * m, 5, 2 * m, '#e06070'); }
    oval(27, 3, 6.5, 4.8, '#151010'); oval(25, 1.5, 2, 1.2, '#ffffff'); eye(8, -6);
  } else if (f.form === 'lion') {
    const star = (r1, r2, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283 + Math.sin(T * 2) * .03, r = i % 2 ? r1 : r2; g.lineTo(-4 + Math.cos(a) * r, 2 + Math.sin(a) * r); } g.closePath(); g.fill(); };
    star(26, 42, L); star(24, 38, B.mane[0]); star(20, 32, B.mane[1]); star(16, 25, B.mane[2]);
    blob(4, 0, 17, B.fur, L); oval(-1, -7, 7, 5, 'rgba(255,255,255,.2)');
    oval(14, 7, 11, 8.5, B.light);
    if (m > .05) { oval(15, 14, 9, 2 + 9 * m, '#5a1010'); teeth(8, 22, 13, 1); }
    g.fillStyle = '#3a1a0a'; g.beginPath(); g.moveTo(19, 1); g.lineTo(27, 1); g.lineTo(23, 7); g.closePath(); g.fill(); eye(9, -6, 4.2, true);
  } else if (f.form === 'lizard') {
    g.save(); g.translate(-4, 6); g.rotate(m * .5); g.fillStyle = L; g.beginPath(); g.ellipse(18, 2, 26, 8, 0, 0, 7); g.fill(); g.fillStyle = B.belly; g.beginPath(); g.ellipse(18, 2, 23, 5.5, 0, 0, 7); g.fill(); if (m > .05) teeth(6, 38, -3, -1); g.restore();
    if (m > .05) { g.fillStyle = '#7a1424'; g.beginPath(); g.moveTo(-2, 6); g.lineTo(38, 2); g.lineTo(34, 6 + m * 18); g.closePath(); g.fill(); }
    g.fillStyle = L; g.beginPath(); g.ellipse(12, -2, 29, 15, -.05, 0, 7); g.fill(); g.fillStyle = B.fur; g.beginPath(); g.ellipse(12, -2, 26, 12.5, -.05, 0, 7); g.fill();
    for (let i = 0; i < 5; i++) { g.fillStyle = B.dark; g.beginPath(); g.moveTo(-14 + i * 7, -12 + i * .5); g.lineTo(-11 + i * 7, -24 + (i % 2) * 4); g.lineTo(-8 + i * 7, -12); g.fill(); }
    for (const [x, y, r] of [[18, 4, 2.5], [26, -2, 2], [6, 6, 2]]) oval(x, y, r, r, B.dark);
    oval(36, -4, 1.8, 1.4, '#0a2a10'); if (m > .05) teeth(10, 36, 5, 1);
    eye(4, -7, 6, true); oval(-2, -12, 8, 4, 'rgba(255,255,255,.18)');
  } else if (f.form === 'shark') {
    g.fillStyle = L; g.beginPath(); g.moveTo(-18, -23); g.quadraticCurveTo(24, -30, 46, -1); g.quadraticCurveTo(24, 17, -18, 23); g.closePath(); g.fill();
    g.fillStyle = B.fur; g.beginPath(); g.moveTo(-15, -20); g.quadraticCurveTo(22, -26, 41, -1); g.quadraticCurveTo(22, 14, -15, 20); g.closePath(); g.fill();
    g.fillStyle = B.belly; g.beginPath(); g.moveTo(-15, 8); g.quadraticCurveTo(16, 14, 38, 3); g.quadraticCurveTo(18, 18, -15, 20); g.closePath(); g.fill();
    if (m > .05) { g.fillStyle = '#5a0a18'; g.beginPath(); g.moveTo(4, 5); g.lineTo(40, 2); g.lineTo(30, 6 + m * 20); g.lineTo(4, 8 + m * 10); g.closePath(); g.fill(); g.fillStyle = '#fff'; for (let x = 8; x < 38; x += 5) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 2.5, 11); g.lineTo(x + 5, 4); g.fill(); g.beginPath(); g.moveTo(x - 2, 8 + m * 12); g.lineTo(x + .5, 1 + m * 12); g.lineTo(x + 3, 8 + m * 12); g.fill(); } }
    else { g.strokeStyle = L; g.lineWidth = 2.4; g.beginPath(); g.moveTo(8, 7); g.quadraticCurveTo(22, 10, 34, 4); g.stroke(); g.fillStyle = '#fff'; for (let x = 12; x < 32; x += 5) { g.beginPath(); g.moveTo(x, 7.5); g.lineTo(x + 2, 11); g.lineTo(x + 4, 7.5); g.fill(); } }
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-8 + i * 5, -6); g.quadraticCurveTo(-11 + i * 5, 3, -8 + i * 5, 11); g.stroke(); }
    if (f.mood === 'ko') eye(18, -8, 3.5); else { oval(19, -8, 4.4, 4.4, L); oval(19, -8, 3.2, 3.2, '#0a0a12'); oval(20, -9.5, 1, 1, '#fff'); g.strokeStyle = L; g.lineWidth = 3.4; g.beginPath(); g.moveTo(11, -15); g.lineTo(25, -12); g.stroke(); }
    oval(2, -14, 12, 4, 'rgba(255,255,255,.18)');
  }
  g.restore();
}

/* ---------- bosses ---------- */
function bossFlash(b) { if (b.flash > 0) g.filter = 'brightness(2.2)'; }
function drawThornback(b) {
  const ph = b.ph || 0, hd = b.head || 0;
  g.save(); g.translate(b.x, b.y); g.scale(b.dir, 1);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(10, 6, 250, 26, 0, 0, 7); g.fill();
  bossFlash(b);
  const leg = (x, o, far) => { const sw = Math.sin(ph + o) * .45, hip = [x, -150], knee = [x + Math.sin(sw) * 40, -78], foot = [x + Math.sin(sw) * 20 - 6, -6]; const c = far ? '#3a2412' : '#5a3a22'; limb(hip, knee, 30, 22, c, '#140804', .15); limb(knee, foot, 22, 17, c, '#140804', .15); g.fillStyle = '#1a1210'; g.beginPath(); g.ellipse(foot[0] + 6, foot[1] + 2, 26, 12, 0, 0, 7); g.fill(); };
  leg(-110, 0, 1); leg(110, Math.PI, 1);
  const gr = g.createLinearGradient(0, -280, 0, -80); gr.addColorStop(0, '#7a5030'); gr.addColorStop(1, '#2e1c0e');
  g.fillStyle = '#140804'; g.beginPath(); g.ellipse(-10, -175, 186, 110, 0, 0, 7); g.fill();
  g.fillStyle = gr; g.beginPath(); g.ellipse(-10, -175, 178, 102, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(210,170,120,.25)'; g.beginPath(); g.ellipse(20, -110, 120, 34, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,220,170,.22)'; g.lineWidth = 6; g.beginPath(); g.ellipse(-10, -175, 168, 92, 0, Math.PI * 1.15, Math.PI * 1.75); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; for (let i = 0; i < 14; i++) { const x = -150 + i * 22, y = -190 + Math.sin(i * 2.1) * 40; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y + 10, x + 4, y + 22); g.stroke(); }
  for (let i = 0; i < 11; i++) { const a = Math.PI * (1.08 + i * .075), cx = -10 + Math.cos(a) * 172, cy = -175 + Math.sin(a) * 96, nx = Math.cos(a), ny = Math.sin(a) * 1.6, nl = Math.hypot(nx, ny), len = 50 + (i % 3) * 16 + (b.thorns ? 20 : 0); const tx = cx + nx / nl * len, ty = cy + ny / nl * len, px = -ny / nl * 14, py = nx / nl * 14; g.fillStyle = '#1a2a08'; g.beginPath(); g.moveTo(cx + px * 1.3, cy + py * 1.3); g.lineTo(tx, ty); g.lineTo(cx - px * 1.3, cy - py * 1.3); g.fill(); g.fillStyle = b.thorns ? '#b8e060' : '#7a9a3a'; g.beginPath(); g.moveTo(cx + px, cy + py); g.lineTo(tx, ty); g.lineTo(cx - px, cy - py); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(cx + px * .6, cy + py * .6); g.lineTo(tx, ty); g.lineTo(cx, cy); g.fill(); }
  leg(-80, Math.PI, 0); leg(140, 0, 0);
  // head
  g.save(); g.translate(150, -190); g.rotate(hd * .5 + Math.sin(ph * .5) * .03);
  g.fillStyle = '#2a1608'; g.beginPath(); g.moveTo(-10, -60); g.lineTo(30, -90); g.lineTo(40, -40); g.fill();
  g.fillStyle = '#140804'; g.beginPath(); g.ellipse(50, 10, 88, 70, .15, 0, 7); g.fill();
  const hg = g.createLinearGradient(0, -60, 0, 80); hg.addColorStop(0, '#80542e'); hg.addColorStop(1, '#3a2210'); g.fillStyle = hg; g.beginPath(); g.ellipse(50, 10, 80, 62, .15, 0, 7); g.fill();
  g.fillStyle = '#140804'; g.beginPath(); g.roundRect ? g.roundRect(98, -14, 72, 64, 26) : g.rect(98, -14, 72, 64); g.fill(); g.fillStyle = '#a8705a'; g.beginPath(); g.roundRect ? g.roundRect(102, -10, 64, 56, 22) : g.rect(102, -10, 64, 56); g.fill();
  oval(154, 8, 7, 11, '#2a1008'); oval(138, 8, 7, 11, '#2a1008');
  if (b.mouth > .05) { g.fillStyle = '#3a0808'; g.beginPath(); g.ellipse(110, 56, 40, 8 + b.mouth * 18, 0, 0, 7); g.fill(); }
  for (const [x, s] of [[112, 1], [86, .75]]) { g.strokeStyle = '#140804'; g.lineWidth = 20 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 44); g.quadraticCurveTo(x + 46 * s, 52, x + 58 * s, -30 * s); g.stroke(); g.strokeStyle = '#f4ecd8'; g.lineWidth = 13 * s; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 4 * s; g.beginPath(); g.moveTo(x + 6, 40); g.quadraticCurveTo(x + 40 * s, 44, x + 52 * s, -24 * s); g.stroke(); }
  const eg = g.createRadialGradient(64, -18, 2, 64, -18, 26); eg.addColorStop(0, 'rgba(255,80,40,.9)'); eg.addColorStop(1, 'rgba(255,40,20,0)'); g.fillStyle = eg; g.beginPath(); g.arc(64, -18, 26, 0, 7); g.fill();
  oval(64, -18, 11, 8, '#140804'); oval(64, -18, 8.5, 6, b.dizzy > 0 ? '#ffffff' : '#ff3b1f'); oval(66, -18, 3, 4.5, '#2a0000');
  g.strokeStyle = '#140804'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(44, -40); g.lineTo(84, -26); g.stroke();
  g.restore();
  g.filter = 'none'; g.restore();
}
function drawCroc(b) {
  const ph = b.ph || 0, jaw = clamp(b.jaw || 0, 0, 1), tail = b.tail || 0;
  g.save(); g.translate(b.x, b.y); g.scale(b.dir, 1);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 6, 300, 24, 0, 0, 7); g.fill();
  bossFlash(b);
  // tail
  let prev = [-200, -80];
  for (let k = 1; k <= 9; k++) { const a = tail * (k / 9), pt = [-200 - k * 34 * Math.cos(a), -80 + k * 6 - k * 34 * Math.sin(a) * .5 + Math.sin(T * 3 + k * .6) * 4]; limb(prev, pt, 48 - k * 4.5, 44 - k * 4.6, '#3e7a3a', '#0a2008', .12); if (k % 2) { g.fillStyle = '#244a22'; g.beginPath(); g.moveTo(pt[0] - 10, pt[1] - (44 - k * 4.6)); g.lineTo(pt[0], pt[1] - (60 - k * 5)); g.lineTo(pt[0] + 10, pt[1] - (44 - k * 4.6)); g.fill(); } prev = pt; }
  const leg = (x, o, far) => { const sw = Math.sin(ph + o) * .5, hip = [x, -80], knee = [x + 26 + Math.sin(sw) * 26, -38], foot = [x + 20 + Math.sin(sw) * 30, -4]; const c = far ? '#2a5a2a' : '#3e7a3a'; limb(hip, knee, 26, 20, c, '#0a2008', .12); limb(knee, foot, 20, 15, c, '#0a2008', .12); claws([foot[0] + 10, foot[1]], 0, '#e8e0c0', '#0a2008', 3, 12); };
  leg(-130, 0, 1); leg(120, Math.PI, 1);
  g.fillStyle = '#0a2008'; g.beginPath(); g.ellipse(0, -95, 238, 72, 0, 0, 7); g.fill();
  const bg = g.createLinearGradient(0, -165, 0, -25); bg.addColorStop(0, '#5a9a4a'); bg.addColorStop(.55, '#2f6a32'); bg.addColorStop(1, '#1a3a1c'); g.fillStyle = bg; g.beginPath(); g.ellipse(0, -95, 230, 64, 0, 0, 7); g.fill();
  g.save(); g.beginPath(); g.ellipse(0, -95, 230, 64, 0, 0, 7); g.clip(); g.fillStyle = '#d6cf8a'; g.fillRect(-240, -62, 480, 50); g.strokeStyle = 'rgba(80,70,20,.5)'; g.lineWidth = 3; for (let x = -220; x < 230; x += 26) { g.beginPath(); g.moveTo(x, -62); g.lineTo(x, -30); g.stroke(); } g.restore();
  for (let i = 0; i < 12; i++) { const x = -200 + i * 36, y = -152 + Math.abs(x) * .06; oval(x, y, 15, 10, '#0a2008'); oval(x, y - 1, 12, 7.5, '#4f8f44'); oval(x - 3, y - 4, 5, 2.5, 'rgba(255,255,255,.25)'); }
  leg(-100, Math.PI, 0); leg(150, 0, 0);
  // head with crown
  g.save(); g.translate(200, -100);
  g.fillStyle = '#4a0a14'; g.beginPath(); g.moveTo(10, -4); g.lineTo(240, -6); g.lineTo(230, 20 + jaw * 60); g.lineTo(10, 24); g.closePath(); g.fill();
  g.save(); g.translate(14, 10); g.rotate(jaw * .42); g.fillStyle = '#0a2008'; g.beginPath(); g.moveTo(-6, -6); g.lineTo(234, -2); g.quadraticCurveTo(244, 10, 228, 18); g.lineTo(-6, 26); g.closePath(); g.fill(); g.fillStyle = '#d6cf8a'; g.beginPath(); g.moveTo(-2, -2); g.lineTo(228, 1); g.quadraticCurveTo(236, 9, 224, 14); g.lineTo(-2, 22); g.closePath(); g.fill(); g.fillStyle = '#fff'; for (let x = 20; x < 220; x += 16) { g.beginPath(); g.moveTo(x, -1); g.lineTo(x + 6, -16); g.lineTo(x + 12, -1); g.fill(); } g.restore();
  g.fillStyle = '#0a2008'; g.beginPath(); g.moveTo(-10, -48); g.quadraticCurveTo(120, -60, 246, -16); g.quadraticCurveTo(256, 0, 240, 6); g.lineTo(-10, 14); g.closePath(); g.fill();
  const hg = g.createLinearGradient(0, -55, 0, 10); hg.addColorStop(0, '#5a9a4a'); hg.addColorStop(1, '#2a5a2a'); g.fillStyle = hg; g.beginPath(); g.moveTo(-6, -44); g.quadraticCurveTo(120, -54, 240, -14); g.quadraticCurveTo(248, -2, 236, 2); g.lineTo(-6, 9); g.closePath(); g.fill();
  g.fillStyle = '#fff'; for (let x = 26; x < 230; x += 16) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 6, 18); g.lineTo(x + 12, 4); g.fill(); }
  oval(232, -14, 5, 3, '#0a2008');
  for (let i = 0; i < 6; i++) oval(70 + i * 26, -42 + i * 4.5, 7, 4, '#3e7a3a');
  oval(44, -50, 24, 20, '#0a2008'); oval(44, -51, 20, 16, '#4f8f44'); oval(50, -52, 11, 9, '#0a2008'); oval(50, -52, 9, 7, b.dizzy > 0 ? '#ffffff' : '#ffd23f'); oval(51, -52, 2.2, 6, '#000');
  g.strokeStyle = '#0a2008'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(34, -66); g.lineTo(64, -58); g.stroke();
  g.fillStyle = '#7a5a00'; g.beginPath(); g.moveTo(-4, -50); for (let i = 0; i <= 4; i++) { g.lineTo(i * 14 - 4, -96 - (i % 2) * 14); g.lineTo(i * 14 + 3, -58); } g.lineTo(58, -50); g.closePath(); g.fill();
  g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(0, -52); for (let i = 0; i <= 4; i++) { g.lineTo(i * 14 - 1, -90 - (i % 2) * 14); g.lineTo(i * 14 + 5, -58); } g.lineTo(54, -52); g.closePath(); g.fill();
  oval(26, -60, 5, 5, '#ff2fa8'); oval(12, -60, 3.5, 3.5, '#22e4ff'); oval(40, -60, 3.5, 3.5, '#2ecc71');
  g.restore();
  g.filter = 'none'; g.restore();
}
function drawScorpion(b) {
  const ph = b.ph || 0, cl = clamp(b.claw || 0, 0, 1);
  g.save(); g.translate(b.x, b.y); g.scale(b.dir, 1);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 6, 260, 24, 0, 0, 7); g.fill();
  bossFlash(b);
  const LN = '#1a0410';
  const legs = far => { for (let i = 0; i < 4; i++) { const x = -70 + i * 55, o = i * 1.3 + (far ? Math.PI : 0), sw = Math.sin(ph + o) * 14, sp = (i - 1.5) * 34; const a = [x, -110], k = [x + sp * .8 + sw, -168 - (far ? 10 : 0)], f = [x + sp * 1.9 + sw * 1.6, -2]; const c = far ? '#4a1028' : '#7a1e40'; limb(a, k, 11, 9, c, LN, .12); limb(k, f, 9, 5, c, LN, .12); } };
  legs(1);
  // tail
  const tip = b.tipX !== undefined ? [b.tipX, b.tipY] : [110 + Math.sin(T * 2) * 10, -360];
  const P0 = [-120, -120], P1 = [-260, -360], P2 = [-40 + (tip[0] - 110) * .3, -500], P3 = tip;
  const bez = t => { const u = 1 - t; return [u * u * u * P0[0] + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t * t * t * P3[0], u * u * u * P0[1] + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t * t * t * P3[1]]; };
  for (let i = 0; i <= 14; i++) { const p = bez(i / 14), r = 36 - i * 1.6; const gg = g.createRadialGradient(p[0] - r * .3, p[1] - r * .3, 2, p[0], p[1], r); gg.addColorStop(0, '#c04070'); gg.addColorStop(1, '#5a1030'); g.fillStyle = LN; g.beginPath(); g.arc(p[0], p[1], r + 4, 0, 7); g.fill(); g.fillStyle = gg; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); }
  const sp = bez(.92), an = Math.atan2(P3[1] - sp[1], P3[0] - sp[0]);
  g.save(); g.translate(P3[0], P3[1]); g.rotate(an); const sg = g.createRadialGradient(10, 0, 2, 10, 0, 50); sg.addColorStop(0, 'rgba(140,255,90,.8)'); sg.addColorStop(1, 'rgba(140,255,90,0)'); g.fillStyle = sg; g.beginPath(); g.arc(10, 0, 50, 0, 7); g.fill();
  g.fillStyle = LN; g.beginPath(); g.moveTo(-14, -18); g.quadraticCurveTo(30, -16, 56, 22); g.quadraticCurveTo(20, 4, -14, 18); g.closePath(); g.fill(); g.fillStyle = '#7cff5a'; g.beginPath(); g.moveTo(-10, -13); g.quadraticCurveTo(26, -12, 50, 18); g.quadraticCurveTo(18, 2, -10, 13); g.closePath(); g.fill(); g.restore();
  // abdomen + body
  for (let i = 0; i < 3; i++) { const x = -120 + i * 40; oval(x, -116, 52 - i * 2, 44, LN); oval(x, -118, 48 - i * 2, 40, i % 2 ? '#6a1a38' : '#7a2244'); }
  oval(40, -118, 128, 66, LN); const bg = g.createLinearGradient(0, -180, 0, -60); bg.addColorStop(0, '#b0406a'); bg.addColorStop(.6, '#6a1a3a'); bg.addColorStop(1, '#3a0a1e'); g.fillStyle = bg; g.beginPath(); g.ellipse(40, -118, 122, 60, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(40, -118, 122 - i * 26, 60 - i * 12, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  g.strokeStyle = 'rgba(255,200,230,.3)'; g.lineWidth = 6; g.beginPath(); g.ellipse(40, -118, 112, 52, 0, Math.PI * 1.2, Math.PI * 1.7); g.stroke();
  for (let i = 0; i < 5; i++) { const x = 130 + (i % 3) * 12, y = -142 + (i > 2 ? 14 : 0); const eg = g.createRadialGradient(x, y, 1, x, y, 10); eg.addColorStop(0, 'rgba(255,60,60,1)'); eg.addColorStop(1, 'rgba(255,60,60,0)'); g.fillStyle = eg; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); oval(x, y, 3.5, 3.5, b.dizzy > 0 ? '#fff' : '#ffeeee'); }
  legs(0);
  // pincers
  const pincer = (oy, far) => { const sh = [140, -110 + oy], el = [210, -160 + oy], cl0 = [270 + cl * 40, -140 + oy + cl * 10]; const c = far ? '#5a1430' : '#8a2a4a'; limb(sh, el, 18, 16, c, LN, .15); limb(el, cl0, 16, 22, c, LN, .15); g.save(); g.translate(cl0[0], cl0[1]); const op = .5 - cl * .45; g.rotate(-op); g.fillStyle = LN; g.beginPath(); g.moveTo(0, -18); g.quadraticCurveTo(60, -40, 86, -4); g.quadraticCurveTo(50, -10, 0, 4); g.closePath(); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(2, -14); g.quadraticCurveTo(58, -34, 78, -6); g.quadraticCurveTo(46, -10, 2, 2); g.closePath(); g.fill(); g.rotate(op * 2); g.fillStyle = LN; g.beginPath(); g.moveTo(0, 18); g.quadraticCurveTo(50, 34, 70, 6); g.quadraticCurveTo(40, 10, 0, -2); g.closePath(); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(2, 14); g.quadraticCurveTo(46, 28, 62, 6); g.quadraticCurveTo(38, 8, 2, 0); g.closePath(); g.fill(); g.restore(); };
  pincer(-24, 1); pincer(6, 0);
  g.filter = 'none'; g.restore();
}
