// W-1 발전 어빌리티 시험(루카 결정 2026-12-05, D-DEVABIL_W1_REQUEST_r1 DA-1 ~ DA-6 · 진행 방식: 관문 끈 채 구현 → 측정 사본 → 활성화 · 기준선 한 번에 결정).
// 표기: [정적] 함수 · 데이터 검사. [합성] startLife() 상태에 값을 넣고 함수를 부른다(Mock DOM). [실제 생애] 시험 주행기로 끝까지 진행.
//   관문을 켠 시험은 모두 사본 패치(W1_GATES 한 줄 치환)로만 한다 — 디스크의 게임은 관문 꺼짐. 결과 불변(꺼짐)은 tr · lifeDigest · 48k 에서 따로 본다.
// 사용: node tests/w1_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { makeCtx, makeReporter, setAge } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
// 2026-12-06 활성화(루카 승인) 의도적 시험 변경: 디스크 기본값이 모두 켜짐 → 관문 조합은 현재 줄을 읽어 바꾸는 lib_w1_gates 로 만든다
const { W1_OFF, w1GatePatch, w1LineOf } = require('./lib_w1_gates.js');
// 2026-12-07 W-2 행운 활성화(루카 승인) 의도적 시험 변경: W-1 정의 · 기록 범위만 보는 W1-2 · W1-14k 는 W-2 를 끈 사본(W2_OFF)에서 본다. 켠 상태는 W1-2z · W1-14l 로 따로 확인
const { W2_OFF } = require('./lib_w2_gates.js');
const GATE_LINE = w1LineOf();
const on = (a = true, g = true, e = true) => ({ patch: w1GatePatch(a, g, e) });
// 합성 상태: 팔나 보유 Lv.N, 레벨업 조건(위업 ≥ 레벨, 능력치 하나 ≥ 500)
// 2026-12-06 r5c: 신비 0.5% 로 낮춘 뒤 Lv.2 · Lv.3 를 동시에 통과하는 시드가 100만 안에 없어, 다음 승급 레벨(S.level + 1) 하나만 통과하는 시드로 맞춘다
const MYSTERY_SEED = "(() => { const d = gachaData.devAbilities.find(x => x.id === 'mystery'), L = (Number.isInteger(S.level) ? S.level : 1) + 1; for (let k = 0; k < 1000000; k++) { S.lineageSeed = k; if (devAbilityChanceOk(d, L)) return k; } throw new Error('no seed'); })()";
function falnaAt(T, level = 1, age = 20, job = 'adventurer') {
  T.G('startLife()'); const s = T.S(); setAge(s, age); s.hp = 100; s.pendingFollowup = null; s.currentEventId = null; T.G("$('choices').innerHTML = ''");
  if (!s.flags.includes('falna')) s.flags.push('falna');
  if (!s.flags.includes('scholar')) s.flags.push('scholar');   // 2026-12-05 신비 자격 표지(신성문자 학자)를 준 합성 상태 — 표지 없는 경우는 W1-11
  s.falnaState = 'active'; s.level = level; s.feat = 50; s.abil = { str: 600, vit: 0, dex: 0, agi: 0, mag: 0 };
  T.G(MYSTERY_SEED);   // 신비 발현(chancePermille)을 다음 승급(level + 1)에서 통과하는 가계 시드로 맞춘 합성 상태 — 통과 못 하는 경우는 W1-12
  T.G(`setJob(${J(job)})`);
  return s;
}
const lvUp = (T) => { const s = T.S(); s.feat = 50; s.abil = { str: 600, vit: 0, dex: 0, agi: 0, mag: 0 }; return T.G('tryLevelUp()'); };
const give = (T, id, rank = 'I', exp = 0) => T.G(`S.devAbilities = Object.freeze((S.devAbilities || []).concat([Object.freeze({ id: ${J(id)}, rank: ${J(rank)}, exp: ${exp}, acquiredAtLevel: 2, age: S.age })]))`);

test('W1-1 [정적] 관문 기본 켜짐(활성화) · 끈 사본에서는 습득 · 성장 · 효과 0', () => {
  { const D = makeCtx(); check('W1-1z 디스크 기본값: W1_GATES 3개 모두 true · devAbilityAcquisitionEnabled true(2026-12-06 활성화, 루카 승인)', J(D.G('W1_GATES')) === J({ acquire: true, growth: true, effect: true }) && D.G('devAbilityAcquisitionEnabled') === true); }
  const T = makeCtx({ patch: W1_OFF }); const s = falnaAt(T, 1);
  check('W1-1a [끈 사본] W1_GATES 모두 false · devAbilityAcquisitionEnabled false', J(T.G('W1_GATES')) === J({ acquire: false, growth: false, effect: false }) && T.G('devAbilityAcquisitionEnabled') === false);
  const c0 = T.calls(); lvUp(T);
  check('W1-1b 레벨업 Lv.2 · 습득 0 · 이력 0 · 문구 0', s.level === 2 && s.devAbilities.length === 0 && s.devAbilityHistory.length === 0 && !s.logHistory.some(x => /발전 어빌리티 【/.test(x.text || '')));
  give(T, 'blacksmith'); T.G("S.job = 'blacksmith'"); const b = J(T.S()); T.G('devAbilityYearlyGrowth()');
  check('W1-1c 성장 꺼짐: 보유자라도 S 변화 0', J(T.S()) === b);
  T.G("S.currentEventId = 'blacksmith_forge'");
  check('W1-1d 효과 꺼짐: 보정 0 · 확률 동일', T.G("devAbilityChanceBonus({ p: 0.35, stat: 'dex', per: 0.001 })") === 0);
  check('W1-1e 꺼짐 경로 난수 0', T.calls() === c0);
  check('W1-1f 관문 키 · 값 검사(알 수 없는 키 · 비불리언 → 예외)', (() => { try { makeCtx({ patch: [['script.js', GATE_LINE, 'const W1_GATES = { acquire: false, growth: false, effect: 1 };']] }); return false; } catch (e) { return /W1/.test(String(e.message)); } })());
});

