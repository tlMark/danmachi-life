// FX2 올해의 초점 '휴식' · '일' 효과 시험(2026-12-24 꺼짐 제출, 2026-12-28 활성화 — 켠 동작 = 디스크, 끈 동작은 격리 사본).
// 표기: [정적] 소스 · 자료. [합성] 나이 · 직업 · 초점을 맞추고 함수를 직접 부른다(Mock DOM). [실제 추첨] 상태 준비만 합성이고 게임 nextYear() 의 추첨을 지난다.
//       [실제 생애] startLife → 첫 버튼 · nextYear 로 끝까지(Mock DOM, 시드 고정). 실제 Chromium 은 fx2_browser_test.js.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, setAge } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const LINE = (JS.match(/const FX2_GATES = \{[^}]*\};/g) || [])[0];
const line = (r, w) => `const FX2_GATES = { rest: ${r}, work: ${w} };`;
const gate = (r, w) => LINE === line(r, w) ? [] : [['script.js', LINE, line(r, w)]];
const J = v => JSON.stringify(v), near = (a, b) => Math.abs(a - b) < 1e-9;
function ctx(r, w, o = {}) {
  const T = makeCtx({ patch: gate(r, w), seed: o.seed });
  if (o.age) { T.G('startLife()'); setAge(T.S(), o.age); T.G(`S.job = ${J(o.job)}; S.hp = 90; S.valis = 5000; S.pendingFollowup = null; S.currentEventId = null; S.household = null`); }
  if (o.focus) T.G(`b2FocusUi = ${J(o.focus)}; b2FocusAge = S.age`);
  return T;
}
const weights = T => T.G('Object.fromEntries(EVENTS.map(e => [e.id, b2FocusWeight(e)]))');
const JOBS = ['child', 'adventurer', 'supporter', 'guild_staff', 'waitstaff', 'merchant', 'farmer', 'healer', 'blacksmith', 'soldier', 'retired'];

test('FX2-0 [정적]', () => {
  check('FX2-0a 디스크 관문 = 둘 다 켜짐(2026-12-28 활성화, 의도적 시험 변경)', LINE === line(true, true), LINE);
  const blk = require('./lib_fx2_approved.js').fx2Block(ROOT);
  check('FX2-0b 블록 SHA-256 승인 값 · 난수 호출 0 · S 에 쓰지 않음', !/Math\.random|getRandomItem/.test(blk) && !/\bS\.[A-Za-z.]+\s*(=(?!=)|\+=|-=|\+\+|--)/.test(blk));
  const T = ctx(false, false);
  check('FX2-0c 꺼짐: b2FocusWeight · u3FocusNote 는 원래 함수(감싸지 않음)', T.G('b2FocusWeight.toString()').includes('b2FocusCat.get(e.id)') && T.G('u3FocusNote.toString()').includes("case 'training'"));
  check('FX2-0d 목록의 사건이 모두 있고 쉬어 가는 목록에 위험 사건이 없음', ctx(true, true).G('[...FX2_DATA.calm, ...FX2_DATA.childWork].every(id => EVENTS.some(e => e.id === id)) && [...FX2_DATA.calm, ...FX2_DATA.childWork].every(id => !fx2Risky(EVENTS.find(e => e.id === id)))'));
  check('FX2-0e 한 번만 적용(다시 불러도 false · 함수 그대로)', ctx(true, true).G('(() => { const w = b2FocusWeight, n = u3FocusNote; return applyFx2Gates({ rest: true, work: true }) === false && w === b2FocusWeight && n === u3FocusNote; })()'));
  let err = ''; try { makeCtx({ patch: [['script.js', LINE, "const FX2_GATES = { rest: true, work: 'x' };"]] }); } catch (e) { err = e.message; }
  check('FX2-0f 관문 값이 boolean 이 아니면 예외', /FX2: 관문/.test(err), err);
});

