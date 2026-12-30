// PT3-E 관문 켠 측정 사본 — 실제 Chromium. 학구 진로(설계 docs/f1d4a/D-PT3E_ACADEMY_r1.md, 외부 플레이 피드백 4).
// 표기: [켠 사본] · [끈 사본] = 임시 폴더에서 PT3E_GATES 줄만 맞춘 사본(디스크 게임 파일은 그대로). 던전 실습(practice)은 두 사본 모두 꺼짐.
//       [합성] 페이지 안에서 12세 아이로 맞추고 showEvent 를 직접 부른 뒤 화면의 버튼을 누른다. [실제 화면 조작] 시드 칸 · 환생하기 · 첫 버튼 클릭만으로 끝까지(상태 주입 없음).
// 사용: node tests/pt3e_browser_test.js — BROWSER_LOAD=file(기본) | inline. PT3E_SHOT=폴더 이면 화면 그림을 남긴다. PT3E_SCAN=시작-끝 이면 그 시드 범위에서 양성 시드만 찾아 출력한다.
'use strict';
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file', SHOT = process.env.PT3E_SHOT || '';
const POS = [47, 34];   // 첫 버튼 규칙에서 학구에 실제로 입학하는 시드(탐색: PT3E_SCAN=1-60, 2026-12-24: 47 전투기술 · 34 상업, 그 밖에 31 · 35 · 51)
function copy(on) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), on ? 'pt3eon-' : 'pt3eoff-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'lt_collect.js']) if (fs.existsSync(path.join(root, f))) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-25 새 main(소재 연결) 합침: 사본에도 av.js · 소재(링크)를 둔다(pt4_browser 와 같은 방식)
  const p = path.join(dir, 'script.js'), s = fs.readFileSync(p, 'utf8'), m = s.match(/const PT3E_GATES = \{[^}]*\};/g) || [];
  if (m.length !== 1) throw new Error('PT3E 관문 줄 1회 아님');
  fs.writeFileSync(p, s.replace(m[0], `const PT3E_GATES = { academy: ${on}, practice: false };`));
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
async function playToEnd(page) {   // [실제 화면 조작] 첫 버튼을 끝까지. 재학 중 뜬 사건 · 졸업 버튼을 [관찰]
  const seen = [], bad = []; let clicks = 0, grad = null;
  while (clicks < 2500) {
    if (await page.evaluate(() => !!S.cause)) break;
    const btn = page.locator('#choices button').first();
    if (!(await btn.count()) || /다시 환생|환생하기/.test((await btn.textContent()) || '')) break;
    const h = await page.evaluate(() => S.job === 'student' ? { id: S.currentEventId, age: S.age, area: (EVENT_AREA[S.currentEventId] || [])[0], fam: S.familia && S.familia.kind, falna: S.falnaState, labels: [...document.querySelectorAll('#choices button')].map(b => b.textContent) } : null);
    if (h && h.id) { seen.push(h.id); if (h.area === 'dungeon' || h.fam !== 'academy' || h.falna !== 'active' || h.age > 18) bad.push(h); if (h.id === 'pt3e_graduate') grad = { age: h.age, labels: h.labels }; }
    await page.evaluate(() => document.querySelectorAll('#choices button').forEach(b => { b.dataset.old = '1'; }));
    await btn.click(); clicks++;
    await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return bs.length === 0 || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 }).catch(() => {});
  }
  return { seen, bad, grad, clicks, ...(await page.evaluate(() => ({ cause: S.cause || null, age: S.age, ac: S.academy ? { ...S.academy } : null, shown: S.academy ? /^학구: .+ 클래스 · .+학과/m.test(document.body.innerText) : false, inv: syncInvariantLog.length }))) };
}
const CHILD = seed => {   // [합성] 오라리오의 12세 아이 → 진학 카드
  for (const k of ['age', 'phase', 'physicalAge', 'chronologicalAge']) S[k] = 12;
  S.job = 'child'; S.familia = null; S.familiaHistory = []; S.falnaState = 'none'; S.falnaHolder = null; S.falnaTransitions = []; S.flags = S.flags.filter(f => f !== 'falna' && f !== 'adventurer' && !f.startsWith('pt3e_') && f !== 'b2_academy'); S.level = 0; S.lineageSeed = seed; delete S.academy; S.hp = 90;
  document.getElementById('choices').innerHTML = ''; showEvent(EVENTS.find(e => e.id === 'b2_school'));
  return [...document.querySelectorAll('#choices button')].map(b => b.textContent);
};
const GRAD = () => { for (const k of ['age', 'phase', 'physicalAge', 'chronologicalAge']) S[k] = 18; document.getElementById('choices').innerHTML = ''; showEvent(EVENTS.find(e => e.id === 'pt3e_graduate')); return [...document.querySelectorAll('#choices button')].map(b => b.textContent); };
const FIT = () => [...document.querySelectorAll('#choices button')].every(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && b.scrollWidth <= b.clientWidth + 1; });
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`환경: ${os.type()} ${os.release()} · Node ${process.version} · Chromium ${browser.version()} · 적재 ${LOAD}`);
  const onDir = copy(true), offDir = copy(false), A = await open(browser, onDir);
  if (process.env.PT3E_SCAN) {
    const [a, b] = process.env.PT3E_SCAN.split('-').map(Number);
    for (let s = a; s <= b; s++) {   // 찾기만 빠르게: 페이지 안에서 첫 버튼을 잇달아 누른다(판정에는 쓰지 않음)
      await load(A.page, onDir); await start(A.page, s);
      const L = await A.page.evaluate(() => { for (let i = 0; i < 2500 && !S.cause; i++) { const q = document.querySelector('#choices button'); if (!q) break; q.click(); } return { ac: S.academy ? { ...S.academy } : null, age: S.age, cause: S.cause || null }; });
      if (L.ac) console.log('SCAN', s, JSON.stringify(L));
    }
    await browser.close(); return;
  }
  const B = await open(browser, offDir);
  await start(A.page, 1); await start(B.page, 1);
  await B.page.evaluate(CHILD, 1); await B.page.locator('#choices button').first().click();
  check('PT3EB-1 [합성 · 끈 사본] 진학해도 소속 · 팔나 · 직업 그대로', await B.page.evaluate(() => !S.familia && S.falnaState === 'none' && S.job === 'child' && !S.academy));
  const school = await A.page.evaluate(CHILD, 1); if (SHOT) await A.page.screenshot({ path: path.join(SHOT, '1_school.png') });
  await A.page.locator('#choices button').first().click();
  const en = await A.page.evaluate(() => ({ kind: S.familia && S.familia.kind, name: S.familia && S.familia.label, falna: S.falnaState, job: S.job, body: document.body.innerText }));
  check('PT3EB-2 [합성 · 켠 사본] 진학 카드 버튼을 누르면 클래스 소속 · 팔나 · 학생이 되고 화면에 클래스 이름 · 학구 학생이 보임', /학구/.test(school[0]) && en.kind === 'academy' && en.falna === 'active' && en.job === 'student' && en.body.includes(en.name) && en.body.includes('학구 학생'), { school, name: en.name });
  if (SHOT) await A.page.screenshot({ path: path.join(SHOT, '2_enrolled.png') });
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    await load(A.page, onDir); await start(A.page, 1); await A.page.evaluate(CHILD, seed); await A.page.locator('#choices button').first().click();
    const v = await A.page.evaluate(GRAD), who = await A.page.evaluate(() => ({ dept: S.academy.dept, scout: pt3eScoutLabel(), body: document.body.innerText })), fit = await A.page.evaluate(FIT);
    check(`PT3EB-3 [합성 · 켠 사본] 졸업 화면(${who.dept}): 버튼 2~4개 · 첫 버튼 길드 직원 · 스카우트 파밀리아 이름 보임 · 글자 넘침 없음`, v.length >= 2 && v.length <= 4 && /길드의 직원/.test(v[0]) && who.body.includes(who.scout) && fit, { v, scout: who.scout });
    if (SHOT) await A.page.screenshot({ path: path.join(SHOT, `3_graduate_${seed}_${who.dept}.png`) });
  }
  const pos = [];
  for (const seed of POS) { await load(A.page, onDir); await start(A.page, seed); const L = await playToEnd(A.page); pos.push({ seed, ...L }); if (SHOT) await A.page.screenshot({ path: path.join(SHOT, `4_end_${seed}.png`), fullPage: true }); }
  check('PT3EB-4 [실제 화면 조작 · 양성] 고정 시드에서 학구에 입학해 학구 사건을 겪고 18세에 졸업 · 생애 끝까지', pos.length > 1 && pos.every(p => p.cause && p.ac && p.grad && p.grad.age === 18 && p.ac.path && p.seen.some(id => /^pt3e_(lecture|port|recruit)$/.test(id))), pos.map(({ bad, ...p }) => p));
  check('PT3EB-5 [실제 화면 조작] 재학 중 던전 사건 0 · 클래스 소속과 팔나 어긋남 0 · 불변식 기록 0', pos.length > 0 && pos.every(p => p.bad.length === 0 && p.inv === 0), pos.map(p => p.bad));
  check('PT3EB-6 [실제 화면 조작] 생애 요약에 학구 줄이 보임', pos.length > 0 && pos.every(p => p.shown), pos.map(p => p.shown));
  check('PT3EB-7 페이지 오류 · 콘솔 오류 0', A.errors.length + B.errors.length === 0, A.errors.concat(B.errors).slice(0, 5));
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (pt3e_browser_${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
