// 仮素材 (剣と魔法の世界)。assets/ に画像が届くまでの間、背景・障害物・アイテムをここで描く。
import { H, GROUND } from './config.js';

const TAU = Math.PI * 2;
export const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function cv(w, h, S, paint) {
  const c = document.createElement('canvas');
  c.width = w * S; c.height = h * S;
  const x = c.getContext('2d'); x.scale(S, S); x.lineJoin = x.lineCap = 'round'; paint(x); return c;
}
const stops = (g, st) => { st.forEach((c, i) => g.addColorStop(st.length > 1 ? i / (st.length - 1) : 0, c)); return g; };
const lg = (x, x0, y0, x1, y1, ...st) => stops(x.createLinearGradient(x0, y0, x1, y1), st);
const rg = (x, cx, cy, r, ...st) => stops(x.createRadialGradient(cx, cy, 0, cx, cy, r), st);
const ell = (x, cx, cy, rx, ry, f) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); if (f) { x.fillStyle = f; x.fill(); } };
const poly = (x, f, ...p) => { x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); if (f) { x.fillStyle = f; x.fill(); } };
const glow = (x, cx, cy, r, c) => { x.fillStyle = rg(x, cx, cy, r, c + '88', c + '00'); x.fillRect(cx - r, cy - r, r * 2, r * 2); };

/** キャラ未登録のときだけ使う簡単な人影。原点=足元 */
export function drawHero(x, st, ph) {
  const a = st === 'run' ? Math.sin(ph * TAU) * 26 : 12;
  x.save(); x.lineCap = 'round'; x.lineWidth = 18; x.strokeStyle = '#26304f';
  if (st === 'slide' || st === 'faint') x.scale(1.2, 0.5);
  x.beginPath(); x.moveTo(0, -70); x.lineTo(-a, -8); x.moveTo(0, -70); x.lineTo(a, -8); x.stroke();
  x.beginPath(); x.roundRect(-24, -118, 48, 62, 18); x.fillStyle = '#3867d6'; x.fill();
  ell(x, 4, -136, 24, 24, '#ffd9b8'); x.beginPath(); x.arc(2, -142, 25, Math.PI, TAU); x.fillStyle = '#4a3728'; x.fill();
  x.restore();
}

