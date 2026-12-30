// PT5 · PT6 관문 켠 측정 사본 — 실제 Chromium 자동 플레이(Lv.4 이상 상층 · 중층 위업 제외 · 돈이 모자라면 돈 드는 선택지 숨김, 루카 결정 카드 2026-12-24). 2026-12-25 활성화.
// 표기: [켠 사본] 디스크와 같은 파일의 사본(2026-12-25 활성화 뒤 디스크 = 켬). [끈 사본] 임시 폴더에서 PT5_GATES · PT6_GATES 줄만 false 로 바꾼 사본(의도적 시험 변경).
//       [실제 화면 조작] 시드 칸 · 환생하기 · 첫 선택지 버튼 클릭(합성 주입 없음). [관찰] 버튼을 누르기 전 · 뒤에 page.evaluate 로 S · 사건 · 화면 버튼을 읽기만 한다(쓰기 0).
// 2026-12-26 main 11b81a8(PT4 · RN-1) 위로 옮기며 시드를 145 · 39 · 182 · 93 으로 바꿈(의도적 시험 변경, logs/pt5_pt6/act/seed_search/pt56_scan.js). 앞서 쓴 시드 1 · 28 · 30 · 33 은 켠 사본 탐색(logs/pt5_pt6/seed_search.js, 첫 버튼 규칙)에서 Lv.4 이상이 중층 사건을 만난 생애로 골랐다(양성 사례).
// 사용: node tests/pt56_on_browser_test.js — BROWSER_LOAD=file(기본) | inline. 두 적재 방식의 지문은 아래 FP 값(작성자 file 실행)과 같아야 한다.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const GATES = require('./lib_pt56_gates.js').PT56_OFF.map(x => [x[1], x[2]]);
function copy(on) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), on ? 'pt56on-' : 'pt56off-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));   // LT-R2 병합 뒤 lt_collect.js 도 복사
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-23 소재 연결(junction: Windows 관리자 권한 없이도 됨, Linux 는 무시): 사본에도 av.js · 소재(링크)를 둬 없는 파일 오류(콘솔)가 나지 않게(의도적 시험 변경)
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  if (!on) { const p = path.join(dir, 'script.js'); let s = fs.readFileSync(p, 'utf8'); for (const [x, y] of GATES) { if (s.split(x).length !== 2) throw new Error('관문 줄 1회 아님: ' + x); s = s.replace(x, y); } fs.writeFileSync(p, s); }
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
    steps.push(await page.evaluate(() => {
      const e = EVENTS.find(x => x.id === S.currentEventId), bs = [...document.querySelectorAll('#choices button')], all = e ? e.choices : [];
      const cost = c => { const d = PT6_DATA.deals.includes(e.id) && c.chance && c.chance.ok.fx; const v = Number((d || c.fx || {}).valis) || 0; return v < 0 ? Math.abs(b2fChildShare('valis', v)) : 0; };
      const shown = e && bs.length ? visibleChoices(e) : [];
      return { id: S.currentEventId || null, age: S.age, lv: S.level || 0, feat: S.feat || 0, valis: S.valis, easy: !!e && S.level >= 4 && ['upper', 'middle'].includes(W15_PLACE[e.id]) && JSON.stringify(e).includes('"feat":'),
        hint: bs.some(b => /위업/.test(b.dataset.hint || b.textContent)), n: bs.length, nShown: shown.length, hidden: e ? all.filter(c => choiceVerdict(c, e).reason === 'money_short').length : 0,
        poor: e && !PT6_DATA.exempt.includes(e.id) && !pt6HomePays(S) ? shown.filter(c => cost(c) > Math.max(0, S.valis)).length : 0 };
    }));
    await page.evaluate(() => { document.querySelectorAll('#choices button').forEach(b => b.dataset.old = '1'); });
    await btn.click(); clicks++;
    await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return bs.length === 0 || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 }).catch(() => {});
  }
  steps.forEach((s, i) => { const x = steps[i + 1]; s.gain = x ? x.feat - s.feat : 0; s.up = x ? x.lv > s.lv : false; });
  const end = await page.evaluate(() => ({ cause: S.cause, age: S.age, job: S.job, maxLv: S.maxLevel || 0, done: S.done.length }));
  return { steps, clicks, end };
}
const FP = process.env.PT56_FP_PRINT ? null : 'fbed8cc99838e515';   // 2026-12-29 PT3-E 학구 합친 판(결과가 바뀜) 의도적 시험 변경: 이전 d61abebe50d2d21a. 시드 4개는 그대로 양성
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`환경: ${os.type()} ${os.release()} · Node ${process.version} · Chromium ${browser.version()} · 적재 ${LOAD}`);
  const onDir = copy(true), offDir = copy(false), SEEDS = [145, 39, 182, 93];
  const side = async (dir, seeds) => { const P = await open(browser, dir), lives = []; const g = await P.page.evaluate(() => [PT5_GATES.easyFeat, PT6_GATES.needMoney]); for (const seed of seeds) { await load(P.page, dir); await start(P.page, seed); lives.push({ seed, ...(await playToEnd(P.page)) }); } return { g, lives, errors: P.errors }; };
  const [A1, A2, B] = await Promise.all([side(onDir, SEEDS.slice(0, 2)), side(onDir, SEEDS.slice(2)), side(offDir, SEEDS.slice(0, 2))]);
  const on = A1.lives.concat(A2.lives), S1 = on.flatMap(l => l.steps.map(s => ({ seed: l.seed, ...s }))), S0 = B.lives.flatMap(l => l.steps.map(s => ({ seed: l.seed, ...s })));
  const easy = S1.filter(s => s.easy), easyOff = S0.filter(s => s.easy), hid = S1.filter(s => s.hidden > 0);
  check('PT56B-1 [켠 사본] 두 관문 켬 / [끈 사본] 둘 다 꺼짐', JSON.stringify([A1.g, A2.g, B.g]) === '[[true,true],[true,true],[false,false]]');
  check('PT56B-2 [실제 화면 조작] 켠 사본 4생애 · 끈 사본 2생애 모두 끝까지', on.concat(B.lives).every(l => l.end.cause && l.clicks < 2500), on.concat(B.lives).map(l => [l.seed, l.clicks, l.end.age, l.end.job, l.end.maxLv]));
  check(`PT56B-3 [실제 화면 조작 · 양성] 켠 사본: Lv.4 이상이 상층 · 중층 위업 사건을 ${easy.length}번 만나 위업 증가 0 · 레벨이 올랐다면 이미 쌓아 둔 위업으로만 · 버튼 힌트에 '위업' 없음`, easy.length >= 3 && easy.every(s => s.gain <= 0 && (!s.up || s.feat >= s.lv) && !s.hint), easy.map(s => [s.seed, s.age, s.id, s.lv, s.feat, s.gain, s.up]));
  check(`PT56B-4 [대조] 끈 사본: 같은 종류의 사건 ${easyOff.length}번에 힌트 '위업'이 보임`, easyOff.length >= 1 && easyOff.some(s => s.hint), easyOff.map(s => [s.seed, s.age, s.id, s.lv, s.gain, s.hint]));
  check(`PT56B-5 [관찰] 켠 사본: 돈이 모자란 선택지가 화면에 0개 · 숨긴 사건 ${hid.length}번에도 고를 버튼이 남음`, hid.length >= 3 && S1.every(s => s.poor === 0) && hid.every(s => s.n >= 1 && s.n === s.nShown), hid.map(s => [s.seed, s.age, s.id, s.valis, s.n]));
  check(`PT56B-6 [대조] 끈 사본에서는 돈이 모자란 채 고를 수 있는 선택지가 ${S0.filter(s => s.poor).length}번 보임`, S0.some(s => s.poor > 0));
  check('PT56B-7 페이지 오류 · 콘솔 오류 0(켠 사본 · 끈 사본)', !A1.errors.concat(A2.errors, B.errors).length, A1.errors.concat(A2.errors, B.errors).slice(0, 5));
  const fp = require('crypto').createHash('sha256').update(JSON.stringify(on.concat(B.lives).map(l => [l.seed, l.end, l.steps.map(s => [s.id, s.age, s.valis, s.feat])]))).digest('hex').slice(0, 16);
  if (FP) check('PT56B-8 생애 지문이 기록한 값과 같음(file · inline 공통)', fp === FP, fp); else console.log('FP ' + fp);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (pt56_on_browser_${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
