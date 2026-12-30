// F1D4A N3-a — 던전 도달 층 기록 시험(D-N3 r2 §3·§4·§7a·§8·§9, 사용자 결정 2026-11-29 권장안 9개 채택).
// 표기
//   [합성] 시험이 상태를 주입하거나 합성 사건·함수 대체를 쓴 경우
//   [정적] 소스·데이터 검사
//   [실제 데이터] 실제 EVENTS 데이터를 실제 chooseBody 로 처리하되 상태는 주입한 경우
// 이 파일의 결과는 모두 단위 시험이다. 실제 생애 결과(시드 2개 × 3,000생애·digest)는 p1_verify 05g·06g 와 N3-a 분석 도구(RF-14b·RF-18a)에서 따로 보고한다.
// 사용: node tests/n3a_test.js — 실패 1건 이상이면 종료 코드 1.
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const { makeCtx, makeReporter, setAge, snap, GAME_ROOT } = require('./lib_f1_ctx.js');
const { P3N1_OFF: P3N1_ONLY_OFF } = require('./lib_p3n1_approved.js');
const { C8_OFF } = require('./lib_c8_approved.js');   // C8 2단계 활성화(사용자 결정 2026-12-05) 의도적 시험 변경: 활성화 전 기준과 비교할 때 C8 관문도 끈 사본을 쓴다
const P3N1_OFF = P3N1_ONLY_OFF.concat(C8_OFF).concat(require('./lib_b2_gates.js').B2_OFF).concat(require('./lib_b2f_gates.js').B2F_OFF).concat(require('./lib_b2h_gates.js').B2H_OFF).concat(require('./lib_w3b4_gates.js').W3B4_OFF).concat(require('./lib_sc18_gates.js').SC18_OFF).concat(require('./lib_w15_gates.js').W15_OFF).concat(require('./lib_pt3_gates.js').PT3_ALL_OFF);   /* 2026-12-21 PT3 활성화(루카 카드 '넷 다 켜고 기준선 갱신') 의도적 시험 변경: 활성화 전 기준과의 대조는 PT3 관문 4개도 끈 사본 */   /* 2026-12-18 W15 활성화(루카 카드 "1·2단계 함께 켜고 기준선 갱신") 의도적 시험 변경: W15 관문(w15_irregular 사건 · high_excelia 문구)도 끈 사본으로 대조 */   /* 2026-12-14 #18 활성화(루카 카드 "켜고 기준선 갱신") 의도적 시험 변경: SC 관문도 끈 사본으로 대조 */   /* 2026-12-11 W3 · B4 · A2 활성화(루카 카드 "둘 다 켜고 기준선 한 번 갱신") 의도적 시험 변경: W3 · B4 · B2M 도 끈 사본으로 대조 */   // 2026-12-10 B2H 활성화(루카 승인 2026-12-10 "승인합니다", ChatGPT B2H QA2 1차 통과 뒤) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조에 B2H 도 끈 사본
//   // 2026-12-08 B2 4개 활성화(루카 결정 카드) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조에 B2 도 끈 사본 ·   // P3/N1 묶음 2 · 3 · 4 활성화(사용자 승인 2026-12-04, ChatGPT 1차 QA1b 확인 뒤) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조는 관문을 끈 사본으로 한다   // 2026-12-09 B2F 가족 3개 활성화(루카 사전 승인) 의도적 시험 변경: 활성화 전 기준과의 비교 사본에서 가족 관문도 끔(B2F_OFF)
const R = makeReporter(); const { check, test } = R;

const DUN17 = ['dive1', 'routine', 'minotaur', 'expedition', 'xenos', 'purple_moth', 'high_excelia', 'guild_advisor', 'encounter_goliath', 'find_grimoire',
  'daedalus_orb', 'floor_boss_upper', 'mid_floor_expedition', 'deep_floor_survey', 'floor_lord_hunt', 'legend_clash', 'supporter_route'];
// N3-5 V-가(사용자 결정): 지문에 층 숫자가 명시된 결과 6개 — 경로 → 값
const V_GA = { 'dive1[0].fx': 1, 'guild_advisor[1].chance.ok.fx': 13, 'guild_advisor[1].chance.fail.fx': 13,
  'encounter_goliath[0].chance.ok.fx': 18, 'encounter_goliath[0].chance.fail.fx': 17, 'encounter_goliath[1].fx': 17 };
const withRandom = (T, v, fn) => { T.G(`var __mr = Math.random; Math.random = () => ${v}`); try { return fn(); } finally { T.G('Math.random = __mr'); } };
const nextYearShown = T => T.buttons().some(b => b.textContent === '다음 해로');
// [합성] 모험자 생애 주입(나이 20, hp 지정). 합성 사건 __n3 을 현재 사건으로 둔다.
function adventurer(T, { hp = 100, age = 20 } = {}) {
  T.G('startLife()'); const s = T.S(); setAge(s, age); s.hp = hp; s.job = 'adventurer'; s.pendingFollowup = null;
  T.G(`if (!EVENTS.some(e => e.id === '__n3')) EVENTS.push({ id: '__n3', w: 0, cond: { age: [999, 999] }, text: '합성', choices: [] })`);
  T.G(`S.currentEventId = '__n3'; $('choices').innerHTML = ''`);
  return s;
}
const choose = (T, fxSrc) => T.G(`chooseBody({ label: '합성', text: '합성 결과', fx: ${fxSrc} })`);
const diagLen = T => T.G('floorDiagLog.length');

