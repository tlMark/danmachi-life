// LT-R1e 속도 입력 변조 · 같은 종류 토큰 순서 변경 전수 대조 · 속도 변경 경계 생애(ChatGPT 재검수 2026-12-20 23:01Z LT-R1d '통과 보류' 추가 시험 1~4).
//   1. 속도 입력 값 맞바꿈(위치 그대로) · 위치 교환(이벤트 객체째, 국소 수정) · 뒤로 옮김 · 중복 · 추가 변조 → 거부되거나 결과 digest 같음(속도는 표시 전용 — 결과가 다른 채 받아들여지면 실패).
//   2. 같은 종류 · 같은 지연 두 자동 동작의 토큰 순서 변경(맞바꿈) → 생애마다 찾을 수 있는 쌍 전부(상한 6) 거부.
//   3. 같은 종류 · 다른 지연 두 자동 동작의 토큰 순서 변경 → 생애마다 쌍 전부(상한 6) '거부 또는 digest 같음'.
//   4. 경계 드라이버(boundary): 화면이 그려지면 속도를 느리게↔아주 빠르게 뒤집고(실제 UI) 바로 실제 마우스로 눌러, 속도 변경 직전 예약과 직후 예약이 동시에 대기하게 만든다.
//      시험 쪽에서만 예약 · 실행 시각(performance.now)을 재서 '직전 예약이 울리기 전에 직후 예약이 잡힌 겹침'을 세고, 겹친 쌍의 실제 실행 순서를 보고한다(시각은 재연 계약에 넣지 않음).
//   표기: stayreloc 의 '끈질기게' 클릭과 속도 변경은 페이지 안 시험 장치(via = device, 클릭 dev = 1)로 기록해 실제 UI(ui · mouse · keyboard) · 직접(direct)과 따로 센다.
//   이 파일은 lt_r1d_forced_paths_test.js 를 바탕으로 만든 새 시험이다(r1d 파일은 그대로 둔다).
// ── (r1d 공통 설명) ──
// LT-R1d 남은 예약 경로 강제 · 생애 중 속도 변경(ChatGPT 재검수 2026-12-20 15:22Z LT-R1c '통과 보류' 차단 1 · 수정 1 — 실행 시험으로).
//   차단: flow(시간 흐름) · stay(머무르기) 예약이 실제 클릭을 만드는 생애, relocate(이주) 자동 클릭 생애를 강제로 만들고, 각 생애 정상 재연 · 토큰 변조 거부를 확인.
//   수정: 생애 중 속도 변경 — 속도 입력(s)을 기록하고, 예약마다 실제 지연(dl = autoDelay(ms))을 기록 · 재연에서 다시 계산해 대조.
//         폐기 규칙 v4: 토큰 t 를 쓸 때 같은 종류 · 더 이른 미사용 토큰 u 는 'u.dl ≤ t.dl' 일 때만 폐기(먼저 예약되고 지연이 같거나 짧으면 반드시 먼저 실행됐음).
//         지연이 더 긴 u 는 아직 안 울렸을 수 있으므로 그대로 둔다(생애 끝에 폐기). 속도를 바꾸지 않은 생애에서는 v3 와 같다.
//         같은 생애를 v3 규칙(지연 무시)으로도 재연해 v3 의 거짓 거부가 실제로 나는지 보고한다(설계 r4 §5.3e '알려진 한계' 확인).
//   이 파일은 lt_r1c_token_id_test.js 를 바탕으로 만든 새 시험이다(r1c 파일은 그대로 둔다). 아래 r1c 설명은 공통 부분이다.
// ── (r1c 공통 설명) ──
// LT-R1c 예약 토큰 일대일 대응 · 실제 UI 조작 경로(ChatGPT 재검수 2026-12-20 14:42Z '통과 보류' 차단 1 · 수정 1 — 실행 시험으로).
// 게임 파일은 바꾸지 않는다(시험 쪽 기록기). 앞 시험 lt_r1_replay_browser_test.js · lt_r1b_replay_edge_test.js 는 그대로 둔다.
// r1b(계약 v2) 대비 바뀐 것 = 계약 v3 후보:
//   ① 예약 ID: scheduleAuto 호출마다(재개 재예약 제외) 순번 id 와 종류(event · nextyear · relocate · stay · flow)를 붙인다. 종류는 예약 콜백 코드로 가린다(script.js 2124 · 2201 · 2249 · 2253 · 3561, 재개 2580 은 원래 id 유지).
//      자동 콜백 안 클릭(a = 1)과 d 는 자기를 만든 예약 id(tid) · 종류(tk)를 기록한다. 클릭마다 그때까지의 예약 수 sc 도 기록해 재연의 예약 순번이 기록과 일대일인지 대조한다.
//   ② 재연 토큰 규칙: tid 가 이미 예약됐고(아니면 token_missing) · 종류가 같고(token_kind) · 아직 안 썼고(token_reused) · 폐기되지 않았어야(token_discarded) 쓸 수 있다.
//      화면 규칙: nextyear · stay · flow 와 이주 클릭은 예약 뒤 화면이 바뀌지 않았을 때만(token_screen), d 는 이주 예약이 화면이 바뀐 뒤에만.
//      폐기 규칙: 토큰을 쓰면 같은 종류의 더 이른 미사용 토큰은 폐기(같은 종류는 같은 지연이라 먼저 실행됐고 아무것도 안 했다는 뜻). 생애가 끝나면 남은 토큰은 모두 폐기.
//   ③ 기록 쪽 콜백 결과(click · d · none · 미실행)와 재연 쪽 토큰 상태(사용 · 폐기 · 미사용)를 생애마다 일대일 대조.
//   ④ 진행 중 설정 입력(a 자동 결정 · f 올해의 초점 · p 시간 흐름 · z 일시정지)에 조작 경로 via(mouse · keyboard · direct)를 기록하고 드라이버를 나눠 따로 보고한다.
//      mouse = Playwright 실제 마우스 클릭(초점은 U3 칩 버튼), keyboard = 포커스 + Space/Enter, direct = 시험 코드가 값을 바꾸고 change 이벤트를 합성.
// 드라이버: uireal(설정 · 선택 모두 실제 마우스 · 키보드) · direct(설정은 직접 값 변경) · dhunt(d 유도) · toggle(끈 뒤 예약 콜백 유도).
// 사용: node tests/lt_r1e_speed_boundary_test.js — BROWSER_LOAD=file(기본) | inline, LT_SEED(기본 20261224), LT_HUNT(stay · 이주 찾기 생애 상한, 기본 14). 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const HUNT = Math.max(1, Number(process.env.LT_HUNT) || 14);
const TSEED = (Number(process.env.LT_SEED) || 20261224) >>> 0;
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
  L.settings = () => ({ reflect: val('reflect-show'), heavySoft: val('heavy-soft'), heavySkip: val('heavy-skip'), w14: val('w14-partner'), origin: val('birth-origin'), auto: val('auto'), hint: val('hint-show'), speed: val('auto-speed'), flow: typeof ptTimeFlow === 'function' ? !!ptTimeFlow() : null });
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
    setBox('reflect-show', st.reflect); setBox('heavy-soft', st.heavySoft); setBox('heavy-skip', st.heavySkip); setSel('w14-partner', st.w14); setSel('birth-origin', st.origin);
    setBox('hint-show', st.hint); setSel('auto-speed', st.speed); const a = document.getElementById('auto'); if (a) a.checked = !!st.auto;
    if (typeof ptRenderFlowButton === 'function') ptRenderFlowButton();   // 2026-12-25 의도적 시험 변경(main UI-1): 속도 칸은 자동 결정 · 저절로 넘기기를 켰을 때만 보인다. 실제 플레이는 change 로 화면이 맞춰지는데 여기서는 값만 넣으므로 표시 함수를 직접 부른다(S · 난수 무관)
    if (st.flow != null && typeof ptSetTimeFlow === 'function' && !!ptTimeFlow() !== !!st.flow) ptSetTimeFlow(!!st.flow);
  }, st);
}
const ended = page => page.evaluate(() => !!(S && S.cause) && document.getElementById('screen-result').classList.contains('active'));

