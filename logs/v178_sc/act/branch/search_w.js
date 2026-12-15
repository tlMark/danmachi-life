const { chromium } = require('playwright'); const path = require('path');
const root = '/home/claude/repo', [from, to] = process.argv.slice(2).map(Number);
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext()).newPage();
  await page.goto('file://' + root + '/index.html');
  const out = [];
  for (let seed = from; seed <= to; seed++) {
    if (seed > from) { await page.evaluate(() => { const r = document.getElementById('btn-retry'); if (r) r.click(); }); }
    await page.evaluate(() => { document.getElementById('auto').checked = false; const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); });
    await page.fill('#life-seed', String(seed)); await page.click('#btn-start');
    await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
    const r = await page.evaluate(async () => {
      const jobs = {}; let n = 0;
      while (!S.cause && n < 3000) { const bs = [...document.querySelectorAll("#choices button")]; const pref = bs.find(b => /풍요의 여주인/.test(b.textContent)); if (pref) bs.unshift(pref); if (!bs.length) { await new Promise(r => setTimeout(r, 5)); n++; continue; } if (/다시 환생|환생하기/.test(bs[0].textContent)) break; bs[0].click(); n++;
        const R = S.b4JobRank; if (R && ['blacksmith','healer','guild_staff','merchant','waitstaff'].includes(S.job)) { const k = S.job; jobs[k] = Math.max(jobs[k] || 0, (R.rank === 2 ? S.age - S.jobSince : -1)); } }
      const st = S.scCareer || {}; return { br: (st.history || []).filter(h => h.kind === 'branch').map(h => h.id + '@' + h.at + (h.endedAt != null ? '-' + h.endedAt : '')), asked: st.brAsked || [], jobs, job: S.job, fam: S.familia && S.familia.id, dead: !!S.cause, n };
    });
    out.push({ seed, ...r }); if (r.br.length || Object.values(r.jobs).some(y => y >= 10)) console.log(JSON.stringify({ seed, ...r }));
  }
  await b.close();
})();
