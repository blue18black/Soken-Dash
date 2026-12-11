// 素材スタジオ: 動画 → スプライトシート、画像 → 透過・ループ素材
import * as I from '../src/imaging.js';
import { SPRITES, IMAGES } from '../src/slots.js';
import { CHAR_H } from '../src/config.js';

const $ = (id) => document.getElementById(id);
const FPS = 24, PREV_H = 270, MAX_SEC = 10, GAME_PX = 2.4; // GAME_PX: ゲーム1pxあたりの書き出し解像度
const view = $('view').getContext('2d'), strip = $('strip').getContext('2d');
let man = { sprites: {}, images: {} };
let src = null;          // { type:'video', n, fps, raw[], w, h, fw, fh, grab(i,ctx), close() } | { type:'image', bmp }
let queue = [], cache = new Map(), anim = null, imgOut = null, busy = false;

const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const ctxOf = (c) => c.getContext('2d', { willReadFrequently: true });
const say = (t, err) => { $('msg').textContent = t; $('msg').className = err ? 'err' : ''; };
const val = (id) => +$(id).value, on = (id) => $(id).checked;
const hex = (k) => '#' + k.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const tick = () => new Promise((r) => setTimeout(r));

// ── 登録先リスト ──
const kindOf = (n) => (Object.hasOwn(SPRITES, n) ? 'sprites' : 'images');
function drawList() {
  const make = (title, obj, kind) => {
    const h = document.createElement('h2'); h.textContent = title;
    return [h, ...Object.entries(obj).map(([n, o]) => {
      const b = document.createElement('button'); b.className = 'slot' + (man[kind]?.[n] ? ' done' : ''); b.type = 'button';
      b.setAttribute('aria-pressed', $('slot').value === n); b.title = man[kind]?.[n] ? '登録済み' : 'まだ仮素材';
      b.append(document.createElement('i'), o.label); const c = document.createElement('code'); c.textContent = n; b.append(c);
      b.onclick = () => { $('slot').value = n; slotChanged(); }; return b;
    })];
  };
  $('list').replaceChildren(...make('キャラの動き（動画）', SPRITES, 'sprites'), ...make('画像', IMAGES, 'images'));
}
function drawSelect() {
  const want = src?.type === 'video' ? SPRITES : src?.type === 'image' ? IMAGES : { ...SPRITES, ...IMAGES }, cur = $('slot').value;
  $('slot').replaceChildren(...Object.entries(want).map(([n, o]) => new Option(`${o.label} (${n})`, n)));
  if (Object.hasOwn(want, cur)) $('slot').value = cur;
}
function slotChanged() {
  const n = $('slot').value, o = SPRITES[n] || IMAGES[n];
  if (SPRITES[n]) { $('dur').value = o.dur; $('ay').checked = !!o.alignY; if (src?.type === 'video') autoRange(); }
  else { $('seam').checked = !!o.bg; $('trim').checked = !o.bg || !!o.trimY; }
  $('remove').hidden = !man[kindOf(n)]?.[n];
  drawList(); refresh();
}
$('slot').onchange = slotChanged;

// ── 読み込み ──
$('drop').onclick = () => $('file').click();
$('drop').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') $('file').click(); };
$('file').onchange = (e) => { take([...e.target.files]); e.target.value = ''; };
addEventListener('dragover', (e) => { e.preventDefault(); $('drop').classList.add('over'); });
addEventListener('dragleave', () => $('drop').classList.remove('over'));
addEventListener('drop', (e) => { e.preventDefault(); $('drop').classList.remove('over'); take([...e.dataTransfer.files]); });
function take(files) { if (busy || !files.length) return; queue = files; next(); }
const nameSlot = (f) => Object.keys({ ...SPRITES, ...IMAGES }).sort((a, b) => b.length - a.length).find((n) => f.toLowerCase().startsWith(n));

