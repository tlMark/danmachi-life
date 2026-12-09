// B2 가족 3항목 시험(D-B2_FAMILY_r1, 루카 결정 카드 2026-12-07 "권장안 승인"): #3 가계 · #21 유산 · 빌린 돈 · #22 고아 · 보호 경로.
// 표기: [정적] 소스 검사. [합성] startLife() 상태에 값을 넣고 함수를 부른다(Mock DOM, 실제 생애 아님). 켠 동작은 격리 사본 패치로 본다(디스크 기본값 = 2026-12-09 활성화 뒤 모두 켬, 꺼짐 비교는 gate({}) 끈 사본 — 이전 문구: 디스크 기본값 = 모두 꺼짐. ChatGPT B2F 활성화 1차 후속 참고로 문구만 정리).
// 사용: node tests/b2_family_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, setAge } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const LINE = (JS.match(/const B2F_GATES = \{[^}]*\};/g) || [])[0];
const OFF = 'const B2F_GATES = { household: false, inheritance: false, orphan: false };';
const ACT = 'const B2F_GATES = { household: true, inheritance: true, orphan: true };';   // 2026-12-09 B2F 가족 3개 활성화(루카 사전 승인, ChatGPT B2F QA2 1차 통과 뒤) 의도적 시험 변경: 디스크 기본값 = 3개 켬, 꺼진 동작은 끈 사본(gate({}))으로
const gate = o => { const to = `const B2F_GATES = { household: ${!!o.household}, inheritance: ${!!o.inheritance}, orphan: ${!!o.orphan} };`; return LINE && LINE !== to ? [['script.js', LINE, to]] : []; };
const ALL = { household: true, inheritance: true, orphan: true };
const INDEP = "JSON.stringify({ f: S.familia, j: S.job, p: S.partnerId, fs: S.falnaState, fl: (S.flags || []).filter(x => x === 'falna') })";

test('B2F-1 [정적] 관문 기본 켬(2026-12-09 활성화) · 위치 · 연결 4곳 · 난수 없음', () => {
  check('B2F-1a 디스크 관문 줄 = 모두 켬(1회, 2026-12-09 활성화)', LINE === ACT && (JS.match(/const B2F_GATES = /g) || []).length === 1, LINE);
  const at = JS.indexOf('// ── B2 가족 3항목'), blk = JS.slice(at).split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
  check('B2F-1b 묶음은 파일 끝(B2 관문 뒤) · Math.random 없음', at > JS.indexOf('// ── B2 결과가 바뀌는 화면 기능') && !/Math\.random/.test(blk));
  check('B2F-1c 연결: 출생(lineageSeed 줄) · 해마다(가족 나이 진행 줄) · 지출(applyEffects) · 가중치(b2FocusWeight)',
    /S\.lineageSeed = GameCore\.Lineage\.lifeSeed\(S\); b2fInitHousehold\(\);/.test(JS) && /advanceYear\(S, MODS\)\); b2fYearly\(\);/.test(JS)
    && /const delta = b2fChildShare\(k, Number\(fx\[k\]\)\);/.test(JS) && /const g = b2fGuardianWeight\(e\), f = b2FocusNow\(\);/.test(JS));
});

test('B2F-2 [합성 · 끈 사본] 꺼짐: 상태 · 사건 · 값 그대로', () => {
  const T = makeCtx({ patch: gate({}) }); T.G('startLife()'); const s = T.S();   // 2026-12-09 B2F 가족 3개 활성화(루카 사전 승인, ChatGPT B2F QA2 1차 통과 뒤) 의도적 시험 변경: 꺼진 동작은 끈 사본으로
  check('B2F-2a S.household 없음 · b2_borrow 사건 없음', s.household === undefined && !T.G("EVENTS.some(e => e.id === 'b2_borrow')"));
  setAge(s, 10); check('B2F-2b 아이 지출 그대로(−500 → −500)', T.G("b2fChildShare('valis', -500)") === -500);
  const c0 = T.calls(), b0 = T.G('JSON.stringify(S)'); T.G('b2fYearly()');
  check('B2F-2c 해마다 처리 0(S 문자열 · 난수 그대로)', T.G('JSON.stringify(S)') === b0 && T.calls() === c0);
  for (const bad of ['const B2F_GATES = { household: 1, inheritance: false, orphan: false };', 'const B2F_GATES = { household: false, inheritance: false, orphan: false, x: true };']) {
    let threw = ''; try { makeCtx({ patch: [['script.js', LINE, bad]] }); } catch (e) { threw = String(e && e.message); }
    check('B2F-2d 잘못된 관문 → 예외 ' + bad.slice(19, 45), /B2F: 관문 키/.test(threw), threw);
  }
});

