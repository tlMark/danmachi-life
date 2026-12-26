// LT-R1b 재연 증명 보강(ChatGPT 재검수 2026-12-20 10:26Z '통과 보류' 차단 1 · 수정 2 — 실행 시험으로).
// 게임 파일은 바꾸지 않는다. 기록기 · 재연기는 이 시험 안에서 page.evaluate 로 설치한다(시험 쪽 기록기). 앞 시험 tests/lt_r1_replay_browser_test.js 는 그대로 둔다.
// 앞 시험 대비 강화(재연 계약 v2 후보):
//   ① 입력마다 상태 지문 h(나이 · 체력 · 발리스 · 난수 수 · 지금 사건 · 후속 선택 종류/단계 · 올해의 초점 · 자동 결정 · 일지 길이)를 기록하고 재연에서 입력 직전에 대조
//      → 버튼 수 · 순번 · 글자가 같아도 상태가 다르면 그 자리에서 거부.
//   ② 자동 결정 상태 ac 를 클릭마다 기록 · 대조.
//   ③ 예약 표(토큰): 재연은 scheduleAuto 를 실행하지 않고 '예약이 일어났다'는 수만 센다(그때의 재연 상태에서 예약 조건이 맞을 때만 불림).
//      자동 콜백 안 클릭(a = 1)과 헛도는 콜백(d)은 토큰 1개를 써야 하고, 토큰이 없으면 거부 — 예약된 적 없는 자동 동작을 지어낼 수 없다.
//   ④ 설정 입력(a 자동 결정 · f 올해의 초점 · p 시간 흐름 · z 일시정지)은 난수 수가 기록과 정확히 같을 때만 적용(메움 없음). d 도 정확히 같아야 함(k = 1).
//   ⑤ 클릭 틈 메움은 0, 또는 a = 1 클릭에서 1(그 난수로 뽑히는 순번 = 기록 순번).
// 시험 묶음: 1 d(실제 발생 조건 · 변조 4종 · 생애별 횟수) · 2 자동 결정 전환(끈 뒤 실행된 예약 콜백 별도) · 3 입력 경계(키보드 · 같은 모양 다른 상태 · 기록 밖 입력 주입)
//            · 4 설정(시작 고정 · 진행 중 변경 · 표시 전용 vs 결과 영향).
// 표기: [실제] 게임 화면 조작으로 만든 생애(드라이버가 사람 대신 누름) · [변조] 기록을 고치거나 재연 중 입력을 끼워 넣음 — 모두 실제 Chromium, 합성 상태 주입 없음.
// 사용: node tests/lt_r1b_replay_edge_test.js — BROWSER_LOAD=file(기본) | inline, LT_LIVES(기본 9, 드라이버 3종 순환), LT_SEED(기본 20261221). 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const LIVES = Math.max(1, Number(process.env.LT_LIVES) || 9);
const TSEED = (Number(process.env.LT_SEED) || 20261221) >>> 0;
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined ? '  | ' + JSON.stringify(note) : ''}`); };
function inlineHtml(dir) {
  let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(dir, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(dir, src), 'utf8') + '\n</script>');
  return html;
}
const INLINE = LOAD === 'inline' ? inlineHtml(root) : null;
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const INSTALL = `(() => {
  if (window.__lt) return;
  const L = window.__lt = { rng: 0, log: [], start: null, recording: false, replay: false, tok: 0, tokUsed: 0, sched: 0, inAuto: false };
  const prep0 = b1bPrepareSeed;
  b1bPrepareSeed = function () { const r = prep0.apply(this, arguments); const base = Math.random; L.rng = 0; Math.random = function () { L.rng++; return base(); }; return r; };
  const fnv = (h, s) => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  const stable = v => JSON.stringify(v, function (k, x) {
    if (typeof x === 'function') return undefined;
    if (x instanceof Map) return { __map: [...x.entries()] };
    if (x instanceof Set) return { __set: [...x.values()] };
    if (x && typeof x === 'object' && !Array.isArray(x)) { const o = {}; for (const kk of Object.keys(x).sort()) o[kk] = x[kk]; return o; }
    return x;
  });
  const autoOn = () => { const a = document.getElementById('auto'); return !!(a && a.checked); };
  L.h = () => { try { const p = S && S.pendingFollowup; return fnv(2166136261, stable([S ? S.age : null, S ? Math.round((S.hp || 0) * 1000) : null, S ? S.valis : null, L.rng, S ? S.currentEventId : null,
    p ? p.kind + ':' + p.phase : null, typeof b2FocusUi !== 'undefined' ? b2FocusUi : null, autoOn(), S && Array.isArray(S.logHistory) ? S.logHistory.length : null])).toString(16); } catch (e) { return 'err'; } };
  const sa0 = scheduleAuto;
  scheduleAuto = function (fn, ms) {
    if (L.replay) { L.tok++; L.sched++; return null; }   // 재연: 실행하지 않고 예약 수만 센다(토큰)
    L.sched++;
    const asAuto = autoOn();
    return sa0.call(this, function () {
      const r0 = L.rng, n0 = L.log.length; L.inAuto = true; L.cbR0 = r0;
      try { return fn.apply(this, arguments); }
      finally { L.inAuto = false; if (L.recording && L.rng > r0 && L.log.length === n0) L.log.push({ t: 'd', k: L.rng - r0, r: r0, as: asAuto, ac: autoOn(), fk: L.lastFk || null }); }
    }, ms);
  };
  const rf0 = renderFollowup;   // 기록용: 마지막으로 그린 후속 선택 종류(헛도는 콜백의 발생 조건 보고용)
  renderFollowup = function () { try { L.lastFk = S && S.pendingFollowup ? S.pendingFollowup.kind : null; } catch (_) {} return rf0.apply(this, arguments); };
  const val = id => { const e = document.getElementById(id); return !e ? null : e.type === 'checkbox' ? !!e.checked : e.value; };
  L.settings = () => ({ reflect: val('reflect-show'), heavySoft: val('heavy-soft'), heavySkip: val('heavy-skip'), w14: val('w14-partner'), origin: val('birth-origin'), auto: val('auto'), hint: val('hint-show'), speed: val('auto-speed'), flow: typeof ptTimeFlow === 'function' ? !!ptTimeFlow() : null });
  document.addEventListener('click', ev => {
    if (!L.recording) return;
    const t = ev.target, b = t && t.closest ? t.closest('button') : null;
    if (!b) return;
    if (b.id === 'btn-start') { L.start = L.settings(); return; }
    if (b.id === 'time-flow') { L.log.push({ t: 'p', v: !ptTimeFlow(), r: L.rng, h: L.h() }); return; }
    if (b.id === 'auto-pause') { L.log.push({ t: 'z', v: !autoPaused, r: L.rng, h: L.h() }); return; }
    if (!b.closest('#choices')) return;
    const bs = [...document.querySelectorAll('#choices button')];
    L.log.push({ t: 'c', i: bs.indexOf(b), n: bs.length, l: b.textContent, r: L.rng, a: L.inAuto ? 1 : 0, ad: L.inAuto ? L.rng - L.cbR0 : 0, ac: autoOn(), h: L.h(), kb: ev.detail === 0 && !L.inAuto && !L.prog ? 1 : 0 });
  }, true);
  document.addEventListener('change', ev => {
    if (!L.recording) return;
    const id = ev.target && ev.target.id;
    if (id === 'auto') L.log.push({ t: 'a', v: !!ev.target.checked, r: L.rng, h: L.hBefore || L.h() });
    else if (id === 'b2-focus') L.log.push({ t: 'f', v: ev.target.value, r: L.rng, h: L.hBefore || L.h() });
    L.hBefore = null;
  }, true);
  // 확인란 · 선택 상자는 change 전에 값이 바뀌므로, 바꾸기 직전 지문을 잡아 둔다(키보드 · 마우스 모두 pointerdown/keydown 단계)
  const pre = ev => { const id = ev.target && ev.target.id; if (L.recording && (id === 'auto' || id === 'b2-focus')) L.hBefore = L.h(); };
  document.addEventListener('pointerdown', pre, true); document.addEventListener('keydown', pre, true);
  L.END_FIELDS = ['age', 'chronologicalAge', 'physicalAge(3자리)', 'phase', 'race', 'gender', 'level', 'maxLevel', 'job', 'familia.id', 'hp×1000', 'valis', 'bond', 'power', 'feat', 'cause', 'deepestFloor', 'eventCounts', 'w15 사망 기록', 'logHistory 길이', '게임 난수 호출 수'];
  L.digest = () => {
    const s = S, w = typeof w15LastRecord === 'function' ? w15LastRecord() : null;
    const end = [s.age, s.chronologicalAge, Number.isFinite(s.physicalAge) ? +s.physicalAge.toFixed(3) : null, s.phase, s.race, s.gender == null ? null : s.gender, s.level, s.maxLevel, s.job, s.familia ? s.familia.id : null,
      Math.round((s.hp || 0) * 1000), s.valis, s.bond, s.power, s.feat, s.cause, s.deepestFloor == null ? null : s.deepestFloor, s.eventCounts, w, Array.isArray(s.logHistory) ? s.logHistory.length : null, L.rng];
    const full = JSON.parse(stable(s)); if (Array.isArray(full.reflections)) full.reflections = full.reflections.map(r => ({ ...r, text: null }));
    const partner = !!(GameCore.Relations.hasPartner(s) || (Array.isArray(s.relations) ? s.relations : []).some(r => r && (r.type === 'partner' || r.isPartner === true)));
    return { end: fnv(2166136261, stable(end)).toString(16), full: fnv(2166136261, stable(full)).toString(16), rng: L.rng, age: s.age, cause: s.cause, partner };
  };
})()`;

async function newPage(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 860 } });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') { await page.goto('about:blank'); await page.setContent(INLINE, { waitUntil: 'load' }); }
  else await page.goto(pathToFileURL(path.join(root, 'index.html')).href, { waitUntil: 'load' });
  await page.evaluate(INSTALL);
  return { ctx, page, errors };
}
async function applySettings(page, st) {
  await page.evaluate(st => {
    const setBox = (id, v) => { const e = document.getElementById(id); if (e && v != null && !!e.checked !== !!v) { e.checked = !!v; e.dispatchEvent(new Event('change', { bubbles: true })); } };
    const setSel = (id, v) => { const e = document.getElementById(id); if (e && v != null && e.value !== v) { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); } };
    setBox('reflect-show', st.reflect); setBox('heavy-soft', st.heavySoft); setBox('heavy-skip', st.heavySkip); setSel('w14-partner', st.w14); setSel('birth-origin', st.origin);
    setBox('hint-show', st.hint); setSel('auto-speed', st.speed); const a = document.getElementById('auto'); if (a) a.checked = !!st.auto;
    if (st.flow != null && typeof ptSetTimeFlow === 'function' && !!ptTimeFlow() !== !!st.flow) ptSetTimeFlow(!!st.flow);
  }, st);
}
const ended = page => page.evaluate(() => !!(S && S.cause) && document.getElementById('screen-result').classList.contains('active'));

// ── 기록(드라이버 3종) ──
//  mixed: 무작위 클릭(30% 키보드 Enter/Space) · 자동 결정 전환(키보드 Space 포함) · 초점 · 시간 흐름 · 일시정지
//  dhunt: 자동 결정을 켜 둔 채, 이주 후속 선택이 그려지면 페이지 안에서 즉시 한 버튼을 누름 → 이미 예약된 이주 자동 고르기가 헛돎(d 의 실제 발생 조건)
//  toggle: 자동 결정이 켜진 채 사건이 그려지면 즉시 자동 결정을 끄고 기다림 → 끈 뒤 예약 콜백이 실행되는 경로(2)
async function record(browser, seed, st, rnd, mode) {
  const { ctx, page, errors } = await newPage(browser);
  await applySettings(page, st);
  if (st.originPick) { const o = await page.evaluate(() => [...document.querySelectorAll('#birth-origin option')].map(x => x.value)); await page.evaluate(v => { const e = document.getElementById('birth-origin'); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, o[1 + Math.floor(rnd() * (o.length - 1))]); }
  await page.evaluate(() => { window.__lt.recording = true; });
  if (mode === 'dhunt') await page.evaluate(() => {   // 이주 후속 선택이 나타나면 같은 작업 단위 안에서 바로 누른다(사람보다 빠른 클릭 — 예약된 자동 고르기보다 먼저)
    const mo = new MutationObserver(() => { try { const p = S && S.pendingFollowup; if (p && p.kind === 'relocate' && p.phase === 'awaiting_choice') { const b = document.querySelector('#choices button[data-followup]'); if (b && !window.__lt.dhClicked) { window.__lt.dhClicked = true; window.__lt.dh = (window.__lt.dh || 0) + 1; setTimeout(() => { window.__lt.prog = true; b.click(); window.__lt.prog = false; window.__lt.dhClicked = false; }, 0); } } } catch (_) {} });
    mo.observe(document.getElementById('choices'), { childList: true });
  });
  await page.fill('#life-seed', String(seed));
  await page.click('#btn-start');
  await page.waitForFunction(() => typeof S !== 'undefined' && S && (S.cause || document.querySelectorAll('#choices button').length > 0), null, { timeout: 30000 });
  const stats = { clicks: 0, kb: 0, autoToggles: 0, focus: 0, flow: 0, pause: 0, toggledAfter: 0 };
  for (let guard = 0; guard < 5000; guard++) {
    if (await ended(page)) break;
    const x = rnd();
    const auto = await page.evaluate(() => document.getElementById('auto').checked);
    if (mode === 'mixed') {
      if (x < 0.03) { if (rnd() < 0.5) await page.click('#auto'); else { await page.focus('#auto'); await page.keyboard.press('Space'); } stats.autoToggles++; }
      else if (x < 0.05 && await page.locator('#b2-focus').count()) {
        const ok = await page.evaluate(r => { const s = document.getElementById('b2-focus'); if (!s || s.disabled) return false; const o = [...s.options]; const v = o[Math.floor(r * o.length)].value; if (v !== s.value) { window.__lt.hBefore = window.__lt.h(); s.value = v; s.dispatchEvent(new Event('change')); } return true; }, rnd());
        if (ok) stats.focus++;
      } else if (x < 0.06 && await page.locator('#time-flow').isVisible()) { await page.click('#time-flow'); stats.flow++; }
      else if (x < 0.065 && await page.locator('#auto-pause').isVisible()) { await page.click('#auto-pause'); stats.pause++; await page.waitForTimeout(150); if (await page.evaluate(() => autoPaused)) await page.click('#auto-pause'); }
    } else if (mode === 'dhunt') {
      if (!auto && x < 0.5) { await page.click('#auto'); stats.autoToggles++; }
    } else if (mode === 'toggle') {
      if (!auto && x < 0.15) { await page.click('#auto'); stats.autoToggles++; }
      else if (auto && x < 0.6) {   // 사건이 그려져 자동 고르기가 예약된 직후에 끈다
        await page.click('#auto'); stats.autoToggles++; stats.toggledAfter++;
        await page.waitForTimeout(700);   // 예약 콜백(800ms × 0.25)이 끈 뒤에 실행될 시간을 준다
        continue;
      }
    }
    const flowing = await page.evaluate(() => typeof ptTimeFlow === 'function' && ptTimeFlow());
    if (auto || flowing) await page.waitForTimeout(mode === 'mixed' ? Math.floor(rnd() * 400) : 250);
    if (await ended(page)) break;
    const bs = page.locator('#choices button'); const n = await bs.count();
    if (!n) { await page.waitForTimeout(30); continue; }
    let j = Math.floor(rnd() * n);
    const labels = await bs.allTextContents().catch(() => []);
    const pref = labels.findIndex(l => /마음을 전한다|정면 승부/.test(l)); if (pref >= 0 && rnd() < 0.9) j = pref;   // 연인 생기는 생애를 늘린다(연인 성별 설정 시험용)
    try {
      if (mode === 'mixed' && rnd() < 0.3) { await bs.nth(j).focus({ timeout: 1000 }); await page.keyboard.press(rnd() < 0.5 ? 'Enter' : 'Space'); stats.kb++; }
      else await page.evaluate(j => { const b = document.querySelectorAll('#choices button')[j]; if (b) { window.__lt.prog = true; b.click(); window.__lt.prog = false; } }, j);
      stats.clicks++;
    } catch (_) { /* 자동 진행이 먼저 눌러 버튼이 사라짐 — 다음 차례 */ }
  }
  await page.waitForFunction(() => S && S.cause && document.getElementById('screen-result').classList.contains('active'), null, { timeout: 30000 });
  await page.waitForTimeout(300);   // 남은 예약 콜백이 끝나도록(생애가 끝나면 세대 검사로 버려짐)
  const out = await page.evaluate(() => ({ log: window.__lt.log, start: window.__lt.start, dig: window.__lt.digest(), dh: window.__lt.dh || 0, sched: window.__lt.sched }));
  out.errors = errors; out.stats = stats;
  await ctx.close();
  return out;
}

// ── 재연 ── opts: strict(상태 지문 · 자동 상태 · 토큰 · 정확한 난수 수 대조, 기본 true) · inject({ at, kind }) · override(시작 설정 덮기) · seed
async function replay(browser, seed, start, log, opts = {}) {
  const strict = opts.strict !== false;
  const { ctx, page, errors } = await newPage(browser);
  await applySettings(page, Object.assign({}, start, opts.override || {}));
  await page.evaluate(() => { window.__lt.replay = true; });
  await page.fill('#life-seed', String(seed));
  await page.click('#btn-start');
  await page.waitForFunction(() => typeof S !== 'undefined' && S && (S.cause || document.querySelectorAll('#choices button').length > 0), null, { timeout: 30000 });
  let bad = null, injected = null;
  for (let k = 0; k < log.length && !bad; k++) {
    if (opts.inject && opts.inject.at === k) {
      injected = await page.evaluate(kind => {
        const f = document.getElementById('b2-focus'); const at = { age: S && S.age, focusLocked: !!(f && f.disabled) };   // 2026-12-24: 초점 칸이 잠긴 때(다가오는 해 12세 미만)의 주입은 효과가 없다
        if (kind === 'click') { const b = document.querySelector('#choices button'); if (b) b.click(); }
        else if (kind === 'auto') { const a = document.getElementById('auto'); a.checked = !a.checked; }
        else if (kind === 'focus') { const s = document.getElementById('b2-focus'); if (s) { const o = [...s.options].find(x => x.value !== s.value); if (o) { s.value = o.value; s.dispatchEvent(new Event('change')); } } }
        else if (kind === 'key') { const b = document.querySelector('#choices button'); if (b) { b.focus(); b.click(); } }
        return at;
      }, opts.inject.kind);
    }
    const e = log[k];
    bad = await page.evaluate(async ([e, strict]) => {
      const L = window.__lt;
      if (e.t === 'c') for (let w = 0; w < 200; w++) { if (document.querySelectorAll('#choices button').length === e.n) break; await new Promise(r => setTimeout(r, 10)); }
      const exact = e.t !== 'c';   // 설정 입력 · d 는 난수 수가 정확히 같아야 한다
      if (L.rng > e.r) return { why: 'rng_ahead', t: e.t };
      if (exact && strict && L.rng !== e.r) return { why: 'rng_gap', t: e.t, want: e.r, got: L.rng };
      if (e.t === 'd') {
        if (strict && e.k !== 1) return { why: 'd_k' };
        if (strict && L.tok - L.tokUsed <= 0) return { why: 'token', t: 'd' };
        L.tokUsed++; for (let q = 0; q < e.k; q++) Math.random(); return null;
      }
      if (e.t === 'c') {
        const fill = e.r - L.rng;
        if (strict && fill !== 0 && !(fill === 1 && e.a)) return { why: 'rng_gap', t: 'c', fill, a: e.a };
        if (strict && e.a && fill !== e.ad) return { why: 'auto_draws', want: e.ad, got: fill };   // 자동 콜백이 클릭 전에 쓴 난수 수(0 또는 1)와 정확히 같아야 한다
        if (strict && e.a) { if (L.tok - L.tokUsed <= 0) return { why: 'token', t: 'c' }; L.tokUsed++; }
        if (fill === 1 && e.a) { const x = Math.random(); if (strict && Math.floor(x * e.n) !== e.i) return { why: 'auto_pick', want: e.i, got: Math.floor(x * e.n) }; }
        else while (L.rng < e.r) Math.random();
      } else if (!strict) while (L.rng < e.r) Math.random();
      if (strict && e.h && L.h() !== e.h) return { why: 'state', t: e.t };
      if (e.t === 'a') { const u = document.getElementById('auto'); u.checked = e.v; u.dispatchEvent(new Event('change', { bubbles: true })); return null; }   // 2026-12-26: 공유 재연기(tests/lib/lt_replay_lib.js, UI-1 QA1 2026-12-24)와 같게 — 실제 전환처럼 change 를 보낸다(main PR 27 뒤 게임이 자동 켬 change 에서 새 예약을 걸어, 보내지 않으면 재연 쪽 예약 수가 모자람). change 처리기가 없던 이전 판에서는 전과 같음
      if (e.t === 'f') { const s = document.getElementById('b2-focus'); if (!s) return { why: 'no_focus' }; s.value = e.v; s.dispatchEvent(new Event('change')); return null; }
      if (e.t === 'p') { if (!!ptTimeFlow() !== !!e.v) document.getElementById('time-flow').click(); return null; }
      if (e.t === 'z') { if (!!autoPaused !== !!e.v) document.getElementById('auto-pause').click(); return null; }
      if (strict && !!document.getElementById('auto').checked !== !!e.ac) return { why: 'auto_state' };
      const bs = [...document.querySelectorAll('#choices button')];
      if (bs.length !== e.n) return { why: 'count', want: e.n, got: bs.length };
      if (!bs[e.i] || bs[e.i].textContent !== e.l) return { why: 'label' };
      bs[e.i].click(); return null;
    }, [e, strict]);
    if (bad) bad.at = k;
  }
  let dig = null;
  if (!bad) {
    const ok = await page.waitForFunction(() => S && S.cause && document.getElementById('screen-result').classList.contains('active'), null, { timeout: 5000 }).then(() => true, () => false);
    dig = await page.evaluate(() => window.__lt.digest());
    if (!ok) bad = { why: 'not_ended', at: log.length };
  }
  const tok = await page.evaluate(() => ({ made: window.__lt.tok, used: window.__lt.tokUsed, hs15: typeof hs15SkippedThisLife === 'function' ? hs15SkippedThisLife() : null, occ: typeof HS15_IDS !== 'undefined' && S ? HS15_IDS.filter(id => (S.eventCounts || {})[id] > 0) : [] }));
  await ctx.close();
  return { bad, dig, errors, tok, injected };
}
const same = (a, b) => !!(a && b && a.end === b.end && a.full === b.full && a.rng === b.rng);
const rejected = (rec, r) => !!r.bad || !same(rec.dig, r.dig);
const why = r => r.bad ? `${r.bad.why}@${r.bad.at}` : 'digest';

(async () => {
  const browser = await chromium.launch();
  console.log(`환경: LOAD=${LOAD} LIVES=${LIVES} 정책 시드=${TSEED} node=${process.version} chromium=${browser.version()} os=${process.platform} root=${root}`);
  const rnd = mulberry(TSEED);
  const modes = ['mixed', 'dhunt', 'toggle'];
  const dPerLife = [], afterToggle = [], kbTotal = { c: 0, a: 0 }, flipTally = {};
  const flips = [
    ['reflect', v => !v, '결과 영향'], ['heavySkip', v => !v, '결과 영향'], ['w14', v => v === 'same' ? 'opposite' : 'same', '결과 영향'], ['origin', v => v ? '' : null, '결과 영향'], ['auto', v => !v, '결과 영향'],
    ['heavySoft', v => !v, '표시 전용'], ['hint', v => !v, '표시 전용'], ['speed', v => v === '1' ? '2' : '1', '표시 전용'], ['flow', v => !v, '표시 전용'],
  ];
  for (const [k] of flips) flipTally[k] = { differ: 0, same: 0 };
  let diagRows = []; const focusReach = { tested: 0, missed: 0 };
  for (let i = 0; i < LIVES; i++) {
    const mode = modes[i % modes.length];
    const drawn = (Math.floor(rnd() * 0xFFFFFFFF) >>> 0) || 1, seed = i === 1 && Number(process.env.LT_LIFE2_SEED) ? Number(process.env.LT_LIFE2_SEED) >>> 0 : drawn;   // LT_LIFE2_SEED: 생애 2 의 시드만 고정(3214734723 = 1차 실패 생애 재현)
    const st = { reflect: i % 2 === 0, heavySoft: i % 3 === 1, heavySkip: i % 4 === 2, w14: ['any', 'same', 'opposite'][i % 3], originPick: i % 3 === 0, auto: mode !== 'mixed', hint: i % 2 === 1, speed: '0.25', flow: false };
    const rec = await record(browser, seed, st, rnd, mode);
    const L = rec.log, ds = L.filter(e => e.t === 'd'), cs = L.filter(e => e.t === 'c');
    const aAfterOff = cs.filter(e => e.a === 1 && !e.ac).length;
    dPerLife.push(ds.length); afterToggle.push(aAfterOff); kbTotal.c += cs.filter(e => e.kb).length;
    console.log(`\n생애 ${i + 1} [${mode}]: 시드 ${seed} · 시작 설정 ${JSON.stringify(rec.start)} · 입력 ${L.length}(c ${cs.length} · a ${L.filter(e => e.t === 'a').length} · f ${L.filter(e => e.t === 'f').length} · p ${L.filter(e => e.t === 'p').length} · z ${L.filter(e => e.t === 'z').length} · d ${ds.length}) · 자동 콜백 클릭 ${cs.filter(e => e.a).length}(끈 뒤 실행 ${aAfterOff}) · 키보드 클릭 ${cs.filter(e => e.kb).length} · 예약 ${rec.sched} · ${rec.dig.age}세 · 연인 ${rec.dig.partner ? '있음' : '없음'} · ${rec.dig.cause}`);
    if (ds.length) console.log(`  d 발생 조건: ${JSON.stringify(ds.map(e => ({ k: e.k, r: e.r, 예약때자동: e.as, 실행때자동: e.ac, 후속: e.fk })))}`);
    check(`L${i + 1} 기록 중 페이지 오류 0`, rec.errors.length === 0, rec.errors.slice(0, 3));
    const r0 = await replay(browser, seed, rec.start, L);
    check(`L${i + 1} 재연 일치(엄격 규칙: 상태 지문 · 자동 상태 · 토큰 · 난수 수)`, !rejected(rec, r0), r0.bad || { tok: r0.tok });
    // 1 d: 정상 발생 조건 · 소비 수 · 변조
    check(`L${i + 1} 1 d 는 k = 1 · 이주 후속 선택에서만 · 예약 때 자동 결정 켜짐`, ds.every(e => e.k === 1 && e.fk === 'relocate' && e.as === true), ds.slice(0, 3));
    const midC = L.indexOf(cs[Math.floor(cs.length / 2)]);
    { const lg = L.slice(); lg.splice(midC, 0, { t: 'd', k: 1, r: L[midC].r }); const r = await replay(browser, seed, rec.start, lg); check(`L${i + 1} 1 [변조] d 임의 추가 → 거부`, rejected(rec, r), why(r)); }
    if (ds.length) {
      const di = L.indexOf(ds[0]);
      { const lg = L.filter((_, k) => k !== di); const r = await replay(browser, seed, rec.start, lg); check(`L${i + 1} 1 [변조] d 삭제 → 거부`, rejected(rec, r), why(r)); }
      { const lg = L.slice(); lg.splice(di + 1, 0, Object.assign({}, ds[0], { r: ds[0].r + 1 })); const r = await replay(browser, seed, rec.start, lg); check(`L${i + 1} 1 [변조] d 반복 → 거부`, rejected(rec, r), why(r)); }
      for (const off of [-3, 3]) {
        const j = Math.max(0, Math.min(L.length - 1, di + off)); if (j === di) continue;
        const lg = L.filter((_, k) => k !== di); const at = j > di ? j - 1 : j; lg.splice(at, 0, Object.assign({}, ds[0], { r: lg[Math.min(at, lg.length - 1)].r }));
        const r = await replay(browser, seed, rec.start, lg); check(`L${i + 1} 1 [변조] d 순서 이동(${off > 0 ? '+' : ''}${off}) → 거부`, rejected(rec, r), why(r));
      }
    }
    // 2 자동 결정 전환: 설정 입력은 기록된 난수 수에서만 · 끈 뒤 실행된 예약 콜백
    const aIdx = L.findIndex(e => e.t === 'a');
    if (aIdx >= 0) {
      { const lg = L.slice(); lg.splice(aIdx, 1); const r = await replay(browser, seed, rec.start, lg); check(`L${i + 1} 2 [변조] 자동 결정 전환 1개 삭제 → 거부`, rejected(rec, r), why(r)); }
      { const nx = L.findIndex((e, k) => k > aIdx + 1 && e.t === 'c' && e.r > L[aIdx].r); if (nx > 0) { const lg = L.slice(); const [a] = lg.splice(aIdx, 1); lg.splice(nx - 1, 0, Object.assign({}, a)); const r = await replay(browser, seed, rec.start, lg); check(`L${i + 1} 2 [변조] 자동 결정 전환 시점 이동(난수 수 그대로) → 거부`, rejected(rec, r), why(r)); } }
    }
    if (aAfterOff) check(`L${i + 1} 2 끈 뒤 실행된 예약 콜백 클릭 ${aAfterOff}건 포함 생애 재연 일치`, !rejected(rec, r0), why(r0));
    { const ci = L.findIndex((e, k) => k > midC && e.t === 'c' && !e.a); if (ci > 0) { const lg = L.slice(); lg[ci] = Object.assign({}, lg[ci], { a: 1, r: lg[ci].r + 1 }); for (let q = ci + 1; q < lg.length; q++) lg[q] = Object.assign({}, lg[q], { r: lg[q].r + 1 }); const r = await replay(browser, seed, rec.start, lg); check(`L${i + 1} 2 [변조] 사람 클릭을 자동 콜백으로 바꾸고 난수 1개 끼움 → 거부`, rejected(rec, r), why(r)); } }
    // 3 입력 경계: 기록 밖 입력 주입 4종
    for (const kind of ['click', 'auto', 'focus', 'key']) {
      let r = await replay(browser, seed, rec.start, L, { inject: { at: midC, kind } });
      if (kind === 'focus') {   // 2026-12-24 의도적 시험 변경(ChatGPT PT4 활성화 QA1 수정 1-A): 가운데 입력이 초점 칸이 잠긴 나이면 '결과 같음'을 확인하고, 열린 자리(기록의 뒤쪽 입력)를 찾아 거부를 본다. 없으면 NOT_REACHED. 잠긴 자리의 위조 기록 거부는 lt_r1f 에서 본다
        for (let q = midC + 1; r.injected && r.injected.focusLocked; q++) {
          if (q === midC + 1) check(`L${i + 1} 3 초점 칸이 잠긴 나이(${r.injected.age}세)의 기록 밖 초점 조작은 효과 없음(결과 같음)`, !rejected(rec, r), why(r));
          while (q < L.length && L[q].t !== 'c') q++;
          if (q >= L.length) { r = null; break; }
          r = await replay(browser, seed, rec.start, L, { inject: { at: q, kind } });
        }
        if (!r) { focusReach.missed++; console.log(`NOT_REACHED  L${i + 1} 3 초점을 고를 수 있는 나이에 닿지 못한 생애 — 기록 밖 초점 주입 거부를 볼 수 없음`); continue; }
        focusReach.tested++;
      }
      check(`L${i + 1} 3 [변조] 재연 중 기록 밖 입력 주입(${kind}) → 거부`, rejected(rec, r), why(r));
    }
    // 3 같은 모양 다른 상태: 시드 +1 로 같은 기록 재연 — 옛 규칙(버튼 수 · 글자)과 새 규칙(상태 지문)이 몇 번째 입력에서 거부하는지
    { const rs = await replay(browser, (seed + 1) >>> 0, rec.start, L, { strict: true }), ro = await replay(browser, (seed + 1) >>> 0, rec.start, L, { strict: false });
      check(`L${i + 1} 3 [변조] 시드 +1 → 거부(엄격)`, rejected(rec, rs), why(rs));
      diagRows.push({ life: i + 1, tamper: 'seed+1', strictAt: rs.bad ? rs.bad.at : 'end', strictWhy: why(rs), labelOnlyAt: ro.bad ? ro.bad.at : 'end', labelOnlyWhy: why(ro) }); }
    // 3 같은 모양 다른 상태(난수 수가 같은 변조): 올해의 초점 값만 다른 값으로 바꿈 — 난수 소비 수는 그대로라 버튼 수 · 글자 · 난수로는 바로 안 드러날 수 있다
    { const fi = L.findIndex(e => e.t === 'f'); if (fi >= 0) {
      const opts = await (async () => { const { ctx, page } = await newPage(browser); const o = await page.evaluate(() => { const s = document.getElementById('b2-focus'); return s ? [...s.options].map(x => x.value) : []; }); await ctx.close(); return o; })();
      const alt = opts.find(v => v !== L[fi].v); if (alt != null) {
        const lg = L.slice(); lg[fi] = Object.assign({}, lg[fi], { v: alt });
        const rs = await replay(browser, seed, rec.start, lg, { strict: true }), ro = await replay(browser, seed, rec.start, lg, { strict: false });
        check(`L${i + 1} 3 [변조] 올해의 초점 값 바꿈(난수 수 같음) → 거부(엄격)`, rejected(rec, rs), why(rs));
        diagRows.push({ life: i + 1, tamper: 'focus', at: fi, strictAt: rs.bad ? rs.bad.at : 'end', strictWhy: why(rs), labelOnlyAt: ro.bad ? ro.bad.at : 'end', labelOnlyWhy: why(ro) });
      } } }
    // 4 설정: 시작 고정 설정 하나만 뒤집어 재연(엄격). 표시 전용은 반드시 같아야 하고, 결과 영향 설정은 분류 기록
    if (!rejected(rec, r0)) for (const [k, f, kind] of flips) {
      const v = f(rec.start[k]); if (v === null || rec.start[k] == null) continue;
      const rf = await replay(browser, seed, rec.start, L, { override: { [k]: v } });
      const differ = rejected(rec, rf); flipTally[k][differ ? 'differ' : 'same']++;
      if (kind === '표시 전용') check(`L${i + 1} 4 표시 전용 설정 ${k} 뒤집어도 재연 일치`, !differ, why(rf));
      if (k === 'heavySkip') {   // 빼기가 켜진 쪽 재연에서 '그해 후보가 될 수 있었던 무거운 사건'이 있었을 때만 결과가 달라져야 한다(양방향)
        const seen = (rec.start.heavySkip ? r0.tok.hs15 : rf.tok.hs15) || [];
        // 2026-12-24 의도적 시험 변경: 옛 기대식 '후보가 있었으면 반드시 달라짐'은 너무 강했다. 후보였지만 추첨에서 뽑히지 않은 사건은 빼도 같은 사건이 뽑힐 수 있다(진단 logs/pt4/qa1/heavy_skip_diag.txt 시드 48).
        //   맞는 기대식: 후보가 없었으면 같음 · 빼지 않은 쪽에서 실제로 일어났으면 달라짐.
        const occ = (rec.start.heavySkip ? rf.tok.occ : r0.tok.occ) || [];
        check(`L${i + 1} 4 무거운 장면 빼기: 후보가 없었으면 같고, 실제로 일어난 사건을 빼면 달라짐`, (seen.length > 0 || !differ) && (occ.length === 0 || differ), { seen, occ, differ });
      }
      if (k === 'w14' && !rec.dig.partner) check(`L${i + 1} 4 연인 성별: 연인이 없던 생애는 뒤집어도 같음`, !differ, why(rf));
      if (k === 'w14' && rec.dig.partner) console.log(`  연인 있던 생애 L${i + 1}: 연인 성별 뒤집기 → ${differ ? '달라짐' : '같음(해시로 정한 성별이 같게 나온 경우)'}`);
    }
    // 4 진행 중 바꿀 수 없는 시작 고정 설정: 생애 중간에 숨은 확인란을 바꿔도(사람 경로 아님) 결과 그대로인지 — 무거운 장면 빼기 · 연인 성별 · 태어날 곳
    if (!rejected(rec, r0)) {
      const r = await replay(browser, seed, rec.start, L, { inject: { at: midC, kind: 'noop' } });
      check(`L${i + 1} 4 주입 없는 대조 재연 일치(시험 장치 확인)`, !rejected(rec, r), why(r));
    }
  }
  console.log(`\n1 d 생애별 횟수: ${JSON.stringify(dPerLife)} · d 발생 생애 ${dPerLife.filter(x => x > 0).length}/${LIVES} · 합계 ${dPerLife.reduce((a, b) => a + b, 0)}`);
  console.log(`2 끈 뒤 실행된 예약 콜백 클릭(생애별): ${JSON.stringify(afterToggle)}`);
  console.log(`3 키보드로 누른 클릭 합계: ${kbTotal.c}`);
  console.log(`3 기록 밖 초점 주입: 거부를 본 생애 ${focusReach.tested} · NOT_REACHED ${focusReach.missed}`);
  console.log(`3 시드 +1 거부 위치(엄격 규칙 vs 버튼 수 · 글자만): ${JSON.stringify(diagRows)}`);
  console.log(`4 설정 뒤집기 분류(결과 달라짐/같음): ${JSON.stringify(flipTally)}`);
  // 2026-12-25 의도적 시험 변경: d 는 이주 제안을 만난 생애에서만 생기고, 생애 시드는 앞 생애의 진행 시간에 따라 달라져 9생애 모두 만나지 못할 수 있다.
  //   그때는 같은 dhunt 조건의 생애를 최대 12개 더 기록해 d 가 나온 생애의 엄격 재연을 본다. 그래도 없으면 FAIL 이 아니라 NOT_REACHED(종료 코드 3, 통과 아님).
  // 2026-12-25 ChatGPT 재검수 수정 1(C): 확인해 둔 시드의 추가 생애는 9생애에서 d 가 나왔어도 항상 돌린다(앞 3번 안에 도달해야 함). 다른 시드는 아무 데서도 못 만났을 때만 쓴다.
  let dReached = dPerLife.some(x => x > 0), dFixed = false; const dExtra = [];
  for (let q = 0; q < 12; q++) {
    if (q < 3 ? dFixed : dReached) continue;
    const seed = q < 3 ? 3617913968 : (Math.floor(rnd() * 0xFFFFFFFF) >>> 0) || 1;   // 앞 3번은 이주 제안을 만난 것을 확인해 둔 시드(목표 조건 때문에 고름, logs/pt4/merge_b474cd3/lt_r1b_extra_branch_file.log) — 사람 클릭 시점에 따라 생애가 갈려 3번까지 시도
    const rec = await record(browser, seed, { reflect: false, heavySoft: false, heavySkip: false, w14: 'any', auto: true, hint: true, speed: '0.25', flow: false }, rnd, 'dhunt');
    const n = rec.log.filter(e => e.t === 'd').length; dExtra.push([seed, n]); if (!n) continue;
    dReached = true; if (q < 3) dFixed = true; const r = await replay(browser, seed, rec.start, rec.log); check(`1 추가 dhunt 생애(시드 ${seed}): d 를 포함해 재연 일치`, !rejected(rec, r), why(r));
  }
  if (dExtra.length) console.log(`1 추가 dhunt 생애 [시드, d 횟수]: ${JSON.stringify(dExtra)}`);
  if (dReached) check('1 d 가 실제로 발생한 생애가 1개 이상(dhunt 드라이버)', true, { dPerLife, dExtra });
  if (!dFixed) console.log('NOT_REACHED  1 확인해 둔 시드의 추가 생애에서 d 가 나오지 않음(3번)');
  if (!dReached) console.log(`NOT_REACHED  1 d 가 발생한 생애 0(${LIVES} + ${dExtra.length}생애)`);
  check('2 끈 뒤 실행된 예약 콜백 클릭이 1건 이상 기록됨(toggle 드라이버)', afterToggle.some(x => x > 0), afterToggle);
  check('3 키보드 클릭이 1건 이상 기록됨', kbTotal.c > 0, kbTotal);
  check('4 결과 영향 설정(성찰 지점 · 태어날 곳 · 자동 시작값)은 결과가 달라진 생애가 1개 이상', ['reflect', 'origin', 'auto'].every(k => flipTally[k].differ > 0), flipTally);
  console.log(`4 연인 성별: 결과 달라짐 ${flipTally.w14.differ} / 같음 ${flipTally.w14.same}${flipTally.w14.differ ? '' : ' — 연인이 생긴 생애에서도 달라지지 않았다면 보고서에 적음'}`);
  await browser.close();
  console.log(`\n결과: ${total - fail}/${total} 통과 (LOAD=${LOAD})`);
  process.exit(fail ? 1 : focusReach.tested && dReached && dFixed ? 0 : 3);   // 3 = 열린 자리의 초점 주입을 한 생애에서도 보지 못함(NOT_REACHED, 통과 아님)
})().catch(e => { console.error(e); process.exit(2); });
