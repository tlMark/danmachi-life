// W-1 신비 발현 확률(chancePermille 5 = 0.5%) 시험 — ChatGPT 1차 QA(2026-12-06, W-1 활성화 검수) 보완 B1.
// 모든 사례는 [합성 상태 주입]: 격리 vm 사본에서 가계 시드 · 레벨 · 표지를 직접 만든다. 실제 생애 결과(48k)는 tests/w1_level_stats.js 로 따로 잰다.
// 판정 함수 devAbilityChanceOk 는 012d35f 그대로(이 시험은 게임 코드를 바꾸지 않는다).
// 사용: node tests/w1_chance_test.js — 실패 1건 이상이면 종료 코드 1.
const { makeCtx, makeReporter, setAge, snap } = require('./lib_f1_ctx.js');
const { W1_OFF } = require('./lib_w1_gates.js');
const R = makeReporter(); const { check, test } = R;
const J = JSON.stringify;
const MYS = "gachaData.devAbilities.find(x => x.id === 'mystery')";
// 기대값을 판정 함수와 독립으로 다시 계산한다(같은 해시 입력 · 같은 문턱).
const EXPECT = (seedExpr, lvExpr) => `((GameCore.Lineage.fnv(2166136261, JSON.stringify(['devability-chance-v1', ${seedExpr}, ${lvExpr}, 'mystery'])) >>> 0) % 1000 < 5)`;
// 다음 승급(toLevel)에서 신비 확률을 통과 / 탈락하는 가계 시드를 찾는다.
const seedFor = (pass, toLevel, from = 0) => `(() => { const d = ${MYS}; for (let k = ${from}; k < 2000000; k++) { S.lineageSeed = k; if (devAbilityChanceOk(d, ${toLevel}) === ${pass}) return k; } throw new Error('no seed'); })()`;
function falnaAt(T, { level = 1, age = 20, job = 'merchant', scholar = true, falnaState = 'active' } = {}) {
  T.G('startLife()'); const s = T.S(); setAge(s, age); s.hp = 100; s.pendingFollowup = null; s.currentEventId = null; T.G("$('choices').innerHTML = ''");
  T.G(`setJob(${J(job)})`);
  if (!s.flags.includes('falna')) s.flags.push('falna');
  if (scholar && !s.flags.includes('scholar')) s.flags.push('scholar');
  if (!scholar) s.flags = s.flags.filter(f => f !== 'scholar');
  s.falnaState = falnaState; s.level = level; s.feat = 50; s.abil = { str: 600, vit: 0, dex: 0, agi: 0, mag: 0 };
  return s;
}
const lvUp = T => { const s = T.S(); s.feat = 50; s.abil = { str: 600, vit: 0, dex: 0, agi: 0, mag: 0 }; return T.G('tryLevelUp()'); };
const hasMys = s => (s.devAbilities || []).some(r => r && r.id === 'mystery');

test('C1 [합성] 승급 레벨마다 따로 판정: 해시 입력에 승급 레벨이 들어가고, 판정 = 독립 재계산', () => {
  const T = makeCtx(); T.G('startLife()');
  const r = T.G(`(() => { const d = ${MYS}, out = []; for (const seed of [0, 1, 7, 20261104, 777, 4294967295]) { S.lineageSeed = seed; const hs = [], ok = []; let same = true;
      for (let L = 2; L <= 10; L++) { const h = GameCore.Lineage.fnv(2166136261, JSON.stringify(['devability-chance-v1', seed, L, 'mystery'])) >>> 0; hs.push(h); ok.push(devAbilityChanceOk(d, L)); if (devAbilityChanceOk(d, L) !== ${EXPECT('seed', 'L')}) same = false; }
      out.push({ seed, distinct: new Set(hs).size, same }); } return out; })()`);
  check('C1a 시드 6개 × 레벨 2~10: 레벨마다 해시값이 다름(9/9)', r.every(x => x.distinct === 9), r);
  check('C1b 판정 = 독립 재계산(fnv % 1000 < 5) 54/54', r.every(x => x.same), r);
  const lv = T.G(`(() => { const a = ${seedFor(true, 2)}, b = (() => { const d = ${MYS}; S.lineageSeed = a; return [2,3,4,5,6,7].map(L => devAbilityChanceOk(d, L)); })(); return { a, b }; })()`);
  check('C1c Lv.2 통과 시드라도 다른 레벨은 따로 판정(Lv.3~7 결과가 Lv.2 를 따라가지 않음)', lv.b[0] === true && lv.b.slice(1).some(x => x === false), lv);
});