// ───────── 障害物・アイテム ─────────
const OUT = '#1d2036';
const iron = (x, a, b) => lg(x, a, 0, b, 0, '#4b5270', '#aab3cf', '#5b6382', '#333954');
export const art = {
  obs_low: () => cv(96, 104, 2, (x) => {              // 鉄のトゲ
    x.lineWidth = 4; x.strokeStyle = OUT;
    for (const [a, b, t, l] of [[8, 40, 34, 14], [56, 88, 34, 82], [28, 68, 4, 48]]) {
      poly(x, iron(x, a, b), a, 92, l, t, b, 92); x.stroke();
      const k = 0.34, y = t + (92 - t) * k; x.save(); poly(x, null, a, 92, l, t, b, 92); x.clip(); x.fillStyle = lg(x, 0, t, 0, y, '#ff5a3c', '#ff5a3c00'); x.fillRect(a, t, b - a, y - t); x.restore();
    }
    x.beginPath(); x.roundRect(4, 86, 88, 17, 6); x.fillStyle = lg(x, 0, 86, 0, 103, '#8a6a4a', '#4d3826'); x.fill(); x.stroke();
  }),
  obs_tall: () => cv(100, 240, 2, (x) => {            // 石の魔像
    x.lineWidth = 4; x.strokeStyle = OUT; const st = lg(x, 14, 0, 86, 0, '#5c6480', '#a3abc4', '#6a728e', '#444b66');
    x.beginPath(); x.roundRect(10, 206, 80, 32, 6); x.fillStyle = st; x.fill(); x.stroke();
    x.beginPath(); x.roundRect(20, 104, 60, 106, 8); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(14, 106); x.lineTo(14, 44); x.quadraticCurveTo(50, 14, 86, 44); x.lineTo(86, 106); x.closePath(); x.fill(); x.stroke();
    poly(x, st, 16, 46, 4, 4, 34, 32); x.stroke(); poly(x, st, 84, 46, 96, 4, 66, 32); x.stroke();
    for (const s of [-1, 1]) { glow(x, 50 + s * 17, 66, 24, '#ff3b30'); poly(x, '#ffd0c0', 50 + s * 28, 56, 50 + s * 7, 68, 50 + s * 24, 74); }
    x.beginPath(); for (let i = 0; i < 7; i++) x.lineTo(28 + i * 7.3, i % 2 ? 98 : 86); x.stroke();
    x.lineWidth = 3; x.strokeStyle = '#ff6a4d'; x.beginPath(); x.moveTo(50, 124); x.lineTo(62, 146); x.lineTo(50, 168); x.lineTo(38, 146); x.closePath(); x.moveTo(50, 168); x.lineTo(50, 194); x.stroke();
  }),
  obs_hang: () => cv(110, 520, 1.5, (x) => {          // 鎖につながれたトゲ鉄球
    x.strokeStyle = OUT;
    for (let y = -10, i = 0; y < 400; y += 24, i++) for (const [w, c] of [[11, OUT], [6, '#8d96b3']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); if (i % 2) { x.moveTo(55, y); x.lineTo(55, y + 28); } else x.ellipse(55, y + 14, 9, 16, 0, 0, TAU); x.stroke(); }
    x.lineWidth = 4; x.strokeStyle = OUT;
    for (let i = 0; i < 12; i++) { x.save(); x.translate(55, 455); x.rotate((i / 12) * TAU); poly(x, i % 2 ? '#c9d0e4' : '#8d96b3', -9, -36, 0, -57, 9, -36); x.stroke(); x.restore(); }
    ell(x, 55, 455, 40, 40, rg(x, 42, 440, 62, '#8a92b0', '#474e6c', '#23283f')); x.stroke(); ell(x, 41, 438, 9, 6, 'rgba(255,255,255,.5)');
  }),
  coin: () => cv(48, 48, 2, (x) => {
    x.lineWidth = 3; x.strokeStyle = '#9a5a08'; ell(x, 24, 24, 19, 19, lg(x, 8, 6, 40, 42, '#fff0a0', '#ffc42e', '#e08a12')); x.stroke();
    x.lineWidth = 2; x.strokeStyle = '#c97d10'; ell(x, 24, 24, 13, 13); x.stroke();
    poly(x, '#fff6cf', 24, 13, 28, 24, 24, 35, 20, 24); ell(x, 16, 15, 4, 3, 'rgba(255,255,255,.9)');
  }),
  gem: () => cv(72, 72, 2, (x) => {
    x.lineWidth = 4; x.strokeStyle = '#12318f';
    poly(x, '#3f7bff', 20, 12, 52, 12, 66, 30, 36, 64, 6, 30); poly(x, '#9fd0ff', 20, 12, 36, 12, 26, 30, 6, 30); poly(x, '#d8f0ff', 36, 12, 46, 30, 26, 30); poly(x, '#6ea6ff', 26, 30, 46, 30, 36, 64); poly(x, '#2858d8', 46, 30, 66, 30, 36, 64);
    poly(x, null, 20, 12, 52, 12, 66, 30, 36, 64, 6, 30); x.stroke();
  }),
  potion: () => cv(72, 84, 2, (x) => {
    x.lineWidth = 4; x.strokeStyle = '#3a2340';
    x.beginPath(); x.roundRect(28, 14, 16, 22, 4); x.fillStyle = '#dfeefc'; x.fill(); x.stroke();
    ell(x, 36, 54, 25, 25, '#e6f3ff'); x.save(); x.clip(); x.fillStyle = lg(x, 0, 40, 0, 80, '#ff6b81', '#c4123f'); x.fillRect(0, 46, 72, 40); x.restore(); ell(x, 36, 54, 25, 25); x.stroke();
    x.beginPath(); x.roundRect(26, 5, 20, 13, 4); x.fillStyle = '#a9743f'; x.fill(); x.stroke();
    ell(x, 25, 46, 5, 8, 'rgba(255,255,255,.85)'); ell(x, 44, 58, 3, 3, 'rgba(255,255,255,.7)'); ell(x, 36, 66, 2, 2, 'rgba(255,255,255,.7)');
  }),
  magnet: () => cv(76, 76, 2, (x) => {
    x.lineCap = 'butt';
    for (const [w, c] of [[26, '#3a1020'], [18, '#e8384f']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.moveTo(18, 60); x.lineTo(18, 36); x.arc(38, 36, 20, Math.PI, TAU); x.lineTo(58, 60); x.stroke(); }
    x.fillStyle = '#eef2fb'; x.fillRect(9, 49, 18, 10); x.fillRect(49, 49, 18, 10);
  }),
  star: () => cv(84, 84, 2, (x) => {                  // 巨大化のオーブ
    glow(x, 42, 42, 42, '#ffd93b'); x.lineWidth = 4; x.strokeStyle = '#a35a00';
    x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 17 : 35, a = -Math.PI / 2 + (i * TAU) / 10; x.lineTo(42 + Math.cos(a) * r, 43 + Math.sin(a) * r); } x.closePath();
    x.fillStyle = lg(x, 0, 8, 0, 78, '#fff8c0', '#ffc914', '#ff9d00'); x.fill(); x.stroke(); ell(x, 42, 44, 9, 9, rg(x, 39, 41, 12, '#ffffff', '#ff6a3d')); x.stroke();
  }),
};

