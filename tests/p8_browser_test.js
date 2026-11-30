// F1D4A P-8 팔나 결정 카드 화면 확인(D-P8 r1 §5). 실제 Chromium 에서 index.html 을 연다(Mock DOM 아님).
// 표기: [합성] 입단 상태를 시험이 만든다(게임 함수 rollFamilia·nextYear 를 그대로 호출, 게임 코드 불변). 실제 생애 결과가 아니다.
// 사용: node tests/p8_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..');
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const L = ['신에게 팔나를 받는다', '아직 받지 않는다'];
function inlineHtml() {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(root, src), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD}`);
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
  const errors = []; page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
  // [합성] 25세 무소속 상인을 미아흐 파밀리아에 입단시킨 뒤 다음 해로 → 결정 카드
  const setup = () => page.evaluate(() => {
    document.getElementById('auto').checked = false; startLife();
    S.age = 25; S.chronologicalAge = 25; S.phase = 25; S.physicalAge = 25; S.job = 'merchant'; S.hp = 100; S.flags = S.flags.filter(f => f !== 'falna');
    S.familia = null; S.familiaHistory = []; S.falnaHistory = []; S.pendingFollowup = null; S.currentEventId = null; S.falnaOfferPending = null;
    rollFamilia('miach'); document.getElementById('choices').innerHTML = ''; nextYear();
    return { buttons: [...document.querySelectorAll('#choices button')].map(b => b.textContent), def: [...document.querySelectorAll('#choices button')].filter(b => b.dataset.auto === 'default').map(b => b.textContent), age: S.age, log: document.getElementById('log').innerText.slice(-200) };
  });
  const v = await setup();
  check('P8-B1 [합성] 입단 뒤 다음 해로 → 결정 카드 버튼 2개(받는다 · 아직 받지 않는다)', v.buttons.join('|') === L.join('|'), v);
  check('P8-B2 자동 기본 선택 표식 = 받는다 · 나이 불변(25)', v.def.join() === L[0] && v.age === 25, v);
  check('P8-B3 결정 카드 사건 문구 표시', v.log.includes('주신이 등에 팔나를 새겨 주겠다고 했다.'), v.log);
  await page.locator('#choices button').nth(0).click(); await page.waitForTimeout(50);
  const a = await page.evaluate(() => ({ falna: S.flags.includes('falna'), level: S.level, stats: document.getElementById('stats').innerText }));
  check('P8-B4 [받는다] 클릭 → 팔나 · Lv.1 · 화면 레벨 표기 Lv.1', a.falna && a.level === 1 && /Lv\.1/.test(a.stats), a);
  await setup(); await page.locator('#choices button').nth(1).click(); await page.waitForTimeout(50);
  const d = await page.evaluate(() => ({ falna: S.flags.includes('falna'), declined: S.flags.includes('falna_declined'), stats: document.getElementById('stats').innerText }));
  check('P8-B5 [아직 받지 않는다] 클릭 → 팔나 없음 · 거절 표지 · 화면 "팔나 없음"', !d.falna && d.declined && /팔나 없음/.test(d.stats), d);
  // 자동 진행: 기본 선택이 저절로 눌린다
  await page.evaluate(() => { startLife(); S.age = 25; S.chronologicalAge = 25; S.phase = 25; S.physicalAge = 25; S.job = 'merchant'; S.flags = S.flags.filter(f => f !== 'falna'); S.familia = null; S.familiaHistory = []; S.falnaHistory = []; S.falnaOfferPending = null; rollFamilia('demeter'); document.getElementById('auto').checked = true; document.getElementById('choices').innerHTML = ''; nextYear(); });
  await page.waitForTimeout(2500);
  const au = await page.evaluate(() => { document.getElementById('auto').checked = false; return { falna: S.flags.includes('falna') }; });
  check('P8-B6 자동 진행 → [받는다] 자동 선택(팔나 받음)', au.falna === true, au);
  check('P8-B7 페이지 오류·console.error 0', errors.length === 0, errors);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (p8_browser_test, load=${LOAD})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('FAIL  실행 오류 ' + e.message); console.log('RESULT: FAIL (p8_browser_test, load=' + LOAD + ')'); process.exitCode = 1; });
