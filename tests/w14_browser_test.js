// W14 성별 — 실제 Chromium 시험(Mock DOM 아님). 디스크 관문 W14_GATES.gender 는 꺼짐으로 제출.
// 표기: [디스크] 저장소 파일 그대로(꺼짐) · [켠 사본] 임시 폴더에서 관문 줄만 '켬'으로 바꾼 사본 · [실제 화면 조작] 시작 화면 설정 · 시드 칸 · 환생하기 · 첫 선택지 클릭(합성 주입 없음).
// 순서: ① 켠 사본에서 '연인 성별 = 동성'으로 시드 1부터 진행해 연인이 생긴 생애를 W14B_LIVES 개 찾는다 → 출생 문장 · 인물 기록 · 연인 성별 · 묘비 · 이름 확인.
//       ② 같은 시드를 디스크에서 진행 → 결과(나이 · 레벨 · 직업 · 소속 · 사인 · 전투력 · 발리스 · 인연 · 겪은 사건) 같음 = 결과 불변.
// 사용: node tests/w14_browser_test.js — BROWSER_LOAD=file(기본) | inline. W14B_LIVES(기본 2) · W14B_MAXSEED(기본 40). 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const WANT = Number(process.env.W14B_LIVES || 2), MAXSEED = Number(process.env.W14B_MAXSEED || 40);
const NAMES = { female: ['리나', '에르나', '세라', '미라', '아냐', '엘리', '니나', '유나', '클로에', '릴라', '에마', '시엘', '로제', '마야', '실비아'], male: ['알렌', '카일', '노아', '루크', '테오', '레온', '단테', '오린', '하이스', '바르트', '로이', '펠릭스', '도란', '케이', '에반'] };
const LABEL = { female: '여성', male: '남성' }, CHILD = { female: '딸', male: '아들' };
function copyWith(gateOn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'w14b-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-23 소재 연결(junction: Windows 관리자 권한 없이도 됨, Linux 는 무시): 사본에도 av.js · 소재(링크)를 둬 없는 파일 오류(콘솔)가 나지 않게(의도적 시험 변경)
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  const p = path.join(dir, 'script.js'); let s = fs.readFileSync(p, 'utf8');
  const m = s.match(/const W14_GATES = \{[^}]*\};/g) || []; if (m.length !== 1) throw new Error('W14 관문 줄 일치 1회 아님');
  s = s.replace(m[0], `const W14_GATES = { gender: ${gateOn} };`); fs.writeFileSync(p, s);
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
async function start(page, seed, pref) {
  await page.evaluate(() => { document.getElementById('auto').checked = false; const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); const n = document.getElementById('player-name'); if (n) n.value = ''; });
  if (pref !== undefined) await page.selectOption('#w14-partner', pref);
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
const result = page => page.evaluate(() => ({ k: JSON.stringify([S.age, S.level, S.job, S.familia ? S.familia.id : null, S.cause, S.power, S.valis, S.bond, S.done]),
  dead: !!S.cause, gender: S.gender === undefined ? 'undef' : S.gender, race: S.race.id, name: playerName,
  partners: (S.relations || []).filter(r => r.subType === 'romance_candidate').map(r => r.gender || null),
  kids: (S.relations || []).filter(r => r.subType === 'child').map(r => [r.gender || null, r.name]),
  log: (document.getElementById('log') || {}).innerText || '', tomb: ((document.querySelector('#u4-tomb .u4-tomb-sub') || {}).innerText) || '',
  side: ((document.querySelector('#u2-panel .u2-sub') || {}).innerText) || '' }));
