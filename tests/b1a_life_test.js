// B1a-3 시험 — #25 이름 짓기 · #13 삶의 결 · #31 인생 지도(결과 불변 화면 기능, DECISION_LOG v52 · v54).
// 표기: [정적] 함수 검사. [합성] prep()/startLife() 상태에 값을 넣고 endLife 를 부른다(Mock DOM). 실제 Chromium 은 b1a_browser_test, 결과 불변은 tr · lifeDigest · 48k 에서 따로 본다.
// 사용: node tests/b1a_life_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const fresh = () => { const T = makeCtx(); T.G('startLife()'); return T; };

test('B1L-1 [정적] 이름 정리: 앞뒤 공백 · 제어문자 · 꺾쇠 제거 · 12자', () => {
  const T = makeCtx();
  const c = v => T.G(`cleanPlayerName(${J(v)})`);
  check('B1L-1a 공백 정리', c('  벨  크라넬 ') === '벨 크라넬');
  check('B1L-1b 꺾쇠 · 제어문자 제거', c('<b>아이즈</b>\u0007') === 'b아이즈/b');
  check('B1L-1c 12자 자름', c('가나다라마바사아자차카타파하') === '가나다라마바사아자차카타');
  check('B1L-1d null · undefined → 빈 문자열', c(null) === '' && c(undefined) === '');
});

test('B1L-2 [합성] 삶의 결 분류: 갈래별 · 고요한 삶 · S 불변 · 난수 0', () => {
  const T = fresh(); const r0 = T.rng().calls;
  const lt = setup => { T.G('startLife()'); T.G(setup); const b = T.G('JSON.stringify(S)'); const v = T.G('lifeTexture(S)'); return { v, same: b === T.G('JSON.stringify(S)') }; };
  const base = "S.maxLevel = 0; S.feat = 0; S.deepestFloor = 0; S.job = 'retired'; S.logHistory = []; S.relations = []; S.partnerId = null; S.bond = 10; S.valis = 100; S.residenceHistory = [{}]; S.locationHistory = [{}];";
  const q = lt(base); check('B1L-2a 모두 낮음 → 고요한 삶', q.v && q.v.id === 'quiet' && q.v.label === '고요한 삶', q.v);
  const a = lt(base + 'S.maxLevel = 3; S.feat = 2; S.deepestFloor = 12;'); check('B1L-2b 모험(Lv.3 · 위업 2 · 12층) → 모험으로 새긴 삶 · 이유에 레벨 · 층', a.v.id === 'adventure' && /Lv\.3/.test(a.v.reason) && /12층/.test(a.v.reason), a.v);
  const w = lt(base + 'S.valis = 120000;'); check('B1L-2c 재물(12만) → 재물을 모은 삶', w.v.id === 'wealth' && /120000/.test(w.v.reason), w.v);
  const p = lt(base + 'S.bond = 80;'); check('B1L-2d 인연 80 → 사람으로 이어진 삶', p.v.id === 'people', p.v);
  const r = lt(base + 'S.residenceHistory = [{}, {}, {}]; S.locationHistory = [{}, {}];'); check('B1L-2e 이동 3번 → 길 위의 삶', r.v.id === 'road' && /3번/.test(r.v.reason), r.v);
  const c = lt(base + "S.job = 'blacksmith'; S.jobSince = 20; S.age = 50;"); check('B1L-2f 대장장이 30년 → 손으로 일군 삶', c.v.id === 'craft', c.v);
  const tie = lt(base + 'S.maxLevel = 2; S.valis = 80000;'); check('B1L-2g 같은 점수 → 앞 순서(모험)', tie.v.id === 'adventure', tie.v);
  check('B1L-2h 분류는 S 를 바꾸지 않음', [q, a, w, p, r, c, tie].every(x => x.same));
  check('B1L-2i 잘못된 입력 → null(예외 없음)', T.G('lifeTexture(null)') === null && T.G('lifeTexture(3)') === null);
  check('B1L-2j 분류 · 판정 중 주 난수 호출 0(startLife 제외 비교)', (() => { T.G('startLife()'); const c0 = T.rng().calls; T.G('lifeTexture(S); lifeMapCells(S)'); return T.rng().calls === c0; })());
});

