// 差し替えられる素材の一覧。ファイル名 = スロット名 (例: run.mp4, bg1_sky.png)
// ゲーム・スタジオ・サーバーの3者がこれを参照する。
export const SPRITES = {
  run:    { label: '走る',         loop: true,  dur: 0.5 },
  jump:   { label: 'ジャンプ',     loop: false, dur: 0.72, alignY: true },
  double: { label: '2段ジャンプ',  loop: false, dur: 0.6,  alignY: true },
  slide:  { label: 'スライド',     loop: true,  dur: 0.5 },
  hit:    { label: 'ダメージ',     loop: false, dur: 0.5 },
  faint:  { label: '力尽きる',     loop: false, dur: 1.7 },
  win:    { label: '勝利ポーズ',   loop: false, dur: 0.6, alignY: false },
  idle:   { label: '待機(タイトル)', loop: true, dur: 1.6 },
};
const bg = {};
for (const n of [1, 2, 3]) {
  bg[`bg${n}_sky`] = { label: `ステージ${n} 空`, bg: true };
  bg[`bg${n}_far`] = { label: `ステージ${n} 遠景`, bg: true };
  bg[`bg${n}_mid`] = { label: `ステージ${n} 中景`, bg: true };
  bg[`bg${n}_land`] = { label: `ステージ${n} 遠景+中景`, bg: true }; // これがあれば far と mid の代わりに使う
  bg[`bg${n}_ground`] = { label: `ステージ${n} 地面`, bg: true, trimY: true };
  // pit{n}_wall / pit{n}_edge / pit{n}_lip (落とし穴) は寸法が決まっているので、スタジオではなく Claude Code が作る
}
export const IMAGES = {
  ...bg,
  obs_low:   { label: '障害物 低 (トゲ)' },
  obs_tall:  { label: '障害物 高 (魔像)' },
  obs_hang:  { label: '障害物 上 (鉄球)' },
  coin:      { label: 'コイン' },
  gem:       { label: '宝石' },
  potion:    { label: '回復薬' },
  magnet:    { label: 'マグネット' },
  star:      { label: '巨大化オーブ' },
  logo:      { label: 'タイトルロゴ' },
};
