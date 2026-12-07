// F1D4A D-6 출생 문구 안내 줄 화면 확인(설계 D-ORIGIN_BIAS r1 §5 OB-5, D6-5 가). 실제 Chromium 에서 index.html 을 연다(Mock DOM 아님).
// 표기: [실제 진행] 시작 화면 "환생하기" 실제 클릭 → 출생 문구 확인(페이지 Math.random 만 시드 고정, 게임 코드 불변). 실제 생애 결과다.
// 사용: node tests/origin_bias_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..');
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
function inlineHtml() {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(root, src), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };
const WANT = { orario: null, rakia: '힘 · 내구가', melen: '기교 · 민첩이', far_east: '기교가', telskyura: '힘 · 민첩이', elven_forest: '마력이', unknown: '내구가' };
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD}`);
  const context = await browser.newContext({ viewport: { width: 1100, height: 800 } });
  const errors = [], seen = {}, bad = [];
  for (let seed = 1; seed <= 60 && Object.keys(seen).length < 6; seed++) {
    const page = await context.newPage();
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
    await page.evaluate(seed => { let st = seed >>> 0; Math.random = () => { st += 0x6D2B79F5; let v = st; v = Math.imul(v ^ (v >>> 15), v | 1); v ^= v + Math.imul(v ^ (v >>> 7), v | 61); return ((v ^ (v >>> 14)) >>> 0) / 4294967296; }; }, seed);
    await page.fill('#life-seed', String(seed));   // B1b-2(#26, 2026-12-06 의도적 시험 변경): 환생하기가 시드 생성기를 설치하므로 같은 시드를 시드 칸에도 넣는다(시드 생성기는 위 함수와 같은 mulberry32 라 이전과 같은 난수열)
    await page.click('#btn-start'); await page.waitForSelector('#screen-play.active', { timeout: 5000 });
    const r = await page.evaluate(() => { const first = document.querySelector('#log .entry'); return { origin: S.origin.id, text: first ? first.textContent : '', brs: first ? first.querySelectorAll('br').length : 0 }; });
    const w = WANT[r.origin], has = r.text.includes('자란 땅의 영향');
    const ok = w === null ? !has : r.text.includes(`자란 땅의 영향: ${w} 잘 오른다.`);
    if (!ok) bad.push({ seed, ...r }); else seen[r.origin] = (seen[r.origin] || 0) + 1;
    await page.close();
  }
  check('OB-B1 [실제 진행] 출생 문구 안내 줄이 출신지 승인 값과 같음(오라리오는 줄 없음)', bad.length === 0, bad);
  check('OB-B2 확인한 출신지 수(편향 있는 곳 포함, 최소 4)', Object.keys(seen).length >= 4 && Object.keys(seen).some(k => k !== 'orario'), seen);
  console.log(`INFO  확인한 출신지: ${JSON.stringify(seen)}`);
  check('OB-B3 페이지 오류 · console.error 0', errors.length === 0, errors);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (origin_bias_browser_test, load=${LOAD})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('FAIL  실행 오류 ' + e.message); console.log('RESULT: FAIL (origin_bias_browser_test, load=' + LOAD + ')'); process.exitCode = 1; });
