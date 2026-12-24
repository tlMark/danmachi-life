// F1D4A D-9 개종 1년 규칙 시험(설계 D-CONVERSION_1Y r3 §10 CY-1 ~ CY-10 · CY-L, 사용자 결정 R3-1 ~ R3-6 가 · 구현 착수 승인 2026-12-02).
// 표기: [합성] 상태 · 전이 기록을 시험이 직접 만든다(실제 생애에서 도달한 상태가 아님). 표시 · 선택은 실제 EVENTS · nextYear · showEvent · choose 를 쓴다.
//       [정적] 소스 검사. [실제 진행] 하네스(test_runner.js)를 임시 사본에서 실제 생애로 돌린다(CY-L2: 변이 사본, 결과는 판정용이며 통계로 쓰지 않는다).
//       실제 생애 결과 불변 여부는 tr · digest10 · 48k 비교에서 따로 판정한다.
// QA r3 참고 반영: ① P-3 카드 보류(추가 난수 0 · 표지 유지 · 다음 해 재표시 · 같은 해 중복 기록 0) — CY-3 · CY-3d
//                  ② recovered_* 합성 기록: 단순 복구(같은 신)와 보유 신이 바뀌는 복구를 따로 입력 — CY-1g · CY-1h
//                  ③ conversion_1y_late 가 하네스 실패로 이어짐 — CY-L1 · CY-L2
// 사용: node tests/d9_conversion_1y_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const { makeCtx, makeReporter, setAge, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const fam = (T, id) => T.G('gachaData').familias.find(f => f.id === id);
const ROOT = path.resolve(__dirname, '..');

// ── 합성 전이 기록 ──
const grant = (age, h) => ({ age, from: 'none', to: 'active', holderFrom: null, holderTo: h, cause: 'grant' });
const drop = (age, h) => ({ age, from: 'active', to: 'unbound', holderFrom: h, holderTo: null, cause: 'drop_familia' });
const rejoin = (age, h) => ({ age, from: 'unbound', to: 'active', holderFrom: null, holderTo: h, cause: 'legacy_rejoin' });
const sealGR = (age, h) => ({ age, from: 'active', to: 'sealed', holderFrom: h, holderTo: null, cause: 'god_returned' });
const regrant = (age, h) => ({ age, from: 'sealed', to: 'active', holderFrom: null, holderTo: h, cause: 'regrant', reason: 'god_returned' });
const clearF = (age, h) => ({ age, from: 'active', to: 'sealed', holderFrom: h, holderTo: null, cause: 'clear_falna_only' });
const rejected = (age, from, h) => ({ age, from, to: 'active', holderFrom: null, holderTo: h, cause: 'rejected', reason: 'x' });

function fresh(T, age = 30) {
  T.G('startLife()'); const s = T.S(); setAge(s, age); s.hp = 100; s.job = 'merchant';
  s.flags = s.flags.filter(f => !['falna', 'falna_declined', 'adventurer', 'supporter'].includes(f));
  s.familia = null; s.familiaHistory = []; s.falnaHistory = []; s.nextMembershipId = 1; s.falnaAt = null; s.familiaAt = null; s.falnaOfferPending = null;
  s.falnaTransitions = []; s.conversionPending = null; s.syncBaseline = null; s.currentEventId = null; s.pendingFollowup = null; s.level = 1;
  T.G("document.getElementById('choices').innerHTML = ''");
  return s;
}
const sync = (T, s) => { s.falnaState = T.G('deriveFalnaState()'); s.falnaHolder = T.G('deriveFalnaHolder()'); };
// [합성] unbound(주신 허락 탈퇴) — 마지막 보유 신 lastH, 전이 기록 tr
function unbound(T, lastH, tr, age = 30) {
  const s = fresh(T, age); s.flags.push('falna'); s.falnaHistory = [{ familiaId: lastH, at: 15, membershipIndex: 0 }];
  s.familiaHistory = [{ id: 1, familiaId: lastH, label: fam(T, lastH).label, joinedAt: 15, leftAt: age, leftReason: 'left', role: 'member', falnaAt: 15 }]; s.nextMembershipId = 2;
  s.conversionPending = { since: age, fromFamiliaId: lastH, reason: 'left' }; s.falnaTransitions = tr; sync(T, s); return s;
}
// [합성] active 단원 — 보유 신 h
function active(T, h, tr, age = 30) {
  const s = fresh(T, age); s.flags.push('falna'); s.familia = fam(T, h); T.G("setJob('adventurer')");
  s.familiaHistory = [{ id: 1, familiaId: h, label: s.familia.label, joinedAt: 15, leftAt: null, leftReason: null, role: 'member', falnaAt: 15 }]; s.nextMembershipId = 2;
  s.falnaHistory = [{ familiaId: h, at: 15, membershipIndex: 0 }]; s.levelHistory = [{ age: 15, kind: 'falna', from: 0, to: 1 }]; s.potential = 0;
  s.falnaTransitions = tr; sync(T, s); return s;
}
// [합성] sealed(팔나 이력 있음 · 무소속) — 마지막 보유 신 lastH
function sealed(T, lastH, tr, age = 30) {
  const s = fresh(T, age); s.falnaHistory = [{ familiaId: lastH, at: 15, membershipIndex: 0 }];
  s.familiaHistory = [{ id: 1, familiaId: lastH, label: fam(T, lastH).label, joinedAt: 15, leftAt: age, leftReason: 'left', role: 'member', falnaAt: 15 }]; s.nextMembershipId = 2;
  s.conversionPending = { since: age, fromFamiliaId: lastH, reason: 'sealed_other' }; s.falnaTransitions = tr; sync(T, s); return s;
}
const L = T => T.G('lastConversionAge()');
const lastTr = s => s.falnaTransitions[s.falnaTransitions.length - 1];
const logHas = (s, text) => (s.logHistory || []).filter(x => x.text === text).length;
const W1 = '개종한 지 아직 1년이 지나지 않아, 다른 신의 권속이 될 수 없었다.';
const W2 = '새 주신은 개종 뒤 1년이 지나야 팔나를 새길 수 있다며 때를 기다리자고 했다.';
const W3 = '개종한 지 1년이 지나지 않아 새 주신의 팔나를 받지 못하고 봉인된 채 남았다.';