async function next() {
  const f = queue.shift(); if (!f) return;
  busy = true; $('save').disabled = true; cancelAnimationFrame(anim); cache.clear(); imgOut = null;
  src?.close?.(); src = null;
  try {
    if (f.type.startsWith('video')) await loadVideo(f); else if (f.type.startsWith('image')) { if (!(await loadAnimated(f))) await loadImage(f); } else throw Error('動画か画像を選んでください');
    drawSelect(); const s = nameSlot(f.name); if (s && [...$('slot').options].some((o) => o.value === s)) $('slot').value = s;
    $('vopts').hidden = src.type !== 'video'; $('iopts').hidden = src.type !== 'image';
    busy = false; $('save').disabled = false; slotChanged();
    say(`${f.name} を読み込みました。` + (queue.length ? `（残り ${queue.length} 件は、登録すると順に出てきます）` : ''));
  } catch (e) { busy = false; src = null; say(`${f.name}: ${e.message}`, true); }
}
function seek(v, t) {
  return new Promise((ok, ng) => {
    const id = setTimeout(() => ng(Error('動画の読み取りが止まりました。もう一度ドロップしてください')), 8000);
    v.addEventListener('seeked', () => { clearTimeout(id); ok(); }, { once: true });
    v.currentTime = t;
  });
}
async function loadVideo(f) {
  const el = document.createElement('video'); el.muted = true; el.playsInline = true; el.preload = 'auto'; el.src = URL.createObjectURL(f);
  await new Promise((ok, ng) => { el.onloadeddata = ok; el.onerror = () => ng(Error('この動画形式は読めません。mp4 (H.264) か webm にしてください')); });
  if (!isFinite(el.duration)) { await seek(el, 1e7); await seek(el, 0); }
  const n = Math.max(2, Math.floor(Math.min(el.duration, MAX_SEC) * FPS));
  await extract({
    n, fps: FPS, fw: el.videoWidth, fh: el.videoHeight, close: () => URL.revokeObjectURL(el.src),
    grab: async (i, c) => { await seek(el, Math.min((i + 0.5) / FPS, el.duration - 0.001)); c.drawImage(el, 0, 0, c.canvas.width, c.canvas.height); },
  });
}
/** 動くGIF (アニメWebP・APNGも可)。1枚絵なら false を返す */
async function loadAnimated(f) {
  if (!/gif|webp|png/.test(f.type)) return false;
  if (!window.ImageDecoder) { if (f.type === 'image/gif') throw Error('このブラウザはGIFに未対応です。Chrome か Edge で開いてください'); return false; }
  const dec = new ImageDecoder({ data: await f.arrayBuffer(), type: f.type }); await dec.completed; await dec.tracks.ready;
  const n = dec.tracks.selectedTrack?.frameCount ?? 1; if (n < 2) { dec.close(); return false; }
  const one = (await dec.decode({ frameIndex: 0 })).image, ms = (one.duration || 100000) / 1000, fw = one.displayWidth, fh = one.displayHeight; one.close();
  await extract({
    n: Math.min(n, MAX_SEC * 30), fps: 1000 / Math.max(20, ms), fw, fh, close: () => dec.close(),
    grab: async (i, c) => { const { image } = await dec.decode({ frameIndex: i }); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.drawImage(image, 0, 0, c.canvas.width, c.canvas.height); image.close(); },
  });
  return true;
}
/** 動画・GIF共通: 全フレームをプレビュー用の大きさで取り出す */
async function extract(o) {
  const h = Math.min(PREV_H, o.fh), w = Math.round((o.fw * h) / o.fh), x = ctxOf(mk(w, h)), raw = [];
  for (let i = 0; i < o.n; i++) {
    await o.grab(i, x); raw.push(x.getImageData(0, 0, w, h));
    if (i % 4 === 0) say(`フレームを取り出し中… ${i + 1} / ${o.n}`);
  }
  src = { type: 'video', ...o, raw, w, h };
  const b = I.inspectBorder(raw[0].data, w, h);
  $('keyOn').checked = !b.alpha && b.solid; $('key').value = hex(b.key); $('a').max = $('b').max = o.n - 1; $('a').value = 0; $('b').value = o.n - 1;
}
async function loadImage(f) {
  const bmp = await createImageBitmap(f), c = mk(bmp.width, bmp.height), x = ctxOf(c); x.drawImage(bmp, 0, 0);
  const b = I.inspectBorder(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
  src = { type: 'image', bmp }; $('keyOn').checked = !b.alpha && b.solid; $('key').value = hex(b.key);
}

// ── 画素処理 ──
function clean(im) {
  if (!on('keyOn')) return im;
  I.chromaKey(im.data, im.width, im.height, { key: rgb($('key').value), hi: 1.2 - val('hi'), lo: (1.2 - val('hi')) * 0.3, shrink: val('shrink') });
  if (on('smoke')) I.removeDust(im.data, im.width, im.height);
  if (on('main')) I.keepMain(im.data, im.width, im.height, val('dust') / 100);
  return im;
}
/** プレビュー解像度のi枚目 (透過済み canvas + 外接矩形) */
function frame(i) {
  if (!cache.has(i)) {
    const r = src.raw[i], im = clean(new ImageData(new Uint8ClampedArray(r.data), r.width, r.height)), c = mk(r.width, r.height);
    c.getContext('2d').putImageData(im, 0, 0); cache.set(i, { c, d: im.data, box: I.bbox(im.data, r.width, r.height) });
  }
  return cache.get(i);
}
async function autoRange() {
  if (busy || src?.type !== 'video') return; busy = true; $('save').disabled = true;
  const me = src, slot = $('slot').value;
  for (let i = 0; i < src.n; i++) { frame(i); if (i % 8 === 0) { say(`動きを解析中… ${i + 1} / ${src.n}`); await tick(); } }
  const fr = Array.from({ length: me.n }, (_, i) => frame(i)), bs = fr.map((f) => f.box).filter(Boolean);
  if (bs.length) {
    const u = bs.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }));
    const sigs = fr.map((f) => I.signature(f.d, me.w, me.h, u, f.box?.cx ?? me.w / 2));
    const loop = SPRITES[slot]?.loop, r = loop ? I.findLoop(sigs, me.fps, 0.28, slot === 'idle' ? 3 : 1.6) : I.findAction(sigs);
    $('a').value = r.start; $('b').value = r.end;
    say(!loop ? `動いている範囲を選びました（${r.end - r.start + 1}枚）。`
      : `1周期を見つけました（${r.end - r.start + 1}枚）。つなぎ目: ${r.cost < 0.25 ? 'とても滑らか' : r.cost < 0.6 ? 'まずまず' : '目立つかも。動画の作り直しをおすすめします'}`);
  } else say('キャラが見つかりません。背景色と「抜く強さ」を調整してください。', true);
  busy = false; $('save').disabled = false; refresh();
}
$('auto').onclick = autoRange;