test('C2 [합성] 같은 승급 레벨 재시도: 확률이 누적되지 않음(같은 입력 → 같은 결과), S 쓰기 0 · Math.random 0', () => {
  const T = makeCtx(); T.G('startLife()');
  const k = T.G(seedFor(false, 2)); T.G(`S.lineageSeed = ${k}`);
  const b = snap(T.S()), c0 = T.calls();
  const res = T.G(`(() => { const d = ${MYS}, r = []; for (let i = 0; i < 1000; i++) r.push(devAbilityChanceOk(d, 2)); return r; })()`);
  check('C2a 탈락 시드 · Lv.2 1,000번 재판정 → 1,000번 모두 탈락', res.length === 1000 && res.every(x => x === false));
  check('C2b 판정이 S 를 바꾸지 않음 · 주 난수 소비 0', snap(T.S()) === b && T.calls() === c0);
  // 실제 승급 경로에서의 재시도: 승급 → 롤백 → 같은 레벨 재승급을 50번 반복해도 신비가 생기지 않는다(시도 횟수가 판정 입력이 아님).
  const s = falnaAt(T); T.G(`S.lineageSeed = ${k}`);
  let got = 0, ups = 0;
  for (let i = 0; i < 50; i++) { T.G('var __rb = takeRollbackSnapshot()'); if (lvUp(T) === true && s.level === 2) ups++; if (hasMys(s)) got++; T.G('restoreRollbackSnapshot(__rb)'); }
  check('C2c 실제 tryLevelUp(학자 · 탈락 시드) 50번 재시도: 승급 50 · 신비 0 · 복원 뒤 레벨 1', ups === 50 && got === 0 && s.level === 1, { ups, got, lv: s.level });
  const k2 = T.G(seedFor(true, 2)); T.G(`S.lineageSeed = ${k2}`);
  let got2 = 0;
  for (let i = 0; i < 20; i++) { T.G('var __rb = takeRollbackSnapshot()'); lvUp(T); if (hasMys(s)) got2++; T.G('restoreRollbackSnapshot(__rb)'); }
  check('C2d 대조: 통과 시드(학자, 상인이라 다른 후보 없음)는 20번 모두 신비(같은 입력 → 같은 결과)', got2 === 20, { got2 });
});

test('C3 [합성 · 시드 200,000개] 레벨별 통과율 ≈ 0.5%, 레벨 사이 상관 없음', () => {
  const T = makeCtx(); T.G('startLife()');
  const N = 200000;
  const st = T.G(`(() => { const d = ${MYS}, N = ${N}, per = {}, pair = {}, any = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; for (let L = 2; L <= 10; L++) per[L] = 0;
      for (let k = 0; k < N; k++) { S.lineageSeed = k; const ok = []; for (let L = 2; L <= 10; L++) { const v = devAbilityChanceOk(d, L); ok[L] = v; if (v) per[L]++; }
        for (let L = 2; L <= 9; L++) if (ok[L] && ok[L + 1]) pair[L] = (pair[L] || 0) + 1;
        let a = false; for (let L = 2; L <= 10; L++) { a = a || ok[L]; if (a) any[L]++; } }
      return { per, pair, any }; })()`);
  // 이항분포 N·p = 1,000, 표준편차 ≈ 31.5 → ±5σ(842~1,158)
  const lvOk = Object.entries(st.per).every(([, v]) => v >= 842 && v <= 1158);
  check('C3a 레벨 2~10 각각 통과 수 842~1,158(기대 1,000 ± 5σ)', lvOk, st.per);
  // 이웃 레벨 동시 통과: 독립이면 N·p² = 5, 상관이 있으면 크게 늘어난다(상한 25)
  const pairs = Object.values(st.pair); const pairMax = pairs.length ? Math.max(...pairs) : 0;
  check('C3b 이웃 레벨 동시 통과 수 ≤ 25(독립 기대 5)', pairMax <= 25, st.pair);
  // Lv.2~L 중 한 번이라도 통과(누적): 1 − 0.995^(L−1). Lv.2~7(6번) 기대 2.96%
  const any7 = st.any[7] / N;
  check('C3c Lv.2~7 중 한 번이라도 통과 비율 2.6~3.4%(독립 기대 2.96%)', any7 >= 0.026 && any7 <= 0.034, { any7, any: st.any });
  console.log('C3 통계(합성 시드 0~' + (N - 1) + '): 레벨별 통과 ' + J(st.per) + ' · 이웃 동시 ' + J(st.pair) + ' · 누적 ' + J(st.any.slice(2)));
});

