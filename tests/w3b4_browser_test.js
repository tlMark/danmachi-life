// W-3 · B4 · W13 — 실제 Chromium 시험(Mock DOM 아님). 디스크 관문은 꺼짐이므로 W3_GATES · B4_GATES 를 모두 켠 임시 사본을 연다(디스크 파일은 바꾸지 않음).
// 표기: [실제 화면 조작] 환생하기 · 첫 선택지 클릭으로 실제 생애 진행(시드 #life-seed 고정, 합성 상태 주입 없음). [켠 사본] 임시 폴더.
// 확인: 새 사건이 실제 화면에 표시됨 · 비모험자에게 던전 사건 없음 · 동료 · 승진 본문(이름 · 직급) · 생애 요약 줄 · 페이지 오류 0.
// 사용: node tests/w3b4_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
function onCopy() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'w3b4-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-23 소재 연결(junction: Windows 관리자 권한 없이도 됨, Linux 는 무시): 사본에도 av.js · 소재(링크)를 둬 없는 파일 오류(콘솔)가 나지 않게(의도적 시험 변경)
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  const p = path.join(dir, 'script.js'); let s = fs.readFileSync(p, 'utf8');
  for (const [re, to] of [[/const W3_GATES = \{[^}]*\};/g, 'const W3_GATES = { wargame: true, guild: true, denatus: true };'], [/const B4_GATES = \{[^}]*\};/g, 'const B4_GATES = { companion: true, promotion: true, canonEvents: true };']]) {
    const m = s.match(re) || []; if (m.length !== 1) throw new Error('관문 줄 일치 1회 아님'); s = s.replace(m[0], to); }
  fs.writeFileSync(p, s);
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
  const shown = {}; let cmpText = 0, promoText = 0, summ = 0;
  const SEEDS = (process.env.W3B4_SEEDS || '1,2,3,4,5,6').split(',');
  for (const seed of SEEDS) {
    const page = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(dir), { waitUntil: 'load' }); else await page.goto(pathToFileURL(path.join(dir, 'index.html')).href);
    // 2026-12-14 #18 활성화(루카 카드 "켜고 기준선 갱신") 의도적 시험 변경: #18 사건(b4_sc_ 6개)도 b4_ 로 시작하므로 W3/B4 13개 셈에서 뺀다
    if (seed === SEEDS[0]) check(`W3BB-0 [켠 사본 · ${LOAD}] 관문 6개 켬 · 새 사건 13개(2026-12-11 N5 도시 사건 추가)`, await page.evaluate(() => Object.values(W3_GATES).every(Boolean) && Object.values(B4_GATES).every(Boolean) && EVENTS.filter(e => /^(w3_|b4_)/.test(e.id) && !/^b4_sc_/.test(e.id)).length === 13));
    await page.evaluate(() => { document.getElementById('auto').checked = false; });
    await page.fill('#life-seed', String(seed));
    await page.click('#btn-start');   // [실제 화면 조작] 환생하기
    await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
    await page.evaluate(() => { globalThis.__ev = []; const s0 = showEvent; showEvent = function (e) { __ev.push({ id: e && e.id, adv: S.job === 'adventurer' }); return s0.apply(this, arguments); }; });
    let clicks = 0;
    while (clicks < 600) {
      if (await page.evaluate(() => !!S.cause)) break;
      const btn = page.locator('#choices button').first();
      if (!(await btn.count())) break;
      if (/다시 환생|환생하기/.test((await btn.textContent()) || '')) break;
      await page.evaluate(() => { document.querySelectorAll('#choices button').forEach(b => b.dataset.old = '1'); });
      await btn.click(); clicks++;
      await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return bs.length === 0 || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 }).catch(() => {});
    }
    const r = await page.evaluate(() => ({ ev: __ev.filter(x => /^(w3_|b4_)/.test(x.id)), dun: __ev.filter(x => /^(w3_|b4_)/.test(x.id) && (EVENT_AREA[x.id] || []).includes('dungeon') && !x.adv), log: [...document.querySelectorAll('#log .entry')].map(e => e.textContent), page: document.body.innerText, dead: !!S.cause }));
    r.ev.forEach(x => { shown[x.id] = (shown[x.id] || 0) + 1; });
    if (r.log.some(t => /동료 .+ 함께 던전|동기 .+ 한잔했다|함께 입단했던|같은 해에|소식을 들었다/.test(t))) cmpText++;
    if (r.log.some(t => /일을 한 지 \d+년, .+[이가] (이제야 )?'/.test(t))) promoText++;
    if (r.dead && /직급: |동기: /.test(r.page)) summ++;
    console.log(`INFO seed=${seed} 새 사건 ${r.ev.length} dead=${r.dead} clicks=${clicks}`);
    check(`W3BB-1 [실제 화면 조작 · ${LOAD}] 시드 ${seed} 비모험자에게 던전 사건 0`, r.dun.length === 0, r.dun);
    check(`W3BB-2 [실제 화면 조작 · ${LOAD}] 시드 ${seed} 진행 중 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors.slice(0, 3));
    await page.context().close();
  }
  console.log(`INFO 표시 ${JSON.stringify(shown)} · 동료 본문 생애 ${cmpText} · 승진 본문 생애 ${promoText} · 요약 줄 생애 ${summ}`);
  check(`W3BB-3 [실제 화면 조작 · ${LOAD}] 새 사건이 5종 이상 실제로 표시됨`, Object.keys(shown).length >= 5, shown);
  check(`W3BB-4 [실제 화면 조작 · ${LOAD}] 동료 또는 승진 본문 · 생애 요약 줄이 실제로 나옴`, (cmpText + promoText) >= 1 && summ >= 1, { cmpText, promoText, summ });
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (w3b4_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
