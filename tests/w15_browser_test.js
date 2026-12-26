// W15 던전 사망 양상 · 생명표 1단계 — 실제 Chromium 시험(Mock DOM 아님). 디스크 관문 W15_GATES 는 모두 꺼짐으로 제출.
// 표기: [디스크] 저장소 파일 그대로(꺼짐) · [켠 사본] 임시 폴더에서 관문 줄만 '켬'으로 바꾼 사본 · [실제 화면 조작] 시드 칸 · 환생하기 · 첫 선택지 클릭(합성 주입 없음).
// 순서: ① 디스크에서 관문 꺼짐 · 결과 화면에 사망 칸 없음 확인. ② 켠 사본에서 시드 1부터 진행해 사건 사망 생애 1개 이상 · 천수 생애 1개 이상을 찾아
//       사망 기록 칸 · 서술 · 무리 내 위치 · 생명표(접이식) · 출처 · '사망 · 생명표' 탭을 확인. ③ 같은 시드를 디스크에서 진행 → 결과 같음(결과 불변).
// 사용: node tests/w15_browser_test.js — BROWSER_LOAD=file(기본) | inline. W15B_MAXSEED(기본 40). 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const MAXSEED = Number(process.env.W15B_MAXSEED || 40);
function copyWith(on) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'w15b-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-23 소재 연결(junction: Windows 관리자 권한 없이도 됨, Linux 는 무시): 사본에도 av.js · 소재(링크)를 둬 없는 파일 오류(콘솔)가 나지 않게(의도적 시험 변경)
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  const p = path.join(dir, 'script.js'); let s = fs.readFileSync(p, 'utf8');
  const m = s.match(/const W15_GATES = \{[^}]*\};/g) || []; if (m.length !== 1) throw new Error('W15 관문 줄 일치 1회 아님');
  s = s.replace(m[0], `const W15_GATES = { record: ${on}, narrative: ${on}, table: ${on}, hazard: false };`); fs.writeFileSync(p, s);   // 1단계 시험: hazard(2단계)는 끈 채로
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
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 860 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(dir), { waitUntil: 'load' }); else await page.goto(pathToFileURL(path.join(dir, 'index.html')).href);
  return { page, errors };
}
async function start(page, seed) {
  await page.evaluate(() => { document.getElementById('auto').checked = false; const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); const n = document.getElementById('player-name'); if (n) n.value = ''; });
  await page.fill('#life-seed', String(seed));
  await page.click('#btn-start');
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
}
async function playToEnd(page) {   // [실제 화면 조작] 첫 선택지만 누름
  let clicks = 0;
  while (clicks < 1500) {
    if (await page.evaluate(() => !!S.cause)) break;
    const btn = page.locator('#choices button').first();
    if (!(await btn.count())) break;
    if (/다시 환생|환생하기/.test((await btn.textContent()) || '')) break;
    await page.evaluate(() => { document.querySelectorAll('#choices button').forEach(b => b.dataset.old = '1'); });
    await btn.click(); clicks++;
    await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return bs.length === 0 || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 }).catch(() => {});
  }
  return clicks;
}
const result = page => page.evaluate(() => {
  const box = document.getElementById('w15-death');
  return { k: JSON.stringify([S.age, S.level, S.job, S.familia ? S.familia.id : null, S.cause, S.power, S.valis, S.bond, S.done]), dead: !!S.cause,
    rec: typeof w15LastRecord === 'function' ? w15LastRecord() : undefined, box: !!box, text: box ? box.innerText : '', all: box ? box.textContent : '',
    narr: ((box && box.querySelector('.w15-narr')) || {}).innerText || '', pos: ((box && box.querySelector('.w15-pos')) || {}).innerText || '',
    rows: box ? box.querySelectorAll('.w15-table tr').length : 0, details: !!(box && box.querySelector('details.w15-table')),
    tab: [...document.querySelectorAll('#u4-tabs .u4-tab')].map(b => b.textContent), visible: !!(box && box.offsetParent !== null),
    beforeMap: !!(box && box.nextElementSibling && box.nextElementSibling.id === 'life-map') };
});
(async () => {
  const on = copyWith(true), off = copyWith(false);
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} os=${os.type()} ${os.release()} load=${LOAD} on=${on}`);
  {   // [끈 사본] 관문 꺼짐(2026-12-18 활성화 뒤: 디스크는 모두 켬 → 꺼진 동작은 끈 사본으로 본다, 의도적 시험 변경)
    const { page, errors } = await open(browser, off);
    const g = await page.evaluate(() => JSON.stringify(W15_GATES));
    await start(page, 1); await playToEnd(page); await page.waitForTimeout(300);
    const r = await result(page);
    check(`W15B-0 [끈 사본 · ${LOAD}] W15_GATES 모두 꺼짐 · 생애 끝 · 사망 칸 없음 · '사망' 탭 없음 · 오류 0`, g === '{"record":false,"narrative":false,"table":false,"hazard":false}' && r.dead && !r.box && !r.tab.some(t => /사망/.test(t)) && errors.length === 0, { g, r: { box: r.box, tab: r.tab }, errors });
    await page.context().close();
  }
  {   // [디스크] 2026-12-18 활성화: 관문 모두 켬
    const { page, errors } = await open(browser, root);
    const g = await page.evaluate(() => JSON.stringify(W15_GATES));
    await start(page, 1); await playToEnd(page); await page.waitForTimeout(300);
    const r = await result(page);
    check(`W15B-0d [디스크 · ${LOAD}] W15_GATES 모두 켬 · 생애 끝 · 사망 기록 칸 · '사망 · 생명표' 탭 · 오류 0`, g === '{"record":true,"narrative":true,"table":true,"hazard":true}' && r.dead && r.box && r.tab.includes('사망 · 생명표') && errors.length === 0, { g, r: { box: r.box, tab: r.tab }, errors });
    await page.context().close();
  }
  const found = { event: null, natural: null };
  for (let seed = 1; seed <= MAXSEED && !(found.event && found.natural); seed++) {   // ② 켠 사본
    const Y = await open(browser, on); await start(Y.page, seed); await playToEnd(Y.page); await Y.page.waitForTimeout(300);
    const y = await result(Y.page); y.errors = Y.errors.slice(); await Y.page.context().close();
    const kind = y.rec && y.rec.kind === 'natural' ? 'natural' : y.rec && y.rec.kind === 'event' ? 'event' : null;
    if (kind && !found[kind]) { found[kind] = { seed, y }; console.log(`INFO 켬 시드 ${seed}: ${kind} · ${JSON.stringify(y.rec)} · 서술 "${y.narr}" · 위치 "${y.pos}"`); }
  }
  check(`W15B-1 [켠 사본 · 실제 화면 조작 · ${LOAD}] 시드 1 ~ ${MAXSEED} 안에서 사건 사망 · 천수 생애 모두 찾음`, !!(found.event && found.natural), { event: found.event && found.event.seed, natural: found.natural && found.natural.seed });
  for (const kind of ['event', 'natural']) {
    const f = found[kind]; if (!f) continue;
    const { seed, y } = f;
    check(`W15B-2 [켠 사본 · ${LOAD}] 시드 ${seed}(${kind}): 사망 기록 칸이 보임(인생 지도 앞) · 분류 · 장소 · 나이 · 최고 레벨 줄`, y.box && y.visible && y.beforeMap && /사망 기록/.test(y.text) && /분류/.test(y.text) && /장소/.test(y.text) && /나이/.test(y.text) && /최고 레벨/.test(y.text), { text: y.text.slice(0, 200), visible: y.visible, beforeMap: y.beforeMap });
    check(`W15B-3 [켠 사본 · ${LOAD}] 시드 ${seed}: 서술 한 줄 · '1,000명 중 약 N명' 한 줄 · 생명표 접이식(행 2개 이상) · 출처 '게임 고유 통계'(접힌 칸이라 textContent 로 확인)`, !!y.narr && /1,000명 중 약 \d+명이 \d+세가 되기 전에/.test(y.pos) && y.details && y.rows >= 2 && /게임 고유 통계/.test(y.all) && (kind !== 'natural' || /천수/.test(y.narr)), { narr: y.narr, pos: y.pos, rows: y.rows });
    check(`W15B-4 [켠 사본 · ${LOAD}] 시드 ${seed}: 끝 화면 탭에 '사망 · 생명표' · 오류 0`, y.tab.includes('사망 · 생명표') && y.errors.length === 0, { tab: y.tab, e: y.errors.slice(0, 3) });
    const D = await open(browser, off); await start(D.page, seed); await playToEnd(D.page); const d = await result(D.page);
    check(`W15B-5 [끈 사본 vs 켠 사본 · 실제 화면 조작 · ${LOAD}] 시드 ${seed}: 결과(나이 · 레벨 · 직업 · 소속 · 사인 · 전투력 · 발리스 · 인연 · 겪은 사건) 같음 · 끈 사본에는 사망 칸 없음`, d.k === y.k && !d.box && D.errors.length === 0, { on: y.k.slice(0, 160), off: d.k.slice(0, 160) });
    await D.page.context().close();
  }
  await browser.close();
  fs.rmSync(on, { recursive: true, force: true }); fs.rmSync(off, { recursive: true, force: true });
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (w15_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
