// RN-1 켠 측정 사본 — 실제 Chromium 자동 플레이(극동 출생 르나르, 루카 요청 2026-12-24). 2026-12-25 활성화로 디스크 = 켬, p1_verify 111 · 112 로 등록.
// 표기: [켠 사본] 디스크 그대로. [끈 사본] 임시 폴더에서 RN_GATES 줄만 끔. [실제 화면 조작] 출생지 칸 · 시드 칸 · 환생하기 · 첫 선택지 클릭. [관찰] page.evaluate 로 읽기만.
// 사용: node tests/rn_browser_test.js — BROWSER_LOAD=file(기본) | inline. RN_OUT=경로 이면 생애 지문을 쓰고, RN_CMP=경로 이면 다른 적재 방식과 같아야 한다.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const { makeCtx } = require('./lib_f1_ctx.js');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..')), LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const ON = 'const RN_GATES = { farEast: true };', OFFL = 'const RN_GATES = { farEast: false };';
function copy(on) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), on ? 'rnon-' : 'rnoff-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'av.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction'); fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  const p = path.join(dir, 'script.js'), s = fs.readFileSync(p, 'utf8'); if (s.split(ON).length !== 2) throw new Error('RN 관문 줄(켬) 1회 아님'); if (!on) fs.writeFileSync(p, s.replace(ON, OFFL));
  return dir;
}
function inlineHtml(dir) {
  let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, h) => '<style>' + fs.readFileSync(path.join(dir, h), 'utf8') + '</style>');
  return html.replace(/<script src="([^"]+)"><\/script>/g, (m, h) => '<script>' + fs.readFileSync(path.join(dir, h), 'utf8') + '\n</script>');
}
let fail = 0, total = 0;
const check = (n, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${note !== undefined ? '  | ' + JSON.stringify(note) : ''}`); };
async function open(browser, dir) {
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 860 } })).newPage(), errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  return { page, errors, dir };
}
async function start(X, seed, origin) {
  const { page, dir } = X;
  if (LOAD === 'inline') { await page.goto('about:blank'); await page.setContent(inlineHtml(dir), { waitUntil: 'load' }); } else await page.goto(pathToFileURL(path.join(dir, 'index.html')).href);
  await page.evaluate(() => { document.getElementById('auto').checked = false; const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); for (let e = document.getElementById('birth-origin'); e; e = e.parentElement) if (e.tagName === 'DETAILS') e.open = true; });
  await page.selectOption('#birth-origin', origin); await page.fill('#life-seed', String(seed)); await page.click('#btn-start');
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
  return page.evaluate(() => ({ race: S.race.id, origin: S.origin.id, talent: S.talent.id, text: document.body.innerText.includes('르나르') }));
}
async function playToEnd(page) {
  let clicks = 0;
  while (clicks < 2500 && !(await page.evaluate(() => !!S.cause))) {
    const btn = page.locator('#choices button').first(); if (!(await btn.count())) break;
    await page.evaluate(() => { document.querySelectorAll('#choices button').forEach(b => b.dataset.old = '1'); });
    await btn.click(); clicks++;
    await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return bs.length === 0 || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 }).catch(() => {});
  }
  return page.evaluate(c => ({ cause: S.cause, age: S.age, job: S.job, maxLv: S.maxLevel || 0, race: S.race.id, done: S.done.length, clicks: c }), clicks);
}
(async () => {
  // 켜면 르나르, 끄면 다른 종족이 되는 극동 시드를 Mock DOM 으로 미리 찾는다(난수 규칙은 같다). 결과 확인은 아래 실제 화면에서.
  const born = (on, seed) => { const T = makeCtx({ patch: on ? [] : [['script.js', ON, OFFL]], seed: 7, timers: 'sync' }); T.el('birth-origin').value = 'far_east'; T.el('life-seed').value = String(seed); T.el('btn-start').click(); return T.S().race.id; };
  const seeds = []; for (let s = 1; s < 2000 && seeds.length < 3; s++) if (born(true, s) === 'renard' && born(false, s) !== 'renard') seeds.push(s);
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`환경: ${os.type()} ${os.release()} · Node ${process.version} · Chromium ${browser.version()} · 적재 ${LOAD}`);
  const A = await open(browser, copy(true)), B = await open(browser, copy(false)), lives = [], pairs = [];
  for (const seed of seeds) { const a = await start(A, seed, 'far_east'); lives.push({ seed, birth: a, end: await playToEnd(A.page) }); pairs.push([seed, a.race, (await start(B, seed, 'far_east')).race]); }
  check('RNB-1 [실제 화면 조작] 극동 시드 3개: 켠 사본 르나르 · 끈 사본 다른 종족', pairs.length === 3 && pairs.every(p => p[1] === 'renard' && p[2] !== 'renard'), pairs);
  check('RNB-2 출생 화면에 르나르 표시 · 출신지 극동', lives.every(l => l.birth.text && l.birth.origin === 'far_east'));
  check('RNB-3 [실제 화면 조작] 르나르 3생애 끝까지 · 종족 그대로', lives.every(l => l.end.cause && l.end.race === 'renard' && l.end.clicks < 2500), lives.map(l => [l.seed, l.end.clicks, l.end.age, l.end.job, l.end.maxLv]));
  const oa = await start(A, 9001, 'orario'), ob = await start(B, 9001, 'orario');
  check('RNB-4 오라리오 출생은 켠 사본 = 끈 사본', JSON.stringify(oa) === JSON.stringify(ob), oa);
  check('RNB-5 콘솔 오류 · 예외 0', A.errors.length + B.errors.length === 0, A.errors.concat(B.errors).slice(0, 3));
  if (process.env.RN_OUT) fs.writeFileSync(process.env.RN_OUT, JSON.stringify(lives));
  if (process.env.RN_CMP) check('RNB-6 생애 지문이 다른 적재 방식과 같음', fs.readFileSync(process.env.RN_CMP, 'utf8') === JSON.stringify(lives));
  await browser.close(); console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (rn_browser_test ${LOAD})`); process.exitCode = fail ? 1 : 0;
})();