/** 選んだ範囲から、使うフレーム・切り出し枠・基準点を決める (プレビュー解像度) */
function layout() {
  const name = $('slot').value, loop = SPRITES[name]?.loop;
  const ids = I.pickFrames(Math.min(val('a'), val('b')), Math.max(val('a'), val('b')), val('max'), loop).filter((i) => frame(i).box);
  if (!ids.length) return null;
  const bx = ids.map((i) => frame(i).box), mean = bx.reduce((s, b) => s + b.cx, 0) / bx.length, floor = Math.max(...bx.map((b) => b.y1));
  const pos = bx.map((b) => ({ x: on('ax') ? b.cx : mean, y: on('ay') ? b.y1 : floor }));
  let L = 0, R = 0, U = 0, D = 0;
  bx.forEach((b, k) => { const p = pos[k]; L = Math.max(L, p.x - b.x0); R = Math.max(R, b.x1 - p.x); U = Math.max(U, p.y - b.y0); D = Math.max(D, b.y1 - p.y); });
  const pad = 3; L += pad; R += pad; U += pad; D += pad;
  // 大きさの基準: run の身長 (動画の高さに対する割合)。全モーションで共有して縮尺を揃える
  const hs = bx.map((b) => b.y1 - b.y0).sort((p, q) => p - q), own = hs[hs.length >> 1] / src.h;
  const ref = name === 'run' ? own : man.sprites?.run?.ref ?? own;
  return { ids, pos, L, R, U, D, ref, unit: (ref * src.h) / CHAR_H / val('size') };
}

