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
// '원작 확정' · '추론'은 문장 범위별 근거 기록(lib_s14_evidence)이 있어야 한다(S14 QA1 수정 2 — 허용 목록만으로 확정하지 않음)
const EVID = require('./lib_s14_evidence.js');

(async () => {
  const src = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
  const i0 = src.indexOf('// ── #14 ● 문구별 출처 표기(2026-12-13');
  // W-4(2026-12-15) 묶음은 관문 켜짐에서 S.w4Known 을 쓰므로 자기 정적 검사(w4_magic_test W4-0)로 따로 본다 — 이 검사는 W-4 표지 앞까지(의도적 시험 변경).
  const iW4 = src.indexOf('// ── W-4 마법 · 스킬 개별 목록');
  const block = i0 >= 0 ? src.slice(i0, iW4 > i0 ? iW4 : undefined) : '';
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
  const texts = await page.evaluate(() => ({ events: Object.fromEntries(EVENTS.filter(e => e && e.id).map(e => [e.id, e.text])), items: Object.fromEntries(gachaData.items.map(x => [x.id, x.desc])), endings: Object.fromEntries(gachaData.endings.map(x => [x.id, x.label])), organizations: Object.fromEntries((Array.isArray(gachaData.organizations) ? gachaData.organizations : []).map(x => [x.id, x.desc])) }));
  const evBad = [];
  for (const [k, id, g] of tbl.grades) {
    if (g !== 'canon' && g !== 'inferred') continue;
    const ev = EVID[k] && EVID[k][id];
    if (!ev) { evBad.push([k, id, g, '근거 기록 없음']); continue; }
    if (ev.grade !== g) { evBad.push([k, id, g, '기록 등급 다름 ' + ev.grade]); continue; }
    const actual = texts[k] && texts[k][id];
    if (actual !== ev.text) { evBad.push([k, id, g, '실제 글과 기록 글 다름', actual]); continue; }
    let rest = actual; const st = ev.clauses.map(c => c.status);
    for (const c of ev.clauses) { if (!actual.includes(c.frag) || !c.ref) evBad.push([k, id, g, '조각 없음/근거 빔', c.frag]); rest = rest.replace(c.frag, ''); }
    rest = rest.replace(/[\s.,!?·()'"「」『』]/g, '');
    if (rest !== ev.rest) evBad.push([k, id, g, '남은 글이 기록과 다름', rest, ev.rest]);
    if (g === 'canon' && !st.every(x => x === '일치')) evBad.push([k, id, g, '원작 확정인데 일치 아닌 조각', st]);
    if (g === 'inferred' && (!st.every(x => x === '일치' || x === '추론') || !st.includes('추론'))) evBad.push([k, id, g, '추론 조건 아님', st]);
  }
  const evCount = tbl.grades.filter(([, , g]) => g === 'canon' || g === 'inferred').length;
  check(`S14-6 [정적] 원작 확정 · 추론 ${evCount}개 모두 문장 범위별 근거와 연결(조각이 실제 글에 있음 · 남는 글은 조사 · 서술어뿐 · 원작 확정은 모든 조각 일치)`, evBad.length === 0 && evCount === Object.values(EVID).reduce((n, o) => n + Object.keys(o).length, 0), evBad);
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
  const fal = await page.evaluate(() => [...document.querySelectorAll('#log .entry.event')].filter(e => /팔나를 받았다/.test(e.textContent)).map(e => ({ src: e.getAttribute('data-src'), t: e.getAttribute('title') })));
  if (LIFE_SEED === '7' || fal.length) check(`S14-15 [실제 진행] 팔나 수여 줄 ${fal.length}개(입단 사건 안) 모두 팔나 규칙 C-5 근거`, fal.length > 0 && fal.every(x => x.src === 'unverified' && /C-5/.test(x.t || '')), fal);
  else console.log('NOTE  S14-15 이 시드의 생애에는 팔나 수여 줄이 없음(시드 7 에서 실제 진행 확인, 합성은 S14-16)');
  // [합성] 입단 사건 문맥(currentEventId='join')에서 팔나 수여 줄 — 끝난 뒤 값을 되돌림
  const fsyn = await page.evaluate(() => { const old = S.currentEventId; S.currentEventId = 'join'; try { say('합성 파밀리아의 신에게 팔나를 받았다. 등에 스테이터스가 새겨졌다.', 'event', S.age); } finally { S.currentEventId = old; } const d = document.querySelector('#log').lastElementChild; return { src: d.getAttribute('data-src'), t: d.getAttribute('title') }; });
  check('S14-16 [합성] currentEventId 가 있는 입단 문맥에서도 팔나 수여 줄은 C-5 근거(일반 사건 분기보다 먼저)', fsyn.src === 'unverified' && /C-5/.test(fsyn.t || ''), fsyn);
  // [합성] 업적 줄: say 를 직접 불러 꼬리표가 붙는지만 본다(진행이 끝난 뒤 · 연표에 한 줄 더해지므로 마지막 검사)
  const syn = await page.evaluate(() => { const e = gachaData.endings.find(x => x.id === 'hero'); say('일생의 업적을 달성했다: ' + e.label, 'result', S.age); const d = document.querySelector('#log').lastElementChild; return { src: d.getAttribute('data-src'), label: d.getAttribute('data-src-label') }; });
  check('S14-14 [합성] 업적 줄(최후의 영웅)에 미확인 등급 · 근거(title)', syn.src === 'unverified' && syn.label === '미확인', syn);
  await browser.close();
  console.log(`RESULT ${total - fail}/${total}`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