// ── 기록(드라이버 4종) ──
//  uireal: 선택 · 설정 모두 실제 마우스(Playwright 클릭) · 키보드(포커스 + Enter/Space). 초점은 U3 칩 버튼.
//  direct: 선택은 페이지 안 element.click(), 설정(자동 결정 · 초점)은 시험 코드가 값을 바꾸고 change 를 합성.
//  dhunt : 자동 결정을 켜 둔 채 이주 후속 선택이 그려지면 페이지 안에서 즉시 한 버튼을 눌러 이주 자동 고르기를 헛돌게 함(d).
//  toggle: 자동 결정이 켜진 채 사건이 그려진 직후 실제 마우스로 끄고 기다림 → 끈 뒤 예약 콜백 실행.
async function setVia(page, v) { await page.evaluate(v => { window.__lt.via = v; }, v); }
async function record(browser, seed, st, rnd, mode) {
  const { ctx, page, errors } = await newPage(browser);
  await applySettings(page, st);
  if (st.originPick) { const o = await page.evaluate(() => [...document.querySelectorAll('#birth-origin option')].map(x => x.value)); await page.selectOption('#birth-origin', o[1 + Math.floor(rnd() * (o.length - 1))]); }
  if (st.originAway) { const o = await page.evaluate(() => [...document.querySelectorAll('#birth-origin option')].map(x => x.value).filter(v => v && v !== 'orario')); await page.selectOption('#birth-origin', o[Math.floor(rnd() * o.length)]); }   // 이주 제안이 나오도록 오라리오 밖에서 태어남
  await page.evaluate(() => { window.__lt.recording = true; });
  if (mode === 'dhunt') await page.evaluate(() => {
    const mo = new MutationObserver(() => { try { const p = S && S.pendingFollowup; if (p && p.kind === 'relocate' && p.phase === 'awaiting_choice') { const b = document.querySelector('#choices button[data-followup]'); if (b && !window.__lt.dhClicked) { window.__lt.dhClicked = true; window.__lt.dh = (window.__lt.dh || 0) + 1; setTimeout(() => { window.__lt.prog = true; b.click(); window.__lt.prog = false; window.__lt.dhClicked = false; }, 0); } } } catch (_) {} });
    mo.observe(document.getElementById('choices'), { childList: true });
  });
  if (mode === 'stayreloc') await page.evaluate(() => {
    const mo = new MutationObserver(() => { try {
      const b = [...document.querySelectorAll('#choices button')].find(x => x.textContent === '끈질기게 문을 두드린다');
      if (b && !b.__ltDone) { b.__ltDone = true; setTimeout(() => { if (!b.isConnected) return; const L = window.__lt; L.persist = (L.persist || 0) + 1;
        const sp = document.getElementById('auto-speed'); if (sp.value !== '0.25') { L.via = 'device'; sp.value = '0.25'; sp.dispatchEvent(new Event('change')); L.via = null; }   // 시험 장치(페이지 안)
        L.prog = true; L.dev = true; b.click(); L.prog = false; L.dev = false; }, 0); }
    } catch (_) {} });
    mo.observe(document.getElementById('choices'), { childList: true });
  });
  await page.fill('#life-seed', String(seed));
  await page.click('#btn-start');
  await page.waitForFunction(() => typeof S !== 'undefined' && S && (S.cause || document.querySelectorAll('#choices button').length > 0), null, { timeout: 30000 });
  const stats = { clicks: 0, kb: 0, autoToggles: 0, focus: 0, flow: 0, pause: 0, speed: 0, speedUi: 0, speedDirect: 0, waitsFollowup: 0 };
  const SPEEDS = ['2', '1', '0.5', '0.25'];
  const changeSpeed = async (how, r) => {   // 속도 바꾸기: ui = 실제 마우스로 열고 키보드 화살표 · Enter 로 고름(isTrusted) / direct = Playwright selectOption(합성 이벤트)
    if (!(await page.locator('#auto-speed').isVisible())) return;
    const cur = await page.inputValue('#auto-speed'); const ci = SPEEDS.indexOf(cur);
    let ti = Math.floor(r * SPEEDS.length); if (ti === ci) ti = (ti + 2) % SPEEDS.length;
    try {
      if (how === 'ui') { await page.click('#auto-speed', { timeout: 1000 }); await page.waitForTimeout(60); const k = ti > ci ? 'ArrowDown' : 'ArrowUp'; for (let q = 0; q < Math.abs(ti - ci); q++) await page.keyboard.press(k); await page.keyboard.press('Enter'); stats.speedUi++; }
      else { await page.selectOption('#auto-speed', SPEEDS[ti], { timeout: 1000 }); stats.speedDirect++; }
      stats.speed++;
    } catch (_) { try { await page.keyboard.press('Escape'); } catch (__) {} }
  };
  const toggleAuto = async how => {
    if (how !== 'direct' && !(await page.locator('#auto').isVisible())) return;   // 생애가 막 끝나 진행 화면이 사라진 경우(드라이버 경합) — 건너뜀
    try {
      if (how === 'mouse') { await setVia(page, null); await page.click('#auto', { timeout: 2000 }); }
      else if (how === 'keyboard') { await setVia(page, null); await page.focus('#auto', { timeout: 2000 }); await page.keyboard.press('Space'); }
    } catch (_) { return; }
    if (how === 'direct') { await page.evaluate(() => { const L = window.__lt; L.via = 'direct'; L.hBefore = L.h(); const a = document.getElementById('auto'); a.checked = !a.checked; a.dispatchEvent(new Event('change', { bubbles: true })); L.via = null; }); }
    stats.autoToggles++;
  };
  const changeFocus = async (how, r) => {
    if (how === 'direct') {
      const ok = await page.evaluate(r => { const L = window.__lt, s = document.getElementById('b2-focus'); if (!s || s.disabled) return false; const o = [...s.options]; const v = o[Math.floor(r * o.length)].value; if (v === s.value) return false; L.via = 'direct'; L.hBefore = L.h(); s.value = v; s.dispatchEvent(new Event('change')); L.via = null; return true; }, r);
      if (ok) stats.focus++; return;
    }
    const chips = page.locator('#u3-bar .u3-chip:not(.on):not([disabled])'); const n = await chips.count(); if (!n) return;
    const c = chips.nth(Math.floor(r * n));
    try { if (how === 'mouse') { await setVia(page, null); await c.click({ timeout: 1000 }); } else { await setVia(page, null); await c.focus({ timeout: 1000 }); await page.keyboard.press('Enter'); } stats.focus++; } catch (_) {}
  };
  for (let guard = 0; guard < 5000; guard++) {
    if (await ended(page)) break;
    const x = rnd();
    const auto = await page.evaluate(() => document.getElementById('auto').checked);
    if (mode === 'uireal' || mode === 'direct') {
      const howA = mode === 'direct' ? 'direct' : (stats.autoToggles % 2 === 0 ? 'mouse' : 'keyboard'), howF = mode === 'direct' ? 'direct' : (stats.focus % 2 === 0 ? 'mouse' : 'keyboard');   // 실제 조작은 종류마다 마우스 · 키보드를 번갈아
      if (x < 0.035) await toggleAuto(howA);
      else if (x < 0.085) await changeFocus(howF, rnd());
      else if (mode === 'uireal' && x < 0.07 && await page.locator('#time-flow').isVisible()) { await setVia(page, null); await page.click('#time-flow'); stats.flow++; }
      else if (mode === 'uireal' && x < 0.075 && await page.locator('#auto-pause').isVisible()) { await setVia(page, null); await page.click('#auto-pause'); stats.pause++; await page.waitForTimeout(250); if (await page.evaluate(() => autoPaused)) await page.click('#auto-pause'); }
    } else if (mode === 'flowforce') {
      // 시간 흐름 강제: 자동 결정은 끈 채, 첫 반복에 실제 마우스로 '시간 흐르게'를 켠다. 사건 · 성찰은 사람이 누르고 '다음 해로'는 흐름 예약이 누르게 둔다.
      if (!(await page.evaluate(() => ptTimeFlow())) && await page.locator('#time-flow').isVisible()) { await setVia(page, null); await page.click('#time-flow'); stats.flow++; }
      const lb = await page.locator('#choices button').allTextContents().catch(() => []);
      if (lb.length === 1 && lb[0] === '다음 해로') { await page.waitForTimeout(120); continue; }
    } else if (mode === 'stayreloc') {
      // 머무르기 · 이주 강제: 자동 결정 켬, 시험 루프는 아무것도 누르지 않는다(모든 클릭 = 자동 예약). 이주 제안은 자동 진행 그대로 relocate 예약이 누른다.
      //   stay 는 '끈질기게 문을 두드린다'가 실패해야 나오므로, 페이지 안 관찰자가 그 버튼이 그려지면 곧바로 누르고(사람 클릭, a = 0) 같은 순간 속도를 '아주 빠르게'로 바꾼다(속도 입력 s · direct).
      //   이렇게 해야 그 화면의 사건 예약(시작 속도 0.5배 = 400ms)보다 후속 선택의 stay 예약(0.25배 = 200ms)이 먼저 울린다. 속도를 안 바꾸면 늦게 울리는 사건 예약이 후속 선택 버튼을 무작위로 눌러 stay 예약이 헛돈다(첫 시범 실행에서 확인).
      await page.waitForTimeout(200); continue;
    } else if (mode === 'boundary') {
      // 경계: 화면이 있으면 속도를 느리게(2) ↔ 아주 빠르게(0.25)로 실제 UI 로 뒤집고(마우스로 열고 키보드로 고름), 아래에서 곧바로 실제 마우스로 누른다.
      //   → 직전 화면의 예약(옛 속도)이 아직 울리지 않은 채 새 화면의 예약(새 속도)이 잡힌다. 가끔(25%) 누르지 않고 자동에 맡겨 예약이 실제로 울리게 한다.
      const nb = await page.locator('#choices button').count();
      if (nb && x < 0.75) {
        const cur = await page.inputValue('#auto-speed');
        if (await page.locator('#auto-speed').isVisible()) { try { await page.click('#auto-speed', { timeout: 1000 }); await page.waitForTimeout(40); const tgt = cur === '2' ? 3 : 0, ci = SPEEDS.indexOf(cur); const k = tgt > ci ? 'ArrowDown' : 'ArrowUp'; for (let q = 0; q < Math.abs(tgt - ci); q++) await page.keyboard.press(k); await page.keyboard.press('Enter'); stats.speed++; stats.speedUi++; } catch (_) { try { await page.keyboard.press('Escape'); } catch (__) {} } }
        if (await ended(page)) break;
        const bs2 = page.locator('#choices button'); const n2 = await bs2.count();
        if (n2) { try { await bs2.nth(Math.floor(rnd() * n2)).click({ timeout: 1000 }); stats.clicks++; } catch (_) {} }
        continue;
      }
      await page.waitForTimeout(Math.floor(rnd() * 1700)); continue;
    } else if (mode === 'speed') {
      // 생애 중 속도 변경: 자동 결정 켬. 속도를 자주 바꾸고(ui · direct 번갈아), 사람이 자주 먼저 눌러 늦게 울리는 예약(다른 속도로 예약된 같은 종류)을 겹치게 만든다.
      if (x < 0.3) await changeSpeed(stats.speed % 2 === 0 ? 'ui' : 'direct', rnd());
      if (rnd() < 0.45) { await page.waitForTimeout(Math.floor(rnd() * 1800)); continue; }
    } else if (mode === 'dhunt') {
      if (!auto && x < 0.5) await toggleAuto('mouse');
    } else if (mode === 'toggle') {
      if (!auto && x < 0.15) await toggleAuto('mouse');
      else if (auto && x < 0.6) { await toggleAuto('mouse'); await page.waitForTimeout(700); continue; }
    }
    const flowing = await page.evaluate(() => typeof ptTimeFlow === 'function' && ptTimeFlow());
    if (auto || flowing) await page.waitForTimeout(mode === 'uireal' || mode === 'direct' ? Math.floor(rnd() * 400) : 250);
    if (await ended(page)) break;
    const bs = page.locator('#choices button'); const n = await bs.count();
    if (!n) { await page.waitForTimeout(30); continue; }
    let j = Math.floor(rnd() * n);
    const labels = await bs.allTextContents().catch(() => []);
    const pref = labels.findIndex(l => /마음을 전한다|정면 승부/.test(l)); if (pref >= 0 && rnd() < 0.9) j = pref;
    if (mode === 'stayreloc') { const ps = labels.findIndex(l => /끈질기게 문을 두드린다/.test(l)); if (ps >= 0) j = ps; }
    if (mode === 'flowforce' && labels[j] === '다음 해로') continue;
    try {
      if (mode === 'uireal') { if (rnd() < 0.3) { await bs.nth(j).focus({ timeout: 1000 }); await page.keyboard.press(rnd() < 0.5 ? 'Enter' : 'Space'); stats.kb++; } else await bs.nth(j).click({ timeout: 1000 }); }
      else await page.evaluate(j => { const b = document.querySelectorAll('#choices button')[j]; if (b) { window.__lt.prog = true; b.click(); window.__lt.prog = false; } }, j);
      stats.clicks++;
    } catch (_) { /* 자동 진행이 먼저 눌러 버튼이 사라짐 */ }
  }
  await page.waitForFunction(() => S && S.cause && document.getElementById('screen-result').classList.contains('active'), null, { timeout: 30000 });
  await page.waitForTimeout(400);
  const out = await page.evaluate(() => ({ log: window.__lt.log, start: window.__lt.start, dig: window.__lt.digest(), cb: window.__lt.cb, sid: window.__lt.sid, persist: window.__lt.persist || 0, race: S.race && S.race.id, sT: window.__lt.sT || [] }));
  out.errors = errors; out.stats = stats; stats.persist = out.persist;
  await ctx.close();
  return out;
}

