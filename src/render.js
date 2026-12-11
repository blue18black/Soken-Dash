import * as C from './config.js';
import { SPRITES } from './slots.js';
import { drawHero, art, makeStage, magicCircle, THEMES, rnd } from './art.js';
import { powered, stageOf } from './sim.js';

const { W, H, GROUND, PX } = C, TAU = Math.PI * 2;
const FONT = '"Cinzel","Kaisei Decol","Yu Mincho","Hiragino Mincho ProN",serif';   // 英数字=Cinzel / 日本語=Kaisei Decol
const GOLD = [[0, '#fff6cf'], [0.42, '#f0cd72'], [0.55, '#a8741f'], [1, '#ffe39a']];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const size = (im) => [im.naturalWidth || im.width, im.naturalHeight || im.height];

export class Renderer {
  constructor(canvas, assets) {
    this.cv = canvas; this.x = canvas.getContext('2d', { alpha: false }); this.A = assets;
    this.parts = []; this.pops = []; this.ghosts = [];
    this.sq = 0; this.sqV = 0; this.shake = 0; this.flash = 0; this.time = 0; this.big = 1;
    this.stages = []; this.cache = {}; this.hpShow = 100; this.stage = 0; this.prev = 0; this.fade = 0; this.banner = null;
    const r = rnd(3); this.motes = Array.from({ length: 26 }, () => ({ x: r() * W, y: r() * 560, s: 1.5 + r() * 3, v: 0.1 + r() * 0.5, p: r() * 6 }));
    this.resize(); addEventListener('resize', () => this.resize());
    // 他ステージの背景を先に用意しておき、切り替わりのカクつきを防ぐ
    assets.rest.then(() => [1, 2].forEach((n) => setTimeout(() => this.layers(n), 600 * n)));
  }
  reset() {
    this.parts = []; this.pops = []; this.ghosts = []; this.hpShow = 100; this.stage = this.prev = 0; this.fade = 0; this.big = 1;
    this.say(THEMES[0].name, 'STAGE 1');
  }
  resize() {
    const k = Math.min(innerWidth / W, innerHeight / H), d = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(W * k), h = Math.round(H * k);
    this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px';
    this.cv.width = Math.min(1920, Math.round(w * d)); this.cv.height = Math.round(this.cv.width * H / W);
    this.k = this.cv.width / W;
    if (this.waiting) this.still();
  }
  /** 読み込み中に見せる、背景だけの静止画 */
  still() {
    this.waiting = true; this.x.setTransform(this.k, 0, 0, this.k, 0, 0); this.x.imageSmoothingQuality = 'high';
    this.background(0, 0); this.ground(0, { dist: 0, pits: [] });
  }
  img(n) { return this.A.images[n] || (this.cache[n] ??= art[n]?.()); }
  // 4枚とも本番素材があるステージでは、仮背景を作らない
  layers(n) {
    const has = (k) => this.A.images[`bg${n + 1}_${k}`];
    if (has('sky') && has('ground') && (has('land') || (has('far') && has('mid')))) return {};
    return (this.stages[n] ??= makeStage(n));
  }
  say(big, small) { this.banner = { big, small, t: 0 }; }

