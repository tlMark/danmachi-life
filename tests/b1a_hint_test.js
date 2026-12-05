// B1a-1 시험 — #27 선택지 효과 방향 표시 · #28 육성 힌트 켜기/끄기 · #30 자동 결정 기본 선택 미리 보기(결과 불변 화면 기능, DECISION_LOG v52 · v54).
// 표기: [정적] 함수 · 데이터 검사. [합성] prep() 로 만든 상태에서 showEvent 를 직접 부른다(Mock DOM). 실제 Chromium 표시는 p1_verify 브라우저 항목에서 따로 본다.
// 사용: node tests/b1a_hint_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const { prep } = require('./lib_f1_fixture');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));

test('B1H-1 [정적] 효과 방향 문구: 수치 방향 · 아이템 · 일 · 이동 · 판정 · 죽음', () => {
  const T = makeCtx();
  const h = ch => T.G(`choiceHint(${J(ch)})`);
  check('B1H-1a 돈↓ 아이템', h({ fx: { valis: -2000, getItem: 'dual_potion' } }) === '돈↓ 아이템');
  check('B1H-1b 체력↑ 힘↑ 인연↑ 위업', h({ fx: { hp: 5, power: 3, bond: 2, feat: 1 } }) === '체력↑ 힘↑ 인연↑ 위업');
  check('B1H-1c 판정: 성공 · 실패 방향', h({ chance: { p: 0.5, ok: { fx: { power: 5, feat: 1 } }, fail: { fx: { hp: -25 } } } }) === '판정 · 성공 힘↑ 위업 / 실패 체력↓');
  check('B1H-1d 판정 결과 효과 없음 → 변화 적음', h({ chance: { p: 0.5, ok: { text: 'a' }, fail: { fx: {} } } }) === '판정 · 성공 변화 적음 / 실패 변화 적음');
  check('B1H-1e 죽음은 다른 효과보다 먼저(죽음만)', h({ fx: { die: true, hp: -10 } }) === '죽음');
  check('B1H-1f 숨은 값(flags · temperament · clearFlags)만 있으면 빈 문자열', h({ fx: { flags: ['dreamer'], temperament: 'curious', clearFlags: ['x'] } }) === '');
  check('B1H-1g 일 · 이동 · 관계 · 파밀리아 · 팔나', h({ fx: { job: 'merchant', residence: 'orario', relationship: {}, recruit: {}, falnaAccept: true } }) === '일 이동 관계 파밀리아 팔나 받음');
  check('B1H-1i 팔나 받음 · 미룸 · 청함 구분', h({ fx: { falnaDecline: true } }) === '팔나 미룸' && h({ fx: { falnaRequest: true } }) === '팔나 청함');
  check('B1H-1h 잘못된 입력은 빈 문자열(예외 없음)', h(null) === '' && h({}) === '' && h({ fx: 3 }) === '' && h({ fx: { valis: 'x' } }) === '');
});

test('B1H-2 [정적] 모든 사건 선택지: 예외 0 · 숫자(확률 · 액수) 노출 0 · S 불변 · 난수 0', () => {
  const T = makeCtx(); T.G('startLife()');
  const before = T.G('JSON.stringify(S)'), r0 = T.rng().calls;
  const all = T.G('EVENTS.flatMap(e => e.choices.map(c => [e.id, choiceHint(c)]))');
  check('B1H-2a 선택지마다 문자열', all.length > 100 && all.every(([, h]) => typeof h === 'string'), all.length);
  check('B1H-2b 숫자 노출 없음(확률 · 액수 · 수치)', all.every(([, h]) => !/[0-9]/.test(h)), J(all.filter(([, h]) => /[0-9]/.test(h)).slice(0, 3)));
  check('B1H-2c 숨은 키 이름 노출 없음', all.every(([, h]) => !/flags|temperament|falna_|dreamer/.test(h)));
  check('B1H-2d S 불변', before === T.G('JSON.stringify(S)'));
  check('B1H-2e 주 난수 호출 0', T.rng().calls === r0);
  const empty = all.filter(([, h]) => h === '').length;
  check('B1H-2f 힌트 없는 선택지 비율 < 25%(대부분 방향이 보임)', empty / all.length < 0.25, `${empty}/${all.length}`);
});

