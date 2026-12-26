// B2H 재능 공개 시점 · 부모의 과거 — 실제 Chromium 시험(Mock DOM 아님). 디스크 관문은 꺼짐이므로 B2H_GATES 2개를 켠 임시 사본을 연다(디스크 파일은 바꾸지 않음).
// 표기: [실제 화면 조작] 환생하기 · 첫 선택지 클릭으로 실제 생애 진행(시드 #life-seed 고정, 합성 상태 주입 없음). [켠 사본] 임시 폴더.
// 확인: 출생 화면 재능 줄(공개 또는 '아직 드러나지 않았다') · 숨긴 재능은 징후 나이에 공개 · parentPast 사건 표시 때 본문(부모 · 옛 직업, 던전 단어 없음) · 페이지 오류 0.
// 사용: node tests/b2h_browser_test.js — BROWSER_LOAD=file(기본) | inline. 시드 B2H_SEEDS(기본 4,11,27,58,73,90). 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
function onCopy() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b2h-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-23 소재 연결(junction: Windows 관리자 권한 없이도 됨, Linux 는 무시): 사본에도 av.js · 소재(링크)를 둬 없는 파일 오류(콘솔)가 나지 않게(의도적 시험 변경)
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  const p = path.join(dir, 'script.js'), s = fs.readFileSync(p, 'utf8'), m = s.match(/const B2H_GATES = \{[^}]*\};/g) || [], to = 'const B2H_GATES = { reveal: true, parentPast: true };';   // 2026-12-10 B2H 활성화(루카 승인 2026-12-10 "승인합니다") 의도적 시험 변경: 디스크가 이미 켬이면 그대로(현재 줄을 읽어 맞춤)
  if (m.length !== 1) throw new Error('관문 줄 일치 1회 아님');
  if (m[0] !== to) fs.writeFileSync(p, s.replace(m[0], to));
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
  const SEEDS = (process.env.B2H_SEEDS || '4,11,27,58,73,90').split(',');
  let ppShown = 0, revealedLater = 0, birthOpen = 0;
  for (const seed of SEEDS) {
    const page = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(dir), { waitUntil: 'load' }); else await page.goto(pathToFileURL(path.join(dir, 'index.html')).href);
    if (seed === SEEDS[0]) check(`B2HB-0 [켠 사본 · ${LOAD}] 관문 2개 켬 · 사건 b2_parent_past 1개 · 지역 surface`, await page.evaluate(() => JSON.stringify(B2H_GATES) === JSON.stringify({ reveal: true, parentPast: true }) && EVENTS.filter(e => e.id === 'b2_parent_past').length === 1 && JSON.stringify(EVENT_AREA.b2_parent_past) === '["surface"]'));
    await page.fill('#life-seed', seed);
    await page.click('#btn-start');   // [실제 화면 조작] 환생하기
    await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
    const b = await page.evaluate(() => ({ log: document.getElementById('log').textContent, atBirth: b2hRevealAtBirth(), label: S.talent.label, id: S.talent.id }));
    const okBirth = b.atBirth ? b.log.includes(`타고난 재능: ${b.label} —`) : b.log.includes('타고난 재능: 아직 드러나지 않았다');
    if (b.atBirth) birthOpen++;
    check(`B2HB-1 [실제 화면 조작 · ${LOAD}] 시드 ${seed} 출생 화면 재능 줄(${b.atBirth ? '공개' : '숨김'})`, okBirth, b);
    let clicks = 0, ppText = null;
    while (clicks < 400) {
      const st = await page.evaluate(() => ({ age: S.age, ev: S.currentEventId, dead: !!S.cause }));
      if (st.ev === 'b2_parent_past' && ppText == null) ppText = await page.evaluate(() => { const es = [...document.querySelectorAll('#log .entry.event')]; return es.length ? es[es.length - 1].textContent : ''; });
      if (st.age >= 17 || st.dead) break;
      const btn = page.locator('#choices button').first();
      if (!(await btn.count())) break;
      if (/다시 환생|환생하기/.test((await btn.textContent()) || '')) break;
      await page.evaluate(() => { document.querySelectorAll('#choices button').forEach(b => b.dataset.old = '1'); });
      await btn.click(); clicks++;
      await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return bs.length === 0 || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 }).catch(() => {});
    }
    const after = await page.evaluate(() => ({ age: S.age, signAt: S.talentSignAt, rev: S.logHistory.filter(x => x.text.includes('타고난 재능이 처음 드러났다') || x.text === '(타고난 재능: 무재능)').map(x => x.age), pp: S.household && S.household.parentPast }));
    if (!b.atBirth && after.signAt != null) { revealedLater++; check(`B2HB-2 [실제 화면 조작 · ${LOAD}] 시드 ${seed} 숨긴 재능: 징후 나이(${after.signAt})에 공개 1번`, after.rev.length === 1 && after.rev[0] === after.signAt, after); }
    if (ppText != null) { ppShown++; check(`B2HB-3 [실제 화면 조작 · ${LOAD}] 시드 ${seed} 부모의 과거 본문: 부모 · 옛 직업 · 던전 단어 없음`, /(어머니|아버지)(가|는)/.test(ppText) && ppText.includes('였다고 한다') && !ppText.includes('던전'), ppText); }
    console.log(`INFO seed=${seed} talent=${b.id} atBirth=${b.atBirth} signAt=${after.signAt} rev=${JSON.stringify(after.rev)} pp=${JSON.stringify(after.pp)} ppShown=${ppText != null} endAge=${after.age} clicks=${clicks}`);
    check(`B2HB-4 [실제 화면 조작 · ${LOAD}] 시드 ${seed} 진행 중 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors.slice(0, 3));
    await page.context().close();
  }
  console.log(`INFO 출생공개 ${birthOpen}/${SEEDS.length} 징후공개 ${revealedLater} 부모의과거표시 ${ppShown}`);
  check(`B2HB-5 [실제 화면 조작 · ${LOAD}] 표본에서 숨김→징후 공개가 1번 이상 실제로 일어남`, revealedLater >= 1, revealedLater);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (b2h_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
