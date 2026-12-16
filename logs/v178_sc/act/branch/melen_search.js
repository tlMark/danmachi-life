// 멜렌 이주(은퇴 사건 선택지)가 실제 플레이에서 일어난 생애 찾기(r6 QA3). 선택 규칙 mix = (시드×7 + 클릭 k×13) mod 버튼 수.
const { chromium } = require('playwright');
const [from, to] = [Number(process.argv[2]), Number(process.argv[3])];
(async () => { const b = await chromium.launch(); const page = await (await b.newContext()).newPage(); await page.goto('file://' + require('path').resolve(__dirname, '../../../../index.html'));
 for (let seed = from; seed <= to; seed++) {
  if (seed > from) await page.evaluate(() => { const r = document.getElementById('btn-retry'); if (r) r.click(); });
  await page.evaluate(() => { document.getElementById('auto').checked = false; }); await page.fill('#life-seed', String(seed)); await page.click('#btn-start');
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0);
  const r = await page.evaluate(async (seed) => { let n = 0, k = 0, prev = S.location.regionId, moves = [];
   while (!S.cause && n < 3000) { const bs = [...document.querySelectorAll('#choices button')]; if (!bs.length) { await new Promise(r => setTimeout(r, 5)); n++; continue; } if (/다시 환생|환생하기/.test(bs[0].textContent)) break;
     const lab = bs[(seed * 7 + k * 13) % bs.length]; const t = lab.textContent; lab.click(); n++; k++;
     const now = S.location && S.location.regionId; if (now !== prev) { moves.push({ age: S.age, from: prev, to: now, job: S.job, pick: t.slice(0, 20) }); prev = now; } }
   return { moves, fisher: S.flags.includes('fisher') }; }, seed);
  if (r.fisher || r.moves.some(m => m.to === 'melen')) console.log(JSON.stringify({ seed, ...r }));
 } await b.close(); })();
