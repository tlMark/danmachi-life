// PT3 관문 켠 측정 사본 — 실제 Chromium 자동 플레이(ChatGPT PT3 1차 2026-12-20 "관문 켠 상태 Chromium 자동 플레이").
// 표기: [켠 사본] 임시 폴더에서 PT3_GATES · PT3C_GATES · PT3D_GATES · PT3G_GATES 줄만 모두 켬으로 바꾼 사본(디스크 파일은 꺼짐 그대로).
//       [끈 사본] 관문 줄만 모두 끔으로 바꾼 사본(2026-12-21 활성화 전에는 디스크 그대로였음). [실제 화면 조작] 태어날 곳 선택 · 시드 칸 · 환생하기 · 선택지 버튼 클릭(첫 버튼, 상태 주입 없음).
//       [관찰] 버튼을 누르기 전에 page.evaluate 로 S · 사건 id 를 읽기만 한다(쓰기 0). 사람 손 조작은 미실행.
// 사용: node tests/pt3_on_browser_test.js — BROWSER_LOAD=file(기본) | inline. PT3ON_OUT=경로 이면 생애별 지문을 JSON 으로 쓰고,
//       PT3ON_CMP=경로 이면 다른 적재 방식의 지문과 같아야 한다. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const GATES = [
  [/const PT3_GATES = \{[^}]*\};/g, 'const PT3_GATES = { floors: true, timeline: true };'],
  [/const PT3C_GATES = \{[^}]*\};/g, 'const PT3C_GATES = { weights: true, talentFit: true, roles: true };'],
  [/const PT3D_GATES = \{[^}]*\};/g, 'const PT3D_GATES = { originRace: true };'],
  [/const PT3G_GATES = \{[^}]*\};/g, 'const PT3G_GATES = { registerOnAdventurer: true };']];
function copy(on) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), on ? 'pt3on-' : 'pt3off-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));   // LT-R2 병합 뒤 lt_collect.js 도 복사
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-23 소재 연결(junction: Windows 관리자 권한 없이도 됨, Linux 는 무시): 사본에도 av.js · 소재(링크)를 둬 없는 파일 오류(콘솔)가 나지 않게(의도적 시험 변경)
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  {   // 2026-12-21 활성화 의도적 시험 변경: 디스크가 켬이 되어 '끈 사본'도 관문 줄을 바꿔 만든다(on = 켬 줄, 아니면 끔 줄)
    const p = path.join(dir, 'script.js'); let s = fs.readFileSync(p, 'utf8');
    for (const [re, line0] of GATES) { const line = on ? line0 : line0.replace(/true/g, 'false'); const m = s.match(re) || []; if (m.length !== 1) throw new Error('관문 줄 일치 1회 아님 ' + re); s = s.replace(m[0], line); }
    fs.writeFileSync(p, s);
  }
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
async function start(page, seed, origin) {   // [실제 화면 조작] 시작 화면에서 태어날 곳 · 시드 → 환생하기
  await page.evaluate(() => { document.getElementById('auto').checked = false; const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); const n = document.getElementById('player-name'); if (n) n.value = ''; });
  await page.selectOption('#birth-origin', origin);
  await page.fill('#life-seed', String(seed));
  await page.click('#btn-start');
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
}
const OBS = () => { const id = S.currentEventId || null, labels = [...document.querySelectorAll('#choices button')].map(b => b.textContent);
  return { id, age: S.age, job: S.job, lv: S.level || 0, deep: S.deepestFloor || 0, fam: S.familia ? S.familia.id : null, can: typeof canEnterDungeon === 'function' ? !!canEnterDungeon(S) : null,
    dun: !!(id && typeof w15IsDungeonEvent === 'function' && w15IsDungeonEvent(id)), labels }; };
