// B1a-1 화면 확인(#27 효과 방향 · #28 육성 힌트 켜기/끄기 · #30 자동 결정 기본 표시). 실제 Chromium 에서 index.html 을 연다(Mock DOM 아님).
// 표기: [합성] 상태를 시험이 만들고 showEvent 로 사건을 띄운다. 실제 생애 결과가 아니다(결과 불변은 tr · lifeDigest · 48k 로 따로 확인).
// 사용: node tests/b1a_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
function inlineHtml() {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, s) => '<script>' + fs.readFileSync(path.join(root, s), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD}`);
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
  const show = id => page.evaluate(id => {
    document.getElementById('auto').checked = false; if (!S || !S.race) startLife();
    document.getElementById('choices').innerHTML = ''; S.pendingFollowup = null; S.currentEventId = null;
    S.job = 'adventurer'; S.valis = 5000; if (S.household) S.household.tier = 'normal';   // 2026-12-25 EL 의도적 시험 변경: 시드 없이 태어나므로 넉넉한 집 아이면 힌트가 '돈은 집에서'가 된다(CI 51795942512) → 집안 형편을 고정
    showEvent(EVENTS.find(e => e.id === id));
    return [...document.querySelectorAll('#choices button.choice')].map(b => ({ t: b.textContent, hint: b.dataset.hint || '', auto: b.dataset.auto || '',
      after: getComputedStyle(b, '::after').content, before: getComputedStyle(b, '::before').content }));
  }, id);
  const st = await page.evaluate(() => ({ el: !!document.getElementById('hint-show'), checked: document.getElementById('hint-show').checked }));
  check('B1B-1 진행 화면 "육성 힌트" 확인란 있음 · 기본 켜짐', st.el && st.checked, st);
  const a = await show('buy_dual_potion');
  check('B1B-2 버튼 글자 = 라벨(힌트가 글자에 섞이지 않음)', a.length === 2 && a[0].t === '비상용으로 듀얼 포션을 대량 구매한다', a.map(x => x.t));
  check('B1B-3 data-hint 가 ::after 로 보임(돈↓ 아이템)', a[0].hint === '돈↓ 아이템' && a[0].after === '"돈↓ 아이템"', a[0]);
  const tx = await page.evaluate(() => S.age);
  await page.click('#hint-show');
  const off = await page.evaluate(() => [...document.querySelectorAll('#choices button.choice')].map(b => getComputedStyle(b, '::after').content));
  check('B1B-4 끄면 ::after 숨김(content none)', off.every(c => c === 'none'), off);
  const saved = await page.evaluate(() => { try { return localStorage.getItem('danmachi.hintsOff'); } catch (_) { return 'ERR'; } });
  check('B1B-5 끈 상태 저장(file:// 은 저장, inline 은 저장 실패해도 동작)', saved === '1' || (LOAD === 'inline' && (saved === null || saved === 'ERR')), saved);
  await page.click('#hint-show');
  const on = await page.evaluate(() => [...document.querySelectorAll('#choices button.choice')].map(b => getComputedStyle(b, '::after').content));
  check('B1B-6 다시 켜면 보임', on[0] === '"돈↓ 아이템"', on);
  const fz = await page.evaluate(() => { const e = EVENTS.find(x => Number.isInteger(x.autoChoice)); return e ? e.id : null; });
  if (fz) {
    const b = await show(fz);
    const def = b.filter(x => x.auto === 'default');
    check('B1B-7 자동 기본 선택 버튼 1개에만 "자동 결정 기본" 표시(::before)', def.length === 1 && def[0].before.includes('자동 결정 기본') && b.filter(x => x.before !== 'none').length === 1, b);
  } else check('B1B-7 autoChoice 사건 없음', false);
  check('B1B-8 표시가 나이 · 상태를 바꾸지 않음(나이 그대로)', tx === await page.evaluate(() => S.age));
  // B1a-2 #7: 속도 · 일시정지(실제 타이머)
  const sp = await page.evaluate(() => ({ sel: document.getElementById('auto-speed').value, btn: document.getElementById('auto-pause').textContent }));
  check('B1B-10 속도 선택 기본 "1"(보통) · 버튼 "일시정지"', sp.sel === '1' && sp.btn === '일시정지', sp);
  await page.evaluate(() => ptSetTimeFlow(true));   // UI-1(2026-12-23, 의도적 시험 변경): 속도 칸은 저절로 넘기기 · 자동 결정을 켰을 때만 보인다
  await page.selectOption('#auto-speed', '0.25');
  check('B1B-11 아주 빠르게 선택 → autoDelay(800) = 200', await page.evaluate(() => autoDelay(800)) === 200);
  const paused = await page.evaluate(async () => {
    window.__n = 0; document.getElementById('auto-pause').click();
    scheduleAuto(() => { window.__n++; }, 40);
    await new Promise(r => setTimeout(r, 120));
    const during = window.__n, btn = document.getElementById('auto-pause').textContent, q = autoPausedQueue.length;
    document.getElementById('auto-pause').click();
    await new Promise(r => setTimeout(r, 60));
    return { during, btn, q, after: window.__n, btn2: document.getElementById('auto-pause').textContent };
  });
  check('B1B-12 일시정지 중 본문 미실행(대기 1) → 계속 누르면 1회 실행', paused.during === 0 && paused.q === 1 && paused.btn === '계속' && paused.after === 1 && paused.btn2 === '일시정지', paused);
  await page.selectOption('#auto-speed', '1');
  await page.evaluate(() => ptSetTimeFlow(false));
  // B1a-3 #25 · #13 · #31: 이름 · 삶의 결 · 인생 지도(실제 화면)
  const life = await page.evaluate(() => {
    document.getElementById('player-name').value = ' 류 ';
    setPlayerName(document.getElementById('player-name').value);
    startLife(); S.cause = '시험(화면 확인)'; S.age = 23; endLife();
    const g = document.querySelector('#life-map .life-map-grid');
    return { first: document.getElementById('result-content').innerText.split('\n')[0], texture: /삶의 결: /.test(document.getElementById('result-content').innerText),
      cells: g ? g.children.length : -1, visible: !!(g && g.offsetParent), w: g ? g.children[0].getBoundingClientRect().width : 0 };
  });
  check('B1B-13 결과 첫 줄 "류의 일생" · 삶의 결 줄', life.first === '류의 일생' && life.texture, life);
  check('B1B-14 인생 지도 24칸(0~23세) 보임 · 칸 크기 > 0', life.cells === 24 && life.visible && life.w > 0, life);
  await page.evaluate(() => { switchScreen('screen-start'); document.getElementById('auto').checked = false; });
  await page.fill('#player-name', '헤스티아');
  await page.click('#btn-start');
  await page.waitForFunction(() => document.getElementById('screen-play').classList.contains('active'), null, { timeout: 10000 });
  const clicked = await page.evaluate(() => playerName);
  check('B1B-15 이름 칸 입력 → 환생하기 클릭 → 이름 반영 · 진행 화면 전환', clicked === '헤스티아', clicked);
  await page.evaluate(() => setPlayerName(''));
  // ChatGPT 1차(2026-12-05) 요청 2: 확률 · 액수 · 내부 상태가 DOM 속성 · 접근성 이름 · 콘솔로 새는지. 모든 사건을 차례로 띄워(합성 표시) 버튼마다 확인한다.
  const audit = await page.evaluate(() => {
    const bad = [], logs = []; const ol = console.log; console.log = (...a) => { logs.push(a.join(' ')); ol.apply(console, a); };
    let buttons = 0;
    for (const e of EVENTS) {
      document.getElementById('choices').innerHTML = ''; S.pendingFollowup = null; S.currentEventId = null;
      for (const ch of e.choices) {
        const b = document.createElement('button'); b.className = 'choice'; b.textContent = ch.label; applyChoiceHint(b, ch);
        document.getElementById('choices').appendChild(b); buttons++;
        const attrs = [...b.attributes].map(a => a.name + '=' + a.value).join(' ');
        const after = getComputedStyle(b, '::after').content;
        const extra = attrs.replace('class=choice', '');
        if (/[0-9]/.test(extra) || /[0-9]/.test(after)) bad.push([e.id, 'digit', extra, after]);
        if (/flag|temperament|falna_|p=|chance|valis|hp\b/i.test(extra + after)) bad.push([e.id, 'key', extra, after]);
        if (b.title) bad.push([e.id, 'title', b.title]);
        if (b.getAttribute('aria-label') || b.getAttribute('aria-description')) bad.push([e.id, 'aria']);
      }
    }
    console.log = ol;
    return { buttons, bad: bad.slice(0, 5), nbad: bad.length, logs: logs.length };
  });
  check('B1B-16 모든 사건 선택지 버튼: 속성 · ::after 에 숫자(확률 · 액수) · 내부 키 이름 없음 · title/aria 추가 없음 · 콘솔 출력 0', audit.buttons > 150 && audit.nbad === 0 && audit.logs === 0, audit);
  const ax = await page.evaluate(() => { document.getElementById('auto').checked = false; document.getElementById('choices').innerHTML = ''; S.job = 'adventurer'; S.valis = 5000; S.pendingFollowup = null; S.currentEventId = null; showEvent(EVENTS.find(e => e.id === 'buy_dual_potion')); return true; });
  const snap = ax && await page.locator('#choices').ariaSnapshot();
  check('B1B-17 접근성 트리(ariaSnapshot): 버튼 이름 = 라벨 + 방향 힌트, 숫자 없음', /비상용으로 듀얼 포션을 대량 구매한다/.test(snap) && !/[0-9]/.test(snap), snap);
  check('B1B-9 페이지 오류 · console.error 0', errors.length === 0, errors);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (b1a_browser_test ${LOAD})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('ERROR ' + (e && e.stack || e)); process.exitCode = 1; });