test('FX2-1 [합성] 휴식: 모든 직업에서 쉬어 가는 사건 ×1.5 · 위험 사건 ×0.7 · 나머지 ×1', () => {
  for (const job of JOBS) {
    const T = ctx(true, false, { age: 30, job, focus: 'rest' }), w = weights(T);
    const calm = T.G('[...FX2_DATA.calm]'), risk = T.G('EVENTS.filter(e => fx2Risky(e)).map(e => e.id)');
    const bad = Object.keys(w).filter(id => !near(w[id], calm.includes(id) ? 1.5 : risk.includes(id) ? 0.7 : 1));
    check(`FX2-1 ${job}: 배율 규칙(쉼 ${calm.length} · 위험 ${risk.length})`, bad.length === 0 && risk.length > 10, bad.map(i => [i, w[i]]));
  }
  const T = ctx(true, false);
  const by = T.G("EVENTS.map(e => [e.id, fx2Risky(e), (EVENT_AREA[e.id] || []).includes('dungeon'), Math.min(0, ...b2EventFx(e).map(f => typeof f.hp === 'number' ? f.hp : 0)), !!(e.cond && e.cond.dungeonReach)])");
  const bad = by.filter(([, r, d, hp, reach]) => r !== (d || reach || hp <= -10));
  check('FX2-1b 분류: 던전 영역 · 도달 층 조건은 모두 위험, 그 밖은 결과 hp ≤ −10 일 때만', bad.length === 0 && by.some(x => x[1] && !x[2]) && by.some(x => x[2]), bad);
  check('FX2-1c 늦게 등록된 던전 사건(w15_irregular · pt3h_upper_irregular)도 위험으로 분류', T.G("['w15_irregular','pt3h_upper_irregular'].every(id => fx2Risky(EVENTS.find(e => e.id === id)))"));
});

test('FX2-2 [합성] 일: 직업 없는 유년기만 바뀜', () => {
  const T = ctx(false, true, { age: 14, job: 'child', focus: 'work' }), w = weights(T), L = T.G('[...FX2_DATA.childWork]');
const old = weights(ctx(false, false, { age: 14, job: 'child', focus: 'work' }));
  check('FX2-2a child: 목록만 ×1.5, 나머지는 원래 함수 값 그대로(2026-12-24 ChatGPT 1차 뒤: 유년기에 자격이 없는 직업 사건의 옛 표지 ×1.5 도 원래 값 유지)', Object.keys(w).every(id => near(w[id], L.includes(id) ? 1.5 : old[id])) && L.every(id => old[id] === 1));
  check('FX2-2d 옛 일 표지가 있는 사건은 모두 유년기에 자격이 없음(그래서 위 차이는 추첨에 나타나지 않음)', T.G("EVENTS.filter(e => b2FocusCat.get(e.id) && b2FocusCat.get(e.id).has('work')).every(e => e.cond && Array.isArray(e.cond.job) && !e.cond.job.includes('child'))"));
  for (const job of JOBS.filter(j => j !== 'child' && j !== 'adventurer')) {
    const a = weights(ctx(false, true, { age: 30, job, focus: 'work' })), b = weights(ctx(false, false, { age: 30, job, focus: 'work' }));
    check(`FX2-2b ${job}: '일' 배율이 관문 끔과 같음`, J(a) === J(b) && Object.values(a).some(x => x === 1.5));
  }
  check('FX2-2c 관문을 끄면 child 의 일은 일자리 사건에 배율 없음(이전 동작)', (() => { const x = weights(ctx(false, false, { age: 14, job: 'child', focus: 'work' })); return x.career_choice === 1 && x.market === 1; })());
});

