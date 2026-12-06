// B1b-1 시험 — #12 공유 카드 · 전생 기록 · 추모관 · #23 인연 목록 · 도감 · #24 업적 수집(결과 불변 화면 기능, 루카 승인 2026-12-06).
// 표기: [정적] 파일 · 함수 검사. [합성] startLife()/endLife() 상태에 값을 넣는다(Mock DOM, 저장소 흉내). [실제 생애] 시험 주행기로 완주한 생애.
// 실제 Chromium 은 b1b_browser_test, 결과 불변(tr · lifeDigest · 48k)은 따로 본다.
// 사용: node tests/b1b_screens_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const STORE = "globalThis.__store = {}; globalThis.localStorage = { getItem: k => (k in __store ? __store[k] : null), setItem: (k, v) => { __store[k] = String(v); }, removeItem: k => { delete __store[k]; } };";
const withStore = (o = {}) => { const T = makeCtx(o); T.G(STORE); return T; };
const end = (T, setup = '') => { T.G('startLife()'); T.G("S.cause = '시험 사인'; " + setup); const b = T.G('JSON.stringify(S)'), c0 = T.rng().calls; T.G('endLife()'); return { b, c0 }; };
const texts = el => (el.kids || []).map(k => k.textContent);

test('B1B-1 [정적] 화면 파일 · 처리기', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), js = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
  check('B1B-1a 결과 화면 b1b-result 1개 · 시작 화면 b1b-start 1개', (html.match(/id="b1b-result"/g) || []).length === 1 && (html.match(/id="b1b-start"/g) || []).length === 1);
  check('B1B-1b B1b-1 코드에 Math.random 없음', !/Math\.random/.test(js.slice(js.indexOf('// ── B1b-1'), js.indexOf('// ── B1b-2'))) && js.indexOf('// ── B1b-2') > js.indexOf('// ── B1b-1'));   // 범위 = B1b-1 묶음만(B1b-2 의 시드 설치 대입은 b1b_seed_test · rng_sites_test 가 따로 확인)
  check('B1B-1c endLife 가 renderB1bResult 를 부름(인생 지도 줄)', /renderLifeMap\(S\); renderB1bResult\(S\);/.test(js));
});