test('CY-1 [합성] lastConversionAge · conversionBlocked 표(전이 기록 주입)', () => {
  const T = makeCtx(); const s = fresh(T, 30);
  const cases = [
    ['a 빈 기록', [], null],
    ['b 최초 수여만', [grant(15, 'loki')], null],
    ['c 같은 신 복귀(R3-3)', [grant(15, 'loki'), drop(20, 'loki'), rejoin(21, 'loki')], null],
    ['d 탈퇴 뒤 다른 신 재입단(P-2)', [grant(15, 'loki'), drop(20, 'loki'), rejoin(21, 'hermes')], 21],
    ['e rejected 기록 무시', [grant(15, 'loki'), rejected(22, 'unbound', 'hermes')], null],
    ['f 개종 두 번 → 마지막', [grant(15, 'loki'), drop(18, 'loki'), rejoin(19, 'hermes'), drop(24, 'hermes'), rejoin(26, 'freya')], 26],
    ['g recovered 단순 복구(보유 신 같음 — 입력: unbound→active holderTo = 직전 보유 신 loki)', [grant(15, 'loki'), drop(20, 'loki'), { age: 22, from: 'unbound', to: 'active', holderFrom: null, holderTo: 'loki', cause: 'recovered_after_exception' }], null],
    ['h recovered 보유 신 변경(입력: unbound→active holderTo = hermes ≠ loki)', [grant(15, 'loki'), drop(20, 'loki'), { age: 22, from: 'unbound', to: 'active', holderFrom: null, holderTo: 'hermes', cause: 'recovered_after_exception' }], 22],
    ['i P-3 봉인 뒤 다른 신 수여(grant 원인이어도 from sealed)', [grant(15, 'loki'), clearF(20, 'loki'), { age: 23, from: 'sealed', to: 'active', holderFrom: null, holderTo: 'freya', cause: 'grant' }], 23],
    ['j P-4 active→active 갈아타기', [grant(15, 'loki'), { age: 27, from: 'active', to: 'active', holderFrom: 'loki', holderTo: 'ares', cause: 'legacy_auto_convert' }], 27]
  ];
  for (const [name, tr, want] of cases) { s.falnaTransitions = tr; check('CY-1' + name + ' → ' + want, L(T) === want, L(T)); }
  // P-1 상수 3값(C1Y-4 처리값, 시험에서만 바꿈)
  const p1 = [grant(15, 'loki'), sealGR(28, 'loki'), regrant(28, 'hermes')];
  for (const [v, want] of [['exempt_no_clock', null], ['exempt_clock', 28], ['same', 28]]) {
    T.G(`CONVERSION_1Y.godReturn = ${J(v)}`); s.falnaTransitions = p1;
    check('CY-1k P-1 ' + v + ' → ' + want, L(T) === want, L(T));
  }
  T.G("CONVERSION_1Y.godReturn = 'exempt_no_clock'");
  // P-1 뒤 보유 신 추적: 송환 뒤 hermes 가 보유 신이 되므로 hermes 로 돌아오는 것은 개종 아님
  s.falnaTransitions = p1.concat([drop(29, 'hermes'), rejoin(29, 'hermes')]);
  check('CY-1l P-1(exempt_no_clock) 뒤 같은 신 복귀 → null · lastHolder hermes', L(T) === null && T.G('conversionClock().lastHolder') === 'hermes');
  check('CY-1m 구현값 = exempt_clock(C1Y-4 나, 사용자 결정 2026-12-02 · DECISION_LOG v45)', makeCtx().G('CONVERSION_1Y.godReturn') === 'exempt_clock');
  // 1년 경계(C1Y-3 가): 실제 나이(S.age)만 쓴다
  s.falnaTransitions = [grant(15, 'loki'), drop(20, 'loki'), rejoin(30, 'hermes')];
  setAge(s, 30); check('CY-1n S.age − L = 0 → 막힘', T.G('conversionBlocked()') === true);
  setAge(s, 31); check('CY-1o S.age − L = 1 → 허용', T.G('conversionBlocked()') === false);
  setAge(s, 30); s.physicalAge = 99; s.phase = 99; check('CY-1p 육체 나이를 바꿔도 실제 나이로 판정(막힘 유지)', T.G('conversionBlocked()') === true);
  setAge(s, 31); s.physicalAge = 30; s.phase = 30; check('CY-1q 육체 나이가 L 과 같아도 실제 나이 31 → 허용', T.G('conversionBlocked()') === false);
  const c0 = T.calls(); T.G('lastConversionAge(); conversionBlocked(); grantWouldConvert(); falnaGrantBlocked()'); check('CY-1r 계산 함수 난수 0', T.calls() === c0);
});

