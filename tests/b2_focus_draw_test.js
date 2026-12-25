// B2 QA1c 올해의 초점 — 실제 사건 추첨 경계 · 직업 변경 즉시 검사 시험(ChatGPT B2 QA1b 재검수 2026-12-08 보완 1 · 2).
// 방법: 같은 시드의 게임 사본 두 개(A = 초점 직접 선택, B = 자동)를 같은 순서로 진행하고, 실제 nextYear() 를 부른다(Mock DOM).
//   추첨 감시: getRandomItemByWeight 를 감싸 '사건 추첨'(마지막 후보가 none 인 호출)마다 (나이, b2FocusUi, b2FocusNow()) 를 기록한다. 감시는 원래 함수를 그대로 먼저 부르므로 난수 소비는 같다.
//   표기: [실제 경로] = 게임 nextYear 의 해당 분기를 실제로 지난다(상태 준비만 합성). [합성 강제] = 추첨 결과나 판정 함수를 시험이 바꿔 그 분기로 보낸다.
//   S 변화: A 와 B 의 S 를 비교한다(초점은 S 를 바꾸지 않으므로 추첨 전 정지 단계에서는 A = B, 추첨 단계에서는 뽑힌 사건이 달라 생기는 차이만 허용). 난수: A 와 B 의 호출 수를 비교하고, 초점 함수만 따로 부를 때 0 인지 본다.
// 관문: 격리 사본에서 B2_GATES.focus 만 켠다(디스크 기본값 = 모두 꺼짐). 사용: node tests/b2_focus_draw_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, setAge } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const OFF = 'const B2_GATES = { market: false, school: false, treatment: false, focus: false };';
const DISK = (JS.match(/const B2_GATES = \{[^}]*\};/g) || [])[0];   // 2026-12-08 활성화 뒤 의도적 시험 변경: 디스크 줄(4개 켬)을 읽어 초점만 켠 격리 사본으로 바꾼다
const ACT = 'const B2_GATES = { market: true, school: true, treatment: true, focus: true };';
const ON = [['script.js', DISK, 'const B2_GATES = { market: false, school: false, treatment: false, focus: true };'], ...require('./lib_pt3_gates.js').PT3E_OFF];   // 2026-12-25 PT3-E 활성화(루카 결정 카드 '권장값 그대로 켜기') 의도적 시험 변경: 학구는 진학 카드(b2_school)가 있어야 하므로 school 을 끈 사본에서는 학구도 끈다
const SPY = `globalThis.__log = []; globalThis.__force = null; (function () { const g0 = getRandomItemByWeight; getRandomItemByWeight = function (items) {
  const isDraw = Array.isArray(items) && items.length > 0 && items[items.length - 1] && items[items.length - 1].none === true;
  if (isDraw) __log.push({ age: S.age, ui: b2FocusUi, now: b2FocusNow(), w: items.filter(x => !x.none).map(x => [x.id, x.w, b2FocusCat && b2FocusCat.get(x.id) ? [...b2FocusCat.get(x.id)] : []]) });
  const r = g0.apply(this, arguments);
  if (isDraw && __force) { const f = __force; __force = null; if (f === 'none') return items[items.length - 1]; if (f === 'recheck') { const e = items.find(x => !x.none); return e ? { ...e } : r; } }
  return r; }; })();`;
// 같은 시드 사본 둘. A 는 초점 선택, B 는 자동. 준비 단계(startLife · 나이 설정)는 같다
function pair(o) {
  const mk = () => { const T = makeCtx({ patch: ON }); T.G('startLife()'); setAge(T.S(), o.age); T.G(`S.job = ${J(o.job || 'adventurer')}; S.hp = 90; S.valis = 5000; S.pendingFollowup = null; S.currentEventId = null`); T.G(SPY); if (o.prep) o.prep(T); return T; };
  const A = mk(), B = mk();
  if (o.focus) A.G(`b2FocusUi = ${J(o.focus)}; b2FocusAge = S.age`);   // [합성] 화면 선택과 같은 값(선택 칸 change 처리기와 같은 두 변수)
  return { A, B };
}
const SS = T => T.G('JSON.stringify(S)');
const step = (A, B, code) => { const a0 = A.calls(), b0 = B.calls(); A.G(code); B.G(code); return { ra: A.calls() - a0, rb: B.calls() - b0 }; };
const log = T => T.G('__log.slice()');
const diffKeys = (A, B) => { const a = A.G('S'), b = B.G('S'); return Object.keys(a).filter(k => J(a[k]) !== J(b[k])); };
// 추첨이 사건을 바꾸면 생기는 S 차이로 허용하는 키(사건 표시 · 기록 관련)
const DRAW_KEYS = new Set(['currentEventId', 'recentEvents', 'lastEventPhase', 'eventCounts', 'done', 'logHistory', 'currentChoices', 'shown', 'displaySeq']);

