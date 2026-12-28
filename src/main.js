import { createSim, step, bot } from './sim.js';
import { loadAssets } from './assets.js';
import { createLoader } from './loader.js';
import { Renderer } from './render.js';
import { magicCircle } from './art.js';
import * as audio from './audio.js';
import { autoFullscreen, allowInstall } from './app.js';

const $ = (id) => document.getElementById(id);
const loader = createLoader();
const assets = await loadAssets((k) => loader.set(k * 0.95));
// 文字の書体が届くまで待つ (届かなくても 3 秒で進む)
const font = (f, s) => document.fonts.load(`700 20px "${f}"`, s);
await Promise.race([Promise.all([font('Cinzel', '0'), font('Kaisei Decol', '冒険をはじめる')]), new Promise((ok) => setTimeout(ok, 3000))]).catch(() => {});
loader.set(1); await loader.finished;

const R = new Renderer($('game'), assets);
if (assets.images.logo) { const im = assets.images.logo; im.alt = '蒼剣ダッシュ'; im.className = 'logoimg'; const { outer, inner } = magicCircle(); outer.className = 'mc'; inner.className = 'mc in'; const fx = ['flash', 'arc', 'arc two', 'star'].map((c) => Object.assign(document.createElement('i'), { className: 'fx ' + c })); $('logo').replaceChildren(outer, inner, im, ...fx); $('logo').className = 'img'; }
let mode = 'title', s = createSim(7, true), mem = {}, jump = false, last = performance.now();
const held = { slide: false };
let best = 0;
try { best = +(localStorage.getItem('soken-best') || 0); } catch { /* 保存不可の環境 */ }

const ui = () => {
  $('title').hidden = mode !== 'title'; $('pause').hidden = mode !== 'pause'; $('over').hidden = mode !== 'over';
  $('btnPause').hidden = mode !== 'play'; $('best').textContent = best.toLocaleString();
};
const bgm = () => audio.playBgm(() => (s.feverT > 0 ? 1.25 : 1) * (1 + Math.min(0.2, s.t / 600)));
function start() {
  audio.initAudio(); bgm();
  s = createSim(); mem = {}; mode = 'play'; jump = false; held.slide = false; R.reset(); ui();
  document.activeElement?.blur();
}
function title() { mode = 'title'; s = createSim(7, true); mem = {}; R.reset(); audio.stopBgm(); ui(); }
function pause(on) {
  if (on && mode === 'play') { mode = 'pause'; audio.stopBgm(); const b = R.banner; R.banner = null; R.draw(s, 0, mode); R.banner = b; }   // ステージ名が操作方法と重ならないよう消して描く
  else if (!on && mode === 'pause') { mode = 'play'; last = performance.now(); bgm(); document.activeElement?.blur(); }
  ui();
}
function showOver() {
  mode = 'over'; $('over').classList.toggle('clear', s.clear); $('rTitle').textContent = s.clear ? '魔王城 踏破!' : '冒険の記録';
  $('rBonus').hidden = !s.clear; $('rBonus').textContent = `クリアボーナス +${s.bonus.toLocaleString()}`;
  const sc = Math.floor(s.score), rec = sc > best;
  if (rec) { best = sc; try { localStorage.setItem('soken-best', best); } catch { /* 保存不可の環境 */ } }
  $('rScore').textContent = sc.toLocaleString(); $('rDist').textContent = Math.floor(s.dist / 50).toLocaleString() + ' m';
  $('rJelly').textContent = s.jelly; $('rNew').hidden = !rec; ui(); $('btnRetry').focus();
}
const mute = () => $('btnMute').classList.toggle('off', audio.toggleMute());

// ── 入力 ──
const JUMP = ['Space', 'ArrowUp', 'KeyW', 'KeyX'], SLIDE = ['ArrowDown', 'KeyS', 'KeyZ'];
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' || e.code === 'KeyP') return pause(mode === 'play');
  if (e.code === 'KeyM') return mute();
  if (mode === 'title' && !e.repeat && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); return start(); }
  if (mode !== 'play') return;
  if (JUMP.includes(e.code)) { e.preventDefault(); if (!e.repeat) jump = true; }
  if (SLIDE.includes(e.code)) { e.preventDefault(); held.slide = true; }
});
addEventListener('keyup', (e) => { if (SLIDE.includes(e.code)) held.slide = false; });
const slides = new Set();
addEventListener('pointerdown', (e) => {
  if (mode !== 'play' || e.target.closest('button')) return;
  const slide = e.pointerType === 'mouse' ? e.button === 2 : e.clientX > innerWidth / 2;
  if (slide) { held.slide = true; slides.add(e.pointerId); } else jump = true;
});
const up = (e) => { if (slides.delete(e.pointerId) && !slides.size) held.slide = false; };
addEventListener('pointerup', up); addEventListener('pointercancel', up);
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('blur', () => { held.slide = false; pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
$('btnStart').onclick = start; $('btnRetry').onclick = start; $('btnTitle').onclick = title; $('btnTitle2').onclick = title;
$('btnPause').onclick = () => pause(true); $('btnResume').onclick = () => pause(false);
$('btnMute').onclick = (e) => { mute(); e.currentTarget.blur(); };

// ── メインループ: 1フレームを 1/120 秒以下に刻んで進める ──
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
  if (mode !== 'pause') {
    const n = Math.max(1, Math.ceil(dt * 120));
    for (let i = 0; i < n; i++) {
      const auto = mode === 'title' || window.__auto;
      if (mode === 'title') s.hp = 100;
      step(s, dt / n, auto ? bot(s, mem) : { jump: jump && i === 0, slide: held.slide });
    }
    jump = false;
    for (const e of s.ev) { R.event(e, s); if (mode === 'play') { audio.sfx(e.k); if (e.k === 'over' || e.k === 'clear') audio.stopBgm(); } }
    s.ev.length = 0;
    R.draw(s, dt, mode);
    if (mode === 'play' && ((s.over && s.overT > (s.fell ? 1 : 2.1)) || (s.clear && s.clearT > 3.6))) showOver();
    if (mode === 'title' && s.over) title();   // デモが穴に落ちたらやり直し
  }
  requestAnimationFrame(frame);
}
R.reset(); ui(); requestAnimationFrame(frame); requestAnimationFrame(() => loader.hide());
autoFullscreen(() => mode === 'play'); allowInstall();
window.__game = { get s() { return s; }, get mode() { return mode; }, start };
