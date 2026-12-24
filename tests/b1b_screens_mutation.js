// B1b-1 변이 시험: 게임 사본(임시 폴더)의 B1b-1 화면 코드에 결함을 하나씩 넣고 b1b_screens_test 가 실패하는지 본다.
// 디스크의 게임 파일은 바꾸지 않는다. 사용: node tests/b1b_screens_mutation.js — 모든 변이가 잡히면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['BM1 같은 생애를 그릴 때마다 기록', 'script.js', "    if (!rec || b1bRecordedGen === lifeGen) return", "    if (!rec) return", ["if (rec && b1bRecordedGen === lifeGen && b1bLastRecord && b1bLastRecord.gen === lifeGen) return b1bLastRecord.out;", "if (false) return null;"]],   // QA1 수정 1 뒤 같은 생애 처음 결과 재사용 줄도 같은 막음이라 둘 다 뺀다(하나만 빼면 동치 변이)
  ['BM2 전생 기록 상한 없음', 'script.js', ".slice(0, PAST_LIVES_MAX);", ";"],
  ['BM3 기록하며 S 에 표시를 남김', 'script.js', "    b1bRecordedGen = lifeGen;\n", "    b1bRecordedGen = lifeGen; S.b1bRecorded = true;\n"],
  ['BM4 지우기 한 번에 실행', 'script.js', "            if (!armed) { armed = true;", "            if (false) { armed = true;"],
  ['BM5 새로 연 항목 표시 누락', 'script.js', "((fresh[k] || []).includes(x.id) ? '새 ' : '')", "''"],
  ['BM6 인연 목록 순서 정렬 빠짐', 'script.js', ".slice().sort((a, b) => (order[a.subType] ?? 9) - (order[b.subType] ?? 9))", ""],
  ['BM7 수집 값의 형식 검사 빠짐', 'script.js', "col[k].filter(x => typeof x === 'string').slice(0, 200)", "col[k].slice(0, 200)"],
  ['BM8 결과 화면이 B1b 를 그리지 않음', 'script.js', "renderLifeMap(S); renderB1bResult(S);", "renderLifeMap(S);"],
  ['BM9 저장 불가 안내 빠짐', 'script.js', "(stored ? '' : '\\n(이 브라우저에 저장할 수 없어 이번 생애만 셉니다)')", "''"],
  ['BM10 다시 환생하기가 추모관을 다시 그리지 않음', 'script.js', "{ switchScreen('screen-start'); renderB1bStart(); }", "{ switchScreen('screen-start'); }"],
  ['BM11 공유 카드에 사인 빠짐', 'script.js', "    lines.push(`사인: ${heavyCause(rec.cause)}`);\n", ""],
  ['BM12 환생 횟수를 세지 않음', 'script.js', "+ (rec ? 1 : 0);", ";"]
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
let caught = 0;
for (const [name, file, from, to, also] of MUT) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b1bmut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { console.log(`FAIL ${name}: 치환 대상 ${n}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
  let out = src.replace(from, () => to);
  if (also) { const m = out.split(also[0]).length - 1; if (m !== 1) { console.log(`FAIL ${name}: 추가 치환 대상 ${m}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; } out = out.replace(also[0], () => also[1]); }
  fs.writeFileSync(p, out);
  const r = spawnSync(process.execPath, [path.join(__dirname, 'b1b_screens_test.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8' });
  const res = (r.stdout.match(/RESULT: .*/) || ['(없음: ' + String(r.stderr).split('\n')[0].slice(0, 80) + ')'])[0], killed = r.status !== 0;
  const firstFail = (r.stdout.match(/^FAIL (B1B-\S+)/m) || [, '-'])[1];
  if (killed) caught++;
  console.log(`${killed ? 'PASS' : 'FAIL'} ${name}: ${killed ? '잡힘' : '놓침'} — ${res} · 첫 실패 ${firstFail}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`RESULT: ${caught === MUT.length ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (b1b_screens_mutation)`);
process.exitCode = caught === MUT.length ? 0 : 1;
