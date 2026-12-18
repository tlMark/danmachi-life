// U1 화면 뼈대 확인(실제 Chromium, Mock DOM 아님) — 화면 개편안 r1 §5 · §6(docs/f1d4a/UI_REDESIGN_r1.md, 루카 결정 카드 2026-12-12 "U1~U4 차례로 진행").
// 표시 전용 변경: index.html 감싸는 요소(.play-grid · .play-side · .play-main · .play-opts) + style.css. script.js 무변경.
// 표기: [정적] index.html 문자열 · [실제 진행] 시작 화면 → 환생하기(시드 777) → 첫 선택지를 눌러 22세까지(브라우저 실제 진행).
// 결과 불변은 tr · lifeDigest · 48k 로 따로 확인한다. 이 시험은 배치 · 겹침 · id 보존만 본다.
// 사용: node tests/u1_layout_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
// 생애 시드: 22세까지 첫 선택지로 진행했을 때 팔나를 받는 생애여야 한다(시트 확인용). main ca006ab(W3 · B4 · B2M 활성화, 기준선 b148962) 병합 뒤
// 777 은 22세까지 팔나가 없는 생애가 되어 7 로 바꿨다(2026-12-12 확인: 777 · 20261104 · 4 · 5 · 6 · 8 은 팔나 없음, 1 · 2 · 3 · 7 은 팔나 있음). 화면 코드와 무관한 시험 입력 변경.
const LIFE_SEED = process.env.U_LIFE_SEED || '9';   // 2026-12-18 W15 활성화(루카 카드) 의도적 시험 변경: 시드 7 은 켠 뒤 20세에 이레귤러(w15_irregular)로 사망 → 22세까지 진행하는 화면 시험이 성립하지 않음. 시드 9(22세 생존 · 팔나 있음)로 바꿈. 판정 기준은 그대로. 이전 값 '7'
const SHOT_DIR = process.env.U1_SHOT_DIR || '';   // 지정하면 360 · 390px 맨 아래 화면 사진을 남긴다(검수 제출용)
function inlineHtml() {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, s) => '<script>' + fs.readFileSync(path.join(root, s), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };

// 기존 시험 · 코드가 찾는 id(화면 개편 전 index.html 에 있던 것 전부). 각각 정확히 1개여야 한다.
const IDS = ['screen-start', 'player-name', 'birth-origin', 'life-seed', 'btn-start', 'reflect-show', 'heavy-soft', 'b1b-start',
  'screen-loading', 'screen-play', 'timebar', 'timebar-age', 'time-flow', 'auto-speed', 'auto-pause', 'timebar-progress',
  'stats', 'abil', 'familia', 'relations', 'inventory', 'log', 'choices', 'auto', 'hint-show',
  'screen-result', 'result-content', 'life-map', 'b1b-heavy', 'b1b-seed', 'b1b-result', 'b1b-source', 'pt-feedback', 'btn-retry'];
// 기존 정적 시험이 index.html 에서 찾는 고정 문자열(b1a_speed_test · b1a_life_test · b1a_hint_test 등)
const FIXED = ['<button type="button" id="auto-pause"', '<input type="text" id="player-name" maxlength="12"', 'id="hint-show" checked',
  '<option value="2">느리게</option><option value="1" selected>보통</option><option value="0.5">빠르게</option><option value="0.25">아주 빠르게</option>'];

