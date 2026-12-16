// 치료사 · 길드 직원 실제 플레이 음성 탐색(r6 QA1 재검수). 선택 방식: first | last | mix(시드 · 클릭 횟수 k 로 고른 버튼, 기다림 횟수와 무관해 재현됨). 진입 판정 지점(최상위 직급 · 10년)에서 scBranchOk · 인연 · 조합 · 위치를 기록.
// 사용: node neg2.js FROM TO POLICY [JOBS=healer,guild_staff]
const { chromium } = require('playwright');
const [from, to, policy] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4] || 'first'];
const JOBS = (process.argv[5] || 'healer,guild_staff').split(',');
(async () => { const b = await chromium.launch(); const page = await (await b.newContext()).newPage(); await page.goto('file://' + require('path').resolve(__dirname, '../../../../index.html'));
 for (let seed = from; seed <= to; seed++) {
  if (seed > from) await page.evaluate(() => { const r = document.getElementById('btn-retry'); if (r) r.click(); });
  await page.evaluate(() => { document.getElementById('auto').checked = false; }); await page.fill('#life-seed', String(seed)); await page.click('#btn-start');
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0);
  const r = await page.evaluate(async ([policy, seed, JOBS]) => { globalThis.__R = { q: [], everJob: {} }; let n = 0, k = 0;
   if (!globalThis.__w2) { globalThis.__w2 = 1; const y0 = scBranchYearly; scBranchYearly = function (st) { const R = S.b4JobRank, N = W3B4_DATA.rankNames[S.job];
     if (globalThis.__J.includes(S.job)) globalThis.__R.everJob[S.job] = Math.max(globalThis.__R.everJob[S.job] || 0, R && R.job === S.job ? R.rank : -1);
     if (globalThis.__J.includes(S.job) && R && N && R.job === S.job && R.since === S.jobSince && R.rank === N.length - 1 && S.age - S.jobSince >= SC_DATA.branchMinYears) globalThis.__R.q.push({ job: S.job, age: S.age, ok: scBranchOk(S.job), bond: S.bond, mix: scHasDev('mixing'), loc: S.location && S.location.regionId });
     return y0.apply(this, arguments); }; }
   globalThis.__J = JOBS;
   while (!S.cause && n < 3000) { const bs = [...document.querySelectorAll('#choices button')]; if (!bs.length) { await new Promise(r => setTimeout(r, 5)); n++; continue; } if (/다시 환생|환생하기/.test(bs[0].textContent)) break;
     const p = policy === 'last' ? bs[bs.length - 1] : policy === 'mix' ? bs[(seed * 7 + k * 13) % bs.length] : bs[0]; p.click(); n++; k++; }
   const st = S.scCareer || {}; return { R: globalThis.__R, br: (st.history || []).filter(h => h.kind === 'branch').map(h => h.id + '@' + h.at) }; }, [policy, seed, JOBS]);
  const q = r.R.q, neg = q.filter(x => !x.ok);
  if (Object.keys(r.R.everJob).length || q.length) console.log(JSON.stringify({ seed, policy, everJob: r.R.everJob, qual: q.length, neg: neg.length, firstNeg: neg[0] || null, minBond: q.length ? Math.min(...q.map(x => x.bond)) : null, br: r.br }));
 } await b.close(); })();
