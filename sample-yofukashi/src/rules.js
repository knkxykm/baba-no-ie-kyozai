// 遊びの決まり。3Dのことは何も書かない。
// ここだけを取り出して、画面なしで検査できる（npm run check）。

export const RULES = {
  start: 21 * 60, // 夜9時（分）
  midnight: 24 * 60,
  dawn: 30 * 60, // 朝6時。24時をこえても、足し続ける
  minutesPerSec: 2.7, // 1秒で進む分。朝まで200秒
  sleepPerSec: 1 / 120, // 何もしないと120秒でねむる
  kotatsuSleep: 1.8, // コタツに入っている間は、ねむけが1.8倍
  wake: { snack: 0.26, ice: 0.18, pet: 0.14 }, // わるさをすると、目がさめる
  hugSleep: 0.18, // 甘やかされると、ねむくなる
  snackRest: 16, // つまみ食いのあと、次にできるまでの秒
};

export function newState() {
  return {
    mode: 'title', // title → play → scene（だっこ中）→ end。pause は、ひとやすみ
    t: RULES.start, sleep: 0.1, stars: 0,
    inKotatsu: false, ending: null,
    n: { snack: 0, ice: 0, pet: 0 },
    snackRest: 0, // つまみ食いの待ち時間。ここに置くと、遊び直した時に必ず0へ戻る
    told: {},
  };
}

// 時間を進める。決まったことを、名前で返す（鐘・朝・結末）
export function tick(S, dt) {
  const out = [];
  if (S.mode !== 'play') return out;
  const before = S.t;
  S.snackRest = Math.max(0, S.snackRest - dt);
  S.t += dt * RULES.minutesPerSec;
  S.sleep = Math.min(1, S.sleep + dt * RULES.sleepPerSec * (S.inKotatsu ? RULES.kotatsuSleep : 1));
  if (before < RULES.midnight && S.t >= RULES.midnight) out.push('midnight');
  if (before < RULES.dawn - 60 && S.t >= RULES.dawn - 60) out.push('almostDawn');
  if (S.sleep >= 1) finish(S, 'sleep', out);
  else if (S.t >= RULES.dawn) finish(S, 'dawn', out);
  return out;
}

function finish(S, how, out) { S.mode = 'end'; S.ending = how; out.push('end'); }

// わるさをした：目がさめて、★がふえる
export function mischief(S, kind) {
  S.n[kind]++;
  S.sleep = Math.max(0, S.sleep - RULES.wake[kind]);
  S.stars = Math.min(3, S.stars + 1);
  if (kind === 'snack') S.snackRest = RULES.snackRest;
}

// 甘やかされた：★が消えて、ねむくなる
export function hugged(S) {
  S.stars = 0;
  S.sleep = Math.min(0.98, S.sleep + RULES.hugSleep);
}

export function clockText(S) {
  const m = Math.floor(S.t) % 1440;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

// 0 = 夜、1 = 朝。部屋の光に使う
export function dawnAmount(S) {
  return Math.min(1, Math.max(0, (S.t - (RULES.dawn - 90)) / 90));
}
