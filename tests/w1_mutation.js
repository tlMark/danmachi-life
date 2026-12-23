// W-1 발전 어빌리티 변이 시험: 게임 사본(임시 폴더)에 결함을 하나씩 넣고 w1_test 가 실패하는지 본다. 디스크의 게임 파일은 바꾸지 않는다.
// 사용: node tests/w1_mutation.js — 모든 변이가 잡히면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['M1 습득 관문 기본 꺼짐(활성화 되돌림)', 'script.js', 'const W1_GATES = { acquire: true, growth: true, effect: true };', 'const W1_GATES = { acquire: false, growth: true, effect: true };'],   // 2026-12-06 활성화 뒤 의도적 변경: 이전 M1(기본 켜짐)의 반대
  ['M2 효과가 사건을 가리지 않음', 'script.js', 'if (list && list.includes(ev)) b +=', 'if (list) b +='],
  ['M3 수렵자 Lv.2 한정 무시', 'script.js', '    if (e.onlyAtLevel != null && toLevel !== e.onlyAtLevel) return false;\n', ''],
  ['M4 팔나 봉인에도 성장', 'script.js', '    if (!canUseFalna()) return;   // 팔나 봉인', '    if (false) return;   // 팔나 봉인'],
  ['M5 랭크 문턱 한 칸 밀림', 'script.js', 'const DEVABIL_RANK_EXP = Object.freeze([0, 5, 10,', 'const DEVABIL_RANK_EXP = Object.freeze([0, 6, 10,'],
  ['M17 랭크 문턱이 재조정 전(빠른 성장)으로 돌아감', 'script.js', 'const DEVABIL_RANK_EXP = Object.freeze([0, 5, 10, 17, 25, 35, 45, 57, 70, 85]);', 'const DEVABIL_RANK_EXP = Object.freeze([0, 2, 4, 7, 10, 14, 18, 23, 28, 34]);'],
  ['M6 직업 경력에 지난 기록을 안 봄', 'script.js', "        const m = /^직업이 (.+)\\(으\\)로 바뀌었다\\.$/.exec(x.text); if (m && byLabel.has(m[1])) out.add(byLabel.get(m[1]));", ''],
  ['M7 효과 크기 랭크 무관', 'script.js', 'b += (DEVABIL_RANKS.indexOf(r.rank) + 1) * 0.01;', 'b += 0.01;'],
  // (후보 단계의 !d.deferred 는 이중 방어: 검증이 미룬 정의의 자격을 null 로 강제하므로 자격 판정에서 이미 빠진다 — 등가 변이라 넣지 않음)
  ['M8 미룬 정의의 수치 검사 생략', 'script.js', "if (d.weight !== null || d.eligibility !== null) errors.push('deferred_not_null:' + d.id); return; }", 'return; }'],
  ['M9 성장 관문 무시', 'script.js', "if (!W1_GATES.growth || !S ||", "if (!S ||"],
  ['M11 나이 비정상 직업 기록도 자격 근거로 씀', 'script.js', "if (!Number.isFinite(a) || a < 0 || (Number.isFinite(Number(s.age)) && a > Number(s.age))) continue;   // 재검수 수정 3", "if (false) continue;   // 재검수 수정 3"],
  ['M12 고용 종료 기록도 직업 이력으로 셈', 'script.js', "        if (!x || x.type !== 'job' || x.kind != null || typeof x.text !== 'string') continue;\n        const a = Number(x.age);", "        if (!x || x.type !== 'job' || typeof x.text !== 'string') continue;\n        const a = Number(x.age);"],
  ['M13 수렵자 전투 경험 조건 무시', 'script.js', "    if (e.eventsAtLeast && e.eventsAtLeast.ids.reduce(", "    if (false && e.eventsAtLeast && e.eventsAtLeast.ids.reduce("],
  ['M14 내성 사건 경험 조건 무시', 'script.js', "    if (Array.isArray(e.events) && !e.events.some(", "    if (false && Array.isArray(e.events) && !e.events.some("],
  ['M15 전투 횟수에 음수를 그대로 더함', 'script.js', "Math.max(0, Number(S.eventCounts[id]))", "Number(S.eventCounts[id])"],
  ['M16 신비 학자 표지 조건 무시', 'script.js', "    if (Array.isArray(e.flags) && !e.flags.every(", "    if (false && Array.isArray(e.flags) && !e.flags.every("],
  ['M18 신비 발현 확률 무시', 'script.js', "    if (p == null) return true;\n", "    return true;\n"],
  ['M19 신비 성장 2년 주기로 돌아감', 'script.js', "s.age % 4 === 0", "s.age % 2 === 0"],
  ['M20 발현 확률 범위 검사 생략', 'script.js', "e.chancePermille < 1 || e.chancePermille > 999", "false"],
  ['M21 고른 선택지를 기록하지 않음', 'script.js', "        if (w.has(k)) m[k] =", "        if (false) m[k] ="],
  ['M22 판정 결과(ok/fail)를 기록하지 않음', 'script.js', "        if (k2 && w.has(k2)) m[k2] =", "        if (false) m[k2] ="],
  ['M27 자격에 안 쓰는 선택도 기록', 'script.js', "        if (!w.has(k) && !(k2 && w.has(k2))) return;", "        w.add(k); if (k2) w.add(k2);"],
  ['M28 번호 선행 0 허용', 'script.js', "const DEVABIL_PICK_RE = /^([a-z0-9_]+):(0|[1-9]\\d*)(?::(ok|fail))?$/;", "const DEVABIL_PICK_RE = /^([a-z0-9_]+):(\\d+)(?::(ok|fail))?$/;"],
  ['M23 내성 독 공격 경험 조건 무시', 'script.js', "    if (Array.isArray(e.picks) && !e.picks.some(", "    if (false && Array.isArray(e.picks) && !e.picks.some("],
  ['M24 수렵자 싸우는 선택 횟수 조건 무시', 'script.js', "    if (e.picksAtLeast && e.picksAtLeast.picks.reduce(", "    if (false && e.picksAtLeast && e.picksAtLeast.picks.reduce("],
  ['M25 선택 횟수 음수를 그대로 씀', 'script.js', "return Number.isInteger(v) && v > 0 ? v : 0;   // 음수", "return Number.isInteger(v) ? v : 0;   // 음수"],
  ['M26 결과 접미사를 판정 없는 선택지에도 허용', 'script.js', "return !!ch && (!m[3] || !!ch.chance); });", "return !!ch; });"],
  ['M10 결과 화면 요약 누락', 'script.js', '{ const das = devAbilitySummary(S); if (das) lines.push(das); }', '']
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
let caught = 0;
for (const [name, file, from, to] of MUT) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'w1mut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { console.log(`FAIL ${name}: 치환 대상 ${n}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
  fs.writeFileSync(p, src.replace(from, () => to));
  const r = spawnSync(process.execPath, [path.join(__dirname, 'w1_test.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8' });
  const res = (r.stdout.match(/RESULT: .*/) || ['(없음: ' + String(r.stderr).split('\n')[0].slice(0, 80) + ')'])[0], killed = r.status !== 0;
  if (killed) caught++;
  console.log(`${killed ? 'PASS' : 'FAIL'} ${name}: ${killed ? '잡힘' : '놓침'} — ${res}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`RESULT: ${caught === MUT.length ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (w1_mutation)`);
process.exitCode = caught === MUT.length ? 0 : 1;