test('B2FD-0 [정적] 연결: 추첨 직후 초기화 · setJob 즉시 검사 · 가중치 계산 직전 방어', () => {
  check('B2FD-0a 추첨 줄 끝에 b2FocusAfterDraw() (같은 줄)', /const e = getRandomItemByWeight\(\[\.\.\.pool, \{ w: 5, none: true \}\], 'w'\); b2FocusAfterDraw\(\);/.test(JS));
  check('B2FD-0b setJob 의 S.job = job 바로 뒤 b2FocusOnJobChange() (같은 줄)', /S\.job = job; b2FocusOnJobChange\(\);/.test(JS));
  check('B2FD-0c b2FocusNow 가 b2FocusValid(허용 목록 · 나이 범위)를 다시 봄', /B2_DATA\.focusList\.includes\(b2FocusUi\) && b2FocusValid\(\) \? b2FocusUi/.test(JS));
  check('B2FD-0d 디스크 관문 = 4개 켬(2026-12-08 활성화)', DISK === ACT && !JS.includes(OFF));
});

test('B2FD-1 [실제 경로] 일반 사건 추첨', () => {
  const { A, B } = pair({ age: 20, focus: 'training' });
  const r = step(A, B, 'nextYear()'); const L = log(A), LB = log(B);
  const extra = diffKeys(A, B).filter(k => !DRAW_KEYS.has(k));
  check('B2FD-1a 첫 추첨(21세)에 수련 1회 적용 · 그 뒤 추첨은 자동', L.length >= 1 && L[0].age === 21 && L[0].now === 'training' && L.slice(1).every(x => x.now === null), L);
  { const wa = L[0] ? L[0].w : [], wb = LB[0] ? LB[0].w : [], m = new Map(wb.map(x => [x[0], x[1]]));
    const dun = wa.filter(x => x[2].includes('training')), oth = wa.filter(x => !x[2].includes('training'));
    check('B2FD-1f 실제 후보 가중치: 수련 표지 사건은 A = B × 1.5, 나머지는 A = B(후보 목록 같음)', wa.length === wb.length && dun.length > 0 && dun.every(x => Math.abs(x[1] - m.get(x[0]) * 1.5) < 1e-9) && oth.every(x => x[1] === m.get(x[0])), { dun: dun.map(x => x[0]), n: wa.length }); }
  check('B2FD-1b 추첨 뒤 b2FocusUi 자동 · 나이 null', A.G('b2FocusUi') === 'auto' && A.G('b2FocusAge') === null);
  check('B2FD-1c 대조 B(자동)는 모든 추첨 null', LB.every(x => x.now === null), LB);
  check('B2FD-1d 난수 호출 수 A = B(초점이 난수를 더 쓰지 않음)', r.ra === r.rb, r);
  check('B2FD-1e S 차이는 뽑힌 사건 관련 키만', extra.length === 0, { extra, all: diffKeys(A, B) });
});

test('B2FD-2 [합성 강제] 사건 없음이 뽑힌 경우', () => {
  const { A, B } = pair({ age: 20, focus: 'dungeon' });
  A.G("__force = 'none'"); B.G("__force = 'none'");
  const r = step(A, B, 'nextYear()'); const L = log(A);
  check('B2FD-2a 첫 추첨(21세) 던전 적용 → 사건 없음 → 다음 해(22세) 추첨은 자동', L.length >= 2 && L[0].age === 21 && L[0].now === 'dungeon' && L[1].age === 22 && L.slice(1).every(x => x.now === null), L);
  check('B2FD-2b 끝난 뒤 자동', A.G('b2FocusUi') === 'auto');
  check('B2FD-2c 난수 A = B', r.ra === r.rb, r);
  check('B2FD-2d S 차이는 뽑힌 사건 관련 키만', diffKeys(A, B).filter(k => !DRAW_KEYS.has(k)).length === 0, diffKeys(A, B));
});

