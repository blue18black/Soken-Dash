// 画素処理だけの純粋な関数群 (DOM 非依存・Node でテスト可)。data は RGBA の Uint8ClampedArray。

const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
const median = (a) => a.sort((x, y) => x - y)[a.length >> 1];

/** 画面のふちの色から背景色を推定。alpha: ふちが既に透明か / solid: 一色のグリーン・マゼンタ背景らしいか */
export function inspectBorder(d, w, h) {
  const R = [], G = [], B = []; let clear = 0, n = 0;
  const px = (x, y) => { const i = (y * w + x) * 4; n++; if (d[i + 3] < 20) { clear++; return; } R.push(d[i]); G.push(d[i + 1]); B.push(d[i + 2]); };
  const s = Math.max(1, (w / 200) | 0);
  for (let x = 0; x < w; x += s) { px(x, 0); px(x, h - 1); }
  for (let y = 0; y < h; y += s) { px(0, y); px(w - 1, y); }
  const key = R.length ? [median(R), median(G), median(B)] : [0, 177, 64];
  return { key, alpha: clear / n > 0.3, solid: keyness(...key, keyMode(key)) > 0.35 };
}
export const keyMode = ([r, g, b]) => (g >= r && g >= b ? 'g' : b > r && b > g * 1.4 && r < b * 0.6 ? 'b' : 'm');

// 「背景色っぽさ」。明るさで割るので、緑の上に落ちた影も同じ値になる
function keyness(r, g, b, m) {
  const mx = Math.max(r, g, b, 60);
  return m === 'g' ? (g - Math.max(r, b)) / mx : m === 'b' ? (b - Math.max(r, g)) / mx : (Math.min(r, b) - g) / mx;
}

/** クロマキー。lo..hi の間を半透明にし、色かぶりも除去する。shrink: フチ削り 0..0.8 */
export function chromaKey(d, w, h, { key, lo = 0.2, hi = 0.65, shrink = 0.25 }) {
  const m = keyMode(key), kk = Math.max(0.15, keyness(...key, m));
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2], k = keyness(r, g, b, m) / kk;
    if (k <= 0) continue;
    let t = Math.max(0, Math.min(1, (k - lo) / (hi - lo))); t = t * t * (3 - 2 * t);
    d[i + 3] = d[i + 3] * (1 - t);
    if (m === 'g') d[i + 1] = Math.min(g, Math.max(r, b));
    else if (m === 'b') d[i + 2] = Math.min(b, Math.max(r, g));
    else { const e = Math.min(r, b) - g; d[i] = r - e; d[i + 2] = b - e; }
  }
  if (shrink > 0) shrinkAlpha(d, w, h, shrink);
}
function shrinkAlpha(d, w, h, e) {
  const a = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!a[i]) continue;
    let s = 0;
    for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) {
      const X = x + xx, Y = y + yy; s += X < 0 || Y < 0 || X >= w || Y >= h ? a[i] : a[Y * w + X];
    }
    d[i * 4 + 3] = Math.min(a[i], Math.max(0, (s / 2295 - e) / (1 - e)) * 255);
  }
}

/** 一番大きな塊の ratio 未満の小さな塊 (ゴミ・ほこり) を消す */
export function keepMain(d, w, h, ratio = 0.04) {
  const lab = new Int32Array(w * h), st = new Int32Array(w * h), sizes = [0]; let n = 0;
  for (let p = 0; p < lab.length; p++) {
    if (lab[p] || d[p * 4 + 3] < 40) continue;
    let top = 0, c = 0; st[top++] = p; lab[p] = ++n;
    while (top) {
      const q = st[--top], x = q % w; c++;
      const go = (r) => { if (!lab[r] && d[r * 4 + 3] >= 40) { lab[r] = n; st[top++] = r; } };
      if (x > 0) go(q - 1); if (x < w - 1) go(q + 1); if (q >= w) go(q - w); if (q < lab.length - w) go(q + w);
    }
    sizes.push(c);
  }
  const max = sizes.reduce((a, b) => Math.max(a, b), 0);
  for (let p = 0; p < lab.length; p++) if (sizes[lab[p]] < max * ratio && !nearMain(p)) d[p * 4 + 3] = 0;
  // アンチエイリアスの縁 (lab=0 だが本体に隣接) は残す
  function nearMain(p) {
    if (lab[p]) return false; const x = p % w;
    for (const r of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (r >= 0 && r < lab.length && lab[r] && sizes[lab[r]] >= max * ratio) return true;
    return false;
  }
}

/** 足元 (下 20%) にくっついた土煙＝明るく色味の薄い大きめの塊を消す。靴の飾りのような小さな塊は残す */
export function removeDust(d, w, h) {
  const b = bbox(d, w, h); if (!b) return;
  const y0 = Math.round(b.y1 - (b.y1 - b.y0) * 0.2), seen = new Uint8Array(w * h), min = b.n * 0.004, rad = Math.max(1, Math.round(h / 240));
  const dusty = (p) => { const i = p * 4, r = d[i], g = d[i + 1], bl = d[i + 2]; return d[i + 3] > 20 && lum(r, g, bl) > 95 && Math.max(r, g, bl) - Math.min(r, g, bl) < 62 && r >= bl - 4; };
  const kill = [];
  for (let p = y0 * w; p < w * h; p++) {
    if (seen[p] || !dusty(p)) continue;
    const comp = [p]; seen[p] = 1;
    for (let k = 0; k < comp.length; k++) {
      const q = comp[k], x = q % w;
      for (const r of [x > 0 ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (r >= y0 * w && r < w * h && !seen[r] && dusty(r)) { seen[r] = 1; comp.push(r); }
    }
    if (comp.length > min) kill.push(...comp);
  }
  for (const p of kill) for (let yy = -rad; yy <= rad; yy++) for (let xx = -rad; xx <= rad; xx++) {
    const X = (p % w) + xx, Y = ((p / w) | 0) + yy; if (X < 0 || X >= w || Y < y0 || Y >= h) continue;
    const i = (Y * w + X) * 4; if (lum(d[i], d[i + 1], d[i + 2]) > 55) d[i + 3] = 0;
  }
}

/** 不透明部分の外接矩形と重心x。何も無ければ null */
export function bbox(d, w, h, th = 60) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1, sx = 0, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > th) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; sx += x; n++;
  }
  return n < 30 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1, cx: sx / n, n };
}

