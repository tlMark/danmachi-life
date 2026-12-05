// W-1 발전 어빌리티 시험(루카 결정 2026-12-05, D-DEVABIL_W1_REQUEST_r1 DA-1 ~ DA-6 · 진행 방식: 관문 끈 채 구현 → 측정 사본 → 활성화 · 기준선 한 번에 결정).
// 표기: [정적] 함수 · 데이터 검사. [합성] startLife() 상태에 값을 넣고 함수를 부른다(Mock DOM). [실제 생애] 시험 주행기로 끝까지 진행.
//   관문을 켠 시험은 모두 사본 패치(W1_GATES 한 줄 치환)로만 한다 — 디스크의 게임은 관문 꺼짐. 결과 불변(꺼짐)은 tr · lifeDigest · 48k 에서 따로 본다.
// 사용: node tests/w1_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { makeCtx, makeReporter, setAge } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const GATE_LINE = 'const W1_GATES = { acquire: false, growth: false, effect: false };';
const on = (a = true, g = true, e = true) => ({ patch: [['script.js', GATE_LINE, `const W1_GATES = { acquire: ${a}, growth: ${g}, effect: ${e} };`]] });
// 합성 상태: 팔나 보유 Lv.N, 레벨업 조건(위업 ≥ 레벨, 능력치 하나 ≥ 500)
function falnaAt(T, level = 1, age = 20, job = 'adventurer') {
  T.G('startLife()'); const s = T.S(); setAge(s, age); s.hp = 100; s.pendingFollowup = null; s.currentEventId = null; T.G("$('choices').innerHTML = ''");
  if (!s.flags.includes('falna')) s.flags.push('falna');
  s.falnaState = 'active'; s.level = level; s.feat = 50; s.abil = { str: 600, vit: 0, dex: 0, agi: 0, mag: 0 };
  T.G(`setJob(${J(job)})`);
  return s;
}
const lvUp = (T) => { const s = T.S(); s.feat = 50; s.abil = { str: 600, vit: 0, dex: 0, agi: 0, mag: 0 }; return T.G('tryLevelUp()'); };
const give = (T, id, rank = 'I', exp = 0) => T.G(`S.devAbilities = Object.freeze((S.devAbilities || []).concat([Object.freeze({ id: ${J(id)}, rank: ${J(rank)}, exp: ${exp}, acquiredAtLevel: 2, age: S.age })]))`);

test('W1-1 [정적] 관문 기본 꺼짐 · 꺼지면 습득 · 성장 · 효과 0', () => {
  const T = makeCtx(); const s = falnaAt(T, 1);
  check('W1-1a W1_GATES 모두 false · devAbilityAcquisitionEnabled false', J(T.G('W1_GATES')) === J({ acquire: false, growth: false, effect: false }) && T.G('devAbilityAcquisitionEnabled') === false);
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
  const T = makeCtx(); const d = T.G('gachaData.devAbilities');
  check('W1-2a 이름 헌터 · 단야 · 조합 · 신비 · 행운', d.map(x => x.ko).join() === '헌터,단야,조합,신비,행운');
  check('W1-2b 가중치 40 · 40 · 30 · 5 · (행운 null)', J(d.map(x => x.weight)) === J([40, 40, 30, 5, null]));
  check('W1-2c 검증 통과', T.G('validateDevAbilityDefs(gachaData.devAbilities).ok') === true);
  const bad = [['자격 알 수 없는 키', { minLevel: 2, foo: 1 }], ['jobs 빈 배열', { minLevel: 2, jobs: [] }], ['jobs 알 수 없는 직업', { minLevel: 2, jobs: ['wizard'] }], ['jobs 유년기', { minLevel: 2, jobs: ['child'] }], ['jobs 중복', { minLevel: 2, jobs: ['healer', 'healer'] }], ['onlyAtLevel < minLevel', { minLevel: 3, onlyAtLevel: 2 }], ['onlyAtLevel 비정수', { minLevel: 2, onlyAtLevel: 2.5 }]];
  for (const [n, e] of bad) check('W1-2d 잘못된 자격 → 검증 실패: ' + n, T.G(`devAbilityEligibilityValid(${J(e)})`) === false);
  check('W1-2e 미룬 정의에 수치가 있으면 검증 실패', T.G(`validateDevAbilityDefs(Object.freeze([{ id: 'x', weight: 3, eligibility: null, deferred: 'W-2' }])).ok`) === false);
});