test('B2FD-3 [합성 강제] 사건 재검사 실패로 continue', () => {
  const { A, B } = pair({ age: 20, focus: 'dungeon' });
  A.G("__force = 'recheck'"); B.G("__force = 'recheck'");
  const r = step(A, B, 'nextYear()'); const L = log(A);
  const diag = A.G("followupDiagLog.filter(d => d.event === 'event_recheck_failed').length");
  check('B2FD-3a 재검사 실패 진단 1건 이상(실제 continue 분기를 지남)', diag >= 1, diag);
  check('B2FD-3b 첫 추첨(21세) 던전 적용 → continue 뒤 22세 추첨은 자동', L.length >= 2 && L[0].age === 21 && L[0].now === 'dungeon' && L[1].age === 22 && L.slice(1).every(x => x.now === null), L);
  check('B2FD-3c 난수 A = B', r.ra === r.rb, r);
});

test('B2FD-4 [실제 경로] 후속 선택 대기 중에는 유지, 풀린 뒤 추첨 1번에 적용', () => {
  const { A, B } = pair({ age: 20, focus: 'training' });
  A.G('S.pendingFollowup = { seq: 99, test: true }'); B.G('S.pendingFollowup = { seq: 99, test: true }');
  const s0 = SS(A), r0 = step(A, B, 'nextYear()');
  check('B2FD-4a 대기 중 nextYear → 추첨 없음 · 초점 유지 · S 그대로 · 난수 0', log(A).length === 0 && A.G('b2FocusUi') === 'training' && SS(A) === s0 && r0.ra === 0 && r0.rb === 0, r0);
  A.G('S.pendingFollowup = null'); B.G('S.pendingFollowup = null');
  const r = step(A, B, 'nextYear()'); const L = log(A);
  check('B2FD-4b 풀린 뒤 첫 추첨(21세) 수련 적용 · 그 뒤 자동', L.length >= 1 && L[0].age === 21 && L[0].now === 'training' && L.slice(1).every(x => x.now === null) && A.G('b2FocusUi') === 'auto', L);
  check('B2FD-4c 난수 A = B', r.ra === r.rb, r);
});

test('B2FD-5 [실제 경로] 성찰 카드에서 돌아오는 경우(같은 해)', () => {
  const prep = T => T.G("reflectionUiLifeGen = lifeGen; $('auto').checked = false");
  const { A, B } = pair({ age: 14, job: 'farmer', focus: 'training', prep });
  const r0 = step(A, B, 'nextYear()');
  const shown = A.G('!!reflectionResume'), ageA = A.G('S.age');
  check('B2FD-5a 15세 성찰 카드 표시(실제 reflectionDue) · 추첨 없음 · 초점 유지', shown && ageA === 15 && log(A).length === 0 && A.G('b2FocusUi') === 'training', { shown, ageA, log: log(A) });
  check('B2FD-5b 성찰 단계 S: A = B · 난수 A = B', SS(A) === SS(B) && r0.ra === r0.rb, r0);
  const r = step(A, B, 'nextYear()'); const L = log(A);
  check('B2FD-5c 돌아온 뒤 같은 15세 추첨에 수련 1회 적용(나이 다시 안 늘어남) · 그 뒤 자동', L.length >= 1 && L[0].age === 15 && L[0].now === 'training' && L.slice(1).every(x => x.now === null) && A.G('b2FocusUi') === 'auto', L);
  check('B2FD-5d 난수 A = B', r.ra === r.rb, r);
});

