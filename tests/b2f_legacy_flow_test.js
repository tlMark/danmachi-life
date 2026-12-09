// B2 가족 숨겨진 유산 — 실제 이벤트 엔진 경로 통합 시험(ChatGPT B2F QA1 재검수 1차 보류 2026-12-09 필수 보완).
// 경로: nextYear()(나이 진행 → b2fYearly → 추첨 후보 pool → getRandomItemByWeight → showEvent) → 실제 선택지 버튼 click(clickEventChoice → choose → chooseBody → '다음 해로' 버튼)
//       → 다음 nextYear() 의 b2fYearly → b2fLegacyYearly 지급 · 정리.
// 표기: [합성 시작 상태] 나이 · 가족 상태는 시험이 넣는다(Mock DOM, 실제 생애 아님). 관문은 격리 사본 패치로만 켠다(디스크 기본값 = 모두 꺼짐).
// 추첨 관찰: getRandomItemByWeight 를 감싼다. 원래 함수를 그대로 불러 난수 소비는 같고, 강제 선택이 필요한 사례만 '그 후보 레코드'를 돌려준다(엔진이 만든 pool 의 원소).
// 사용: node tests/b2f_legacy_flow_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, setAge } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const LINE = (JS.match(/const B2F_GATES = \{[^}]*\};/g) || [])[0];
const gate = o => { const to = `const B2F_GATES = { household: ${!!o.household}, inheritance: ${!!o.inheritance}, orphan: ${!!o.orphan} };`; return LINE && LINE !== to ? [['script.js', LINE, to]] : []; };
const ALL = { household: true, inheritance: true, orphan: true };
const ID = 'b2_hidden_legacy';
// 숨겨진 유산 기능을 무력화한 비교 사본(관문 조합은 같게). 세 곳만 바꾼다: 대상 기록 · 사건 등록 · 해마다 처리
const NEUTER = [
  ['script.js', 'S.household.lostTier = S.household.tier;', 'void 0;'],
  ['script.js', 'let b2fLegacyApplied = false;', 'let b2fLegacyApplied = true;'],   // 등록 함수는 가드에서 바로 돌아감(관문 조건 식과 무관하게 무력화 — 변이 BFM16 사본에서도 적용됨)
  ['script.js', "        if (!B2F_GATES.orphan || !S || !S.household) return;\n        const H = S.household, del", "        return;\n        const H = S.household, del"]];
const SPY = `globalThis.__pools = []; globalThis.__force = null; (function () { const g0 = getRandomItemByWeight; getRandomItemByWeight = function (items) {
  const isDraw = Array.isArray(items) && items.length > 0 && items[items.length - 1] && items[items.length - 1].none === true;
  if (isDraw) __pools.push({ age: S.age, ids: items.filter(x => !x.none).map(x => x.id), w: (items.find(x => x.id === ${J(ID)}) || {}).w });
  const r = g0.apply(this, arguments);
  if (isDraw && __force) { const f = items.find(x => x.id === __force); if (f) { __force = null; return f; } }
  return r; }; })();`;
// [합성 시작 상태] 고아 · 보호 처리가 끝난 아이를 원하는 나이에 둔다
function kid(T, o = {}) {
  T.G('startLife()'); setAge(T.S(), o.age == null ? 17 : o.age);
  T.G(`S.job = 'farmer'; S.hp = 90; S.valis = 0; S.bond = 10; S.pendingFollowup = null; S.currentEventId = null; S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: false }, { id: 2, isFamily: true, subType: 'sibling', alive: true }];
    Object.assign(S.household, { tier: 'poor', guardian: ${J(o.guardian === undefined ? 'relative' : o.guardian)}, lostTier: ${J(o.lostTier === undefined ? 'rich' : o.lostTier)}, entrustTier: ${J(o.entrustTier || null)}, legacy: ${J(o.legacy || null)}, inheritedFrom: [1], pendingInherit: 0, debt: 0 });
    S.flags = S.flags.filter(f => !/^b2_/.test(f))`);
  T.G(SPY);
}
const btn = (T, label) => T.buttons().find(b => b.textContent === label);
const LBL = { sell: '값나가는 물건을 팔아 생활에 보탠다', keep: '팔지 않고 간직한다' };
// 그해 표시된 것 처리: 지정 선택지가 있으면 그것, 아니면 첫 버튼(사건 · 다음 해로)
function step(T, pick) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (!bs.length) { T.G('nextYear()'); return; } const b = (pick && btn(T, pick)) || bs[0]; b.click(); }
const legacyMsgs = T => T.G('S.logHistory.map(x => x.text)').filter(t => t.includes('부모가 남긴 물건을 판 값으로'));

