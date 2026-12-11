// ゲームのルール。描画・音・DOM に依存しないので Node でテストできる。
import * as C from './config.js';
import { CHUNKS } from './course.js';

const rng = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** endless: タイトル画面のデモ用。クリアせずステージを繰り返す */
export function createSim(seed = (Math.random() * 1e9) | 0, endless = false) {
  return {
    endless, clear: false, clearT: 0, bonus: 0, bridge: false, fell: false,
    rand: rng(seed), t: 0, dist: 0, speed: C.SPEED0, hp: C.HP_MAX, score: 0, jelly: 0,
    fever: 0, feverT: 0, giantT: 0, magnetT: 0, over: false, overT: 0, hitstop: 0,
    p: { y: C.GROUND, vy: 0, jumps: 0, ground: true, slide: false, coyote: 0, buffer: 0,
         inv: 0, hitT: 0, st: 'run', stT: 0 },
    ents: [], pits: [], nextX: C.W + 200, last: '', sincePotion: 0, sinceItem: 0, count: 0,
    ev: [],
  };
}

export const powered = (s) => s.feverT > 0 || s.giantT > 0;
export const stageOf = (s) => { const n = Math.floor(s.t / C.STAGE_TIME); return s.endless ? n % 3 : Math.min(2, n); };

function spawn(s) {
  const lv = s.count < 2 ? -1 : Math.min(3, s.t / 22);
  let c;
  if (lv < 0) c = CHUNKS[s.count];
  else {
    const pool = CHUNKS.filter((k) => k.lv <= lv && k.id !== s.last);
    // 最近解放された難しめの部品を少し出やすく
    const wt = pool.map((k) => 1 + (k.lv >= Math.floor(lv) ? 1 : 0) - (k.id === 'row' || k.id === 'wave' ? 0.4 : 0));
    let r = s.rand() * wt.reduce((a, b) => a + b, 0), i = 0;
    while ((r -= wt[i]) > 0) i++;
    c = pool[i];
  }
  s.last = c.id; s.count++;
  for (const e of c.e) {
    const x = s.nextX + e.t * s.speed;
    if (e.k === 'pit') s.pits.push({ x0: x, x1: x + e.len * s.speed });
    else s.ents.push({ k: e.k, x, y: C.GROUND - (e.h || 0) });
  }
  s.sincePotion += c.dur; s.sinceItem += c.dur;
  const tail = s.nextX + (c.dur - 0.1) * s.speed;
  if (s.sincePotion > 14) { s.sincePotion = 0; s.ents.push({ k: 'potion', x: tail, y: C.GROUND - 80 }); }
  else if (s.sinceItem > 19) {
    s.sinceItem = 0;
    s.ents.push({ k: s.rand() < 0.5 ? 'magnet' : 'star', x: tail, y: C.GROUND - 80 });
  }
  s.nextX += c.dur * s.speed;
}

const overPit = (s, pad = 12) => {
  const x = s.dist + C.PX;
  return s.pits.some((q) => x > q.x0 + pad && x < q.x1 - pad);
};

function damage(s, n) {
  s.hp -= n; s.p.inv = 1.6; s.p.hitT = 0.5; s.hitstop = 0.09;
  s.ev.push({ k: 'hit' });
}

function doJump(s) {
  const p = s.p;
  if (p.ground || p.coyote > 0) { p.vy = -C.JUMP_V; p.jumps = 1; s.ev.push({ k: 'jump' }); }
  else if (p.jumps < 2) { p.vy = -C.DJUMP_V; p.jumps = 2; s.ev.push({ k: 'double' }); }
  else return false;
  p.ground = false; p.coyote = 0; p.buffer = 0; p.slide = false; p.stT = 0;
  return true;
}