test('B2FD-6 [합성 강제] 팔나 수여 카드가 먼저 표시되는 경우(falnaOfferReady · falnaOfferEvent 를 시험이 대체 — 실제 팔나 수여 조건으로 생긴 카드가 아님)', () => {
  const st = (T) => ({ age: T.G('S.age'), ui: T.G('b2FocusUi'), focusAge: T.G('b2FocusAge'), now: T.G('b2FocusNow()') });
  const info = (tag, o) => console.log('INFO ' + tag + ' ' + J(o));
  // (A) 해 넘기기 전 카드(nextYear 첫머리, 나이 증가 전): 추첨 없음 · 초점 유지 → 카드 처리 뒤 nextYear 의 21세 추첨에 1회 → 추첨 직후 자동
  const stubFirst = "globalThis.__fr = [true]; falnaOfferReady = function () { return __fr.length ? __fr.shift() : false; }; falnaOfferEvent = function () { return EVENTS.find(e => e.id === 'falna_offer') || EVENTS[0]; }";
  { const { A, B } = pair({ age: 20, focus: 'dungeon' }); A.G(stubFirst); B.G(stubFirst);
    info('6A.0 고른 직후', st(A));
    const s0 = SS(A), r0 = step(A, B, 'nextYear()'); info('6A.1 첫머리 카드 nextYear', { ...st(A), draws: log(A), rngA: r0.ra, rngB: r0.rb, S_A_eq_B: SS(A) === SS(B) });
    check('B2FD-6a 첫머리 팔나 카드 → 추첨 없음 · 나이 그대로 · 초점 유지 · 난수 A = B', log(A).length === 0 && A.G('S.age') === 20 && A.G('b2FocusUi') === 'dungeon' && r0.ra === r0.rb, { r0, log: log(A) });
    check('B2FD-6b 그 단계 S: A = B', SS(A) === SS(B));
    const r = step(A, B, 'nextYear()'); const L = log(A); info('6A.2 카드 처리 뒤 nextYear', { ...st(A), draws: L.map(x => ({ age: x.age, now: x.now })), rngA: r.ra, rngB: r.rb });
    check('B2FD-6c 다음 nextYear 의 21세 추첨에 던전 1회 적용 · 그 뒤 자동', L.length >= 1 && L[0].age === 21 && L[0].now === 'dungeon' && L.slice(1).every(x => x.now === null) && A.G('b2FocusUi') === 'auto', L);
    check('B2FD-6d 난수 A = B', r.ra === r.rb, r);
    check('B2FD-6d2 추첨 직후 자동 초기화(b2FocusAge null)', A.G('b2FocusAge') === null && A.G('b2FocusNow()') === null); }
  // (B) 해를 넘긴 뒤 카드(21세 추첨 자리): 21세에 초점 소비 안 됨 → 22세 추첨은 나이 범위 밖이라 자동 · 이전 초점 적용 안 됨
  const stubIn = "globalThis.__fr = [false, true]; falnaOfferReady = function () { return __fr.length ? __fr.shift() : false; }; falnaOfferEvent = function () { return EVENTS.find(e => e.id === 'falna_offer') || EVENTS[0]; }";
  { const { A, B } = pair({ age: 20, focus: 'dungeon' }); A.G(stubIn); B.G(stubIn);
    info('6B.0 고른 직후', st(A));
    const r0 = step(A, B, 'nextYear()'); info('6B.1 21세 추첨 자리 카드 nextYear', { ...st(A), draws: log(A), rngA: r0.ra, rngB: r0.rb });
    check('B2FD-6e 21세 팔나 카드(추첨 자리) → 추첨 없음(21세 초점 소비 안 됨) · 초점 값은 남음(21 ≤ 고른 나이 + 1) · 난수 A = B', log(A).length === 0 && A.G('S.age') === 21 && A.G('b2FocusUi') === 'dungeon' && r0.ra === r0.rb, { r0, log: log(A) });
    const r = step(A, B, 'nextYear()'); const L = log(A); info('6B.2 다음 nextYear', { ...st(A), draws: L.map(x => ({ age: x.age, ui: x.ui, now: x.now })), rngA: r.ra, rngB: r.rb });
    check('B2FD-6f 22세 추첨: b2FocusUi 는 아직 던전이지만 나이 범위 밖이라 b2FocusNow = null(이전 초점 적용 안 됨) · 추첨 뒤 초기화', L.length >= 1 && L[0].age === 22 && L[0].ui === 'dungeon' && L.every(x => x.now === null) && A.G('b2FocusUi') === 'auto', L);
    check('B2FD-6g 난수 A = B', r.ra === r.rb, r); }
});