// ───────── 背景 (ステージごとに sky / far / mid / ground) ─────────
export const THEMES = [
  { name: '風の草原', sky: ['#3f9bea', '#9fdcf7', '#f4f7df'], sun: '#fff7cf', haze: '#bfe3f2', peak: ['#a9c4dc', '#86a6c6'], snow: '#f4f9ff', hill: ['#9ed47a', '#63b255', '#3f8f48'], soil: ['#9a6b42', '#5a3a26'], top: ['#8be05a', '#4ea63a'] },
  { name: '精霊の森', sky: ['#173a52', '#2f7d7c', '#b9e3a5'], sun: '#e9ffc9', haze: '#5fa894', peak: ['#2d6a6a', '#235658'], snow: null, hill: ['#2f7a62', '#1f5a4c', '#143f38'], soil: ['#4d4236', '#221d1c'], top: ['#58c9a0', '#22705f'] },
  { name: '月夜の魔王城', sky: ['#0d1030', '#2c2160', '#8a3f74'], sun: '#ffe9c4', haze: '#4a3674', peak: ['#352a63', '#241c4b'], snow: null, hill: ['#2a2350', '#1c183c', '#12102a'], soil: ['#565a7c', '#2b2d48'], top: ['#8b90b8', '#5f648c'], night: true },
];
const TW = 1920;
const wrap = (x, w, fn) => { for (const o of [-w, 0, w]) { x.save(); x.translate(o, 0); fn(); x.restore(); } };
const hills = (x, w, base, amp, k, f, ph) => {
  x.beginPath(); x.moveTo(0, H);
  for (let i = 0; i <= w; i += 8) x.lineTo(i, base - amp * (0.6 * Math.sin((i / w) * TAU * k + ph) + 0.4 * Math.sin((i / w) * TAU * (k + 2) + ph * 2)));
  x.lineTo(w, H); x.closePath(); x.fillStyle = f; x.fill();
};
function mountain(x, cx, b, h, hw, c, snow) {
  poly(x, c[0], cx - hw, b, cx, b - h, cx + hw, b); poly(x, c[1], cx, b - h, cx + hw, b, cx - hw * 0.1, b, cx + hw * 0.14, b - h * 0.5);
  if (snow) poly(x, snow, cx, b - h, cx + hw * 0.3, b - h * 0.7, cx + hw * 0.15, b - h * 0.76, cx + hw * 0.05, b - h * 0.64, cx - hw * 0.08, b - h * 0.75, cx - hw * 0.2, b - h * 0.66, cx - hw * 0.3, b - h * 0.7);
}
function castle(x, cx, b, k, wall, roof, win) {
  x.save(); x.translate(cx, b); x.scale(k, k);
  const tower = (px, w, h, rh) => { x.fillStyle = wall; x.fillRect(px - w / 2, -h, w, h + 60); poly(x, roof, px - w * 0.68, -h, px, -h - rh, px + w * 0.68, -h); x.fillStyle = win; for (let y = h - 26; y > 30; y -= 44) { x.beginPath(); x.roundRect(px - 4, -y, 8, 14, [4, 4, 0, 0]); x.fill(); } };
  x.fillStyle = wall; x.fillRect(-120, -70, 240, 130); for (let i = -120; i < 120; i += 24) x.fillRect(i, -82, 14, 14);
  tower(-120, 44, 130, 62); tower(120, 44, 130, 62); tower(-58, 40, 170, 76); tower(64, 40, 150, 70); tower(0, 60, 235, 110);
  x.restore();
}
const pine = (x, cx, b, h, c) => { x.fillStyle = '#5a402e'; x.fillRect(cx - h * 0.035, b - h * 0.2, h * 0.07, h * 0.2); for (let i = 0; i < 4; i++) { const y = b - h * 0.12 - i * h * 0.2, w = h * (0.28 - i * 0.052); poly(x, c[1], cx - w, y, cx, y - h * 0.34, cx + w, y); poly(x, c[0], cx - w, y, cx, y - h * 0.34, cx + w * 0.1, y); } };
const tree = (x, cx, b, h, c, r) => { x.fillStyle = lg(x, cx - 9, 0, cx + 9, 0, '#8a6242', '#5a3d2a'); poly(x, x.fillStyle, cx - 11, b, cx - 6, b - h * 0.6, cx + 6, b - h * 0.6, cx + 11, b); for (const [a, d, q] of [[-0.24, 0.62, 0.22], [0.24, 0.62, 0.22], [0, 0.8, 0.27]]) { const R = h * q; ell(x, cx + h * a, b - h * d, R, R * 0.9, c[1]); ell(x, cx + h * a - R * 0.14, b - h * d - R * 0.16, R * 0.8, R * 0.7, c[0]); } };
function mushroom(x, cx, b, k, c) { glow(x, cx, b - 46 * k, 90 * k, c); poly(x, '#d9efe0', cx - 8 * k, b, cx - 6 * k, b - 46 * k, cx + 6 * k, b - 46 * k, cx + 8 * k, b); x.beginPath(); x.moveTo(cx - 34 * k, b - 42 * k); x.quadraticCurveTo(cx, b - 98 * k, cx + 34 * k, b - 42 * k); x.quadraticCurveTo(cx, b - 32 * k, cx - 34 * k, b - 42 * k); x.fillStyle = lg(x, 0, b - 80 * k, 0, b - 36 * k, '#ffffff', c); x.fill(); }
function crystal(x, cx, b, h, c) { glow(x, cx, b - h * 0.5, h, c); for (const [o, s, t] of [[-0.22, 0.6, -0.12], [0.24, 0.7, 0.14], [0, 1, 0]]) { const X = cx + o * h, w = h * 0.13; poly(x, c, X - w, b, X - w * 0.8 + t * h, b - h * s * 0.8, X + t * h, b - h * s, X + w * 0.8 + t * h, b - h * s * 0.8, X + w, b); poly(x, 'rgba(255,255,255,.35)', X - w, b, X - w * 0.8 + t * h, b - h * s * 0.8, X + t * h, b - h * s, X, b); } }
function pillar(x, cx, b, h, c) { x.fillStyle = lg(x, cx - 22, 0, cx + 22, 0, c[1], c[0], c[1]); x.beginPath(); x.moveTo(cx - 20, b); x.lineTo(cx - 20, b - h); x.lineTo(cx - 6, b - h - 16); x.lineTo(cx + 6, b - h + 4); x.lineTo(cx + 20, b - h - 22); x.lineTo(cx + 20, b); x.fill(); x.fillRect(cx - 30, b - 18, 60, 18); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; for (const o of [-8, 8]) { x.beginPath(); x.moveTo(cx + o, b - 18); x.lineTo(cx + o, b - h + 12); x.stroke(); } }
function deadTree(x, px, py, len, ang, r, w, c) { const ex = px + Math.cos(ang) * len, ey = py + Math.sin(ang) * len; x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke(); if (w > 2) for (const s of [-1, 1]) deadTree(x, ex, ey, len * (0.6 + r() * 0.2), ang + s * (0.3 + r() * 0.4), r, w * 0.62, c); }