// ── プレビュー ──
function checker(x, w, h) { x.fillStyle = '#dfe9f2'; x.fillRect(0, 0, w, h); x.fillStyle = '#cfdde9'; for (let j = 0; j < h; j += 24) for (let i = (j / 24) % 2 ? 24 : 0; i < w; i += 48) x.fillRect(i, j, 24, 24); }
let lay = null;
function refresh() {
  for (const [id, f] of Object.entries({ a: (v) => v + 1, b: (v) => v + 1, max: (v) => v + '枚', dur: (v) => v + '秒', size: (v) => Math.round(v * 100) + '%', ov: (v) => v + '%', dust: (v) => v + '%', hi: (v) => v, shrink: (v) => v })) $(id + 'V').textContent = f(val(id));
  $('kopts').hidden = !on('keyOn');
  cancelAnimationFrame(anim);
  if (!src || busy) return;
  if (src.type === 'image') return previewImage();
  lay = layout(); drawStrip();
  const t0 = performance.now(), loop = SPRITES[$('slot').value]?.loop, S = 1.9;
  const draw = (t) => {
    checker(view, 960, 540); view.fillStyle = '#c9a27c'; view.fillRect(0, 440, 960, 100);
    view.strokeStyle = '#e23a66'; view.setLineDash([6, 6]); view.strokeRect(480 - 33 * S, 440 - CHAR_H * S, 66 * S, CHAR_H * S); view.setLineDash([]);
    if (lay) {
      const d = val('dur'), n = lay.ids.length, u = loop ? ((t - t0) / 1000 / d) % 1 : Math.min(0.999, (((t - t0) / 1000) % (d + 0.6)) / d), k = Math.max(0, Math.floor(u * n)), z = S / lay.unit, p = lay.pos[k];
      view.imageSmoothingQuality = 'high'; view.drawImage(frame(lay.ids[k]).c, 480 - p.x * z, 440 - p.y * z, src.w * z, src.h * z);
    }
    anim = requestAnimationFrame(draw);
  };
  anim = requestAnimationFrame(draw);
}
function drawStrip() {
  const w = 960, h = 60, tw = Math.round((h * src.w) / src.h), m = Math.ceil(w / tw); strip.clearRect(0, 0, w, h);
  const c = mk(src.w, src.h), x = c.getContext('2d');
  for (let i = 0; i < m; i++) { x.putImageData(src.raw[Math.min(src.n - 1, Math.floor((i / m) * src.n))], 0, 0); strip.drawImage(c, i * tw, 0, tw, h); }
  const a = (Math.min(val('a'), val('b')) / src.n) * w, b = ((Math.max(val('a'), val('b')) + 1) / src.n) * w;
  strip.fillStyle = 'rgba(40,20,10,.6)'; strip.fillRect(0, 0, a, h); strip.fillRect(b, 0, w - b, h);
  strip.strokeStyle = '#e23a66'; strip.lineWidth = 4; strip.strokeRect(a + 2, 2, b - a - 4, h - 4);
}
function previewImage() {
  const name = $('slot').value, o = IMAGES[name]; if (!o) return;
  let c = mk(src.bmp.width, src.bmp.height), x = ctxOf(c); x.drawImage(src.bmp, 0, 0);
  const key = on('keyOn');
  if (key) { const im = x.getImageData(0, 0, c.width, c.height); const keep = $('main').checked; if (o.bg) $('main').checked = false; clean(im); $('main').checked = keep; x.putImageData(im, 0, 0); }
  if (on('trim')) {
    const b = I.bbox(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, 20);
    if (b) { const r = o.trimY ? { x: 0, w: c.width } : { x: b.x0, w: b.x1 - b.x0 }, n = mk(r.w, b.y1 - b.y0); n.getContext('2d').drawImage(c, -r.x, -b.y0); c = n; x = ctxOf(c); }
  }
  const maxH = o.trimY ? 400 : o.bg || name === 'obs_hang' ? 1080 : 512;
  if (c.height > maxH) { const n = mk(Math.round((c.width * maxH) / c.height), maxH), nx = ctxOf(n); nx.imageSmoothingQuality = 'high'; nx.drawImage(c, 0, 0, n.width, n.height); c = n; x = nx; }
  if (on('seam')) { const r = I.makeSeamless(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, Math.round((c.width * val('ov')) / 100)); const n = mk(r.w, r.h); n.getContext('2d').putImageData(new ImageData(r.data, r.w, r.h), 0, 0); c = n; }
  imgOut = c;
  checker(view, 960, 540); strip.clearRect(0, 0, 960, 60);
  if (o.bg) {                                // 背景は実際に流して継ぎ目を確認
    const z = 540 / Math.max(c.height, (c.width * 540) / 1600), w = c.width * z, h = c.height * z, t0 = performance.now();
    const draw = (t) => { checker(view, 960, 540); for (let q = -(((t - t0) * 0.12) % w); q < 960; q += w) view.drawImage(c, q, 540 - h, w + 0.6, h); anim = requestAnimationFrame(draw); };
    anim = requestAnimationFrame(draw);
  } else { const z = Math.min(900 / c.width, 500 / c.height, 1.5); view.drawImage(c, 480 - (c.width * z) / 2, 270 - (c.height * z) / 2, c.width * z, c.height * z); }
}
let deb; const later = () => { clearTimeout(deb); deb = setTimeout(refresh, 60); };
for (const id of ['a', 'b', 'max', 'dur', 'size', 'ax', 'ay', 'trim', 'seam', 'ov']) $(id).oninput = later;
for (const id of ['keyOn', 'key', 'hi', 'shrink', 'main', 'dust', 'smoke']) $(id).oninput = () => { if (busy) return; cache.clear(); later(); };