test('CY-2 [합성] P-2 탈퇴 뒤 재입단: 같은 해 거부(난수 0 · 상태 불변 · 기록 · 연표) → 다음 해 허용', () => {
  for (const route of ['roll', 'scout', 'self_apply']) {
    const T = makeCtx(); const s = unbound(T, 'hermes', [grant(15, 'loki'), drop(20, 'loki'), rejoin(30, 'hermes'), drop(30, 'hermes')]);
    T.G("S.application = GameCore.Recruit.newApplicationState()");
    const keys = ['falnaState', 'falnaHolder', 'familia', 'conversionPending', 'familiaHistory', 'application', 'job', 'falnaHistory', 'level', 'abil', 'residence', 'location', 'relations', 'flags', 'valis', 'potential', 'excelia'];
    const pre = J(keys.map(k => s[k])), n0 = s.falnaTransitions.length, c0 = T.calls();
    const r = route === 'roll' ? T.G("rollFamilia(undefined, rollModeFor('roll'))") : T.G(`applyRecruit({ route: ${J(route)} })`);
    const t = lastTr(s);
    // scout(직접 경로)는 기존 계약상 applyRecruit 가 항상 true 를 돌려준다(script.js applyRecruit 직접 경로). 입단 여부는 소속으로 본다.
    check(`CY-2a ${route} 입단 안 됨(${route === 'scout' ? '직접 경로 반환값 true 는 기존 계약' : '반환 false'}) · 난수 0`, (route === 'scout' ? r === true : r === false) && !s.familia && T.calls() === c0, { r, rng: T.calls() - c0 });
    check(`CY-2b ${route} 거부 기록 1건 reason conversion_1y · via rejoin · mode legacy_rejoin`, s.falnaTransitions.length === n0 + 1 && t.cause === 'rejected' && t.reason === 'conversion_1y' && t.via === 'rejoin' && t.mode === 'legacy_rejoin', t);
    check(`CY-2c ${route} 상태 목록 불변(소속 · 팔나 · 지원 기록 · 직업 · 능력치 · 거주 · 관계)`, J(keys.map(k => s[k])) === pre);
    check(`CY-2d ${route} 연표 W-1 1줄`, logHas(s, W1) === 1);
    setAge(s, 31); const c1 = T.calls();
    if (route === 'self_apply') { T.G("rollFamilia('freya', rollModeFor('roll'))"); } else T.G(route === 'roll' ? "rollFamilia(undefined, rollModeFor('roll'))" : `applyRecruit({ route: ${J(route)} })`);
    check(`CY-2e ${route} 다음 해(31) 재입단 → active · 난수 사용`, s.familia && T.G('deriveFalnaState()') === 'active' && T.calls() > c1, { f: s.familia && s.familia.id, st: T.G('deriveFalnaState()') });
  }
  // 1년 규칙과 무관한 기존 거부 기록 모양은 그대로(reason 키 없음)
  const T = makeCtx(); const s = fresh(T, 30); s.falnaHistory = []; T.G("rollFamilia(undefined, 'legacy_rejoin')");
  const t = lastTr(s); check('CY-2f 기존 가드 거부(none 상태의 legacy_rejoin) 기록에 reason · via 키 없음', t.cause === 'rejected' && !('reason' in t) && !('via' in t), t);
});

test('CY-3 [합성] P-3 봉인 뒤 입단 허용 → 수여 카드 보류(표지 유지 · 난수 0 · 기록 1) → 다음 해 카드 → 수여', () => {
  const T = makeCtx(); const s = sealed(T, 'hermes', [grant(15, 'loki'), drop(18, 'loki'), rejoin(30, 'hermes'), clearF(30, 'hermes')]);
  const c0 = T.calls(); T.G("rollFamilia('freya', rollModeFor('roll'))");
  check('CY-3a 입단 허용(R3-1 가): 소속 freya · 상태 sealed 그대로', s.familia && s.familia.id === 'freya' && T.G('deriveFalnaState()') === 'sealed', { f: s.familia && s.familia.id });
  check('CY-3a 입단은 기존 난수 그대로 소비(falnaAt 1회)', T.calls() - c0 === 1, T.calls() - c0);
  s.falnaAt = 30; T.G('markFalnaDue()');
  const pend = J(s.falnaOfferPending);
  check('CY-3b 수여 대기 표지 = freya · falnaGrantBlocked 참', s.falnaOfferPending && s.falnaOfferPending.familiaId === 'freya' && T.G('falnaGrantBlocked()') === true);
  const c1 = T.calls(), n1 = s.falnaTransitions.length;
  const ready = T.G('falnaOfferReady()');
  check('CY-3c falnaOfferReady 거짓 · 난수 0 · 표지 유지', ready === false && T.calls() === c1 && J(s.falnaOfferPending) === pend);
  const t = lastTr(s);
  check('CY-3d 거부 기록 1건(from sealed · to active · reason conversion_1y · via falna_offer · holder null)', s.falnaTransitions.length === n1 + 1 && t.from === 'sealed' && t.to === 'active' && t.cause === 'rejected' && t.reason === 'conversion_1y' && t.via === 'falna_offer' && t.holderTo === null && t.age === 30, t);
  check('CY-3e 연표 W-2 1줄', logHas(s, W2) === 1);
  // nextYear: 30세(시작 단계)에서 카드 보류 → 31세 사건 표시 단계에서 카드
  T.G('nextYear()');
  check('CY-3f 다음 해(31) 결정 카드 표시 · 표지 유지', s.age === 31 && s.currentEventId === 'falna_offer' && s.falnaOfferPending && s.falnaOfferPending.familiaId === 'freya', { age: s.age, ev: s.currentEventId });
  check('CY-3g 30세 거부 기록 · 연표는 여전히 1건(시작 단계 재판정에서 중복 없음)', s.falnaTransitions.filter(x => x.reason === 'conversion_1y').length === 1 && logHas(s, W2) === 1);
  T.G("choose(EVENTS.find(e => e.id === 'falna_offer').choices[0])");
  const g = lastTr(s);
  check('CY-3h 받는다 → active · 보유 신 freya · 전이 sealed→active grant · 표지 null', T.G('deriveFalnaState()') === 'active' && s.falnaHolder === 'freya' && g.from === 'sealed' && g.to === 'active' && g.cause === 'grant' && s.falnaOfferPending === null, g);
  check('CY-3i 이 수여는 개종으로 셈(L = 31)', L(T) === 31);
  // 대조: 직전 개종이 1년 넘게 지났으면 보류 없이 바로 카드(기록 0)
  const T2 = makeCtx(); const s2 = sealed(T2, 'hermes', [grant(15, 'loki'), drop(18, 'loki'), rejoin(28, 'hermes'), clearF(30, 'hermes')]);
  T2.G("rollFamilia('freya', rollModeFor('roll'))"); s2.falnaAt = 30; T2.G('markFalnaDue()'); const c2 = T2.calls(); T2.G('nextYear()');
  check('CY-3j 대조(L=28): 같은 해 30 에 카드 · 거부 기록 0 · 난수 0', s2.age === 30 && s2.currentEventId === 'falna_offer' && !s2.falnaTransitions.some(x => x.reason === 'conversion_1y') && T2.calls() === c2);
  // 대조: 이전 보유 신에게 다시 받는 경우(같은 신)는 개종 아님 → 보류 없음
  const T3 = makeCtx(); const s3 = sealed(T3, 'hermes', [grant(15, 'loki'), drop(18, 'loki'), rejoin(30, 'hermes'), clearF(30, 'hermes')]);
  T3.G("rollFamilia('hermes', rollModeFor('roll'))"); s3.falnaAt = 30; T3.G('markFalnaDue()');
  check('CY-3k 같은 신(hermes) 재수여는 보류 없음(grantWouldConvert 거짓)', T3.G('grantWouldConvert()') === false && T3.G('falnaOfferReady()') === true);
});

