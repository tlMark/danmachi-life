// B2 관문(시장 · 진학 · 치료 · 올해의 초점) 변이 시험: 게임 사본(임시 폴더)의 B2 코드에 결함을 하나씩 넣고 b2_gates_test 가 실패하는지 본다. 판정기는 w2_luck_mutation 과 같다(2026-12-07 ChatGPT 지적 반영판). 디스크의 게임 파일은 바꾸지 않는다.
// 사용: node tests/b2_gates_mutation.js — 모든 변이가 '잡힘'(기대한 B2G 항목 실패, 예외 · 타임아웃 없음)이면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['BGM1 관문 기본 꺼짐(시장, 2026-12-08 활성화 뒤 반대 방향)', 'b2_gates_test', 'script.js', "const B2_GATES = { market: true,", "const B2_GATES = { market: false,", ['B2G-1a']],
  ['BGM2 확률 보정이 관문을 안 봄', 'b2_gates_test', 'script.js', "if (!B2_GATES.school || !S || !chance", "if (!S || !chance", ['B2G-2c']],
  ['BGM3 초점이 관문을 안 봄', 'b2_gates_test', 'script.js', "if (!B2_GATES.focus || !S || !Number.isInteger(S.age)", "if (!S || !Number.isInteger(S.age)", ['B2G-2b']],
  ['BGM4 보정이 모든 판정에', 'b2_gates_test', 'script.js', "return ch && ch.chance === chance ? B.add : 0;", "return B.add;", ['B2G-5e2']],
  ['BGM5 시장이 비모험자에게도', 'b2_gates_test', 'script.js', "cond: { cage: [15, 70], job: ['adventurer'], locationIn: ['orario'], min: { valis: 2000 } }", "cond: { cage: [15, 70], locationIn: ['orario'], min: { valis: 2000 } }", ['B2G-4c']],
  ['BGM6 초점 시작 나이 0', 'b2_gates_test', 'script.js', "focusFrom: 12,", "focusFrom: 0,", ['B2G-6b']],
  ['BGM7 휴식이 던전을 줄이지 않음', 'b2_gates_test', 'script.js', "if (f === 'rest') return (tags.has('dungeon') ? B2_DATA.focusRestDungeon : 1) * g;", "", ['B2G-6e'], [["const FX2_GATES = { rest: true,", "const FX2_GATES = { rest: false,"]]],   // 2026-12-28 FX2 활성화(의도적 시험 변경): 켜진 휴식은 FX2 가 던전 배율을 직접 정해 원래 줄의 결함이 가려진다 → 원래 줄은 FX2 휴식을 끈 사본에서, 켠 판은 BGM21 에서 본다
  ['BGM21 켠 휴식(FX2)이 던전을 줄이지 않음', 'b2_gates_test', 'script.js', "if (fx2Risky(e)) return B2_DATA.focusRestDungeon * common(e);", "if (fx2Risky(e)) return common(e);", ['B2G-6e']],
  ['BGM8 가중치 연결 빠짐', 'b2_gates_test', 'script.js', " * b2FocusWeight(e) };", " };", ['B2G-1c']],
  ['BGM9 관문 키 검사 빠짐', 'b2_gates_test', 'script.js', "if (!['market', 'school', 'treatment', 'focus'].includes(k) || typeof G[k] !== 'boolean') throw", "if (false) throw", ['B2G-3']],
  ['BGM11 자동 초점이 예전 규칙(모험자 자동 던전)', 'b2_gates_test', 'script.js', "function b2FocusAuto() {   // 자동 초점 = 가중치 보정 없음(루카 2026-12-07 B2-C: 직접 고른 초점만 가중치 적용. 예전 '모험자 자동 던전' 규칙 제거)\n    return null;", "function b2FocusAuto() {\n    if (S.job === 'adventurer' && S.age < 50) return 'dungeon'; return null;", ['B2G-6c2']],
  ['BGM12 치료 회복량 +25 로 되돌림', 'b2_gates_test', 'script.js', "fx: { valis: -1500, hp: 15 } },", "fx: { valis: -1500, hp: 25 } },", ['B2G-5j']],
  ['BGM13 추첨 뒤 자동으로 돌림이 되살아남(FK-1 이전)', 'b2_gates_test', 'script.js', "function b2FocusAfterDraw() { b2FocusRefresh(); }", "function b2FocusAfterDraw() { b2FocusReset(); b2FocusRefresh(); }", ['B2G-8c']],
  ['BGM14 새 생애 초점 초기화 빠짐', 'b2_gates_test', 'script.js', "b2FocusReset(); progressHalted = false;", "progressHalted = false;", ['B2G-8d']],
  ['BGM15 초점 나이 범위 제한이 되살아남(FK-1 이전)', 'b2_gates_test', 'script.js', "return b2FocusAllowed().includes(b2FocusUi);", "return S.age <= b2FocusAge + 1 && b2FocusAllowed().includes(b2FocusUi);", ['B2G-8b']],
  ['BGM16 직업별 허용 검사 빠짐', 'b2_gates_test', 'script.js', "return b2FocusAllowed().includes(b2FocusUi);", "return true;", ['B2G-8g', 'B2G-8h']],
  ['BGM10 진학 나이 12~13', 'b2_gates_test', 'script.js', "cond: { cage: [12, 12], job: ['child'], locationIn: ['orario'] }", "cond: { cage: [12, 13], job: ['child'], locationIn: ['orario'] }", ['B2G-5c']],
  // 2026-12-08 B2 활성화 QA2 설계안 BGM17~20(루카 승인 2026-12-09): B2G-1d 디스크 기본 구성 전용 변이
  ['BGM17 디스크 진학 관문 끔', 'b2_gates_test', 'script.js', "school: true, treatment: true, focus: true };", "school: false, treatment: true, focus: true };", ['B2G-1d1', 'B2G-1d3'], [], require('./lib_pt3_gates.js').PT3E_OFF],   // 2026-12-25 PT3-E 활성화(루카 카드 '권장값 그대로 켜기') 의도적 시험 변경: 학구는 진학 카드(b2_school)가 없으면 불러올 때 예외를 던지므로 이 변이 사본에서는 학구도 끈다
  ['BGM18 디스크 치료 관문 끔', 'b2_gates_test', 'script.js', "treatment: true, focus: true };", "treatment: false, focus: true };", ['B2G-1d1', 'B2G-1d3']],
  ['BGM19 디스크 초점 관문 끔', 'b2_gates_test', 'script.js', "treatment: true, focus: true };", "treatment: true, focus: false };", ['B2G-1d3']],
  ['BGM20 가족 관문 하나 끔(형편)', 'b2_gates_test', 'script.js', "const B2F_GATES = { household: true,", "const B2F_GATES = { household: false,", ['B2G-1d3']],   // 2026-12-09 B2F 가족 3개 활성화(루카 사전 승인) 의도적 시험 변경: 디스크 기본값이 켬이 되어 변이 방향을 '켬 → 끔'으로 바꿈(같은 기대 항목)
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
// 2026-12-07 W-2 ChatGPT 1차 수정 3: 종료 코드만 보지 않는다. '잡힘'은 다음을 모두 만족할 때만이다.
//   ① 시험 프로세스가 정상 종료(타임아웃 · 신호 · spawn 오류 없음) · 종료 코드 정확히 1
//   ② 마지막 RESULT 줄이 'RESULT: FAIL n/m (<시험 이름>)' 형식
//   ③ 예외로 끝난 시험 블록 없음('— 예외' 줄 없음)
//   ④ 그 변이에서 기대한 항목(expect 목록) 중 하나 이상이 FAIL
// ①~③ 위반은 '오류'(시험 실행 자체의 문제), ④만 어긋나면 '놓침(기대 밖 항목만 실패)'으로 따로 센다. 둘 다 이 시험의 실패다.
function judge([name, test, file, from, to, expect, pre = [], extra = []]) {   // pre = 변이 전에 같은 파일에 먼저 넣는 치환(정확히 1회)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b2gmut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src0 = fs.readFileSync(p, 'utf8'), preOk = pre.every(([a]) => src0.split(a).length === 2), src = pre.reduce((t, [a, b]) => t.replace(a, () => b), src0), n = src.split(from).length - 1;
  if (n !== 1 || !preOk) { fs.rmSync(dir, { recursive: true, force: true }); return { verdict: '오류', line: `${name}: 오류 — 치환 대상 ${n}회` }; }
  fs.writeFileSync(p, src.replace(from, () => to));
  for (const [f, a, b] of extra) {   // 변이와 함께 적용하는 사본 설정(결함이 아님). 정확히 1곳이어야 한다
    const q = path.join(dir, f), t = fs.readFileSync(q, 'utf8'), k = t.split(a).length - 1;
    if (k !== 1) { fs.rmSync(dir, { recursive: true, force: true }); return { verdict: '오류', line: `${name}: 오류 — 사본 설정 치환 대상 ${k}회` }; }
    fs.writeFileSync(q, t.replace(a, () => b));
  }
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
const control = judge(['CTRL 불러올 때 예외(판정기 확인용)', 'b2_gates_test', 'script.js', 'applyB2Gates(B2_GATES);', "applyB2Gates(B2_GATES); throw new Error('CTRL');", ['B2G-1a']]);
const controlOk = control.verdict === '오류';
console.log(`${controlOk ? 'PASS' : 'FAIL'} 판정기 대조 — ${control.line} (기대: 오류)`);

const allOk = caught === MUT.length && controlOk;
console.log(`RESULT: ${allOk ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (b2_gates_mutation) 오류 ${errors} · 판정기 대조 ${controlOk ? '통과' : '실패'}`);
process.exitCode = allOk ? 0 : 1;