// ── 재연(계약 v3) ── opts: inject({ at, kind }) · override · strict(기본 true)
async function replay(browser, seed, start, log, opts = {}) {
  const strict = opts.strict !== false, rule = opts.rule || 'v4';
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
      if (e.t === 'a') { const u = document.getElementById('auto'); u.checked = e.v; u.dispatchEvent(new Event('change', { bubbles: true })); return null; }   // 2026-12-26: 공유 재연기(tests/lib/lt_replay_lib.js, UI-1 QA1 2026-12-24)와 같게 — 실제 전환처럼 change 를 보낸다(main PR 27 뒤 게임이 자동 켬 change 에서 새 예약을 걸어, 보내지 않으면 재연 쪽 예약 수가 모자람). change 처리기가 없던 이전 판에서는 전과 같음
      if (e.t === 'f') { const s = document.getElementById('b2-focus'); if (!s) return { why: 'no_focus' }; s.value = e.v; s.dispatchEvent(new Event('change')); return null; }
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
  await ctx.close();
  return { bad, dig, errors, sch };
}
const same = (a, b) => !!(a && b && a.end === b.end && a.full === b.full && a.rng === b.rng);
const rejected = (rec, r) => !!r.bad || !same(rec.dig, r.dig);
const why = r => r.bad ? `${r.bad.why}@${r.bad.at}` : 'digest';
const clone = L => L.map(e => Object.assign({}, e));

