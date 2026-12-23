// F1D4A N4B 성찰 지점 화면 확인(D-N4B r2 §5 · §6 · §7). 실제 Chromium 에서 index.html 을 연다(Mock DOM 아님).
// 표기: [실제 진행] 시작 화면 "환생하기" 실제 클릭 → 실제 버튼 클릭으로 진행(페이지 Math.random 만 시드 고정, 게임 코드 불변). 실제 생애 결과다.
// 사용: node tests/n4b_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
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
  const open = async () => {
    const page = await context.newPage();
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
    await page.evaluate(seed => { let st = seed >>> 0; Math.random = () => { st += 0x6D2B79F5; let v = st; v = Math.imul(v ^ (v >>> 15), v | 1); v ^= v + Math.imul(v ^ (v >>> 7), v | 61); return ((v ^ (v >>> 14)) >>> 0) / 4294967296; }; }, SEED);
    await page.fill('#life-seed', String(SEED));   // B1b-2(#26, 2026-12-06 의도적 시험 변경): 환생하기가 시드 생성기를 설치하므로 같은 시드를 시드 칸에도 넣는다(시드 생성기는 위 함수와 같은 mulberry32 라 이전과 같은 난수열)
    return page;
  };
  const storage = async page => page.evaluate(() => { try { localStorage.setItem('__probe', '1'); localStorage.removeItem('__probe'); return 'ok'; } catch (e) { return 'blocked: ' + e.name; } });
  // 카드가 나올 때까지 실제 버튼을 누른다(카드가 아니면 첫 버튼 — 선택은 결정적, 난수는 게임 내부만)
  const untilCard = async (page, maxAge) => {
    for (let i = 0; i < 3000; i++) {
      const st = await page.evaluate(() => ({ card: !!document.querySelector('#choices button[data-reflection]'), age: S.age, end: document.getElementById('screen-result').classList.contains('active'), n: document.querySelectorAll('#choices button').length }));
      if (st.card || st.end || st.age > maxAge) return st;
      if (!st.n) { await page.waitForTimeout(5); continue; }
      await page.locator('#choices button').first().click();
    }
    return null;
  };

  const page = await open();
  console.log(`INFO  localStorage: ${await storage(page)}`);
  const start = await page.evaluate(() => ({ box: !!document.getElementById('reflect-show'), checked: document.getElementById('reflect-show').checked }));
  check('N4B-B1 시작 화면 "성찰 지점 보기" 확인란(기본 켜짐)', start.box && start.checked, start);
  await page.click('#btn-start'); await page.waitForSelector('#screen-play.active', { timeout: 5000 });
  const c5 = await untilCard(page, 6);
  const card = await page.evaluate(() => { const box = [...document.querySelectorAll('#log .entry.reflection')].pop();
    return { age: S.age, title: box && box.querySelector('.reflect-title').textContent, q: box && box.querySelector('.reflect-question').textContent, buttons: [...document.querySelectorAll('#choices button')].map(b => b.textContent), summary: box && [...box.querySelectorAll('.reflect-summary')].map(x => x.textContent), ev: S.currentEventId }; });
  check('N4B-B2 [실제 진행] 5세 카드: 제목 · 질문 · 답 선택지 · 직접 적기 · 마음에 담기 · 끄기(다음 해로 없음) · 사건 표시 전', c5 && c5.card && card.age === 5 && card.title === '잠시 멈춤 — 5세' && card.q === '이 아이가 처음으로 갖고 싶었던 것은 무엇이었을까?' && card.buttons.join('|') === '친구|반짝이는 돌멩이|모험자 이야기책|따뜻한 저녁밥|직접 적기|마음에 담기|다음부터 띄우지 않기' && card.ev === null, card);
  check('N4B-B3 요약 줄(나이 · 사는 곳 · 직업 · 소속 · 레벨 · 가족)', card.summary && ['나이:', '사는 곳:', '직업:', '소속:', '레벨:', '가족:'].every((k, i) => card.summary[i] && card.summary[i].startsWith(k)), card.summary);
  await page.locator('#choices button', { hasText: '직접 적기' }).click();   // UI-1(루카 2026-12-23, 의도적 시험 변경): 성찰 답은 선택지, 직접 적기도 선택지
  await page.fill('#choices .reflect-input', '<b>굵게</b> & 첫 기억');
  await page.locator('#choices button', { hasText: '적어 두기' }).click();
  const after = await page.evaluate(() => ({ r: S.reflections.map(x => [x.point, x.age, x.text]), bold: document.querySelectorAll('#log .entry.reflection b').length, age: S.age }));
  check('N4B-B4 입력은 글자 그대로 저장 · 연표에 <b> 요소 0', JSON.stringify(after.r) === JSON.stringify([['r5', 5, '<b>굵게</b> & 첫 기억']]) && after.bold === 0, after);
  const c15 = await untilCard(page, 16);
  const b15 = await page.evaluate(() => ({ age: S.age, buttons: [...document.querySelectorAll('#choices button')].map(b => b.textContent) }));
  check('N4B-B5 [실제 진행] 15세 카드(두 번째 카드는 끄기 버튼 없음)', c15 && c15.card && b15.age === 15 && b15.buttons.slice(-2).join('|') === '직접 적기|마음에 담기' && b15.buttons.length === 6, b15);
  await page.locator('#choices button', { hasText: '마음에 담기' }).click();
  await page.check('#auto');
  { const b = page.locator('#choices button').first(); if (await b.count()) await b.click(); }
  const done = await page.waitForSelector('#screen-result.active', { timeout: 120000 }).then(() => true).catch(() => false);
  const res = done ? await page.evaluate(() => ({ text: document.getElementById('result-content').innerText, r: S.reflections.map(x => x.point) })) : null;
  check('N4B-B6 자동 켬 뒤 결과 화면: "남긴 말" 2줄 · 자동 구간 카드 0', done && /남긴 말\n- 5세: <b>굵게<\/b> & 첫 기억\n- 15세: \(마음에 담아 두었다\)/.test(res.text) && JSON.stringify(res.r) === '["r5","r15"]', res && { r: res.r, tail: res.text.slice(-200) });

  // 끄기: 새 생애 첫 카드에서 "다음부터 띄우지 않기" → 같은 페이지 다음 생애에서 카드 없음. 저장소가 되면 새 페이지에서도 꺼짐 · 확인란 꺼짐
  await page.click('#btn-retry'); await page.click('#btn-start'); await page.waitForSelector('#screen-play.active', { timeout: 5000 });
  await page.evaluate(() => { document.getElementById('auto').checked = false; });
  const c5b = await untilCard(page, 6);
  await page.locator('#choices button', { hasText: '다음부터 띄우지 않기' }).click();
  const c15b = await untilCard(page, 16);
  check('N4B-B7 "다음부터 띄우지 않기" → 같은 생애 15세 카드 없음', c5b && c5b.card && c15b && !c15b.card, { c5b, c15b });
  const st = await storage(page);
  const p2 = await open();
  const off2 = await p2.evaluate(() => ({ checked: document.getElementById('reflect-show').checked, stored: (() => { try { return localStorage.getItem('danmachi-life.reflection.off'); } catch (e) { return 'blocked'; } })() }));
  check(`N4B-B8 새 페이지: 저장소 ${st === 'ok' ? '사용 가능 → 꺼짐 유지(확인란 꺼짐)' : '막힘 → 켜짐으로 시작(정상 동작)'}`, st === 'ok' ? (off2.stored === '1' && off2.checked === false) : (off2.checked === true), { st, off2 });
  await p2.check('#reflect-show');
  const on2 = await p2.evaluate(() => { try { return localStorage.getItem('danmachi-life.reflection.off'); } catch (e) { return 'blocked'; } });
  check('N4B-B9 확인란 다시 켜면 저장 값 삭제(저장소 막힘이면 예외 없이 진행)', st === 'ok' ? on2 === null : true, { st, on2 });
  check('N4B-B10 페이지 오류 · console.error 0', errors.length === 0, errors);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (n4b_browser_test, load=${LOAD})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('FAIL  실행 오류 ' + e.message); console.log('RESULT: FAIL (n4b_browser_test, load=' + LOAD + ')'); process.exitCode = 1; });
