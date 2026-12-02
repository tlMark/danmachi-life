// F1D4A D-9 개종 1년 규칙 화면 확인(설계 D-CONVERSION_1Y r3 §10 CY-B). 실제 Chromium 에서 index.html 을 연다(Mock DOM 아님).
// 표기: [합성] 봉인 상태 · 전이 기록을 시험이 만든다(게임 함수 rollFamilia · markFalnaDue · nextYear 를 그대로 호출, 게임 코드 불변). 실제 생애 결과가 아니다.
// 사용: node tests/d9_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..');
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const W2 = '새 주신은 개종 뒤 1년이 지나야 팔나를 새길 수 있다며 때를 기다리자고 했다.';
const W1 = '개종한 지 아직 1년이 지나지 않아, 다른 신의 권속이 될 수 없었다.';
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
  // [합성] 30세: 15세 loki 수여 → 18세 탈퇴 → 30세 hermes 로 개종 → 같은 해 봉인. 그 뒤 freya 에 입단(허용) → 수여 대기
  const setup = () => page.evaluate(() => {
    document.getElementById('auto').checked = false; startLife();
    const a = 30; S.age = a; S.chronologicalAge = a; S.phase = a; S.physicalAge = a; S.hp = 100; S.job = 'merchant';
    S.flags = S.flags.filter(f => !['falna', 'falna_declined'].includes(f)); S.familia = null; S.pendingFollowup = null; S.currentEventId = null; S.falnaOfferPending = null;
    S.falnaHistory = [{ familiaId: 'hermes', at: 30, membershipIndex: 0 }];
    S.familiaHistory = [{ id: 1, familiaId: 'hermes', label: 'x', joinedAt: 30, leftAt: 30, leftReason: 'left', role: 'member', falnaAt: 30 }]; S.nextMembershipId = 2;
    S.conversionPending = { since: 30, fromFamiliaId: 'hermes', reason: 'sealed_other' };
    S.falnaTransitions = [
      { age: 15, from: 'none', to: 'active', holderFrom: null, holderTo: 'loki', cause: 'grant' },
      { age: 18, from: 'active', to: 'unbound', holderFrom: 'loki', holderTo: null, cause: 'drop_familia' },
      { age: 30, from: 'unbound', to: 'active', holderFrom: null, holderTo: 'hermes', cause: 'legacy_rejoin' },
      { age: 30, from: 'active', to: 'sealed', holderFrom: 'hermes', holderTo: null, cause: 'clear_falna_only' }];
    S.falnaState = deriveFalnaState(); S.falnaHolder = deriveFalnaHolder(); S.syncBaseline = null;
    rollFamilia('freya', rollModeFor('roll')); S.falnaAt = 30; markFalnaDue();
    document.getElementById('choices').innerHTML = ''; document.getElementById('log').innerHTML = '';
    return { fam: S.familia && S.familia.id, pend: !!S.falnaOfferPending };
  });
  const s0 = await setup();
  check('D9-B0 [합성] 봉인 상태에서 freya 입단 허용 · 수여 대기 표지', s0.fam === 'freya' && s0.pend, s0);
  // 30세 nextYear: 시작 단계 카드 보류(W-2) → 31세 사건 표시 단계에서 카드
  const v = await page.evaluate(() => { nextYear(); return { age: S.age, ev: S.currentEventId, buttons: [...document.querySelectorAll('#choices button')].map(b => b.textContent), log: document.getElementById('log').innerText, rej: S.falnaTransitions.filter(x => x.reason === 'conversion_1y').length }; });
  check('D9-B1 연표에 카드 보류 문구 W-2 1줄 표시', v.log.split(W2).length - 1 === 1, v.log.slice(0, 300));
  check('D9-B2 다음 해(31) 결정 카드 버튼 표시 · 거부 기록 1건', v.age === 31 && v.ev === 'falna_offer' && v.buttons.join('|') === '신에게 팔나를 받는다|아직 받지 않는다' && v.rej === 1, v);
  await page.locator('#choices button').nth(0).click(); await page.waitForTimeout(50);
  const a = await page.evaluate(() => ({ st: S.falnaState, h: S.falnaHolder, stats: document.getElementById('stats').innerText }));
  check('D9-B3 [받는다] 클릭 → active · 보유 신 freya · 화면 오류 없음', a.st === 'active' && a.h === 'freya', a);
  // P-2 거부 문구 W-1: 같은 해 탈퇴 상태에서 재입단 시도
  const w = await page.evaluate(() => { S.flags = S.flags.filter(f => f !== 'falna'); apply({ dropFamilia: true }); document.getElementById('log').innerHTML = '';
    const before = S.familia; if (!S.flags.includes('falna')) S.flags.push('falna'); S.conversionPending = { since: S.age, fromFamiliaId: 'freya', reason: 'left' }; S.falnaState = deriveFalnaState(); S.falnaHolder = deriveFalnaHolder();
    rollFamilia(undefined, rollModeFor('roll')); return { before: before && before.id, after: S.familia && S.familia.id, st: S.falnaState, log: document.getElementById('log').innerText }; });
  check('D9-B4 [합성] 같은 해 재입단 거부 → 연표 W-1 표시 · 무소속 유지', w.log.includes(W1) && w.after == null, w);
  check('D9-B5 페이지 오류 · console.error 0', errors.length === 0, errors);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (d9_browser_test, load=${LOAD})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('FAIL  실행 오류 ' + e.message); console.log('RESULT: FAIL (d9_browser_test, load=' + LOAD + ')'); process.exitCode = 1; });
