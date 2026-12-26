// LT-R3 재연 검증 · LT-R4 집계 · 실제 열 표시 시험(Chromium).
//   A. 배포 주소 흉내(route) + Worker + Mock D1 에 실제 게임 쪽 기록기(lt_collect.js)로 생애 여러 개를 보낸다(합성 Turnstile · 시험용 사이트 키 — LT-R2 끝-끝 시험과 같은 장치).
//   B. 관리자 내보내기(/api/admin/export) → lt_r3/verify.js 로 재연 검증: 실제로 보낸 기록은 모두 ok, 손댄 기록(나이 · 지문 · 입력 · 게임판 · 무리)은 거부.
//   C. lt_r3/aggregate.js: 같은 시드 1건 · 지정 시드 따로 · 다른 규칙판 제외 · 몰린 날 보류 · 공개 자료에 개인 원값(전송 번호 · 시드 · 지문 · 입력 · 종족 · 성별 · 날짜) 없음.
//   D. 표시: 저장소 그대로(관문 꺼짐)는 아무것도 없음 · 켠 사본(합성)에서 표본 기준(n ≥ 200 · lx ≥ 30) · Wilson 범위 · 출처 문구 — file:// · inline 따로.
// 합성(시험용 주입)과 실제 생애를 구분: A 의 생애는 실제 게임 플레이(자동 + 무작위 선택), D 의 표 자료는 합성.
// 사용: node tests/lt_r34_browser_test.js (실패 1건 이상이면 종료 코드 1)
'use strict';
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const { fakeD1 } = require('./lib/fake_d1');
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const { verifyAll, legacyReflectOf } = require(path.join(ROOT, 'lt_r3', 'verify.js'));
const { aggregate, dataLine, replaceLine, LINE_HEAD } = require(path.join(ROOT, 'lt_r3', 'aggregate.js'));
const { buildIdOfDir, filesListFrom } = require(path.join(ROOT, 'lt_r3', 'build_map.js'));
const HOST = 'https://lifeindunmanchu.augusti.workers.dev';
const TEST_SITEKEY = '1x00000000000000000000AA';
const N_LIVES = Number(process.env.LT34_LIVES || 4);
let total = 0, fail = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined ? '  | ' + JSON.stringify(note) : ''}`); };
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rnd = mulberry(20261224);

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
const ended = page => page.evaluate(() => !!(S && S.cause) && document.getElementById('screen-result').classList.contains('active'));
async function playLife(page, { auto = true, offReflect = false } = {}) {
  await page.evaluate(a => { const e = document.getElementById('auto'); if (e && e.checked !== a) { e.checked = a; e.dispatchEvent(new Event('change', { bubbles: true })); } const sp = document.getElementById('auto-speed'); if (sp) { sp.value = '0.25'; sp.dispatchEvent(new Event('change')); } }, auto);
  await page.click('#btn-start');
  for (let g = 0; g < 4000; g++) {
    if (await ended(page)) break;
    if (auto && rnd() < 0.7) { await page.waitForTimeout(120); continue; }
    const n = await page.locator('#choices button').count();
    if (!n) { await page.waitForTimeout(20); continue; }
    let j = Math.floor(rnd() * n);
    if (offReflect) { const k = await page.evaluate(() => [...document.querySelectorAll('#choices button')].findIndex(b => b.textContent === '다음부터 띄우지 않기')); if (k >= 0) j = k; }
    try { await page.evaluate(j => { const b = document.querySelectorAll('#choices button')[j]; if (b) b.click(); }, j); } catch (_) {}
  }
  await page.waitForFunction(() => S && S.cause && document.getElementById('screen-result').classList.contains('active'), null, { timeout: 60000 });
  await page.waitForTimeout(150);
}
function inlineHtml(dir) {
  return fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, h) => '<style>' + fs.readFileSync(path.join(dir, h), 'utf8') + '</style>')
    .replace(/<script src="([^"]+)"><\/script>/g, (m, s) => '<script>' + fs.readFileSync(path.join(dir, s), 'utf8') + '\n</script>');
}

(async () => {
  const browser = await chromium.launch();
  console.log(`환경: node=${process.version} chromium=${browser.version()} os=${process.platform} root=${ROOT} — 배포 주소 흉내(route) · Mock D1(node:sqlite) · Turnstile 흉내(합성)`);
  const W = await import(pathToFileURL(path.join(ROOT, 'lt_r2', 'worker', 'index.js')).href);
  const env = { DB: fakeD1(path.join(ROOT, 'lt_r2', 'worker', 'schema.sql')), TURNSTILE_SECRET: '1x0000000000000000000000000000000AA', ACCEPT_RULESETS: '036e9d7', ALLOWED_HOSTS: 'lifeindunmanchu.augusti.workers.dev', ADMIN_TOKEN: 'tok' };
  const DIR = servedDir();
  const ruleset = (/ruleset: '([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'lt_collect.js'), 'utf8')) || [])[1];

  // ── A. 실제 생애 보내기 ──
  const { ctx, page, errors } = await hostPage(browser, W, env, DIR);
  await page.evaluate(() => { localStorage.setItem('danmachi.ltConsent', 'ask'); localStorage.setItem('danmachi.ltIntroSeen', '1'); });
  let sent = 0, reflOff = null;
  for (let i = 0; i < N_LIVES; i++) {
    if (i) await page.evaluate(() => switchScreen('screen-start'));
    await playLife(page, { auto: i % 2 === 0, offReflect: i === 1 });   // 두 번째 생애(사람 손)에서 성찰 카드 '다음부터 띄우지 않기'를 누른다 — 2026-12-24 찾은 기록기 결함 재현 경로
    if (i === 1) reflOff = await page.evaluate(() => ({ off: reflectionOff(), box: document.getElementById('reflect-show').checked, refl: (S.reflections || []).length }));
    const has = await page.locator('#lt-card button:has-text("보내기")').count();
    if (has) { await page.click('#lt-card button:has-text("보내기")'); await page.waitForFunction(() => /보냈습니다/.test((document.getElementById('lt-card') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => {}); }
    sent++;
  }
  await ctx.close();
  const expRes = await W.default.fetch(new Request(HOST + '/api/admin/export', { headers: { authorization: 'Bearer tok' } }), env);
  const EXP = await expRes.json();
  check(`A 실제 생애 ${N_LIVES}개를 게임 쪽 기록기로 보냄 → 내보내기 ${N_LIVES}건 · 페이지 오류 0`, EXP.ok && EXP.lives.length === N_LIVES && errors.length === 0, { n: EXP.lives && EXP.lives.length, errors: errors.slice(0, 2) });
  check('A 성찰 카드 \'다음부터 띄우지 않기\' → 성찰 꺼짐 · 시작 화면 확인란도 꺼짐(전에는 켜진 채 남아 다음 생애 기록 설정이 실제와 달랐음)', reflOff && reflOff.off === true && reflOff.box === false, reflOff);
  const build = buildIdOfDir(DIR);
  check('A 받은 기록의 build = 흉내 배포 폴더의 지문(lt_r3/build_map 계산이 브라우저 buildId 와 같음)', EXP.lives.every(r => r.build === build), { build, got: [...new Set(EXP.lives.map(r => r.build))] });

  // ── B. 재연 검증 ──
  const DET = [];
  const V = await verifyAll(EXP, { ref: false, extraDirs: [DIR], browser, detail: DET });
  if (DET.length) { console.log('재연 거부 위치: ' + JSON.stringify(DET.map(x => ({ bad: x.bad, n: x.n, t: x.t })))); if (process.env.LT34_DUMP) fs.writeFileSync(process.env.LT34_DUMP, JSON.stringify({ det: DET, lives: EXP.lives.filter(r => DET.some(x => x.id === r.id)) })); }
  check(`B 실제로 보낸 ${N_LIVES}건 재연 검증 → 모두 ok(보정 없이)`, V.counts.ok === N_LIVES, V.counts);
  // 성찰 기록기 결함 보정(ok_reflect)은 결함 판(수정 전 lt_collect.js)에서만 — 2026-12-24 ChatGPT LT-R3/R4 1차 수정 2
  // 결함 판 흉내 = 흉내 배포 폴더 사본에서 lt_collect.js 성찰 줄 · script.js 성찰 끄기 줄을 main a0f892f 판으로 되돌린 것(빌드 지문이 다름). 게임 결과는 같음(두 줄 모두 표시 · 기록 전용).
  { const LDIR = fs.mkdtempSync(path.join(os.tmpdir(), 'lt34-legacy-'));
    for (const f of filesListFrom(fs.readFileSync(path.join(DIR, 'lt_collect.js'), 'utf8'))) { fs.mkdirSync(path.dirname(path.join(LDIR, f)), { recursive: true }); fs.copyFileSync(path.join(DIR, f), path.join(LDIR, f)); }
    const lc = path.join(LDIR, 'lt_collect.js'), FIXED = "reflect: typeof reflectionOff === 'function' ? !reflectionOff() : val('reflect-show')";
    const lcs = fs.readFileSync(lc, 'utf8'); fs.writeFileSync(lc, lcs.replace(FIXED, "reflect: val('reflect-show')"));
    const LR = require('./lib_lt_r4_approved.js'); const sc = path.join(LDIR, 'script.js'); fs.writeFileSync(sc, fs.readFileSync(sc, 'utf8').replace(LR.LT_R4_LINE[0], () => LR.LT_R4_LINE[1]));
    const LBUILD = buildIdOfDir(LDIR);
    check('B 판 구분: 지금 판 = 수정된 판(보정 없음) · 결함 판 흉내 = 결함 판(보정 허용) · 두 판 지문 다름', lcs.split(FIXED).length === 2 && !legacyReflectOf(DIR) && legacyReflectOf(LDIR) && LBUILD !== build, { build, LBUILD });
    const offLives = EXP.lives.filter(r => JSON.parse(r.settings).reflect === false && JSON.parse(r.settings).auto === false);   // 실제로 성찰이 꺼진 생애(사람 손)
    const onLives = EXP.lives.filter(r => JSON.parse(r.settings).reflect === true);                                               // 실제로 성찰이 켜진 생애
    const asReflTrue = (r, k, pre, b) => ({ ...r, id: pre + k, build: b, settings: JSON.stringify(Object.assign(JSON.parse(r.settings), { reflect: true })) });
    // ① 결함 판 · 성찰 꺼진 생애인데 reflect:true(결함이 실제로 만든 기록 모양) → reflect:false 재연으로만 맞음 → ok_reflect
    const L1 = [], V1 = offLives.length ? await verifyAll({ ok: true, lives: offLives.map((r, k) => asReflTrue(r, k, 'L', LBUILD)), tombstones: [] }, { ref: false, extraDirs: [LDIR], browser, reflectLog: L1 }) : { counts: {} };
    console.log('INFO 성찰 보정 ① 결함 판: ' + JSON.stringify(L1.map(x => ({ legacy: x.legacy, retried: x.retried, verdict: x.verdict }))));
    check('B ① 결함 판 · reflect:true 결함 기록 → reflect:false 재연으로 ok_reflect(보정 시도 기록 남음) · 그 밖 판정 없음', offLives.length > 0 && (V1.counts.ok_reflect || 0) >= 1 && (V1.counts.ok_reflect || 0) + (V1.counts.ok || 0) === offLives.length && L1.every(x => x.legacy === true) && L1.filter(x => x.verdict === 'ok_reflect').every(x => x.retried), { n: offLives.length, counts: V1.counts });
    // ② 수정된 판 · 같은 변조(reflect:false → true) → 보정 시도 없이 거부
    const L2 = [], V2 = offLives.length ? await verifyAll({ ok: true, lives: offLives.map((r, k) => asReflTrue(r, k, 'F', build)), tombstones: [] }, { ref: false, extraDirs: [DIR], browser, reflectLog: L2 }) : { counts: {} };
    console.log('INFO 성찰 보정 ② 수정된 판: ' + JSON.stringify(L2.map(x => ({ legacy: x.legacy, retried: x.retried, verdict: x.verdict }))));
    const changed = L2.filter(x => !/^ok/.test(x.verdict));
    check('B ② 수정된 판 · reflect:true 변조 → 보정 시도 0 · ok_reflect 0 · 재연이 어긋난 기록은 모두 거부', offLives.length > 0 && L2.length === offLives.length && L2.every(x => x.legacy === false && x.retried === false) && !(V2.counts.ok_reflect) && changed.length >= 1 && changed.every(x => /^(replay_bad|mismatch):/.test(x.verdict)), { counts: V2.counts });
    // ③ 결함 판 · 실제로 성찰이 켜진 생애(reflect:true 가 참) → 첫 재연에서 ok, 보정 시도 없음
    const L3 = [], V3 = onLives.length ? await verifyAll({ ok: true, lives: onLives.map((r, k) => ({ ...r, id: 'N' + k, build: LBUILD })), tombstones: [] }, { ref: false, extraDirs: [LDIR], browser, reflectLog: L3 }) : { counts: {} };
    check('B ③ 결함 판 · 참인 reflect:true → ok(보정 시도 없음)', onLives.length > 0 && V3.counts.ok === onLives.length && L3.every(x => x.retried === false), { n: onLives.length, counts: V3.counts });
    // ④ 결함 판 · reflect:true 결함 기록 + 다른 칸 변조 → 보정해도 계속 거부
    if (offLives.length) { const r0 = asReflTrue(offLives[0], 0, 'T', LBUILD);
      const T4 = [['나이', { ...r0, age: 3 }, /^mismatch:age$/], ['끝 지문', { ...r0, end_digest: '0' }, /^mismatch:end_digest$/], ['입력 하나 뺌', { ...r0, inputs: JSON.stringify(JSON.parse(r0.inputs).slice(0, -1)) }, /^(replay_bad|mismatch):/], ['다른 설정(auto 뒤집음)', { ...r0, settings: JSON.stringify(Object.assign(JSON.parse(r0.settings), { auto: true })) }, /^(replay_bad|mismatch):/]];
      const V4 = await verifyAll({ ok: true, lives: T4.map(([, r], k) => ({ ...r, id: 'T' + k })), tombstones: [] }, { ref: false, extraDirs: [LDIR], browser });
      const got = V4.verdicts.map(x => x.verdict);
      check('B ④ 결함 판 · 결함 기록 + 나이 · 끝 지문 · 입력 · 다른 설정 변조 → 모두 거부(ok_reflect 아님)', T4.every(([, , re], k) => re.test(got[k])), Object.fromEntries(T4.map(([n], k) => [n, got[k]]))); }
    fs.rmSync(LDIR, { recursive: true, force: true }); }
  const base = EXP.lives[0];
  const tamper = [
    ['나이 바꿈(3세 사망으로)', r => ({ ...r, age: 3 }), /^mismatch:age$/],
    ['끝 지문 바꿈', r => ({ ...r, end_digest: '0' }), /^mismatch:end_digest$/],
    ['무리 바꿈', r => ({ ...r, grp: r.grp === 'none' ? 'adventurer' : 'none' }), /^mismatch:grp$/],
    ['입력 기록 하나 뺌', r => { const a = JSON.parse(r.inputs); return { ...r, inputs: JSON.stringify(a.slice(0, Math.max(0, a.length - 1))) }; }, /^(replay_bad|mismatch):/],
    ['시드 바꿈', r => ({ ...r, seed: (r.seed + 1) >>> 0 }), /^(replay_bad|mismatch):/],
    ['모르는 게임판', r => ({ ...r, build: 'ffffffffffff' }), /^unknown_build$/],
    ['깨진 입력 기록', r => ({ ...r, inputs: '{' }), /^malformed$/],
  ];
  const T = { ok: true, lives: tamper.map(([n, f], i) => ({ ...f(base), id: 't' + i })), tombstones: [] };
  const VT = await verifyAll(T, { ref: false, extraDirs: [DIR], browser });
  tamper.forEach(([name, , re], i) => check(`B 손댄 기록 거부: ${name}`, re.test(VT.verdicts[i].verdict), VT.verdicts[i].verdict));

  // ── C. 집계 ──
  const okV = { verdicts: V.verdicts };
  const { data, summary } = aggregate(EXP, okV, { ruleset, asOf: '2026-12-24' });
  check('C 실제 기록 집계: 무리별 n 합 = 검증 통과 · 무작위 시드 · 같은 시드 1건 수', data.lives === summary.used && Object.values(data.groups).reduce((a, g) => a + g.n, 0) === data.lives && summary.verified === N_LIVES, { summary, lives: data.lives });
  // 합성 표: 같은 시드 중복 · 지정 시드 · 다른 규칙판 · 검증 실패 · 몰린 날
  const mk = (i, o) => Object.assign({ id: 's' + String(i).padStart(4, '0'), day: '2026-12-01', ruleset, seed: 1000 + i, seed_mode: 'random', grp: 'none', kind: 'natural', age: 70 + (i % 5) }, o);
  const SL = [mk(1), mk(2, { seed: 1001, day: '2026-12-02' }), mk(3, { seed_mode: 'typed' }), mk(4, { seed_mode: 'again' }), mk(5, { ruleset: 'old' }), mk(6), mk(7, { grp: 'adventurer', kind: 'event', age: 19 })];
  for (let d = 3; d <= 8; d++) SL.push(mk(100 + d, { day: `2026-12-0${d}` }));
  for (let j = 0; j < 40; j++) SL.push(mk(200 + j, { day: '2026-12-09' }));   // 하루에 40건(다른 날 중앙값 1 의 10배 초과)
  const SV2 = { verdicts: SL.map(r => ({ id: r.id, verdict: r.id === 's0006' ? 'mismatch:age' : 'ok' })) };
  const A2 = aggregate({ lives: SL }, SV2, { ruleset, asOf: '2026-12-31' });
  const S2 = A2.summary;
  check('C 같은 시드 두 번째(다른 날)는 버림 · 지정 시드 · 다시 하기는 따로 · 다른 규칙판 제외 · 검증 실패 제외', S2.duplicateSeed === 1 && S2.typed === 1 && S2.again === 1 && S2.otherRuleset === 1 && S2.notVerified === 1 && A2.data.side.typed === 1 && A2.data.side.again === 1, S2);
  check('C 몰린 날(다른 날 중앙값의 10배 초과) 보류 → 그날 40건 본표 제외 · 보류한 날 1', S2.heldDays === 1 && S2.heldLives === 40 && A2.data.lives === S2.used && S2.used === 8, S2);
  check('C 사고 · 사건 사망은 e 에도 셈 · 나이 열쇠는 W15 와 같음(120 넘으면 10년 묶음)', A2.data.groups.adventurer && A2.data.groups.adventurer.e['19'] === 1 && require(path.join(ROOT, 'lt_r3', 'aggregate.js')).ageKey(135) === 'b130', A2.data.groups.adventurer);
  // 개인 원값 없음(LT-R4 필수)
  const line = dataLine(data), lineS = dataLine(A2.data);
  const allowed = new Set(['base', 'ruleset', 'asOf', 'lives', 'groups', 'side']);
  const keysOk = d => Object.keys(d).every(k => allowed.has(k)) && Object.values(d.groups).every(g => Object.keys(g).every(k => ['n', 'd', 'e'].includes(k))) && Object.keys(d.side).every(k => ['typed', 'again'].includes(k));
  const leaks = [];
  for (const r of EXP.lives) for (const v of [r.id, r.id.slice(0, 12), String(r.seed), r.end_digest, r.full_digest, r.day === data.asOf ? null : r.day, r.race, r.sex == null ? null : `"${r.sex}"`, r.ev_id]) if (v && String(v).length >= 4 && line.includes(String(v))) leaks.push(String(v).slice(0, 6));
  check('C 공개 자료: 칸은 base · ruleset · asOf · lives · groups(n · d · e) · side 뿐 · 전송 번호 · 접수 번호 · 시드 · 지문 · 받은 날(집계일과 같은 날짜 문자열은 집계일로 봄) · 종족 · 성별 · 사건 id 문자열 없음', keysOk(data) && keysOk(A2.data) && leaks.length === 0 && !/2026-12-0/.test(lineS), { leaks });
  // script.js 한 줄 바꾸기
  const src = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
  const out = replaceLine(src, A2.data);
  check('C script.js 안 LT_REAL_TABLE_DATA 한 줄만 바뀜(줄 수 같음 · 다른 줄 같음)', out.split('\n').length === src.split('\n').length && out.split('\n').filter((l, i) => l !== src.split('\n')[i]).length === 1 && out.includes(lineS), null);
  let threw = false; try { replaceLine(src.replace(LINE_HEAD, '// x'), A2.data); } catch (_) { threw = true; }
  check('C 줄이 없으면 바꾸지 않고 실패', threw);

  // ── D. 표시 ──
  for (const LOAD of ['file', 'inline']) {
    // D1 저장소 그대로(관문 꺼짐)
    const c0 = await browser.newContext(); const p0 = await c0.newPage();
    if (LOAD === 'inline') { await p0.goto('about:blank'); await p0.setContent(inlineHtml(ROOT), { waitUntil: 'load' }); } else await p0.goto(pathToFileURL(path.join(ROOT, 'index.html')).href);
    await playLife(p0, { auto: false });
    const off = await p0.evaluate(() => ({ gate: LT_REAL_GATES.show, box: !!document.getElementById('lt-real'), wrapped: String(w15Render).includes('ltRealRender'), w15: !!document.getElementById('w15-death') }));
    check(`D ${LOAD} 저장소 그대로: 관문 꺼짐 · 실제 열 없음 · w15Render 감싸지 않음 · 모의 생명표는 그대로`, off.gate === false && !off.box && !off.wrapped && off.w15, off);
    await c0.close();
    // D2 켠 사본(합성 자료)
    const on = fs.mkdtempSync(path.join(os.tmpdir(), 'lt34-on-'));
    for (const f of filesListFrom(fs.readFileSync(path.join(ROOT, 'lt_collect.js'), 'utf8'))) { fs.mkdirSync(path.dirname(path.join(on, f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(on, f)); }
    fs.writeFileSync(path.join(on, 'script.js'), fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8').replace('const LT_REAL_GATES = { show: false };', 'const LT_REAL_GATES = { show: true };'));
    const c1 = await browser.newContext(); const p1 = await c1.newPage(); const errs = []; p1.on('pageerror', e => errs.push(e.message));
    if (LOAD === 'inline') { await p1.goto('about:blank'); await p1.setContent(inlineHtml(on), { waitUntil: 'load' }); } else await p1.goto(pathToFileURL(path.join(on, 'index.html')).href);
    await playLife(p1, { auto: false });
    const empty = await p1.evaluate(() => { const d = document.getElementById('lt-real'); return { has: !!d, sum: d && d.querySelector('summary').textContent, src: d && d.querySelector('.w15-src').textContent }; });
    check(`D ${LOAD} 켠 사본 · 저장소 자료(0건): '자료 모으는 중(0/200)' · 출처 문구(실제 플레이 · 원작 통계 아님 · 치우침 · 합치지 않음)`, empty.has && /자료 모으는 중\(0\/200\)/.test(empty.sum) && /실제 플레이/.test(empty.src) && /원작 통계가 아니/.test(empty.src) && /치우칠 수/.test(empty.src) && /합치지 않는다/.test(empty.src), empty);
    const big = await p1.evaluate(() => {
      const g = w15Last.group, d = {}; for (let a = 60; a < 90; a++) d[a] = 10; d[15] = 1; d['b200'] = 2;   // 합성: 303명(15세 1명 → 그 구간 lx 큰 데 사망 적음, 200세 이상 2명 → lx 2 = 표본 부족)
      const n = Object.values(d).reduce((x, y) => x + y, 0);
      ltRealTableData = () => ({ base: 'x', ruleset: '602675e', asOf: '2026-12-24', lives: n, groups: { [g]: { n, d, e: { 15: 1 } } }, side: { typed: 0, again: 0 } });
      w15Render(S);
      const det = document.getElementById('lt-real'), rows = [...det.querySelectorAll('tr')].map(tr => [...tr.children].map(c => c.textContent));
      return { n, sum: det.querySelector('summary').textContent, rows, pos: (document.querySelector('.lt-real-pos') || {}).textContent || null, one: document.querySelectorAll('#lt-real').length, mock: !!document.querySelector('#w15-death details.w15-table:not(.lt-real)') };
    });
    const last = big.rows[big.rows.length - 1], r15 = big.rows.find(r => r[0] === '15 ~ 19세');
    const w = (k, n) => { const z = 1.96, p = k / n, den = 1 + z * z / n, mid = (p + z * z / (2 * n)) / den, h = (z / den) * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return `${(100 * Math.max(0, mid - h)).toFixed(1)} ~ ${(100 * Math.min(1, mid + h)).toFixed(1)}%`; };
    check(`D ${LOAD} 켠 사본 · 합성 303명: 표 보임 · 머리 5칸(95% 범위 포함) · lx<30 칸 '표본 부족' · Wilson 값 · 1,000명 중 문장 · 모의 표와 따로 · 다시 그려도 1개`, /\(303명\)/.test(big.sum) && big.rows[0].length === 5 && big.rows[0][3] === '95% 범위' && last[0] === '200세 이상' && last[2] === '표본 부족' && r15 && r15[3] === w(1, 303) && /실제 플레이에서는 같은 무리 1,000명 중 약 \d+명/.test(big.pos || '') && big.mock && big.one === 1 && errs.length === 0, { sum: big.sum, last, r15, pos: big.pos, errs });
    await c1.close();
  }
  await browser.close();
  console.log(`\n결과: ${total - fail}/${total} 통과`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
