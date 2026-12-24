// B1a-3(이름 · 삶의 결 · 인생 지도) 변이 시험: 게임 사본(임시 폴더)에 결함을 하나씩 넣고 b1a_life_test 가 실패하는지 본다. 디스크의 게임 파일은 바꾸지 않는다.
// 사용: node tests/b1a_life_mutation.js — 모든 변이가 잡히면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['M1 이름을 S 에 저장', 'script.js', '    playerName = cleanPlayerName(v);\n', '    playerName = cleanPlayerName(v); if (S) S.name = playerName;\n'],
  ['M2 꺾쇠를 남김', 'script.js', '.replace(/[\\u0000-\\u001f\\u007f<>]/g, \'\')', '.replace(/[\\u0000-\\u001f\\u007f]/g, \'\')'],
  ['M3 삶의 결 줄 누락', 'script.js', "    { const lt = lifeTexture(S); if (lt) lines.push('', `삶의 결: ${lt.label}`, lt.reason); }", ''],
  ['M4 같은 점수에서 뒤 순서 선택', 'script.js', 'if (best === null || score[k] > score[best]) best = k;', 'if (best === null || score[k] >= score[best]) best = k;'],
  ['M5 지도 칸 우선순위 바뀜(사건이 업적보다 먼저)', 'script.js', "const kind = ms.has(a) ? 'milestone' : lv.has(a) ? 'level' : ev.has(a) ? 'event'", "const kind = ev.has(a) ? 'event' : ms.has(a) ? 'milestone' : lv.has(a) ? 'level'"],
  ['M6 지도 마지막 해 빠짐', 'script.js', 'for (let a = 0; a <= last; a++) {', 'for (let a = 0; a < last; a++) {'],
  ['M7 분류가 S 를 바꿈', 'script.js', '        const kids = rel.filter(r => r && r.subType === \'child\').length;', '        const kids = rel.filter(r => r && r.subType === \'child\').length; s.textureSeen = true;'],
  // PT-1(2026-12-11) 의도적 시험 변경: 이름 칸 읽기가 btn-start 처리기에서 ptApplyNameInput(파일 끝, 비면 무작위 이름)으로 옮겨져 치환 대상 줄을 바꿈(변이 뜻은 같음 — 칸을 읽지 않음)
  ['M9 환생하기 버튼이 이름을 안 읽음', 'script.js', "    const i = $('player-name'); setPlayerName(i ? i.value : '');", ''],
  ['M10 은퇴 뒤 기간을 근속으로 셈(수정 전 로직)', 'script.js', '            craft: cc.has ? 2 + Math.min(3, Math.floor(cc.years / 10)) : 0,', "            craft: CRAFT_JOBS.includes(s.job) || (s.job === 'retired' && (s.logHistory || []).some(x => x && x.type === 'job')) ? 2 + Math.min(3, Math.floor(Math.max(0, num(s.age) - num(s.jobSince)) / 10)) : 0,"],
  ['M11 은퇴 구간도 손 경력에 더함', 'script.js', "    const add = (job, y) => { if (job && CRAFT_JOBS.includes(job) &&", "    const add = (job, y) => { if (job && (CRAFT_JOBS.includes(job) || job === 'retired') &&"],
  // W-1(2026-12-05) 뒤 devAbilityJobsHeld 에 같은 거름 줄이 생겨 craftCareer 쪽만 고르도록 다음 줄(나이 읽기)까지 붙여 찾는다
  ['M12 고용 종료 기록도 직업 구간으로 셈', 'script.js', "if (!x || x.type !== 'job' || x.kind != null || typeof x.text !== 'string') continue;\n        const m = /^직업이 (.+)\\(으\\)로 바뀌었다\\.$/.exec(x.text); const a0 = num(x.age)", "if (!x || x.type !== 'job' || typeof x.text !== 'string') continue;\n        const m = /^직업이 (.+)\\(으\\)로 바뀌었다\\.$/.exec(x.text); const a0 = num(x.age)"],
  ['M13 마지막 기록을 지금 나이까지 셈', 'script.js', '        if (Number.isFinite(since) && since >= e.age) add(e.job, since - e.age);', '        if (Number.isFinite(nowAge) && nowAge >= e.age) add(e.job, nowAge - e.age);'],
  ['M15 음수 · 지금 나이 초과 직업 기록 나이를 그대로 씀(재검수 전 판)', 'script.js', "a = Number.isFinite(a0) && a0 >= 0 && !(Number.isFinite(num(s.age)) && a0 > num(s.age)) ? a0 : NaN;", "a = a0;"],
  ['M14 200세 초과 생략 표시 없음', 'script.js', "head.textContent = over > 0 ? `인생 지도 (200세까지 · 이후 ${over}년 생략)` : '인생 지도';", "head.textContent = '인생 지도';"],
  ['M8 이름 없을 때도 이름 줄', 'script.js', "        ...(playerName ? [`${playerName}의 일생`] : []),", "        ...[`${playerName || '이름 없는 자'}의 일생`],"]
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
let caught = 0;
for (const [name, file, from, to] of MUT) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b1almut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { console.log(`FAIL ${name}: 치환 대상 ${n}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
  fs.writeFileSync(p, src.replace(from, () => to));
  const r = spawnSync(process.execPath, [path.join(__dirname, 'b1a_life_test.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8' });
  const res = (r.stdout.match(/RESULT: .*/) || ['(없음: ' + String(r.stderr).split('\n')[0].slice(0, 80) + ')'])[0], killed = r.status !== 0;
  if (killed) caught++;
  console.log(`${killed ? 'PASS' : 'FAIL'} ${name}: ${killed ? '잡힘' : '놓침'} — ${res}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`RESULT: ${caught === MUT.length ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (b1a_life_mutation)`);
process.exitCode = caught === MUT.length ? 0 : 1;
