// PT3-H r2 빈도 분석. 사용: node analyze_freq.js DIR... (각 DIR 에 d1.json · d2.json — 측정 사본 test_runner 생애 덤프)
// 집계 단위 정의
//  생애 = 시뮬레이터 1생애. '연도' = 그해 사건 추첨(nextYear 의 getRandomItemByWeight 사건 풀 호출)이 실제로 일어난 해. 팔나 제안 카드 · 성찰 카드로 추첨이 없는 해는 세지 않는다.
//  적격 연도 = 추첨 시점에 의뢰 사건의 조건(cond: 던전 출입 · 팔나 · 모험자 · 나이 18~80 · Lv.3 이상)을 만족한 해(쉬는 해 · 횟수 상한과 무관).
//  쉬는 해 · 횟수 상한까지 통과한 적격 연도 = 위 + (마지막 발생 뒤 8년 지남) + (생애 횟수 2회 미만, maxTimes 미지정 = 기본 2).
//  후보 포함 = 그해 추첨 풀에 의뢰 사건 레코드가 실제로 들어 있었던 해(조건 · 쉬는 해 · 횟수 · 보이는 선택지 · #15 장면 빼기 통과).
//  표시 = showEvent 로 화면에 나온 횟수. 수락 = 선택지 1(직접 해결: 성공 · 실패) + 선택지 2(후배를 이끌고), 거절 = 선택지 3. 선택은 시뮬레이터 드라이버의 무작위 버튼(사람 선택 아님).
const dirs = process.argv.slice(2);
const rows = [];
for (const d of dirs) {
  const L = [...require(d + '/d1.json'), ...require(d + '/d2.json')];
  const r = { cfg: d.split('_').pop(), lives: L.length, lv3Lives: 0, eligLives: 0, candLives: 0, shownLives: 0, drawYears: 0, lv3Years: 0, eligYears: 0, eligNoCool: 0, candYears: 0, shown: 0, pSum: 0, ok: 0, fail: 0, lead: 0, decline: 0, timesPerLife: {} };
  for (const x of L) {
    const m = x.pt3hm || {};
    if ((x.maxLv || 0) >= 3) r.lv3Lives++;
    if (m.eligYears > 0) r.eligLives++;
    if (m.candYears > 0) r.candLives++;
    if (m.shown > 0) r.shownLives++;
    r.timesPerLife[m.shown || 0] = (r.timesPerLife[m.shown || 0] || 0) + 1;
    for (const k of ['drawYears', 'lv3Years', 'eligYears', 'candYears', 'shown', 'pSum']) r[k] += m[k] || 0;
    r.eligNoCool += m.eligYearsNoCool || 0;
    for (const c of x.irrLog || []) r[c]++;
  }
  rows.push(r);
}
const pct = (a, b) => b ? (100 * a / b).toFixed(2) + '%' : '-';
for (const r of rows) {
  console.log(`== 구성 ${r.cfg} (생애 ${r.lives})`);
  console.log(`1. 최고 Lv.3 이상 도달 생애: ${r.lv3Lives} / 전체 생애 ${r.lives} (${pct(r.lv3Lives, r.lives)})`);
  console.log(`   적격 연도가 1년 이상 있었던 생애: ${r.eligLives} (Lv.3 이상 도달 생애 중 ${pct(r.eligLives, r.lv3Lives)}) — Lv.3 에 닿아도 은퇴 · 던전 출입 불가 등으로 적격 연도 0 인 생애가 있음`);
  console.log(`2. 적격 연도(조건 충족, 쉬는 해 · 횟수와 무관): ${r.eligYears} 해 / 전체 추첨 연도 ${r.drawYears} (${pct(r.eligYears, r.drawYears)}) · 그중 쉬는 해 · 횟수 상한 통과: ${r.eligNoCool} 해 · 참고: Lv.3 이상이던 추첨 연도 ${r.lv3Years}`);
  console.log(`3. 후보 포함 연도: ${r.candYears} 해 (적격 연도 중 ${pct(r.candYears, r.eligYears)} · 쉬는 해 통과 적격 연도 중 ${pct(r.candYears, r.eligNoCool)}) · 후보 포함 생애 ${r.candLives}`);
  console.log(`   후보에 들었을 때 평균 추첨 확률(가중치 / 그해 풀 합): ${r.candYears ? (100 * r.pSum / r.candYears).toFixed(2) + '%' : '-'} → 기대 표시 ${r.pSum.toFixed(1)}회`);
  console.log(`4. 실제 표시: ${r.shown} 회 (후보 포함 연도 중 ${pct(r.shown, r.candYears)} · 적격 연도 중 ${pct(r.shown, r.eligYears)}) · 표시 생애 ${r.shownLives} (적격 생애 중 ${pct(r.shownLives, r.eligLives)} · Lv.3 이상 도달 생애 중 ${pct(r.shownLives, r.lv3Lives)} · 전체 생애 중 ${pct(r.shownLives, r.lives)}) · 생애당 표시 횟수 분포 ${JSON.stringify(r.timesPerLife)}`);
  console.log(`5. 수락: ${r.ok + r.fail + r.lead} 회 (직접 해결 성공 ${r.ok} · 실패 ${r.fail} · 후배를 이끌고 ${r.lead}) / 표시 ${r.shown}`);
  console.log(`6. 거절: ${r.decline} 회 / 표시 ${r.shown}  (수락 + 거절 = ${r.ok + r.fail + r.lead + r.decline})`);
}
