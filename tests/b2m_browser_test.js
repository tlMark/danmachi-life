// B2M 늦게 발현하는 재능(A2) — 실제 Chromium 시험(Mock DOM 아님). 디스크 관문은 꺼짐이므로 B2M_GATES 를 켜고 대상 비율을 100% 로 둔 임시 사본을 연다(디스크 파일은 바꾸지 않음).
// 표기: [실제 화면 조작] 환생하기 · 첫 선택지 클릭으로 실제 생애 진행(시드 #life-seed 고정, 합성 상태 주입 없음). [켠 사본 · 대상 100%] 임시 폴더 — 실제 비율(3%) 측정이 아니다.
// 확인: 무재능 생애에서 팔나 뒤 발현 줄 1번 · S.talent 그대로 · 생애 요약 '재능' 줄 덧붙임 · 페이지 오류 0.
// 사용: node tests/b2m_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
function onCopy() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b2m-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-23 소재 연결(junction: Windows 관리자 권한 없이도 됨, Linux 는 무시): 사본에도 av.js · 소재(링크)를 둬 없는 파일 오류(콘솔)가 나지 않게(의도적 시험 변경)
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  const p = path.join(dir, 'script.js'); let s = fs.readFileSync(p, 'utf8');
  const m = s.match(/const B2M_GATES = \{[^}]*\};/g) || []; if (m.length !== 1) throw new Error('관문 줄 일치 1회 아님');
  s = s.replace(m[0], 'const B2M_GATES = { awaken: true };');
  if (s.split('pct: 3, yearsMin').length !== 2) throw new Error('비율 줄 일치 1회 아님');
  fs.writeFileSync(p, s.replace('pct: 3, yearsMin', 'pct: 100, yearsMin'));
  return dir;
}
function inlineHtml(dir) {
  let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(dir, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(dir, src), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };
(async () => {
  const dir = onCopy();
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} os=${os.type()} ${os.release()} load=${LOAD} copy=${dir}`);
  let tried = 0, noneLives = 0, awakened = 0;
  for (let seed = 1; seed <= 60 && awakened < 2; seed++) {
    const page = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(dir), { waitUntil: 'load' }); else await page.goto(pathToFileURL(path.join(dir, 'index.html')).href);
    if (seed === 1) check(`B2MB-0 [켠 사본 · ${LOAD}] 관문 켬 · 대상 100%`, await page.evaluate(() => B2M_GATES.awaken === true && B2M_DATA.pct === 100));
    await page.evaluate(() => { document.getElementById('auto').checked = false; });
    await page.fill('#life-seed', String(seed));
    await page.click('#btn-start');   // [실제 화면 조작] 환생하기
    await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
    tried++;
    if (await page.evaluate(() => S.talent.id) !== 'none') { await page.context().close(); continue; }
    noneLives++;
    let clicks = 0;
    while (clicks < 600) {
      const st = await page.evaluate(() => ({ aw: !!S.talentAwaken, dead: !!S.cause }));
      if (st.dead) break;
      const btn = page.locator('#choices button').first();
      if (!(await btn.count())) break;
      if (/다시 환생|환생하기/.test((await btn.textContent()) || '')) break;
      await page.evaluate(() => { document.querySelectorAll('#choices button').forEach(b => b.dataset.old = '1'); });
      await btn.click(); clicks++;
      await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return bs.length === 0 || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 }).catch(() => {});
    }
    const r = await page.evaluate(() => ({ A: S.talentAwaken || null, tid: S.talent.id, fa: ((S.levelHistory || []).find(x => x.kind === 'falna') || {}).age, lines: [...document.querySelectorAll('#log .entry')].filter(e => e.textContent.includes('늦게 발현한 재능')).length, page: document.body.innerText, dead: !!S.cause }));
    console.log(`INFO seed=${seed} awaken=${JSON.stringify(r.A)} falnaAge=${r.fa} lines=${r.lines} dead=${r.dead} clicks=${clicks}`);
    if (r.A) {
      awakened++;
      check(`B2MB-1 [실제 화면 조작 · ${LOAD}] 시드 ${seed} 발현: 팔나 뒤 1~5년 · 줄 1개 · S.talent 무재능 그대로`, r.A.id === 'basic_magic' && r.A.age - r.fa >= 1 && r.lines === 1 && r.tid === 'none', r);
      if (r.dead) check(`B2MB-2 [실제 화면 조작 · ${LOAD}] 시드 ${seed} 생애 요약 재능 줄에 늦게 발현 덧붙임`, r.page.includes(`→ 일반 마법(${r.A.age}세에 늦게 발현)`), r.page.slice(0, 400));
    } else check(`B2MB-3 [실제 화면 조작 · ${LOAD}] 시드 ${seed} 발현 없는 무재능 생애: 줄 0`, r.lines === 0, r.lines);
    check(`B2MB-4 [실제 화면 조작 · ${LOAD}] 시드 ${seed} 진행 중 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors.slice(0, 3));
    await page.context().close();
  }
  console.log(`INFO 시도 ${tried} · 무재능 ${noneLives} · 발현 ${awakened}`);
  check(`B2MB-5 [실제 화면 조작 · ${LOAD}] 표본에서 발현이 2번 실제로 일어남`, awakened >= 2, awakened);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (b2m_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
