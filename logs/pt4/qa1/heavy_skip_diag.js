// lt_r1b '무거운 장면 빼기' 확인의 기대식 진단: 같은 시드 · 첫 버튼 규칙 생애를 빼기 끔 / 켬으로 진행해 '그해 후보였음(seen) · 빼기를 끈 생애에서 실제로 일어남(occ) · 끝 결과가 다름(differ)'을 센다. 게임 파일 무변경.
// 사용: 저장소 맨 위에서 node logs/pt4/qa1/heavy_skip_diag.js 시작 끝
const lib = require(require('path').resolve('tests/lib/lt_replay_lib.js')).make(process.cwd(), 'file'); const { chromium } = require('playwright');
const ST = skip => ({ reflect: false, heavySoft: false, heavySkip: skip, w14: 'any', origin: '', auto: false, hint: false, speed: '0.25', flow: false });
async function life(b, seed, skip) { const P = await lib.newPage(b); await lib.applySettings(P.page, ST(skip)); await P.page.fill('#life-seed', String(seed)); await P.page.click('#btn-start');
  await P.page.waitForFunction(() => typeof S !== 'undefined' && S && document.querySelectorAll('#choices button').length > 0);
  const r = await P.page.evaluate(async () => { for (let n = 0; n < 3000 && !S.cause; n++) { const x = document.querySelector('#choices button'); if (x) x.click(); else await new Promise(r => setTimeout(r, 5)); } return { dig: window.__lt.digest(), seen: hs15SkippedThisLife(), occ: HS15_IDS.filter(id => (S.eventCounts || {})[id] > 0) }; }); await P.ctx.close(); return r; }
(async () => { const b = await chromium.launch(), [f, t] = process.argv.slice(2).map(Number), T = {}; const ex = [];
  for (let s = f; s <= t; s += 3) await Promise.all([0, 1, 2].filter(k => s + k <= t).map(async k => { const [a, c] = [await life(b, s + k, false), await life(b, s + k, true)]; const differ = a.dig.end !== c.dig.end || a.dig.full !== c.dig.full;
    const key = `후보 ${c.seen.length > 0 ? '있음' : '없음'} · 실제로 일어남 ${a.occ.length > 0 ? '예' : '아니오'} · 결과 ${differ ? '다름' : '같음'}`; T[key] = (T[key] || 0) + 1; if (c.seen.length && !differ) ex.push({ seed: s + k, 후보: c.seen }); }));
  console.log(JSON.stringify(T)); console.log('후보였지만 결과가 같은 생애:', JSON.stringify(ex)); await b.close(); })();
