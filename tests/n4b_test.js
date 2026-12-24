// F1D4A N4B 성찰 지점 시험(D-N4B r2 §7 N4B-C1~C8, 사용자 결정 2026-12-01 DECISION_LOG v34).
// 표기: [실제 진행] startLife(또는 시작 화면 버튼) → 실제 nextYear · 버튼 클릭 반복. [합성] 시험이 상태를 직접 만든다(실제 생애 결과 아님). [정적] 소스 검사.
// 핵심 계약: 성찰 카드는 난수를 쓰지 않고 S 에서 reflections 만 바꾼다. 하네스(startLife 직접 호출)에서는 나타나지 않는다.
// 사용: node tests/n4b_test.js — 실패 1건 이상이면 종료 코드 1.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { makeCtx, makeReporter, setAge, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const DRIVER = fs.readFileSync(path.join(__dirname, 'lib', 'driver_core.js'), 'utf8');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');

// 게임 컨텍스트 안에 공용 드라이버를 올린다(같은 Math → 같은 난수열). 시뮬레이터와 같은 선택 규칙.
// 2026-12-13 고침: 시작 화면 버튼은 시드 칸이 비면 b1bNewSeed 로 새 시드를 뽑는데, 하네스 vm 에는 crypto 가 없어 시각(Date.now)으로 정해졌다 →
//   N4B-T5 등 '시작 버튼' 생애가 실행할 때마다 달라져 CI 에서 가끔 실패했다(run 49075259101 N4B-T5b). 시드 칸에 하네스 시드를 넣어 생애를 고정한다(시험 입력만, 게임 코드 무변경).
function ctx(opts = {}) { const T = makeCtx({ timers: 'sync', ...opts }); vm.runInContext(DRIVER, T.ctx); T.el('life-seed').value = String(opts.seed === undefined ? 20261104 : opts.seed); return T; }
const cardButtons = T => T.buttons().filter(b => b.dataset && b.dataset.reflection);
// 한 걸음: 성찰 카드면 지정 동작(난수 0), 아니면 공용 드라이버 선택. 반환: 'card' | 'step' | null
function step(T, onCard) {
  const card = cardButtons(T);
  if (card.length) { onCard(T, card); return 'card'; }
  const usable = T.buttons().filter(b => typeof b.onclick === 'function');
  if (!usable.length) return null;
  T.ctx.__usable = usable;
  const pick = T.G('driverChoose(__usable, S.pendingFollowup)');
  if (!pick || !pick.button) return null;
  pick.button.onclick(); return 'step';
}
const keep = (T, card) => card.find(b => b.dataset.reflection === 'keep').onclick();
function runLife(T, { ui, onCard = keep, maxAge = 1e9, guardMax = 6000 } = {}) {
  const shown = [];
  const wrapped = (TT, card) => { shown.push({ age: TT.S().age, phase: TT.S().phase, ev: J(TT.S().eventCounts), pending: TT.S().currentEventId }); onCard(TT, card); };
  if (ui) { T.G('b1bPrepareSeed = () => null'); T.el('btn-start').click(); } else T.G('startLife()');   // B1b-2(#26, 2026-12-06 의도적 시험 변경): 환생하기는 시드 생성기를 Math.random 에 설치한다. 이 비교는 성찰 카드 화면이 결과를 바꾸지 않는지만 보므로 시드 설치를 빼고 두 경로가 같은 하네스 난수원을 쓰게 한다(시드 설치 자체는 b1b_seed_test).
  let guard = 0;
  while (!T.S().cause && T.S().age <= maxAge && guard++ < guardMax) { if (!step(T, wrapped)) break; }
  return shown;
}
const POINTS = [5, 15, 30, 50, 70], LONG = [100, 150, 200];

