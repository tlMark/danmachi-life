// #14 ● 문구별 출처 표기 확인(실제 Chromium, Mock DOM 아님) — 구현률 r5 QA1 §7 가(루카 결정 카드 2026-12-13 "둘 다(#14 먼저)").
// 표시 전용: script.js 파일 끝 TEXT_SOURCE_GRADES · say / renderB1bSources 감싸기 + style.css 꼬리표 묶음.
// 표기: [정적] 소스 검사 · [실제 진행] 시작 → 첫 선택지를 눌러 생애 끝까지 · [합성] 업적 줄 직접 호출(진행 뒤 한 번).
// 사용: node tests/s14_source_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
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
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note).slice(0, 600) : ''}`); };
// 사용자 결정 · 등록부 일치로 '원작 확정'을 쓸 수 있는 문구(이 밖에 canon 이 생기면 실패 — 근거 없는 원작 확정 방지)
const CANON_ALLOWED = { events: ['god_gone', 'buy_pyonkichi', 'encounter_goliath', 'buy_elemental_cloth', 'buy_dual_potion', 'daedalus_orb'], endings: ['goliath'], items: ['pyonkichi', 'undine_cloth', 'dual_potion'], organizations: [] };

(async () => {
  const src = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
  const i0 = src.indexOf('// ── #14 ● 문구별 출처 표기(2026-12-13');
  const block = i0 >= 0 ? src.slice(i0) : '';
  check('S14-1 [정적] #14 묶음이 파일 끝(U4 묶음 뒤)에 있음 · 난수 낱말 없음', i0 > src.indexOf('// ── U4 시작 · 탄생 · 끝 화면(2026-12-13') && !/Math\.random/.test(block) && !/\brng\w*\(/.test(block));
  check('S14-2 [정적] #14 묶음은 S 에 대입하지 않음 · logHistory 를 건드리지 않음', !/\bS\.[A-Za-z_$][\w$.]*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(block) && !/delete\s+S\./.test(block) && !/\bS\s*=(?!=)/.test(block) && !/logHistory/.test(block));
  const allSrc = fs.readFileSync(path.join(root, 'events.js'), 'utf8') + '\n' + src;
  const evIds = [...new Set([...allSrc.matchAll(/\{ ?id: '([a-z0-9_]+)', w:/g)].map(m => m[1]))];

  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD} seed=${LIFE_SEED}`);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');

  const tbl = await page.evaluate(() => ({ ev: Object.keys(TEXT_SOURCE_GRADES.events), en: Object.keys(TEXT_SOURCE_GRADES.endings), it: Object.keys(TEXT_SOURCE_GRADES.items), org: Object.keys(TEXT_SOURCE_GRADES.organizations),
    gEn: gachaData.endings.map(x => x.id), gIt: gachaData.items.map(x => x.id), gOrg: (Array.isArray(gachaData.organizations) ? gachaData.organizations.map(x => x.id) : Object.keys(gachaData.organizations)),
    grades: [].concat(...['events', 'endings', 'items', 'organizations'].map(k => Object.entries(TEXT_SOURCE_GRADES[k]).map(([id, g]) => [k, id, g[0], g[1]]))), labels: SOURCE_GRADE_LABELS, wrapped: !!say.__s14 && !!renderB1bSources.__s14 }));
  const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  check(`S14-3 [정적] 사건 ${evIds.length}종 모두 등급이 있음 · 표에 없는 사건 id 없음`, same(tbl.ev, evIds), { missing: evIds.filter(x => !tbl.ev.includes(x)), extra: tbl.ev.filter(x => !evIds.includes(x)) });
  check('S14-4 [정적] 업적(결말) · 소지품 · 조직 모두 등급이 있음', same(tbl.en, tbl.gEn) && same(tbl.it, tbl.gIt) && same(tbl.org, tbl.gOrg), tbl);
  const badGrade = tbl.grades.filter(([, , g, b]) => !tbl.labels[g] || typeof b !== 'string' || !b.trim());
  check('S14-5 [정적] 등급 값은 4가지 중 하나 · 근거 글 비어 있지 않음', badGrade.length === 0, badGrade);
  const canonOut = tbl.grades.filter(([k, id, g]) => g === 'canon' && !CANON_ALLOWED[k].includes(id));
  check('S14-6 [정적] 원작 확정은 등록부 일치 · 사용자 제시 항목만(새 원작 확정 없음)', canonOut.length === 0, canonOut);
  check('S14-7 [정적] say · renderB1bSources 가 한 번만 감싸짐', tbl.wrapped);

  await page.evaluate(() => { try { localStorage.clear(); } catch (_) {} const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); });
  await page.fill('#player-name', '벨'); await page.fill('#life-seed', LIFE_SEED);
  await page.click('#btn-start');
  await page.waitForFunction(() => !document.getElementById('screen-play').classList.contains('hidden'), null, { timeout: 10000 });
  let clicks = 0;
  for (let i = 0; i < 3000; i++) {
    if (!(await page.evaluate(() => document.getElementById('screen-result').classList.contains('hidden')))) break;
    const n = await page.locator('#choices button').count();
    if (!n) { await page.waitForTimeout(30); continue; }
    await page.locator('#choices button').first().click(); clicks++;
  }
  const r = await page.evaluate(() => {
    const ents = [...document.querySelectorAll('#log .entry.event')];
    const tagged = ents.filter(e => e.getAttribute('data-src-label')); const untagged = ents.filter(e => !e.getAttribute('data-src-label')).map(e => e.textContent.slice(0, 80));
    const ids = Object.keys(S.eventCounts).filter(k => S.eventCounts[k] > 0);
    const gradeCount = { canon: 0, inferred: 0, unverified: 0, original: 0 }; ids.forEach(id => gradeCount[textSourceOf('events', id).grade]++);
    const after = tagged.slice(0, 5).map(e => ({ c: getComputedStyle(e, '::before').content, l: e.getAttribute('data-src-label'), t: e.getAttribute('title') }));
    const sepOk = tagged.filter(e => e.querySelector(':scope > .age') && !e.classList.contains('u3-same') && e !== document.querySelector('#log .entry')).every(e => getComputedStyle(e, '::after').borderTopStyle === 'solid');
    const leak = ents.filter(e => /원작 확정|게임 고유|미확인|추론/.test(e.textContent)).map(e => e.textContent.slice(0, 80));
    const histLeak = (S.logHistory || []).filter(h => h && /출처:/.test(h.text || '')).length;
    const evHist = (S.logHistory || []).filter(h => h && h.type === 'event').length;
    const box = document.getElementById('b1b-source'); const bt = box ? box.textContent : '';
    const m = bt.match(/겪은 사건 (\d+)종 — 원작 확정 (\d+) · 추론 (\d+) · 미확인 (\d+) · 게임 고유 (\d+)/);
    const nonOrig = ids.filter(id => textSourceOf('events', id).grade !== 'original').length;
    const evLines = (bt.match(/\n?사건 · /g) || []).length;
    return { sepOk, untagged, ents: ents.length, tagged: tagged.length, after, leak, histLeak, evHist, ids: ids.length, gradeCount, m: m ? m.slice(1).map(Number) : null, head: /문구별 출처 — 업적 · 소지품 · 겪은 사건/.test(bt), nonOrig, evLines, age: S.age, done: !document.getElementById('screen-result').classList.contains('hidden') };
  });
  check(`S14-8 [실제 진행] 생애 끝까지(${r.age}세, 선택 ${clicks}번) · 오류 없음`, r.done && errors.length === 0, { errors, done: r.done });
  check(`S14-9 [실제 진행] 사건 기록 줄 ${r.ents}개 모두 출처 꼬리표(data-src-label · title)`, r.ents > 0 && r.tagged === r.ents, r);
  check('S14-10 [실제 진행] 꼬리표는 ::before 로만 그림(화면에 보임, U3 해 구분선 ::after 는 그대로) · 기록 글(textContent)에는 등급 낱말 없음', r.after.length > 0 && r.after.every(a => a.c === JSON.stringify(a.l) && /^출처: /.test(a.t)) && r.leak.length === 0 && r.sepOk, r);
  check('S14-11 [실제 진행] 연표 기록(S.logHistory)은 그대로(출처 글 없음, 사건 기록 수 ≤ 화면 사건 줄 수 — 후속 화면 줄은 연표에 남지 않음)', r.histLeak === 0 && r.evHist <= r.ents, r);
  check('S14-12 [실제 진행] 끝 화면 출처 표기에 문구별 묶음 · 겪은 사건 종수와 등급별 수가 S 와 같음', r.head && !!r.m && r.m[0] === r.ids && r.m[1] === r.gradeCount.canon && r.m[2] === r.gradeCount.inferred && r.m[3] === r.gradeCount.unverified && r.m[4] === r.gradeCount.original, r);
  check('S14-13 [실제 진행] 게임 고유가 아닌 사건은 한 줄씩 근거와 함께 나열', r.evLines === r.nonOrig, r);
  // [합성] 업적 줄: say 를 직접 불러 꼬리표가 붙는지만 본다(진행이 끝난 뒤 · 연표에 한 줄 더해지므로 마지막 검사)
  const syn = await page.evaluate(() => { const e = gachaData.endings.find(x => x.id === 'goliath'); say('일생의 업적을 달성했다: ' + e.label, 'result', S.age); const d = document.querySelector('#log').lastElementChild; return { src: d.getAttribute('data-src'), label: d.getAttribute('data-src-label') }; });
  check('S14-14 [합성] 업적 줄(골라이아스)에 원작 확정 꼬리표', syn.src === 'canon' && syn.label === '원작 확정', syn);
  await browser.close();
  console.log(`RESULT ${total - fail}/${total}`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
