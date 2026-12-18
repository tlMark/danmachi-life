// U2 상태 패널 확인(실제 Chromium, Mock DOM 아님) — 화면 개편안 r1 §4.1 · §4.2 · §5(루카 결정 카드 2026-12-12 "U1~U4 차례로 진행").
// 표시 전용: script.js 파일 끝 u2RenderPanel(S 읽기만) + renderStats 끝줄에 호출 1개(같은 줄, 줄 수 불변) + style.css.
// 표기: [정적] 소스 검사 · [실제 진행] 시작 화면 → 환생하기(시드 777) → 첫 선택지를 눌러 22세까지 · [합성 호출] u2RenderPanel 을 직접 다시 불러 S 불변 확인.
// 사용: node tests/u2_panel_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
// 생애 시드: 22세까지 첫 선택지로 진행했을 때 팔나를 받는 생애여야 한다(시트 확인용). main ca006ab(W3 · B4 · B2M 활성화, 기준선 b148962) 병합 뒤
// 777 은 22세까지 팔나가 없는 생애가 되어 7 로 바꿨다(2026-12-12 확인: 777 · 20261104 · 4 · 5 · 6 · 8 은 팔나 없음, 1 · 2 · 3 · 7 은 팔나 있음). 화면 코드와 무관한 시험 입력 변경.
const LIFE_SEED = process.env.U_LIFE_SEED || '9';   // 2026-12-18 W15 활성화(루카 카드) 의도적 시험 변경: 시드 7 은 켠 뒤 20세에 이레귤러(w15_irregular)로 사망 → 22세까지 진행하는 화면 시험이 성립하지 않음. 시드 9(22세 생존 · 팔나 있음)로 바꿈. 판정 기준은 그대로. 이전 값 '7'
function inlineHtml() {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, s) => '<script>' + fs.readFileSync(path.join(root, s), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };

