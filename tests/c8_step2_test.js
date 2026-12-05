// C8 2단계 시험 — 시설 사건 연결(설계 C8_FACILITY_DESIGN_r1 §5-2 · §5-3, 관문 C8_GATES.familiaSites).
// 대상: buy_dual_potion → 미아흐 · buy_pyonkichi → 헤파이스토스 · craft_drop_weapon → 헤파이스토스 에 atFamiliaSiteOf 를 붙이는 관문.
// 표기: [정적] 데이터 · 함수 검사. [합성] prep() 로 위치를 시험이 정한다. 관문은 격리 사본 소스의 C8_GATES 한 줄만 치환해서 켠다(디스크 기본값은 꺼짐).
// 실제 생애 결과(꺼짐 = 기준선 36813b5 와 같음, 켬 = 측정 사본)는 p1_verify · 48k 에서 따로 본다.
// 사용: node tests/c8_step2_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const { prep } = require('./lib_f1_fixture');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);

const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const SRC = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const HITS = SRC.match(/const C8_GATES = \{[^}]*\};/g) || [];
if (HITS.length !== 1) throw new Error('C8_GATES 줄 1회 일치 아님: ' + HITS.length);
const LINE = HITS[0];
const gatePatch = on => (LINE === `const C8_GATES = { familiaSites: ${on} };` ? [] : [['script.js', LINE, `const C8_GATES = { familiaSites: ${on} };`]]);
const ON = { patch: gatePatch(true) }, OFF = { patch: gatePatch(false) };
const TARGETS = [['buy_dual_potion', 'miach'], ['buy_pyonkichi', 'hephaestus'], ['craft_drop_weapon', 'hephaestus']];
const stripKey = 'JSON.stringify(EVENTS.map(e => { const c = Object.assign({}, e.cond); delete c.atFamiliaSiteOf; return Object.assign({}, e, { cond: c }); }))';

// 2026-12-05 활성화(사용자 결정 카드 "ChatGPT 통과 뒤 켜기(G-04 함께)", ChatGPT 1차 통과) 의도적 시험 변경: 디스크 기본값은 켬. 꺼진 상태 대조는 OFF 사본(gatePatch(false))으로 한다.
test('C8T-1 [정적] 관문 기본값 켬(활성화 2026-12-05) · 꺼진 사본은 활성화 전과 같음', () => {
  const T = makeCtx(), Ton = makeCtx({ patch: gatePatch(true) }), Toff = makeCtx(OFF);
  check('C8T-1a 디스크의 C8_GATES = { familiaSites: true } · 반영됨(c8Applied true)', J(T.G('C8_GATES')) === J({ familiaSites: true }) && T.G('c8Applied') === true);
  check('C8T-1b 꺼진 사본: applyC8Gates 호출 안 됨(c8Applied false) · EVENTS 에 atFamiliaSiteOf 없음', Toff.G('c8Applied') === false && !Toff.G('JSON.stringify(EVENTS)').includes('atFamiliaSiteOf'));
  const T0 = makeCtx({ patch: gatePatch(false).concat([['script.js', 'if (Object.values(C8_GATES).some(Boolean)) applyC8Gates();', '']]) });
  check('C8T-1c 꺼진 사본 = 반영 호출을 지운 사본 · 디스크 기본값 = 켠 사본(EVENTS · EVENT_AREA 직렬화)', Toff.G('JSON.stringify(EVENTS)') === T0.G('JSON.stringify(EVENTS)') && Toff.G('JSON.stringify(EVENT_AREA)') === T0.G('JSON.stringify(EVENT_AREA)') && T.G('JSON.stringify(EVENTS)') === Ton.G('JSON.stringify(EVENTS)'));
  check('C8T-1d 대상 표 = 듀얼 포션 · 깡총이 · 드롭 무기(동결)', J(T.G('C8_DATA.familiaSiteTargets')) === J(TARGETS) && T.G('Object.isFrozen(C8_DATA) && Object.isFrozen(C8_DATA.familiaSiteTargets) && C8_DATA.familiaSiteTargets.every(Object.isFrozen)'));
  const T1 = makeCtx(OFF), b1 = T1.G('JSON.stringify(EVENTS)');
  check('C8T-1f 관문 값이 false 인 채로 직접 호출해도 사건을 바꾸지 않음', T1.G('applyC8Gates({ familiaSites: false })') === true && b1 === T1.G('JSON.stringify(EVENTS)'));
  check('C8T-1e 대상 파밀리아는 모두 FAMILIA_SITES 에 있음 · 근거 없는 마검 · 방호포는 대상 아님', T.G('C8_DATA.familiaSiteTargets.every(([, f]) => Object.prototype.hasOwnProperty.call(FAMILIA_SITES, f))') && !T.G("C8_DATA.familiaSiteTargets.some(([id]) => id === 'magic_sword_crozzo' || id === 'buy_elemental_cloth')"));
});