(async () => {
  const browser = await chromium.launch();
  console.log(`환경: LOAD=${LOAD} HUNT=${HUNT} 정책 시드=${TSEED} node=${process.version} chromium=${browser.version()} os=${process.platform} root=${root}`);
  const rnd = mulberry(TSEED);
  const viaTally = {}, tokTally = {}, tamperTally = {}, modeRes = {}, v3Res = {}, pairTally = {}, boundTally = {};
  const bump = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
  const got = { flow: 0, stay: 0, relocate: 0 };
  let lifeNo = 0;
  const ONLY = process.env.LT_ONLY || '';   // 디버그용: 한 드라이버만(시드 순서는 그대로 — 건너뛴 생애도 시드를 뽑는다). 본 실행은 비워 둔다
  const runLife = async (mode, st, label) => {
    const i = lifeNo++;
    const seed = st.fixedSeed || (Math.floor(rnd() * 0xFFFFFFFF) >>> 0) || 1;
    if (ONLY && ONLY !== mode) return null;
    const rec = await record(browser, seed, st, rnd, mode);
    const L = rec.log, autos = L.filter(e => (e.t === 'c' && e.a) || e.t === 'd');
    for (const e of L) if (e.via) bump(viaTally, `${mode}:${e.t}:${e.via}`);
    const eff = {}; for (const c of rec.cb) if (c) bump(eff, `${c.kind}:${c.effect}`);
    const dls = {}; for (const c of rec.cb) if (c) { (dls[c.kind] = dls[c.kind] || new Set()).add(c.dl); }
    const tk = k => autos.filter(e => e.t === 'c' && e.tk === k).length;
    console.log(`\n생애 ${i + 1} [${mode}${label ? ' · ' + label : ''}]: 시드 ${seed} · 입력 ${L.length}(c ${L.filter(e => e.t === 'c').length} · a ${L.filter(e => e.t === 'a').length} · p ${L.filter(e => e.t === 'p').length} · s ${L.filter(e => e.t === 's').length} · d ${L.filter(e => e.t === 'd').length}) · 예약 ${rec.sid} · 자동 클릭 ${L.filter(e => e.t === 'c' && e.a).length}(flow ${tk('flow')} · stay ${tk('stay')} · relocate ${tk('relocate')} · event ${tk('event')} · nextyear ${tk('nextyear')}) · ${rec.dig.age}세`);
    console.log(`  예약 콜백 결과(종류:결과): ${JSON.stringify(eff)}`);
    console.log(`  종류별 실제 지연(ms): ${JSON.stringify(Object.fromEntries(Object.entries(dls).map(([k, v]) => [k, [...v].sort((a, b) => a - b)])))}`);
    console.log(`  설정 입력 경로: ${JSON.stringify(L.filter(e => e.via).reduce((o, e) => (o[e.t + ':' + e.via] = (o[e.t + ':' + e.via] || 0) + 1, o), {}))} · 통계 ${JSON.stringify(rec.stats)}`);
    check(`L${i + 1} 기록 중 페이지 오류 0`, rec.errors.length === 0, rec.errors.slice(0, 3));
    check(`L${i + 1} 자동 클릭 · d 는 모두 예약 id(tid) · 종류를 가짐`, autos.every(e => Number.isInteger(e.tid) && typeof e.tk === 'string'), autos.filter(e => !Number.isInteger(e.tid)).slice(0, 2));
    check(`L${i + 1} 예약 하나당 자동 클릭 · d 는 많아야 1개(기록 쪽)`, new Set(autos.map(e => e.tid)).size === autos.length, autos.length);
    const r0 = await replay(browser, seed, rec.start, L);
    const ok0 = !rejected(rec, r0); (modeRes[mode] = modeRes[mode] || { ok: 0, n: 0 }).n++; if (ok0) modeRes[mode].ok++;
    check(`L${i + 1} 재연 일치(계약 v4: 예약 순번 · 토큰 id · 지연 반영 폐기 규칙 · 상태 지문 · 속도 입력)`, ok0, r0.bad || null);
    // v3 규칙(지연 무시 폐기)으로도 재연 — 속도 변경 생애에서 거짓 거부가 나는지 보고(판정 항목 아님, 아래 합계에서 따로 셈)
    const r3 = await replay(browser, seed, rec.start, L, { rule: 'v3' });
    const ok3 = !rejected(rec, r3); (v3Res[mode] = v3Res[mode] || { ok: 0, n: 0, rej: [] }).n++; if (ok3) v3Res[mode].ok++; else v3Res[mode].rej.push(why(r3));
    console.log(`  v3 규칙 재연: ${ok3 ? '일치' : '거부 ' + why(r3)}`);
    if (L.filter(e => e.t === 's').length === 0) check(`L${i + 1} 속도를 바꾸지 않은 생애는 v3 와 v4 판정이 같음`, ok3 === ok0, { v3: ok3, v4: ok0 });
    if (ok0) {
      const mism = [];
      for (const t of r0.sch) {
        const c = rec.cb[t.id]; if (!c) { mism.push({ id: t.id, why: 'no_cb' }); continue; }
        if (c.kind !== t.kind) mism.push({ id: t.id, why: 'kind', rec: c.kind, rep: t.kind });
        if (c.dl !== t.dl) mism.push({ id: t.id, why: 'delay', rec: c.dl, rep: t.dl });
        const shouldUse = c.effect === 'click' || c.effect === 'd';
        if (shouldUse !== t.used) mism.push({ id: t.id, why: 'use', eff: c.effect, used: t.used });
        bump(tokTally, `${t.kind}:${c.effect}:${t.used ? '사용' : t.disc ? '폐기' : '미사용(생애 끝 폐기)'}`);
      }
      check(`L${i + 1} 예약 표 일대일: 기록 ${rec.sid}개 = 재연 ${r0.sch.length}개, 종류 · 실제 지연 · 콜백 결과(click/d ↔ 사용)`, rec.sid === r0.sch.length && mism.length === 0, mism.slice(0, 3));
      check(`L${i + 1} 콜백이 난수만 쓰고 아무것도 안 한 경우(draw_only)는 d 로만 기록됨`, !rec.cb.some(c => c && c.effect === 'draw_only'), rec.cb.filter(c => c && c.effect === 'draw_only').length);
      for (const k of ['flow', 'stay', 'relocate']) got[k] += r0.sch.filter(t => t.kind === k && t.used && rec.cb[t.id] && rec.cb[t.id].effect === 'click').length;
    }
    const ac = L.map((e, k) => [e, k]).filter(([e]) => (e.t === 'c' && e.a) || e.t === 'd');
    const tam = async (name, lg) => { const r = await replay(browser, seed, rec.start, lg); const rj = rejected(rec, r); bump(tamperTally, name + (rj ? ':거부' : ':통과')); check(`L${i + 1} [변조] ${name} → 거부`, rj, why(r)); };
    // 공통 변조(r1c 와 같음)
    if (ac.length >= 2) {
      const [[e1, k1], [e2, k2]] = [ac[0], ac[1]];
      { const lg = clone(L); lg[k2].tid = e1.tid; lg[k2].tk = e1.tk; await tam('토큰 두 번 소비(뒤 자동 동작에 앞 토큰 id)', lg); }
      const c1 = rec.cb[e1.tid], c2 = rec.cb[e2.tid];
      if (c1 && c2 && c1.kind === c2.kind && c1.dl !== c2.dl) {
        // 같은 종류인데 지연이 다른 두 예약(속도를 바꾼 뒤에만 생김): 기록에 시각이 없으니 어느 쪽이 먼저 울렸는지 기록만으로는 정할 수 없다.
        //   두 순서 모두 실제로 일어날 수 있는 생애이고 클릭 · 난수는 같으므로, 맞바꾼 기록은 '거부되거나 결과가 같은 동등 생애'여야 한다(시각을 넣어도 클라이언트가 위조할 수 있어 검증력이 늘지 않음).
        const lg = clone(L); lg[k1].tid = e2.tid; lg[k1].tk = e2.tk; lg[k2].tid = e1.tid; lg[k2].tk = e1.tk;
        const r = await replay(browser, seed, rec.start, lg); const rj = rejected(rec, r);
        bump(tamperTally, '토큰 맞바꿈(같은 종류 · 지연 다름 — 순서 미정)' + (rj ? ':거부' : ':동등 생애 통과'));
        check(`L${i + 1} [동등] 토큰 맞바꿈(같은 종류 · 지연 ${c1.dl}/${c2.dl}ms, 순서를 기록만으로 정할 수 없음) → 거부되거나 결과 digest 같음`, rj || same(rec.dig, r.dig), why(r));
      } else { const lg = clone(L); lg[k1].tid = e2.tid; lg[k1].tk = e2.tk; lg[k2].tid = e1.tid; lg[k2].tk = e1.tk; await tam('토큰 바꿔 붙이기(두 자동 동작의 id 맞바꿈)', lg); }
    }
    // 추가 시험 2 · 3: 같은 종류 두 자동 클릭의 토큰 순서 변경(id 맞바꿈) — 쌍 전부(지연 같음 · 다름 각 상한 6, 앞에서부터)
    { const cs = ac.filter(([e]) => e.t === 'c'); let nSame = 0, nDiff = 0;
      for (let x = 0; x < cs.length; x++) for (let y = x + 1; y < cs.length; y++) {
        const [e1, k1] = cs[x], [e2, k2] = cs[y]; const a1 = rec.cb[e1.tid], a2 = rec.cb[e2.tid]; if (!a1 || !a2 || a1.kind !== a2.kind) continue;
        const sameDl = a1.dl === a2.dl; if (sameDl ? nSame >= 6 : nDiff >= 6) continue;
        if (sameDl && y !== x + 1 && cs.slice(x + 1, y).some(([e]) => rec.cb[e.tid] && rec.cb[e.tid].kind === a1.kind)) continue;   // 같은 지연은 같은 종류 이웃 쌍만(멀리 떨어진 쌍은 이웃 쌍과 같은 이유로 거부)
        const lg = clone(L); lg[k1].tid = e2.tid; lg[k2].tid = e1.tid;
        const r = await replay(browser, seed, rec.start, lg); const rj = rejected(rec, r);
        if (sameDl) { nSame++; bump(tamperTally, '같은 종류 · 같은 지연 토큰 순서 변경' + (rj ? ':거부' : ':통과')); check(`L${i + 1} [변조] 같은 종류(${a1.kind}) · 같은 지연(${a1.dl}ms) 토큰 순서 변경 #${e1.tid}↔#${e2.tid} → 거부`, rj, why(r)); }
        else { nDiff++; bump(tamperTally, '같은 종류 · 다른 지연 토큰 순서 변경' + (rj ? ':거부' : ':동등 생애 통과')); check(`L${i + 1} [동등] 같은 종류(${a1.kind}) · 다른 지연(${a1.dl}/${a2.dl}ms) 토큰 순서 변경 #${e1.tid}↔#${e2.tid} → 거부되거나 digest 같음`, rj || same(rec.dig, r.dig), why(r)); }
      }
      bump(pairTally, 'same', nSame); bump(pairTally, 'diff', nDiff); }
    // 추가 시험 4: 경계 겹침(시험 쪽 시각) — 같은 종류 a(속도 변경 전 예약) · b(변경 뒤 예약)가 a 가 울리기 전에 b 가 잡힌 쌍
    { const cbs = rec.cb.filter(Boolean); let ov = 0, inv = 0, ovDiff = 0;
      for (const a of cbs) for (const b of cbs) {
        if (b.id <= a.id || a.kind !== b.kind || a.kind === 'resume') continue;
        if (!rec.sT.some(t => t > a.ts && t < b.ts)) continue;         // 둘 사이에 속도 변경
        if (!(a.tf == null || b.ts < a.tf)) continue;                   // a 가 울리기 전에 b 가 잡힘(동시 대기)
        ov++; if (a.dl !== b.dl) ovDiff++; if (a.tf != null && b.tf != null && b.tf < a.tf) inv++;
      }
      bump(boundTally, mode + ':겹침', ov); bump(boundTally, mode + ':겹침(지연 다름)', ovDiff); bump(boundTally, mode + ':뒤에 잡힌 예약이 먼저 울림', inv);
      console.log(`  경계 겹침(시험 쪽 시각): 속도 변경을 사이에 둔 같은 종류 동시 대기 ${ov}쌍(지연 다름 ${ovDiff}) · 그중 뒤 예약이 먼저 울림 ${inv}쌍`); }
    // 강제 경로 토큰 변조: flow · stay · relocate 자동 클릭마다(종류별 첫 1개)
    for (const k of ['flow', 'stay', 'relocate']) {
      const hit = ac.find(([e]) => e.t === 'c' && e.tk === k); if (!hit) continue;
      const [e1, k1] = hit;
      { const lg = clone(L); lg[k1].tk = 'event'; await tam(`${k} 토큰 종류 바꿈(→event)`, lg); }
      { const lg = clone(L); lg[k1].tid = null; await tam(`${k} 토큰 id 지움`, lg); }
      { const lg = clone(L); lg[k1].tid = rec.sid + 3; await tam(`${k} 아직 예약되지 않은 토큰 id`, lg); }
      { const other = ac.find(([e]) => e !== e1 && e.t === 'c' && e.tid !== e1.tid); if (other) { const lg = clone(L); lg[other[1]].tid = e1.tid; lg[other[1]].tk = e1.tk; await tam(`${k} 토큰을 다른 자동 클릭에 한 번 더 씀(이중 소비)`, lg); } }
      { const earlier = rec.cb.find(c => c && c.id < e1.tid && c.kind === k && !ac.some(([e]) => e.tid === c.id)); if (earlier) { const lg = clone(L); lg[k1].tid = earlier.id; await tam(`${k} 폐기된 같은 종류 이른 토큰 재사용`, lg); } }
      { const manual = L.findIndex(e => e.t === 'c' && !e.a); if (manual >= 0) { const lg = clone(L); lg[manual].tid = e1.tid; lg[manual].tk = e1.tk; await tam(`${k} 토큰을 사람 클릭에 붙이기`, lg); } }
      { const lg = clone(L); const [x] = lg.splice(k1, 1); lg.splice(Math.max(0, k1 - 3), 0, x); await tam(`${k} 자동 클릭을 앞으로 옮김(다른 화면)`, lg); }
      { // 자동 클릭을 사람 클릭으로 바꿈: flow · stay 콜백은 난수를 쓰지 않으므로 같은 순간 사람이 같은 버튼을 누른 '동등한 생애'가 된다(결과 같음 → 받아들여도 위조 이득 없음).
        //   relocate 콜백은 난수 1회(ad = 1)를 쓰므로 사람 클릭으로 바꾸면 난수 순번이 어긋나 거부돼야 한다.
        const lg = clone(L); lg[k1].a = 0; lg[k1].tid = null; lg[k1].tk = null; lg[k1].ad = 0;
        const r = await replay(browser, seed, rec.start, lg); const rj = rejected(rec, r);
        if (e1.ad > 0) { bump(tamperTally, `${k} 자동→사람(난수 쓰는 콜백)` + (rj ? ':거부' : ':통과')); check(`L${i + 1} [변조] ${k} 자동 클릭을 사람 클릭으로 바꿈(콜백 난수 ${e1.ad}) → 거부`, rj, why(r)); }
        else { bump(tamperTally, `${k} 자동→사람(난수 없는 콜백)` + (rj ? ':거부' : ':동등 생애 통과')); check(`L${i + 1} [동등] ${k} 자동 클릭을 사람 클릭으로 바꿈(콜백 난수 0) → 거부되거나, 받아들여지면 결과 digest 가 기록과 같음`, rj || same(rec.dig, r.dig), why(r)); } }
    }
    // 속도 입력 변조: 속도는 결과에 들어가지 않는 표시 전용 입력이라 서버는 값을 검증할 수 없다(기록에 dl 을 넣어도 속도 입력에서 다시 계산되는 값일 뿐).
    //   그래서 기대값은 '거부되거나, 받아들여지면 결과 digest 가 기록과 같음(동등 생애)'이다. 예약 지연이 기록과 달라진 것은 시험 쪽 기록 대조(rec.cb)로만 보이며 따로 센다.
    const sIdx = L.map((e, k) => [e, k]).filter(([e]) => e.t === 's');
    const sTam = async (name, lg) => { const r = await replay(browser, seed, rec.start, lg); const rj = rejected(rec, r); const dlBad = (r.sch || []).some(t => rec.cb[t.id] && rec.cb[t.id].dl !== t.dl);
      bump(tamperTally, name + (rj ? ':거부' : !same(rec.dig, r.dig) ? ':결과 다름 통과' : dlBad ? ':동등 생애 통과(예약 지연만 다름)' : ':동등 생애 통과'));
      check(`L${i + 1} [동등] ${name} → 거부되거나, 받아들여지면 결과 digest 가 기록과 같음`, rj || same(rec.dig, r.dig), why(r)); };
    if (sIdx.length) {
      { const lg = clone(L); for (const [, k] of sIdx.slice().reverse()) lg.splice(k, 1); await sTam('속도 입력 모두 지움', lg); }
      { const lg = clone(L); const [e1, k1] = sIdx[0]; lg[k1].v = e1.v === '2' ? '0.25' : '2'; await sTam('첫 속도 값 바꿈', lg); }
      // 추가 시험 1: 순서 바꿈 · 중복 · 추가. 끼워 넣는 s 는 바로 뒤 입력의 r · h · sc 를 그대로 써서 난수 · 지문 검사를 통과하게 만든다(가장 강한 위조 시도).
      const vOf = k => L[k].v;
      { const pair = sIdx.findIndex(([e], q) => q + 1 < sIdx.length && e.v !== sIdx[q + 1][0].v);
        if (pair >= 0) { const lg = clone(L); const [, ka] = sIdx[pair], [, kb] = sIdx[pair + 1]; const va = lg[ka].v; lg[ka].v = lg[kb].v; lg[kb].v = va; await sTam('속도 입력 두 개 값 맞바꿈(위치 · r · h · sc 그대로)', lg); }
        // 국소 수정(ChatGPT 2026-12-21 00:08Z): 두 속도 입력 이벤트 객체 자체의 위치를 맞바꿈(각자 r · h · sc 를 들고 이동). 값이 다른 이웃 쌍 · 사이에 다른 입력이 있는 쌍 모두.
        if (pair >= 0) { const lg = clone(L); const [, ka] = sIdx[pair], [, kb] = sIdx[pair + 1]; const ea = lg[ka]; lg[ka] = lg[kb]; lg[kb] = ea; await sTam('속도 입력 두 이벤트 위치 교환(객체째)', lg); }
        if (sIdx.length >= 2) { const lg = clone(L); const [, ka] = sIdx[0], [, kb] = sIdx[sIdx.length - 1]; const ea = lg[ka]; lg[ka] = lg[kb]; lg[kb] = ea; await sTam('속도 입력 첫 · 마지막 이벤트 위치 교환(객체째)', lg); }
        { const lg = clone(L); const [, k1] = sIdx[0]; const [x] = lg.splice(k1, 1); const to = Math.min(lg.length - 1, k1 + 6); const nx = lg[to]; Object.assign(x, { r: nx.r, h: nx.h, sc: nx.sc }); lg.splice(to, 0, x); await sTam('첫 속도 입력을 뒤로 옮김(6칸)', lg); } }
      { const lg = clone(L); const [e1, k1] = sIdx[0]; lg.splice(k1 + 1, 0, Object.assign({}, e1)); await sTam('속도 입력 중복(같은 값 바로 뒤 한 번 더)', lg); }
      for (const frac of [0.25, 0.5, 0.75]) { const lg = clone(L); let to = Math.floor(lg.length * frac); while (to < lg.length && lg[to].t !== 'c') to++; if (to >= lg.length) continue; const nx = lg[to]; lg.splice(to, 0, { t: 's', v: frac === 0.5 ? '0.25' : '2', r: nx.r, h: nx.h, via: 'ui', sc: nx.sc }); await sTam(`속도 입력 추가(${Math.round(frac * 100)}% 지점, 값 ${frac === 0.5 ? '0.25' : '2'})`, lg); }
    }
    return { rec, ok0, ok3 };
  };
  // ① 시험 장치 표기 확인: stayreloc(페이지 안 '끈질기게' 클릭 · 속도 변경 = device) — '끈질기게'가 나온 생애 1개까지, 상한 4
  let devSeen = 0, devMissed = 0, notReached = 0;
  const DEV = (process.env.LT_DEV_FIXED || '').split(':');   // LT_DEV_FIXED=시드:출생지 — 정책 생애를 건너뛰고 고정 생애만 본다(고정 시드 확인 · NOT_REACHED 갈래 확인용). 보통 실행은 비워 둔다
  for (let q = 0; q < 4 && !devSeen && !DEV[0]; q++) { const r = await runLife('stayreloc', { reflect: false, heavySoft: false, heavySkip: false, w14: 'any', originAway: true, auto: true, hint: true, speed: '0.5', flow: false }, `장치 ${q + 1}`); if (r && r.rec.persist) devSeen++;
    else if (r) { devMissed++; console.log(`NOT_REACHED  장치 ${q + 1}: '끈질기게 문을 두드린다'가 나오지 않은 생애(종족 ${r.rec.race}${['human', 'pallum'].includes(r.rec.race) ? '' : ' — 이 사건은 휴먼 · 파룸에게만 나와 도달 불가'})`); } }
  // 2026-12-24 의도적 시험 변경(ChatGPT PT4 활성화 QA1 수정 1-B): 정책 시드의 생애가 모두 목표에 닿지 못하면, 목표 조건(휴먼 · 파룸, 12~22세, 소속 없음)을 채우는 것을 확인해 둔 고정 생애로 본다.
  //   고른 까닭은 목표 선택지를 만나기 때문이다(탐색 기록 logs/pt4/qa1/r1e_scan.txt). 경계 조건(시작 속도 0.5 · 자동 결정 켬 · 오라리오 밖 출생 · 관찰자가 누르며 같은 순간 속도 0.25)은 정책 생애와 같다.
  if (!devSeen) { const r = await runLife('stayreloc', { reflect: false, heavySoft: false, heavySkip: false, w14: 'any', origin: DEV[1] || 'far_east', fixedSeed: Number(DEV[0]) || 4, auto: true, hint: true, speed: '0.5', flow: false }, `장치 고정 시드 ${Number(DEV[0]) || 4}`); if (r && r.rec.persist) devSeen++; else if (r) devMissed++; }
  // ② 생애 중 속도 변경 2생애(r1d 와 같은 드라이버)
  for (const sp of ['2', '0.25']) await runLife('speed', { reflect: false, heavySoft: false, heavySkip: false, w14: 'any', auto: true, hint: true, speed: sp, flow: false }, '시작 ' + sp);
  // ③ 경계 3생애(속도 변경 직전 · 직후 예약 겹침)
  for (const sp of ['2', '0.25', '2']) await runLife('boundary', { reflect: false, heavySoft: false, heavySkip: false, w14: 'any', auto: true, hint: true, speed: sp, flow: false }, '시작 ' + sp);
  console.log(`\n토큰 처리 합계(종류:기록 콜백 결과:재연 상태): ${JSON.stringify(tokTally)}`);
  console.log(`변조 합계: ${JSON.stringify(tamperTally)}`);
  console.log(`설정 입력 경로 합계(드라이버:입력:경로): ${JSON.stringify(viaTally)}`);
  console.log(`드라이버별 재연 일치(v4): ${JSON.stringify(modeRes)}`);
  console.log(`드라이버별 v3 규칙 재연(참고): ${JSON.stringify(v3Res)}`);
  console.log(`강제 경로 사용 토큰(재연 사용 · 기록 click): ${JSON.stringify(got)}`);
  console.log(`토큰 순서 변경 쌍 수: ${JSON.stringify(pairTally)} · 경계 겹침 합계: ${JSON.stringify(boundTally)}`);
  const tk = k => Object.keys(tamperTally).filter(x => x.startsWith(k));
  if (!devSeen && !ONLY) { notReached++; console.log(`NOT_REACHED  시험 장치 표기: 목표 선택지를 만난 생애 0(${devMissed}생애) — 통과도 실패도 아님, 고정 시드를 다시 찾아야 함`); }
  else check('시험 장치 표기: stayreloc 의 속도 변경은 device 로, 실제 UI(ui) · 직접(direct)과 따로 기록됨', (viaTally['stayreloc:s:device'] || 0) > 0 && !viaTally['stayreloc:s:direct'] && !viaTally['stayreloc:s:ui'], viaTally);
  check('추가 시험 1: 속도 입력 값 맞바꿈 · 위치 교환(객체째) · 뒤로 옮김 · 중복 · 추가 변조를 모두 실제로 수행', ['속도 입력 두 개 값 맞바꿈', '속도 입력 두 이벤트 위치 교환', '속도 입력 첫 · 마지막 이벤트 위치 교환', '첫 속도 입력을 뒤로 옮김', '속도 입력 중복', '속도 입력 추가'].every(k => tk(k).length > 0), tamperTally);
  check('추가 시험 1: 속도 입력 변조가 결과가 다른 채 받아들여진 경우 0', !Object.keys(tamperTally).some(k => k.endsWith(':결과 다름 통과')), Object.fromEntries(Object.entries(tamperTally).filter(([k]) => k.startsWith('속도') || k.startsWith('첫 속도'))));
  check('추가 시험 2: 같은 종류 · 같은 지연 토큰 순서 변경 쌍을 1개 이상 시험하고 모두 거부', (pairTally.same || 0) > 0 && !tamperTally['같은 종류 · 같은 지연 토큰 순서 변경:통과'], pairTally);
  check('추가 시험 3: 같은 종류 · 다른 지연 토큰 순서 변경 쌍을 1개 이상 시험(개별 항목에서 거부 또는 digest 같음)', (pairTally.diff || 0) > 0, pairTally);
  check('추가 시험 4: 경계 생애에서 속도 변경을 사이에 둔 같은 종류 동시 대기(지연 다름)가 생기고, 뒤 예약이 먼저 울린 쌍이 있음', (boundTally['boundary:겹침(지연 다름)'] || 0) > 0 && (boundTally['boundary:뒤에 잡힌 예약이 먼저 울림'] || 0) > 0, boundTally);
  check('경계 · 속도 생애 모두 v4 재연 일치', ['boundary', 'speed'].every(m => modeRes[m] && modeRes[m].ok === modeRes[m].n), modeRes);
  await browser.close();
  console.log(`\n결과: ${total - fail}/${total} 통과 · NOT_REACHED ${notReached} (LOAD=${LOAD})`);
  process.exit(fail ? 1 : notReached ? 3 : 0);   // 3 = 목표에 닿지 못함(NOT_REACHED, 통과 아님)
})().catch(e => { console.error(e); process.exit(2); });
