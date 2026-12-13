// U3 기록 · 결정 확인(실제 Chromium, Mock DOM 아님) — 화면 개편안 r1 §4.1 · §5(루카 결정 카드 2026-12-12 "U1~U4 차례로 진행", 2026-12-13 "U3·U4 끝나고 병합").
// 표시 전용: style.css U3 묶음(해 묶음 · 결과 줄 → · 레벨업 띠 · 결정 영역 · 효과 꼬리표) + script.js 파일 끝 u3RenderBar(초점 칩 · 지금 있는 곳).
// 표기: [정적] 소스 검사 · [실제 진행] 시작 화면 → 환생하기 → 첫 선택지를 눌러 진행 · [동치] 같은 시드 두 화면에서 칩 / 선택 상자로 같은 초점을 골라 결과 비교.
// 사용: node tests/u3_log_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { execFileSync } = require('child_process');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const LIFE_SEED = process.env.U_LIFE_SEED || '7';
function inlineHtml() {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, s) => '<script>' + fs.readFileSync(path.join(root, s), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };
const fnText = (src, name) => { const i = src.indexOf('function ' + name + '('); if (i < 0) return null; let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } } return null; };

async function openLife(browser, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
  await page.evaluate(() => { const r = document.getElementById('reflect-show'); if (r.checked) r.click(); });
  await page.fill('#player-name', '벨'); await page.fill('#life-seed', LIFE_SEED);
  await page.click('#btn-start');
  await page.waitForFunction(() => !document.getElementById('screen-play').classList.contains('hidden'), null, { timeout: 10000 });
  return { ctx, page, errors };
}
async function playTo(page, target, onTurn) {
  let age = parseInt(await page.textContent('#timebar-age'), 10) || 0;
  for (let i = 0; i < 600 && age < target; i++) {
    const n = await page.locator('#choices button').count();
    if (!n) { await page.waitForTimeout(50); continue; }
    if (onTurn) await onTurn(age, n);
    await page.locator('#choices button').first().click();
    age = parseInt(await page.textContent('#timebar-age'), 10) || 0;
  }
  return age;
}