test('C4 [합성] 자격 미충족이면 확률을 통과해도 발현하지 않음', () => {
  // (a) 학자 표지 없음
  { const T = makeCtx(); const s = falnaAt(T, { scholar: false }); T.G(seedFor(true, 2)); const up = lvUp(T);
    check('C4a 통과 시드 · 학자 표지 없음 → 승급하지만 신비 0', up === true && s.level === 2 && !hasMys(s), { up, lv: s.level, da: s.devAbilities }); }
  // (b) 최소 레벨: 자격 판정에 toLevel 1 을 넣으면 거절(승급은 Lv.2 부터)
  { const T = makeCtx(); falnaAt(T); T.G(seedFor(true, 1));
    check('C4b minLevel 2: toLevel 1 자격 거절 · 후보 없음', T.G(`devAbilityEligible(${MYS}.eligibility, 1)`) === false && T.G('devAbilityCandidates(gachaData.devAbilities, 1).length') === 0); }
  // (c) 팔나 상태: tryLevelUp 자체는 팔나를 보지 않는다(승급 여부는 호출부가 거르는 기존 규칙 — 이 시험은 바꾸지 않음).
  //     직접 불러 승급을 강제해도, 팔나가 없거나 봉인이면 습득 단계가 'devability_falna_blocked' 진단과 함께 막혀 신비 0.
  for (const fs of ['none', 'sealed']) {
    const T = makeCtx(); const s = falnaAt(T, { falnaState: fs }); if (fs === 'none') s.flags = s.flags.filter(f => f !== 'falna');
    T.G(seedFor(true, 2)); const up = lvUp(T); const diag = T.G('devAbilityDiagLog.map(d => d.kind)');
    check('C4c 통과 시드 · 학자 · 팔나 ' + fs + ' → (강제 승급) 신비 0 · 팔나 막힘 진단', !hasMys(s) && (s.devAbilityHistory || []).length === 0 && diag.includes('devability_falna_blocked'), { up, lv: s.level, da: s.devAbilities, diag });
  }
  // (d) 습득 관문을 끈 사본: 통과 시드 · 학자여도 습득 없음
  { const T = makeCtx({ patch: W1_OFF }); const s = falnaAt(T); T.G(seedFor(true, 2)); lvUp(T);
    check('C4d 관문 끈 사본(W1_OFF) → 승급하지만 신비 0', s.level === 2 && !hasMys(s)); }
  // (e) 시드가 비정상(정수 아님)이면 판정 거절
  // 유효성 검사가 빠지면 통과했을 비정상 시드(정수 아님 · 음수 · 2^32 이상 · 문자열)를 골라 넣는다 — 해시만 보면 통과인 값이라 검사가 실제로 막는지 드러난다.
  { const T = makeCtx(); falnaAt(T);
    const bad = T.G(`(() => { const out = []; const cands = [k => k + 0.5, k => -1 - k, k => 4294967296 + k, k => String(k)];
        for (const mk of cands) for (let k = 0; k < 200000; k++) { const v = mk(k); if (${EXPECT('v', '2')}) { out.push(v); break; } } return out; })()`);
    const res = bad.map(v => T.G(`(() => { S.lineageSeed = ${J(v)}; return devAbilityChanceOk(${MYS}, 2); })()`));
    check('C4e 가계 시드 비정상 4종(해시로는 통과하는 값: ' + J(bad) + ') → 확률 판정 모두 거절', bad.length === 4 && res.every(x => x === false), { bad, res }); }
  // (f) 이미 신비 보유: 후보에서 빠짐(두 번 발현 없음)
  { const T = makeCtx(); const s = falnaAt(T, { level: 2 }); T.G(seedFor(true, 3)); T.G("S.devAbilities = Object.freeze([Object.freeze({ id: 'mystery', rank: 'I', exp: 0, acquiredAtLevel: 2, age: S.age })])"); lvUp(T);
    check('C4f 이미 보유 · Lv.3 통과 시드 → 신비 1개 그대로', s.level === 3 && s.devAbilities.filter(r => r.id === 'mystery').length === 1); }
});

test('C5 [합성] 양성 대조: 자격 · 통과 시드 · 팔나 활성이면 실제 승급에서 신비 발현', () => {
  const T = makeCtx(); const s = falnaAt(T); T.G(seedFor(true, 2)); const up = lvUp(T);
  check('C5a Lv.2 승급 · 신비 I 발현 · 이력 1건 · 연표 1줄', up === true && s.level === 2 && hasMys(s) && s.devAbilityHistory.filter(h => h.id === 'mystery' && h.level === 2).length === 1
    && s.logHistory.some(x => /^발전 어빌리티 【신비】/.test(x.text || '')), { da: s.devAbilities, h: s.devAbilityHistory });
});

R.finish('w1_chance_test');
