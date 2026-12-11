// N3C · A3 · A4 화면 표시 확인(D-A34 r1 §4 A34-5 · D-N3C r2 §5 N3C-5). 실제 Chromium 에서 index.html 을 연다(Mock DOM 아님).
// 표기: [합성] 표시할 사건·재능을 시험이 골라 넣는다(게임 함수 showEvent·startLife 를 그대로 호출, 게임 코드 불변). 실제 생애에서 이 문구가 나온 결과가 아니다.
// 사용: node tests/a34_browser_test.js — BROWSER_LOAD=file(기본, file://) | inline(HTML·CSS·JS 한 문서 주입). 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..');
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const NEW = {
  dive1: '던전 상층으로 탐색을 나섰다.',
  lcLabel: '쏟아지는 공격 속에서 부상자를 구해 낸다',
  lcText: '전장 한복판을 오가며 부상자들을 끌어냈다. 많은 이가 살았고, 그 일은 오래 기억되었다.',
  none: '팔나를 받아도 타고난 마법이나 스킬이 발현되지 않는 평범한 그릇. 다만 마도서 같은 계기로 뒤늦게 마법을 얻는 길은 남아 있다.' };
const OLD = ['처음으로 던전 상층에 내려갔다.', '후방에서 부상자를 구한다', '많은 이를 살렸고 그 일은 오래 기억되었다.', '어떤 마법이나 스킬도 발현되지 않는 지극히 평범한 그릇'];
function inlineHtml() {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(root, src), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD}`);
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
  const errors = []; page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
  await page.evaluate(() => { document.getElementById('auto').checked = false; });   // 자동 진행 끔(표시 확인만)

  // [합성] A4: 재능 목록을 무재능 1개로 잠시 바꿔 startLife 를 부르고 되돌린다 → 출생 기록 줄
  // 의도적 변경(2026-12-10 B2H 재능 공개 활성화, 루카 승인): 켜진 상태에서 무재능은 출생 때 '아직 드러나지 않았다'로 숨긴다(설계 D-B2_HIDDEN_r1 §6, 보고서 DEV_REPORT_v1.7.8-b2h §7.7).
  //   그래서 A4 설명 표시는 B2H_GATES.reveal 을 이 페이지에서만 잠시 false 로 둔 상태(끈 상태 = 이전 화면)에서 확인하고(A34-B1), 켠 상태 화면은 A34-B1h 로 따로 본다. 게임 파일은 바꾸지 않는다.
  const birth = await page.evaluate(() => { const keep = gachaData.talents, keepR = B2H_GATES.reveal; gachaData.talents = [keep.find(t => t.id === 'none')]; B2H_GATES.reveal = false; try { startLife(); } finally { gachaData.talents = keep; B2H_GATES.reveal = keepR; }
    return { log: document.getElementById('log').innerText, talent: S.talent && S.talent.id, screen: document.getElementById('screen-play').classList.contains('active'), revealBack: B2H_GATES.reveal }; });
  check('A34-B1 [합성 · 재능 공개 잠시 끔] 출생 줄에 무재능 새 설명 표시(A4 가)', birth.screen && birth.revealBack === true && birth.log.includes('타고난 재능: 무재능 — ' + NEW.none), birth.log.slice(0, 300));
  const birthH = await page.evaluate(() => { const keep = gachaData.talents; gachaData.talents = [keep.find(t => t.id === 'none')]; try { startLife(); } finally { gachaData.talents = keep; }
    return { log: document.getElementById('log').innerText, reveal: B2H_GATES.reveal }; });
  check('A34-B1h [합성 · 켠 상태] 무재능은 출생 때 숨김(B2H 재능 공개)', birthH.reveal === true && birthH.log.includes('타고난 재능: 아직 드러나지 않았다') && !birthH.log.includes('타고난 재능: 무재능 — '), birthH.log.slice(0, 300));

  // [합성] N3C: dive1 을 showEvent 로 직접 표시 → 사건 줄
  const d1 = await page.evaluate(() => { document.getElementById('choices').innerHTML = ''; const r = showEvent(EVENTS.find(e => e.id === 'dive1'));
    return { r, log: document.getElementById('log').innerText, buttons: [...document.querySelectorAll('#choices button')].map(b => b.textContent) }; });
  check('A34-B2 [합성] dive1 사건 줄 새 문구(N3C W-가)', d1.r === true && d1.log.includes(NEW.dive1), d1);
  check('A34-B2b dive1 선택지 2개 그대로', d1.buttons.join('|') === '1층만 신중하게 돈다|욕심내서 더 깊이 내려간다', d1.buttons);

  // [합성] A3: legend_clash 를 표시하고 [1] 버튼을 실제로 클릭 → 라벨·결과 줄
  const lc = await page.evaluate(() => { document.getElementById('choices').innerHTML = ''; const r = showEvent(EVENTS.find(e => e.id === 'legend_clash'));
    return { r, buttons: [...document.querySelectorAll('#choices button')].map(b => b.textContent) }; });
  check('A34-B3 [합성] legend_clash 버튼 라벨 [1] = A3 가', lc.r === true && lc.buttons[1] === NEW.lcLabel, lc);
  const before = await page.evaluate(() => ({ power: S.power, feat: S.feat, bond: S.bond }));
  await page.locator('#choices button').nth(1).click();
  await page.waitForTimeout(50);
  const after = await page.evaluate(() => ({ log: document.getElementById('log').innerText, power: S.power, feat: S.feat, bond: S.bond }));
  check('A34-B4 [합성] [1] 클릭 → 결과 줄 새 문구(A3 가)', after.log.includes(NEW.lcText), after.log.slice(-300));
  // 효과 데이터 {power:6, feat:1, bond:6} 자체는 a34_text_test A34-T2f(정적)가 고정한다. 화면 경로에서는 apply 가 power 에 성장 보정을 적용하므로(게임 규칙) power 는 증가만 본다.
  check('A34-B5 [합성] [1] 적용 경로 그대로: feat+1 · bond+6 · power 증가', after.feat - before.feat === 1 && after.bond - before.bond === 6 && after.power > before.power, { before, after: { power: after.power, feat: after.feat, bond: after.bond } });

  const all = await page.evaluate(() => document.getElementById('log').innerText);
  check('A34-B6 화면에 이전 문구 0', !OLD.some(t => all.includes(t)), null);
  check('A34-B7 페이지 오류·console.error 0', errors.length === 0, errors);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (a34_browser_test, load=${LOAD})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('FAIL  실행 오류 ' + e.message); console.log('RESULT: FAIL (a34_browser_test, load=' + LOAD + ')'); process.exitCode = 1; });
