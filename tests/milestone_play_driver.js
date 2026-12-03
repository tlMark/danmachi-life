// 이정표 플레이 기록기(D-9 · P6 병합 뒤). 실제 Chromium 에서 index.html 을 열고, 화면의 버튼만 눌러 생애를 끝까지 진행한다.
// 게임 함수를 직접 부르거나 상태를 주입하지 않는다(합성 상태 없음). 선택은 페르소나별 규칙(작성자가 정한 선호 낱말)으로 고른다.
// 사람의 수동 플레이가 아니다. 작성자가 정한 선택 규칙에 따른 Chromium 자동 클릭 진행이다.
// 사용: PERSONA=adv|life|rand LIVES=n BROWSER_LOAD=file|inline node tests/milestone_play_driver.js
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..');
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const PERSONA = process.env.PERSONA || 'adv';
const LIVES = +(process.env.LIVES || 1);
function inlineHtml() {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(root, src), 'utf8') + '\n</script>');
  return html;
}
const PREF = {
  adv: { like: ['팔나', '청한다', '받는다', '입단', '지원', '던전', '모험', '도전', '싸운다', '나선다', '수락', '간다', '적어 두기', '훈련'], hate: ['거절', '포기', '도망', '그만', '사양'] },
  life: { like: ['거절', '사양', '머문다', '일한다', '가게', '공부', '가족', '돕는다', '마음에 담기', '쉰다', '집'], hate: ['던전', '모험', '싸운다', '도전'] },
};
let rs = 20261203; const rnd = () => (rs = (rs * 1103515245 + 12345) % 2147483648) / 2147483648;
function pick(labels) {
  if (PERSONA === 'rand') return Math.floor(rnd() * labels.length);
  const p = PREF[PERSONA]; let best = 0, bs = -1e9;
  labels.forEach((l, i) => { let s = 0; p.like.forEach(w => { if (l.includes(w)) s += 2; }); p.hate.forEach(w => { if (l.includes(w)) s -= 3; }); s += rnd() * 0.5; if (s > bs) { bs = s; best = i; } });
  return best;
}
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD} persona=${PERSONA} os=${process.platform}`);
  for (let life = 1; life <= LIVES; life++) {
    const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
    await page.click('#btn-start');
    const trace = []; let steps = 0;
    while (steps < 3000) {
      steps++;
      if (await page.isVisible('#screen-result')) break;
      const labels = await page.$$eval('#choices button', bs => bs.filter(b => b.offsetParent).map(b => b.textContent));
      if (!labels.length) { await page.waitForTimeout(30); continue; }
      const age = await page.$eval('#stats', e => (e.innerText.match(/\d+세[^\n]*?(?=\s|$)/) || [''])[0]).catch(() => '');
      if (await page.isVisible('.reflect-input').catch(() => false)) { const inp = page.locator('.reflect-input').last(); if (await inp.isVisible()) await inp.fill(`(${PERSONA}) ${age} 기록`); }
      const i = pick(labels);
      if (labels.length > 1 || !/다음 해|계속/.test(labels[0])) trace.push(`[${age}] {${labels.join(' | ')}} → ${labels[i]}`);
      await page.locator('#choices button').filter({ hasText: labels[i] }).first().click();
    }
    const log = await page.$eval('#log', e => e.innerText).catch(() => '');
    const result = await page.$eval('#result-content', e => e.innerText).catch(() => '');
    const out = path.join(root, 'logs/v178_play_d9p6', `play_${PERSONA}_${LOAD}_${life}.log`);
    fs.writeFileSync(out, `ENV chromium=${browser.version()} node=${process.version} load=${LOAD} persona=${PERSONA}\nSTEPS ${steps}\nERRORS ${JSON.stringify(errors)}\n\n## 선택 기록\n${trace.join('\n')}\n\n## 연표\n${log}\n\n## 결과 화면\n${result}\n`);
    console.log(`LIFE ${life}: steps=${steps} choices=${trace.length} errors=${errors.length} ended=${await page.isVisible('#screen-result')} → ${path.relative(root, out)}`);
    await page.close();
  }
  await browser.close();
})().catch(e => { console.log('FAIL ' + e.message); process.exitCode = 1; });
