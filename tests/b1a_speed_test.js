// B1a-2 시험 — #7 자동 진행 속도 조절 · 일시정지(결과 불변 화면 기능, DECISION_LOG v52 · v54).
// 표기: [정적] 함수 검사. [합성] 모의 타이머(queue)로 scheduleAuto 를 직접 부른다. 실제 Chromium 은 b1a_browser_test, 결과 불변은 tr · lifeDigest · 48k · rng_timer 에서 따로 본다.
// 사용: node tests/b1a_speed_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const store = "globalThis.__store = {}; globalThis.localStorage = { getItem: k => (k in __store ? __store[k] : null), setItem: (k, v) => { __store[k] = String(v); }, removeItem: k => { delete __store[k]; } };";

test('B1S-1 [정적] 속도: 기본 1배 · 허용 값만 · 저장 · 잘못된 값은 1배', () => {
  const T = makeCtx();
  check('B1S-1a 저장소 없음 → 1배 · autoDelay(800) = 800', T.G('autoSpeed()') === 1 && T.G('autoDelay(800)') === 800);
  const T2 = makeCtx(); T2.G(store + ' autoSpeedMemory = null');
  check('B1S-1b 저장값 없음 → 1배', T2.G('autoSpeed()') === 1);
  T2.G('setAutoSpeed(0.5)');
  check('B1S-1c 빠르게(0.5) → 400ms · 저장 "0.5"', T2.G('autoDelay(800)') === 400 && T2.G("__store['danmachi.autoSpeed']") === '0.5');
  T2.G('setAutoSpeed(0.25)'); check('B1S-1d 아주 빠르게(0.25) → 200ms', T2.G('autoDelay(800)') === 200);
  T2.G('setAutoSpeed(2)'); check('B1S-1e 느리게(2) → 1600ms', T2.G('autoDelay(800)') === 1600);
  T2.G('setAutoSpeed(1)'); check('B1S-1f 보통으로 되돌리면 저장값 지움', T2.G("'danmachi.autoSpeed' in __store") === false && T2.G('autoDelay(800)') === 800);
  check('B1S-1g 허용 밖 값(0 · 음수 · 문자 · 100) → 1배', [0, -1, 'x', 100].every(v => { T2.G(`setAutoSpeed(${JSON.stringify(v)})`); return T2.G('autoSpeed()') === 1; }));
  T2.G("__store['danmachi.autoSpeed'] = '7'; autoSpeedMemory = null"); check('B1S-1h 저장소에 이상한 값 → 1배', T2.G('autoSpeed()') === 1);
  T2.G("localStorage.getItem = () => { throw new Error('denied'); }; autoSpeedMemory = null"); check('B1S-1i 읽기 실패 → 1배', T2.G('autoSpeed()') === 1);
});

test('B1S-2 [합성] scheduleAuto 지연에 배율 적용(본문 · 순서 불변)', () => {
  const T = makeCtx({ timers: 'queue' }); T.G('startLife()');
  T.G('setAutoSpeed(0.5); scheduleAuto(function () {}, 800); scheduleAuto(function () {}, 600)');
  check('B1S-2a 예약 지연 = 400 · 300', T.timers.slice(-2).map(t => t.ms).join() === '400,300', T.timers.map(t => t.ms).join());
  T.G('setAutoSpeed(1); scheduleAuto(function () {}, 800)');
  check('B1S-2b 보통이면 원래 지연(800)', T.timers[T.timers.length - 1].ms === 800);
});

