// W-1 신비 확률 변이 시험(ChatGPT 1차 QA 2026-12-06 B1): 게임 사본(임시 폴더)의 확률 판정 코드에 결함을 하나씩 넣고 w1_chance_test 가 실패하는지 본다.
// 디스크의 게임 파일은 바꾸지 않는다. 사용: node tests/w1_chance_mutation.js — 모든 변이가 잡히면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['CM1 해시 입력에서 승급 레벨을 뺌(모든 레벨이 같은 결과)', 'script.js', "JSON.stringify([DEVABIL_CHANCE_TAG, S.lineageSeed, toLevel, d.id])", "JSON.stringify([DEVABIL_CHANCE_TAG, S.lineageSeed, d.id])"],
  ['CM2 문턱 10배(5%)', 'script.js', "    return h % 1000 < p;\n}", "    return h % 1000 < p * 10;\n}"],
  ['CM3 해시 대신 Math.random(시도마다 다름 · 누적)', 'script.js', "    return h % 1000 < p;\n}", "    return Math.random() * 1000 < p;\n}"],
  ['CM4 학자 표지 조건 무시', 'script.js', "    if (Array.isArray(e.flags) && !e.flags.every(", "    if (false && Array.isArray(e.flags) && !e.flags.every("],
  ['CM5 가계 시드 유효성 무시', 'script.js', "    if (!S || !devAbilitySeedValid()) return false;\n    const h = GameCore.Lineage.fnv(2166136261, JSON.stringify([DEVABIL_CHANCE_TAG", "    if (!S) return false;\n    const h = GameCore.Lineage.fnv(2166136261, JSON.stringify([DEVABIL_CHANCE_TAG"],
  ['CM6 팔나 막힘 무시(습득 단계)', 'script.js', "if (!canUseFalna() || (derived !== 'active' && derived !== 'unbound')) {", "if (false) {"],
  ['CM7 같은 레벨 재판정 때 문턱이 시도마다 커짐(누적)', 'script.js', "    return h % 1000 < p;\n}", "    globalThis.__cm7 = (globalThis.__cm7 || 0) + 1; return h % 1000 < p + globalThis.__cm7;\n}"]
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
let caught = 0;
for (const [name, file, from, to, also] of MUT) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'w1chmut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { console.log(`FAIL ${name}: 치환 대상 ${n}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
  let out = src.replace(from, () => to);
  if (also) { const m = out.split(also[0]).length - 1; if (m !== 1) { console.log(`FAIL ${name}: 추가 치환 대상 ${m}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; } out = out.replace(also[0], () => also[1]); }
  fs.writeFileSync(p, out);
  const r = spawnSync(process.execPath, [path.join(__dirname, 'w1_chance_test.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8' });
  const res = (r.stdout.match(/RESULT: .*/) || ['(없음: ' + String(r.stderr).split('\n')[0].slice(0, 80) + ')'])[0], killed = r.status !== 0;
  const firstFail = (r.stdout.match(/^FAIL (C\S+)/m) || [, '-'])[1];
  if (killed) caught++;
  console.log(`${killed ? 'PASS' : 'FAIL'} ${name}: ${killed ? '잡힘' : '놓침'} — ${res} · 첫 실패 ${firstFail}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`RESULT: ${caught === MUT.length ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (w1_chance_mutation)`);
process.exitCode = caught === MUT.length ? 0 : 1;