test('W1-2 [정적] 정의 데이터: DA-1 단야 · DA-4 가중치 · DA-3 자격 · 행운 W-2 미룸 · 검증 통과', () => {
  const T = makeCtx({ patch: W2_OFF }); const d = T.G('gachaData.devAbilities');   // 2026-12-07: W-2 끈 사본
  { const U = makeCtx(); const u = U.G('gachaData.devAbilities'); check('W1-2z 디스크(W-2 켬): 행운 가중치 5 · 미룸 없음 · 다른 5종 가중치 그대로 · 검증 통과', J(u.map(x => x.weight)) === J([40, 40, 30, 5, 30, 5]) && u[5].deferred === undefined && U.G('validateDevAbilityDefs(gachaData.devAbilities).ok') === true); }
  // 2026-12-05 의도적 변경: 헌터 → 수렵자(한국어판 2권 26~27쪽) · 내성 추가(DA-2)
  check('W1-2a 이름 수렵자 · 단야 · 조합 · 신비 · 내성 · 행운', d.map(x => x.ko).join() === '수렵자,단야,조합,신비,내성,행운');
  check('W1-2b 가중치 40 · 40 · 30 · 5 · 30 · (행운 null)', J(d.map(x => x.weight)) === J([40, 40, 30, 5, 30, null]));
  check('W1-2c 검증 통과', T.G('validateDevAbilityDefs(gachaData.devAbilities).ok') === true);
  const bad = [['자격 알 수 없는 키', { minLevel: 2, foo: 1 }], ['jobs 빈 배열', { minLevel: 2, jobs: [] }], ['jobs 알 수 없는 직업', { minLevel: 2, jobs: ['wizard'] }], ['jobs 유년기', { minLevel: 2, jobs: ['child'] }], ['jobs 중복', { minLevel: 2, jobs: ['healer', 'healer'] }], ['onlyAtLevel < minLevel', { minLevel: 3, onlyAtLevel: 2 }], ['onlyAtLevel 비정수', { minLevel: 2, onlyAtLevel: 2.5 }]];
  for (const [n, e] of bad) check('W1-2d 잘못된 자격 → 검증 실패: ' + n, T.G(`devAbilityEligibilityValid(${J(e)})`) === false);
  check('W1-2e 미룬 정의에 수치가 있으면 검증 실패', T.G(`validateDevAbilityDefs(Object.freeze([{ id: 'x', weight: 3, eligibility: null, deferred: 'W-2' }])).ok`) === false);
});

test('W1-3 [합성 · 관문 acquire 켬] 자격: 레벨 + 그 생애 직업 경력(DA-3 나)', () => {
  const COMBAT4 = "S.choicePicks = { 'floor_boss_upper:0': 2, 'high_excelia:1': 2 };";   // 수렵자: 싸우는 선택 4번(2026-12-06 r5 — 사건 횟수 대신 고른 선택지)
  const cands = (job, from, extra = '') => { const T = makeCtx(on(true, false, false)); falnaAt(T, from, 25, job); if (extra) T.G(extra); return T.G(`devAbilityCandidates(gachaData.devAbilities, ${from + 1}).map(c => c.id)`).join(); };
  check('W1-3a 모험자 Lv.1→2 · 던전 전투 4번: 수렵자 · 신비', cands('adventurer', 1, COMBAT4) === 'hunter,mystery');
  check('W1-3a2 모험자 Lv.1→2 · 던전 전투 3번: 신비만(수렵자 전투 경험 부족)', cands('adventurer', 1, "S.choicePicks = { 'floor_boss_upper:0': 3 };") === 'mystery');
  check('W1-3b 모험자 Lv.2→3: 신비만(헌터는 Lv.2 승급 때만)', cands('adventurer', 2) === 'mystery');
  check('W1-3c 대장장이 Lv.1→2: 단야 · 신비', cands('blacksmith', 1) === 'blacksmith,mystery');
  check('W1-3d 대장장이였다가 모험자(직업 기록) Lv.1→2: 단야 · 헌터 · 신비', cands('blacksmith', 1, "S.age = 30; setJob('adventurer'); " + COMBAT4) === 'blacksmith,hunter,mystery');
  check('W1-3e 치유사 Lv.1→2: 조합 · 신비', cands('healer', 1) === 'mixing,mystery');
  check('W1-3f 상인 Lv.1→2: 신비만 · 행운은 어떤 경우에도 후보 아님', cands('merchant', 1) === 'mystery');
  check('W1-3g 근거 없는 직업 기록(문구 불명)은 경력으로 세지 않음', cands('merchant', 1, "S.logHistory.push({ age: 10, type: 'job', text: '대장장이 일을 했다' })") === 'mystery');
  const T = makeCtx(on(true, false, false)); const s = falnaAt(T, 1, 22, 'blacksmith'); const c0 = T.calls(); lvUp(T);
  check('W1-3h 실제 레벨업에서 1개 습득 · 연표 문구 · 습득 선택 난수 0', s.devAbilities.length === 1 && ['blacksmith', 'mystery'].includes(s.devAbilities[0].id) && s.logHistory.some(x => /^발전 어빌리티 【(단야|신비)】가 발현했다\.$/.test(x.text || '')) && T.calls() === c0, [s.devAbilities, T.calls() - c0]);
});

test('W1-4 [정적] 문구(DA-6): 조사 · 랭크 상승', () => {
  const T = makeCtx();
  check('W1-4a 단야가 · 수렵자가 · 조합이 · 신비가 · 내성이', ['blacksmith', 'hunter', 'mixing', 'mystery', 'resistance'].map(id => T.G(`devAbilityChangeText({ kind: 'acquire', id: ${J(id)} })`)).join('|') === '발전 어빌리티 【단야】가 발현했다.|발전 어빌리티 【수렵자】가 발현했다.|발전 어빌리티 【조합】이 발현했다.|발전 어빌리티 【신비】가 발현했다.|발전 어빌리티 【내성】이 발현했다.');
  check('W1-4b 랭크 상승 "I에서 H로"', T.G("devAbilityChangeText({ kind: 'rank_up', id: 'blacksmith', from: 'I', to: 'H' })") === '발전 어빌리티 【단야】의 랭크가 I에서 H로 올랐다.');
  check('W1-4c 그 밖의 변경 문구 없음', T.G("devAbilityChangeText({ kind: 'no_candidate' })") === null);
  check('W1-4d 결과 화면 요약 "발전 어빌리티: 단야 G · 신비 I" · 없으면 null', (() => { T.G('startLife()'); const n = T.G('devAbilitySummary(S)'); give(T, 'blacksmith', 'G', 4); give(T, 'mystery'); return n === null && T.G('devAbilitySummary(S)') === '발전 어빌리티: 단야 G · 신비 I'; })());
});