test('CY-3d [합성] 같은 해 두 번 판정(성찰 복귀 경로 포함)에도 거부 기록 · 연표 1건', () => {
  const T = makeCtx(); const s = sealed(T, 'hermes', [grant(15, 'loki'), drop(18, 'loki'), rejoin(30, 'hermes'), clearF(30, 'hermes')]);
  T.G("rollFamilia('freya', rollModeFor('roll'))"); s.falnaAt = 30; T.G('markFalnaDue()');
  T.G('falnaOfferReady()'); T.G('falnaOfferReady()');
  // 성찰 카드 복귀(reflectionResume): 나이 증가 없이 사건 표시 단계로 → 같은 나이 재판정
  T.G('reflectionResume = { gen: lifeGen, skipped: 0 }'); const c0 = T.calls(); T.G('nextYear()');
  check('CY-3d-a 같은 나이 30 유지 · 카드 미표시(사건 추첨으로 진행)', s.age === 30 && s.currentEventId !== 'falna_offer', { age: s.age, ev: s.currentEventId });
  check('CY-3d-b 거부 기록 1건 · 연표 W-2 1줄 · 표지 유지', s.falnaTransitions.filter(x => x.reason === 'conversion_1y').length === 1 && logHas(s, W2) === 1 && s.falnaOfferPending && s.falnaOfferPending.familiaId === 'freya');
  // 보류가 쓰는 난수 = 0: 같은 상태에서 1년 규칙만 없는 사본(변이)과 nextYear 난수 소비가 같다
  const mk = patch => { const X = makeCtx(patch ? { patch } : {}); const y = sealed(X, 'hermes', [grant(15, 'loki'), drop(18, 'loki'), rejoin(30, 'hermes'), clearF(30, 'hermes')]);
    X.G("rollFamilia('freya', rollModeFor('roll'))"); y.falnaAt = 30; X.G('markFalnaDue()'); y.falnaOfferPending = null; X.G('reflectionResume = { gen: lifeGen, skipped: 0 }'); const a = X.calls(); X.G('nextYear()'); return X.calls() - a; };
  const withRule = (() => { const X = makeCtx(); const y = sealed(X, 'hermes', [grant(15, 'loki'), drop(18, 'loki'), rejoin(30, 'hermes'), clearF(30, 'hermes')]);
    X.G("rollFamilia('freya', rollModeFor('roll'))"); y.falnaAt = 30; X.G('markFalnaDue()'); X.G('reflectionResume = { gen: lifeGen, skipped: 0 }'); const a = X.calls(); X.G('nextYear()'); return X.calls() - a; })();
  check('CY-3d-c 보류된 해의 난수 소비 = 표지가 없는 같은 상태의 해(추가 난수 0)', withRule === mk(null), { withRule, noMarker: mk(null) });
});

test('CY-4 [합성] applyFalnaChoice 직접 호출 방어(accept · request): 상태 · 표지 · flags 불변', () => {
  for (const kind of ['accept', 'request']) {
    const T = makeCtx(); const s = sealed(T, 'hermes', [grant(15, 'loki'), drop(18, 'loki'), rejoin(30, 'hermes'), clearF(30, 'hermes')]);
    T.G("rollFamilia('freya', rollModeFor('roll'))"); s.falnaAt = 30; T.G('markFalnaDue()');
    if (kind === 'request') { s.falnaOfferPending = null; s.flags.push('falna_declined'); }
    const pre = snap(s), c0 = T.calls();
    const r = T.G(`applyFalnaChoice(${J(kind)})`);
    check(`CY-4 ${kind} → false · S 전체 불변 · 난수 0 · 진단 falna_choice_conversion_1y`, r === false && snap(s) === pre && T.calls() === c0 && T.G("followupDiagLog.some(d => d.event === 'falna_choice_conversion_1y' && d.kind === " + J(kind) + ')'));
  }
});

test('CY-5 [합성] 막힌 동안 falna_request 후보 제외, 안 막히면 후보 포함(후보 목록은 격리 사본 노출 패치로 읽음)', () => {
  const patch = [['script.js', "const e = getRandomItemByWeight([...pool, { w: 5, none: true }], 'w');", "globalThis.__pool = pool.map(x => x.id); const e = getRandomItemByWeight([...pool, { w: 5, none: true }], 'w');"]];
  const run = convAge => { const T = makeCtx({ patch }); const s = sealed(T, 'hermes', [grant(15, 'loki'), drop(18, 'loki'), rejoin(convAge, 'hermes'), clearF(30, 'hermes')]);
    T.G("rollFamilia('freya', rollModeFor('roll'))"); s.falnaOfferPending = null; s.falnaAt = null; s.flags.push('falna_declined');
    T.G('reflectionResume = { gen: lifeGen, skipped: 0 }'); T.G('nextYear()'); return { pool: T.G('globalThis.__pool') || [], blocked: T.G('falnaGrantBlocked()') }; };
  const a = run(30), b = run(28);
  check('CY-5a 막힘(L=30, 나이 30): falna_request 후보 아님', a.blocked === true && !a.pool.includes('falna_request'), a);
  check('CY-5b 안 막힘(L=28): falna_request 후보', b.blocked === false && b.pool.includes('falna_request'), b);
  const src = makeCtx().G('nextYear.toString()');
  check('CY-5c [정적] nextYear 후보 거르기에 falna_request · falnaGrantBlocked 검사 1곳', (src.match(/e\.id === 'falna_request' && falnaGrantBlocked\(\)/g) || []).length === 1);
});

