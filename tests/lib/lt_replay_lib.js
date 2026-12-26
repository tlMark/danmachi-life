// 재연 계약 v4 재연기 · 시험 쪽 기록기(공유 모듈). tests/lt_r1e_speed_boundary_test.js(작업 브랜치 e400c73)의 INSTALL · newPage · applySettings · replay 를 그대로 옮긴 것.
// LT-R2 끝-끝 시험이 '게임 쪽 기록기(lt_collect.js)가 만든 기록'을 file:// · inline 에서 재연해 결과 digest 를 대조할 때 쓴다. r1e 파일은 그대로 둔다.
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
function make(root, LOAD) {
  function inlineHtml(dir) {
    let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(dir, href), 'utf8') + '</style>');
    html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(dir, src), 'utf8') + '\n</script>');
    return html;
  }
  const INLINE = LOAD === 'inline' ? inlineHtml(root) : null;
const INSTALL = `(() => {
  if (window.__lt) return;
  const L = window.__lt = { rng: 0, log: [], start: null, recording: false, replay: false, tok: 0, tokUsed: 0, sched: 0, inAuto: false, sid: 0, cb: [], sch: [], clicksApplied: 0, curTid: null, curTk: null, via: null };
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
  const kindOf = fn => { const t = String(fn);   // 예약 콜백 코드로 종류를 가린다(정규식 대신 포함 검사)
    if (t.includes('gen === lifeGen')) return 'resume'; if (t.includes('relocateButtons')) return 'relocate'; if (t.includes('stayButton')) return 'stay';
    if (t.includes('ptTimeFlow')) return 'flow'; if (t.includes("querySelectorAll('button')")) return 'event'; if (t.includes('isConnected && b.click')) return 'nextyear'; return 'other'; };
  L.kindOf = kindOf;
  const sa0 = scheduleAuto;
  scheduleAuto = function (fn, ms) {
    const kind = kindOf(fn), dl = autoDelay(ms);   // 실제 지연(속도 배율 적용) — 재연에서도 같은 속도 입력을 거쳐 다시 계산된다
    if (L.replay) { if (kind !== 'resume') L.sch.push({ id: L.sch.length, kind, dl, clicks: L.clicksApplied, used: false, disc: false }); L.tok++; L.sched++; return null; }   // 재연: 실행하지 않고 예약 표에만 올린다
    L.sched++;
    const id = kind === 'resume' ? null : L.sid++;   // 재개 재예약은 새 id 를 만들지 않는다(안쪽 원래 콜백이 원래 id 로 실행됨)
    if (id != null) L.cb[id] = { id, kind, dl, effect: 'pending', ts: performance.now(), tf: null };   // ts · tf: 시험 쪽 시각(재연 계약 밖)
    const asAuto = autoOn();
    return sa0.call(this, function () {
      const prev = [L.curTid, L.curTk, L.inAuto, L.cbR0];
      const r0 = L.rng, n0 = L.log.length; L.inAuto = true;
      if (id != null) { L.curTid = id; L.curTk = kind; L.cbR0 = r0; L.cb[id].tf = performance.now(); }
      try { return fn.apply(this, arguments); }
      finally {
        if (id != null) {
          if (L.recording && L.rng > r0 && L.log.length === n0) { L.log.push({ t: 'd', k: L.rng - r0, r: r0, as: asAuto, ac: autoOn(), fk: L.lastFk || null, tid: id, tk: kind }); L.cb[id].effect = 'd'; }
          else if (L.log.slice(n0).some(e => e.tid === id)) L.cb[id].effect = 'click';
          else L.cb[id].effect = L.rng > r0 ? 'draw_only' : 'none';
        }
        [L.curTid, L.curTk, L.inAuto, L.cbR0] = prev;
      }
    }, ms);
  };
  const rf0 = renderFollowup;   // 기록용: 마지막으로 그린 후속 선택 종류(헛도는 콜백의 발생 조건 보고용)
  renderFollowup = function () { try { L.lastFk = S && S.pendingFollowup ? S.pendingFollowup.kind : null; } catch (_) {} return rf0.apply(this, arguments); };
  const val = id => { const e = document.getElementById(id); return !e ? null : e.type === 'checkbox' ? !!e.checked : e.value; };
  L.settings = () => ({ reflect: val('reflect-show'), heavySoft: val('heavy-soft'), heavySkip: val('heavy-skip'), w14: typeof w14StoredPref === 'function' ? w14StoredPref() : val('w14-partner'), origin: val('birth-origin'), auto: val('auto'), hint: val('hint-show'), speed: val('auto-speed'), flow: typeof ptTimeFlow === 'function' ? !!ptTimeFlow() : null });
  document.addEventListener('click', ev => {
    if (!L.recording) return;
    const t = ev.target, b = t && t.closest ? t.closest('button') : null;
    if (!b) return;
    if (b.id === 'btn-start') { L.start = L.settings(); return; }
    if (b.id === 'time-flow') { L.log.push({ t: 'p', v: !ptTimeFlow(), r: L.rng, h: L.h(), via: L.via || (ev.detail === 0 ? 'keyboard' : 'mouse'), sc: L.sid }); return; }
    if (b.id === 'auto-pause') { L.log.push({ t: 'z', v: !autoPaused, r: L.rng, h: L.h(), via: L.via || (ev.detail === 0 ? 'keyboard' : 'mouse'), sc: L.sid }); return; }
    if (b.classList && b.classList.contains('u3-chip')) { L.hBefore = L.h(); L.viaChip = L.via || (ev.detail === 0 ? 'keyboard' : 'mouse'); return; }   // 초점 칩: 처리기가 선택 상자 값을 바꾸고 change 를 보낸다
    if (!b.closest('#choices')) return;
    const bs = [...document.querySelectorAll('#choices button')];
    L.log.push({ t: 'c', i: bs.indexOf(b), n: bs.length, l: b.textContent, r: L.rng, a: L.inAuto ? 1 : 0, ad: L.inAuto ? L.rng - L.cbR0 : 0, ac: autoOn(), h: L.h(), kb: ev.detail === 0 && !L.inAuto && !L.prog ? 1 : 0, dev: L.dev ? 1 : 0, tid: L.inAuto ? L.curTid : null, tk: L.inAuto ? L.curTk : null, sc: L.sid });
  }, true);
  document.addEventListener('change', ev => {
    if (!L.recording) return;
    const id = ev.target && ev.target.id;
    if (id === 'auto') L.log.push({ t: 'a', v: !!ev.target.checked, r: L.rng, h: L.hBefore || L.h(), via: L.via || L.viaKey || 'mouse', sc: L.sid });
    else if (id === 'b2-focus') L.log.push({ t: 'f', v: ev.target.value, r: L.rng, h: L.hBefore || L.h(), via: L.via || L.viaChip || 'select', sc: L.sid });
    else if (id === 'auto-speed') L.log.push({ t: 's', v: ev.target.value, r: L.rng, h: L.h(), via: L.via === 'device' ? 'device' : ev.isTrusted ? 'ui' : 'direct', sc: L.sid }); (L.sT = L.sT || []).push(performance.now());   // 속도: 실제 UI(마우스로 열고 키보드로 고름 · isTrusted) / 직접(합성 change)
    L.hBefore = null; L.viaChip = null; L.viaKey = null;
  }, true);
  // 확인란 · 선택 상자는 change 전에 값이 바뀌므로, 바꾸기 직전 지문을 잡아 둔다(키보드 · 마우스 모두 pointerdown/keydown 단계)
  const pre = ev => { const id = ev.target && ev.target.id; if (L.recording && (id === 'auto' || id === 'b2-focus')) { L.hBefore = L.h(); L.viaKey = ev.type === 'keydown' ? 'keyboard' : 'mouse'; } };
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
    setBox('reflect-show', st.reflect); setBox('heavy-soft', st.heavySoft); setBox('heavy-skip', st.heavySkip); setSel('w14-partner', st.w14); if (!document.getElementById('w14-partner') && st.w14 != null && typeof w14SetPref === 'function') w14SetPref(st.w14);   // 2026-12-24 고르는 칸이 없어진 판: 옛 기록의 상관없음 · 동성을 그 값대로 재연
    setSel('birth-origin', st.origin);
    setBox('hint-show', st.hint); setSel('auto-speed', st.speed); const a = document.getElementById('auto'); if (a) a.checked = !!st.auto;
    if (st.flow != null && typeof ptSetTimeFlow === 'function' && !!ptTimeFlow() !== !!st.flow) ptSetTimeFlow(!!st.flow);
  }, st);
}

// ── 재연(계약 v5 = v4 + 초점 입력 조건) ── opts: inject({ at, kind }) · override · strict(기본 true) · rule('v5' 기본 | 'v4' | 'v3', 대조용)
//   v5(2026-12-24, ChatGPT PT4 활성화 QA1 수정 1): 실제 화면에서 고를 수 없는 초점 입력을 거부한다. 선택 칸이 잠김(다가오는 해 12세 미만) focus_locked · 그 직업의 선택지에 없는 값 focus_option · 이미 고른 값 focus_same.
//   화면의 초점 칩과 선택 상자는 이 세 경우에 change 를 만들지 않으므로 정상 기록에는 나오지 않는다. v4 는 이런 입력이 결과에 영향이 없으면 그대로 받아들였다.
async function replay(browser, seed, start, log, opts = {}) {
  const strict = opts.strict !== false, rule = opts.rule || 'v5';
  const { ctx, page, errors } = await newPage(browser);
  await applySettings(page, Object.assign({}, start, opts.override || {}));
  await page.evaluate(() => { window.__lt.replay = true; });
  await page.fill('#life-seed', String(seed));
  await page.click('#btn-start');
  await page.waitForFunction(() => typeof S !== 'undefined' && S && (S.cause || document.querySelectorAll('#choices button').length > 0), null, { timeout: 30000 });
  let bad = null;
  for (let k = 0; k < log.length && !bad; k++) {
    if (opts.inject && opts.inject.at === k) await page.evaluate(kind => {
      if (kind === 'click') { const b = document.querySelector('#choices button'); if (b) b.click(); }
      else if (kind === 'auto') { const a = document.getElementById('auto'); a.checked = !a.checked; }
      else if (kind === 'focus') { const s = document.getElementById('b2-focus'); if (s) { const o = [...s.options].find(x => x.value !== s.value); if (o) { s.value = o.value; s.dispatchEvent(new Event('change')); } } }   // 잠김 여부를 보지 않는 조작(lt_r1b 와 같음)
    }, opts.inject.kind);
    const e = log[k];
    bad = await page.evaluate(async ([e, strict, rule]) => {
      const L = window.__lt;
      if (e.t === 'c') for (let w = 0; w < 200; w++) { if (document.querySelectorAll('#choices button').length === e.n) break; await new Promise(r => setTimeout(r, 10)); }
      if (strict && e.sc != null && L.sch.length !== e.sc) return { why: 'sched_count', want: e.sc, got: L.sch.length };   // 예약 순번이 기록과 일대일
      const tok = () => {   // 계약 v3 토큰 규칙
        const t = e.tid == null ? null : L.sch[e.tid];
        if (!t) return 'token_missing';
        if (t.kind !== e.tk) return 'token_kind';
        if (t.used) return 'token_reused';
        if (t.disc) return 'token_discarded';
        if (e.t === 'd') { if (t.kind !== 'relocate') return 'token_kind'; if (t.clicks === L.clicksApplied) return 'token_screen'; }
        else if (t.kind !== 'event' && t.clicks !== L.clicksApplied) return 'token_screen';
        for (const u of L.sch) if (u.id < t.id && u.kind === t.kind && !u.used && (rule === 'v3' || u.dl <= t.dl)) u.disc = true;   // v4: 지연이 같거나 짧은 더 이른 미사용 토큰만 폐기(v3: 지연 무시)
        t.used = true; return null;
      };
      const exact = e.t !== 'c';
      if (L.rng > e.r) return { why: 'rng_ahead', t: e.t };
      if (exact && strict && L.rng !== e.r) return { why: 'rng_gap', t: e.t, want: e.r, got: L.rng };
      if (e.t === 'd') {
        if (strict && e.k !== 1) return { why: 'd_k' };
        if (strict) { const w = tok(); if (w) return { why: w, t: 'd', tid: e.tid }; }
        for (let q = 0; q < e.k; q++) Math.random(); return null;
      }
      if (e.t === 'c') {
        const fill = e.r - L.rng;
        if (strict && fill !== 0 && !(fill === 1 && e.a)) return { why: 'rng_gap', t: 'c', fill, a: e.a };
        if (strict && e.a && fill !== e.ad) return { why: 'auto_draws', want: e.ad, got: fill };
        if (strict && e.a) { const w = tok(); if (w) return { why: w, t: 'c', tid: e.tid }; }
        if (strict && !e.a && e.tid != null) return { why: 'token_on_manual' };
        if (fill === 1 && e.a) { const x = Math.random(); if (strict && Math.floor(x * e.n) !== e.i) return { why: 'auto_pick' }; }
        else while (L.rng < e.r) Math.random();
      } else if (!strict) while (L.rng < e.r) Math.random();
      if (strict && e.h && L.h() !== e.h) return { why: 'state', t: e.t };
      if (e.t === 'a') { const u = document.getElementById('auto'); u.checked = e.v; u.dispatchEvent(new Event('change', { bubbles: true })); return null; }   // UI-1 QA1(2026-12-24): 실제 전환처럼 change 를 보낸다 — '다음 해로' 앞에서 켜면 게임이 새 예약을 하나 걸기 때문(change 처리기가 없던 이전 판에서는 전과 같음)
      if (e.t === 'f') { const s = document.getElementById('b2-focus'); if (!s) return { why: 'no_focus' };
        if (strict && rule === 'v5') { if (s.disabled) return { why: 'focus_locked' }; if (![...s.options].some(o => o.value === e.v)) return { why: 'focus_option' }; if (s.value === e.v) return { why: 'focus_same' }; }
        s.value = e.v; s.dispatchEvent(new Event('change')); return null; }
      if (e.t === 'p') { if (!!ptTimeFlow() !== !!e.v) document.getElementById('time-flow').click(); return null; }
      if (e.t === 'z') { if (!!autoPaused !== !!e.v) document.getElementById('auto-pause').click(); return null; }
      if (e.t === 's') { const s = document.getElementById('auto-speed'); s.value = e.v; s.dispatchEvent(new Event('change')); return null; }
      if (strict && !!document.getElementById('auto').checked !== !!e.ac) return { why: 'auto_state' };
      const bs = [...document.querySelectorAll('#choices button')];
      if (bs.length !== e.n) return { why: 'count', want: e.n, got: bs.length };
      if (!bs[e.i] || bs[e.i].textContent !== e.l) return { why: 'label' };
      L.clicksApplied++; bs[e.i].click(); return null;   // 화면 번호를 먼저 올린다(클릭 처리 안에서 그려지는 새 화면의 예약이 새 번호를 갖도록)
    }, [e, strict, rule]);
    if (bad) bad.at = k;
  }
  let dig = null;
  if (!bad) {
    const ok = await page.waitForFunction(() => S && S.cause && document.getElementById('screen-result').classList.contains('active'), null, { timeout: 5000 }).then(() => true, () => false);
    dig = await page.evaluate(() => window.__lt.digest());
    if (!ok) bad = { why: 'not_ended', at: log.length };
  }
  const sch = await page.evaluate(() => window.__lt.sch.map(t => ({ id: t.id, kind: t.kind, dl: t.dl, used: t.used, disc: t.disc })));
  let probe = null;   // LT-R3 검증기: 재연이 끝난 화면에서 사망 기록 · 종족 · 성별을 읽는다(opts.probe 가 있을 때만, 기존 호출은 그대로)
  if (opts.probe && !bad) probe = await page.evaluate(opts.probe).catch(e => ({ error: String(e && e.message || e) }));
  await ctx.close();
  return { bad, dig, errors, sch, probe };
}

  return { INSTALL, newPage, applySettings, replay };
}
module.exports = { make };
