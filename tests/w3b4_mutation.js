// W-3 · B4 · W13 변이 시험: 게임 사본(임시 폴더)의 W3/B4 코드에 결함을 하나씩 넣고 w3b4_test 가 기대한 항목에서 실패하는지 본다. 판정기는 b2h_mutation 과 같다.
// 사용: node tests/w3b4_mutation.js — 모든 변이가 '잡힘'이고 대조 변이가 '오류'면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['WBM1 W3 관문 기본 끔(활성화 되돌림)', 'w3b4_test', 'script.js', 'const W3_GATES = { wargame: true,', 'const W3_GATES = { wargame: false,', ['W-0a']],   // 2026-12-11 활성화: 켬 → 끔 변이로 뒤집음
  ['WBM2 B4 관문 기본 끔(활성화 되돌림)', 'w3b4_test', 'script.js', 'const B4_GATES = { companion: true,', 'const B4_GATES = { companion: false,', ['W-0a']],
  ['WBM3 동료 진행에 난수', 'w3b4_test', 'script.js', "const p = w3b4Hash(`cmpy:${C.key}:${i}:${S.age}`) % 1000", 'const p = Math.floor(Math.random() * 1000)', ['W-0b']],
  ['WBM4 비모험자 사건이 던전 지역', 'w3b4_test', 'script.js', "b4_companion_work: { gate: ['B4', 'companion'], area: ['surface']", "b4_companion_work: { gate: ['B4', 'companion'], area: ['dungeon']", ['W-2b']],
  ['WBM5 길드 의뢰 직업 조건 빠짐', 'w3b4_test', 'script.js', "w3_guild_quest', w: 8, cool: 3, cond: { dungeonReach: true, canEnterDungeon: true, age: [13, 60], job: ['adventurer'],", "w3_guild_quest', w: 8, cool: 3, cond: { dungeonReach: true, canEnterDungeon: true, age: [13, 60],", ['W-2b']],
  ['WBM6 관문 섞임(신회가 전쟁유희 관문)', 'w3b4_test', 'script.js', "w3_denatus_news: { gate: ['W3', 'denatus']", "w3_denatus_news: { gate: ['W3', 'wargame']", ['W-2c', 'W-2e']],
  ['WBM7 동료 3명 비율 커짐', 'w3b4_test', 'script.js', 'cmpCount: Object.freeze([[1, 50], [2, 35], [3, 15]])', 'cmpCount: Object.freeze([[1, 20], [2, 30], [3, 50]])', ['W-3a']],
  ['WBM8 이름 겹침 허용', 'w3b4_test', 'script.js', 'while (used.has(nm) && g++ < W3B4_DATA.cmpNames.length)', 'while (false)', ['W-3b']],
  ['WBM9 소식 표지를 지우지 않음', 'w3b4_test', 'script.js', "    w3b4DelFlag('b4_cmp_news');   // 지난해 소식 표지는 한 해만 유효", '', ['W-3c']],
  ['WBM10 비모험자 동료도 죽음', 'w3b4_test', 'script.js', '        if (c.adventurer) {', '        if (true) {', ['W-3e']],
  ['WBM11 소속 바뀌어도 동료 유지', 'w3b4_test', 'script.js', "if (S.b4Companions) S.b4Companions.list.forEach(c => { if (c.status === 'active') c.status = 'apart'; });\n    const prev", '\n    const prev', ['W-3f']],   // 2026-12-11 N1 뒤 같은 줄이 2곳이 되어 키가 바뀌는 쪽(const prev 앞)만 지운다
  ['WBM12 레벨 상한 없음', 'w3b4_test', 'script.js', '&& c.level < W3B4_DATA.cmpMaxLevel) { c.level++;', ') { c.level++;', ['W-3d2']],
  ['WBM13 승진 문턱 2년', 'w3b4_test', 'script.js', 'rankYears: Object.freeze([0, 3, 8])', 'rankYears: Object.freeze([0, 2, 8])', ['W-4b']],
  ['WBM14 거절해도 같은 직급 다시 묻기', 'w3b4_test', 'script.js', 'if (R.offer == null && can > R.asked) { R.offer = R.asked + 1;', 'if (R.offer == null && can > R.rank) { R.offer = R.rank + 1;', ['W-4e']],
  ['WBM15 수락해도 직급 안 올림', 'w3b4_test', 'script.js', "if (S.flags.includes('b4_promo_yes')) R.rank = R.offer;", '', ['W-4g']],
  ['WBM16 모험자도 승진', 'w3b4_test', 'script.js', "guild_staff: ['견습 직원', '창구 직원', '창구 책임자'],", "guild_staff: ['견습 직원', '창구 직원', '창구 책임자'], adventurer: ['신참', '중견', '간부'],", ['W-4j']],
  ['WBM17 해마다 연결 끊김', 'w3b4_test', 'script.js', 'b2mYearly(); w3b4Yearly();', 'b2mYearly();', ['W-0c', 'W-5c']],
  ['WBM18 동료 이름에 원작 인물', 'w3b4_test', 'script.js', "cmpNames: Object.freeze(['로웬',", "cmpNames: Object.freeze(['아이즈', '로웬',", ['W-0e']],
  // 2026-12-11 루카 카드 "권장안 전부"(N1 · N2 · N3 · N5 · B1) 변이
  ['WBM19 N1 무소속 동기 없음', 'w3b4_test', 'script.js', 'if (W3B4_DATA.cmpJobs.includes(S.job) && Number.isFinite(S.jobSince)) return', 'if (false) return', ['W-6a', 'W-3g']],
  ['WBM20 N2 아마조네스 · 제노스 허용', 'w3b4_test', 'script.js', "cmpRaceExclude: Object.freeze(['amazon', 'xenos'])", 'cmpRaceExclude: Object.freeze([])', ['W-6d']],
  ['WBM21 N2 종족을 난수로', 'w3b4_test', 'script.js', "race: b4CompanionRace(w3b4Hash('cmprace:' + key + ':' + i))", 'race: b4CompanionRace(Math.floor(Math.random() * 1e9))', ['W-0b', 'W-6d']],
  ['WBM22 N3 부상이 풀리지 않음', 'w3b4_test', 'script.js', '                c.injured = null;\n', '', ['W-6f']],
  ['WBM23 N3 다친 동료도 던전 동행(적격 조건에서 부상 빠짐)', 'w3b4_test', 'script.js', "c.adventurer === true && c.injured == null; }", 'c.adventurer === true; }', ['W-6g', 'W-6k1']],   // r3: 적격 함수로 바뀌어 대상 갱신
  ['WBM24 N3 동료 부상이 플레이어 hp 를 깎음', 'w3b4_test', 'script.js', '{ c.injured = S.age; news', '{ c.injured = S.age; S.hp -= 5; news', ['W-6g']],
  ['WBM25 N5 도시 사건에 hp 피해', 'w3b4_test', 'script.js', "text: '겁에 질린 아이들의 손을 잡고 길드 쪽으로 이끌었다.', fx: { bond: 2 } }", "text: '겁에 질린 아이들의 손을 잡고 길드 쪽으로 이끌었다.', fx: { bond: 2, hp: -30 } }", ['W-6i']],
  // r3(ChatGPT r2 1차 수정 1): 던전 동행자 적격 조건 변이
  ['WBM27 적격 조건에서 모험자 빠짐', 'w3b4_test', 'script.js', "c.status === 'active' && c.adventurer === true && c.injured == null", "c.status === 'active' && c.injured == null", ['W-6k2', 'W-6k3']],
  ['WBM28 동행 사건이 활동 표지만 봄', 'w3b4_test', 'script.js', "flags: ['falna', 'b4_cmp_dive']", "flags: ['falna', 'b4_cmp_active']", ['W-6k1', 'W-6k2', 'W-6k4']],
  ['WBM29 동행 선택이 적격 조건을 안 씀', 'w3b4_test', 'script.js', "dive ? b4DiveEligible(c) : c.status === 'active'", "c.status === 'active'", ['W-6k3', 'W-6k5']],
  ['WBM30 후보 표지가 부상을 안 봄', 'w3b4_test', 'script.js', 'if (C.list.some(b4DiveEligible))', "if (C.list.some(c => c.status === 'active' && c.adventurer))", ['W-6k1', 'W-6k4']],
  ['WBM31 동행 없을 때 본문이 동행을 말함', 'w3b4_test', 'script.js', "'함께 들어갈 동료가 없어, 던전 입구에서 발길을 돌렸다.'", "'동료와 함께 던전에 들어갔다.'", ['W-6k1']],
  ['WBM32 지상 마석 환전에 dungeonReach(활성화 때 고친 것 되돌림)', 'w3b4_test', 'script.js', "cond: { canEnterDungeon: true, age: [12, 65], job: ['adventurer'], flags: ['falna'], locationIn: ['orario'] }", "cond: { dungeonReach: true, canEnterDungeon: true, age: [12, 65], job: ['adventurer'], flags: ['falna'] }", ['W-2i']],
  ['WBM26 B1 승진 가중치 60 그대로', 'w3b4_test', 'script.js', "id: 'b4_promotion', w: 20,", "id: 'b4_promotion', w: 60,", ['W-6j']],
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
// 2026-12-07 W-2 ChatGPT 1차 수정 3: 종료 코드만 보지 않는다. '잡힘'은 다음을 모두 만족할 때만이다.
//   ① 시험 프로세스가 정상 종료(타임아웃 · 신호 · spawn 오류 없음) · 종료 코드 정확히 1
//   ② 마지막 RESULT 줄이 'RESULT: FAIL n/m (<시험 이름>)' 형식
//   ③ 예외로 끝난 시험 블록 없음('— 예외' 줄 없음)
//   ④ 그 변이에서 기대한 항목(expect 목록) 중 하나 이상이 FAIL
// ①~③ 위반은 '오류'(시험 실행 자체의 문제), ④만 어긋나면 '놓침(기대 밖 항목만 실패)'으로 따로 센다. 둘 다 이 시험의 실패다.
function judge([name, test, file, from, to, expect]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'w3b4mut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { fs.rmSync(dir, { recursive: true, force: true }); return { verdict: '오류', line: `${name}: 오류 — 치환 대상 ${n}회` }; }
  fs.writeFileSync(p, src.replace(from, () => to));
  const r = spawnSync(process.execPath, [path.join(__dirname, test + '.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8', timeout: 900000 });
  const outText = String(r.stdout || ''), lines = outText.split('\n').filter(Boolean);
  const last = lines.length ? lines[lines.length - 1] : '';
  const resOk = new RegExp('^RESULT: FAIL \\d+/\\d+ \\(' + test + '\\)$').test(last);
  const fails = lines.filter(l => l.startsWith('FAIL ')).map(l => l.slice(5).split(/[\s—]/)[0]);
  const exc = lines.some(l => l.startsWith('FAIL ') && / — 예외 /.test(l));
  const hit = expect.filter(id => fails.includes(id));
  let verdict, why = '';
  if (r.error || r.signal || r.status === null) { verdict = '오류'; why = `프로세스 이상(${r.error ? r.error.code || r.error.message : 'signal ' + r.signal})`; }
  else if (r.status !== 1) { verdict = '오류'; why = `종료 코드 ${r.status}`; }
  else if (!resOk) { verdict = '오류'; why = `마지막 RESULT 형식 아님: ${last.slice(0, 80)}`; }
  else if (exc) { verdict = '오류'; why = '예외로 끝난 시험 블록 있음'; }
  else if (!hit.length) { verdict = '놓침'; why = `기대 항목 ${expect.join('·')} 통과, 실패 = ${fails.join('·') || '-'}`; }
  else verdict = '잡힘';
  const line = `${name}: ${verdict} — ${last} · 기대 ${expect.join('·')} · 실패한 기대 항목 ${hit.join('·') || '-'} · 종료 코드 ${r.status}${why ? ' · ' + why : ''}`;
  fs.rmSync(dir, { recursive: true, force: true });
  return { verdict, line };
}
let caught = 0, errors = 0;
for (const m of MUT) { const { verdict, line } = judge(m); if (verdict === '잡힘') caught++; else if (verdict === '오류') errors++; console.log(`${verdict === '잡힘' ? 'PASS' : 'FAIL'} ${line}`); }
// 판정기 자체 확인(대조 변이, 합계에 넣지 않음): 불러올 때 예외를 던지면 '잡힘'이 아니라 '오류'여야 한다.
const control = judge(['CTRL 불러올 때 예외(판정기 확인용)', 'w3b4_test', 'script.js', 'let w3b4Applied = false;', "let w3b4Applied = false; throw new Error('CTRL');", ['W-1a']]);
const controlOk = control.verdict === '오류';
console.log(`${controlOk ? 'PASS' : 'FAIL'} 판정기 대조 — ${control.line} (기대: 오류)`);

const allOk = caught === MUT.length && controlOk;
console.log(`RESULT: ${allOk ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (w3b4_mutation) 오류 ${errors} · 판정기 대조 ${controlOk ? '통과' : '실패'}`);
process.exitCode = allOk ? 0 : 1;
