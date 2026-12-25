// #15 무거운 장면 빼기 — 실제 Chromium 시험(Mock DOM 아님). 디스크 관문 HS15_GATES.skip 은 꺼짐으로 제출.
// 표기: [디스크] 저장소 파일 그대로(꺼짐) · [켠 사본] 임시 폴더에서 관문 줄만 '켬'으로 바꾼 사본 · [실제 화면 조작] 시작 화면 확인란 · 시드 칸 · 환생하기 · 첫 선택지 클릭(합성 주입 없음).
// 순서: ① 디스크로 시드 1부터 생애를 끝까지 진행해 목록 사건(징집 · 출정 · 의식 · 신체 접촉 · 방임 · 절망)을 겪은 시드를 HS15B_LIVES 개 찾는다.
//       ② 같은 시드를 켠 사본에서 확인란을 켜고 진행 → 목록 사건 0 · 결과 화면 안내 · 시드 안내. ③ 켠 사본에서 확인란을 끈 채 진행 → 디스크와 결과 같음.
// 사용: node tests/hs15_browser_test.js — BROWSER_LOAD=file(기본) | inline. HS15B_LIVES(기본 2) · HS15B_MAXSEED(기본 60). 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const WANT = Number(process.env.HS15B_LIVES || 2), MAXSEED = Number(process.env.HS15B_MAXSEED || 60);
const IDS = ['conscript', 'ares_mobilization', 'ritual', 'elf_touch', 'neglect', 'curse_awaken'];
function copyWith(gateOn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hs15b-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-23 소재 연결(junction: Windows 관리자 권한 없이도 됨, Linux 는 무시): 사본에도 av.js · 소재(링크)를 둬 없는 파일 오류(콘솔)가 나지 않게(의도적 시험 변경)
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  const p = path.join(dir, 'script.js'); let s = fs.readFileSync(p, 'utf8');
  const m = s.match(/const HS15_GATES = \{[^}]*\};/g) || [];   // 디스크 켜짐 뒤에도 같은 치환(켠 사본 = 디스크) if (m.length !== 1) throw new Error('HS15 관문 줄 일치 1회 아님');
  s = s.replace(m[0], `const HS15_GATES = { skip: ${gateOn} };`); fs.writeFileSync(p, s);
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
async function start(page, seed, skip) {
  await page.evaluate(() => { document.getElementById('auto').checked = false; const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); });
  if (skip !== undefined) { const box = page.locator('#heavy-skip'); if ((await box.isChecked()) !== skip) await box.click(); }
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
const result = page => page.evaluate(ids => ({ hit: ids.filter(id => (S.eventCounts[id] || 0) > 0 || S.done.includes(id)), k: JSON.stringify([S.age, S.level, S.job, S.familia ? S.familia.id : null, S.cause, S.power, S.valis, S.bond, S.done]),
  dead: !!S.cause, heavy: (document.getElementById('b1b-heavy') || {}).innerText || '', seedBox: (document.getElementById('b1b-seed') || {}).innerText || '', seen: typeof hs15SkippedThisLife === 'function' ? hs15SkippedThisLife() : null }), IDS);