test('LF-1 실제 nextYear: 18세 대상자에게 후보로 들어가고 추첨될 수 있음', () => {
  const T = makeCtx({ patch: gate(ALL) }); kid(T); T.G('nextYear()');
  const p = T.G('__pools')[0] || {};
  check('LF-1a 17→18세 b2fYearly 뒤 표지 b2_legacy_ready', T.S().flags.includes('b2_legacy_ready'));
  check('LF-1b 18세 추첨 pool 에 b2_hidden_legacy · 가중치 > 0', p.age === 18 && p.ids.includes(ID) && p.w > 0, p);
  const U = makeCtx({ patch: gate(ALL) }); kid(U); U.G(`__force = ${J(ID)}`); U.G('nextYear()');
  check('LF-1c 추첨 결과가 이 사건이면 showEvent 로 실제 표시(currentEventId · 버튼 2개 · once 기록)', U.G('S.currentEventId') === ID && !!btn(U, LBL.sell) && !!btn(U, LBL.keep) && U.G(`S.done.includes(${J(ID)})`));
});

test('LF-2 실제 버튼 경로: 판매 → 다음 해 원래 형편(넉넉 1,000) 1회 지급 · 표지 정리 · 다시 열리지 않음', () => {
  const T = makeCtx({ patch: gate(ALL) }); kid(T);
  T.G(`globalThis.__legacy = []; (function () { const f0 = b2fLegacyYearly; b2fLegacyYearly = function () { const v0 = S.valis; const r = f0.apply(this, arguments); __legacy.push({ age: S.age, dv: S.valis - v0 }); return r; }; })();`);
  T.G(`__force = ${J(ID)}`); T.G('nextYear()');
  const b0 = T.G('S.bond'); btn(T, LBL.sell).click();
  check('LF-2a 판매 클릭 직후: 임시 표지 b2_legacy_sell · 인연 그대로 · 발리스는 아직 그대로', T.S().flags.includes('b2_legacy_sell') && T.G('S.bond') === b0, T.S().flags.filter(f => /^b2_/.test(f)));
  step(T);   // '다음 해로' → nextYear → b2fYearly → b2fLegacyYearly
  const paid = T.G('__legacy').filter(x => x.dv !== 0);
  check('LF-2b 다음 해(19세) 처리에서 정확히 +1,000 · 1회', J(paid) === J([{ age: 19, dv: 1000 }]), T.G('__legacy'));
  check('LF-2c H.legacy = sold · b2_legacy_ready / sell / keep 표지 모두 없음', T.G('S.household.legacy') === 'sold' && !T.S().flags.some(f => /^b2_legacy/.test(f)));
  for (let g = 0; g < 60 && T.G('S.age') < 30 && !T.S().cause; g++) step(T);
  check('LF-2d 30세까지 진행: 이후 pool 에 다시 없음 · 지급 메시지 1번뿐', T.G('__pools').filter(p => p.age >= 19).every(p => !p.ids.includes(ID)) && legacyMsgs(T).length === 1 && T.G('__legacy').filter(x => x.dv !== 0).length === 1, { last: T.G('S.age'), cause: T.S().cause });
});

test('LF-3 실제 버튼 경로: 간직 → 인연 정확히 +2 · 발리스 지급 없음 · 표지 정리', () => {
  const T = makeCtx({ patch: gate(ALL) }); kid(T);
  T.G(`__force = ${J(ID)}`); T.G('nextYear()');
  const b0 = T.G('S.bond'), v0 = T.G('S.valis'); btn(T, LBL.keep).click();
  check('LF-3a 간직 클릭 직후 인연 +2 · 발리스 그대로', T.G('S.bond') === b0 + 2 && T.G('S.valis') === v0, { b0, b: T.G('S.bond') });
  step(T);
  check('LF-3b 다음 해: H.legacy = kept · 표지 없음 · 판매 지급 메시지 없음', T.G('S.household.legacy') === 'kept' && !T.S().flags.some(f => /^b2_legacy/.test(f)) && legacyMsgs(T).length === 0);
  for (let g = 0; g < 60 && T.G('S.age') < 30 && !T.S().cause; g++) step(T);
  check('LF-3c 이후 다시 열리지 않음', T.G('__pools').filter(p => p.age >= 19).every(p => !p.ids.includes(ID)));
});

