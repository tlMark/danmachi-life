// P3/N1 묶음 2 ~ 4 변이 시험: 게임 사본(임시 폴더)에 결함을 하나씩 넣고 p3n1_gates_test 가 실패하는지 본다. 디스크의 게임 파일은 바꾸지 않는다.
// 사용: node tests/p3n1_gates_mutation.js — 모든 변이가 잡히면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['M1 notFamiliaIn 판정 뒤집힘', 'script.js', "if (c.notFamiliaIn && S.familia && c.notFamiliaIn.includes(S.familia.id)) return false;", "if (c.notFamiliaIn && !(S.familia && c.notFamiliaIn.includes(S.familia.id))) return false;"],
  ['M2 C9 거주지 기준으로 잘못 봄', 'script.js', "const here = S.location ? S.location.regionId : null;", "const here = S.residence ? S.residence.regionId : null;"],
  ['M3 C9 관문을 켜도 필터 0', 'script.js', "exclude: recruitExcludedFamilias().concat(recruitHomeExcluded())", "exclude: recruitExcludedFamilias()"],
  ['M4 C3 tavern 시설 조건 누락', 'script.js', "t.cond.atSiteOf = 'hostess';", ""],
  ['M5 C3-K 지역 목록에 orario 포함', 'events.js', "localTavernRegions: ['rakia',", "localTavernRegions: ['orario', 'rakia',"],
  ['M6 C4 길드 선택지 시설 조건 누락', 'script.js', "l.choices[0].cond = { atSiteOf: 'guild' };", ""],
  ['M7 C1 가′ conscript 제외 누락', 'script.js', "c.cond.notFamiliaIn = ['ares'];", ""],
  ['M8 C2 비팔나판에도 위업', 'events.js', "ok: { text: '맨 앞에서 버텨 내고 살아 돌아왔다.', fx: { power: 5 } }", "ok: { text: '맨 앞에서 버텨 내고 살아 돌아왔다.', fx: { power: 5, feat: 1 } }"],
  ['M9 C6 고용처를 지우지 않음', 'script.js', "    S.employer = null;\n    sayDomOnly(text, 'result');", "    sayDomOnly(text, 'result');"],
  ['M10 C6 setJob 일괄 해제로 구현', 'script.js', "    if (previous !== job) S.jobSince = S.age;", "    if (previous !== job) { S.jobSince = S.age; S.employer = null; }"],
  ['M12 JSON.parse 복사로 되돌림(하네스 영역 결함)', 'script.js', 'const D = P3N1_DATA, copy = p3n1Copy, ev =', 'const D = P3N1_DATA, copy = v => JSON.parse(JSON.stringify(v)), ev ='],
  ['M13 선봉 인연도 조건 누락(팔나판)', 'events.js', "cond: { flags: ['falna'], min: { bond: 50, hp: 26 } }", "cond: { flags: ['falna'], min: { hp: 26 } }"],
  ['M14 선봉 hp 하한 누락(비팔나판)', 'events.js', "cond: { noFlags: ['falna'], min: { bond: 50, hp: 26 } }", "cond: { noFlags: ['falna'], min: { bond: 50 } }"],
  // ChatGPT 1차 QA1 수정본 검수(2026-12-04) 수정 1: 조건 하나씩 · 판 하나씩 독립 변이(M13 · M14 와 짝)
  ['M15 선봉 hp 하한 누락(팔나판)', 'events.js', "cond: { flags: ['falna'], min: { bond: 50, hp: 26 } }", "cond: { flags: ['falna'], min: { bond: 50 } }"],
  ['M16 선봉 인연도 조건 누락(비팔나판)', 'events.js', "cond: { noFlags: ['falna'], min: { bond: 50, hp: 26 } }", "cond: { noFlags: ['falna'], min: { hp: 26 } }"],
  // 활성화(2026-12-04) 뒤: 기본값이 켜짐이므로 변이는 '기본값 하나가 꺼짐(활성화 일부 되돌림)'으로 바꾼다
  ['M11 관문 기본값 하나 꺼짐(regionFilter)', 'script.js', "const P3N1_GATES = { regionFilter: true,", "const P3N1_GATES = { regionFilter: false,"],
  ['M17 관문 기본값 하나 꺼짐(employEnd)', 'script.js', "employEnd: true };", "employEnd: false };"]
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
let caught = 0;
for (const [name, file, from, to] of MUT) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p3n1mut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { console.log(`FAIL ${name}: 치환 대상 ${n}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
  fs.writeFileSync(p, src.replace(from, to));
  const r = spawnSync(process.execPath, [path.join(__dirname, 'p3n1_gates_test.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8' });
  const res = (r.stdout.match(/RESULT: .*/) || ['(없음)'])[0], killed = r.status !== 0;
  if (killed) caught++;
  console.log(`${killed ? 'PASS' : 'FAIL'} ${name}: ${killed ? '잡힘' : '놓침'} — ${res}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`RESULT: ${caught === MUT.length ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (p3n1_gates_mutation)`);
process.exitCode = caught === MUT.length ? 0 : 1;
