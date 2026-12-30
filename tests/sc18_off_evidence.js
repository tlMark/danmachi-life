// #18 관문 꺼짐 근거(ChatGPT SC18 1차 보류 1항, 2026-12-14): 세 사본을 같은 시드로 생애 끝까지 돌려 비교한다(Mock DOM, 실제 버튼 click · nextYear, 상태 주입 없음).
//   BASE = main 1f6c609(#18 코드가 들어가기 전) · CUR = 작업 트리(SC_GATES 꺼짐) · NOBLK = 작업 트리에서 #18 블록을 최소 대체로 지운 사본.
// 비교 항목(시드마다): ① 난수 호출 수 ② 난수 소비 순서 — 호출마다 '부른 함수 이름'(스택 첫 game.js 프레임) 열의 해시 ③ 난수 값 열 해시
//   ④ 생애 끝 S 전체(snap) 해시 ⑤ 화면 DOM 해시. ②는 줄 번호가 아니라 함수 이름으로 본다(블록 삽입으로 줄 번호가 달라지기 때문).
// '결과 동일'(④⑤)과 '난수 소비 동일'(①②③)을 따로 판정한다.
// 사용: node tests/sc18_off_evidence.js [BASE 폴더] — BASE 폴더 기본값은 환경 변수 SC18_BASE_ROOT. 없으면 BASE 비교는 건너뛰고 그렇게 적는다.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { makeCtx, makeReporter, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const BASE = process.argv[2] || process.env.SC18_BASE_ROOT || '';
const SEEDS = Number(process.env.SC18_SEEDS || 16), STEPS = Number(process.env.SC18_STEPS || 900);
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const BLK = (() => { const a = JS.indexOf('// ── #18 특별 진로'); const b = JS.indexOf('\n// ── ', a + 10); return a < 0 ? '' : JS.slice(a, b > a ? b : undefined); })();
// 2026-12-14 #18 활성화(루카 카드 "켜고 기준선 갱신") 의도적 시험 변경: 디스크 관문은 켬 → CUR 는 작업 트리에 관문만 끈 패치(lib_sc18_gates.js SC18_OFF)를 적용한 사본이다(꺼진 코드 경로의 결과 불변 근거는 그대로 유지).
const { SC18_OFF } = require('./lib_sc18_gates.js');
// 2026-12-15 팔나 I0 활성화(루카 요청) 의도적 시험 변경: BASE(1f6c609)는 팔나 I0 꺼짐 구성이므로 CUR · NOBLK 사본에도 팔나 I0 관문을 끈 패치(lib_falnai0_gates.js FI0_OFF)를 함께 적용한다. #18 꺼진 경로 대조의 뜻은 그대로.
const { FI0_OFF } = require('./lib_falnai0_gates.js');
// 2026-12-16 W-4 활성화(0ecc2e2) · #15 활성화(fb714ac) 의도적 시험 변경: BASE(1f6c609)에는 W-4 · #15 코드가 없으므로 CUR · NOBLK 사본에서 두 관문도 끈다(W-4 켜짐은 S.w4Known · 기록 줄을 더해 E-3 이 15/16 으로 실패 — CI 49699679129 · 49702698703).
const gateOff = (re, to) => { const m = JS.match(re) || []; if (m.length !== 1) throw new Error('관문 줄 1회 일치 아님: ' + re); return m[0] === to ? [] : [['script.js', m[0], to]]; };
const LATER_OFF = gateOff(/const W4_GATES = \{[^}]*\};/g, 'const W4_GATES = { list: false };').concat(gateOff(/const HS15_GATES = \{[^}]*\};/g, 'const HS15_GATES = { skip: false };'), gateOff(/const W14_GATES = \{[^}]*\};/g, 'const W14_GATES = { gender: false };'), gateOff(/const W15_GATES = \{[^}]*\};/g, 'const W15_GATES = { record: false, narrative: false, table: false, hazard: false };'));   // 2026-12-17 W14 활성화: 끈 패치 추가 · 2026-12-18 W15 활성화: 끈 패치 추가(의도적 시험 변경)
// 2026-12-21 PT3 활성화(루카 카드 '넷 다 켜고 기준선 갱신') 의도적 시험 변경: BASE(1f6c609)에는 PT3 관문이 없으므로 CUR · NOBLK 사본에서 PT3 관문 4개도 끄고(lib_pt3_gates PT3_ALL_OFF), 같은 때 더한 사건 밖 랭크업 줄 출처 꼬리표(표시 전용, S14-9)도 되돌린다(lib_pt3_approved PT3_LINES 마지막 줄). CI 50778929974 에서 E-3 7/16 · E-4 8/16.
LATER_OFF.push(...require('./lib_pt3_gates.js').PT3X_OFF, ...require('./lib_pt3_approved.js').PT3_LINES.slice(-1).map(([a, b]) => ['script.js', a, b]));
LATER_OFF.push(...require('./lib_pt3e_approved.js').pt3eOff());   // 2026-12-25 PT3-E 활성화: 학구 블록은 BASE 에 없으므로 되돌려 비교(의도적 시험 변경)
LATER_OFF.push(...require('./lib_pt4_approved.js').pt4Off(), ...require('./lib_theology_text.js').thOff());   // 2026-12-23 PT4(루카 플레이 피드백) 의도적 시험 변경: 연장자 · 승진 화면 문구(표시 전용)는 BASE(1f6c609)에 없으므로 PT4 블록을 되돌려 비교. CI 51345932845 에서 E-3 1/16 · E-4 16/16(난수 같음, 문구만 다름).
LATER_OFF.push(...require('./lib_el_approved.js').elOff());   // 2026-12-24 EL(루카 플레이 피드백, 표시 전용 글) 의도적 시험 변경: EL 블록을 되돌려 비교(E-3 화면 글자 대조)
LATER_OFF.push(...require('./lib_pt56_gates.js').PT56_OFF);   // 2026-12-25 PT5 · PT6 활성화 의도적 시험 변경: BASE 에 없는 두 관문을 끄고 비교
const NOBLK = [['script.js', BLK, 'const SC_GATES = { officer: false, branch: false };\nconst SC_DATA = { memberRoles: [] };\nfunction scGradeEntries() { return {}; }\n']];
const h = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
function run(opts, seed) {
  const T = makeCtx(Object.assign({ seed }, opts));
  const M = T.G('Math'), orig = M.random; const sites = crypto.createHash('sha256'), vals = crypto.createHash('sha256'); let n = 0; const siteCount = {};
  M.random = function () {
    const v = orig.call(M); n++;
    const fr = (new Error().stack || '').split('\n').slice(2).find(l => l.includes('game.js')) || '';
    const m = fr.match(/at (?:new )?([^\s(]+) \(/); const site = m ? m[1] : '(anon)';
    sites.update(site + '\n'); vals.update(String(v) + '\n'); siteCount[site] = (siteCount[site] || 0) + 1;
    return v;
  };
  T.G('startLife()');
  for (let i = 0; i < STEPS && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) bs[0].click(); else T.G('nextYear()'); }
  return { calls: n, sites: sites.digest('hex').slice(0, 16), vals: vals.digest('hex').slice(0, 16), S: h(snap(T.S())), dom: h(T.dom()), age: T.G('S.age'), cause: T.G('S.cause'), siteCount };
}
const env = `node ${process.version} · ${process.platform} · seeds 1..${SEEDS} · steps ≤ ${STEPS}`;
console.log('ENV ' + env + ' · CUR=' + ROOT + ' · BASE=' + (BASE || '(없음)'));
check('E-0 #18 블록 찾음 · 끈 사본 패치(디스크 켬 → 끔) 1개', BLK.length > 3000 && (/const SC_GATES = \{ officer: false, branch: false \};/.test(JS) ? SC18_OFF.length === 0 : SC18_OFF.length === 1 && SC18_OFF[0][2] === 'const SC_GATES = { officer: false, branch: false };'));
const rows = []; let sameResCN = 0, sameRngCN = 0, sameResCB = 0, sameRngCB = 0, totalCalls = 0;
for (let seed = 1; seed <= SEEDS; seed++) {
  const C = run({ patch: SC18_OFF.concat(FI0_OFF, LATER_OFF) }, seed), N = run({ patch: NOBLK.concat(FI0_OFF, LATER_OFF) }, seed), B = BASE ? run({ root: BASE }, seed) : null;
  const rCN = C.S === N.S && C.dom === N.dom, gCN = C.calls === N.calls && C.sites === N.sites && C.vals === N.vals;
  const rCB = B ? C.S === B.S && C.dom === B.dom : null, gCB = B ? C.calls === B.calls && C.sites === B.sites && C.vals === B.vals : null;
  if (rCN) sameResCN++; if (gCN) sameRngCN++; if (rCB) sameResCB++; if (gCB) sameRngCB++; totalCalls += C.calls;
  rows.push({ seed, age: C.age, cause: C.cause, calls: [C.calls, N.calls, B ? B.calls : '-'], sites: [C.sites, N.sites, B ? B.sites : '-'], vals: [C.vals, N.vals, B ? B.vals : '-'], S: [C.S, N.S, B ? B.S : '-'], dom: [C.dom, N.dom, B ? B.dom : '-'] });
  console.log(`ROW seed=${seed} age=${C.age} cause=${JSON.stringify(C.cause)} | calls CUR/NOBLK/BASE ${C.calls}/${N.calls}/${B ? B.calls : '-'} | sites ${C.sites}/${N.sites}/${B ? B.sites : '-'} | vals ${C.vals}/${N.vals}/${B ? B.vals : '-'} | S ${C.S}/${N.S}/${B ? B.S : '-'} | dom ${C.dom}/${N.dom}/${B ? B.dom : '-'}`);
  if (seed === 1) console.log('SITES seed=1 CUR ' + JSON.stringify(C.siteCount));
}
check(`E-1 [실제 진행 · 결과] CUR = NOBLK: 생애 끝 S 전체 · 화면 ${sameResCN}/${SEEDS}`, sameResCN === SEEDS);
check(`E-2 [실제 진행 · 난수] CUR = NOBLK: 호출 수 · 소비 순서(부른 함수 열) · 값 열 ${sameRngCN}/${SEEDS}`, sameRngCN === SEEDS);
if (BASE) {
  check(`E-3 [실제 진행 · 결과] CUR = BASE(1f6c609): S 전체 · 화면 ${sameResCB}/${SEEDS}`, sameResCB === SEEDS);
  check(`E-4 [실제 진행 · 난수] CUR = BASE(1f6c609): 호출 수 · 소비 순서 · 값 열 ${sameRngCB}/${SEEDS}`, sameRngCB === SEEDS);
} else console.log('INFO BASE 비교 미실행(폴더 없음)');
console.log(`INFO 전체 난수 호출 ${totalCalls}회(CUR, ${SEEDS}생애)`);
R.finish('sc18_off_evidence');
