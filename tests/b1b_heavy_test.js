// B1b-3 시험 — #15 무거운 장면 빼기(방식: 사건은 그대로 두고 화면 글만 요약, 2026-12-06).
// 표기: [정적] 파일 · 함수 검사. [합성 · Mock DOM] 환생하기 버튼 경로로 시작해 시험 주행기로 끝까지 진행. 실제 Chromium 은 b1b_browser_test.
// 시뮬레이터(test_runner) 결과 불변은 tr · lifeDigest · 48k 로 따로 본다(화면 글 바꾸기는 say() 의 DOM 쓰기에서만 일어남).
// 사용: node tests/b1b_heavy_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const __blk = (src, mark) => { const a = src.indexOf(mark), b = src.indexOf('\n// ── ', a + 1); return a < 0 ? '' : src.slice(a, b < 0 ? undefined : b); };   // 2026-12-07 B2(루카 결정) 의도적 시험 변경: 묶음 범위를 '다음 묶음 머리줄(// ── )'까지로 자른다(그 뒤에 붙은 B2 가족 묶음은 S.household 등을 쓰므로 파일 끝까지 보면 이 묶음 검사가 잘못 걸린다).
const fs = require('fs'), path = require('path'), vm = require('vm');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const DRIVER = fs.readFileSync(path.join(__dirname, 'lib', 'driver_core.js'), 'utf8');
const INTRO = '(무거운 장면 요약) 위험하고 힘든 일이 닥쳤다.', DEATH = '(무거운 장면 요약) 큰 위험을 끝내 넘지 못했다.';
// 환생하기 버튼(시드 · 출신지 지정) → 주행기로 끝까지. heavy: 요약 켬 여부.
function play(seed, origin, heavy) {
  const T = makeCtx({ seed: 1, timers: 'sync' }); vm.runInContext(DRIVER, T.ctx);
  T.G('setReflectionOff(true)'); // 성찰 카드는 두 생애 모두 같은 화면 설정(끔)
  if (heavy) T.G('setHeavySoft(true)');
  T.el('birth-origin').value = origin; T.el('life-seed').value = String(seed); T.el('btn-start').click();
  let g = 0;
  while (!T.S().cause && g++ < 6000) { const u = T.buttons().filter(b => typeof b.onclick === 'function'); if (!u.length) break; T.ctx.__usable = u; const p = T.G('driverChoose(__usable, S.pendingFollowup)'); if (!p || !p.button) break; p.button.onclick(); }
  return { T, s: T.G('JSON.stringify(S)'), calls: T.rng().calls, log: T.el('log').kids.map(k => k.html), out: T.el('result-content').innerText, notice: T.el('b1b-heavy').kids.map(k => k.textContent).join(''), done: !!T.S().cause };
}

test('B1B5-1 [정적 · 합성] 확인란 · 대상 글 · 기본 꺼짐', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  check('B1B5-1a 시작 화면 heavy-soft 확인란 1개 · 결과 화면 안내 칸 1개', (html.match(/id="heavy-soft"/g) || []).length === 1 && (html.match(/id="b1b-heavy"/g) || []).length === 1);
  const T = makeCtx();
  check('B1B5-1b 기본 꺼짐(저장소 없음) · 확인란 해제', T.G('heavySoftOn()') === false && T.el('heavy-soft').checked === false);
  const h = T.G('(() => { const h = heavyTexts(); return { i: [...h.intro], d: h.death.size }; })()');
  check('B1B5-1c 도입 글 3개(징집 · 텔스큐라 의식 · 흑룡 습격) = 사건 데이터 글 그대로', h.i.length === 3 && T.G(`${J(h.i)}.every(t => EVENTS.some(e => ['conscript','ritual','hero_sacrifice'].includes(e.id) && e.text === t))`), h.i);
  check('B1B5-1d 사망 결과 글(fx.die 또는 hp ≤ −20) 1개 이상', h.d > 0, h.d);
  const js = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8'), blk = __blk(js, '// ── B1b-3: #15');
  check('B1B5-1e #15 코드는 Math.random 을 부르지 않고 S 에 쓰지 않음', !/Math\.random/.test(blk) && !/\bS\.[a-zA-Z]+\s*=[^=]/.test(blk));
});

test('B1B5-2 [합성] 켜면 화면 글만 요약 · 연표 기록(logHistory)은 원문', () => {
  const T = makeCtx(); T.G('startLife()'); T.G('setHeavySoft(true)');
  const intro = T.G("EVENTS.find(e => e.id === 'conscript').text"), death = T.G('[...heavyTexts().death][0]');
  T.G(`say(${J(intro)}, 'event', 18)`); T.G(`say(${J(death)}, 'result bad')`); T.G("say('평범한 하루였다.', 'event', 18)");
  const kids = T.el('log').kids.slice(-3).map(k => k.html), hist = T.G('S.logHistory.slice(-3).map(x => x.text)');
  check('B1B5-2a 도입 글 → 요약(나이 표시 유지)', kids[0] === '<span class="age">18세</span>' + INTRO, kids[0]);
  check('B1B5-2b 사망 결과 글 → 요약', kids[1] === DEATH, kids[1]);
  check('B1B5-2c 다른 글은 그대로', kids[2] === '<span class="age">18세</span>평범한 하루였다.', kids[2]);
  check('B1B5-2d 연표 기록은 세 줄 모두 원문', J(hist) === J([intro, death, '평범한 하루였다.']), hist);
  T.G('setHeavySoft(false)'); T.G(`say(${J(intro)}, 'event', 19)`);
  check('B1B5-2e 끄면 다시 원문', T.el('log').kids.slice(-1)[0].html === '<span class="age">19세</span>' + intro);
});

