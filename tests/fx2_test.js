// FX2 올해의 초점 '휴식' · '일' 효과 시험(2026-12-24, 관문 FX2_GATES 꺼짐 제출, 켠 동작은 격리 사본).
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
  check('FX2-0a 디스크 관문 = 둘 다 꺼짐', LINE === line(false, false), LINE);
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
  check('FX2-2a child: 목록만 ×1.5, 나머지 ×1', Object.keys(w).every(id => near(w[id], L.includes(id) ? 1.5 : 1)));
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
  { const T = ctx(true, true, { age: 30, job: 'farmer', focus: 'rest' }); T.G('b2FocusAge = 28'); check('FX2-3c 두 해 전 선택은 쓰이지 않음', Object.values(weights(T)).every(x => x === 1)); }
  check('FX2-3d 모험자에게 일은 허용되지 않음(1)', Object.values(weights(ctx(true, true, { age: 30, job: 'adventurer', focus: 'work' }))).every(x => x === 1));
  { const a = weights(ctx(false, true, { age: 30, job: 'farmer', focus: 'rest' })), b = weights(ctx(false, false, { age: 30, job: 'farmer', focus: 'rest' })); check('FX2-3e work 만 켜면 휴식은 이전과 같음', J(a) === J(b)); }
  { const T = ctx(true, true, { age: 14, job: 'child', focus: 'rest' }); T.G("S.household = { guardian: 'god' }"); const ids = T.G('b2fRecruitIds ? [...b2fRecruitIds] : []'), w = weights(T); check('FX2-3f 신이 거둔 아이의 입단 배율(×1.5)은 그대로 곱해짐', ids.length > 0 && ids.every(id => near(w[id], 1.5 * (T.G(`fx2Risky(EVENTS.find(e => e.id === ${J(id)}))`) ? 0.7 : 1))), ids.map(i => [i, w[i]])); }
});

const SPY = `globalThis.__log = []; (function () { const g0 = getRandomItemByWeight; getRandomItemByWeight = function (items) { if (Array.isArray(items) && items.length && items[items.length - 1].none === true) __log.push({ age: S.age, job: S.job, now: b2FocusNow(), w: items.filter(x => !x.none).map(x => [x.id, x.w]) }); return g0.apply(this, arguments); }; })();`;
test('FX2-4 [실제 추첨] 후보 목록 · 난수 소비 같음, 가중치만 다름, 추첨 뒤 자동', () => {
  for (const [job, age, focus] of [['farmer', 30, 'rest'], ['adventurer', 25, 'rest'], ['child', 13, 'work']]) {
    const A = ctx(true, true, { age, job, focus }), B = ctx(true, true, { age, job });
    A.G(SPY); B.G(SPY); const a0 = A.calls(), b0 = B.calls();
    A.G('nextYear()'); B.G('nextYear()');
    const a = A.G('__log')[0], b = B.G('__log')[0], mw = new Map(b.w), full = focus === 'rest' ? id => A.G(`FX2_DATA.calm.includes(${J(id)}) ? 1.5 : fx2Risky(EVENTS.find(e => e.id === ${J(id)})) ? 0.7 : 1`) : id => A.G(`FX2_DATA.childWork.includes(${J(id)}) ? 1.5 : 1`);
    check(`FX2-4 ${job}/${focus}: 후보 목록 같음 · 배율 맞음 · 실제로 달라진 후보 있음`, a.now === focus && J(a.w.map(x => x[0])) === J(b.w.map(x => x[0])) && a.w.every(([id, w]) => near(w, mw.get(id) * full(id))) && a.w.some(([id, w]) => !near(w, mw.get(id))), a.now);
    if (A.G('__log').length === B.G('__log').length) check(`FX2-4 ${job}/${focus}: 난수 호출 수 같음`, A.calls() - a0 === B.calls() - b0, [A.calls() - a0, B.calls() - b0]);
    check(`FX2-4 ${job}/${focus}: 추첨 뒤 자동으로 돌아감`, A.G('b2FocusUi') === 'auto');
  }
});

test('FX2-5 [실제 생애] 초점을 고르지 않으면 켠 사본 = 끈 사본 / 해마다 고르면 비모험자에게 던전 사건 0', () => {
  const play = (T, focus) => { T.G('startLife()'); const seen = []; for (let i = 0; i < 1500 && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) { const id = T.G('S.currentEventId'); if (id) seen.push([id, T.G("(EVENT_AREA[S.currentEventId] || []).includes('dungeon')"), T.G('S.job')]); bs[0].click(); } else { if (focus) T.G(`if (b2FocusAllowed().includes('${focus}')) { b2FocusUi = '${focus}'; b2FocusAge = S.age; }`); T.G('nextYear()'); } } return seen; };
  let same = 0, dun = 0, n = 0;
  for (let s = 1; s <= 12; s++) {
    const A = ctx(true, true, { seed: s }), B = ctx(false, false, { seed: s }); play(A); play(B); if (A.G('JSON.stringify(S)') === B.G('JSON.stringify(S)') && A.calls() === B.calls()) same++;
    for (const f of ['rest', 'work']) { const T = ctx(true, true, { seed: s }), seen = play(T, f); n += seen.length; dun += seen.filter(x => x[1] && !['adventurer', 'supporter'].includes(x[2])).length; }
  }
  check('FX2-5a 자동 생애 12개: S 전체 · 난수 호출 수 같음', same === 12, same);
  check('FX2-5b 해마다 휴식 · 일을 고른 생애 24개: 모험자 · 서포터가 아닌 사람에게 던전 사건 0', dun === 0 && n > 100, { dun, n });
});

test('FX2-6 [합성] 안내 문구가 실제 배율과 맞음', () => {
  const note = (r, w, age, job, v) => ctx(r, w, { age, job }).G(`u3FocusNote({ value: ${J(v)}, disabled: false })`);
  check('FX2-6a 농부 휴식: 쉼 1.5 · 다칠 0.7, 던전 언급 없음', (t => /1\.5배/.test(t) && /0\.7배/.test(t) && !/던전/.test(t))(note(true, true, 30, 'farmer', 'rest')));
  check('FX2-6b 모험자 · 서포터 휴식: 던전도 0.7', ['adventurer', 'supporter'].every(j => /던전 사건과 .*0\.7배/.test(note(true, true, 30, j, 'rest'))));
  check('FX2-6c 유년기 일: 1.5배 안내, "달라지는 것이 없습니다" 없음', (t => /직업을 고르는 사건.*1\.5배/.test(t) && !/달라지는 것이 없/.test(t))(note(true, true, 13, 'child', 'work')));
  check('FX2-6d 꺼짐이면 예전 문구', /달라지는 것이 없습니다/.test(note(false, false, 13, 'child', 'work')) && /달라지는 것이 없습니다/.test(note(false, false, 30, 'farmer', 'rest')));
  check('FX2-6e 다른 초점 · 못 고르는 때의 문구는 그대로', ['auto', 'training', 'family', 'dungeon'].every(v => note(true, true, 30, 'farmer', v) === note(false, false, 30, 'farmer', v)) && ctx(true, true, { age: 5, job: 'child' }).G("u3FocusNote({ value: 'rest', disabled: true })").includes('12세부터'));
});
R.finish('fx2_test');