test('W1-5 [합성 · 관문 growth 켬] 랭크 성장: 연습한 해 exp +1 · 문턱에서 랭크 상승 · 이력 · 문구', () => {
  const T = makeCtx(on(false, true, false)); falnaAt(T, 2, 30, 'blacksmith'); give(T, 'blacksmith'); const c0 = T.calls();
  T.G('devAbilityYearlyGrowth()'); const r1 = T.S().devAbilities[0];
  check('W1-5a 1년: exp 1 · 랭크 I · 이력 0(exp 만 바뀜) · 동결 레코드', r1.exp === 1 && r1.rank === 'I' && T.S().devAbilityHistory.length === 0 && T.G('Object.isFrozen(S.devAbilities) && Object.isFrozen(S.devAbilities[0])'));
  for (let i = 0; i < 3; i++) T.G('devAbilityYearlyGrowth()'); const r4 = T.S().devAbilities[0];
  T.G('devAbilityYearlyGrowth()'); const r2 = T.S().devAbilities[0], h = T.S().devAbilityHistory;
  check('W1-5b 4년 exp 4 는 아직 I · 5년: exp 5 → 랭크 H · 이력 rank_up I→H · 연표 문구', r4.exp === 4 && r4.rank === 'I' && r2.exp === 5 && r2.rank === 'H' && h.length === 1 && h[0].kind === 'rank_up' && h[0].from === 'I' && h[0].to === 'H' && T.S().logHistory.some(x => x.text === '발전 어빌리티 【단야】의 랭크가 I에서 H로 올랐다.'));
  for (let i = 0; i < 95; i++) T.G('devAbilityYearlyGrowth()');
  check('W1-5c 오래 연습해도 S 에서 멈춤(exp 100 · rank S)', T.S().devAbilities[0].rank === 'S' && T.S().devAbilities[0].exp === 100);
  check('W1-5d 랭크 순서대로 9번 상승(I→H→…→S)', J(T.S().devAbilityHistory.map(x => x.to)) === J(['H', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'S']));
  check('W1-5e 성장 난수 0', T.calls() === c0);
  const U = makeCtx(on(false, true, false)); falnaAt(U, 2, 30, 'merchant'); give(U, 'blacksmith'); const b = J(U.S()); U.G('devAbilityYearlyGrowth()');
  check('W1-5f 연습 안 한 해(대장장이 아님): 변화 0', J(U.S()) === b);
  const V = makeCtx(on(false, true, false)); falnaAt(V, 2, 30, 'blacksmith'); give(V, 'blacksmith'); V.G("S.falnaState = 'sealed'"); const b2 = J(V.S()); V.G('devAbilityYearlyGrowth()');
  check('W1-5g 팔나 봉인: 성장 0 · 팔나 상태 그대로', J(V.S()) === b2 && V.S().falnaState === 'sealed');
  const M = makeCtx(on(false, true, false)); falnaAt(M, 2, 31, 'merchant'); give(M, 'mystery'); M.G('devAbilityYearlyGrowth()'); const odd = M.S().devAbilities[0].exp; M.G('S.age = 32'); M.G('devAbilityYearlyGrowth()');
  check('W1-5h 신비: 31세 0 · 32세 +1(4년 주기, W1-12h)', odd === 0 && M.S().devAbilities[0].exp === 1);
  check('W1-5i 문턱 표(2026-12-05 약 2.5배 재조정): H 5 · G 10 · F 17 · E 25 · D 35 · C 45 · B 57 · A 70 · S 85', J([0, 4, 5, 10, 17, 25, 35, 45, 57, 70, 85, 99].map(x => T.G(`devAbilityRankForExp(${x})`))) === J(['I', 'I', 'H', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'S']));
});

test('W1-6 [합성 · 관문 effect 켬] 효과: 관련 사건만 · 랭크 비례 I +1%p ~ S +10%p · 상한 0.95 · 난수 0', () => {
  const T = makeCtx(on(false, false, true)); falnaAt(T, 2, 30, 'blacksmith'); T.G("S.abil.dex = 100");
  const ch = "{ p: 0.35, stat: 'dex', per: 0.001 }";
  T.G("S.currentEventId = 'blacksmith_forge'"); const base = T.G(`getChoiceProbability(${ch})`);
  give(T, 'blacksmith'); const c0 = T.calls(); const pI = T.G(`getChoiceProbability(${ch})`);
  T.G("S.devAbilities = Object.freeze([Object.freeze({ id: 'blacksmith', rank: 'S', exp: 34, acquiredAtLevel: 2, age: 30 })])"); const pS = T.G(`getChoiceProbability(${ch})`);
  check('W1-6a 단야 I: +0.01 · S: +0.10', Math.abs(pI - base - 0.01) < 1e-12 && Math.abs(pS - base - 0.10) < 1e-12, [base, pI, pS]);
  T.G("S.currentEventId = 'dive1'"); check('W1-6b 다른 사건(dive1)에는 단야 보정 0', T.G("devAbilityChanceBonus({ p: 0.5 })") === 0);
  T.G("S.currentEventId = 'blacksmith_forge'; S.abil.dex = 99999"); check('W1-6c 상한 0.95 유지', T.G(`getChoiceProbability(${ch})`) === 0.95);
  check('W1-6d 효과 계산 난수 0', T.calls() === c0);
  T.G("S.devAbilities = Object.freeze([Object.freeze({ id: 'hunter', rank: 'G', exp: 4, acquiredAtLevel: 2, age: 30 })]); S.currentEventId = 'minotaur'");
  check('W1-6e 헌터 G 던전 전투(minotaur): +0.03', Math.abs(T.G('devAbilityChanceBonus({ p: 0.5 })') - 0.03) < 1e-12);
  check('W1-6f 효과 대상 사건이 모두 실제 사건 id · 판정(chance) 선택지가 있음', T.G("Object.values(DEVABIL_EFFECT_EVENTS).every(l => l.every(id => { const e = EVENTS.find(x => x.id === id); return e && e.choices.some(c => c.chance); }))") === true);
});

test('W1-7 [실제 생애 · 관문 3개 켬(사본)] 시드 60개 완주: 예외 0 · 상태 형식 · 자격 정합', () => {
  const DRIVER = fs.readFileSync(path.join(__dirname, 'lib', 'driver_core.js'), 'utf8');
  let done = 0, holders = 0, rankUps = 0, bad = [], errs = [];
  for (let seed = 1; seed <= 60; seed++) {
    const T = makeCtx({ ...on(), seed, timers: 'sync' }); vm.runInContext(DRIVER, T.ctx);
    try {
      T.G('startLife()'); let g = 0;
      while (!T.S().cause && g++ < 6000) { const u = T.buttons().filter(b => typeof b.onclick === 'function'); if (!u.length) break; T.ctx.__usable = u; const p = T.G('driverChoose(__usable, S.pendingFollowup)'); if (!p || !p.button) break; p.button.onclick(); }
    } catch (e) { errs.push(seed + ':' + String(e.message).slice(0, 80)); continue; }
    const s = T.S(); if (!s.cause) continue; done++;
    const da = s.devAbilities || [];
    if (da.length) holders++;
    rankUps += (s.devAbilityHistory || []).filter(h => h.kind === 'rank_up').length;
    for (const r of da) {
      if (!['hunter', 'blacksmith', 'mixing', 'mystery', 'resistance'].includes(r.id)) bad.push([seed, 'id', r.id]);
      if (!T.G('DEVABIL_RANKS').includes(r.rank) || T.G(`devAbilityRankForExp(${r.exp})`) !== r.rank) bad.push([seed, 'rank', r]);
      if (!Object.isFrozen(r)) bad.push([seed, 'frozen']);
    }
    if (da.length && !((s.maxLevel || 0) >= 2)) bad.push([seed, 'level', s.maxLevel]);
    if (da.length > Math.max(0, (s.maxLevel || 0) - 1)) bad.push([seed, 'count', da.length, s.maxLevel]);
    const held = T.G('[...devAbilityJobsHeld(S)]');
    if (da.some(r => r.id === 'hunter') && !held.includes('adventurer')) bad.push([seed, 'hunter_job']);
    if (da.some(r => r.id === 'blacksmith') && !held.includes('blacksmith')) bad.push([seed, 'blacksmith_job']);
    if (da.some(r => r.id === 'mixing') && !held.includes('healer')) bad.push([seed, 'mixing_job']);
  }
  check('W1-7a 60생애 완주 · 예외 0', done === 60 && errs.length === 0, errs.slice(0, 3));
  check('W1-7b 보유 형식 · 랭크 = exp 문턱 · 자격 정합 위반 0', bad.length === 0, bad.slice(0, 5));
  console.log(`  (참고) 보유자 ${holders}/${done} · 랭크 상승 ${rankUps}건`);
});