test('N4B-T1 [정적] 지점 표 · 등록 · 초기화', () => {
  const T = ctx();
  const pts = T.G('REFLECTION_POINTS').map(p => [p.id, p.age, !!p.longLived]);
  check('N4B-T1a 지점 8개(5·15·30·50·70 + 장수 100·150·200)', J(pts) === J([['r5', 5, false], ['r15', 15, false], ['r30', 30, false], ['r50', 50, false], ['r70', 70, false], ['r100', 100, true], ['r150', 150, true], ['r200', 200, true]]), pts);
  check('N4B-T1b 질문 문안 = 설계 r1 §3', T.G("REFLECTION_POINTS.find(p => p.id === 'r15').q") === '팔나를 받을 수 있는 나이가 가까워졌다. 이 아이는 어떤 삶을 그리고 있을까?');
  check('N4B-T1c 롤백 대상 등록(RBX_VALUE_FIELDS)', T.G("RBX_VALUE_FIELDS.includes('reflections')") === true);
  T.G('startLife()');
  check('N4B-T1d 새 생애: reflections = 동결된 빈 배열', Array.isArray(T.S().reflections) && T.S().reflections.length === 0 && Object.isFrozen(T.S().reflections));
  check('N4B-T1e 장수 종족 정의 = MODS.races rate > 1(현재 엘프만)', J(T.G("Object.keys(MODS.races).filter(k => Number(MODS.races[k].rate) > 1)")) === '["elf"]');
});

test('N4B-T2 [실제 진행] 카드 있음(시작 화면) · 없음(하네스) 같은 시드 — 사건 순서 · 난수 소비 · S(reflections 제외) · lifeDigest 입력 동일', () => {
  let lives = 0, cards = 0, bad = [], before = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const A = ctx({ seed }), B = ctx({ seed });
    runLife(A, { ui: false });
    const shown = runLife(B, { ui: true });
    lives++; cards += shown.length;
    const sa = A.S(), sb = B.S();
    if (snap(sa, ['reflections']) !== snap(sb, ['reflections'])) bad.push({ seed, diff: 'S' });
    if (A.calls() !== B.calls()) bad.push({ seed, calls: [A.calls(), B.calls()] });
    if (sa.reflections.length !== 0) bad.push({ seed, harnessReflections: sa.reflections.length });
    // 지점 나이 검사: 카드는 지점 나이에서만, 사건 표시 전(그해 사건 미표시)
    const final = sb.age, want = POINTS.concat(sb.race.id === 'elf' ? LONG : []);
    const got = shown.map(x => x.age);
    if (got.some(a => !want.includes(a))) bad.push({ seed, wrongAge: got });
    const must = want.filter(a => a < final);
    if (!must.every(a => got.includes(a))) bad.push({ seed, missing: must.filter(a => !got.includes(a)), final });
    if (new Set(got).size !== got.length) bad.push({ seed, dup: got });
    if (shown.some(x => x.pending !== null)) bad.push({ seed, pending: shown.map(x => x.pending) });
    if (J(sb.reflections.map(r => r.age)) !== J(got)) bad.push({ seed, stored: sb.reflections.map(r => r.age), got });
    before += shown.length;
  }
  check(`N4B-T2 ${lives}생애 · 카드 ${cards}장 위반 0`, bad.length === 0 && cards > 0, bad.slice(0, 5));
});

test('N4B-T3 [합성] 저장 규칙: 같은 지점 1회 · 최대 8개 · 120자 · 공백 · 빈 입력 → null · 동결', () => {
  const T = ctx(); T.G('startLife()'); const s = T.S();
  const p = id => `REFLECTION_POINTS.find(x => x.id === '${id}')`;
  check('N4B-T3a 첫 저장 true · 같은 지점 다시 false', T.G(`addReflection(${p('r5')}, ' 첫 줄 ')`) === true && T.G(`addReflection(${p('r5')}, '두 번째')`) === false && s === T.S());
  check('N4B-T3b 공백 정리', T.S().reflections[0].text === '첫 줄' && Object.isFrozen(T.S().reflections) && Object.isFrozen(T.S().reflections[0]));
  T.G(`addReflection(${p('r15')}, '   ')`);
  check('N4B-T3c 빈 입력 → null', T.S().reflections[1].text === null);
  const long = '가'.repeat(130) + '😀';
  T.G(`addReflection(${p('r30')}, ${J(long)})`);
  check('N4B-T3d 120자(문자 단위)로 자름', Array.from(T.S().reflections[2].text).length === 120);
  T.G(`addReflection(${p('r50')}, ${J('😀'.repeat(200))})`);
  check('N4B-T3e 서로게이트 쌍을 쪼개지 않음', T.S().reflections[3].text === '😀'.repeat(120));
  ['r70', 'r100', 'r150', 'r200'].forEach(id => T.G(`addReflection(${p(id)}, null)`));
  check('N4B-T3f 8개', T.S().reflections.length === 8);
  T.G("S.reflections = Object.freeze(S.reflections.slice(0, 8).map((r, i) => Object.freeze({ ...r, point: 'x' + i })))");
  check('N4B-T3g 8개면 새 지점도 거부', T.G(`addReflection(${p('r5')}, 'a')`) === false && T.S().reflections.length === 8);
  check('N4B-T3h 기록 항목 형식 {point, age, physicalAge, text}', J(Object.keys(T.S().reflections[0])) === J(['point', 'age', 'physicalAge', 'text']));
});

