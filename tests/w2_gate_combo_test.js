// W-2 ChatGPT 1차 수정 2(2026-12-07): W-1 성장 관문(W1_GATES.growth) × W-2 행운 관문(W2_GATES.luck) 4조합 시험.
// 표기: [합성 · 격리 사본 패치] 디스크 게임 파일은 바꾸지 않는다. 기존 관문 정책을 바꾸지 않고 지금 동작을 확인 · 기록한다.
// 설계 의도(보고서 §7): 행운 '성장'은 다른 발전 어빌리티와 같은 성장 함수를 쓰므로 W1_GATES.growth 가 꺼지면 함께 멈춘다(W-1 정책을 우회하지 않음).
//   행운 '습득 후보' · '효과'는 W2_GATES.luck 로만 켜고 끈다(W1_GATES.acquire · effect 는 이 시험에서 디스크 값 true 그대로).
// 사용: node tests/w2_gate_combo_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const W1_LINE = (JS.match(/const W1_GATES = \{[^}]*\};/g) || [])[0], W2_LINE = (JS.match(/const W2_GATES = \{[^}]*\};/g) || [])[0];
function ctxFor(growth, luck) {
  const patch = [];
  const w1 = `const W1_GATES = { acquire: true, growth: ${growth}, effect: true };`, w2 = `const W2_GATES = { luck: ${luck} };`;
  if (w1 !== W1_LINE) patch.push(['script.js', W1_LINE, w1]);
  if (w2 !== W2_LINE) patch.push(['script.js', W2_LINE, w2]);
  return makeCtx({ patch });
}
// 성장 판정용 합성 상태: 팔나 active · 모험자 · 짝수 나이 22 · 행운 I(exp 4) + 내성 I(exp 4). 한 해 성장 뒤 exp 를 본다.
function run(growth, luck) {
  const T = ctxFor(growth, luck); T.G('startLife()');
  T.G("S.flags = (S.flags || []).concat(['falna']); S.familia = gachaData.familias.find(f => f.id === 'loki'); S.falnaState = 'active'; S.job = 'adventurer'; S.age = 22;");
  T.G("S.devAbilities = Object.freeze([Object.freeze({ id: 'luck', rank: 'I', exp: 4 }), Object.freeze({ id: 'resistance', rank: 'I', exp: 4 })])");
  const c0 = T.rng().calls; T.G('devAbilityYearlyGrowth()');
  const exp = id => T.G(`S.devAbilities.find(r => r.id === '${id}').exp`), luckExp = exp('luck'), resExp = exp('resistance');
  T.G("S.currentEventId = 'gods_whim'");
  const eff = T.G("w2LuckChanceBonus(EVENTS.find(e => e.id === 'gods_whim').choices[0].chance)");
  T.G("S.devAbilities = Object.freeze([]); S.choicePicks = { 'minotaur:1:ok': 1 }");
  let cand = 0; for (let s = 0; s < 1500; s++) { T.G(`S.lineageSeed = ${s}`); if (T.G('devAbilityCandidates(gachaData.devAbilities, 2).some(c => c.id === "luck")')) cand++; }
  return { gates: [T.G('W1_GATES.growth'), T.G('W2_GATES.luck')], luck: luckExp, res: resExp, eff, cand, rng: T.rng().calls - c0 };
}
const show = r => JSON.stringify(r);

test('W2C-0 [정적] 디스크 관문 줄(이 시험은 사본만 바꿈)', () => {
  check('W2C-0a 디스크 W1 = 3개 켬 · W2 = 켬(2026-12-07 활성화, 의도적 시험 변경)', W1_LINE === 'const W1_GATES = { acquire: true, growth: true, effect: true };' && W2_LINE === 'const W2_GATES = { luck: true };', [W1_LINE, W2_LINE]);
});

test('W2C-1 growth 끔 × luck 끔: 기존과 같음, 행운 성장 · 효과 · 후보 없음', () => {
  const r = run(false, false); console.log('INFO  W2C-1 ' + show(r));
  check('W2C-1a 관문 값 확인', r.gates[0] === false && r.gates[1] === false);
  check('W2C-1b 행운 · 내성 모두 성장 없음(exp 4 그대로)', r.luck === 4 && r.res === 4);
  check('W2C-1c 행운 효과 0 · 습득 후보 0', r.eff === 0 && r.cand === 0);
});

test('W2C-2 growth 끔 × luck 켬: W-1 성장 정책에 따라 행운 성장도 멈춤(우회 없음) · 행운 효과 · 후보는 켜짐', () => {
  const r = run(false, true); console.log('INFO  W2C-2 ' + show(r));
  check('W2C-2a 관문 값 확인', r.gates[0] === false && r.gates[1] === true);
  check('W2C-2b 행운 성장 없음(W1_GATES.growth 가 막음) · 내성도 없음', r.luck === 4 && r.res === 4);
  check('W2C-2c 행운 효과 있음(랭크 I +1%p) · 습득 후보 있음(약 1%)', Math.abs(r.eff - 0.01) < 1e-9 && r.cand > 0 && r.cand < 40, [r.eff, r.cand]);
});

test('W2C-3 growth 켬 × luck 끔: 다른 발전 어빌리티 성장 유지, 행운 효과 · 성장 · 후보 없음', () => {
  const r = run(true, false); console.log('INFO  W2C-3 ' + show(r));
  check('W2C-3a 관문 값 확인', r.gates[0] === true && r.gates[1] === false);
  check('W2C-3b 내성 성장(exp 4 → 5) · 행운 성장 없음(4)', r.res === 5 && r.luck === 4, [r.res, r.luck]);
  check('W2C-3c 행운 효과 0 · 습득 후보 0', r.eff === 0 && r.cand === 0);
});

test('W2C-4 growth 켬 × luck 켬: 행운 성장 정상 적용', () => {
  const r = run(true, true); console.log('INFO  W2C-4 ' + show(r));
  check('W2C-4a 관문 값 확인', r.gates[0] === true && r.gates[1] === true);
  check('W2C-4b 행운 · 내성 모두 성장(exp 5)', r.luck === 5 && r.res === 5, [r.luck, r.res]);
  check('W2C-4c 행운 효과 있음(성장으로 exp 5 = 랭크 H → +2%p) · 후보 있음', Math.abs(r.eff - 0.02) < 1e-9 && r.cand > 0, [r.eff, r.cand]);
  check('W2C-4d 성장 · 효과 · 후보 판정에 난수 호출 0', r.rng === 0, r.rng);
});

R.finish('w2_gate_combo_test');
