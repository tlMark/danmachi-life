// F1D4A D-LUCK 엔진 경계 시험(설계 r5 LK-8·LK-11·LK-12·LK-S8, LUCK-10·15~19). 각 시험은 새 vm 컨텍스트.
// 구분: (가-1) LK-11 정적 대조(실제 EVENTS + 합성 상태) / (나) LK-8 형식 위반 fail-closed(합성 주입) / LK-12 ⑩·⑫ 일관성(합성 패치).
// 실제 생애 결과 불변(LK-R0)은 이 파일 밖(P1·48k)에서 따로 측정한다.
// 사용: node tests/eventcond_test.js — 실패 1건 이상이면 종료 코드 1.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { makeCtx, makeReporter, setAge, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const SRC = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');
const life = (T, age = 20) => { T.G('startLife()'); const s = T.S(); setAge(s, age); s.hp = 100; s.pendingFollowup = null; s.currentEventId = null; T.G("$('choices').innerHTML = ''"); return s; };
const fdiag = (T, kind) => T.G('followupDiagLog').filter(d => d.event === kind);

// ── LK-11 정상 데이터 의미 보존(정적 대조) ──────────────────────────────────────────
test('LK-11a 실제 EVENTS 81개 전부 형식 통과(제외 0) · 구조 동일 · 같은 realm · null 조건 0 · id 유일', () => {
  const T = makeCtx(); const n = T.G('EVENTS.length');
  const res = T.G('EVENTS.map(e => { const r = eventCondSnapshot(e.cond); return { id: e.id, ok: r.ok, reason: r.reason || null, und: e.cond === undefined, nul: e.cond === null }; })');
  // F1D4A P-8(사용자 결정 2026-11-30, DECISION_LOG v32) 의도적 시험 변경: 사건 81 → 83
  // F1D4A N4-4c(2026-11-30) 의도적 시험 변경: 사건 83 → 84(temperament)
  // P3/N1 묶음 2 · 3 · 4 활성화(사용자 승인 2026-12-04, ChatGPT 1차 QA1b 확인 뒤) 의도적 시험 변경: 사건 84 → 86(local_tavern · ares_mobilization)
  // B2 4개 활성화(루카 결정 카드 2026-12-08 "4개 활성화·기준선·병합 진행", ChatGPT QA1c 1차 통과 뒤) 의도적 시험 변경: 사건 86 → 89(b2_market · b2_school · b2_treatment, EVENT_AREA 도 applyB2Gates 가 등록)
  // B2F 가족 3개 활성화(루카 사전 승인 2026-12-09, ChatGPT B2F QA2 1차 통과 뒤) 의도적 시험 변경: 사건 89 → 91(b2_borrow · b2_hidden_legacy, EVENT_AREA 는 applyB2FGates · applyB2FLegacy 가 등록)
  // 2026-12-10 B2H 활성화(루카 승인 2026-12-10 "승인합니다", ChatGPT B2H QA2 1차 통과 뒤) 의도적 시험 변경: 사건 91 → 92(b2_parent_past)
  // 2026-12-11 W3 · B4 · A2 활성화(루카 카드 "둘 다 켜고 기준선 한 번 갱신", ChatGPT W3/B4 r3 · B2M 1차 통과 뒤) 의도적 시험 변경: 사건 92 → 105(w3_ 6 · b4_ 7)
  // 2026-12-14 #18 활성화(루카 카드 "켜고 기준선 갱신") 의도적 시험 변경: 사건 105 → 111(b4_sc_ 6)
  // 2026-12-18 W15 활성화(루카 카드 "1·2단계 함께 켜고 기준선 갱신", ChatGPT W15 QA1 1차 통과 뒤) 의도적 시험 변경: 사건 111 → 112(w15_irregular)
  // 2026-12-23 PT3-H 활성화(루카 카드 "둘 다 켜고 기준선 갱신", ChatGPT PT3-H r2 보강 1차 통과 뒤) 의도적 시험 변경: 사건 112 → 113(pt3h_upper_irregular)
  // 2026-12-25 PT3-E 활성화(루카 결정 카드 '권장값 그대로 켜기', ChatGPT PT3-E 1차 통과 뒤) 의도적 시험 변경: 사건 113 → 119(학구 사건 6개, applyPT3EGates 가 등록)
  // 2026-12-30 JB1 활성화(루카 결정 카드 '둘 다 켜기') 의도적 시험 변경: 사건 119 → 120(jb1_work_again, applyJB1Gates 가 등록)
  check('LK-11a 120개 · 전부 ok', n === 120 && res.every(r => r.ok), res.filter(r => !r.ok));
  check('LK-11b null 조건 0', res.filter(r => r.nul).length === 0);
  check('LK-11c 사건 id 전역 유일(진단 키 EVENTS:id 와 1:1)', new Set(res.map(r => r.id)).size === 120);
  const same = T.G(`EVENTS.every(e => { const c = e.cond, sn = eventCondSnapshot(c).snap; if (c === undefined) return Object.keys(sn).length === 0 && Object.getPrototypeOf(sn) === null;
    const ks = Object.keys(c); if (Object.getPrototypeOf(sn) !== null || Object.keys(sn).join() !== ks.join()) return false;
    return ks.every(k => { const a = c[k], b = sn[k]; if (Array.isArray(a)) return Array.isArray(b) && b !== a && a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
      if (a && typeof a === 'object') return b !== a && Object.getPrototypeOf(b) === null && Object.keys(a).join() === Object.keys(b).join() && Object.keys(a).every(x => Object.is(a[x], b[x]));
      return Object.is(a, b); }); })`);
  check('LK-11d 스냅숏 구조·값 동일(배열·객체는 새 객체, 객체는 null 프로토타입)', same);
  check('LK-11e 같은 realm: 실제 데이터의 배열·객체 프로토타입이 리터럴 기준 기본 프로토타입', T.G('EVENTS.every(e => !e.cond || Object.values(e.cond).every(v => v === null || typeof v !== "object" || Object.getPrototypeOf(v) === (Array.isArray(v) ? ECOND_ARRAY_PROTO : ECOND_OBJECT_PROTO)))'));
});
test('LK-11f 판정 동치: 실제 생애 진행 중 매년 모든 사건에 대해 match(원본) === match(스냅숏) (+ 합성 극단 상태)', () => {
  let cmp = 0, bad = [];
  for (const seed of [1, 2, 3, 777, 20261104]) {
    const T = makeCtx({ seed }); T.G('startLife()');
    for (let y = 0; y < 90 && !T.S().cause; y++) {
      const r = T.G('EVENTS.map(e => [e.id, match(e.cond, e), match(eventCondSnapshot(e.cond).snap, e)])');
      for (const [id, a, b] of r) { cmp++; if (a !== b) bad.push([seed, y, id, a, b]); }
      T.G("S.pendingFollowup = null; S.currentEventId = null; $('choices').innerHTML = ''"); T.G('nextYear()');
    }
  }
  const T = makeCtx(); life(T, 30);
  const extreme = ["S.abil.str = NaN", "S.valis = Infinity", "S.level = 6; S.location.regionId = 'melen'", "S.job = 'guild_staff'", "S.flags.push('falna'); S.falnaState = 'active'", "S.age = 0; S.phase = 0", "S.age = 120; S.phase = 120"];
  for (const code of extreme) { T.G(code); const r = T.G('EVENTS.map(e => [e.id, match(e.cond, e), match(eventCondSnapshot(e.cond).snap, e)])'); for (const [id, a, b] of r) { cmp++; if (a !== b) bad.push(['extreme', code, id, a, b]); } }
  check('LK-11f 판정 ' + cmp + '회 비교, 불일치 0', bad.length === 0 && cmp > 10000, bad.slice(0, 5));
});
test('LK-11g/LUCK-18 undefined → 빈 null 프로토타입 스냅숏(기본 인자와 동치), null → 형식 위반(원본 match(null) 은 예외)', () => {
  const T = makeCtx(); life(T);
  check('LK-11g undefined', T.G('(() => { const r = eventCondSnapshot(undefined); return r.ok && Object.getPrototypeOf(r.snap) === null && Object.keys(r.snap).length === 0 && match(r.snap) === match(undefined); })()'));
  let threw = false; try { T.G('match(null)'); } catch (e) { threw = true; }
  check('LK-11h null → 형식 위반, 원본 match(null) 은 예외(의도적 불일치)', T.G('eventCondSnapshot(null).ok') === false && threw);
});