// フィルム帯をドラッグして範囲を選ぶ
let dragFrom = null;
const stripAt = (e) => { const r = $('strip').getBoundingClientRect(); return Math.max(0, Math.min(src.n - 1, Math.floor(((e.clientX - r.left) / r.width) * src.n))); };
$('strip').onpointerdown = (e) => { if (busy || src?.type !== 'video') return; $('strip').setPointerCapture(e.pointerId); dragFrom = stripAt(e); $('a').value = $('b').value = dragFrom; later(); };
$('strip').onpointermove = (e) => { if (dragFrom == null) return; const i = stripAt(e); $('a').value = Math.min(i, dragFrom); $('b').value = Math.max(i, dragFrom); drawStrip(); };
$('strip').onpointerup = () => { if (dragFrom != null) { dragFrom = null; later(); } };

// ── 登録 ──
const b64 = (c) => c.toDataURL('image/webp', 0.92).split(',')[1];
async function post(o) {
  const r = await fetch('/api/save', { method: 'POST', body: JSON.stringify(o) }).catch(() => null);
  const j = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(j?.error ? `登録できませんでした: ${j.error}` : '登録できませんでした。ゲームのフォルダで npm start が動いているか確認してください');
  man = j.manifest;
}
/** 選んだフレームだけ元動画の解像度で取り直して、1枚のシートに並べる */
async function buildSheet() {
  const l = layout(); if (!l) throw Error('キャラが見つかりません');
  const k = src.fh / src.h, unitFull = l.unit * k, z = Math.min(1, GAME_PX / unitFull); // z: 元動画px → シートpx
  const fw = Math.ceil((l.L + l.R) * k * z), fh = Math.ceil((l.U + l.D) * k * z), n = l.ids.length, cols = Math.ceil(Math.sqrt(n));
  const sheet = mk(fw * cols, fh * Math.ceil(n / cols)), sx = sheet.getContext('2d'); sx.imageSmoothingQuality = 'high';
  const c = mk(src.fw, src.fh), x = ctxOf(c);
  for (let q = 0; q < n; q++) {
    say(`書き出し中… ${q + 1} / ${n}`);
    x.clearRect(0, 0, c.width, c.height); await src.grab(l.ids[q], x);
    x.putImageData(clean(x.getImageData(0, 0, c.width, c.height)), 0, 0);
    const X = (q % cols) * fw, Y = Math.floor(q / cols) * fh;
    sx.save(); sx.beginPath(); sx.rect(X, Y, fw, fh); sx.clip();
    sx.drawImage(c, X - (l.pos[q].x - l.L) * k * z, Y - (l.pos[q].y - l.U) * k * z, c.width * z, c.height * z); sx.restore();
  }
  return { sheet, meta: { frames: n, cols, fw, fh, fps: +(n / val('dur')).toFixed(2), ax: +(l.L * k * z).toFixed(1), ay: +(l.U * k * z).toFixed(1), unit: +(unitFull * z).toFixed(4), ref: +l.ref.toFixed(4) } };
}
$('save').onclick = async () => {
  const name = $('slot').value; busy = true; $('save').disabled = true;
  try {
    if (src.type === 'video') { const { sheet, meta } = await buildSheet(); await post({ kind: 'sprites', name, meta, data: b64(sheet) }); }
    else await post({ kind: 'images', name, meta: {}, data: b64(imgOut) });
    say(`「${(SPRITES[name] || IMAGES[name]).label}」を登録しました。ゲームを再読み込みすると反映されます。`);
    busy = false; $('save').disabled = false; $('remove').hidden = false; drawList();
    if (queue.length) next();
  } catch (e) { busy = false; $('save').disabled = false; say(e.message, true); }
};
$('remove').onclick = async () => {
  const name = $('slot').value;
  if (!confirm(`「${(SPRITES[name] || IMAGES[name]).label}」の登録を消して仮素材にもどしますか？`)) return;
  try { await post({ kind: kindOf(name), name, remove: true }); say('仮素材にもどしました。'); $('remove').hidden = true; drawList(); } catch (e) { say(e.message, true); }
};

man = await (await fetch('../assets/manifest.json', { cache: 'no-store' })).json().catch(() => man);
drawSelect(); drawList(); refresh(); checker(view, 960, 540);