(async () => {
  // [정적] index.html
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const counts = IDS.map(id => [id, (html.match(new RegExp(`id="${id}"`, 'g')) || []).length]).filter(([, n]) => n !== 1);
  check('U1-1 [정적] 기존 id 34개가 각각 정확히 1개', counts.length === 0, counts);
  const missing = FIXED.filter(f => !html.includes(f));
  check('U1-2 [정적] 기존 시험의 고정 문자열 유지', missing.length === 0, missing);
  const play = html.slice(html.indexOf('id="screen-play"'), html.indexOf('id="screen-result"'));
  const order = ['id="timebar"', 'class="play-grid"', 'class="play-side"', 'id="stats"', 'id="abil"', 'id="familia"', 'id="relations"', 'id="inventory"',
    'class="play-main"', 'id="log"', 'id="choices"', 'class="play-opts"', 'id="auto"', 'id="hint-show"'].map(k => play.indexOf(k));
  check('U1-3 [정적] 진행 화면 요소 순서(시간 막대 → 왼쪽 상태 → 오른쪽 기록 · 선택지 · 설정)', order.every((v, i) => v >= 0 && (i === 0 || v > order[i - 1])), order);
  check('U1-4 [정적] .help 개수 그대로(5개) · .screen 개수 그대로(4개)', (html.match(/class="help"/g) || []).length === 5 && (html.match(/class="screen /g) || []).length === 4,
    [(html.match(/class="help"/g) || []).length, (html.match(/class="screen /g) || []).length]);

  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD}`);
  const logs = {};
  for (const [w, h] of [[360, 740], [390, 844], [820, 1000], [899, 900], [900, 900], [1280, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
    const startOv = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await page.evaluate(() => { const r = document.getElementById('reflect-show'); if (r.checked) r.click(); });   // 성찰 카드로 멈추지 않게(결과에는 영향 없음)
    await page.fill('#player-name', '벨'); await page.fill('#life-seed', LIFE_SEED);
    await page.click('#btn-start');
    await page.waitForFunction(() => !document.getElementById('screen-play').classList.contains('hidden'), null, { timeout: 10000 });
    let age = 0;
    const scan = { one: [0, 0], many: [0, 0], shotOne: false, shotMany: false };   // QA1(2026-12-12) 수정 1: [본 횟수, 겹친 횟수]
    for (let i = 0; i < 400 && age < 22; i++) {
      const n = await page.locator('#choices button').count();
      if (!n) { await page.waitForTimeout(50); continue; }
      // 스크롤 위치 5곳(맨 위 · 1/4 · 1/2 · 3/4 · 맨 아래)에서 저작권 문구와 선택지 버튼 · 설정 줄 좌표 비교
      const hit = await page.evaluate(() => {
        const H = document.documentElement.scrollHeight; let any = false;
        for (const f of [0, 0.25, 0.5, 0.75, 1]) {
          window.scrollTo(0, H * f);
          const c = document.querySelector('.copyright-notice').getBoundingClientRect();
          if ([...document.querySelectorAll('#choices button, .play-opts')].some(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left < c.right && c.left < r.right && r.top < c.bottom && c.top < r.bottom; })) any = true;
        }
        window.scrollTo(0, document.documentElement.scrollHeight);
        return any;
      });
      const k = n === 1 ? 'one' : 'many'; scan[k][0]++; if (hit) scan[k][1]++;
      if (SHOT_DIR && w <= 390 && !scan['shot' + (k === 'one' ? 'One' : 'Many')]) { await page.screenshot({ path: path.join(SHOT_DIR, `u1_bottom_${w}_${k}_${LOAD}.png`) }); scan['shot' + (k === 'one' ? 'One' : 'Many')] = true; }
      await page.locator('#choices button').first().click();   // 실제 클릭(가려져 있으면 Playwright 가 실패시킨다)
      age = parseInt(await page.textContent('#timebar-age'), 10) || 0;
      if (!(await page.evaluate(() => document.getElementById('screen-result').classList.contains('hidden')))) break;
    }
    // U1-9 의 두 열 위치는 맨 위에서 잰다(맨 아래로 스크롤하면 왼쪽 열이 sticky top 76px 에 붙어 오른쪽 열 위치와 달라진다. 병합 뒤 기록이 길어져 드러남)
    const top2 = await page.evaluate(() => { const y = window.scrollY; window.scrollTo(0, 0); const g = s => { const b = document.querySelector(s).getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; }; const o = { side: g('.play-side'), main: g('.play-main') }; window.scrollTo(0, y); return o; });
    const m = await page.evaluate(() => {
      const r = id => { const e = typeof id === 'string' ? document.querySelector(id) : id; if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
      const hit = (a, b) => a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
      const copy = r('.copyright-notice');
      const btnHits = [...document.querySelectorAll('#choices button')].filter(b => hit(r(b), copy)).length;
      const cells = [...document.querySelectorAll('#stats > div')].map(d => r(d));
      const abilShown = getComputedStyle(document.getElementById('abil')).display !== 'none';
      const ab = [...document.querySelectorAll('#abil > div')].map(d => r(d));
      const u2rows = document.querySelectorAll('#u2-panel .u2-abil-row').length;
      const focus = document.getElementById('b2-focus');
      return {
        ov: document.documentElement.scrollWidth - window.innerWidth,
        side: r('.play-side'), main: r('.play-main'), btnHits, cellsN: cells.length,
        cellsOneRow: cells.length > 0 && cells.every(c => Math.abs(c.t - cells[0].t) < 1 && c.w > 20),
        copyPos: getComputedStyle(document.querySelector('.copyright-notice')).position,
        timebarSticky: getComputedStyle(document.getElementById('timebar')).position,
        focusInOpts: !focus || !!focus.closest('.play-opts'),
        log: document.getElementById('log').innerText, falna: hasFalna(), abilShown, u2rows,
        abilOneRow: ab.length === 5 && ab.every(c => Math.abs(c.t - ab[0].t) < 1 && c.w > 20),
      };
    });
    const tag = `${w}px`;
    check(`U1-5 ${tag} 시작 · 진행 화면 가로 넘침 없음`, startOv <= 0 && m.ov <= 0, [startOv, m.ov]);
    check(`U1-6 ${tag} 22세까지 실제 클릭 진행(선택지 버튼이 가려지지 않음)`, age >= 22, age);
    check(`U1-7 ${tag} 저작권 문구는 흐름 안(고정 아님) · 선택지 버튼과 겹치지 않음`, m.copyPos === 'static' && m.btnHits === 0, [m.copyPos, m.btnHits]);
    check(`U1-8 ${tag} 상태 표 5칸이 한 줄(빈칸 없음)`, m.cellsN === 5 && m.cellsOneRow, [m.cellsN, m.cellsOneRow]);
    check(`U1-13 ${tag} 스크롤 위치 5곳 · 선택지 1개(다음 해로)일 때 저작권 문구 겹침 0`, scan.one[0] > 0 && scan.one[1] === 0, scan.one);
    check(`U1-14 ${tag} 스크롤 위치 5곳 · 선택지 2개 이상일 때 저작권 문구 겹침 0`, scan.many[0] > 0 && scan.many[1] === 0, scan.many);
    check(`U1-15 ${tag} 능력치 표(#abil) 5칸 한 줄(보일 때) · U2 패널이 있으면 시트 5줄`, m.falna && (m.abilShown ? m.abilOneRow : m.u2rows === 5), [m.falna, m.abilShown, m.abilOneRow, m.u2rows]);
    if (w >= 900) check(`U1-9 ${tag} 2단: 상태(왼쪽) · 기록(오른쪽)`, top2.side.r <= top2.main.l && Math.abs(top2.side.t - top2.main.t) < 2 && top2.side.w >= 280, [top2.side, top2.main]);
    else check(`U1-9 ${tag} 한 줄: 상태 아래 기록`, m.main.t >= m.side.b - 1, [m.side, m.main]);
    check(`U1-10 ${tag} 시간 막대 sticky 유지 · 올해의 초점 칸은 설정 줄 안`, m.timebarSticky === 'sticky' && m.focusInOpts, [m.timebarSticky, m.focusInOpts]);
    check(`U1-11 ${tag} 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors);
    logs[w] = m.log;
    await ctx.close();
  }
  const ws = Object.keys(logs);
  check('U1-12 화면 폭 4가지에서 같은 시드 · 같은 클릭 → 기록 글 같음', ws.every(w => logs[w] === logs[ws[0]]), ws.map(w => logs[w].length));
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (u1_layout_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ERROR', e && e.stack || e); console.log('RESULT: FAIL (exception)'); process.exit(1); });