test('B2F-3 [합성 · 켠 사본] 가계(#3): 시드 해시 등급 · 지출 분담 · 다른 상태 독립', () => {
  const T = makeCtx({ patch: gate({ household: true }) });
  const tiers = {}; let same = true;
  for (let k = 0; k < 600; k++) { T.G(`S = S || {}; S.lineageSeed = ${k}`); const t = T.G("b2fPickTier('orario')"); tiers[t] = (tiers[t] || 0) + 1; if (T.G("b2fPickTier('orario')") !== t) same = false; }
  check('B2F-3a 같은 시드 = 같은 등급 · 오라리오 600 시드 분포가 표(20/55/25)와 맞음(±8%p)', same && Math.abs(tiers.rich / 600 - 0.2) < 0.08 && Math.abs(tiers.normal / 600 - 0.55) < 0.08 && Math.abs(tiers.poor / 600 - 0.25) < 0.08, tiers);
  const U = makeCtx({ patch: gate({ household: true }) }), V = makeCtx({ patch: gate({}) });   // 2026-12-09 B2F 가족 3개 활성화(루카 사전 승인, ChatGPT B2F QA2 1차 통과 뒤) 의도적 시험 변경: 비교 대상은 끈 사본
  U.G('startLife()'); V.G('startLife()');
  check('B2F-3b 출생 때 S.household 생성 · 난수 호출 수는 끈 사본과 같음(해시만 씀)', !!U.S().household && U.calls() === V.calls(), { u: U.calls(), v: V.calls() });
  const s = U.S(); setAge(s, 10);
  const share = t => { U.G(`S.household.tier = ${J(t)}`); return U.G("b2fChildShare('valis', -501)"); };
  check('B2F-3c 18세 전: 넉넉 0 · 보통 −250 · 어려움 −501', share('rich') === 0 && share('normal') === -250 && share('poor') === -501);
  check('B2F-3d 수입(+)과 다른 값(hp)은 그대로', U.G("b2fChildShare('valis', 300)") === 300 && U.G("b2fChildShare('hp', -5)") === -5);
  setAge(s, 18); U.G("S.household.tier = 'rich'"); check('B2F-3e 18세부터 본인 부담', U.G("b2fChildShare('valis', -500)") === -500);
  check('B2F-3f 파밀리아 · 직업 · 연애 · 팔나 상태는 끈 사본과 같음(출생 직후)', U.G(INDEP) === V.G(INDEP));
});

test('B2F-4 [합성 · 켠 사본] 유산 · 빌린 돈(#21)', () => {
  const T = makeCtx({ patch: gate({ household: true, inheritance: true }) });
  check('B2F-4a b2_borrow 사건 1개 · 지역 surface', T.G("EVENTS.filter(e => e.id === 'b2_borrow').length") === 1 && J(T.G('EVENT_AREA.b2_borrow')) === J(['surface']));
  T.G('startLife()'); const s = T.S(); setAge(s, 30);
  T.G("S.relations = [{ id: 901, isFamily: true, subType: 'parent', name: '어머니', alive: true }]; S.household.tier = 'normal'; S.household.debt = 0; S.valis = 100; S.flags = S.flags.filter(f => !/^b2_/.test(f))");
  T.G('b2fYearly()'); check('B2F-4b 성인 · 보통 · 빚 없음 · 부모 생존 → 빌리기 표지', T.S().flags.includes('b2_can_borrow'));
  T.G("S.flags.push('b2_borrowed'); S.valis = 1600"); T.G('b2fYearly()');
  check('B2F-4c 빌린 기록 → 빚 1,500 · 표지 정리 · 빌리기 표지 빠짐', T.G('S.household.debt') === 1500 && !T.S().flags.includes('b2_borrowed') && !T.S().flags.includes('b2_can_borrow'));
  T.G('S.valis = 3000'); T.G('b2fYearly()'); check('B2F-4d 발리스 ≥ 빚 × 2 → 자동 상환(3,000 → 1,500)', T.G('S.household.debt') === 0 && T.G('S.valis') === 1500);
  T.G("S.household.debt = 1500; S.household.debtSince = 30; S.valis = 0; S.age = 35; S.bond = 20"); T.G('b2fYearly()');
  check('B2F-4e 5년 미상환 → 인연 −5(1회)', T.G('S.bond') === 15 && T.G('S.household.debtPenalized') === true);
  T.G('b2fYearly()'); check('B2F-4f 두 번째 해에는 다시 깎지 않음', T.G('S.bond') === 15);
  T.G("S.relations[0].alive = false"); T.G('b2fYearly()');
  check('B2F-4g 부모 별세: 보통 1,500 유산에서 빚 1,500 차감 → 받는 돈 0 · 빚 0 · 1회만', T.G('S.household.debt') === 0 && T.G('S.valis') === 0 && J(T.G('S.household.inheritedFrom')) === J([901]));
  T.G('b2fYearly()'); check('B2F-4h 같은 부모 유산은 다시 받지 않음', T.G('S.valis') === 0);
  T.G("S.relations.push({ id: 902, isFamily: true, subType: 'parent', name: '아버지', alive: false }); S.age = 10; S.household.tier = 'rich'"); T.G('b2fYearly()');
  check('B2F-4i 18세 전 별세 → 보류(넉넉 5,000)', T.G('S.household.pendingInherit') === 5000 && T.G('S.valis') === 0);
  T.G('S.age = 18'); T.G('b2fYearly()'); check('B2F-4j 18세 → 보류분 지급', T.G('S.household.pendingInherit') === 0 && T.G('S.valis') === 5000);
  T.G("S.household.tier = 'poor'; S.relations.push({ id: 903, isFamily: true, subType: 'parent', alive: true }); S.household.debt = 0"); T.G('b2fYearly()');
  check('B2F-4k 어려움 → 빌리기 표지 없음 · 발리스는 0 미만 없음', !T.S().flags.includes('b2_can_borrow') && T.G('S.valis') >= 0);
});