test('W1-8 [합성] 결과 화면: 보유자만 "발전 어빌리티:" 줄', () => {
  const T = makeCtx(); T.G('startLife()'); T.G("S.cause = '시험'; S.level = 2; S.maxLevel = 2"); T.G('endLife()');
  check('W1-8a 보유 없음 → 줄 없음', !/^발전 어빌리티: /m.test(T.el('result-content').innerText));
  const U = makeCtx(); U.G('startLife()'); U.G("S.cause = '시험'; S.level = 2; S.maxLevel = 2"); give(U, 'blacksmith', 'H', 2); U.G('endLife()');
  check('W1-8b 보유 → "발전 어빌리티: 단야 H" 1줄', (U.el('result-content').innerText.match(/^발전 어빌리티: 단야 H$/mg) || []).length === 1);
});

// ChatGPT 1차 재검수(2026-12-05) 수정 3: DA-3 '그 생애의 경험' = 그 직업을 가진 적이 있음(A, 근속 기준 없음 — 원 결정 문구 대조는 보고서). 비정상 이력이 자격을 주지 않는지.
test('W1-9 [합성] 직업 이력 경계: 복귀 · 나이 역전 · 같은 나이 · 누락 · 재취업 · 불일치 · 근거 없는 기록', () => {
  const JL = (age, label) => ({ age, type: 'job', text: `직업이 ${label}(으)로 바뀌었다.` });
  const held = (job, age, logs) => { const T = makeCtx(on(true, false, false)); T.G('startLife()'); T.G(`S.job = ${J(job)}; S.age = ${age}; S.logHistory = ${J(logs)}; S.choicePicks = { 'floor_boss_upper:0': 4 }; S.flags.push('scholar')`); T.G('S.level = 1'); T.G(MYSTERY_SEED); const b = T.G('JSON.stringify(S)'), c0 = T.calls(); const h = T.G('[...devAbilityJobsHeld(S)].sort()'); const c = T.G('devAbilityCandidates(gachaData.devAbilities, 2).map(x => x.id)'); return { h: h.join(), c: c.join(), same: b === T.G('JSON.stringify(S)'), rng0: T.calls() === c0 }; };
  const r = [];
  const a = held('blacksmith', 40, [JL(15, '대장장이'), JL(20, '모험자'), JL(30, '대장장이')]); r.push(a);
  check('W1-9a 같은 직업 복귀: 대장장이 · 모험자 → 단야 · 헌터 · 신비', a.h === 'adventurer,blacksmith' && a.c === 'blacksmith,hunter,mystery', a);
  const b = held('retired', 40, [JL(30, '대장장이'), JL(20, '은퇴자')]); r.push(b);
  check('W1-9b 나이 역전(정상 범위 나이): 기록 자체는 그 직업을 가졌다는 근거 → 단야 자격(근속을 보지 않는 A 의미)', b.h === 'blacksmith,retired' && b.c === 'blacksmith,mystery', b);
  const c = held('retired', 40, [JL(30, '치유사'), JL(30, '은퇴자')]); r.push(c);
  check('W1-9c 같은 나이 변경(치유사 30 → 은퇴 30): 가진 적은 있음 → 조합 자격', c.c === 'mixing,mystery', c);
  const d = held('retired', 60, []); r.push(d);
  check('W1-9d 이력 전부 누락: 지금 직업(은퇴)만 → 신비만', d.h === 'retired' && d.c === 'mystery', d);
  const e = held('blacksmith', 60, [JL(20, '대장장이'), JL(40, '은퇴자'), JL(50, '대장장이')]); r.push(e);
  check('W1-9e 은퇴 뒤 재취업: 단야 자격', e.c === 'blacksmith,mystery', e);
  const f = held('merchant', 60, [JL(20, '치유사')]); r.push(f);
  check('W1-9f 지금 직업(상인)과 마지막 기록(치유사) 불일치: 둘 다 근거 → 조합 자격 · 상인은 자격 없음', f.h === 'healer,merchant' && f.c === 'mixing,mystery', f);
  const g = held('merchant', 60, [{ age: 20, type: 'job', text: '직업이 마법사(으)로 바뀌었다.' }, { age: 25, type: 'job', text: '대장장이로 일했다' }, { age: 30, type: 'job', kind: 'employer_quit', text: '직업이 대장장이(으)로 바뀌었다.' }]); r.push(g);
  check('W1-9g 근거 없는 기록만(불명 직업 · 다른 문구 · 고용 종료 기록): 자격 없음 → 신비만', g.h === 'merchant' && g.c === 'mystery', g);
  const h = held('merchant', 30, [JL(-1, '대장장이'), JL(45, '치유사'), JL('x', '모험자')]); r.push(h);
  check('W1-9h 나이 비정상 기록(음수 · 지금 나이 초과 · 숫자 아님): 자격 없음', h.h === 'merchant' && h.c === 'mystery', h);
  check('W1-9i 모든 경우 S 직렬화 불변 · 난수 0', r.every(x => x.same && x.rng0));
});