// ═════════ 정적 검사기(설계 §8 S1~S7) ═════════
// roots: { EVENTS, EVENT_AREA, MODS, gachaData, FAMILIA_BIAS, FOLLOWUP_KINDS }, sources: { 파일: 텍스트 }
function staticCheck(roots, sources) {
  const v = [];
  const ALLOWED = /^EVENTS\[(\d+)\]\.choices\[(\d+)\]\.(fx|chance\.ok\.fx|chance\.fail\.fx)\.reachFloor$/;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const found = [];
  const walk = (val, p, seen) => {
    if (!val || (typeof val !== 'object' && typeof val !== 'function')) return;
    if (seen.has(val)) return; seen.add(val);
    for (const k of Reflect.ownKeys(val)) {
      if (typeof k !== 'string') continue;
      const d = Object.getOwnPropertyDescriptor(val, k); const kp = Array.isArray(val) && /^\d+$/.test(k) ? `${p}[${k}]` : `${p}.${k}`;
      if (k === 'reachFloor') found.push(kp);
      if (d && 'value' in d) walk(d.value, kp, seen);   // 접근자는 호출하지 않는다
    }
  };
  for (const [name, val] of Object.entries(roots)) walk(val, name, new Set());
  for (const p of found) {
    const m = ALLOWED.exec(p);
    if (!m) { v.push((p.startsWith('EVENTS') ? 'S5 ' : 'S5b ') + p); continue; }
    const e = roots.EVENTS[+m[1]], ch = e.choices[+m[2]];
    const br = m[3] === 'fx' ? ch : m[3] === 'chance.ok.fx' ? ch.chance.ok : ch.chance.fail;
    if (m[3] === 'fx' && ch.chance) v.push('S3 ' + p);
    if (br.fx && own(br.fx, 'die')) v.push('S1 ' + p);
    if (own(br, 'die')) v.push('S2 ' + p);
    const area = roots.EVENT_AREA[e.id];
    if (!(Array.isArray(area) && area.includes('dungeon'))) v.push('S6 ' + p);
  }
  // S7: 소스 문자열. reachFloor 는 N3-a 기록 구역(머리 주석 ~ recordReachFloor 끝)에만, deepestFloor 대입은 startLife·recordReachFloor 에만
  for (const [file, text] of Object.entries(sources)) {
    let zoneA = -1, zoneB = -1;
    if (file === 'script.js') {
      zoneA = text.indexOf('// ── F1D4A N3-a: 던전 도달 층 기록');
      const f = text.indexOf('function recordReachFloor(', zoneA); zoneB = f < 0 ? -1 : text.indexOf('\n}\n', f) + 3;
    }
    const inZone = i => zoneA >= 0 && i >= zoneA && i < zoneB;
    // PT3-B 의도적 시험 변경(2026-12-20): 파일 끝 PT3-B 블록(관문 PT3_GATES.floors, 기본 꺼짐)은 켤 때만 깊은 층 사건 성공 결과에 reachFloor 를 넣는다 → 문자열 허용. 대입(deepestFloor =)은 여전히 금지.
    const pt3A = file === 'script.js' ? text.indexOf('// PT3-B(2026-12-20') : -1, inPt3 = i => pt3A >= 0 && i >= pt3A;
    for (const m of text.matchAll(/reachFloor/g)) if (!inZone(m.index) && !inPt3(m.index)) v.push(`S7 ${file}@${text.slice(0, m.index).split('\n').length}`);
    for (const m of text.matchAll(/deepestFloor\s*=(?!=)/g)) {
      const line = text.slice(0, m.index).split('\n').length, ltxt = text.split('\n')[line - 1];
      const okInit = file === 'script.js' && /^\s*S\.deepestFloor = 0;\s+\/\/ F1D4A N3-a/.test(ltxt);
      if (!okInit && !inZone(m.index)) v.push(`S7-assign ${file}@${line}`);
    }
  }
  return v;
}
const SRC_FILES = ['script.js', 'core/aging.js', 'core/growth.js', 'core/relations.js', 'core/items.js', 'core/recruit.js', 'core/lineage.js'];
const readSources = () => Object.fromEntries(SRC_FILES.map(f => [f, fs.readFileSync(path.join(GAME_ROOT, f), 'utf8')]));
const rootsOf = T => ({ EVENTS: T.G('EVENTS'), EVENT_AREA: T.G('EVENT_AREA'), MODS: T.G('MODS'), gachaData: T.G('gachaData'), FAMILIA_BIAS: T.G('FAMILIA_BIAS'), FOLLOWUP_KINDS: T.G('FOLLOWUP_KINDS') });

test('RF-12 [정적] 실제 데이터·소스: S1~S7 위반 0, reachFloor 는 승인된 6개 경로뿐(N3-5 V-가)', () => {
  const T = makeCtx(); const v = staticCheck(rootsOf(T), readSources());
  check('RF-12a 위반 0', v.length === 0, v);
  const EV = T.G('EVENTS'), got = {};
  EV.forEach(e => e.choices.forEach((ch, j) => {
    const br = ch.chance ? [['chance.ok.fx', ch.chance.ok], ['chance.fail.fx', ch.chance.fail]] : [['fx', ch]];
    br.forEach(([k, b]) => { if (b && b.fx && Object.prototype.hasOwnProperty.call(b.fx, 'reachFloor')) got[`${e.id}[${j}].${k}`] = b.fx.reachFloor; });
  }));
  // 2026-12-21 PT3 활성화 의도적 시험 변경: 디스크에는 PT3-B floors(깊은 층 사건 성공 결과 25 · 30 · 37 · 37층, 게임 고유 규칙)가 더해진다. V-가 6개는 그대로.
  const V_ACT = Object.assign({}, V_GA, { 'deep_floor_survey[0].chance.ok.fx': 25, 'floor_lord_hunt[0].chance.ok.fx': 30, 'expedition[0].chance.ok.fx': 37, 'legend_clash[0].chance.ok.fx': 37 });
  check('RF-12b 기록 데이터 = V-가 6개 + PT3-B 4개 경로·값(1·13·13·18·17·17 · 25·30·37·37)', JSON.stringify(Object.keys(got).sort()) === JSON.stringify(Object.keys(V_ACT).sort()) && Object.keys(V_ACT).every(k => got[k] === V_ACT[k]), got);
  check('RF-12c 10개 모두 일반 모험자 dungeon 사건(supporter_route 0)', Object.keys(got).every(k => DUN17.includes(k.split('[')[0]) && !k.startsWith('supporter_route')));
});

