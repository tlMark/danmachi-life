// B2-4 #4 올해의 초점 선택 상자 — 실제 Chromium 시험(ChatGPT B2 1차 2026-12-07 수정 3). Mock DOM 아님.
// 켠 사본: 임시 폴더에 게임 파일을 복사하고 그 사본의 B2_GATES.focus 만 true 로 바꾼다(디스크의 게임 파일 · 기본 설정은 꺼짐 그대로).
// 표기: [실제 화면 조작] = 환생하기 클릭 · selectOption 으로 실제 select 를 바꿈. [합성 상태] = 나이 · 직업을 page.evaluate 로 넣음(실제 생애 결과 아님).
// 사용: node tests/b2_focus_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const root = path.resolve(__dirname, '..');
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const OFF = 'const B2_GATES = { market: false, school: false, treatment: false, focus: false };';
const ON = 'const B2_GATES = { market: false, school: false, treatment: false, focus: true };';
function makeCopy() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b2focus-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js']) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  const p = path.join(dir, 'script.js'), s = fs.readFileSync(p, 'utf8');
  if (s.split(OFF).length !== 2) throw new Error('관문 줄을 찾지 못함(기본값이 꺼짐이 아님?)');
  fs.writeFileSync(p, s.replace(OFF, ON));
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
  const dir = makeCopy();
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} os=${os.type()} ${os.release()} load=${LOAD} copy=${dir}`);
  const page = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(dir), { waitUntil: 'load' }); else await page.goto('file://' + dir + '/index.html');
  const gate = await page.evaluate(() => JSON.stringify(B2_GATES));
  check(`B2FB-0 [${LOAD}] 켠 사본: 초점 관문만 켜짐`, gate === JSON.stringify({ market: false, school: false, treatment: false, focus: true }), gate);
  await page.fill('#life-seed', '4');
  await page.click('#btn-start');   // [실제 화면 조작] 환생하기
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
  // 1. 표시
  const vis = await page.locator('#b2-focus').isVisible();
  const opts = await page.evaluate(() => [...document.querySelectorAll('#b2-focus option')].map(o => o.value + ':' + o.textContent));
  check(`B2FB-1 [실제 화면 · ${LOAD}] 초점 선택 상자 보임 · 선택지 6개(자동 · 수련 · 일 · 가족 · 휴식 · 던전) · 기본 자동`, vis && opts.join(',') === 'auto:자동,training:수련,work:일,family:가족,rest:휴식,dungeon:던전' && (await page.inputValue('#b2-focus')) === 'auto', { vis, opts });
  // 2. 선택 변경 → b2FocusUi (실제 selectOption 은 change 이벤트를 낸다)
  const seen = [];
  for (const v of ['training', 'work', 'family', 'rest', 'dungeon', 'auto']) { await page.selectOption('#b2-focus', v); seen.push(await page.evaluate(() => b2FocusUi)); }
  check(`B2FB-2 [실제 화면 조작 · ${LOAD}] 선택을 바꾸면 b2FocusUi 가 그 값`, seen.join(',') === 'training,work,family,rest,dungeon,auto', seen);
  // 5. 선택 변경 전후 S 불변 · 난수 호출 0 (Math.random 호출 수를 세는 감시를 씌운 뒤 실제 selectOption)
  await page.evaluate(() => { window.__rc = 0; const r = Math.random; Math.random = function () { window.__rc++; return r.apply(this, arguments); }; window.__S0 = JSON.stringify(S); });
  // 자동 진행 타이머가 없도록 자동 결정은 켜지 않는다(첫 선택지 화면에서 멈춰 있음)
  for (const v of ['rest', 'dungeon', 'family', 'auto', 'training']) await page.selectOption('#b2-focus', v);
  const st = await page.evaluate(() => ({ same: JSON.stringify(S) === window.__S0, rc: window.__rc, inS: Object.keys(S).filter(k => /focus/i.test(k)) }));
  check(`B2FB-5 [실제 화면 조작 · ${LOAD}] 선택 5회 변경 전후 S 같음 · S 에 초점 필드 없음 · Math.random 호출 0`, st.same && st.rc === 0 && st.inS.length === 0, st);
  // 3. 휴식 → 던전 사건 ×0.7 ([합성 상태] 20세 모험자)
  await page.evaluate(() => { S.age = 20; S.job = 'adventurer'; });
  await page.selectOption('#b2-focus', 'rest');
  const w = await page.evaluate(() => { const dun = EVENTS.find(e => (EVENT_AREA[e.id] || []).includes('dungeon')); const surf = EVENTS.find(e => !b2FocusCat.get(e.id).size); return { dun: dun.id, surf: surf.id, now: b2FocusNow(), wd: b2FocusWeight(dun), ws: b2FocusWeight(surf) }; });
  check(`B2FB-3 [실제 화면 조작 + 합성 상태 · ${LOAD}] 휴식 선택 → 던전 사건 가중치 ×0.7 · 무관 사건 ×1`, w.now === 'rest' && w.wd === 0.7 && w.ws === 1, w);
  await page.selectOption('#b2-focus', 'auto');
  const wa = await page.evaluate(() => { const dun = EVENTS.find(e => (EVENT_AREA[e.id] || []).includes('dungeon')); return { now: b2FocusNow(), wd: b2FocusWeight(dun) }; });
  check(`B2FB-3b [실제 화면 조작 + 합성 상태 · ${LOAD}] 자동 → 20세 모험자도 초점 없음 · 던전 사건 ×1(B2-C)`, wa.now === null && wa.wd === 1, wa);
  // 4. 비모험자가 던전 선택 → 던전 사건 자격은 기존 조건 그대로 없음
  await page.evaluate(() => { S.job = 'farmer'; });
  await page.selectOption('#b2-focus', 'dungeon');
  const el = await page.evaluate(() => { const ds = EVENTS.filter(e => (EVENT_AREA[e.id] || []).includes('dungeon')); return { n: ds.length, eligible: ds.filter(e => match(e.cond || {}, e)).map(e => e.id), now: b2FocusNow(), w: b2FocusWeight(ds[0]) }; });
  check(`B2FB-4 [실제 화면 조작 + 합성 상태 · ${LOAD}] 비모험자 + 던전 선택 → 던전 사건 자격 0개(가중치만 ×1.5)`, el.n > 0 && el.eligible.length === 0 && el.now === 'dungeon' && el.w === 1.5, el);
  check(`B2FB-6 [${LOAD}] 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors);
  await browser.close();
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (b2_focus_browser_test ${LOAD})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