// 2026-12-05 루카 결정: 수렵자 전투 경험 조건(카드 "전투 경험 조건 추가") · 내성 후보(한국어판 2권 26쪽, DA-2)
test('W1-10 [합성 · 관문 acquire 켬] 수렵자 전투 경험 · 내성 자격 · 효과 · 검증', () => {
  const cand = (job, setup) => { const T = makeCtx(on(true, false, false)); falnaAt(T, 1, 25, job); T.G(setup); return T.G('devAbilityCandidates(gachaData.devAbilities, 2).map(c => c.id)').join(); };
  check('W1-10a 싸우는 선택 8종의 합이 4 이상이면 수렵자(서로 다른 사건 합산)', cand('adventurer', "S.choicePicks = { 'minotaur:1': 1, 'high_excelia:0': 1, 'floor_boss_upper:0': 1, 'legend_clash:0': 1 };") === 'hunter,mystery');
  check('W1-10b 던전 밖 사건 선택(sick 9번)은 전투 횟수에 들지 않음', cand('adventurer', "S.choicePicks = { 'sick:0': 9 };") === 'mystery');
  check('W1-10c 비정상 횟수(음수 · 문자)는 0으로', cand('adventurer', "S.choicePicks = { 'floor_boss_upper:0': -9, 'high_excelia:1': 'x', 'minotaur:1': 3 };") === 'mystery');
  check('W1-10c2 음수는 0으로 보므로 다른 사건 4번이면 수렵자(음수가 합을 깎지 않음)', cand('adventurer', "S.choicePicks = { 'floor_boss_upper:0': -1, 'minotaur:1': 4 };") === 'hunter,mystery');
  { const T3 = makeCtx(on(true, false, false)); falnaAt(T3, 2, 25, 'adventurer'); T3.G("S.choicePicks = { 'floor_boss_upper:0': 9 };"); check('W1-10l Lv.3 랭크 업에서는 전투 9번이어도 수렵자 후보 아님(Lv.2 한정)', T3.G('devAbilityCandidates(gachaData.devAbilities, 3).map(c => c.id)').join() === 'mystery'); }
  check('W1-10d 전투 4번이어도 모험자 이력이 없으면 수렵자 아님', cand('merchant', "S.choicePicks = { 'floor_boss_upper:0': 4 };") === 'mystery');
  check('W1-10e 퍼플 모스에 맞섰으면(독 몬스터에게 공격받음) 내성 후보', cand('adventurer', "S.choicePicks = { 'purple_moth:1': 1 };") === 'mystery,resistance');
  check('W1-10f 퍼플 모스에 맞섬 + 싸우는 선택 4번 → 수렵자 · 신비 · 내성', cand('adventurer', "S.choicePicks = { 'purple_moth:1': 1, 'floor_boss_upper:0': 4 };") === 'hunter,mystery,resistance');
  const T = makeCtx(on(false, false, true)); falnaAt(T, 2, 30); give(T, 'resistance', 'F', 7); T.G("S.currentEventId = 'purple_moth'");
  check('W1-10g 내성 F 퍼플 모스: +0.04 · 다른 사건 0', Math.abs(T.G('devAbilityChanceBonus({ p: 0.55 })') - 0.04) < 1e-12 && (T.G("S.currentEventId = 'dive1'"), T.G('devAbilityChanceBonus({ p: 0.55 })') === 0));
  const U = makeCtx(on(false, true, false)); falnaAt(U, 2, 30, 'adventurer'); give(U, 'resistance'); U.G('devAbilityYearlyGrowth()'); U.G('devAbilityYearlyGrowth()');
  check('W1-10h 내성 성장: 모험자인 해 exp +1 → 2년에 exp 2 · 아직 I', U.S().devAbilities[0].exp === 2 && U.S().devAbilities[0].rank === 'I');
  const V = makeCtx();
  const bad = [['eventsAtLeast 키 누락', { minLevel: 2, eventsAtLeast: { ids: ['dive1'] } }], ['eventsAtLeast count 0', { minLevel: 2, eventsAtLeast: { ids: ['dive1'], count: 0 } }], ['eventsAtLeast 없는 사건', { minLevel: 2, eventsAtLeast: { ids: ['nope'], count: 1 } }], ['eventsAtLeast 중복', { minLevel: 2, eventsAtLeast: { ids: ['dive1', 'dive1'], count: 1 } }], ['eventsAtLeast 키 추가', { minLevel: 2, eventsAtLeast: { ids: ['dive1'], count: 1, x: 1 } }], ['events 없는 사건', { minLevel: 2, events: ['nope'] }], ['events 빈 배열', { minLevel: 2, events: [] }]];
  for (const [n, e] of bad) check('W1-10i 잘못된 자격 → 검증 실패: ' + n, V.G(`devAbilityEligibilityValid(${J(e)})`) === false);
  check('W1-10j 실제 정의 동결(eventsAtLeast · ids · events 포함)', V.G("gachaData.devAbilities.every(d => !d.eligibility || ((!d.eligibility.events || Object.isFrozen(d.eligibility.events)) && (!d.eligibility.eventsAtLeast || (Object.isFrozen(d.eligibility.eventsAtLeast) && Object.isFrozen(d.eligibility.eventsAtLeast.ids)))))") === true);
  check('W1-10k 재능 문구 "발전 어빌리티: 수렵자/내성"', V.G("gachaData.talents.find(t => t.id === 'dev_ability_hunter').label") === '발전 어빌리티: 수렵자/내성');
});

// 2026-12-05 신비 희소화(게임 고유): 신성문자 학자 표지(scholar)가 있어야 후보 · 후보가 없으면 랭크 업해도 습득 0
test('W1-11 [합성 · 관문 acquire 켬] 신비 자격 표지 · 후보 없음', () => {
  const noSch = (job, setup = '') => { const T = makeCtx(on(true, false, false)); falnaAt(T, 1, 25, job); T.G("S.flags = S.flags.filter(f => f !== 'scholar')"); if (setup) T.G(setup); return T; };
  const cl = T => T.G('devAbilityCandidates(gachaData.devAbilities, 2).map(c => c.id)').join();
  check('W1-11a 학자 표지 없는 상인: 후보 없음', cl(noSch('merchant')) === '');
  check('W1-11b 학자 표지 없는 대장장이: 단야만', cl(noSch('blacksmith')) === 'blacksmith');
  check('W1-11c 학자 표지 없는 모험자 · 전투 4번: 수렵자만', cl(noSch('adventurer', "S.choicePicks = { 'floor_boss_upper:0': 4 };")) === 'hunter');
  { const T = noSch('merchant'); const c0 = T.calls(); const up = lvUp(T); const s = T.S();
    check('W1-11d 실제 레벨업(후보 없음): 레벨 2 · 발전 어빌리티 0 · 습득 선택 난수 0', s.level === 2 && (s.devAbilities || []).length === 0 && !s.logHistory.some(x => /^발전 어빌리티/.test(x.text || '')), { up, lv: s.level, da: s.devAbilities }); }
  const V = makeCtx();
  for (const [n, e] of [['flags 빈 배열', { minLevel: 2, flags: [] }], ['flags 중복', { minLevel: 2, flags: ['scholar', 'scholar'] }], ['flags 문자열 아님', { minLevel: 2, flags: [1] }], ['flags 배열 아님', { minLevel: 2, flags: 'scholar' }]])
    check('W1-11e 잘못된 자격 → 검증 실패: ' + n, V.G(`devAbilityEligibilityValid(${J(e)})`) === false);
  check('W1-11f 실제 신비 정의: flags ["scholar"] 동결', V.G("(() => { const d = gachaData.devAbilities.find(x => x.id === 'mystery'); return JSON.stringify(d.eligibility.flags) === '[\"scholar\"]' && Object.isFrozen(d.eligibility.flags); })()") === true);
});

