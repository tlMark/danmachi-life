// P3/N1 묶음 3 · 4 화면 확인(ChatGPT 1차 QA 2026-12-04 차단 1 · 수정 1). 실제 Chromium 에서 **관문 켠 임시 사본**의 index.html 을 연다(Mock DOM 아님).
// 표기: [합성] 소속 · 직업 · 위치 · 인연도 · hp · 팔나를 시험이 만들고 showEvent 로 사건을 띄운다. 실패 확정을 위해 클릭 순간에만 Math.random 을 0.999 로 둔다. 실제 생애 결과가 아니다.
// 확인: ares_mobilization 선봉 노출 조건(인연도 50 · hp 26, 팔나/비팔나), 선봉 실패 뒤 hp 1 · 사망 없음 · 실패 문구 표시, C6 고용 종료 연표 문구.
// 사용: node tests/p3n1_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const src = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
// 관문 줄은 게임 폴더의 현재 줄을 읽는다(2026-12-04 활성화 뒤 기본값 모두 켬). 이 시험은 rakia · employEnd 만 켠 사본을 쓴다(기존과 같은 구성).
const GATE_LINE = (() => { const m = fs.readFileSync(path.join(src, 'script.js'), 'utf8').match(/const P3N1_GATES = \{[^}]*\};/g) || []; if (m.length !== 1) throw new Error('관문 줄 1회 일치 아님: ' + m.length); return m[0]; })();
const GATE_TO = 'const P3N1_GATES = { ' + ['regionFilter', 'localTavern', 'lostChildLocal', 'rakia', 'employEnd'].map(k => `${k}: ${k === 'rakia' || k === 'employEnd'}`).join(', ') + ' };';
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'p3n1b-'));
for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(src, x)))]) fs.cpSync(path.join(src, f), path.join(root, f), { recursive: true });
fs.copyFileSync(path.join(src, 'av.js'), path.join(root, 'av.js')); fs.symlinkSync(path.join(src, 'assets'), path.join(root, 'assets'), 'junction');   // 2026-12-23 소재 연결(junction: Windows 관리자 권한 없이도 됨, Linux 는 무시): 사본에도 av.js · 소재(링크)를 둬 없는 파일 오류(콘솔)가 나지 않게(의도적 시험 변경)
{ const p = path.join(root, 'script.js'), s = fs.readFileSync(p, 'utf8'); if (s.split(GATE_LINE).length !== 2) throw new Error('관문 줄 1회 일치 아님');
  fs.writeFileSync(p, s.replace(GATE_LINE, () => GATE_TO)); }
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
  const errors = []; let page;
  const open = async () => { if (page) await page.close(); page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html'); };
  for (const falna of [true, false]) {
    const tag = falna ? '팔나판' : '비팔나판';
    await open();
    const prep = async (bond, hp) => page.evaluate(([falna, bond, hp]) => {
      document.getElementById('auto').checked = false; startLife();
      const a = 30; S.age = a; S.chronologicalAge = a; S.phase = a; S.physicalAge = a;
      S.familia = gachaData.familias.find(f => f.id === 'ares'); setJob('soldier');
      S.residence = { regionId: 'rakia', since: 20 }; S.location = { regionId: 'rakia', since: 20 };
      S.flags = S.flags.filter(f => f !== 'falna'); if (falna) S.flags.push('falna');
      S.bond = bond; S.hp = hp; S.pendingFollowup = null; S.currentEventId = null; S.cause = '';
      document.getElementById('log').innerHTML = '';
      showEvent(EVENTS.find(e => e.id === 'ares_mobilization'));
      return [...document.querySelectorAll('#choices button')].map(b => b.innerText.trim());
    }, [falna, bond, hp]);
    const has = (btns) => btns.some(t => t.includes('동료들의 부탁으로 선봉에 선다'));
    const b1 = await prep(90, 90), b2 = await prep(49, 90), b3 = await prep(90, 25);
    check(`PB-1 ${tag} [합성] 인연도 90 · hp 90: 선봉 + 보급 버튼`, has(b1) && b1.some(t => t.includes('후방 보급을 맡는다')), b1);
    check(`PB-2 ${tag} [합성] 인연도 49: 선봉 버튼 없음`, !has(b2), b2);
    check(`PB-3 ${tag} [합성] hp 25: 선봉 버튼 없음`, !has(b3), b3);
    await prep(90, 26);
    await page.evaluate(() => { window.__mr = Math.random; Math.random = () => 0.999; });
    await page.locator('#choices button', { hasText: '동료들의 부탁으로 선봉에 선다' }).first().click();
    await page.evaluate(() => { Math.random = window.__mr; });
    const r = await page.evaluate(() => ({ hp: S.hp, cause: S.cause, log: document.getElementById('log').innerText, resultVisible: !!(document.getElementById('result-content') || {}).offsetParent, buttons: document.querySelectorAll('#choices button').length }));
    check(`PB-4 ${tag} [합성] hp 26 선봉 실패: hp 1 · 사인 없음 · 결과 화면 아님 · 실패 문구 표시 · 다음 버튼 있음`, r.hp === 1 && !r.cause && !r.resultVisible && r.log.includes('격전 속에서 크게 다쳤다.') && r.buttons > 0, r);
  }
  // C6 고용 종료 연표 문구(합성): 길드 고용 · 상인 50세에 retire[0]
  await open();
  const c6 = await page.evaluate(() => {
    document.getElementById('auto').checked = false; startLife();
    const a = 50; S.age = a; S.chronologicalAge = a; S.phase = a; S.physicalAge = a; setJob('merchant');
    const org = gachaData.organizations.find(o => o.id === 'guild'); S.employer = { id: org.id, label: org.label, kind: org.kind, since: 40 };
    S.pendingFollowup = null; S.currentEventId = null; document.getElementById('log').innerHTML = '';
    const e = EVENTS.find(x => x.id === 'retire'); showEvent(e);
    const btn = [...document.querySelectorAll('#choices button')].find(b => b.innerText.includes('후배를 가르친다')); btn.click();
    return { employer: S.employer, job: S.job, log: document.getElementById('log').innerText, quit: S.logHistory.filter(h => h.kind === 'employer_quit').map(h => h.text) };
  });
  check('PB-5 [합성] C6: retire[0] 뒤 고용처 null · 직업 retired · 연표 "길드의 일을 그만두었다." 1줄 · 화면 표시', c6.employer === null && c6.job === 'retired' && c6.quit.length === 1 && c6.quit[0] === '길드의 일을 그만두었다.' && c6.log.includes('길드의 일을 그만두었다.'), c6);
  check('PB-6 페이지 오류 · console.error 0', errors.length === 0, errors);
  await browser.close();
  fs.rmSync(root, { recursive: true, force: true });
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (p3n1_browser_test, load=${LOAD})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('FAIL  실행 오류 ' + e.message); console.log('RESULT: FAIL (p3n1_browser_test, load=' + LOAD + ')'); fs.rmSync(root, { recursive: true, force: true }); process.exitCode = 1; });
