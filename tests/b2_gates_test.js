// B2 결과가 바뀌는 화면 기능 관문 시험(D-B2_REQUEST_r1, 루카 결정 2026-12-07 "결정 요청 전부 권장으로").
// 표기: [정적] 소스 검사. [합성] startLife() 상태에 값을 넣고 함수를 부른다(Mock DOM, 실제 생애 아님). 켠 동작은 격리 사본 패치로만 본다(디스크 기본값 = 모두 꺼짐).
// 실제 생애 결과(켠 사본 48k)는 CI measure b2 로 따로 본다. 사용: node tests/b2_gates_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, setAge } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const GATE_LINE = (JS.match(/const B2_GATES = \{[^}]*\};/g) || [])[0];
const OFF = 'const B2_GATES = { market: false, school: false, treatment: false, focus: false };';
const ACT = 'const B2_GATES = { market: true, school: true, treatment: true, focus: true };';   // 2026-12-08 활성화(루카 결정 카드 "4개 활성화·기준선·병합 진행") 의도적 시험 변경: 디스크 기본값 = 4개 켬, 꺼진 동작은 끈 사본(gate({}))
const B2F_OFF = require('./lib_b2f_gates.js').B2F_OFF;   // 2026-12-09 B2F 가족 3개 활성화(루카 사전 승인, ChatGPT B2F QA2 1차 통과 뒤) 의도적 시험 변경: B2 관문 시험의 격리 사본은 가족 관문을 끈다(B2 사건만 보려고)
const gate = o => { const to = `const B2_GATES = { market: ${!!o.market}, school: ${!!o.school}, treatment: ${!!o.treatment}, focus: ${!!o.focus} };`; return (GATE_LINE && GATE_LINE !== to ? [['script.js', GATE_LINE, to]] : []).concat(B2F_OFF).concat(require('./lib_b2h_gates.js').B2H_OFF).concat(require('./lib_pt3_gates.js').PT3E_OFF); };   // 2026-12-25 PT3-E 활성화(루카 결정 카드 '권장값 그대로 켜기') 의도적 시험 변경: 학구는 진학 카드(b2_school)가 있어야 하므로 school 을 끈 사본에서는 학구도 끈다   // 2026-12-10 B2H 활성화(루카 승인 2026-12-10 "승인합니다", ChatGPT B2H QA2 1차 통과 뒤) 의도적 시험 변경: B2 관문 시험의 격리 사본은 B2H 관문도 끈다
const ALL = { market: true, school: true, treatment: true, focus: true };
const ids = T => T.G('EVENTS.map(e => e.id)');
const life = (T, o = {}) => { T.G('startLife()'); const s = T.S(); setAge(s, o.age == null ? 20 : o.age); T.G(`S.job = ${J(o.job || 'adventurer')}; S.valis = ${o.valis == null ? 5000 : o.valis}; S.hp = ${o.hp == null ? 80 : o.hp}; S.pendingFollowup = null; S.currentEventId = null`);
  if (o.region) T.G(`S.location = { ...(S.location || {}), regionId: ${J(o.region)} }; S.residence = { ...(S.residence || {}), regionId: ${J(o.region)} }`); return s; };
const ok = (T, id) => T.G(`match(EVENTS.find(e => e.id === ${J(id)}).cond || {}, EVENTS.find(e => e.id === ${J(id)}))`);

test('B2G-1 [정적] 관문 기본 켬(2026-12-08 활성화) · 위치 · 연결 2곳 · 난수 없음', () => {
  check('B2G-1a 디스크 관문 줄 = 4개 모두 켬(1회, 2026-12-08 활성화)', GATE_LINE === ACT && (JS.match(/const B2_GATES = /g) || []).length === 1, GATE_LINE);
  const at = JS.indexOf('// ── B2 결과가 바뀌는 화면 기능'), blk = JS.slice(at).split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
  check('B2G-1b 묶음은 파일 끝(B2-1 뒤) · Math.random 없음', at > JS.indexOf('// ── B2-1 #8 자동 진행 중 성찰 표시') && !/Math\.random/.test(blk));
  check('B2G-1c 기존 줄 연결 2곳(판정 확률 + b2ChanceBonus · 가중치 × b2FocusWeight)', /w2LuckChanceBonus\(chance\) \+ b2ChanceBonus\(chance\);/.test(JS) && /\? 0\.12 : 1\) \* b2FocusWeight\(e\) \}/.test(JS));
});

