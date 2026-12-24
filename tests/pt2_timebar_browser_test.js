// PT-2(2026-12-20 루카 피드백 "나이 아래 타이머가 쓸모없어 보임") 확인: 나이 아래 막대는 '다음 해로'가 저절로 눌리기를 기다리는 동안만 보인다.
// 실제 Chromium 에서 index.html 을 연다(Mock DOM 아님). [실제 진행] = 환생하기를 눌러 게임 흐름으로 진행.
// 사용: node tests/pt2_timebar_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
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
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note).slice(0, 600) : ''}`); };
async function open(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 1100, height: 800 } });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
  return page;
}
const shown = () => { const t = document.getElementById('timebar-track'); const cs = getComputedStyle(t); return cs.visibility === 'visible' && t.classList.contains('counting'); };
const buttons = () => [...document.querySelectorAll('#choices button')].map(b => b.textContent);
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD}`);
  const errors = [];
  const page = await open(browser, errors);
  await page.evaluate(() => { try { localStorage.removeItem('danmachi.timeFlow'); } catch (_) {} });
  await page.fill('#life-seed', '31337'); await page.evaluate(() => { const t = document.getElementById('reflect-show'); if (t.checked) t.click(); });
  await page.click('#btn-start'); await page.waitForSelector('#screen-play.active');
  const box0 = await page.evaluate(() => { const r = document.getElementById('timebar-track').getBoundingClientRect(); return r.height; });
  check('PT2-1 막대 자리는 그대로(높이 유지, 켜고 끌 때 화면이 흔들리지 않음)', box0 > 0, box0);
  check('PT2-2 시작 직후 · 시간 흐름 꺼짐: 막대 숨김', !(await page.evaluate(shown)));
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0);
  await page.locator('#choices button').first().click();
  await page.waitForFunction(() => [...document.querySelectorAll('#choices button')].some(b => b.textContent === '다음 해로'));
  check('PT2-3 꺼짐 · "다음 해로" 대기 중: 막대 숨김(손으로 누르는 동안엔 보일 이유 없음)', !(await page.evaluate(shown)));
  await page.evaluate(() => setAutoSpeed(2));   // 느리게 — 보이는 동안 확인할 시간(UI-1: 속도 칸은 켰을 때만 보임, 의도적 시험 변경)
  await page.click('#time-flow');
  await page.waitForTimeout(300);
  const mid = await page.evaluate(() => ({ shown: (() => { const t = document.getElementById('timebar-track'); return getComputedStyle(t).visibility === 'visible' && t.classList.contains('counting'); })(), w: parseFloat(getComputedStyle(document.getElementById('timebar-progress')).width), full: document.getElementById('timebar-track').getBoundingClientRect().width, age: S.age }));
  check('PT2-4 켜면 "다음 해로"가 눌리기를 기다리는 동안 막대가 보이고 차오름', mid.shown && mid.w > 0 && mid.w < mid.full, mid);
  await page.click('#time-flow');   // 기다리는 중에 끄기
  check('PT2-5 기다리는 중에 시간 흐름을 끄면 막대가 바로 숨음', !(await page.evaluate(shown)));
  const a0 = await page.evaluate(() => S.age); await page.waitForTimeout(3500); const a1 = await page.evaluate(() => S.age);
  check('PT2-6 끈 뒤에는 해가 저절로 넘어가지 않음(기존 동작 유지)', a0 === a1, { a0, a1 });
  // 다시 켜고 아주 빠르게: 해가 넘어가는 사이, 선택지가 뜬 사건 화면에서는 막대가 숨어야 한다
  await page.evaluate(() => setAutoSpeed(0.25)); await page.click('#time-flow');
  let sawChoiceHidden = null, sawChoice = 0, sawWaitShown = 0, sawWait = 0;
  for (let i = 0; i < 600 && sawChoice < 3; i++) {
    const st = await page.evaluate(() => ({ bs: [...document.querySelectorAll('#choices button')].map(b => b.textContent), end: document.getElementById('screen-result').classList.contains('active'), shown: (() => { const t = document.getElementById('timebar-track'); return getComputedStyle(t).visibility === 'visible' && t.classList.contains('counting'); })() }));
    if (st.end) break;
    if (st.bs.length === 1 && st.bs[0] === '다음 해로') { sawWait++; if (st.shown) sawWaitShown++; await page.waitForTimeout(30); continue; }
    if (st.bs.length >= 1) {
      await page.waitForTimeout(450);   // 막대 사라짐(투명도 0.2초) 뒤
      const again = await page.evaluate(() => ({ bs: [...document.querySelectorAll('#choices button')].map(b => b.textContent), shown: (() => { const t = document.getElementById('timebar-track'); return getComputedStyle(t).visibility === 'visible' && t.classList.contains('counting'); })() }));
      if (again.bs.length >= 1 && !(again.bs.length === 1 && again.bs[0] === '다음 해로')) { sawChoice++; if (sawChoiceHidden === null) sawChoiceHidden = true; if (again.shown) sawChoiceHidden = false; }
      if (again.bs.includes('마음에 담기')) await page.locator('#choices button', { hasText: '마음에 담기' }).click();
      else if (again.bs.length) await page.locator('#choices button').first().click();
      continue;
    }
    await page.waitForTimeout(20);
  }
  check('PT2-7 [실제 진행] 선택지 · 성찰 카드에서 멈춰 기다릴 때는 막대 숨김(3곳)', sawChoice >= 3 && sawChoiceHidden === true, { sawChoice, sawChoiceHidden });
  check('PT2-8 [실제 진행] 흐르는 중 "다음 해로" 대기 때는 막대가 보임(관측한 대기 중 과반)', sawWait > 0 && sawWaitShown * 2 >= sawWait, { sawWait, sawWaitShown });
  await page.evaluate(() => { ptSetTimeFlow(false); setAutoSpeed(1); });
  check('PT2-9 화면 오류 없음(pageerror · console.error 0건)', errors.length === 0, errors);
  await browser.close();
  console.log(`\n${total - fail}/${total} PASS (load=${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
