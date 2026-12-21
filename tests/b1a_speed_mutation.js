// B1a-2(자동 진행 속도 · 일시정지) 변이 시험: 게임 사본(임시 폴더)에 결함을 하나씩 넣고 b1a_speed_test 가 실패하는지 본다. 디스크의 게임 파일은 바꾸지 않는다.
// 사용: node tests/b1a_speed_mutation.js — 모든 변이가 잡히면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['M1 속도 배율 무시', 'script.js', '    }, autoDelay(ms));', '    }, ms);'],
  ['M2 일시정지가 본문을 미루지 않음', 'script.js', '        if (autoPaused) { autoPausedQueue.push([gen, fn]); return; } fn();', '        fn();'],
  ['M3 재개 때 세대 검사 누락', 'script.js', 'scheduleAuto(() => { if (gen === lifeGen) fn(); }, 0);', 'scheduleAuto(() => { fn(); }, 0);'],
  ['M4 새 생애에서 대기열을 안 버림', 'script.js', ' if (autoPausedQueue) autoPausedQueue.length = 0; }', ' }'],
  ['M5 재개 순서 뒤집힘', 'script.js', 'const q = autoPausedQueue.splice(0);', 'const q = autoPausedQueue.splice(0).reverse();'],
  ['M6 잘못된 저장값을 그대로 씀', 'script.js', 'return AUTO_SPEEDS.includes(v) ? v : 1; } catch', 'return v || 1; } catch'],
  ['M7 보통이 1배가 아님', 'index.html', '<option value="1" selected>보통</option>', '<option value="0.5" selected>보통</option>']
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
let caught = 0;
for (const [name, file, from, to] of MUT) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b1asmut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { console.log(`FAIL ${name}: 치환 대상 ${n}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
  fs.writeFileSync(p, src.replace(from, () => to));
  const r = spawnSync(process.execPath, [path.join(__dirname, 'b1a_speed_test.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8' });
  const res = (r.stdout.match(/RESULT: .*/) || ['(없음: ' + String(r.stderr).split('\n')[0].slice(0, 80) + ')'])[0], killed = r.status !== 0;
  if (killed) caught++;
  console.log(`${killed ? 'PASS' : 'FAIL'} ${name}: ${killed ? '잡힘' : '놓침'} — ${res}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`RESULT: ${caught === MUT.length ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (b1a_speed_mutation)`);
process.exitCode = caught === MUT.length ? 0 : 1;