test('B2FD-7 [합성 호출] 직업 변경 즉시 검사(setJob 직접 호출 — 실제 생애의 직업 변경 사건이 아님)', () => {
  const run = (job0, focus, job1) => { const { A, B } = pair({ age: 20, job: job0, focus }); const r = step(A, B, `setJob(${J(job1)})`); return { ui: A.G('b2FocusUi'), age: A.G('b2FocusAge'), now: A.G('b2FocusNow()'), sameS: SS(A) === SS(B), r }; };
  const a = run('adventurer', 'dungeon', 'farmer'), b = run('farmer', 'work', 'adventurer'), c = run('adventurer', 'training', 'farmer'), d = run('farmer', 'family', 'adventurer'), e = run('adventurer', 'rest', 'merchant');
  check('B2FD-7a 모험자 → 비모험자: 던전 즉시 자동(renderStats 없이)', a.ui === 'auto' && a.age === null && a.now === null, a);
  check('B2FD-7b 비모험자 → 모험자: 일 즉시 자동', b.ui === 'auto' && b.age === null && b.now === null, b);
  check('B2FD-7c 허용되는 초점(수련 · 가족 · 휴식)은 직업이 바뀌어도 유지', c.ui === 'training' && c.now === 'training' && d.ui === 'family' && d.now === 'family' && e.ui === 'rest' && e.now === 'rest', { c, d, e });
  check('B2FD-7d 직업 변경 + 초점 검사: S 는 초점 선택 여부와 무관(A = B) · 난수 0', [a, b, c, d, e].every(x => x.sameS && x.r.ra === 0 && x.r.rb === 0), [a, b, c, d, e].map(x => x.r));
});

test('B2FD-10 [실제 사건 효과 경로] choose() 로 실제 사건 선택지를 고름(상태 준비 · choose 직접 호출은 합성, 버튼 클릭 아님)', () => {
  // (가) 모험자 → 상인: career_pivot '안전한 생업으로 전환한다'(fx.job merchant → applyEffects → setJob)
  const pick = (T, id, label) => T.G(`(function () { const e = EVENTS.find(x => x.id === ${J(id)}); S.currentEventId = e.id; const c = e.choices.find(x => x.label === ${J(label)}); choose(c); return S.job; })()`);
  for (const [focus, keep] of [['dungeon', false], ['training', true]]) {
    const { A, B } = pair({ age: 30, job: 'adventurer', focus }); A.G("S.flags = S.flags.filter(f => f !== 'career_pivot_done')"); B.G("S.flags = S.flags.filter(f => f !== 'career_pivot_done')");
    const a0 = A.calls(), b0 = B.calls(); const jobA = pick(A, 'career_pivot', '안전한 생업으로 전환한다'); pick(B, 'career_pivot', '안전한 생업으로 전환한다');
    const ui = A.G('b2FocusUi');
    check(`B2FD-10${keep ? 'b' : 'a'} career_pivot → 상인: ${focus} ${keep ? '유지' : '즉시 자동'} · S A = B · 난수 A = B`, jobA === 'merchant' && (keep ? ui === focus : ui === 'auto') && SS(A) === SS(B) && (A.calls() - a0) === (B.calls() - b0), { jobA, ui, ra: A.calls() - a0, rb: B.calls() - b0 });
  }
  // (나) 아이 → 모험자: join '파밀리아의 문을 두드리고 다닌다'(recruit → rollFamiliaBody → setJob). 결과가 난수에 달려 시드를 바꿔 모험자가 된 첫 경우를 쓴다
  let found = null;
  for (let seed = 1; seed <= 60 && !found; seed++) {
    const T = makeCtx({ patch: ON, seed }); T.G('startLife()'); setAge(T.S(), 14); T.G("S.job = 'child'; S.hp = 90; S.pendingFollowup = null; S.familia = null; S.race = (MODS.races && Object.keys(MODS.races).find(r => r !== 'human' && r !== 'pallum')) || S.race");
    T.G("b2FocusUi = 'work'; b2FocusAge = S.age");
    try { const job = pick(T, 'join', '파밀리아의 문을 두드리고 다닌다'); if (job === 'adventurer') found = { seed, job, ui: T.G('b2FocusUi'), age: T.G('b2FocusAge') }; } catch (_) {}
  }
  check('B2FD-10c join → 모험자(실제 입단 경로의 setJob): 일 즉시 자동', !!found && found.ui === 'auto' && found.age === null, found);
  // (다) 아이 → 서포터: join '서포터 일을 구한다'(flags supporter → setJob('supporter')) — 비모험자끼리라 일 유지
  { const { A } = pair({ age: 14, job: 'child', focus: 'work' }); const job = pick(A, 'join', '모험자들 곁에서 서포터 일을 구한다');
    check('B2FD-10d join → 서포터: 일 유지(비모험자끼리)', job === 'supporter' && A.G('b2FocusUi') === 'work', { job, ui: A.G('b2FocusUi') }); }
});

