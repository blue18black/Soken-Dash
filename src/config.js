// 画面・物理・バランスの定数。ゲームの手触りはここで調整する。
export const W = 1280, H = 720;
export const GROUND = 590;          // 地面の y
export const PX = 270;              // プレイヤーの画面上の x
export const CHAR_H = 168;          // 立っているキャラの見た目の高さ(px)

export const GRAVITY = 3200;
export const JUMP_V = 1150;         // 1段目: 高さ約206px / 滞空0.72秒
export const DJUMP_V = 1050;        // 2段目
export const AIR = (2 * JUMP_V) / GRAVITY;
export const COYOTE = 0.08, BUFFER = 0.12;

export const BODY = { w: 60, h: 122 };
export const SLIDE = { w: 92, h: 62 };

export const SPEED0 = 580, SPEED_MAX = 940, SPEED_UP = 2.8; // px/s, 1秒ごとの加速
export const HP_MAX = 100, HP_DRAIN = 2.0, HP_DRAIN_UP = 0.012;
export const HIT_DMG = 18, POTION = 25;
export const FEVER_MAX = 100, FEVER_TIME = 7, GIANT_TIME = 5, MAGNET_TIME = 8;
export const STAGE_TIME = 40;       // 何秒でステージが変わるか
export const GOAL_TIME = STAGE_TIME * 3;   // 走り切ったらクリア
export const CLEAR_BONUS = 3000, CLEAR_HP_BONUS = 50;   // クリアボーナス + 残り体力1ごと

// 障害物の当たり判定 (w: 幅, h: 高さ / hang は地面からの隙間)
export const OBST = {
  low: { w: 56, h: 78, drawH: 106 },
  tall: { w: 60, h: 214, drawH: 243 },
  hang: { w: 84, gap: 108, drawH: 520 },
};