test('RF-5·RF-12 [정적] 변이: 검사기가 S1~S7 각각을 검출하고 S4(다른 갈래 die)는 허용', () => {
  const T = makeCtx();
  const mut = (label, edit, expectPrefix) => {
    const roots = rootsOf(T); const clone = JSON.parse(JSON.stringify({ EVENTS: roots.EVENTS, EVENT_AREA: roots.EVENT_AREA }));
    const r2 = { ...roots, ...clone }; const src = readSources(); edit(r2, src);
    const v = staticCheck(r2, src);
    if (expectPrefix === null) check(label + ' → 위반 0(허용)', v.length === 0, v);
    else check(label + ' → ' + expectPrefix + ' 검출', v.some(x => x.startsWith(expectPrefix + ' ') || x.startsWith(expectPrefix + '-')), v);
  };
  const ev = (r, id) => r.EVENTS.find(e => e.id === id);
  mut('S1 같은 갈래 fail.fx.die + reachFloor(expedition[0])', r => { ev(r, 'expedition').choices[0].chance.fail.fx.reachFloor = 37; }, 'S1');
  mut('S1 chance 없는 선택지 fx.die + reachFloor', r => { Object.assign(ev(r, 'dive1').choices[0].fx, { die: true }); }, 'S1');
  mut('S2 갈래 객체의 fx 밖 die + reachFloor', r => { ev(r, 'guild_advisor').choices[1].chance.ok.die = true; }, 'S2');
  mut('S3 chance 선택지의 상위 fx.reachFloor', r => { ev(r, 'routine').choices[1].fx = { reachFloor: 2 }; }, 'S3');
  mut('S4 ok.fx.reachFloor + fail.fx.die(다른 갈래)', r => { ev(r, 'expedition').choices[0].chance.ok.fx.reachFloor = 37; }, null);
  mut('S5 EVENTS 안 허용 밖 위치(cond)', r => { ev(r, 'dive1').cond.reachFloor = 1; }, 'S5');
  mut('S5 fx 안의 중첩 객체', r => { ev(r, 'dive1').choices[0].fx.recruit = { reachFloor: 1 }; }, 'S5');
  mut('S5b MODS 하위', r => { r.MODS = JSON.parse(JSON.stringify(r.MODS)); const k = Object.keys(r.MODS)[0]; r.MODS[k].__x = { fx: { reachFloor: 3 } }; }, 'S5b');
  mut('S5b gachaData 하위', r => { r.gachaData = JSON.parse(JSON.stringify(r.gachaData)); r.gachaData.items[0].fx = { reachFloor: 3 }; }, 'S5b');
  mut('S5b FOLLOWUP_KINDS(후속 효과, N3-7)', r => { r.FOLLOWUP_KINDS = { x: { fx: { reachFloor: 3 } } }; }, 'S5b');
  mut('S6 비 dungeon 사건(free_supporter_route, surface)', r => { ev(r, 'free_supporter_route').choices[0].fx.reachFloor = 1; }, 'S6');
  mut('S7 소스: 기록 구역 밖 문자열 reachFloor', (r, s) => { s['script.js'] = s['script.js'].replace('function renderNextYearButton() {', 'function renderNextYearButton() { const __x = { reachFloor: 1 };'); }, 'S7');
  mut('S7 소스: 기록 구역 밖 deepestFloor 대입', (r, s) => { s['core/items.js'] += '\nS.deepestFloor = 5;\n'; }, 'S7-assign');
});

