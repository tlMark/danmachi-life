// B2-1 #8 자동 진행 중 성찰 표시 화면 확인(D-B2_REQUEST_r1 B2-8 가). 실제 Chromium 에서 index.html 을 연다(Mock DOM 아님).
// 표기: [실제 진행] 시작 화면에서 자동 결정을 켜고 "환생하기"를 실제로 누른 뒤, 게임 자신의 자동 진행 타이머로 끝까지 간다. 시드 칸에 시드를 넣는다(실제 생애 결과).
// 사용: node tests/b2_reflect_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..');
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
function inlineHtml() {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(root, src), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };
const SEED = 4;
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD} seed=${SEED}`);
  const context = await browser.newContext({ viewport: { width: 1100, height: 800 } });
  const errors = [];
  const page = await context.newPage();
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
  await page.fill('#life-seed', String(SEED));
  // 성찰 지점 보기는 켠 상태(기본값)로 둔다. 자동 결정 켬 → 환생하기 실제 클릭
  await page.evaluate(() => { const t = document.getElementById('reflect-show'); if (t && !t.checked) t.click(); });
  await page.click('#btn-start');
  // 게임 화면이 뜨고 첫 선택지가 나오면 자동 결정을 켠다(사람과 같은 순서). 속도는 가장 빠르게(화면 기능, 결과 불변). 첫 선택지는 직접 한 번 누른다
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
  await page.check('#auto');   // UI-1(2026-12-23, 의도적 시험 변경): 속도 칸은 자동 결정 · 저절로 넘기기를 켠 뒤에 보인다
  { const v = await page.evaluate(() => [...document.querySelectorAll('#auto-speed option')].map(o => o.value).sort((a, b) => a - b)[0]); await page.selectOption('#auto-speed', v); }
  await page.locator('#choices button').first().click();
  await page.waitForFunction(() => document.getElementById('screen-result').classList.contains('active'), null, { timeout: 600000, polling: 200 });
  const r = await page.evaluate(() => ({
    lines: [...document.querySelectorAll('#log .entry.reflection-auto')].map(e => e.innerText),
    cards: document.querySelectorAll('#choices button[data-reflection]').length,
    refl: Array.isArray(S.reflections) ? S.reflections.length : -1,
    age: S.age, cause: S.cause,
    hist: JSON.stringify(S.logHistory).includes('자동 진행 중이라 멈추지 않음'),
  }));
  const ages = r.lines.map(t => Number((t.match(/성찰 — (\d+)세/) || [])[1]));
  check(`B2RB-1 [실제 진행 · ${LOAD}] 자동 진행 생애가 끝까지 감(멈춤 카드 없음 · reflections 0)`, !!r.cause && r.cards === 0 && r.refl === 0, r);
  check(`B2RB-2 [실제 진행 · ${LOAD}] 성찰 표시 줄이 지점 나이마다 1회(5 · 15 · 30 · 50 · 70 중 산 나이)`, ages.length > 0 && ages.every(a => [5, 15, 30, 50, 70, 100, 150, 200].includes(a) && a <= r.age) && new Set(ages).size === ages.length, { ages, age: r.age });
  check(`B2RB-3 [실제 진행 · ${LOAD}] 연표 기록(S.logHistory)에 표시 문구 없음`, !r.hist);
  check(`B2RB-4 [${LOAD}] 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors);
  console.log(`INFO lines=${JSON.stringify(r.lines.map(t => t.split('\n')[0]))}`);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (b2_reflect_browser_test ${LOAD})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