// ── LK-8 형식 위반 fail-closed(합성 주입) ──────────────────────────────────────────
const BADS = {
  'getter 최상위': "({ get cage() { __g++; return [0, 99]; } })",
  'getter 배열 원소': "({ cage: (() => { const a = [0, 99]; Object.defineProperty(a, 1, { get() { __g++; return 99; }, enumerable: true }); return a; })() })",
  'getter min 값': "({ min: (() => { const o = {}; Object.defineProperty(o, 'hp', { get() { __g++; return 1; }, enumerable: true }); return o; })() })",
  'Symbol 최상위': "({ cage: [0, 99], [Symbol('x')]: 1 })", 'Symbol 배열': "({ job: Object.assign(['x'], { [Symbol('s')]: 1 }) })",
  '상속 키(사용자 프로토타입)': "Object.create({ cage: [0, 99] })", '상속 min': "({ min: Object.create({ hp: 1 }) })",
  '비열거 최상위': "Object.defineProperty({ cage: [0, 99] }, 'job', { value: ['x'], enumerable: false })",
  '배열 구멍': "({ job: [, 'x'] })", '배열 추가 키': "({ job: Object.assign(['x'], { extra: 1 }) })", '배열 안 객체': "({ job: [{}] })", '배열 안 배열': "({ age: [[1], 2] })",
  '객체 안 객체': "({ min: { hp: {} } })", '객체 안 배열': "({ min: { hp: [1] } })", 'null 조건': 'null', '배열 조건': '[1]', '원시 조건': '5',
  '값 undefined': "({ job: undefined })", '값 함수': "({ job: function () {} })",
  '사용자 프로토타입 배열': "({ job: Object.setPrototypeOf(['x'], Object.create(Array.prototype)) })",
  'Proxy trap 예외': "new Proxy({ cage: [0, 99] }, { ownKeys() { throw new Error('trap'); } })",
  'Proxy 배열 trap 예외': "({ job: new Proxy(['x'], { getOwnPropertyDescriptor() { throw new Error('trap'); } }) })" };
