// F1D4A N3-b — 층 자격 조건 floorReach 시험(D-N3B r3 §2·§2a·§3a·§6·§6a, 사용자 결정 2026-11-29 N3-6·T2·12·13·11).
// 표기: [합성] 상태·데이터 주입, [정적] 소스·데이터 검사, [변이] 격리 사본 소스 치환(lib_f1_ctx patch). 실제 생애 결과는 p1_verify·48k 에서 따로 보고한다.
// 사용: node tests/n3b_test.js — 실패 1건 이상이면 종료 코드 1.
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const { makeCtx, makeReporter, setAge, snap, GAME_ROOT } = require('./lib_f1_ctx.js');
const { P3N1_OFF: P3N1_ONLY_OFF } = require('./lib_p3n1_approved.js');
const { C8_OFF } = require('./lib_c8_approved.js');   // C8 2단계 활성화(사용자 결정 2026-12-05) 의도적 시험 변경: 활성화 전 기준과 비교할 때 C8 관문도 끈 사본을 쓴다
const P3N1_OFF = P3N1_ONLY_OFF.concat(C8_OFF).concat(require('./lib_b2_gates.js').B2_OFF).concat(require('./lib_b2f_gates.js').B2F_OFF).concat(require('./lib_b2h_gates.js').B2H_OFF).concat(require('./lib_w3b4_gates.js').W3B4_OFF).concat(require('./lib_sc18_gates.js').SC18_OFF).concat(require('./lib_w15_gates.js').W15_OFF).concat(require('./lib_pt3_gates.js').PT3_ALL_OFF);   /* 2026-12-21 PT3 활성화(루카 카드 '넷 다 켜고 기준선 갱신') 의도적 시험 변경: 활성화 전 기준과의 대조는 PT3 관문 4개도 끈 사본 */   /* 2026-12-18 W15 활성화(루카 카드 "1·2단계 함께 켜고 기준선 갱신") 의도적 시험 변경: W15 관문(w15_irregular 사건 · high_excelia 문구)도 끈 사본으로 대조 */   /* 2026-12-14 #18 활성화(루카 카드 "켜고 기준선 갱신") 의도적 시험 변경: SC 관문도 끈 사본으로 대조 */   /* 2026-12-11 W3 · B4 · A2 활성화(루카 카드 "둘 다 켜고 기준선 한 번 갱신") 의도적 시험 변경: W3 · B4 · B2M 도 끈 사본으로 대조 */   // 2026-12-10 B2H 활성화(루카 승인 2026-12-10 "승인합니다", ChatGPT B2H QA2 1차 통과 뒤) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조에 B2H 도 끈 사본
//   // 2026-12-08 B2 4개 활성화(루카 결정 카드) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조에 B2 도 끈 사본 ·   // P3/N1 묶음 2 · 3 · 4 활성화(사용자 승인 2026-12-04, ChatGPT 1차 QA1b 확인 뒤) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조는 관문을 끈 사본으로 한다   // 2026-12-09 B2F 가족 3개 활성화(루카 사전 승인) 의도적 시험 변경: 활성화 전 기준과의 비교 사본에서 가족 관문도 끔(B2F_OFF)
const R = makeReporter(); const { check, test } = R;
const T1 = ['mid_floor_expedition', 'deep_floor_survey'];
const DUN17 = ['dive1', 'routine', 'minotaur', 'expedition', 'xenos', 'purple_moth', 'high_excelia', 'guild_advisor', 'encounter_goliath', 'find_grimoire',
  'daedalus_orb', 'floor_boss_upper', 'mid_floor_expedition', 'deep_floor_survey', 'floor_lord_hunt', 'legend_clash', 'supporter_route'];
const fam = (T, id) => T.G('gachaData').familias.find(f => f.id === id);
// [합성] 상태: 직업·팔나·소속 역할·deepestFloor. 공통: 오라리오 · 나이 25 · Lv 5 · power 60
function mk(T, { job = 'adventurer', falna = 'active', familia = 'loki', role = 'member', d = 0, level = 5, loc = 'orario' } = {}) {
  T.G('startLife()'); const s = T.S(); setAge(s, 25); s.job = job; s.level = level; s.power = 60; s.hp = 100;
  s.flags = s.flags.filter(f => f !== 'falna'); s.familia = null; s.familiaHistory = []; s.falnaHistory = [];
  if (falna === 'active') { s.familia = fam(T, familia); s.familiaHistory = [{ id: 1, familiaId: familia, label: s.familia.label, joinedAt: 15, leftAt: null, leftReason: null, role, falnaAt: 15 }]; s.nextMembershipId = 2; s.flags.push('falna'); }
  if (falna === 'sealed') s.falnaHistory = [{ familiaId: 'loki', from: 15, to: 20 }];
  s.falnaState = T.G('deriveFalnaState()'); s.falnaHolder = T.G('deriveFalnaHolder()');
  s.location = { regionId: loc, since: 0 }; s.deepestFloor = d;
  return s;
}
// 사건 경로: nextYear 후보 필터와 같은 함수 순서(eventCondSnapshot → match). 선택지 경로: choiceMatch / choiceVerdict.
const evPath = (T, condSrc) => T.G(`(() => { const e = { id: '__n3b', cond: ${condSrc} }; const cs = eventCondSnapshot(e.cond); return cs.ok && match(cs.snap, e); })()`);
const chPath = (T, condSrc) => T.G(`choiceMatch(${condSrc})`);
const chVerdict = (T, condSrc) => T.G(`choiceVerdict({ label: 'x', text: 'x', cond: ${condSrc} }, { id: '__n3b' }).ok`);
const diag = T => T.G('floorDiagLog.map(x => x.kind + ":" + x.condEventId)');

