// assets/manifest.json に載っている素材を読み込む。無いものは仮素材のまま。
// 走り始めるのに要らないもの(ステージ2・3など)は、遊んでいる間に裏で読む。
const LATER = /^(bg[23]_|pit[23]_|idle$|hit$|faint$|win$)/;

/** onProgress(0..1): 最初に要る分の進み具合。戻り値の rest は、残りも読み終わると解決する */
export async function loadAssets(onProgress = () => {}) {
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
  const need = jobs.filter(([k]) => !LATER.test(k)), later = jobs.filter(([k]) => LATER.test(k));
  let n = 0;
  await Promise.all(need.map(async ([, go]) => { await go(); onProgress(++n / need.length); }));
  Promise.all(later.map(([, go]) => go())).then(done);
  return out;
}
