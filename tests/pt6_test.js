// PT6 시험 — 돈이 모자라면 돈 드는 선택지를 보이지 않는다(루카 결정 카드 2026-12-24 '못 고르게 한다'). 2026-12-25 활성화(디스크 = 켬).
// 켠 동작은 격리 사본(patch)에서만 본다. 디스크의 게임 파일은 바꾸지 않는다.
// 표기: [정적] 소스 검사. [합성] 상태를 맞추고 화면 함수를 직접 부른다(Mock DOM). [실제 생애] startLife 부터 끝까지 무작위 선택.
// 사용: node tests/pt6_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const OFFL = 'const PT6_GATES = { needMoney: false };', ONL = 'const PT6_GATES = { needMoney: true };', { PT5_OFF, PT56_OFF } = require('./lib_pt56_gates.js'), ON = PT5_OFF, OFF = PT56_OFF;   // 2026-12-25 활성화 뒤 디스크 = 둘 다 켬. ON = PT6 만 켠 사본, OFF = 둘 다 끈 사본(의도적 시험 변경)
const MARK = '\n\n// PT6(2026-12-24', END = '\n\n// PT3-B(2026-12-20', BLK = JS.slice(JS.indexOf(MARK), JS.indexOf(END));
const at = (age, v, extra = '') => `startLife(); S.origin = gachaData.origins.find(o => o.id === 'orario'); S.location = { ...S.location, regionId: 'orario' }; S.age = ${age}; S.phase = ${age}; S.valis = ${v}; S.household = { ...S.household, tier: 'normal', guardian: null }; S.relations = []; ${extra}`;
const PAR = "S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: true }];";
const labels = (T, id) => T.G(`JSON.stringify(visibleChoices(EVENTS.find(e => e.id === '${id}')).map(c => c.label))`);
const n = (T, id) => JSON.parse(labels(T, id)).length;

test('PT6-0 [정적]', () => {
  check('PT6-0a 관문 줄 = 켬(1회)', JS.split(ONL).length === 2 && !JS.includes(OFFL));
  check('PT6-0b 블록에 난수 · S 대입 없음', BLK.length > 500 && !/Math\.random/.test(BLK) && !/\bS\.[A-Za-z_$][\w$.]*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(BLK));
});
test('PT6-1 [합성] 끔: 돈이 없어도 그대로 보임', () => {
  const T = makeCtx({ patch: OFF }); T.G(at(30, 0)); for (const id of ['tavern', 'charity_work', 'family_gathering', 'purple_moth', 'hieroglyph_unlock', 'sick']) check(`PT6-1 ${id}`, n(T, id) === 2, labels(T, id));
});
test('PT6-2 [합성 · 켠 사본]', () => {
  const T = makeCtx({ patch: ON }), at0 = (v, id, want, name, extra) => { T.G(at(30, v, extra)); check(`PT6-2 ${name}`, n(T, id) === want, labels(T, id)); };
  at0(0, 'tavern', 1, '술집 · 돈 0: 품삯 선택만'); at0(299, 'tavern', 1, '술집 · 299'); at0(300, 'tavern', 2, '술집 · 정확히 300 이면 고를 수 있음');
  at0(0, 'charity_work', 1, '기부 · 돈 0'); at0(0, 'purple_moth', 1, '해독약 1000 · 돈 0'); at0(999, 'hieroglyph_unlock', 1, '값 치르는 거래 판정 · 999'); at0(1000, 'hieroglyph_unlock', 2, '거래 판정 · 1000');
  at0(100, 'family_gathering', 1, '모임 · 100: 선물만'); at0(0, 'family_gathering', 0, '모임 · 돈 0: 남는 선택지 없음(후보에서 빠짐)'); at0(200, 'parent_wellbeing', 1, '부모님 안부 · 200: 생활비만', PAR);
  at0(0, 'sick', 2, '감기: 예외'); at0(0, 'conscript', 2, '징집: 도망 비용은 값이 아님'); at0(0, 'merchant_trade', 2, '실패해 잃는 돈은 값이 아님');
  T.G(at(10, 0, PAR)); check('PT6-2 집에 사는 아이 · 돈 0: 축제를 즐길 수 있음', n(T, 'seasonal_fair') === 2);
  T.G(at(10, 0, "S.household.guardian = 'facility';")); check('PT6-2 돌봐 주는 어른이 있는 아이', n(T, 'seasonal_fair') === 2);
  T.G(at(16, 99, PAR + "S.location = { ...S.location, regionId: 'melen' };")); check('PT6-2 고향을 떠난 16세 · 99(집안 분담 뒤 100): 못 고름', n(T, 'seasonal_fair') === 1);
  T.G(at(16, 100, PAR + "S.location = { ...S.location, regionId: 'melen' };")); check('PT6-2 고향을 떠난 16세 · 100: 고름', n(T, 'seasonal_fair') === 2);
  T.G(at(30, 0) + "document.getElementById('choices').innerHTML = ''; showEvent(EVENTS.find(e => e.id === 'tavern'))"); check('PT6-2 화면 단추도 1개', T.buttons().length === 1, T.buttons().map(b => b.textContent));
  const c0 = T.calls(), v = T.G("S.bond = 5; choose(EVENTS.find(e => e.id === 'tavern').choices[0]); S.bond"); check('PT6-2 숨긴 선택지를 직접 불러도 거부(상태 · 난수 불변)', v === 5 && T.calls() === c0, v);
});
test('PT6-3 [실제 생애] 켠 판: 돈이 모자란 채 돈 드는 선택을 하는 일 0', () => {
  const N = 40; let poorOff = 0, poorOn = 0, done = 0;
  for (let seed = 1; seed <= N; seed++) for (const patch of [OFF, ON]) {
    const T = makeCtx({ seed, patch }); T.G("globalThis.__p = 0; { const c0 = choose; choose = function (ch) { const id = S.currentEventId; if (id !== 'sick' && ch.fx && ch.fx.valis < 0 && !pt6HomePays(S) && S.valis < -b2fChildShare('valis', ch.fx.valis)) __p++; return c0.apply(this, arguments); }; } startLife()");
    let r = seed * 7919; for (let i = 0; i < 2500 && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) { r = (r * 1103515245 + 12345) & 0x7fffffff; bs[Math.floor(r / 0x7fffffff * bs.length)].click(); } else T.G('nextYear()'); }
    if (T.G('!!S.cause')) done++; if (patch === ON) poorOn += T.G('__p'); else poorOff += T.G('__p');
  }
  check(`PT6-3a 모두 끝까지 감 ${done}/${2 * N}`, done === 2 * N);
  check(`PT6-3b 끔 ${poorOff}번(빈 통과 방지) → 켬 ${poorOn}번`, poorOff > 0 && poorOn === 0);
});
R.finish('pt6_test');