test('B2G-1d [합성 · 디스크 기본] 활성화 뒤 기본 구성(2026-12-08): b2_ 사건 3개 · 지역 등록 · 진학 보정 · 초점 켬 · 가족 3개 꺼짐', () => {
  const T = makeCtx(); const L = ids(T);
  // 2026-12-09 B2F 가족 3개 활성화(루카 사전 승인, ChatGPT B2F QA2 1차 통과 뒤) 의도적 시험 변경: 디스크 EVENTS 에 가족 사건 b2_borrow · b2_hidden_legacy 도 각 1개
  check('B2G-1d1 기본 EVENTS 에 b2_market · b2_school · b2_treatment · b2_borrow · b2_hidden_legacy 각 1개', ['b2_market', 'b2_school', 'b2_treatment', 'b2_borrow', 'b2_hidden_legacy'].every(x => L.filter(y => y === x).length === 1), L.filter(x => /^b2_/.test(x)));
  check('B2G-1d2 세 사건 모두 EVENT_AREA 등록', ['b2_market', 'b2_school', 'b2_treatment'].every(x => Array.isArray(T.G(`EVENT_AREA[${J(x)}]`))));
  // 2026-12-09 B2F 가족 3개 활성화(루카 사전 승인, ChatGPT B2F QA2 1차 통과 뒤) 의도적 시험 변경: B2F_GATES 3개 켬
  check('B2G-1d3 디스크 B2_GATES 4개 켬 · B2F_GATES 3개 켬', J(T.G('B2_GATES')) === J({ market: true, school: true, treatment: true, focus: true }) && J(T.G('B2F_GATES')) === J({ household: true, inheritance: true, orphan: true }));
  check('B2G-1d4 치료 회복량 +15 그대로', J(T.G("((EVENTS.find(e => e.id === 'b2_treatment') || {}).choices || [{}])[0].fx?.hp")) === '15');   // QA3(2026-12-09): 치료 사건이 없을 때 예외 대신 FAIL 로 끝나게(BGM18 첫 실행 '오류' 반영)
});

test('B2G-2 [합성 · 끈 사본] 꺼짐: 사건 · 화면 · 보정 모두 그대로', () => {
  const T = makeCtx({ patch: gate({}) }); life(T, { age: 20, region: 'orario' });   // 2026-12-08 활성화 뒤 의도적 시험 변경: 꺼진 동작은 끈 사본으로
  check('B2G-2a EVENTS 에 b2_ 사건 없음', !ids(T).some(x => /^b2_/.test(x)));
  T.G("b2FocusUi = 'dungeon'; b2FocusAge = S.age"); check('B2G-2b 초점 칸 없음 · 직접 고른 값이 있어도 초점 null · 가중치 배율 1', T.G('b2FocusSelect') === null && T.G('b2FocusNow()') === null && T.G("EVENTS.every(e => b2FocusWeight(e) === 1)") === true); T.G("b2FocusUi = 'auto'");
  T.G("S.flags.push('b2_academy'); S.currentEventId = 'theology'");
  check('B2G-2c 학구 표지가 있어도 확률 보정 0', T.G("b2ChanceBonus(EVENTS.find(e => e.id === 'theology').choices[0].chance)") === 0);
});

test('B2G-3 [합성] 관문 키 · 값 검사', () => {
  for (const bad of ['const B2_GATES = { market: 1, school: false, treatment: false, focus: false };', 'const B2_GATES = { market: false, school: false, treatment: false, focus: false, extra: true };']) {
    let threw = ''; try { makeCtx({ patch: [['script.js', GATE_LINE, bad]] }); } catch (e) { threw = String(e && e.message); }
    check(`B2G-3 잘못된 관문 → 불러올 때 예외: ${bad.slice(18, 60)}`, /B2: 관문 키/.test(threw), threw);
  }
});