export function makeStage(n) {
  const T = THEMES[n];
  const sky = cv(TW, H, 1, (x) => {
    x.fillStyle = lg(x, 0, 0, 0, GROUND, ...T.sky); x.fillRect(0, 0, TW, H);
    const r = rnd(11 + n);
    if (T.night) for (let i = 0; i < 170; i++) { const q = 0.5 + r() * 1.7; ell(x, r() * TW, r() * 420, q, q, `rgba(255,255,255,${0.3 + r() * 0.7})`); }
    const sx = 1120, sy = T.night ? 190 : 160, R = T.night ? 105 : 58;
    x.fillStyle = rg(x, sx, sy, 440, T.sun + 'bb', T.sun + '2a', T.sun + '00'); x.fillRect(0, 0, TW, H);
    if (n !== 1) ell(x, sx, sy, R, R, T.sun);
    if (T.night) for (const [a, b, c] of [[-30, -20, 18], [34, 26, 24], [10, -52, 11], [-44, 38, 12]]) ell(x, sx + a, sy + b, c, c, 'rgba(160,120,120,.22)');
    if (n === 1) { x.globalAlpha = 0.13; wrap(x, TW, () => { for (let i = 0; i < 7; i++) { const o = i * 274; poly(x, '#f4ffd0', o + 60, 0, o + 150, 0, o - 60, H, o - 230, H); } }); x.globalAlpha = 1; }
    else wrap(x, TW, () => {
      const q = rnd(5 + n);
      for (let i = 0; i < 9; i++) {
        const cx = q() * TW, cy = 60 + q() * 300, k = 0.5 + q() * 0.9;
        x.globalAlpha = T.night ? 0.2 : 0.88; x.fillStyle = lg(x, 0, cy - 50 * k, 0, cy + 30 * k, T.night ? '#b48ad0' : '#ffffff', T.night ? '#2c2160' : '#d9f0fb');
        x.beginPath(); for (const [a, b, c] of [[-70, 8, 30], [-30, -10, 42], [20, -16, 46], [66, 4, 32]]) { x.moveTo(cx + a * k + c * k, cy + b * k); x.arc(cx + a * k, cy + b * k, c * k, 0, TAU); }
        x.roundRect(cx - 110 * k, cy + 6 * k, 220 * k, 30 * k, 15 * k); x.fill();
      }
      x.globalAlpha = 1;
    });
  });
  const far = cv(TW, H, 1, (x) => {
    wrap(x, TW, () => {
      const r = rnd(41 + n);
      if (n === 1) {                                  // 霧の中の巨木
        for (let i = 0; i < 13; i++) { const cx = (i + 0.2 + r() * 0.6) * TW / 13, w = 22 + r() * 34, d = r(); x.fillStyle = lg(x, cx - w, 0, cx + w, 0, T.peak[1], T.peak[0], T.peak[1]); x.globalAlpha = 0.45 + d * 0.5; poly(x, x.fillStyle, cx - w * 1.5, 620, cx - w * 0.7, 420, cx - w * 0.6, 0, cx + w * 0.6, 0, cx + w * 0.7, 420, cx + w * 1.5, 620); } x.globalAlpha = 1;
        for (let i = 0; i < 26; i++) { const R = 70 + r() * 70; ell(x, r() * TW, r() * 70 - 30, R * 1.4, R, i % 2 ? T.peak[0] : T.peak[1]); }
      } else {
        for (let i = 0; i < 9; i++) mountain(x, (i + r() * 0.5) * TW / 9, 560, 180 + r() * 190, 190 + r() * 90, T.peak, T.snow);
        if (n === 0) castle(x, 1290, 500, 0.8, '#e6ecf5', '#4a78c4', '#6c7fa6'); else { castle(x, 620, 500, 1.35, '#191438', '#0f0c26', '#ffb347'); castle(x, 1500, 520, 0.6, '#231c4a', '#17123a', '#ff8f5a'); }
      }
    });
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = lg(x, 0, 150, 0, 600, T.haze + '22', T.haze + 'dd'); x.fillRect(0, 0, TW, H); x.globalCompositeOperation = 'source-over';
    hills(x, TW, 520, 26, 2, T.hill[0] + (n === 0 ? 'aa' : 'ff'), 1);
  });
  const mid = cv(TW, H, 1.5, (x) => {
    hills(x, TW, 545, 24, 3, T.hill[1], 2);
    wrap(x, TW, () => {
      const r = rnd(77 + n * 5);
      for (let i = 0; i < 19; i++) {
        const cx = (i + 0.2 + r() * 0.6) * TW / 19, k = r(), b = 590;
        if (n === 0) { if (k < 0.45) tree(x, cx, b, 150 + r() * 90, ['#7cc65a', '#4c9a45'], r); else if (k < 0.8) pine(x, cx, b, 170 + r() * 110, ['#58a866', '#37804f']); else { for (let j = 0; j < 4; j++) ell(x, cx + j * 26 - 40, b - 14, 30, 24, j % 2 ? '#6bbb55' : '#4f9f47'); } }
        else if (n === 1) { if (k < 0.5) { const w = 20 + r() * 18; poly(x, lg(x, cx - w, 0, cx + w, 0, '#1a3a36', '#3d5f4e', '#142e2c'), cx - w * 1.7, b, cx - w * 0.7, 470, cx - w * 0.6, 0, cx + w * 0.6, 0, cx + w * 0.7, 470, cx + w * 1.7, b); } else if (k < 0.8) mushroom(x, cx, b, 0.8 + r() * 0.9, r() < 0.5 ? '#4ff0d0' : '#b58cff'); else pine(x, cx, b, 150 + r() * 80, ['#2f7a62', '#1c5548']); }
        else if (k < 0.35) deadTree(x, cx, b, 62, -Math.PI / 2, r, 15, '#15112e'); else if (k < 0.65) pillar(x, cx, b, 110 + r() * 120, ['#6b6f9a', '#3b3e66']); else if (k < 0.85) crystal(x, cx, b, 90 + r() * 70, r() < 0.6 ? '#a855f7' : '#38bdf8'); else { x.fillStyle = '#15112e'; for (let j = 0; j < 6; j++) { x.fillRect(cx + j * 18, b - 74, 5, 74); poly(x, '#15112e', cx + j * 18 - 4, b - 72, cx + j * 18 + 2.5, b - 90, cx + j * 18 + 9, b - 72); } x.fillRect(cx - 4, b - 56, 102, 5); }
      }
    });
    hills(x, TW, 578, 12, 5, T.hill[2], 0);
  });
  const GW = 960, GH = H - GROUND + 14;
  const ground = cv(GW, GH, 1.5, (x) => {
    x.fillStyle = lg(x, 0, 0, 0, GH, ...T.soil); x.fillRect(0, 0, GW, GH); const q = rnd(31);
    if (n === 2) {                                    // 石畳
      for (let row = 0; row < 4; row++) for (let i = -1; i < 9; i++) { const px = i * 120 + (row % 2 ? 60 : 0), py = 24 + row * 34; x.fillStyle = `rgba(${((i + 8) % 8 + row * 3) % 3 ? '255,255,255,.07' : '0,0,0,.13'})`; x.beginPath(); x.roundRect(px + 2, py + 2, 116, 30, 4); x.fill(); x.strokeStyle = 'rgba(10,10,30,.55)'; x.lineWidth = 3; x.stroke(); }
      x.fillStyle = lg(x, 0, 0, 0, 24, ...T.top); x.fillRect(0, 0, GW, 24); x.fillStyle = 'rgba(255,255,255,.45)'; x.fillRect(0, 0, GW, 4); x.fillStyle = 'rgba(10,10,30,.5)'; x.fillRect(0, 22, GW, 4); for (let i = 0; i < 8; i++) x.fillRect(i * 120, 4, 3, 20);
    } else {                                          // 土と草
      wrap(x, GW, () => { const p = rnd(17); for (let i = 0; i < 22; i++) { const px = p() * GW, py = 60 + p() * 80, w = 9 + p() * 16; ell(x, px, py + 3, w, w * 0.66, 'rgba(0,0,0,.25)'); ell(x, px, py, w, w * 0.66, n ? '#5d6660' : '#c09a70'); ell(x, px - w * 0.25, py - w * 0.2, w * 0.5, w * 0.22, 'rgba(255,255,255,.22)'); } });
      for (const [dy, f] of [[8, 'rgba(20,10,10,.3)'], [0, lg(x, 0, 0, 0, 50, ...T.top)]]) { x.beginPath(); x.moveTo(0, dy); const z = rnd(13); for (let i = 0; i < 48; i++) { x.lineTo(i * 20, 24 + dy); x.lineTo(i * 20 + 10, 34 + z() * 22 + dy); } x.lineTo(GW, 24 + dy); x.lineTo(GW, dy); x.closePath(); x.fillStyle = f; x.fill(); }
      x.fillStyle = 'rgba(255,255,220,.45)'; x.fillRect(0, 0, GW, 5);
      if (n === 1) wrap(x, GW, () => { for (let i = 0; i < 9; i++) { const px = q() * GW, py = 12 + q() * 12; glow(x, px, py, 18, '#7dffd8'); ell(x, px, py, 2.5, 2.5, '#d8fff2'); } });
      else wrap(x, GW, () => { const p = rnd(9); for (let i = 0; i < 14; i++) { const px = p() * GW, py = 10 + p() * 10; for (let j = 0; j < 5; j++) ell(x, px + Math.cos(j * 1.26) * 4, py + Math.sin(j * 1.26) * 4, 3, 3, ['#ffffff', '#ffe066', '#ff9ec4'][i % 3]); ell(x, px, py, 2.2, 2.2, '#f2a900'); } });
    }
  });
  return { sky, far, mid, ground };
}

