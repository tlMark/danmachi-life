// W15 2단계 hazard(applyW15Hazard) 실행 시험 보강 — ChatGPT 1차 검수(2026-12-17 23:02Z, '통과 보류 · 수정 1건')의 요청 5항목.
//   QA-1 hazard 꺼짐(디스크): EVENTS · 사건 조건(match) · getChoiceProbability · apply 가 main c895218(W15 전)과 같은가.
//   QA-2 hazard 켬: 감싸기 · 사건 삽입이 한 번만 일어나는가(같은 문맥에서 다시 실행 · 가드를 풀고 다시 실행 · 여러 생애).
//   QA-3 보정은 세 이레귤러 사건(w15_irregular · minotaur · high_excelia)의 실패 결과에만 걸리는가. 성공 결과 · 다른 사건 · 사건 밖은 그대로인가.
//   QA-4 비모험자 · 팔나 미보유자에게 던전 사건이 보이지 않는가(합성 조건 판정 + 실제 생애 표시 기록).
//   QA-5 w15HazardApplied 가드가 재초기화(새 생애) · 복수 적재(여러 문맥)에서 상태를 오염시키지 않는가.
// 표기: [정적] 소스 · 자료 비교. [합성] startLife() 뒤 상태를 맞추고 함수를 직접 부른다(Mock DOM). [실제 생애] startLife → 첫 버튼 click · nextYear 로 생애 끝까지(Mock DOM, 시드 고정, 주입 없음 — 표시 기록용 showEvent 감시만, 난수 · 상태 불변을 함께 확인).
// 켠 동작은 격리 사본(patch)에서만 본다. 디스크 관문은 모두 꺼짐(QA1 당시). 2026-12-18 활성화 뒤 디스크는 모두 켬 → '꺼짐' 비교는 관문 4개 false 격리 사본(OFFP, 의도적 시험 변경). 실제 Chromium 의 새로고침 · 중복 적재는 w15_hazard_browser_test 가 본다.
// 사용: node tests/w15_hazard_qa1_test.js [BASE 폴더] — BASE 기본값은 환경 변수 W15_BASE_ROOT(main c895218 사본). BASE 가 없으면 QA-1 의 BASE 비교는 FAIL 로 적는다(W15_ALLOW_NO_BASE=1 이면 SKIP).
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, snap, FILES } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const BASE = process.argv[2] || process.env.W15_BASE_ROOT || '';
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const LINE = (JS.match(/const W15_GATES = \{[^}]*\};/g) || [])[0];
const OFF = 'const W15_GATES = { record: false, narrative: false, table: false, hazard: false };';
const onLine = (r, n, t, h) => `const W15_GATES = { record: ${r}, narrative: ${n}, table: ${t}, hazard: ${h} };`;
const gate = (r, n, t, h) => (LINE && LINE !== onLine(r, n, t, h)) ? [['script.js', LINE, onLine(r, n, t, h)]] : [];
const HZ = gate(false, false, false, true), ALL = gate(true, true, true, true);
const OFFP = gate(false, false, false, false);
const PT3X = require('./lib_pt3_gates.js').PT3_ALL_OFF, OFFC = OFFP.concat(require('./lib_pt3_gates.js').PT3X_OFF, require('./lib_pt3e_approved.js').pt3eOff(ROOT), require('./lib_pt4_approved.js').pt4Off(ROOT), require('./lib_theology_text.js').thOff(), require('./lib_pt56_gates.js').PT56_OFF);   // 2026-12-25 PT5 · PT6 활성화(루카 카드 '둘 다 켠다') 의도적 시험 변경: 두 관문도 끈다   // 2026-12-21 PT3 활성화(루카 카드 '넷 다 켜고 기준선 갱신') 의도적 시험 변경: c895218(BASE)과의 생애 대조(QA-1f · g · h)와 QA-4 노출 검사는 PT3 관문 4개도 끈 사본   // 2026-12-18 활성화 뒤 디스크는 모두 켬 → '꺼짐'은 관문 4개 false 격리 사본(의도적 시험 변경)
const ON4 = 'const W15_GATES = { record: true, narrative: true, table: true, hazard: true };';
const IIFE = (JS.match(/\(function applyW15Hazard\(\) \{[\s\S]*?\n\}\)\(\);/) || [])[0] || '';
const IRR = ['w15_irregular', 'minotaur', 'high_excelia'];
const STEPS = 1500;
// 2026-12-24(의도적 시험 변경): theology 문구 정정(루카 카드 "문구만 공개 강의로", 결과 불변)을 승인 값일 때만 옛 문구로 되돌려 c895218 과 비교한다(events.js 3값 · script.js 출처 줄 1곳). 같은 수정이 claude/project-thread-eg5bnz 49ceb5c 에도 있음.
const TH_OFF = require('./lib_theology_text.js').thOff();
const SER = "((x) => JSON.stringify(x, (k, v) => typeof v === 'function' ? 'fn:' + v.toString() : (v === undefined ? '__u' : v)))";
const KEY = T => T.G('JSON.stringify([S.age, +S.physicalAge.toFixed(3), S.level, S.job, S.familia ? S.familia.id : null, Math.round(S.hp * 1000), S.valis, S.bond, S.power, S.cause, S.done, S.eventCounts, S.flags])');
function play(T, onStep) { T.G('startLife()'); for (let i = 0; i < STEPS && !T.G('S.cause'); i++) { if (onStep) onStep(T, i); const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) bs[0].click(); else T.G('nextYear()'); } }
// 표시 기록(감시만): showEvent 를 부를 때의 상태를 남긴다. 기록 함수는 난수를 부르지 않고 S 를 바꾸지 않는다.
const WATCH = `(() => { globalThis.__shown = []; const se0 = showEvent; showEvent = function (e) { try { const a = (EVENT_AREA[e && e.id] || [])[0] || null; __shown.push({ id: e.id, area: a, job: S.job, falna: S.flags.includes('falna'), lh: (S.levelHistory || []).some(h => h && h.kind === 'falna'), fam: !!S.familia, phase: S.phase }); } catch (_) {} return se0.apply(this, arguments); }; return true; })()`;
const careerSet = (T, c) => T.G(`(() => { S.age = 30; S.chronologicalAge = 30; S.phase = 30; S.levelHistory = [{ kind: 'falna', age: ${30 - c} }]; if (!S.flags.includes('falna')) S.flags.push('falna'); globalThis.__H = GameCore.Items.hpCap(S); return true; })()`);   // __H = 체력 상한(apply 가 상한으로 자름)
const hasBase = !!BASE && fs.existsSync(path.join(BASE, 'script.js'));
console.log('ENV ' + JSON.stringify({ node: process.version, root: ROOT, base: BASE || null, hasBase, gateLine: LINE }));