test('B2G-4 [합성 · 켠 사본] 시장 들르기(B2-3 #32)', () => {
  const T = makeCtx({ patch: gate({ market: true }) }); const L = ids(T);
  check('B2G-4a 시장 사건 1개 · buy_dual_potion 바로 뒤 · 지역 surface · 다른 b2_ 사건 없음', L.filter(x => x === 'b2_market').length === 1 && L[L.indexOf('buy_dual_potion') + 1] === 'b2_market' && J(T.G('EVENT_AREA.b2_market')) === J(['surface']) && L.filter(x => /^b2_/.test(x)).length === 1);
  life(T, { age: 20, region: 'orario' });
  check('B2G-4b 오라리오 모험자(발리스 5,000) → 자격 있음', ok(T, 'b2_market') === true);
  T.G("S.job = 'farmer'"); check('B2G-4c 비모험자 → 자격 없음', ok(T, 'b2_market') === false);
  T.G("S.job = 'adventurer'; S.location = { ...S.location, regionId: 'melen' }"); check('B2G-4d 오라리오 밖 → 자격 없음', ok(T, 'b2_market') === false);
  T.G("S.location = { ...S.location, regionId: 'orario' }; S.items = ['dual_potion']");
  check('B2G-4e 듀얼 포션을 이미 지니면 그 선택지만 숨김(3 → 2)', T.G("visibleChoices(EVENTS.find(e => e.id === 'b2_market')).length") === 2);
  check('B2G-4f 사건 · 아이템은 기존 것만(dual_potion)', T.G("gachaData.items.some(i => i.id === 'dual_potion')") === true);
});

test('B2G-5 [합성 · 켠 사본] 진학 · 치료 결정 카드(B2-2 #5)', () => {
  const T = makeCtx({ patch: gate({ school: true, treatment: true }) }); const L = ids(T);
  check('B2G-5a 진학 사건은 theology 뒤 · 치료 사건은 healer_shift 뒤', L[L.indexOf('theology') + 1] === 'b2_school' && L[L.indexOf('healer_shift') + 1] === 'b2_treatment');
  life(T, { age: 12, job: 'child', region: 'orario' });
  check('B2G-5b 12세 오라리오 아이 → 진학 자격', ok(T, 'b2_school') === true);
  T.G('S.age = 13'); check('B2G-5c 13세 → 진학 자격 없음', ok(T, 'b2_school') === false);
  life(T, { age: 20, region: 'orario' });
  T.G("S.flags.push('b2_academy'); S.currentEventId = 'theology'"); const c0 = T.calls();
  check('B2G-5d 학구 표지 + 신성문자 강의 도전 선택지 → +0.15 · 난수 0', T.G("b2ChanceBonus(EVENTS.find(e => e.id === 'theology').choices[0].chance)") === 0.15 && T.calls() === c0);
  check('B2G-5e2 신성문자 강의 중이라도 다른 판정 객체 → 0', T.G("b2ChanceBonus(EVENTS.find(e => e.id === 'minotaur').choices[0].chance)") === 0);
  T.G("S.currentEventId = 'minotaur'"); check('B2G-5e 다른 사건 판정 → 0', T.G("b2ChanceBonus(EVENTS.find(e => e.id === 'minotaur').choices[0].chance)") === 0);
  T.G("S.flags = S.flags.filter(f => f !== 'b2_academy'); S.currentEventId = 'theology'"); check('B2G-5f 학구 표지 없음 → 0', T.G("b2ChanceBonus(EVENTS.find(e => e.id === 'theology').choices[0].chance)") === 0);
  T.G('S.hp = 35'); check('B2G-5g hp 35 · 오라리오 · 발리스 5,000 → 치료 자격', ok(T, 'b2_treatment') === true);
  T.G('S.hp = 50'); check('B2G-5h hp 50 → 치료 자격 없음', ok(T, 'b2_treatment') === false);
  check('B2G-5j 치료 회복량 hp +15 · 비용 1,500(루카 2026-12-07 B2-B)', T.G("JSON.stringify(EVENTS.find(e => e.id === 'b2_treatment').choices[0].fx)") === J({ valis: -1500, hp: 15 }));
  check('B2G-5i 치료 선택지는 hp 회복 · 발리스만(사망 · 부상 판정 키 없음)', T.G("J = JSON.stringify(EVENTS.find(e => e.id === 'b2_treatment').choices); !/die|chance|injur/.test(J)") === true);
});

