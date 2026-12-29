// PT4 관문 켠 측정 사본 — 실제 Chromium. 상단 동행(travel_offer) 주신 허락(루카 플레이 피드백 2026-12-23).
// 표기: [켠 사본] · [끈 사본] = 임시 폴더에서 PT4_GATES 줄만 맞춘 사본(디스크 게임 파일은 그대로).
//       [합성] 페이지 안에서 소속 · 레벨을 맞추고 showEvent 를 직접 부른 뒤 화면의 버튼을 본다. [실제 화면 조작] 시드 칸 · 환생하기 · 첫 버튼 클릭만으로 끝까지(상태 주입 없음).
// 사용: node tests/pt4_browser_test.js — BROWSER_LOAD=file(기본) | inline. PT4_SHOT=폴더 이면 화면 그림을 남긴다. PT4_SCAN=시작-끝 이면 그 시드 범위에서 양성 시드만 찾아 출력한다.
'use strict';
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file', SHOT = process.env.PT4_SHOT || '';
const POS = [13, 4, 12];   // 2026-12-29 PT3-E + main 2522e96 합친 판 의도적 시험 변경: 21 → 13(21 은 무소속으로 바뀜. 탐색 PT4_SCAN=1-34, logs/pt3e/final/seed_search: 13 프레이야 허락). 2026-12-25 PT3-E 활성화(결과가 바뀜) 의도적 시험 변경: 1 → 21(1 은 무소속으로 바뀜. 탐색 PT4_SCAN=13-48: 21 소마 허락). 이전 기록: 첫 버튼 규칙에서 소속이 있을 때 상단 동행 사건이 실제로 뜨는 시드(탐색: PT4_SCAN=1-12, 2026-12-23: 1 헤르메스 허락 · 4 데메테르 허락 · 12 가네샤 거절)
function copy(on) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), on ? 'pt4on-' : 'pt4off-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-25 새 main(소재 연결) 합침: 사본에도 av.js · 소재(링크)를 둔다(의도적 시험 변경, pt3h_browser 와 같은 방식)
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  const p = path.join(dir, 'script.js'), s = fs.readFileSync(p, 'utf8'), m = s.match(/const PT4_GATES = \{[^}]*\};/g) || [];
  if (m.length !== 1) throw new Error('PT4 관문 줄 1회 아님');
  fs.writeFileSync(p, s.replace(m[0], `const PT4_GATES = { travelPermit: ${on}, promoTiming: ${on} };`));
  return dir;
}
function inlineHtml(dir) {
  let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(dir, href), 'utf8') + '</style>');
  return html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(dir, src), 'utf8') + '\n</script>');
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined ? '  | ' + JSON.stringify(note) : ''}`); };
async function load(page, dir) { if (LOAD === 'inline') { await page.goto('about:blank'); await page.setContent(inlineHtml(dir), { waitUntil: 'load' }); } else await page.goto(pathToFileURL(path.join(dir, 'index.html')).href); }
async function open(browser, dir) {
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 860 }, deviceScaleFactor: SHOT ? 2 : 1 })).newPage(), errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  await load(page, dir); return { page, errors };
}
async function start(page, seed) {   // [실제 화면 조작]
  await page.evaluate(() => { document.getElementById('auto').checked = false; const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); });
  await page.fill('#life-seed', String(seed)); await page.click('#btn-start');
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
}
async function playToEnd(page) {   // [실제 화면 조작] 첫 버튼을 끝까지. 상단 동행 때 버튼 글자와 소속을 [관찰]
  const hits = []; let clicks = 0;
  while (clicks < 2500) {
    if (await page.evaluate(() => !!S.cause)) break;
    const btn = page.locator('#choices button').first();
    if (!(await btn.count()) || /다시 환생|환생하기/.test((await btn.textContent()) || '')) break;
    const h = await page.evaluate(() => S.currentEventId === 'travel_offer' ? { fam: S.familia ? S.familia.id : null, lv: S.level, labels: [...document.querySelectorAll('#choices button')].map(b => b.textContent) } : null);
    await page.evaluate(() => document.querySelectorAll('#choices button').forEach(b => { b.dataset.old = '1'; }));
    await btn.click(); clicks++;
    await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return bs.length === 0 || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 }).catch(() => {});
    if (h) { h.result = await page.evaluate(() => { const t = (S.logHistory || []).map(x => x.text).join('\n'); return /주신의 허락을 얻어/.test(t) ? 'ok' : PT4_DATA.tiers.some(x => t.includes(x.fail)) ? 'fail' : 'plain'; }); hits.push(h); }
  }
  return { hits, clicks, cause: await page.evaluate(() => S.cause || null) };
}
const SHOW = id => {   // [합성] 소속을 맞추고 사건을 띄운다
  S.age = S.phase = S.physicalAge = S.chronologicalAge = 25; S.familia = id ? gachaData.familias.find(f => f.id === id) : null; S.level = id ? 1 : 0;
  document.getElementById('choices').innerHTML = ''; showEvent(EVENTS.find(e => e.id === 'travel_offer'));
  return [...document.querySelectorAll('#choices button')].map(b => b.textContent);
};
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`환경: ${os.type()} ${os.release()} · Node ${process.version} · Chromium ${browser.version()} · 적재 ${LOAD}`);
  const onDir = copy(true), offDir = copy(false), A = await open(browser, onDir);
  if (process.env.PT4_SCAN) {
    const [a, b] = process.env.PT4_SCAN.split('-').map(Number);
    for (let s = a; s <= b; s++) { await load(A.page, onDir); await start(A.page, s); const L = await playToEnd(A.page); if (L.hits.length) console.log('SCAN', s, JSON.stringify(L.hits)); }
    await browser.close(); return;
  }
  const B = await open(browser, offDir), STAY = '지금의 생활을 지킨다', GO = '상단에 합류해 여행한다';
  await start(A.page, 1); await start(B.page, 1);
  const off = await B.page.evaluate(SHOW, 'freya');
  check('PT4B-1 [합성 · 끈 사본] 소속이 있어도 원래 버튼 2개', JSON.stringify(off) === JSON.stringify([GO, STAY]), off);
  const none = await A.page.evaluate(SHOW, null);
  check('PT4B-2 [합성 · 켠 사본] 무소속은 원래 버튼 2개', JSON.stringify(none) === JSON.stringify([GO, STAY]), none);
  if (SHOT) await A.page.locator('#choices').screenshot({ path: path.join(SHOT, 'none.png') });
  for (const id of ['hermes', 'hestia', 'loki', 'freya']) {
    const v = await A.page.evaluate(SHOW, id);
    const box = await A.page.evaluate(() => [...document.querySelectorAll('#choices button')].every(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && b.scrollWidth <= b.clientWidth + 1; }));
    check(`PT4B-3 [합성 · 켠 사본] ${id}: 버튼 2개 · 첫 버튼 = 주신에게 허락 · 글자 넘침 없음`, v.length === 2 && /^주신에게 /.test(v[0]) && v[1] === STAY && box, v);
    if (SHOT) await A.page.locator('#choices').screenshot({ path: path.join(SHOT, id + '.png') });
  }
  const pos = [];
  for (const seed of POS) { await load(A.page, onDir); await start(A.page, seed); const L = await playToEnd(A.page); pos.push({ seed, ...L }); }
  check('PT4B-4 [실제 화면 조작 · 양성] 고정 시드에서 소속이 있을 때 허락 버튼이 실제로 뜨고, 허락 · 거절이 모두 나옴 · 생애 끝까지', pos.length > 1 && pos.every(p => p.cause && p.hits.some(h => h.fam && /^주신에게 /.test(h.labels[0]) && h.labels.length === 2)) && ['ok', 'fail'].every(r => pos.some(p => p.hits.some(h => h.result === r))), pos);
  check('PT4B-5 페이지 오류 · 콘솔 오류 0', A.errors.length + B.errors.length === 0, A.errors.concat(B.errors).slice(0, 5));
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (pt4_browser_${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
