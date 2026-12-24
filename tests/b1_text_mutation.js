// P3/N1 묶음 1 변이 시험: 게임 사본(임시 폴더)에 결함을 하나씩 넣고 b1_text_test 가 실패하는지 본다. 디스크의 게임 파일은 바꾸지 않는다.
// 사용: node tests/b1_text_mutation.js — 모든 변이가 잡히면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['M1 ㄹ 예외 제거', 'script.js', "return (jong === 0 || jong === 8) ? pair[1] : pair[0];", "return (jong === 0) ? pair[1] : pair[0];"],
  ['M2 출생 문구 으로 고정', 'script.js', "<b>${race.label}</b>${josa(race.label, '으로로')} 태어났다.", "<b>${race.label}</b>으로 태어났다."],
  ['M3 괄호 떼기 제거', 'script.js', ".replace(/\\s*\\([^()]*\\)\\s*$/, '')", ""],
  ['M4 C9 항상 던전 문구', 'script.js', "return (home === 'orario' && (MODS.familias[famId] || {}).adv) ? spec.okText : spec.okTextNoDungeon;", "return spec.okText;"],
  ['M5 C9 adv 만 봄(본거지 무시)', 'script.js', "return (home === 'orario' && (MODS.familias[famId] || {}).adv) ? spec.okText : spec.okTextNoDungeon;", "return ((MODS.familias[famId] || {}).adv) ? spec.okText : spec.okTextNoDungeon;"],
  ['M6 C7 지문 되돌림', 'events.js', '바벨의 헤파이스토스 파밀리아 매장에서 신참 대장장이들의 작품을 모아 둔 염가 상자를 뒤지다가, 메탈 래빗의 모피로 만든 경갑을 발견했다.', '상점을 둘러보던 중 메탈 래빗의 모피로 만들어진 깡총이 Mk-2 경갑을 발견했다.'],
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
let caught = 0;
for (const [name, file, from, to] of MUT) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b1mut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { console.log(`FAIL ${name}: 치환 대상 ${n}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
  fs.writeFileSync(p, src.replace(from, to));
  const r = spawnSync(process.execPath, [path.join(__dirname, 'b1_text_test.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8' });
  const res = (r.stdout.match(/RESULT: .*/) || ['(없음)'])[0], killed = r.status !== 0;
  if (killed) caught++;
  console.log(`${killed ? 'PASS' : 'FAIL'} ${name}: ${killed ? '잡힘' : '놓침'} — ${res}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`RESULT: ${caught === MUT.length ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (b1_text_mutation)`);
process.exitCode = caught === MUT.length ? 0 : 1;
