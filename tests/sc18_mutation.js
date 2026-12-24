// #18 특별 진로 변이 시험: 게임 사본(임시 폴더)의 #18 코드에 결함을 하나씩 넣고 sc18_test 가 기대한 항목에서 실패하는지 본다. 판정기는 w3b4_mutation 과 같다.
// 사용: node tests/sc18_mutation.js — 모든 변이가 '잡힘'이고 대조 변이가 '오류'면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const T = 'sc18_test', F = 'script.js';
const MUT = [
  ['SCM1 관문 하나 꺼짐', T, F, 'const SC_GATES = { officer: true, branch: true };', 'const SC_GATES = { officer: true, branch: false };', ['SC-0a']],   // 2026-12-14 #18 활성화(루카 카드) 의도적 시험 변경: 디스크 기본이 켬 → 변이는 하나를 끈다
  ['SCM2 해마다 판정에 난수', T, F, "const lv = Number(S.level) || 0, A = SC_DATA.officer", "const lv = (Number(S.level) || 0) + (Math.random() < 0 ? 1 : 0), A = SC_DATA.officer", ['SC-0b']],
  ['SCM3 꺼져도 감싸기', T, F, '    if (SC_GATES.officer || SC_GATES.branch) {\n        const y0', '    if (true) {\n        const y0', ['SC-0c', 'SC-1c']],
  ['SCM4 간부 수락이 레벨을 올림', T, F, 'm.role = O.kind; m.roleAt = S.age;', 'm.role = O.kind; m.roleAt = S.age; S.level = S.level + 1;', ['SC-0d', 'SC-3d']],
  ['SCM5 원정 지휘 직업 조건 빠짐', T, F, "age: [16, 70], job: ['adventurer'], flags: ['falna', 'sc_officer']", "age: [16, 70], flags: ['falna', 'sc_officer']", ['SC-2b']],
  ['SCM6 훈련 사건이 던전 지역', T, F, "b4_sc_officer_duty: { gate: 'officer', area: ['surface']", "b4_sc_officer_duty: { gate: 'officer', area: ['dungeon']", ['SC-2b']],
  ['SCM7 member 조건 확장 안 함', T, F, 'if (SC_GATES.officer) for (const e of EVENTS) {', 'if (false) for (const e of EVENTS) {', ['SC-2d']],
  ['SCM8 간부 던전 진입 막힘', T, F, "|| (SC_GATES.officer && SC_DATA.memberRoles.includes((openMembershipOf(s) || {}).role)));", '|| false);', ['SC-0f', 'SC-3c']],
  ['SCM9 레벨 조건 빠짐', T, F, "if (role === 'member' && lv >= A.minLevel && ", "if (role === 'member' && ", ['SC-3f']],
  ['SCM10 사양해도 다시 묻기', T, F, "(O.kind === 'officer' ? st.offAsked : st.capAsked).push(O.mid);", '', ['SC-3e', 'SC-3g']],
  ['SCM11 대형 파밀리아 단장 허용', T, F, "noCaptain: Object.freeze(['loki', 'freya', 'ganesha', 'hephaestus', 'ares'])", "noCaptain: Object.freeze(['loki', 'freya', 'ganesha', 'hephaestus'])", ['SC-4c']],
  ['SCM12 소속 바뀌어도 제안 유지', T, F, "if (st.offer && (!m || m.id !== st.offer.mid || S.job !== 'adventurer')) {", 'if (false) {', ['SC-4e']],
  ['SCM13 탈퇴 뒤에도 간부 표지', T, F, "scFlag('sc_officer', !!m && adv && (role === 'officer' || role === 'captain'));", "if (m && adv && (role === 'officer' || role === 'captain')) scFlag('sc_officer', true);", ['SC-4d']],
  ['SCM14 갈래 근속 문턱 빠짐', T, F, '|| S.age - S.jobSince < SC_DATA.branchMinYears ', '', ['SC-5a']],
  ['SCM15 갈래가 직급 마지막을 안 봄', T, F, '|| R.rank !== N.length - 1 ', '', ['SC-5a']],
  ['SCM16 전직해도 갈래 유지', T, F, "if (st.branch && (st.branch.job !== job || st.branch.since !== S.jobSince)) {", 'if (false) {', ['SC-5d']],
  ['SCM17 상인 갈래 발리스 문턱 낮춤', T, F, "if (job === 'merchant') return v >= 10000;", "if (job === 'merchant') return v >= 1000;", ['SC-5a']],
  ['SCM18 조사 고정(로서)', T, F, "return b ? `${b.name}${josa(b.name, '으로로')}서 ${b.work}` : e.text;", "return b ? `${b.name}로서 ${b.work}` : e.text;", ['SC-5g']],
  ['SCM19 문구에 원작 인물', T, F, "work: '바벨 매장에 낼 작품을 벼렸다.'", "work: '츠바키와 함께 바벨 매장에 낼 작품을 벼렸다.'", ['SC-0e']],
  ['SCM20 수락이 직업을 바꿈', T, F, "st.branch = { id: D.id, job, since: S.jobSince, at: S.age };", "st.branch = { id: D.id, job, since: S.jobSince, at: S.age }; S.job = 'merchant';", ['SC-0d', 'SC-5f']],
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
// 2026-12-07 W-2 ChatGPT 1차 수정 3: 종료 코드만 보지 않는다. '잡힘'은 다음을 모두 만족할 때만이다.
//   ① 시험 프로세스가 정상 종료(타임아웃 · 신호 · spawn 오류 없음) · 종료 코드 정확히 1
//   ② 마지막 RESULT 줄이 'RESULT: FAIL n/m (<시험 이름>)' 형식
//   ③ 예외로 끝난 시험 블록 없음('— 예외' 줄 없음)
//   ④ 그 변이에서 기대한 항목(expect 목록) 중 하나 이상이 FAIL
// ①~③ 위반은 '오류'(시험 실행 자체의 문제), ④만 어긋나면 '놓침(기대 밖 항목만 실패)'으로 따로 센다. 둘 다 이 시험의 실패다.
function judge([name, test, file, from, to, expect]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sc18mut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { fs.rmSync(dir, { recursive: true, force: true }); return { verdict: '오류', line: `${name}: 오류 — 치환 대상 ${n}회` }; }
  fs.writeFileSync(p, src.replace(from, () => to));
  const r = spawnSync(process.execPath, [path.join(__dirname, test + '.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8', timeout: 900000 });
  const outText = String(r.stdout || ''), lines = outText.split('\n').filter(Boolean);
  const last = lines.length ? lines[lines.length - 1] : '';
  const resOk = new RegExp('^RESULT: FAIL \\d+/\\d+ \\(' + test + '\\)$').test(last);
  const fails = lines.filter(l => l.startsWith('FAIL ')).map(l => l.slice(5).split(/[\s—]/)[0]);
  const exc = lines.some(l => l.startsWith('FAIL ') && / — 예외 /.test(l));
  const hit = expect.filter(id => fails.includes(id));
  let verdict, why = '';
  if (r.error || r.signal || r.status === null) { verdict = '오류'; why = `프로세스 이상(${r.error ? r.error.code || r.error.message : 'signal ' + r.signal})`; }
  else if (r.status !== 1) { verdict = '오류'; why = `종료 코드 ${r.status}`; }
  else if (!resOk) { verdict = '오류'; why = `마지막 RESULT 형식 아님: ${last.slice(0, 80)}`; }
  else if (exc) { verdict = '오류'; why = '예외로 끝난 시험 블록 있음'; }
  else if (!hit.length) { verdict = '놓침'; why = `기대 항목 ${expect.join('·')} 통과, 실패 = ${fails.join('·') || '-'}`; }
  else verdict = '잡힘';
  const line = `${name}: ${verdict} — ${last} · 기대 ${expect.join('·')} · 실패한 기대 항목 ${hit.join('·') || '-'} · 종료 코드 ${r.status}${why ? ' · ' + why : ''}`;
  fs.rmSync(dir, { recursive: true, force: true });
  return { verdict, line };
}
let caught = 0, errors = 0;
for (const m of MUT) { const { verdict, line } = judge(m); if (verdict === '잡힘') caught++; else if (verdict === '오류') errors++; console.log(`${verdict === '잡힘' ? 'PASS' : 'FAIL'} ${line}`); }
// 판정기 자체 확인(대조 변이, 합계에 넣지 않음): 불러올 때 예외를 던지면 '잡힘'이 아니라 '오류'여야 한다.
const control = judge(['CTRL 불러올 때 예외(판정기 확인용)', 'sc18_test', 'script.js', 'let scApplied = false;', "let scApplied = false; throw new Error('CTRL');", ['SC-1a']]);
const controlOk = control.verdict === '오류';
console.log(`${controlOk ? 'PASS' : 'FAIL'} 판정기 대조 — ${control.line} (기대: 오류)`);

const allOk = caught === MUT.length && controlOk;
console.log(`RESULT: ${allOk ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (sc18_mutation) 오류 ${errors} · 판정기 대조 ${controlOk ? '통과' : '실패'}`);
process.exitCode = allOk ? 0 : 1;