// 2026-12-05 루카: 신비는 "진짜 엄청 낮은 확률" — 승급마다 1%(chancePermille 10, 결정적 해시) · 성장 4년에 한 번(게임 고유)
test('W1-12 [합성] 신비 발현 확률 · 성장 주기', () => {
  const T = makeCtx(on(true, false, false)); falnaAt(T, 1, 25, 'merchant');
  const fail = T.G("(() => { const d = gachaData.devAbilities.find(x => x.id === 'mystery'); for (let k = 0; k < 100000; k++) { S.lineageSeed = k; if (!devAbilityChanceOk(d, 2)) return k; } return -1; })()");
  check('W1-12a 확률 통과 못 하는 시드: 학자 상인이어도 후보 없음', fail >= 0 && T.G('devAbilityCandidates(gachaData.devAbilities, 2).map(c => c.id)').join() === '');
  const c0 = T.calls(), b = T.G('JSON.stringify(S)');
  const n = T.G("(() => { const d = gachaData.devAbilities.find(x => x.id === 'mystery'), keep = S.lineageSeed; let n = 0; for (let k = 0; k < 20000; k++) { S.lineageSeed = k; if (devAbilityChanceOk(d, 2)) n++; } S.lineageSeed = keep; return n; })()");
  check('W1-12b 시드 2만 개 중 통과 비율 약 0.5%(0.3% ~ 0.7%)', n >= 60 && n <= 140, n);
  check('W1-12c 판정은 난수 0 · S 그대로', T.calls() === c0 && T.G('JSON.stringify(S)') === b);
  check('W1-12d 확률 키 없는 정의는 언제나 통과', T.G("devAbilityChanceOk(gachaData.devAbilities.find(x => x.id === 'blacksmith'), 2)") === true);
  T.G("S.lineageSeed = -1"); check('W1-12e 가계 시드가 비정상이면 신비 확률 판정 실패', T.G("devAbilityChanceOk(gachaData.devAbilities.find(x => x.id === 'mystery'), 2)") === false);
  const V = makeCtx();
  for (const [nm, e] of [['chancePermille 0', { minLevel: 2, chancePermille: 0 }], ['chancePermille 1000', { minLevel: 2, chancePermille: 1000 }], ['chancePermille 소수', { minLevel: 2, chancePermille: 1.5 }], ['chancePermille 문자', { minLevel: 2, chancePermille: '10' }]])
    check('W1-12f 잘못된 자격 → 검증 실패: ' + nm, V.G(`devAbilityEligibilityValid(${J(e)})`) === false);
  check('W1-12g 실제 신비 정의: chancePermille 5(2026-12-06 루카, 0.5%)', V.G("gachaData.devAbilities.find(x => x.id === 'mystery').eligibility.chancePermille") === 5);
  const M = makeCtx(on(false, true, false)); falnaAt(M, 2, 30, 'merchant'); give(M, 'mystery'); M.G('devAbilityYearlyGrowth()'); const e30 = M.S().devAbilities[0].exp; M.G('S.age = 32'); M.G('devAbilityYearlyGrowth()');
  check('W1-12h 신비 성장: 4의 배수 나이 해만 exp +1(30세 0 · 32세 1)', e30 === 0 && M.S().devAbilities[0].exp === 1);
});