test('W1-3 [합성 · 관문 acquire 켬] 자격: 레벨 + 그 생애 직업 경력(DA-3 나)', () => {
  const cands = (job, from, extra = '') => { const T = makeCtx(on(true, false, false)); falnaAt(T, from, 25, job); if (extra) T.G(extra); return T.G(`devAbilityCandidates(gachaData.devAbilities, ${from + 1}).map(c => c.id)`).join(); };
  check('W1-3a 모험자 Lv.1→2: 헌터 · 신비', cands('adventurer', 1) === 'hunter,mystery');
  check('W1-3b 모험자 Lv.2→3: 신비만(헌터는 Lv.2 승급 때만)', cands('adventurer', 2) === 'mystery');
  check('W1-3c 대장장이 Lv.1→2: 단야 · 신비', cands('blacksmith', 1) === 'blacksmith,mystery');
  check('W1-3d 대장장이였다가 모험자(직업 기록) Lv.1→2: 단야 · 헌터 · 신비', cands('blacksmith', 1, "S.age = 30; setJob('adventurer')") === 'blacksmith,hunter,mystery');
  check('W1-3e 치유사 Lv.1→2: 조합 · 신비', cands('healer', 1) === 'mixing,mystery');
  check('W1-3f 상인 Lv.1→2: 신비만 · 행운은 어떤 경우에도 후보 아님', cands('merchant', 1) === 'mystery');
  check('W1-3g 근거 없는 직업 기록(문구 불명)은 경력으로 세지 않음', cands('merchant', 1, "S.logHistory.push({ age: 10, type: 'job', text: '대장장이 일을 했다' })") === 'mystery');
  const T = makeCtx(on(true, false, false)); const s = falnaAt(T, 1, 22, 'blacksmith'); const c0 = T.calls(); lvUp(T);
  check('W1-3h 실제 레벨업에서 1개 습득 · 연표 문구 · 습득 선택 난수 0', s.devAbilities.length === 1 && ['blacksmith', 'mystery'].includes(s.devAbilities[0].id) && s.logHistory.some(x => /^발전 어빌리티 【(단야|신비)】가 발현했다\.$/.test(x.text || '')) && T.calls() === c0, [s.devAbilities, T.calls() - c0]);
});

test('W1-4 [정적] 문구(DA-6): 조사 · 랭크 상승', () => {
  const T = makeCtx();
  check('W1-4a 단야가 · 헌터가 · 조합이 · 신비가', ['blacksmith', 'hunter', 'mixing', 'mystery'].map(id => T.G(`devAbilityChangeText({ kind: 'acquire', id: ${J(id)} })`)).join('|') === '발전 어빌리티 【단야】가 발현했다.|발전 어빌리티 【헌터】가 발현했다.|발전 어빌리티 【조합】이 발현했다.|발전 어빌리티 【신비】가 발현했다.');
  check('W1-4b 랭크 상승 "I에서 H로"', T.G("devAbilityChangeText({ kind: 'rank_up', id: 'blacksmith', from: 'I', to: 'H' })") === '발전 어빌리티 【단야】의 랭크가 I에서 H로 올랐다.');
  check('W1-4c 그 밖의 변경 문구 없음', T.G("devAbilityChangeText({ kind: 'no_candidate' })") === null);
  check('W1-4d 결과 화면 요약 "발전 어빌리티: 단야 G · 신비 I" · 없으면 null', (() => { T.G('startLife()'); const n = T.G('devAbilitySummary(S)'); give(T, 'blacksmith', 'G', 4); give(T, 'mystery'); return n === null && T.G('devAbilitySummary(S)') === '발전 어빌리티: 단야 G · 신비 I'; })());
});