async function playToEnd(page) {   // [실제 화면 조작] 첫 버튼을 끝까지 누른다. 누르기 전 [관찰]
  const steps = []; let clicks = 0;
  while (clicks < 2500) {
    if (await page.evaluate(() => !!S.cause)) break;
    const btn = page.locator('#choices button').first();
    if (!(await btn.count())) break;
    if (/다시 환생|환생하기/.test((await btn.textContent()) || '')) break;
    steps.push(await page.evaluate(OBS));
    await page.evaluate(() => { document.querySelectorAll('#choices button').forEach(b => b.dataset.old = '1'); });
    await btn.click(); clicks++;
    await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return bs.length === 0 || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 }).catch(() => {});
  }
  const end = await page.evaluate(() => ({ cause: S.cause, age: S.age, job: S.job, lv: S.maxLevel || 0, deep: S.deepestFloor || 0, race: S.race.id, origin: S.origin.id, fams: (S.familiaHistory || []).map(h => h.familiaId || h.id || null), done: S.done.length }));
  return { steps, clicks, end };
}
const GANESHA_L = '가네샤 파밀리아 단원으로서 군중을 통제하고 대피로를 연다', ASTRAEA_L = '정의의 파벌 단원답게 주민들 앞을 막아선다';
(async () => {
  const browser = await chromium.launch();
  console.log(`환경: ${os.type()} ${os.release()} · Node ${process.version} · Chromium ${browser.version()} · 적재 ${LOAD}`);
  const onDir = copy(true), offDir = copy(false);
  // ① 켠 사본 적재: 관문 · 데이터 반영
  const A = await open(browser, onDir);
  const g = await A.page.evaluate(() => ({ b: PT3_GATES, c: PT3C_GATES, d: PT3D_GATES, gg: PT3G_GATES, ex: EVENTS.find(e => e.id === 'expedition').choices[0].chance.ok.fx.reachFloor,
    heph: gachaData.familias.find(f => f.id === 'hephaestus').weight, roles: EVENTS.find(e => e.id === 'clash').choices.filter(c => /가네샤 파밀리아 단원|정의의 파벌/.test(c.label)).length,
    reg: (EVENTS.find(e => e.id === 'w3_guild_register') || {}).w }));
  check('PT3ON-1 [켠 사본] 관문 4줄 모두 켬 · 데이터 반영(원정 37층 · 헤파 45 · 항쟁 역할 2 · 등록 w200)', g.b.floors && g.b.timeline && g.c.weights && g.c.talentFit && g.c.roles && g.d.originRace && g.gg.registerOnAdventurer && g.ex === 37 && g.heph === 45 && g.roles === 2 && g.reg === 200, g);
  // ② PT3-D: 태어날 곳을 고르고 환생 → 종족(켠 사본 · 디스크 각 30생애, 같은 시드)
  const races = {};
  const B = await open(browser, offDir);
  for (const [o, want] of [['elven_forest', 'elf'], ['telskyura', 'amazon']]) {
    for (const [tag, P, dir] of [['on', A, onDir], ['off', B, offDir]]) {
      let hit = 0; const got = {};
      for (let i = 0; i < 30; i++) { await load(P.page, dir); await start(P.page, 5000 + i, o); const r = await P.page.evaluate(() => [S.race.id, S.origin.id]); if (r[1] !== o) got['origin≠'] = (got['origin≠'] || 0) + 1; got[r[0]] = (got[r[0]] || 0) + 1; if (r[0] === want) hit++; }
      races[o + ':' + tag] = { hit, got };
    }
    check(`PT3ON-2 [실제 화면 조작] ${o} 고름 30생애: 켠 사본 ${want} ≥ 22 · 고른 출생지 그대로 · 끈 사본보다 많음`, races[o + ':on'].hit >= 22 && !races[o + ':on'].got['origin≠'] && races[o + ':on'].hit > races[o + ':off'].hit, { on: races[o + ':on'], off: races[o + ':off'] });
  }
  // ③ 켠 사본 전체 생애(오라리오 출생, 첫 버튼) — 관찰로 순서 · 노출 규칙 확인
  const SEEDS = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  const lives = [], viol = { dunNoEntry: [], goliath: [], xenos: [], register: [], role: [] };
  let regSeen = 0, regFirst = 0, advOrario = 0, maxDeep = 0, roleSeen = 0;
  for (const seed of SEEDS) {
    await load(A.page, onDir); await start(A.page, seed, 'orario');
    const L = await playToEnd(A.page); lives.push({ seed, clicks: L.clicks, end: L.end, ev: L.steps.map(s => s.id).filter(Boolean) });
    let dunBefore = false, becameAdv = false;
    for (const s of L.steps) {
      if (s.job === 'adventurer') becameAdv = true;
      if (s.dun && !s.can) viol.dunNoEntry.push([seed, s.id, s.job, s.age]);
      if (s.id === 'encounter_goliath' && s.lv > 3) viol.goliath.push([seed, s.lv]);
      if (s.id === 'xenos' && (s.lv < 2 || s.deep < 13)) viol.xenos.push([seed, s.lv, s.deep]);
      if (s.id === 'w3_guild_register') { regSeen++; if (!dunBefore) regFirst++; else viol.register.push([seed, s.age, 'after dungeon']); if (s.lv > 1) viol.register.push([seed, s.lv]); }
      if (s.labels.includes(GANESHA_L)) { roleSeen++; if (s.fam !== 'ganesha') viol.role.push([seed, s.id, s.fam, 'ganesha']); }
      if (s.labels.includes(ASTRAEA_L)) { roleSeen++; if (s.fam !== 'astraea') viol.role.push([seed, s.id, s.fam, 'astraea']); }
      if (s.dun) dunBefore = true;
    }
    if (becameAdv) advOrario++;
    maxDeep = Math.max(maxDeep, L.end.deep);
  }
  check('PT3ON-3 [실제 화면 조작] 켠 사본 10생애 모두 끝까지(사인 있음 · 클릭 상한 안)', lives.every(l => l.end.cause && l.clicks < 2500), lives.map(l => [l.seed, l.clicks, l.end.age, l.end.job, l.end.lv, l.end.deep]));
  check('PT3ON-4 [관찰] 던전 사건은 던전 출입 가능할 때만 보임(비모험자 노출 0)', viol.dunNoEntry.length === 0, viol.dunNoEntry);
  check('PT3ON-5 [관찰] 골라이아스 Lv.3 이하 · 제노스 Lv.2 · 13층 이상에서만', viol.goliath.length === 0 && viol.xenos.length === 0, { goliath: viol.goliath, xenos: viol.xenos });
  check(`PT3ON-6 [관찰] 길드 등록(PT3-G): 보인 ${regSeen}회 모두 던전 사건보다 먼저 · Lv.1`, viol.register.length === 0 && regSeen === regFirst, { regSeen, regFirst, viol: viol.register, advOrario });
  check(`PT3ON-6b [관찰] 오라리오에서 모험자가 된 생애가 있고 그중 등록을 본 생애가 있음(빈 통과 아님)`, advOrario > 0 && regSeen > 0, { advOrario, regSeen });
  check(`PT3ON-7 [관찰] 항쟁 역할 선택지는 해당 파밀리아 단원에게만(보인 ${roleSeen}회)`, viol.role.length === 0, viol.role);
  console.log('INFO 켠 사본 10생애 최고 도달 층', maxDeep, '· 생애별 [시드, 클릭, 나이, 직업, 최고 Lv, 층, 소속]', JSON.stringify(lives.map(l => [l.seed, l.clicks, l.end.age, l.end.job, l.end.lv, l.end.deep, l.end.fams.join('/')])));
  check('PT3ON-8 페이지 오류 · 콘솔 오류 0(켠 사본 · 끈 사본)', A.errors.length === 0 && B.errors.length === 0, A.errors.concat(B.errors).slice(0, 5));
  // ④ 적재 방식 비교(file ↔ inline 같은 시드 같은 생애)
  const fp = lives.map(l => ({ seed: l.seed, end: l.end, ev: l.ev.join(',') }));
  if (process.env.PT3ON_OUT) fs.writeFileSync(process.env.PT3ON_OUT, JSON.stringify({ load: LOAD, fp, races }));
  if (process.env.PT3ON_CMP) {
    const o = JSON.parse(fs.readFileSync(process.env.PT3ON_CMP, 'utf8'));
    const same = JSON.stringify(o.fp) === JSON.stringify(fp) && JSON.stringify(o.races) === JSON.stringify(races);
    check(`PT3ON-9 ${o.load} ↔ ${LOAD}: 10생애 지문 · 종족 30×4 같음`, same, same ? undefined : fp.map((x, i) => [x.seed, JSON.stringify(x) === JSON.stringify(o.fp[i])]));
  }
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (pt3_on_browser_${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