// 2026-12-06 r5: ChatGPT 1차 수정 1(수렵자 = 싸우는 선택 횟수) · 수정 2(확률 탈락 실제 레벨업) · 시험 보완 · 루카 내성 지적(독 몬스터에게 공격받은 경험)
test('W1-13 [합성 · 관문 acquire 켬] 고른 선택지 기록 · 수렵자 · 내성 · 확률 탈락 레벨업 · 검증 보완', () => {
  const cand = (job, setup) => { const T = makeCtx(on(true, false, false)); falnaAt(T, 1, 25, job); T.G(setup); return T.G('devAbilityCandidates(gachaData.devAbilities, 2).map(c => c.id)').join(); };
  check('W1-13a 도망 · 지상 잔류 · 안전 구간 · 후방 · 정찰 · 회피만 9번씩: 수렵자 아님', cand('adventurer', "S.choicePicks = { 'minotaur:0': 9, 'expedition:1': 9, 'routine:0': 9, 'floor_boss_upper:1': 9, 'deep_floor_survey:1': 9, 'encounter_goliath:1': 9 };") === 'mystery');
  check('W1-13b 사건 발생 횟수만 많고 고른 기록 없음: 수렵자 · 내성 아님', cand('adventurer', 'S.eventCounts.dive1 = 9; S.eventCounts.purple_moth = 1;') === 'mystery');
  check('W1-13c 퍼플 모스에서 해독약 쓰고 물러남: 내성 아님', cand('adventurer', "S.choicePicks = { 'purple_moth:0': 1 };") === 'mystery');
  check('W1-13d 크노소스 탐색 실패(독 포자 몬스터에게 당함): 내성 후보', cand('adventurer', "S.choicePicks = { 'daedalus_orb:0': 1, 'daedalus_orb:0:fail': 1 };") === 'mystery,resistance');
  check('W1-13e 크노소스 탐색 성공(독에 당하지 않음): 내성 아님 · 싸우는 선택 1번', cand('adventurer', "S.choicePicks = { 'daedalus_orb:0': 1, 'daedalus_orb:0:ok': 1 };") === 'mystery');
  check('W1-13f choicePicks 가 배열 · 문자열이면 0으로', cand('adventurer', "S.choicePicks = ['floor_boss_upper:0'];") === 'mystery' && cand('adventurer', "S.choicePicks = 'floor_boss_upper:0';") === 'mystery');
  // 실제 choose() 경로가 기록하는지: 사건을 띄우고 선택지를 고른다
  { const T = makeCtx(); falnaAt(T, 1, 25, 'adventurer'); const ev = T.G("EVENTS.find(e => e.id === 'minotaur')"); T.G("showEvent(EVENTS.find(e => e.id === 'minotaur'))"); T.G("choose(EVENTS.find(e => e.id === 'minotaur').choices[1])"); const m = T.S().choicePicks || {};
    check('W1-13g 실제 선택(미노타우로스 맞서 싸운다): minotaur:1 = 1 · 자격이 쓰지 않는 결과 키(ok/fail)는 기록 안 함', J(m) === J({ 'minotaur:1': 1 }) && !!ev, m); }
  { const A = makeCtx(), B = makeCtx(); for (const T of [A, B]) { falnaAt(T, 1, 25, 'adventurer'); T.G("showEvent(EVENTS.find(e => e.id === 'high_excelia'))"); } const a0 = A.calls(); A.G("choose(EVENTS.find(e => e.id === 'high_excelia').choices[1])"); const a1 = A.calls();
    B.G("recordChoicePick = function () {}"); const b0 = B.calls(); B.G("choose(EVENTS.find(e => e.id === 'high_excelia').choices[1])"); const b1 = B.calls();
    const sa = A.S(), sb = B.S(); const pa = sa.choicePicks; delete sa.choicePicks; delete sb.choicePicks;
    check('W1-13h 판정 있는 선택(파티와 협력해 싸운다): 기록은 난수 0(호출 수 같음) · 기록을 뺀 상태는 기록 없는 판과 같음', (a1 - a0) === (b1 - b0) && J(sa) === J(sb) && J(pa) === J({ 'high_excelia:1': 1 }) && (a1 - a0) >= 1, { pa, rng: a1 - a0 }); }
  // 수정 2: 신비 1% 확률에서 떨어진 실제 레벨업 — 레벨업 완료 · 미습득 · 주 난수 0 · 감사 이력 no_candidate 1건만 · 그 밖의 진행 상태는 관문 끈 판과 같음
  { const seedFail = (T) => T.G("(() => { const d = gachaData.devAbilities.find(x => x.id === 'mystery'); for (let k = 0; k < 100000; k++) { S.lineageSeed = k; if (!devAbilityChanceOk(d, 2)) return k; } return -1; })()");
    const ON = makeCtx(on(true, false, false)), OFF = makeCtx(on(false, false, false));
    for (const T of [ON, OFF]) { falnaAt(T, 1, 25, 'merchant'); seedFail(T); }
    const h0 = (ON.S().devAbilityHistory || []).length, c0 = ON.calls(), d0 = OFF.calls(); lvUp(ON); lvUp(OFF); const c1 = ON.calls(), d1 = OFF.calls();
    const so = ON.S(), sf = OFF.S(), hist = (so.devAbilityHistory || []).slice(h0);
    check('W1-13i 확률 탈락 레벨업: 레벨 2 · 발전 어빌리티 0 · 연표 발전 어빌리티 줄 0', so.level === 2 && (so.devAbilities || []).length === 0 && !so.logHistory.some(x => /^발전 어빌리티/.test(x.text || '')), { lv: so.level, da: so.devAbilities });
    check('W1-13j 감사 이력은 no_candidate 1건만 추가', hist.length === 1 && hist[0].kind === 'no_candidate', hist);
    check('W1-13k 주 난수 호출 수가 관문 끈 판과 같음(습득 판정 난수 0)', (c1 - c0) === (d1 - d0), { on: c1 - c0, off: d1 - d0 });
    const strip = x => { const y = JSON.parse(J(x)); delete y.devAbilityHistory; return J(y); };
    check('W1-13l 감사 이력을 뺀 게임 진행 상태는 관문 끈 판과 같음', strip(so) === strip(sf)); }
  // 시험 보완(ChatGPT): eventsAtLeast.count 음수 · 문자 · events 중복 · picks 형식
  const V = makeCtx();
  const bad = [['eventsAtLeast count 음수', { minLevel: 2, eventsAtLeast: { ids: ['dive1'], count: -1 } }], ['eventsAtLeast count 문자', { minLevel: 2, eventsAtLeast: { ids: ['dive1'], count: '4' } }], ['events 중복', { minLevel: 2, events: ['purple_moth', 'purple_moth'] }],
    ['picks 없는 사건', { minLevel: 2, picks: ['nope:0'] }], ['picks 없는 선택지 번호', { minLevel: 2, picks: ['minotaur:7'] }], ['picks 판정 없는 선택지에 결과', { minLevel: 2, picks: ['expedition:1:ok'] }], ['picks 형식', { minLevel: 2, picks: ['minotaur'] }], ['picks 중복', { minLevel: 2, picks: ['minotaur:1', 'minotaur:1'] }], ['picks 빈 배열', { minLevel: 2, picks: [] }],
    ['picksAtLeast count 0', { minLevel: 2, picksAtLeast: { picks: ['dive1:1'], count: 0 } }], ['picksAtLeast count 문자', { minLevel: 2, picksAtLeast: { picks: ['dive1:1'], count: '4' } }], ['picksAtLeast 키 추가', { minLevel: 2, picksAtLeast: { picks: ['dive1:1'], count: 1, x: 1 } }], ['picksAtLeast 키 누락', { minLevel: 2, picksAtLeast: { picks: ['dive1:1'] } }]];
  for (const [n, e] of bad) check('W1-13m 잘못된 자격 → 검증 실패: ' + n, V.G(`devAbilityEligibilityValid(${J(e)})`) === false);
  { const T = makeCtx(on(true, false, false)); falnaAt(T, 1, 25, 'adventurer'); const E = (e) => T.G(`devAbilityEligible(${J(e)}, 2)`);
    const ev = { minLevel: 2, events: ['purple_moth'] }, al = { minLevel: 2, eventsAtLeast: { ids: ['dive1', 'minotaur'], count: 4 } };
    const r0 = [E(ev), E(al)]; T.G("S.eventCounts.purple_moth = 1; S.eventCounts.dive1 = -1; S.eventCounts.minotaur = 4;"); const r1 = [E(ev), E(al)]; T.G("S.eventCounts.minotaur = 3; S.eventCounts.dive1 = 'x';"); const r2 = E(al);
    check('W1-13p [합성 정의] events · eventsAtLeast 키는 계속 동작(사건 발생 횟수 의미, 음수 · 문자 0)', J(r0) === J([false, false]) && J(r1) === J([true, true]) && r2 === false, { r0, r1, r2 }); }
  check('W1-13n 올바른 picks · picksAtLeast 는 통과', V.G(`devAbilityEligibilityValid(${J({ minLevel: 2, picks: ['purple_moth:1', 'daedalus_orb:0:fail'], picksAtLeast: { picks: ['minotaur:1'], count: 2 } })})`) === true);
  check('W1-13o 실제 정의: 수렵자 picksAtLeast 8종 4회 · 내성 picks 2종 · 동결', V.G("(() => { const d = gachaData.devAbilities; const h = d.find(x => x.id === 'hunter').eligibility, r = d.find(x => x.id === 'resistance').eligibility; return h.picksAtLeast.picks.length === 8 && h.picksAtLeast.count === 4 && !('eventsAtLeast' in h) && JSON.stringify(r.picks) === '[\"purple_moth:1\",\"daedalus_orb:0:fail\"]' && Object.isFrozen(h.picksAtLeast) && Object.isFrozen(h.picksAtLeast.picks) && Object.isFrozen(r.picks); })()") === true);
});