test('B2FD-11 [합성] 되돌리기(롤백)가 S.job 을 setJob 없이 되돌리는 경로 — 가중치 직전 방어로 처리', () => {
  // ROLLBACK_VALUE_FIELDS 에 job 이 있어 선택 처리 실패 시 S.job 이 이전 값으로 직접 복원된다(setJob 을 거치지 않음). 초점은 S 밖이라 복원되지 않는다.
  const { A } = pair({ age: 20, job: 'farmer', focus: 'work' });
  A.G("setJob('adventurer')");   // 되돌려질 선택 처리 안의 직업 변경 → 일 즉시 자동
  const mid = A.G('b2FocusUi'); A.G("S.job = 'farmer'");   // 롤백이 하는 직접 복원과 같은 대입
  check('B2FD-11a 롤백 뒤에는 초점이 자동으로 남음(보수적) · b2FocusNow null', mid === 'auto' && A.G('b2FocusUi') === 'auto' && A.G('b2FocusNow()') === null);
  A.G("b2FocusUi = 'dungeon'; b2FocusAge = S.age");   // 반대 방향: 허용되지 않는 값이 남아 있는 상태(합성)
  check('B2FD-11b 허용되지 않는 값이 남아도 가중치 직전 방어로 적용 안 됨', A.G('b2FocusNow()') === null);
});

test('B2FD-12 [롤백 복원 함수 실제 사용 + 합성 주입] 롤백 뒤 초점 방어 — 원본 로그(INFO R…)', () => {
  // 선택 처리 실패 때 쓰는 실제 함수 takeRollbackSnapshot / restoreRollbackSnapshot 을 시험이 직접 부른다(실패를 일으키는 사건 처리 자체는 합성).
  const info = (tag, o) => console.log('INFO ' + tag + ' ' + J(o));
  const st = T => ({ job: T.G('S.job'), ui: T.G('b2FocusUi'), focusAge: T.G('b2FocusAge'), now: T.G('b2FocusNow()') });
  const cand = T => T.G(`(function () { const out = []; for (const e of EVENTS) { if (e.system) continue; const cs = eventCondSnapshot(e.cond); if (!cs.ok || !match(cs.snap, e) || visibleChoices(e).length === 0) continue; const t = b2FocusCat && b2FocusCat.get(e.id) ? [...b2FocusCat.get(e.id)] : []; out.push([e.id, b2FocusWeight(e), t.join('+')]); } return out; })()`);
  const dunW = T => T.G("EVENTS.filter(e => (EVENT_AREA[e.id] || []).includes('dungeon')).map(e => b2FocusWeight(e))");
  // R1: 모험자 · 수련(두 직업 모두 허용) → 거래 안 직업 상인 → 롤백으로 모험자 복원
  { const { A } = pair({ age: 30, job: 'adventurer', focus: 'training' });
    info('R1.0 롤백 직전', st(A)); A.G('globalThis.__rb = takeRollbackSnapshot(); setJob("merchant")'); info('R1.1 거래 안 setJob(merchant) 뒤', st(A));
    const s0 = SS(A), c0 = A.calls(); A.G('restoreRollbackSnapshot(__rb)'); const r1 = st(A); info('R1.2 롤백 직후', { ...r1, rngRestore: A.calls() - c0 });
    check('B2FD-12a R1 롤백 → 모험자 복원 · 허용되는 수련 유지 · b2FocusNow 수련', r1.job === 'adventurer' && r1.ui === 'training' && r1.now === 'training'); }
  // R2: 모험자 · 던전 → 거래 안 상인(즉시 자동) → 롤백으로 모험자 복원: 초점은 자동으로 남음(초점은 S 밖이라 복원되지 않음)
  { const { A } = pair({ age: 30, job: 'adventurer', focus: 'dungeon' });
    info('R2.0 롤백 직전', st(A)); A.G('globalThis.__rb = takeRollbackSnapshot(); setJob("merchant")'); info('R2.1 거래 안 setJob(merchant) 뒤', st(A));
    A.G('restoreRollbackSnapshot(__rb)'); const r2 = st(A); info('R2.2 롤백 직후', r2);
    check('B2FD-12b R2 롤백 → 모험자 복원 · 초점은 자동으로 남음(보수적) · b2FocusNow null', r2.job === 'adventurer' && r2.ui === 'auto' && r2.now === null); }
  // R3: 상인 · 일 → 롤백 직후 '복원된 직업에 허용되지 않는 UI 초점(던전)'이 남은 상태를 합성 주입 → 실제 가중치에 적용 안 됨
  { const { A, B } = pair({ age: 30, job: 'merchant', focus: 'work' });
    info('R3.0 롤백 직전', st(A)); A.G('globalThis.__rb = takeRollbackSnapshot(); setJob("adventurer")'); info('R3.1 거래 안 setJob(adventurer) 뒤', st(A));
    A.G('restoreRollbackSnapshot(__rb)'); info('R3.2 롤백 직후', st(A));
    A.G("b2FocusUi = 'dungeon'; b2FocusAge = S.age");   // [합성 주입] 남아 있는 UI 초점(복원된 상인에게 허용 안 됨)
    const s0 = SS(A), c0 = A.calls(); const r3 = st(A), cw = cand(A), dw = dunW(A); const s1 = SS(A), c1 = A.calls();
    info('R3.3 합성 주입 뒤(복원 직업 상인 · UI 던전)', { ...r3, candidates: cw.length, candWeights: [...new Set(cw.map(x => x[1]))], dungeonEventWeights: [...new Set(dw)], S_same: s0 === s1, rng: c1 - c0 });
    check('B2FD-12c R3 복원 직업 상인 + UI 던전 남음 → b2FocusNow null', r3.job === 'merchant' && r3.ui === 'dungeon' && r3.now === null, r3);
    check('B2FD-12d R3 다음 추첨 후보(실제 조건 통과 사건) b2FocusWeight 모두 1 · 던전 사건 가중치도 1(×1.5 아님)', cw.length > 0 && cw.every(x => x[1] === 1) && dw.length > 0 && dw.every(x => x === 1), { n: cw.length, dw: [...new Set(dw)] });
    check('B2FD-12e R3 판정 · 가중치 계산: S 그대로 · Math.random 0', s0 === s1 && c1 === c0);
    B.G('globalThis.__rb = takeRollbackSnapshot(); setJob("adventurer"); restoreRollbackSnapshot(__rb)');
    const r = step(A, B, 'nextYear()'); const L = log(A); info('R3.4 다음 nextYear', { ...st(A), draws: L.map(x => ({ age: x.age, ui: x.ui, now: x.now })), rngA: r.ra, rngB: r.rb });
    check('B2FD-12f R3 다음 실제 추첨: 초점 적용 없음(now null) · 난수 A = B(B = 같은 과정, 주입 없음)', L.length >= 1 && L.every(x => x.now === null) && r.ra === r.rb, { L, r }); }
});

