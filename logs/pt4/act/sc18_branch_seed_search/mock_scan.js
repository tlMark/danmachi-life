// 후보만 빨리 찾는 Mock DOM 탐색(첫 버튼 규칙). 찾은 시드는 실제 Chromium 시험으로 확인한다. 사용: node mock_scan.js FROM TO
const path = require('path'); const { makeCtx } = require(path.resolve('tests/lib_f1_ctx.js'));
const [from, to] = process.argv.slice(2).map(Number); const t0 = Date.now();
const T = makeCtx({ seed: 1 });
T.G(`{ const y0 = scBranchYearly; globalThis.__E = {}; scBranchYearly = function (st) { const R = S.b4JobRank, N = W3B4_DATA.rankNames[S.job]; if (SC_DATA.branches[S.job] && R && N && R.job === S.job && R.since === S.jobSince && R.rank === N.length - 1 && S.age - S.jobSince >= SC_DATA.branchMinYears) { const e = globalThis.__E[S.job] ||= { t: 0, f: 0 }; scBranchOk(S.job) ? e.t++ : e.f++; } return y0.apply(this, arguments); }; }`);
for (let seed = from; seed <= to; seed++) {
  T.G(`globalThis.__E = {}; document.getElementById('auto').checked = false; document.getElementById('life-seed').value = '${seed}'; reflectionUiNext = true; setReflectionOff(true); ptApplyNameInput(); b1bPrepareSeed(); ptSeedName(); b1bPrepareBirth(); startLife();`);
  for (let i = 0; i < 1500 && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) bs[0].click(); else T.G('nextYear()'); }
  const E = JSON.parse(T.G('JSON.stringify(__E)')), br = T.G(`((S.scCareer||{}).history||[]).filter(h=>h.kind==='branch').map(h=>h.id+'@'+h.at).join(',')`);
  if (seed <= 45 && Object.keys(E).length) console.log('CHK', seed, T.G('S.age'), JSON.stringify(E), br);
  if (E.blacksmith && E.blacksmith.t === 0) console.log('HIT', JSON.stringify({ seed, age: T.G('S.age'), E, br }));
}
console.log('done', from, to, Date.now() - t0, 'ms');
