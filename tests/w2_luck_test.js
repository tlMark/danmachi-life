// W-2 발전 어빌리티 '행운' 시험(루카 결정 카드 2026-12-07 "권장안으로 진행", 요청서 D-LUCK_W2_REQUEST_r1 LK-1 나 · LK-2 나 · LK-3 나 · LK-4).
// 2026-12-07 루카 결정 카드 "모든 승급, 확률 1%": chancePermille 50 → 10.
// 표기: [정적] 파일 검사. [합성 · Mock] 상태 주입(실제 생애 아님). 관문 켠 동작은 격리 사본 패치로만 본다(디스크 기본값 = 꺼짐).
// 2026-12-07 W-2 활성화(루카 승인, 의도적 시험 변경): 디스크 기본값 = 켬. W2-1a 는 켬을 확인하고, 꺼짐 동작(W2-2)은 lib_w2_gates.js 의 W2_OFF 끈 사본으로 본다.
// 실제 생애 결과(켠 사본 48k)는 logs/v178_w2 측정으로 따로 본다. 사용: node tests/w2_luck_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const { w2GatePatch } = require('./lib_w2_gates.js');
// 2026-12-07 B2(루카 결정) 의도적 시험 변경: W2-1c 판정 확률 줄 뒤에 B2 의 ' + b2ChanceBonus(chance)' 가 같은 줄로 붙는 것을 허용한다(W-2 연결 자체는 그대로 검사).
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const GATE_LINE = (JS.match(/const W2_GATES = \{[^}]*\};/g) || [])[0];
const ON = GATE_LINE && GATE_LINE !== 'const W2_GATES = { luck: true };' ? [['script.js', GATE_LINE, 'const W2_GATES = { luck: true };']] : [];   // 2026-12-07 수정 3: 디스크 관문 줄을 읽어 켠다(변이로 기본값이 바뀌어도 패치 예외가 나지 않게)
const onCtx = (o = {}) => makeCtx({ ...o, patch: ON });
const LUCK_PICKS = ['minotaur:0:ok', 'minotaur:1:ok', 'high_excelia:0:ok', 'encounter_goliath:0:ok', 'floor_lord_hunt:0:ok', 'legend_clash:0:ok'];
// 승급 후보 판정에 필요한 상태: Lv.2 승급 · 팔나 · 시드
const prep = (T, picks, seed) => { T.G('startLife()'); T.G(`S.choicePicks = ${J(picks)}; S.lineageSeed = ${seed}; S.devAbilities = Object.freeze([]); S.job = 'adventurer'`); };
const candIds = T => T.G('devAbilityCandidates(gachaData.devAbilities, 2).map(c => c.id)');