test('LK-8a 형식 위반 사례 각각: eventCondSnapshot 거부 · getter 실행 0 · S·난수 불변', () => {
  for (const [name, code] of Object.entries(BADS)) {
    const T = makeCtx(); const s = life(T); T.G('var __g = 0'); const b = snap(s), c0 = T.calls();
    const r = T.G(`eventCondSnapshot(${code})`);
    check('LK-8a ' + name, r.ok === false && T.G('__g') === 0 && snap(s) === b && T.calls() === c0, r);
  }
});
test('LK-8b 다른 realm 의 배열·객체는 거부(LUCK-10, 지원 범위 = 같은 realm 정적 EVENTS)', () => {
  const T = makeCtx(); life(T); T.ctx.__outer = { cage: [0, 99] }; T.ctx.__outerArr = { job: vm.runInNewContext("['x']") };
  check('LK-8b', T.G('eventCondSnapshot(__outer).ok') === false && T.G('eventCondSnapshot(__outerArr).ok') === false);
});
test('LK-8c/LUCK-15 정상 배열(length 비열거)은 통과, 접근자 인덱스·length 이상은 거부', () => {
  const T = makeCtx(); life(T);
  check('LK-8c 정상 배열', T.G("eventCondSnapshot({ job: ['a', 'b'], age: [1, 2], flags: [] }).ok") === true);
  check('LK-8d 빈 배열 통과·스냅숏도 빈 새 배열', T.G("(() => { const a = []; const r = eventCondSnapshot({ flags: a }); return r.ok && Array.isArray(r.snap.flags) && r.snap.flags.length === 0 && r.snap.flags !== a; })()"));
  check('LK-8e 접근자 인덱스 거부', T.G("eventCondSnapshot({ job: (() => { const a = ['x']; Object.defineProperty(a, 0, { get() { return 'x'; } }); return a; })() }).ok") === false);
});
test('LK-8f 형식 위반 사건은 nextYear 후보가 되지 않고, 진단은 생애·사건당 1회(S 밖), 다음 생애에 다시 1회', () => {
  const T = makeCtx({ seed: 5 }); const s = life(T, 30); T.G('var __g = 0');
  T.G("EVENTS.push({ id: '__ec_bad', w: 1e9, text: 't', cond: { get cage() { __g++; return [0, 200]; } }, maxTimes: 999, cool: 0, choices: [{ label: 'a', text: 'aa', fx: {} }] })");
  T.G('var __shown = []; var __os = showEvent; showEvent = function (e) { __shown.push(e.id); return __os(e); }');
  for (let i = 0; i < 6 && !s.cause; i++) { T.G("S.pendingFollowup = null; S.currentEventId = null; $('choices').innerHTML = ''"); T.G('nextYear()'); }
  const d = fdiag(T, 'event_cond_malformed').filter(x => x.eventId === '__ec_bad');
  check('LK-8f 표시 0 · getter 0 · 진단 1(여러 해)', !T.G('__shown').includes('__ec_bad') && T.G('__g') === 0 && d.length === 1, { d: d.length });
  check('LK-8g 진단은 S·연표에 없음', !JSON.stringify(s).includes('event_cond_malformed'));
  T.G('startLife()'); for (let i = 0; i < 2; i++) { T.G("S.pendingFollowup = null; S.currentEventId = null; $('choices').innerHTML = ''"); T.G('nextYear()'); }
  check('LK-8h 새 생애에서 다시 1회', fdiag(T, 'event_cond_malformed').filter(x => x.eventId === '__ec_bad').length === 2);
});
test('LK-8i 형식 단계 자체는 메인 RNG 를 쓰지 않음(81개 × 100회 호출, 난수 0)', () => {
  const T = makeCtx(); life(T); const c0 = T.calls(); T.G('for (let i = 0; i < 100; i++) EVENTS.forEach(e => eventCondSnapshot(e.cond))');
  check('LK-8i', T.calls() === c0);
});

