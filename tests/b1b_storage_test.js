// B1b ChatGPT 1차 QA 수정 1(2026-12-06) 시험 — 브라우저 저장소 쓰기 실패를 화면 안내에 반영.
// 표기: [합성 · Mock DOM] 가짜 localStorage 를 주입한다(실제 저장소 아님). 실제 Chromium 의 쓰기 실패는 b1b_browser_test B1BB-17.
// 확인: 저장소 객체가 있어도 setItem 이 실패하면 "이번 생애만" 상태 · 부분 실패(키마다) · 실패해도 S · 난수 불변 · 같은 생애 다시 그리기 유지.
// 사용: node tests/b1b_storage_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
// fail: 쓰기를 실패시킬 키 목록(setItem 이 예외). 이전 값: 전생 3건 · 환생 5번.
function ctxWith(fail = [], seedOld = true) {
  const T = makeCtx();
  T.ctx.__fail = fail;
  T.G("globalThis.__store = {}; globalThis.localStorage = { getItem: k => (k in __store ? __store[k] : null), setItem: (k, v) => { if (__fail.includes(k)) throw new Error('QuotaExceededError'); __store[k] = String(v); }, removeItem: k => { delete __store[k]; } };");
  if (seedOld) T.G(`__store['danmachi.pastLives'] = ${J(J([1, 2, 3].map(i => ({ name: '옛' + i, origin: '오라리오', race: '휴먼', age: 30 + i, maxLevel: 1, cause: '노환' }))))}; __store['danmachi.collection'] = ${J(J({ races: ['elf'], origins: ['orario'], familias: [], talents: [], endings: [], lives: 5 }))};`);
  return T;
}
const PAST_KEY = 'danmachi.pastLives', COL_KEY = 'danmachi.collection';
const NOTE_COL = '(이 브라우저에 저장할 수 없어 이번 생애만 셉니다)', NOTE_PAST = '(이 브라우저에 전생 기록을 저장할 수 없어 이번 생애만 보여 줍니다)';
function render(T) {
  T.G('startLife()'); T.G("S.cause = '시험 사인'");
  const before = T.G('JSON.stringify(S)'), c0 = T.rng().calls;
  T.G('renderB1bResult(S)');
  const kids = T.el('b1b-result').kids.map(k => k.textContent);
  return { before, after: T.G('JSON.stringify(S)'), dCalls: T.rng().calls - c0, kids, colHead: kids.find(x => /^도감 · 업적 수집/.test(x)) || '', pastHead: kids.find(x => /^전생 기록 · 추모관/.test(x)) || '', all: kids.join('\n'), saved: JSON.parse(T.G('JSON.stringify(b1bLastRecord && b1bLastRecord.out.saved)') || 'null') };
}

test('B1BS-1 [합성] 둘 다 저장 성공: 안내 없음 · 이전 기록에 이어서', () => {
  const T = ctxWith([]); const r = render(T);
  check('B1BS-1a 환생 6번 · 전생 4건 표시', /환생 6번/.test(r.colHead) && /\(최근 4 \/ 4\)$/.test(r.pastHead), [r.colHead, r.pastHead]);
  check('B1BS-1b 안내 두 가지 모두 없음 · saved 둘 다 참', !r.all.includes(NOTE_COL) && !r.all.includes(NOTE_PAST) && J(r.saved) === J({ past: true, col: true }), r.saved);
  check('B1BS-1c 저장소 값 갱신(전생 4건 · 환생 6번)', JSON.parse(T.G(`__store['${PAST_KEY}']`)).length === 4 && JSON.parse(T.G(`__store['${COL_KEY}']`)).lives === 6);
});

test('B1BS-2 [합성] 저장소 객체는 있으나 쓰기 둘 다 실패(quota): 이번 생애만 · 안내 두 가지', () => {
  const T = ctxWith([PAST_KEY, COL_KEY]); const r = render(T);
  check('B1BS-2a 환생 1번 · 전생 1건(이전 기록을 저장된 것처럼 보이지 않음)', /환생 1번/.test(r.colHead) && /\(최근 1 \/ 1\)$/.test(r.pastHead), [r.colHead, r.pastHead]);
  check('B1BS-2b 도감 · 전생 기록 안내 둘 다 표시 · saved 둘 다 거짓', r.all.includes(NOTE_COL) && r.all.includes(NOTE_PAST) && J(r.saved) === J({ past: false, col: false }), r.saved);
  check('B1BS-2c 저장소의 이전 값은 그대로(손상 없음)', JSON.parse(T.G(`__store['${PAST_KEY}']`)).length === 3 && JSON.parse(T.G(`__store['${COL_KEY}']`)).lives === 5);
  check('B1BS-2d 쓰기 실패에도 S · 난수 호출 불변', r.before === r.after && r.dCalls === 0, r.dCalls);
});