test('LF-4 대상이 아닌 경우: 18~30세 내내 pool 에 없음(실제 nextYear 진행)', () => {
  const run = o => { const T = makeCtx({ patch: gate(ALL) }); kid(T, o); T.G('nextYear()'); for (let g = 0; g < 80 && T.G('S.age') < (o.until || 30) && !T.S().cause; g++) step(T); return { ok: T.G('__pools').every(p => !p.ids.includes(ID)), n: T.G('__pools').length, last: T.G('S.age'), flag: T.S().flags.includes('b2_legacy_ready') }; };
  const ent = run({ lostTier: null, entrustTier: 'rich' }), poor = run({ lostTier: null }), god = run({ lostTier: null, guardian: 'god' }), done = run({ legacy: 'sold' }), old = run({ age: 30, until: 34 });
  check('LF-4a 위탁받은 아이(entrustTier)', ent.ok && ent.n > 0 && !ent.flag, ent);
  check('LF-4b 원래 어려움(lostTier 없음)', poor.ok && poor.n > 0, poor);
  check('LF-4c 신이 거둔 아이(lostTier 없음)', god.ok && god.n > 0, god);
  check('LF-4d 이미 처리됨(H.legacy = sold)', done.ok && done.n > 0 && !done.flag, done);
  check('LF-4e 30세에 시작 → 31세부터는 열리지 않음(31~34세 pool 에 없음 · 표지 없음)', old.ok && old.n > 0 && !old.flag, old);
});

test('LF-5 관문 하나라도 꺼지면 숨겨진 유산 기능은 아무것도 바꾸지 않음(무력화 사본과 상태 · 난수 · 연표 · 결과 동일)', () => {
  // 8세에 부모 별세(고아 경로를 실제 b2fYearly 로 태움) → 35세까지 같은 운전. A = 실제 코드, B = 숨겨진 유산 3곳 무력화
  const life = (g, extra) => { const T = makeCtx({ patch: gate(g).concat(extra || []) }); T.G('startLife()'); setAge(T.S(), 8);
    T.G(`S.hp = 90; S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: false }]; S.household && Object.assign(S.household, { tier: 'rich', guardian: null }); S.pendingFollowup = null`); T.G(SPY); T.G('nextYear()');
    for (let k = 0; k < 400 && T.G('S.age') < 35 && !T.S().cause; k++) step(T);
    return { s: T.G("JSON.stringify(S, (k, v) => k === 'logHistory' ? undefined : v)"), log: J(T.G('S.logHistory')), rng: T.calls(), reg: T.G(`EVENTS.some(e => e.id === ${J(ID)})`), lt: T.G('S.household ? S.household.lostTier : null'), age: T.G('S.age'), np: T.G('__pools').length }; };
  for (const [name, g] of [['유산만', { inheritance: true }], ['고아만', { orphan: true }], ['가계 + 고아', { household: true, orphan: true }], ['모두 꺼짐', {}]]) {
    const A = life(g), B = life(g, NEUTER);
    check(`LF-5 ${name}: 사건 미등록 · 상태 · 연표 · 난수 호출 수 동일(실제로 진행: 추첨 10회 이상)`, A.np >= 10 && !A.reg && A.s === B.s && A.log === B.log && A.rng === B.rng, { rngA: A.rng, rngB: B.rng, same: A.s === B.s, age: A.age, np: A.np });
  }
  const A = life(ALL), B = life(ALL, NEUTER);
  check('LF-5e 대조: 세 관문을 모두 켜면 사건 등록 · 대상 기록이 생김(무력화 사본과 달라야 시험이 민감함)', A.reg && !B.reg && (A.lt === 'rich' || A.lt === null), { lt: A.lt });
});

R.finish('b2f_legacy_flow_test');