// ═════════ RF-9 두 경로 같은 판정 ═════════
test('RF-9 [합성] { floorReach: { min: 13 } } 사건 경로·선택지 경로(choiceMatch·choiceVerdict) × deepestFloor 12·13·14', () => {
  for (const [d, want] of [[12, false], [13, true], [14, true], [0, false], [18, true]]) {
    const T = makeCtx(); mk(T, { d });
    const r = [evPath(T, '{ floorReach: { min: 13 } }'), chPath(T, '{ floorReach: { min: 13 } }'), chVerdict(T, '{ floorReach: { min: 13 } }')];
    check(`RF-9 d=${d} → ${want} (사건·선택지·verdict)`, r.every(x => x === want), r);
  }
});

// ═════════ RF-9b 데이터 차이 = 대상 2건의 floorReach 만 ═════════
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
test('RF-9b [정적] e6f8a51(N3-a) 대비: 대상 2건 사건 cond 는 floorReach {min:13} 추가뿐, 승인된 문구 3값(N3C·A3·A4) 외 EVENTS·EVENT_AREA·선택지 바이트 동일', () => {
  let B; try {
    const txt = execFileSync('git', ['show', 'e6f8a51:events.js'], { cwd: GAME_ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
    const dataTxt = execFileSync('git', ['show', 'e6f8a51:data.js'], { cwd: GAME_ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
    const c = { console }; vm.createContext(c); vm.runInContext(dataTxt, c); vm.runInContext(txt + '\n;globalThis.__E = EVENTS; globalThis.__A = EVENT_AREA;', c); B = { E: c.__E, A: c.__A };
  } catch (e) { check('RF-9b 기준 읽기(git 이력 필요)', false, String(e.message)); return; }
  const T = makeCtx({ patch: P3N1_OFF }); const EV = T.G('EVENTS');
  // F1D4A P-8(2026-11-30) 의도적 시험 변경: 승인된 새 사건 2건(falna_offer · falna_request)과 그 EVENT_AREA 항목만 비교에서 뺀다(tests/lib_p8_approved.js)
  check('RF-9b 승인된 P-8 사건 2건이 정확히 승인 값(맨 끝)', p8Ok(EV, T.G('EVENT_AREA')));
  // F1D4A N4-4c(2026-11-30) 의도적 시험 변경: 승인된 새 사건 temperament 와 그 EVENT_AREA 항목만 비교에서 뺀다(tests/lib_n4c_approved.js)
  check('RF-9b 승인된 N4-4c 사건이 정확히 승인 값', n4cOk(EV, T.G('EVENT_AREA')));
  check('RF-9b 승인된 P3/N1 묶음 1 문구 5값이 정확히 승인 값', b1Ok(EV));
  check('RF-9b 승인된 C8 마검 문구가 정확히 승인 값', c8tEvOk(EV));
  check('RF-9b 승인된 한국어판 표기가 정확히 승인 값', koEvOk(EV));
  check('RF-9b 승인된 CANON r8 문구가 정확히 승인 값', r8EvOk(EV));
  // 2026-12-23 theology 공개 강의 문구 정정(루카 카드, 결과 불변) 의도적 시험 변경: 승인 값 확인 뒤 되돌려 비교(tests/lib_theology_text.js)
  check('RF-9b 승인된 theology 공개 강의 문구 3값이 정확히 승인 값', require('./lib_theology_text').thOk(EV));
  const EVr = require('./lib_theology_text').stripTh(revertTxtN3cA34(stripA1(stripN4C(stripP8(stripR8Ev(stripKoEv(stripC8T(stripB1(EV)))))))));
  check('RF-9b 승인된 A1 선택지 [2]·[3] 이 정확히 승인 값', a1Ok(EV));
  check('RF-9b 승인된 문구 3값(N3C·A3·A4)이 정확히 새 값', txtN3cA34Ok(EV));
  const diffIds = EVr.filter((e, i) => JSON.stringify(e) !== JSON.stringify(B.E[i])).map(e => e.id);
  check('RF-9b 달라진 사건 = 대상 2건', diffIds.join() === T1.join(), diffIds);
  check('RF-9b 대상 2건: floorReach 를 빼면 동일 · 키 순서 외 다른 차이 0', T1.every(id => { const a = EV.find(e => e.id === id), b = B.E.find(e => e.id === id); const c = { ...a.cond }; delete c.floorReach;
    return JSON.stringify({ ...a, cond: undefined }) === JSON.stringify({ ...b, cond: undefined }) && JSON.stringify(Object.keys(c).sort().map(k => [k, c[k]])) === JSON.stringify(Object.keys(b.cond).sort().map(k => [k, b.cond[k]])); }));
  check('RF-9b EVENT_AREA 동일(승인된 P-8 2건 제외)', JSON.stringify(stripN4CArea(stripP8Area(T.G('EVENT_AREA')))) === JSON.stringify(B.A));
});

// ═════════ RF-9c 비정상 값 · 특수 객체(M-1) ═════════
test('RF-9c [합성] floorReachOk 직접 + 두 경로: 비정상·특수 객체 fail-closed · getter 호출 0 · 예외 0', () => {
  const T = makeCtx(); mk(T, { d: 13 });
  const ok = src => { let r, err = null; try { r = T.G(`floorReachOk(${src}, { id: '__n3b' })`); } catch (e) { err = String(e.message); } return { r, err }; };
  const nullProto = "Object.assign(Object.create(null), { min: 13 })";
  check('RF-9c ① null 프로토타입 직접 → 참(F1a 허용)', ok(nullProto).r === true);
  check('RF-9c ① null 프로토타입 원본 · 사건 경로 → 거짓(LUCK-20 기존 형식 경계) · 진단 event_cond_malformed', T.G(`(() => { const e = { id: '__n3bnp', cond: { floorReach: ${nullProto} } }; const cs = eventCondSnapshot(e.cond); return cs.ok; })()`) === false);
  check('RF-9c ① null 프로토타입 원본 · 선택지 경로 → 스냅숏 뒤 참', chPath(T, `{ floorReach: ${nullProto} }`) === true);
  T.G('var __gc = 0');
  const cases = [
    ['② 상속 min 만', "Object.create({ min: 13 })"],
    ['③ min getter', "Object.defineProperty({}, 'min', { get() { __gc++; return 13; }, enumerable: true })"],
    ['④ 비열거 자체 추가 키', "Object.defineProperty({ min: 13 }, 'x', { value: 1, enumerable: false })"],
    ['⑤ 서술자 조회 예외(Proxy)', "new Proxy({ min: 13 }, { getOwnPropertyDescriptor() { throw new Error('gopd'); } })"],
    ['⑤b 프로토타입 조회 예외(Proxy)', "new Proxy({ min: 13 }, { getPrototypeOf() { throw new Error('gpo'); } })"],
    ['⑥ 숫자', '13'], ['⑥ 배열', '[13]'], ['⑥ null', 'null'], ['⑥ {min:0}', '{ min: 0 }'], ['⑥ {min:1.5}', '{ min: 1.5 }'], ["⑥ {min:'13'}", "{ min: '13' }"],
    ['⑥ {min:13,max:20}', '{ min: 13, max: 20 }'], ['⑥ Symbol 키 추가', "Object.assign({ min: 13 }, { [Symbol('s')]: 1 })"], ['⑥ 빈 객체', '{}'], ['⑥ 2^53', '{ min: 2 ** 53 }'],
    ['⑥ 클래스 인스턴스', '(() => { class F { constructor() { this.min = 13; } } return new F(); })()'],
  ];
  for (const [label, src] of cases) {
    const d = ok(src); const ev = (() => { try { return evPath(T, `{ floorReach: ${src} }`); } catch (e) { return 'throw'; } })(); const ch = (() => { try { return chPath(T, `{ floorReach: ${src} }`); } catch (e) { return 'throw'; } })();
    check(`RF-9c ${label} → 직접·사건·선택지 모두 거짓 · 예외 0`, d.err === null && d.r === false && ev === false && ch === false, { d, ev, ch });
  }
  check('RF-9c ③ getter 호출 0', T.G('__gc') === 0, T.G('__gc'));
  const before = snap(T.S()); ok('{ min: 0 }'); check('RF-9c S 쓰기 0', snap(T.S()) === before);
});

// ═════════ RF-9d F2a 범위 한정 · F2b 진단 ═════════
// 2026-12-21 PT3 활성화 의도적 시험 변경: PT3-B timeline 이 xenos 에도 floorReach {min:13} 을 더하므로, N3-b 대상 2건 설계 검사는 PT3_GATES 만 끈 사본에서 한다(xenos 조건은 pt3b_test · pt3_on_browser_test 가 본다)
test('RF-9d [합성] floorReach 없는 조건은 deepestFloor 를 읽지 않음 · 있을 때만 상태 검사 · 진단 생애당 (종류, 사건) 1회', () => {
  const T = makeCtx({ patch: require('./lib_pt3_gates.js').pt3OffPatch(['PT3_GATES']) }); mk(T, { d: 13 });
  T.G("var __dr = 0; Object.defineProperty(S, 'deepestFloor', { get() { __dr++; return 13; }, configurable: true, enumerable: true })");
  const evs = T.G('EVENTS').filter(e => !T1.includes(e.id));
  for (const e of evs) T.G(`(() => { const e = EVENTS.find(x => x.id === ${JSON.stringify(e.id)}); const cs = eventCondSnapshot(e.cond); if (cs.ok) match(cs.snap, e); })()`);
  check(`RF-9d ① 비대상 사건 ${evs.length}건 판정 → deepestFloor 읽기 0 · 층 진단 0`, T.G('__dr') === 0 && T.G('floorDiagLog.length') === 0, { reads: T.G('__dr'), diag: diag(T) });
  T.G("delete S.deepestFloor; S.deepestFloor = 'bad'");
  const r1 = evPath(T, '{ floorReach: { min: 13 } }'), r2 = evPath(T, '{ floorReach: { min: 13 } }'), r3 = chPath(T, '{ floorReach: { min: 13 } }');
  check('RF-9d ② floorReach 있음 + deepestFloor 비정상 → 거짓 · 진단 1(같은 사건 반복·선택지 경로 포함)', !r1 && !r2 && !r3 && JSON.stringify(diag(T)) === '["deepest_floor_invalid_at_cond:__n3b","deepest_floor_invalid_at_cond:null"]', diag(T));
  T.G("S.deepestFloor = 13"); evPath(T, '{ floorReach: { min: 0 } }'); evPath(T, '{ floorReach: { min: 0 } }');
  check('RF-9d ③ 형식 오류 진단도 (종류, 사건) 1회', diag(T).filter(x => x.startsWith('floor_reach_cond_malformed:__n3b')).length === 1, diag(T));
  T.G('startLife()'); mk(T, { d: 'bad' }); evPath(T, '{ floorReach: { min: 13 } }');
  check('RF-9d ④ 새 생애에서 중복 방지 집합 초기화(다시 1회 기록)', diag(T).filter(x => x === 'deepest_floor_invalid_at_cond:__n3b').length === 2, diag(T));
});

// ═════════ RF-9m 경로별 계측(M-5) ═════════
// 계측 래퍼: 원래 함수를 그대로 호출하고 반환값을 그대로 돌려준다. 기록은 S 밖 배열 push 만(난수·S 쓰기 0).
const PROBE = `var __pr = [], __path = null, __cond = null;
var __ecs = eventCondSnapshot; eventCondSnapshot = function (c) { const r = __ecs.apply(this, arguments); if (c === __cond) __pr.push({ p: 'P0', path: __path, orig: c.floorReach, got: r && r.ok ? r.snap.floorReach : null }); return r; };
var __ccn = choiceCondNormalize; choiceCondNormalize = function (c) { const r = __ccn.apply(this, arguments); if (c === __cond) __pr.push({ p: 'P1', path: __path, orig: c.floorReach, got: r ? r.floorReach : null }); return r; };
var __mt = match; match = function (c, e) { const r = __mt.apply(this, arguments); if (__cond && c && Object.prototype.hasOwnProperty.call(c, 'floorReach') && (e ? e.id === '__n3b' : __path === 'choice')) __pr.push({ p: 'P2', path: __path, fr: c.floorReach, r }); return r; };
var __fro = floorReachOk; floorReachOk = function (v, e) { const r = __fro.apply(this, arguments); if (__cond && (e ? e.id === '__n3b' : __path === 'choice')) __pr.push({ p: 'P3', path: __path, v, r }); return r; };`;
function runPaths(T, d) {
  mk(T, { d });
  // 사건 경로: 실제 nextYear 후보 필터를 쓴다(합성 사건 __n3b, w 0 — 추첨 결과와 무관하게 필터가 조건을 판정한다)
  T.G(`__cond = { age: [0, 200], floorReach: { min: 13 } }; if (!EVENTS.some(e => e.id === '__n3b')) EVENTS.push({ id: '__n3b', w: 0, cond: __cond, text: '합성', choices: [{ label: 'x', text: 'x', fx: {} }] }); else EVENTS.find(e => e.id === '__n3b').cond = __cond;`);
  T.G("__path = 'event'; S.pendingFollowup = null; $('choices').innerHTML = ''; try { nextYear(); } catch (e) {}");
  T.G("__path = 'choice'; var __chr = choiceMatch(__cond);");
  const pr = T.G('__pr.splice(0)'); const orig = T.G('__cond.floorReach');
  return { pr, orig, ch: T.G('__chr') };
}
function classify({ pr, orig }) {
  const v = new Set();
  for (const path of ['event', 'choice']) {
    const P = k => pr.filter(x => x.path === path && x.p === k);
    const src = P(path === 'event' ? 'P0' : 'P1')[0];
    const p2 = P('P2')[0], p3 = P('P3')[0];
    if (src && src.got === orig) v.add('R1-생성누락:' + path);
    if (src && src.got && src.got !== orig && p2 && p2.fr === orig) v.add('R2-전달누락:' + path);
    if (p2 && p2.fr !== orig && p3 && p3.v !== p2.fr) v.add('R3-분기인수:' + path);
    if (path === 'choice' && src && src.got === null) v.add('정규화거부:choice');
    if (!p3 && p2) v.add('P3없음:' + path);
  }
  return [...v].sort();
}
const MUT = {
  m0: [],
  m1: [['script.js', "CHOICE_COND_KEYS.push('floorReach');", '']],
  m2: [['script.js', "    if ('floorReach' in n) { const f = choiceSnapshot(n.floorReach); if (!f) return null; n.floorReach = f; }", '']],
  m3: [['script.js', 'try { const n = choiceCondNormalize(c); return n !== null && match(n, e); }', 'try { const n = choiceCondNormalize(c); return n !== null && match(c, e); }']],
  m4: [['script.js', "    if (Object.prototype.hasOwnProperty.call(c, 'floorReach')) { if (!floorReachOk(c.floorReach, event)) return false; }", '']],
  m5: [['script.js', 'function floorReachOk(v, event) {\n    let need;', 'function floorReachOk(v, event) {\n    try { return S.deepestFloor >= v.min; } catch (e) { return false; }\n    let need;']],
  m6: [['script.js', 'return match(cs.snap, e) && visibleChoices(e).length > 0;', 'return match(e.cond, e) && visibleChoices(e).length > 0;']],
};
test('RF-9m [변이·계측] P0~P3 경로별 계측으로 m1~m6 이 깨는 계약을 구분 · m0 위반 0', () => {
  const res = {};
  for (const [id, patch] of Object.entries(MUT)) {
    const out = {};
    for (const d of [12, 13]) { const T = makeCtx({ patch }); T.G(PROBE); const r = runPaths(T, d); out['d' + d] = { cls: classify(r), ev: (r.pr.find(x => x.path === 'event' && x.p === 'P2') || {}).r, ch: r.ch }; }
    // J4 직접 검사: 비정상 원본(getter)을 floorReachOk 에 넣는다
    { const T = makeCtx({ patch }); mk(T, { d: 13 }); T.G('var __gc2 = 0'); out.j4 = T.G("floorReachOk(Object.defineProperty({}, 'min', { get() { __gc2++; return 1; }, enumerable: true }), { id: '__n3b' })"); out.j4getter = T.G('__gc2'); }
    res[id] = out;
  }
  const J = x => JSON.stringify(x);
  check('RF-9m0 원본: 위반 0 · d12 두 경로 거짓 · d13 두 경로 참 · J4 거짓', res.m0.d12.cls.length === 0 && res.m0.d13.cls.length === 0 && res.m0.d12.ev === false && res.m0.d12.ch === false && res.m0.d13.ev === true && res.m0.d13.ch === true && res.m0.j4 === false && res.m0.j4getter === 0, res.m0);
  check('RF-9m1 J2(선택지 키 미등록): d13 사건 참 · 선택지 거짓(판정 갈림) · 정규화 거부만', res.m1.d13.ev === true && res.m1.d13.ch === false && J(res.m1.d13.cls) === J(['정규화거부:choice']), res.m1);
  check('RF-9m2 J3 생성 누락: 판정 결과는 원본과 같음 · 계측 R1(선택지)만', res.m2.d13.ev === true && res.m2.d13.ch === true && res.m2.d12.ch === false && J(res.m2.d13.cls) === J(['R1-생성누락:choice']), res.m2);
  check('RF-9m3 J3 전달 누락: 판정 결과는 같음 · 계측 R2(선택지)만', res.m3.d13.ch === true && res.m3.d12.ch === false && J(res.m3.d13.cls) === J(['R2-전달누락:choice']), res.m3);
  check('RF-9m4 J1 분기 누락: d12 에서도 두 경로 참 · P3 없음', res.m4.d12.ev === true && res.m4.d12.ch === true && J(res.m4.d12.cls) === J(['P3없음:choice', 'P3없음:event']), res.m4);
  check('RF-9m5 J4 검사 누락: 계측 위반 0(경로 정상) · 비정상 원본 직접 입력이 참 · getter 호출', J(res.m5.d13.cls) === '[]' && res.m5.j4 === true && res.m5.j4getter > 0, res.m5);
  check('RF-9m6 사건 경로 스냅숏 우회: 판정 결과는 같음 · 계측 R2(사건)만', res.m6.d13.ev === true && res.m6.d12.ev === false && J(res.m6.d13.cls) === J(['R2-전달누락:event']), res.m6);
});
test('RF-9m-NI [합성] 계측 래퍼 비간섭: 반환값·판정·nextYear 진행(S·난수)이 계측 없는 문맥과 같음', () => {
  const A = makeCtx({ seed: 4242 }), B = makeCtx({ seed: 4242 }); B.G(PROBE);
  const conds = ['{ floorReach: { min: 13 } }', '{ floorReach: { min: 1 } }', '{ floorReach: { min: 0 } }', '{ age: [0, 200] }', '{ floorReach: 13 }'];
  const out = []; for (const d of [0, 12, 13, 30]) for (const c of conds) { mk(A, { d }); mk(B, { d }); B.G(`__cond = null`); out.push([evPath(A, c) === evPath(B, c), chPath(A, c) === chPath(B, c)]); }
  check('RF-9m-NI 판정 결과 동일(조건 5 × 상태 4 × 두 경로)', out.every(x => x[0] && x[1]));
  // 같은 시드로 같은 절차를 밟아 nextYear 를 5회 진행: S 전체·난수 호출 수 동일(B 는 계측 대상 사건 활성)
  for (const T of [A, B]) { mk(T, { d: 13 }); }
  B.G(`__cond = { age: [0, 200], floorReach: { min: 13 } }`);
  const ca0 = A.calls(), cb0 = B.calls();
  for (let i = 0; i < 5; i++) for (const T of [A, B]) T.G("S.pendingFollowup = null; $('choices').innerHTML = ''; try { nextYear(); } catch (e) {}");
  check('RF-9m-NI nextYear 5회 뒤 S 동일 · 난수 호출 수 동일', snap(A.S()) === snap(B.S()) && A.calls() - ca0 === B.calls() - cb0, [A.calls() - ca0, B.calls() - cb0]);
  { const T = makeCtx(); mk(T, { d: 13 }); const raw = T.G('(() => { const c = { floorReach: { min: 13 } }; const r = eventCondSnapshot(c); return r; })()');
    T.G(PROBE); const wr = T.G('(() => { const c = { floorReach: { min: 13 } }; return eventCondSnapshot(c); })()');
    check('RF-9m-NI 래퍼는 원래 반환 객체를 그대로 돌려줌(형태 동일)', JSON.stringify(raw) === JSON.stringify(wr) && T.G('(() => { const c = { floorReach: { min: 13 } }; const r1 = __ecs(c); return typeof r1.ok; })()') === 'boolean'); }
});

// ═════════ RF-19 선언 데이터 스키마(M-6) ═════════
function rf19(roots, sources, ctxProto) {
  const v = []; const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const ALLOWED = /^EVENTS\[(\d+)\]\.cond\.floorReach$/;
  const found = [];
  const walk = (val, p, seen) => { if (!val || (typeof val !== 'object' && typeof val !== 'function') || seen.has(val)) return; seen.add(val);
    for (const k of Reflect.ownKeys(val)) { if (typeof k !== 'string') continue; const d = Object.getOwnPropertyDescriptor(val, k); const kp = Array.isArray(val) && /^\d+$/.test(k) ? `${p}[${k}]` : `${p}.${k}`; if (k === 'floorReach') found.push([kp, d]); if (d && 'value' in d) walk(d.value, kp, seen); } };
  for (const [name, val] of Object.entries(roots)) walk(val, name, new Set());
  const hit = [];
  for (const [p, d] of found) {
    const m = ALLOWED.exec(p); if (!m) { v.push('위치 ' + p); continue; }
    const e = roots.EVENTS[+m[1]]; hit.push(e.id);
    if (!T1.includes(e.id)) v.push('비대상 ' + e.id);
    if (!(Array.isArray(roots.EVENT_AREA[e.id]) && roots.EVENT_AREA[e.id].includes('dungeon'))) v.push('비 dungeon ' + e.id);
    const x = d && d.value;
    const okShape = d && 'value' in d && d.enumerable && x && typeof x === 'object' && Object.getPrototypeOf(x) === ctxProto && Object.getOwnPropertySymbols(x).length === 0
      && JSON.stringify(Object.getOwnPropertyNames(x)) === '["min"]' && (() => { const md = Object.getOwnPropertyDescriptor(x, 'min'); return md.enumerable && 'value' in md && md.value === 13; })();
    if (!okShape) v.push('형식·값 ' + e.id);
  }
  if (JSON.stringify(hit.sort()) !== JSON.stringify([...T1].sort())) v.push('대상 누락 ' + JSON.stringify(hit));
  for (const [file, text] of Object.entries(sources)) {
    // PT3-B 의도적 시험 변경(2026-12-20): 파일 끝 PT3-B 블록(관문 PT3_GATES.timeline, 기본 꺼짐)은 켤 때만 제노스 조건에 floorReach 를 넣는다 → 그 블록 줄은 허용. 꺼짐 상태의 선언 데이터 검사(대상 · 값)는 그대로.
    const pt3L = file === 'script.js' ? text.slice(0, Math.max(0, text.indexOf('// PT3-B(2026-12-20'))).split('\n').length : Infinity, pt3On = text.includes('// PT3-B(2026-12-20');
    text.split('\n').forEach((l, i) => { if (!l.includes('floorReach')) return;
      if (file === 'script.js' && pt3On && i + 1 >= pt3L) return;
      const okLine = file === 'script.js' && (/F1D4A N3-b/.test(l) || /^\s*\/\/ /.test(l) || /floorReachOk\(|floorCondDiag|floor_reach_cond_malformed/.test(l));
      if (!okLine) v.push(`소스 ${file}@${i + 1}`); });
  }
  return v;
}
const SRC = ['script.js', 'core/aging.js', 'core/growth.js', 'core/relations.js', 'core/items.js', 'core/recruit.js', 'core/lineage.js'];
const srcs = () => Object.fromEntries(SRC.map(f => [f, fs.readFileSync(path.join(GAME_ROOT, f), 'utf8')]));
// 2026-12-21 PT3 활성화 의도적 시험 변경: PT3-B timeline 이 xenos 에도 floorReach {min:13} 을 더하므로, N3-b 대상 2건 설계 검사는 PT3_GATES 만 끈 사본에서 한다(xenos 조건은 pt3b_test · pt3_on_browser_test 가 본다)
test('RF-19 [정적] 선언 데이터(로드 직후 EVENTS·EVENT_AREA·다른 루트)와 소스 문자열: 위반 0, 변이 검출', () => {
  const T = makeCtx({ patch: require('./lib_pt3_gates.js').pt3OffPatch(['PT3_GATES']) }); const proto = T.G('Object.getPrototypeOf({})');
  const roots = () => ({ EVENTS: T.G('EVENTS'), EVENT_AREA: T.G('EVENT_AREA'), MODS: T.G('MODS'), gachaData: T.G('gachaData'), FAMILIA_BIAS: T.G('FAMILIA_BIAS'), FOLLOWUP_KINDS: T.G('FOLLOWUP_KINDS') });
  check('RF-19 실제 선언 데이터 위반 0', rf19(roots(), srcs(), proto).length === 0, rf19(roots(), srcs(), proto));
  const mut = (label, code, srcEdit) => { const M = makeCtx(); M.G(code || ''); const p2 = M.G('Object.getPrototypeOf({})');
    const r = { EVENTS: M.G('EVENTS'), EVENT_AREA: M.G('EVENT_AREA'), MODS: M.G('MODS'), gachaData: M.G('gachaData'), FAMILIA_BIAS: M.G('FAMILIA_BIAS'), FOLLOWUP_KINDS: M.G('FOLLOWUP_KINDS') };
    const s = srcs(); if (srcEdit) srcEdit(s); check('RF-19 변이 ' + label + ' → 검출', rf19(r, s, p2).length > 0, rf19(r, s, p2)); };
  mut('선택지 cond 에 floorReach', "EVENTS.find(e => e.id === 'dive1').choices[0].cond = { floorReach: { min: 1 } }");
  mut('비대상 사건 cond', "EVENTS.find(e => e.id === 'routine').cond.floorReach = { min: 13 }");
  mut('비 dungeon 사건 cond', "EVENTS.find(e => e.id === 'free_supporter_route').cond.floorReach = { min: 13 }");
  mut('값 문자열', "EVENTS.find(e => e.id === 'mid_floor_expedition').cond.floorReach = { min: '13' }");
  mut('값 다름(14)', "EVENTS.find(e => e.id === 'deep_floor_survey').cond.floorReach = { min: 14 }");
  mut('추가 키', "EVENTS.find(e => e.id === 'deep_floor_survey').cond.floorReach = { min: 13, max: 20 }");
  mut('접근자', "Object.defineProperty(EVENTS.find(e => e.id === 'deep_floor_survey').cond, 'floorReach', { get() { return { min: 13 }; }, enumerable: true })");
  mut('대상 누락', "delete EVENTS.find(e => e.id === 'deep_floor_survey').cond.floorReach");
  mut('gachaData 하위', "gachaData.items[0].floorReach = 1");
  mut('fx 안', "EVENTS.find(e => e.id === 'dive1').choices[0].fx.floorReach = { min: 1 }");
  mut('소스: core 에 floorReach 문자열', null, s => { s['core/items.js'] += '\nconst __x = { floorReach: 1 };\n'; });
});

// ═════════ RF-20 AND 독립 판정 ═════════
test('RF-20 [합성] 대상 2건: 다른 조건 모두 참일 때 deepestFloor 0 거짓 · 13 참 / 다른 조건 하나라도 거짓이면 13 이어도 거짓', () => {
  const m = (T, id) => T.G(`(() => { const e = EVENTS.find(x => x.id === '${id}'); const cs = eventCondSnapshot(e.cond); return cs.ok && match(cs.snap, e); })()`);
  for (const id of T1) {
    const T = makeCtx();
    mk(T, { d: 0 }); const a0 = m(T, id); mk(T, { d: 13 }); const a13 = m(T, id);
    check(`RF-20 ${id} d0 거짓 · d13 참`, a0 === false && a13 === true, [a0, a13]);
    for (const [label, st] of [['직업 farmer', { job: 'farmer' }], ['팔나 none', { falna: 'none' }], ['위치 melen', { loc: 'melen' }], ['레벨 1', { level: 1 }], ['팔나 sealed', { falna: 'sealed' }]]) {
      mk(T, { d: 13, ...st }); check(`RF-20 ${id} ${label} + d13 → 거짓`, m(T, id) === false);
    }
  }
});

// ═════════ RF-21 노출 차단 조합(M-4) ═════════
// 2026-12-21 PT3 활성화 의도적 시험 변경: PT3-B timeline 이 xenos 에도 floorReach {min:13} 을 더하므로, N3-b 대상 2건 설계 검사는 PT3_GATES 만 끈 사본에서 한다(xenos 조건은 pt3b_test · pt3_on_browser_test 가 본다)
test('RF-21 [합성] 상태 조합 C1~C8 × deepestFloor 0·13: 17건 노출, D-2 는 C4 만, deepestFloor 13 이 노출을 늘리는 경우는 대상 2건(C8)뿐', () => {
  const T = makeCtx({ patch: require('./lib_pt3_gates.js').pt3OffPatch(['PT3_GATES']) });
  const hit = () => DUN17.filter(id => T.G(`(() => { const e = EVENTS.find(x => x.id === '${id}'); const cs = eventCondSnapshot(e.cond); return cs.ok && match(cs.snap, e); })()`));
  const C = [
    ['C1 비모험자(farmer) + 팔나 active(member)', { job: 'farmer' }, []],
    ['C2 모험자 + 팔나 none', { falna: 'none' }, []],
    ['C3 모험자 + 팔나 sealed', { falna: 'sealed' }, []],
    ['C4 서포터 + 팔나 active + member', { job: 'supporter' }, ['supporter_route']],
    ['C5 서포터 + 팔나 active + 비member(protected)', { job: 'supporter', familia: 'demeter', role: 'protected' }, []],
    ['C6 서포터 + 팔나 none', { job: 'supporter', falna: 'none' }, []],
    ['C7 서포터 + 팔나 sealed', { job: 'supporter', falna: 'sealed' }, []],
  ];
  for (const [label, st, want] of C) for (const d of [0, 13]) { mk(T, { d, ...st }); const h = hit();
    check(`RF-21 ${label} · d${d} → ${want.join(',') || '0건'}`, JSON.stringify(h) === JSON.stringify(want), h); }
  mk(T, { d: 0 }); const h0 = hit(); mk(T, { d: 13 }); const h13 = hit();
  check('RF-21 C8 모험자 + active + member: d0 → d13 에서 늘어난 사건 = 대상 2건 · 줄어든 사건 0 · supporter_route 0', JSON.stringify(h13.filter(x => !h0.includes(x)).sort()) === JSON.stringify([...T1].sort()) && h0.every(x => h13.includes(x)) && !h13.includes('supporter_route'), { h0, h13 });
});

// ═════════ RF-22 판정 전용 ═════════
test('RF-22 [합성] 조건 판정 전후 S 깊은 비교 차이 0 · 난수 호출 0 · 화면 변경 0', () => {
  const T = makeCtx(); mk(T, { d: 13 }); const b = snap(T.S()), c0 = T.calls(), dom = T.dom();
  for (const src of ['{ floorReach: { min: 13 } }', '{ floorReach: { min: 99 } }', '{ floorReach: { min: 0 } }']) { evPath(T, src); chPath(T, src); chVerdict(T, src); }
  for (const id of T1) T.G(`(() => { const e = EVENTS.find(x => x.id === '${id}'); const cs = eventCondSnapshot(e.cond); return match(cs.snap, e); })()`);
  check('RF-22', snap(T.S()) === b && T.calls() === c0 && T.dom() === dom, { calls: T.calls() - c0 });
});

R.finish('n3b_test');