/** inp: { jump: 押した瞬間か, slide: 押しているか } */
export function step(s, dt, inp) {
  if (s.clear) return finish(s, dt);
  if (s.over) { s.overT += dt; s.p.stT += dt; if (s.fell) s.p.y += 900 * dt; else if (s.p.y < C.GROUND) s.p.y = Math.min(C.GROUND, s.p.y + 700 * dt); return; }
  if (inp.jump) s.p.buffer = C.BUFFER;
  if (s.hitstop > 0) { s.hitstop -= dt; return; }

  const p = s.p;
  s.t += dt;
  s.speed = Math.min(C.SPEED_MAX, C.SPEED0 + s.t * C.SPEED_UP);
  const boost = s.feverT > 0 ? 1.35 : p.hitT > 0 ? 0.6 : 1;
  const dx = s.speed * boost * dt;
  s.dist += dx; s.score += dx * 0.05;
  // ゴール前の数秒は何も置かない
  while (s.nextX < s.dist + C.W + 700 && (s.endless || s.t + (s.nextX - s.dist - C.PX) / s.speed < C.GOAL_TIME - 4.5)) spawn(s);

  for (const k of ['feverT', 'giantT', 'magnetT']) {
    if (s[k] > 0 && (s[k] -= dt) <= 0) { s[k] = 0; if (k !== 'magnetT') p.inv = Math.max(p.inv, 1.2); }
  }
  for (const k of ['inv', 'hitT', 'coyote']) p[k] = Math.max(0, p[k] - dt);

  // --- 縦の動き ---
  // 無敵中は穴に光の橋がかかる。穴の上で無敵が切れても、渡り切るまでは消えない
  if (powered(s)) s.bridge = true; else if (!overPit(s, -30)) s.bridge = false;
  if (p.buffer > 0) doJump(s);
  const solid = s.bridge || !overPit(s);
  if (p.ground && !solid) { p.ground = false; p.coyote = C.COYOTE; }
  if (!p.ground) {
    p.vy += C.GRAVITY * (inp.slide && p.jumps > 0 ? 1.9 : 1) * dt;
    const prev = p.y;
    p.y += p.vy * dt;
    if (p.y >= C.GROUND && prev <= C.GROUND + 14 && p.vy >= 0 && solid) {
      p.y = C.GROUND; p.vy = 0; p.ground = true; p.jumps = 0; s.ev.push({ k: 'land' });
    } else if (p.coyote <= 0 && p.jumps === 0) p.jumps = 1; // 歩いて落ちたら空中ジャンプは1回
  }
  if (p.y > C.H + 60) { s.fell = true; s.hp = 0; s.ev.push({ k: 'fall' }); }   // 穴に落ちたら終わり
  p.buffer = Math.max(0, p.buffer - dt);
  const was = p.slide;
  p.slide = p.ground && inp.slide && p.hitT <= 0;
  if (p.slide && !was) s.ev.push({ k: 'slide' });

  // --- 当たり判定 ---
  const big = s.giantT > 0 ? 1.9 : 1;
  const box = p.slide ? C.SLIDE : C.BODY;
  const px = s.dist + C.PX, hw = (box.w / 2) * big, top = p.y - box.h * big, cy = p.y - (box.h * big) / 2;
  const mag = s.magnetT > 0 || s.feverT > 0;
  for (const e of s.ents) {
    if (e.dead || e.smash) continue;
    const ob = C.OBST[e.k];
    if (ob) {
      if (Math.abs(e.x - px) > hw + ob.w / 2) continue;
      const hit = e.k === 'hang' ? top < C.GROUND - ob.gap : p.y > C.GROUND - ob.h;
      if (!hit) continue;
      if (powered(s)) {
        e.smash = true; e.vx = 700 + s.rand() * 500; e.vy = -600 - s.rand() * 500; e.rot = 0; e.y = 0; e.dx = 0;
        s.score += 100; s.hitstop = 0.03; s.ev.push({ k: 'smash', x: e.x - s.dist, y: e.k === 'hang' ? 420 : 520 });
      } else if (p.inv <= 0) damage(s, C.HIT_DMG);
      continue;
    }
    if (mag && (e.k === 'jelly' || e.k === 'big') && Math.abs(e.x - px) < 340) {
      const f = Math.min(1, dt * 11);
      e.x += (px + 20 - e.x) * f + dx * 0.6; e.y += (cy - e.y) * f;
    }
    if (Math.abs(e.x - px) < hw + 34 && e.y > top - 30 && e.y < p.y + 24) {
      e.dead = true;
      const at = { x: e.x - s.dist, y: e.y };
      if (e.k === 'jelly' || e.k === 'big') {
        const pt = (e.k === 'big' ? 50 : 10) * (s.feverT > 0 ? 2 : 1);
        s.score += pt; s.jelly++;
        if (s.feverT <= 0 && (s.fever += e.k === 'big' ? 3 : 1) >= C.FEVER_MAX) {
          s.fever = 0; s.feverT = C.FEVER_TIME; s.ev.push({ k: 'fever' });
        }
        s.ev.push({ k: e.k, pt, ...at });
      } else {
        if (e.k === 'potion') s.hp = Math.min(C.HP_MAX, s.hp + C.POTION);
        if (e.k === 'magnet') s.magnetT = C.MAGNET_TIME;
        if (e.k === 'star') s.giantT = C.GIANT_TIME;
        s.ev.push({ k: e.k, ...at });
      }
    }
  }
  for (const e of s.ents) if (e.smash) { e.vy += 2600 * dt; e.dx += e.vx * dt; e.y += e.vy * dt; e.rot += 9 * dt; }
  s.ents = s.ents.filter((e) => !e.dead && e.x > s.dist - 200 && !(e.smash && e.y > 900));
  s.pits = s.pits.filter((q) => q.x1 > s.dist - 100);

  // --- 体力 ---
  const goal = !s.endless && s.t >= C.GOAL_TIME;
  if (s.feverT <= 0 && !goal) s.hp -= (C.HP_DRAIN + s.t * C.HP_DRAIN_UP) * dt;
  if (s.hp <= 0) { s.hp = 0; s.over = true; p.slide = false; s.ev.push({ k: 'over' }); }
  else if (goal && p.ground) {
    s.clear = true; s.bonus = C.CLEAR_BONUS + Math.round(s.hp) * C.CLEAR_HP_BONUS; s.score += s.bonus;
    s.feverT = s.giantT = s.magnetT = p.inv = p.hitT = 0; p.slide = false; s.ev.push({ k: 'clear' });
  }

  const st = s.over ? 'faint' : p.hitT > 0 ? 'hit' : !p.ground ? (p.jumps >= 2 ? 'double' : 'jump') : p.slide ? 'slide' : 'run';
  if (st !== p.st) { p.st = st; p.stT = 0; } else p.stT += dt;
}

