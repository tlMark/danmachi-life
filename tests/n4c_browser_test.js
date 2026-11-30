// F1D4A N4-4c 기질 결정 · 재능의 징후 화면 확인(D-N4 r1 §3). 실제 Chromium 에서 index.html 을 연다(Mock DOM 아님).
// 표기: [합성] 나이·재능을 시험이 넣는다(게임 함수 showEvent·choose·recordTalentSign 을 그대로 호출, 게임 코드 불변). 실제 생애 결과가 아니다.
// 사용: node tests/n4c_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..');
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const L = ['처음 보는 것마다 손을 뻗어 만져 본다', '골목을 쉬지 않고 뛰어다닌다', '혼자 있는 아이에게 장난감을 내민다', '안 되는 일도 될 때까지 붙잡고 있는다'];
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
  const v = await page.evaluate(() => {
    document.getElementById('auto').checked = false; startLife();
    S.age = 2; S.chronologicalAge = 2; S.phase = 2; S.physicalAge = 2; S.pendingFollowup = null; S.currentEventId = null;
    document.getElementById('choices').innerHTML = ''; const r = showEvent(EVENTS.find(e => e.id === 'temperament'));
    return { r, buttons: [...document.querySelectorAll('#choices button')].map(b => b.textContent), log: document.getElementById('log').innerText.slice(-200) };
  });
  check('N4C-B1 [합성] 2세 기질 결정 카드 버튼 4개', v.r === true && v.buttons.join('|') === L.join('|'), v);
  check('N4C-B2 사건 문구 표시', v.log.includes('아이가 집 밖 세상에 눈을 뜨기 시작했다.'), v.log);
  await page.locator('#choices button').nth(3).click(); await page.waitForTimeout(50);
  const a = await page.evaluate(() => { renderStats(); return { t: S.temperament && S.temperament.id, line: document.getElementById('familia').textContent, log: document.getElementById('log').innerText.slice(-300) }; });
  check('N4C-B3 [끈기] 클릭 → 기질 tenacious · 상태 줄 "기질: 끈기 있는"', a.t === 'tenacious' && /기질: 끈기 있는/.test(a.line), a);
  check('N4C-B4 기록 줄 "끈기 있는 아이라고 불렀다"', a.log.includes('끈기 있는') && a.log.includes('아이라고 불렀다'), a.log);
  const ts = await page.evaluate(() => { const age = talentSignAge(); S.age = age; const ok = recordTalentSign(age); return { ok, age, log: document.getElementById('log').innerText.slice(-200) }; });
  check('N4C-B5 [합성] 재능의 징후 기록 줄 표시', ts.ok === true && ts.log.includes('재능의 징후'), ts);
  check('N4C-B6 페이지 오류·console.error 0', errors.length === 0, errors);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (n4c_browser_test, load=${LOAD})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('FAIL  실행 오류 ' + e.message); console.log('RESULT: FAIL (n4c_browser_test, load=' + LOAD + ')'); process.exitCode = 1; });
