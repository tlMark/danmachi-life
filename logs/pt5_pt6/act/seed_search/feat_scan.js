// PT5-3 시드 찾기: 둘 다 끈 사본(tests/pt5_test.js 와 같은 무작위 버튼 규칙)에서 Lv.4 이상이 상층 · 중층 사건으로 위업을 얻는 시드. 사용: node feat_scan.js FROM TO
const path = require('path'); const { makeCtx } = require(path.resolve('tests/lib_f1_ctx.js')), { PT56_OFF } = require(path.resolve('tests/lib_pt56_gates.js'));
const [f, t] = process.argv.slice(2).map(Number); const src = makeCtx;
for (let seed = f; seed <= t; seed++) {
  const T = src({ seed, patch: PT56_OFF }); T.G("globalThis.__f = []; { const c0 = choose; choose = function (ch) { const id = S.currentEventId, l = S.level, f = S.feat, p = W15_PLACE[id], had = JSON.stringify(ch).includes('\"feat\":'); const r = c0.apply(this, arguments); if (had && (p === 'upper' || p === 'middle')) __f.push([id, l, S.feat - f, S.level]); return r; }; } startLife()");
  let r = seed * 7919; for (let i = 0; i < 2500 && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) { r = (r * 1103515245 + 12345) & 0x7fffffff; bs[Math.floor(r / 0x7fffffff * bs.length)].click(); } else T.G('nextYear()'); }
  const h = JSON.parse(T.G('JSON.stringify(__f)')).filter(x => x[1] >= 4 && x[2] > 0); if (h.length) console.log('HIT', seed, JSON.stringify(h));
}
console.log('done', f, t);
