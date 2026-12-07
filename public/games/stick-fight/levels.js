'use strict';
/* Stick Fight 2: the places (scrolling, layered backgrounds), what each level throws at you, and Jack. */
function srand(s) { s = Math.abs(s | 0) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647, (s - 1) / 2147483646); }
function grad(y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), col(c))); return gr; }
function R(c, x, y, w, h) { g.fillStyle = col(c); g.fillRect(x, y, w, h); }
function C(c, x, y, r) { g.fillStyle = col(c); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function E(c, x, y, rx, ry, rot = 0) { g.fillStyle = col(c); g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); }
function PG(c, pts) { g.fillStyle = col(c); g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); }
function sky(...stops) { g.fillStyle = grad(0, GY, stops); g.fillRect(0, 0, W, H); }
function hexA(c, a) { if (c[0] === '#') { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; } return c.replace('rgb(', 'rgba(').replace(')', `,${a})`); }
function glow(x, y, r, c, a = .5) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, hexA(col(c), a)); gr.addColorStop(1, hexA(col(c), 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
// draw a repeating strip that scrolls at factor f of the camera
function layer(cam, f, tile, seed, fn) { const off = cam * f, a = Math.floor((off - W / 2) / tile) - 1, b = Math.floor((off + W / 2) / tile) + 1; for (let i = a; i <= b; i++) fn(i * tile - off + W / 2, srand(i * 7919 + seed * 104729), i); }
function ground(top, base, edge) { g.fillStyle = grad(GY, H, [base, shade(base, -.5)]); g.fillRect(0, GY, W, H - GY); R(top, 0, GY - 4, W, 10); if (edge) R(edge, 0, GY + 6, W, 3); }
function flame(x, y, s = 1) { const k = Math.sin(T * 18 + x) * .15; glow(x, y - 10, 60 * s, '#ff9a2e', .35); E('#ff8a1f', x, y - 10 * s, 9 * s, (17 + k * 20) * s); E('#ffd23f', x, y - 7 * s, 5 * s, (9 + k * 10) * s); }
const STARS = (() => { const r = srand(7); return Array.from({ length: 120 }, () => [r(), r() * .62, r() * 1.8 + .4]); })();
function stars() { for (const [x, y, r] of STARS) C('#ffffff', x * W, y * H, r * (.7 + .3 * Math.sin(T * 2 + x * 50))); }
function cactus(cx, base, s = 1) { R('#2e8a3e', cx - 14 * s, base - 150 * s, 28 * s, 150 * s); C('#2e8a3e', cx, base - 150 * s, 14 * s); R('#2e8a3e', cx - 44 * s, base - 100 * s, 30 * s, 14 * s); R('#2e8a3e', cx - 44 * s, base - 130 * s, 14 * s, 40 * s); C('#2e8a3e', cx - 37 * s, base - 130 * s, 7 * s); R('#2e8a3e', cx + 14 * s, base - 80 * s, 30 * s, 14 * s); R('#2e8a3e', cx + 30 * s, base - 110 * s, 14 * s, 40 * s); C('#2e8a3e', cx + 37 * s, base - 110 * s, 7 * s); R('#3fae5a', cx - 6 * s, base - 145 * s, 5 * s, 140 * s); }

const THEMES = {
  roof: {
    draw(cam) {
      sky('#0d1036', '#33286a', '#8a3d8a'); stars();
      const mx = W * .8; glow(mx, 120, 170, '#fff3c4', .32); C('#fff3c4', mx, 120, 46); g.save(); g.beginPath(); g.arc(mx, 120, 46, 0, 7); g.clip(); C('#1f1d50', mx + 20, 108, 40); g.restore();
      layer(cam, .12, 120, 1, (x, r) => { const h = 140 + r() * 200; R('#1b1e4c', x, GY - h - 30, 110, h + 30); for (let yy = GY - h - 10; yy < GY - 30; yy += 24) for (let xx = x + 10; xx < x + 100; xx += 20) if (r() < .35) R('#ffd23f', xx, yy, 9, 12); });
      layer(cam, .35, 230, 2, (x, r) => { const h = 90 + r() * 170; R('#262a5c', x, GY - h, 210, h); R('#323771', x, GY - h, 210, 8); for (let yy = GY - h + 22; yy < GY - 20; yy += 30) for (let xx = x + 16; xx < x + 196; xx += 30) if (r() < .45) R('#ffe37a', xx, yy, 14, 18); if (r() < .5) { R('#3a3f7a', x + 40, GY - h - 50, 6, 50); C('#ff3b3b', x + 43, GY - h - 52, 4); } if (r() < .4) { R('#5a3f2a', x + 130, GY - h - 60, 60, 46); R('#4a3220', x + 136, GY - h - 14, 6, 14); R('#4a3220', x + 178, GY - h - 14, 6, 14); } });
      ground('#7a7e98', '#3f4260', '#2a2d48');
      layer(cam, 1, 70, 3, (x) => { R('#35385a', x, GY + 26, 64, 18); R('#35385a', x + 32, GY + 56, 64, 18); });
      layer(cam, 1, 700, 4, (x, r) => { if (r() < .6) { R('#8d99ae', x, GY - 64, 120, 64); R('#6b7790', x, GY - 64, 120, 8); C('#5a6378', x + 60, GY - 30, 22); g.strokeStyle = col('#8d99ae'); g.lineWidth = 3; for (let i = 0; i < 4; i++) { const a = T * 9 + i * 1.57; g.beginPath(); g.moveTo(x + 60, GY - 30); g.lineTo(x + 60 + Math.cos(a) * 19, GY - 30 + Math.sin(a) * 19); g.stroke(); } } });
    }
  },
  shop: {
    draw(cam) {
      sky('#4cb8ff', '#a9e2ff', '#e8f7ff'); glow(W * .18, 110, 200, '#fff3c4', .6); C('#fff6d0', W * .18, 110, 54);
      layer(cam, .06, 420, 5, (x, r) => { const y = 70 + r() * 90; E('#ffffff', x, y, 80, 26); E('#ffffff', x + 46, y - 16, 52, 26); E('#ffffff', x - 40, y + 4, 40, 18); });
      layer(cam, .25, 160, 6, (x, r) => { const h = 120 + r() * 220, c = ['#9fb3c8', '#c8d6e5', '#b7a9d6', '#f2c2a0', '#a9d6c8'][r() * 5 | 0]; R(c, x, GY - h - 20, 150, h + 20); R(shade(c, -.12), x + 120, GY - h - 20, 30, h + 20); for (let yy = GY - h; yy < GY - 30; yy += 30) for (let xx = x + 14; xx < x + 110; xx += 26) R('#eaf7ff', xx, yy, 12, 16); });
      layer(cam, .55, 1100, 7, (x) => { R('#555566', x + 60, GY - 250, 12, 250); R('#555566', x + 330, GY - 250, 12, 250); R('#1d1238', x, GY - 370, 400, 130); g.strokeStyle = col('#ff2fa8'); g.lineWidth = 6; g.strokeRect(x + 6, GY - 364, 388, 118); g.save(); g.font = '86px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.shadowColor = col('#ff2fa8'); g.shadowBlur = 18; g.fillStyle = col('#ff4fb8'); g.fillText('SHOP', x + 200, GY - 270); g.restore(); });
      ground('#b0b0bc', '#7c7c88', '#6a6a76');
      layer(cam, 1, 46, 8, (x, r) => { for (let i = 0; i < 4; i++) R('#6a6a76', x + r() * 46, GY + 14 + r() * 100, 4, 3); });
      layer(cam, 1, 520, 9, (x, r) => { if (r() < .5) { R('#9aa0aa', x, GY - 34, 70, 34); R('#5a606a', x + 6, GY - 30, 58, 6); R('#5a606a', x + 6, GY - 18, 58, 6); } });
    }
  },
  forest: {
    draw(cam) {
      sky('#8fd6ff', '#d4f1c4', '#eaf7d9'); glow(W * .75, 60, 260, '#fff6c0', .5);
      layer(cam, .08, 600, 10, (x, r) => PG('#a9d79a', [x - 50, GY - 30, x + 150, GY - 190 - r() * 60, x + 360, GY - 120, x + 650, GY - 30]));
      layer(cam, .25, 150, 11, (x, r) => { const h = 300 + r() * 120; R('#7aa86a', x + 60, GY - h, 18, h); C('#8fc77f', x + 69, GY - h, 64 + r() * 20); C('#7fbf6f', x + 100, GY - h + 40, 46); });
      g.save(); g.globalAlpha = .16; for (let i = 0; i < 4; i++) PG('#fffbe0', [W * .55 + i * 90, 0, W * .6 + i * 90 + 30, 0, W * .3 + i * 140 + 160, GY, W * .3 + i * 140, GY]); g.restore();
      layer(cam, .6, 340, 12, (x) => { R('#6b4f2f', x + 120, GY - 420, 38, 420); C('#2f8f46', x + 139, GY - 420, 90); C('#3fae5a', x + 90, GY - 380, 62); C('#3fae5a', x + 190, GY - 390, 64); C('#56c26e', x + 150, GY - 470, 50); g.strokeStyle = col('#2e7d32'); g.lineWidth = 5; g.beginPath(); g.moveTo(x + 40, GY - 360); g.quadraticCurveTo(x + 50 + Math.sin(T + x) * 10, GY - 260, x + 40, GY - 180); g.stroke(); });
      ground('#6fae45', '#6b4a2c', '#4f8a32');
      layer(cam, 1, 30, 13, (x) => PG('#5b9a3a', [x, GY - 2, x + 9, GY - 18, x + 15, GY - 2]));
      layer(cam, 1, 260, 14, (x, r) => { if (r() < .5) { C('#ff6fae', x + 30, GY + 30, 5); C('#ffd23f', x + 70, GY + 50, 5); C('#ffffff', x + 120, GY + 34, 4); } });
    },
    front(cam) { layer(cam, 1.5, 900, 15, (x, r) => { if (r() < .7) { C('#1f5a2a', x, H + 20, 120); C('#2a6e34', x + 110, H + 40, 100); } }); }
  },
  castle: {
    draw(cam) {
      R('#4a4c5a', 0, 0, W, H);
      layer(cam, .5, 80, 16, (x) => { g.strokeStyle = col('#3d3f4c'); g.lineWidth = 3; for (let y = 0; y < GY; y += 40) g.strokeRect(x + ((y / 40) % 2) * 40, y, 80, 40); });
      layer(cam, .5, 480, 17, (x) => { R('#2a2c38', x + 40, 120, 140, 230); C('#2a2c38', x + 110, 120, 70); g.fillStyle = grad(60, 350, ['#5cc3ff', '#bde9ff']); g.fillRect(x + 54, 128, 112, 220); g.beginPath(); g.arc(x + 110, 128, 56, Math.PI, 0); g.fill(); R('#2a2c38', x + 107, 70, 6, 280); R('#2a2c38', x + 54, 230, 112, 6); R('#c0392b', x + 270, 60, 90, 170); PG('#c0392b', [x + 270, 230, x + 315, 262, x + 360, 230]); C('#ffd23f', x + 315, 140, 26); C('#c0392b', x + 315, 140, 14); R('#4a3a2a', x + 420, 300, 10, 44); flame(x + 425, 300); });
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, W, 60);
      ground('#6d6f7c', '#3f414c', '#2e3039');
      layer(cam, 1, 96, 18, (x) => R('#34363f', x, GY + 6, 3, 130));
    },
    front(cam) { layer(cam, 1.4, 1000, 19, (x, r) => { if (r() < .6) { g.strokeStyle = col('#20222a'); g.lineWidth = 8; g.beginPath(); for (let y = -10; y < 220; y += 22) { g.moveTo(x, y); g.lineTo(x + 6, y + 20); } g.stroke(); } }); }
  },
  moon: {
    draw(cam) {
      sky('#05051a', '#141038', '#2e2266'); stars();
      glow(W * .22, 140, 140, '#2f7bff', .4); C('#2f7bff', W * .22, 140, 64); E('#2ecc71', W * .22 - 20, 120, 26, 18, .4); E('#2ecc71', W * .22 + 30, 165, 18, 12, -.3); E('#ffffff', W * .22 + 10, 95, 30, 6);
      layer(cam, .2, 500, 20, (x, r) => PG('#4a4a66', [x - 40, GY, x + 120, GY - 120 - r() * 60, x + 260, GY - 60, x + 380, GY - 140, x + 540, GY]));
      layer(cam, .45, 380, 21, (x, r) => { PG('#77778f', [x, GY, x + 80, GY - 60 - r() * 30, x + 200, GY - 40, x + 300, GY]); if (r() < .3) { R('#dddddd', x + 220, GY - 150, 4, 110); R('#ff2fa8', x + 224, GY - 148, 46, 28); } });
      ground('#c8c8d6', '#9a9aae', '#8a8aa0');
      layer(cam, 1, 300, 22, (x, r) => { const rr = 18 + r() * 26; E('#86869c', x + 80, GY + 40, rr * 1.6, rr * .35); E('#a8a8bc', x + 80, GY + 37, rr * 1.2, rr * .22); });
    }
  },
  rocket: {
    draw(cam) {
      R('#232d3d', 0, 0, W, H);
      layer(cam, .6, 170, 23, (x) => { R('#334257', x + 6, 70, 156, GY - 70); for (const yy of [84, GY - 16]) for (const xx of [x + 18, x + 150]) C('#6a7a8e', xx, yy, 4); });
      layer(cam, .6, 510, 24, (x) => { C('#7d8a9a', x + 120, 220, 70); C('#05051a', x + 120, 220, 58); g.save(); g.beginPath(); g.arc(x + 120, 220, 58, 0, 7); g.clip(); for (let i = 0; i < 14; i++) { const yy = (i * 37 + T * 420) % 140; R('#ffffff', x + 70 + (i * 29) % 100, 150 + yy, 2, 12); } g.restore(); R('#7d8a9a', x + 300, 120, 14, GY - 120); R('#ffd23f', x + 360, 300, 90, 26); g.font = '14px Bungee, Impact, sans-serif'; g.fillStyle = col('#1b1b1f'); g.textAlign = 'center'; g.fillText('ZERO-G', x + 405, 319); });
      for (let x = 0; x < W; x += 80) { R('#ffd23f', x, 46, 40, 14); R('#1b1b1f', x + 40, 46, 40, 14); }
      R('#141b26', 0, 0, W, 46);
      ground('#8a98aa', '#4a5a6a', '#3a4858');
      layer(cam, 1, 50, 25, (x) => R('#3e4c5c', x, GY + 6, 4, 130));
    }
  },
  swamp: {
    draw(cam) {
      sky('#6f9e80', '#b8d2a2', '#d7e6bd');
      layer(cam, .15, 420, 26, (x) => { g.strokeStyle = col('#566a4a'); g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, GY - 40); g.lineTo(x + 10, GY - 300); g.moveTo(x + 6, GY - 190); g.lineTo(x + 70, GY - 270); g.moveTo(x + 8, GY - 240); g.lineTo(x - 60, GY - 320); g.stroke(); });
      for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(255,255,255,${.1 + i * .05})`; g.fillRect(0, 380 + i * 60 + Math.sin(T + i) * 10, W, 40); }
      layer(cam, .5, 300, 27, (x) => { E('#3f6b4a', x + 150, GY - 10, 220, 30); E('#4caf50', x + 60, GY - 18, 22, 6); C('#ff9fd8', x + 66, GY - 22, 5); g.strokeStyle = col('#4a6a3a'); g.lineWidth = 3; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x + 220 + k * 8, GY - 10); g.lineTo(x + 216 + k * 8, GY - 70 - k % 2 * 20); g.stroke(); } E('#7a5a2a', x + 222, GY - 74, 4, 12); });
      ground('#7a6a40', '#4e4026', '#3a301c');
      layer(cam, 1, 160, 28, (x, r) => { const b = (T * 1.2 + r()) % 1; E('#8a7550', x + 40, GY + 30 - b * 6, 8 * b + 2, 4 * b + 1); });
      for (let i = 0; i < 10; i++) { const x = (i * 137 + T * 20) % W, y = 300 + Math.sin(T * 2 + i) * 60 + i * 12; g.fillStyle = `rgba(230,255,120,${.5 + .5 * Math.sin(T * 5 + i)})`; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    }
  },
  desert: {
    draw(cam) {
      sky('#ff9e40', '#ffcf7a', '#ffecbe'); glow(W * .78, 150, 220, '#fff3c4', .6); C('#fff6d8', W * .78, 150, 70);
      layer(cam, .08, 700, 29, (x) => PG('#e8b25e', [x - 100, GY, x + 200, GY - 130, x + 420, GY - 60, x + 800, GY]));
      layer(cam, .18, 900, 30, (x, r) => { if (r() < .7) { PG('#d39a4a', [x + 100, GY - 40, x + 220, GY - 200, x + 340, GY - 40]); PG('#b8803a', [x + 220, GY - 200, x + 340, GY - 40, x + 260, GY - 40]); } });
      layer(cam, .45, 360, 31, (x, r) => { PG('#dca04f', [x - 40, GY, x + 180, GY - 60, x + 400, GY]); if (r() < .6) cactus(x + 120, GY); });
      ground('#f6cf82', '#e0a85a', '#c98e44');
      layer(cam, 1, 80, 32, (x) => { g.strokeStyle = col('#c9904a'); g.lineWidth = 2; g.beginPath(); g.moveTo(x, GY + 40); g.quadraticCurveTo(x + 20, GY + 32, x + 40, GY + 40); g.stroke(); });
    },
    front() { g.fillStyle = 'rgba(230,180,100,.10)'; g.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { const x = W - ((i * 151 + T * (700 + i % 4 * 150)) % (W + 60)), y = (i * 61) % GY + 40; g.fillStyle = 'rgba(224,170,90,.7)'; g.fillRect(x, y, 14, 2); } }
  },
  egypt: {
    draw(cam) {
      R('#b38b48', 0, 0, W, H);
      layer(cam, .55, 120, 33, (x, r) => { g.strokeStyle = col('#9a7434'); g.lineWidth = 3; for (let y = 0; y < GY; y += 50) g.strokeRect(x + ((y / 50) % 2) * 60, y, 120, 50); for (let k = 0; k < 2; k++) { const hx = x + 20 + r() * 80, hy = 80 + r() * 300, c = ['#6a4a1a', '#2f7bff', '#d62828', '#2e8a3e'][r() * 4 | 0]; E(c, hx, hy, 14, 7); C('#b38b48', hx, hy, 4); C(c, hx, hy, 2.5); R(c, hx - 3, hy + 7, 3, 12); } });
      layer(cam, .55, 640, 34, (x) => { R('#3a2a1a', x + 60, GY - 250, 90, 250); R('#d4a72c', x + 66, GY - 244, 78, 238); R('#2f7bff', x + 66, GY - 244, 78, 70); for (let y = GY - 234; y < GY - 180; y += 14) R('#ffd23f', x + 66, y, 78, 6); E('#e8c070', x + 105, GY - 200, 22, 26); C('#000000', x + 97, GY - 204, 3); C('#000000', x + 113, GY - 204, 3); R('#4a3a2a', x + 400, GY - 320, 10, 44); flame(x + 405, GY - 320); });
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 0, W, 50);
      ground('#d0a860', '#9a7434', '#7a5a24');
      layer(cam, 1, 120, 35, (x) => R('#856228', x, GY + 6, 4, 130));
    }
  },
  ice: {
    draw(cam) {
      sky('#8fd0ff', '#d0ecff', '#f2fbff');
      layer(cam, .1, 600, 36, (x, r) => { PG('#dff3ff', [x - 60, GY, x + 160, GY - 260 - r() * 80, x + 330, GY - 140, x + 470, GY - 300, x + 660, GY]); PG('#a9d8f5', [x + 160, GY - 260, x + 230, GY, x + 330, GY - 140]); });
      layer(cam, .4, 420, 37, (x, r) => { if (r() < .7) { PG('#cfeeff', [x, GY, x + 40, GY - 90, x + 140, GY - 110, x + 190, GY]); PG('#ffffff', [x + 40, GY - 90, x + 140, GY - 110, x + 110, GY - 80]); } if (r() < .4) { const px = x + 280; E('#1b1b24', px, GY - 34, 14, 24); E('#ffffff', px + 4, GY - 30, 9, 17); PG('#ff9a1f', [px + 10, GY - 52, px + 20, GY - 48, px + 10, GY - 45]); } });
      ground('#f2fbff', '#a9d8f5', '#7fbfe6');
      layer(cam, 1, 220, 38, (x) => { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, GY + 30); g.lineTo(x + 60, GY + 18); g.stroke(); });
    },
    front() { for (let i = 0; i < 50; i++) { const x = (i * 97 + T * 40 * (1 + i % 3)) % W, y = (i * 53 + T * (50 + i % 5 * 18)) % H; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(x, y, 3.5, 3.5); } }
  },
  cave: {
    draw(cam) {
      R('#140e24', 0, 0, W, H);
      layer(cam, .2, 300, 39, (x, r) => { PG('#221838', [x, 0, x + 60, 120 + r() * 80, x + 150, 0]); PG('#221838', [x + 150, GY, x + 220, GY - 160 - r() * 80, x + 300, GY]); });
      const ph = G.jack ? G.jack.phase : 0;
      layer(cam, .4, 1400, 40, (x) => { for (let i = 0; i < 7; i++) { const cx = x + 100 + i * 190, cy = 160 + (i % 2) * 90; g.save(); g.translate(cx, cy); if (i < ph) { g.fillStyle = '#4a3d66'; g.beginPath(); g.moveTo(-20, 24); g.lineTo(-8, 6); g.lineTo(0, 16); g.lineTo(10, 2); g.lineTo(20, 24); g.closePath(); g.fill(); } else { const c = RAIN[i]; g.shadowColor = c; g.shadowBlur = 30 + 10 * Math.sin(T * 3 + i); g.fillStyle = c; g.beginPath(); g.moveTo(0, -54); g.lineTo(26, -8); g.lineTo(14, 26); g.lineTo(-14, 26); g.lineTo(-26, -8); g.closePath(); g.fill(); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(0, -46); g.lineTo(9, -10); g.lineTo(0, 18); g.lineTo(-7, -8); g.closePath(); g.fill(); } g.restore(); } });
      ground('#5a4a7a', '#30264a', '#221838');
      layer(cam, 1, 110, 41, (x) => PG('#221838', [x, H, x + 36, GY + 60, x + 72, H]));
    }
  }
};

const LEVELS = [
  { title: 'Rooftops', theme: 'roof', n: 14, maxOn: 2, gap: 1.5, mix: { grunt: 1 } },
  { title: 'The Shop Roof', theme: 'shop', n: 18, maxOn: 3, gap: 1.3, mix: { grunt: 6, armour: 2 }, tip: 'Armour takes two hits!' },
  { title: 'The Forest', theme: 'forest', n: 22, maxOn: 3, gap: 1.2, mix: { grunt: 5, armour: 2, jumper: 2 }, tip: 'Ninjas jump over you. Turn around!' },
  { title: 'The Castle', theme: 'castle', n: 26, maxOn: 3, gap: 1.1, mix: { grunt: 5, armour: 2, jumper: 1, brute: 1.2, sword: 1, axe: .6 }, tip: 'Big ones take three hits. Win their weapons!' },
  { title: 'The Moon', theme: 'moon', n: 28, maxOn: 4, gap: 1.05, grav: .45, mix: { grunt: 5, jumper: 3, armour: 2, brute: 1, hammer: .6 }, tip: 'Low gravity. Watch them float!' },
  { title: 'The Space Rocket', theme: 'rocket', n: 30, maxOn: 4, gap: 1, mix: { grunt: 5, laser: 1.6, armour: 2, jumper: 1.5, brute: 1 }, tip: 'Hit laser shots back at them!' },
  { title: 'The Swamp', theme: 'swamp', n: 32, maxOn: 4, gap: .95, speedMul: .85, mix: { grunt: 5, brute: 1.5, armour: 2, jumper: 1.5, laser: 1, axe: .6 } },
  { title: 'The Desert', theme: 'desert', n: 34, maxOn: 4, gap: .9, mix: { grunt: 5, brute: 1.5, armour: 2, jumper: 2, laser: 1.2, sword: .6, hammer: .5 } },
  { title: 'Egypt', theme: 'egypt', n: 36, maxOn: 5, gap: .85, mix: { mummy: 3, grunt: 4, brute: 1.5, armour: 2, jumper: 1.5, laser: 1 }, tip: 'Mummies take two hits!' },
  { title: 'Antarctica', theme: 'ice', n: 38, maxOn: 5, gap: .8, speedMul: 1.08, mix: { slider: 3, grunt: 4, brute: 1.5, armour: 2, jumper: 2, laser: 1.2 }, tip: 'Sliders come in fast!' },
  { title: "Jack's Cave", theme: 'cave', boss: 1, mix: { grunt: 4, armour: 1, jumper: 1 } }
];
const ENDLESS_ORDER = ['roof', 'shop', 'forest', 'castle', 'moon', 'rocket', 'swamp', 'desert', 'egypt', 'ice'];

/* ---------- running a fight ---------- */
function startRun(mode, i) {
  const L = mode === 'endless' ? { title: 'Endless', theme: THEMES.roof, mix: LEVELS[0].mix, gap: 1.3 } : Object.assign({}, LEVELS[i], { theme: THEMES[LEVELS[i].theme] });
  Object.assign(G, { mode, li: mode === 'endless' ? 0 : Math.min(i, 9), levelIndex: i, level: L, enemies: [], bolts: [], parts: [], fx: [], decals: [], coinFx: [], cam: 0, zoom: 1, shake: 0, hitStop: 0, slowT: 0, slow: 1, flashW: 0, flashR: 0, combo: 0, maxCombo: 0, kills: 0, spawned: 0, runCoins: 0, shownCoins: 0, misses: 0, hurtN: 0, ended: null, banner: null, jack: null, satT: 0, spawnT: 1.2, lastSides: [], paused: false });
  G.total = mode === 'endless' ? 0 : (L.boss ? 0 : L.n);
  G.tut = mode === 'level' && i === 0 && !S.tut;
  if (G.tut) G.total = 10;
  SAT = 0;
  G.player = mkPlayer();
  G.scene = 'play'; taps.length = 0; MUS.on = true; MUS.hype = false;
  if (L.boss) startJack();
  else banner(mode === 'endless' ? 'ENDLESS!' : L.title.toUpperCase(), '#ffffff', 1.8, mode === 'endless' ? 'How many can you beat?' : (L.tip || (G.tut ? 'Tap the side the baddie is on!' : 'Beat ' + G.total + " of Jack's army")));
}
function wpick(mix) { let tot = 0; for (const k in mix) tot += mix[k]; let r = Math.random() * tot; for (const k in mix) { r -= mix[k]; if (r <= 0) return k; } return 'grunt'; }
function spawnOne() {
  const L = G.level; let side;
  if (G.tut) side = G.spawned % 2 ? -1 : 1;
  else { side = Math.random() < .5 ? -1 : 1; const ls = G.lastSides; if (ls.length >= 3 && ls.slice(-3).every(s => s === side)) side = -side; ls.push(side); }
  const li = G.mode === 'endless' ? Math.min(9, Math.floor(G.kills / 12)) : G.li;
  const mix = G.mode === 'endless' ? LEVELS[Math.min(9, Math.floor(G.kills / 10))].mix : L.mix;
  G.enemies.push(mkEnemy(wpick(mix), side, li)); G.spawned++;
}
function levelTick(dt) {
  const L = G.level;
  if (G.ended) return endTick(dt);
  if (L.boss) return jackTick(dt);
  const alive = G.enemies.filter(e => !e.dead).length;
  G.spawnT -= dt;
  let maxOn = L.maxOn || 3, gap = L.gap || 1.2;
  if (G.mode === 'endless') {
    maxOn = Math.min(6, 2 + Math.floor(G.kills / 12)); gap = Math.max(.55, 1.4 - G.kills * .012);
    const th = THEMES[ENDLESS_ORDER[Math.floor(G.kills / 25) % ENDLESS_ORDER.length]];
    if (L.theme !== th) { L.theme = th; SAT = 0; banner('NEW PLACE!', '#22e4ff', 1.2); }
    G.satT = (G.kills % 25) / 25;
  }
  if (G.tut) maxOn = G.kills < 4 ? 1 : 2;
  const remaining = G.mode === 'endless' ? 1 : G.total - G.spawned;
  if (remaining > 0 && alive < maxOn && (G.spawnT <= 0 || alive === 0)) { spawnOne(); G.spawnT = gap * rnd(.7, 1.3); }
  if (G.mode === 'level' && G.spawned >= G.total && alive === 0) endRun(true);
}
function endRun(win) {
  if (G.ended) return;
  G.ended = { win, t: 0 }; G.player.queue.length = 0; MUS.hype = false;
  if (win) { G.slowT = .9; G.zoom = 1.08; banner(G.level.boss ? 'YOU BEAT JACK!' : 'LAST ONE STANDING!', '#ffd23f', 1.3); }
  else { G.slowT = 1; banner('KNOCKED OUT!', '#ff3b6b', 1.6, G.mode === 'endless' ? G.kills + ' beaten!' : 'So close!'); sfx('lose'); MUS.on = false; }
}
function endTick(dt) {
  const E_ = G.ended; E_.t += dt;
  if (E_.win && E_.t > .9 && !E_.col) { E_.col = 1; G.satT = 1; sfx('win'); banner('COLOUR IS BACK!', '#2ecc71', 1.8); for (let i = 0; i < 10; i++) setTimeout(() => burst(G.cam + rnd(-W / 2.4, W / 2.4), rnd(150, 450), 26, RAIN, 460, 6, 1.1, 300, 'paint'), i * 140); }
  if (E_.t > (E_.win ? 3 : 2.2) && !E_.done) { E_.done = 1; MUS.on = false; finishRun(E_.win); }
}

/* ---------- Jack: hit him three times to smash each of his seven stolen crystals ---------- */
function startJack() {
  const p = G.player;
  const j = { boss: 1, kind: 'jack', x: p.x + 700, y: GY - 600, vx: 0, vy: 0, dir: -1, scale: 2.35, hp: 3, phase: 0, state: 'enter', t: 0, skin: { body: '#c1121f', limb: '#111114', hand: '#111114', line: '#000000', hat: 'crown', cape: 1 }, mood: 'angry', alpha: 1, rot: 0, flash: 0, blinkT: 2, lockT: 0, spawnT: 0, ph: 0, cool: 3, minT: 4, side: 1 };
  G.enemies.push(j); G.jack = j;
  banner('JACK!', '#ff3b3b', 2.2, 'Hit him 3 times to smash each crystal!');
}
function updJack(j, dt) {
  const p = G.player; j.flash = Math.max(0, j.flash - dt); j.blinkT -= dt; if (j.blinkT < -.12) j.blinkT = rnd(1.5, 4);
  if (j.lockT > 0) { j.lockT -= dt; j.pose = pose(HURT); return; }
  j.t += dt; const dx = p.x - j.x, dist = Math.abs(dx), d = sign(dx) || j.dir;
  const fast = 1 + j.phase * .08;
  switch (j.state) {
    case 'enter': j.y = Math.min(GY, j.y + 1400 * dt); j.x = lerp(j.x, p.x + 380, Math.min(1, dt * 2)); j.pose = pose(AIRUP); if (j.y >= GY) { j.state = 'walk'; j.t = 0; G.shake = 24; dust(j.x, 24); sfx('roar'); } break;
    case 'walk': j.dir = d; j.x += d * 120 * fast * dt; j.ph += dt * 120 / 24 / j.scale; j.pose = walkPose(j.ph, .2); j.cool -= dt;
      if (dist < 175) { j.state = 'wind'; j.t = 0; sfx('warn'); }
      else if (j.cool <= 0 && dist > 300) { j.state = 'aim'; j.t = 0; j.cool = rnd(3, 5) / fast; } break;
    case 'wind': j.dir = d; j.pose = lp(STAND, WIND, ease(Math.min(1, j.t / .8))); if (j.t > Math.max(.5, .85 - j.phase * .05)) { j.state = 'strike'; j.t = 0; if (dist < 230) hurtPlayer(j); G.shake = 14; sfx('boom'); dust(p.x, 10); } break;
    case 'strike': j.pose = pose(P(STRIKE, { fa: [1.0, .9], lean: .5 })); if (j.t > .35) { j.state = 'back'; j.t = 0; } break;
    case 'back': j.x -= d * 420 * dt; j.ph -= dt * 8; j.pose = walkPose(j.ph, .1); if (j.t > .45) { j.state = 'walk'; j.t = 0; } break;
    case 'stag': j.x -= d * 160 * dt; j.pose = pose(HURT); if (j.t > .28) { j.state = 'walk'; j.t = 0; } break;
    case 'aim': j.dir = d; j.pose = pose(AIM); if (j.t > .75) { G.bolts.push({ isBolt: 1, x: j.x + d * 110, y: GY - 100, vx: d * 480, hero: false, life: 5 }); sfx('zap'); word(j.x, j.y - 340, 'RAINBOW BLAST!', '#ffd23f', 34); j.state = 'walk'; j.t = 0; } break;
    case 'leap': { const k = Math.min(1, j.t / .8); j.x = lerp(j.sx, j.tx, ease(k)); j.y = GY - Math.sin(k * Math.PI) * 320; j.pose = pose(AIRUP); j.dir = sign(p.x - j.x) || 1; if (k >= 1) { j.y = GY; j.state = 'walk'; j.t = 0; G.shake = 18; dust(j.x, 18); sfx('boom'); const n = Math.min(3, 1 + Math.floor(j.phase / 2)); for (let i = 0; i < n; i++) { const e = mkEnemy(wpick(LEVELS[10].mix), -j.side, 6); e.x += -j.side * i * 70; G.enemies.push(e); } } break; }
  }
  if (j.state !== 'leap' && j.state !== 'enter') j.y = GY;
}
function jackHit(j, s) {
  if (j.state === 'enter' || j.state === 'leap' || G.ended || j.dead) return;
  j.flash = .15; j.hp--; addCombo(); coins(2, j.x, j.y - 200);
  j.state = 'stag'; j.t = 0;
  if (j.hp > 0) return;
  j.phase++; j.hp = 3; sfx('shatter'); G.shake = 20; G.zoom = 1.08; G.satT = j.phase / 7;
  const c = RAIN[j.phase - 1]; burst(j.x, j.y - 180, 50, [c, '#ffffff'], 700, 8, 1, 500, 'paint'); word(j.x, j.y - 380, 'CRYSTAL SMASHED!', c, 44);
  for (let i = 0; i < 6; i++) splat(j.x + rnd(-200, 200), GY + rnd(4, 26));
  if (j.phase >= 7) {
    j.dead = true; j.state = 'dead'; j.mood = 'ko'; j.vx = s * 900; j.vy = -1100; j.spin = s * 6; j.bounce = 0; j.t = 0; G.kills++; coins(50, j.x, j.y - 200);
    for (const e of G.enemies) if (!e.dead && e !== j) kill(e, sign(e.x - G.player.x) || 1, { big: true });
    endRun(true); return;
  }
  const side = sign(G.player.x - j.x) || 1; // leap over to the other side of you
  j.state = 'leap'; j.t = 0; j.sx = j.x; j.tx = G.player.x + side * 360; j.side = side;
}
function jackTick(dt) {
  const j = G.jack; if (!j || j.dead) return;
  j.minT -= dt;
  const minions = G.enemies.filter(e => !e.dead && !e.boss).length;
  if (j.minT <= 0 && minions < 1 + Math.floor(j.phase / 3) && j.state !== 'enter') { G.enemies.push(mkEnemy(wpick(LEVELS[10].mix), Math.random() < .5 ? -1 : 1, 5)); j.minT = rnd(3.5, 5.5); }
}

/* ---------- menu backdrop ---------- */
const menuHero = { x: 0, y: GY, dir: 1, scale: 1.7, pose: pose(STAND), mood: '', blinkT: 2, skin: null };
let menuT = 0, menuMove = 'punch';
function drawMenu(dt) {
  const os = SAT; SAT = .4; THEMES.roof.draw(T * 30); SAT = os;
  menuT += dt; if (menuT > 1.1) { menuT = 0; menuMove = pick(['punch', 'kick', 'roundhouse', 'knee', 'faceSlap', 'sweep']); menuHero.dir = -menuHero.dir; }
  const k = Math.min(1, menuT / .45); menuHero.pose = MOVES[menuMove].keys(k); menuHero.mood = k < 1 ? 'angry' : '';
  menuHero.skin = playerSkin(); menuHero.x = W / 2; menuHero.blinkT -= dt; if (menuHero.blinkT < -.12) menuHero.blinkT = rnd(1.5, 4);
  drawFig(menuHero);
  g.fillStyle = 'rgba(8,4,20,.5)'; g.fillRect(0, 0, W, H);
}