(async () => {
  const src = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
  const i0 = src.indexOf('// ── U2 상태 패널(2026-12-12');
  // W-4(2026-12-15) 묶음은 관문 켜짐에서 S.w4Known 을 쓰므로 자기 정적 검사(w4_magic_test W4-0)로 따로 본다 — 이 검사는 W-4 표지 앞까지(의도적 시험 변경).
  const iW4 = src.indexOf('// ── W-4 마법 · 스킬 개별 목록');
  const block = i0 >= 0 ? src.slice(i0, iW4 > i0 ? iW4 : undefined) : '';
  check('U2-1 [정적] U2 묶음이 파일 끝에 있음 · 난수 낱말 없음', i0 > 0 && !/Math\.random/.test(block) && !/\brng\w*\(/.test(block), i0);
  check('U2-2 [정적] U2 묶음은 S 에 대입하지 않음(S.x = · S.x += · delete S.)', !/\bS\.[A-Za-z_$][\w$.]*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(block) && !/delete\s+S\./.test(block) && !/\bS\s*=(?!=)/.test(block));
  const hookLines = src.split('\n').filter(l => l.includes('u2RenderPanel()') && !l.includes('function u2RenderPanel'));
  check('U2-3 [정적] 호출은 renderStats 끝줄(ptRenderTimebar 와 같은 줄) 1곳뿐', hookLines.length === 1 && /ptRenderTimebar\(\); if \(typeof u2RenderPanel === 'function'\) u2RenderPanel\(\);/.test(hookLines[0]), hookLines);

  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD}`);
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
    await page.evaluate(() => { const r = document.getElementById('reflect-show'); if (r.checked) r.click(); });
    await page.fill('#player-name', '벨'); await page.fill('#life-seed', LIFE_SEED);
    await page.click('#btn-start');
    await page.waitForFunction(() => !document.getElementById('screen-play').classList.contains('hidden'), null, { timeout: 10000 });
    const tag = `${w}px`;
    // 0세: 팔나 전 빈 시트
    const s0 = await page.evaluate(() => ({ empty: !!document.querySelector('#u2-panel .u2-sheet.empty'), msg: (document.querySelector('#u2-panel .u2-empty-msg') || {}).textContent || '', falna: hasFalna() }));
    check(`U2-4 ${tag} 0세: 팔나 전 빈 스테이터스 시트 · 안내 문구`, !s0.falna && s0.empty && s0.msg === '아직 등에 은혜가 새겨지지 않았다.', s0);
    let age = 0;
    for (let i = 0; i < 400 && age < 22; i++) {
      const n = await page.locator('#choices button').count();
      if (!n) { await page.waitForTimeout(50); continue; }
      await page.locator('#choices button').first().click();
      age = parseInt(await page.textContent('#timebar-age'), 10) || 0;
    }
    if (w < 900) { await page.click('.u2-tab[data-tab="status"]'); }
    const v = await page.evaluate(() => {
      const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
      const living = (S.relations || []).filter(r => r && r.alive !== false);
      return {
        falna: hasFalna(), lv: levelLabel(), sheetLv: (q('#u2-panel .u2-lv') || {}).textContent || '',
        rows: qa('#u2-panel .u2-abil-row').map(r => [...r.children].slice(0, 3).map(c => c.textContent)),
        want: ABIL.map(([k, n]) => [n, rankOf(S.abil[k]), String(S.abil[k])]),
        name: (q('#u2-panel .u2-name') || {}).textContent, pname: playerName,
        hp: (q('#u2-panel .u2-meter.hp b') || {}).textContent, wantHp: `${Math.round(S.hp)} / ${GameCore.Items.hpCap(S)}`,
        bond: (q('#u2-panel .u2-meter.bond b') || {}).textContent, wantBond: String(S.bond),
        valis: (q('#u2-panel .u2-valis b') || {}).textContent, wantValis: `${S.valis} 발리스`,
        rel: qa('#u2-panel .u2-rel').length, wantRel: Math.min(8, living.length),
        fam: q('#familia').textContent, rels: q('#relations').textContent, inv: q('#inventory').textContent, stats: q('#stats').innerHTML,
        hidden: ['#abil', '#familia', '#relations', '#inventory'].map(s => getComputedStyle(q(s)).display),
        panelVis: getComputedStyle(q('#u2-panel')).display !== 'none', tabsVis: getComputedStyle(q('#u2-tabs')).display !== 'none',
        ov: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    check(`U2-5 ${tag} 22세까지 실제 진행 · 팔나 · 시트 Lv = levelLabel()`, age >= 22 && v.falna && v.sheetLv === v.lv, [age, v.falna, v.sheetLv, v.lv]);
    check(`U2-6 ${tag} 능력치 5줄: 이름 · 랭크 · 숫자가 S.abil · rankOf 와 같음`, JSON.stringify(v.rows) === JSON.stringify(v.want), [v.rows, v.want]);
    check(`U2-7 ${tag} 인물 이름 = 플레이어 이름 · 체력 '현재 / 상한' · 인연 · 발리스 = S`, v.name === v.pname && v.name === '벨' && v.hp === v.wantHp && v.bond === v.wantBond && v.valis === v.wantValis, [v.name, v.hp, v.wantHp, v.bond, v.valis]);
    check(`U2-8 ${tag} 가족 목록 줄 수 = 살아 있는 인연(최대 8)`, v.rel === v.wantRel, [v.rel, v.wantRel]);
    check(`U2-9 ${tag} 기존 글은 그대로 채워짐(종족: · 가족·관계: · 소지품: · 발리스<b>)`, v.fam.startsWith('종족: ') && v.rels.startsWith('가족·관계: ') && v.inv.startsWith('소지품: ') && /발리스<b>\d+<\/b>/.test(v.stats), [v.fam, v.rels, v.inv]);
    check(`U2-10 ${tag} 패널이 있으면 기존 4칸은 화면에서만 숨김`, v.hidden.every(d => d === 'none'), v.hidden);
    check(`U2-11 ${tag} 가로 넘침 없음`, v.ov <= 0, v.ov);
    // [합성 호출] 패널을 다시 그려도 S · 기록이 그대로
    const same = await page.evaluate(() => { const a = JSON.stringify(S), l = document.getElementById('log').innerHTML; u2RenderPanel(); u2RenderPanel(); return a === JSON.stringify(S) && l === document.getElementById('log').innerHTML; });
    check(`U2-12 ${tag} [합성 호출] u2RenderPanel 두 번 → S · 기록 불변`, same);
    if (w >= 900) {
      check(`U2-13 ${tag} 넓은 화면: 탭 숨김 · 패널 보임`, !v.tabsVis && v.panelVis, [v.tabsVis, v.panelVis]);
    } else {
      const st = await page.evaluate(() => ({ panel: getComputedStyle(document.getElementById('u2-panel')).display, log: getComputedStyle(document.getElementById('log')).display, choices: getComputedStyle(document.getElementById('choices')).display, sel: document.querySelector('.u2-tab.on').dataset.tab }));
      check(`U2-13 ${tag} 휴대폰 '스테이터스 · 인물' 탭: 패널 보임 · 기록 숨김 · 선택지는 보임`, v.tabsVis && st.panel !== 'none' && st.log === 'none' && st.choices !== 'none' && st.sel === 'status', st);
      await page.click('.u2-tab[data-tab="log"]');
      const lg = await page.evaluate(() => ({ panel: getComputedStyle(document.getElementById('u2-panel')).display, log: getComputedStyle(document.getElementById('log')).display, sel: document.querySelector('.u2-tab.on').dataset.tab }));
      check(`U2-14 ${tag} '기록' 탭: 패널 숨김 · 기록 보임`, lg.panel === 'none' && lg.log !== 'none' && lg.sel === 'log', lg);
      // 다음 해로 진행해도 탭 상태 유지 · 버튼 클릭 가능
      await page.click('.u2-tab[data-tab="status"]');
      const n = await page.locator('#choices button').count();
      if (n) await page.locator('#choices button').first().click();
      const keep = await page.evaluate(() => document.querySelector('.u2-tab.on').dataset.tab);
      check(`U2-15 ${tag} 스테이터스 탭에서도 선택지 클릭 가능 · 탭 유지`, n > 0 && keep === 'status', [n, keep]);
    }
    check(`U2-16 ${tag} 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors);
    await ctx.close();
  }
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (u2_panel_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ERROR', e && e.stack || e); console.log('RESULT: FAIL (exception)'); process.exit(1); });