test('N4B-T4 [합성] 카드 표시 · 닫기가 바꾸는 S 는 reflections 뿐(카드 표시 시점 · 닫기 직전 비교)', () => {
  const T = ctx({ seed: 3 }); T.el('btn-start').click();
  let guard = 0; while (!cardButtons(T).length && !T.S().cause && guard++ < 2000) step(T, () => {});
  const s = T.S();
  check('N4B-T4a 5세 카드 도달', cardButtons(T).length > 0 && s.age === 5, s.age);
  const b0 = snap(s, ['reflections']); const c0 = T.calls();
  // UI-1(루카 2026-12-23, 의도적 시험 변경): 성찰 답은 선택지, 직접 적기도 선택지
  check('N4B-T4d 직접 적기를 누르기 전에는 글 칸 없음 · 누르면 한 번만 생김 · 해 그대로', (() => { const row = T.el('choices').kids.find(k => k.className === 'reflect-write'); const n0 = row.kids.length; const o = cardButtons(T).find(b => b.dataset.reflection === 'open'); const a = s.age; o.onclick(); o.onclick(); return n0 === 0 && row.kids.length === 2 && row.kids[0].className === 'reflect-input' && row.kids[1].dataset.reflection === 'write' && s.age === a && s.reflections.length === 0; })());
  const input = T.el('choices').kids.find(k => k.className === 'reflect-write').kids[0];
  input.value = '<b>굵게</b> 그리고 &amp;';
  // 닫으면 nextYear 가 이어지므로, addReflection 만 따로 확인한다(closeReflection 은 T2 에서 실제 진행)
  const r = T.G("addReflection(REFLECTION_POINTS[0], " + J(input.value) + ")");
  check('N4B-T4b addReflection 은 reflections 만 바꾼다 · 난수 0', r === true && snap(s, ['reflections']) === b0 && T.calls() === c0);
  check('N4B-T4c 카드 표시 중 사건 · 다음 해 버튼 없음(답 4 · 직접 적기 · 마음에 담기 · 끄기: 첫 카드)', J(T.el('choices').kids.filter(k => k.dataset && k.dataset.reflection).map(b => b.dataset.reflection)) === J(['answer', 'answer', 'answer', 'answer', 'open', 'keep', 'off']));
});

