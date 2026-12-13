// #14 ● 문구별 출처 표기 변이 시험: script.js 를 한 곳씩 바꾼 사본(임시 폴더)에서 s14_source_browser_test 가 실패하는지 본다(실제 Chromium, file).
// 사용: node tests/s14_mutation.js — 모든 변이가 잡히면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const root = path.join(__dirname, '..');
const M = [
  ['SM1 근거 없는 원작 확정(미노타우로스 사건)', "minotaur: ['unverified', '상층의 미노타우로스(원작 근거 미기록)'], ritual", "minotaur: ['canon', '상층의 미노타우로스(원작 근거 미기록)'], ritual"],
  ['SM2 사건 하나 등급 빠짐(market)', "market: ['original', '일상 장면'], ", ''],
  ['SM3 사건 줄 꼬리표를 달지 않음', "if (/\\bevent\\b/.test(c) && S && S.currentEventId) s14Tag(s14LastEntry(), textSourceOf('events', S.currentEventId));", "if (/\\bevent\\b/.test(c) && S && S.currentEventId) {}"],
  ['SM4 등급 낱말을 기록 글에 직접 씀', "el.setAttribute('data-src', src.grade);", "el.setAttribute('data-src', src.grade); el.appendChild(document.createTextNode(src.label));"],
  ['SM5 끝 화면 문구별 묶음 빠짐', "if (box && lines.length) {", "if (box && lines.length && false) {"],
  ['SM6 등급별 수 세기 틀림(추론을 미확인으로)', "(by[src.grade] || by.unverified).push([id, src]);", "(src.grade === 'inferred' || src.grade === 'unverified' ? by.inferred : (by[src.grade] || by.unverified)).push([id, src]);"],
  ['SM7 팔나 수여 분기를 일반 사건 분기 뒤로(수정 1 이전 순서)', "if (/\\bevent\\b/.test(c) && typeof text === 'string' && /팔나를 받았다/.test(text)) s14Tag(", "if (/\\bevent\\b/.test(c) && S && S.currentEventId) s14Tag(s14LastEntry(), textSourceOf('events', S.currentEventId)); else if (/\\bevent\\b/.test(c) && typeof text === 'string' && /팔나를 받았다/.test(text)) s14Tag("],
  ['SM8 섞인 근거를 원작 확정으로(듀얼 포션 사건)', "buy_dual_potion: ['unverified',", "buy_dual_potion: ['canon',"],
  ['SM9 추론을 원작 확정으로(방호포 사건)', "buy_elemental_cloth: ['inferred',", "buy_elemental_cloth: ['canon',"],
];
let fail = 0;
for (const [name, from, to] of M) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 's14m-'));
  for (const f of fs.readdirSync(root)) if (/\.(js|html|css)$/.test(f)) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  for (const d of ['core']) fs.cpSync(path.join(root, d), path.join(dir, d), { recursive: true });
  const src = fs.readFileSync(path.join(dir, 'script.js'), 'utf8');
  const n = src.split(from).length - 1;
  if (n !== 1) { console.log(`FAIL ${name}: 치환 대상 ${n}회`); fail++; continue; }
  fs.writeFileSync(path.join(dir, 'script.js'), src.replace(from, to));
  const r = spawnSync(process.execPath, [path.join(__dirname, 's14_source_browser_test.js')], { env: { ...process.env, F1_GAME_ROOT: dir, U_LIFE_SEED: '7' }, encoding: 'utf8', timeout: 600000 });
  const first = (r.stdout.match(/^FAIL\s+(\S+)/m) || [])[1];
  const caught = r.status !== 0 && !!first;
  if (!caught) fail++;
  console.log(`${caught ? 'PASS' : 'FAIL'} ${name}: ${caught ? '잡힘 — ' + (r.stdout.trim().split('\n').pop()) + ' · 첫 실패 ' + first : '안 잡힘'}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${M.length - fail}/${M.length} (s14_mutation)`);
process.exit(fail ? 1 : 0);
