// FX2 적용 범위 측정: 초점을 고를 수 있는 해(다가오는 나이 12세 이상)의 사건 추첨마다, 휴식 · 일을 골랐다면 후보 확률이 얼마나 달라졌을지 센다.
// [실제 생애] 진행은 자동 초점 · 시드 난수로 버튼 선택(Mock DOM). 초점은 추첨 순간에 가정만 하므로 생애는 바꾸지 않는다. 사용: node coverage.js [생애 수] [시드]
'use strict';
const { makeCtx } = require('../../../tests/lib_f1_ctx.js');
const fs = require('fs'), JS = fs.readFileSync(require('path').join(__dirname, '../../../script.js'), 'utf8');
const N = +process.argv[2] || 300, SEED = +process.argv[3] || 20261104;
const line = JS.match(/const FX2_GATES = \{[^}]*\};/)[0];
const mk = on => { const to = `const FX2_GATES = { rest: ${on}, work: ${on} };`; return makeCtx({ seed: SEED, patch: line === to ? [] : [['script.js', line, to]] }); };
const T = mk(true), O = mk(false);   // O = 관문 끈 사본의 배율 함수(같은 S 를 넣어 물어본다)
T.ctx.__W0 = null; const old = (S, f, ids) => { O.ctx.__S = S; return O.G(`(() => { S = __S; b2FocusUi = '${f}'; b2FocusAge = S.age; const r = {}; for (const e of EVENTS) r[e.id] = b2FocusWeight(e); b2FocusUi = 'auto'; b2FocusAge = null; return r; })()`); };
const st = {};
T.ctx.__probe = (S, items) => {
  if (S.age < 12) return; const J = S.job, pool = items.map(x => [x.none ? null : x.id, x.w]);
  for (const f of ['rest', 'work']) {
    if (f === 'work' && J === 'adventurer') continue;
    const w1 = T.G(`(() => { b2FocusUi = '${f}'; b2FocusAge = S.age; const r = {}; for (const e of EVENTS) r[e.id] = b2FocusWeight(e); b2FocusUi = 'auto'; b2FocusAge = null; return r; })()`), w0 = old(S, f);
    const tv = w => { const a = pool.map(x => x[1]), b = pool.map(x => x[1] * (x[0] ? w[x[0]] : 1)), sa = a.reduce((p, c) => p + c, 0), sb = b.reduce((p, c) => p + c, 0); return a.reduce((p, c, i) => p + Math.abs(c / sa - b[i] / sb), 0) / 2; };
    const k = (st[f] ||= {}), g = (k[J] ||= { n: 0, c0: 0, c1: 0, t0: 0, t1: 0 }), t0 = tv(w0), t1 = tv(w1);
    g.n++; if (t0 > 1e-9) g.c0++; if (t1 > 1e-9) g.c1++; g.t0 += t0; g.t1 += t1;
  }
};
T.G("(function () { const g0 = getRandomItemByWeight; getRandomItemByWeight = function (items) { if (Array.isArray(items) && items.length && items[items.length - 1].none === true) __probe(S, items); return g0.apply(this, arguments); }; })()");
let r = SEED >>> 0; const rnd = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; };
for (let n = 0; n < N; n++) { T.G('startLife()'); for (let i = 0; i < 1500 && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) bs[Math.floor(rnd() * bs.length)].click(); else T.G('nextYear()'); } }
console.log(`생애 ${N} · 시드 ${SEED} · node ${process.version}\n초점 | 직업 | 추첨 해 | 효과 있는 해 끔 → 켬 | 확률이 옮겨 간 평균 몫 끔 → 켬`);
for (const f in st) for (const [j, g] of Object.entries(st[f]).sort((a, b) => b[1].n - a[1].n)) console.log(`${f} | ${j} | ${g.n} | ${(100 * g.c0 / g.n).toFixed(1)}% → ${(100 * g.c1 / g.n).toFixed(1)}% | ${(100 * g.t0 / g.n).toFixed(2)}% → ${(100 * g.t1 / g.n).toFixed(2)}%`);