test('N4B-T5 [실제 진행 · 합성] 경계: 자동 켬 · 자동 전환 · 수여 카드 같은 해 · 재진입 · 재시작 · 체감 나이', () => {
  // a) 자동 켬: 시작 화면 생애라도 카드 0, reflections 0 [실제 진행]
  { const T = ctx({ seed: 5 }); T.el('auto').checked = true; T.el('btn-start').click();
    check('N4B-T5a 자동 켬 → 결과 화면 · 카드 0 · reflections 0', !!T.S().cause && T.S().reflections.length === 0, { cause: T.S().cause, n: T.S().reflections.length }); }
  // b) 자동 켬 → 10세에 끔: 5세 카드 없음, 15세 카드 있음 [실제 진행]
  { const T = ctx({ seed: 7, timers: 'queue' }); T.el('auto').checked = true; T.el('btn-start').click(); let shown = [];
    let g = 0; while (T.timers.length && T.S && !(T.G('typeof S') === 'object' && T.S() && T.S().age >= 10) && g++ < 4000) T.runTimer();   // 자동 구간: 화면 자동 진행 타이머를 실제로 실행
    const autoAge = T.S().age, autoCards = cardButtons(T).length; T.el('auto').checked = false; T.timers.length = 0;   // 10세 이후 자동 끔(남은 자동 타이머 폐기)
    g = 0; while (!T.S().cause && g++ < 4000) { if (!step(T, (TT, c) => { shown.push(TT.S().age); keep(TT, c); })) break; if (T.S().age > 16) break; }
    shown = autoCards ? ['auto-card'].concat(shown) : shown;
    check('N4B-T5b 자동 구간(5세) 카드 없음 · 끈 뒤(15세) 카드', autoAge >= 10 && !shown.includes(5) && !shown.includes('auto-card') && T.S().age >= 15 && shown.includes(15), { shown, autoAge, age: T.S().age }); }
  // c) [합성 시작] 15세 직전 수여 대기 → 같은 해: 성찰 카드 먼저, 닫으면 수여 카드
  { const T = ctx({ seed: 11 }); T.el('btn-start').click(); const s = T.S();
    T.G("$('choices').innerHTML = ''; S.pendingFollowup = null; S.currentEventId = null"); setAge(s, 14);
    T.G("S.reflections = Object.freeze([Object.freeze({ point: 'r5', age: 5, physicalAge: 5, text: null })])");
    T.G("rollFamilia('loki')"); s.falnaAt = 15; s.falnaOfferPending = null;
    T.G('nextYear()');
    const first = cardButtons(T).length > 0 && s.age === 15;
    cardButtons(T).find(b => b.dataset.reflection === 'keep').onclick();
    check('N4B-T5c 같은 해: 성찰 카드 → 닫기 → 팔나 수여 카드(나이 그대로 15)', first && s.currentEventId === 'falna_offer' && s.age === 15 && s.reflections.some(r => r.point === 'r15'), { first, ev: s.currentEventId, age: s.age }); }
  // d) 재진입: 같은 카드 버튼 두 번 · 카드가 열린 채 nextYear 직접 호출
  { const T = ctx({ seed: 3 }); T.el('btn-start').click(); let g = 0; while (!cardButtons(T).length && g++ < 2000) step(T, () => {});
    const btns = cardButtons(T); const keepB = btns.find(b => b.dataset.reflection === 'keep');
    keepB.onclick(); const n1 = T.S().reflections.length, a1 = T.S().age; keepB.onclick();
    check('N4B-T5d 닫은 카드 버튼 다시 → 거부(진단) · 기록 그대로', T.S().reflections.length === n1 && T.G("followupDiagLog.some(d => d.event === 'reflection_stale')") === true, { n1, a1 });
    const T2 = ctx({ seed: 3 }); T2.el('btn-start').click(); g = 0; while (!cardButtons(T2).length && g++ < 2000) step(T2, () => {});
    const age = T2.S().age, ec = J(T2.S().eventCounts); const old = cardButtons(T2)[0];
    T2.G('nextYear()');   // 카드를 무시하고 진행: 같은 해 추첨부터 이어 간다(나이 증가 없음, 기록 없음)
    const resumedSameYear = T2.S().age === age ? true : J(T2.S().eventCounts) !== ec || T2.S().age > age;
    check('N4B-T5e 카드 무시 nextYear → 이어 가기(기록 0) · 옛 카드 버튼 거부', T2.S().reflections.length === 0 && resumedSameYear && (old.onclick(), T2.S().reflections.length === 0));
  }
  // f) 카드가 열린 채 새 생애: 이어 가기 상태 폐기, 옛 버튼 거부
  { const T = ctx({ seed: 3 }); T.el('btn-start').click(); let g = 0; while (!cardButtons(T).length && g++ < 2000) step(T, () => {});
    const old = cardButtons(T).find(b => b.dataset.reflection === 'answer'); T.G('startLife()');
    const r0 = T.S().reflections.length; old.onclick();
    check('N4B-T5f 재시작 뒤 옛 카드 버튼 → 거부 · 새 생애 기록 0 · 이어 가기 상태 null', r0 === 0 && T.S().reflections.length === 0 && T.G('reflectionResume') === null); }
  // g) [합성] 체감 나이: 지점은 달력 나이 기준. 장수 지점은 엘프만
  { const T = ctx(); T.el('btn-start').click(); T.G("$('choices').innerHTML = ''");
    const s = T.S(); s.race = T.G("gachaData.races.find(r => r.id === 'elf')"); setAge(s, 100); s.phase = 40; s.physicalAge = 40;
    const elf = T.G('reflectionDue()'); s.race = T.G("gachaData.races.find(r => r.id === 'human')");
    const human = T.G('reflectionDue()'); setAge(s, 30); s.phase = 12; s.physicalAge = 12; const cal = T.G('reflectionDue()');
    check('N4B-T5g 엘프 달력 100(체감 40) → r100 · 인간 달력 100 → 없음 · 달력 30(체감 12) → r30', elf && elf.id === 'r100' && human === null && cal && cal.id === 'r30', { elf: elf && elf.id, human, cal: cal && cal.id }); }
  // h) 하네스 생애(startLife 직접): 지점 나이여도 판정 null
  { const T = ctx(); T.G('startLife()'); setAge(T.S(), 5); check('N4B-T5h 하네스 생애 → reflectionDue null', T.G('reflectionDue()') === null); }
});