  // ── sim のイベントを演出に変える ──
  event(e, s) {
    const py = s.p.y;
    const burst = (n, x, y, cols, sp = 260, sz = 6) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, v = sp * (0.3 + Math.random());
        this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 700, r: sz * (0.5 + Math.random()), c: cols[(Math.random() * cols.length) | 0], t: 0, d: 0.35 + Math.random() * 0.4 });
      }
    };
    const dust = (n) => {
      for (let i = 0; i < n; i++) this.parts.push({ x: PX + (Math.random() - 0.5) * 60, y: GROUND - 4, vx: -120 - Math.random() * 180, vy: -Math.random() * 110, g: 60, r: 6 + Math.random() * 9, c: '#e9e2d0', t: 0, d: 0.4, soft: 1 });
    };
    const pop = (txt, x, y, c, sz = 22) => this.pops.push({ txt, x, y, c, sz, t: 0 });
    switch (e.k) {
      case 'jump': this.sqV = 3.8; dust(7); break;
      case 'double': this.sqV = 3.4; burst(10, PX, py - 20, ['#fff', '#ffe28a'], 200, 4); break;
      case 'land': this.sqV = -5.5; dust(6); break;
      case 'slide': this.sqV = -2; dust(5); break;
      case 'jelly': burst(5, e.x, e.y, ['#ffe066', '#fff'], 150, 4); break;
      case 'big': burst(14, e.x, e.y, ['#6ea6ff', '#fff', '#bfe0ff'], 240, 5); pop(`+${e.pt}`, e.x, e.y - 24, '#2f6bff', 30); break;
      case 'potion': burst(18, e.x, e.y, ['#7dffb2', '#fff'], 260); pop('かいふく!', e.x, e.y - 30, '#31c46c', 30); break;
      case 'magnet': burst(16, e.x, e.y, ['#ff6b6b', '#fff'], 260); pop('マグネット!', e.x, e.y - 30, '#e8384f', 30); break;
      case 'star': burst(22, e.x, e.y, ['#ffe45c', '#fff'], 320); pop('巨大化!!', e.x, e.y - 30, '#ff9800', 36); this.shake = 10; break;
      case 'hit': this.shake = 18; this.flash = 0.5; this.sqV = -7; burst(14, PX + 20, py - 70, ['#6fd3ff', '#ff5a5a', '#fff'], 340); break;
      case 'smash': this.shake = 9; burst(16, e.x, e.y, ['#8d96b3', '#fff', '#6fd3ff'], 460, 7); pop('+100', e.x, e.y - 60, '#ff9800', 30); break;
      case 'fever': this.say('覚醒!!', 'コイン2倍'); this.shake = 8; break;
      case 'over': this.shake = 6; break;
      case 'fall': this.shake = 16; this.flash = 0.4; break;
      case 'clear': this.say('魔王城 踏破!', 'GAME CLEAR'); this.banner.hold = 1.6; break;
    }
  }

  // ── 背景 ──
  tile(img, scroll, y, h, w) {
    const x = this.x;
    for (let o = -(((scroll % w) + w) % w); o < W; o += w) x.drawImage(img, o, y, w + 0.6, h); // 0.6px 重ねて継ぎ目の線を防ぐ
  }
  background(n, dist) {
    const par = { sky: 0.04, far: 0.16, mid: 0.42, land: 0.36 };
    for (const k of this.A.images[`bg${n + 1}_land`] ? ['sky', 'land'] : ['sky', 'far', 'mid']) {
      const im = this.A.images[`bg${n + 1}_${k}`] || this.layers(n)[k], [iw, ih] = size(im);
      this.tile(im, dist * par[k], 0, H, iw * (H / ih));
    }
  }
  ground(n, s) {
    const x = this.x, im = this.A.images[`bg${n + 1}_ground`] || this.layers(n).ground, [iw, ih] = size(im);
    const y = GROUND - 14, h = H - y;
    const ps = [...s.pits].sort((p, q) => p.x0 - q.x0).map((p) => [p.x0 - s.dist, p.x1 - s.dist]);
    x.save(); x.beginPath();
    let a = -30;
    for (const [p0, p1] of ps) { if (p0 > a) x.roundRect(a, y, p0 - a, h + 20, [a < -20 ? 0 : 12, 12, 0, 0]); a = p1; }
    if (a < W + 10) x.roundRect(a, y, W + 40 - a, h + 20, [a < -20 ? 0 : 12, 0, 0, 0]);
    x.clip(); this.tile(im, s.dist, y, h, iw * (h / ih)); x.restore();
    for (const [p0, p1] of ps) {
      this.pit(n, p0, p1);
      if (s.bridge) this.lightBridge(p0, p1);      // 無敵中は光の橋がかかる
    }
  }

  /** 穴: 奥の壁 → 奥のふちの草 → 左右の崖 (崖の位置は manifest の at = [穴のふちからのx, y, 幅, 高さ]) */
  pit(n, p0, p1) {
    const x = this.x, I = this.A.images, wall = I[`pit${n + 1}_wall`], L = I[`pit${n + 1}_l`], Rt = I[`pit${n + 1}_r`], lip = I[`pit${n + 1}_lip`], y = GROUND - 7;
    if (p1 < -300 || p0 > W + 300) return;
    if (!wall || !L || !Rt) {                            // 画像が無いとき
      const g = x.createLinearGradient(0, y, 0, H); g.addColorStop(0, '#2a2028'); g.addColorStop(0.5, '#0e0812'); g.addColorStop(1, '#07040c');
      x.fillStyle = g; x.fillRect(p0, y, p1 - p0, H); return;
    }
    x.save(); x.beginPath(); x.rect(p0 - 18, 0, p1 - p0 + 36, H); x.clip();   // 崖の下がえぐれている分だけ広めに塗る
    for (let o = p0 - 18; o < p1 + 18; o += 320) x.drawImage(wall, o, y, 320.6, 156);
    if (lip) for (let o = p0; o < p1; o += 320) x.drawImage(lip, o, y - 20, 320, 40);
    x.restore();
    for (const [im, p] of [[L, p0], [Rt, p1]]) x.drawImage(im, p + im.at[0], im.at[1], im.at[2], im.at[3]);
  }
  lightBridge(p0, p1) {
    const x = this.x, y = GROUND - 6, a = p0 - 14, w = p1 - p0 + 28;
    x.save(); x.globalCompositeOperation = 'screen';
    const g = x.createLinearGradient(0, y, 0, y + 64); g.addColorStop(0, 'rgba(150,232,255,.95)'); g.addColorStop(0.2, 'rgba(60,150,255,.6)'); g.addColorStop(1, 'rgba(30,70,255,0)');
    x.fillStyle = g; x.fillRect(a, y, w, 64);
    x.strokeStyle = x.fillStyle = '#c9f4ff'; x.lineWidth = 2;
    for (let i = 0; i * 40 + 20 < w; i++) {          // 橋に刻まれた紋様
      const cx = a + i * 40 + 20, cy = y + 17, q = 0.5 + 0.5 * Math.sin(this.time * 7 - i * 0.9);
      x.globalAlpha = 0.35 + 0.65 * q; x.beginPath(); x.moveTo(cx, cy - 8); x.lineTo(cx + 9, cy); x.lineTo(cx, cy + 8); x.lineTo(cx - 9, cy); x.closePath(); x.stroke();
      x.fillRect(cx - 1.5, cy - 1.5, 3, 3); x.fillRect(cx + 15, cy - 1, 10, 2);
    }
    x.globalAlpha = 1; x.shadowColor = '#4fc3ff'; x.shadowBlur = 16; x.fillStyle = '#eefcff'; x.fillRect(a, y - 2, w, 4);
    x.restore();
  }
  /** 決めポーズ: 掲げた剣先が金色に輝く */
  victory(t, dt) {
    const x = this.x, a = Math.max(0, Math.min(1, (t - 0.4) * 3)); if (a <= 0) return;
    const cx = PX - 49, cy = GROUND - 246, R = Math.random;
    x.save(); x.globalCompositeOperation = 'screen'; x.translate(cx, cy);
    const g = x.createRadialGradient(0, 0, 4, 0, 0, 260); g.addColorStop(0, `rgba(255,248,205,${a})`); g.addColorStop(0.12, `rgba(255,214,110,${0.7 * a})`); g.addColorStop(1, 'rgba(255,170,40,0)');
    x.fillStyle = g; x.fillRect(-260, -260, 520, 520);
    const ray = x.createRadialGradient(0, 0, 0, 0, 0, 320); ray.addColorStop(0, `rgba(255,232,160,${0.3 * a})`); ray.addColorStop(1, 'rgba(255,190,80,0)'); x.fillStyle = ray;
    for (let i = 0; i < 12; i++) { const r = (i / 12) * TAU + t * 0.35, L = (i % 2 ? 230 : 320) * a; for (const w of [0.1, 0.06, 0.03]) { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(r - w) * L, Math.sin(r - w) * L); x.lineTo(Math.cos(r + w) * L, Math.sin(r + w) * L); x.fill(); } }
    x.restore();
    if (R() < dt * 50) this.parts.push({ x: cx + (R() - 0.5) * 260, y: cy - 40 - R() * 120, vx: (R() - 0.5) * 60, vy: 20 + R() * 60, g: 60, r: 2 + R() * 4, c: ['#fff3c4', '#ffd86b', '#9be8ff'][(R() * 3) | 0], t: 0, d: 1.2 });
  }
  flare(t) {                                         // 剣先の輝き (キャラの手前)
    const x = this.x, a = Math.max(0, Math.min(1, (t - 0.4) * 3)) * (0.85 + 0.15 * Math.sin(t * 9)); if (a <= 0) return;
    x.save(); x.globalCompositeOperation = 'screen'; x.translate(PX - 49, GROUND - 246);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 54); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.3, `rgba(255,236,170,${0.85 * a})`); g.addColorStop(1, 'rgba(255,190,80,0)'); x.fillStyle = g; x.fillRect(-54, -54, 108, 108);
    x.fillStyle = `rgba(255,252,230,${a})`; for (const [w, h] of [[90, 3], [3, 70]]) { x.beginPath(); x.moveTo(-w, 0); x.lineTo(0, -h); x.lineTo(w, 0); x.lineTo(0, h); x.fill(); }
    x.restore();
  }
  /** 走者のまわりに毎フレーム出る粒: スライディングの土けむり / 無敵の蒼い火の粉 */
  trails(s, dt, st) {
    const n = (k) => { const r = dt * k; return (r | 0) + (Math.random() < r % 1 ? 1 : 0); }, R = Math.random;
    if (st === 'slide') {
      for (let i = n(38); i > 0; i--) this.parts.push({ x: PX - 30 + R() * 50, y: GROUND + 2, vx: -380 - R() * 280, vy: -10 - R() * 90, g: 60, r: 3 + R() * 6, c: ['#e2d6bd', '#b9b39a', '#a9a2b8'][this.stage], t: 0, d: 0.35 + R() * 0.25, soft: 1 });
      for (let i = n(40); i > 0; i--) this.parts.push({ x: PX - 150 - R() * 20, y: GROUND - 4, vx: -200 - R() * 260, vy: -60 - R() * 220, g: 900, r: 1.5 + R() * 2.5, c: R() < 0.5 ? '#bff6ff' : '#4fd0ff', t: 0, d: 0.3 });   // 剣先の火花
    }
    if (powered(s)) for (let i = n(45); i > 0; i--) this.parts.push({ x: PX + (R() - 0.5) * 90 * this.big, y: s.p.y - R() * 150 * this.big, vx: -160 - R() * 200, vy: -60 - R() * 120, g: -160, r: 2 + R() * 4, c: ['#eafcff', '#7fe0ff', '#3f9bff'][(R() * 3) | 0], t: 0, d: 0.5 });
  }

  // ── キャラ: 専用スプライト → run を変形 → 仮キャラ の順に使う ──
  character(st, t) {
    const x = this.x, S = this.A.sprites, cfg = SPRITES[st];
    const u = cfg.loop ? (t / cfg.dur) % 1 : Math.min(1, t / cfg.dur);
    let sp = S[st], f;
    if (sp) f = cfg.loop ? (t * sp.fps) % sp.frames : Math.min(sp.frames - 1, t * sp.fps);
    else if (S.run) {
      sp = S.run;
      if (st === 'slide') x.scale(1.2, 0.55);
      if (st === 'double') { x.translate(0, -70); x.rotate(u * TAU); x.translate(0, 70); }
      if (st === 'hit') x.rotate(-0.25 * (1 - u));
      if (st === 'faint') x.rotate(-1.4 * Math.min(1, u * 1.5));
      f = st === 'slide' ? (t * sp.fps) % sp.frames : st === 'jump' || st === 'double' ? sp.frames * 0.25 : 0;
    } else return drawHero(x, st, u);
    f |= 0;
    const k = 1 / sp.unit;
    x.drawImage(sp.img, (f % sp.cols) * sp.fw, ((f / sp.cols) | 0) * sp.fh, sp.fw, sp.fh, -sp.ax * k, -sp.ay * k, sp.fw * k, sp.fh * k);
  }
  shadow(cx, y, w) {
    const x = this.x, k = Math.max(0.25, 1 - Math.max(0, GROUND - y) / 420);
    x.fillStyle = `rgba(60,20,20,${0.26 * k})`; x.beginPath(); x.ellipse(cx, GROUND + 3, w * k, 9 * k, 0, 0, TAU); x.fill();
  }

  draw(s, dt, mode) {
    const x = this.x; this.time += dt; this.waiting = false;
    this.sqV += (-this.sq * 320 - this.sqV * 15) * dt; this.sq = Math.max(-0.3, Math.min(0.3, this.sq + this.sqV * dt));
    this.shake = Math.max(0, this.shake - dt * 42); this.flash = Math.max(0, this.flash - dt * 2);
    const st = stageOf(s);
    if (st !== this.stage) { this.prev = this.stage; this.stage = st; this.fade = 1; this.say(THEMES[st].name, `STAGE ${st + 1}`); }
    this.fade = Math.max(0, this.fade - dt / 1.4);

    x.setTransform(this.k, 0, 0, this.k, 0, 0);
    x.imageSmoothingQuality = 'high';
    const sh = calm ? 0 : this.shake;
    x.save(); x.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    this.background(this.stage, s.dist);
    if (this.fade > 0) { x.globalAlpha = this.fade; this.background(this.prev, s.dist); x.globalAlpha = 1; }
    for (const m of this.motes) {              // 漂う光の粒
      const mx = (((m.x - s.dist * m.v * 0.5) % W) + W) % W;
      x.globalAlpha = 0.35 + 0.35 * Math.sin(this.time * 2 + m.p); x.fillStyle = '#fff';
      x.beginPath(); x.arc(mx, m.y + Math.sin(this.time + m.p) * 14, m.s, 0, TAU); x.fill();
    }
    x.globalAlpha = 1;
    if (s.feverT > 0) this.feverBack(s);
    this.ground(this.stage, s);
    if (this.fade > 0) { x.globalAlpha = this.fade; this.ground(this.prev, s); x.globalAlpha = 1; }
    for (const e of s.ents) this.entity(e, s);

    // プレイヤー
    const p = s.p, pst = p.st;
    // 走りのコマは「進んだ距離」で進める。速さが変わっても着地しても途切れない
    const moved = Math.max(0, Math.min(90, s.dist - (this.lastDist ?? s.dist))); this.lastDist = s.dist;
    if (moved > 0.01) this.runT = (this.runT ?? 0) + (moved / C.SPEED0) * 0.6 + dt * 0.4;
    const ct = pst === 'run' ? this.runT ?? 0 : p.stT;
    if (moved > 0) this.trails(s, dt, pst);
    this.big += ((s.giantT > 0 ? 1.9 : 1) - this.big) * Math.min(1, dt * 10);
    if (pst === 'win') this.victory(p.stT, dt);
    this.shadow(PX, p.y, 56 * this.big);
    if (powered(s)) {
      this.ghosts.unshift({ y: p.y, d: s.dist }); this.ghosts.length = Math.min(this.ghosts.length, 16);
      for (const i of [15, 10, 5]) {
        const g = this.ghosts[i]; if (!g) continue;
        x.save(); x.globalAlpha = 0.28 - i * 0.012; x.translate(PX - (s.dist - g.d) * 0.55, g.y); x.scale(this.big, this.big); this.character(pst, ct); x.restore();
      }
    } else this.ghosts.length = 0;
    x.save();
    if (p.inv > 0 && !powered(s) && !s.over && Math.sin(this.time * 38) > 0.3) x.globalAlpha = 0.35;
    x.translate(PX, p.y); x.scale(this.big * (1 - this.sq * 0.8), this.big * (1 + this.sq));
    this.character(pst, ct); x.restore();
    if (pst === 'win') this.flare(p.stT);
    if (s.magnetT > 0) { x.strokeStyle = `rgba(255,110,130,${0.4 + 0.3 * Math.sin(this.time * 12)})`; x.lineWidth = 3; x.beginPath(); x.arc(PX, p.y - 70, 96 + ((this.time * 160) % 60), 0, TAU); x.stroke(); }
    this.particles(dt);
    x.restore();

    // 周辺減光・被弾フラッシュ
    if (!this.vig) { const g = x.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 800); g.addColorStop(0, 'rgba(8,8,40,0)'); g.addColorStop(1, 'rgba(8,8,40,.38)'); this.vig = g; }
    x.fillStyle = this.vig; x.fillRect(0, 0, W, H);
    if (this.flash > 0 && !calm) { x.fillStyle = `rgba(255,60,60,${this.flash * 0.5})`; x.fillRect(0, 0, W, H); }
    if (mode !== 'title') this.hud(s, dt);
  }
  feverBack(s) {
    const x = this.x, a = Math.min(1, s.feverT, (C.FEVER_TIME - s.feverT) * 3 + 0.2), cy = Math.min(GROUND - 70, s.p.y - 80);
    x.fillStyle = `rgba(5,10,52,${0.5 * a})`; x.fillRect(0, 0, W, H);          // 世界が夜のように沈み、蒼い光が際立つ
    x.save(); x.globalCompositeOperation = 'screen'; x.translate(PX, cy);
    const ray = x.createRadialGradient(0, 0, 60, 0, 0, 1100); ray.addColorStop(0, `rgba(140,220,255,${0.13 * a})`); ray.addColorStop(0.4, `rgba(60,130,255,${0.06 * a})`); ray.addColorStop(1, 'rgba(40,80,255,0)');
    x.fillStyle = ray;
    for (let i = 0; i < 11; i++) {
      const r = (i / 11) * TAU + this.time * 0.16, w0 = 0.1 + 0.07 * Math.sin(i * 2.4 + this.time * 1.3);
      for (const q of [1.5, 1.15, 0.85, 0.6, 0.35]) { const w = w0 * q; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(r - w) * 1200, Math.sin(r - w) * 1200); x.lineTo(Math.cos(r + w) * 1200, Math.sin(r + w) * 1200); x.fill(); }   // 重ねて縁をやわらかく
    }
    const au = x.createRadialGradient(0, 0, 10, 0, 0, 210); au.addColorStop(0, `rgba(150,230,255,${0.55 * a})`); au.addColorStop(1, 'rgba(40,120,255,0)'); x.fillStyle = au; x.fillRect(-210, -210, 420, 420);
    const mc = (this.circle ??= magicCircle()), z = 1 + Math.sin(this.time * 3) * 0.03;
    x.globalAlpha = 0.9 * a; x.save(); x.rotate(this.time * 0.5); x.scale(z, z); x.drawImage(mc.outer, -190, -190, 380, 380); x.restore();
    x.rotate(-this.time * 0.9); x.drawImage(mc.inner, -128, -128, 256, 256); x.restore();
    if (calm) return;
    for (let i = 0; i < 14; i++) {                    // 後ろへ流れる光の筋
      const len = 160 + (i * 53) % 200, lx = W + 100 - ((this.time * (1500 + (i % 4) * 320) + i * 317) % (W + 700)), ly = 20 + (i * 97) % 540;
      const g = x.createLinearGradient(lx, 0, lx + len, 0); g.addColorStop(0, `rgba(190,240,255,${0.6 * a})`); g.addColorStop(1, 'rgba(90,170,255,0)'); x.fillStyle = g; x.fillRect(lx, ly, len, 1.5 + (i % 3));
    }
  }
  entity(e, s) {
    const x = this.x, ex = e.x - s.dist; if (ex < -200 || ex > W + 200) return;
    const ob = C.OBST[e.k];
    if (ob) {
      const im = this.img('obs_' + e.k), [iw, ih] = size(im), h = ob.drawH, w = h * (iw / ih);
      const bottom = e.k === 'hang' ? GROUND - ob.gap + 8 : GROUND + 4;
      x.save();
      if (e.smash) { x.translate(ex + e.dx, bottom - h / 2 + e.y); x.rotate(e.rot); x.drawImage(im, -w / 2, -h / 2, w, h); }
      else {
        if (e.k !== 'hang') this.shadow(ex, GROUND, w * 0.5);
        else { x.translate(ex, 0); x.rotate(Math.sin(this.time * 2.2 + e.x * 0.01) * 0.012); x.translate(-ex, 0); }
        x.drawImage(im, ex - w / 2, bottom - h, w, h);
      }
      x.restore(); return;
    }
    const coin = e.k === 'jelly' || e.k === 'big', im = this.img({ jelly: 'coin', big: 'gem' }[e.k] || e.k), [iw, ih] = size(im);
    const h = e.k === 'jelly' ? 44 : e.k === 'big' ? 60 : 78, w = h * (iw / ih), y = e.y + Math.sin(this.time * 4 + e.x * 0.012) * 5;
    const pul = 1 + Math.sin(this.time * 6 + e.x * 0.012) * 0.05;
    if (!coin) { const g = x.createRadialGradient(ex, y, 8, ex, y, 70); g.addColorStop(0, 'rgba(255,255,220,.95)'); g.addColorStop(1, 'rgba(255,255,220,0)'); x.fillStyle = g; x.fillRect(ex - 70, y - 70, 140, 140); }
    x.drawImage(im, ex - (w * pul) / 2, y - (h * pul) / 2, w * pul, h * pul);
  }
  particles(dt) {
    const x = this.x;
    for (const p of this.parts) {
      p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const k = 1 - p.t / p.d; if (k <= 0) continue;
      x.globalAlpha = p.soft ? k * 0.7 : k; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r * (p.soft ? 1.5 - k * 0.5 : k), 0, TAU); x.fill();
    }
    this.parts = this.parts.filter((p) => p.t < p.d).slice(-260);
    for (const p of this.pops) {
      p.t += dt; x.globalAlpha = Math.max(0, 1 - p.t / 0.75);
      this.text(p.txt, p.x, p.y - p.t * 70, p.sz * (0.6 + 0.4 * Math.min(1, p.t * 9)), p.c, p.sz > 18 ? '#fff' : '#141a38', 'center', 6);
    }
    this.pops = this.pops.filter((p) => p.t < 0.75); x.globalAlpha = 1;
  }
  text(t, px, py, sz, fill = '#fff', stroke = '#141a38', align = 'left', lw = 6) {
    const x = this.x;
    x.font = `800 ${sz}px ${FONT}`; x.textAlign = align; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.lineWidth = lw; x.strokeStyle = stroke; x.strokeText(t, px, py); x.fillStyle = fill === 'gold' ? this.gold(py - sz * 0.46, py + sz * 0.42) : fill; x.fillText(t, px, py);
  }
  gold(y0, y1) { const g = this.x.createLinearGradient(0, y0, 0, y1); for (const [p, c] of GOLD) g.addColorStop(p, c); return g; }
  gemMark(cx, cy, r, c) {
    const x = this.x, d = (q) => { x.beginPath(); x.moveTo(cx, cy - q); x.lineTo(cx + q * 0.8, cy); x.lineTo(cx, cy + q); x.lineTo(cx - q * 0.8, cy); x.closePath(); x.fill(); };
    x.fillStyle = '#0a0c1c'; d(r + 3.5); x.fillStyle = this.gold(cy - r, cy + r); d(r + 1.5); x.fillStyle = c; d(r - 2);
    x.fillStyle = 'rgba(255,255,255,.65)'; x.beginPath(); x.moveTo(cx, cy - r + 3); x.lineTo(cx + r * 0.3, cy - 1); x.lineTo(cx - r * 0.35, cy); x.fill();
  }
  /** 金縁のゲージ。c = [明, 中, 暗] */
  bar(bx, by, w, h, k, c, gem) {
    const x = this.x, m = by + h / 2, path = (g) => {
      x.beginPath(); x.moveTo(bx - h / 2 - g * 1.3, m); x.lineTo(bx - g * 0.4, by - g); x.lineTo(bx + w + g * 0.4, by - g); x.lineTo(bx + w + h / 2 + g * 1.3, m); x.lineTo(bx + w + g * 0.4, by + h + g); x.lineTo(bx - g * 0.4, by + h + g); x.closePath();
    };
    path(6); x.fillStyle = '#0a0c1c'; x.fill(); path(4); x.fillStyle = this.gold(by - 4, by + h + 4); x.fill(); path(1.2); x.fillStyle = '#0a0c1c'; x.fill();
    x.save(); path(0); x.clip();
    const bg = x.createLinearGradient(0, by, 0, by + h); bg.addColorStop(0, '#0f1430'); bg.addColorStop(1, '#2b3360'); x.fillStyle = bg; x.fillRect(bx - h, by, w + h * 2, h);
    if (k > 0.004) {
      const x0 = bx - h / 2, L = (w + h) * Math.min(1, k), g = x.createLinearGradient(0, by, 0, by + h); g.addColorStop(0, c[0]); g.addColorStop(0.45, c[1]); g.addColorStop(1, c[2]);
      x.fillStyle = g; x.fillRect(x0, by, L, h); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(x0, by + h * 0.14, L, h * 0.2);
      const sx = x0 + ((this.time * 190) % (w + 300)) - 60, sh = x.createLinearGradient(sx, 0, sx + 70, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,.35)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = sh; x.fillRect(Math.max(x0, sx), by, Math.max(0, Math.min(70, x0 + L - sx)), h); x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(x0 + L - 2.5, by, 2.5, h);
    }
    if (h > 20) { x.fillStyle = 'rgba(6,8,24,.45)'; for (let i = 1; i < 4; i++) x.fillRect(bx + (w * i) / 4, by, 2, h); }
    x.restore();
    this.gemMark(bx + w + h / 2 + 4, m, h * 0.42 + 4, gem);
  }
  face(warn) {
    const x = this.x, sp = this.A.sprites.idle || this.A.sprites.run, cx = 54, cy = 56, r = 39;
    const disc = (q, f) => { x.beginPath(); x.arc(cx, cy, q, 0, TAU); x.fillStyle = f; x.fill(); };
    disc(r + 8, '#0a0c1c'); disc(r + 6, this.gold(cy - r, cy + r)); disc(r + 1.5, '#0a0c1c');
    const g = x.createRadialGradient(cx, cy - 12, 4, cx, cy, r); g.addColorStop(0, warn ? '#ffb0a0' : '#bfe4ff'); g.addColorStop(1, warn ? '#a3202e' : '#2a55b8');
    x.save(); disc(r - 0.5, g); x.clip();
    if (!sp) { x.translate(cx, cy + 34); x.scale(0.46, 0.46); drawHero(x, 'idle', 0); }
    else { const q = sp.fh * 0.4; x.drawImage(sp.img, sp.ax - q / 2, 0, q, q, cx - 39, cy - 34, 78, 78); }   // 登録キャラの上半身
    x.restore();
    for (const [dx, dy] of [[0, -1], [-1, 0], [0, 1]]) this.gemMark(cx + dx * (r + 4), cy + dy * (r + 4), 7, '#46c8ff');
  }
  /** 上部中央: ゴールまでの道のり */
  route(s) {
    const x = this.x, x0 = 660, L = 360, y = 44, k = Math.min(1, s.t / C.GOAL_TIME);
    x.fillStyle = '#0a0c1c'; x.fillRect(x0 - 4, y - 5, L + 8, 10); x.fillStyle = this.gold(y - 4, y + 4); x.fillRect(x0 - 2, y - 3, L + 4, 6);
    x.fillStyle = '#141a3a'; x.fillRect(x0, y - 1.5, L, 3); x.fillStyle = '#7fe0ff'; x.fillRect(x0, y - 1.5, L * k, 3);
    for (let i = 0; i <= 3; i++) this.gemMark(x0 + (L * i) / 3, y, i === 3 ? 12 : 8, i === 3 ? '#ff5a6e' : k * 3 >= i ? '#46c8ff' : '#39406b');
    const cx = x0 + L * k;                            // 現在地の剣じるし
    x.fillStyle = '#0a0c1c'; x.beginPath(); x.moveTo(cx, y - 8); x.lineTo(cx - 9, y - 24); x.lineTo(cx + 9, y - 24); x.closePath(); x.fill();
    x.fillStyle = '#fff3c4'; x.beginPath(); x.moveTo(cx, y - 11); x.lineTo(cx - 5.5, y - 21.5); x.lineTo(cx + 5.5, y - 21.5); x.closePath(); x.fill();
  }
  hud(s, dt) {
    const x = this.x; this.hpShow += (s.hp - this.hpShow) * Math.min(1, dt * 7);
    const k = this.hpShow / C.HP_MAX, warn = k < 0.25, blink = warn && Math.sin(this.time * 10) > 0, on = s.feverT > 0;
    // 高く跳んでいる間はバーを薄くして、キャラを隠さない
    this.hudA = (this.hudA ?? 1) + ((s.p.y < 330 ? 0.3 : 1) - (this.hudA ?? 1)) * Math.min(1, dt * 12); x.globalAlpha = this.hudA;
    this.bar(118, 30, 430, 26, k, blink ? ['#fff', '#ffd0c8', '#ff8a7a'] : warn ? ['#ff9b8a', '#e02f3f', '#7d0f24'] : ['#b6ffc9', '#2fca76', '#0c6b46'], warn ? '#ff4a5a' : '#3fe08f');
    const pu = 0.5 + 0.5 * Math.sin(this.time * 9);
    if (on) { x.shadowColor = '#4fc8ff'; x.shadowBlur = 14 + pu * 14; }
    this.bar(118, 76, 270, 14, on ? s.feverT / C.FEVER_TIME : s.fever / C.FEVER_MAX, on ? ['#ffffff', '#a6f0ff', '#3f8bff'] : ['#d5f6ff', '#3aa8ff', '#1a3fb8'], '#46c8ff');
    x.shadowBlur = 0; this.face(warn);
    this.text('覚醒', 424, 84, 20, on ? '#c9f4ff' : 'gold', '#0a0c1c', 'left', 5);
    x.globalAlpha = 1;
    this.text(Math.floor(s.score).toLocaleString(), W - 34, 46, 42, 'gold', '#0a0c1c', 'right', 8);
    const jt = String(s.jelly); this.text(jt, W - 36, 92, 24, '#fff3cf', '#0a0c1c', 'right');
    x.drawImage(this.img('coin'), W - 36 - x.measureText(jt).width - 42, 74, 34, 34);
    if (!s.endless) this.route(s);
    let ix = 96;
    for (const [key, max, im] of [['giantT', C.GIANT_TIME, 'star'], ['magnetT', C.MAGNET_TIME, 'magnet']]) {
      if (s[key] <= 0) continue;
      x.fillStyle = '#0a0c1c'; x.beginPath(); x.arc(ix + 26, 142, 30, 0, TAU); x.fill(); x.fillStyle = '#1b2450'; x.beginPath(); x.arc(ix + 26, 142, 24, 0, TAU); x.fill();
      x.lineWidth = 5; x.strokeStyle = this.gold(116, 168); x.beginPath(); x.arc(ix + 26, 142, 26, -Math.PI / 2, -Math.PI / 2 + (TAU * s[key]) / max); x.stroke();
      const [iw, ih] = size(this.img(im)), q = 36 / Math.max(iw, ih); x.drawImage(this.img(im), ix + 26 - (iw * q) / 2, 142 - (ih * q) / 2, iw * q, ih * q); ix += 72;
    }
    const b = this.banner;
    const bt = 2.2 + (b?.hold ?? 0);
    if (b && (b.t += dt) < bt) {
      const dx = (1 - Math.min(1, b.t * 4)) * 120, cx = W / 2, a = Math.max(0, Math.min(1, b.t * 4, (bt - b.t) * 3));
      x.globalAlpha = a;
      const g = x.createLinearGradient(cx - 480, 0, cx + 480, 0); g.addColorStop(0, 'rgba(6,8,30,0)'); g.addColorStop(0.3, 'rgba(6,8,30,.72)'); g.addColorStop(0.7, 'rgba(6,8,30,.72)'); g.addColorStop(1, 'rgba(6,8,30,0)');
      x.fillStyle = g; x.fillRect(cx - 480, 164, 960, 136);
      const l = x.createLinearGradient(cx - 420, 0, cx + 420, 0); l.addColorStop(0, 'rgba(240,205,114,0)'); l.addColorStop(0.5, '#ffe9a8'); l.addColorStop(1, 'rgba(240,205,114,0)');
      x.fillStyle = l; x.fillRect(cx - 420, 165, 840, 2); x.fillRect(cx - 420, 297, 840, 2); this.gemMark(cx, 166, 10, '#46c8ff'); this.gemMark(cx, 298, 10, '#46c8ff');
      this.text(b.small, cx + dx, 198, 22, '#cfe9ff', '#0a0c1c', 'center', 5); this.text(b.big, cx - dx, 250, 56, 'gold', '#0a0c1c', 'center', 9);
      x.globalAlpha = 1;
    } else this.banner = null;
  }
}
