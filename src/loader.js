// ロード画面。すぐ読み終わっても MIN ミリ秒は見せて、ちらつきにならないようにする。
const MIN = 2000, $ = (id) => document.getElementById(id);
const TIPS = [
  '空中でもう一度ジャンプすると、高い石像も飛び越えられる',
  '鉄球は、長押しのスライディングでくぐり抜けよう',
  'コインを集めると「覚醒」。しばらく無敵になる',
  '覚醒している間は、穴に光の橋がかかる',
  '穴に落ちたら、そこで冒険は終わり',
  '体力は少しずつ減る。赤い薬を逃さずに',
  '体力を残して走り切るほど、クリアボーナスが増える',
];

export function createLoader() {
  const el = $('loader'), t0 = performance.now(); let real = 0, shown = 0, done;
  const finished = new Promise((ok) => { done = ok; });
  $('loadTip').textContent = TIPS[(Math.random() * TIPS.length) | 0];
  const tick = () => {
    shown = Math.max(shown, Math.min(1, real, (performance.now() - t0) / MIN));
    el.style.setProperty('--k', shown); $('loadPct').textContent = `${Math.round(shown * 100)}%`;
    if (shown < 1) requestAnimationFrame(tick); else setTimeout(done, 350);
  };
  tick();
  return {
    finished,
    set(k) { real = Math.max(real, k); },
    hide() { el.classList.add('out'); setTimeout(() => el.remove(), 900); },
  };
}
