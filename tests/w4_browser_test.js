// W-4 마법 · 스킬 개별 목록 — 실제 Chromium 시험(Mock DOM 아님). 디스크 관문 W4_GATES.list 는 꺼짐으로 제출.
// 표기: [디스크] 저장소 파일 그대로(꺼짐) · [켠 사본] 임시 폴더에서 관문 줄만 '켬'으로 바꾼 사본 · [실제 화면 조작] 환생하기 · 첫 선택지 클릭으로 실제 생애 진행(합성 주입 없음).
// 시드: 1부터 차례로 시작해 타고난 재능이 마법 · 스킬 재능(일반 마법 · 무영창 · 저주 · 초희귀 스킬 · 동경일도)인 생애만 끝까지 진행한다(재능은 출생 때 정해짐 — 시작 직후 S.talent 를 읽기만 함).
// 확인: 꺼짐 = 시트에 마법 슬롯 줄 없음 · 알림 줄 없음 / 켬 = 팔나 뒤 스테이터스 시트에 '마법 슬롯 · 스킬' 줄, 기록에 '스테이터스에 새 … 새겨졌다' 줄, 끝 화면 요약 '마법: ' 또는 '스킬: ', 오류 0.
// 사용: node tests/w4_browser_test.js — BROWSER_LOAD=file(기본) | inline. W4B_LIVES(기본 2) = 끝까지 볼 대상 생애 수. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const WANT = Number(process.env.W4B_LIVES || 2), MAXSEED = Number(process.env.W4B_MAXSEED || 80);
const MAGIC = ['basic_magic', 'chantless', 'curse', 'rare_skill', 'liaris'];
function copyWith(gateOn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'w4b-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-23 소재 연결(junction: Windows 관리자 권한 없이도 됨, Linux 는 무시): 사본에도 av.js · 소재(링크)를 둬 없는 파일 오류(콘솔)가 나지 않게(의도적 시험 변경)
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  const p = path.join(dir, 'script.js'); let s = fs.readFileSync(p, 'utf8');
  const m = s.match(/const W4_GATES = \{[^}]*\};/g) || []; if (m.length !== 1) throw new Error('W4 관문 줄 일치 1회 아님');
  s = s.replace(m[0], `const W4_GATES = { list: ${gateOn} };`); fs.writeFileSync(p, s);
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
  await page.evaluate(() => { document.getElementById('auto').checked = false; const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); });
  await page.fill('#life-seed', String(seed));
  await page.click('#btn-start');
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
}
async function playToEnd(page) {   // [실제 화면 조작] 첫 선택지만 누름. 팔나 뒤 처음 그려진 시트 줄을 기억한다
  let clicks = 0, footSeen = null;
  while (clicks < 1200) {
    const st = await page.evaluate(() => ({ dead: !!S.cause, foot: [...document.querySelectorAll('#u2-panel .w4-foot')].map(e => e.textContent) }));
    if (!footSeen && st.foot.length) footSeen = st.foot;
    if (st.dead) break;
    const btn = page.locator('#choices button').first();
    if (!(await btn.count())) break;
    if (/다시 환생|환생하기/.test((await btn.textContent()) || '')) break;
    await page.evaluate(() => { document.querySelectorAll('#choices button').forEach(b => b.dataset.old = '1'); });
    await btn.click(); clicks++;
    await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return bs.length === 0 || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 }).catch(() => {});
  }
  return { clicks, footSeen };
}
(async () => {
  const on = copyWith(true), offCopy = copyWith(false);
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} os=${os.type()} ${os.release()} load=${LOAD} on=${on}`);
  {   // [디스크] 관문 꺼짐
    const { page } = await open(browser, root);
    check(`W4B-0 [디스크 · ${LOAD}] W4_GATES.list = true(2026-12-16 활성화)`, await page.evaluate(() => W4_GATES.list === true));
    await page.context().close();
  }
  const seeds = []; let found = 0;
  for (let seed = 1; seed <= MAXSEED && found < WANT; seed++) {
    const { page, errors } = await open(browser, on);
    await start(page, seed);
    const t = await page.evaluate(() => S.talent && S.talent.id);
    if (!MAGIC.includes(t)) { await page.context().close(); continue; }
    const { clicks, footSeen } = await playToEnd(page);
    const r = await page.evaluate(() => ({ falna: w4HadFalna(S), e: w4Entries(S), known: S.w4Known || [], log: [...document.querySelectorAll('#log .entry')].map(e => e.textContent).filter(x => /스테이터스에 새/.test(x)), page: document.body.innerText, dead: !!S.cause }));
    console.log(`INFO seed=${seed} talent=${t} falna=${r.falna} 마법=${JSON.stringify(r.e.magic.map(x => x.name))} 스킬=${JSON.stringify(r.e.skill.map(x => x.name))} 알림=${r.log.length} 시트=${JSON.stringify(footSeen)} clicks=${clicks} dead=${r.dead}`);
    if (!r.falna) { check(`W4B-1 [켠 사본 · 실제 화면 조작 · ${LOAD}] 시드 ${seed} 팔나 없는 생애: 알림 · 기록 0`, r.log.length === 0 && r.known.length === 0, r); await page.context().close(); continue; }
    found++; seeds.push(seed);
    const n = r.e.magic.length + r.e.skill.length;
    check(`W4B-2 [켠 사본 · 실제 화면 조작 · ${LOAD}] 시드 ${seed}(${t}) 목록 ${n}개 · 기록에 '스테이터스에 새 … 새겨졌다' 1 ~ ${n}줄 · 모든 항목 이름이 알림에 나옴`,
      n >= 1 && r.log.length >= 1 && r.log.length <= n && r.e.magic.concat(r.e.skill).every(x => r.log.some(l => l.includes('【' + x.name + '】'))), r.log);
    check(`W4B-3 [켠 사본 · 실제 화면 조작 · ${LOAD}] 시드 ${seed} 팔나 뒤 스테이터스 시트에 '마법 슬롯'(3칸) · '스킬' 줄`, !!footSeen && /^마법 슬롯: /.test(footSeen[0]) && footSeen[0].split(' ').length >= 4 && /^스킬: /.test(footSeen[1]), footSeen);
    check(`W4B-4 [켠 사본 · 실제 화면 조작 · ${LOAD}] 시드 ${seed} 끝 화면 요약에 '마법: ' 또는 '스킬: '`, r.dead && /마법: 【|스킬: 【/.test(r.page));
    check(`W4B-5 [켠 사본 · 실제 화면 조작 · ${LOAD}] 시드 ${seed} 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors.slice(0, 3));
    await page.context().close();
    // 같은 시드를 끈 사본으로: 시트 줄 · 알림 없음, 끝 결과(나이 · 레벨 · 사인) 같음
    const A = await open(browser, offCopy); await start(A.page, seed); await playToEnd(A.page);
    const a = await A.page.evaluate(() => ({ foot: document.querySelectorAll('.w4-foot').length, log: [...document.querySelectorAll('#log .entry')].filter(e => /스테이터스에 새/.test(e.textContent)).length, k: JSON.stringify([S.age, S.level, S.job, S.cause, S.power]), w4: S.w4Known === undefined }));
    const B = await open(browser, on); await start(B.page, seed); await playToEnd(B.page);
    const b = await B.page.evaluate(() => JSON.stringify([S.age, S.level, S.job, S.cause, S.power]));
    check(`W4B-6 [끈 사본 vs 켠 사본 · 실제 화면 조작 · ${LOAD}] 시드 ${seed}: 꺼짐은 시트 줄 · 알림 · S.w4Known 없음, 나이 · 레벨 · 직업 · 사인 · 전투력 같음`, a.foot === 0 && a.log === 0 && a.w4 && a.k === b, { a, b });
    await A.page.context().close(); await B.page.context().close();
  }
  check(`W4B-7 [켠 사본 · ${LOAD}] 시드 1 ~ ${MAXSEED} 안에서 마법 · 스킬 재능 + 팔나 생애 ${WANT}개를 실제로 진행함(${JSON.stringify(seeds)})`, found >= WANT, seeds);
  await browser.close();
  for (const d of [on, offCopy]) fs.rmSync(d, { recursive: true, force: true });
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (w4_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