// ── LK-12 ⑩·⑫ 스냅숏 일관성(합성 패치: ⑩ 과 ⑫ 사이에 개입 지점을 둔다) ────────────────────
const BETWEEN = [['script.js', "const e = getRandomItemByWeight([...pool, { w: 5, none: true }], 'w');", "const e = getRandomItemByWeight([...pool, { w: 5, none: true }], 'w'); if (globalThis.__between) globalThis.__between(e);"]];
test('LK-12a ⑫ 는 ⑩ 의 같은 스냅숏을 씀: 사이에 원본 조건을 바꿔도 결과는 스냅숏 기준', () => {
  const T = makeCtx({ seed: 7, patch: BETWEEN }); const s = life(T, 30);
  T.G("EVENTS.push({ id: '__ec_ok', w: 1e9, text: 't', cond: { cage: [0, 200] }, maxTimes: 99, cool: 0, choices: [{ label: 'a', text: 'aa', fx: {} }] })");
  T.G("var __shown = []; var __os = showEvent; showEvent = function (e) { __shown.push(e.id); return __os(e); }; globalThis.__between = e => { if (e.id === '__ec_ok') EVENTS.find(x => x.id === '__ec_ok').cond.cage = [999, 999]; }");
  T.G('nextYear()');
  check('LK-12a 원본을 바꿔도 표시됨(⑫ 가 원본을 다시 읽지 않음)', T.G('__shown').includes('__ec_ok') && fdiag(T, 'event_recheck_failed').length === 0);
});
test('LK-12b 스냅숏 연결 누락 → ⑫ 재검사 실패(fail-closed), 표시 0', () => {
  const T = makeCtx({ seed: 7, patch: BETWEEN }); const s = life(T, 30);
  T.G("EVENTS.push({ id: '__ec_ok', w: 1e9, text: 't', cond: { cage: [0, 200] }, maxTimes: 99, cool: 0, choices: [{ label: 'a', text: 'aa', fx: {} }] })");
  T.G("var __shown = []; var __os = showEvent; showEvent = function (e) { __shown.push(e.id); return __os(e); }; globalThis.__between = e => { if (e.id === '__ec_ok') eventCondSnapByCand.delete(e); }");
  T.G('nextYear()');
  const d = fdiag(T, 'event_recheck_failed').filter(x => x.eventId === '__ec_ok');
  check('LK-12b', !T.G('__shown').includes('__ec_ok') && d.length >= 1 && d[0].part === 'cond', d);
});
test('LK-12c 후보 레코드는 매년 새 객체, 이전 해 스냅숏 재사용 없음, ⑩ 이후 상태 변화는 ⑫ 에 반영', () => {
  const T = makeCtx({ seed: 9, patch: BETWEEN }); const s = life(T, 30);
  // 합성 사건: cool 0 은 게임이 기본 2년으로 해석하고, 노화가 느린 종족은 1년에 육체 나이가 오르지 않을 수 있어 cool -1 로 쿨다운을 끈다.
  T.G("EVENTS.push({ id: '__ec_ok', w: 1e9, text: 't', cond: { cage: [0, 200], job: [S.job] }, maxTimes: 99, cool: -1, choices: [{ label: 'a', text: 'aa', fx: {} }] })");
  T.G("var __recs = []; globalThis.__between = e => { if (e.id === '__ec_ok') __recs.push([e, eventCondSnapByCand.get(e)]); }");
  for (let i = 0; i < 2; i++) { T.G("S.pendingFollowup = null; S.currentEventId = null; $('choices').innerHTML = ''"); T.G('nextYear()'); }
  const recs = T.G('__recs');
  check('LK-12c 해마다 다른 후보 레코드·다른 스냅숏 객체', recs.length === 2 && recs[0][0] !== recs[1][0] && recs[0][1] && recs[1][1] && recs[0][1] !== recs[1][1]);
  T.G("var __shown = []; var __os = showEvent; showEvent = function (e) { __shown.push(e.id); return __os(e); }; globalThis.__between = e => { if (e.id === '__ec_ok') S.job = '__changed__'; }");
  T.G("S.pendingFollowup = null; S.currentEventId = null; $('choices').innerHTML = ''"); T.G('nextYear()');
  check('LK-12d ⑩ 이후 상태 변화(직업)는 ⑫ 에서 반영 → 재검사 실패', !T.G('__shown').includes('__ec_ok') && fdiag(T, 'event_recheck_failed').some(x => x.eventId === '__ec_ok' && x.part === 'cond'));
  check('LK-12e 스냅숏은 S·사건 데이터에 저장되지 않음', !Object.keys(s).some(k => /snap/i.test(k)) && T.G("Object.keys(EVENTS.find(e => e.id === '__ec_ok')).join()") === 'id,w,text,cond,maxTimes,cool,choices');
});

