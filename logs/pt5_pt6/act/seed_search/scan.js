// 고정 시드 후보를 Mock DOM 으로 빨리 찾는다(판정 아님 — 찾은 시드는 실제 Chromium 시험으로 확인). 사용: node scan.js POLICY FROM TO   (POLICY = first | hostess)
const path = require('path'); const { makeCtx } = require(path.resolve('tests/lib_f1_ctx.js'));
const [policy, f, t] = process.argv.slice(2); const T = makeCtx({ seed: 1 });
T.G(`{ const y0 = scBranchYearly; globalThis.__E = {}; scBranchYearly = function (st) { const R = S.b4JobRank, N = W3B4_DATA.rankNames[S.job]; if (SC_DATA.branches[S.job] && R && N && R.job === S.job && R.since === S.jobSince && R.rank === N.length - 1 && S.age - S.jobSince >= SC_DATA.branchMinYears) { const e = globalThis.__E[S.job] ||= { t: 0, f: 0 }; scBranchOk(S.job) ? e.t++ : e.f++; } return y0.apply(this, arguments); }; }`);
for (let seed = +f; seed <= +t; seed++) {
  T.G(`globalThis.__E = {}; document.getElementById('auto').checked = false; document.getElementById('life-seed').value = '${seed}'; reflectionUiNext = true; setReflectionOff(true); ptApplyNameInput(); b1bPrepareSeed(); ptSeedName(); b1bPrepareBirth(); startLife();`);
  let irr = 0;
  for (let i = 0; i < 1500 && !T.G('S.cause'); i++) {
    if (T.G('S.currentEventId') === 'pt3h_upper_irregular') irr++;
    const bs = T.buttons().filter(b => typeof b.onclick === 'function');
    const h = policy === 'hostess' && bs.find(b => /풍요의 여주인/.test(b.textContent || b.innerHTML || ''));
    if (bs.length) (h || bs[0]).click(); else T.G('nextYear()');
  }
  const E = JSON.parse(T.G('JSON.stringify(__E)')), br = T.G(`((S.scCareer||{}).history||[]).filter(h=>h.kind==='branch').map(h=>h.id+'@'+h.at).join(',')`);
  if (Object.keys(E).length || irr || br) console.log(JSON.stringify({ policy, seed, age: T.G('S.age'), E, br, irr }));
}
console.log('done', policy, f, t);