test('B1L-3 [합성] 인생 지도: 칸 수 · 칸 종류 우선순위 · 화면 요소', () => {
  const T = fresh();
  T.G("S.age = 5; S.milestones = [{ age: 3, label: '첫 업적' }]; S.levelHistory = [{ age: 3, kind: 'falna' }, { age: 4, kind: 'up' }]; S.logHistory = [{ age: 1, type: 'event', text: '사건 하나' }, { age: 3, type: 'event', text: '같은 해 사건' }, { age: 2, type: 'job', text: '일 시작' }];");
  const cells = T.G('lifeMapCells(S)');
  check('B1L-3a 0~5세 6칸', cells.length === 6 && cells[0].age === 0 && cells[5].age === 5);
  check('B1L-3b 종류: 0 없음 · 1 사건 · 2 일 · 3 업적(레벨 · 사건보다 먼저) · 4 레벨 · 5 없음', J(cells.map(c => c.kind)) === J(['none', 'event', 'job', 'milestone', 'level', 'none']), cells.map(c => c.kind));
  check('B1L-3c 칸 제목: 업적 이름 · 사건 문구', cells[3].title === '3세 · 첫 업적' && cells[1].title === '1세 · 사건 하나');
  const before = T.G('JSON.stringify(S)'); T.G('renderLifeMap(S)');
  const box = T.el('life-map');
  check('B1L-3d 화면: 머리 · 격자(6칸) · 범례', box.kids.length === 3 && box.kids[1].kids.length === 6 && box.kids[1].kids[3].className === 'lm-cell lm-milestone');
  check('B1L-3e 그리기는 S 를 바꾸지 않음', before === T.G('JSON.stringify(S)'));
  T.G('S.age = 999'); check('B1L-3f 나이 상한 200(칸 201개)', T.G('lifeMapCells(S).length') === 201);
  check('B1L-3g 잘못된 기록(나이 없음 · null)은 건너뜀', (() => { T.G("S.age = 2; S.logHistory = [null, { type: 'event' }, { age: 'x', type: 'event', text: 'a' }]; S.milestones = null; S.levelHistory = undefined;"); return J(T.G('lifeMapCells(S).map(c => c.kind)')) === J(['none', 'none', 'none']); })());
});

test('B1L-4 [합성] 결과 화면: 이름 줄 · 삶의 결 · 이름 없으면 이전과 같은 첫 줄', () => {
  const T = fresh(); T.G("S.cause = '시험'; setPlayerName('  벨 ')"); T.G('endLife()');
  const out = T.el('result-content').innerText;
  check('B1L-4a 이름 있으면 첫 줄 "벨의 일생"', out.split('\n')[0] === '벨의 일생', out.split('\n')[0]);
  check('B1L-4b "삶의 결:" 줄 1개', (out.match(/^삶의 결: /mg) || []).length === 1);
  check('B1L-4c 이름은 S 밖(S 에 playerName · name 키 없음)', !('playerName' in T.S()) && !('name' in T.S()));
  const U = fresh(); U.G("S.cause = '시험'; setPlayerName('')"); U.G('endLife()');
  const V = makeCtx({ patch: [['script.js', "        ...(playerName ? [`${playerName}의 일생`] : []),   // B1a #25: 이름(표시 전용, S 밖)\n", '']] }); V.G('startLife()'); V.G("S.cause = '시험'"); V.G('endLife()');
  const u = U.el('result-content').innerText, v = V.el('result-content').innerText;
  check('B1L-4d 이름 비우면 이름 줄 없음(이름 줄을 지운 사본과 같은 결과 문구)', u === v, [u.slice(0, 60), v.slice(0, 60)]);
  check('B1L-4e 인생 지도 그려짐', U.el('life-map').kids.length === 3);
  const W = makeCtx(); W.el('player-name').value = ' 헤스티아 '; W.el('btn-start').click();
  check('B1L-4f 환생하기 버튼(기존 처리기)이 이름 칸을 읽음 · 시작 처리(로딩 화면 전환)도 그대로', W.G('playerName') === '헤스티아' && W.G('reflectionUiNext') === true);
});

test('B1L-5 [정적] 화면 파일: 이름 칸 · 인생 지도 칸', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  check('B1L-5a 시작 화면 이름 칸(최대 12자)', /<input type="text" id="player-name" maxlength="12"/.test(html));
  check('B1L-5b 결과 화면 life-map 칸 1개', (html.match(/id="life-map"/g) || []).length === 1);
});

R.finish('b1a_life_test');