// ═════════ chooseBody 기록 경로(설계 §3) ═════════
test('RF-1 [합성] 생존 결과 reachFloor 5 → deepestFloor 5, 생애 계속', () => {
  const T = makeCtx(); const s = adventurer(T); choose(T, '{ reachFloor: 5 }');
  check('RF-1', s.deepestFloor === 5 && s.cause === '' && nextYearShown(T), { d: s.deepestFloor, cause: s.cause });
});
test('RF-2·RF-10·RF-15b [합성] 같은 시드 두 문맥: reachFloor 유무 외 같은 결과 → S 차이는 deepestFloor 뿐, 난수 호출 수 같음, 진단 0', () => {
  const A = makeCtx(), B = makeCtx(); const sa = adventurer(A), sb = adventurer(B);
  const fx = "{ valis: 100, hp: -10, power: 3, bond: 1 }";
  const ca = A.calls(), cb = B.calls();
  choose(A, fx); choose(B, "Object.assign(" + fx + ", { reachFloor: 13 })");
  check('RF-2 reachFloor 없음 → 0·진단 0', sa.deepestFloor === 0 && diagLen(A) === 0);
  check('RF-15b 기록 문맥과 비기록 문맥의 S 차이 = deepestFloor 만(가족·연애·파밀리아·직업·팔나·거주·위치 포함 전체 비교)', snap(sa, ['deepestFloor']) === snap(sb, ['deepestFloor']) && sb.deepestFloor === 13);
  check('RF-10 [합성] 사건 1건 처리의 Math.random 호출 수 같음', A.calls() - ca === B.calls() - cb, [A.calls() - ca, B.calls() - cb]);
  check('RF-15b 기록 전후 다섯 상태 값 확인', JSON.stringify([sb.relations, sb.partnerId, sb.familia, sb.familiaHistory, sb.job, sb.jobSince, sb.falnaState, sb.flags]) === JSON.stringify([sa.relations, sa.partnerId, sa.familia, sa.familiaHistory, sa.job, sa.jobSince, sa.falnaState, sa.flags]));
});
test('RF-3 [합성] 단조 증가: 18 뒤 13 → 18 유지', () => {
  const T = makeCtx(); const s = adventurer(T); choose(T, '{ reachFloor: 18 }'); T.G(`S.currentEventId = '__n3'; $('choices').innerHTML = ''`); choose(T, '{ reachFloor: 13 }');
  check('RF-3', s.deepestFloor === 18);
});
test('RF-4 [합성] 비정상 값(C3·C8): 쓰기 0 · S 밖 진단 1 · 예외 0 · 다음 해로', () => {
  for (const [label, src] of [['0', '0'], ['-1', '-1'], ['1.5', '1.5'], ['NaN', 'NaN'], ["'5'", "'5'"], ['2^53', '2 ** 53'], ['null', 'null']]) {
    const T = makeCtx(); const s = adventurer(T); choose(T, `{ reachFloor: ${src} }`);
    check('RF-4 reachFloor=' + label, s.deepestFloor === 0 && diagLen(T) === 1 && T.G('floorDiagLog[0].reason') === 'reach_value' && nextYearShown(T), T.G('floorDiagLog'));
  }
  { const T = makeCtx(); const s = adventurer(T); T.G('var __g = 0');
    T.G("chooseBody({ label: '합성', text: '합성', fx: Object.defineProperty({}, 'reachFloor', { get() { __g++; return 5; }, enumerable: true }) })");
    check('RF-4 접근자 reachFloor → getter 호출 0 · 진단 reach_accessor', s.deepestFloor === 0 && T.G('__g') === 0 && T.G('floorDiagLog[0].reason') === 'reach_accessor' && nextYearShown(T)); }
  for (const [label, src] of [['-1', '-1'], ['1.5', '1.5'], ["'3'", "'3'"], ['null', 'null']]) {
    const T = makeCtx(); const s = adventurer(T); T.G(`S.deepestFloor = ${src}`); const before = JSON.stringify(s.deepestFloor); choose(T, '{ reachFloor: 5 }');
    check('RF-4 deepestFloor=' + label + ' → 불변·진단 deepest_value', JSON.stringify(s.deepestFloor) === before && T.G('floorDiagLog[0].reason') === 'deepest_value' && nextYearShown(T));
  }
});
test('RF-5 [합성] fx.die 결과(B1) → 생애 종료, 기록 0', () => {
  const T = makeCtx(); const s = adventurer(T); choose(T, '{ die: true, reachFloor: 5 }');
  check('RF-5', s.cause === '합성 결과' && s.deepestFloor === 0 && !nextYearShown(T), { cause: s.cause, d: s.deepestFloor });
});
test('RF-6 [합성] 부상으로 hp ≤ 0, 회복 소모품 없음(B6) → 기존 사망 판정 · 사인 문구 그대로 · 기록 0', () => {
  const T = makeCtx(); const s = adventurer(T, { hp: 10 }); choose(T, '{ hp: -50, reachFloor: 5 }');
  check('RF-6', s.cause === '합성 결과 끝내 상처를 이겨 내지 못했다.' && s.deepestFloor === 0, { cause: s.cause });
});
test('RF-6b [합성] 회복 소모품 사용 횟수 소진(B6) → 구조 없음 · 사망 · 기록 0', () => {
  const T = makeCtx(); const s = adventurer(T, { hp: 10 }); T.G("GameCore.Items.acquire(S, 'dual_potion'); S.itemUses.dual_potion = 0");
  choose(T, '{ hp: -50, reachFloor: 5 }');
  check('RF-6b', s.cause !== '' && s.deepestFloor === 0 && s.items.includes('dual_potion'), { cause: s.cause, items: s.items, uses: s.itemUses });
});
test('RF-7 [합성] apply 직후 hp ≤ 0 → 구조 포션으로 생존(B5) → 기록(N3-2 (가))', () => {
  const T = makeCtx(); const s = adventurer(T, { hp: 10 }); T.G("GameCore.Items.acquire(S, 'dual_potion')");
  choose(T, '{ hp: -50, reachFloor: 17 }');
  check('RF-7', s.cause === '' && s.hp > 0 && s.deepestFloor === 17 && nextYearShown(T), { hp: s.hp, cause: s.cause, uses: s.itemUses });
});
test('RF-7b [합성] 0 < hp ≤ 25 에서 자동 사용(B3) → 기록(포션 사용 여부는 기록 조건 아님)', () => {
  const T = makeCtx(); const s = adventurer(T, { hp: 40 }); T.G("GameCore.Items.acquire(S, 'dual_potion')");
  choose(T, '{ hp: -20, reachFloor: 13 }');
  check('RF-7b 구조 포션 발동(사용 횟수 소비) · 기록 13', s.cause === '' && s.deepestFloor === 13 && (s.itemUses.dual_potion === 0 || !s.items.includes('dual_potion')), { hp: s.hp, uses: s.itemUses, items: s.items });
});
test('RF-8 [합성] 부상 생존 결과(hp −30) → 생애 계속 · 사인 없음 · 기록', () => {
  const T = makeCtx(); const s = adventurer(T); choose(T, '{ hp: -30, reachFloor: 13 }');
  check('RF-8', s.cause === '' && s.deepestFloor === 13 && nextYearShown(T));
});
test('RF-8b [실제 데이터] V-가 6개 결과를 실제 사건 데이터로 처리 → 해당 값 기록 · 생애 계속', () => {
  const cases = [['dive1', 0, null, 1], ['guild_advisor', 1, 0, 13], ['guild_advisor', 1, 0.999999, 13], ['encounter_goliath', 0, 0, 18], ['encounter_goliath', 0, 0.999999, 17], ['encounter_goliath', 1, null, 17]];
  for (const [id, j, rnd, want] of cases) {
    const T = makeCtx(); const s = adventurer(T, { hp: 100, age: 18 }); s.level = 2; T.G(`S.currentEventId = '${id}'`);
    const run = () => T.G(`chooseBody(EVENTS.find(e => e.id === '${id}').choices[${j}])`);
    if (rnd === null) run(); else withRandom(T, rnd, run);
    check(`RF-8b ${id}[${j}]${rnd === null ? '' : rnd < 0.5 ? ' ok' : ' fail'} → ${want}`, s.deepestFloor === want && s.cause === '' && nextYearShown(T), { d: s.deepestFloor, cause: s.cause });
  }
});
test('RF-13 [합성] 예외 격리(C5·C6): 진단 함수가 던져도 · 결과 객체 접근이 던져도 예외 미전파 · 진행 계속', () => {
  { const T = makeCtx(); const s = adventurer(T); T.G("floorDiag = function () { throw new Error('diag boom'); }");
    let err = null; try { choose(T, '{ reachFloor: -1 }'); } catch (e) { err = String(e.message); }
    check('RF-13a 진단 실패 → 예외 0 · deepestFloor 불변 · 다음 해로', err === null && s.deepestFloor === 0 && nextYearShown(T), err); }
  { const T = makeCtx(); adventurer(T); T.G("var __px = new Proxy({}, { getOwnPropertyDescriptor() { throw new Error('gopd boom'); } })");
    let err = null; try { T.G('recordReachFloor(__px)'); } catch (e) { err = String(e.message); }
    check('RF-13b 결과 객체 읽기 예외 → 예외 0 · 진단 reach_floor_exception', err === null && T.G('floorDiagLog.length') === 1 && T.G('floorDiagLog[0].kind') === 'reach_floor_exception' && T.S().deepestFloor === 0, err); }
  { const T = makeCtx(); const s = adventurer(T); T.G("floorDiag = function () { throw new Error('diag boom'); }");
    s.pendingRelocationOffer = { familiaId: 'loki', path: 'initial_join' };
    let err = null; try { choose(T, '{ reachFloor: 1.5 }'); } catch (e) { err = String(e.message); }
    check('RF-13c 기록 실패 뒤에도 이주 제안 → relocate 후속 선택 표시(C6)', err === null && s.pendingFollowup && s.pendingFollowup.kind === 'relocate' && s.pendingFollowup.phase === 'awaiting_choice', { err, p: s.pendingFollowup }); }
});

