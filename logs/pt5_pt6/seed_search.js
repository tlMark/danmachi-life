// PT5 · PT6 Chromium 양성 사례 탐색(켠 사본, 첫 버튼 규칙, 페이지 안 element.click 실제 플레이). 사용: node seed_search.js DIR FROM TO
const { chromium } = require('playwright');
const [dir, from, to] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4])];
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext()).newPage();
  await page.route('**/assets/**', r => r.abort()); await page.goto('file://' + dir + '/index.html');
  for (let seed = from; seed <= to; seed++) {
    if (seed > from) await page.evaluate(() => { const r = document.getElementById('btn-retry'); if (r) r.click(); });
    await page.evaluate(() => { document.getElementById('auto').checked = false; const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); });
    await page.fill('#life-seed', String(seed)); await page.click('#btn-start');
    await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
    const r = await page.evaluate(async () => {
      if (!globalThis.__w) { globalThis.__w = 1; const s0 = showEvent; showEvent = function (e) { const r = s0.apply(this, arguments); if (r && e) { if (pt5EasyFeat(S) && JSON.stringify(e).includes('"feat":')) __easy.push([e.id, S.level]); const h = (e.choices || []).filter(c => choiceVerdict(c, e).reason === 'money_short').length; if (h) __hid.push([e.id, S.age, S.valis]); } return r; }; }
      globalThis.__easy = []; globalThis.__hid = []; let n = 0;
      while (!S.cause && n < 3000) { const bs = [...document.querySelectorAll('#choices button')]; if (!bs.length) { await new Promise(r => setTimeout(r, 5)); n++; continue; } if (/다시 환생|환생하기/.test(bs[0].textContent)) break; bs[0].click(); n++; }
      return { easy: __easy, hid: __hid, maxLv: S.maxLevel || 0, dead: !!S.cause, n };
    });
    if (r.easy.length || r.maxLv >= 4) console.log('EASY', JSON.stringify({ seed, ...r })); else if (r.hid.length) console.log('HID', seed, JSON.stringify(r.hid));
  }
  console.log('END', from, to); await b.close();
})();
