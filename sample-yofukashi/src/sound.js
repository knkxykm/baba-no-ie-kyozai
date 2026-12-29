// 音は、ファイルを使わずにコードで鳴らす。だから素材の許可がいらない。
let ctx = null, out = null, muted = false;

export function startSound() { // ブラウザの決まりで、キーを押したあとでないと鳴らせない
  if (ctx) return;
  ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.5; out.connect(ctx.destination);
}
export function toggleMute() { muted = !muted; if (out) out.gain.value = muted ? 0 : 0.5; return muted; }

function tone(freq, sec, vol, type = 'sine', slide = 1) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * slide, t + sec);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
  o.connect(g).connect(out); o.start(t); o.stop(t + sec + 0.02);
}
export const sound = {
  step: () => tone(120 + Math.random() * 30, 0.07, 0.12, 'triangle', 0.6),
  jump: () => tone(260, 0.16, 0.16, 'triangle', 1.6),
  eat: () => { for (let i = 0; i < 3; i++) setTimeout(() => tone(420 - i * 40, 0.08, 0.16, 'square', 0.7), i * 110); },
  pet: () => tone(660, 0.3, 0.12, 'sine', 1.25),
  star: () => tone(520, 0.35, 0.16, 'triangle', 1.5),
  hug: () => { tone(330, 0.6, 0.14); tone(415, 0.6, 0.12); tone(494, 0.7, 0.1); },
  bell: () => { tone(98, 5, 0.5); tone(196.5, 3.5, 0.2); tone(262, 2, 0.08); },
};
