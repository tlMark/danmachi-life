// RN-1 짝 비교 분석. 사용: node analyze.js <끔 json,...> <켬 json,...>  (같은 순서 · 같은 시드 · 같은 생애 수, mkcopy.js 사본의 SIM_LIFE_DUMP + _W15 + _EXTRA)
'use strict';
const fs = require('fs');
const load = s => s.split(',').flatMap(f => JSON.parse(fs.readFileSync(f, 'utf8')));
const A = load(process.argv[2]), B = load(process.argv[3]);
if (A.length !== B.length) throw new Error('생애 수 다름');
const natural = c => /긴 생을 마치고|노환|수명|천수/.test(c || '');
const M = { '죽은 나이(평균)': l => l.w15.age, '모험자가 된 생애 %': l => 100 * l.w15.everAdv, '팔나를 받은 생애 %': l => 100 * l.falna, 'Lv.2 이상 %': l => 100 * (l.maxLevel >= 2), 'Lv.5 이상 %': l => 100 * (l.maxLevel >= 5), '늙어서 죽지 않은 생애 %': l => 100 * !natural(l.cause) };
const mean = (L, f) => L.reduce((a, l) => a + f(l), 0) / (L.length || 1), n = A.length;
const row = (LA, LB) => { for (const [k, f] of Object.entries(M)) { const d = LA.map((l, i) => f(LB[i]) - f(l)), m = d.reduce((a, x) => a + x, 0) / d.length, sd = Math.sqrt(d.reduce((a, x) => a + (x - m) ** 2, 0) / Math.max(1, d.length - 1) / d.length); console.log(`  ${k}: ${mean(LA, f).toFixed(3)} → ${mean(LB, f).toFixed(3)} (차이 ${m.toFixed(3)} ± ${(1.96 * sd).toFixed(3)})`); } };
const changed = A.map((l, i) => i).filter(i => A[i].d !== B[i].d || A[i].w15.race !== B[i].w15.race), raceCh = A.map((l, i) => i).filter(i => A[i].w15.race !== B[i].w15.race);
const ren = L => L.filter(l => l.w15.race === 'renard'), fe = L => L.filter(l => l.w15.origin === 'far_east');
console.log(`생애 ${n} · 극동 출생 ${fe(A).length}`);
console.log(`르나르: 전체 ${ren(A).length} (${(100 * ren(A).length / n).toFixed(2)}%) → ${ren(B).length} (${(100 * ren(B).length / n).toFixed(2)}%), 극동 출생 중 ${ren(fe(A)).length} (${(100 * ren(fe(A)).length / fe(A).length).toFixed(2)}%) → ${ren(fe(B)).length} (${(100 * ren(fe(B)).length / fe(B).length).toFixed(2)}%), 르나르 중 극동 출신 ${(100 * ren(fe(A)).length / ren(A).length).toFixed(0)}% → ${(100 * ren(fe(B)).length / ren(B).length).toFixed(0)}%`);
console.log(`달라진 생애 ${changed.length} (${(100 * changed.length / n).toFixed(2)}%) · 종족이 바뀐 생애 ${raceCh.length} · 종족은 같은데 달라진 생애 ${changed.length - raceCh.length} · 극동 밖에서 달라진 생애 ${changed.filter(i => A[i].w15.origin !== 'far_east').length} · 르나르 아닌 종족으로 바뀐 생애 ${raceCh.filter(i => B[i].w15.race !== 'renard').length}`);
console.log('전체 생애 전 → 후'); row(A, B);
if (raceCh.length) { console.log(`종족이 바뀐 ${raceCh.length}생애만 전 → 후`); row(raceCh.map(i => A[i]), raceCh.map(i => B[i])); }
const by = {}; for (const i of raceCh) { const r = A[i].w15.race; (by[r] = by[r] || []).push(i); }
console.log('원래 종족별 죽은 나이 평균 전 → 후: ' + Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([r, L]) => `${r}(${L.length}) ${mean(L.map(i => A[i]), M['죽은 나이(평균)']).toFixed(1)} → ${mean(L.map(i => B[i]), M['죽은 나이(평균)']).toFixed(1)}`).join(', '));
if (process.argv[4]) { const c = {}; for (const l of A) if (!natural(l.cause)) c[l.cause] = (c[l.cause] || 0) + 1; console.log(Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 15)); }