test('B2G-6 [합성 · 켠 사본] 올해의 초점(B2-4 #4): 사건 가중치만', () => {
  const T = makeCtx({ patch: gate({ focus: true }) });
  check('B2G-6a 사건 목록은 그대로(초점은 사건을 더하지 않음) · 초점 칸 있음', !ids(T).some(x => /^b2_/.test(x)) && T.G('!!b2FocusSelect && b2FocusSelect.id') === 'b2-focus');
  life(T, { age: 11, job: 'child' }); T.G("b2FocusUi = 'training'; b2FocusAge = S.age"); check('B2G-6b 11세 → 직접 골라도 초점 없음(배율 1)', T.G('b2FocusNow()') === null && T.G('EVENTS.every(e => b2FocusWeight(e) === 1)')); T.G("b2FocusUi = 'auto'");
  T.G('S.age = 12'); check('B2G-6c 12세 아이 자동 = 가중치 없음(초점 null · 모든 배율 1, B2-C)', T.G('b2FocusNow()') === null && T.G('EVENTS.every(e => b2FocusWeight(e) === 1)'));
  life(T, { age: 20 }); const c0 = T.calls();
  const dun = T.G("EVENTS.find(e => (EVENT_AREA[e.id] || []).includes('dungeon')).id"), surf = T.G("EVENTS.find(e => !b2FocusCat.get(e.id).size).id");
  check('B2G-6c2 20세 모험자 자동 = 던전 자동 선택 없음(초점 null · 던전 사건 ×1)', T.G('b2FocusNow()') === null && T.G(`b2FocusWeight(EVENTS.find(e => e.id === ${J(dun)}))`) === 1);
  T.G("b2FocusUi = 'dungeon'; b2FocusAge = S.age");
  check('B2G-6d 20세 모험자 직접 던전 → 던전 사건 ×1.5 · 무관 사건 ×1 · 난수 0', T.G('b2FocusNow()') === 'dungeon' && T.G(`b2FocusWeight(EVENTS.find(e => e.id === ${J(dun)}))`) === 1.5 && T.G(`b2FocusWeight(EVENTS.find(e => e.id === ${J(surf)}))`) === 1 && T.calls() === c0, { dun, surf });
  T.G("S.age = 65; b2FocusUi = 'rest'; b2FocusAge = S.age"); check('B2G-6e 직접 휴식 → 던전 사건 ×0.7 · 무관 사건 ×1', T.G('b2FocusNow()') === 'rest' && T.G(`b2FocusWeight(EVENTS.find(e => e.id === ${J(dun)}))`) === 0.7 && T.G(`b2FocusWeight(EVENTS.find(e => e.id === ${J(surf)}))`) === 1);
  T.G("b2FocusUi = 'auto'"); check('B2G-6e2 65세 자동 = 휴식 자동 선택 없음(던전 사건 ×1)', T.G('b2FocusNow()') === null && T.G(`b2FocusWeight(EVENTS.find(e => e.id === ${J(dun)}))`) === 1);
  T.G('S.age = 30'); const sel = T.el('b2-focus'); sel.value = 'family'; sel.dispatchEvent ? sel.dispatchEvent({ type: 'change' }) : null; T.G("b2FocusUi = 'family'; b2FocusAge = S.age");
  const fam = T.G("(EVENTS.find(e => b2FocusCat.get(e.id).has('family')) || {}).id");
  check('B2G-6f 화면에서 가족 고르면 가족 사건 ×1.5 · 던전 ×1', T.G('b2FocusNow()') === 'family' && !!fam && T.G(`b2FocusWeight(EVENTS.find(e => e.id === ${J(fam)}))`) === 1.5 && T.G(`b2FocusWeight(EVENTS.find(e => e.id === ${J(dun)}))`) === 1, fam);
  T.G("b2FocusUi = 'dungeon'; S.job = 'farmer'");
  check('B2G-6g 비모험자가 던전을 골라도 던전 사건 자격은 그대로 없음(가중치만 바뀜)', T.G(`match(EVENTS.find(e => e.id === ${J(dun)}).cond || {}, EVENTS.find(e => e.id === ${J(dun)}))`) === false);
  check('B2G-6h 분류: 던전 사건은 수련 · 일 표지 없음', T.G("[...b2FocusCat.entries()].every(([id, t]) => !t.has('dungeon') || (!t.has('training') && !t.has('work')))") === true);
});