test('CY-6 [합성] P-1 신의 송환 재수여: 처리값 3가지(시험에서만 바꿈)', () => {
  const trBlocked = () => [grant(15, 'hestia'), drop(20, 'hestia'), rejoin(30, 'loki')];   // 30세에 loki 로 개종 → 같은 해 신의 송환
  for (const v of ['exempt_no_clock', 'exempt_clock', 'same']) {
    const T = makeCtx(); T.G(`CONVERSION_1Y.godReturn = ${J(v)}`); const s = active(T, 'loki', trBlocked());
    const c0 = T.calls(); T.G("apply({ godReturn: 'regrant' })"); const used = T.calls() - c0;
    const causes = s.falnaTransitions.slice(3).map(x => x.cause + (x.reason ? ':' + x.reason : ''));
    if (v === 'same') {
      check('CY-6 same: 후보 선택 전 거부(난수 0) · 봉인 유지 · 거부 기록 via god_return · 연표 W-3', used === 0 && T.G('deriveFalnaState()') === 'sealed' && !s.familia && s.conversionPending && s.conversionPending.reason === 'god_returned'
        && J(causes) === J(['god_returned', 'rejected:conversion_1y']) && lastTr(s).via === 'god_return' && logHas(s, W3) === 1, { used, causes });
    } else {
      check(`CY-6 ${v}: 검사 없음 → 재수여(후보 선택 난수 1) · active · 거부 기록 0`, used === 1 && T.G('deriveFalnaState()') === 'active' && s.familia && s.familia.id !== 'loki' && !s.falnaTransitions.some(x => x.reason === 'conversion_1y'), { used, causes });
      check(`CY-6 ${v}: 시계 L = ${v === 'exempt_clock' ? '30(P-1 포함)' : '30(직전 P-2, P-1 제외)'}`, L(T) === 30);
    }
  }
  // same · 안 막힘(L=29, 나이 30) → 재수여
  const T = makeCtx(); T.G("CONVERSION_1Y.godReturn = 'same'"); const s = active(T, 'loki', [grant(15, 'hestia'), drop(20, 'hestia'), rejoin(29, 'loki')]);
  T.G("apply({ godReturn: 'regrant' })");
  check('CY-6 same · L=29: 재수여 · L = 30(P-1 포함)', T.G('deriveFalnaState()') === 'active' && L(T) === 30);
  // exempt_no_clock 뒤 같은 해 다른 개종은 막히지 않는다(P-1 은 시계에 안 들어감) / exempt_clock 이면 막힌다
  for (const [v, want] of [['exempt_no_clock', false], ['exempt_clock', true]]) {
    const X = makeCtx(); X.G(`CONVERSION_1Y.godReturn = ${J(v)}`); const y = active(X, 'loki', [grant(15, 'loki')]);
    X.G("apply({ godReturn: 'regrant' })"); X.G("apply({ dropFamilia: true })");
    check(`CY-6 ${v}: 송환 재수여 뒤 같은 해 탈퇴 → 재입단 막힘 = ${want}`, X.G('conversionBlocked()') === want && X.G("rollModeAllowed('legacy_rejoin')") === !want, { st: X.G('deriveFalnaState()'), cp: y.conversionPending });
  }
});

test('CY-7 [합성] P-4 rebind 거부(현재 사건 데이터에서는 도달 없음)', () => {
  const T = makeCtx(); const s = active(T, 'hermes', [grant(15, 'loki'), drop(20, 'loki'), rejoin(30, 'hermes')]);
  const c0 = T.calls(), pre = J([s.familia.id, s.falnaHolder, s.familiaHistory]);
  const r = T.G("rollFamilia(undefined, rollModeFor('rebind'))");
  check('CY-7a false · 난수 0 · 소속 · 보유 신 불변 · 거부 기록 via rebind', r === false && T.calls() === c0 && J([s.familia.id, s.falnaHolder, s.familiaHistory]) === pre && lastTr(s).reason === 'conversion_1y' && lastTr(s).via === 'rebind' && logHas(s, W1) === 1);
  setAge(s, 31); const c1 = T.calls(); T.G("rollFamilia(undefined, rollModeFor('rebind'))");
  check('CY-7b 다음 해 rebind 허용(난수 사용)', T.calls() > c1);
  const ev = fs.readFileSync(path.join(ROOT, 'events.js'), 'utf8');
  check('CY-7c [정적] events.js 에 familia: \'rebind\' 사용 0', !/familia:\s*'rebind'/.test(ev));
});

