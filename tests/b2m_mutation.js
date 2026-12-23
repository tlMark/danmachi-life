// B2M 늦게 발현하는 재능(A2) 변이 시험: 게임 사본(임시 폴더)의 B2M 코드에 결함을 하나씩 넣고 b2m_test 가 기대한 항목에서 실패하는지 본다. 판정기는 b2h_mutation 과 같다.
// 사용: node tests/b2m_mutation.js — 모든 변이가 '잡힘'이고 대조 변이가 '오류'면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['BMM1 관문 기본 끔(활성화 되돌림)', 'b2m_test', 'script.js', 'const B2M_GATES = { awaken: true };', 'const B2M_GATES = { awaken: false };', ['M-0a']],   // 2026-12-11 활성화: 켬 → 끔 변이로 뒤집음
  ['BMM2 대상 판정에 난수', 'b2m_test', 'script.js', "b2mHash('target') % 100 < B2M_DATA.pct", 'Math.random() * 100 < B2M_DATA.pct', ['M-0b']],
  ['BMM3 재능 있는 아이도 대상', 'b2m_test', 'script.js', "S.talent.id === 'none' && b2mHash('target')", "b2mHash('target')", ['M-2h']],
  ['BMM4 발현 해 기다리지 않음', 'b2m_test', 'script.js', 'if (fa == null || S.age - fa < b2mAwakenYear()) return false;', 'if (fa == null) return false;', ['M-2b']],
  ['BMM5 팔나 봉인이어도 발현', 'b2m_test', 'script.js', "S.flags.includes('magic_user') || !canUseFalna()) return false;", "S.flags.includes('magic_user')) return false;", ['M-2i']],
  ['BMM6 그리므와르 뒤에도 발현', 'b2m_test', 'script.js', "if (!Array.isArray(S.flags) || S.flags.includes('magic_user') || !canUseFalna()) return false;", 'if (!Array.isArray(S.flags) || !canUseFalna()) return false;', ['M-2k']],
  ['BMM7 S.talent 교체', 'b2m_test', 'script.js', "S.flags.push('magic_user');\n        say(", "S.flags.push('magic_user'); S.talent = T;\n        say(", ['M-0e', 'M-2d']],
  ['BMM8 성장 편향 연결 끊김', 'b2m_test', 'core/growth.js', "(S.talentAwaken && typeof S.talentAwaken === 'object' && S.talentAwaken.id) || ", '', ['M-0d', 'M-4a']],
  ['BMM9 해마다 연결 끊김', 'b2m_test', 'script.js', 'b2fYearly(); b2hYearly(); b2mYearly();', 'b2fYearly(); b2hYearly();', ['M-0c', 'M-5a']],
  ['BMM10 대상 비율 30%', 'b2m_test', 'script.js', 'pct: 3, yearsMin', 'pct: 30, yearsMin', ['M-3a']],
  ['BMM11 발현 해 0년(팔나 받은 해)', 'b2m_test', 'script.js', 'yearsMin: 1, yearsMax: 5', 'yearsMin: 0, yearsMax: 4', ['M-2a', 'M-3b']],
  ['BMM12 두 번 발현(기록 덮어씀)', 'b2m_test', 'script.js', "if (!B2M_GATES.awaken || !S || S.talentAwaken || !b2mIsLateBloomer()) return false;", "if (!B2M_GATES.awaken || !S || !b2mIsLateBloomer()) return false; S.flags = S.flags.filter(f => f !== 'magic_user');", ['M-2f']],
  ['BMM13 요약 줄 연결 끊김', 'b2m_test', 'script.js', "${typeof b2mTalentLine === 'function' ? b2mTalentLine(S) : ''}", '', ['M-0c']],
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
// 2026-12-07 W-2 ChatGPT 1차 수정 3: 종료 코드만 보지 않는다. '잡힘'은 다음을 모두 만족할 때만이다.
//   ① 시험 프로세스가 정상 종료(타임아웃 · 신호 · spawn 오류 없음) · 종료 코드 정확히 1
//   ② 마지막 RESULT 줄이 'RESULT: FAIL n/m (<시험 이름>)' 형식
//   ③ 예외로 끝난 시험 블록 없음('— 예외' 줄 없음)
//   ④ 그 변이에서 기대한 항목(expect 목록) 중 하나 이상이 FAIL
// ①~③ 위반은 '오류'(시험 실행 자체의 문제), ④만 어긋나면 '놓침(기대 밖 항목만 실패)'으로 따로 센다. 둘 다 이 시험의 실패다.
function judge([name, test, file, from, to, expect]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b2mmut-'));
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
const control = judge(['CTRL 불러올 때 예외(판정기 확인용)', 'b2m_test', 'script.js', 'const B2M_DATA = Object.freeze(', "throw new Error('CTRL'); const B2M_DATA = Object.freeze(", ['M-1a']]);
const controlOk = control.verdict === '오류';
console.log(`${controlOk ? 'PASS' : 'FAIL'} 판정기 대조 — ${control.line} (기대: 오류)`);

const allOk = caught === MUT.length && controlOk;
console.log(`RESULT: ${allOk ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (b2m_mutation) 오류 ${errors} · 판정기 대조 ${controlOk ? '통과' : '실패'}`);
process.exitCode = allOk ? 0 : 1;
