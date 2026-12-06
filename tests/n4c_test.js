// F1D4A N4-4c 기질 · 재능의 징후 시험(D-N4 r1 §3 N4C-1~5, 사용자 결정 2026-11-30 DECISION_LOG v32).
// 표기: [합성] 상태를 시험이 직접 만든다(실제 생애 결과 아님). 표시·선택은 실제 EVENTS·showEvent·choose·nextYear 를 쓴다. [정적] 소스·데이터 검사.
// 계약(N4C-3 가, QA 조건 명확화): 기질·재능의 징후는 후속 능력치·성장·판정에 영향을 주지 않는다. 난수 흐름 불변을 주장하지는 않는다(기질 선택은 사건 선택 난수를 쓴다).
// 사용: node tests/n4c_test.js — 실패 1건 이상이면 종료 코드 1.
const { makeCtx, makeReporter, setAge, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const IDS = ['curious', 'active', 'gentle', 'tenacious'];
function child(T, age = 2) { T.G('startLife()'); const s = T.S(); setAge(s, age); s.pendingFollowup = null; s.currentEventId = null; T.G("$('choices').innerHTML = ''"); return s; }

test('N4C-T1 [정적] temperament 사건 데이터', () => {
  const T = makeCtx(); const e = T.G("EVENTS.find(x => x.id === 'temperament')");
  check('N4C-T1a once · 육체 나이 2~4 · 선택지 4개', e && e.once === true && J(e.cond) === '{"age":[2,4]}' && e.choices.length === 4);
  check('N4C-T1b 선택지 효과는 temperament 키 하나씩(4종 1:1)', J(e.choices.map(c => c.fx)) === J(IDS.map(id => ({ temperament: id }))) && e.choices.every(c => !c.cond && !c.chance));
  check('N4C-T1c EVENT_AREA surface', J(T.G('EVENT_AREA').temperament) === '["surface"]');
  check('N4C-T1d 기질 표 4종(게임 고유)', J(Object.keys(T.G('TEMPERAMENTS'))) === J(IDS));
});

test('N4C-T2 [합성] 선택 → 기질 기록, 그 밖의 상태 불변(능력치·성장·판정 무관)', () => {
  IDS.forEach((id, i) => {
    const T = makeCtx(); const s = child(T, 2);
    T.G("showEvent(EVENTS.find(e => e.id === 'temperament'))");
    const KEEP = ['temperament', 'logHistory', 'currentEventId', 'eventCounts', 'done', 'recentEvents', 'lastEventPhase', 'choicePicks'];   // 2026-12-06 W-1 r5 의도적 시험 변경: 고른 선택지 기록(choicePicks)은 사건 기록류로 제외
    const b = snap(s, KEEP);
    T.G(`choose(EVENTS.find(e => e.id === 'temperament').choices[${i}])`);
    check(`N4C-T2 [${i}] → temperament = ${id} · at 2`, s.temperament && s.temperament.id === id && s.temperament.at === 2, s.temperament);
    check(`N4C-T2 [${i}] 그 밖의 S 필드 불변(능력치·power·hp·feat·level·bond·valis·flags 포함)`, snap(s, KEEP) === b);
    // say() 는 'trait' 종류를 기록 종류 note 로 남긴다(growth 아님 → 0~2세 성장 기록 검사와 겹치지 않음)
    check(`N4C-T2 [${i}] 기록 한 줄(note, growth 아님)`, s.logHistory.filter(x => x.type === 'note' && /아이라고 불렀다/.test(x.text)).length === 1 && s.logHistory.filter(x => x.type === 'growth' && /아이라고 불렀다/.test(x.text)).length === 0);
  });
});

test('N4C-T3 [합성] 두 번째 결정 · 알 수 없는 id → 거부, 상태 불변', () => {
  const T = makeCtx(); const s = child(T, 3); T.G("applyTemperament('gentle')");
  const b = J(s.temperament); const r = T.G("applyTemperament('active')");
  check('N4C-T3a 이미 정해진 뒤 다시 → false · 기질 그대로', r === false && J(s.temperament) === b);
  const T2 = makeCtx(); const s2 = child(T2, 3); const r2 = T2.G("applyTemperament('brave')");
  check('N4C-T3b 알 수 없는 id → false · 기질 없음', r2 === false && s2.temperament === null);
  check('N4C-T3c 진단 기록 temperament_invalid', T.G("followupDiagLog.some(d => d.event === 'temperament_invalid')") === true);
});

test('N4C-T4 [합성] 육체 나이 조건: 1·5세 거짓, 2·3·4세 참(달력 나이와 무관)', () => {
  for (const [ph, ag, want] of [[1, 1, false], [2, 2, true], [3, 3, true], [4, 4, true], [5, 5, false], [2, 9, true], [5, 3, false]]) {
    const T = makeCtx(); const s = child(T, ph); s.age = ag; s.chronologicalAge = ag;
    const v = T.G("(() => { const e = EVENTS.find(x => x.id === 'temperament'); const cs = eventCondSnapshot(e.cond); return cs.ok && match(cs.snap, e); })()");
    check(`N4C-T4 육체 ${ph} · 달력 ${ag} → ${want}`, v === want, v);
  }
});

test('N4C-T5 [합성] 재능의 징후: 재능 8종 모두 나이 3~11 한 번, 문구 변형(6세 전/후), 주 난수 0', () => {
  const T0 = makeCtx(); const talents = T0.G('gachaData.talents').map(t => t.id);
  check('N4C-T5a 재능 8종 모두 문구 2종', talents.length === 8 && talents.every(id => J(T0.G(`TALENT_SIGNS[${J(id)}]`)).startsWith('[') && T0.G(`TALENT_SIGNS[${J(id)}].length`) === 2), talents);
  for (const id of talents) for (const seed of [1, 7]) {
    const T = makeCtx({ seed }); const s = child(T, 0); s.talent = T.G(`gachaData.talents.find(t => t.id === ${J(id)})`);
    const age = T.G('talentSignAge()'); const c0 = T.calls(); let lines = 0, at = null;
    for (let a = 3; a <= 11; a++) { s.age = a; if (T.G(`recordTalentSign(${a})`)) { lines++; at = a; } }
    const want = T.G(`TALENT_SIGNS[${J(id)}][${age < 6 ? 0 : 1}]`);
    check(`N4C-T5 ${id} seed${seed} 나이 ${age}(3~11) 한 번 · 문구 변형 · 주 난수 0`, age >= 3 && age <= 11 && lines === 1 && at === age && T.calls() === c0 && s.logHistory.some(x => x.type === 'note' && x.text.includes('재능의 징후') && x.text.includes(want)), { age, lines, at });
  }
});

test('N4C-T6 [합성] 표시: 상태 줄 · 결과 요약에 기질', () => {
  const T = makeCtx(); const s = child(T, 3); T.G("applyTemperament('tenacious')"); T.G('renderStats()');
  check('N4C-T6a 상태 줄에 "기질: 끈기 있는"', /기질: 끈기 있는/.test(T.G("$('familia').textContent")), T.G("$('familia').textContent"));
  const T2 = makeCtx(); child(T2, 3); T2.G('renderStats()');
  check('N4C-T6b 기질 없으면 상태 줄에 기질 없음', !/기질:/.test(T2.G("$('familia').textContent")));
});

test('N4C-T7 [정적] 기질 · 재능의 징후는 성장 · 판정 · 레벨업 코드에서 읽지 않는다', () => {
  const T = makeCtx();
  const fns = ['tryLevelUp', 'getChoiceProbability', 'match', 'choiceMatch', 'convertExp', 'recompute', 'checkFalnaBody', 'rollFamiliaBody', 'applyRecruit'];
  const hits = fns.filter(f => /temperament|talentSign|TALENT_SIGNS|TEMPERAMENTS/.test(T.G(`${f}.toString()`)));
  check('N4C-T7a 성장·판정 함수 ' + fns.length + '개에서 참조 0', hits.length === 0, hits);
  const growthSrc = require('fs').readFileSync(require('path').join(__dirname, '..', 'core', 'growth.js'), 'utf8');
  check('N4C-T7b core/growth.js 참조 0', !/temperament|talentSign/.test(growthSrc));
  check('N4C-T7c 롤백 대상 등록 · 새 생애 초기화', T.G("RBX_VALUE_FIELDS.includes('temperament')") === true && /S\.temperament = null/.test(T.G('startLife.toString()')));
});


// ── QA r1 수정 2: 자연 생애 경로(startLife → 실제 nextYear 반복). 버튼은 시뮬레이터와 같은 공용 드라이버(tests/lib/driver_core.js)로 고른다 ──
function driverFrom() {
  const vm = require('vm'), fs = require('fs'), path = require('path');
  const ctx = { Math }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'lib', 'driver_core.js'), 'utf8') + '\n;globalThis.__dc = driverChoose;', ctx);
  return ctx.__dc;
}
test('N4C-T8 [실제 진행] 자연 생애: 재능의 징후는 지정 나이에 정확히 1회 · talentSignAt 일치 · 3~11세 밖 0 · 재시작 초기화', () => {
  const dc = driverFrom(); let lives = 0, signed = 0, bad = [];
  for (let seed = 1; seed <= 40; seed++) {
    const T = makeCtx({ seed }); T.G('startLife()'); const s = () => T.S();
    let guard = 0;
    while (!s().cause && s().age <= 12 && guard++ < 400) {
      const usable = T.buttons().filter(b => typeof b.onclick === 'function');
      if (!usable.length) break;
      const pick = dc(usable, s().pendingFollowup); if (!pick || !pick.button) break; pick.button.onclick();
    }
    lives++;
    const lines = s().logHistory.filter(x => x.type === 'note' && /재능의 징후/.test(x.text));
    const want = T.G('talentSignAge()');
    if (s().age >= want) {
      signed++;
      if (lines.length !== 1) bad.push({ seed, n: lines.length });
      else if (lines[0].age !== want || s().talentSignAt !== want) bad.push({ seed, lineAge: lines[0].age, at: s().talentSignAt, want });
    } else if (lines.length !== 0) bad.push({ seed, early: lines.length });
    if (lines.some(x => x.age < 3 || x.age > 11)) bad.push({ seed, outside: lines.map(x => x.age) });
    T.G('startLife()');
    if (!(s().talentSignAt === null && s().temperament === null)) bad.push({ seed, reset: [s().talentSignAt, s().temperament] });
  }
  check(`N4C-T8 실제 진행 ${lives}생애(지정 나이까지 산 ${signed}생애) 위반 0`, bad.length === 0 && signed > 0, bad.slice(0, 5));
});
test('N4C-T9 [합성] 같은 나이 재호출: 두 번째는 기록하지 않음(talentSignAt 확인)', () => {
  const T = makeCtx(); const s = child(T, 0); const age = T.G('talentSignAge()'); s.age = age;
  const r1 = T.G(`recordTalentSign(${age})`), r2 = T.G(`recordTalentSign(${age})`);
  const n = s.logHistory.filter(x => /재능의 징후/.test(x.text)).length;
  check('N4C-T9 첫 호출 true · 두 번째 false · 기록 1줄', r1 === true && r2 === false && n === 1, { r1, r2, n });
});

R.finish('n4c_test');