test('FX2-3 [합성] 경계: 다른 초점 · 자동 · 12세 전 · 지난 선택 · 한쪽 관문', () => {
  const diff = [];
  for (const f of [null, 'training', 'family', 'dungeon']) for (const job of ['child', 'adventurer', 'farmer']) {
    if (J(weights(ctx(true, true, { age: 30, job, focus: f }))) !== J(weights(ctx(false, false, { age: 30, job, focus: f })))) diff.push(f + '/' + job);
  }
  check('FX2-3a 자동 · 수련 · 가족 · 던전 초점의 배율은 관문 끔과 같음(3직업)', diff.length === 0, diff);
  check('FX2-3b 11세(12세 전)에는 1', Object.values(weights(ctx(true, true, { age: 11, job: 'child', focus: 'rest' }))).every(x => x === 1));
  { const T = ctx(true, true, { age: 30, job: 'farmer', focus: 'rest' }); const now = J(weights(T)); T.G('b2FocusAge = 28'); check('FX2-3c 두 해 전에 고른 초점도 바꾸지 않았으면 올해와 같은 배율(FK-1 유지, 의도적 시험 변경 2026-12-26)', J(weights(T)) === now && Object.values(weights(T)).includes(1.5)); T.G("b2FocusUi = 'auto'"); check('FX2-3g 자동으로 바꾸면 바로 1', Object.values(weights(T)).every(x => x === 1)); }
  check('FX2-3d 모험자에게 일은 허용되지 않음(1)', Object.values(weights(ctx(true, true, { age: 30, job: 'adventurer', focus: 'work' }))).every(x => x === 1));
  { const a = weights(ctx(false, true, { age: 30, job: 'farmer', focus: 'rest' })), b = weights(ctx(false, false, { age: 30, job: 'farmer', focus: 'rest' })); check('FX2-3e work 만 켜면 휴식은 이전과 같음', J(a) === J(b)); }
  { const T = ctx(true, true, { age: 14, job: 'child', focus: 'rest' }); T.G("S.household = { guardian: 'god' }"); const ids = T.G('b2fRecruitIds ? [...b2fRecruitIds] : []'), w = weights(T); check('FX2-3f 신이 거둔 아이의 입단 배율(×1.5)은 그대로 곱해짐', ids.length > 0 && ids.every(id => near(w[id], 1.5 * (T.G(`fx2Risky(EVENTS.find(e => e.id === ${J(id)}))`) ? 0.7 : 1))), ids.map(i => [i, w[i]])); }
});

const SPY = `globalThis.__log = []; (function () { const g0 = getRandomItemByWeight; getRandomItemByWeight = function (items) { if (Array.isArray(items) && items.length && items[items.length - 1].none === true) __log.push({ age: S.age, job: S.job, now: b2FocusNow(), w: items.filter(x => !x.none).map(x => [x.id, x.w]) }); return g0.apply(this, arguments); }; })();`;
test('FX2-4 [실제 추첨] 후보 목록 · 난수 소비 같음, 가중치만 다름, 추첨 뒤 유지', () => {
  for (const [job, age, focus] of [['farmer', 30, 'rest'], ['adventurer', 25, 'rest'], ['child', 13, 'work']]) {
    const A = ctx(true, true, { age, job, focus }), B = ctx(true, true, { age, job });
    A.G(SPY); B.G(SPY); const a0 = A.calls(), b0 = B.calls();
    A.G('nextYear()'); B.G('nextYear()');
    const a = A.G('__log')[0], b = B.G('__log')[0], mw = new Map(b.w), full = focus === 'rest' ? id => A.G(`FX2_DATA.calm.includes(${J(id)}) ? 1.5 : fx2Risky(EVENTS.find(e => e.id === ${J(id)})) ? 0.7 : 1`) : id => A.G(`FX2_DATA.childWork.includes(${J(id)}) ? 1.5 : 1`);
    check(`FX2-4 ${job}/${focus}: 후보 목록 같음 · 배율 맞음 · 실제로 달라진 후보 있음`, a.now === focus && J(a.w.map(x => x[0])) === J(b.w.map(x => x[0])) && a.w.every(([id, w]) => near(w, mw.get(id) * full(id))) && a.w.some(([id, w]) => !near(w, mw.get(id))), a.now);
    if (A.G('__log').length === B.G('__log').length) check(`FX2-4 ${job}/${focus}: 난수 호출 수 같음`, A.calls() - a0 === B.calls() - b0, [A.calls() - a0, B.calls() - b0]);
    check(`FX2-4 ${job}/${focus}: 추첨 뒤에도 유지(FK-1) · 고를 수 없는 직업이 됐을 때만 자동`, A.G(`b2FocusAllowed().includes('${focus}')`) ? A.G('b2FocusUi') === focus : A.G('b2FocusUi') === 'auto', [A.G('S.job'), A.G('b2FocusUi')]);
  }
});