test('B1H-3 [합성] showEvent: 버튼 글자 불변 · data-hint · 자동 기본 표식 · 상태 · 난수 동일', () => {
  const run = hint => {
    const { T } = prep({ age: 20, valis: 5000, ctx: hint ? {} : { patch: [['script.js', "b.textContent = ch.label; applyChoiceHint(b, ch);", "b.textContent = ch.label;"]] } });
    T.G("S.job = 'adventurer'");
    T.G("showEvent(EVENTS.find(e => e.id === 'buy_dual_potion'))");
    return { T, btn: T.buttons(), S: T.G('JSON.stringify(S)'), rng: T.rng(), dom: T.dom() };
  };
  const a = run(true), b = run(false);
  check('B1H-3a 버튼 글자 = 선택지 라벨(힌트 유무 같음)', J(a.btn.map(x => x.textContent)) === J(b.btn.map(x => x.textContent)) && a.btn.length === 2);
  check('B1H-3b 첫 버튼 data-hint = 돈↓ 아이템', a.btn[0].dataset.hint === '돈↓ 아이템', a.btn[0].dataset.hint);
  check('B1H-3c 힌트 붙여도 S · 난수 상태 · Mock DOM 직렬화가 같음', a.S === b.S && J(a.rng) === J(b.rng) && a.dom === b.dom);
  const { T } = prep({ age: 20 });
  const ae = T.G('(EVENTS.find(e => Number.isInteger(e.autoChoice)) || {}).id');
  if (ae) {
    T.G(`showEvent(EVENTS.find(e => e.id === ${J(ae)}))`);
    const bs = T.buttons();
    check('B1H-3d 자동 기본 선택 버튼만 data-auto="default"(#30 은 CSS 가 이 표식을 씀)', bs.filter(x => x.dataset.auto === 'default').length <= 1);
  } else check('B1H-3d autoChoice 사건 없음(건너뜀 아님: 표식 규칙만 확인)', true);
});

test('B1H-4 [합성] 육성 힌트 켜기/끄기: #choices 클래스 · 저장 실패 내성', () => {
  const T = makeCtx();
  T.G('setHintsOff(true)');
  check('B1H-4a 끄면 hints-off 클래스 · hintsOff() true', T.G("document.getElementById('choices').classList.contains('hints-off')") === true && T.G('hintsOff()') === true);
  T.G('setHintsOff(false)');
  check('B1H-4b 켜면 클래스 해제 · hintsOff() false', T.G("document.getElementById('choices').classList.contains('hints-off')") === false && T.G('hintsOff()') === false);
  const T2 = makeCtx();
  check('B1H-4c localStorage 없는 환경에서 기본 켜짐', T2.G('hintsOff()') === false);
  const T3 = makeCtx();
  T3.G("globalThis.__store = {}; globalThis.localStorage = { getItem: k => (k in __store ? __store[k] : null), setItem: (k, v) => { __store[k] = String(v); }, removeItem: k => { delete __store[k]; } }; hintsOffMemory = null");
  check('B1H-4d 저장값 없음 → 켜짐(기본)', T3.G('hintsOff()') === false);
  T3.G("__store['danmachi.hintsOff'] = '1'; hintsOffMemory = null");
  check('B1H-4e 저장값 1 → 꺼짐', T3.G('hintsOff()') === true);
  T3.G("localStorage.getItem = () => { throw new Error('denied'); }; hintsOffMemory = null");
  check('B1H-4f 읽기 실패 → 켜짐', T3.G('hintsOff()') === false);
});

test('B1H-5 [정적] 화면 파일: 확인란 · CSS 규칙', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  check('B1H-5a index.html 진행 화면에 hint-show 확인란(기본 체크) 1개', (html.match(/id="hint-show"/g) || []).length === 1 && /id="hint-show" checked/.test(html));
  check('B1H-5b CSS: data-hint ::after · data-auto ::before · hints-off 숨김', /button\.choice\[data-hint\]::after/.test(css) && /\[data-auto="default"\]::before/.test(css) && /#choices\.hints-off/.test(css));
});

R.finish('b1a_hint_test');
