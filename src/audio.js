// 効果音とBGMはすべて WebAudio の合成音。音声ファイルは不要。
let ac, master, bgm, muted = false, timer, beat = 0, nextT = 0, jellyN = 0, jellyT = 0, nbuf;
export function initAudio() {
  if (ac) { ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  master = ac.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ac.destination);
  bgm = ac.createGain(); bgm.gain.value = 0.34; bgm.connect(master);
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
function tone(f0, f1, d, type = 'sine', v = 0.3, at = 0, out = master) {
  if (!ac) return;
  const t = at || ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02);
}
function noise(d, v, hp = 2000, at = 0, out = master) {
  if (!ac) return;
  if (!nbuf) { nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = at || ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = nbuf; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + d);
}
const SC = [0, 2, 4, 7, 9];
const semi = (base, a) => base * 2 ** (a / 12);
export function sfx(k) {
  if (!ac) return;
  const n = ac.currentTime;
  const run = (base, notes, gap, d, type, v) => notes.forEach((a, i) => tone(semi(base, a), semi(base, a), d, type, v, n + i * gap));
  switch (k) {
    case 'jump': tone(330, 760, 0.16, 'triangle', 0.35); break;
    case 'double': tone(480, 1150, 0.18, 'triangle', 0.35); tone(720, 1500, 0.14, 'sine', 0.15, n + 0.04); break;
    case 'land': tone(190, 90, 0.09, 'sine', 0.25); break;
    case 'slide': noise(0.18, 0.12, 3000); break;
    case 'jelly': {                      // 連続で取ると音階が上がる
      jellyN = n - jellyT < 0.5 ? jellyN + 1 : 0; jellyT = n;
      const i = jellyN % 15, a = SC[i % 5] + 12 * ((i / 5) | 0);
      tone(semi(523, a), semi(620, a), 0.09, 'square', 0.06); break;
    }
    case 'big': run(784, [0, 4, 7, 12], 0.04, 0.14, 'triangle', 0.2); break;
    case 'hit': tone(240, 60, 0.28, 'sawtooth', 0.3); noise(0.2, 0.3, 700); break;
    case 'smash': noise(0.22, 0.3, 900); tone(160, 60, 0.2, 'square', 0.2); break;
    case 'potion': run(523, [0, 4, 7, 12, 16], 0.06, 0.2, 'sine', 0.25); break;
    case 'magnet': case 'star': run(440, [0, 5, 9, 12], 0.05, 0.16, 'square', 0.1); break;
    case 'fever': run(392, [0, 4, 7, 12, 16, 19, 24], 0.06, 0.3, 'sawtooth', 0.12); break;
    case 'fall': tone(620, 70, 0.7, 'sine', 0.35); break;
    case 'clear': run(523, [0, 0, 0, 7, 4, 7, 12], 0.14, 0.34, 'triangle', 0.3); run(262, [0, 0, 0, 7, 4, 7, 12], 0.14, 0.34, 'sawtooth', 0.1); tone(1046, 1046, 1.4, 'triangle', 0.25, n + 0.98); tone(784, 784, 1.4, 'triangle', 0.18, n + 0.98); break;
    case 'over': run(440, [0, -2, -4, -7], 0.2, 0.35, 'triangle', 0.3); break;
  }
}
const CH = [[-3, 0, 4], [-7, -3, 0], [0, 4, 7], [-5, -1, 2]];
const MEL = [9, null, 9, 12, 16, null, 14, 12, 9, null, 5, null, 9, 12, 14, null, 7, null, 7, 12, 16, null, 19, 16, 14, null, 11, null, 14, 16, 11, null];
export function playBgm(getRate = () => 1) {
  stopBgm(); if (!ac) return;
  beat = 0; nextT = ac.currentTime + 0.1;
  timer = setInterval(() => {
    if (nextT < ac.currentTime - 0.5) nextT = ac.currentTime + 0.05; // タブ復帰時の溜まりを捨てる
    while (nextT < ac.currentTime + 0.2) {
      const d = 60 / (152 * getRate()) / 2, c = CH[((beat / 8) | 0) % 4], e = beat % 8;
      if (e % 2 === 0) tone(semi(261.6, c[0] - 12), semi(261.6, c[0] - 12), d * 1.4, 'triangle', 0.5, nextT, bgm);
      else for (const a of c) tone(semi(261.6, a), semi(261.6, a), d * 0.6, 'square', 0.07, nextT, bgm);
      const m = MEL[beat % 32];
      if (m != null && (((beat / 64) | 0) % 2 === 0 || e < 6)) tone(semi(261.6, m), semi(261.6, m), d * 1.3, 'triangle', 0.32, nextT, bgm);
      noise(0.04, e % 4 === 2 ? 0.3 : 0.1, 6000, nextT, bgm);
      if (e % 4 === 0) tone(130, 45, 0.12, 'sine', 0.6, nextT, bgm);
      nextT += d; beat++;
    }
  }, 50);
}
export function stopBgm() { clearInterval(timer); }
