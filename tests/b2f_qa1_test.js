// B2 가족 3항목 QA1 보완 시험(ChatGPT B2F 측정 1차 보류 2026-12-09 요청 3 · 4).
// 표기: [정적] 소스 검사. [합성] startLife() 상태에 값을 넣고 함수를 부른다(Mock DOM, 실제 생애 아님). 켠 동작은 격리 사본 패치로만 본다(디스크 기본값 = 모두 꺼짐).
// 실제 생애의 던전 비노출은 CI 48k 측정(gateViol = test_runner eventGateViolations, 'dungeon-without-falna-or-job' 포함)으로 따로 본다.
// 사용: node tests/b2f_qa1_test.js — 실패 1건 이상이면 종료 코드 1.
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
const BLK = (() => { const a = JS.indexOf('// ── B2 가족 3항목'); const b = JS.indexOf('\n// ── ', a + 10); return JS.slice(a, b > a ? b : undefined).split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n'); })();
const logs = T => T.G('S.logHistory.map(x => x.text)');
// 성인 · 부모 1명 · 빚 상태를 깨끗하게 맞춘다(합성)
const adult = (T, o = {}) => { T.G('startLife()'); setAge(T.S(), o.age == null ? 30 : o.age);
  T.G(`S.relations = ${J(o.relations || [{ id: 901, isFamily: true, subType: 'parent', name: '어머니', alive: true }])}; S.household.tier = ${J(o.tier || 'normal')}; S.household.debt = ${o.debt || 0}; S.household.debtSince = ${o.debt ? (o.debtSince == null ? 'S.age' : o.debtSince) : 'null'}; S.household.debtPenalized = ${!!o.pen}; S.household.inheritedFrom = []; S.household.pendingInherit = 0; S.household.guardian = null; S.valis = ${o.valis || 0}; S.bond = ${o.bond == null ? 20 : o.bond}; S.flags = S.flags.filter(f => !/^b2_/.test(f))`); };

test('Q4-1 [합성 · 켠 사본] 관문 단독 효과 분리(같은 장면: 10세 · 부모 별세 · 친척 없음 · 형편 보통)', () => {
  const run = g => {
    const T = makeCtx({ patch: gate(g) }); T.G('startLife()'); setAge(T.S(), 10);
    T.G("S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: false }]; S.household.tier = 'normal'; S.household.guardian = null; S.household.pendingInherit = 0; S.household.inheritedFrom = []");
    const share = T.G("b2fChildShare('valis', -500)"); T.G('b2fYearly()');
    return { hh: !!T.S().household, share, borrowEv: T.G("EVENTS.some(e => e.id === 'b2_borrow')"), guardian: T.G('S.household.guardian'), pending: T.G('S.household.pendingInherit'), inh: T.G('S.household.inheritedFrom.length') };
  };
  const h = run({ household: true }), i = run({ inheritance: true }), o = run({ orphan: true }), a = run(ALL);
  check('Q4-1a 가계만: 지출 분담(−500 → −250) · 빌리기 사건 없음 · 보호자 없음 · 유산 처리 없음', h.hh && h.share === -250 && !h.borrowEv && h.guardian === null && h.pending === 0 && h.inh === 0, h);
  check('Q4-1b 유산만: 지출 그대로(−500) · 빌리기 사건 있음 · 보호자 없음 · 18세 전 유산 보류 1,500', i.hh && i.share === -500 && i.borrowEv && i.guardian === null && i.pending === 1500 && i.inh === 1, i);
  check('Q4-1c 고아만: 지출 그대로(−500) · 빌리기 사건 없음 · 보호자 지정 · 유산 처리 없음', o.hh && o.share === -500 && !o.borrowEv && (o.guardian === 'facility' || o.guardian === 'god') && o.pending === 0 && o.inh === 0, o);
  check('Q4-1d 3개 모두: 세 효과가 함께(분담 −250 · 사건 · 보호자 · 보류 유산)', a.share === -250 && a.borrowEv && !!a.guardian && a.inh === 1 && a.pending >= 0, a);
  const T = makeCtx({ patch: gate({ household: true }) }); T.G('startLife()');
  const U = makeCtx({ patch: gate({ inheritance: true }) }); U.G('startLife()');
  check('Q4-1e 형편 안내 문구는 가계 관문일 때만', logs(T).some(t => t.includes('집안 형편')) && !logs(U).some(t => t.includes('집안 형편')));
});

test('Q4-2 [합성 · 켠 사본] 빚 상환 · 유산 차감 중첩: 중복 차감 없음(보존: 유산 = 받은 돈 + 줄어든 빚)', () => {
  const T = makeCtx({ patch: gate(ALL) });
  adult(T, { tier: 'rich', debt: 1000, valis: 0 }); T.G('S.relations[0].alive = false'); T.G('b2fYearly()');
  check('Q4-2a 넉넉 5,000 · 빚 1,000: 받는 돈 4,000 · 빚 0 · 같은 해 상환 단계 추가 차감 없음', T.G('S.valis') === 4000 && T.G('S.household.debt') === 0 && T.G('S.household.debtSince') === null, { v: T.G('S.valis'), d: T.G('S.household.debt') });
  adult(T, { tier: 'normal', debt: 4500, valis: 9000 }); T.G('S.relations[0].alive = false'); T.G('b2fYearly()');
  check('Q4-2b 보통 1,500 · 빚 4,500 · 발리스 9,000: 유산이 1,500 갚고 남은 3,000 을 상환 → 발리스 6,000 · 빚 0(4,500 = 1,500 + 3,000)', T.G('S.valis') === 6000 && T.G('S.household.debt') === 0, { v: T.G('S.valis'), d: T.G('S.household.debt') });
  adult(T, { tier: 'normal', debt: 1500, valis: 0, relations: [{ id: 1, isFamily: true, subType: 'parent', alive: false }, { id: 2, isFamily: true, subType: 'parent', alive: false }] }); T.G('b2fYearly()');
  check('Q4-2c 같은 해 부모 2명 별세 · 빚 1,500: 첫 몫이 빚을 갚고 둘째 몫 1,500 만 받음 · 각 1회', T.G('S.valis') === 1500 && T.G('S.household.debt') === 0 && J(T.G('S.household.inheritedFrom')) === J([1, 2]));
  T.G('b2fYearly()'); check('Q4-2d 이듬해 다시 처리해도 변화 없음', T.G('S.valis') === 1500 && T.G('S.household.debt') === 0);
  adult(T, { tier: 'normal', valis: 1600 }); T.G("S.flags.push('b2_borrowed'); S.relations[0].alive = false"); T.G('b2fYearly()');
  check('Q4-2e 같은 해 빌림 기록 + 별세: 빚 1,500 이 먼저 잡히고 유산 1,500 으로 상계 → 발리스 1,600 그대로 · 빚 0', T.G('S.valis') === 1600 && T.G('S.household.debt') === 0, { v: T.G('S.valis'), d: T.G('S.household.debt') });
  adult(T, { age: 10, tier: 'rich', debt: 1500, valis: 0, relations: [{ id: 1, isFamily: true, subType: 'parent', alive: true }, { id: 2, isFamily: true, subType: 'parent', alive: true }] }); T.G('S.relations[0].alive = false'); T.G('b2fYearly()');   // 다른 부모 생존 → 고아 경로 아님
  check('Q4-2f [합성 경계] 18세 전 별세 + 빚(실제 생애에선 빌림이 18세부터라 나오지 않음): 보류 3,500 · 빚 0', T.G('S.household.pendingInherit') === 3500 && T.G('S.household.debt') === 0 && T.G('S.valis') === 0);
  T.G('S.age = 18'); T.G('b2fYearly()'); check('Q4-2g 18세 보류분 3,500 지급 1회', T.G('S.valis') === 3500 && T.G('S.household.pendingInherit') === 0);
  T.G('b2fYearly()'); check('Q4-2h 다시 지급하지 않음', T.G('S.valis') === 3500);
  const orph = g => { adult(T, { age: 10, tier: 'rich', relations: [{ id: 1, isFamily: true, subType: 'parent', alive: false }].concat(g === 'relative' ? [{ id: 2, isFamily: true, subType: 'sibling', alive: true }] : []) }); T.G('b2fYearly()'); return { g: T.G('S.household.guardian'), tier: T.G('S.household.tier'), pend: T.G('S.household.pendingInherit') }; };
  // Q4-2h2 은 유산 위탁 분기(루카 2026-12-09)로 바뀌어 Q5 에서 본다(기본 = 유산 0, 시드 해시 25% = 원래 형편 기준 위탁).
  adult(T, { tier: 'normal', debt: 1500, debtSince: 20, pen: true, valis: 0, relations: [{ id: 1, isFamily: true, subType: 'parent', alive: false }, { id: 2, isFamily: true, subType: 'parent', alive: true }] }); T.G('b2fYearly()');
  check('Q4-2i 미상환 표지가 있던 빚을 유산이 다 갚으면 표지도 지움(상환 경로와 같게, QA1 보완 수정)', T.G('S.household.debt') === 0 && T.G('S.household.debtPenalized') === false);
  T.G("S.flags.push('b2_borrowed')"); T.G('b2fYearly()'); T.G('S.age += 5; S.bond = 20'); T.G('b2fYearly()');
  check('Q4-2j 그 뒤 새 빚을 5년 못 갚으면 다시 −5(빚 하나에 1회)', T.G('S.bond') === 15 && T.G('S.household.debtPenalized') === true);
  check('Q4-2k 모든 경우 발리스 0 미만 없음', T.G('S.valis') >= 0);
});

test('Q4-3 [합성 · 켠 사본] 보호 경로 시작 · 성인 해제 경계', () => {
  const T = makeCtx({ patch: gate(ALL) });
  const orphanAt = a => { T.G('startLife()'); setAge(T.S(), a); T.G("S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: false }, { id: 2, isFamily: true, subType: 'sibling', alive: true }]; S.household.guardian = null"); T.G('b2fYearly()'); return T.G('S.household.guardian'); };
  check('Q4-3a 11세 진입 · 12세 진입 없음', orphanAt(11) === 'relative' && orphanAt(12) === null);
  T.G('startLife()'); setAge(T.S(), 0); T.G("S.relations = []; S.household = undefined"); T.G('b2fInitHousehold()');
  check('Q4-3b 출생 때 부모 0명 → 출생 직후 보호자 지정', !!T.G('S.household.guardian'));
  T.G('startLife()'); setAge(T.S(), 9); T.G("S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: false }, { id: 2, isFamily: true, subType: 'sibling', alive: true }]; S.household.guardian = null"); T.G('b2fYearly()');
  T.G("S.relations[1].alive = false"); T.G('S.age = 10'); T.G('b2fYearly()');
  check('Q4-3c 보호자는 한 번 정해지면 바뀌지 않음(친척이 나중에 별세해도 그대로)', T.G('S.household.guardian') === 'relative');
  T.G('S.age = 17'); T.G('b2fYearly()'); check('Q4-3d 17세: 보호 유지', T.G('S.household.guardian') === 'relative');
  T.G('S.age = 18'); T.G('b2fYearly()'); const n18 = logs(T).filter(t => t.includes('보호를 받던 시절이 끝나고')).length;
  check('Q4-3e 18세: 해제 · 안내 1회', T.G('S.household.guardian') === null && n18 === 1);
  T.G('S.age = 19'); T.G('b2fYearly()'); check('Q4-3f 19세: 재진입 · 안내 반복 없음', T.G('S.household.guardian') === null && logs(T).filter(t => t.includes('보호를 받던 시절이 끝나고')).length === 1);
});

test('Q4-4 던전 사건 비노출(비모험자 · 팔나 미보유)', () => {
  const T = makeCtx({ patch: gate(ALL) });
  check('Q4-4a [정적 · 켠 사본] b2_borrow 지역 surface · 조건에 던전 · 팔나 요구 없음', J(T.G('EVENT_AREA.b2_borrow')) === J(['surface']) && !/falna|dungeon|adventurer/.test(J(T.G("EVENTS.find(e => e.id === 'b2_borrow').cond"))));
  const rec = T.G('[...b2fRecruitIds]'), areas = rec.map(id => (T.G(`EVENT_AREA[${J(id)}]`) || [])[0]);
  check('Q4-4b [켠 사본] 신이 거둔 아이 ×1.5 대상(입단 사건) 중 던전 사건 0', rec.length > 0 && !areas.includes('dungeon'), { rec, areas });
  T.G('startLife()'); setAge(T.S(), 8); T.G("S.household.guardian = 'god'");
  const dun = T.G("EVENTS.filter(e => (EVENT_AREA[e.id] || [])[0] === 'dungeon').map(e => b2fGuardianWeight(e))");
  check('Q4-4c [합성] 신이 거둔 아이여도 던전 사건 가중치는 모두 1', dun.length > 0 && dun.every(w => w === 1), dun.length);
  check('Q4-4d [정적] 가족 묶음은 EVENT_AREA 를 surface 로만 등록 · 던전 판정 함수 미사용', /EVENT_AREA\[D\.id\] = \['surface'\]/.test(BLK) && !/dungeon/i.test(BLK));
});

test('Q3 S.bond(전역 인연) — 빚 미상환 −5 가 바꾸는 범위 · 가족 · 연애 상태 독립', () => {
  const T = makeCtx({ patch: gate(ALL) });
  adult(T, { tier: 'normal', debt: 1500, debtSince: 25, valis: 0 });
  T.G("S.relations.push({ id: 950, isFamily: false, subType: 'partner', isPartner: true, type: 'partner', name: '연인', alive: true }); S.partnerId = 950");
  const before = T.G('JSON.parse(JSON.stringify(S))'); T.G('b2fYearly()'); const after = T.G('JSON.parse(JSON.stringify(S))');
  const changed = Object.keys(after).filter(k => J(after[k]) !== J(before[k])).sort();
  check('Q3a −5 적용 · 바뀐 S 필드는 bond · household · logHistory 뿐', after.bond === before.bond - 5 && J(changed) === J(['bond', 'household', 'logHistory']), changed);
  check('Q3b 관계 목록(부모 · 연인 원소) · partnerId 그대로', J(after.relations) === J(before.relations) && after.partnerId === 950);
  const writes = [...new Set([...BLK.matchAll(/\bS\.([A-Za-z_]+)\s*(?:=(?!=)|\+=|-=)/g)].map(m => m[1]))].sort();
  const pushes = [...new Set([...BLK.matchAll(/\bS\.([A-Za-z_]+)\.(?:push|splice)\(/g)].map(m => m[1]))].sort();
  check('Q3c [정적] 가족 묶음이 쓰는 S 필드 = household · valis · bond(대입), flags(b2_ 표지 push/splice)', J(writes) === J(['bond', 'household', 'valis']) && J(pushes) === J(['flags']), { writes, pushes });
  const flagLits = [...BLK.matchAll(/S\.flags\.(?:push|includes|indexOf)\('([^']+)'\)/g)].map(m => m[1]);
  check('Q3d [정적] 가족 묶음이 다루는 표지는 b2_ 접두만', flagLits.length > 0 && flagLits.every(f => /^b2_/.test(f)), flagLits);
  check('Q3e [정적] 연애 · 관계 상태 쓰기 없음(relationship · partnerId · endRelationship · relations 대입 없음)', !/relationship|partnerId|endRelationship|S\.relations\s*=/.test(BLK));
  const bondWrites = (BLK.match(/S\.bond\s*=/g) || []).length;
  check('Q3f [정적] S.bond 쓰기는 미상환 1곳(DB-4)뿐', bondWrites === 1 && /S\.bond = Math\.max\(0, S\.bond - B2F_DATA\.debtPenaltyBond\)/.test(BLK));
  check('Q3g [정적] S.bond 는 부모 전용 값이 아님: startLife 의 전역 필드(bond: 0) · 화면 \'인연\' · 연애 고백 확률 stat 로도 읽힘(공유 점수)',
    /hidden: 0, bond: 0, valis: 0/.test(JS) && /\['인연', S\.bond\]/.test(JS) && /relationship: 'romance'/.test(fs.readFileSync(path.join(ROOT, 'events.js'), 'utf8')) && /stat: 'bond'/.test(fs.readFileSync(path.join(ROOT, 'events.js'), 'utf8')));
  check('Q3h [정적] 기존 선례: 부모 등 가족 별세도 같은 전역 S.bond 를 깎음(handleRelationEvents −4/−8/−10)', /S\.bond = Math\.max\(0, S\.bond - \(isPartner \? 8 : r\.subType === 'child' \? 10 : 4\)\)/.test(JS));
});

test('Q5 [합성 · 켠 사본] 유산 위탁(루카 2026-12-09 "맡아 두었다가 물려줌" — 게임 고유: 시드 해시 25%, 루카 결정 카드 「드물게」)', () => {
  const T = makeCtx({ patch: gate(ALL) });
  const orph = (seed, o = {}) => { T.G('startLife()'); setAge(T.S(), 10);
    T.G(`S.lineageSeed = ${seed}; S.relations = ${J([{ id: 1, isFamily: true, subType: 'parent', alive: false }].concat(o.kin === false ? [] : [{ id: 2, isFamily: true, subType: 'sibling', alive: true }]))}; S.household.tier = ${J(o.tier || 'rich')}; S.household.guardian = null; S.household.entrustTier = null; S.household.pendingInherit = 0; S.household.inheritedFrom = []; S.valis = 300`);
    const c0 = T.calls(); T.G('b2fYearly()');
    return { g: T.G('S.household.guardian'), tier: T.G('S.household.tier'), et: T.G('S.household.entrustTier'), pend: T.G('S.household.pendingInherit'), by: T.G('S.household.entrustBy'), valis: T.G('S.valis'), rng: T.calls() - c0 }; };
  const rs = []; for (let k = 0; k < 400; k++) rs.push(orph(k));
  const yes = rs.filter(r => r.et === 'rich'), no = rs.filter(r => r.et === null);
  check('Q5a 친척 보호 · 넉넉: 위탁이면 원래 형편 기준 보류 5,000, 아니면 0(기본 동작) · 형편은 둘 다 어려움', yes.every(r => r.pend === 5000 && r.tier === 'poor') && no.every(r => r.pend === 0 && r.tier === 'poor') && yes.length + no.length === 400);
  check('Q5b 400 시드 중 위탁 비율 25% ±8%p', Math.abs(yes.length / 400 - 0.25) < 0.08, yes.length);
  check('Q5c 같은 시드 = 같은 결과 · 난수 호출 0', J(orph(7)) === J(rs[7]) && rs.every(r => r.rng === 0));
  check('Q5d 아이 소지금은 언제나 그대로(300)', rs.every(r => r.valis === 300));
  const nm = [...Array(200).keys()].map(k => orph(k, { tier: 'normal' })).filter(r => r.et === 'normal');
  check('Q5e 보통 집 위탁 → 1,500', nm.length > 0 && nm.every(r => r.pend === 1500));
  check('Q5f 원래 어려움 → 위탁 없음 · 0', [...Array(100).keys()].map(k => orph(k, { tier: 'poor' })).every(r => r.et === null && r.pend === 0));
  const fac = [...Array(200).keys()].map(k => orph(k, { kin: false }));
  check('Q5g 보호 시설도 같은 규칙(위탁 · 0 둘 다) · 신이 거두면 형편 그대로라 위탁 표지 없이 원래 유산', fac.some(r => r.g === 'facility' && r.et === 'rich' && r.pend === 5000 && r.by === '보호 시설') && fac.some(r => r.g === 'facility' && r.et === null && r.pend === 0) && fac.filter(r => r.g === 'god').every(r => r.et === null && r.tier === 'rich' && r.pend === 5000));
  const seedYes = rs.indexOf(yes[0]); orph(seedYes); T.G('S.age = 18'); T.G('b2fYearly()');
  check('Q5h 18세 지급 1회 · 위탁한 보호자(친척)가 물려준다는 문구', T.G('S.valis') === 5300 && T.G('S.household.pendingInherit') === 0 && logs(T).filter(t => t.includes('친척이(가) 부모의 부탁으로 맡아 두었던 유산 5000발리스')).length === 1 && T.G('S.household.entrustBy') === '친척');
  const U = makeCtx({ patch: gate({ orphan: true }) }); U.G('startLife()'); setAge(U.S(), 10);
  let any = false; for (let k = 0; k < 100; k++) { U.G(`S.lineageSeed = ${k}; S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: false }, { id: 2, isFamily: true, subType: 'sibling', alive: true }]; S.household.tier = 'rich'; S.household.guardian = null; S.household.entrustTier = null`); U.G('b2fYearly()'); if (U.G('S.household.entrustTier')) any = true; }
  check('Q5i 유산 관문이 꺼지면(고아만) 위탁 표지 없음', !any);
});

test('Q6 [합성 · 켠 사본] 숨겨진 유산 발견(루카 결정 카드 2026-12-09 — 게임 고유: 18~30세 · 넉넉 1,000 · 보통 500 · 간직 인연 +2)', () => {
  const ev = g => { const T = makeCtx({ patch: gate(g) }); return T.G("EVENTS.filter(e => e.id === 'b2_hidden_legacy').length"); };
  check('Q6a 사건은 유산 · 고아 관문이 둘 다 켜질 때만 1개(둘 중 하나 · 꺼짐 → 0)', ev(ALL) === 1 && ev({ inheritance: true, orphan: true }) === 1 && ev({ inheritance: true }) === 0 && ev({ orphan: true }) === 0 && ev({}) === 0);
  const T = makeCtx({ patch: gate(ALL) });
  check('Q6b 지역 surface · 조건에 던전 · 팔나 없음 · once', J(T.G('EVENT_AREA.b2_hidden_legacy')) === J(['surface']) && T.G("EVENTS.find(e => e.id === 'b2_hidden_legacy').once") === true && !/falna|dungeon|adventurer/.test(J(T.G("EVENTS.find(e => e.id === 'b2_hidden_legacy').cond"))));
  const kid = seed => { T.G('startLife()'); setAge(T.S(), 10); T.G(`S.lineageSeed = ${seed}; S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: false }, { id: 2, isFamily: true, subType: 'sibling', alive: true }]; S.household.tier = 'rich'; S.household.guardian = null; S.household.entrustTier = null; S.household.lostTier = null; S.household.legacy = null; S.valis = 0; S.flags = S.flags.filter(f => !/^b2_/.test(f))`); T.G('b2fYearly()'); return { et: T.G('S.household.entrustTier'), lt: T.G('S.household.lostTier') }; };
  const rs = [...Array(200).keys()].map(kid);
  check('Q6c 위탁과 숨겨진 유산 대상은 서로 겹치지 않음(위탁 = entrustTier, 그 밖 = lostTier)', rs.every(r => (r.et === 'rich') !== (r.lt === 'rich')) && rs.some(r => r.lt === 'rich') && rs.some(r => r.et === 'rich'));
  const lost = rs.findIndex(r => r.lt === 'rich'); kid(lost);
  T.G('S.age = 17'); T.G('b2fYearly()'); check('Q6d 17세: 사건 표지 없음', !T.S().flags.includes('b2_legacy_ready'));
  T.G('S.age = 18'); T.G('b2fYearly()'); check('Q6e 18세: 사건 표지(b2_legacy_ready) 생김', T.S().flags.includes('b2_legacy_ready'));
  const c0 = T.calls(); T.G("S.flags.push('b2_legacy_sell')"); T.G('S.age = 19'); T.G('b2fYearly()');
  check('Q6f 판다: 넉넉 1,000 · 기록 sold · 표지 정리 · 난수 0', T.G('S.valis') === 1000 && T.G('S.household.legacy') === 'sold' && !T.S().flags.some(f => /^b2_legacy/.test(f)) && T.calls() === c0);
  T.G('S.age = 20'); T.G('b2fYearly()'); check('Q6g 한 번 뒤 다시 열리지 않음', !T.S().flags.includes('b2_legacy_ready') && T.G('S.valis') === 1000);
  kid(lost); T.G('S.age = 18; S.bond = 10'); T.G('b2fYearly()');
  T.G("S.flags.push('b2_legacy_keep'); S.bond += 2"); T.G('b2fYearly()');
  check('Q6h 간직: 발리스 그대로 · 기록 kept · 인연 +2 는 선택 효과(fx)', T.G('S.valis') === 0 && T.G('S.household.legacy') === 'kept' && T.G("EVENTS.find(e => e.id === 'b2_hidden_legacy').choices[1].fx.bond") === 2);
  kid(lost); T.G('S.age = 31'); T.G('b2fYearly()'); check('Q6i 30세를 넘기면 표지 없음(기회 끝)', !T.S().flags.includes('b2_legacy_ready'));
  kid(lost); T.G("S.household.lostTier = 'normal'; S.age = 18"); T.G('b2fYearly()'); T.G("S.flags.push('b2_legacy_sell')"); T.G('b2fYearly()');
  check('Q6j 보통 → 500', T.G('S.valis') === 500);
  const g = [...Array(200).keys()].map(k => { T.G('startLife()'); setAge(T.S(), 10); T.G(`S.lineageSeed = ${k}; S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: false }]; S.household.tier = 'rich'; S.household.guardian = null; S.household.lostTier = null; S.household.entrustTier = null`); T.G('b2fYearly()'); return { g: T.G('S.household.guardian'), lt: T.G('S.household.lostTier') }; });
  check('Q6k 신이 거둔 아이(형편 그대로 · 유산 받음)는 대상 아님', g.filter(r => r.g === 'god').every(r => r.lt === null) && g.some(r => r.g === 'god'));
  T.G('startLife()'); setAge(T.S(), 10); T.G(`S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: false }, { id: 2, isFamily: true, subType: 'sibling', alive: true }]; S.household.tier = 'poor'; S.household.guardian = null; S.household.lostTier = null`); T.G('b2fYearly()');
  check('Q6l 원래 어려움 → 대상 아님', T.G('S.household.lostTier') === null);
});

R.finish('b2f_qa1_test');
