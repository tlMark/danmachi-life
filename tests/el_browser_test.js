// EL 화면 시험(실제 Chromium, 루카 플레이 피드백 2026-12-24): 엘프의 숲 생애의 사건 글 · 쓴 돈 표시.
// [실제 진행] = 태어날 곳이 엘프의 숲으로 뽑히는 시드(첫째는 루카가 플레이한 '엘리' 생애)로 환생하기부터 버튼으로 진행. [합성] = 진행 중인 생애에서 사건을 직접 띄움(실제 생애 결과 아님).
// 사용: node tests/el_browser_test.js — BROWSER_LOAD=file(기본) | inline. SHOT=<폴더> 면 스크린샷을 남긴다. 실패 1건 이상이면 종료 코드 1.
'use strict';
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..'), LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
function inlineHtml() {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  return html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(root, src), 'utf8') + '\n</script>');
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note).slice(0, 700) : ''}`); };
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD}`);
  const errors = []; let page = null;
  const open = async () => { if (page) await page.close(); page = await (await browser.newContext({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: process.env.SHOT ? 2 : 1 })).newPage();
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html'); };
  const SEEDS = ['3660874837', '4', '36', '67'];
  let cmp = 0, meet = 0; const cmpBad = []; let seen = 0, joins = 0, pays = 0; const city = [], payBad = [], joinBad = [];
  for (const seed of SEEDS) {
    await open();
    await page.fill('#life-seed', seed); await page.evaluate(() => { const t = document.getElementById('reflect-show'); if (t.checked) t.click(); });
    await page.click('#btn-start'); await page.waitForSelector('#screen-play.active');
    const r = await page.evaluate(() => {
      const out = { cmp: 0, meet: 0, cmpBad: [], seen: 0, city: [], joins: [], pays: [], home: S.origin.id };
      for (let i = 0; i < 160 && !S.cause && S.age < 40; i++) {
        const bs = [...document.querySelectorAll('#choices button')]; if (!bs.length) break;
        const id = S.currentEventId, text = id ? [...document.querySelectorAll('#log .entry.event')].pop().textContent : '';
        if (id && S.location.regionId === 'elven_forest') { out.seen++; const all = [text, ...bs.map(b => b.textContent)].join(' / '); if (/폭우가 도시를|배수로|도시 외곽|도시 빈민가|시장 골목|시장 한복판|거리마다/.test(all)) out.city.push(all); if (id === 'join' || id === 'join_hard') out.joins.push(all); }
        const v = S.valis, n = document.querySelectorAll('#log .entry').length; bs[0].click();
        if (S && !S.cause) { const want = elCompanionLines(S), got = [...document.querySelectorAll('#u2-panel .el-cmp')].map(e => e.textContent); if (id === null && want.length) { out.cmp++; if (want.join() !== got.join()) out.cmpBad.push([S.age, want, got]); } }
        const p = [...document.querySelectorAll('#log .entry')].slice(n).map(e => e.dataset.pay).filter(Boolean)[0];
        if (p) out.pays.push([p, v - (S ? S.valis : v)]);
      }
      out.meet = [...document.querySelectorAll('#log .entry.event')].filter(e => /동기를 알게 되었다/.test(e.textContent)).length; return out;
    });
    if (r.home !== 'elven_forest') errors.push('출생지 ' + r.home);
    cmp += r.cmp; meet += r.meet; cmpBad.push(...r.cmpBad); seen += r.seen; city.push(...r.city); joins += r.joins.length; joinBad.push(...r.joins.filter(t => !/오라리오까지 찾아가/.test(t))); pays += r.pays.length;
    for (const [p, d] of r.pays) { const m = /^−(\d+) 발리스/.exec(p); if ((m ? Number(m[1]) : 0) !== d) payBad.push([seed, p, d]); }
  }
  check(`EL-B1 [실제 진행] 엘프의 숲에서 뜬 사건 ${seen}건의 본문 · 선택지에 도시 글 없음`, seen > 0 && city.length === 0, city);
  check(`EL-B2 [실제 진행] 숲에서 뜬 입단 사건 ${joins}건 모두 '오라리오까지 찾아가'`, joins > 0 && joinBad.length === 0, joinBad);
  check(`EL-B3 [실제 진행] 쓴 돈 표시 ${pays}건 = 실제로 줄어든 발리스`, pays > 0 && payBad.length === 0, payBad);
  check(`EL-B7 [실제 진행] 동기 처음 알게 된 줄 ${meet}건 · '가족 · 관계' 칸에 동기 이름(${cmp}번 확인)`, meet > 0 && cmp > 0 && cmpBad.length === 0, cmpBad);
  // 루카가 플레이한 '클로에' 생애(시드 445921692): 어린 시절 감기까지 사진대로 고른다(PT3 가 켜진 main b474cd3 에서는 같은 시드의 감기가 3세가 아니라 4세 — 의도적 시험 변경 2026-12-25)
  await open(); await page.fill('#life-seed', '445921692'); await page.click('#btn-start'); await page.waitForSelector('#screen-play.active');
  const cloe = await page.evaluate(() => {
    for (let i = 0; i < 20 && S.currentEventId !== 'sick'; i++) { const bs = [...document.querySelectorAll('#choices button')]; (bs.find(b => /아이|친구/.test(b.textContent)) || bs[0]).click(); }
    const b = document.querySelector('#choices button'); return { id: S.currentEventId, age: S.age, valis: S.valis, label: b.textContent, hint: b.dataset.hint };
  });
  if (process.env.SHOT) await page.screenshot({ path: path.join(process.env.SHOT, 'cloe_sick.png') });
  check('EL-B8 [실제 진행] 클로에 4세 · 0발리스 감기: 부모님이 구해 온 약 · 돈은 집에서', cloe.id === 'sick' && cloe.age === 4 && cloe.valis === 0 && cloe.label === '부모님이 구해 온 약을 먹는다' && /돈은 집에서/.test(cloe.hint), cloe);
  const syn = async (id, set) => page.evaluate(([id, set]) => { S.cause = ''; S.pendingFollowup = null; (0, eval)(set); document.getElementById('choices').innerHTML = ''; showEvent(EVENTS.find(e => e.id === id)); return [...document.querySelectorAll('#choices button')].map(b => b.textContent); }, [id, set]);
  if (await page.evaluate(() => !document.getElementById('screen-play').classList.contains('active'))) await page.evaluate(() => switchScreen('screen-play'));
  const l1 = await syn('unexpected_rain', "S.location = { ...S.location, regionId: 'elven_forest' }; S.age = 20; S.phase = 20; S.valis = 1950; S.hp = 80");
  check('EL-B4 [합성] 숲 폭우 선택지', /개울/.test(l1[0]) && !/배수로/.test(l1.join()), l1);
  if (process.env.SHOT) await page.screenshot({ path: path.join(process.env.SHOT, 'el_forest_rain.png') });
  await page.evaluate(() => document.querySelector('#choices button').click());
  const l2 = await syn('parent_wellbeing', "S.location = { ...S.location, regionId: 'orario' }; S.familia = S.familia || gachaData.familias.find(f => f.id === 'freya')");
  await page.evaluate(() => document.querySelector('#choices button').click());
  const pay = await page.evaluate(() => { const e = [...document.querySelectorAll('#log .entry.result')].filter(x => x.dataset.pay).pop(), c = e && getComputedStyle(e, '::after'); return e && { pay: e.dataset.pay, content: c.content, position: c.position, text: e.textContent }; });
  check('EL-B5 [합성] 부모님 찾아뵙기: 주신 허락 · 쓴 돈이 결과 줄에 보임(글 자체는 그대로)', /주신에게 허락/.test(l2[0]) && pay && pay.pay === '−300 발리스' && /300 발리스/.test(pay.content) && pay.position === 'static' && !/300/.test(pay.text), [l2, pay]);
  if (process.env.SHOT) await page.screenshot({ path: path.join(process.env.SHOT, 'el_parent_pay.png') });
  check('EL-B6 콘솔 오류 0', errors.length === 0, errors);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (el_browser_test ${LOAD})`); process.exitCode = fail ? 1 : 0;
})();