// ═════════ RF-14 생애 간 초기화 ═════════
test('RF-14a [합성] startLife → deepestFloor 0(own 데이터 속성), 이전 생애 값 미승계', () => {
  const T = makeCtx(); const s = adventurer(T); choose(T, '{ reachFloor: 18 }'); check('RF-14a 전제 18', s.deepestFloor === 18);
  T.G('startLife()'); const n = T.S(); const d = Object.getOwnPropertyDescriptor(n, 'deepestFloor');
  check('RF-14a 새 생애 0', n !== s && d && 'value' in d && d.value === 0);
});

// ═════════ RF-15a 다른 상태 전이 → 층 기록 독립 ═════════
test('RF-15a [합성] deepestFloor 13 에서 가족·연애·파밀리아·직업·팔나·거주·위치 전이 → 13 유지', () => {
  const setup = () => { const T = makeCtx(); const s = adventurer(T, { age: 25 }); choose(T, '{ reachFloor: 13 }'); T.G(`S.currentEventId = '__n3'; $('choices').innerHTML = ''`); return [T, s]; };
  const cases = [
    ['연애 시작', "apply({ relationship: 'romance' })"], ['자녀', "apply({ relationship: 'child' })"],
    ['결별', "apply({ relationship: 'romance' }); apply({ relationshipEnd: 'breakup' })"],
    ['입단(roll)', "apply({ familia: 'roll' })"], ['입단 뒤 탈퇴(dropFamilia)', "apply({ familia: 'roll' }); apply({ dropFamilia: true })"],
    ['전직 retired', "setJob('retired')"], ['전직 supporter', "setJob('supporter')"],
    ['팔나 봉인(sealByGodReturn)', "apply({ familia: 'roll' }); if (S.familia) sealByGodReturn()"],
    ['팔나 재수여(completeConversion)', "apply({ familia: 'roll' }); if (S.familia) { sealByGodReturn(); completeConversion('hestia', 'n3a_test'); }"],
    ['거주 이동', "moveResidence('rakia', 'n3a_test')"], ['위치 이동', "moveLocation('melen', 'n3a_test')"],
    ['연례 수입 apply', 'apply({ valis: 500 })'], ['출생 계열 fx(종족)', 'apply((MODS.races[S.race.id] || {}).fx)'],
  ];
  for (const [label, code] of cases) { const [T, s] = setup(); let err = null; try { T.G(code); } catch (e) { err = String(e.message); } check('RF-15a ' + label, err === null && T.S().deepestFloor === 13, { err, d: T.S().deepestFloor }); }
  { const T = makeCtx(); T.G('startLife()'); const s = T.S(); setAge(s, 16); s.hp = 100; s.job = 'adventurer';
    s.origin = T.G('gachaData').origins.find(o => o.id === 'melen');
    s.residence = { regionId: 'melen', since: 0 }; s.residenceHistory = [{ seq: 1, regionId: 'melen', from: 0, to: null, reason: 'birth', eventId: null }];
    s.location = { regionId: 'melen', since: 0 }; s.locationHistory = [{ seq: 1, regionId: 'melen', from: 0, to: null, reason: 'birth', eventId: null }];
    s.deepestFloor = 13;
    T.G(`if (!EVENTS.some(e => e.id === '__n3j')) EVENTS.push({ id: '__n3j', w: 0, cond: { age: [999, 999] }, text: '합성', choices: [] })`);
    T.G(`var __pk = pickFamiliaCandidate; pickFamiliaCandidate = () => gachaData.familias.find(f => f.id === 'loki')`);
    T.G(`S.currentEventId = '__n3j'; $('choices').innerHTML = ''`); T.G(`chooseBody({ label: '합성', text: '합성 입단', fx: { familia: 'roll' } })`); T.G('pickFamiliaCandidate = __pk');
    const p = s.pendingFollowup; let moved = false;
    if (p && p.kind === 'relocate') { T.G("chooseFollowup('relocate')"); moved = s.location.regionId === 'orario'; }
    check('RF-15a P4 이주(relocate 선택) 뒤 13 유지', moved && s.deepestFloor === 13, { kind: p && p.kind, loc: s.location.regionId, d: s.deepestFloor }); }
});

