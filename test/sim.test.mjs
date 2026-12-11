import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, step, bot } from '../src/sim.js';
import { CHUNKS } from '../src/course.js';

const DT = 1 / 120;

test('各コース部品は、最低速でも最高速でもノーダメージで通れる', () => {
  for (const c of CHUNKS) for (const t of [0, 400]) {
    const s = createSim(1, true); s.t = t; s.speed = t ? 860 : 520;
    s.nextX = 1400;
    const put = () => { for (const e of c.e) {
      const x = s.nextX + e.t * s.speed;
      if (e.k === 'pit') s.pits.push({ x0: x, x1: x + e.len * s.speed });
      else if (['low', 'tall', 'hang'].includes(e.k)) s.ents.push({ k: e.k, x, y: 590 });
    } s.nextX += c.dur * s.speed; };
    put(); put();                       // 同じ部品を2連続
    s.nextX = 1e9;
    const mem = {}; let hits = 0;
    for (let i = 0; i < 120 * 12; i++) {
      s.hp = 100; step(s, DT, bot(s, mem));
      hits += s.ev.filter((e) => e.k === 'hit' || e.k === 'fall').length; s.ev.length = 0;
    }
    assert.equal(hits, 0, `${c.id} @t=${t}`);
  }
});

test('ランダムコースを2分×40回、落下せず、ほぼ無傷で走れる', () => {
  let hits = 0, falls = 0, chunks = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const s = createSim(seed), mem = {};
    while (!s.clear && !s.over) {
      s.hp = 100; step(s, DT, bot(s, mem));
      for (const e of s.ev) { hits += e.k === 'hit'; falls += e.k === 'fall'; } s.ev.length = 0;
    }
    chunks += s.count;
  }
  console.log(`  被弾 ${hits} 落下 ${falls} / ${chunks} 部品`);
  assert.equal(falls, 0); assert.ok(hits / chunks < 0.01);
});

test('何もしないと必ずゲームオーバーになる', () => {
  const s = createSim(3);
  for (let i = 0; i < 120 * 120; i++) step(s, DT, { jump: false, slide: false });
  assert.ok(s.over); assert.ok(!s.clear); assert.ok(s.t < 40);
});

test('上手に走れば体力が残り、120秒でクリアできる', () => {
  const hp = [];
  for (let seed = 1; seed <= 30; seed++) {
    const s = createSim(seed), mem = {};
    for (let i = 0; i < 120 * 140 && !s.over; i++) step(s, DT, bot(s, mem));
    hp.push(s.clear ? Math.round(s.hp) : -1);
  }
  console.log('  残り体力:', hp.join(' '));
  assert.ok(hp.filter((v) => v > 0).length >= 29);
});

test('クリアすると1回だけボーナスが入り、止まって決めポーズになる', () => {
  const s = createSim(2), mem = {}; let n = 0, at = 0;
  for (let i = 0; i < 120 * 130; i++) { if (!s.clear) s.hp = 80; step(s, DT, bot(s, mem)); if (s.ev.some((e) => e.k === 'clear')) { n++; at = s.score; } s.ev.length = 0; }
  assert.equal(n, 1); assert.equal(s.score, at); assert.equal(s.p.st, 'win'); assert.ok(s.bonus >= 3000); assert.ok(!s.over);
});

test('タイトルのデモはクリアせずに続く', () => {
  const s = createSim(7, true), mem = {};
  for (let i = 0; i < 120 * 130; i++) { s.hp = 100; step(s, DT, bot(s, mem)); }
  assert.ok(!s.clear); assert.ok(s.t > 120);
});

test('穴に落ちたら一発でゲームオーバー', () => {
  const s = createSim(5); s.pits = [{ x0: 400, x1: 700 }]; s.nextX = 1e9;
  for (let i = 0; i < 120 * 3; i++) step(s, DT, { jump: false, slide: false });
  assert.ok(s.over); assert.ok(s.fell); assert.ok(s.ev.some((e) => e.k === 'fall'));
});

test('穴の上で無敵が切れても、渡り切るまでは落ちない', () => {
  const s = createSim(5); s.pits = [{ x0: 400, x1: 800 }]; s.nextX = 1e9; s.feverT = 0.4;
  for (let i = 0; i < 120 * 3; i++) step(s, DT, { jump: false, slide: false });
  assert.ok(!s.over);
});
