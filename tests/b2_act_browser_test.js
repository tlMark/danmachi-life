// B2 4개 활성화(루카 결정 카드 2026-12-08) 뒤 디스크 기본 구성 — 실제 Chromium 시험. Mock DOM 아님. 사본 패치 없음(디스크 게임 파일 그대로 연다).
// 표기: [실제 화면 조작] = 환생하기 · 선택지 버튼 클릭으로 실제 생애를 진행. 합성 상태 주입 없음. 시드는 #life-seed 칸으로 고정.
// 확인: 관문 구성(B2 4개 켬 · 가족 3개 꺼짐) · 사건 89개 · 실제 진행 중 페이지 오류 0 · 11세 이후 초점 칸 켜짐 · 진행 중 b2_ 사건 표시 기록(INFO).
// 사용: node tests/b2_act_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
function inlineHtml(dir) {
  let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(dir, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(dir, src), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} os=${os.type()} ${os.release()} load=${LOAD} root=${root}`);
  const SEEDS = (process.env.B2ACT_SEEDS || '4,11,27').split(',');
  const seenB2 = {}; let maxAge = 0, enabledAfter11 = true, disabledBefore11 = true, lives = 0;
  for (const seed of SEEDS) {
    const page = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();   // 시드마다 새 페이지(inline 전역 let 겹침 방지)
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(root), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
    if (seed === SEEDS[0]) {
      const g = await page.evaluate(() => ({ b2: JSON.stringify(B2_GATES), b2f: JSON.stringify(B2F_GATES), n: EVENTS.length, ids: EVENTS.filter(e => /^b2_/.test(e.id)).map(e => e.id).sort().join(','), heal: EVENTS.find(e => e.id === 'b2_treatment').choices[0].fx.hp }));
      // 2026-12-09 의도적 변경(B2F 가족 3개 활성화, 루카 사전 승인 · ChatGPT B2F QA2 1차 통과): 가족 3개 켬 · 사건 89→91(b2_borrow · b2_hidden_legacy) · b2_ 사건 3→5. 이전 기대값: 가족 3개 꺼짐 · 89 · b2_market,b2_school,b2_treatment
      // 2026-12-10 B2H 활성화(루카 승인 2026-12-10 "승인합니다", ChatGPT B2H QA2 1차 통과 뒤) 의도적 시험 변경: 사건 91 → 92 · b2_ 사건 5 → 6(b2_parent_past). 이전 기대값: 91 · b2_borrow,b2_hidden_legacy,b2_market,b2_school,b2_treatment
      // 2026-12-11 W3 · B4 · B2M 활성화(루카 결정 카드 "둘 다 켜고 기준선 한 번 갱신") 의도적 시험 변경: 사건 92 → 105(W3 6개 · B4 7개). 이전 기대값: 92
      // 2026-12-14 #18 활성화(루카 결정 카드 "켜고 기준선 갱신") 의도적 시험 변경: 사건 105 → 111(b4_sc_ 6개). 이전 기대값: 105
      // 2026-12-18 W15 활성화(루카 결정 카드 "1·2단계 함께 켜고 기준선 갱신") 의도적 시험 변경: 사건 111 → 112(w15_irregular). 이전 기대값: 111
      // 2026-12-23 PT3-H 활성화(루카 결정 카드 "둘 다 켜고 기준선 갱신") 의도적 시험 변경: 사건 112 → 113(pt3h_upper_irregular, applyPT3HGates 가 1회 등록). 이전 기대값: 112
      // 2026-12-25 PT3-E 활성화(루카 결정 카드 '권장값 그대로 켜기', ChatGPT PT3-E 1차 통과 뒤) 의도적 시험 변경: 사건 113 → 119(학구 사건 6개, applyPT3EGates 가 등록)
      // 2026-12-30 JB1 활성화(루카 결정 카드 '둘 다 켜기') 의도적 시험 변경: 사건 119 → 120(jb1_work_again, applyJB1Gates 가 등록)
      check(`B2A-0 [${LOAD}] 디스크 기본: B2 4개 켬 · 가족 3개 켬 · 사건 120 · b2_ 사건 6개 · 치료 +15`, g.b2 === JSON.stringify({ market: true, school: true, treatment: true, focus: true }) && g.b2f === JSON.stringify({ household: true, inheritance: true, orphan: true }) && g.n === 120 && g.ids === 'b2_borrow,b2_hidden_legacy,b2_market,b2_parent_past,b2_school,b2_treatment' && g.heal === 15, g);
    }
    await page.fill('#life-seed', seed);
    await page.click('#btn-start');   // [실제 화면 조작] 환생하기
    await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
    let clicks = 0, ended = false;
    while (clicks < 900) {
      const st = await page.evaluate(() => ({ age: S.age, ev: S.currentEventId, dead: !!S.dead || !!S.ended, sel: (() => { const el = document.getElementById('b2-focus'); return el ? el.disabled : null; })() }));
      if (st.ev && /^b2_/.test(st.ev)) (seenB2[st.ev] = seenB2[st.ev] || []).push(`${seed}@${st.age}`);
      if (st.age > maxAge) maxAge = st.age;
      if (st.sel !== null) { if (st.age + 1 >= 12 && st.sel) enabledAfter11 = false; if (st.age + 1 < 12 && !st.sel) disabledBefore11 = false; }
      const btn = page.locator('#choices button').first();
      if (!(await btn.count())) { ended = true; break; }
      const txt = await btn.textContent();
      if (/다시 환생|환생하기/.test(txt || '')) { ended = true; break; }
      await page.evaluate(() => { document.querySelectorAll('#choices button').forEach(b => b.dataset.old = '1'); });
      await btn.click(); clicks++;   // [실제 화면 조작] 첫 선택지
      await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return bs.length === 0 || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 }).catch(() => {});
    }
    lives++;
    const endAge = await page.evaluate(() => S.age);
    console.log(`INFO seed=${seed} clicks=${clicks} ended=${ended} endAge=${endAge}`);
    check(`B2A-1 [실제 화면 조작 · ${LOAD}] 시드 ${seed} 생애 진행 중 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors.slice(0, 3));
    await page.context().close();
  }
  console.log(`INFO b2_사건표시 ${JSON.stringify(seenB2)} maxAge=${maxAge} lives=${lives}`);
  check(`B2A-2 [실제 화면 조작 · ${LOAD}] 초점 칸: 다음 추첨 나이 12 미만이면 꺼짐 · 12 이상이면 켜짐(진행 중 모든 화면)`, enabledAfter11 && disabledBefore11, { enabledAfter11, disabledBefore11 });
  check(`B2A-3 [실제 화면 조작 · ${LOAD}] 실제 진행이 12세를 넘김(초점 범위를 실제로 지남)`, maxAge >= 12, maxAge);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (b2_act_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