test('W1-5 [합성 · 관문 growth 켬] 랭크 성장: 연습한 해 exp +1 · 문턱에서 랭크 상승 · 이력 · 문구', () => {
  const T = makeCtx(on(false, true, false)); falnaAt(T, 2, 30, 'blacksmith'); give(T, 'blacksmith'); const c0 = T.calls();
  T.G('devAbilityYearlyGrowth()'); const r1 = T.S().devAbilities[0];
  check('W1-5a 1년: exp 1 · 랭크 I · 이력 0(exp 만 바뀜) · 동결 레코드', r1.exp === 1 && r1.rank === 'I' && T.S().devAbilityHistory.length === 0 && T.G('Object.isFrozen(S.devAbilities) && Object.isFrozen(S.devAbilities[0])'));
  T.G('devAbilityYearlyGrowth()'); const r2 = T.S().devAbilities[0], h = T.S().devAbilityHistory;
  check('W1-5b 2년: exp 2 → 랭크 H · 이력 rank_up I→H · 연표 문구', r2.exp === 2 && r2.rank === 'H' && h.length === 1 && h[0].kind === 'rank_up' && h[0].from === 'I' && h[0].to === 'H' && T.S().logHistory.some(x => x.text === '발전 어빌리티 【단야】의 랭크가 I에서 H로 올랐다.'));
  for (let i = 0; i < 40; i++) T.G('devAbilityYearlyGrowth()');
  check('W1-5c 오래 연습해도 S 에서 멈춤(exp 42 · rank S)', T.S().devAbilities[0].rank === 'S' && T.S().devAbilities[0].exp === 42);
  check('W1-5d 랭크 순서대로 9번 상승(I→H→…→S)', J(T.S().devAbilityHistory.map(x => x.to)) === J(['H', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'S']));
  check('W1-5e 성장 난수 0', T.calls() === c0);
  const U = makeCtx(on(false, true, false)); falnaAt(U, 2, 30, 'merchant'); give(U, 'blacksmith'); const b = J(U.S()); U.G('devAbilityYearlyGrowth()');
  check('W1-5f 연습 안 한 해(대장장이 아님): 변화 0', J(U.S()) === b);
  const V = makeCtx(on(false, true, false)); falnaAt(V, 2, 30, 'blacksmith'); give(V, 'blacksmith'); V.G("S.falnaState = 'sealed'"); const b2 = J(V.S()); V.G('devAbilityYearlyGrowth()');
  check('W1-5g 팔나 봉인: 성장 0 · 팔나 상태 그대로', J(V.S()) === b2 && V.S().falnaState === 'sealed');
  const M = makeCtx(on(false, true, false)); falnaAt(M, 2, 31, 'merchant'); give(M, 'mystery'); M.G('devAbilityYearlyGrowth()'); const odd = M.S().devAbilities[0].exp; M.G('S.age = 32'); M.G('devAbilityYearlyGrowth()');
  check('W1-5h 신비: 짝수 나이 해만 exp +1', odd === 0 && M.S().devAbilities[0].exp === 1);
  check('W1-5i 문턱 표: H 2 · G 4 · F 7 · E 10 · D 14 · C 18 · B 23 · A 28 · S 34', J([0, 1, 2, 4, 7, 10, 14, 18, 23, 28, 34, 99].map(x => T.G(`devAbilityRankForExp(${x})`))) === J(['I', 'I', 'H', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'S']));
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
      if (!['hunter', 'blacksmith', 'mixing', 'mystery'].includes(r.id)) bad.push([seed, 'id', r.id]);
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
  const held = (job, age, logs) => { const T = makeCtx(on(true, false, false)); T.G('startLife()'); T.G(`S.job = ${J(job)}; S.age = ${age}; S.logHistory = ${J(logs)}`); const b = T.G('JSON.stringify(S)'), c0 = T.calls(); const h = T.G('[...devAbilityJobsHeld(S)].sort()'); const c = T.G('devAbilityCandidates(gachaData.devAbilities, 2).map(x => x.id)'); return { h: h.join(), c: c.join(), same: b === T.G('JSON.stringify(S)'), rng0: T.calls() === c0 }; };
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

R.finish('w1_test');