// 2026-12-06 r5b(ChatGPT r5 수정 1~3): 기록 범위 제한 · 수렵자 명시 전투 8종 선택지별 시험 · 키 정규 형식 · count 경계
const HUNT_IN = { 'minotaur:1': '맞서 싸운다', 'purple_moth:1': '독을 무릅쓰고 맞선다', 'high_excelia:0': '죽음을 각오하고 홀로 맞선다', 'high_excelia:1': '파티원들과 협력해 싸운다', 'encounter_goliath:0': '파티원들과 연계하여 전면전에 나선다', 'floor_boss_upper:0': '파티를 모집해 정면으로 토벌한다', 'floor_lord_hunt:0': '토벌대의 중핵으로 참가한다', 'legend_clash:0': '최전선에서 맞선다' };
// 애매(탐색 · 원정 · 사냥 결과만 있음) — 전투로 보지 않고 제외
const HUNT_AMBIG = ['dive1:0', 'dive1:1', 'routine:1', 'guild_advisor:0', 'guild_advisor:1', 'expedition:0', 'mid_floor_expedition:0', 'deep_floor_survey:0', 'daedalus_orb:0'];
// 명백히 제외: 도망 · 회피 · 후방 · 잔류 · 대화 · 지상의 사람 대결(수렵자는 대 몬스터)
const HUNT_OUT = ['routine:0', 'minotaur:0', 'expedition:1', 'purple_moth:0', 'encounter_goliath:1', 'daedalus_orb:1', 'floor_boss_upper:1', 'mid_floor_expedition:1', 'deep_floor_survey:1', 'floor_lord_hunt:1', 'legend_clash:1', 'xenos:0', 'xenos:1', 'supporter_route:0', 'supporter_route:1', 'ritual:0', 'ritual:1', 'ritual:2'];
test('W1-14 [합성] 수렵자 명시 전투 8종 · 기록 범위 · 키 형식 · count 경계', () => {
  const V = makeCtx();
  const lab = k => { const [id, i] = k.split(':'); const e = V.G(`EVENTS.find(x => x.id === ${J(id)})`); return e && e.choices[Number(i)] ? e.choices[Number(i)].label : null; };
  for (const [k, l] of Object.entries(HUNT_IN)) check(`W1-14a 포함 ${k} 라벨 "${l}"(데이터와 일치)`, lab(k) === l, lab(k));
  for (const k of [...HUNT_AMBIG, ...HUNT_OUT]) check(`W1-14b 비교 대상 ${k} 선택지 실재`, lab(k) !== null);
  check('W1-14c 실제 수렵자 정의 = 포함 8종 정확히', J(V.G("gachaData.devAbilities.find(x => x.id === 'hunter').eligibility.picksAtLeast.picks").slice().sort()) === J(Object.keys(HUNT_IN).sort()));
  const cand = (setup) => { const T = makeCtx(on(true, false, false)); falnaAt(T, 1, 25, 'adventurer'); T.G(setup); return T.G('devAbilityCandidates(gachaData.devAbilities, 2).map(c => c.id)').includes('hunter'); };
  for (const k of Object.keys(HUNT_IN)) { check(`W1-14d ${k} 4번 → 수렵자 후보`, cand(`S.choicePicks = { ${J(k)}: 4 };`) === true); check(`W1-14e ${k} 3번 → 아님(4회 경계)`, cand(`S.choicePicks = { ${J(k)}: 3 };`) === false); }
  for (const k of [...HUNT_AMBIG, ...HUNT_OUT]) check(`W1-14f ${k} 9번 → 수렵자 아님`, cand(`S.choicePicks = { ${J(k)}: 9 };`) === false);
  // 기록 범위: 자격에 쓰지 않는 선택은 choicePicks 를 만들지도 바꾸지도 않음
  const pickAfter = (id, i, pre) => { const T = makeCtx(); falnaAt(T, 1, 25, id === 'temperament' ? 'child' : 'adventurer'); if (pre) T.G(pre); T.G(`showEvent(EVENTS.find(e => e.id === ${J(id)}))`); const b = J(T.S().choicePicks); T.G(`choose(EVENTS.find(e => e.id === ${J(id)}).choices[${i}])`); return { b, a: J(T.S().choicePicks) }; };
  for (const [id, i] of [['temperament', 0], ['ritual', 2], ['soldier_patrol', 0], ['expedition', 0], ['dive1', 1], ['daedalus_orb', 1], ['minotaur', 0], ['guild_advisor', 0]]) { const r = pickAfter(id, i); check(`W1-14g 자격에 안 쓰는 선택 ${id}:${i}: choicePicks 생기지 않음`, r.a === undefined && r.b === undefined, r); }
  { const r = pickAfter('minotaur', 0, "S.choicePicks = { 'minotaur:1': 2 };"); check('W1-14h 기존 기록이 있어도 안 쓰는 선택은 그대로', r.a === r.b && r.a === J({ 'minotaur:1': 2 }), r); }
  { const T = makeCtx(); falnaAt(T, 1, 25, 'adventurer'); T.G("showEvent(EVENTS.find(e => e.id === 'daedalus_orb'))"); T.G("var __mr = Math.random; Math.random = () => 0.999"); T.G("choose(EVENTS.find(e => e.id === 'daedalus_orb').choices[0])"); T.G('Math.random = __mr'); const f = J(T.S().choicePicks);
    const U = makeCtx(); falnaAt(U, 1, 25, 'adventurer'); U.G("showEvent(EVENTS.find(e => e.id === 'daedalus_orb'))"); U.G("var __mr = Math.random; Math.random = () => 0"); U.G("choose(EVENTS.find(e => e.id === 'daedalus_orb').choices[0])"); U.G('Math.random = __mr'); const o = J(U.S().choicePicks);
    check('W1-14i 크노소스 탐색 실패: daedalus_orb:0:fail 만 기록(탐색 자체 daedalus_orb:0 은 기록 안 함 — 수렵자와 분리)', f === J({ 'daedalus_orb:0:fail': 1 }), f);
    check('W1-14j 크노소스 탐색 성공: 기록 없음', o === undefined, o); }
  { const O = makeCtx({ patch: W2_OFF }); check('W1-14k 기록 대상 = 수렵자 8종 + 내성 2종(W-2 끈 사본, 2026-12-07)', J(O.G('[...devAbilityPickWatch()].sort()')) === J([...Object.keys(HUNT_IN), 'daedalus_orb:0:fail'].sort())); }
  check('W1-14l 디스크(W-2 켬): 기록 대상 = 위 + 행운 이긴 경험 6키', J(V.G('[...devAbilityPickWatch()].sort()')) === J([...new Set([...Object.keys(HUNT_IN), 'daedalus_orb:0:fail', 'minotaur:0:ok', 'minotaur:1:ok', 'high_excelia:0:ok', 'encounter_goliath:0:ok', 'floor_lord_hunt:0:ok', 'legend_clash:0:ok'])].sort()));
  // 키 정규 형식 · count 경계
  for (const k of ['dive1:01', 'minotaur:01', 'minotaur:0001', 'daedalus_orb:00:fail', 'minotaur:+1', 'minotaur: 1', 'Minotaur:1', 'minotaur:1:OK'])
    check(`W1-14l 정규 형식 아님 → 거부: "${k}"`, V.G(`devAbilityEligibilityValid(${J({ minLevel: 2, picks: [k] })})`) === false);
  check('W1-14m 정규 형식 minotaur:1 · daedalus_orb:0:fail 은 통과', V.G(`devAbilityEligibilityValid(${J({ minLevel: 2, picks: ['minotaur:1', 'daedalus_orb:0:fail'] })})`) === true);
  for (const [n, c, want] of [['음수', -1, false], ['소수', 1.5, false], ['0', 0, false], ['문자', '4', false], ['null', null, false], ['양의 정수 1', 1, true], ['양의 정수 4', 4, true]])
    check(`W1-14n picksAtLeast.count ${n} → ${want ? '통과' : '거부'}`, V.G(`devAbilityEligibilityValid(${J({ minLevel: 2, picksAtLeast: { picks: ['minotaur:1'], count: c } })})`) === want);
});

R.finish('w1_test');
