// PT3-H 켠 사본 6,000생애 측정 비교(측정 사본 test_runner 에 fbu · lvh · maxLv 덤프만 더함, digest 불변 확인됨). 사용: node analyze.js OFF_DIR ON_DIR
const [off, on] = process.argv.slice(2);
const load = d => [...require(d + '/d1.json'), ...require(d + '/d2.json')];
const lvAt = (h, a) => { let v = 0; for (const [g, t] of h) if (g <= a) v = t; return v; };
function stat(L) {
  const r = { lives: L.length, maxLv: {}, boss: {}, lord: {}, cause: {} , dead: 0, ageSum: 0 };
  for (const d of L) {
    r.maxLv[d.maxLv] = (r.maxLv[d.maxLv] || 0) + 1;
    for (const [a, k] of d.fbu || []) { const v = lvAt(d.lvh, a), T = k === 'U' ? r.boss : r.lord; T[v] = (T[v] || 0) + 1; }
  }
  return r;
}
const A = stat(load(off)), B = stat(load(on));
console.log('끈 사본(디스크 9a39927 구성)', JSON.stringify(A));
console.log('켠 사본(PT3H 둘 다)', JSON.stringify(B));
const sum = o => Object.values(o).reduce((a, b) => a + b, 0), hi = o => Object.entries(o).filter(([k]) => +k >= 3).reduce((a, [, v]) => a + v, 0);
console.log(`상층 터주급: ${sum(A.boss)}회(Lv.3+ ${hi(A.boss)}) → ${sum(B.boss)}회(Lv.3+ ${hi(B.boss)})`);
console.log(`최고 레벨 분포 Lv.9+: ${Object.entries(A.maxLv).filter(([k]) => +k >= 9).reduce((a, [, v]) => a + v, 0)} → ${Object.entries(B.maxLv).filter(([k]) => +k >= 9).reduce((a, [, v]) => a + v, 0)}, Lv.10+ 켠 사본 ${Object.entries(B.maxLv).filter(([k]) => +k >= 10).length}`);