test('N4B-T6 [정적] 독립성: reflections 를 읽는 곳 고정 · 성장 · 판정 · lifeDigest 무관', () => {
  const lines = SRC.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /reflections/.test(l));
  const code = SRC.split('\n').map(l => l.replace(/\/\/.*$/, ''));
  const owners = lines.filter(([n]) => /reflections/.test(code[n - 1])).map(([n]) => { let k = n - 1; const ls = SRC.split('\n'); while (k >= 0 && !/^function |^RBX_VALUE_FIELDS|^const |^let /.test(ls[k])) k--; return (ls[k] || '').split(/[ (]/).slice(0, 2).join(' '); });
  const allowed = ['RBX_VALUE_FIELDS.push', 'function startLife', 'function reflectionDue', 'function addReflection', 'function showReflection', 'function endLife'];
  check('N4B-T6a script.js 의 reflections 참조(주석 제외)는 허용 위치에만', owners.length > 0 && owners.every(o => allowed.some(a => o.startsWith(a))), owners);
  const core = ['aging', 'growth', 'relations', 'items', 'recruit', 'lineage'].filter(f => /reflection/i.test(fs.readFileSync(path.join(__dirname, '..', 'core', f + '.js'), 'utf8')));
  check('N4B-T6b core/*.js 참조 0', core.length === 0, core);
  const tr = fs.readFileSync(path.join(__dirname, '..', 'test_runner.js'), 'utf8');
  check('N4B-T6c lifeDigest 입력식에 reflections 없음', /lifeDigest = fnv\(lifeDigest, JSON\.stringify\(\[S\.age/.test(tr) && !/reflection/.test(tr));
  const T = ctx(); const fns = ['tryLevelUp', 'getChoiceProbability', 'match', 'choiceMatch', 'convertExp', 'recompute', 'checkFalnaBody', 'rollFamiliaBody', 'apply'];
  check('N4B-T6d 성장 · 판정 함수 9개 참조 0', fns.filter(f => /reflection/.test(T.G(`${f}.toString()`))).length === 0);
  check('N4B-T6e 카드 함수에 Math.random 0', !/Math\.random/.test(T.G('showReflection.toString()') + T.G('closeReflection.toString()') + T.G('reflectionDue.toString()') + T.G('addReflection.toString()')));
});

test('N4B-T7 [합성 시작 · 실제 진행] 장수 지점 도달 가능성(엘프만 · 인간은 0)', () => {
  let elfAges = [], humanLong = 0, elfCards = { r100: 0, r150: 0, r200: 0 };
  for (let seed = 1; seed <= 40; seed++) {
    for (const race of ['elf', 'human']) {
      const T = ctx({ seed }); T.G(`gachaData.races = [gachaData.races.find(r => r.id === '${race}')]`);   // [합성 시작] 종족 고정
      runLife(T, { ui: true });
      if (race === 'elf') { elfAges.push(T.S().age); T.S().reflections.forEach(r => { if (r.point in elfCards) elfCards[r.point]++; }); }
      else humanLong += T.S().reflections.filter(r => ['r100', 'r150', 'r200'].includes(r.point)).length;
    }
  }
  const reach = a => elfAges.filter(x => x > a).length;
  console.log(`INFO  엘프 40생애 최종 나이 최대 ${Math.max(...elfAges)} · 100 넘김 ${reach(100)} · 150 넘김 ${reach(150)} · 200 넘김 ${reach(200)} · 카드 ${J(elfCards)}`);
  check('N4B-T7a 엘프 장수 지점 카드 = 그 나이를 넘긴 생애 수 이상(도달하면 표시)', elfCards.r100 >= reach(100) && elfCards.r150 >= reach(150) && elfCards.r200 >= reach(200), { elfCards, r: [reach(100), reach(150), reach(200)] });
  check('N4B-T7b 엘프 100세 도달 생애가 실제로 있음(도달 가능)', reach(100) > 0, elfAges);
  check('N4B-T7c 인간 장수 지점 카드 0', humanLong === 0);
});

test('N4B-T8 [정적 · 합성] 텍스트 삽입: textContent 만 · 결과 화면 innerText', () => {
  const T = ctx();
  check('N4B-T8a showReflection · reflectionSummary 에 innerHTML 0', !/innerHTML/.test(T.G('showReflection.toString()') + T.G('reflectionSummary.toString()')));
  T.G('startLife()'); const raw = '<b>굵게</b> & <img src=x onerror=alert(1)>';
  T.G(`addReflection(REFLECTION_POINTS[0], ${J(raw)}); addReflection(REFLECTION_POINTS[1], null); S.cause = 'test'; endLife()`);
  const res = T.el('result-content').innerText;
  check('N4B-T8b 결과 화면 "남긴 말" 절 · 입력 글자 그대로 · 마음에 담기 표기', /\n남긴 말\n- \d+세: <b>굵게<\/b> & <img src=x onerror=alert\(1\)>\n- \d+세: \(마음에 담아 두었다\)/.test(res), res.slice(-160));
  const T2 = ctx(); T2.G("startLife(); S.cause = 'test'; endLife()");
  check('N4B-T8c 기록이 없으면 "남긴 말" 절 없음', !/남긴 말/.test(T2.el('result-content').innerText));
});

test('N4B-T9 [합성] 끄기 설정 · 저장소 실패', () => {
  const T = ctx(); T.G("globalThis.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } }");
  check('N4B-T9a 읽기 예외 → 켜짐', T.G('reflectionOff()') === false);
  let threw = false; try { T.G('setReflectionOff(true)'); } catch (_) { threw = true; }
  check('N4B-T9b 쓰기 예외 → 던지지 않음 · 이 페이지에서는 꺼짐', !threw && T.G('reflectionOff()') === true);
  T.el('btn-start').click(); setAge(T.S(), 5);
  check('N4B-T9c 꺼짐이면 지점 나이여도 카드 없음', T.G('reflectionDue()') === null);
  const T2 = ctx(); T2.G("globalThis.__store = new Map(); globalThis.localStorage = { getItem: k => __store.has(k) ? __store.get(k) : null, setItem: (k, v) => __store.set(k, String(v)), removeItem: k => __store.delete(k) }");
  T2.el('btn-start').click(); let g = 0; while (!cardButtons(T2).length && g++ < 2000) step(T2, () => {});
  cardButtons(T2).find(b => b.dataset.reflection === 'off').onclick();
  check('N4B-T9d "다음부터 띄우지 않기" → 저장 값 1 · 그 카드는 기록(마음에 담기)', T2.G("__store.get('danmachi-life.reflection.off')") === '1' && T2.S().reflections.length === 1 && T2.S().reflections[0].text === null);
  T2.G('reflectionOffMemory = null');
  check('N4B-T9e 새로 읽어도 꺼짐 · 다시 켜면 저장 값 삭제', T2.G('reflectionOff()') === true && (T2.G('setReflectionOff(false)'), T2.G("__store.has('danmachi-life.reflection.off')")) === false);
  const T3 = ctx(); T3.G('delete globalThis.localStorage');
  check('N4B-T9f localStorage 없음 → 켜짐 · 쓰기 무해', T3.G('reflectionOff()') === false && (T3.G('setReflectionOff(true)'), T3.G('reflectionOff()')) === true);
});

R.finish('n4b_test');