test('B2FD-8 [합성] 가중치 계산 직전 방어(화면 맞추기 · setJob 검사를 거치지 않은 경우)', () => {
  const { A } = pair({ age: 20, job: 'adventurer', focus: 'dungeon' });
  A.G("S.job = 'farmer'");   // setJob 을 거치지 않고 직접 바꿈(방어 확인용 합성)
  const c0 = A.calls(), s0 = SS(A);
  check('B2FD-8a b2FocusNow 가 허용 목록을 다시 봐서 null · 던전 사건 가중치 1', A.G('b2FocusNow()') === null && A.G("b2FocusWeight(EVENTS.find(e => (EVENT_AREA[e.id] || []).includes('dungeon')))") === 1);
  check('B2FD-8b 판정은 읽기만: S 그대로 · 난수 0', SS(A) === s0 && A.calls() === c0);
});

test('B2FD-9 [실제 경로] 11세 선택 → 12세 추첨에 1회 적용 · 10세 선택은 12세로 넘어가지 않음', () => {
  { const { A, B } = pair({ age: 11, job: 'child', focus: 'training' });
    const r = step(A, B, 'nextYear()'); const L = log(A);
    check('B2FD-9a 11세에 고른 수련 → 12세 추첨에 적용 · 그 뒤 자동', L.length >= 1 && L[0].age === 12 && L[0].now === 'training' && L.slice(1).every(x => x.now === null), L);
    check('B2FD-9b 난수 A = B', r.ra === r.rb, r); }
  { const { A } = pair({ age: 10, job: 'child', focus: 'training' });
    A.G('nextYear()'); const L = log(A);
    check('B2FD-9c 10세에 (합성으로) 넣은 수련 → 11세 추첨은 12세 전이라 자동(초점 시작 나이)', L.length >= 1 && L[0].age === 11 && L.every(x => x.now === null), L); }
});

R.finish('b2_focus_draw_test');
