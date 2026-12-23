// W-2 행운 변이 시험: 게임 사본(임시 폴더)의 W-2 코드에 결함을 하나씩 넣고 w2_luck_test 가 실패하는지 본다. 디스크의 게임 파일은 바꾸지 않는다.
// 사용: node tests/w2_luck_mutation.js — 모든 변이가 '잡힘'(기대한 W2 항목 실패, 예외 · 타임아웃 없음)이면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['WM1 관문 기본 꺼짐(활성화 되돌림)', 'w2_luck_test', 'script.js', "const W2_GATES = { luck: true };", "const W2_GATES = { luck: false };", ["W2-1a"]],   // 2026-12-07 W-2 활성화 뒤 반대로(의도적 시험 변경)
  ['WM2 효과가 관문을 보지 않음', 'w2_luck_test', 'script.js', "if (!W2_GATES.luck || !S || !Array.isArray(S.devAbilities) || !chance) return 0;", "if (!S || !Array.isArray(S.devAbilities) || !chance) return 0;", ["W2-2c"]],
  ['WM3 성장이 관문을 보지 않음', 'w2_luck_test', 'script.js', "(id === 'luck' && W2_GATES.luck ? W2_LUCK_PRACTICE : null)", "(id === 'luck' ? W2_LUCK_PRACTICE : null)", ["W2-2d"]],
  ['WM4 이긴 경험 대신 선택만 셈', 'w2_luck_test', 'script.js', "picks: Object.freeze(['minotaur:0:ok', 'minotaur:1:ok',", "picks: Object.freeze(['minotaur:0:ok', 'minotaur:1',", ["W2-3a", "W2-3d"]],
  ['WM5 확률 5배(50‰, 결정 전 값)', 'w2_luck_test', 'script.js', "'legend_clash:0:ok']), chancePermille: 10 })", "'legend_clash:0:ok']), chancePermille: 50 })", ["W2-3a", "W2-3c"]],
  ['WM6 대상 사건의 아무 판정에나 효과', 'w2_luck_test', 'script.js', "        if (!ch || ch.chance !== chance) return 0;   // 그 선택지의 판정만\n", "", ["W2-4c"]],
  ['WM7 랭크 비례 빠짐', 'w2_luck_test', 'script.js', "return k < 0 ? 0 : (k + 1) * 0.01;", "return k < 0 ? 0 : 0.01;", ["W2-4a", "W2-4b"]],
  ['WM8 해마다 성장', 'w2_luck_test', 'script.js', "Number.isInteger(s.age) && s.age % 2 === 0;", "Number.isInteger(s.age);", ["W2-5a"]],
  ['WM9 판정 확률에 연결 안 됨', 'w2_luck_test', 'script.js', " + w2LuckChanceBonus(chance)", "", ["W2-1c", "W2-4f"]],   // 2026-12-07 B2 의도적 시험 변경: 같은 줄 뒤에 ' + b2ChanceBonus(chance)' 가 붙어 치환 대상에서 ';' 를 뺐다(변이 내용은 같음)
  ['WM10 미룸 표시를 지우지 않음', 'w2_luck_test', 'script.js', " delete next.deferred;", "", ["W2-3a"]],
  ['WM11 전투 사건까지 효과', 'w2_luck_test', 'script.js', "const W2_LUCK_EFFECT = Object.freeze({ gods_whim: 0,", "const W2_LUCK_EFFECT = Object.freeze({ minotaur: 0, gods_whim: 0,", ["W2-4d"]]
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
// 2026-12-07 W-2 ChatGPT 1차 수정 3: 종료 코드만 보지 않는다. '잡힘'은 다음을 모두 만족할 때만이다.
//   ① 시험 프로세스가 정상 종료(타임아웃 · 신호 · spawn 오류 없음) · 종료 코드 정확히 1
//   ② 마지막 RESULT 줄이 'RESULT: FAIL n/m (w2_luck_test)' 형식
//   ③ 예외로 끝난 시험 블록 없음('— 예외' 줄 없음)
//   ④ 그 변이에서 기대한 W2 항목(expect 목록) 중 하나 이상이 FAIL
// ①~③ 위반은 '오류'(시험 실행 자체의 문제), ④만 어긋나면 '놓침(기대 밖 항목만 실패)'으로 따로 센다. 둘 다 이 시험의 실패다.
function judge([name, test, file, from, to, expect]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'w2mut-'));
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
const control = judge(['CTRL 불러올 때 예외(판정기 확인용)', 'w2_luck_test', 'script.js', 'const W2_GATES = { luck: true };', "const W2_GATES = { luck: true }; throw new Error('CTRL');", ['W2-1a']]);
const controlOk = control.verdict === '오류';
console.log(`${controlOk ? 'PASS' : 'FAIL'} 판정기 대조 — ${control.line} (기대: 오류)`);

const allOk = caught === MUT.length && controlOk;
console.log(`RESULT: ${allOk ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (w2_luck_mutation) 오류 ${errors} · 판정기 대조 ${controlOk ? '통과' : '실패'}`);
process.exitCode = allOk ? 0 : 1;