test('B2G-8 [합성 · 켠 사본] QA1b 초점 연도 · 생애 범위 · 직업별 선택지', () => {
  const T = makeCtx({ patch: gate({ focus: true }) });
  life(T, { age: 20 }); const c0 = T.calls();
  const dun = T.G("EVENTS.find(e => (EVENT_AREA[e.id] || []).includes('dungeon')).id");
  T.G("b2FocusUi = 'dungeon'; b2FocusAge = 20; S.age = 21");
  check('B2G-8a 20세에 고른 초점은 21세 추첨에 적용', T.G('b2FocusNow()') === 'dungeon' && T.G(`b2FocusWeight(EVENTS.find(e => e.id === ${J(dun)}))`) === 1.5);
  T.G('S.age = 22'); check('B2G-8b 사건 없이 해가 더 지나 22세 → 적용 안 함(자동)', T.G('b2FocusNow()') === null);
  T.G("S.age = 21; b2FocusAfterDraw()"); check('B2G-8c 추첨 직후 자동으로 돌림(b2FocusUi auto · 나이 null)', T.G('b2FocusUi') === 'auto' && T.G('b2FocusAge') === null && T.G('b2FocusNow()') === null);
  const cA = T.calls(); T.G("b2FocusUi = 'rest'; b2FocusAge = S.age; globalThis.__sel = b2FocusSelect; b2FocusSelect = null; globalThis.__ad = b2FocusAfterDraw; b2FocusAfterDraw = function () {}; startLife(); b2FocusAfterDraw = globalThis.__ad; b2FocusSelect = globalThis.__sel"); check('B2G-8d 새 생애(startLife) → 자동 초기화(화면 칸 맞추기와 별개로 startLife 자신이 초기화)', T.G('b2FocusUi') === 'auto' && T.G('b2FocusAge') === null);
  life(T, { age: 20 }); const c1 = T.calls();
  check('B2G-8e 직업별 선택지: 모험자 자동 · 던전 · 수련 · 휴식 · 가족', T.G('b2FocusAllowed().join()') === 'auto,dungeon,training,rest,family');
  T.G("S.job = 'farmer'"); check('B2G-8f 비모험자 자동 · 수련 · 일 · 가족 · 휴식', T.G('b2FocusAllowed().join()') === 'auto,training,work,family,rest');
  T.G("b2FocusUi = 'dungeon'; b2FocusAge = S.age"); check('B2G-8g 비모험자에게 허용되지 않은 던전 → 적용 안 함', T.G('b2FocusNow()') === null);
  T.G("S.job = 'adventurer'; b2FocusUi = 'work'; b2FocusAge = S.age"); check('B2G-8h 모험자에게 허용되지 않은 일 → 적용 안 함', T.G('b2FocusNow()') === null);
  check('B2G-8i 초점 판정 · 초기화 · 허용 검사에서 난수 0(생애 시작 제외)', T.calls() === c1 && cA === c0, { c0, cA, c1 });
});

test('B2G-7 [합성 · 켠 사본] 모두 켬: 사건 3개 · 중복 없음 · 사건 검증 통과', () => {
  const T = makeCtx({ patch: gate(ALL) }); const L = ids(T);
  check('B2G-7a b2_ 사건 3개 · 사건 id 중복 없음', L.filter(x => /^b2_/.test(x)).length === 3 && new Set(L).size === L.length);
  const v = T.G("typeof validateEvents === 'function' ? validateEvents(EVENTS) : null");
  check('B2G-7b 불러오기 성공(조건 키 검사 포함)', v === null || v === true || (v && v.ok !== false), v);
});

R.finish('b2_gates_test');
