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
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.copyFileSync(path.join(root, 'av.js'), path.join(dir, 'av.js')); fs.symlinkSync(path.join(root, 'assets'), path.join(dir, 'assets'), 'junction');   // 2026-12-23 소재 연결(junction: Windows 관리자 권한 없이도 됨, Linux 는 무시): 사본에도 av.js · 소재(링크)를 둬 없는 파일 오류(콘솔)가 나지 않게(의도적 시험 변경)
  fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
  const p = path.join(dir, 'script.js'), s = fs.readFileSync(p, 'utf8');
  const cur = (s.match(/const B2_GATES = \{[^}]*\};/g) || []);   // 2026-12-08 활성화 뒤 의도적 시험 변경: 디스크 줄(4개 켬)을 읽어 초점만 켠 사본으로 바꾼다
  if (cur.length !== 1) throw new Error('관문 줄 1회 일치 아님: ' + cur.length);
  let t = s.replace(cur[0], ON); for (const [, a, b] of require('./lib_pt3_gates.js').PT3E_OFF) t = t.replace(a, b);   // 2026-12-25 PT3-E 활성화(루카 결정 카드 '권장값 그대로 켜기') 의도적 시험 변경: 학구는 진학 카드(b2_school)가 있어야 하므로 school 을 끈 사본에서는 학구도 끈다
  fs.writeFileSync(p, t);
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
  let page = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(dir), { waitUntil: 'load' }); else await page.goto('file://' + dir + '/index.html');
  const gate = await page.evaluate(() => JSON.stringify(B2_GATES));
  check(`B2FB-0 [${LOAD}] 켠 사본: 초점 관문만 켜짐`, gate === JSON.stringify({ market: false, school: false, treatment: false, focus: true }), gate);
  await page.fill('#life-seed', '4');
  await page.click('#btn-start');   // [실제 화면 조작] 환생하기
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
  // 1. 표시 — QA1b 뒤로는 0세 화면에서 칸이 꺼져 있으므로 [합성 상태] 15세 비모험자를 넣고 화면을 다시 그린다
  await page.evaluate(() => { S.age = 15; S.job = 'farmer'; renderStats(); });
  const vis = await page.locator('#b2-focus').isVisible();
  const opts = await page.evaluate(() => [...document.querySelectorAll('#b2-focus option')].map(o => o.value + ':' + o.textContent));
  check(`B2FB-1 [실제 화면 + 합성 상태 · ${LOAD}] 초점 선택 상자 보임 · 비모험자 선택지 5개(자동 · 수련 · 일 · 가족 · 휴식) · 기본 자동`, vis && opts.join(',') === 'auto:자동,training:수련,work:일,family:가족,rest:휴식' && (await page.inputValue('#b2-focus')) === 'auto', { vis, opts });
  // 2. 선택 변경 → b2FocusUi (실제 selectOption 은 change 이벤트를 낸다)
  const seen = [];
  for (const v of ['training', 'work', 'family', 'rest', 'auto']) { await page.selectOption('#b2-focus', v); seen.push(await page.evaluate(() => b2FocusUi)); }
  check(`B2FB-2 [실제 화면 조작 · ${LOAD}] 선택을 바꾸면 b2FocusUi 가 그 값`, seen.join(',') === 'training,work,family,rest,auto', seen);
  // 5. 선택 변경 전후 S 불변 · 난수 호출 0 (Math.random 호출 수를 세는 감시를 씌운 뒤 실제 selectOption)
  await page.evaluate(() => { window.__rc = 0; const r = Math.random; Math.random = function () { window.__rc++; return r.apply(this, arguments); }; window.__S0 = JSON.stringify(S); });
  // 자동 진행 타이머가 없도록 자동 결정은 켜지 않는다(첫 선택지 화면에서 멈춰 있음)
  for (const v of ['rest', 'work', 'family', 'auto', 'training']) await page.selectOption('#b2-focus', v);
  const st = await page.evaluate(() => ({ same: JSON.stringify(S) === window.__S0, rc: window.__rc, inS: Object.keys(S).filter(k => /focus/i.test(k)) }));
  check(`B2FB-5 [실제 화면 조작 · ${LOAD}] 선택 5회 변경 전후 S 같음 · S 에 초점 필드 없음 · Math.random 호출 0`, st.same && st.rc === 0 && st.inS.length === 0, st);
  // 3. 휴식 → 던전 사건 ×0.7 ([합성 상태] 20세 모험자)
  await page.evaluate(() => { S.age = 20; S.job = 'adventurer'; renderStats(); });
  await page.selectOption('#b2-focus', 'rest');
  const w = await page.evaluate(() => { const dun = EVENTS.find(e => (EVENT_AREA[e.id] || []).includes('dungeon')); const surf = EVENTS.find(e => !b2FocusCat.get(e.id).size); return { dun: dun.id, surf: surf.id, now: b2FocusNow(), wd: b2FocusWeight(dun), ws: b2FocusWeight(surf) }; });
  check(`B2FB-3 [실제 화면 조작 + 합성 상태 · ${LOAD}] 휴식 선택 → 던전 사건 가중치 ×0.7 · 무관 사건 ×1`, w.now === 'rest' && w.wd === 0.7 && w.ws === 1, w);
  await page.selectOption('#b2-focus', 'auto');
  const wa = await page.evaluate(() => { const dun = EVENTS.find(e => (EVENT_AREA[e.id] || []).includes('dungeon')); return { now: b2FocusNow(), wd: b2FocusWeight(dun) }; });
  check(`B2FB-3b [실제 화면 조작 + 합성 상태 · ${LOAD}] 자동 → 20세 모험자도 초점 없음 · 던전 사건 ×1(B2-C)`, wa.now === null && wa.wd === 1, wa);
  // 4. 비모험자가 던전 선택 → 던전 사건 자격은 기존 조건 그대로 없음
  await page.evaluate(() => { S.job = 'farmer'; renderStats(); });
  const el = await page.evaluate(() => { const ds = EVENTS.filter(e => (EVENT_AREA[e.id] || []).includes('dungeon')); return { n: ds.length, eligible: ds.filter(e => match(e.cond || {}, e)).map(e => e.id), hasOpt: [...document.querySelectorAll('#b2-focus option')].some(o => o.value === 'dungeon'), now: b2FocusNow(), w: b2FocusWeight(ds[0]) }; });
  check(`B2FB-4 [실제 화면 조작 + 합성 상태 · ${LOAD}] 비모험자 → 던전 선택지 없음 · 던전 사건 자격 0개 · 초점 없음`, el.n > 0 && el.eligible.length === 0 && !el.hasOpt && el.now === null && el.w === 1, el);
  // ── QA1b(ChatGPT B2 재검수 2026-12-07): 연도 · 생애 범위 · 직업별 선택지 ──
  // 새 생애를 시드 4로 실제로 시작 — 새 페이지를 연다(위 합성 상태를 버림. inline 은 같은 창에 다시 쓰면 전역 선언이 겹치므로 새 페이지가 필요)
  page = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(dir), { waitUntil: 'load' }); else await page.goto('file://' + dir + '/index.html');
  await page.evaluate(() => {   // 감시: 사건 추첨 때마다 (나이, 초점) 기록 · Math.random 호출 수 (S 밖)
    window.__draws = []; const w = b2FocusWeight; window.b2FocusWeight = function (e) { const r = w(e); const k = S.age + ':' + b2FocusNow(); if (window.__draws[window.__draws.length - 1] !== k) window.__draws.push(k); return r; };
    window.__rc = 0; const r = Math.random; Math.random = function () { window.__rc++; return r.apply(this, arguments); };
  });
  await page.fill('#life-seed', '4'); await page.click('#btn-start');
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
  const clickFirst = async () => {   // 첫 버튼을 실제로 누르고, 새 버튼이 뜨거나 결과 화면이 될 때까지 기다린다
    await page.evaluate(() => document.querySelectorAll('#choices button').forEach(b => b.setAttribute('data-old', '1')));
    await page.locator('#choices button').first().click();
    await page.waitForFunction(() => [...document.querySelectorAll('#choices button')].some(b => !b.hasAttribute('data-old')) || document.getElementById('screen-result').classList.contains('active'), null, { timeout: 60000 });
  };
  // QA1b-1 [실제 진행] 11세 전에는 꺼짐, 지금 나이 11세(다가오는 해 12세)부터 켜짐
  const seenAges = [];
  for (let i = 0; i < 40; i++) {
    const st = await page.evaluate(() => ({ age: S.age, dis: document.getElementById('b2-focus').disabled, job: S.job, res: document.getElementById('screen-result').classList.contains('active') }));
    if (st.res) break; seenAges.push(st);
    if (st.age >= 11) break;
    await clickFirst();
  }
  const last = seenAges[seenAges.length - 1] || {};
  check(`B2FB-Q1 [실제 진행 · ${LOAD}] 10세 이하 화면에서는 초점 칸 꺼짐 · 11세(다가오는 12세) 화면에서 켜짐`, seenAges.filter(x => x.age <= 10).every(x => x.dis) && last.age >= 11 && last.dis === false, seenAges);
  // QA1b-5 [실제 진행] 비모험자(아이) 선택지
  const optsChild = await page.evaluate(() => [...document.querySelectorAll('#b2-focus option')].map(o => o.value).join());
  check(`B2FB-Q5a [실제 진행 · ${LOAD}] 비모험자 선택지 = 자동 · 수련 · 일 · 가족 · 휴식(던전 없음)`, optsChild === 'auto,training,work,family,rest' && last.job !== 'adventurer', { optsChild, job: last.job });
  // QA1b-2 · 3 [실제 화면 조작 + 실제 진행] 고른 초점은 다가오는 해 추첨에만, 그 뒤 자동
  const S0 = await page.evaluate(() => JSON.stringify(S)), rc0 = await page.evaluate(() => window.__rc);
  await page.selectOption('#b2-focus', 'training');
  const afterSel = await page.evaluate(() => ({ same: JSON.stringify(S) === window.__S0b, ui: b2FocusUi, age: b2FocusAge, sAge: S.age, Sstr: JSON.stringify(S), rc: window.__rc }));
  check(`B2FB-Q7a [실제 화면 조작 · ${LOAD}] 선택 변경: S 그대로 · Math.random 0 · b2FocusUi = 수련`, afterSel.Sstr === S0 && afterSel.rc === rc0 && afterSel.ui === 'training' && afterSel.age === afterSel.sAge, { ui: afterSel.ui, rc: afterSel.rc - rc0 });
  const selAge = afterSel.sAge;
  await page.evaluate(() => { window.__draws = []; });
  for (let i = 0; i < 6; i++) { await clickFirst(); if (await page.evaluate(a0 => S.age > a0 || document.getElementById('screen-result').classList.contains('active'), selAge)) break; }   // 결과 문구 뒤 '다음' 버튼까지 눌러 해를 넘긴다
  const yr = await page.evaluate(() => ({ draws: window.__draws.slice(), ui: b2FocusUi, val: document.getElementById('b2-focus').value, age: S.age, res: document.getElementById('screen-result').classList.contains('active') }));
  const drawn = yr.draws.map(k => k.split(':'));
  check(`B2FB-Q2 [실제 진행 · ${LOAD}] 11세 화면에서 고른 초점(수련)은 12세 추첨부터 해마다 쓰임(FK-1 2026-12-24 의도적 시험 변경: 예전에는 12세 추첨 한 번만)`, selAge === 11 && drawn.length > 0 && drawn[0][0] === String(selAge + 1) && drawn.every(d => d[1] === 'training'), yr.draws);
  check(`B2FB-Q3 [실제 진행 · ${LOAD}] 해가 넘어간 뒤에도 화면 칸 · b2FocusUi 모두 수련 유지(FK-1)`, yr.ui === 'training' && yr.val === 'training', yr);
  // QA1b-5 · 6 [합성 상태] 모험자 선택지, 직업 변경으로 허용되지 않게 되면 자동
  await page.evaluate(() => { S.job = 'adventurer'; renderStats(); });
  const optsAdv = await page.evaluate(() => [...document.querySelectorAll('#b2-focus option')].map(o => o.value).join());
  check(`B2FB-Q5b [합성 상태 · ${LOAD}] 모험자 선택지 = 자동 · 던전 · 수련 · 휴식 · 가족(일 없음)`, optsAdv === 'auto,dungeon,training,rest,family', optsAdv);
  await page.selectOption('#b2-focus', 'dungeon');
  const before6 = await page.evaluate(() => b2FocusUi);
  await page.evaluate(() => { S.job = 'farmer'; });
  const S6 = await page.evaluate(() => JSON.stringify(S)), rc6 = await page.evaluate(() => window.__rc);
  await page.evaluate(() => renderStats());
  const r6 = await page.evaluate(() => ({ ui: b2FocusUi, val: document.getElementById('b2-focus').value, opts: [...document.querySelectorAll('#b2-focus option')].map(o => o.value).join(), now: b2FocusNow(), Sstr: JSON.stringify(S), rc: window.__rc }));
  check(`B2FB-Q6 [합성 상태 · ${LOAD}] 모험자 던전 선택 뒤 비모험자로 바뀌면 자동으로 초기화 · 선택지 비모험자용`, before6 === 'dungeon' && r6.ui === 'auto' && r6.val === 'auto' && r6.now === null && r6.opts === 'auto,training,work,family,rest', r6);
  check(`B2FB-Q7b [합성 상태 · ${LOAD}] 초기화 과정에서 S 그대로 · Math.random 0`, r6.Sstr === S6 && r6.rc === rc6, { rc: r6.rc - rc6 });
  // QA1c 보완 2 [합성 호출] 게임의 setJob 을 직접 불러 직업을 바꾼다(실제 생애의 직업 변경 사건이 아님). renderStats 를 부르지 않는다
  const jc = await page.evaluate(() => {
    const out = {}; const snap = () => ({ ui: b2FocusUi, val: document.getElementById('b2-focus').value, opts: [...document.querySelectorAll('#b2-focus option')].map(o => o.value).join() });
    S.job = 'adventurer'; renderStats(); b2FocusUi = 'dungeon'; b2FocusAge = S.age; renderStats();
    const rc0 = window.__rc; setJob('farmer'); out.advToFarmer = snap();
    b2FocusUi = 'work'; b2FocusAge = S.age; renderStats(); setJob('adventurer'); out.farmerToAdv = snap();
    b2FocusUi = 'training'; b2FocusAge = S.age; renderStats(); setJob('farmer'); out.keepTraining = snap(); setJob('adventurer'); out.keepTraining2 = snap();
    out.rc = window.__rc - rc0; setJob('farmer'); return out; });   // 아래 Q8 을 위해 비모험자로 되돌림
  check(`B2FB-Q6b [합성 호출 · ${LOAD}] setJob 모험자→비모험자: 던전 즉시 자동 · 칸도 자동 · 선택지 비모험자용(renderStats 없이)`, jc.advToFarmer.ui === 'auto' && jc.advToFarmer.val === 'auto' && jc.advToFarmer.opts === 'auto,training,work,family,rest', jc.advToFarmer);
  check(`B2FB-Q6c [합성 호출 · ${LOAD}] setJob 비모험자→모험자: 일 즉시 자동 · 선택지 모험자용`, jc.farmerToAdv.ui === 'auto' && jc.farmerToAdv.val === 'auto' && jc.farmerToAdv.opts === 'auto,dungeon,training,rest,family', jc.farmerToAdv);
  check(`B2FB-Q6d [합성 호출 · ${LOAD}] 허용되는 수련은 직업이 바뀌어도 유지 · 이 과정 Math.random 0`, jc.keepTraining.ui === 'training' && jc.keepTraining.val === 'training' && jc.keepTraining2.ui === 'training' && jc.rc === 0, jc);
  // QA1b-8 [합성 상태] 비모험자는 던전을 고를 수 없고, 던전 사건 자격도 없음
  const r8 = await page.evaluate(() => { const ds = EVENTS.filter(e => (EVENT_AREA[e.id] || []).includes('dungeon')); return { n: ds.length, eligible: ds.filter(e => match(e.cond || {}, e)).map(e => e.id), hasOpt: [...document.querySelectorAll('#b2-focus option')].some(o => o.value === 'dungeon') }; });
  check(`B2FB-Q8 [합성 상태 · ${LOAD}] 비모험자: 던전 선택지 없음 · 던전 사건 자격 0개`, r8.n > 0 && r8.eligible.length === 0 && !r8.hasOpt, r8);
  // QA1b-4 [실제 화면 조작 · 실제 진행] 다시 환생하기 → 이전 생애의 선택이 남지 않음
  await page.evaluate(() => { S.job = 'adventurer'; renderStats(); });
  await page.selectOption('#b2-focus', 'rest');
  const pre4 = await page.evaluate(() => b2FocusUi);
  await page.evaluate(() => { S.hp = -9999; });   // [합성 상태] 생애를 끝내기 위해 hp 를 넣음
  for (let i = 0; i < 5; i++) { if (await page.evaluate(() => document.getElementById('screen-result').classList.contains('active'))) break; await page.locator('#choices button').first().click().catch(() => {}); await page.waitForTimeout(300); }
  const ended = await page.evaluate(() => document.getElementById('screen-result').classList.contains('active'));
  await page.click('#btn-retry');
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0 || document.getElementById('screen-start').classList.contains('active'), null, { timeout: 60000 });
  if (await page.evaluate(() => !!document.getElementById('screen-start') && document.getElementById('screen-start').classList.contains('active'))) { await page.click('#btn-start'); await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 }); }
  const r4 = await page.evaluate(() => ({ ui: b2FocusUi, age: b2FocusAge, val: document.getElementById('b2-focus').value, sAge: S.age }));
  check(`B2FB-Q4 [실제 화면 조작 · ${LOAD}] 다시 환생하기로 새 생애 → 이전 선택(휴식) 남지 않음`, pre4 === 'rest' && ended && r4.ui === 'auto' && r4.age === null && r4.val === 'auto', { pre4, ended, r4 });
  check(`B2FB-6 [${LOAD}] 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors);
  await browser.close();
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (b2_focus_browser_test ${LOAD})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