test('FX2-5 [실제 생애] 초점을 고르지 않으면 켠 사본 = 끈 사본 / 해마다 고르면 비모험자에게 던전 사건 0', () => {
  // 2026-12-24 바로잡음: '다음 해로'도 버튼이라 예전 판은 초점을 한 번도 고르지 못했다(빈 통과). 이제 누르기 직전에 고르고, 그 초점으로 실제 뽑은 추첨 수를 센다
  const play = (T, focus) => {
    T.G('startLife()'); const seen = []; if (focus) { T.G(SPY); }
    for (let i = 0; i < 1500 && !T.G('S.cause'); i++) {
      if (focus) T.G(`if (b2FocusUi === 'auto' && S.age >= 11 && b2FocusAllowed().includes('${focus}')) { b2FocusUi = '${focus}'; b2FocusAge = S.age; }`);
      const bs = T.buttons().filter(b => typeof b.onclick === 'function'), id = T.G('S.currentEventId');
      if (bs.length && id) seen.push([id, T.G("(EVENT_AREA[S.currentEventId] || []).includes('dungeon')"), T.G('S.job')]);
      if (bs.length) bs[0].click(); else T.G('nextYear()');
    }
    if (focus) applied[focus] += T.G(`__log.filter(x => x.now === '${focus}').length`);
    return seen;
  };
  const applied = { rest: 0, work: 0 };
  let same = 0, dun = 0, n = 0;
  for (let s = 1; s <= 12; s++) {
    const A = ctx(true, true, { seed: s }), B = ctx(false, false, { seed: s }); play(A); play(B); if (A.G('JSON.stringify(S)') === B.G('JSON.stringify(S)') && A.calls() === B.calls()) same++;
    for (const f of ['rest', 'work']) { const T = ctx(true, true, { seed: s }), seen = play(T, f); n += seen.length; dun += seen.filter(x => x[1] && !['adventurer', 'supporter'].includes(x[2])).length; }
  }
  check('FX2-5a 자동 생애 12개: S 전체 · 난수 호출 수 같음', same === 12, same);
  check('FX2-5b 해마다 휴식 · 일을 고른 생애 24개: 모험자 · 서포터가 아닌 사람에게 던전 사건 0', dun === 0 && n > 100 && applied.rest > 200 && applied.work > 50, { dun, n, applied });
  console.log('INFO FX2-5b 고른 초점으로 뽑은 추첨 수 ' + J(applied));
});

test('FX2-6 [합성] 안내 문구가 실제 배율과 맞음', () => {
  const note = (r, w, age, job, v) => ctx(r, w, { age, job }).G(`u3FocusNote({ value: ${J(v)}, disabled: false })`);
  check('FX2-6a 농부 휴식: 쉼 1.5 · 다칠 0.7, 던전 언급 없음', (t => /1\.5배/.test(t) && /0\.7배/.test(t) && !/던전/.test(t))(note(true, true, 30, 'farmer', 'rest')));
  check('FX2-6b 모험자 · 서포터 휴식: 던전도 0.7', ['adventurer', 'supporter'].every(j => /던전 사건과 .*0\.7배/.test(note(true, true, 30, j, 'rest'))));
  check('FX2-6c 유년기 일: 1.5배 안내, "달라지는 것이 없습니다" 없음', (t => /직업을 고르는 사건.*1\.5배/.test(t) && !/달라지는 것이 없/.test(t))(note(true, true, 13, 'child', 'work')));
  check('FX2-6d 꺼짐이면 예전 문구', /달라지는 것이 없습니다/.test(note(false, false, 13, 'child', 'work')) && /달라지는 것이 없습니다/.test(note(false, false, 30, 'farmer', 'rest')));
  check('FX2-6e 다른 초점 · 못 고르는 때의 문구는 그대로', ['auto', 'training', 'family', 'dungeon'].every(v => note(true, true, 30, 'farmer', v) === note(false, false, 30, 'farmer', v)) && ctx(true, true, { age: 5, job: 'child' }).G("u3FocusNote({ value: 'rest', disabled: true })").includes('12세부터'));
});