test('CY-8 [합성 · 예외 주입] 후속 선택 안 개종 → 예외 롤백 → 개종 기록이 사라져 같은 해 개종 허용', () => {
  const T = makeCtx(); T.G('startLife()');
  T.G(`document.getElementById('choices').innerHTML = ''; S.currentEventId = null; globalThis.__hook = null;
    FOLLOWUP_KINDS.t_kind = { prompt: '시험', options: () => [{ id: 'go', label: '간다' }, { id: 'stay', label: '머문다', stay: true }],
      resolve: (S, id) => { if (globalThis.__hook) globalThis.__hook(S); throw new Error('boom'); } };
    globalThis.__applyOrig = apply;
    apply = function (fx) { const r = globalThis.__applyOrig(fx); if (fx && fx.__followup) createFollowup(fx.__followup, { tag: 'x' }); return r; };
    globalThis.__ev = { id: 't_ev', text: '시험 사건', choices: [{ label: 'a', text: '결과', fx: { bond: 0, __followup: 't_kind' } }] };`);
  T.G('showEvent(globalThis.__ev)'); T.G('choose(globalThis.__ev.choices[0])');
  const s = T.S(); const pf = s.pendingFollowup;
  Object.assign(s, { age: 30, chronologicalAge: 30, phase: 30, physicalAge: 30 });
  s.flags = s.flags.filter(f => f !== 'falna').concat(['falna']); s.familia = null; s.falnaHistory = [{ familiaId: 'loki', at: 15, membershipIndex: 0 }];
  s.familiaHistory = [{ id: 1, familiaId: 'loki', label: fam(T, 'loki').label, joinedAt: 15, leftAt: 25, leftReason: 'left', role: 'member', falnaAt: 15 }]; s.nextMembershipId = 2;
  s.conversionPending = { since: 25, fromFamiliaId: 'loki', reason: 'left' }; s.falnaTransitions = [grant(15, 'loki'), drop(25, 'loki')]; s.syncBaseline = null; sync(T, s);
  T.G("globalThis.__hook = S => { rollFamilia('hermes', 'legacy_rejoin'); globalThis.__blockedInside = conversionBlocked(); };");
  let err = null; try { T.G("chooseFollowup('go')"); } catch (e) { err = e; }
  check('CY-8a 예외 전파 · 정지 · 롤백 ok', !!err && T.G('progressHalted') === true && T.G('lastRollbackReport').rollback === 'ok', String(err));
  check('CY-8b 후속 선택 안에서는 개종 성공 → 막힘 참(대조)', T.G('globalThis.__blockedInside') === true);
  check('CY-8c 롤백 뒤 전이 기록 원복(2건) · 같은 해 개종 막힘 거짓', s.falnaTransitions.length === 2 && T.G('lastConversionAge()') === null && T.G('conversionBlocked()') === false, s.falnaTransitions.map(x => x.cause));
  check('CY-8d 정지 중이라 입단 입구는 아무것도 하지 않음(E-3 ②)', T.G("rollFamilia('freya', 'legacy_rejoin')") === undefined && s.falnaTransitions.length === 2 && !s.familia);
  void pf;
});

test('CY-9 [합성] 정지 가드 중 진입: 아무것도 하지 않음', () => {
  const T = makeCtx(); const s = sealed(T, 'hermes', [grant(15, 'loki'), drop(18, 'loki'), rejoin(30, 'hermes'), clearF(30, 'hermes')]);
  T.G("rollFamilia('freya', rollModeFor('roll'))"); s.falnaAt = 30; T.G('markFalnaDue()');
  T.G('progressHalted = true'); const pre = snap(s), c0 = T.calls();
  T.G('nextYear()'); T.G("rollFamilia(undefined, 'legacy_rejoin')"); T.G("applyGodReturn('regrant')"); T.G("completeConversion('loki', 'x')");
  check('CY-9 nextYear · rollFamilia · applyGodReturn · completeConversion → S 전체 불변 · 난수 0', snap(s) === pre && T.calls() === c0);
});

test('CY-10 [합성 · 실제 진행] 최초 수여 · 신생아 대조군 · 비모험자는 영향 없음', () => {
  const T = makeCtx(); const s = fresh(T, 20); s.falnaTransitions = [];
  T.G("rollFamilia('loki', rollModeFor('roll'))"); s.falnaAt = 20; T.G('markFalnaDue()');
  check('CY-10a 최초 수여(none): grantWouldConvert 거짓 · 카드 준비 참', T.G('grantWouldConvert()') === false && T.G('falnaOfferReady()') === true);
  // none 상태에 개종 기록을 억지로 넣어도(합성) 최초 입단 모드 · 신생아 대조군 판정은 1년 규칙을 보지 않는다
  const T2 = makeCtx(); const s2 = fresh(T2, 30); s2.falnaTransitions = [grant(15, 'loki'), drop(20, 'loki'), rejoin(30, 'hermes')];
  check('CY-10b initial_join 판정은 1년 규칙과 무관', T2.G("rollModeAllowed('initial_join')") === true && T2.G("rollModeBlockReason('initial_join')") === null && T2.G("rollModeBlockReason('newborn_control')") === null && T2.G("rollModeBlockReason('legacy_sealed_join')") === null);
  const A = makeCtx().G('EVENT_AREA');
  check('CY-10c [정적] 팔나 카드 사건 지역 surface 그대로(비모험자 던전 사건 노출 변화 없음)', J(A.falna_offer) === '["surface"]' && J(A.falna_request) === '["surface"]');
  // [실제 진행] 새 생애 3개를 자동으로 끝까지: 전이 기록에 conversion_1y 거부가 없고 계산 함수가 예외 없이 돈다
  const T3 = makeCtx({ seed: 777 }); let lives = 0, rej = 0, err = 0;
  for (let i = 0; i < 3; i++) {
    T3.G('startLife()'); let guard = 0;
    while (!T3.S().cause && guard++ < 400) {
      const b = T3.buttons().filter(x => typeof x.onclick === 'function');
      try { if (b.length) b[0].onclick(); else T3.G('nextYear()'); T3.G('lastConversionAge(); conversionBlocked()'); } catch (e) { err++; break; }
    }
    lives++; rej += (T3.S().falnaTransitions || []).filter(x => x.reason === 'conversion_1y').length;
  }
  check('CY-10d [실제 진행] 3생애 자동 진행: 예외 0 · conversion_1y 거부 0', lives === 3 && err === 0 && rej === 0, { lives, err, rej });
});

