// FX2 올해의 초점 '휴식' · '일' — 실제 Chromium 시험(2026-12-24). 켠 사본 = 임시 폴더에서 FX2_GATES 줄만 둘 다 true 로 바꾼 사본, 끈 사본 = 둘 다 false 로 바꾼 사본(2026-12-28 활성화 뒤 디스크 = 켬).
// 표기: [실제 화면 조작] 시드 칸 · 환생하기 · 선택지 버튼 · 초점 칩 클릭. [합성 상태] 나이 · 직업을 page.evaluate 로 넣음(실제 생애 결과 아님). [관찰] 읽기만.
// 사용: node tests/fx2_browser_test.js — BROWSER_LOAD=file(기본) | inline. FX2_SHOT=<폴더> 이면 화면을 저장한다. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const line = v => `const FX2_GATES = { rest: ${v}, work: ${v} };`;
function copy(on) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), on ? 'fx2on-' : 'fx2off-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'av.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction'); fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  const p = path.join(dir, 'script.js'), s = fs.readFileSync(p, 'utf8'), m = s.match(/const FX2_GATES = \{[^}]*\};/g) || [];
  if (m.length !== 1) throw new Error('FX2 관문 줄 1회 아님');
  fs.writeFileSync(p, s.replace(m[0], line(on)));
  return dir;
}
function inlineHtml(dir) {
  let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(dir, href), 'utf8') + '</style>');
  return html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(dir, src), 'utf8') + '\n</script>');
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  [${LOAD}] ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };
async function open(browser, dir) {
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 860 }, deviceScaleFactor: process.env.FX2_SHOT ? 2 : 1 })).newPage(), errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') { await page.goto('about:blank'); await page.setContent(inlineHtml(dir), { waitUntil: 'load' }); } else await page.goto(pathToFileURL(path.join(dir, 'index.html')).href);
  return { page, errors };
}
async function start(page, seed) {
  await page.evaluate(() => { document.getElementById('auto').checked = false; const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); });
  await page.fill('#life-seed', String(seed)); await page.click('#btn-start');
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
}
// 첫 버튼을 끝까지. focus 를 주면 고를 수 있을 때마다 그 초점 칩을 실제로 누른다
async function play(page, focus) {
  const r = { picked: 0, dunBad: 0, shown: 0, kept: 0 };
  for (let i = 0; i < 2500; i++) {
    if (await page.evaluate(() => !!S.cause)) break;
    if (focus) { const c = page.locator(`#u3-bar .u3-chip[data-focus="${focus}"]`); if (await c.count() && await c.isEnabled() && await c.getAttribute('aria-pressed') !== 'true') { await c.click(); r.picked++; }
      if (await page.evaluate(f => b2FocusNow() === f, focus)) r.kept++; }
    const btn = page.locator('#choices button').first(); if (!(await btn.count())) break;
    if (await page.evaluate(() => (EVENT_AREA[S.currentEventId] || []).includes('dungeon') && !['adventurer', 'supporter'].includes(S.job))) r.dunBad++;
    r.shown++;
    await page.evaluate(() => { document.querySelectorAll('#choices button').forEach(b => { b.dataset.old = '1'; }); });
    await btn.click();
    await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return !!S.cause || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 });
  }
  r.end = await page.evaluate(() => ({ cause: S.cause, age: S.age, job: S.job, done: S.done, valis: S.valis, bond: S.bond }));
  return r;
}
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} os=${os.type()} ${os.release()} load=${LOAD}`);
  const A = await open(browser, copy(true)), B = await open(browser, copy(false));
  await start(A.page, 4); await start(B.page, 4);
  const set = (p, age, job) => p.evaluate(([a, j]) => { S.age = a; S.job = j; renderStats(); }, [age, job]);
  const pick = async (p, f) => { await p.locator(`#u3-bar .u3-chip[data-focus="${f}"]`).click(); return p.evaluate(() => ({ now: b2FocusUi, note: (document.querySelector('#u3-bar .u3-note') || {}).textContent, w: Object.fromEntries(['old_friend', 'clash', 'career_choice', 'lost_child'].map(id => [id, b2FocusWeight(EVENTS.find(e => e.id === id))])) })); };
  await set(A.page, 30, 'farmer'); await set(B.page, 30, 'farmer');
  const a1 = await pick(A.page, 'rest'), b1 = await pick(B.page, 'rest');
  if (process.env.FX2_SHOT) await A.page.locator('#u3-bar').screenshot({ path: path.join(process.env.FX2_SHOT, `rest_farmer_${LOAD}.png`) });
  check('FX2B-1 [합성 상태 + 칩 클릭] 농부 휴식: 켬 = 쉼 1.5 · 위험 0.7 · 그 밖 1 / 끔 = 모두 1', a1.w.old_friend === 1.5 && a1.w.clash === 0.7 && a1.w.lost_child === 1 && Object.values(b1.w).every(x => x === 1), { a1, b1 });
  check('FX2B-2 안내 줄: 켬 = 1.5배 · 0.7배 / 끔 = 달라지는 것이 없습니다', /1\.5배.*0\.7배/.test(a1.note) && /달라지는 것이 없습니다/.test(b1.note), { a: a1.note, b: b1.note });
  await set(A.page, 13, 'child'); await set(B.page, 13, 'child');
  const a2 = await pick(A.page, 'work'), b2 = await pick(B.page, 'work');
  if (process.env.FX2_SHOT) await A.page.locator('#u3-bar').screenshot({ path: path.join(process.env.FX2_SHOT, `work_child_${LOAD}.png`) });
  check('FX2B-3 [합성 상태 + 칩 클릭] 13세 일: 켬 = 직업 선택 1.5 / 끔 = 1, 안내 줄도 맞음', a2.w.career_choice === 1.5 && b2.w.career_choice === 1 && /직업을 고르는 사건/.test(a2.note) && /달라지는 것이 없습니다/.test(b2.note), { a2, b2 });
  await A.page.context().close(); await B.page.context().close();
  let same = 0, picked = 0, kept = 0, bad = 0, ended = 0; const errs = [...A.errors, ...B.errors];
  for (const seed of [21, 22]) {
    const C = await open(browser, copy(true)), D = await open(browser, copy(false)); await start(C.page, seed); await start(D.page, seed);
    const [c, d] = await Promise.all([play(C.page), play(D.page)]); if (JSON.stringify(c) === JSON.stringify(d) && c.end.cause) same++;
    errs.push(...C.errors, ...D.errors); await C.page.context().close(); await D.page.context().close();
  }
  check('FX2B-4 [실제 화면 조작] 초점을 고르지 않은 생애 2개: 켬 = 끔(끝까지)', same === 2, same);
  for (const [seed, f] of [[21, 'rest'], [22, 'work'], [23, 'rest']]) { const C = await open(browser, copy(true)); await start(C.page, seed); const r = await play(C.page, f); picked += r.picked; kept += r.kept; bad += r.dunBad; if (r.end.cause) ended++; errs.push(...C.errors); await C.page.context().close(); }
  check('FX2B-5 [실제 화면 조작] 고를 수 있을 때마다 휴식 · 일을 고른 생애 3개: 끝까지 감 · 한 번 누르면 유지(FK-1) · 비모험자 던전 사건 0', ended === 3 && picked >= 3 && kept > 60 && kept > picked * 5 && bad === 0, { ended, picked, kept, bad }); console.log(`INFO FX2B-5 누른 횟수 ${picked} · 초점이 걸린 화면 수 ${kept}`);
  check('FX2B-7 안내 줄: 켬 · 끔 모두 바꾸기 전까지 해마다 계속(FK-1)', [a1, b1, a2, b2].every(x => !/그 뒤 자동으로/.test(x.note)) && [a1, a2].every(x => /바꾸기 전까지 해마다 계속 적용됩니다/.test(x.note)), [a1.note, a2.note]);
  check('FX2B-6 pageerror · console.error 0', errs.length === 0, errs.slice(0, 5));
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (fx2_browser_test ${LOAD})`); process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error('ERROR', e); process.exit(1); });