(async () => {
  const src = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
  const i0 = src.indexOf('// ── U3 기록 · 결정(2026-12-13');
  const block = i0 >= 0 ? src.slice(i0) : '';
  check('U3-1 [정적] U3 묶음이 파일 끝(U2 묶음 뒤)에 있음 · 난수 낱말 없음', i0 > src.indexOf('// ── U2 상태 패널(2026-12-12') && !/Math\.random/.test(block) && !/\brng\w*\(/.test(block), i0);
  check('U3-2 [정적] U3 묶음은 S 에 대입하지 않음', !/\bS\.[A-Za-z_$][\w$.]*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(block) && !/delete\s+S\./.test(block) && !/\bS\s*=(?!=)/.test(block));
  const hooks = src.split('\n').filter(l => l.includes('u3RenderBar()') && !l.includes('function u3RenderBar') && !l.includes('if (typeof u3RenderBar === \'function\') u3RenderBar(); }'));
  check('U3-3 [정적] 호출은 u2RenderPanel 끝 1곳 + 칩 클릭 · 선택 상자 change 뿐(renderStats 등 기존 줄 무변경)', hooks.length === 2 && fnText(src, 'u2RenderPanel').includes("if (typeof u3RenderBar === 'function') u3RenderBar();"), hooks);
  let base = null; try { base = execFileSync('git', ['-C', path.join(__dirname, '..'), 'show', 'ca006ab:script.js'], { encoding: 'utf8', maxBuffer: 64 << 20 }); } catch (_) {}
  if (base) {
    const same = ['say', 'sayDomOnly', 'applyChoiceHint', 'choiceHint', 'b2FocusRefresh', 'showEvent'].map(n => [n, fnText(src, n) === fnText(base, n) && fnText(src, n) !== null]);
    check('U3-4 [정적] 기록 · 선택지 · 초점 함수(say · sayDomOnly · applyChoiceHint · choiceHint · b2FocusRefresh · showEvent)가 main ca006ab 와 같음', same.every(x => x[1]), same);
  } else check('U3-4 [정적] main ca006ab 를 읽지 못함(얕은 복제면 git fetch --unshallow)', false, 'git show 실패');
  const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
  check('U3-5 [정적] style.css U3 묶음 · hints-off 일 때 꼬리표 규칙이 끼어들지 않음(:not(.hints-off))', /U3 기록 · 결정/.test(css) && !/#choices button\.choice\[data-hint\*=/.test(css.replace(/#choices:not\(\.hints-off\) button\.choice/g, '')));

  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD} seed=${LIFE_SEED}`);
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    const tag = `${w}px`;
    const { ctx, page, errors } = await openLife(browser, w, h);
    let tagSeen = { up: 0, down: 0, judge: 0, plain: 0 }, tagBad = [];
    const age = await playTo(page, 22, async () => {
      const r = await page.evaluate(() => [...document.querySelectorAll('#choices button.choice[data-hint]')].map(b => ({ h: b.dataset.hint, bg: getComputedStyle(b, '::after').backgroundColor, c: getComputedStyle(b, '::after').content })));
      for (const x of r) {
        const k = x.h.startsWith('판정') ? (/죽음/.test(x.h) ? 'death' : 'judge') : /죽음/.test(x.h) ? 'death' : /↓/.test(x.h) ? 'down' : /↑/.test(x.h) ? 'up' : 'plain';
        const want = { up: 'rgb(31, 58, 44)', down: 'rgb(58, 42, 26)', judge: 'rgb(46, 37, 64)', death: 'rgb(67, 29, 29)', plain: 'rgb(36, 48, 74)' }[k];
        tagSeen[k] = (tagSeen[k] || 0) + 1; if (x.bg !== want || x.c !== `"${x.h}"`) tagBad.push({ ...x, k, want });
      }
    });
    check(`U3-6 ${tag} [실제 진행] 22세까지 실제 클릭 진행`, age >= 22, age);
    const v = await page.evaluate(() => {
      const log = document.getElementById('log'), kids = [...log.children];
      const withAge = kids.filter(e => e.querySelector(':scope > .age')), plain = kids.filter(e => !e.querySelector(':scope > .age'));
      const r = e => e.getBoundingClientRect();
      const res = kids.filter(e => e.classList.contains('result')), lv = kids.filter(e => e.classList.contains('levelup'));
      return {
        allEntry: kids.every(e => e.classList.contains('entry')), n: kids.length, nHist: (S.logHistory || []).length,
        ageGutter: withAge.length > 0 && withAge.every(e => { const a = e.querySelector('.age'); return r(a).right <= r(e).left + 1; }),
        alignLeft: (() => { const ls = kids.filter(e => !e.classList.contains('result') && !e.classList.contains('reflection')).map(e => Math.round(r(e).left)); return new Set(ls).size === 1; })(),
        resIndent: res.length > 0 && res.every(e => r(e).left > r(withAge[0]).left + 8 && getComputedStyle(e, '::before').content === '"→"'),
        resText: res.every(e => !e.textContent.includes('→') || false),
        sep: withAge.slice(1).every(e => getComputedStyle(e).marginTop === '14px'),
        lv: lv.length, lvBand: lv.every(e => /gradient/.test(getComputedStyle(e).backgroundImage)),
        text: log.innerText.includes('세'),
      };
    });
    check(`U3-7 ${tag} #log 자식은 모두 기존 .entry(줄 · 구분용 요소를 끼우지 않음, ${v.n}개)`, v.allEntry && v.n > 20, v);
    check(`U3-8 ${tag} 해 묶음: 나이(.age)는 본문 왼쪽 칸에, 둘째 해부터 위 간격 14px · 본문 왼쪽 끝 정렬`, v.ageGutter && v.sep && v.alignLeft, v);
    check(`U3-9 ${tag} 결과 줄은 한 단계 더 들여 쓰고 '→' 는 ::before(글에 안 들어감)`, v.resIndent && v.resText, v);
    check(`U3-10 ${tag} 레벨업 줄은 금색 띠(팔나 생애, ${v.lv}개)`, v.lv > 0 && v.lvBand, v);
    check(`U3-11 ${tag} 효과 꼬리표: 글 = data-hint 그대로, 색 = 방향(이득 · 손실 · 판정 · 죽음 · 기타) ${JSON.stringify(tagSeen)}`, tagBad.length === 0 && tagSeen.up > 0, tagBad.slice(0, 3));
    // 결정 영역
    const d = await page.evaluate(() => { const c = document.getElementById('choices'), cs = getComputedStyle(c), bs = [...c.children]; return { has: bs.length, allBtn: bs.every(b => b.tagName === 'BUTTON'), pos: cs.position, border: cs.borderTopStyle, bg: cs.backgroundColor, noHintText: bs.every(b => !b.dataset.hint || !b.textContent.includes(b.dataset.hint)) }; });
    check(`U3-12 ${tag} 결정 영역: 선택지 있을 때 판(테두리 · 배경), 버튼만 자식 · 버튼 글에 꼬리표 글 없음 · 휴대폰은 화면 아래 고정(sticky)`, d.has > 0 && d.allBtn && d.border === 'solid' && d.bg !== 'rgba(0, 0, 0, 0)' && d.noHintText && (w < 900 ? d.pos === 'sticky' : d.pos === 'static'), d);
    // 힌트 끄기 → 꼬리표 사라짐
    await page.evaluate(() => setHintsOff(true));
    const off = await page.evaluate(() => [...document.querySelectorAll('#choices button.choice')].map(b => getComputedStyle(b, '::after').content));
    await page.evaluate(() => setHintsOff(false));
    check(`U3-13 ${tag} 육성 힌트 끄면 꼬리표 없음`, off.length > 0 && off.every(c => c === 'none'), off);
    // 초점 칩 · 지금 있는 곳
    const f = await page.evaluate(() => { const sel = document.getElementById('b2-focus'), bar = document.getElementById('u3-bar'); const chips = [...document.querySelectorAll('#u3-bar .u3-chip')]; return { opts: sel ? [...sel.options].map(o => o.value + ':' + o.textContent) : null, chips: chips.map(c => c.dataset.focus + ':' + c.textContent), on: chips.filter(c => c.classList.contains('on')).map(c => c.dataset.focus), val: sel && sel.value, dis: chips.map(c => c.disabled), selDis: sel && sel.disabled, where: (document.querySelector('#u3-bar .u3-where b') || {}).textContent, wantWhere: S.location && S.location.regionId ? regionName(S.location.regionId) : null, barBeforeLog: bar && bar.nextElementSibling === document.getElementById('log') }; });
    check(`U3-14 ${tag} 초점 칩 = 선택 상자 선택지(값 · 글 · 순서) · 켜진 칩 = 상자 값 · 잠김 같음`, !!f.opts && JSON.stringify(f.opts) === JSON.stringify(f.chips) && f.on.length === 1 && f.on[0] === f.val && f.dis.every(x => x === f.selDis) && f.barBeforeLog, f);
    check(`U3-15 ${tag} 지금 있는 곳 = regionName(S.location.regionId)`, !!f.where && f.where === f.wantWhere, f);
    const pick = f.chips.map(x => x.split(':')[0]).find(x => x !== 'auto' && x !== f.val);
    await page.click(`#u3-bar .u3-chip[data-focus="${pick}"]`);
    const after = await page.evaluate(() => ({ ui: b2FocusUi, sel: document.getElementById('b2-focus').value, on: [...document.querySelectorAll('#u3-bar .u3-chip.on')].map(c => c.dataset.focus) }));
    check(`U3-16 ${tag} 칩 누르면 선택 상자 · b2FocusUi 가 같은 값으로 바뀌고 칩 표시도 따라감(${pick})`, after.ui === pick && after.sel === pick && after.on.length === 1 && after.on[0] === pick, after);
    await page.selectOption('#b2-focus', 'auto');
    const back = await page.evaluate(() => [...document.querySelectorAll('#u3-bar .u3-chip.on')].map(c => c.dataset.focus));
    check(`U3-17 ${tag} 선택 상자로 바꿔도 칩이 따라감`, back.length === 1 && back[0] === 'auto', back);
    if (w < 900) {
      await page.click('.u2-tab[data-tab="status"]');
      const hid = await page.evaluate(() => getComputedStyle(document.getElementById('u3-bar')).display);
      check(`U3-18 ${tag} 휴대폰 스테이터스 탭에서는 칩 줄 숨김`, hid === 'none', hid);
      await page.click('.u2-tab[data-tab="log"]');
    }
    check(`U3-19 ${tag} 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors);
    await ctx.close();
  }
  // [동치] 같은 시드 두 화면: A 는 칩으로, B 는 선택 상자로 12 · 15 · 18세에 같은 초점을 고른 뒤 30세까지 → 기록 · S 같음
  const plan = { 12: 'training', 15: 'work', 18: 'rest' };
  const run = async (how) => {
    const { ctx, page, errors } = await openLife(browser, 1280, 900);
    const done = {};
    await playTo(page, 30, async (age) => {
      if (plan[age] && !done[age]) {
        done[age] = false;
        const ok = await page.evaluate((v) => { const s = document.getElementById('b2-focus'); return !!s && !s.disabled && [...s.options].some(o => o.value === v); }, plan[age]);
        if (ok) { done[age] = plan[age]; if (how === 'chip') await page.click(`#u3-bar .u3-chip[data-focus="${plan[age]}"]`); else await page.selectOption('#b2-focus', plan[age]); }
      }
    });
    const r = await page.evaluate(() => ({ s: JSON.stringify(S), log: document.getElementById('log').innerText, ui: b2FocusUi }));
    await ctx.close(); return { ...r, errors, done };
  };
  const A = await run('chip'), B = await run('select');
  check(`U3-20 [동치] 칩으로 고른 생애 = 선택 상자로 고른 생애(S · 기록 글 같음, 고른 해 ${JSON.stringify(A.done)})`, A.s === B.s && A.log === B.log && Object.values(A.done).filter(Boolean).length >= 2 && JSON.stringify(A.done) === JSON.stringify(B.done) && A.errors.length === 0 && B.errors.length === 0, { sameS: A.s === B.s, sameLog: A.log === B.log, done: A.done });
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (u3_log_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ERROR', e && e.stack || e); console.log('RESULT: FAIL (exception)'); process.exit(1); });