/** フレームを 32x32 の「形と明るさ」に要約 (ループ探索用)。box は全フレームの外接 */
const SN = 32;
export function signature(d, w, h, box, cx) {
  const out = new Float32Array(SN * SN * 2), bh = box.y1 - box.y0, half = bh * 0.65;
  for (let y = 0; y < SN; y++) for (let x = 0; x < SN; x++) {
    const X = Math.round(cx - half + ((x + 0.5) / SN) * half * 2), Y = Math.round(box.y0 + ((y + 0.5) / SN) * bh);
    let a = 0, l = 0, c = 0;
    for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) {
      const u = X + xx, v = Y + yy; c++; if (u < 0 || v < 0 || u >= w || v >= h) continue;
      const i = (v * w + u) * 4, al = d[i + 3] / 255; a += al; l += (al * lum(d[i], d[i + 1], d[i + 2])) / 255;
    }
    out[(y * SN + x) * 2] = a / c; out[(y * SN + x) * 2 + 1] = l / c;
  }
  return out;
}
export const sigDiff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };

/** 最もきれいにつながる1周期を探す。戻り値 {start, end(含む), cost 0=完璧} */
export function findLoop(sigs, fps, minSec = 0.28, maxSec = 1.6) {
  const n = sigs.length, pmin = Math.max(4, Math.round(minSec * fps)), pmax = Math.min(n - 2, Math.round(maxSec * fps));
  if (pmax < pmin) return { start: 0, end: n - 1, cost: 1 };
  const D = sigs.map((a, i) => Array.from({ length: pmax + 1 }, (_, k) => (i + k < n ? sigDiff(a, sigs[i + k]) : NaN)));
  const best = [];
  for (let p = pmin; p <= pmax; p++) for (let i = 0; i + p + 1 < n; i++) {
    let amp = 0; for (let k = 1; k < p; k++) amp += D[i][k]; amp /= p - 1;
    const cost = (D[i][p] + D[i + 1][p]) / 2 / Math.max(amp, 1e-4);
    best.push({ start: i, end: i + p - 1, cost });
  }
  if (!best.length) return { start: 0, end: n - 1, cost: 1 };
  const min = best.reduce((m, b) => Math.min(m, b.cost), Infinity);
  // ほぼ同点なら短い周期を優先 (2周期分を拾わないように)
  const ok = best.filter((b) => b.cost <= min * 1.25 + 0.02);
  const p = ok.reduce((m, b) => Math.min(m, b.end - b.start), Infinity);
  return ok.filter((b) => b.end - b.start === p).reduce((a, b) => (b.cost < a.cost ? b : a));
}

/** 単発モーション用: 前後の止まっている部分を落とした範囲 */
export function findAction(sigs) {
  const e = []; for (let i = 0; i + 1 < sigs.length; i++) e.push(sigDiff(sigs[i], sigs[i + 1]));
  if (!e.length) return { start: 0, end: 0 };
  const th = Math.max(...e) * 0.18; let a = e.findIndex((v) => v > th), b = e.length - 1;
  while (b > a && e[b] <= th) b--;
  return { start: Math.max(0, a - 1), end: Math.min(sigs.length - 1, b + 2) };
}

/** 横にループする画像にする。右端 ov 列を左端に重ねて溶かすので、幅は ov だけ縮む */
export function makeSeamless(d, w, h, ov) {
  const W = w - ov, out = new Uint8ClampedArray(W * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
    const i = (y * w + x) * 4, o = (y * W + x) * 4;
    if (x >= ov) { for (let c = 0; c < 4; c++) out[o + c] = d[i + c]; continue; }
    let t = x / ov; t = t * t * (3 - 2 * t);
    const j = (y * w + W + x) * 4, a0 = (d[j + 3] / 255) * (1 - t), a1 = (d[i + 3] / 255) * t, a = a0 + a1;
    for (let c = 0; c < 3; c++) out[o + c] = a ? (d[j + c] * a0 + d[i + c] * a1) / a : 0;
    out[o + 3] = a * 255;
  }
  return { data: out, w: W, h };
}

/** start..end から最大 max 枚を等間隔に選ぶ。loop なら終端と先頭が重複しないように割る */
export function pickFrames(start, end, max, loop) {
  const n = end - start + 1; if (n <= max) return Array.from({ length: n }, (_, i) => start + i);
  return Array.from({ length: max }, (_, i) => start + Math.round(loop ? (i * n) / max : (i * (n - 1)) / (max - 1)));
}
