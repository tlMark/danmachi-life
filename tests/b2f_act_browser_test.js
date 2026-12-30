// B2F 가족 3개(가계 · 유산 · 고아) 활성화(2026-12-09, 루카 사전 승인 · ChatGPT B2F QA2 1차 통과) 뒤 디스크 기본 구성 — 실제 Chromium 시험. Mock DOM 아님. 사본 패치 없음(디스크 게임 파일 그대로 연다).
// 표기: [실제 화면 조작] = 환생하기 · 선택지 버튼 클릭으로 실제 생애를 진행. 합성 상태 주입 없음. 시드는 #life-seed 칸으로 고정.
// 확인: 관문 구성(B2 4개 · 가족 3개 켬) · 사건 91 · 출생 직후 S.household 와 '집안 형편' 화면 줄 · 진행 중 페이지 오류 0 · 형편 값이 생애 내내 정해진 3값 안 · 진행 중 가족 사건 표시 기록(INFO).
// 사용: node tests/b2f_act_browser_test.js — BROWSER_LOAD=file(기본) | inline. 시드는 B2FACT_SEEDS(기본 4,11,27,58). 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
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
  const SEEDS = (process.env.B2FACT_SEEDS || '4,11,27,58').split(',');
  const seenFam = {}, tiers = {}; let badTier = [], guardians = {};
  for (const seed of SEEDS) {
    const page = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();   // 시드마다 새 페이지(inline 전역 let 겹침 방지)
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(root), { waitUntil: 'load' }); else await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
    if (seed === SEEDS[0]) {
      const g = await page.evaluate(() => ({ b2: JSON.stringify(B2_GATES), b2f: JSON.stringify(B2F_GATES), n: EVENTS.length, fam: EVENTS.filter(e => e.id === 'b2_borrow' || e.id === 'b2_hidden_legacy').map(e => e.id).sort().join(',') }));
      // 2026-12-10 B2H 활성화(루카 승인 2026-12-10 "승인합니다", ChatGPT B2H QA2 1차 통과 뒤) 의도적 시험 변경: 사건 91 → 92(b2_parent_past)
      // 2026-12-11 W3 · B4 · B2M 활성화(루카 결정 카드 "둘 다 켜고 기준선 한 번 갱신") 의도적 시험 변경: 사건 92 → 105(W3 6개 · B4 7개). 이전 기대값: 92
      // 2026-12-14 #18 활성화(루카 결정 카드 "켜고 기준선 갱신") 의도적 시험 변경: 사건 105 → 111(b4_sc_ 6개). 이전 기대값: 105
      // 2026-12-18 W15 활성화(루카 결정 카드 "1·2단계 함께 켜고 기준선 갱신") 의도적 시험 변경: 사건 111 → 112(w15_irregular). 이전 기대값: 111
      // 2026-12-23 PT3-H 활성화(루카 결정 카드 "둘 다 켜고 기준선 갱신") 의도적 시험 변경: 사건 112 → 113(pt3h_upper_irregular, applyPT3HGates 가 1회 등록). 이전 기대값: 112
      // 2026-12-25 PT3-E 활성화(루카 결정 카드 '권장값 그대로 켜기', ChatGPT PT3-E 1차 통과 뒤) 의도적 시험 변경: 사건 113 → 119(학구 사건 6개, applyPT3EGates 가 등록)
      // 2026-12-30 JB1 활성화(루카 결정 카드 '둘 다 켜기') 의도적 시험 변경: 사건 119 → 120(jb1_work_again, applyJB1Gates 가 등록)
      check(`B2FA-0 [${LOAD}] 디스크 기본: B2 4개 켬 · 가족 3개 켬 · 사건 120 · 가족 사건 2개(b2_borrow · b2_hidden_legacy)`, g.b2 === JSON.stringify({ market: true, school: true, treatment: true, focus: true }) && g.b2f === JSON.stringify({ household: true, inheritance: true, orphan: true }) && g.n === 120 && g.fam === 'b2_borrow,b2_hidden_legacy', g);
    }
    await page.fill('#life-seed', seed);
    await page.click('#btn-start');   // [실제 화면 조작] 환생하기
    await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
    const born = await page.evaluate(() => ({ tier: S.household && S.household.tier, line: /집안 형편: /.test(document.getElementById('log').textContent) }));
    tiers[born.tier] = (tiers[born.tier] || 0) + 1;
    check(`B2FA-1 [실제 화면 조작 · ${LOAD}] 시드 ${seed} 출생 직후 S.household.tier 가 3값 중 하나 · 화면에 '집안 형편' 줄`, ['rich', 'normal', 'poor'].includes(born.tier) && born.line, born);
    let clicks = 0;
    while (clicks < 900) {
      const st = await page.evaluate(() => ({ age: S.age, ev: S.currentEventId, tier: S.household && S.household.tier, g: S.household && S.household.guardian }));
      if (st.ev && (st.ev === 'b2_borrow' || st.ev === 'b2_hidden_legacy')) (seenFam[st.ev] = seenFam[st.ev] || []).push(`${seed}@${st.age}`);
      if (!['rich', 'normal', 'poor'].includes(st.tier)) badTier.push(`${seed}@${st.age}:${st.tier}`);
      if (st.g) guardians[`${seed}`] = st.g;
      const btn = page.locator('#choices button').first();
      if (!(await btn.count())) break;
      const txt = await btn.textContent();
      if (/다시 환생|환생하기/.test(txt || '')) break;
      await page.evaluate(() => { document.querySelectorAll('#choices button').forEach(b => b.dataset.old = '1'); });
      await btn.click(); clicks++;   // [실제 화면 조작] 첫 선택지
      await page.waitForFunction(() => { const bs = document.querySelectorAll('#choices button'); return bs.length === 0 || [...bs].some(b => !b.dataset.old); }, null, { timeout: 30000 }).catch(() => {});
    }
    const endAge = await page.evaluate(() => S.age);
    console.log(`INFO seed=${seed} clicks=${clicks} endAge=${endAge} tier=${born.tier}`);
    check(`B2FA-2 [실제 화면 조작 · ${LOAD}] 시드 ${seed} 생애 진행 중 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors.slice(0, 3));
    await page.context().close();
  }
  console.log(`INFO 형편분포 ${JSON.stringify(tiers)} 가족사건표시 ${JSON.stringify(seenFam)} 보호자 ${JSON.stringify(guardians)}`);
  check(`B2FA-3 [실제 화면 조작 · ${LOAD}] 진행 중 모든 화면에서 형편 값이 rich · normal · poor 중 하나`, badTier.length === 0, badTier.slice(0, 5));
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (b2f_act_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
