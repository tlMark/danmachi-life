// W-2 행운 변이 시험: 게임 사본(임시 폴더)의 W-2 코드에 결함을 하나씩 넣고 w2_luck_test 가 실패하는지 본다. 디스크의 게임 파일은 바꾸지 않는다.
// 사용: node tests/w2_luck_mutation.js — 모든 변이가 잡히면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['WM1 관문 기본 켜짐', 'w2_luck_test', 'script.js', "const W2_GATES = { luck: false };", "const W2_GATES = { luck: true };"],
  ['WM2 효과가 관문을 보지 않음', 'w2_luck_test', 'script.js', "if (!W2_GATES.luck || !S || !Array.isArray(S.devAbilities) || !chance) return 0;", "if (!S || !Array.isArray(S.devAbilities) || !chance) return 0;"],
  ['WM3 성장이 관문을 보지 않음', 'w2_luck_test', 'script.js', "(id === 'luck' && W2_GATES.luck ? W2_LUCK_PRACTICE : null)", "(id === 'luck' ? W2_LUCK_PRACTICE : null)"],
  ['WM4 이긴 경험 대신 선택만 셈', 'w2_luck_test', 'script.js', "picks: Object.freeze(['minotaur:0:ok', 'minotaur:1:ok',", "picks: Object.freeze(['minotaur:0:ok', 'minotaur:1',"],
  ['WM5 확률 5배(50‰, 결정 전 값)', 'w2_luck_test', 'script.js', "'legend_clash:0:ok']), chancePermille: 10 })", "'legend_clash:0:ok']), chancePermille: 50 })"],
  ['WM6 대상 사건의 아무 판정에나 효과', 'w2_luck_test', 'script.js', "        if (!ch || ch.chance !== chance) return 0;   // 그 선택지의 판정만\n", ""],
  ['WM7 랭크 비례 빠짐', 'w2_luck_test', 'script.js', "return k < 0 ? 0 : (k + 1) * 0.01;", "return k < 0 ? 0 : 0.01;"],
  ['WM8 해마다 성장', 'w2_luck_test', 'script.js', "Number.isInteger(s.age) && s.age % 2 === 0;", "Number.isInteger(s.age);"],
  ['WM9 판정 확률에 연결 안 됨', 'w2_luck_test', 'script.js', " + w2LuckChanceBonus(chance);", ";"],
  ['WM10 미룸 표시를 지우지 않음', 'w2_luck_test', 'script.js', " delete next.deferred;", ""],
  ['WM11 전투 사건까지 효과', 'w2_luck_test', 'script.js', "const W2_LUCK_EFFECT = Object.freeze({ gods_whim: 0,", "const W2_LUCK_EFFECT = Object.freeze({ minotaur: 0, gods_whim: 0,"]
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core'];
let caught = 0;
for (const [name, test, file, from, to] of MUT) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'w2mut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { console.log(`FAIL ${name}: 치환 대상 ${n}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
  fs.writeFileSync(p, src.replace(from, () => to));
  const r = spawnSync(process.execPath, [path.join(__dirname, test + '.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8', timeout: 900000 });
  const res = (String(r.stdout).match(/RESULT: .*/) || ['(없음: ' + String(r.stderr).split('\n')[0].slice(0, 80) + ')'])[0], killed = r.status !== 0;
  const firstFail = (String(r.stdout).match(/^FAIL (W2\S+)/m) || [, '-'])[1];
  if (killed) caught++;
  console.log(`${killed ? 'PASS' : 'FAIL'} ${name}: ${killed ? '잡힘' : '놓침'} — ${res} · 첫 실패 ${firstFail}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`RESULT: ${caught === MUT.length ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (w2_luck_mutation)`);
process.exitCode = caught === MUT.length ? 0 : 1;
