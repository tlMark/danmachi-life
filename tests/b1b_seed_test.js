// B1b-2 시험 — #26 시드 재도전 · 다시 뽑기(결과 불변 화면 기능 2, 루카 승인 2026-12-06).
// 표기: [정적] 함수 검사. [합성 · Mock DOM] 환생하기 버튼 경로로 생애를 시작하고 시험 주행기로 끝까지 진행한다. 실제 Chromium 은 b1b_browser_test.
// 시뮬레이터(test_runner) 결과 불변은 tr · lifeDigest · 48k 로 따로 본다(환생하기 처리기를 거치지 않음).
// 사용: node tests/b1b_seed_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const DRIVER = fs.readFileSync(path.join(__dirname, 'lib', 'driver_core.js'), 'utf8');
// 환생하기 버튼으로 시작(시드 칸 값 지정) → 시험 주행기로 끝까지. 반환: 끝난 S(JSON) · 결과 화면 글 · 시드 칸 머리.
function playBySeed(seedText, ctxSeed = 1, setup = '') {
  const T = makeCtx({ seed: ctxSeed, timers: 'sync' }); vm.runInContext(DRIVER, T.ctx); if (setup) T.G(setup);
  T.el('life-seed').value = seedText; T.el('btn-start').click();
  let g = 0;
  while (!T.S().cause && g++ < 6000) { const u = T.buttons().filter(b => typeof b.onclick === 'function'); if (!u.length) break; T.ctx.__usable = u; const p = T.G('driverChoose(__usable, S.pendingFollowup)'); if (!p || !p.button) break; p.button.onclick(); }
  return { T, s: T.G('JSON.stringify(S)'), out: T.el('result-content').innerText, seedHead: (T.el('b1b-seed').kids[0] || {}).textContent, done: !!T.S().cause };
}

