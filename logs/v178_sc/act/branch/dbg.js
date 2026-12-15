const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const page = await (await b.newContext()).newPage(); await page.goto('file:///home/claude/repo/index.html');
 await page.evaluate(() => { document.getElementById('auto').checked = false; }); await page.fill('#life-seed', '3'); await page.click('#btn-start');
 await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0);
 const r = await page.evaluate(async () => { const tr = []; let n = 0; const y0 = scBranchYearly; scBranchYearly = function (st) { const R = S.b4JobRank; tr.push({ age: S.age, job: S.job, since: S.jobSince, R: JSON.stringify(R), ok: SC_DATA.branches[S.job] ? scBranchOk(S.job) : null, asked: JSON.stringify(st.brAsked), loc: S.location && S.location.regionId, valis: S.valis }); const rr = y0.apply(this, arguments); tr[tr.length-1].after = JSON.stringify({ o: st.brOffer, f: S.flags.filter(f => /^sc_/.test(f)), D: !!SC_DATA.branches[S.job], jsf: Number.isFinite(S.jobSince), b4: JSON.stringify(S.b4JobRank), n: (W3B4_DATA.rankNames[S.job]||[]).length }); return rr; };
  while (!S.cause && n < 3000) { const bs = [...document.querySelectorAll('#choices button')]; if (!bs.length) { await new Promise(r => setTimeout(r, 5)); n++; continue; } if (/다시 환생|환생하기/.test(bs[0].textContent)) break; bs[0].click(); n++; }
  return tr.filter(t => t.job === "merchant" && /"rank":2/.test(t.R)); });
 console.log(r.map(x => JSON.stringify(x)).join('\n')); await b.close(); })();