test('B1S-3 [합성] 일시정지: 본문 미룸 · 재개하면 원래 순서로 실행 · 난수 순서 동일', () => {
  const T = makeCtx({ timers: 'queue' }); T.G('startLife()');
  T.timers.length = 0;
  T.G("globalThis.__log = []; scheduleAuto(function () { __log.push('a' + Math.random()); }, 10); scheduleAuto(function () { __log.push('b' + Math.random()); }, 20)");
  T.G('setAutoPaused(true)');
  const r0 = T.rng().calls;
  T.runTimer(0); T.runTimer(0);
  check('B1S-3a 정지 중 타이머가 울려도 본문 미실행 · 난수 0 · 대기 2건', T.G('__log.length') === 0 && T.rng().calls === r0 && T.G('autoPausedQueue.length') === 2);
  check('B1S-3b 버튼 글자 "계속"', T.G("document.getElementById('auto-pause').textContent") === '계속');
  T.G('setAutoPaused(false)');
  check('B1S-3c 재개 직후 새 타이머 2건(지연 0) · 대기열 비움', T.timers.length === 2 && T.timers.every(t => t.ms === 0) && T.G('autoPausedQueue.length') === 0);
  T.runTimer(0); T.runTimer(0);
  check('B1S-3d 재개 뒤 a → b 순서로 실행', T.G('__log.map(x => x[0]).join("")') === 'ab');
  // 대조: 정지 없이 같은 두 본문을 실행했을 때의 난수 값과 같다
  const U = makeCtx({ timers: 'queue' }); U.G('startLife()'); U.timers.length = 0;
  U.G("globalThis.__log = []; scheduleAuto(function () { __log.push('a' + Math.random()); }, 10); scheduleAuto(function () { __log.push('b' + Math.random()); }, 20)");
  U.runTimer(0); U.runTimer(0);
  check('B1S-3e 정지 · 재개해도 본문이 받는 난수 값이 정지 없을 때와 같음', T.G('JSON.stringify(__log)') === U.G('JSON.stringify(__log)'));
  check('B1S-3f 버튼 글자 "일시정지"로 복귀', T.G("document.getElementById('auto-pause').textContent") === '일시정지');
});

test('B1S-4 [합성] 정지 중 새 생애 · 진행 정지: 미룬 본문 버림', () => {
  const T = makeCtx({ timers: 'queue' }); T.G('startLife()'); T.timers.length = 0;
  T.G("globalThis.__n = 0; scheduleAuto(function () { __n++; }, 10); setAutoPaused(true)"); T.runTimer(0);
  check('B1S-4a 대기 1건', T.G('autoPausedQueue.length') === 1);
  T.G('startLife()');
  check('B1S-4b 새 생애 시작(clearAutoTimers) → 대기열 비움', T.G('autoPausedQueue.length') === 0);
  T.timers.length = 0; T.G('setAutoPaused(false)');
  check('B1S-4c 재개해도 실행할 것 없음', T.timers.length === 0 && T.G('__n') === 0);
  const V = makeCtx({ timers: 'queue' }); V.G('startLife()'); V.timers.length = 0;
  V.G("globalThis.__n = 0; scheduleAuto(function () { __n++; }, 10); setAutoPaused(true)"); V.runTimer(0);
  V.G('lifeGen++'); V.G('setAutoPaused(false)'); while (V.timers.length) V.runTimer(0);
  check('B1S-4d 세대가 바뀐 뒤 재개 → 본문 미실행', V.G('__n') === 0);
  const W = makeCtx({ timers: 'queue' }); W.G('startLife()'); W.timers.length = 0;
  W.G("globalThis.__n = 0; scheduleAuto(function () { __n++; }, 10); setAutoPaused(true)"); W.runTimer(0);
  W.G('progressHalted = true'); W.G('setAutoPaused(false)'); while (W.timers.length) W.runTimer(0);
  check('B1S-4e 진행 정지 뒤 재개 → 본문 미실행(stale_timer 진단)', W.G('__n') === 0);
});

test('B1S-5 [정적] 화면 파일: 속도 선택 · 일시정지 버튼', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  check('B1S-5a 속도 선택 상자(보통 기본) · 4단계', /id="auto-speed"/.test(html) && /<option value="1" selected>보통<\/option>/.test(html) && (html.match(/<option value="(2|1|0\.5|0\.25)"/g) || []).length === 4);
  check('B1S-5b 일시정지 버튼 type=button', /<button type="button" id="auto-pause"/.test(html));
});

R.finish('b1a_speed_test');