test('B1B5-3 [합성] 사인 줄 · 공유 카드 요약, S.cause 원문 유지', () => {
  const T = makeCtx(); T.G('startLife()'); T.G('setHeavySoft(true)');
  const death = T.G('[...heavyTexts().death][0]');
  check('B1B5-3a heavyCause: 사망 글 · 사망 글 + 덧붙인 말 → 요약, 다른 사인 그대로', T.G(`heavyCause(${J(death)})`) === DEATH && T.G(`heavyCause(${J(death + ' (24세)')})`) === DEATH && T.G("heavyCause('노환')") === '노환');
  T.G(`S.cause = ${J(death)}`); T.G('endLife()');
  check('B1B5-3b endLife 뒤 S.cause 는 원문', T.G('S.cause') === death);
  check('B1B5-3c 결과 화면 · 공유 카드에 원문 대신 요약', !T.el('result-content').innerText.includes(death) && T.el('b1b-result').kids[1].textContent.includes('사인: ' + DEATH), T.el('b1b-result').kids[1].textContent);
  check('B1B5-3d 요약을 보여 준 생애: 결과 화면 안내 1줄(결과 같음 · 상담 안내)', T.el('b1b-heavy').kids.length === 1 && /게임 결과는 같습니다/.test(T.el('b1b-heavy').kids[0].textContent));
  const U = makeCtx(); U.G('startLife()'); U.G('setHeavySoft(true)'); U.G("S.cause = '노환'"); U.G('endLife()');
  check('B1B5-3e 켰지만 요약한 글이 없던 생애: 안내 없음', U.el('b1b-heavy').kids.length === 0);
  const V = makeCtx(); V.G('startLife()'); V.G(`S.cause = ${J(death)}`); V.G('endLife()');
  check('B1B5-3f 꺼짐: 사인 원문 · 안내 없음', V.el('b1b-result').kids[1].textContent.includes('사인: ' + death) && V.el('b1b-heavy').kids.length === 0);
});

test('B1B5-4 [합성 · Mock · 실제 진행] 켠 생애와 끈 생애: S 전체 · 난수 호출 수 같음, 화면 글만 다름', () => {
  let hit = null;
  for (const [seed, origin] of [[11, 'rakia'], [12, 'rakia'], [13, 'rakia'], [14, 'telskyura'], [15, 'telskyura'], [21, ''], [22, ''], [23, ''], [24, ''], [25, '']]) {
    const off = play(seed, origin, false), on = play(seed, origin, true);
    if (!off.done || !on.done) { check('B1B5-4 생애 끝남 ' + seed, false); return; }
    check(`B1B5-4a 시드 ${seed}${origin ? ' · ' + origin : ''}: S 같음 · 난수 호출 같음`, off.s === on.s && off.calls === on.calls, [off.calls, on.calls]);
    if (!hit && on.log.some(h => h.endsWith(INTRO) || h === DEATH)) hit = { seed, off, on };
  }
  check('B1B5-4b 열 생애 중 요약이 실제로 일어난 생애가 있음', !!hit);
  if (hit) {
    const changed = hit.on.log.filter((h, i) => h !== hit.off.log[i]);
    check('B1B5-4c 바뀐 줄은 모두 요약 글 · 줄 수 같음', hit.on.log.length === hit.off.log.length && changed.length > 0 && changed.every(h => h.endsWith(INTRO) || h === DEATH), changed.slice(0, 3));
    check('B1B5-4d 켠 생애 결과 화면 안내 있음 · 끈 생애 없음', /게임 결과는 같습니다/.test(hit.on.notice) && hit.off.notice === '', hit.seed);
  }
});

test('B1B5-5 [합성] 확인란 change → 설정 반영(저장소 없어도 이번 실행 동안 유지)', () => {
  const T = makeCtx(); const t = T.el('heavy-soft');
  check('B1B5-5a 확인란 change 처리기 등록됨', !!(t.listeners && typeof t.listeners.change === 'function'));
  t.checked = true; t.listeners.change();
  check('B1B5-5b 확인란 켜기 → heavySoftOn() 참 · 확인란 켜짐 유지', T.G('heavySoftOn()') === true && t.checked === true);
  t.checked = false; t.listeners.change();
  check('B1B5-5c 확인란 끄기 → 거짓', T.G('heavySoftOn()') === false);
});

R.finish('b1b_heavy_test');