/** 覚醒中に背後で回る魔法陣 (外輪・内輪) */
export function magicCircle() {
  const base = (S, paint) => cv(S, S, 2, (x) => { x.translate(S / 2, S / 2); x.strokeStyle = x.fillStyle = '#b9f1ff'; x.shadowColor = '#2f9dff'; x.shadowBlur = 18; paint(x); });
  const ring = (x, r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); };
  const r = rnd(77);
  const outer = base(380, (x) => {
    ring(x, 178, 3); ring(x, 170, 1.2); ring(x, 138, 2);
    for (let i = 0; i < 24; i++) {                    // 輪に並ぶ、たて棒+斜め線のルーン風の文字
      x.save(); x.rotate((i / 24) * TAU); x.translate(0, -154); x.lineWidth = 2; x.beginPath(); x.moveTo(0, -8); x.lineTo(0, 8);
      for (let k = 0; k < 2; k++) { const y = -8 + r() * 10, d = r() < 0.5 ? -1 : 1; x.moveTo(0, y); x.lineTo(6 * d, y + (r() < 0.5 ? -4 : 5)); if (r() < 0.5) x.lineTo(0, y + 8); }
      x.stroke(); x.restore();
    }
    for (let i = 0; i < 4; i++) { x.save(); x.rotate((i / 4) * TAU); poly(x, '#eafcff', 0, -190, 7, -176, 0, -162, -7, -176); x.restore(); }
  });
  const inner = base(256, (x) => {
    ring(x, 116, 2.5); ring(x, 60, 1.5); x.lineWidth = 2;
    for (const o of [0, Math.PI]) { x.beginPath(); for (let i = 0; i < 3; i++) x.lineTo(Math.sin(o + (i / 3) * TAU) * 116, -Math.cos(o + (i / 3) * TAU) * 116); x.closePath(); x.stroke(); }
    for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(Math.sin((i / 6) * TAU) * 116, -Math.cos((i / 6) * TAU) * 116, 7, 0, TAU); x.fill(); }
  });
  return { outer, inner };
}
