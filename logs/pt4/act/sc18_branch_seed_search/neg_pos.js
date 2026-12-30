const { chromium } = require('playwright');
const [from, to, policy] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4] || 'first'];
(async () => { const b = await chromium.launch(); const page = await (await b.newContext()).newPage(); await page.goto('file:///home/claude/danmachi-life/index.html');
 for (let seed = from; seed <= to; seed++) {
  if (seed > from) await page.evaluate(() => { const r = document.getElementById('btn-retry'); if (r) r.click(); });
  await page.evaluate(() => { document.getElementById('auto').checked = false; }); await page.fill('#life-seed', String(seed)); await page.click('#btn-start');
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0);
  const r = await page.evaluate(async (policy) => { const E = {}; let n = 0;
   if (!globalThis.__w) { globalThis.__w = 1; const y0 = scBranchYearly; scBranchYearly = function (st) { const R = S.b4JobRank, N = W3B4_DATA.rankNames[S.job];
     if (SC_DATA.branches[S.job] && R && N && R.job === S.job && R.since === S.jobSince && R.rank === N.length - 1 && S.age - S.jobSince >= SC_DATA.branchMinYears) { const e = globalThis.__E[S.job] ||= { t: 0, f: 0 }; scBranchOk(S.job) ? e.t++ : e.f++; } return y0.apply(this, arguments); }; }
   globalThis.__E = E;
   while (!S.cause && n < 3000) { const bs = [...document.querySelectorAll('#choices button')]; if (!bs.length) { await new Promise(r => setTimeout(r, 5)); n++; continue; } if (/다시 환생|환생하기/.test(bs[0].textContent)) break; const p = (policy === 'hostess' && bs.find(b => /풍요의 여주인/.test(b.textContent))) || bs[0]; p.click(); n++; }
   const st = S.scCareer || {}; return { E, br: (st.history || []).filter(h => h.kind === 'branch').map(h => h.id) }; }, policy);
  for (const [j, e] of Object.entries(r.E)) if ((e.t === 0 && e.f > 0) || r.br.includes('tavern_owner')) console.log(JSON.stringify({ seed, job: j, t: e.t, f: e.f, br: r.br }));
 } await b.close(); })();
