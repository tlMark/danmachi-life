// JB1 관문 켠 측정 사본 — 실제 Chromium. 직업 고를 기회 다시 주기(루카 플레이 피드백 2026-12-24).
// 표기: [켠 사본] · [끈 사본] = 임시 폴더에서 JB1_GATES 줄만 맞춘 사본(디스크 게임 파일은 그대로).
//       [합성] 페이지 안에서 나이 · 직업을 맞추고 showEvent 를 직접 부른 뒤 화면 버튼을 누른다. [실제 화면 조작] 시드 칸 · 환생하기 · 버튼 클릭만으로 끝까지(진로 · 입단 사건에서는 입단을, 나머지는 첫 버튼을 고른다).
// 사용: node tests/jb1_browser_test.js — BROWSER_LOAD=file(기본) | inline. JB1_SHOT=폴더 이면 화면 그림. JB1_SCAN=시작-끝 이면 다시 고르기가 나오는 시드만 찾는다.
'use strict';
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file', SHOT = process.env.JB1_SHOT || '';
const POS = [2, 65, 103];   // 이 규칙으로 다시 고르기 사건이 실제로 나오는 시드. 2026-12-30 main 37d82fc 합친 판 의도적 시험 변경: 5 · 8 → 65 · 103(탐색 JB1_SCAN=1-110, logs/jb1/final/seed_search. 이전 2 · 5 · 8 은 2026-12-24 판)
const KNOCK = ['모험자 파밀리아에 들어간다', '파밀리아의 문을 두드리고 다닌다', '끈질기게 문을 두드린다'];
function copy(on) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), on ? 'jb1on-' : 'jb1off-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'av.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  if (fs.existsSync(path.join(root, 'assets'))) fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');
  const p = path.join(dir, 'script.js'), s = fs.readFileSync(p, 'utf8'), m = s.match(/const JB1_GATES = \{[^}]*\};/g) || [];
  if (m.length !== 1) throw new Error('JB1 관문 줄 1회 아님');
  fs.writeFileSync(p, s.replace(m[0], `const JB1_GATES = { again: ${on}, wait: ${on} };`));
  return dir;
}
function inlineHtml(dir) {
  let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replace(/<script>\(function\(\)\{try\{var s=document\.createElement\('script'\);s\.src='av\.js'[^\n]*<\/script>/, '');   // 소재(표시 전용)는 inline 에서 상대 경로가 없어 뺀다
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(dir, href), 'utf8') + '</style>');
  return html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(dir, src), 'utf8') + '\n</script>');
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined ? '  | ' + JSON.stringify(note) : ''}`); };
async function load(page, dir) { if (LOAD === 'inline') { await page.goto('about:blank'); await page.setContent(inlineHtml(dir), { waitUntil: 'load' }); } else await page.goto(pathToFileURL(path.join(dir, 'index.html')).href, { waitUntil: 'load' }); }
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
// 화면의 버튼을 DOM click() 으로 누른다(버튼의 실제 클릭 처리기). 한 생애를 페이지 안에서 끝까지 돌려 왕복을 줄인다.
const PLAY = KNOCK => {
  const hits = [], bad = []; let clicks = 0;
  while (!S.cause && clicks < 2500) {
    const bs = [...document.querySelectorAll('#choices button')]; if (!bs.length) { bad.push('버튼 없음'); break; }
    const ev = S.pendingFollowup ? null : S.currentEventId, job = S.job, age = S.age;
    if (ev === 'career_pivot' && job === 'child') bad.push('직업 없이 career_pivot');
    const b = bs.find(x => KNOCK.includes(x.textContent)) || (ev === 'jb1_work_again' && bs.find(x => /상점/.test(x.textContent))) || bs[0];
    b.click(); clicks++;
    if (ev === 'jb1_work_again') hits.push({ age, before: job, after: S.job });
  }
  return { hits, bad, clicks, cause: S.cause || null };
};
const SHOW = ([age, rejAt]) => {   // [합성] 직업 없는 인물에게 사건을 띄운다
  S.age = S.phase = S.physicalAge = S.chronologicalAge = age; S.job = 'child'; S.familia = null; S.employer = null; S.application = { current: null, history: rejAt == null ? [] : [{ route: 'self_apply', at: rejAt, attempt: 1, familiaId: 'loki', outcome: 'rejected' }], blocked: [] }; S.pendingFollowup = null; S.location = { ...S.location, regionId: 'orario' };
  document.getElementById('choices').innerHTML = ''; showEvent(EVENTS.find(e => e.id === 'jb1_work_again'));
  return [...document.querySelectorAll('#choices button')].map(b => b.textContent);
};
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`환경: ${os.type()} ${os.release()} · Node ${process.version} · Chromium ${browser.version()} · 적재 ${LOAD}`);
  const onDir = copy(true), offDir = copy(false), A = await open(browser, onDir);
  if (process.env.JB1_SCAN) {
    const [a, b] = process.env.JB1_SCAN.split('-').map(Number);
    for (let s = a; s <= b; s++) { await load(A.page, onDir); await start(A.page, s); const L = await A.page.evaluate(PLAY, KNOCK); if (L.hits.length) console.log('SCAN', s, JSON.stringify(L)); }
    await browser.close(); return;
  }
  const B = await open(browser, offDir);
  await start(A.page, 1); await start(B.page, 1);
  check('JB1B-1 [끈 사본] 다시 고르기 사건이 없음', await B.page.evaluate(() => !EVENTS.some(e => e.id === 'jb1_work_again')));
  for (const [age, n] of [[20, 9], [40, 8]]) {
    const v = await A.page.evaluate(SHOW, [age, null]);
    const box = await A.page.evaluate(() => [...document.querySelectorAll('#choices button')].every(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && b.scrollWidth <= b.clientWidth + 1; }));
    check(`JB1B-2 [합성 · 켠 사본] ${age}세: 버튼 ${n}개 · 입단 선택지 ${age <= 35 ? '있음' : '없음'} · 글자 넘침 없음`, v.length === n && v.includes('다시 파밀리아의 문을 두드린다') === (age <= 35) && box, v);
    if (SHOT) await A.page.locator('#choices').screenshot({ path: path.join(SHOT, `age${age}_${LOAD}.png`) });
  }
  {   // QA1(2026-12-25): 입단 거절 뒤 쉬는 기간
    const rest = await A.page.evaluate(SHOW, [16, 15]);
    if (SHOT) await A.page.locator('#choices').screenshot({ path: path.join(SHOT, `rest16_${LOAD}.png`) });
    check('JB1B-6 [합성 · 켠 사본] 15세 거절 → 16세: 일자리 7개 + 지금처럼, 입단 재도전만 없음', rest.length === 8 && !rest.includes('다시 파밀리아의 문을 두드린다'), rest);
    await A.page.locator('#choices button', { hasText: '대장간에서 기술을 배운다' }).click();
    check('JB1B-7 [합성 · 켠 사본] 쉬는 기간에 일자리를 누르면 직업이 바뀌고 다음 해로 이어짐', await A.page.evaluate(() => S.job === 'blacksmith' && [...document.querySelectorAll('#choices button')].some(b => b.textContent === '다음 해로')));
    const back = await A.page.evaluate(SHOW, [17, 15]);
    check('JB1B-8 [합성 · 켠 사본] 쉬는 기간이 끝나면 입단 재도전이 다시 보임', back.length === 9 && back.includes('다시 파밀리아의 문을 두드린다'), back);
  }
  await A.page.evaluate(SHOW, [20, null]); await A.page.locator('#choices button', { hasText: '상점에서 장사를 배운다' }).click();
  check('JB1B-3 [합성 · 켠 사본] 버튼을 누르면 직업이 상인으로 바뀌고 다음 해로 이어짐', await A.page.evaluate(() => S.job === 'merchant' && [...document.querySelectorAll('#choices button')].some(b => b.textContent === '다음 해로')));
  const pos = [];
  for (const seed of POS) { await load(A.page, onDir); await start(A.page, seed); pos.push({ seed, ...(await A.page.evaluate(PLAY, KNOCK)) }); }
  check('JB1B-4 [실제 생애 · 양성] 고정 시드에서 다시 고르기가 나오고 직업을 얻음 · 생애 끝까지 · 어긋남 0', pos.length > 1 && pos.every(p => p.cause && p.hits.length && p.hits.every(h => h.before === 'child') && p.hits.some(h => h.after !== 'child') && !p.bad.length), pos);
  check('JB1B-5 페이지 오류 · 콘솔 오류 0', A.errors.length + B.errors.length === 0, A.errors.concat(B.errors).slice(0, 5));
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (jb1_browser_${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
