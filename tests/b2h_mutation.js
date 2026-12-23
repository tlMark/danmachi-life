// B2H 숨겨진 재능 공개 시점 · 부모의 과거 변이 시험: 게임 사본(임시 폴더)의 B2H 코드에 결함을 하나씩 넣고 b2h_test 가 기대한 항목에서 실패하는지 본다. 판정기는 b2_family_mutation 과 같다.
// 사용: node tests/b2h_mutation.js — 모든 변이가 '잡힘'이고 대조 변이가 '오류'면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['BHM1 관문 기본 꺼짐(reveal)', 'b2h_test', 'script.js', 'const B2H_GATES = { reveal: true,', 'const B2H_GATES = { reveal: false,', ['H-0a']],   // 2026-12-10 B2H 활성화(루카 승인 2026-12-10 "승인합니다") 의도적 시험 변경: 켬 → 끔 방향(이전: 꺼짐 → 켬, 기대 H-0a · H-1b)
  ['BHM2 공개 판정에 난수', 'b2h_test', 'script.js', "b2hHash('reveal') % 100 < B2H_DATA.revealBirthPct", 'Math.random() * 100 < B2H_DATA.revealBirthPct', ['H-0b', 'H-2a']],
  ['BHM3 무재능도 출생 공개', 'b2h_test', 'script.js', "S.talent.id !== 'none' && b2hHash('reveal')", "b2hHash('reveal')", ['H-2d']],
  ['BHM4 출생 공개 아이도 징후 때 다시 공개', 'b2h_test', 'script.js', '|| !S.talent || b2hRevealAtBirth()) return false;', '|| !S.talent) return false;', ['H-3b']],
  ['BHM5 꺼짐 출생 문구 바뀜', 'b2h_test', 'script.js', 'return `<br>타고난 재능: <b>${talent.label}</b> — ${talent.desc}`;', 'return `<br>재능: <b>${talent.label}</b> — ${talent.desc}`;', ['H-0d', 'H-1b']],
  ['BHM6 부모 없는 아이도 parentPast', 'b2h_test', 'script.js', 'const ps = b2fLivingParents(); if (!ps.length || ', "const ps = b2fLivingParents(); if (!ps.length) ps.push({ id: 0, name: '부모' }); if (", ['H-4b']],   // 2026-12-09 대상 25% 조건이 같은 줄에 붙어 치환 대상만 맞춤(변이 의도 같음)
  ['BHM7 마법 수식이 모든 직업에', 'b2h_test', 'script.js', "magic: job === 'adventurer' && b2hHash('pp_magic')", "magic: b2hHash('pp_magic')", ['H-4d']],
  ['BHM8 듣기 인연 +3', 'b2h_test', 'script.js', "fx: { bond: 2, flags: ['b2_pp_heard'] }", "fx: { bond: 3, flags: ['b2_pp_heard'] }", ['H-5b']],
  ['BHM9 선택 뒤 표지 정리 안 함', 'b2h_test', 'script.js', "del('b2_pp_heard'); del('b2_pp_passed'); del('b2_pp_ready'); return;", 'return;', ['H-5b', 'H-5d']],
  ['BHM10 16세 넘어도 표지 유지', 'b2h_test', 'script.js', 'if (S.age > B2H_DATA.ppAgeMax || P.revealedAt != null) del', 'if (P.revealedAt != null) del', ['H-6a']],
  ['BHM11 사건 지역 던전 포함', 'b2h_test', 'script.js', "EVENTS.push(D); EVENT_AREA[D.id] = ['surface'];\n})();\nfunction b2hInit", "EVENTS.push(D); EVENT_AREA[D.id] = ['surface', 'dungeon'];\n})();\nfunction b2hInit", ['H-6e']],
  ['BHM12 부모의 과거가 직업을 바꿈', 'b2h_test', 'script.js', "if (!S.flags.includes('b2_pp_ready')) S.flags.push('b2_pp_ready');", "if (!S.flags.includes('b2_pp_ready')) S.flags.push('b2_pp_ready'); S.job = job;", ['H-4e']],
  ['BHM13 돌아가신 부모도 회상 문구', 'b2h_test', 'script.js', 'const lead = r && r.alive !== false ?', 'const lead = r ?', ['H-6c']],
  ['BHM15 대상 비율 무시(모든 아이)', 'b2h_test', 'script.js', "if (!ps.length || !(b2hHash('pp_target') % 100 < B2H_DATA.ppTargetPct)) return true;", 'if (!ps.length) return true;', ['H-4b', 'H-4f']],   // 2026-12-09 루카 "한 25퍼로"
  ['BHM16 revealedAt 을 처리 나이로', 'b2h_test', 'script.js', 'if (P.revealedAt == null) P.revealedAt = S.age - 1;', 'if (P.revealedAt == null) P.revealedAt = S.age;', ['H-7b']],   // 2026-12-09 ChatGPT B2H 1차 보완
  ['BHM14 징후 직후 공개 연결 끊김', 'b2h_test', 'script.js', 'recordTalentSign(S.age)) b2hRevealAfterSign();', 'recordTalentSign(S.age)) void 0;', ['H-0c', 'H-3a']],
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
// 2026-12-07 W-2 ChatGPT 1차 수정 3: 종료 코드만 보지 않는다. '잡힘'은 다음을 모두 만족할 때만이다.
//   ① 시험 프로세스가 정상 종료(타임아웃 · 신호 · spawn 오류 없음) · 종료 코드 정확히 1
//   ② 마지막 RESULT 줄이 'RESULT: FAIL n/m (<시험 이름>)' 형식
//   ③ 예외로 끝난 시험 블록 없음('— 예외' 줄 없음)
//   ④ 그 변이에서 기대한 항목(expect 목록) 중 하나 이상이 FAIL
// ①~③ 위반은 '오류'(시험 실행 자체의 문제), ④만 어긋나면 '놓침(기대 밖 항목만 실패)'으로 따로 센다. 둘 다 이 시험의 실패다.
function judge([name, test, file, from, to, expect]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b2fmut-'));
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
const control = judge(['CTRL 불러올 때 예외(판정기 확인용)', 'b2h_test', 'script.js', 'let b2hApplied = false;', "let b2hApplied = false; throw new Error('CTRL');", ['H-1a']]);
const controlOk = control.verdict === '오류';
console.log(`${controlOk ? 'PASS' : 'FAIL'} 판정기 대조 — ${control.line} (기대: 오류)`);

const allOk = caught === MUT.length && controlOk;
console.log(`RESULT: ${allOk ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (b2h_mutation) 오류 ${errors} · 판정기 대조 ${controlOk ? '통과' : '실패'}`);
process.exitCode = allOk ? 0 : 1;