// ── FX2-7 ChatGPT FX2 1차(2026-12-24) 수정 요청 1: 기존 가중치 함수 보존 ──
// 원래 함수(weight0) = 관문 끈 사본의 b2FocusWeight. 공통 가중치 = 초점 자동일 때의 값(신이 거둔 아이 → 입단 사건 ×1.5 등).
const GOD = "S.household = { guardian: 'god' }";
const mult = (T, focus, job) => T.G(`Object.fromEntries(EVENTS.map(e => [e.id, ${focus === 'rest' ? "FX2_DATA.calm.includes(e.id) ? 1.5 : fx2Risky(e) ? 0.7 : null" : `'${job}' === 'child' && FX2_DATA.childWork.includes(e.id) ? 1.5 : null`}]))`);   // null = 새 배율 없음(원래 함수 값 그대로)
const table = [];
test('FX2-7A [합성] 보호자 가중치는 정확히 한 번', () => {
  for (const [focus, job] of [['rest', 'child'], ['work', 'child'], ['rest', 'farmer'], ['rest', 'adventurer'], ['work', 'farmer']]) {
    const o = { age: 14, job, focus }, mk = (on, f, god) => { const T = ctx(on, on, { ...o, focus: f }); if (god) T.G(GOD); return T; };
    const W = mk(true, focus, true), w = weights(W), w0 = weights(mk(true, focus, false)), old = weights(mk(false, focus, true)), com = weights(mk(false, null, true)), m = mult(W, focus, job), rec = W.G('[...b2fRecruitIds]');
    const ids = Object.keys(w), bad = ids.filter(id => !near(w[id] / w0[id], rec.includes(id) ? 1.5 : 1));
    check(`FX2-7A1 ${focus}/${job}: 보호자 있음 ÷ 없음 = 입단 사건 ${rec.length}개는 1.5, 나머지는 1(두 번이면 2.25)`, rec.length === 4 && bad.length === 0, bad);
    const bad2 = ids.filter(id => w[id] !== (m[id] === null ? old[id] : m[id] * com[id]));
    check(`FX2-7A2 ${focus}/${job}: 켠 값 = 새 배율 × 공통 가중치(대상) · 원래 함수 값(비대상), ${ids.length}개 정확히 같음`, bad2.length === 0, bad2);
    for (const id of ['career_choice', 'join', 'old_friend', 'clash', 'dive1', 'market', 'lost_child']) table.push([focus + '/' + job, id, old[id], com[id], m[id] === null ? '없음' : m[id], m[id] === null ? old[id] : m[id] * com[id], w[id]]);
  }
  { const T = ctx(true, true, { age: 14, job: 'child', focus: 'work' }); T.G(GOD); check('FX2-7A3 대상이면서 입단 사건(career_choice, 유년기 일) = 1.5 × 1.5 = 2.25 · 대상 아닌 입단 사건(join) = 1.5 · 입단 아닌 대상(market) = 1.5', J(T.G("['career_choice', 'join', 'market'].map(i => b2FocusWeight(EVENTS.find(e => e.id === i)))")) === '[2.25,1.5,1.5]'); }
});
test('FX2-7B [합성] 휴식 · 일 이외에서는 원래 함수와 완전히 같음', () => {
  const diff = []; let n = 0;
  for (const god of [false, true]) for (const job of JOBS) for (const age of [11, 14, 30, 70]) for (const f of [null, 'training', 'family', 'dungeon']) {
    const [A, B] = [true, false].map(on => { const T = ctx(on, on, { age, job, focus: f }); if (god) T.G(GOD); return weights(T); }); n++;
    if (J(A) !== J(B)) diff.push([god, job, age, f]);
  }
  check(`FX2-7B1 보호자 유무 × 직업 11 × 나이 4 × 초점 4 = ${n}조합, 사건 전체 값이 정확히 같음`, n === 352 && diff.length === 0, diff);
  const T = ctx(true, true, { age: 30, job: 'farmer', focus: 'rest' });
  check('FX2-7B2 사건이 없거나(null) 분류표에 없는 사건이어도 원래 함수와 같은 값', T.G('b2FocusWeight(null)') === ctx(false, false, { age: 30, job: 'farmer', focus: 'rest' }).G('b2FocusWeight(null)') && T.G("b2FocusWeight({ id: '__none' })") === 1);
});
test('FX2-7C [합성 · 격리 사본 치환] 원래 함수에 공통 가중치가 늘어도 빠지지 않음', () => {
  // 시험용 치환: 격리 사본에서만 FX2 블록 앞에 공통 항을 더한 원래 함수를 끼운다(디스크의 게임 코드는 그대로)
  const EXTRA = "{ const w00 = b2FocusWeight; b2FocusWeight = function (e) { return w00(e) * (e && ['career_choice', 'old_friend', 'clash', 'lost_child', 'join'].includes(e.id) ? 1.25 : 1); }; }\n";
  for (const [focus, job] of [['rest', 'child'], ['rest', 'farmer'], ['work', 'child'], ['training', 'farmer'], [null, 'farmer']]) {
    const run = extra => { const T = makeCtx({ patch: [['script.js', LINE, (extra ? EXTRA : '') + line(true, true)]] }); T.G('startLife()'); setAge(T.S(), 14); T.G(`S.job = ${J(job)}; S.hp = 90; ${GOD}`); if (focus) T.G(`b2FocusUi = ${J(focus)}; b2FocusAge = S.age`); return weights(T); };
    const a = run(true), b = run(false), hit = ['career_choice', 'old_friend', 'clash', 'lost_child', 'join'];
    const bad = Object.keys(a).filter(id => !near(a[id], b[id] * (hit.includes(id) ? 1.25 : 1)));
    check(`FX2-7C ${focus}/${job}: 더한 공통 항 ×1.25 가 대상 · 비대상 사건 모두에 정확히 한 번`, bad.length === 0, bad.map(i => [i, a[i], b[i]]));
  }
});
test('FX2-7D 상태 · 난수 · 후보 · 초점 초기화', () => {
  for (const [job, age, focus] of [['child', 14, 'rest'], ['child', 14, 'work'], ['farmer', 30, 'rest'], ['adventurer', 25, 'rest']]) {
    const mk = on => { const T = ctx(on, on, { age, job, focus }); T.G(GOD); return T; };
    const T = mk(true), s0 = T.G('JSON.stringify(S)'), c0 = T.calls(), f0 = T.G('JSON.stringify([b2FocusUi, b2FocusAge])'); weights(T); weights(T);
    check(`FX2-7D1 [합성] ${focus}/${job}: 전체 사건 2번 계산 전후 S 전체 · 난수 호출 수 · 고른 초점 같음`, T.G('JSON.stringify(S)') === s0 && T.calls() === c0 && T.G('JSON.stringify([b2FocusUi, b2FocusAge])') === f0);
    const B = mk(false); T.G(SPY); B.G(SPY); T.G('nextYear()'); B.G('nextYear()');
    const a = T.G('__log')[0], b = B.G('__log')[0];
    check(`FX2-7D2 [실제 추첨] ${focus}/${job}: 후보 목록 · 순서가 관문 끔과 같고, 추첨 뒤 초점 유지(FK-1)`, a.w.length > 0 && J(a.w.map(x => x[0])) === J(b.w.map(x => x[0])) && a.now === focus && T.G('b2FocusUi') === focus && T.G('b2FocusAge') === age);
  }
  { const T = makeCtx({ patch: [['script.js', LINE, "{ const w00 = b2FocusWeight; b2FocusWeight = function (e) { if (!globalThis.__arm) return w00(e); globalThis.__ui = b2FocusUi; throw new Error('weight0'); }; }\n" + line(true, true)]] }); T.G('startLife()'); setAge(T.S(), 30);
    const r = T.G("(() => { globalThis.__arm = true; S.job = 'farmer'; b2FocusUi = 'rest'; b2FocusAge = S.age; let m = ''; try { b2FocusWeight(EVENTS.find(e => e.id === 'old_friend')); } catch (e) { m = e.message; } return [m, __ui, b2FocusUi]; })()");
    check('FX2-7D3 [합성 · 격리 사본 치환] 원래 함수가 계산 중 예외를 내도 잠시 바꾼 초점은 원래대로(finally)', J(r) === '["weight0","auto","rest"]', r); }
});
console.log('표: 초점/직업 | 사건 | 원래 함수(끔) | 공통 가중치 | FX2 배율 | 예상 | 실제(켬) — 신이 거둔 아이 14세 조건\n' + table.map(r => r.map(x => typeof x === 'number' ? +x.toFixed(6) : x).join(' | ')).join('\n'));
test('FX2-8 FK-1(고른 초점 유지)과 함께', () => {   // 2026-12-26 main 20c84f1 에 맞춘 뒤 추가
  const T = ctx(true, true, { age: 13, job: 'child', focus: 'work' }), v = id => T.G(`b2FocusWeight(EVENTS.find(e => e.id === '${id}'))`);
  const w13 = [v('market'), v('career_choice')]; setAge(T.S(), 15); const w15 = [v('market'), v('career_choice')];
  check('FX2-8a [합성] 13세에 고른 일은 15세에도 ×1.5', J([w13, w15]) === '[[1.5,1.5],[1.5,1.5]]', [w13, w15]);
  T.G("S.job = 'farmer'"); setAge(T.S(), 20); const f = weights(T), f0 = weights(ctx(false, false, { age: 20, job: 'farmer', focus: 'work' }));
  check('FX2-8b [합성] 농부가 되면 유년기 배율은 끝나고 일 초점은 원래 농부 일 배율로 이어짐', J(f) === J(f0) && T.G('b2FocusNow()') === 'work' && Object.values(f).includes(1.5));
  T.G("S.job = 'adventurer'; b2FocusRefresh()"); check('FX2-8c [합성] 모험자가 되면 일은 자동으로 풀림', T.G('b2FocusUi') === 'auto' && Object.values(weights(T)).every(x => x === 1));
  T.G("b2FocusUi = 'rest'; b2FocusAge = S.age; S.job = 'retired'"); setAge(T.S(), 80); check('FX2-8d [합성] 모험자 때 고른 휴식은 은퇴 뒤에도 이어짐', v('old_friend') === 1.5 && v('clash') === 0.7);
  T.G('startLife()'); check('FX2-8e [합성] 새 생애는 자동', T.G('b2FocusUi') === 'auto');
  // [실제 생애] 12세부터 한 번만 고르고 다시 건드리지 않는다. 다가오는 나이 12세 이상의 추첨 가운데 그 초점으로 뽑은 비율
  const st = { rest: { d: 0, n: 0, p: 0 }, work: { d: 0, n: 0, p: 0 } };
  for (const g of ['rest', 'work']) for (let s = 31; s <= 36; s++) {
    const L = ctx(true, true, { seed: s }); L.G('startLife()'); L.G(SPY); let done = false;
    for (let i = 0; i < 1500 && !L.G('S.cause'); i++) {
      if (!done && L.G(`S.age >= 11 && b2FocusAllowed().includes('${g}')`)) { L.G(`b2FocusUi = '${g}'; b2FocusAge = S.age`); done = true; st[g].p++; }
      const bs = L.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) bs[0].click(); else L.G('nextYear()');
    }
    const lg = L.G('__log.filter(x => x.age >= 12).map(x => x.now)'); st[g].d += lg.length; st[g].n += lg.filter(x => x === g).length;
  }
  check('FX2-8f [실제 생애] 한 번만 고른 휴식은 그 뒤 모든 추첨에 적용(생애 6개)', st.rest.p === 6 && st.rest.d > 200 && st.rest.n === st.rest.d, st.rest);
  check('FX2-8g [실제 생애] 한 번만 고른 일도 여러 해 적용(모험자가 된 생애는 그때 풀림)', st.work.p === 6 && st.work.n > 12, st.work);
  console.log('INFO FX2-8 한 번만 고른 초점의 적용 추첨 ' + J(st));
  const N = ctx(true, true, { age: 30, job: 'farmer' }); check('FX2-8h 안내 글: 켬 · 끔 모두 "바꾸기 전까지 해마다 계속", 옛 "그 뒤 자동으로" 없음', ['rest', 'work', 'training'].every(x => (t => t.includes('바꾸기 전까지 해마다 계속 적용됩니다') && !t.includes('그 뒤 자동으로'))(N.G(`u3FocusNote({ value: '${x}', disabled: false })`))) && !JS.includes('한 번 고를 때만 쓰이고'));
});
R.finish('fx2_test');