test('CY-L1 [합성] 늦은 지점 방어: completeConversion 에 막힌 상태로 도달 → 거부 · syncInvariantLog conversion_1y_late · 상태 불변', () => {
  const T = makeCtx(); const s = unbound(T, 'hermes', [grant(15, 'loki'), drop(20, 'loki'), rejoin(30, 'hermes'), drop(30, 'hermes')]);
  const pre = snap(s, ['falnaTransitions']), n0 = T.G('syncInvariantLog.length'), c0 = T.calls();
  const r = T.G("completeConversion('freya', 'test')");
  const logs = T.G('syncInvariantLog').slice(n0).map(x => x.kind);
  check('CY-L1a false · 난수 0 · 거부 기록 reason conversion_1y_late', r === false && T.calls() === c0 && lastTr(s).cause === 'rejected' && lastTr(s).reason === 'conversion_1y_late', lastTr(s));
  check('CY-L1b syncInvariantLog = [conversion_1y_late]', J(logs) === J(['conversion_1y_late']), logs);
  check('CY-L1c 전이 기록 외 S 불변(소속 · 팔나 · 이력)', snap(s, ['falnaTransitions']) === pre);
  // 같은 신(hermes)으로 돌아가는 경우는 개종 아님 → 늦은 검사 없이 진행
  const T2 = makeCtx(); unbound(T2, 'hermes', [grant(15, 'loki'), drop(20, 'loki'), rejoin(30, 'hermes'), drop(30, 'hermes')]);
  const n2 = T2.G('syncInvariantLog.length'); const r2 = T2.G("completeConversion('hermes', 'test')");
  check('CY-L1d 같은 신 복귀는 늦은 검사 대상 아님(성공)', r2 === true && T2.G('syncInvariantLog').length === n2);
  // P-1(god_returned) 은 exempt 값에서 늦은 검사 대상 아님 / same 이면 대상
  const T3 = makeCtx(); const s3 = sealed(T3, 'hermes', [grant(15, 'loki'), drop(20, 'loki'), rejoin(30, 'hermes'), sealGR(30, 'hermes')]); s3.conversionPending.reason = 'god_returned';
  check('CY-L1e 구현값 exempt_clock(C1Y-4 나): god_returned 재수여는 통과(P-1 자체는 예외)', T3.G("completeConversion('freya', 'god_returned')") === true);
  const T4 = makeCtx(); T4.G("CONVERSION_1Y.godReturn = 'same'"); const s4 = sealed(T4, 'hermes', [grant(15, 'loki'), drop(20, 'loki'), rejoin(30, 'hermes'), sealGR(30, 'hermes')]); s4.conversionPending.reason = 'god_returned';
  check('CY-L1f same: god_returned 재수여도 늦은 검사 → 거부', T4.G("completeConversion('freya', 'god_returned')") === false && T4.G("syncInvariantLog.some(x => x.kind === 'conversion_1y_late')"));
});

test('CY-L2 [실제 진행 · 변이 사본] conversion_1y_late 가 하네스(test_runner.js) 실패로 이어진다(QA r3 참고 3)', () => {
  // 임시 사본에서만: 처리값 same + applyGodReturn 의 이른 검사 제거 + conversionBlocked 항상 참 → 실제 생애의 신의 송환 재수여가 늦은 검사에 걸린다.
  const run = (mutate) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'd9late-'));
    for (const rel of ['data.js', 'events.js', 'script.js', 'core', 'test_runner.js', 'index.html', 'style.css', 'tests/lib']) { if (fs.existsSync(path.join(ROOT, rel))) { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.cpSync(path.join(ROOT, rel), path.join(d, rel), { recursive: true }); } }
    if (mutate) {
      const f = path.join(d, 'script.js'); let src = fs.readFileSync(f, 'utf8');
      const subs = [["const CONVERSION_1Y = { godReturn: 'exempt_clock' };", "const CONVERSION_1Y = { godReturn: 'same' };"],
        ["    if (CONVERSION_1Y.godReturn === 'same' && conversionBlocked()) { noteConversion1yRejected('god_return'); return true; }\n", ''],
        ['function conversionBlocked(s = S) { const L = lastConversionAge(s);', 'function conversionBlocked(s = S) { return true; const L = lastConversionAge(s);']];
      for (const [a, b] of subs) { if (src.split(a).length !== 2) throw new Error('변이 대상 1회 아님: ' + a.slice(0, 40)); src = src.replace(a, b); }
      fs.writeFileSync(f, src);
    }
    const r = spawnSync('node', [path.join(d, 'test_runner.js')], { cwd: d, encoding: 'utf8', env: { ...process.env, SIM_RUNS: '400', SIM_SEED: '20261104' }, maxBuffer: 64 << 20 });
    fs.rmSync(d, { recursive: true, force: true });
    const inv = (r.stdout.match(/invariantFailures: (.*)/) || [])[1] || '';
    return { status: r.status, lateCount: (inv.match(/sync:conversion_1y_late/g) || []).length, inv: inv.slice(0, 120) };
  };
  const base = run(false), mut = run(true);
  check('CY-L2a 무변이 사본 400생애: exit 0 · late 0', base.status === 0 && base.lateCount === 0, base);
  check('CY-L2b 변이 사본 400생애: exit 1 · invariantFailures 에 sync:conversion_1y_late', mut.status === 1 && mut.lateCount > 0, mut);
});

