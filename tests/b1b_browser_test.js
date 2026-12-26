// B1b 화면 확인(실제 Chromium, Mock DOM 아님): B1b-1 #12 공유 카드 · 전생 기록 · 추모관 · #23 인연 목록 · 도감 · #24 업적 수집 · B1b-2 #26 시드 재도전 · B1b-3 #20 태어날 곳 · #15 무거운 장면 요약 · B1b-4 #14 출처 표기.
// 표기: [실제 진행] 시작 화면 → 환생하기 → 자동 결정으로 생애 끝까지(브라우저 실제 타이머). 결과 불변은 tr · lifeDigest · 48k 로 따로 확인.
// 사용: node tests/b1b_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
function inlineHtml() {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, s) => '<script>' + fs.readFileSync(path.join(root, s), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD}`);
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 800 } });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
  const canStore = await page.evaluate(() => { try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return true; } catch (_) { return false; } });
  check('B1BB-1 시작 화면 추모관 칸 있음 · 처음엔 비어 있음', await page.evaluate(() => !!document.getElementById('b1b-start') && document.getElementById('b1b-start').children.length === 0));
  // 생애 하나를 자동 결정 · 아주 빠르게로 끝까지 진행(실제 타이머)
  const runLife = async () => {
    await page.fill('#player-name', '벨');
    await page.click('#btn-start');
    await page.waitForFunction(() => document.getElementById('screen-play').classList.contains('active') || !document.getElementById('screen-play').classList.contains('hidden'), null, { timeout: 10000 });
    await page.evaluate(() => { const a = document.getElementById('auto'); if (!a.checked) a.click(); const s = document.getElementById('auto-speed'); s.value = '0.25'; s.dispatchEvent(new Event('change')); });
    await page.evaluate(() => { const b = [...document.querySelectorAll('#choices button')][0]; if (b) b.click(); });
    await page.waitForFunction(() => !document.getElementById('screen-result').classList.contains('hidden'), null, { timeout: 240000, polling: 500 });
  };
  await runLife();
  const r = await page.evaluate(() => { const box = document.getElementById('b1b-result'); return { kids: [...box.children].map(e => [e.tagName, e.textContent]), card: (box.querySelector('.b1b-card') || {}).textContent || '' }; });
  const heads = r.kids.filter(([t]) => t === 'DIV').map(([, x]) => x);
  check('B1BB-2 결과 화면 머리 4개(공유 카드 · 인연 · 도감 · 전생 기록)', heads.length === 4 && heads[0] === '공유 카드' && /^이번 삶의 인연/.test(heads[1]) && /^도감 · 업적 수집/.test(heads[2]) && /^전생 기록 · 추모관/.test(heads[3]), heads);
  check('B1BB-3 공유 카드: 첫 줄에 이름 · 향년 · 사인 줄', /^\[던만추 환생 시뮬레이터\] 벨 · /.test(r.card) && /향년 \d+세/.test(r.card) && /\n사인: /.test(r.card), r.card);
  const copyBtn = r.kids.filter(([t, x]) => t === 'BUTTON' && x === '공유 카드 복사').length;
  check('B1BB-4 복사 버튼 1개', copyBtn === 1, r.kids.map(k => k[0]));
  const stored = await page.evaluate(() => { try { return [localStorage.getItem('danmachi.pastLives'), localStorage.getItem('danmachi.collection')]; } catch (_) { return ['ERR', 'ERR']; } });
  if (canStore) check('B1BB-5 전생 기록 · 도감 저장(브라우저 저장 가능 환경)', JSON.parse(stored[0]).length === 1 && JSON.parse(stored[1]).lives === 1, stored);
  else check('B1BB-5 저장 불가 환경: 이번 생애만 센다는 안내', r.kids.some(([, x]) => /이번 생애만 셉니다/.test(x)), r.kids);
  const styled = await page.evaluate(() => getComputedStyle(document.querySelector('.b1b-card')).whiteSpace);
  check('B1BB-6 카드 줄바꿈 유지(white-space pre-wrap)', styled === 'pre-wrap', styled);
  // 두 번째 생애: 추모관 · 환생 횟수
  await page.click('#btn-retry');
  const st = await page.evaluate(() => [...document.getElementById('b1b-start').children].map(e => e.textContent));
  if (canStore) check('B1BB-7 다시 환생하기 → 시작 화면 추모관 1개 · 지우기 버튼', /^추모관 — 지난 생애 1개/.test(st[0] || '') && st[2] === '전생 기록 지우기', st);
  else check('B1BB-7 저장 불가: 시작 화면 추모관 비어 있음', st.length === 0, st);
  await runLife();
  const head2 = await page.evaluate(() => [...document.querySelectorAll('#b1b-result .b1b-head')].map(e => e.textContent));
  if (canStore) check('B1BB-8 두 번째 생애: 환생 2번 · 전생 기록 2건', /환생 2번/.test(head2[2]) && /\/ 2\)$/.test(head2[3]), head2);
  else check('B1BB-8 저장 불가: 두 번째도 환생 1번', /환생 1번/.test(head2[2]), head2);
  if (canStore) {
    await page.click('#btn-retry');
    await page.click('#b1b-start .b1b-clear'); const t1 = await page.textContent('#b1b-start .b1b-clear');
    await page.click('#b1b-start .b1b-clear'); const left = await page.evaluate(() => [document.getElementById('b1b-start').children.length, localStorage.getItem('danmachi.pastLives')]);
    check('B1BB-9 지우기: 첫 클릭 안내 · 둘째 클릭 삭제', /한 번 더 누르면/.test(t1) && left[0] === 0 && left[1] === null, [t1, left]);
  }
  // B1b-2 #26: 같은 시드 → 같은 생애(실제 Chromium · 실제 타이머 · 자동 결정). 성찰 지점은 두 번 모두 끈 같은 화면 설정으로 진행.
  if (await page.isVisible('#btn-retry')) await page.click('#btn-retry'); // 저장 가능 환경은 B1BB-9 뒤 이미 시작 화면
  await page.evaluate(() => { const r = document.getElementById('reflect-show'); if (r.checked) r.click(); });
  await page.fill('#life-seed', '424242');
  // 두 생애 모두 자동 결정을 끈 채 시작해 첫 사건만 손으로 고르고 켠다. 켠 채 시작하면 손으로 고른 뒤에도 0.2초짜리 자동 고르기 예약이 남아, 기기 속도에 따라 다음 사건을 골라 버려 다른 생애가 됐다(2026-12-25 시험 고침).
  await page.evaluate(() => { const a = document.getElementById('auto'); if (a.checked) a.click(); });
  await runLife();
  const first = await page.evaluate(() => ({ out: document.getElementById('result-content').innerText, head: (document.querySelector('#b1b-seed .b1b-head') || {}).textContent || '' }));
  check('B1BB-11 결과 화면 "이 생애의 시드: 424242" · 시드 칸 비움', first.head === '이 생애의 시드: 424242' && await page.inputValue('#life-seed') === '', first.head);
  await page.evaluate(() => { const a = document.getElementById('auto'); if (a.checked) a.click(); });
  await page.click('#b1b-seed .b1b-again');
  await page.waitForFunction(() => !document.getElementById('screen-play').classList.contains('hidden'), null, { timeout: 10000 });
  await page.waitForFunction(() => document.querySelector('#choices button') && !document.getElementById('screen-play').classList.contains('hidden'), null, { timeout: 10000 });
  await page.evaluate(() => { document.getElementById('auto').click(); document.querySelector('#choices button').click(); });
  await page.waitForFunction(() => !document.getElementById('screen-result').classList.contains('hidden'), null, { timeout: 240000, polling: 500 });
  const second = await page.evaluate(() => document.getElementById('result-content').innerText);
  check('B1BB-12 "같은 시드로 다시 태어나기" → 결과 화면 글 같음(실제 Chromium)', second === first.out, [first.out.slice(0, 120), second.slice(0, 120)]);
  // B1b-3 #20 태어날 곳 고르기 · #15 무거운 장면 요약 · B1b-4 #14 출처 표기(실제 Chromium)
  await page.click('#btn-retry');
  await page.selectOption('#birth-origin', 'melen');
  await page.check('#heavy-soft');
  const heavyStored = await page.evaluate(() => { try { return localStorage.getItem('danmachi.heavySoft'); } catch (_) { return 'ERR'; } });
  check('B1BB-13 무거운 장면 요약 확인란: 저장 가능 환경은 저장 · 불가 환경은 이번 실행만', canStore ? heavyStored === '1' : heavyStored !== '1', heavyStored);
  await runLife();
  const r3 = await page.evaluate(() => ({ card: (document.querySelector('#b1b-result .b1b-card') || {}).textContent || '', src: [...document.getElementById('b1b-source').children].map(e => e.textContent), opts: document.getElementById('birth-origin').options.length }));
  check('B1BB-14 출신지 멜렌 고른 생애: 공유 카드 첫 줄 "항구도시 멜렌 출신 … (출신지 직접 고름)"', /항구도시 멜렌 출신 .*\(출신지 직접 고름\)\n/.test(r3.card) && r3.opts === 8, [r3.card.split('\n')[0], r3.opts]);
  const b14 = await page.evaluate(() => ({ o: S.origin.id, r: S.residenceHistory[0].regionId, l: S.locationHistory[0].regionId, t: String((S.logHistory.find(h => h && h.type === 'event' && h.age === 0) || {}).text || '').replace(/<[^>]+>/g, '') }));
  check('B1BB-14b PT3-A 고른 출신지 멜렌 = 출생 문구 · 첫 거주지 · 첫 위치(실제 Chromium)', b14.o === 'melen' && b14.r === 'melen' && b14.l === 'melen' && b14.t.indexOf('항구도시 멜렌에서') === 0, b14);
  check('B1BB-15 출처 표기 칸: 머리 · 출신지 멜렌 미확인 · 수치 게임 고유 안내', r3.src[0] === '출처 표기 — 원작 확정 / 추론 / 미확인 / 게임 고유' && /^출신지 · 항구도시 멜렌 — 미확인/m.test(r3.src[1] || '') && /게임 고유 규칙/.test(r3.src[1] || ''), r3.src);
  const hv = await page.evaluate(() => { const t = EVENTS.find(e => e.id === 'conscript').text; const n0 = S.logHistory.length; say(t, 'event', 18); const last = document.getElementById('log').lastChild.textContent; return { last, hist: S.logHistory[n0] && S.logHistory[n0].text, t }; });
  check('B1BB-16 요약 켬: 화면 글은 요약 · 연표 기록은 원문(실제 DOM)', hv.last === '18세(무거운 장면 요약) 위험하고 힘든 일이 닥쳤다.' && hv.hist === hv.t, hv);
  await page.click('#btn-retry'); await page.uncheck('#heavy-soft');
  // ChatGPT 1차 QA 수정 1: 실제 Chromium 에서 도감 쓰기만 실패(부분 실패) → 도감은 이번 생애만 · 안내, 전생 기록은 저장 환경이면 정상
  await page.evaluate(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'danmachi.collection') throw new DOMException('quota', 'QuotaExceededError'); return o.call(this, k, v); }; });
  await runLife();
  const q = await page.evaluate(() => { const t = [...document.getElementById('b1b-result').children].map(e => e.textContent); return { col: t.find(x => /^도감 · 업적 수집/.test(x)) || '', all: t.join('\n') }; });
  const colNote = q.all.includes('(이 브라우저에 저장할 수 없어 이번 생애만 셉니다)'), pastNote = q.all.includes('(이 브라우저에 전생 기록을 저장할 수 없어 이번 생애만 보여 줍니다)');
  check('B1BB-17 도감 쓰기 실패(실제 Chromium): 도감 환생 1번 · 도감 안내' + (canStore ? ' · 전생 기록은 저장됨(안내 없음)' : ' · 저장 불가 환경이라 전생 안내도 있음'), /환생 1번/.test(q.col) && colNote && (canStore ? !pastNote : pastNote), [q.col, colNote, pastNote]);
  check('B1BB-10 페이지 오류 · 콘솔 오류 0', errors.length === 0, errors);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (b1b_browser_test ${LOAD} storage=${canStore})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('FAIL  예외 ' + (e && e.stack || e)); console.log('RESULT: FAIL'); process.exitCode = 1; });