test('W2-1 [정적] 관문 기본 켜짐(2026-12-07 활성화) · 코드 위치 · 난수 없음', () => {
  check('W2-1a 디스크 관문 줄 = { luck: true } (1회, 2026-12-07 루카 승인으로 켬)', GATE_LINE === 'const W2_GATES = { luck: true };' && (JS.match(/const W2_GATES = /g) || []).length === 1, GATE_LINE);
  const blk = JS.slice(JS.indexOf('// ── W-2 발전 어빌리티'));
  check('W2-1b W-2 묶음은 파일 끝 · Math.random 없음', JS.indexOf('// ── W-2 발전 어빌리티') > JS.indexOf('// ── B1b-4: #14') && !/Math\.random/.test(blk));
  check('W2-1c 기존 줄 연결 2곳(판정 확률 · 성장 연습 조건)', /devAbilityChanceBonus\(chance\) \+ w2LuckChanceBonus\(chance\)( \+ b2ChanceBonus\(chance\))?;/.test(JS) && /DEVABIL_PRACTICE\[id\] \|\| \(id === 'luck' && W2_GATES\.luck \? W2_LUCK_PRACTICE : null\)/.test(JS));
  const data = fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8');
  check('W2-1d data.js luck 정의는 그대로(deferred W-2 · 수치 null)', /\{ id: "luck", ko: "행운", kanji: "幸運", rarity: "very_rare", weight: null, eligibility: null, deferred: "W-2"/.test(data));
});

test('W2-2 [합성 · 끈 사본] 꺼짐: 후보 · 효과 · 성장 모두 0', () => {
  const T = makeCtx({ patch: w2GatePatch(false, ROOT) }); prep(T, { 'minotaur:1:ok': 3, 'legend_clash:0:ok': 2 }, 0);
  let seen = false; for (let s = 0; s < 400 && !seen; s++) { T.G(`S.lineageSeed = ${s}`); if (candIds(T).includes('luck')) seen = true; }
  check('W2-2a 경험을 채워도 시드 400개에서 luck 후보 없음', !seen);
  check('W2-2b 정의 그대로(deferred) · 검증 통과', T.G("gachaData.devAbilities.find(d => d.id === 'luck').deferred") === 'W-2' && T.G('validateDevAbilityDefs(gachaData.devAbilities).ok') === true);
  T.G("S.devAbilities = Object.freeze([Object.freeze({ id: 'luck', rank: 'S', exp: 90 })]); S.currentEventId = 'gods_whim'");
  check('W2-2c 행운을 지녀도(합성) 효과 0', T.G("w2LuckChanceBonus(EVENTS.find(e => e.id === 'gods_whim').choices[0].chance)") === 0);
  T.G("S.age = 20; S.flags = (S.flags || []).concat(['falna']); S.falnaState = 'active'"); const before = T.G('JSON.stringify(S.devAbilities)'); T.G('devAbilityYearlyGrowth()');
  check('W2-2d 성장 0(짝수 나이여도)', T.G('JSON.stringify(S.devAbilities)') === before);
  check('W2-2e 선택 기록 대상에 행운 전용 키(이긴 경험 6종) 없음', LUCK_PICKS.every(k => T.G(`devAbilityPickWatch().has(${J(k)})`) === false));
});

test('W2-3 [합성 · 켠 사본] 습득 자격(LK-1 나): 이긴 경험 + 결정적 50‰', () => {
  const T = onCtx(); prep(T, { 'minotaur:1:ok': 1 }, 0);
  const d = T.G("gachaData.devAbilities.find(d => d.id === 'luck')");
  check('W2-3a 정의 교체: deferred 없음 · weight 5 · 검증 통과 · 자격 = 이긴 경험 6종 + 10‰(루카 결정 2026-12-07)', d.deferred === undefined && d.weight === 5 && T.G('validateDevAbilityDefs(gachaData.devAbilities).ok') === true && J(d.eligibility.picks) === J(LUCK_PICKS) && d.eligibility.chancePermille === 10 && d.eligibility.minLevel === 2);
  check('W2-3b 다른 정의 5종은 그대로', T.G("gachaData.devAbilities.filter(d => d.id !== 'luck').map(d => d.id + d.weight).join()") === 'hunter40,blacksmith40,mixing30,mystery5,resistance30');
  let hit = 0; const N = 6000;
  for (let s = 0; s < N; s++) { T.G(`S.lineageSeed = ${s}`); if (candIds(T).includes('luck')) hit++; }
  check('W2-3c 시드 6,000개 중 후보 비율 ≈ 1%(0.5~1.6%)', hit / N > 0.005 && hit / N < 0.016, hit);
  T.G('S.choicePicks = { "minotaur:1:fail": 3, "minotaur:1": 3 }'); let hit2 = 0; for (let s = 0; s < 400; s++) { T.G(`S.lineageSeed = ${s}`); if (candIds(T).includes('luck')) hit2++; }
  check('W2-3d 이긴 경험 없음(실패 · 선택만) → 후보 0', hit2 === 0, hit2);
  check('W2-3e Lv.1 승급(toLevel 1)은 후보 아님', T.G('devAbilityCandidates(gachaData.devAbilities, 1).some(c => c.id === "luck")') === false);
  check('W2-3f 선택 기록 대상에 이긴 경험 6키 포함', LUCK_PICKS.every(k => T.G(`devAbilityPickWatch().has(${J(k)})`)));
  T.G("S.devAbilities = Object.freeze([Object.freeze({ id: 'luck', rank: 'I', exp: 0 })]); S.choicePicks = { 'minotaur:1:ok': 1 }");
  let again = 0; for (let s = 0; s < 400; s++) { T.G(`S.lineageSeed = ${s}`); if (candIds(T).includes('luck')) again++; }
  check('W2-3g 이미 지니면 다시 후보 아님', again === 0);
});

test('W2-4 [합성 · 켠 사본] 효과(LK-2 나): 우연 선택지 4개만, 랭크 비례', () => {
  const T = onCtx(); T.G('startLife()');
  const bonus = (ev, idx, rank) => { T.G(`S.devAbilities = Object.freeze([Object.freeze({ id: 'luck', rank: ${J(rank)}, exp: 0 })]); S.currentEventId = ${J(ev)}`); return T.G(`w2LuckChanceBonus(EVENTS.find(e => e.id === ${J(ev)}).choices[${idx}].chance)`); };
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  check('W2-4a 대상 4개 · 랭크 F → +4%p', [['gods_whim', 0], ['craft_drop_weapon', 0], ['merchant_trade', 1], ['farm_season', 1]].every(([e, i]) => near(bonus(e, i, 'F'), 0.04)));
  check('W2-4b 랭크 I +1%p · S +10%p', near(bonus('gods_whim', 0, 'I'), 0.01) && near(bonus('gods_whim', 0, 'S'), 0.10));
  T.G("S.devAbilities = Object.freeze([Object.freeze({ id: 'luck', rank: 'S', exp: 0 })]); S.currentEventId = 'gods_whim'");
  check('W2-4c 대상 사건이어도 그 선택지의 판정 객체가 아니면 0(다른 사건 판정 객체를 넘김)', T.G("w2LuckChanceBonus(EVENTS.find(e => e.id === 'farm_season').choices[1].chance)") === 0 && T.G("w2LuckChanceBonus({ p: 0.6 })") === 0);
  check('W2-4d 대상 아닌 사건(던전 · 전투 · 사망 판정)은 0', bonus('minotaur', 0, 'S') === 0 && bonus('hero_sacrifice', 0, 'S') === 0 && bonus('sick', 1, 'S') === 0);
  T.G("S.devAbilities = Object.freeze([]); S.currentEventId = 'gods_whim'");
  check('W2-4e 행운 없으면 0', T.G("w2LuckChanceBonus(EVENTS.find(e => e.id === 'gods_whim').choices[0].chance)") === 0);
  const ch = "EVENTS.find(e => e.id === 'gods_whim').choices[0].chance";
  T.G("S.devAbilities = Object.freeze([])"); const p0 = T.G(`getChoiceProbability(${ch})`), c0 = T.rng().calls;
  T.G("S.devAbilities = Object.freeze([Object.freeze({ id: 'luck', rank: 'F', exp: 0 })])"); const p1 = T.G(`getChoiceProbability(${ch})`);
  check('W2-4f 판정 확률에 반영(차 +0.04, 위 · 아래 한계 안) · 난수 호출 0', (near(p1 - p0, 0.04) || p1 >= 0.95) && T.rng().calls === c0, [p0, p1]);
});

test('W2-5 [합성 · 켠 사본] 성장(LK-3 나): 팔나 쓸 수 있는 짝수 나이 해만', () => {
  const T = onCtx(); T.G('startLife()');
  T.G("S.flags = (S.flags || []).concat(['falna']); S.familia = gachaData.familias.find(f => f.id === 'loki'); S.falnaState = 'active'; S.devAbilities = Object.freeze([Object.freeze({ id: 'luck', rank: 'I', exp: 4 })])");
  const ok = T.G('canUseFalna()');
  T.G('S.age = 21; devAbilityYearlyGrowth()'); const odd = T.G("S.devAbilities.find(r => r.id === 'luck').exp");
  T.G('S.age = 22; devAbilityYearlyGrowth()'); const even = T.G("S.devAbilities.find(r => r.id === 'luck')");
  check('W2-5a 홀수 나이 exp 그대로 · 짝수 나이 exp +1 · 문턱 5 → 랭크 H', ok === true && odd === 4 && even.exp === 5 && even.rank === 'H', [ok, odd, even]);
  T.G("S.falnaState = 'sealed'; S.age = 24"); const before = T.G("S.devAbilities.find(r => r.id === 'luck').exp"); T.G('devAbilityYearlyGrowth()');
  check('W2-5b 팔나 봉인이면 성장 없음', T.G("S.devAbilities.find(r => r.id === 'luck').exp") === before);
});

test('W2-6 [합성] 관문 값 검증 · 한 번만 적용', () => {
  let threw = ''; try { makeCtx({ patch: [['script.js', GATE_LINE, 'const W2_GATES = { luck: 1 };']] }); } catch (e) { threw = String(e && e.message); }
  check('W2-6a 값이 boolean 아님 → 불러올 때 오류', /W2: 관문 키 · 값 오류/.test(threw), threw);
  threw = ''; try { makeCtx({ patch: [['script.js', GATE_LINE, 'const W2_GATES = { luck: false, extra: true };']] }); } catch (e) { threw = String(e && e.message); }
  check('W2-6b 모르는 키 → 오류', /W2: 관문 키 · 값 오류 extra/.test(threw), threw);
  const T = onCtx(); const ref = T.G('gachaData.devAbilities');
  check('W2-6c 두 번째 적용은 무시(false) · 정의 배열 그대로', T.G('applyW2Gates({ luck: true })') === false && T.G('gachaData.devAbilities') === ref);
});

R.finish('w2_luck_test');
