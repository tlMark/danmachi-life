// #18 특별 진로 활성화 뒤 실제 Chromium 시험(ChatGPT SC18-ACT 1차 2026-12-15 추가 요청 1~4). Mock DOM 아님.
// 대상: [디스크] 저장소 파일 그대로(SC_GATES · W3_GATES · B4_GATES 모두 켬). 임시 사본 · 패치 · 합성 상태 주입 없음.
// 구분:
//   [실제 브라우저] 페이지를 열고(file:// 또는 inline) 실제 버튼(환생하기 · 선택지 · 다시 환생)으로 생애를 진행하며 페이지 안의 EVENTS · EVENT_AREA · S 를 읽기만 한다.
//   [정적] 소스 문자열 검사 — 이 파일에서는 SCA-S 한 항목뿐이고 이름에 [정적]을 붙인다.
// 확인:
//   SCA-1 새로고침(file: page.reload, inline: about:blank 로 이동 뒤 같은 HTML setContent — 새 전역인지 표지로 확인) 전후 b4_sc_ 사건 6개가 정확히 1회씩, EVENTS id 전역 유일.
//   SCA-2 한 페이지에서 생애 3개를 연속(다시 환생 → 환생하기)해도 매 생애 시작 · 끝마다 사건 수 · id 유일 · b4_sc_ 6개 그대로.
//   SCA-3 wargame · neglect · supporter_route 의 familiaRole 이 정확히 ["member","officer","captain"](중복 없음) — 로드 직후 · 새로고침 뒤 · 매 생애 뒤. 모든 사건 · 선택지의 familiaRole 배열에 중복 값 없음.
//   SCA-4 W3/B4 와 공존: W3_GATES · B4_GATES · SC_GATES 모두 켬, w3_ · b4_(sc 제외) 13개와 b4_sc_ 6개가 각각 1회 · EVENT_AREA 등록, 연속 생애 동안 페이지 오류 0,
//         한 생애 안에서 B4 상태(S.b4Companions 또는 S.b4JobRank — 직급은 직급 있는 직업에만 생김)와 #18 상태(S.scCareer)가 함께 존재, 끝 화면에 B4 요약('동기:')과 #18 요약('파밀리아 역할' 또는 '특별 진로')이 함께 나오는 생애 1개 이상.
// 시드 17 · 25 · 11 은 tests/sc18_browser_test.js 가 첫 선택지만 누를 때 #18 진로가 나오는 시드로 쓰는 값(그 시험은 켠 사본, 이 시험은 디스크 — 2026-12-14 뒤 같은 구성).
// 사용: node tests/sc18_act_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
'use strict';
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
function inlineHtml(dir) {
  let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(dir, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(dir, src), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };
const ROLE_IDS = ['wargame', 'neglect', 'supporter_route'];
// 페이지 안에서 읽기만 하는 상태 요약(난수 · 상태 변경 없음)
const probe = () => {
  const ids = EVENTS.map(e => e.id), dup = ids.filter((x, i) => ids.indexOf(x) !== i);
  const sc = ids.filter(x => /^b4_sc_/.test(x)), w3b4 = ids.filter(x => /^(w3_|b4_)/.test(x) && !/^b4_sc_/.test(x));
  const roles = {}; for (const id of ['wargame', 'neglect', 'supporter_route']) { const e = EVENTS.find(x => x.id === id); roles[id] = e && e.cond ? JSON.stringify(e.cond.familiaRole) : null; }
  const roleDup = []; for (const e of EVENTS) { const arrs = [e.cond && e.cond.familiaRole].concat((e.choices || []).map(c => c && c.cond && c.cond.familiaRole)); for (const a of arrs) if (Array.isArray(a) && new Set(a).size !== a.length) roleDup.push(e.id); }
  return { n: ids.length, dup, sc: sc.length, scUniq: new Set(sc).size, w3b4: w3b4.length, area: sc.concat(w3b4).every(x => Array.isArray(EVENT_AREA[x])), roles, roleDup,
    gates: { sc: JSON.stringify(SC_GATES), w3: JSON.stringify(W3_GATES), b4: JSON.stringify(B4_GATES) } };
};
const ROLE_OK = '["member","officer","captain"]';
const okState = r => r.dup.length === 0 && r.sc === 6 && r.scUniq === 6 && r.w3b4 === 13 && r.area && r.roleDup.length === 0 && ROLE_IDS.every(id => r.roles[id] === ROLE_OK);
// inline 은 setContent 가 같은 창(같은 전역)에 문서를 다시 쓰므로, 새로고침 흉내는 about:blank 로 실제 이동(새 전역)한 뒤 setContent 한다.
async function load(page) { if (LOAD === 'inline') { await page.goto('about:blank'); await page.setContent(inlineHtml(root), { waitUntil: 'load' }); } else await page.goto(pathToFileURL(path.join(root, 'index.html')).href); }
async function runLife(page, seed) {   // [실제 브라우저] 환생하기 → 첫 선택지를 끝까지 클릭(자동 진행 끔)
  await page.evaluate(() => { const a = document.getElementById('auto'); if (a && a.checked) a.click(); });
  await page.fill('#life-seed', String(seed));
  await page.click('#btn-start');
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
  let clicks = 0;
  while (clicks < 900) {
    if (await page.evaluate(() => !!S.cause)) break;
    const btn = page.locator('#choices button').first();
    if (!(await btn.count())) break;
    if (/다시 환생|환생하기/.test((await btn.textContent()) || '')) break;
    await page.evaluate(() => { document.querySelectorAll('#choices button').forEach(b => b.dataset.old = '1'); });
    await btn.click(); clicks++;
    await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return bs.length === 0 || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 }).catch(() => {});
  }
  await page.waitForFunction(() => !document.getElementById('screen-result').classList.contains('hidden'), null, { timeout: 60000 }).catch(() => {});
  return page.evaluate(() => ({ dead: !!S.cause, b4: S.b4Companions !== undefined || S.b4JobRank !== undefined,   /* B4 상태는 동기(b4Companions) · 근속 직급(b4JobRank, 직급 있는 직업만) 중 생긴 것 */ sc: !!S.scCareer,
    res: (document.getElementById('result-content') || {}).innerText || '' })).then(x => Object.assign(x, { clicks }));
}
async function toStart(page) {   // [실제 브라우저] 결과 화면 → 다시 환생(시작 화면)
  if (await page.isVisible('#btn-retry')) await page.click('#btn-retry');
  await page.waitForFunction(() => !document.getElementById('screen-start').classList.contains('hidden'), null, { timeout: 10000 });
}
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} os=${os.type()} ${os.release()} load=${LOAD} root=${root}`);
  const page = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  await load(page);
  const r0 = await page.evaluate(probe);
  await page.evaluate(() => { globalThis.__scaMark = 1; });
  console.log('INFO 로드 직후 ' + JSON.stringify(r0));
  check(`SCA-4a [실제 브라우저 · ${LOAD}] 디스크 관문: SC 2 · W3 3 · B4 3 모두 켬`, r0.gates.sc === '{"officer":true,"branch":true}' && !/false/.test(r0.gates.w3) && !/false/.test(r0.gates.b4), r0.gates);
  // 2026-12-18 W15 활성화(루카 카드 "1·2단계 함께 켜고 기준선 갱신") 의도적 시험 변경: 사건 111 → 112(w15_irregular, applyW15Hazard 가 1회 등록). 이전 기대값 111
  // 2026-12-23 PT3-H 활성화(루카 결정 카드 "둘 다 켜고 기준선 갱신") 의도적 시험 변경: 사건 112 → 113(pt3h_upper_irregular, applyPT3HGates 가 1회 등록). 이전 기대값: 112
  // 2026-12-25 PT3-E 활성화(루카 결정 카드 '권장값 그대로 켜기', ChatGPT PT3-E 1차 통과 뒤) 의도적 시험 변경: 사건 113 → 119(학구 사건 6개, applyPT3EGates 가 등록)
  // 2026-12-30 JB1 활성화(루카 결정 카드 '둘 다 켜기') 의도적 시험 변경: 사건 119 → 120(jb1_work_again, applyJB1Gates 가 등록)
  check(`SCA-1a [실제 브라우저 · ${LOAD}] 로드 직후: 사건 ${r0.n}개 id 유일 · b4_sc_ 6개 1회씩 · W3/B4 13개 · 지역 등록 · 역할 확장 중복 없음`, okState(r0) && r0.n === 120, r0);
  if (LOAD === 'inline') await load(page); else await page.reload({ waitUntil: 'load' });
  const fresh = await page.evaluate(() => typeof __scaMark === 'undefined');   // 새로고침 전 심은 표지가 사라졌는지(새 전역인지)
  const r1 = await page.evaluate(probe);
  check(`SCA-1b [실제 브라우저 · ${LOAD}] 새로고침 뒤(새 전역 확인): 사건 120개 · b4_sc_ 6개 정확히 1회씩(중복 등록 없음)`, fresh && okState(r1) && r1.n === 120 && JSON.stringify(r1) === JSON.stringify(r0), { fresh, r0, r1 });
  check(`SCA-3a [실제 브라우저 · ${LOAD}] 새로고침 뒤 wargame · neglect · supporter_route familiaRole = ${ROLE_OK}`, ROLE_IDS.every(id => r1.roles[id] === ROLE_OK), r1.roles);
  // 2026-12-25 PT5 · PT6 활성화(루카 카드 '둘 다 켠다') 의도적 시험 변경: 시드 25 는 특별 진로 없이 끝나는 생애가 됨 → 45(치료원장 진입)로 바꿈. 이전 '17,25,11'
  const SEEDS = (process.env.SCA_SEEDS || '17,45,11').split(',');
  let both = 0, stateBoth = 0; const after = [];
  for (let i = 0; i < SEEDS.length; i++) {
    if (i > 0) await toStart(page);
    const before = await page.evaluate(probe);
    const L = await runLife(page, SEEDS[i]);
    const a = await page.evaluate(probe); after.push(a);
    const hasB4 = /동기: /.test(L.res), hasSc = /파밀리아 역할: |특별 진로: /.test(L.res);
    if (hasB4 && hasSc) both++; if (L.b4 && L.sc) stateBoth++;
    console.log(`INFO 생애 ${i + 1} seed=${SEEDS[i]} dead=${L.dead} clicks=${L.clicks} 끝 화면 B4 요약=${hasB4} #18 요약=${hasSc} 상태 B4=${L.b4} #18=${L.sc} 사건 ${a.n}`);
    check(`SCA-2 [실제 브라우저 · ${LOAD}] 연속 생애 ${i + 1}/${SEEDS.length}(시드 ${SEEDS[i]}): 시작 전 · 끝 뒤 모두 사건 120개 · id 유일 · b4_sc_ 6개 · 역할 확장 중복 없음 · 생애 끝남`, okState(before) && okState(a) && before.n === 120 && a.n === 120 && L.dead, { before, a, dead: L.dead });
  }
  check(`SCA-3b [실제 브라우저 · ${LOAD}] 생애 ${SEEDS.length}개 뒤에도 familiaRole 확장 그대로(member · officer · captain 각 1회)`, after.every(a => ROLE_IDS.every(id => a.roles[id] === ROLE_OK) && a.roleDup.length === 0), after.map(a => a.roles));
  check(`SCA-4b [실제 브라우저 · ${LOAD}] 한 생애 안에 B4 상태 · #18 상태 함께 존재(생애 ${stateBoth}/${SEEDS.length})`, stateBoth === SEEDS.length, stateBoth);
  check(`SCA-4c [실제 브라우저 · ${LOAD}] 끝 화면에 B4 요약 · #18 요약이 함께 나온 생애 1개 이상(${both})`, both >= 1, both);
  check(`SCA-4d [실제 브라우저 · ${LOAD}] 로드 · 새로고침 · 연속 생애 동안 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors.slice(0, 3));
  await browser.close();
  // [정적] 등록 경로가 한 번만 실행되도록 막는 표지 확인(소스 문자열 검사, 실행 아님)
  const JS = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
  check(`SCA-S [정적] applySCGates 는 scApplied 표지로 한 번만 등록 · 역할 확장은 이미 있는 값이면 넣지 않음(includes 확인)`, /let scApplied = false;/.test(JS) && /if \(!c\.familiaRole\.includes\(r\)\) c\.familiaRole\.push\(r\)/.test(JS));
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (sc18_act_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