// ═════════ RF-16 후속 선택 롤백(RB-3) ═════════
function relocatePending(T, { famId = 'loki', floor = 18 } = {}) {
  T.G('startLife()'); const s = T.S(); setAge(s, 16); s.hp = 100; s.job = 'adventurer';
  s.origin = T.G('gachaData').origins.find(o => o.id === 'melen');
  s.residence = { regionId: 'melen', since: 0 }; s.residenceHistory = [{ seq: 1, regionId: 'melen', from: 0, to: null, reason: 'birth', eventId: null }];
  s.location = { regionId: 'melen', since: 0 }; s.locationHistory = [{ seq: 1, regionId: 'melen', from: 0, to: null, reason: 'birth', eventId: null }];
  T.G(`if (!EVENTS.some(e => e.id === '__n3j')) EVENTS.push({ id: '__n3j', w: 0, cond: { age: [999, 999] }, text: '합성', choices: [] })`);
  T.G(`var __pk = pickFamiliaCandidate; pickFamiliaCandidate = () => gachaData.familias.find(f => f.id === '${famId}')`);
  // 한 chooseBody 결과에 입단(fx.familia roll)과 층 기록(reachFloor)을 함께 둔다: 기록(생존 경로) → 이주 제안 → relocate 후속 선택(진입 전 확정값 = 18)
  T.G(`S.currentEventId = '__n3j'; $('choices').innerHTML = ''`); T.G(`chooseBody({ label: '합성', text: '합성 입단', fx: { familia: 'roll', reachFloor: ${floor} } })`); T.G('pickFamiliaCandidate = __pk');
  return s;
}
test('RF-16a [합성] 기록(18) 뒤 relocate 처리 예외 → 롤백 뒤 18 보존(RB-3 ①) · 롤백 보고 ok', () => {
  const T = makeCtx(); const s = relocatePending(T);
  check('RF-16a 전제: 기록 18 · relocate 대기', s.deepestFloor === 18 && s.pendingFollowup && s.pendingFollowup.kind === 'relocate', { d: s.deepestFloor, p: s.pendingFollowup });
  T.G("var __o = FOLLOWUP_KINDS.relocate.resolve; FOLLOWUP_KINDS.relocate.resolve = function (S, id, p) { __o.call(this, S, id, p); throw new Error('n3 injected'); }");
  let err = null; try { T.G("chooseFollowup('relocate')"); } catch (e) { err = String(e.message); }
  check('RF-16a 원래 예외 재전파 · 18 유지 · 보고 ok', err === 'n3 injected' && s.deepestFloor === 18 && T.G('lastRollbackReport && lastRollbackReport.rollback') === 'ok', { err, d: s.deepestFloor, rep: T.G('lastRollbackReport && lastRollbackReport.rollback') });
});
test('RF-16b [합성] 후속 처리 중 deepestFloor 변경(시험용 주입) 뒤 예외 → 진입 시점 값으로 원자 복원(RB-3 ②) · RBX 검증 통과', () => {
  const T = makeCtx(); const s = relocatePending(T);
  T.G("FOLLOWUP_KINDS.relocate.resolve = function (S) { S.deepestFloor = 30; throw new Error('n3 inject2'); }");
  let err = null; try { T.G("chooseFollowup('relocate')"); } catch (e) { err = String(e.message); }
  const rep = T.G('lastRollbackReport');
  check('RF-16b 18 로 복원 · rollback ok', err === 'n3 inject2' && s.deepestFloor === 18 && rep && rep.rollback === 'ok', { d: s.deepestFloor, rep });
});
test('RF-16c [정적] 후속 선택 경로에서 기록 함수·chooseBody 호출 0 · deepestFloor 대입 0 · N3-R 등록 위치', () => {
  const T = makeCtx(); const src = [T.G('chooseFollowup.toString()')].concat(Object.keys(T.G('FOLLOWUP_KINDS')).map(k => T.G(`Object.values(FOLLOWUP_KINDS[${JSON.stringify(k)}]).filter(f => typeof f === 'function').map(f => f.toString()).join('\\n')`))).join('\n');
  check('RF-16c 호출·대입 0', !/recordReachFloor|chooseBody\(|deepestFloor\s*=(?!=)/.test(src));
  check('RF-16c N3-R: RBX_VALUE_FIELDS 에 1회 · ROLLBACK_VALUE_FIELDS 에 0회', T.G("RBX_VALUE_FIELDS.filter(k => k === 'deepestFloor').length") === 1 && T.G("ROLLBACK_VALUE_FIELDS.includes('deepestFloor')") === false);
});

// ═════════ RF-17 노출 차단 ═════════
// N3C·A3·A4(사용자 승인 2026-11-29, DECISION_LOG v28): 결과 불변 문구 변경 3값. 비교 전에 이 3값만 이전 문구로 되돌리고, 새 값은 따로 정확히 검사한다(의도적 시험 변경).
const { a1Ok, stripA1 } = require('./lib_a1_approved.js');
const { c8tEvOk, c8tGOk, stripC8T, stripC8TG } = require('./lib_c8_text_approved.js');   // C8 분리 제출 B(사용자 결정 2026-12-04) 의도적 시험 변경: 승인된 마검 문구 · 아이템 이름 2값만 되돌린다
const { koEvOk, koGOk, stripKoEv, stripKoG } = require('./lib_ko_terms_approved.js');   // C8 분리 제출 C(한국어판 표기, 사용자 지시 2026-12-04) 의도적 시험 변경: 승인된 표기 7값만 되돌린다
const { r8EvOk, r8GOk, stripR8Ev, stripR8G } = require('./lib_canon_r8_text_approved.js');   // CANON r8 충돌 3건 문구(사용자 결정 2026-12-04) 의도적 시험 변경: 승인된 3값만 되돌린다
const { b1Ok, stripB1 } = require('./lib_b1_approved.js');   // P3/N1 묶음 1(2026-12-03 v49) 의도적 시험 변경: 승인된 문구 5값만 되돌린다
const { p8Ok, stripP8, stripP8Area } = require('./lib_p8_approved.js');
const { n4cOk, stripN4C, stripN4CArea } = require('./lib_n4c_approved.js');   // A1(2026-11-30): 승인된 city_disaster [2]·[3] 만 제외(의도적 시험 변경)
const TXT_N3C_A34 = [
  ['dive1', null, 'text', '처음으로 던전 상층에 내려갔다.', '던전 상층으로 탐색을 나섰다.'],
  ['legend_clash', 1, 'label', '후방에서 부상자를 구한다', '쏟아지는 공격 속에서 부상자를 구해 낸다'],
  ['legend_clash', 1, 'text', '많은 이를 살렸고 그 일은 오래 기억되었다.', '전장 한복판을 오가며 부상자들을 끌어냈다. 많은 이가 살았고, 그 일은 오래 기억되었다.']];
const txtTarget = (list, id, ci) => { const e = list.find(x => x.id === id); return e && (ci === null ? e : e.choices[ci]); };
function revertTxtN3cA34(list) { const c = JSON.parse(JSON.stringify(list)); for (const [id, ci, k, oldV, newV] of TXT_N3C_A34) { const t = txtTarget(c, id, ci); if (t && t[k] === newV) t[k] = oldV; } return c; }
const txtN3cA34Ok = list => TXT_N3C_A34.every(([id, ci, k, , newV]) => { const t = txtTarget(list, id, ci); return !!t && t[k] === newV; });
function baselineEvents() {
  const txt = execFileSync('git', ['show', '605fdf4:events.js'], { cwd: GAME_ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  const dataTxt = execFileSync('git', ['show', '605fdf4:data.js'], { cwd: GAME_ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  const c = { console }; vm.createContext(c); vm.runInContext(dataTxt, c); vm.runInContext(txt + '\n;globalThis.__E = EVENTS; globalThis.__A = EVENT_AREA;', c);
  return { EVENTS: c.__E, EVENT_AREA: c.__A };
}
test('RF-17a [정적] G1 기준선(605fdf4) 대비: 사건 조건·영역·선택지 조건 바이트 동일, 데이터 차이는 reachFloor 6개뿐', () => {
  let B; try { B = baselineEvents(); } catch (e) { check('RF-17a 기준선 읽기(git 이력 필요)', false, String(e.message)); return; }
  // F1D4A P-8(2026-11-30) 의도적 시험 변경: 승인된 새 사건 2건(falna_offer · falna_request)과 그 EVENT_AREA 항목만 비교에서 뺀다(tests/lib_p8_approved.js)
  const T = makeCtx({ patch: P3N1_OFF }); const EV0 = T.G('EVENTS'), A0 = T.G('EVENT_AREA');
  check('RF-17a 승인된 P-8 사건 2건이 정확히 승인 값(맨 끝)', p8Ok(EV0, A0));
  // F1D4A N4-4c(2026-11-30) 의도적 시험 변경: 승인된 새 사건 temperament 와 그 EVENT_AREA 항목만 비교에서 뺀다(tests/lib_n4c_approved.js)
  check('RF-17a 승인된 N4-4c 사건이 정확히 승인 값', n4cOk(EV0, A0));
  check('RF-17a 승인된 P3/N1 묶음 1 문구 5값이 정확히 승인 값', b1Ok(EV0));
  check('RF-17a 승인된 C8 마검 문구가 정확히 승인 값', c8tEvOk(EV0));
  check('RF-17a 승인된 한국어판 표기가 정확히 승인 값', koEvOk(EV0));
  check('RF-17a 승인된 CANON r8 문구가 정확히 승인 값', r8EvOk(EV0));
  const EV = stripR8Ev(stripKoEv(stripC8T(stripB1(stripN4C(stripP8(EV0)))))), A = stripN4CArea(stripP8Area(A0));
  check('RF-17a 사건 수·순서 같음', EV.length === B.EVENTS.length && EV.every((e, i) => e.id === B.EVENTS[i].id));
  // F1D4A N3-b(의도적 시험 변경, 사용자 결정 N3-T2 T-1 2026-11-29): 대상 2건의 사건 cond 는 floorReach { min: 13 } 하나만 더해졌다. 그 키만, 그 값일 때만 빼고 비교한다.
  const N3B_T1 = ['mid_floor_expedition', 'deep_floor_survey'];
  const condNoN3b = e => { if (!N3B_T1.includes(e.id)) return e.cond; const c = { ...e.cond }; if (JSON.stringify(c.floorReach) === '{"min":13}') delete c.floorReach; return c; };
  check('RF-17a 사건 cond 전부 같음(N3-b 대상 2건의 floorReach {min:13} 제외)', JSON.stringify(EV.map(condNoN3b)) === JSON.stringify(B.EVENTS.map(e => e.cond)));
  check('RF-17a N3-b: floorReach 는 대상 2건에만, 값 {min:13}', EV.filter(e => e.cond && 'floorReach' in e.cond).map(e => e.id).join() === N3B_T1.join() && N3B_T1.every(id => JSON.stringify(EV.find(e => e.id === id).cond.floorReach) === '{"min":13}'));
  check('RF-17a 승인된 A1 선택지 [2]·[3] 이 정확히 승인 값', a1Ok(EV));
  check('RF-17a 선택지 cond 전부 같음(승인된 A1 [2]·[3] 제외)', JSON.stringify(stripA1(EV).map(e => e.choices.map(c => c.cond))) === JSON.stringify(B.EVENTS.map(e => e.choices.map(c => c.cond))));
  check('RF-17a EVENT_AREA 같음', JSON.stringify(A) === JSON.stringify(B.EVENT_AREA));
  const strip = list => JSON.stringify(list, (k, v) => k === 'reachFloor' ? undefined : (k === 'floorReach' && JSON.stringify(v) === '{"min":13}') ? undefined : v);   // N3-b: 대상 조건 키도 제외(위 RF-17a 에서 위치·값 확인)
  // 2026-12-23 theology 공개 강의 문구 정정(루카 카드, 결과 불변) 의도적 시험 변경: 승인 값 확인 뒤 되돌려 비교(tests/lib_theology_text.js)
  check('RF-17a 승인된 theology 공개 강의 문구 3값이 정확히 승인 값', require('./lib_theology_text').thOk(EV));
  check('RF-17a reachFloor 와 승인된 문구 3값(N3C·A3·A4)을 뺀 EVENTS 전체 같음(확률·효과·그 밖 문구 불변)', strip(require('./lib_theology_text').stripTh(revertTxtN3cA34(stripA1(EV)))) === strip(B.EVENTS));
  check('RF-17a 승인된 문구 3값이 정확히 새 값(N3C W-가 · A3 가)', txtN3cA34Ok(EV));
  check('RF-17a free_supporter_route 는 surface · reachFloor 없음', JSON.stringify(A.free_supporter_route) === '["surface"]' && !JSON.stringify(EV.find(e => e.id === 'free_supporter_route')).includes('reachFloor'));
});
test('RF-17c [합성] 상태 조합별 17건 후보 판정: 일반 16건은 팔나·모험자 없으면 거짓 · supporter_route 는 D-2 조건일 때만', () => {
  const T = makeCtx(); const fam = id => T.G('gachaData').familias.find(f => f.id === id);
  const mk = ({ job, falna, familia, role }) => {
    T.G('startLife()'); const s = T.S(); setAge(s, 25); s.job = job; s.level = 5; s.power = 60;
    s.flags = s.flags.filter(f => f !== 'falna'); s.familia = null; s.familiaHistory = []; s.falnaHistory = [];
    if (familia) { s.familia = fam(familia); s.familiaHistory = [{ id: 1, familiaId: familia, label: s.familia.label, joinedAt: 15, leftAt: null, leftReason: null, role, falnaAt: 15 }]; s.nextMembershipId = 2; }
    if (falna === 'active' || falna === 'unbound') s.flags.push('falna');
    if (falna === 'sealed') s.falnaHistory = [{ familiaId: 'loki', from: 15, to: 20 }];
    if (falna === 'unbound') { s.familia = null; s.familiaHistory = []; }
    s.falnaState = T.G('deriveFalnaState()'); s.falnaHolder = T.G('deriveFalnaHolder()');
    s.location = { regionId: 'orario', since: 0 };
    return s;
  };
  const hit = () => DUN17.filter(id => T.G(`match(EVENTS.find(e => e.id === '${id}').cond, EVENTS.find(e => e.id === '${id}'))`));
  const combos = [
    ['farmer · 팔나 none', { job: 'farmer', falna: 'none' }, []],
    ['supporter · 팔나 none', { job: 'supporter', falna: 'none' }, []],
    ['supporter · 팔나 sealed', { job: 'supporter', falna: 'sealed' }, []],
    ['supporter · 팔나 active · member(D-2)', { job: 'supporter', falna: 'active', familia: 'loki', role: 'member' }, ['supporter_route']],
    ['supporter · 팔나 active · protected', { job: 'supporter', falna: 'active', familia: 'demeter', role: 'protected' }, []],
    ['adventurer · 팔나 none', { job: 'adventurer', falna: 'none' }, []],
    ['adventurer · 팔나 sealed', { job: 'adventurer', falna: 'sealed' }, []],
  ];
  for (const [label, st, want] of combos) { mk(st); const h = hit();
    const bad = h.filter(id => !want.includes(id)), missing = want.filter(id => !h.includes(id));
    check('RF-17c ' + label + ' → 노출 ' + (want.join(',') || '0건'), bad.length === 0 && missing.length === 0, { hit: h, missing }); }
});

R.finish('n3a_test');
