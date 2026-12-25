// LT-R3 재연 검증 × RN-AUTO(2026-12-24, main b9edf73) 전후 판 시험(Chromium).
// RN-AUTO 전 판에서는 자동 결정 켬 + 사람이 사건 선택지를 먼저 누르면, 그 사건의 자동 예약이 남아 다음 화면의 단추를 대신 눌렀다('남은 예약 클릭').
// 이미 모인 실제 기록에는 이런 클릭이 자동 클릭으로 들어 있을 수 있다. 검증기는 기록마다 그 판(build) 파일로 재연하므로
//   ① 수정 전 판 흉내(현재 파일에서 RN-AUTO 두 곳만 tests/lib_rn_auto_approved 로 되돌린 사본, 지문 다름)에서 남은 예약 클릭이 실제로 일어난 생애가 ok 로 재연되는지
//   ② 수정 후 판(현재 파일) 생애도 ok 인지, 남은 예약이 아무것도 누르지 않는지
//   ③ 수정 전 판 기록을 수정 후 판 지문으로 바꿔 달면(판 바꿔치기) 어떻게 판정되는지 기록한다(관찰 — 아래 ③ 주석).
// 남은 예약 감지는 페이지 쪽 감시(scheduleAuto 감싸기, 난수 0 · 파일 무변경 → 지문 그대로, 감싼 함수의 소스 문자열은 원래 함수 그대로 — 기록기 kindOf 가 소스로 예약 종류를 가림): 예약 때 화면의 단추가 실행 때 모두 사라졌고 새 단추가 있으면 '남은 예약'.
// 생애는 실제 게임 플레이(자동 + 무작위 선택), 배포 주소 흉내 · 합성 사이트 키 · Mock D1 · Turnstile 흉내.
// 사용: node tests/lt_r3_stale_auto_test.js (LTSA_LIVES 기본 6)
'use strict';
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const { fakeD1 } = require('./lib/fake_d1');
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const { verifyAll } = require(path.join(ROOT, 'lt_r3', 'verify.js'));
const { buildIdOfDir, filesListFrom } = require(path.join(ROOT, 'lt_r3', 'build_map.js'));
const { stripRnAutoScript } = require('./lib_rn_auto_approved.js');
const HOST = 'https://lifeindunmanchu.augusti.workers.dev';
const TEST_SITEKEY = '1x00000000000000000000AA';
const N_LIVES = Number(process.env.LTSA_LIVES || 6);
let total = 0, fail = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined ? '  | ' + JSON.stringify(note) : ''}`); };
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rnd = mulberry(20261225);

globalThis.fetch = async (url, init) => {
  if (String(url) === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') { const b = JSON.parse(init.body); const ok = b.secret === '1x0000000000000000000000000000000AA' && b.response === 'XXXX.DUMMY.TOKEN.XXXX'; return new Response(JSON.stringify({ success: ok, hostname: 'lifeindunmanchu.augusti.workers.dev' }), { headers: { 'content-type': 'application/json' } }); }
  throw new Error('시험 중 외부 요청 금지: ' + url);
};
const TURNSTILE_STUB = `window.turnstile = { render(el, o) { setTimeout(() => o.callback('XXXX.DUMMY.TOKEN.XXXX'), 20); return 'w1'; } };`;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

// 배포판 흉내 폴더: 저장소 게임 파일 + lt_collect.js 사이트 키만 시험용으로(합성). 이 폴더가 곧 '그 기록의 게임판'이다.
function servedDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lt34-served-'));
  const files = filesListFrom(fs.readFileSync(path.join(ROOT, 'lt_collect.js'), 'utf8'));
  for (const f of files) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    let t = fs.readFileSync(path.join(ROOT, f), 'utf8');
    if (f === 'lt_collect.js') t = t.replace(/siteKey: '[^']*',/, `siteKey: '${TEST_SITEKEY}',`);
    fs.writeFileSync(path.join(dir, f), t);
  }
  return dir;
}
async function hostPage(browser, W, env, DIR) {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 } });
  await ctx.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.hostname === 'challenges.cloudflare.com') return route.fulfill({ status: 200, contentType: 'application/javascript', body: TURNSTILE_STUB });
    if (url.origin !== HOST) return route.abort();
    if (url.pathname.startsWith('/api/')) {
      const r = await W.default.fetch(new Request(req.url(), { method: req.method(), headers: req.headers(), body: req.method() === 'POST' ? req.postData() : undefined }), env);
      return route.fulfill({ status: r.status, headers: Object.fromEntries(r.headers.entries()), body: await r.text() });
    }
    const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const file = path.join(DIR, rel);
    if (!file.startsWith(DIR) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: 'nf' });
    return route.fulfill({ status: 200, contentType: MIME[path.extname(rel)] || 'text/plain', body: fs.readFileSync(file, 'utf8') });
  });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.goto(HOST + '/index.html', { waitUntil: 'load' });
  return { ctx, page, errors };
}
const WATCH = `(() => { window.__stale = { fired: 0, clicked: 0 }; const sa0 = scheduleAuto;
  scheduleAuto = function (fn, ms) { const own = [...document.querySelectorAll('#choices button')];
    const w = function () { const before = document.querySelectorAll('#choices button').length; const stale = own.length > 0 && !own.some(b => b.isConnected) && before > 0;
      let clicked = false; if (stale) { const h = e => { clicked = true; }; document.addEventListener('click', h, true); try { return fn.apply(this, arguments); } finally { document.removeEventListener('click', h, true); window.__stale.fired++; if (clicked) window.__stale.clicked++; } }
      return fn.apply(this, arguments); };
    w.toString = () => String(fn);   // 기록기 · 재연기는 예약 종류를 함수 소스로 가린다(kindOf) — 감시 감싸기가 종류를 바꾸지 않게
    return sa0.call(this, w, ms); }; return true; })()`;
const ended = page => page.evaluate(() => !!(S && S.cause) && document.getElementById('screen-result').classList.contains('active'));
// 자동 켬 · 속도 1 · 사건 화면이 뜨면 대개 바로 사람이 누른다(예약 800ms 안) → 남은 예약이 생기기 쉽게
async function playLife(page) {
  await page.evaluate(() => { const e = document.getElementById('auto'); if (e && !e.checked) { e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); } const sp = document.getElementById('auto-speed'); if (sp) { sp.value = '1'; sp.dispatchEvent(new Event('change')); } });
  await page.click('#btn-start');
  for (let g = 0; g < 6000; g++) {
    if (await ended(page)) break;
    const n = await page.locator('#choices button').count();
    if (!n || rnd() < 0.35) { await page.waitForTimeout(60 + Math.floor(rnd() * 200)); continue; }
    const j = Math.floor(rnd() * n);
    try { await page.evaluate(j => { const b = document.querySelectorAll('#choices button')[j]; if (b) b.click(); }, j); } catch (_) {}
    await page.waitForTimeout(30);
  }
  await page.waitForFunction(() => S && S.cause && document.getElementById('screen-result').classList.contains('active'), null, { timeout: 90000 });
  await page.waitForTimeout(150);
}
async function sendLives(browser, W, env, DIR, n) {
  const { ctx, page, errors } = await hostPage(browser, W, env, DIR);
  await page.evaluate(() => { localStorage.setItem('danmachi.ltConsent', 'ask'); localStorage.setItem('danmachi.ltIntroSeen', '1'); });
  await page.evaluate(WATCH);
  const stale = [];
  for (let i = 0; i < n; i++) {
    if (i) await page.evaluate(() => switchScreen('screen-start'));
    const s0 = await page.evaluate(() => ({ ...window.__stale }));
    await playLife(page);
    const s1 = await page.evaluate(() => ({ ...window.__stale }));
    stale.push({ fired: s1.fired - s0.fired, clicked: s1.clicked - s0.clicked });
    if (await page.locator('#lt-card button:has-text("보내기")').count()) { await page.click('#lt-card button:has-text("보내기")'); await page.waitForFunction(() => /보냈습니다/.test((document.getElementById('lt-card') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => {}); }
  }
  await ctx.close();
  return { stale, errors };
}

(async () => {
  const browser = await chromium.launch();
  console.log(`환경: node=${process.version} chromium=${browser.version()} os=${process.platform} root=${ROOT}`);
  const W = await import(pathToFileURL(path.join(ROOT, 'lt_r2', 'worker', 'index.js')).href);
  const POST = servedDir(), PRE = servedDir();
  fs.writeFileSync(path.join(PRE, 'script.js'), stripRnAutoScript(fs.readFileSync(path.join(PRE, 'script.js'), 'utf8')));
  const bPost = buildIdOfDir(POST), bPre = buildIdOfDir(PRE);
  check('0 수정 전 판 흉내 · 수정 후 판 지문이 다름(검증기가 판별로 다른 파일로 재연)', bPre !== bPost, { bPre, bPost });
  const mkEnv = () => ({ DB: fakeD1(path.join(ROOT, 'lt_r2', 'worker', 'schema.sql')), TURNSTILE_SECRET: '1x0000000000000000000000000000000AA', ACCEPT_RULESETS: (/ruleset: '([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'lt_collect.js'), 'utf8')) || [])[1], ALLOWED_HOSTS: 'lifeindunmanchu.augusti.workers.dev', ADMIN_TOKEN: 'tok' });
  const exportOf = async env => (await W.default.fetch(new Request(HOST + '/api/admin/export', { headers: { authorization: 'Bearer tok' } }), env)).json();

  // ① 수정 전 판
  const envPre = mkEnv(); const A = await sendLives(browser, W, envPre, PRE, N_LIVES); const EA = await exportOf(envPre);
  const staleLives = A.stale.filter(x => x.clicked > 0).length, staleClicks = A.stale.reduce((s, x) => s + x.clicked, 0);
  console.log('INFO 수정 전 판 생애별 남은 예약(실행 · 실제 클릭): ' + JSON.stringify(A.stale));
  check(`① 수정 전 판 ${N_LIVES}생애 보냄 · 남은 예약이 실제로 다음 화면을 누른 생애 1개 이상(시험이 빈 표본이 아님)`, EA.lives.length === N_LIVES && staleLives >= 1, { sent: EA.lives.length, staleLives, staleClicks, errors: A.errors.slice(0, 2) });
  const VA = await verifyAll(EA, { ref: false, extraDirs: [PRE, POST], browser });
  const okIdx = VA.verdicts.map(v => v.verdict);
  check('① 수정 전 판 기록(남은 예약 클릭 포함) 재연 검증 → 모두 ok', VA.counts.ok === N_LIVES, { counts: VA.counts, byLife: okIdx.map((v, i) => [v, A.stale[i].clicked]) });

  // ② 수정 후 판
  const envPost = mkEnv(); const B = await sendLives(browser, W, envPost, POST, Math.max(3, N_LIVES >> 1)); const EB = await exportOf(envPost);
  console.log('INFO 수정 후 판 생애별 남은 예약(실행 · 실제 클릭): ' + JSON.stringify(B.stale));
  const VB = await verifyAll(EB, { ref: false, extraDirs: [PRE, POST], browser });
  check('② 수정 후 판: 남은 예약이 생겨도 아무것도 누르지 않음(실제 클릭 0) · 기록 모두 ok', B.stale.every(x => x.clicked === 0) && VB.counts.ok === EB.lives.length && EB.lives.length > 0, { stale: B.stale, counts: VB.counts });

  // ③ 판 바꿔치기: 남은 예약 클릭이 있던 수정 전 판 기록을 수정 후 판 지문으로
  const swap = EA.lives.filter((r, i) => A.stale[i].clicked > 0).map((r, k) => ({ ...r, id: 'S' + k, build: bPost }));
  const VS = swap.length ? await verifyAll({ ok: true, lives: swap, tombstones: [] }, { ref: false, extraDirs: [PRE, POST], browser }) : { counts: {}, verdicts: [] };
  // ③ 은 판정 시험이 아니라 관찰 기록이다(2026-12-25 첫 실행에서 '거부'를 기대했으나 모두 ok — 원인: 재연 계약 v4 는 자동 클릭을 게임의 예약 함수로 다시 돌리지 않고
  //    기록된 토큰 · 난수 위치로 직접 재현하며(lt_replay_lib strict: auto_pick · auto_draws · token_kind), 'c' 자동 클릭의 토큰이 지금 화면 것인지는 보지 않는다).
  //    즉 남은 예약 클릭은 어느 판에서든 같은 결과로 재연된다. 집계는 규칙판(ruleset) 기준이라 생명표 숫자에는 영향이 없다. 강화안(수정 후 판에서 자동 클릭 토큰의 화면 일치 검사)은 보고서 §9.
  console.log('OBS ③ 남은 예약 클릭이 있던 수정 전 판 기록을 수정 후 판 지문으로 바꿔 단 재연: ' + JSON.stringify({ n: swap.length, counts: VS.counts }));
  check('③ (관찰 기록 확보) 바꿔 단 기록 재연이 오류 없이 판정됨', swap.length > 0 && VS.verdicts.length === swap.length && !VS.counts.replay_error && !VS.counts.replay_timeout, { n: swap.length, counts: VS.counts });

  await browser.close();
  for (const d of [PRE, POST]) fs.rmSync(d, { recursive: true, force: true });
  console.log(`\n결과: ${total - fail}/${total} 통과`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
