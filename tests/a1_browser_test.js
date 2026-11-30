// P5 A1 화면 표시 확인(D-A1 r1 §5 A1-8). 실제 Chromium 에서 index.html 을 연다(Mock DOM 아님).
// 표기: [합성] 표시할 사건과 나이·hp·팔나 상태를 시험이 직접 넣는다(게임 함수 showEvent·choose 를 그대로 호출, 게임 코드 불변). 실제 생애 결과가 아니다.
// 사용: node tests/a1_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..');
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const L = ['이웃을 대피시키는 일을 돕는다', '안전한 곳으로 피신한다', '불길 속에 남은 주민을 구하러 들어간다'];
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
  await page.evaluate(() => { document.getElementById('auto').checked = false; startLife(); });
  // [합성] 상태: 육체 나이·hp·팔나 플래그만 바꾸고 city_disaster 를 표시
  const show = (phase, hp, falna) => page.evaluate(([phase, hp, falna]) => {
    S.phase = phase; S.physicalAge = phase; S.hp = hp; S.flags = S.flags.filter(f => f !== 'falna'); if (falna) S.flags.push('falna');
    document.getElementById('choices').innerHTML = ''; S.currentEventId = null;
    const r = showEvent(EVENTS.find(e => e.id === 'city_disaster'));
    return { r, buttons: [...document.querySelectorAll('#choices button')].map(b => b.textContent) };
  }, [phase, hp, falna]);
  for (const [phase, hp, falna, want] of [[30, 100, true, 3], [30, 100, false, 3], [15, 100, true, 2], [30, 18, true, 2], [16, 19, false, 3]]) {
    const v = await show(phase, hp, falna);
    check(`A1-B1 [합성] 육체 ${phase} · hp ${hp} · 팔나 ${falna} → 버튼 ${want} 개`, v.r === true && v.buttons.length === want && v.buttons.join('|') === L.slice(0, want).join('|'), v);
  }
  // [합성] 팔나 보유 · hp 19 에서 [2] 를 실제 클릭: 성공이면 feat+1·bond+5, 실패면 hp 1(사망 아님)
  await show(30, 19, true);
  const before = await page.evaluate(() => ({ feat: S.feat, bond: S.bond, hp: S.hp }));
  await page.locator('#choices button').nth(2).click(); await page.waitForTimeout(50);
  const after = await page.evaluate(() => ({ feat: S.feat, bond: S.bond, hp: S.hp, result: document.getElementById('screen-result').classList.contains('active'), log: document.getElementById('log').innerText.slice(-200) }));
  const ok = after.feat === before.feat + 1 && after.bond === before.bond + 5 && after.hp === before.hp, bad = after.hp === 1 && after.feat === before.feat && !after.result;
  check('A1-B2 [합성] [2] 클릭 → 성공(feat+1·bond+5) 또는 실패(hp 19→1·사망 아님) 중 하나', ok || bad, { before, after });
  check('A1-B3 결과 줄 문구가 A2 가 성공·실패 문구 중 하나', after.log.includes('연기를 뚫고 남은 주민을 끌어냈다.') || after.log.includes('무너지는 기둥을 피하다 화상을 입고 겨우 빠져나왔다.'), after.log);
  check('A1-B4 페이지 오류·console.error 0', errors.length === 0, errors);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (a1_browser_test, load=${LOAD})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('FAIL  실행 오류 ' + e.message); console.log('RESULT: FAIL (a1_browser_test, load=' + LOAD + ')'); process.exitCode = 1; });
