// B1a-1(효과 방향 · 육성 힌트 · 자동 기본 표시) 변이 시험: 게임 사본(임시 폴더)에 결함을 하나씩 넣고 b1a_hint_test 가 실패하는지 본다. 디스크의 게임 파일은 바꾸지 않는다.
// 사용: node tests/b1a_hint_mutation.js — 모든 변이가 잡히면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['M1 showEvent 에서 힌트 호출 누락', 'script.js', 'b.textContent = ch.label; applyChoiceHint(b, ch);', 'b.textContent = ch.label;'],
  ['M2 힌트를 버튼 글자에 섞음', 'script.js', '        if (h) ds.hint = h;', '        if (h) { ds.hint = h; b.textContent += " " + h; }'],
  ['M3 판정 확률 숫자 노출', 'script.js', "        return '판정 · 성공 '", "        return '판정 ' + ch.chance.p + ' · 성공 '"],
  ['M4 숨은 기질 노출', 'script.js', "    if (fx.getItem) out.push('아이템');", "    if (fx.getItem) out.push('아이템');\n    if (fx.temperament) out.push('기질 ' + fx.temperament);"],
  ['M5 방향 뒤집힘', 'script.js', "label + (v > 0 ? '↑' : '↓')", "label + (v > 0 ? '↓' : '↑')"],
  ['M6 끄기가 클래스를 안 붙임', 'script.js', "if (off) c.classList.add('hints-off'); else", "if (false) c.classList.add('hints-off'); else"],
  ['M7 저장 기본값 꺼짐', 'script.js', "localStorage.getItem(HINT_KEY) === '1'; } catch (_) { return false; }", "localStorage.getItem(HINT_KEY) !== '0'; } catch (_) { return true; }"],
  ['M8 표시 중 난수 소비', 'script.js', "        const ds = b.dataset || (b.dataset = {}), h = choiceHint(ch);", "        const ds = b.dataset || (b.dataset = {}), h = choiceHint(ch); Math.random();"]
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
let caught = 0;
for (const [name, file, from, to] of MUT) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b1amut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { console.log(`FAIL ${name}: 치환 대상 ${n}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
  fs.writeFileSync(p, src.replace(from, () => to));
  const r = spawnSync(process.execPath, [path.join(__dirname, 'b1a_hint_test.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8' });
  const res = (r.stdout.match(/RESULT: .*/) || ['(없음: ' + String(r.stderr).split('\n')[0].slice(0, 80) + ')'])[0], killed = r.status !== 0;
  if (killed) caught++;
  console.log(`${killed ? 'PASS' : 'FAIL'} ${name}: ${killed ? '잡힘' : '놓침'} — ${res}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`RESULT: ${caught === MUT.length ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (b1a_hint_mutation)`);
process.exitCode = caught === MUT.length ? 0 : 1;
