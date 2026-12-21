// C8 2단계(시설 사건 연결 관문) 변이 시험: 게임 사본(임시 폴더)에 결함을 하나씩 넣고 c8_step2_test 가 실패하는지 본다. 디스크의 게임 파일은 바꾸지 않는다.
// 사용: node tests/c8_step2_mutation.js — 모든 변이가 잡히면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['M1 관문 기본값을 끔(활성화 2026-12-05 뒤 의도적 시험 변경: 이전 M1 "기본값을 켬"의 반대)', 'script.js', 'const C8_GATES = { familiaSites: true };', 'const C8_GATES = { familiaSites: false };'],
  ['M2 관문을 무시하고 늘 반영', 'script.js', '    if (G.familiaSites) for (const [id, fam] of C8_DATA.familiaSiteTargets) {', '    for (const [id, fam] of C8_DATA.familiaSiteTargets) {'],
  ['M3 반영 1회 보호 제거', 'script.js', '    if (c8Applied) return false;\n    c8Applied = true;\n    if (G.familiaSites)', '    c8Applied = true;\n    if (G.familiaSites)'],
  ['M4 시설 없는 파밀리아 검사 제거', 'script.js', "        if (!Object.prototype.hasOwnProperty.call(FAMILIA_SITES, fam)) throw new Error('C8: 시설 없는 파밀리아 ' + fam);\n", ''],
  ['M5 대상 파밀리아 바꿈(듀얼 포션 → 헤파이스토스)', 'events.js', "Object.freeze(['buy_dual_potion', 'miach'])", "Object.freeze(['buy_dual_potion', 'hephaestus'])"],
  ['M6 근거 없는 마검을 대상에 추가', 'events.js', "Object.freeze(['craft_drop_weapon', 'hephaestus'])])", "Object.freeze(['craft_drop_weapon', 'hephaestus']), Object.freeze(['magic_sword_crozzo', 'hephaestus'])])"],
  ['M7 키 대신 다른 조건을 덮어씀', 'script.js', '        e.cond.atFamiliaSiteOf = fam;', '        e.cond = { atFamiliaSiteOf: fam };']
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
let caught = 0;
for (const [name, file, from, to] of MUT) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'c8s2mut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { console.log(`FAIL ${name}: 치환 대상 ${n}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
  fs.writeFileSync(p, src.replace(from, () => to));
  const r = spawnSync(process.execPath, [path.join(__dirname, 'c8_step2_test.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8' });
  const res = (r.stdout.match(/RESULT: .*/) || ['(없음: ' + String(r.stderr).split('\n')[0].slice(0, 80) + ')'])[0], killed = r.status !== 0;
  if (killed) caught++;
  console.log(`${killed ? 'PASS' : 'FAIL'} ${name}: ${killed ? '잡힘' : '놓침'} — ${res}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`RESULT: ${caught === MUT.length ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (c8_step2_mutation)`);
process.exitCode = caught === MUT.length ? 0 : 1;