test('B1B-2 [합성] 결과 화면: 공유 카드 · 인연 목록 · 도감 · 전생 기록 · S 불변 · 난수 0', () => {
  const T = withStore(); T.G("setPlayerName('벨')");
  end(T, "S.relations = [{ id: 2, name: '자녀', subType: 'child', race: 'elf', age: 3, alive: true, isFamily: true }, { id: 1, name: '어머니', subType: 'parent', race: 'human', age: 40, alive: false, isFamily: true }]; S.milestones = [{ id: 'minotaur', label: 'x', age: 14 }]; S.maxLevel = 2;");
  const box = T.el('b1b-result'), t = texts(box), colText = (box.kids.find((k, i) => i > 0 && /^도감 · 업적 수집 \(/.test(box.kids[i - 1].textContent)) || {}).textContent || '';
  check('B1B-2a 머리 4개(공유 카드 · 인연 · 도감 · 전생 기록)', t.filter(x => x === '공유 카드' || /^(이번 삶의 인연 \(|도감 · 업적 수집 \(|전생 기록 · 추모관 \()/.test(x)).length === 4, t);
  const card = box.kids[1].textContent;
  check('B1B-2b 공유 카드: 이름 · 향년 · 최고 Lv.2 · 업적 · 사인', /^\[던만추 환생 시뮬레이터\] 벨 · /.test(card) && /최고 Lv\.2/.test(card) && /업적: /.test(card) && /사인: 시험 사인/.test(card), card);
  check('B1B-2c 복사 버튼 1개', box.kids.filter(k => k.textContent === '공유 카드 복사').length === 1);
  const bonds = box.kids.find((k, i) => i > 0 && box.kids[i - 1].textContent === '이번 삶의 인연 (2명)');
  check('B1B-2d 인연 목록 2명: 부모 먼저 · 떠남 표시 · 종족 이름', bonds && bonds.textContent === '어머니(휴먼, 40세) · 먼저 떠남\n자녀(엘프, 3세)', bonds && bonds.textContent);
  { T.G('b1bRecordedGen = 0'); const b2 = T.G('JSON.stringify(S)'), c2 = T.rng().calls; T.G('renderB1bResult(S)');   // endLife 자체의 S 정리와 분리: 기록 · 그리기만 다시 잰다
    check('B1B-2e 기록 · 그리기는 S 를 바꾸지 않음 · 주 난수 호출 0', b2 === T.G('JSON.stringify(S)') && T.rng().calls === c2); T.G("__store['danmachi.pastLives'] = JSON.stringify(JSON.parse(__store['danmachi.pastLives']).slice(1)); __store['danmachi.collection'] = JSON.stringify(Object.assign(JSON.parse(__store['danmachi.collection']), { lives: 1 }))"); }
  const past = JSON.parse(T.G("__store['danmachi.pastLives']")), col = JSON.parse(T.G("__store['danmachi.collection']"));
  check('B1B-2f 전생 기록 1건 저장(이름 · 향년 · 업적 id)', past.length === 1 && past[0].name === '벨' && past[0].milestones[0] === 'minotaur' && past[0].maxLevel === 2, past);
  check('B1B-2g 도감 저장: 종족 · 출신지 · 재능 · 업적 1 · 환생 1번', col.lives === 1 && col.races.length === 1 && col.origins.length === 1 && col.endings[0] === 'minotaur', col);
  check('B1B-2h 도감 표시: 처음 연 종족 · 업적에 "새" · 못 연 것은 ???', /^종족 1\/9: .*새 /.test(colText) && /\n업적 1\/8: 새 /.test(colText) && /\?\?\?/.test(colText), colText);
  { const U = withStore(); U.G('startLife()'); U.G("S.cause = '시험'"); const b0 = U.G('JSON.stringify(S)'), c0 = U.rng().calls; U.G('renderB1bResult(S)');   // 이 생애 첫 기록(기록 단계 포함)
    check('B1B-2j 첫 기록(저장 쓰기 포함)도 S 를 바꾸지 않음 · 난수 0', b0 === U.G('JSON.stringify(S)') && U.rng().calls === c0 && U.G("__store['danmachi.pastLives'] != null")); }
  check('B1B-2i 저장 값은 S 와 독립(이름 · 기록 키가 S 에 없음)', !('pastLives' in T.S()) && !('collection' in T.S()));
});

test('B1B-3 [합성] 같은 생애 두 번 그려도 한 번만 기록 · 다음 생애는 앞에 쌓임 · 상한 30', () => {
  const T = withStore();
  end(T); T.G('renderB1bResult(S)'); T.G('renderB1bResult(S)');
  check('B1B-3a 다시 그려도 기록 1건 · 환생 1번', JSON.parse(T.G("__store['danmachi.pastLives']")).length === 1 && JSON.parse(T.G("__store['danmachi.collection']")).lives === 1);
  for (let i = 0; i < 35; i++) end(T, `S.age = ${i + 10};`);
  const past = JSON.parse(T.G("__store['danmachi.pastLives']"));
  check('B1B-3b 36생애 → 상한 30건 · 가장 최근(향년 44)이 맨 앞', past.length === 30 && past[0].age === 44 && past[29].age === 15, past.map(p => p.age).slice(0, 3));
  check('B1B-3c 환생 횟수는 상한과 별개로 36', JSON.parse(T.G("__store['danmachi.collection']")).lives === 36);
});

test('B1B-4 [합성] 저장 없음 · 저장 실패 · 깨진 저장 값', () => {
  const N = makeCtx(); end(N);
  const t = texts(N.el('b1b-result'));
  check('B1B-4a localStorage 없음: 화면은 그려지고 "이번 생애만" 안내', t.some(x => /이 브라우저에 저장할 수 없어 이번 생애만 셉니다/.test(x)) && t.some(x => /^전생 기록 · 추모관 \(최근 1 \/ 1\)/.test(x)), t);
  const F = withStore(); F.G("localStorage.setItem = () => { throw new Error('quota'); }"); end(F);
  check('B1B-4b 쓰기 실패: 예외 없이 화면 그림(공유 카드 있음)', F.el('b1b-result').kids.length >= 8);
  const G = withStore(); G.G("__store['danmachi.pastLives'] = '{깨짐'; __store['danmachi.collection'] = JSON.stringify({ races: 'x', endings: [1, 'hero', null], lives: -3 })"); end(G, "S.milestones = [];");
  const col = JSON.parse(G.G("__store['danmachi.collection']")), past = JSON.parse(G.G("__store['danmachi.pastLives']"));
  check('B1B-4c 깨진 값: 전생 기록은 새로 시작(1건) · 잘못된 형식 버림(endings 의 hero 만 유지) · 환생 수 0 부터', past.length === 1 && Array.isArray(col.races) && col.races.length === 1 && J(col.endings) === J(['hero']) && col.lives === 1, col);
  const H = withStore(); H.G("localStorage.getItem = () => { throw new Error('denied'); }"); end(H);
  check('B1B-4d 읽기 실패: 예외 없이 화면 그림', H.el('b1b-result').kids.length >= 8);
});

test('B1B-5 [합성] 시작 화면 추모관 · 두 번 눌러 지우기', () => {
  const T = withStore(); end(T); end(T);
  T.G('renderB1bStart()'); const box = T.el('b1b-start');
  check('B1B-5a 추모관 머리 · 목록 2줄 · 지우기 버튼', /^추모관 — 지난 생애 2개/.test(box.kids[0].textContent) && box.kids[1].textContent.split('\n').length === 2 && box.kids[2].textContent === '전생 기록 지우기', texts(box));
  box.kids[2].click();
  check('B1B-5b 첫 클릭: 지우지 않고 안내 문구', box.kids[2].textContent === '한 번 더 누르면 전생 기록 · 도감을 지웁니다' && T.G("__store['danmachi.pastLives'] != null"));
  box.kids[2].click();
  check('B1B-5c 둘째 클릭: 기록 · 도감 삭제 · 추모관 비움', T.G("__store['danmachi.pastLives'] == null && __store['danmachi.collection'] == null") && T.el('b1b-start').kids.length === 0);
  const E = withStore(); E.G('renderB1bStart()');
  check('B1B-5d 기록 없으면 추모관 칸 비움', E.el('b1b-start').kids.length === 0);
  const W = withStore(); end(W); W.el('btn-retry').click();
  check('B1B-5e "다시 환생하기"가 시작 화면으로 가며 추모관을 다시 그림', W.el('b1b-start').kids.length === 3 && W.G("document.getElementById('screen-start').classList.contains('active')") !== false);
});

test('B1B-6 [합성] 공유 카드 복사: clipboard 성공 · 실패 · 없음', async () => {
  const T = withStore(); end(T); const btn = T.el('b1b-result').kids[2];
  T.G("globalThis.navigator = { clipboard: { writeText: t => { globalThis.__copied = t; return { then: (ok) => ok() }; } } }");
  btn.click();
  check('B1B-6a 성공: 카드 글 그대로 복사 · "복사했습니다"', T.G('__copied') === T.el('b1b-result').kids[1].textContent && btn.textContent === '복사했습니다');
  T.G("globalThis.navigator = { clipboard: { writeText: () => ({ then: (ok, bad) => bad() }) } }"); btn.click();
  check('B1B-6b 거절: 직접 골라 달라는 안내', /직접 골라/.test(btn.textContent));
  T.G("globalThis.navigator = undefined"); btn.textContent = 'x'; btn.click();
  check('B1B-6c clipboard 없음: 안내', /직접 골라/.test(btn.textContent));
});

test('B1B-7 [실제 생애] 시드 20개 완주: 기록 20건 · 도감 누적 · 그리기 S 변경 0 · 난수 0', () => {
  const DRIVER = fs.readFileSync(path.join(__dirname, 'lib', 'driver_core.js'), 'utf8');
  const st = {}; let done = 0, dirty = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const T = makeCtx({ seed, timers: 'sync' }); require('vm').runInContext(DRIVER, T.ctx);
    T.ctx.__shared = st; T.G("globalThis.localStorage = { getItem: k => (k in __shared ? __shared[k] : null), setItem: (k, v) => { __shared[k] = String(v); }, removeItem: k => { delete __shared[k]; } }");
    T.G('startLife()'); let g = 0;
    while (!T.S().cause && g++ < 6000) { const u = T.buttons().filter(b => typeof b.onclick === 'function'); if (!u.length) break; T.ctx.__usable = u; const p = T.G('driverChoose(__usable, S.pendingFollowup)'); if (!p || !p.button) break; p.button.onclick(); }
    if (!T.S().cause) continue; done++;
    const b = T.G('JSON.stringify(S)'), c0 = T.rng().calls; T.G('renderB1bResult(S)');
    if (b !== T.G('JSON.stringify(S)') || T.rng().calls !== c0) dirty++;
  }
  const past = JSON.parse(st['danmachi.pastLives'] || '[]'), col = JSON.parse(st['danmachi.collection'] || '{}');
  check('B1B-7a 20생애 완주 · 기록 20건 · 환생 20번', done === 20 && past.length === 20 && col.lives === 20, { done, n: past.length, lives: col.lives });
  check('B1B-7b 도감: 종족 · 출신지 1개 이상, 업적 id 는 실제 업적 목록 안', col.races.length >= 1 && col.origins.length >= 1 && col.endings.every(id => ['minotaur', 'rakia_army', 'goliath', 'melen_fisher', 'deep_floor', 'telskyura_ritual', 'xenos_friend', 'hero'].includes(id)), col);
  check('B1B-7c 다시 그리기 S 변경 0 · 난수 0', dirty === 0, dirty);
  console.log(`  (참고) 도감 종족 ${col.races.length} · 출신지 ${col.origins.length} · 파밀리아 ${col.familias.length} · 재능 ${col.talents.length} · 업적 ${col.endings.length}`);
});

R.finish('b1b_screens_test');