(async () => {
  const on = copyWith(true);
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} os=${os.type()} ${os.release()} load=${LOAD} on=${on}`);
  {   // [디스크] 관문 꺼짐: 확인란 없음
    const { page, errors } = await open(browser, root);
    const d = await page.evaluate(() => ({ gate: HS15_GATES.skip, box: !!document.getElementById('heavy-skip'), soft: !!document.getElementById('heavy-soft') }));
    check(`HSB-0 [디스크 · ${LOAD}] HS15_GATES.skip = true(2026-12-16 활성화) · '무거운 장면 빼기' 확인란 있음 · 기존 '요약해 보기' 있음 · 오류 0`, d.gate === true && d.box && d.soft && errors.length === 0, { d, errors });
    await page.context().close();
  }
  {   // [켠 사본] 확인란 · 저장 · 도움말
    const { page, errors } = await open(browser, on);
    const a = await page.evaluate(() => { const b = document.getElementById('heavy-skip'), row = b && b.closest('.opt-row'), h = row && row.querySelector('.help');
      return { box: !!b, checked: b && b.checked, label: row ? row.innerText : '', after: row && row.previousElementSibling && !!row.previousElementSibling.querySelector('#heavy-soft'), tip: h ? h.getAttribute('data-tip') : '' }; });
    check(`HSB-1 [켠 사본 · ${LOAD}] 시작 화면에 '무거운 장면 빼기' 확인란(기본 꺼짐) · '요약해 보기' 바로 다음 줄 · 도움말에 결과가 달라진다는 안내`, a.box && a.checked === false && /무거운 장면 빼기/.test(a.label) && a.after && /결과가 달라집니다/.test(a.tip), a);
    await page.locator('#heavy-skip').click();
    const st = await page.evaluate(() => { try { return localStorage.getItem('danmachi.heavySkip'); } catch (_) { return 'denied'; } }), mem = await page.evaluate(() => hs15Stored());
    let kept = null;
    if (LOAD === 'file') { await page.reload(); kept = await page.evaluate(() => document.getElementById('heavy-skip').checked); }
    // inline(setContent, about:blank 출처)은 브라우저가 localStorage 접근을 막는다 → 게임은 메모리 값으로 동작(저장 실패해도 동작). 다시 열기 확인은 file 에서만
    check(`HSB-2 [켠 사본 · 실제 화면 조작 · ${LOAD}] 확인란을 켜면 고름 값 true · ${LOAD === 'file' ? "저장('1') · 다시 열어도 켜짐" : '저장소 접근 거부여도 메모리 값으로 동작'}`, mem === true && (LOAD === 'file' ? st === '1' && kept === true : st === 'denied' || st === '1'), { st, mem, kept });
    console.log(`INFO HSB-2 ${LOAD} 저장소=${st} 메모리=${mem} 다시 연 뒤 확인란=${kept}`);
    check(`HSB-3 [켠 사본 · ${LOAD}] 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors.slice(0, 3));
    await page.context().close();
  }
  const found = [];
  for (let seed = 1; seed <= MAXSEED && found.length < WANT; seed++) {   // ① 디스크로 목록 사건을 겪는 시드 찾기
    const { page } = await open(browser, root);
    await start(page, seed); await playToEnd(page);
    const r = await result(page); await page.context().close();
    if (r.hit.length) { found.push({ seed, disk: r }); console.log(`INFO 디스크 시드 ${seed}: 목록 사건 ${r.hit.join(',')}`); }
  }
  check(`HSB-4 [디스크 · 실제 화면 조작 · ${LOAD}] 시드 1 ~ ${MAXSEED} 안에서 목록 사건을 겪는 생애 ${WANT}개를 찾음(${JSON.stringify(found.map(f => f.seed))})`, found.length >= WANT);
  for (const { seed, disk } of found) {
    const Y = await open(browser, on); await start(Y.page, seed, true); await playToEnd(Y.page); const y = await result(Y.page);
    console.log(`INFO 켬 · 고름 시드 ${seed}: 목록 사건 ${JSON.stringify(y.hit)} · 뺀 사건 ${JSON.stringify(y.seen)} · 안내 ${JSON.stringify(y.heavy.slice(0, 120))}`);
    check(`HSB-5 [켠 사본 · 고름 · 실제 화면 조작 · ${LOAD}] 시드 ${seed}: 목록 사건 0 · 생애 끝까지 진행`, y.hit.length === 0 && y.dead, y.hit);
    check(`HSB-6 [켠 사본 · 고름 · ${LOAD}] 시드 ${seed}: 결과 화면 안내('무거운 장면 빼기' · 분류 이름) · 시드 안내 · 뺀 사건 기록 ⊆ 목록`, /무거운 장면 빼기/.test(y.heavy) && /무거운 장면 빼기/.test(y.seedBox) && Array.isArray(y.seen) && y.seen.length >= 1 && y.seen.every(id => IDS.includes(id)), { heavy: y.heavy, seedBox: y.seedBox, seen: y.seen });
    check(`HSB-7 [켠 사본 · 고름 · ${LOAD}] 시드 ${seed}: 페이지 오류 · 콘솔 오류 0`, Y.errors.length === 0, Y.errors.slice(0, 3));
    await Y.page.context().close();
    const N = await open(browser, on); await start(N.page, seed, false); await playToEnd(N.page); const n = await result(N.page);
    check(`HSB-8 [켠 사본 · 안 고름 vs 디스크 · 실제 화면 조작 · ${LOAD}] 시드 ${seed}: 결과(나이 · 레벨 · 직업 · 소속 · 사인 · 전투력 · 발리스 · 인연 · 겪은 사건) 같음 · 안내 없음`, n.k === disk.k && !/무거운 장면 빼기/.test(n.heavy + n.seedBox) && N.errors.length === 0, { n: n.k, d: disk.k });
    await N.page.context().close();
  }
  await browser.close();
  fs.rmSync(on, { recursive: true, force: true });
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (hs15_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
