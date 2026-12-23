// W15 2단계 hazard(applyW15Hazard) — 실제 Chromium 시험(Mock DOM 아님). ChatGPT 1차 검수(2026-12-17 23:02Z) 요청 2 · 5 의 실제 브라우저 판.
// 표기: [디스크] 저장소 파일 그대로(관문 모두 꺼짐) · [켠 사본] 임시 폴더에서 관문 줄만 hazard(+기록 · 서술 · 생명표) 켬으로 바꾼 사본.
//       [합성] page.evaluate 로 상태를 맞추고 함수를 직접 부름 · [실제 화면 조작] 시드 칸 · 환생하기 · 첫 선택지 클릭(주입 없음).
// 순서: ① 디스크: 사건 없음 · 감싸기 없음. ② 켠 사본 적재: 사건 1 · 가드 true · 효과 1겹. ③ 새로고침(file: page.reload · inline: setContent 다시) 뒤 같은 상태.
//       ④ 같은 쪽에 script.js 를 한 번 더 적재 → 재선언 SyntaxError 로 거부, 함수 · EVENTS · 가드 그대로, 효과 1겹. ⑤ 같은 쪽에서 실제 화면 조작으로 2생애 연속 → 그대로.
// 사용: node tests/w15_hazard_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
function copyOn() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'w15hb-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-23 소재 연결(junction: Windows 관리자 권한 없이도 됨, Linux 는 무시): 사본에도 av.js · 소재(링크)를 둬 없는 파일 오류(콘솔)가 나지 않게(의도적 시험 변경)
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  const p = path.join(dir, 'script.js'); let s = fs.readFileSync(p, 'utf8');
  const m = s.match(/const W15_GATES = \{[^}]*\};/g) || []; if (m.length !== 1) throw new Error('W15 관문 줄 일치 1회 아님');
  s = s.replace(m[0], 'const W15_GATES = { record: true, narrative: true, table: true, hazard: true };');
  fs.writeFileSync(p, s);
  return dir;
}
function copyOff() {   // 관문 4개 false 사본
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'w15hb-off-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-23 소재 연결(junction: Windows 관리자 권한 없이도 됨, Linux 는 무시): 사본에도 av.js · 소재(링크)를 둬 없는 파일 오류(콘솔)가 나지 않게(의도적 시험 변경)
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  const p = path.join(dir, 'script.js'); let s = fs.readFileSync(p, 'utf8');
  const m = s.match(/const W15_GATES = \{[^}]*\};/g) || []; if (m.length !== 1) throw new Error('W15 관문 줄 일치 1회 아님');
  fs.writeFileSync(p, s.replace(m[0], 'const W15_GATES = { record: false, narrative: false, table: false, hazard: false };'));
  return dir;
}
function inlineHtml(dir) {
  let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(dir, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(dir, src), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined ? '  | ' + JSON.stringify(note) : ''}`); };
async function open(browser, dir) {
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 860 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  await load(page, dir);
  return { page, errors };
}
// 새로고침: file 은 같은 주소로 다시 이동, inline 은 about:blank 로 이동(새 문서 · 새 전역)한 뒤 setContent. setContent 만 다시 부르면 document.open 이라 전역이 남아 '재적재'가 된다(④에서 따로 봄).
async function load(page, dir) { if (LOAD === 'inline') { await page.goto('about:blank'); await page.setContent(inlineHtml(dir), { waitUntil: 'load' }); } else await page.goto(pathToFileURL(path.join(dir, 'index.html')).href); }
async function toStart(page) {   // [실제 화면 조작] 진행 중이면 첫 선택지로 끝까지 → 끝 화면 '다시 환생하기' → 시작 화면
  if (await page.locator('#life-seed').isVisible()) return;
  await playToEnd(page); await page.waitForTimeout(200);
  await page.click('#btn-retry'); await page.locator('#life-seed').waitFor({ state: 'visible', timeout: 30000 });
}
async function start(page, seed) {
  await toStart(page);
  await page.evaluate(() => { document.getElementById('auto').checked = false; const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); const n = document.getElementById('player-name'); if (n) n.value = ''; });
  await page.fill('#life-seed', String(seed));
  await page.click('#btn-start');
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
}
async function playToEnd(page) {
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
const state = page => page.evaluate(() => ({ applied: typeof w15HazardApplied === 'undefined' ? null : w15HazardApplied, n: EVENTS.filter(e => e.id === 'w15_irregular').length, len: EVENTS.length,
  gpW: /w15HazardStep/.test(String(getChoiceProbability)), apW: /w15HazardStep/.test(String(apply)), gpSame: window.__gp1 ? getChoiceProbability === window.__gp1 : null, apSame: window.__ap1 ? apply === window.__ap1 : null }));
// [합성] 신참 1년 · 미노타우로스 첫 선택지: 확률 차(문맥 없음 − 문맥 있음) · 실패 피해. 상태는 끝에 되돌린다.
const probe = page => page.evaluate(() => { const keep = { age: S.age, ca: S.chronologicalAge, ph: S.phase, lh: S.levelHistory, hp: S.hp, fl: S.flags.slice(), ev: S.currentEventId };
  S.age = 30; S.chronologicalAge = 30; S.phase = 30; S.levelHistory = [{ kind: 'falna', age: 29 }]; if (!S.flags.includes('falna')) S.flags.push('falna');
  const H = GameCore.Items.hpCap(S), ch = EVENTS.find(x => x.id === 'minotaur').choices[0].chance;
  S.currentEventId = null; const p0 = getChoiceProbability(ch); S.currentEventId = 'minotaur'; const p = getChoiceProbability(ch); S.hp = H; apply(ch.fail.fx); const d = H - S.hp; S.currentEventId = 'minotaur'; S.hp = H; apply(ch.ok.fx); const dOk = H - S.hp;
  S.age = keep.age; S.chronologicalAge = keep.ca; S.phase = keep.ph; S.levelHistory = keep.lh; S.hp = keep.hp; S.flags = keep.fl; S.currentEventId = keep.ev;
  return { dp: Math.round((p0 - p) * 1e9) / 1e9, d, dOk }; });
(async () => {
  const on = copyOn();
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} os=${os.type()} ${os.release()} load=${LOAD} on=${on}`);
  const offDir = copyOff();
  {   // ① 끈 사본(2026-12-18 활성화 뒤 디스크는 켬 → 꺼진 동작은 끈 사본, 의도적 시험 변경)
    const { page, errors } = await open(browser, offDir);
    const g = await page.evaluate(() => JSON.stringify(W15_GATES)), s = await state(page);
    check(`HB-0 [끈 사본 · ${LOAD}] 관문 모두 꺼짐 · w15_irregular 0 · 확률 · 적용 함수 감싸기 없음 · 오류 0`, g === '{"record":false,"narrative":false,"table":false,"hazard":false}' && s.n === 0 && !s.gpW && !s.apW && errors.length === 0, { g, s, errors });
    await start(page, 3); const pr = await probe(page);
    check(`HB-0b [끈 사본 · ${LOAD} · 합성] 보정 없음: 확률 차 0 · 실패 피해 55 · 성공 피해 15`, pr.dp === 0 && pr.d === 55 && pr.dOk === 15, pr);
    await page.context().close();
  }
  const { page, errors } = await open(browser, on);
  const s1 = await state(page);
  check(`HB-1 [켠 사본 · ${LOAD}] 적재 뒤: 가드 true · 사건 1 · 감싼 함수 · 오류 0`, s1.applied === true && s1.n === 1 && s1.gpW && s1.apW && errors.length === 0, { s1, errors });
  await start(page, 3);
  const p1 = await probe(page);
  check(`HB-1b [켠 사본 · ${LOAD} · 합성] 효과 1겹: 확률 차 0.2 · 실패 피해 93(두 겹이면 158) · 성공 피해 15 그대로`, p1.dp === 0.2 && p1.d === 93 && p1.dOk === 15, p1);
  await load(page, on);   // ③ 새로고침
  const s2 = await state(page); await start(page, 3); const p2 = await probe(page);
  check(`HB-2 [켠 사본 · ${LOAD}] 새로고침(${LOAD === 'file' ? 'goto 다시' : 'setContent 다시'}) 뒤: 사건 1 · EVENTS 길이 같음 · 효과 1겹 그대로 · 오류 0`, s2.applied === true && s2.n === 1 && s2.len === s1.len && JSON.stringify(p2) === JSON.stringify(p1) && errors.length === 0, { s2, p2, errors });
  // ④ 같은 쪽에 script.js 한 번 더
  await page.evaluate(() => { window.__gp1 = getChoiceProbability; window.__ap1 = apply; window.__err2 = []; window.addEventListener('error', e => window.__err2.push(String(e.message || e.error))); });
  const src = fs.readFileSync(path.join(on, 'script.js'), 'utf8');
  if (LOAD === 'file') await page.evaluate(() => new Promise(res => { const sc = document.createElement('script'); sc.src = 'script.js'; sc.onload = () => res('load'); sc.onerror = () => res('error'); document.body.appendChild(sc); }));
  else await page.evaluate(t => { const sc = document.createElement('script'); sc.textContent = t; document.body.appendChild(sc); }, src);
  await page.waitForTimeout(200);
  const e2 = await page.evaluate(() => window.__err2.slice()), s3 = await state(page), p3 = await probe(page);
  // file:// 에서는 다른 출처 스크립트 오류가 'Script error.' 로 가려진다(브라우저 규칙). 그래서 file 은 오류 사건 발생만, inline 은 재선언 SyntaxError 문구까지 본다.
  check(`HB-3 [켠 사본 · ${LOAD}] 같은 쪽에 script.js 재적재: ${LOAD === 'file' ? '오류 사건(file:// 은 문구 가림)' : '재선언 SyntaxError'} 로 거부 · 함수 동일성 · 사건 1 · EVENTS 길이 · 가드 그대로 · 효과 1겹`, (LOAD === 'file' ? e2.length >= 1 : e2.some(m => /SyntaxError|already been declared/.test(m))) && s3.gpSame && s3.apSame && s3.n === 1 && s3.len === s1.len && s3.applied === true && JSON.stringify(p3) === JSON.stringify(p1), { e2: e2.slice(0, 2), s3, p3 });
  // ⑤ 같은 쪽에서 실제 화면 조작 2생애
  const lives = [];
  for (const seed of [5, 6]) { await start(page, seed); const c = await playToEnd(page); const s = await state(page); lives.push({ seed, clicks: c, dead: await page.evaluate(() => !!S.cause), ...s }); }
  const p4 = await probe(page);
  const pageErr = errors.filter(e => !/already been declared|SyntaxError|Script error/.test(e));
  check(`HB-4 [켠 사본 · ${LOAD} · 실제 화면 조작] 같은 쪽에서 2생애 연속 완주: 매번 사건 1 · 함수 동일성 · 가드 true, 끝난 뒤 효과 1겹 · 재적재 오류 말고 오류 0`, lives.every(l => l.dead && l.n === 1 && l.gpSame && l.apSame && l.applied) && JSON.stringify(p4) === JSON.stringify(p1) && pageErr.length === 0, { lives, p4, pageErr: pageErr.slice(0, 3) });
  await page.context().close();
  await browser.close();
  fs.rmSync(on, { recursive: true, force: true }); fs.rmSync(offDir, { recursive: true, force: true });
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (w15_hazard_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