test('B1S2-1 [정적] 시드 칸 정리: 0 ~ 4294967295 정수만', () => {
  const T = makeCtx(); const c = v => T.G(`b1bCleanSeed(${J(v)})`);
  check('B1S2-1a 정수 · 앞뒤 공백', c(' 12345 ') === 12345 && c('0') === 0 && c('4294967295') === 4294967295);
  check('B1S2-1b 범위 밖 · 소수 · 음수 · 글자 · 빈 값 → null', [c('4294967296'), c('1.5'), c('-3'), c('abc'), c(''), c(null), c('12345678901')].every(x => x === null));
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  check('B1S2-1c 시작 화면 시드 칸 · 결과 화면 시드 칸 각 1개', (html.match(/id="life-seed"/g) || []).length === 1 && (html.match(/id="b1b-seed"/g) || []).length === 1);
  const js = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8'), blk = js.slice(js.indexOf('// ── B1b-2'));
  check('B1S2-1d B1b-2 코드는 Math.random 을 부르지 않음(대입만)', !/Math\.random\(/.test(blk) && /Math\.random = b1bSeededRandom/.test(blk));
});

test('B1S2-2 [합성 · Mock · 환생하기 경로] 같은 시드 → 같은 생애, 다른 시드 → 다른 생애(하네스 난수 시드가 달라도)', () => {
  const a = playBySeed('777', 1), b = playBySeed('777', 99), c = playBySeed('778', 1);
  check('B1S2-2a 세 생애 모두 끝남', a.done && b.done && c.done);
  check('B1S2-2b 시드 777 두 번: S 전체 · 결과 화면 글 같음(시험 하네스 난수 시드 1 · 99 와 무관)', a.s === b.s && a.out === b.out, [a.out.slice(0, 80), b.out.slice(0, 80)]);
  check('B1S2-2c 시드 778: 다른 생애', a.s !== c.s);
  check('B1S2-2d 결과 화면 "이 생애의 시드: 777"', a.seedHead === '이 생애의 시드: 777', a.seedHead);
  check('B1S2-2e 공유 카드 끝 줄 "시드: 777"', /\n시드: 777$/.test(a.T.el('b1b-result').kids[1].textContent), a.T.el('b1b-result').kids[1].textContent);
  check('B1S2-2f 시드는 S 밖(S 에 seed 키 없음 · lineageSeed 와 별개)', !/"b1bSeed"|"lifeSeed"/.test(a.s));
  check('B1S2-2g 시작 뒤 시드 칸 비움(다음 환생은 다시 무작위)', a.T.el('life-seed').value === '');
});

test('B1S2-3 [합성] 빈 시드: 새 시드(Math.random 호출 없이) · 결과에 표시', () => {
  const T = makeCtx({ timers: 'drop' }); const c0 = T.rng().calls;
  T.el('life-seed').value = ''; T.G('b1bPrepareSeed()');
  const seed = T.G('b1bSeed');
  check('B1S2-3a 새 시드 = 32비트 정수 · 원래 난수원 호출 0', Number.isInteger(seed) && seed >= 0 && seed <= 0xFFFFFFFF && T.rng().calls === c0, { seed });
  check('B1S2-3b 난수원이 시드 생성기로 바뀜(같은 시드 생성기와 첫 값 같음)', T.G('Math.random()') === T.G(`b1bSeededRandom(${seed})()`));
  T.G("globalThis.crypto = { getRandomValues: a => { a[0] = 4242; return a; } }"); T.G('b1bPrepareSeed()');
  check('B1S2-3c crypto 있으면 crypto 값 사용', T.G('b1bSeed') === 4242);
});

test('B1S2-4 [합성] 시뮬레이터 경로(startLife 직접)는 난수원을 바꾸지 않고 시드 표시도 없음', () => {
  const T = makeCtx(); const r0 = T.G('Math.random'); T.G('startLife()'); T.G("S.cause = 'x'"); T.G('endLife()');
  check('B1S2-4a Math.random 그대로 · 시드 칸 비어 있음 · 공유 카드에 시드 줄 없음', T.G('Math.random') === r0 && T.el('b1b-seed').kids.length === 0 && !/시드:/.test(T.el('b1b-result').kids[1].textContent));
  const U = makeCtx({ timers: 'sync' }); U.el('life-seed').value = '5'; U.el('btn-start').click(); U.G('startLife()'); U.G("S.cause = 'x'"); U.G('endLife()');
  check('B1S2-4b 환생하기 뒤 startLife 를 직접 또 부른 생애(세대 다름): 시드 표시 없음', U.el('b1b-seed').kids.length === 0 && !/시드:/.test(U.el('b1b-result').kids[1].textContent));
});

// 주의: 성찰 카드의 "다음부터 띄우지 않기"처럼 생애를 넘는 화면 설정이 바뀌면 버튼 수가 달라져 같은 선택이 아니다. 그래서 이 시험은 성찰 카드를 처음부터 끈 채 두 번 진행한다(B1S2-6 이 그 차이를 따로 확인).
test('B1S2-5 [합성 · Mock] "같은 시드로 다시 태어나기" → 같은 생애(같은 화면 설정)', () => {
  const a = playBySeed('31337', 1, 'setReflectionOff(true)'); const T = a.T;
  const again = T.el('b1b-seed').kids.find(k => k.textContent === '같은 시드로 다시 태어나기');
  check('B1S2-5a 다시 태어나기 버튼 있음', !!again);
  again.click(); let g = 0;
  while (!T.S().cause && g++ < 6000) { const u = T.buttons().filter(b => typeof b.onclick === 'function'); if (!u.length) break; T.ctx.__usable = u; const p = T.G('driverChoose(__usable, S.pendingFollowup)'); if (!p || !p.button) break; p.button.onclick(); }
  check('B1S2-5b 다시 태어난 생애 = 처음 생애(S · 결과 글) · 시드 31337', T.G('JSON.stringify(S)') === a.s && T.el('result-content').innerText === a.out && T.G('b1bSeed') === 31337);
});

test('B1S2-6 [합성 · Mock] 화면 설정이 달라지면(성찰 카드 끄기) 같은 시드라도 선택 흐름이 달라질 수 있음 — 안내 문구로 알림', () => {
  const on = playBySeed('31337', 1), off = playBySeed('31337', 1, 'setReflectionOff(true)');
  const note = (on.T.el('b1b-seed').kids[1] || {}).textContent || '';
  check('B1S2-6a 성찰 카드 켬 / 끔: 생애가 다를 수 있음(이번 시드는 다름)', on.s !== off.s);
  check('B1S2-6b 안내 문구에 "같은 화면 설정" 조건', /같은 화면 설정/.test(note), note);
});

R.finish('b1b_seed_test');
