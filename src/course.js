// コースの部品。位置は px ではなく「秒」で書く。
// ジャンプの滞空時間は一定なので、秒で置けば速度が上がっても必ず越えられる。
import { JUMP_V, DJUMP_V, GRAVITY, AIR, BODY } from './config.js';

const MID = BODY.h / 2;
const row = (t0, t1, h = MID, step = 0.13) => {
  const a = [];
  for (let t = t0; t <= t1 + 1e-6; t += step) a.push({ k: 'jelly', t, h });
  return a;
};
// tc で頂点になる1段ジャンプの軌道
const arc = (tc) => {
  const a = [], t0 = tc - AIR / 2;
  for (let i = 0; i <= 6; i++) {
    const u = 0.04 + (AIR - 0.08) * (i / 6);
    a.push({ k: i === 3 ? 'big' : 'jelly', t: t0 + u, h: MID + JUMP_V * u - GRAVITY * u * u / 2 });
  }
  return a;
};
// 2段ジャンプの軌道 (0.3秒後に2段目)
export const D2 = 0.3;
const arc2 = (tc) => {
  const a = [], t0 = tc - 0.6, h1 = JUMP_V * D2 - GRAVITY * D2 * D2 / 2;
  for (let i = 0; i <= 10; i++) {
    const u = 0.04 + 1.02 * (i / 10), v = u - D2;
    const h = u < D2 ? JUMP_V * u - GRAVITY * u * u / 2 : h1 + DJUMP_V * v - GRAVITY * v * v / 2;
    a.push({ k: i === 5 ? 'big' : 'jelly', t: t0 + u, h: MID + h });
  }
  return a;
};
const low = (t) => [{ k: 'low', t }];
const tall = (t) => [{ k: 'tall', t }];
const hang = (t, n = 1) => Array.from({ length: n }, (_, i) => ({ k: 'hang', t: t + i * 0.26 }));
const pit = (t, len) => [{ k: 'pit', t: t - len / 2, len }];
const slideRow = (t, n) => row(t - 0.2, t + (n - 1) * 0.26 + 0.2, 30, 0.13);

// lv: 出始める難易度 (0..3)
export const CHUNKS = [
  { id: 'row',     lv: 0, dur: 1.4, e: row(0.1, 1.2) },
  { id: 'wave',    lv: 0, dur: 1.8, e: row(0.1, 1.6).map((j, i) => ({ ...j, h: MID + 26 * Math.sin(i * 0.8) })) },
  { id: 'low',     lv: 0, dur: 1.9, e: [...low(0.9), ...arc(0.9), ...row(1.4, 1.8)] },
  { id: 'hang',    lv: 0, dur: 1.9, e: [...hang(0.9), ...slideRow(0.9, 1), ...row(1.3, 1.8)] },
  { id: 'pit',     lv: 0, dur: 1.9, e: [...pit(0.9, 0.36), ...arc(0.9), ...row(1.4, 1.8)] },
  { id: 'low2',    lv: 1, dur: 2.9, e: [...low(0.9), ...arc(0.9), ...low(2.0), ...arc(2.0)] },
  { id: 'lowlow',  lv: 1, dur: 1.9, e: [...low(0.84), ...low(0.96), ...arc(0.9)] },
  { id: 'tall',    lv: 1, dur: 2.1, e: [...tall(1.0), ...arc2(1.0)] },
  { id: 'hang3',   lv: 1, dur: 2.2, e: [...hang(0.8, 3), ...slideRow(0.8, 3)] },
  { id: 'bigpit',  lv: 2, dur: 2.3, e: [...pit(1.0, 0.72), ...arc2(1.05)] },
  { id: 'lowhang', lv: 2, dur: 2.8, e: [...low(0.8), ...arc(0.8), ...hang(1.8, 2), ...slideRow(1.8, 2)] },
  { id: 'hanglow', lv: 2, dur: 2.7, e: [...hang(0.7, 2), ...slideRow(0.7, 2), ...low(1.85), ...arc(1.85)] },
  { id: 'pitlow',  lv: 2, dur: 2.8, e: [...pit(0.8, 0.36), ...arc(0.8), ...low(1.9), ...arc(1.9)] },
  { id: 'talllow', lv: 3, dur: 3.0, e: [...tall(0.9), ...arc2(0.9), ...low(2.2), ...arc(2.2)] },
  { id: 'lows3',   lv: 3, dur: 3.5, e: [0.8, 1.75, 2.7].flatMap((t) => [...low(t), ...arc(t)]) },
  { id: 'mix',     lv: 3, dur: 3.9, e: [...low(0.8), ...arc(0.8), ...hang(1.75), ...slideRow(1.75, 1), ...pit(2.9, 0.4), ...arc(2.9)] },
];