test('B2F-5 [합성 · 켠 사본] 고아 · 보호 경로(#22)', () => {
  const T = makeCtx({ patch: gate(ALL) });
  T.G('startLife()'); const s = T.S(); setAge(s, 8);
  const before = T.G(INDEP);
  T.G("S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: false }, { id: 2, isFamily: true, subType: 'sibling', alive: true }]; S.household.guardian = null; S.household.tier = 'rich'");
  T.G('b2fYearly()'); check('B2F-5a 12세 전 부모 0명 · 손위 형제 있음 → 친척 · 형편 어려움', T.G('S.household.guardian') === 'relative' && T.G('S.household.tier') === 'poor');
  check('B2F-5b 파밀리아 · 직업 · 연애 · 팔나 그대로', T.G(INDEP) === before);
  const g = []; for (let k = 0; k < 200; k++) { T.G(`S.lineageSeed = ${k}; S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: false }]; S.household.guardian = null; S.household.tier = 'normal'`); T.G('b2fYearly()'); g.push(T.G('S.household.guardian')); }
  check('B2F-5c 친척 없음 → 보호 시설 · 신 둘 다 나옴(해시)', g.includes('facility') && g.includes('god') && g.every(x => x === 'facility' || x === 'god'));
  T.G("S.lineageSeed = " + g.indexOf('god') + "; S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: false }]; S.household.guardian = null; S.household.tier = 'normal'"); T.G('b2fYearly()');
  const rec = T.G('[...b2fRecruitIds][0]');
  check('B2F-5d 신이 거둠: 형편 그대로 · S.familia 그대로(입단 아님) · 입단 사건 ×1.5', T.G('S.household.guardian') === 'god' && T.G('S.household.tier') === 'normal' && T.G(INDEP) === before && T.G(`b2fGuardianWeight(EVENTS.find(e => e.id === ${J(rec)}))`) === 1.5 && T.G(`b2FocusWeight(EVENTS.find(e => e.id === ${J(rec)}))`) === 1.5, rec);
  T.G('S.age = 18'); T.G('b2fYearly()'); check('B2F-5e 18세 → 보호 표지 지움 · 가중치 1', T.G('S.household.guardian') === null && T.G(`b2fGuardianWeight(EVENTS.find(e => e.id === ${J(rec)}))`) === 1);
  T.G("S.age = 12; S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: false }]; S.household.guardian = null"); T.G('b2fYearly()');
  check('B2F-5f 12세부터는 보호 경로 진입 없음', T.G('S.household.guardian') === null);
  T.G("S.age = 5; S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: true }]"); T.G('b2fYearly()');
  check('B2F-5g 부모 생존 → 진입 없음', T.G('S.household.guardian') === null);
  const fac = g.indexOf('facility'), orphan = (region) => { T.G(`S.age = 8; S.lineageSeed = ${fac}; S.location = { ...(S.location || {}), regionId: ${J(region)} }; S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: false }]; S.household.guardian = null; S.logHistory = []`); T.G('b2fYearly()'); return { g: T.G('S.household.guardian'), log: T.G('JSON.stringify(S.logHistory)') }; };
  const o1 = orphan('orario'), o2 = orphan('melen');
  check('B2F-5h OR-4 원작(9권 191쪽): 오라리오 보호 시설 = 다이달로스 거리의 고아원 · 다른 지역 = 보호 시설', o1.g === 'facility' && o1.log.includes('다이달로스 거리의 고아원') && o2.g === 'facility' && o2.log.includes('보호 시설의 보호') && !o2.log.includes('다이달로스'), { o1, o2 });
  const c0 = T.calls(); T.G('b2fYearly()'); check('B2F-5h 해마다 처리 난수 0', T.calls() === c0);
});

R.finish('b2_family_test');
