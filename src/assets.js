// assets/manifest.json に載っている素材を読み込む。無いものは仮素材のまま。
// 待ち時間を短くするため3段階に分ける:
//   1. タイトルの背景とロゴ … 届いたらすぐ表示
//   2. 走り始めるのに必要なもの … 届いたらスタートできる
//   3. 残り(ステージ2・3など) … 遊んでいる間に裏で読む
const SCENE = ['bg1_sky', 'bg1_land', 'bg1_ground', 'logo'];
const LATER = /^(bg[23]_|pit[23]_|idle$|hit$|faint$|win$)/;

/** onScene(assets): 1 が終わったとき / onProgress(0..1): 2 までの進み具合。戻り値の rest は 3 が終わると解決する */
export async function loadAssets({ onScene = () => {}, onProgress = () => {} } = {}) {
  let done; const out = { sprites: {}, images: {}, rest: new Promise((ok) => { done = ok; }) };
  let m;
  try { m = await (await fetch('assets/manifest.json', { cache: 'no-store' })).json(); } catch { m = {}; }
  const load = (src) => new Promise((ok) => {
    const im = new Image(); im.onload = () => ok(im);
    im.onerror = () => { console.warn('素材を読めません:', src); ok(null); };
    im.src = src;
  });
  const jobs = [
    ...Object.entries(m.images || {}).map(([k, v]) => [k, async () => { const img = await load(v.src); if (img) { img.at = v.at; out.images[k] = img; } }]),
    ...Object.entries(m.sprites || {}).map(([k, v]) => [k, async () => { const img = await load(v.src); if (img) out.sprites[k] = { ...v, img }; }]),
  ];
  const pick = (f) => jobs.filter(([k]) => f(k)).map(([, go]) => go);
  const first = pick((k) => SCENE.includes(k)), second = pick((k) => !SCENE.includes(k) && !LATER.test(k)), third = pick((k) => LATER.test(k));
  let n = 0; const total = first.length + second.length;
  const run = (list) => Promise.all(list.map(async (go) => { await go(); onProgress(++n / total); }));
  await run(first); onScene(out);
  await run(second);
  Promise.all(third.map((go) => go())).then(done);
  return out;
}
