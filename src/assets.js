// assets/manifest.json に載っている素材だけ読み込む。無いものは仮素材のまま。
export async function loadAssets() {
  const out = { sprites: {}, images: {} };
  let m;
  try { m = await (await fetch('assets/manifest.json', { cache: 'no-store' })).json(); } catch { return out; }
  const load = (src) => new Promise((ok) => {
    const im = new Image(); im.onload = () => ok(im);
    im.onerror = () => { console.warn('素材を読めません:', src); ok(null); };
    im.src = src;
  });
  await Promise.all([
    ...Object.entries(m.sprites || {}).map(async ([k, v]) => { const img = await load(v.src); if (img) out.sprites[k] = { ...v, img }; }),
    ...Object.entries(m.images || {}).map(async ([k, v]) => { const img = await load(v.src); if (img) { img.at = v.at; out.images[k] = img; } }),
  ]);
  return out;
}