test('CY-S [정적] 개종 경로 호출자 목록 고정(설계 r3 §9) — 새 호출자가 생기면 실패', () => {
  const src = require('./lib_pt3e_approved.js').pt3eBlank(ROOT, fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8'));   // 2026-12-24 PT3-E 학구 진로(관문 꺼짐): SHA 확인한 블록은 빈 줄로 바꿔 세고, 블록 안의 호출은 pt3e_test PT3E-8 이 본다(의도적 시험 변경)
  // 최상위(들여쓰기 0) 함수 · 상수 선언을 소유자로 본다. 각 줄의 '  //' 뒤 주석은 뺀다.
  const lines = src.split('\n').map(l => l.replace(/\s\/\/.*$/, '').replace(/^\/\/.*$/, ''));
  const owner = name => { const re = new RegExp('\\b' + name + '\\('), res = []; let cur = null;
    for (const l of lines) { const m = l.match(/^(?:function\s+(\w+)|const\s+(\w+)\s*=|FOLLOWUP_KINDS\.(\w+)\s*=)/); if (m) cur = m[1] || m[2] || m[3];
      if (re.test(l) && !new RegExp('^function\\s+' + name + '\\(').test(l)) res.push(cur); }
    return res; };
  const sites = n => owner(n).filter(x => x !== n).sort();
  check('CY-S1 completeConversion 호출자 = [applyGodReturn]', J(sites('completeConversion')) === J(['applyGodReturn']), sites('completeConversion'));
  check('CY-S2 checkFalna 호출자 = [applyFalnaChoice ×2]', J(sites('checkFalna')) === J(['applyFalnaChoice', 'applyFalnaChoice']), sites('checkFalna'));
  check('CY-S3 rollFamilia 호출자 = applyRecruit ×3 · applyEffects ×1 · startLife ×1', J(sites('rollFamilia')) === J(['applyEffects', 'applyRecruit', 'applyRecruit', 'applyRecruit', 'startLife']), sites('rollFamilia'));
  const code = lines.join('\n');
  const toActive = (code.match(/pushFalnaTransition\(\{[^}]*to: 'active'/g) || []).length;
  check('CY-S4 pushFalnaTransition 에 to: \'active\' 를 직접 쓰는 자리 = 2(completeConversion 성공 · 1년 규칙 거부 기록)', toActive === 2, toActive);
  check('CY-S5 nextYear 카드 자리 2곳 모두 falnaOfferReady', (src.match(/falnaOfferReady\(\)\) \{ renderStats\(\)/g) || []).length === 2 && !/falnaOfferValid\(\)\) \{ renderStats\(\)/.test(src));
  check('CY-S6 rollModeAllowed = 기본 가드 && 1년 사유 없음', /function rollModeAllowed\(mode\) \{ return rollModeBaseAllowed\(mode\) && rollModeBlockReason\(mode\) === null; \}/.test(src));
  check('CY-S7 새 S 필드 없음: startLife · RBX 목록에 1년 규칙 필드 없음', !/lastConversionAge\s*[:=]/.test(src.replace(/const lastConversionAge = /, '')) && !/S\.lastConversion/.test(src));
  check('CY-S8 팔나 · 레벨업 공식 불변(feat < level · LEVELUP_ABIL 500)', /feat < level/.test(src) && makeCtx().G('LEVELUP_ABIL') === 500);
});

test('CY-M [변이] 검사 줄을 지운 사본에서 CY-2 · CY-3 가 실패한다', () => {
  const muts = [
    ['P-2 검사 제거', 'script.js', "    if ((mode === 'legacy_rejoin' || mode === 'legacy_rebind') && rollModeBaseAllowed(mode) && conversionBlocked()) return 'conversion_1y';\n", '', 'CY-2'],
    ['카드 보류 제거', 'script.js', "    if (falnaGrantBlocked()) { noteConversion1yRejected('falna_offer'); return false; }\n", '', 'CY-3'],
    ['request 후보 제외 제거', 'script.js', "            if (e.id === 'falna_request' && falnaGrantBlocked()) return false;   // D-9 R3-5 가: 1년 규칙에 막힌 동안 다시 청하기는 후보에서 뺀다\n", '', 'CY-5'],
    ['방어 검사 제거', 'script.js', "    if ((kind === 'accept' || kind === 'request') && falnaGrantBlocked()) { followupDiag('falna_choice_conversion_1y', { kind }); return false; }\n", '', 'CY-4'],
    ['같은 해 중복 방지 제거', 'script.js', '    if (dup) return false;\n', '', 'CY-3d']
  ];
  for (const [name, file, from, to, want] of muts) {
    let T; let failedIds = [];
    try {
      // 같은 시험 본문을 변이 사본에서 다시 돌리지 않고, 해당 성질만 직접 확인한다(시험 파일 재귀 방지)
      T = makeCtx({ patch: [[file, from, to]] });
      if (want === 'CY-2') { unbound(T, 'hermes', [grant(15, 'loki'), drop(20, 'loki'), rejoin(30, 'hermes'), drop(30, 'hermes')]); T.G("rollFamilia(undefined, rollModeFor('roll'))"); if (T.S().familia) failedIds.push(want); }
      if (want === 'CY-3' || want === 'CY-3d' || want === 'CY-4' || want === 'CY-5') {
        const s = sealed(T, 'hermes', [grant(15, 'loki'), drop(18, 'loki'), rejoin(30, 'hermes'), clearF(30, 'hermes')]); T.G("rollFamilia('freya', rollModeFor('roll'))"); s.falnaAt = 30; T.G('markFalnaDue()');
        if (want === 'CY-3' && T.G('falnaOfferReady()') === true) failedIds.push(want);
        if (want === 'CY-3d') { T.G('falnaOfferReady()'); T.G('falnaOfferReady()'); if (s.falnaTransitions.filter(x => x.reason === 'conversion_1y').length !== 1) failedIds.push(want); }
        if (want === 'CY-4' && T.G("applyFalnaChoice('accept')") !== false) failedIds.push(want);
        if (want === 'CY-5') { s.falnaOfferPending = null; s.flags.push('falna_declined'); const src = T.G('nextYear.toString()'); if (!/falna_request' && falnaGrantBlocked/.test(src)) failedIds.push(want); }
      }
    } catch (e) { failedIds.push(want + ':예외'); }
    check(`CY-M ${name} → ${want} 성질 깨짐 검출`, failedIds.length > 0, failedIds);
  }
});

R.finish('d9_conversion_1y_test');