test('B1BS-3 [합성] 부분 실패 — 전생 기록 저장 성공 · 도감 저장 실패', () => {
  const T = ctxWith([COL_KEY]); const r = render(T);
  check('B1BS-3a 전생 4건(저장됨, 안내 없음) · 도감 환생 1번(안내 있음)', /\(최근 4 \/ 4\)$/.test(r.pastHead) && !r.all.includes(NOTE_PAST) && /환생 1번/.test(r.colHead) && r.all.includes(NOTE_COL), [r.pastHead, r.colHead]);
  check('B1BS-3b saved = { past: 참, col: 거짓 } · 저장소: 전생 4건 · 도감은 이전 값(환생 5번)', J(r.saved) === J({ past: true, col: false }) && JSON.parse(T.G(`__store['${PAST_KEY}']`)).length === 4 && JSON.parse(T.G(`__store['${COL_KEY}']`)).lives === 5, r.saved);
  check('B1BS-3c 도감 "새" 표시는 빈 도감 기준(이번 생애 것이 모두 새로 열림)', /새 /.test(r.all), r.all.split('\n').filter(x => /새 /.test(x)).slice(0, 2));
  check('B1BS-3d S · 난수 불변', r.before === r.after && r.dCalls === 0);
});

test('B1BS-4 [합성] 부분 실패 — 전생 기록 저장 실패 · 도감 저장 성공', () => {
  const T = ctxWith([PAST_KEY]); const r = render(T);
  check('B1BS-4a 전생 1건(안내 있음) · 도감 환생 6번(안내 없음)', /\(최근 1 \/ 1\)$/.test(r.pastHead) && r.all.includes(NOTE_PAST) && /환생 6번/.test(r.colHead) && !r.all.includes(NOTE_COL), [r.pastHead, r.colHead]);
  check('B1BS-4b saved = { past: 거짓, col: 참 } · 저장소: 전생은 이전 값 3건 · 도감 환생 6번', J(r.saved) === J({ past: false, col: true }) && JSON.parse(T.G(`__store['${PAST_KEY}']`)).length === 3 && JSON.parse(T.G(`__store['${COL_KEY}']`)).lives === 6, r.saved);
  check('B1BS-4c S · 난수 불변', r.before === r.after && r.dCalls === 0);
});

test('B1BS-5 [합성] 같은 생애 다시 그리기: 처음 쓰기 결과 유지(저장소가 뒤에 살아나도 이중 기록 · 표시 바뀜 없음)', () => {
  const T = ctxWith([PAST_KEY, COL_KEY]); const r1 = render(T);
  T.ctx.__fail = []; T.G('renderB1bResult(S)');
  const again = T.el('b1b-result').kids.map(k => k.textContent).join('\n');
  check('B1BS-5a 다시 그려도 같은 화면 글', again === r1.all);
  check('B1BS-5b 다시 그리기는 저장소에 쓰지 않음(이전 값 그대로)', JSON.parse(T.G(`__store['${PAST_KEY}']`)).length === 3 && JSON.parse(T.G(`__store['${COL_KEY}']`)).lives === 5);
  T.G('startLife()'); T.G("S.cause = 'x'"); T.G('renderB1bResult(S)');
  const next = T.el('b1b-result').kids.map(k => k.textContent).join('\n');
  check('B1BS-5c 다음 생애(저장소 회복)는 정상 저장 · 안내 없음', !next.includes(NOTE_COL) && !next.includes(NOTE_PAST) && JSON.parse(T.G(`__store['${PAST_KEY}']`)).length === 4);
});

test('B1BS-6 [합성] 기존 경계 유지: 저장소 없음 · 읽기 실패 · 깨진 값', () => {
  const N = makeCtx(); const rn = render(N);
  check('B1BS-6a 저장소 없음: 두 안내 · 이번 생애만 · S · 난수 불변', rn.all.includes(NOTE_COL) && rn.all.includes(NOTE_PAST) && /\(최근 1 \/ 1\)$/.test(rn.pastHead) && rn.before === rn.after && rn.dCalls === 0);
  const H = ctxWith([]); H.G("localStorage.getItem = () => { throw new Error('denied'); }"); const rh = render(H);
  check('B1BS-6b 읽기 실패 · 쓰기 성공: 이번 생애부터 저장(1건) · 안내 없음', /\(최근 1 \/ 1\)$/.test(rh.pastHead) && !rh.all.includes(NOTE_PAST) && !rh.all.includes(NOTE_COL), rh.pastHead);
  const G = ctxWith([], false); G.G(`__store['${PAST_KEY}'] = '{깨짐'`); const rg = render(G);
  check('B1BS-6c 깨진 전생 기록: 새로 시작(1건) · 저장 성공이라 안내 없음', /\(최근 1 \/ 1\)$/.test(rg.pastHead) && !rg.all.includes(NOTE_PAST) && JSON.parse(G.G(`__store['${PAST_KEY}']`)).length === 1);
});

R.finish('b1b_storage_test');
