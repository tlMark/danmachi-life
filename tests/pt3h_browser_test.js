// PT3-H 관문 켠 측정 사본 — 실제 Chromium 자동 플레이(레벨 상한 9 · 상층 터주급 Lv.2 · r2 Lv.3 이상 상층 이레귤러 의뢰, 루카 결정 카드 2026-12-22 '9로 낮춤(게임 고유 상한)').
// 표기: [켠 사본] 디스크와 같은 파일(2026-12-23 활성화 뒤 디스크 = 켬, 관문 줄을 켬으로 맞추는 패치는 0회 적용). [끈 사본] 임시 폴더에서 PT3H_GATES 줄만 { levelCap: false, upperBoss: false } 로 바꾼 사본(의도적 시험 변경, 활성화 전 = 기준선 9a39927 구성).
//       [실제 화면 조작] 시드 칸 · 환생하기 · 첫 선택지 버튼 클릭. [관찰] 버튼을 누르기 전에 page.evaluate 로 S · 사건 id 를 읽기만 한다(쓰기 0).
//       [합성] 페이지 안에서 S.level · S.feat · S.abil 을 맞추고 tryLevelUp() 을 직접 부른다(실제 생애 결과 아님, 상한 경계 확인용).
// 2026-12-23 r2 재검수 보강: ③ 실제 양성 사례(시드 19 · 105, PT3HB-8) 추가. PT3HB-2 는 [합성], PT3HB-3~5 · 8 은 [실제 화면 조작].
// 사용: node tests/pt3h_browser_test.js — BROWSER_LOAD=file(기본) | inline. PT3H_OUT=경로 이면 생애 지문을 JSON 으로 쓰고, PT3H_CMP=경로 이면 다른 적재 방식과 같아야 한다.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const ON = 'const PT3H_GATES = { levelCap: true, upperBoss: true };', OFFL = 'const PT3H_GATES = { levelCap: false, upperBoss: false };';
function copy(on) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), on ? 'pt3hon-' : 'pt3hoff-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));   // LT-R2 병합 뒤 lt_collect.js 도 복사
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-23 소재 연결(junction: Windows 관리자 권한 없이도 됨, Linux 는 무시): 사본에도 av.js · 소재(링크)를 둬 없는 파일 오류(콘솔)가 나지 않게(의도적 시험 변경)
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  { const p = path.join(dir, 'script.js'); const s = fs.readFileSync(p, 'utf8'); const m = s.match(/const PT3H_GATES = \{[^}]*\};/g) || []; if (m.length !== 1) throw new Error('PT3H 관문 줄 1회 아님'); const to = on ? ON : OFFL; if (m[0] !== to) fs.writeFileSync(p, s.replace(m[0], to)); }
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
async function load(page, dir) { if (LOAD === 'inline') { await page.goto('about:blank'); await page.setContent(inlineHtml(dir), { waitUntil: 'load' }); } else await page.goto(pathToFileURL(path.join(dir, 'index.html')).href); }
async function open(browser, dir) {
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 860 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  await load(page, dir);
  return { page, errors };
}
async function start(page, seed) {   // [실제 화면 조작]
  await page.evaluate(() => { document.getElementById('auto').checked = false; const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); });
  await page.fill('#life-seed', String(seed));
  await page.click('#btn-start');
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
}
async function playToEnd(page) {   // [실제 화면 조작] 첫 버튼을 끝까지. 누르기 전 [관찰]
  const steps = []; let clicks = 0;
  while (clicks < 2500) {
    if (await page.evaluate(() => !!S.cause)) break;
    const btn = page.locator('#choices button').first();
    if (!(await btn.count())) break;
    if (/다시 환생|환생하기/.test((await btn.textContent()) || '')) break;
    steps.push(await page.evaluate(() => ({ id: S.currentEventId || null, lv: S.level || 0, job: S.job, can: !!canEnterDungeon(S), dun: !!(S.currentEventId && typeof w15IsDungeonEvent === 'function' && w15IsDungeonEvent(S.currentEventId)) })));
    await page.evaluate(() => { document.querySelectorAll('#choices button').forEach(b => b.dataset.old = '1'); });
    await btn.click(); clicks++;
    await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return bs.length === 0 || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 }).catch(() => {});
  }
  const end = await page.evaluate(() => ({ cause: S.cause, age: S.age, job: S.job, maxLv: S.maxLevel || 0, done: S.done.length }));
  return { steps, clicks, end };
}
const SYN = () => {   // [합성] 상한 경계
  const out = {};
  for (const lv of [8, 9]) { S.level = lv; S.maxLevel = lv; S.feat = 99; S.abil = { str: 999, vit: 999, dex: 999, agi: 999, mag: 999 }; const ok = tryLevelUp(); out['lv' + lv] = [ok, S.level]; }
  return out;
};
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`환경: ${os.type()} ${os.release()} · Node ${process.version} · Chromium ${browser.version()} · 적재 ${LOAD}`);
  const onDir = copy(true), offDir = copy(false);
  const A = await open(browser, onDir), B = await open(browser, offDir);
  const g = [await A.page.evaluate(() => [PT3H_GATES.levelCap, PT3H_GATES.upperBoss, pt3hLevelCap(), (EVENTS.find(e => e.id === 'floor_boss_upper').cond.max || {}).level || null, EVENTS.filter(e => e.id === 'pt3h_upper_irregular').length]),
    await B.page.evaluate(() => [PT3H_GATES.levelCap, PT3H_GATES.upperBoss, pt3hLevelCap(), (EVENTS.find(e => e.id === 'floor_boss_upper').cond.max || {}).level || null, EVENTS.filter(e => e.id === 'pt3h_upper_irregular').length])];
  check('PT3HB-1 [켠 사본] 관문 켬 · 상한 9 · floor_boss_upper max.level 2 · 상층 이레귤러 의뢰 사건 1 / [끈 사본] 꺼짐 · 상한 12 · max 없음 · 사건 0', JSON.stringify(g) === '[[true,true,9,2,1],[false,false,12,null,0]]', g);
  // ① [합성] 상한 경계(켠 사본 · 끈 사본)
  await start(A.page, 1); await start(B.page, 1);
  const sa = await A.page.evaluate(SYN), sb = await B.page.evaluate(SYN);
  check('PT3HB-2 [합성] 켠 사본: Lv.8 → 9 됨, Lv.9 에서 멈춤 / 끈 사본: Lv.9 → 10', JSON.stringify(sa) === '{"lv8":[true,9],"lv9":[false,9]}' && JSON.stringify(sb) === '{"lv8":[true,9],"lv9":[true,10]}', { on: sa, off: sb });
  // ② [실제 화면 조작] 켠 사본 생애들
  const SEEDS = [21, 22, 23, 24, 25, 26, 27, 28];
  const lives = [], viol = { boss: [], over: [], dun: [], irr: [] }; let bossLow = 0, irrSeen = 0;
  for (const seed of SEEDS) {
    await load(A.page, onDir); await start(A.page, seed);
    const L = await playToEnd(A.page); lives.push({ seed, clicks: L.clicks, end: L.end, ev: L.steps.map(s => s.id).filter(Boolean).join(',') });
    for (const s of L.steps) {
      if (s.id === 'floor_boss_upper') { if (s.lv >= 3) viol.boss.push([seed, s.lv]); else bossLow++; }
      if (s.id === 'pt3h_upper_irregular') { irrSeen++; if (s.lv < 3 || s.job !== 'adventurer') viol.irr.push([seed, s.lv, s.job]); }
      if (s.lv > 9) viol.over.push([seed, s.lv]);
      if (s.dun && !s.can) viol.dun.push([seed, s.id, s.job]);
    }
    if (L.end.maxLv > 9) viol.over.push([seed, 'end', L.end.maxLv]);
  }
  check('PT3HB-3 [실제 화면 조작] 켠 사본 8생애 모두 끝까지', lives.every(l => l.end.cause && l.clicks < 2500), lives.map(l => [l.seed, l.clicks, l.end.age, l.end.job, l.end.maxLv]));
  check(`PT3HB-4 [관찰] floor_boss_upper 는 Lv.2 이하에서만(Lv.1~2 표시 ${bossLow}회) · 레벨 9 초과 0 · 상층 이레귤러 의뢰는 Lv.3 이상 모험자에게만(표시 ${irrSeen}회)`, viol.boss.length === 0 && viol.over.length === 0 && viol.irr.length === 0, viol);
  check('PT3HB-5 [관찰] 던전 사건은 던전 출입 가능할 때만(비모험자 노출 0)', viol.dun.length === 0, viol.dun);
  check('PT3HB-6 페이지 오류 · 콘솔 오류 0(켠 사본 · 끈 사본)', A.errors.length === 0 && B.errors.length === 0, A.errors.concat(B.errors).slice(0, 5));
  // ③ [실제 화면 조작 · 양성] 2026-12-23 ChatGPT PT3-H r2 재검수 참고 '실제 브라우저 양성 사례': 켠 사본 시드 1~450 탐색(logs/pt3_feedback/pt3h/freq/irr_seed_search_1_450.txt,
  //    첫 버튼 규칙)에서 의뢰가 실제로 뜬 생애 17개 중 19 · 105 를 고정. 합성 주입 없이 환생하기 · 첫 버튼만 눌러 끝까지 간다.
  // 2026-12-25 PT5 · PT6 활성화(루카 카드 '둘 다 켠다') 의도적 시험 변경: 켠 뒤 19 · 105 에서는 의뢰가 안 뜸 → 같은 첫 버튼 규칙으로 다시 찾은 42 · 142 로 바꿈(logs/pt5_pt6/act/seed_search). 판정 식 무변경.
  // 2026-12-29 PT3-E 학구 합친 판 의도적 시험 변경: 142 에서는 의뢰가 안 뜸 → 같은 규칙으로 1~200 을 다시 훑은 42 · 145(logs/pt3e/final/seed_search). 판정 식 무변경.
  const POS = [42, 145], pos = [];
  for (const seed of POS) {
    await load(A.page, onDir); await start(A.page, seed);
    const L = await playToEnd(A.page);
    const hits = L.steps.filter(s => s.id === 'pt3h_upper_irregular');
    const logText = await A.page.evaluate(() => (S.logHistory || []).map(h => h.text).join('\n'));
    pos.push({ seed, hits: hits.map(h => [h.lv, h.job, h.can]), resolved: /상층으로 내려가 이레귤러를 처리하고|처리는 했지만 하급 모험자들을 감싸다가/.test(logText), end: L.end });
    lives.push({ seed, clicks: L.clicks, end: L.end, ev: L.steps.map(s => s.id).filter(Boolean).join(',') });
  }
  check(`PT3HB-8 [실제 화면 조작 · 양성] 켠 사본 시드 ${POS.join(' · ')}: 의뢰가 실제로 뜸(Lv.3 이상 · 모험자 · 던전 출입 가능) · 첫 버튼(직접 해결) 결과 문구가 기록에 남음`, pos.every(p => p.hits.length >= 1 && p.hits.every(([lv, job, can]) => lv >= 3 && job === 'adventurer' && can) && p.resolved), pos);
  const fp = lives.map(l => ({ seed: l.seed, end: l.end, ev: l.ev }));
  if (process.env.PT3H_OUT) fs.writeFileSync(process.env.PT3H_OUT, JSON.stringify({ load: LOAD, fp, sa, sb }));
  if (process.env.PT3H_CMP) {
    const o = JSON.parse(fs.readFileSync(process.env.PT3H_CMP, 'utf8'));
    const same = JSON.stringify(o.fp) === JSON.stringify(fp);
    check(`PT3HB-7 ${o.load} ↔ ${LOAD}: 10생애(8 + 양성 2) 지문 같음`, same, same ? undefined : fp.map((x, i) => [x.seed, JSON.stringify(x) === JSON.stringify(o.fp[i])]));
  }
  console.log('INFO 생애별 [시드, 클릭, 나이, 직업, 최고 Lv]', JSON.stringify(lives.map(l => [l.seed, l.clicks, l.end.age, l.end.job, l.end.maxLv])));
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (pt3h_browser_${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