// ── LK-S8·LUCK-16·LUCK-19 정적 검사 ───────────────────────────────────────────────
test('LK-S8/LUCK-16/LUCK-19 정적 검사', () => {
  // P3/N1 묶음 2 ~ 4(사용자 승인 2026-12-03 v51 · 활성화 2026-12-04) 의도적 시험 변경: applyP3N1Gates() 는 적재 시 1회(p3n1Applied 가드)만 EVENTS 를 고치는
  //   승인된 데이터 반영 함수다. 그 본문만 검사에서 빼고, 본문 밖에는 여전히 EVENTS 수정이 없어야 한다. 이 함수의 호출이 적재 시 한 곳뿐인지는 LK-S8a2 로 본다.
  const P3S = SRC.indexOf('function applyP3N1Gates('), P3E = SRC.indexOf('if (Object.values(P3N1_GATES).some(Boolean)) applyP3N1Gates();');
  check('LK-S8a2 applyP3N1Gates 정의 1곳 · 호출은 적재 시 관문 확인 1곳뿐 · p3n1Applied 가드', P3S > 0 && P3E > P3S && SRC.split('applyP3N1Gates(').length - 1 === 2 && /if \(p3n1Applied\) return false;\s*p3n1Applied = true;/.test(SRC.slice(P3S, P3E)));
  // 2026-12-07 B2(루카 결정 "결정 요청 전부 권장으로") 의도적 시험 변경: applyB2Gates() 도 적재 시 1회(b2Applied 가드)만 EVENTS 에 B2 사건을 넣는 승인된 반영 함수다(관문 꺼지면 아무것도 안 함). 그 본문도 뺀다.
  //   또 W-1 의 DEVABIL_EFFECT_EVENTS(EVENTS 로 끝나는 다른 이름)가 이 검사에 잘못 걸리던 것을 단어 경계(\bEVENTS)로 고친다(W-1 이후 이 시험은 p1_verify 미등록이라 놓쳤음).
  const B2S = SRC.indexOf('function applyB2Gates('), B2E = SRC.indexOf('applyB2Gates(B2_GATES);');
  check('LK-S8a3 applyB2Gates 정의 1곳 · 호출은 적재 시 1곳 · b2Applied 가드', B2S > 0 && B2E > B2S && SRC.split('applyB2Gates(').length - 1 === 2 && /if \(b2Applied\) return false; b2Applied = true;/.test(SRC.slice(B2S, B2E)));
  const cut = (src, a, b) => (a > 0 && b > a ? src.slice(0, a) + src.slice(b) : src);
  const BFS = SRC.indexOf('function applyB2FGates('), BFE = SRC.indexOf('applyB2FGates(B2F_GATES);');   // B2 가족(루카 승인 2026-12-07): b2_borrow 를 넣는 승인된 적재 시 반영 함수(b2fApplied 가드)도 뺀다
  check('LK-S8a4 applyB2FGates 정의 1곳 · 호출은 적재 시 1곳 · b2fApplied 가드', BFS > 0 && BFE > BFS && SRC.split('applyB2FGates(').length - 1 === 2 && /if \(b2fApplied\) return false; b2fApplied = true;/.test(SRC.slice(BFS, BFE)));
  const LGS = SRC.indexOf('(function applyB2FLegacy('), LGE = SRC.indexOf('})();', LGS);   // 2026-12-09 숨겨진 유산(루카 결정 카드 "유산 구현 + 재능·혈통 설계서"): 유산 · 고아 관문이 켜질 때만 b2_hidden_legacy 를 넣는 적재 시 1회 반영 함수(b2fLegacyApplied 가드)도 뺀다(의도적 시험 변경)
  check('LK-S8a5 applyB2FLegacy 정의 · 즉시 실행 1곳 · b2fLegacyApplied 가드', LGS > 0 && LGE > LGS && SRC.split('applyB2FLegacy').length - 1 === 1 && /if \(b2fLegacyApplied \|\| !\(B2F_GATES\.inheritance && B2F_GATES\.orphan\)\) return; b2fLegacyApplied = true;/.test(SRC.slice(LGS, LGE)));
  const HGS = SRC.indexOf('(function applyB2HGates('), HGE = SRC.indexOf('})();', HGS);   // 2026-12-09 B2H 부모의 과거(루카 승인 "재능·혈통 설계안 구현"): parentPast 관문이 켜질 때만 b2_parent_past 를 넣는 적재 시 1회 반영 함수(b2hApplied 가드)도 뺀다(의도적 시험 변경, 파일에서 가장 뒤라 먼저 자른다)
  check('LK-S8a6 applyB2HGates 정의 · 즉시 실행 1곳 · b2hApplied 가드 · 관문 꺼지면 돌아감', HGS > LGE && HGE > HGS && SRC.split('applyB2HGates').length - 1 === 1 && /if \(b2hApplied\) return; b2hApplied = true;/.test(SRC.slice(HGS, HGE)) && /if \(!B2H_GATES\.parentPast\) return;/.test(SRC.slice(HGS, HGE)));
  const WBS = SRC.indexOf('(function applyW3B4Gates('), WBE = SRC.indexOf('})();', WBS);   // 2026-12-11 W-3 · B4(루카 결정 카드 "권장안 전부(W-3도 함께)"): 관문이 켜질 때만 w3_ · b4_ 사건을 넣는 적재 시 1회 반영 함수(w3b4Applied 가드)도 뺀다(의도적 시험 변경, B2H 보다 뒤라 먼저 자른다)
  check('LK-S8a7 applyW3B4Gates 정의 · 즉시 실행 1곳 · w3b4Applied 가드', WBS > HGE && WBE > WBS && SRC.split('applyW3B4Gates').length - 1 === 1 && /if \(w3b4Applied\) return; w3b4Applied = true;/.test(SRC.slice(WBS, WBE)));
  const SCS = SRC.indexOf('(function applySCGates('), SCE = SRC.indexOf('})();', SCS);   // 2026-12-13 #18 특별 진로(루카 결정 카드 "권장안 전부(A+B)"): 관문이 켜질 때만 b4_sc_ 사건을 넣고 member 조건에 간부 · 단장을 더하는 적재 시 1회 반영 함수(scApplied 가드)도 뺀다(의도적 시험 변경)
  check('LK-S8a8 applySCGates 정의 · 즉시 실행 1곳 · scApplied 가드', SCS > WBE && SCE > SCS && SRC.split('applySCGates').length - 1 === 1 && /if \(scApplied\) return; scApplied = true;/.test(SRC.slice(SCS, SCE)));
  const W15S = SRC.indexOf('(function applyW15Hazard('), W15E = SRC.indexOf('})();', W15S);   // 2026-12-17 W15 2단계(루카 결정 카드 '이레귤러 + 신참 보정'): hazard 관문이 켜질 때만 w15_irregular 를 넣는 적재 시 1회 반영 함수(w15HazardApplied 가드)도 뺀다(의도적 시험 변경, 파일 끝 W15 블록)
  check('LK-S8a9 applyW15Hazard 정의 · 즉시 실행 1곳 · w15HazardApplied 가드 · 관문 꺼지면 돌아감', W15S > SCE && W15E > W15S && SRC.split('applyW15Hazard').length - 1 === 1 && /if \(w15HazardApplied\) return; w15HazardApplied = true;\s*if \(!W15_GATES\.hazard\) return;/.test(SRC.slice(W15S, W15E)));
  const J1S = SRC.indexOf('function applyJB1Gates('), J1E = SRC.indexOf('\napplyJB1Gates();', J1S);   // 2026-12-24 JB1(루카 플레이 피드백 '직업 선택지가 한 번 뜨고 이후에 안 떠서'): again 관문이 켜질 때만 jb1_work_again 을 넣는 적재 시 1회 반영 함수도 뺀다(의도적 시험 변경, PT3-E 와 FX2 블록 사이)
  check('LK-S8a13 applyJB1Gates 정의 1곳 · 호출은 적재 시 1곳(인자 없음) · jb1Applied 가드 · 관문 꺼지면 돌아감', J1S > W15E && J1E > J1S && SRC.split('function applyJB1Gates(').length - 1 === 1 && SRC.split('\napplyJB1Gates();').length - 1 === 1 && /if \(jb1Applied\) return false;\s*jb1Applied = true;\s*if \(!G\.again && !G\.wait\) return true;/.test(SRC.slice(J1S, J1E)));
  const PHS = SRC.indexOf('function applyPT3HGates('), PHE = SRC.indexOf('\napplyPT3HGates();', PHS);   // 2026-12-23 PT3-H r2(루카 요청 '상층 이레귤러 해결 의뢰'): upperBoss 관문이 켜질 때만 pt3h_upper_irregular 를 넣는 적재 시 1회 반영 함수(pt3hApplied 가드)도 뺀다(의도적 시험 변경, 파일 끝 PT3-H 블록)
  check('LK-S8a10 applyPT3HGates 정의 1곳 · 호출은 적재 시 1곳(인자 없음) · pt3hApplied 가드 · 관문 upperBoss 일 때만 사건 추가', PHS > W15E && PHE > PHS && SRC.split('function applyPT3HGates(').length - 1 === 1 && SRC.split('\napplyPT3HGates();').length - 1 === 1 && /if \(pt3hApplied\) return false;\s*pt3hApplied = true;\s*if \(G\.upperBoss\) \{/.test(SRC.slice(PHS, PHE)));
  const PES = SRC.indexOf('function applyPT3EGates('), PEE = SRC.indexOf('\napplyPT3EGates();', PES);   // 2026-12-24 PT3-E 학구 진로(루카 "지금 설계만 있고 구현 전인 것들 전부 구현해 주세요"): academy 관문이 켜질 때만 진학 카드 조건을 고치고 학구 사건을 넣는 적재 시 1회 반영 함수도 뺀다(의도적 시험 변경, PT3-B 블록 앞)
  check('LK-S8a12 applyPT3EGates 정의 1곳 · 호출은 적재 시 1곳(인자 없음) · pt3eApplied 가드 · 관문 academy 꺼지면 EVENTS 를 건드리기 전에 돌아감', PES > W15E && PEE > PES && PEE < PHS && SRC.split('function applyPT3EGates(').length - 1 === 1 && SRC.split('\napplyPT3EGates();').length - 1 === 1 && /if \(pt3eApplied\) return false;\s*pt3eApplied = true;/.test(SRC.slice(PES, PEE)) && !/EVENTS/.test(SRC.slice(PES, SRC.indexOf('if (!G.academy) return true;', PES))) && SRC.indexOf('if (!G.academy) return true;', PES) < PEE);
  const P4S = SRC.indexOf('function applyPT4Gates('), P4E = SRC.indexOf('\napplyPT4Gates();', P4S);   // 2026-12-23 PT4(루카 플레이 피드백 '주신에 따라 다를 것 같아요'): travelPermit 관문이 켜질 때만 travel_offer 선택지를 바꾸는 적재 시 1회 반영 함수도 뺀다(의도적 시험 변경, PT3-B 블록 앞)
  check('LK-S8a11 applyPT4Gates 정의 1곳 · 호출은 적재 시 1곳(인자 없음) · pt4Applied 가드 · 관문 travelPermit 일 때만 반영', P4S > W15E && P4E > P4S && P4E < PHS && SRC.split('function applyPT4Gates(').length - 1 === 1 && SRC.split('\napplyPT4Gates();').length - 1 === 1 && /if \(pt4Applied\) return false;\s*pt4Applied = true;\s*if \(!G\.travelPermit\) return true;/.test(SRC.slice(P4S, P4E)));
  const code = cut(cut(cut(cut(cut(cut(cut(cut(cut(cut(cut(cut(SRC, PHS, PHE), P4S, P4E), J1S, J1E), PES, PEE), W15S, W15E), SCS, SCE), WBS, WBE), HGS, HGE), LGS, LGE), BFS, BFE), B2S, B2E), P3S, P3E).split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
  check('LK-S8a 게임 코드에 EVENTS 수정(대입·push·splice) 없음(승인된 적재 시 반영 함수 applyP3N1Gates 본문 제외)', !/\bEVENTS\s*=[^=]|\bEVENTS\.(push|splice|pop|shift|unshift)\(|\bEVENTS\[[^\]]+\]\s*=[^=]|\.cond\s*=[^=]/.test(code));
  const snapCalls = code.split('\n').filter(l => /eventCondSnapshot\(/.test(l) && !/function eventCondSnapshot/.test(l));
  check('LUCK-16 eventCondSnapshot 호출은 nextYear ⑩ 의 EVENTS 조건 1곳뿐', snapCalls.length === 1 && /eventCondSnapshot\(e\.cond\)/.test(snapCalls[0]), snapCalls);
  const showCalls = code.split('\n').filter(l => /\bshowEvent\(/.test(l) && !/function showEvent/.test(l));
  // F1D4A P-8(사용자 결정 2026-11-30, DECISION_LOG v32) 의도적 시험 변경: nextYear 의 P-8 결정 카드 표시 2곳(showEvent(falnaOfferEvent()))을 허용한다. 그 사건은 조건이 없는 system 사건이라 조건 스냅숏 경로를 우회하지 않는다(아래 LUCK-19a2)
  const showOther = showCalls.filter(l => !/showEvent\(falnaOfferEvent\(\)\)/.test(l));
  check('LUCK-19a showEvent 호출은 nextYear 의 후보 경로 1곳 + P-8 결정 카드 2곳뿐', showOther.length === 1 && /return showEvent\(e\)/.test(showOther[0]) && showCalls.length === 3, showCalls);
  check('LUCK-19a2 falna_offer 는 cond 없는 system 사건', (() => { const T = makeCtx(); const e = T.G("EVENTS.find(x => x.id === 'falna_offer')"); return !!e && e.system === true && !('cond' in e); })());
  const ny = code.slice(code.indexOf('function nextYear'), code.indexOf('function nextYear') + 6000);
  const iPick = ny.indexOf('getRandomItemByWeight([...pool'), iRe = ny.indexOf('eventCondSnapByCand.get(e)'), iShow = ny.indexOf('return showEvent(e)');
  check('LUCK-19b 순서: ⑩ 후보 추첨 → ⑫ 스냅숏 재검사 → showEvent', iPick > 0 && iRe > iPick && iShow > iRe);
  check('LUCK-19c ⑫ 재검사는 원본 e.cond 를 읽지 않음', !/match\(e\.cond/.test(ny));
});

// ── cec18a9 ChatGPT 1차 반려 보완(LUCK-20): null 프로토타입 원본 거부(다른 realm 우회 차단) ─────────────────
test('LUCK-20 null 프로토타입 원본(같은 realm·다른 realm)은 최상위·값 위치 모두 거부, 정상 리터럴은 통과', () => {
  const T = makeCtx(); const s = life(T); const b = snap(s), c0 = T.calls();
  T.ctx.__xNull = vm.runInNewContext("const o = Object.create(null); o.cage = [0, 99]; o"); // 다른 realm 의 null 프로토타입(최상위)
  T.ctx.__xNullMin = vm.runInNewContext("const m = Object.create(null); m.power = 1; m");    // 다른 realm 의 null 프로토타입(min 값)
  check('LUCK-20a 다른 realm null 프로토타입 최상위 거부', T.G('eventCondSnapshot(__xNull).ok') === false);
  check('LUCK-20b 다른 realm null 프로토타입 min 값 거부', T.G('eventCondSnapshot({ min: __xNullMin }).ok') === false);
  check('LUCK-20c 같은 realm null 프로토타입 최상위 거부(realm 구별 불가 입력)', T.G("eventCondSnapshot(Object.assign(Object.create(null), { age: [1, 2] })).ok") === false);
  check('LUCK-20d 같은 realm null 프로토타입 max 값 거부', T.G("eventCondSnapshot({ max: Object.assign(Object.create(null), { bond: 5 }) }).ok") === false);
  check('LUCK-20e 대조: 같은 내용의 리터럴은 통과', T.G("eventCondSnapshot({ age: [1, 2], max: { bond: 5 }, min: { power: 1 } }).ok") === true);
  check('LUCK-20f 스냅숏 출력(null 프로토타입)을 다시 넣으면 거부(입력·출력 구분)', T.G("eventCondSnapshot(eventCondSnapshot({ age: [1, 2] }).snap).ok") === false);
  check('LUCK-20g 검사 중 S·난수 불변', snap(s) === b && T.calls() === c0);
});
test('LUCK-20h 다른 realm null 프로토타입 조건 사건은 nextYear 후보 제외·진단 1회', () => {
  const T = makeCtx(); const s = life(T);
  T.ctx.__xNull = vm.runInNewContext("const o = Object.create(null); o.age = [0, 200]; o");
  T.G("EVENTS.push({ id: '__luck20', w: 100000, cond: __xNull, text: 't', choices: [{ t: 'a', fx: {} }] })");
  let shown = 0; for (let i = 0; i < 6; i++) { T.G('nextYear()'); if (T.S().currentEventId === '__luck20' || T.S().eventCounts.__luck20) shown++; if (T.G('S.pendingFollowup') || T.G('progressHalted')) break; T.G("$('choices').innerHTML = ''"); }
  check('LUCK-20h', shown === 0 && fdiag(T, 'event_cond_malformed').filter(d => d.eventId === '__luck20').length === 1, fdiag(T, 'event_cond_malformed'));
});

R.finish('eventcond_test');
