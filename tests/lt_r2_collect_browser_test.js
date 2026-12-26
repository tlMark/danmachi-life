// LT-R2 끝-끝 시험(Chromium): 게임 쪽 기록기 · 동의 화면 · 보내기(lt_collect.js) ↔ Worker(lt_r2/worker) ↔ Mock D1.
// 배포 주소 흉내: Playwright 가 https://lifeindunmanchu.augusti.workers.dev/* 요청을 가로채 저장소 파일을 돌려주고, /api/* 는 Node 안의 Worker 처리기로 넘긴다.
//   - 사이트 키: 저장소의 lt_collect.js 는 siteKey 가 비어 있어 꺼져 있다. '켠 사본' 시험은 응답에서 siteKey 를 Cloudflare 시험용 키(1x00000000000000000000AA)로 바꿔 준다(합성).
//   - Turnstile 스크립트 · siteverify 는 시험용 흉내(합성). 실제 Cloudflare · 실제 배포 · 실제 사람 손 조작은 쓰지 않는다(미실행).
//   - 재연 대조: D1 에 저장된 기록을 file:// · inline 페이지에서 재연 계약 v4 재연기(tests/lib/lt_replay_lib.js)로 돌려 결과 digest 가 같은지 본다.
// 사용: node tests/lt_r2_collect_browser_test.js (실패 1건 이상이면 종료 코드 1)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
const { fakeD1 } = require('./lib/fake_d1');
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const HOST = 'https://lifeindunmanchu.augusti.workers.dev';
const TEST_SITEKEY = '1x00000000000000000000AA';
let total = 0, fail = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined ? '  | ' + JSON.stringify(note) : ''}`); };
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rnd = mulberry(20261221);

// Turnstile siteverify 흉내(Worker 가 Node 의 fetch 로 부름)
const SV = { calls: 0 };
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url) === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') { SV.calls++; const b = JSON.parse(init.body); const ok = b.secret === '1x0000000000000000000000000000000AA' && b.response === 'XXXX.DUMMY.TOKEN.XXXX'; return new Response(JSON.stringify({ success: ok, hostname: 'lifeindunmanchu.augusti.workers.dev' }), { headers: { 'content-type': 'application/json' } }); }
  SV.other = (SV.other || 0) + 1; throw new Error('시험 중 외부 요청 금지: ' + url);
};
const TURNSTILE_STUB = `window.turnstile = { render(el, o) { window.__tsRenders = (window.__tsRenders || 0) + 1; setTimeout(() => o.callback('XXXX.DUMMY.TOKEN.XXXX'), 20); return 'w' + window.__tsRenders; } };`;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

async function hostPage(browser, W, env, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  if (opts.gpc) await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true, configurable: true }); });
  const net = { api: [], ts: 0, other: [], posts: [], buildFetch: 0, buildDelay: 0 };
  await ctx.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.hostname === 'challenges.cloudflare.com') { net.ts++; return route.fulfill({ status: 200, contentType: 'application/javascript', body: TURNSTILE_STUB }); }
    if (url.origin !== HOST) { net.other.push(req.url()); return route.abort(); }
    if (url.pathname.startsWith('/api/')) {
      net.api.push(url.pathname);
      if (req.method() === 'POST') net.posts.push({ path: url.pathname, body: req.postData(), origin: req.headers().origin || null });
      if (opts.apiFail) return route.fulfill({ status: 500, contentType: 'application/json', body: '{"ok":false}' });
      const r = await W.default.fetch(new Request(req.url(), { method: req.method(), headers: req.headers(), body: req.method() === 'POST' ? req.postData() : undefined }), env);
      return route.fulfill({ status: r.status, headers: Object.fromEntries(r.headers.entries()), body: await r.text() });
    }
    const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    if (req.resourceType() === 'fetch') { net.buildFetch++; if (net.buildDelay) await new Promise(r => setTimeout(r, net.buildDelay)); }   // build 지문 계산용 게임 파일 다시 받기
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: 'nf' });
    let body = fs.readFileSync(file, 'utf8');
    if (rel === 'lt_collect.js') body = body.replace(/siteKey: '[^']*',/, opts.key !== false ? `siteKey: '${TEST_SITEKEY}',` : "siteKey: '',");   // 켠 사본은 시험용 키(합성), key:false 는 비운 사본(합성) — 2026-12-23 수집 켜기 뒤 저장소 값은 실제 사이트 키
    return route.fulfill({ status: 200, contentType: MIME[path.extname(rel)] || 'text/plain', body });
  });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console.error: ' + m.text()); });
  await page.goto(HOST + '/index.html', { waitUntil: 'load' });
  return { ctx, page, errors, net };
}
const ended = page => page.evaluate(() => !!(S && S.cause) && document.getElementById('screen-result').classList.contains('active'));
async function playLife(page, { auto = false, seed = null, started = false } = {}) {
  if (!started) {
  if (seed != null) await page.fill('#life-seed', String(seed));
  await page.evaluate(a => { const e = document.getElementById('auto'); if (e) e.checked = a; const sp = document.getElementById('auto-speed'); if (sp) { sp.value = '0.25'; sp.dispatchEvent(new Event('change')); } }, auto);
  await page.click('#btn-start');
  }
  for (let g = 0; g < 4000; g++) {
    if (await ended(page)) break;
    if (auto && rnd() < 0.7) { await page.waitForTimeout(120); continue; }
    const n = await page.locator('#choices button').count();
    if (!n) { await page.waitForTimeout(20); continue; }
    const j = Math.floor(rnd() * n);
    try { if (rnd() < 0.15) await page.locator('#choices button').nth(j).click({ timeout: 800 }); else await page.evaluate(j => { const b = document.querySelectorAll('#choices button')[j]; if (b) b.click(); }, j); } catch (_) {}
  }
  await page.waitForFunction(() => S && S.cause && document.getElementById('screen-result').classList.contains('active'), null, { timeout: 60000 });
  await page.waitForTimeout(150);
}
const cardText = page => page.evaluate(() => { const c = document.getElementById('lt-card'); return c ? c.innerText : null; });
const toStart = page => page.evaluate(() => { switchScreen('screen-start'); });
const rows = async env => (await env.DB.prepare('SELECT * FROM lives ORDER BY rowid').all()).results;

(async () => {
  const browser = await chromium.launch();
  console.log(`환경: node=${process.version} chromium=${browser.version()} os=${process.platform} root=${root()} — 배포 주소 흉내(route) · Mock D1(node:sqlite) · Turnstile 흉내(합성)`);
  function root() { return ROOT; }
  const W = await import(pathToFileURL(path.join(ROOT, 'lt_r2', 'worker', 'index.js')).href);
  const SCHEMA = path.join(ROOT, 'lt_r2', 'worker', 'schema.sql');
  const mkEnv = () => ({ DB: fakeD1(SCHEMA), TURNSTILE_SECRET: '1x0000000000000000000000000000000AA', ACCEPT_RULESETS: '036e9d7', ALLOWED_HOSTS: 'lifeindunmanchu.augusti.workers.dev', ADMIN_TOKEN: 't' });

  // E1 file:// · inline 에서는 아무것도 하지 않음
  for (const LOAD of ['file', 'inline']) {
    const lib = require('./lib/lt_replay_lib').make(ROOT, LOAD);
    const ctx = await browser.newContext(); const page = await ctx.newPage(); const reqs = [];
    page.on('request', r => { if (!/^(file|about|data):/.test(r.url())) reqs.push(r.url()); });
    if (LOAD === 'inline') { await page.goto('about:blank'); await page.setContent(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, h) => '<style>' + fs.readFileSync(path.join(ROOT, h), 'utf8') + '</style>').replace(/<script src="([^"]+)"><\/script>/g, (m, s) => '<script>' + fs.readFileSync(path.join(ROOT, s), 'utf8') + '\n</script>'), { waitUntil: 'load' }); }
    else await page.goto(pathToFileURL(path.join(ROOT, 'index.html')).href);
    const st = await page.evaluate(() => ({ active: window.LT_COLLECT && window.LT_COLLECT.active, row: !!document.getElementById('lt-settings'), wrapped: String(b1bPrepareSeed).includes('againFlag') || String(endLife).includes('pending') }));
    await playLife(page, { auto: false });
    const card = await page.evaluate(() => !!document.getElementById('lt-card'));
    check(`E1 ${LOAD}: 꺼짐(active false) · 설정 줄 없음 · 함수 감싸기 없음 · 끝 화면 카드 없음 · 바깥 요청 0`, st.active === false && !st.row && !st.wrapped && !card && reqs.length === 0, { st, card, reqs: reqs.slice(0, 3) });
    await ctx.close(); void lib;
  }

  // E2 배포 주소인데 사이트 키가 비어 있음(비운 사본 — 끄는 법 확인) → 꺼짐, 요청 0
  { const src = fs.readFileSync(path.join(ROOT, 'lt_collect.js'), 'utf8'); const m = src.match(/siteKey: '([^']*)',/);
    check('E0a 저장소 lt_collect.js 사이트 키 = 루카 승인 값(2026-12-23 "지금 켜기") · 주소 목록 그대로', !!m && m[1] === '0x4AAAAAAG9asPu63V8Y6pRO' && src.includes("hosts: Object.freeze(['lifeindunmanchu.augusti.workers.dev'])"), m && m[1]); }
  { const env = mkEnv(); const { ctx, page, errors, net } = await hostPage(browser, W, env, { key: false });
    const st = await page.evaluate(() => ({ active: window.LT_COLLECT.active, row: !!document.getElementById('lt-settings') }));
    await playLife(page, { auto: true });
    check('E2 배포 주소 · 사이트 키 빈 값(비운 사본): 꺼짐 · 설정 줄 없음 · /api · Turnstile 요청 0 · 오류 0', st.active === false && !st.row && net.api.length === 0 && net.ts === 0 && errors.length === 0, { st, net, errors });
    await ctx.close(); }

  // E3~E6 · E9 · E11 · E12: 켠 사본(합성 사이트 키)
  const env = mkEnv();
  const { ctx, page, errors, net } = await hostPage(browser, W, env);
  { const st = await page.evaluate(() => ({ active: window.LT_COLLECT.active, row: !!document.getElementById('lt-settings'), v: document.getElementById('lt-consent').value, ls: localStorage.getItem('danmachi.ltConsent') }));
    check('E3 켠 사본: active · 시작 화면 설정 줄 · 기본 끔(저장값 없음)', st.active === true && st.row && st.v === 'off' && st.ls === null, st); }
  for (const w of [1100, 390]) {   // AL-1 줄 맞추기(2026-12-23): 익명 통계 줄이 두 줄로 꺾이지 않고, 펼치면 칸 전체 폭
    const old = page.viewportSize(); await page.setViewportSize({ width: w, height: 900 });
    const g = await page.evaluate(() => {
      const R = e => e.getBoundingClientRect(), row = document.getElementById('lt-settings'), ds = [...row.querySelectorAll(':scope > details')], heavy = document.getElementById('heavy-soft').closest('.opt-row');
      const o = { row: R(row).left - R(heavy).left, w: R(row).width - R(heavy).width, label: R(row.querySelector('label')).height, sum: ds.map(d => R(d.querySelector('summary')).height), top: R(ds[0]).top - R(ds[1]).top };
      ds.forEach(d => { d.open = true; }); o.open = ds.map(d => R(row).width - R(d).width); ds.forEach(d => { d.open = false; }); return o;
    });
    check(`E1b ${w}px 익명 통계 줄 맞춤: 다른 설정 줄과 같은 자리 · 이름표와 접는 글이 각각 한 줄 · 펼치면 전체 폭`, Math.abs(g.row) <= 1 && Math.abs(g.w) <= 1 && g.label < 34 && g.sum.every(h => h < 30) && Math.abs(g.top) <= 1 && g.open.every(x => Math.abs(x) <= 1), g);
    await page.setViewportSize(old);
  }
  await playLife(page, { auto: false });
  { const t = await cardText(page); check('E3 처음 끝 화면: 참여 안내 1회(기본 끔) · 요청 0', /익명 통계 참여 안내/.test(t || '') && net.api.length === 0 && net.ts === 0, { t: (t || '').slice(0, 40), net }); }
  { const n = await page.evaluate(() => { const c = document.getElementById('lt-card'); const d = c && c.querySelector('.lt-notice'); return { short: [...c.querySelectorAll(':scope > .lt-note')].map(x => x.textContent)[0] || '', items: d ? [...d.querySelectorAll('.lt-note b')].map(b => b.textContent) : [], set: !!document.querySelector('#lt-settings .lt-notice'), tech: /기록 형식 번호, 게임 안 무작위 값을 쓴 횟수, 삭제 확인용 값/.test(d ? d.textContent : '') }; });
    check('E3b G-4 확정 문구: 짧은 판 그대로 · 자세히 보기 6항목(삭제 코드 분실 포함) · 설정 줄에도 자세히 보기', n.short === "원하시면 끝난 생애의 결과를 이름 없이 모아 '실제 플레이 생명표'를 만드는 데 보탤 수 있습니다.\n기본으로 설정된 것은 '보내지 않음'이고, 참여해도 매 생애마다 물어봅니다." && n.items.length === 6 && n.items.some(x => /잃어버리면/.test(x)) && n.set && n.tech, n); }
  await toStart(page); await playLife(page, { auto: true });
  { const t = await cardText(page); check('E3 두 번째 생애(끔 · 안내 본 뒤): 카드 없음 · 요청 0', !t && net.api.length === 0 && net.ts === 0, { t, net }); }
  // E4 매번 묻기
  await page.evaluate(() => { localStorage.removeItem('danmachi.ltIntroSeen'); }); await toStart(page); await playLife(page, { auto: false });
  await page.click('#lt-card button:has-text("매번 묻기로 참여")');
  { const t = await cardText(page); const ls = await page.evaluate(() => localStorage.getItem('danmachi.ltConsent')); check('E4 안내에서 매번 묻기로 참여 → 저장 ask · 묻는 카드로 바뀜 · 요청 0', ls === 'ask' && /보낼까요/.test(t) && net.api.length === 0 && net.ts === 0, { ls, net }); }
  await page.click('#lt-card button:has-text("보내지 않기")');
  check('E4 보내지 않기 → 요청 0 · Turnstile 0', net.api.length === 0 && net.ts === 0, net);
  await toStart(page); await playLife(page, { auto: true });
  const pre = await page.evaluate(() => ({ seed: b1bLifeSeed(), age: S.age, cause: S.cause }));
  // E14a 보낼 내용 보기 = 실제 보낼 묶음 원문(줄이거나 가리지 않음), 칸별 전송 · 저장 설명
  const pv = await page.evaluate(() => { const d = document.querySelector('#lt-card .lt-preview'); if (d) d.open = true; const t = document.querySelector('#lt-card .lt-pre-payload'); return { text: t ? t.textContent : null, fields: [...document.querySelectorAll('#lt-card .lt-fields li')].map(li => li.textContent) }; });
  let pvObj = null; try { pvObj = JSON.parse(pv.text); } catch (_) {}
  check('E14a 보낼 내용 보기: JSON 원문 · id/del 32자리 그대로 · inputs 는 배열 원문 · build null(보낼 때 채움)', !!pvObj && /^[0-9a-f]{32}$/.test(pvObj.id) && /^[0-9a-f]{32}$/.test(pvObj.del) && Array.isArray(pvObj.inputs) && pvObj.inputs.length > 0 && pvObj.inputs.every(e => typeof e === 'object' && 'r' in e) && pvObj.build === null && !('ts' in pvObj), pvObj && { id: pvObj.id, n: pvObj.inputs && pvObj.inputs.length, build: pvObj.build });
  check('E14a 칸별 설명: del 은 SHA-256 만 저장 · ts 는 저장 안 함 · build 는 보낼 때 채움', pv.fields.some(t => /^del\b.*SHA-256 만 저장/.test(t)) && pv.fields.some(t => /^ts\b.*저장 안 함/.test(t)) && pv.fields.some(t => /^build\b.*보낼 때/.test(t)), pv.fields);
  await page.click('#lt-card button:has-text("보내기")');
  await page.waitForFunction(() => /보냈습니다/.test((document.getElementById('lt-card') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => {});
  let sentCode = null;
  { const t = await cardText(page); const rs = await rows(env); sentCode = (/삭제 코드[^:]*: ([0-9a-f]{32}\.[0-9a-f]{32})/.exec(t || '') || [])[1];
    check('E4 보내기 → Turnstile 1회 · submit 1회 · 접수 번호 · 삭제 코드 표시 · D1 1건', net.ts === 1 && net.api.filter(p => p.endsWith('/submit')).length === 1 && /접수 번호: [0-9a-f]{12}/.test(t) && !!sentCode && rs.length === 1, { net, rows: rs.length, t: (t || '').slice(0, 80) });
    const r = rs[0] || {}; const inputs = JSON.parse(r.inputs || '[]'); const settings = JSON.parse(r.settings || '{}');
    // 2026-12-24: 헛돈 자동 고르기 줄(t=d, 이주 선택)은 계약상 sc 없이 tid · tk 로 적는다. 무작위 시드 생애에 d 가 있으면 이 확인만 가끔 실패하던 것을 종류별로 정확히 본다(재현 시드 329568237)
    check('E4 저장 기록: 시드 · 규칙 · build 12자리 · 사망 기록 나이 · 입력 기록(재연 계약 v4 형식)', r.seed === pre.seed && r.ruleset === '036e9d7' && /^[0-9a-f]{12}$/.test(r.build) && r.age === pre.age && inputs.length > 0 && inputs.every(e => 'r' in e && (e.t === 'd' ? !('sc' in e) && Number.isInteger(e.tid) && e.tk === 'relocate' : 'sc' in e)) && settings.auto === true, { seed: r.seed, pre, build: r.build, n: inputs.length });
    check('E4 저장 기록에 이름 · 성찰 문장 · 삭제 코드 원문 없음', !/player-name|reflections/.test(JSON.stringify(r)) && !(sentCode && JSON.stringify(r).includes(sentCode.split('.')[1])));
    // E14b 보낸 내용 = 실제 POST 본문, 미리보기와 build · ts 밖에는 같은 값
    { const post = net.posts.filter(x => x.path.endsWith('/submit')).slice(-1)[0] || {}; const shown = await page.evaluate(() => { const t = document.querySelector('#lt-card .lt-pre-sent'); return t ? t.textContent : null; });
      let sb = null; try { sb = JSON.parse(post.body); } catch (_) {}
      const same = !!sb && !!pvObj && Object.keys(pvObj).every(k => k === 'build' || JSON.stringify(pvObj[k]) === JSON.stringify(sb[k])) && Object.keys(sb).every(k => k in pvObj || k === 'ts');
      check('E14b 보낸 내용 그대로 보기 = 실제 POST 본문(바이트 같음) · 미리보기와 build · ts 밖 값 같음 · build 12자리', shown === post.body && same && /^[0-9a-f]{12}$/.test(sb.build) && sb.ts === 'XXXX.DUMMY.TOKEN.XXXX', { shownEq: shown === post.body, same });
      check('E16 브라우저가 submit POST 에 Origin(배포 주소)을 붙임 — Worker Origin 누락 거부와 맞음', post.origin === HOST, post.origin); }
    // E14c 삭제 코드 복사 · 보존 선택 · 안내 (QA1 재검수 수정 1 · 안 A: 기본 남기지 않음)
    { const st0 = await page.evaluate(() => ({ keep: document.getElementById('lt-keep').checked, warn: !document.querySelector('#lt-card .lt-warn').hidden, note: !document.querySelector('#lt-card .lt-keep-note').hidden, ls: localStorage.getItem('danmachi.ltSent') }));
      check('E14c 기본 남기지 않음: 체크 해제 · localStorage 에 삭제 코드 없음 · "잃어버리면 지울 수 없음" 안내 보임', !st0.keep && st0.warn && !st0.note && !!sentCode && !(st0.ls || '').includes(sentCode), st0);
      await page.click('#lt-card button:has-text("삭제 코드 복사")'); await page.waitForTimeout(150);
      const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(e => 'ERR ' + e.message);
      check('E14c 삭제 코드 복사 → 클립보드 = 삭제 코드', clip === sentCode, clip && clip.slice(0, 20));
      await page.click('#lt-keep');
      const st1 = await page.evaluate(() => ({ warn: !document.querySelector('#lt-card .lt-warn').hidden, note: !document.querySelector('#lt-card .lt-keep-note').hidden, text: document.querySelector('#lt-card .lt-keep-note').textContent, ls: localStorage.getItem('danmachi.ltSent') }));
      check('E14c 직접 체크 → 그때만 저장 · 공용 기기 위험 · 최대 50건 안내 보임', (st1.ls || '').includes(sentCode) && !st1.warn && st1.note && /공용/.test(st1.text) && /50건/.test(st1.text), st1);
      await page.click('#lt-keep');
      const st2 = await page.evaluate(() => ({ ls: localStorage.getItem('danmachi.ltSent'), warn: !document.querySelector('#lt-card .lt-warn').hidden }));
      check('E14c 다시 해제 → 목록에서 빠짐 · 안내 다시 보임', !(st2.ls || '').includes(sentCode) && st2.warn, st2); }
    // 재연 대조(file · inline): 게임 쪽 기록기가 만든 기록이 계약 v4 재연기로 같은 생애를 만드는지
    for (const LOAD of ['file', 'inline']) {
      const lib = require('./lib/lt_replay_lib').make(ROOT, LOAD);
      const rr = await lib.replay(browser, r.seed, settings, inputs);
      check(`E4 저장 기록을 ${LOAD} 에서 재연 계약 v4 로 재연 → 거부 없음 · endDigest · fullDigest 가 보낸 값과 같음`, !rr.bad && rr.dig && rr.dig.end === r.end_digest && rr.dig.full === r.full_digest && rr.dig.rng === r.rng, { bad: rr.bad, dig: rr.dig, sent: { end: r.end_digest, full: r.full_digest, rng: r.rng } });
    }
  }
  // E5 지우기
  await page.click('#lt-card button:has-text("이 기록 지우기")'); await page.waitForTimeout(300);
  { const rs = await rows(env); const tb = (await env.DB.prepare('SELECT * FROM tombstones').all()).results; check('E5 이 기록 지우기 → D1 0건 · 묘비 1건', rs.length === 0 && tb.length === 1, { rows: rs.length, tb: tb.length }); }
  // E6 자동은 확인을 한 번 더
  await toStart(page);
  await page.selectOption('#lt-consent', 'auto');
  { const st = await page.evaluate(() => ({ ls: localStorage.getItem('danmachi.ltConsent'), v: document.getElementById('lt-consent').value, box: !document.querySelector('.lt-confirm').hidden })); check('E6 자동 고름 → 확인 창만 뜸 · 저장값 ask 그대로', st.ls === 'ask' && st.v === 'ask' && st.box, st); }
  await page.click('.lt-confirm button:has-text("취소")');
  { const ls = await page.evaluate(() => localStorage.getItem('danmachi.ltConsent')); check('E6 취소 → ask 유지', ls === 'ask', ls); }
  await page.selectOption('#lt-consent', 'auto'); await page.click('.lt-confirm button:has-text("자동으로 보내기")');
  { const ls = await page.evaluate(() => localStorage.getItem('danmachi.ltConsent')); check('E6 자동으로 보내기 확인 → auto 저장', ls === 'auto', ls); }
  { const before = net.api.filter(p => p.endsWith('/submit')).length; await playLife(page, { auto: false });
    await page.waitForFunction(() => /보냈습니다/.test((document.getElementById('lt-card') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => {});
    const after = net.api.filter(p => p.endsWith('/submit')).length; check('E6 자동: 누르지 않아도 1회 보냄 · D1 1건', after === before + 1 && (await rows(env)).length === 1, { before, after }); }
  // E11 시드 방식
  await page.evaluate(() => localStorage.setItem('danmachi.ltConsent', 'ask'));
  await toStart(page); await playLife(page, { auto: true, seed: 424242 });
  await page.click('#lt-card button:has-text("보내기")'); await page.waitForFunction(() => /보냈습니다/.test((document.getElementById('lt-card') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => {});
  await page.click('.b1b-again');
  await page.waitForFunction(() => typeof b1bLifeSeed === 'function' && b1bLifeSeed() != null && !(S && S.cause), null, { timeout: 15000 }).catch(() => {});
  { const seedNow = await page.evaluate(() => b1bLifeSeed()); check('E11 같은 시드로 다시 → 같은 시드로 새 생애 시작', seedNow === 424242, seedNow); }
  await playLife(page, { auto: true, started: true });
  { const t = await cardText(page); check('E11 같은 규칙 · 같은 시드 두 번째 생애도 묻는 카드는 뜸(서버가 1건만 저장)', /보낼까요/.test(t || ''), (t || '').slice(0, 30)); }
  await page.click('#lt-card button:has-text("보내기")'); await page.waitForFunction(() => /보냈습니다/.test((document.getElementById('lt-card') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => {});
  { const rs = await rows(env); const s42 = rs.filter(r => r.seed === 424242); check('E11 입력한 시드 = typed, (규칙, 시드) 1건만 저장', s42.length === 1 && s42[0].seed_mode === 'typed', s42.map(r => r.seed_mode)); }
  // E9 보내기 직전 철회
  await toStart(page); await playLife(page, { auto: true });
  { const before = net.api.length, tsb = net.ts; await page.evaluate(() => localStorage.setItem('danmachi.ltConsent', 'off')); await page.click('#lt-card button:has-text("보내기")'); await page.waitForTimeout(500);
    check('E9 카드가 뜬 뒤 끔으로 바꾸고 보내기 → 요청 0(보내기 직전 다시 읽음)', net.api.length === before && net.ts === tsb, { api: net.api.length - before, ts: net.ts - tsb }); }
  // E15 동의 철회 경합(ChatGPT 참고 1): Turnstile 토큰을 받은 뒤 build 지문 계산(게임 파일 다시 받기) 중에 끔으로 바꿈 → submit 0
  await page.evaluate(() => localStorage.setItem('danmachi.ltConsent', 'ask'));
  await toStart(page); await playLife(page, { auto: true });
  { const sub0 = net.api.filter(p => p.endsWith('/submit')).length, n0 = (await rows(env)).length, ts0 = await page.evaluate(() => window.__tsRenders || 0), bf0 = net.buildFetch;
    net.buildDelay = 400;
    await page.click('#lt-card button:has-text("보내기")');
    for (let k = 0; k < 100 && net.buildFetch === bf0; k++) await page.waitForTimeout(20);
    const tsAt = await page.evaluate(() => window.__tsRenders || 0);
    await page.evaluate(() => localStorage.setItem('danmachi.ltConsent', 'off'));
    await page.waitForTimeout(400 * 13 + 800); net.buildDelay = 0;
    const sub1 = net.api.filter(p => p.endsWith('/submit')).length, n1 = (await rows(env)).length, t = await cardText(page);
    check('E15 토큰 받은 뒤 지문 계산 중 끔 → 실제 POST 직전 다시 읽어 submit 0 · D1 그대로 · 카드 비움', net.buildFetch > bf0 && tsAt === ts0 + 1 && sub1 === sub0 && n1 === n0 && !t, { buildFetch: net.buildFetch - bf0, ts: tsAt - ts0, submit: sub1 - sub0, rows: n1 - n0, t }); }
  // E14d 시작 화면 '이 브라우저에 남긴 기록' 목록에서 지우기
  { await page.evaluate(() => localStorage.setItem('danmachi.ltConsent', 'ask'));
    await toStart(page); await playLife(page, { auto: true });
    await page.click('#lt-card button:has-text("보내기")'); await page.waitForFunction(() => /보냈습니다/.test((document.getElementById('lt-card') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => {});
    const code = (/삭제 코드[^:]*: ([0-9a-f]{32}\.[0-9a-f]{32})/.exec(await cardText(page) || '') || [])[1]; const n0 = (await rows(env)).length;
    // 오래된 항목 49건을 미리 채운 뒤 직접 체크 → 50건 · 51번째에서 가장 오래된 것부터 빠짐
    await page.evaluate(() => localStorage.setItem('danmachi.ltSent', JSON.stringify(Array.from({ length: 50 }, (_, k) => ({ receipt: 'old' + k, code: 'f'.repeat(32) + '.' + String(k).padStart(32, '0') })))));
    await page.click('#lt-keep');
    const lim = await page.evaluate(() => JSON.parse(localStorage.getItem('danmachi.ltSent') || '[]'));
    check('E14e 50건 찬 상태에서 남김 → 50건 유지 · 가장 오래된 1건 빠짐 · 새 코드는 맨 뒤', lim.length === 50 && lim[0].receipt === 'old1' && lim[49].code === code, { n: lim.length, first: lim[0] && lim[0].receipt });
    await toStart(page); await page.evaluate(() => { document.querySelector('.lt-del').open = true; });
    const listNote = await page.evaluate(() => (document.querySelector('#lt-saved .lt-note') || {}).textContent || '');
    check('E14e 시작 화면 목록 안내: 최대 50건 · 오래된 것부터 빠짐 · 함께 쓰는 사람도 볼 수 있음', /50건/.test(listNote) && /오래된 것부터/.test(listNote) && /함께 쓰는/.test(listNote), listNote);
    const rowsShown = await page.locator('#lt-saved .lt-saved-row').count();
    await page.locator('#lt-saved .lt-saved-row').last().locator('button:has-text("지우기")').click(); await page.waitForTimeout(400);
    const n1 = (await rows(env)).length, ls = await page.evaluate(() => localStorage.getItem('danmachi.ltSent'));
    check('E14d 시작 화면 남긴 기록 목록 → 지우기 한 번에 D1 에서 삭제 · 목록에서도 빠짐', !!code && rowsShown === 50 && n1 === n0 - 1 && !(ls || '').includes(code), { rowsShown, n0, n1 }); }
  // E12 삭제 코드 입력으로 지우기
  await page.evaluate(() => localStorage.setItem('danmachi.ltConsent', 'ask'));
  await toStart(page); await playLife(page, { auto: true });
  await page.click('#lt-card button:has-text("보내기")'); await page.waitForFunction(() => /보냈습니다/.test((document.getElementById('lt-card') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => {});
  { const code = (/삭제 코드[^:]*: ([0-9a-f]{32}\.[0-9a-f]{32})/.exec(await cardText(page) || '') || [])[1]; const n0 = (await rows(env)).length;
    await toStart(page); await page.evaluate(() => { document.querySelector('.lt-del').open = true; }); await page.fill('#lt-del-code', code || ''); await page.click('.lt-del button:has-text("지우기")'); await page.waitForTimeout(400);
    const n1 = (await rows(env)).length; check('E12 시작 화면에서 삭제 코드 입력 → 그 기록 지워짐', !!code && n1 === n0 - 1, { n0, n1 }); }
  check('E13 켠 사본 전 과정 페이지 오류 0 · 배포 주소 밖 요청 0(Turnstile 흉내 제외)', errors.length === 0 && net.other.length === 0, { errors: errors.slice(0, 3), other: net.other.slice(0, 3) });
  await ctx.close();

  // E7 GPC: 자동 저장돼 있어도 묻는 카드
  { const env2 = mkEnv(); const h = await hostPage(browser, W, env2, { gpc: true });
    await h.page.evaluate(() => { localStorage.setItem('danmachi.ltConsent', 'auto'); localStorage.setItem('danmachi.ltIntroSeen', '1'); }); await h.page.reload({ waitUntil: 'load' });
    const note = await h.page.evaluate(() => { const n = [...document.querySelectorAll('#lt-settings .lt-note')].find(x => /GPC/.test(x.textContent)); return n ? !n.hidden : false; });
    await playLife(h.page, { auto: true }); const t = await cardText(h.page);
    check('E7 GPC 켬 + 자동 저장: 설정에 GPC 안내 · 끝 화면은 묻는 카드 · 요청 0', note && /보낼까요/.test(t || '') && /GPC/.test(t || '') && h.net.api.length === 0 && h.net.ts === 0, { note, t: (t || '').slice(0, 50), net: h.net });
    await h.page.click('#lt-card button:has-text("보내기")'); await h.page.waitForFunction(() => /보냈습니다/.test((document.getElementById('lt-card') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => {});
    check('E7 GPC 에서도 직접 누른 보내기는 됨', (await rows(env2)).length === 1);
    await h.ctx.close(); }
  // E17 UI-1(2026-12-23): 성찰 답 선택지 · 직접 적기 · 시간 단추 하나 — 답 글은 기록에 없고, 기록은 계약 v4 로 그대로 재연된다
  for (const seed of [7, 31337, 2026]) { const env4 = mkEnv(); const h = await hostPage(browser, W, env4); const q = h.page;
    await q.evaluate(() => { localStorage.setItem('danmachi.ltConsent', 'ask'); localStorage.setItem('danmachi.ltIntroSeen', '1'); });
    await q.fill('#life-seed', String(seed)); await q.evaluate(() => { const r = document.getElementById('reflect-show'); if (!r.checked) r.click(); setAutoSpeed(0.25); const sp = document.getElementById('auto-speed'); sp.value = '0.25'; });
    const w14 = { 7: 'same', 31337: 'any', 2026: 'opposite' }[seed]; if (w14 !== 'opposite') await q.evaluate(v => { w14SetPref(v); }, w14);   // 2026-12-24 연인 성별 고정: 7 · 31337 은 고정 전 기록처럼 옛 값으로 만들어, 새 판에서도 그 값대로 재연되는지 본다
    await q.click('#btn-start');
    const secret = '비밀글 가나다 ' + seed, answers = []; let nCard = 0, did = 0, foc = 0;
    const st = () => q.evaluate(() => ({ end: !!(S && S.cause), age: S ? S.age : 0, open: !!document.querySelector('#choices [data-reflection="open"]'), n: document.querySelectorAll('#choices button').length }));
    for (let g = 0; g < 6000; g++) {
      const c = await st(); if (c.end) break;
      if (c.open) { nCard++;
        if (nCard % 2) { await q.click('#choices [data-reflection="open"]'); await q.fill('#choices .reflect-input', secret); if (nCard % 4 === 1) await q.press('#choices .reflect-input', 'Enter'); else await q.click('#choices [data-reflection="write"]'); }
        else { const b = q.locator('#choices [data-reflection="answer"]').first(); answers.push(await b.textContent()); await b.click(); }
        continue; }
      if (!foc && c.age >= 12 && await q.isVisible('#u3-bar .u3-chip[data-focus="training"]:not(:disabled)')) { foc = c.age; await q.click('#u3-bar .u3-chip[data-focus="training"]'); continue; }   // 2026-12-24 FK-1: 초점을 한 번만 고르고 끝까지 둔다
      if (!did && c.age >= 8) { did = 1;   // 저절로 넘기기 켬 → 자동 결정 켬 → 단추로 멈춤 · 이어 감 · 멈춤 → 멈춘 채 자동 끔 → 손으로
        await q.click('#time-flow'); await q.check('#auto'); await q.evaluate(() => { const b = document.querySelector('#choices button'); if (b) b.click(); });
        await q.waitForTimeout(700); await q.click('#time-flow'); await q.waitForTimeout(400); await q.click('#time-flow'); await q.waitForTimeout(500);
        if (!(await st()).end) { await q.click('#time-flow'); await q.waitForTimeout(300); await q.uncheck('#auto'); }
        continue; }
      if (did === 1 && c.age >= 17) { did = 2; await q.click('#time-flow'); await q.waitForTimeout(1200); if (!(await st()).end) await q.click('#time-flow'); continue; }
      if (did === 2 && c.age >= 19 && await q.evaluate(() => { const b = document.querySelectorAll('#choices button'); return b.length === 1 && b[0].textContent === '다음 해로'; })) { did = 3;   // UI-1 QA1: '다음 해로' 앞에서 자동 켬 → 멈춤 → 끔 → 켬 → 멈춤 → 끔 → 저절로 넘기기 켬 → 끔(취소 · 새 예약이 재연에서도 같은지)
        // 실제 마우스로: 두 번째 켬은 '자동 결정' 글자(label)를 누른다
        await q.click('#auto'); await q.click('#time-flow'); await q.click('#auto'); await q.click('label.auto:has(#auto)', { position: { x: 45, y: 8 } }); await q.waitForTimeout(250);
        if (!(await st()).end) { await q.click('#time-flow'); if (await q.isChecked('#auto')) await q.click('#auto'); await q.click('#time-flow'); await q.waitForTimeout(300); if (!(await st()).end) await q.click('#time-flow'); } continue; }
      if (!c.n) { await q.waitForTimeout(10); continue; }
      await q.evaluate(() => { const b = document.querySelector('#choices button:not([data-reflection])'); if (b) b.click(); });
    }
    await q.waitForSelector('#screen-result.active'); await q.waitForTimeout(150);
    const texts = await q.evaluate(() => S.reflections.map(r => r.text)), love = await q.evaluate(() => [S.gender, ...S.relations.filter(r => r.subType === 'romance_candidate').map(r => r.gender)]);
    await q.click('#lt-card button:has-text("보내기")'); await q.waitForFunction(() => /보냈습니다/.test((document.getElementById('lt-card') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => {});
    const r = (await rows(env4))[0] || {}, inputs = JSON.parse(r.inputs || '[]'), body = (h.net.posts.find(x => x.path.endsWith('/submit')) || {}).body || '';
    check(`E17 시드 ${seed} 성찰 답이 화면에는 남고 보낸 본문에는 없음(쓴 글 · 고른 답 · '직접 적기')`, texts.includes(secret) && !!body && ![secret, '직접 적기', '적어 두기', ...answers].some(t => body.includes(t)), { texts, answers, nCard, hit: [secret, '직접 적기', '적어 두기', ...answers].filter(t => body.includes(t)) });
    check(`E17 시드 ${seed} 기록의 연인 성별 설정 = ${w14}`, JSON.parse(r.settings || '{}').w14 === w14); console.log(`INFO E17 시드 ${seed} 주인공 · 연인 성별 ${JSON.stringify(love)}`);
    { const e = await q.evaluate(() => ({ ui: b2FocusUi, age: S.age })), f = inputs.filter(x => x.t === 'f'); check(`E17 시드 ${seed} 초점 유지(FK-1): ${foc}세에 한 번 고른 수련이 끝(${e.age}세)까지 유지 · 기록의 초점 입력 1개`, foc >= 12 && e.age > foc + 2 && e.ui === 'training' && f.length === 1 && f[0].v === 'training', { foc, e, f }); }
    for (const LOAD of ['file', 'inline']) { const rr = await require('./lib/lt_replay_lib').make(ROOT, LOAD).replay(browser, r.seed, JSON.parse(r.settings || '{}'), inputs);
      check(`E17 시드 ${seed} ${LOAD} 재연: 거부 없음 · endDigest · fullDigest 같음(시간 단추 입력 ${inputs.filter(e => 'pza'.includes(e.t)).map(e => e.t + (e.v ? 1 : 0)).join(' ')})`, !rr.bad && rr.dig && rr.dig.end === r.end_digest && rr.dig.full === r.full_digest, { bad: rr.bad, at: rr.bad && inputs.slice(Math.max(0, rr.bad.at - 2), rr.bad.at + 1) }); }
    check(`E17 시드 ${seed} 페이지 오류 0`, h.errors.length === 0, h.errors.slice(0, 2));
    await h.ctx.close(); }
  // E8 보내기 실패
  { const env3 = mkEnv(); const h = await hostPage(browser, W, env3, { apiFail: true });
    await h.page.evaluate(() => { localStorage.setItem('danmachi.ltConsent', 'ask'); localStorage.setItem('danmachi.ltIntroSeen', '1'); });
    await playLife(h.page, { auto: true }); await h.page.click('#lt-card button:has-text("보내기")'); await h.page.waitForTimeout(1500);
    const t = await cardText(h.page), n1 = h.net.api.length; await h.page.waitForTimeout(1500);
    check('E8 서버 오류 → 보내지 못했습니다 · 다시 보내기 버튼 · 자동 재시도 없음', /보내지 못했습니다/.test(t || '') && /다시 보내기/.test(t || '') && h.net.api.length === n1 && n1 === 1, { t: (t || '').slice(0, 40), api: h.net.api.length });
    await h.page.click('#btn-retry'); await playLife(h.page, { auto: true });
    check('E8 실패 뒤에도 새 생애 정상 진행 · 페이지 오류 0', h.errors.length === 0 && await ended(h.page), h.errors.slice(0, 2));
    await h.ctx.close(); }
  check('E0 Worker 가 siteverify 흉내 밖으로 나가려 한 요청 0', !SV.other, { siteverify: SV.calls, other: SV.other || 0 });
  globalThis.fetch = realFetch;
  await browser.close();
  console.log(`\n결과: ${total - fail}/${total} 통과`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
