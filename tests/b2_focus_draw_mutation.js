// B2 QA1c 초점 추첨 경계 · 직업 변경 변이 시험(b2_focus_draw_test 대상, 판정기는 b2_gates_mutation 과 같음). 이 줄 아래 설명은 원본 변이 시험에서 옮겨 온 것. 원래 머리말: B2 관문(시장 · 진학 · 치료 · 올해의 초점) 변이 시험: 게임 사본(임시 폴더)의 B2 코드에 결함을 하나씩 넣고 b2_gates_test 가 실패하는지 본다. 판정기는 w2_luck_mutation 과 같다(2026-12-07 ChatGPT 지적 반영판). 디스크의 게임 파일은 바꾸지 않는다.
// 사용: node tests/b2_focus_draw_mutation.js — 모든 변이가 '잡힘'(기대한 B2FD 항목 실패, 예외 · 타임아웃 없음)이면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['DM1 추첨 뒤 초기화 연결 빠짐', 'b2_focus_draw_test', 'script.js', "const e = getRandomItemByWeight([...pool, { w: 5, none: true }], 'w'); b2FocusAfterDraw();", "const e = getRandomItemByWeight([...pool, { w: 5, none: true }], 'w');", ['B2FD-0a']],
  ['DM2 setJob 즉시 검사 빠짐', 'b2_focus_draw_test', 'script.js', "S.job = job; b2FocusOnJobChange();", "S.job = job;", ['B2FD-0b', 'B2FD-7a', 'B2FD-7b']],
  ['DM3 나이 범위 제한이 되살아남(FK-1 이전)', 'b2_focus_draw_test', 'script.js', "return b2FocusAllowed().includes(b2FocusUi);", "return S.age <= b2FocusAge + 1 && b2FocusAllowed().includes(b2FocusUi);", ['B2FD-6f']],
  ['DM4 해 첫머리에서 초기화(잘못된 경계)', 'b2_focus_draw_test', 'script.js', "if (haltedEntry('nextYear')) return;   // H1 정지 가드", "b2FocusReset(); if (haltedEntry('nextYear')) return;   // H1 정지 가드", ['B2FD-4b', 'B2FD-5c', 'B2FD-6c']],
  ['DM5 직업 변경 때 허용 초점도 지움', 'b2_focus_draw_test', 'script.js', "if (b2FocusUi !== 'auto' && !b2FocusAllowed().includes(b2FocusUi)) { b2FocusUi = 'auto'; b2FocusAge = null; }", "{ b2FocusUi = 'auto'; b2FocusAge = null; }", ['B2FD-7c']],
  ['DM6 가중치 직전 허용 검사 빠짐', 'b2_focus_draw_test', 'script.js', "return b2FocusAllowed().includes(b2FocusUi);", "return true;", ['B2FD-8a']],
  ['DM7 추첨 뒤 자동으로 돌림이 되살아남(FK-1 이전)', 'b2_focus_draw_test', 'script.js', "function b2FocusAfterDraw() { b2FocusRefresh(); }", "function b2FocusAfterDraw() { b2FocusReset(); b2FocusRefresh(); }", ['B2FD-1b', 'B2FD-2a']],
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
// 2026-12-07 W-2 ChatGPT 1차 수정 3: 종료 코드만 보지 않는다. '잡힘'은 다음을 모두 만족할 때만이다.
//   ① 시험 프로세스가 정상 종료(타임아웃 · 신호 · spawn 오류 없음) · 종료 코드 정확히 1
//   ② 마지막 RESULT 줄이 'RESULT: FAIL n/m (<시험 이름>)' 형식
//   ③ 예외로 끝난 시험 블록 없음('— 예외' 줄 없음)
//   ④ 그 변이에서 기대한 항목(expect 목록) 중 하나 이상이 FAIL
// ①~③ 위반은 '오류'(시험 실행 자체의 문제), ④만 어긋나면 '놓침(기대 밖 항목만 실패)'으로 따로 센다. 둘 다 이 시험의 실패다.
function judge([name, test, file, from, to, expect]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b2gmut-'));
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
const control = judge(['CTRL 불러올 때 예외(판정기 확인용)', 'b2_focus_draw_test', 'script.js', 'applyB2Gates(B2_GATES);', "applyB2Gates(B2_GATES); throw new Error('CTRL');", ['B2FD-0a']]);
const controlOk = control.verdict === '오류';
console.log(`${controlOk ? 'PASS' : 'FAIL'} 판정기 대조 — ${control.line} (기대: 오류)`);

const allOk = caught === MUT.length && controlOk;
console.log(`RESULT: ${allOk ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (b2_focus_draw_mutation) 오류 ${errors} · 판정기 대조 ${controlOk ? '통과' : '실패'}`);
process.exitCode = allOk ? 0 : 1;
