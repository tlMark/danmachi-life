// #18 특별 진로 — 실제 Chromium 시험(Mock DOM 아님).
// 2026-12-14 활성화(루카 카드 "켜고 기준선 갱신", 645796b) 뒤: 디스크 관문 SC_GATES 는 두 개 모두 켜져 있다. SCB-0 은 디스크 파일을 그대로 열어 켜진 상태(사건 6 · 역할 확장)를 직접 확인한다.
//   SCB-1~6 은 임시 사본(onCopy)을 연다 — 사본은 관문 줄이 정확히 1회 있는지 확인한 뒤 '켬'으로 고정하므로 디스크와 같은 켜진 상태다(활성화 전에는 끈 디스크를 켜는 용도였다). 디스크 파일은 바꾸지 않는다.
// 표기: [디스크] 저장소 파일 그대로 · [켠 사본] 임시 폴더 · [실제 화면 조작] 환생하기 · 첫 선택지 클릭으로 실제 생애 진행(시드 #life-seed 고정, 합성 상태 주입 없음).
// 시드 11 · 17(간부 · 단장) · 25 · 45(직업 갈래)는 켠 사본에서 첫 선택지만 누를 때 해당 진로가 나오는 시드를 미리 찾아 둔 것(Chromium 158, 2026-12-13).
// 확인: 디스크 켬 · 제안 · 역할 · 갈래 사건이 실제 화면 기록에 나옴 · 조사(으로서/로서) · 비모험자에게 던전 사건 없음 · 끝 화면 요약 줄 · 페이지 오류 0.
// 새로고침 · 여러 생애 연속 · 역할 확장 중복 · W3/B4 공존은 tests/sc18_act_browser_test.js 가 본다(ChatGPT SC18-ACT 1차 2026-12-15).
// 사용: node tests/sc18_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
function onCopy() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sc18-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-23 소재 연결(junction: Windows 관리자 권한 없이도 됨, Linux 는 무시): 사본에도 av.js · 소재(링크)를 둬 없는 파일 오류(콘솔)가 나지 않게(의도적 시험 변경)
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  const p = path.join(dir, 'script.js'); let s = fs.readFileSync(p, 'utf8');
  for (const [re, to] of [[/const SC_GATES = \{[^}]*\};/g, 'const SC_GATES = { officer: true, branch: true };']]) {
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
async function open(browser, dir) {
  const page = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(dir), { waitUntil: 'load' }); else await page.goto(pathToFileURL(path.join(dir, 'index.html')).href);
  return { page, errors };
}
(async () => {
  const dir = onCopy();
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} os=${os.type()} ${os.release()} load=${LOAD} copy=${dir}`);
  {   // [디스크] 저장소 파일 그대로(2026-12-14 활성화 뒤 켬): 사건 6 · 출처 표 6 · 역할 확장 확인
    const { page, errors } = await open(browser, root);
    const r = await page.evaluate(() => ({ g: Object.values(SC_GATES).some(Boolean), ev: EVENTS.filter(e => /^b4_sc_/.test(e.id)).length, tbl: Object.keys(TEXT_SOURCE_GRADES.events).filter(k => /^b4_sc_/.test(k)).length, wr: JSON.stringify(EVENTS.find(e => e.id === 'wargame').cond.familiaRole) }));
    // 2026-12-14 #18 활성화(루카 카드 "켜고 기준선 갱신") 의도적 시험 변경: 디스크 = 켬 → 사건 6 · 전쟁유희 역할 member · officer · captain. 이전 기대: 꺼짐 · 사건 0 · ["member"]
    check(`SCB-0 [디스크 · ${LOAD}] 관문 켬 · 새 사건 6 · 출처 표 6(게임 고유) · 전쟁유희 역할 ["member","officer","captain"]`, r.g && r.ev === 6 && r.tbl === 6 && r.wr === '["member","officer","captain"]' && errors.length === 0, { r, errors });
    await page.context().close();
  }
  // 2026-12-21 PT3 활성화(루카 카드 '넷 다 켜고 기준선 갱신') 의도적 시험 변경: 시드 11 · 17 은 PT3 켠 뒤 간부 제안이 없는 생애가 됨(CI 50778929974 SCB-4) → 시드 1~60 실제 화면 조사(logs/pt3_feedback/act/local/sc18_seed_scan.log)에서 간부 · 단장 제안이 나오는 23 · 21 로 바꿈. 이전: '11,17,25,45'
  const SEEDS = (process.env.SC18_SEEDS || '23,21,25,45').split(',');
  const shown = {}; let roleText = 0, branchText = 0, summ = 0, josaBad = [];
  for (const seed of SEEDS) {
    const { page, errors } = await open(browser, dir);
    if (seed === SEEDS[0]) check(`SCB-1 [켠 사본 · ${LOAD}] 관문 2개 켬 · 새 사건 6개 · 출처 표 6개`, await page.evaluate(() => Object.values(SC_GATES).every(Boolean) && EVENTS.filter(e => /^b4_sc_/.test(e.id)).length === 6 && Object.keys(TEXT_SOURCE_GRADES.events).filter(k => /^b4_sc_/.test(k)).length === 6));
    await page.evaluate(() => { document.getElementById('auto').checked = false; });
    await page.fill('#life-seed', String(seed));
    await page.click('#btn-start');   // [실제 화면 조작] 환생하기
    await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
    await page.evaluate(() => { globalThis.__ev = []; const s0 = showEvent; showEvent = function (e) { __ev.push({ id: e && e.id, adv: S.job === 'adventurer' }); return s0.apply(this, arguments); }; });
    let clicks = 0;
    while (clicks < 900) {
      if (await page.evaluate(() => !!S.cause)) break;
      const btn = page.locator('#choices button').first();
      if (!(await btn.count())) break;
      if (/다시 환생|환생하기/.test((await btn.textContent()) || '')) break;
      await page.evaluate(() => { document.querySelectorAll('#choices button').forEach(b => b.dataset.old = '1'); });
      await btn.click(); clicks++;
      await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return bs.length === 0 || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 }).catch(() => {});
    }
    const r = await page.evaluate(() => ({ ev: __ev.filter(x => /^b4_sc_/.test(x.id)), dun: __ev.filter(x => (EVENT_AREA[x.id] || []).includes('dungeon') && !x.adv).map(x => x.id),
      log: [...document.querySelectorAll('#log .entry')].map(e => e.textContent), dead: !!S.cause, page: document.body.innerText,
      roles: (S.familiaHistory || []).map(m => m.role), br: S.scCareer ? S.scCareer.history.filter(h => h.kind === 'branch').map(h => h.id) : [] }));
    r.ev.forEach(x => { shown[x.id] = (shown[x.id] || 0) + 1; });
    if (r.log.some(t => /주신이 (간부|.+의 단장)를 맡아 달라고 했다|(간부|단장)(로|으로)서 (신참|파밀리아 원정)/.test(t))) roleText++;
    if (r.log.some(t => /'(바벨 매장 출품 장인|치료원 원장|모험자 어드바이저|상회 주인|주점 주인)'의 길|(장인|원장|어드바이저|주인)(으로|로)서 /.test(t))) branchText++;
    for (const t of r.log) if (/(장인|원장|주인|단장)로서|(간부|어드바이저)으로서/.test(t)) josaBad.push(t.slice(0, 60));
    if (r.dead && /파밀리아 역할: |특별 진로: /.test(r.page)) summ++;
    console.log(`INFO seed=${seed} 사건 ${JSON.stringify(r.ev.map(x => x.id))} roles=${JSON.stringify(r.roles)} br=${JSON.stringify(r.br)} dead=${r.dead} clicks=${clicks}`);
    check(`SCB-2 [실제 화면 조작 · ${LOAD}] 시드 ${seed} 비모험자에게 던전 사건 0`, r.dun.length === 0, r.dun);
    check(`SCB-3 [실제 화면 조작 · ${LOAD}] 시드 ${seed} 진행 중 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors.slice(0, 3));
    await page.context().close();
  }
  console.log(`INFO 표시 ${JSON.stringify(shown)} · 역할 본문 생애 ${roleText} · 갈래 본문 생애 ${branchText} · 요약 줄 생애 ${summ}`);
  check(`SCB-4 [실제 화면 조작 · ${LOAD}] 간부 · 단장 제안 · 역할 사건이 실제 화면 기록에 나옴`, roleText >= 1 && (shown.b4_sc_officer_offer || 0) >= 1, { roleText, shown });
  check(`SCB-5 [실제 화면 조작 · ${LOAD}] 직업 갈래 제안 · 갈래 사건이 실제 화면 기록에 나옴`, branchText >= 1 && (shown.b4_sc_branch_offer || 0) >= 1, { branchText, shown });
  check(`SCB-6 [실제 화면 조작 · ${LOAD}] 끝 화면에 '파밀리아 역할' 또는 '특별 진로' 요약 줄 · 조사 어긋남 0`, summ >= 2 && josaBad.length === 0, { summ, josaBad });
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (sc18_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