(async () => {
  const on = copyWith(true), off = copyWith(false);   // 2026-12-17 활성화: 디스크 = 켜짐, '꺼짐' 대조는 끈 사본
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} os=${os.type()} ${os.release()} load=${LOAD} on=${on}`);
  {   // [디스크] 관문 꺼짐: 설정 칸 없음
    const { page, errors } = await open(browser, root);
    const d = await page.evaluate(() => ({ gate: W14_GATES.gender, sel: !!document.getElementById('w14-partner') }));
    check(`WB-0 [디스크 · ${LOAD}] W14_GATES.gender = true(2026-12-17 활성화) · '연인 성별' 칸 있음 · 오류 0`, d.gate === true && d.sel && errors.length === 0, { d, errors });
    await page.context().close();
    const O = await open(browser, off);
    const o = await O.page.evaluate(() => ({ gate: W14_GATES.gender, sel: !!document.getElementById('w14-partner') }));
    check(`WB-0b [끈 사본 · ${LOAD}] W14_GATES.gender = false · '연인 성별' 칸 없음 · 오류 0`, o.gate === false && !o.sel && O.errors.length === 0, { o, e: O.errors });
    await O.page.context().close();
  }
  {   // [켠 사본] 설정 칸 · 저장 · 도움말
    const { page, errors } = await open(browser, on);
    const a = await page.evaluate(() => { const s = document.getElementById('w14-partner'), row = s && s.closest('.opt-row'), h = row && row.querySelector('.help'), prev = row && row.previousElementSibling;
      return { sel: !!s, value: s && s.value, opts: s ? [...s.options].map(o => o.textContent) : [], label: row ? row.innerText : '', after: !!(prev && prev.querySelector('#heavy-skip, #heavy-soft')), tip: h ? h.getAttribute('data-tip') : '' }; });
    check(`WB-1 [켠 사본 · ${LOAD}] 시작 화면 '연인 성별' 칸(상관없음 · 이성 · 동성, 기본 상관없음) · 장면 설정 다음 줄 · 도움말에 결과 불변 · 아마조네스 안내`, a.sel && a.value === 'any' && JSON.stringify(a.opts) === JSON.stringify(['상관없음', '이성', '동성']) && a.after && /결과는 바뀌지 않습니다/.test(a.tip) && /아마조네스/.test(a.tip), a);
    await page.selectOption('#w14-partner', 'same');
    const st = await page.evaluate(() => { try { return localStorage.getItem('danmachi.partnerGender'); } catch (_) { return 'denied'; } }), mem = await page.evaluate(() => w14StoredPref());
    let kept = null;
    if (LOAD === 'file') { await page.reload(); kept = await page.evaluate(() => document.getElementById('w14-partner').value); }
    check(`WB-2 [켠 사본 · 실제 화면 조작 · ${LOAD}] '동성'을 고르면 설정 값 same · ${LOAD === 'file' ? '저장 · 다시 열어도 same' : '저장소 접근 거부여도 메모리 값으로 동작'}`, mem === 'same' && (LOAD === 'file' ? st === 'same' && kept === 'same' : st === 'denied' || st === 'same'), { st, mem, kept });
    console.log(`INFO WB-2 ${LOAD} 저장소=${st} 메모리=${mem} 다시 연 뒤=${kept}`);
    check(`WB-3 [켠 사본 · ${LOAD}] 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors.slice(0, 3));
    await page.context().close();
  }
  const found = [];
  const both = () => found.some(f => f.y.gender === 'female') && found.some(f => f.y.gender === 'male');
  for (let seed = 1; seed <= MAXSEED && !(found.length >= WANT && both()); seed++) {   // ① 켠 사본 · 동성 설정으로 연인이 생기는 시드 찾기
    const Y = await open(browser, on); await start(Y.page, seed, 'same');
    const side0 = await Y.page.evaluate(() => ((document.querySelector('#u2-panel .u2-sub') || {}).innerText) || '');
    await playToEnd(Y.page); await Y.page.waitForTimeout(300);
    const y = await result(Y.page); y.side0 = side0; y.errors = Y.errors.slice(); await Y.page.context().close();
    if (y.partners.length && (found.length < WANT || !found.some(f => f.y.gender === y.gender))) { found.push({ seed, y }); console.log(`INFO 켬 · 동성 시드 ${seed}: ${y.race} ${y.gender} · 이름 ${y.name} · 연인 ${JSON.stringify(y.partners)} · 자녀 ${JSON.stringify(y.kids)} · 묘비 ${JSON.stringify(y.tomb)} · 인물 ${JSON.stringify(y.side0)}`); }
  }
  check(`WB-4 [켠 사본 · 실제 화면 조작 · ${LOAD}] 시드 1 ~ ${MAXSEED} 안에서 연인이 생긴 생애 ${WANT}개 이상 · 여성 · 남성 주인공 모두 찾음(${JSON.stringify(found.map(f => [f.seed, f.y.gender]))})`, found.length >= WANT && both());
  for (const { seed, y } of found) {
    const g = y.gender, ok = g === 'female' || g === 'male';
    check(`WB-5 [켠 사본 · ${LOAD}] 시드 ${seed}: 출생 문장 '${ok ? CHILD[g] : '?'}로 태어났다' · 인물 기록 첫머리 성별 · 묘비 성별 · 무작위 이름이 성별 목록`, ok && y.log.includes(`${CHILD[g]}로 태어났다`) && y.side0.startsWith(LABEL[g] + ' · ') && y.tomb.startsWith(LABEL[g] + ' · ') && NAMES[g].includes(y.name), y);
    check(`WB-6 [켠 사본 · 동성 · ${LOAD}] 시드 ${seed}: 연인 성별 = 주인공 성별 · 자녀는 딸/아들 · 아마조네스면 여성 · 생애 끝까지 · 오류 0`, ok && y.partners.every(p => p === g) && y.kids.every(([kg, nm]) => nm === CHILD[kg]) && (y.race !== 'amazon' || g === 'female') && y.dead && y.errors.length === 0, y);
    const D = await open(browser, off); await start(D.page, seed); await playToEnd(D.page); const d = await result(D.page);
    check(`WB-7 [끈 사본 vs 켠 사본 · 실제 화면 조작 · ${LOAD}] 시드 ${seed}: 결과(나이 · 레벨 · 직업 · 소속 · 사인 · 전투력 · 발리스 · 인연 · 겪은 사건) 같음 · 끈 사본에는 성별 표시 · 필드 없음`, d.k === y.k && d.gender === 'undef' && d.partners.every(p => p === null) && !/여성 · |남성 · /.test(d.tomb + d.side) && D.errors.length === 0, { d: d.k, y: y.k, dg: d.gender, tomb: d.tomb });
    await D.page.context().close();
  }
  await browser.close();
  fs.rmSync(on, { recursive: true, force: true }); fs.rmSync(off, { recursive: true, force: true });
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (w14_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