test('C8T-2 [정적] 켠 사본: 대상 3개에만 키 · 나머지는 그대로 · 반영 1회', () => {
  const T = makeCtx(ON), T0 = makeCtx(OFF);
  check('C8T-2a 켠 사본 c8Applied true', T.G('c8Applied') === true);
  check('C8T-2b 대상 사건의 atFamiliaSiteOf = 지정 파밀리아', TARGETS.every(([id, f]) => T.G(`EVENTS.find(e => e.id === ${J(id)}).cond.atFamiliaSiteOf`) === f));
  check('C8T-2c 키를 가진 사건은 정확히 3개', T.G("EVENTS.filter(e => e.cond && 'atFamiliaSiteOf' in e.cond).map(e => e.id)").length === 3);
  check('C8T-2d 키를 지우면 꺼진 사본과 같음(다른 조건 · 선택지 · 순서 불변)', T.G(stripKey) === T0.G(stripKey));
  check('C8T-2e EVENT_AREA 불변', T.G('JSON.stringify(EVENT_AREA)') === T0.G('JSON.stringify(EVENT_AREA)'));
  check('C8T-2f 두 번째 호출은 반영하지 않음(false) · 직렬화 불변', (() => { const b = T.G('JSON.stringify(EVENTS)'); return T.G('applyC8Gates()') === false && b === T.G('JSON.stringify(EVENTS)'); })());
  check('C8T-2g P3N1 관문 반영과 독립(p3n1Applied true 유지)', T.G('p3n1Applied') === true);
});

test('C8T-3 [합성] 켠 사본: 현재 위치가 오라리오일 때만 대상 사건 조건 참', () => {
  const { T } = prep({ ctx: ON });
  const at = (loc, res) => T.G(`S.location = { regionId: ${J(loc)}, since: S.age }; S.residence = { regionId: ${J(res || loc)}, since: S.age }`);
  const condOk = id => T.G(`match({ atFamiliaSiteOf: EVENTS.find(e => e.id === ${J(id)}).cond.atFamiliaSiteOf })`);
  at('orario'); check('C8T-3a 오라리오 위치 → 3개 모두 시설 조건 참', TARGETS.every(([id]) => condOk(id) === true));
  at('rakia', 'orario'); check('C8T-3b 라키아 위치(거주 오라리오) → 3개 모두 거짓', TARGETS.every(([id]) => condOk(id) === false));
  at('orario', 'telskyura'); check('C8T-3c 오라리오 위치(거주 텔스큐라) → 참(현재 위치 기준)', TARGETS.every(([id]) => condOk(id) === true));
  // 사건 전체 조건: 듀얼 포션은 모험자 · 2000발리스 · 듀얼 포션 없음. 조건을 맞춘 뒤 위치만 바꾼다(합성).
  T.G("S.job = 'adventurer'; S.valis = 5000; S.items = (S.items || []).filter(i => (i.id || i) !== 'dual_potion')");
  const full = () => T.G("match(EVENTS.find(e => e.id === 'buy_dual_potion').cond)");
  at('orario'); const a = full(); at('melen'); const b = full();
  check('C8T-3d buy_dual_potion 전체 조건: 오라리오 참 · 멜렌 거짓', a === true && b === false, J([a, b]));
  const before = T.G('JSON.stringify(S)'); full();
  check('C8T-3e 판정은 S 를 바꾸지 않음', before === T.G('JSON.stringify(S)'));
});

test('C8T-4 [정적] 시설 없는 파밀리아를 대상에 넣으면 반영이 오류로 멈춤(fail-closed)', () => {
  let err = '';
  try { makeCtx({ patch: gatePatch(true).concat([['events.js', "Object.freeze(['craft_drop_weapon', 'hephaestus'])", "Object.freeze(['craft_drop_weapon', 'loki'])"]]) }); } catch (e) { err = String(e && e.message || e); }
  check('C8T-4a loki(시설 없음) → 오류', err.includes('C8: 시설 없는 파밀리아'), err.slice(0, 120));
  err = '';
  try { makeCtx({ patch: gatePatch(true).concat([['events.js', "Object.freeze(['craft_drop_weapon', 'hephaestus'])", "Object.freeze(['no_such_event', 'hephaestus'])"]]) }); } catch (e) { err = String(e && e.message || e); }
  check('C8T-4b 없는 사건 id → 오류', err.includes('C8: 사건 없음'), err.slice(0, 120));
});

R.finish('c8_step2_test');
