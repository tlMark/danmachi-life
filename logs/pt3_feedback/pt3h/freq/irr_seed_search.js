// PT3-H r2 Chromium 양성 사례 탐색(켠 사본, 첫 버튼 규칙, 페이지 안 element.click 실제 플레이). 사용: node irr_seed_search.js DIR FROM TO
const { chromium } = require('playwright');
const [dir, from, to] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4])];
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext()).newPage();
  await page.goto('file://' + dir + '/index.html');
  for (let seed = from; seed <= to; seed++) {
    if (seed > from) await page.evaluate(() => { const r = document.getElementById('btn-retry'); if (r) r.click(); });
    await page.evaluate(() => { document.getElementById('auto').checked = false; const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); });
    await page.fill('#life-seed', String(seed)); await page.click('#btn-start');
    await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
    const r = await page.evaluate(async () => {
      if (!globalThis.__irrW) { globalThis.__irrW = 1; const s0 = showEvent; showEvent = function (e) { if (e && e.id === 'pt3h_upper_irregular') globalThis.__irr.push([S.age, S.level, S.job]); return s0.apply(this, arguments); }; }
      globalThis.__irr = []; let n = 0;
      while (!S.cause && n < 3000) { const bs = [...document.querySelectorAll('#choices button')]; if (!bs.length) { await new Promise(r => setTimeout(r, 5)); n++; continue; } if (/다시 환생|환생하기/.test(bs[0].textContent)) break; bs[0].click(); n++; }
      return { irr: globalThis.__irr, maxLv: S.maxLevel || 0, dead: !!S.cause, n };
    });
    if (r.irr.length || r.maxLv >= 3) console.log(JSON.stringify({ seed, ...r }));
  }
  await b.close();
})();
