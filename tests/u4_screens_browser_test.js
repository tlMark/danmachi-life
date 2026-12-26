// U4 시작 · 탄생 · 끝 화면 확인(실제 Chromium, Mock DOM 아님) — 화면 개편안 r1 §4.3~§4.5 · §5(루카 결정 카드 2026-12-12 "U1~U4 차례로 진행", 2026-12-13 "U3·U4 끝나고 병합").
// 표시 전용: style.css U4 묶음 + script.js 파일 끝 u4RenderBirth · u4RenderResult(endLife 의 그리기 줄 끝에 같은 줄 호출 1개, u2RenderPanel 끝 호출 1줄).
// 표기: [정적] 소스 검사 · [실제 진행] 시작 화면 → 환생하기 → 첫 선택지를 눌러 생애 끝까지 → 다시 환생하기.
// 사용: node tests/u4_screens_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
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
const SECTIONS = ['result-content', 'life-map', 'b1b-heavy', 'b1b-seed', 'b1b-result', 'b1b-source', 'pt-feedback'];

(async () => {
  const src = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
  const i0 = src.indexOf('// ── U4 시작 · 탄생 · 끝 화면(2026-12-13');
  // W-4(2026-12-15) 묶음은 관문 켜짐에서 S.w4Known 을 쓰므로 자기 정적 검사(w4_magic_test W4-0f)로 따로 본다 — 이 검사는 W-4 표지 앞까지(의도적 시험 변경).
  const iW4 = src.indexOf('// ── W-4 마법 · 스킬 개별 목록');
  const block = i0 >= 0 ? src.slice(i0, iW4 > i0 ? iW4 : undefined) : '';
  check('U4-1 [정적] U4 묶음이 파일 끝(U3 묶음 뒤)에 있음 · 난수 낱말 없음', i0 > src.indexOf('// ── U3 기록 · 결정(2026-12-13') && !/Math\.random/.test(block) && !/\brng\w*\(/.test(block), i0);
  check('U4-2 [정적] U4 묶음은 S 에 대입하지 않음', !/\bS\.[A-Za-z_$][\w$.]*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(block) && !/delete\s+S\./.test(block) && !/\bS\s*=(?!=)/.test(block));
  let base = null; try { base = execFileSync('git', ['-C', path.join(__dirname, '..'), 'show', 'ca006ab:script.js'], { encoding: 'utf8', maxBuffer: 64 << 20 }); } catch (_) {}
  const ADD = " if (typeof u4RenderResult === 'function') u4RenderResult(S);";
  const e1 = fnText(src, 'endLife');
  check('U4-3 [정적] endLife 는 main ca006ab 와 같고 그리기 줄 끝 같은 줄 호출 1개만 더함(줄 수 같음)', !!base && !!e1 && e1.split(ADD).length === 2 && e1.replace(ADD, '') === fnText(base, 'endLife') && e1.split('\n').length === fnText(base, 'endLife').split('\n').length, !!base);
  let idx0 = null; try { idx0 = execFileSync('git', ['-C', path.join(__dirname, '..'), 'show', '7e93999:index.html'], { encoding: 'utf8' }); } catch (_) {}
  const { stripPt2Index } = require('./lib_pt2_approved.js');   // 2026-12-20 PT-2(루카 카드) 막대 id 추가만 되돌려 비교(의도적 시험 변경)
  check('U4-4 [정적] index.html 은 U2 통과판(7e93999)과 같음(시작 · 끝 화면 요소 · id · 순서 무변경, PT-2 · LT-R2 · 소재 연결 · UI-2 승인 변경만 되돌림)', !!idx0 && idx0 === require('./lib_av_approved.js').stripAvIndex(require('./lib_lt_r2_approved.js').stripLtIndex(stripPt2Index(require('./lib_ui2_approved.js').stripUi2Index(fs.readFileSync(path.join(root, 'index.html'), 'utf8'))))));   // 2026-12-21 LT-R2 script 한 줄도 되돌려 비교(의도적 시험 변경)

  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD} seed=${LIFE_SEED}`);
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    const tag = `${w}px`;
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
    await page.evaluate(() => { try { localStorage.clear(); } catch (_) {} renderB1bStart(); });
    const st0 = await page.evaluate(() => ({ disp: getComputedStyle(document.getElementById('screen-start')).display, empty: !document.getElementById('b1b-start').textContent.trim() }));
    check(`U4-5 ${tag} 시작 화면: 지난 생애가 없으면 한 열(격자 아님)`, st0.empty && st0.disp === 'block', st0);
    // AL-1 줄 맞추기(2026-12-23): 입력 칸 · 설정 줄의 왼쪽/오른쪽 끝, 같은 줄의 이름표와 '?' 높이, 이름표 한 줄 [합성 아님 — 시작 화면 그대로]
    const al = await page.evaluate(() => {
      const R = e => e.getBoundingClientRect(), mid = r => (r.top + r.bottom) / 2, start = document.getElementById('screen-start');
      const blocks = [document.getElementById('player-name'), document.getElementById('birth-origin').closest('label'), start.querySelector('.help-row'), ...start.querySelectorAll('.opt-row')].map(R);
      const rows = [...start.querySelectorAll('.opt-row')].filter(r => r.querySelector('.help')).map(r => ({ dy: Math.abs(mid(R(r.querySelector('label'))) - mid(R(r.querySelector('.help')))), q: R(r.querySelector('.help')).right, h: R(r.querySelector('label')).height }));
      return { left: blocks.map(b => Math.round(b.left)), right: blocks.map(b => Math.round(b.right)), rows, seedQ: R(start.querySelector('.help-row .help')).right, h1: R(start.querySelector('h1')).height / parseFloat(getComputedStyle(start.querySelector('h1')).fontSize), over: document.documentElement.scrollWidth - innerWidth };
    });
    const same = a => Math.max(...a) - Math.min(...a) <= 1;
    check(`AL-1 ${tag} 시작 화면: 입력 칸 · 설정 줄의 왼쪽 끝 · 오른쪽 끝이 같음`, al.left.length >= 5 && same(al.left) && same(al.right), al);
    check(`AL-2 ${tag} 시작 화면: 이름표와 '?' 의 높이가 같고(1px) '?' 는 한 세로줄, 이름표 · 제목은 한 줄, 가로 넘침 없음`, al.rows.length >= 2 && al.rows.every(r => r.dy <= 1 && r.h < 34) && same([...al.rows.map(r => r.q), al.seedQ]) && al.h1 < 2 && al.over <= 0, al);
    await page.evaluate(() => { const r = document.getElementById('reflect-show'); if (r.checked) r.click(); });
    const start = async () => {
      await page.fill('#player-name', '벨'); await page.fill('#life-seed', LIFE_SEED);
      await page.click('#btn-start');
      await page.waitForFunction(() => !document.getElementById('screen-play').classList.contains('hidden'), null, { timeout: 10000 });
      await page.waitForSelector('#choices button');
    };
    await start();
    // 탄생 기록 카드
    const readBirth = () => page.evaluate(() => {
      const c = document.getElementById('u4-birth'); const rows = {};
      if (c) c.querySelectorAll('.u4-kv').forEach(r => { rows[r.querySelector('.k').textContent] = r.querySelector('.v').textContent; });
      const fam = (S.relations || []).filter(r => r && r.alive !== false);
      return { vis: !!c && getComputedStyle(c).display !== 'none' && c.getBoundingClientRect().height > 0, btns: c ? c.querySelectorAll('button').length : -1, name: c && (c.querySelector('.u4-birth-n') || {}).textContent, rows,
        want: { 종족: GameCore.Lineage.raceLabel(S), '태어난 곳': S.origin.label, 가족: fam.length ? bondListLines({ relations: fam }).slice(0, 6).join(' · ') : '곁에 아무도 없다', 재능: ptTalentKnown() ? (S.talent.id === 'none' ? '무재능' : S.talent.label) : '아직 드러나지 않았다', '집안 형편': (B2F_GATES.household && S.household) ? B2F_DATA.tierLabel[S.household.tier] : undefined },
        age: S.age, beforeLog: c && c.nextElementSibling === document.getElementById('log') };
    });
    const b = await readBirth();
    const rowsOk = ['종족', '태어난 곳', '가족', '재능'].every(k => b.rows[k] === b.want[k]) && b.rows['집안 형편'] === b.want['집안 형편'];
    check(`U4-6 ${tag} [실제 진행] 첫 선택 전(${b.age}세): 탄생 기록 카드가 기록 바로 위에 보임 · 버튼 없음(누르는 단계 추가 없음)`, b.vis && b.btns === 0 && b.beforeLog && b.name === '벨', b);
    check(`U4-7 ${tag} 탄생 카드 내용 = S 의 0세 사실(종족 · 태어난 곳 · 집안 형편 · 가족 · 재능 공개 규칙)`, rowsOk, { rows: b.rows, want: b.want });
    await page.locator('#choices button').first().click();
    await page.evaluate(() => renderStats());
    const b2 = await readBirth();
    check(`U4-8 ${tag} 첫 선택을 누르면 카드 숨김 · 다시 그려도 숨김 유지`, !b2.vis, b2);
    // 생애 끝까지
    let ages = 0;
    for (let i = 0; i < 3000; i++) {
      if (!(await page.evaluate(() => document.getElementById('screen-result').classList.contains('hidden')))) break;
      const n = await page.locator('#choices button').count();
      if (!n) { await page.waitForTimeout(30); continue; }
      await page.locator('#choices button').first().click(); ages++;
    }
    const end = await page.evaluate((SECTIONS) => {
      const scr = document.getElementById('screen-result'), t = document.getElementById('u4-tomb');
      const keys = [...document.querySelectorAll('#u4-tomb .u4-key')].map(k => [k.querySelector('.k').textContent, k.querySelector('b').textContent]);
      const lt = lifeTexture(S);
      return { shown: !scr.classList.contains('hidden'), name: t && t.querySelector('.u4-tomb-name').textContent, sub: t && t.querySelector('.u4-tomb-sub').textContent,
        wantSub: `${S.gender === 'female' ? '여성 · ' : S.gender === 'male' ? '남성 · ' : ''}${S.origin.label} 출신 ${GameCore.Lineage.raceLabel(S)} · 향년 ${S.age}세${S.phase + 2 <= S.age ? ` (체감 ${S.phase}세)` : ''}`,
        cause: t && t.querySelector('.u4-tomb-cause').textContent, wantCause: heavyCause(S.cause),
        alias: !!(t && t.querySelector('.u4-tomb-alias')), wantAlias: hasAliasValue(S.alias),
        keys, wantKeys: [['최고 레벨', (S.maxLevel || 0) >= 1 ? 'Lv.' + S.maxLevel : '팔나 없음'], ['인연', String(S.bond)], ['발리스', String(S.valis)], ['삶의 결', lt ? lt.label : '—']],
        tabs: [...document.querySelectorAll('#u4-tabs .u4-tab')].map(b => b.dataset.tab), on: [...document.querySelectorAll('#u4-tabs .u4-tab.on')].map(b => b.dataset.tab),
        nonEmpty: SECTIONS.filter(id => document.getElementById(id).textContent.trim()), allVis: SECTIONS.filter(id => document.getElementById(id).textContent.trim()).every(id => getComputedStyle(document.getElementById(id)).display !== 'none'),
        rc: document.getElementById('result-content').innerText, order: [...scr.children].map(c => c.id || c.tagName) };
    }, SECTIONS);
    check(`U4-9 ${tag} [실제 진행] 생애 끝(${ages}번 클릭): 끝 화면 · 묘비(이름 · 출신 · 향년 · 마지막 사유 · 이명 있을 때만)`, end.shown && end.name === '벨' && end.sub === end.wantSub && end.cause === end.wantCause && end.alias === end.wantAlias, end);
    check(`U4-10 ${tag} 핵심 4칸 = S(최고 레벨 · 인연 · 발리스 · 삶의 결)`, JSON.stringify(end.keys) === JSON.stringify(end.wantKeys), [end.keys, end.wantKeys]);
    check(`U4-11 ${tag} 탭: 기본 '전체' 켜짐 · 내용 있는 칸만 탭 · 모든 칸 보임 · 기존 칸 순서 유지`, end.on.length === 1 && end.on[0] === 'all' && end.allVis && end.tabs[0] === 'all' && end.tabs.length >= 4 && end.order.filter(x => x !== 'w15-death').join(',').includes('result-content,life-map,b1b-heavy,b1b-seed,b1b-result,b1b-source,pt-feedback,btn-retry') && end.order.join(',').includes('result-content,w15-death,life-map'), end);   // 2026-12-18 W15 활성화(루카 카드) 의도적 시험 변경: 사망 기록 칸(w15-death)이 인생 지도 앞에 들어옴 — 나머지 기존 칸 순서는 그대로
    await page.click('#u4-tabs .u4-tab[data-tab="map"]');
    const m = await page.evaluate((SECTIONS) => ({ vis: SECTIONS.filter(id => getComputedStyle(document.getElementById(id)).display !== 'none'), tomb: getComputedStyle(document.getElementById('u4-tomb')).display !== 'none', on: [...document.querySelectorAll('#u4-tabs .u4-tab.on')].map(b => b.dataset.tab), retry: getComputedStyle(document.getElementById('btn-retry')).display !== 'none' }), SECTIONS);
    check(`U4-12 ${tag} '인생 지도' 탭: 인생 지도 칸만 보임 · 묘비 · 다시 환생하기 버튼은 그대로`, JSON.stringify(m.vis) === '["life-map"]' && m.tomb && m.retry && m.on[0] === 'map', m);
    await page.click('#u4-tabs .u4-tab[data-tab="all"]');
    const back = await page.evaluate((SECTIONS) => ({ allVis: SECTIONS.filter(id => document.getElementById(id).textContent.trim()).every(id => getComputedStyle(document.getElementById(id)).display !== 'none'), rc: document.getElementById('result-content').innerText }), SECTIONS);
    check(`U4-13 ${tag} '전체'로 돌아오면 모두 보임 · 요약 글 무변경`, back.allVis && back.rc === end.rc, back.allVis);
    // 다시 환생하기 → 시작 화면 2단(넓은 화면) → 새 생애에 탄생 카드 다시 · 끝 화면 탭 '전체'로 초기화
    await page.click('#u4-tabs .u4-tab[data-tab="seed"]');
    await page.click('#btn-retry');
    // inline(setContent, about:blank)은 브라우저 저장소를 쓸 수 없어 추모관이 비어 있다 → 그때는 한 열이 맞다(환경 차이, 화면 결함 아님)
    const st1 = await page.evaluate(() => { let store = false; try { localStorage.setItem('u4.t', '1'); localStorage.removeItem('u4.t'); store = true; } catch (_) {} const s = document.getElementById('screen-start'), r = id => document.getElementById(id).getBoundingClientRect(); return { store, disp: getComputedStyle(s).display, has: !!document.getElementById('b1b-start').textContent.trim(), right: r('b1b-start').left >= r('btn-start').right - 1, below: r('b1b-start').top >= r('btn-start').bottom - 1, ov: document.documentElement.scrollWidth - window.innerWidth }; });
    const want14 = !st1.store ? (!st1.has && st1.disp === 'block') : (st1.has && (w >= 900 ? st1.disp === 'grid' && st1.right : st1.disp === 'block' && st1.below));
    check(`U4-14 ${tag} 다시 환생하기 → 시작 화면: ${st1.store ? `추모관 요약 있음 · ${w >= 900 ? '오른쪽 열(격자)' : '아래(한 열)'}` : '저장소 없음(inline) → 추모관 비어 한 열'} · 가로 넘침 없음`, want14 && st1.ov <= 0, st1);
    await start();
    const b3 = await readBirth();
    check(`U4-15 ${tag} 새 생애: 탄생 카드 다시 보임`, b3.vis, b3);
    for (let i = 0; i < 3000; i++) {
      if (!(await page.evaluate(() => document.getElementById('screen-result').classList.contains('hidden')))) break;
      const n = await page.locator('#choices button').count();
      if (!n) { await page.waitForTimeout(30); continue; }
      await page.locator('#choices button').first().click();
    }
    const e2 = await page.evaluate((SECTIONS) => ({ on: [...document.querySelectorAll('#u4-tabs .u4-tab.on')].map(b => b.dataset.tab), allVis: SECTIONS.filter(id => document.getElementById(id).textContent.trim()).every(id => getComputedStyle(document.getElementById(id)).display !== 'none'), tombs: document.querySelectorAll('#u4-tomb').length, tabsBoxes: document.querySelectorAll('#u4-tabs').length }), SECTIONS);
    check(`U4-17 ${tag} 앞 생애 끝 화면에서 '시드' 탭을 골라 두었어도 새 생애 끝 화면은 '전체'로 시작 · 묘비 · 탭 줄 하나씩`, e2.on.length === 1 && e2.on[0] === 'all' && e2.allVis && e2.tombs === 1 && e2.tabsBoxes === 1, e2);
    check(`U4-16 ${tag} 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors);
    await ctx.close();
  }
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (u4_screens_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ERROR', e && e.stack || e); console.log('RESULT: FAIL (exception)'); process.exit(1); });
