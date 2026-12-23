// W-1 롤백 변이 시험(ChatGPT 1차 QA 2026-12-06 B3): 게임 사본(임시 폴더)의 롤백 복원 코드에 결함을 하나씩 넣고 w1_rollback_test 가 실패하는지 본다.
// 디스크의 게임 파일은 바꾸지 않는다. 사용: node tests/w1_rollback_mutation.js — 모든 변이가 잡히면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['R1 devAbilities 복원 전체 누락', 'script.js', "    if (da) { if (!da.has) delete S.devAbilities; else S.devAbilities = da.ref; }\n", ''],
  ['R2 원래 없던 devAbilities 를 지우지 않음', 'script.js', "if (!da.has) delete S.devAbilities; else S.devAbilities = da.ref;", "S.devAbilities = da.ref;"],
  ['R3 devAbilityHistory 덧붙인 항목을 자르지 않음', 'script.js', " if (dh.len != null && Array.isArray(S.devAbilityHistory) && S.devAbilityHistory.length > dh.len) S.devAbilityHistory.length = dh.len; } }", " } }"],
  ['R4 원래 없던 devAbilityHistory 를 지우지 않음', 'script.js', "if (dh) { if (!dh.has) delete S.devAbilityHistory; else {", "if (dh) { if (false) delete S.devAbilityHistory; else {"],
  ['R5 devAbilityHistory 복원 전체 누락', 'script.js', "    if (dh) { if (!dh.has) delete S.devAbilityHistory;", "    if (false) { if (!dh.has) delete S.devAbilityHistory;"],
  ['R6 스냅숏이 devAbilities 를 담지 않음', 'script.js', "        devAbilities: { has: has('devAbilities'), ref: S.devAbilities },", "        devAbilities: null,"],
  ['R7 logHistory 덧붙인 줄을 자르지 않음', 'script.js', "    if (rb.logLen != null && Array.isArray(S.logHistory) && S.logHistory.length > rb.logLen) S.logHistory.length = rb.logLen;\n", ''],
  // R8: 기본 복원의 levelHistory 길이 자르기만 빼면 확장 롤백(RBX_ARRAYS.levelHistory 'own')이 같은 일을 해서 결과가 같다(이중 방어, 등가 변이 — 2026-12-06 실행 확인: 45/45).
  //     그래서 두 곳을 함께 뺀 변이로 검출을 본다. 확장 쪽만 빼는 것도 등가(기본 복원이 자름 — 같은 날 실행 확인: 45/45).
  ['R8 levelHistory 덧붙인 항목 자르기 누락(기본 · 확장 두 곳)', 'script.js', "    if (lh.has && lh.len != null && Array.isArray(S.levelHistory) && S.levelHistory.length > lh.len) S.levelHistory.length = lh.len;\n", '', [", relations: 'own+', levelHistory: 'own' };", ", relations: 'own+' };"]],
  ['R9 원래 없던 levelHistory 를 지우지 않음', 'script.js', "    if (!lh.has) delete S.levelHistory;\n    else if", "    if (false) delete S.levelHistory;\n    else if"],
  ['R10 level 복원 제외', 'script.js', "'excelia', 'level', 'hidden',", "'excelia', 'hidden',"]
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
let caught = 0;
for (const [name, file, from, to, also] of MUT) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'w1rbmut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { console.log(`FAIL ${name}: 치환 대상 ${n}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
  let out = src.replace(from, () => to);
  if (also) { const m = out.split(also[0]).length - 1; if (m !== 1) { console.log(`FAIL ${name}: 추가 치환 대상 ${m}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; } out = out.replace(also[0], () => also[1]); }
  fs.writeFileSync(p, out);
  const r = spawnSync(process.execPath, [path.join(__dirname, 'w1_rollback_test.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8' });
  const res = (r.stdout.match(/RESULT: .*/) || ['(없음: ' + String(r.stderr).split('\n')[0].slice(0, 80) + ')'])[0], killed = r.status !== 0;
  const firstFail = (r.stdout.match(/^FAIL (RB-\S+)/m) || [, '-'])[1];
  if (killed) caught++;
  console.log(`${killed ? 'PASS' : 'FAIL'} ${name}: ${killed ? '잡힘' : '놓침'} — ${res} · 첫 실패 ${firstFail}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`RESULT: ${caught === MUT.length ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (w1_rollback_mutation)`);
process.exitCode = caught === MUT.length ? 0 : 1;
