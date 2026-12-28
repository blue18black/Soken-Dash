// 全画面と、ダウンロード(ホーム画面に追加)の仕組み。画面には何も出さない。

// LINE や Instagram などのアプリの中で開いた画面。全画面にすると表示が乱れることがあるので、使わない
const inApp = /\bLine\/|FBAN|FBAV|Instagram|Twitter|; wv\)/i.test(navigator.userAgent);

/** スマホで、ブラウザの上の帯を隠して全画面にする。押したときにしか始められない決まりなので、画面を押したときに頼む。
 *  iPhone の Safari は対応していないことがある(ホーム画面に追加すれば全画面になる)。busy()=走っている間は、じゃまをしない */
export function autoFullscreen(busy) {
  const page = document.documentElement;
  if (inApp || !page.requestFullscreen || !matchMedia('(pointer: coarse)').matches) return;
  addEventListener('click', () => {
    if (busy() || document.fullscreenElement || matchMedia('(display-mode: fullscreen)').matches) return;
    page.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  }, { capture: true });                       // 「冒険をはじめる」を押したときも、走り出す前に頼めるように先に受け取る
}

/** ブラウザのメニューから入れられるようにする。アプリとして開いたときは、全ステージの素材も端末に残しておく */
export async function allowInstall() {
  if (!('serviceWorker' in navigator) || !isSecureContext) return;
  try {
    await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    const reg = await navigator.serviceWorker.ready;
    if (document.fullscreenElement || !(navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches)) return;
    const m = await (await fetch('assets/manifest.json')).json();
    reg.active.postMessage({ save: [...Object.values(m.images), ...Object.values(m.sprites)].map((v) => v.src) });
  } catch (e) { console.warn('ダウンロードの準備ができませんでした', e); }
}
