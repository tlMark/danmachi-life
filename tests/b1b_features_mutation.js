// B1b-2 ~ B1b-4 변이 시험: 게임 사본(임시 폴더)의 #26 시드 · #20 태어날 곳 · #15 무거운 장면 요약 · #14 출처 표기 코드에 결함을 하나씩 넣고
// 해당 시험(b1b_seed_test · b1b_birth_test · b1b_heavy_test · b1b_source_test · QA1 수정 1 의 b1b_storage_test)이 실패하는지 본다. 디스크의 게임 파일은 바꾸지 않는다.
// 사용: node tests/b1b_features_mutation.js — 모든 변이가 잡히면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  // [이름, 시험, 파일, 원문, 바꿀 글]
  ['FM1 시드 범위 검사 빠짐', 'b1b_seed_test', 'script.js', "return n <= 0xFFFFFFFF ? n >>> 0 : null;", "return n >>> 0;"],
  ['FM2 시드 칸 값을 무시(늘 새 시드)', 'b1b_seed_test', 'script.js', "b1bSeed = typed != null ? typed : b1bNewSeed();", "b1bSeed = b1bNewSeed();"],
  ['FM3 시드 생성기 대신 원래 난수원 유지', 'b1b_seed_test', 'script.js', "Math.random = b1bSeededRandom(b1bSeed); b1bSeedGen", "b1bSeedGen"],
  ['FM4 시드 표시가 세대를 보지 않음', 'b1b_seed_test', 'script.js', "typeof b1bSeed === 'number' && b1bSeedGen === lifeGen ? b1bSeed : null", "typeof b1bSeed === 'number' ? b1bSeed : null"],
  ['FM5 고른 출신지가 다음 세대에도 남음', 'b1b_birth_test', 'script.js', "if (b1bBirthPick != null && b1bBirthGen === lifeGen) { const o", "if (b1bBirthPick != null) { const o"],
  ['FM6 고른 출신지 무시', 'b1b_birth_test', 'script.js', "const origin = b1bBirthOrigin(getRandomItemByWeight(gachaData.origins));", "const origin = getRandomItemByWeight(gachaData.origins);"],   // PT3-A 의도적 시험 변경: 고르기 적용 지점이 startLife 첫 추첨 줄로 옮겨 감(S.origin 줄의 감싸기는 이제 중복 · 무효)
  ['FM7 목록에 없는 출신지 허용', 'b1b_birth_test', 'script.js', "b1bBirthPick = o ? o.id : null; b1bBirthGen = o ? lifeGen + 1 : -1;", "b1bBirthPick = id || null; b1bBirthGen = id ? lifeGen + 1 : -1;"],
  ['FM8 요약이 연표 기록까지 바꿈', 'b1b_heavy_test', 'script.js', "text: String(text).replace(/<[^>]*>/g, '') });", "text: String(typeof heavySoften === 'function' ? heavySoften(text) : text).replace(/<[^>]*>/g, '') });"],
  ['FM9 요약 기본 켜짐', 'b1b_heavy_test', 'script.js', "return typeof localStorage !== 'undefined' && localStorage.getItem(HEAVY_KEY) === '1';", "return true;"],
  ['FM10 사망 결과 글 요약 빠짐', 'b1b_heavy_test', 'script.js', "        if (h.death.has(text)) { heavyShownGen = lifeGen; return HEAVY_DEATH; }\n", ""],
  ['FM11 요약 안내 빠짐', 'b1b_heavy_test', 'script.js', "renderB1bSeed(); renderHeavyNotice();", "renderB1bSeed();"],
  ['FM12 사인 줄 요약 빠짐', 'b1b_heavy_test', 'script.js', "    lines.push(`사인: ${heavyCause(rec.cause)}`);\n", "    lines.push(`사인: ${rec.cause}`);\n"],
  ['FM13 출처 등급 하나 틀림(멜렌 원작 확정)', 'b1b_source_test', 'script.js', "melen: ['unverified', '2차 자료']", "melen: ['canon', '2차 자료']"],
  ['FM14 지난 소속 파밀리아 빠짐', 'b1b_source_test', 'script.js', "for (const m of (Array.isArray(s.familiaHistory) ? s.familiaHistory : []))", "for (const m of [])"],
  ['FM15 표에 없는 id 를 원작 확정으로', 'b1b_source_test', 'script.js', ": { grade: 'unverified', label: SOURCE_GRADE_LABELS.unverified, basis: '등급 미조사' };", ": { grade: 'canon', label: SOURCE_GRADE_LABELS.canon, basis: '등급 미조사' };"],
  ['FM16 결과 화면이 출처 칸을 그리지 않음', 'b1b_source_test', 'script.js', " renderB1bSources(S);", ""],
  ['FM17 수치 게임 고유 안내 빠짐', 'b1b_source_test', 'script.js', "        out.push('확률 · 나이 · 가격 · 성장 수치는 모두 게임 고유 규칙입니다. 등급은 원작 고증 등록부(r8) 기준이며, 새로 확인되면 바뀝니다.');\n", ""],
  // QA1 수정 1(2026-12-06): 저장소 쓰기 실패 처리 → b1b_storage_test
  ['FM18 쓰기 결과 무시(늘 저장됨으로 봄)', 'b1b_storage_test', 'script.js', "const saved = { past: b1bWrite(PAST_LIVES_KEY, past) === true, col: b1bWrite(COLLECTION_KEY, m.col) === true };", "b1bWrite(PAST_LIVES_KEY, past); b1bWrite(COLLECTION_KEY, m.col); const saved = { past: true, col: true };"],
  ['FM19 저장소 객체 존재로 안내 판정(QA 지적 원래 결함)', 'b1b_storage_test', 'script.js', "const stored = !!(saved && saved.col);", "const stored = b1bStore() !== null;"],
  ['FM20 전생 기록 저장 실패인데 이전 기록 표시', 'b1b_storage_test', 'script.js', "    if (!saved.past) past = [rec];\n", ""],
  ['FM21 도감 저장 실패인데 이전 도감 표시', 'b1b_storage_test', 'script.js', "    if (!saved.col) m = mergeCollection({}, rec);\n", ""],
  ['FM22 전생 기록 저장 실패 안내 빠짐', 'b1b_storage_test', 'script.js', "(saved && saved.past ? '' : '\\n(이 브라우저에 전생 기록을 저장할 수 없어 이번 생애만 보여 줍니다)')", "''"],
  ['FM23 같은 생애 다시 그리기 때 처음 결과를 쓰지 않음', 'b1b_storage_test', 'script.js', "if (rec && b1bRecordedGen === lifeGen && b1bLastRecord && b1bLastRecord.gen === lifeGen) return b1bLastRecord.out;", "if (false) return null;"],
  ['FM24 부분 실패 키 혼동(도감 실패로 전생 기록을 줄임)', 'b1b_storage_test', 'script.js', "if (!saved.past) past = [rec];", "if (!saved.col) past = [rec];"]
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', 'docs/canon'];
let caught = 0;
for (const [name, test, file, from, to] of MUT) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b1bfmut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { console.log(`FAIL ${name}: 치환 대상 ${n}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
  fs.writeFileSync(p, src.replace(from, () => to));
  const r = spawnSync(process.execPath, [path.join(__dirname, test + '.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8', timeout: 900000 });
  const res = (String(r.stdout).match(/RESULT: .*/) || ['(없음: ' + String(r.stderr).split('\n')[0].slice(0, 80) + ')'])[0], killed = r.status !== 0;
  const firstFail = (String(r.stdout).match(/^FAIL (B1\S+)/m) || [, '-'])[1];
  if (killed) caught++;
  console.log(`${killed ? 'PASS' : 'FAIL'} ${name}: ${killed ? '잡힘' : '놓침'} — ${res} · 첫 실패 ${firstFail}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`RESULT: ${caught === MUT.length ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (b1b_features_mutation)`);
process.exitCode = caught === MUT.length ? 0 : 1;