/** クリア後: だんだん止まって決めポーズ */
function finish(s, dt) {
  s.clearT += dt; s.dist += s.speed * Math.max(0, 1 - s.clearT / 0.9) * dt;
  const st = s.clearT < 0.75 ? 'run' : 'win';
  if (st !== s.p.st) { s.p.st = st; s.p.stT = 0; } else s.p.stT += dt;
}

/** 自動プレイ。クリア可能性のテストとタイトル画面のデモに使う。 */
export function bot(s, mem) {
  const p = s.p, x = s.dist + C.PX, v = s.speed * (s.feverT > 0 ? 1.35 : 1);
  const out = { jump: false, slide: false };
  mem.cool = Math.max(0, (mem.cool || 0) - 1 / 120);
  for (const e of s.ents) {
    if (e.k !== 'hang' || e.smash) continue;
    const d = e.x - x;
    if (d < 100 + v * 0.06 && d > -100) out.slide = p.ground || p.vy > 0;
  }
  const things = [
    ...s.ents.filter((e) => (e.k === 'low' || e.k === 'tall') && !e.smash).map((e) => ({ c: e.x, w: 30, hi: e.k === 'tall' })),
    ...s.pits.map((q) => ({ c: (q.x0 + q.x1) / 2, w: (q.x1 - q.x0) / 2, hi: (q.x1 - q.x0) / s.speed > 0.5 })),
  ].filter((o) => o.c + o.w > x - 20).sort((a, b) => a.c - b.c);
  if (p.ground && !out.slide && mem.cool <= 0 && things[0]) {
    const o = things[0], lead = o.hi ? 0.6 : 0.36;
    if ((o.c - x) / v <= lead) {
      out.jump = true; mem.cool = 0.2; mem.hi = o.hi; mem.at = s.t;
    }
  }
  if (!p.ground && p.jumps === 1 && mem.hi && s.t - mem.at > 0.3) { out.jump = true; mem.hi = false; }
  return out;
}
