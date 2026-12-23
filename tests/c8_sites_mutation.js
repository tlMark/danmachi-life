// C8 1단계(파밀리아 시설 표 · atFamiliaSiteOf) 변이 시험: 게임 사본(임시 폴더)에 결함을 하나씩 넣고 c8_sites_test 가 실패하는지 본다. 디스크의 게임 파일은 바꾸지 않는다.
// 사용: node tests/c8_sites_mutation.js — 모든 변이가 잡히면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['M1 거주지 기준으로 잘못 봄', 'script.js', "const r = S.location && S.location.regionId, list = (typeof id", "const r = S.residence && S.residence.regionId, list = (typeof id"],
  // (hasOwnProperty 검사 제거는 등가 변이라 넣지 않음: Object.prototype 에 배열 속성이 없어 Array.isArray 검사가 같은 결과를 낸다. 방어용 이중 검사로 둔다)
  ['M3 match 연결 누락', 'script.js', "    if (Object.prototype.hasOwnProperty.call(c, 'atFamiliaSiteOf') && !atFamiliaSiteOfFam(c.atFamiliaSiteOf)) return false;", ""],
  ['M4 가게 이름 근거(8권 간판)를 지움', 'events.js', " · 8권 코이네 공통어 간판 「푸른 약포」, 듀얼 포션 판매", ""],
  ['M5 시설 지역 변경', 'events.js', "siteId: 'blue_pharmacy', region: 'orario'", "siteId: 'blue_pharmacy', region: 'melen'"],
  ['M6 북동쪽 공방 위치 근거를 지움', 'events.js', " · 「마석제품은 이곳 북동쪽 거리에서 만들어진다」", ""],
  ['M7 바벨 매장 소유 근거(4권)를 지움', 'events.js', " · 4권 「처음으로 【헤파이스토스 파밀리아】의 가게를 찾아갔던 날」", ""]
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
let caught = 0;
for (const [name, file, from, to] of MUT) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'c8mut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { console.log(`FAIL ${name}: 치환 대상 ${n}회`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
  fs.writeFileSync(p, src.replace(from, to));
  const r = spawnSync(process.execPath, [path.join(__dirname, 'c8_sites_test.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8' });
  const res = (r.stdout.match(/RESULT: .*/) || ['(없음)'])[0], killed = r.status !== 0;
  if (killed) caught++;
  console.log(`${killed ? 'PASS' : 'FAIL'} ${name}: ${killed ? '잡힘' : '놓침'} — ${res}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`RESULT: ${caught === MUT.length ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (c8_sites_mutation)`);
process.exitCode = caught === MUT.length ? 0 : 1;
