// 決まり（rules.js）だけを、画面なしで遊んでみる検査。  npm run check
import { newState, tick, mischief, hugged } from '../src/rules.js';

function play(name, act, want) {
  const S = newState(); S.mode = 'play'; let sec = 0, bells = 0;
  while (S.mode === 'play' && sec < 1000) { sec += 0.1; if (tick(S, 0.1).includes('midnight')) bells++; act(S, sec); if (!Number.isFinite(S.sleep) || S.sleep < 0 || S.sleep > 1) throw new Error(`${name}: ねむけの値がおかしい ${S.sleep}`); }
  const ok = S.ending === want; console.log(`${ok ? '合格' : '不合格'}  ${name}: ${S.ending}（${sec.toFixed(0)}秒、鐘${bells}回）`); return ok;
}
// 途中で終わっても、遊び直したら、全部が初めへ戻るか
function again() {
  const S = newState(), first = JSON.stringify(S); S.mode = 'play'; mischief(S, 'snack'); S.sleep = 0.9999; const e = tick(S, 0.1);
  const N = newState(), ok = e.includes('end') && S.snackRest > 0 && JSON.stringify(N) === first && N.snackRest === 0; console.log(`${ok ? '合格' : '不合格'}  つまみ食いの直後に眠って、遊び直す`); return ok;
}
const every = (n, f) => { let next = n; return (S, sec) => { if (sec >= next) { next += n; f(S); } }; };
const kinds = ['snack', 'ice', 'pet']; let i = 0;
const ok = [
  play('何もしない', () => {}, 'sleep'),
  play('15秒ごとに、わるさをする', every(15, (S) => mischief(S, kinds[i++ % 3])), 'dawn'),
  play('ずっとコタツの中', (S) => { S.inKotatsu = true; }, 'sleep'),
  play('わるさのたびに、甘やかされる', every(20, (S) => { mischief(S, 'pet'); hugged(S); }), 'sleep'),
  again(),
].every(Boolean);
process.exit(ok ? 0 : 1);