test('QA-0 [정적] 전제', () => {
  check('QA-0a 디스크 관문 = 모두 켬(2026-12-18 활성화)', LINE === ON4, LINE);
  check('QA-0b applyW15Hazard 즉시 실행 블록을 소스에서 1개 찾음', IIFE.length > 300 && (JS.match(/\(function applyW15Hazard\(\)/g) || []).length === 1);
  const gameSrc = FILES.map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
  const refs = gameSrc.split('\n').map(l => l.replace(/\/\/.*$/, '').trimEnd()).filter(l => l.includes('w15HazardApplied'));
  check('QA-0c w15HazardApplied 는 선언 1줄 + 즉시 실행 블록 안 1줄뿐(게임 파일 9개 전체, 다른 곳에서 읽거나 되돌리지 않음)', refs.length === 2 && /^let w15HazardApplied = false;$/.test(refs[0]) && /if \(w15HazardApplied\) return; w15HazardApplied = true;/.test(refs[1]), refs);
  // 2026-12-24(PT3 · PT3-H · theology 와 UI-1 을 합친 판): PT3 변경 · theology 문구도 승인 값일 때만 되돌린 뒤 비교한다(의도적 시험 변경). claude/project-thread-eg5bnz 49ceb5c 와 같은 방식. FX2 블록도 되돌림
  let BACK = JS; for (const [f, x, y] of [...require('./lib_jb1_approved.js').jb1Off(ROOT), ...require('./lib_pt3e_approved.js').pt3eOff(ROOT), ...require('./lib_fx2_approved.js').fx2Off(ROOT), ...require('./lib_pt5_approved.js').pt5Off(ROOT), ...require('./lib_pt4_approved.js').pt4Off(ROOT), ...require('./lib_pt3_approved.js').pt3Off(ROOT), ...TH_OFF])   /* 2026-12-25 PT4 블록도 되돌림 */ if (f === 'script.js') { if (BACK.split(x).length !== 2) throw new Error('되돌림 1회 일치 아님: ' + x.slice(0, 60)); BACK = BACK.replace(x, () => y); }
  { const U1 = require('./lib_ui1_approved.js'), U2 = require('./lib_ui2_approved.js'), sha = t => require('crypto').createHash('sha256').update(t).digest('hex'), s2 = U2.stripUi2Script(require('./lib_lt_r4_approved.js').stripLtR4Script(require('./lib_rn_auto_approved.js').stripRnAutoScript(require('./lib_el_approved.js').stripEl(BACK))));
    check('QA-0e JB1 · PT3-E · EL · PT5 · PT6 · PT4 · PT3 · theology · RN-AUTO · LT-R3/R4 · UI-2 되돌림(의도적 시험 변경) = main 2c5aae8 script.js 와 SHA-256 같음', sha(s2) === U2.UI2_BASE_SHA256);
    check('QA-0d 이어서 UI-1 되돌림(의도적 시험 변경) = main a0f892f script.js 와 SHA-256 같음', sha(U1.stripUi1Script(s2)) === U1.UI1_BASE_SHA256); }
});

test('QA-1 hazard 꺼짐(관문 4개 false 사본, 2026-12-18 활성화 뒤) = main c895218', () => {
  if (!hasBase) { if (process.env.W15_ALLOW_NO_BASE === '1') { console.log('SKIP QA-1 BASE 없음(W15_ALLOW_NO_BASE=1)'); return; } check('QA-1 BASE(main c895218 사본) 있음', false, BASE || '(지정 없음)'); return; }
  const A = makeCtx({ root: BASE }), B = makeCtx({ patch: [...OFFP, ...require('./lib_jb1_approved.js').jb1Off(ROOT), ...require('./lib_el_approved.js').elOff(ROOT), ...require('./lib_pt3e_approved.js').pt3eOff(ROOT), ...require('./lib_fx2_approved.js').fx2Off(ROOT), ...require('./lib_pt5_approved.js').pt5Off(ROOT), ...require('./lib_ui2_approved.js').UI2_OFF, ...require('./lib_ui1_approved.js').UI1_OFF, ...require('./lib_pt2_approved.js').PT2_OFF, ...require('./lib_pt4_approved.js').pt4Off(ROOT), ...require('./lib_pt3_approved.js').pt3Off(ROOT), ...TH_OFF, ...require('./lib_lt_r4_approved.js').ltR4Off(ROOT), ...require('./lib_rn_auto_approved.js').RN_AUTO_OFF] });   // 2026-12-23 UI-1(루카 화면 의견, 표시 전용)도 되돌려 비교(의도적 시험 변경)   // 2026-12-20 PT3(루카 카드) 승인 변경도 되돌려 비교(의도적 시험 변경)   // 2026-12-20 PT-2(루카 카드, 표시 전용) 막대 변경만 되돌려 비교(의도적 시험 변경)
  const cmp = expr => [A.G(expr), B.G(expr)];
  { const [a, b] = cmp(`${SER}(EVENTS)`); check('QA-1a [정적] EVENTS 전체(조건 · 선택지 · 결과 · 함수 소스까지) 같음', a === b, { lenA: a.length, lenB: b.length }); }
  { const [a, b] = cmp(`${SER}([EVENT_AREA, MATCH_KEYS, typeof CHOICE_COND_KEYS === 'undefined' ? null : CHOICE_COND_KEYS])`); check('QA-1b [정적] EVENT_AREA · MATCH_KEYS · CHOICE_COND_KEYS 같음', a === b); }
  const FN = "Object.getOwnPropertyNames(globalThis).filter(k => typeof globalThis[k] === 'function').sort()";
  const fa = JSON.parse(A.G(`JSON.stringify(${FN})`)), fb = new Set(JSON.parse(B.G(`JSON.stringify(${FN})`)));
  const missing = fa.filter(k => !fb.has(k)), diff = fa.filter(k => fb.has(k) && A.G(`String(globalThis[${JSON.stringify(k)}])`) !== B.G(`String(globalThis[${JSON.stringify(k)}])`));
  const added = [...fb].filter(k => !fa.includes(k));
  console.log('INFO QA-1c ' + JSON.stringify({ baseFns: fa.length, curFns: fb.size, added }));
  check('QA-1c [정적] BASE 의 전역 함수 전부가 그대로(소스 문자열 동일 · 빠진 것 없음) — match · getChoiceProbability · apply · applyEffects · showEvent · choose · nextYear · endLife 포함', missing.length === 0 && diff.length === 0 && ['match', 'getChoiceProbability', 'apply', 'applyEffects', 'showEvent', 'choose', 'nextYear', 'endLife', 'u4RenderResult'].every(k => fa.includes(k)), { missing, diff });
  check('QA-1d [정적] 새 전역 함수는 w15 접두 함수뿐', added.length > 0 && added.every(k => /^w15/.test(k)), added);
  { const [a, b] = cmp(`${SER}(Object.fromEntries(Object.entries(TEXT_SOURCE_GRADES).map(([k, v]) => [k, k === 'events' ? Object.fromEntries(Object.entries(v).filter(([id]) => id !== 'w15_irregular')) : v])))`);
    check('QA-1e [정적] #14 출처 표 TEXT_SOURCE_GRADES: w15_irregular 등급 1줄을 빼면 같음(이 1줄은 화면 꼬리표 자료, 사건 목록 · 판정에 안 쓰임)', a === b && B.G("!EVENTS.some(e => e.id === 'w15_irregular')")); }
  // [실제 생애] 30시드: 결과 · 난수 호출 수
  let same = 0; const bad = [];
  for (let k = 0; k < 30; k++) { const seed = 20261104 + k * 7919; const a = makeCtx({ root: BASE, seed }), b = makeCtx({ seed, patch: OFFC }); play(a); play(b); if (KEY(a) === KEY(b) && a.calls() === b.calls()) same++; else bad.push(seed); }
  check('QA-1f [실제 생애] 30시드 생애 결과 · 난수 호출 수 BASE 와 같음', same === 30, bad);
  // [실제 생애 + 탐침] 해마다 사건 조건 판정(match) 결과 목록과 확률 선택지의 getChoiceProbability 값을 BASE 와 비교. 탐침은 난수 0(호출 수로 확인).
  const PROBE = `(() => { const c0 = 0; const ids = EVENTS.filter(e => { try { return match(e.cond || {}, e); } catch (_) { return 'x'; } }).map(e => e.id); const ps = []; for (const e of EVENTS) for (const ch of (e.choices || [])) if (ch && ch.chance) { const s0 = S.currentEventId; S.currentEventId = e.id; ps.push(getChoiceProbability(ch.chance)); S.currentEventId = s0; } return JSON.stringify([ids, ps]); })()`;
  let steps = 0, eq = 0, rngOk = true; const where = [];
  for (let k = 0; k < 12; k++) { const seed = 777 + k * 104729; const a = makeCtx({ root: BASE, seed }), b = makeCtx({ seed, patch: OFFC }); const la = [], lb = [];
    play(a, T => { const c = T.calls(); la.push(T.G(PROBE)); if (T.calls() !== c) rngOk = false; });
    play(b, T => { const c = T.calls(); lb.push(T.G(PROBE)); if (T.calls() !== c) rngOk = false; });
    for (let i = 0; i < Math.max(la.length, lb.length); i++) { steps++; if (la[i] === lb[i]) eq++; else if (where.length < 3) where.push({ seed, i }); } }
  console.log('INFO QA-1g ' + JSON.stringify({ steps, eq }));
  check('QA-1g [실제 생애 + 탐침] 12시드 모든 걸음에서 사건 조건 통과 목록 · 모든 확률 선택지의 성공 확률이 BASE 와 같음 · 탐침 난수 0', steps > 300 && eq === steps && rngOk, { steps, eq, rngOk, where });
  // [합성] 모든 사건 · 모든 선택지의 결과(fx · ok.fx · fail.fx)를 같은 순서로 apply → 매번 S 전체 · 난수 호출 수 비교(신참 1년 상태, 사건 문맥 = 그 사건)
  const APPLY_ALL = `(() => { const out = []; for (const e of EVENTS) for (const ch of (e.choices || [])) { const fxs = [ch && ch.fx, ch && ch.chance && ch.chance.ok && ch.chance.ok.fx, ch && ch.chance && ch.chance.fail && ch.chance.fail.fx]; for (const fx of fxs) { if (!fx || typeof fx !== 'object' || fx.die) continue; S.hp = __H; S.cause = null; S.currentEventId = e.id; try { apply(fx); } catch (err) { out.push('ERR ' + e.id); } S.currentEventId = null; out.push(Math.round(S.hp * 1000) + ':' + S.valis + ':' + S.power + ':' + S.bond); } } return JSON.stringify(out); })()`;
  const a2 = makeCtx({ root: BASE }), b2 = makeCtx({ patch: OFFC }); a2.G('startLife()'); b2.G('startLife()'); careerSet(a2, 1); careerSet(b2, 1);
  const ra = a2.G(APPLY_ALL), rb = b2.G(APPLY_ALL);
  check('QA-1h [합성] 전 사건 · 전 결과 apply 순차 적용: 매 결과 뒤 체력 · 발리스 · 힘 · 인연, 마지막 S 전체, 난수 호출 수 BASE 와 같음', ra === rb && snap(a2.S()) === snap(b2.S()) && a2.calls() === b2.calls(), { n: JSON.parse(ra).length });
});

test('QA-2 hazard 켬: 한 번만 적용', () => {
  const T = makeCtx({ patch: HZ });
  const st0 = JSON.parse(T.G(`JSON.stringify({ applied: w15HazardApplied, n: EVENTS.filter(e => e.id === 'w15_irregular').length, len: EVENTS.length, area: EVENT_AREA.w15_irregular, gpW: /w15HazardStep/.test(String(getChoiceProbability)), apW: /w15HazardStep/.test(String(apply)) })`));
  check('QA-2a 적재 뒤: 가드 true · 사건 1개 · 확률 · 적용 함수가 감싼 함수 1겹', st0.applied === true && st0.n === 1 && st0.gpW && st0.apW && st0.area && st0.area[0] === 'dungeon', st0);
  T.G('globalThis.__gp1 = getChoiceProbability; globalThis.__ap1 = apply; true');
  T.G('startLife()'); careerSet(T, 1);
  const probe = () => JSON.parse(T.G(`(() => { const ch = EVENTS.find(x => x.id === 'minotaur').choices[0].chance; S.currentEventId = null; const p0 = getChoiceProbability(ch); S.currentEventId = 'minotaur'; const p = getChoiceProbability(ch); S.hp = __H; apply(ch.fail.fx); const d = __H - S.hp; S.currentEventId = null; S.hp = __H; return JSON.stringify({ p, p0, d }); })()`));
  const p1 = probe();
  check('QA-2b 1겹 효과: 신참 1년 확률 차 = −0.2 정확히(두 겹이면 −0.4) · 실패 피해 55 → 93(두 겹이면 158)', Math.abs((p1.p0 - p1.p) - 0.2) < 1e-9 && p1.d === 93, p1);
  // 같은 문맥에서 소스의 즉시 실행 블록을 다시 실행(가드 true) → 아무것도 안 바뀜
  T.G(IIFE);
  const st1 = JSON.parse(T.G(`JSON.stringify({ n: EVENTS.filter(e => e.id === 'w15_irregular').length, len: EVENTS.length, gp: getChoiceProbability === __gp1, ap: apply === __ap1 })`));
  check('QA-2c 같은 문맥에서 블록 재실행(가드 true): 사건 수 · EVENTS 길이 · 함수 동일성 그대로', st1.n === 1 && st1.len === st0.len && st1.gp && st1.ap, st1);
  // 변이: 가드를 풀고 다시 실행 → 사건 중복 검사에서 멈추고(예외) 감싸기는 일어나지 않음
  let threw = '';
  try { T.G('w15HazardApplied = false;'); T.G(IIFE); } catch (e) { threw = String(e && e.message || e); }
  const st2 = JSON.parse(T.G(`JSON.stringify({ n: EVENTS.filter(e => e.id === 'w15_irregular').length, len: EVENTS.length, gp: getChoiceProbability === __gp1, ap: apply === __ap1, applied: w15HazardApplied })`));
  check('QA-2d [변이] 가드를 false 로 되돌리고 재실행: "W15: 사건 중복" 예외 · 감싸기 0 · 사건 1개 그대로(두 번째 방어선)', /W15: 사건 중복 w15_irregular/.test(threw) && st2.n === 1 && st2.len === st0.len && st2.gp && st2.ap, { threw, st2 });
  T.G('w15HazardApplied = true;');
  const p2 = probe();
  check('QA-2e 재실행 시도 뒤에도 효과 1겹 그대로(확률 차 −0.2 · 피해 93 — 앞 적용으로 힘이 바뀌어 기준 확률 자체는 다를 수 있음)', Math.abs((p2.p0 - p2.p) - 0.2) < 1e-9 && p2.d === 93, { p1, p2 });
  // 여러 생애(같은 문맥에서 startLife 반복 = 재초기화)
  const U = makeCtx({ seed: 4242, patch: ALL }); U.G('globalThis.__gp1 = getChoiceProbability; globalThis.__ap1 = apply; true');
  const per = [];
  for (let k = 0; k < 4; k++) { play(U); per.push(JSON.parse(U.G(`JSON.stringify({ n: EVENTS.filter(e => e.id === 'w15_irregular').length, gp: getChoiceProbability === __gp1, ap: apply === __ap1, applied: w15HazardApplied, dead: !!S.cause })`))); }
  U.G('startLife()'); careerSet(U, 1);
  const p3 = JSON.parse(U.G(`(() => { const ch = EVENTS.find(x => x.id === 'minotaur').choices[0].chance; S.currentEventId = null; const p0 = getChoiceProbability(ch); S.currentEventId = 'minotaur'; const p = getChoiceProbability(ch); S.hp = __H; apply(ch.fail.fx); const d = __H - S.hp; S.currentEventId = null; return JSON.stringify({ p, d, p0 }); })()`));
  check('QA-2f [실제 생애] 같은 문맥에서 4생애 연속: 매번 사건 1개 · 함수 동일성 · 가드 true · 생애 끝, 그 뒤 효과 1겹(93 · −0.2)', per.every(x => x.n === 1 && x.gp && x.ap && x.applied && x.dead) && p3.d === 93 && Math.abs((p3.p0 - p3.p) - 0.2) < 1e-9, { per, p3 });
});

test('QA-3 보정은 세 이레귤러 사건의 실패 결과에만', () => {
  const ON = makeCtx({ seed: 99, patch: HZ }), OF = makeCtx({ seed: 99, patch: OFFP });
  ON.G('startLife()'); OF.G('startLife()');
  const ids = JSON.parse(ON.G("JSON.stringify(EVENTS.map(e => e.id))"));
  const per = (T, c, evId) => JSON.parse(T.G(`(() => { const e = EVENTS.find(x => x.id === ${JSON.stringify(evId)}); if (!e) return 'null'; const out = []; (e.choices || []).forEach((ch, ci) => {
      const row = { ci }; S.currentEventId = e.id;
      if (ch && ch.chance) { row.p = getChoiceProbability(ch.chance);
        for (const k of ['ok', 'fail']) { const r = ch.chance[k]; if (r && r.fx && !r.fx.die) { S.hp = __H; S.cause = null; const v0 = [S.valis, S.power, S.bond, S.feat]; apply(r.fx); row[k] = { dhp: Math.round((S.hp - __H) * 1000) / 1000, other: [S.valis - v0[0], S.power - v0[1], S.bond - v0[2], (S.feat || 0) - (v0[3] || 0)] }; } } }
      if (ch && ch.fx && !ch.fx.die) { S.hp = __H; S.cause = null; apply(ch.fx); row.fx = Math.round((S.hp - __H) * 1000) / 1000; }
      S.currentEventId = null; out.push(row); }); return JSON.stringify(out); })()`));
  // ① 다른 사건 전부(이레귤러 3개 제외): 신참 1년 · 20년 둘 다, 켬 = 끔
  let others = 0, otherBad = [];
  for (const c of [1, 20]) { careerSet(ON, c); careerSet(OF, c);
    for (const id of ids) { if (IRR.includes(id)) continue; others++; const a = JSON.stringify(per(ON, c, id)), b = JSON.stringify(per(OF, c, id)); if (a !== b && otherBad.length < 5) otherBad.push({ c, id, a, b }); } }
  check(`QA-3a [합성] 이레귤러가 아닌 사건 ${ids.length - IRR.length}개 × 경력 1 · 20년: 성공 확률 · 성공 · 실패 · 직접 결과 모두 켬 = 끔`, others === 2 * (ids.length - IRR.length) && otherBad.length === 0, otherBad);
  // ② 세 이레귤러 사건: 경력 단계별 기대값(실패 결과 hp ≤ −20 만 배율, 성공 결과 · 체력 밖 효과 그대로, 확률은 가감)
  const steps = [[1, -0.2, 1.7], [3, -0.1, 1.3], [10, 0, 1], [20, 0.08, 0.8]], rows = [];
  let okAll = true;
  const fresh = (patch, c) => { const X = makeCtx({ seed: 99, patch }); X.G('startLife()'); careerSet(X, c); return X; };   // 측정마다 새 문맥(앞 측정의 결과가 상태에 쌓이지 않게)
  for (const id of IRR) {
    const ref = per(fresh(HZ, 10), 10, id);   // 10년 = 보정 0 · 배율 1 → 기준
    let refOff = null; if (id !== 'w15_irregular') refOff = per(fresh(OFFP, 10), 10, id);
    if (refOff && JSON.stringify(refOff) !== JSON.stringify(ref)) { okAll = false; rows.push({ id, refMismatch: true, ref, refOff }); }
    for (const [c, dp, m] of steps) { const got = per(fresh(HZ, c), c, id);
      got.forEach((g, i) => { const r = ref[i];
        const expP = r.p === undefined ? undefined : Math.min(0.95, Math.max(0.05, r.p + dp));
        const expFail = r.fail === undefined ? undefined : (r.fail.dhp <= -20 ? Math.round(r.fail.dhp * m) : r.fail.dhp);
        const pOk = r.p === undefined ? g.p === undefined : Math.abs(g.p - expP) < 1e-9;
        const failOk = r.fail === undefined ? g.fail === undefined : (g.fail.dhp === expFail && JSON.stringify(g.fail.other) === JSON.stringify(r.fail.other));
        const okOk = JSON.stringify(g.ok) === JSON.stringify(r.ok), fxOk = g.fx === r.fx;
        if (!(pOk && failOk && okOk && fxOk)) okAll = false;
        rows.push({ id, c, ci: i, p: g.p, fail: g.fail && g.fail.dhp, ok: g.ok && g.ok.dhp, pass: pOk && failOk && okOk && fxOk }); }); } }
  console.log('INFO QA-3b ' + JSON.stringify(rows));
  check('QA-3b [합성] 세 이레귤러 사건 × 경력 1 · 3 · 10 · 20년 × 모든 확률 선택지: 확률 가감 · 실패 피해 배율(hp ≤ −20 만) · 성공 결과 · 체력 밖 효과 · 직접 결과 기대값과 같음', okAll && rows.length >= 3 * 4, rows.filter(r => !r.pass).slice(0, 5));
  // ③ 경계: 사건 문맥 밖 · 다른 사건 문맥 · 실패 결과의 복사본 · 팔나 기록 없음
  careerSet(ON, 1);
  const edge = JSON.parse(ON.G(`(() => { const ch = EVENTS.find(x => x.id === 'minotaur').choices[0].chance, out = {};
      const d = (ctxId, fx) => { S.currentEventId = ctxId; S.hp = __H; apply(fx); S.currentEventId = null; return __H - S.hp; };
      out.noCtx = d(null, ch.fail.fx); out.otherCtx = d('dive1', ch.fail.fx); out.copy = d('minotaur', Object.assign({}, ch.fail.fx)); out.own = d('minotaur', ch.fail.fx);
      const irr = EVENTS.find(x => x.id === 'w15_irregular').choices[1].chance; out.crossIrr = d('minotaur', irr.fail.fx);
      const lh = S.levelHistory; S.levelHistory = []; out.noFalna = d('minotaur', ch.fail.fx); S.currentEventId = 'minotaur'; out.pNoFalna = getChoiceProbability(ch); S.currentEventId = null; out.pNoCtx = getChoiceProbability(ch); S.levelHistory = lh;
      out.undef = (() => { S.currentEventId = 'minotaur'; S.hp = __H; apply(); apply(null); apply(undefined); S.currentEventId = null; return __H - S.hp; })();
      return JSON.stringify(out); })()`));
  check('QA-3c [합성] 경계: 사건 문맥 없음 55 · 다른 사건 문맥 55 · 실패 결과 복사본 55 · 다른 이레귤러 사건의 실패 결과 60 · 팔나 기록 없음 55(확률도 보정 없음) · 자기 실패 결과만 93 · apply() 빈 인자 0', edge.noCtx === 55 && edge.otherCtx === 55 && edge.copy === 55 && edge.crossIrr === 60 && edge.noFalna === 55 && edge.pNoFalna === edge.pNoCtx && edge.own === 93 && edge.undef === 0, edge);
  check('QA-3d [합성] 원본 사건 자료는 그대로(배율은 복사본에만): minotaur 실패 hp −55 · w15_irregular −45/−60', ON.G("EVENTS.find(x => x.id === 'minotaur').choices[0].chance.fail.fx.hp") === -55 && ON.G("JSON.stringify(EVENTS.find(x => x.id === 'w15_irregular').choices.map(c => c.chance.fail.fx.hp))") === '[-45,-60]');
  { const c0 = ON.calls(); careerSet(ON, 1); for (const id of IRR) per(ON, 1, id); check('QA-3e [합성] 보정 계산(세 사건의 확률 · 적용)은 난수 0', ON.calls() === c0, { c0, c1: ON.calls() }); }
});

test('QA-4 비모험자 · 팔나 미보유자 던전 사건 노출 없음', () => {
  // [합성] w15_irregular 사건 조건: 실제 생애에서 조건을 통과한 상태를 찾아, 그 상태에서 한 가지씩 바꿔 본다
  const T = makeCtx({ seed: 20261104, patch: HZ.concat(PT3X) }); let found = null;
  for (let k = 0; k < 40 && !found; k++) { const U = makeCtx({ seed: 20261104 + k * 7919, patch: HZ.concat(PT3X) });
    play(U, X => { if (!found && X.G("(() => { const e = EVENTS.find(x => x.id === 'w15_irregular'); return match(e.cond, e); })()")) found = X; });
    if (found) break; }
  check('QA-4a [실제 생애] 켠 사본에서 w15_irregular 조건을 통과하는 상태를 찾음', !!found);
  if (found) {
    const V = JSON.parse(found.G(`(() => { const e = EVENTS.find(x => x.id === 'w15_irregular'), m = () => match(e.cond, e), out = { base: m(), job: S.job, falna: S.flags.includes('falna') };
        const keep = { job: S.job, flags: S.flags.slice(), phase: S.phase };
        for (const j of ['farmer', 'supporter', 'merchant', 'retired', 'guild_staff', 'smith', 'none']) { S.job = j; out['job_' + j] = m(); } S.job = keep.job;
        S.flags = keep.flags.filter(f => f !== 'falna'); out.noFalna = m(); S.flags = keep.flags.slice();
        S.phase = 12; out.age12 = m(); S.phase = 71; out.age71 = m(); S.phase = keep.phase;
        out.restored = m(); return JSON.stringify(out); })()`));
    const negs = Object.keys(V).filter(k => /^job_|noFalna|age1|age7/.test(k));
    check('QA-4b [합성] 같은 상태에서 직업만 비모험자(7종) · 팔나만 없음 · 몸 나이 12 · 71 → 모두 조건 불통과, 되돌리면 통과', V.base === true && V.restored === true && negs.every(k => V[k] === false), V);
  }
  // [실제 생애] 모든 관문 켬 · hazard 켬 120생애 + 꺼짐 120생애: 화면에 보인 사건마다 표시 순간의 상태 기록
  const tally = { on: { lives: 0, shown: 0, dungeon: 0, irr: 0, w15: 0, bad: [], neverFalnaLives: 0, neverFalnaDungeon: 0 }, off: { lives: 0, shown: 0, dungeon: 0, irr: 0, w15: 0, bad: [], neverFalnaLives: 0, neverFalnaDungeon: 0 } };
  let watchSame = true;
  for (const mode of ['on', 'off']) for (let k = 0; k < 120; k++) {
    const seed = (314159 + k * 15485863) % 2147483647; const U = makeCtx({ seed, patch: mode === 'on' ? ALL : OFFP }); U.G(WATCH); play(U);
    if (k < 6) { const P = makeCtx({ seed, patch: mode === 'on' ? ALL : OFFP }); play(P); if (KEY(P) !== KEY(U) || P.calls() !== U.calls()) watchSame = false; }
    const t = tally[mode], sh = JSON.parse(U.G('JSON.stringify(__shown)')); t.lives++; t.shown += sh.length;
    const everFalna = U.G("(S.levelHistory || []).some(h => h && h.kind === 'falna')");
    if (!everFalna) t.neverFalnaLives++;
    for (const s of sh) {
      if (s.area === 'dungeon') { t.dungeon++; if (!everFalna) t.neverFalnaDungeon++;
        // 2026-12-25 PT3-E 활성화 의도적 시험 변경: 학구 학생의 당일 실습(pt3e_practice) 1건만 예외(루카 결정 카드 2026-12-24 '실습 허용(예외 인정)'). 팔나 · 소속은 그대로 요구한다
        if (!(s.falna && s.lh && (s.job === 'adventurer' || (s.job === 'supporter' && s.fam) || (s.id === 'pt3e_practice' && s.job === 'student' && s.fam)))) t.bad.push({ seed, ...s }); }
      if (IRR.includes(s.id)) { t.irr++; if (!(s.falna && s.lh && s.job === 'adventurer' || s.job === 'supporter' && s.falna && s.fam)) t.bad.push({ seed, irr: 1, ...s }); }
      if (s.id === 'w15_irregular') { t.w15++; if (!(s.falna && s.lh && s.job === 'adventurer' && s.phase >= 13 && s.phase <= 70)) t.bad.push({ seed, w15: 1, ...s }); }
    } }
  console.log('INFO QA-4c ' + JSON.stringify({ on: { ...tally.on, bad: tally.on.bad.length }, off: { ...tally.off, bad: tally.off.bad.length } }));
  check('QA-4c [실제 생애] 표시 감시는 결과 · 난수에 영향 없음(감시 있음/없음 6시드 × 2 같음)', watchSame);
  check('QA-4d [실제 생애] 켬 120생애: 던전 사건 표시 순간 모두 팔나(플래그 · 기록) + 모험자(또는 파밀리아 서포터 · 학구 학생의 당일 실습) · w15_irregular 은 모험자 · 팔나 · 13~70세만 · 팔나 없던 생애의 던전 사건 0', tally.on.shown > 1000 && tally.on.dungeon > 0 && tally.on.bad.length === 0 && tally.on.neverFalnaDungeon === 0 && tally.on.neverFalnaLives > 0, tally.on.bad.slice(0, 3));
  check('QA-4e [실제 생애] 꺼짐 120생애: 같은 기준 위반 0 · w15_irregular 0회', tally.off.bad.length === 0 && tally.off.w15 === 0 && tally.off.neverFalnaDungeon === 0, tally.off.bad.slice(0, 3));
  check('QA-4f [실제 생애] 켬에서 w15_irregular 실제로 1회 이상 표시(시험이 빈 표본이 아님)', tally.on.w15 > 0, tally.on.w15);
});

test('QA-5 가드 · 재초기화 · 복수 적재', () => {
  const a = makeCtx({ patch: HZ }), b = makeCtx({ patch: OFFP }), c = makeCtx({ patch: HZ });
  const st = T => JSON.parse(T.G(`JSON.stringify({ applied: w15HazardApplied, n: EVENTS.filter(e => e.id === 'w15_irregular').length, gpOrig: !/w15HazardStep/.test(String(getChoiceProbability)), apOrig: !/w15HazardStep/.test(String(apply)), area: EVENT_AREA.w15_irregular || null })`));
  const sa = st(a), sb = st(b), sc = st(c);
  check('QA-5a [합성] 한 프로세스에서 켬 → 끔 → 켬 문맥 차례로 적재: 켬 둘은 각각 사건 1 · 감싸기, 끔은 사건 0 · 원래 함수 · 영역 없음(가드는 꺼져도 true — 블록이 실행됐다는 뜻만)', sa.n === 1 && !sa.gpOrig && !sa.apOrig && sc.n === 1 && !sc.gpOrig && sb.n === 0 && sb.gpOrig && sb.apOrig && sb.area === null && sa.applied && sb.applied && sc.applied, { sa, sb, sc });
  const ev0 = a.G(`${SER}(W15_IRREGULAR_EVENT)`);
  a.G("(() => { const e = EVENTS.find(x => x.id === 'w15_irregular'); e.choices[0].chance.fail.fx.hp = -999; e.text = 'X'; return true; })()");
  const ev1 = a.G(`${SER}(W15_IRREGULAR_EVENT)`), evC = c.G(`${SER}(EVENTS.find(x => x.id === 'w15_irregular'))`);
  check('QA-5b [합성] EVENTS 에 넣은 사건은 복사본(p3n1Copy): 넣은 사건을 고쳐도 원본 W15_IRREGULAR_EVENT · 다른 문맥의 사건은 그대로', ev0 === ev1 && /-45/.test(evC) && !/-999/.test(evC));
  const d = makeCtx({ seed: 555, patch: ALL }); d.G('globalThis.__gp1 = getChoiceProbability; true');
  const after = [];
  for (let k = 0; k < 3; k++) { play(d); after.push(d.G('w15HazardApplied === true && getChoiceProbability === __gp1 && EVENTS.filter(e => e.id === "w15_irregular").length === 1')); }
  check('QA-5c [실제 생애] 새 생애 시작(startLife) 3회: 가드 · 감싸기 · 사건 수 그대로(재초기화가 가드를 건드리지 않음)', after.every(Boolean), after);
  // 같은 문맥에 게임 소스를 한 번 더 실행(복수 적재 흉내): 최상위 const/let 재선언으로 즉시 SyntaxError → 아무 문장도 실행되지 않아 상태 그대로
  const e = makeCtx({ patch: HZ }); e.G('globalThis.__gp1 = getChoiceProbability; globalThis.__len = EVENTS.length; true');
  let err = '';
  try { e.G(fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8').replace(LINE, onLine(false, false, false, true))); } catch (x) { err = (x && x.name) + ': ' + (x && x.message); }
  const se = JSON.parse(e.G(`JSON.stringify({ gp: getChoiceProbability === __gp1, len: EVENTS.length === __len, n: EVENTS.filter(x => x.id === 'w15_irregular').length, applied: w15HazardApplied })`));
  check('QA-5d [합성] 같은 문맥에 script.js 재실행: SyntaxError(재선언)로 전체 거부 · 함수 · EVENTS · 가드 그대로', /SyntaxError/.test(err) && se.gp && se.len && se.n === 1 && se.applied, { err, se });
});

R.finish('w15_hazard_qa1_test');
