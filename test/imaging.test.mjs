import test from 'node:test';
import assert from 'node:assert/strict';
import * as I from '../src/imaging.js';

const W = 80, H = 60, GREEN = [0, 177, 64];
const img = (bg, fn) => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = fn(x, y) || bg; d.set([c[0], c[1], c[2], c[3] ?? 255], (y * W + x) * 4); } return d; };
const at = (d, x, y) => [...d.slice((y * W + x) * 4, (y * W + x) * 4 + 4)];
const box = (x, y, a, b, c, e) => x >= a && x < c && y >= b && y < e;

test('緑背景と影は消え、キャラ色(黄・茶・白・赤・黒線)は残る', () => {
  const cols = [[255, 216, 113], [110, 44, 12], [255, 250, 240], [229, 38, 63], [30, 24, 20]];
  const d = img(GREEN, (x, y) => (y >= 50 ? [0, 88, 32] : box(x, y, 20, 10, 60, 40) ? cols[((x - 20) / 8) | 0] : null));
  const b = I.inspectBorder(d, W, H); assert.ok(b.solid && !b.alpha);
  I.chromaKey(d, W, H, { key: GREEN });
  assert.equal(at(d, 5, 5)[3], 0); assert.equal(at(d, 40, 54)[3], 0, '影');
  cols.forEach((c, i) => { const p = at(d, 24 + i * 8, 25); assert.ok(p[3] > 250, `色${i}`); for (let k = 0; k < 3; k++) assert.ok(Math.abs(p[k] - c[k]) < 12); });
});
test('マゼンタ背景でも抜ける', () => {
  const d = img([255, 0, 255], (x, y) => box(x, y, 20, 10, 60, 40) && [90, 200, 90]);
  I.chromaKey(d, W, H, { key: I.inspectBorder(d, W, H).key });
  assert.equal(at(d, 2, 2)[3], 0); assert.ok(at(d, 40, 25)[3] > 250);
});
test('小さなゴミは消え、本体は残る', () => {
  const d = img([0, 0, 0, 0], (x, y) => (box(x, y, 20, 10, 60, 40) || box(x, y, 72, 52, 75, 55)) && [255, 200, 0]);
  I.keepMain(d, W, H); assert.equal(at(d, 73, 53)[3], 0); assert.equal(at(d, 40, 20)[3], 255);
  assert.deepEqual(I.bbox(d, W, H).x0, 20);
});
test('周期運動から1周期を見つける', () => {
  const P = 13, frames = Array.from({ length: 60 }, (_, f) => { const a = Math.sin((f / P) * 2 * Math.PI), b = Math.cos((f / P) * 2 * Math.PI); return img([0, 0, 0, 0], (x, y) => (box(x, y, 30, 5, 50, 40) ? [250, 200, 80] : box(x, y, 36 + a * 12, 40 - b * 4, 44 + a * 12, 56 - b * 4) ? [200, 60, 50] : null)); });
  const u = { x0: 20, y0: 5, x1: 60, y1: 60 };
  const r = I.findLoop(frames.map((d) => I.signature(d, W, H, u, 40)), 24);
  assert.equal(r.end - r.start + 1, P);
});
test('前後の静止部分を落とす', () => {
  const sig = (v) => new Float32Array(8).fill(v);
  const r = I.findAction([0, 0, 0, 0, 1, 2, 3, 2, 1, 0, 0, 0].map(sig));
  assert.ok(r.start >= 1 && r.start <= 3 && r.end >= 9 && r.end <= 10, JSON.stringify(r));
});
test('つなぎ目が連続になる', () => {
  const d = img([0, 0, 0], (x) => [x * 3, 100, 50]), r = I.makeSeamless(d, W, H, 16);
  const px = (x) => r.data[(10 * r.w + x) * 4];
  assert.equal(r.w, 64); assert.ok(Math.abs(px(0) - px(63)) <= 6);
});
test('フレーム選択', () => {
  assert.deepEqual(I.pickFrames(2, 5, 10, true), [2, 3, 4, 5]);
  assert.deepEqual(I.pickFrames(0, 9, 5, true), [0, 2, 4, 6, 8]);
  assert.deepEqual(I.pickFrames(0, 8, 5, false), [0, 2, 4, 6, 8]);
});
