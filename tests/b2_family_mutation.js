// B2 가족 3항목(가계 · 유산 · 빌린 돈 · 고아) 변이 시험: 게임 사본(임시 폴더)의 B2 가족 코드에 결함을 하나씩 넣고 b2_family_test 가 실패하는지 본다. 판정기는 w2_luck_mutation 과 같다(2026-12-07 ChatGPT 지적 반영판). 디스크의 게임 파일은 바꾸지 않는다.
// 사용: node tests/b2_family_mutation.js — 모든 변이가 '잡힘'(기대한 B2F 항목 실패, 예외 · 타임아웃 없음)이면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['BFM1 관문 기본 꺼짐(가계)', 'b2_family_test', 'script.js', "const B2F_GATES = { household: true,", "const B2F_GATES = { household: false,", ['B2F-1a']],   // 2026-12-09 B2F 가족 3개 활성화(루카 사전 승인) 의도적 시험 변경: 디스크 기본값이 켬이 되어 변이 방향을 '켬 → 끔'으로 바꿈(같은 기대 항목)
  ['BFM2 등급을 난수로 고름', 'b2_family_test', 'script.js', "let r = b2fHash('tier') % sum;", "let r = Math.floor(Math.random() * sum);", ['B2F-1b', 'B2F-3a', 'B2F-3b']],
  ['BFM3 성인도 분담', 'b2_family_test', 'script.js', "|| !(S.age < B2F_DATA.adultAge)) return d;", ") return d;", ['B2F-3e']],
  ['BFM4 유산 중복 지급', 'b2_family_test', 'script.js', "|| H.inheritedFrom.includes(r.id)) continue;", ") continue;", ['B2F-4h']],
  ['BFM5 빚 차감 없음', 'b2_family_test', 'script.js', "const cut = Math.min(amt, H.debt);", "const cut = 0;", ['B2F-4g']],
  ['BFM6 미상환 벌점 반복', 'b2_family_test', 'script.js', "if (H.debt > 0 && !H.debtPenalized && H.debtSince", "if (H.debt > 0 && H.debtSince", ['B2F-4f']],
  ['BFM7 신이 거두면 입단', 'b2_family_test', 'script.js', "    S.household.guardian = g;\n", "    S.household.guardian = g; if (g === 'god') S.familia = { id: 'hestia', label: '헤스티아' };\n", ['B2F-5d']],
  ['BFM8 보호 나이 경계 12 포함', 'b2_family_test', 'script.js', "!(S.age < B2F_DATA.orphanBefore)", "!(S.age <= B2F_DATA.orphanBefore)", ['B2F-5f']],
  ['BFM9 어려움도 빌림', 'b2_family_test', 'script.js', "const can = adult && H.tier !== 'poor' && !H.debt", "const can = adult && !H.debt", ['B2F-4k']],
  ['BFM10 보호자 성인 뒤 유지', 'b2_family_test', 'script.js', "if (adult && H.guardian) { H.guardian = null;", "if (false) { H.guardian = null;", ['B2F-5e']],
  ['BFM11 오라리오 고아원 이름 빠짐(OR-4)', 'b2_family_test', 'script.js', "${g === 'facility' && S.location && S.location.regionId === 'orario' ? B2F_DATA.orphanageOrario : ", "${", ['B2F-5h']],   // 2026-12-09 유산 위탁(entrustBy)이 같은 식을 써서 치환 대상을 say 문구 쪽(${ 포함)으로 좁힘(의도적 시험 변경)
  // 2026-12-09 숨겨진 유산(ChatGPT B2F QA1 재검수 보완): 실제 엔진 경로 통합 시험 b2f_legacy_flow_test · b2f_qa1_test 대상 변이 추가(기존 11개 그대로)
  ['BFM12 판매 금액을 바뀐 형편(어려움)으로', 'b2f_legacy_flow_test', 'script.js', "const v = B2F_LEGACY.value[H.lostTier] || 0;", "const v = B2F_LEGACY.value[H.tier] || 0;", ['LF-2b']],
  ['BFM13 처리 뒤 표지 정리 안 함', 'b2f_legacy_flow_test', 'script.js', "del('b2_legacy_sell'); del('b2_legacy_keep'); del('b2_legacy_ready'); return;", "return;", ['LF-2c', 'LF-3b']],
  ['BFM14 간직 인연 +3', 'b2f_legacy_flow_test', 'script.js', "fx: { bond: 2, flags: ['b2_legacy_keep'] }", "fx: { bond: 3, flags: ['b2_legacy_keep'] }", ['LF-3a']],
  ['BFM15 처리 뒤 다시 열림', 'b2f_legacy_flow_test', 'script.js', "const open = !!H.lostTier && !H.legacy &&", "const open = !!H.lostTier &&", ['LF-4d']],
  ['BFM16 관문 하나만 켜도 사건 등록', 'b2f_legacy_flow_test', 'script.js', "!(B2F_GATES.inheritance && B2F_GATES.orphan)) return; b2fLegacyApplied", "!(B2F_GATES.inheritance || B2F_GATES.orphan)) return; b2fLegacyApplied", ['LF-5']],
  ['BFM17 30세 넘어도 표지', 'b2f_legacy_flow_test', 'script.js', "S.age <= B2F_LEGACY.ageMax", "S.age <= B2F_LEGACY.ageMax + 5", ['LF-4e']],
  ['BFM18 위탁받은 아이도 대상', 'b2f_qa1_test', 'script.js', "!(b2fHash('entrust') % 100 < B2F_DATA.entrustPct)) S.household.lostTier", "true) S.household.lostTier", ['Q6c']],
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
// 2026-12-07 W-2 ChatGPT 1차 수정 3: 종료 코드만 보지 않는다. '잡힘'은 다음을 모두 만족할 때만이다.
//   ① 시험 프로세스가 정상 종료(타임아웃 · 신호 · spawn 오류 없음) · 종료 코드 정확히 1
//   ② 마지막 RESULT 줄이 'RESULT: FAIL n/m (<시험 이름>)' 형식
//   ③ 예외로 끝난 시험 블록 없음('— 예외' 줄 없음)
//   ④ 그 변이에서 기대한 항목(expect 목록) 중 하나 이상이 FAIL
// ①~③ 위반은 '오류'(시험 실행 자체의 문제), ④만 어긋나면 '놓침(기대 밖 항목만 실패)'으로 따로 센다. 둘 다 이 시험의 실패다.
function judge([name, test, file, from, to, expect]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b2fmut-'));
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
const control = judge(['CTRL 불러올 때 예외(판정기 확인용)', 'b2_family_test', 'script.js', 'applyB2FGates(B2F_GATES);', "applyB2FGates(B2F_GATES); throw new Error('CTRL');", ['B2F-1a']]);
const controlOk = control.verdict === '오류';
console.log(`${controlOk ? 'PASS' : 'FAIL'} 판정기 대조 — ${control.line} (기대: 오류)`);

const allOk = caught === MUT.length && controlOk;
console.log(`RESULT: ${allOk ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (b2_family_mutation) 오류 ${errors} · 판정기 대조 ${controlOk ? '통과' : '실패'}`);
process.exitCode = allOk ? 0 : 1;
