// LT-R1 재연 증명(설계 docs/f1d4a/D-LT_REAL_PLAY_LIFE_TABLE_r1.md §5.3 · §10, ChatGPT 1차 차단 1 A ~ E).
// 게임 파일은 바꾸지 않는다. 기록기 · 재연기는 모두 이 시험 안(페이지에 evaluate 로 설치)에 있다 = "시험 쪽 기록기".
// 표기: [실제 화면 조작] 사람처럼 버튼 · 확인란을 누름(무작위 정책, 페이지 난수와 분리된 시험 전용 생성기) · [재연] 기록만으로 새 페이지에서 다시 돌림.
// 무엇을 확인하나
//   A 선택 기록 완전성: #choices 안 버튼 클릭(사건 선택 · 후속 선택 · 다음 해로 · 성찰 카드 · 팔나 수여 카드 · 자동 결정 · 시간 흐름이 누른 것 모두)을
//     문서 캡처 단계에서 (순번 · 버튼 수 · 글자 · 그때까지의 게임 난수 호출 수)로 기록한다. 같은 버튼을 두 번 누르는 이중 클릭(두 번째는 떨어진 버튼 → 기록되지 않음)도 섞는다.
//     재연은 자동 진행 예약(scheduleAuto)을 막고, 기록 순서대로 "난수 차이만큼 소비 → 같은 순번 버튼 클릭"만 한다. 자동 결정이 무작위로 고를 때 쓴 난수는 차이로 메워진다.
//     끝 상태 지문 · 전체 상태 지문 · 난수 호출 수가 모두 같아야 통과. 기록에서 클릭 1개를 지우면 반드시 어긋나야 통과(누락 검출).
//   B 결과 영향 설정: 시작 설정(성찰 지점 보기 · 무거운 장면 요약 · 무거운 장면 빼기 · 연인 성별 · 태어날 곳 · 자동 결정 · 육성 힌트 · 속도)을 바꿔 가며 기록 · 재연.
//     또 설정 하나만 뒤집어 재연해 결과가 바뀌는지(= 보내야 하는 설정인지) 분류해 표로 찍는다.
//   C 이름: 같은 기록을 이름만 바꿔(빈 이름 · 다른 이름) 재연해 지문이 같아야 통과.
//   D endDigest 계약: 지문 입력 필드를 출력하고, 재연 비교는 생애가 끝나 결과 화면이 뜬 뒤 1회. 순서 바꿈(인접 클릭 둘 맞바꿈)도 어긋나야 통과.
// 사용: node tests/lt_r1_replay_browser_test.js — BROWSER_LOAD=file(기본) | inline, LT_LIVES=생애 수(기본 12), LT_SEED=시험 정책 시드(기본 20261220). 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const LIVES = Math.max(1, Number(process.env.LT_LIVES) || 12);
const TSEED = (Number(process.env.LT_SEED) || 20261220) >>> 0;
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

// 페이지에 설치: 게임 난수 호출 수 세기(환생하기의 b1bPrepareSeed 직후 Math.random 을 감쌈) · 입력 기록 · 지문.
const INSTALL = `(() => {
  if (window.__lt) return;
  const L = window.__lt = { rng: 0, log: [], start: null, recording: false };
  const prep0 = b1bPrepareSeed;
  b1bPrepareSeed = function () { const r = prep0.apply(this, arguments); const base = Math.random; L.rng = 0; Math.random = function () { L.rng++; return base(); }; return r; };
  const sa0 = scheduleAuto;   // 자동 진행 · 시간 흐름 예약 콜백 안에서 일어난 클릭에 a:1 표시(기록 전용, 예약 시각 · 난수 그대로)
  scheduleAuto = function (fn, ms) { return sa0.call(this, function () {
    const r0 = L.rng, n0 = L.log.length; L.inAuto = true;
    try { return fn.apply(this, arguments); }
    finally { L.inAuto = false; if (L.recording && L.rng > r0 && L.log.length === n0) L.log.push({ t: 'd', k: L.rng - r0, r: r0 }); }   // 자동 콜백이 난수만 쓰고 아무것도 누르지 못함(버튼이 이미 사라짐)
  }, ms); };
  const val = id => { const e = document.getElementById(id); return !e ? null : e.type === 'checkbox' ? !!e.checked : e.value; };
  L.settings = () => ({ reflect: val('reflect-show'), heavySoft: val('heavy-soft'), heavySkip: val('heavy-skip'), w14: val('w14-partner'), origin: val('birth-origin'), auto: val('auto'), hint: val('hint-show'), speed: val('auto-speed') });
  document.addEventListener('click', ev => {
    if (!L.recording) return;
    const t = ev.target, b = t && t.closest ? t.closest('button') : null;
    if (b && b.id === 'btn-start') { L.start = L.settings(); return; }
    if (!b || !b.closest('#choices')) return;
    const bs = [...document.querySelectorAll('#choices button')];
    L.log.push({ t: 'c', i: bs.indexOf(b), n: bs.length, l: b.textContent, r: L.rng, a: L.inAuto ? 1 : 0 });
  }, true);
  document.addEventListener('change', ev => {
    if (!L.recording) return;
    const id = ev.target && ev.target.id;
    if (id === 'auto') L.log.push({ t: 'a', v: !!ev.target.checked, r: L.rng });
    else if (id === 'b2-focus') L.log.push({ t: 'f', v: ev.target.value, r: L.rng });
  }, true);
  const fnv = (h, s) => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  const stable = v => JSON.stringify(v, function (k, x) {
    if (typeof x === 'function') return undefined;
    if (x instanceof Map) return { __map: [...x.entries()] };
    if (x instanceof Set) return { __set: [...x.values()] };
    if (x && typeof x === 'object' && !Array.isArray(x)) { const o = {}; for (const kk of Object.keys(x).sort()) o[kk] = x[kk]; return o; }
    return x;
  });
  // endDigest 계약(초안, 설계 r2 §5.3a): 아래 END_FIELDS 순서 고정. 성찰 카드 글(text)은 넣지 않는다(보내지 않는 자유 입력).
  L.END_FIELDS = ['age', 'chronologicalAge', 'physicalAge(3자리)', 'phase', 'race', 'gender', 'level', 'maxLevel', 'job', 'familia.id', 'hp×1000', 'valis', 'bond', 'power', 'feat', 'cause', 'deepestFloor', 'eventCounts', 'w15 사망 기록', 'logHistory 길이', '게임 난수 호출 수'];
  L.digest = () => {
    const s = S, w = typeof w15LastRecord === 'function' ? w15LastRecord() : null;
    const end = [s.age, s.chronologicalAge, Number.isFinite(s.physicalAge) ? +s.physicalAge.toFixed(3) : null, s.phase, s.race, s.gender == null ? null : s.gender, s.level, s.maxLevel, s.job, s.familia ? s.familia.id : null,
      Math.round((s.hp || 0) * 1000), s.valis, s.bond, s.power, s.feat, s.cause, s.deepestFloor == null ? null : s.deepestFloor, s.eventCounts, w, Array.isArray(s.logHistory) ? s.logHistory.length : null, L.rng];
    const full = JSON.parse(stable(s)); if (Array.isArray(full.reflections)) full.reflections = full.reflections.map(r => ({ ...r, text: null }));
    return { end: fnv(2166136261, stable(end)).toString(16), full: fnv(2166136261, stable(full)).toString(16), rng: L.rng, age: s.age, cause: s.cause, w15: w, race: typeof s.race === 'object' && s.race ? (s.race.id || s.race.name || JSON.stringify(s.race)) : s.race };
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
async function applySettings(page, st, name) {
  await page.evaluate(([st, name]) => {
    const setBox = (id, v) => { const e = document.getElementById(id); if (e && v != null && !!e.checked !== !!v) { e.checked = !!v; e.dispatchEvent(new Event('change', { bubbles: true })); } };
    const setSel = (id, v) => { const e = document.getElementById(id); if (e && v != null && e.value !== v) { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); } };
    setBox('reflect-show', st.reflect); setBox('heavy-soft', st.heavySoft); setBox('heavy-skip', st.heavySkip); setSel('w14-partner', st.w14); setSel('birth-origin', st.origin);
    setBox('hint-show', st.hint); setSel('auto-speed', st.speed); const a = document.getElementById('auto'); if (a) a.checked = !!st.auto;
    const n = document.getElementById('player-name'); if (n) n.value = name;
  }, [st, name]);
}
const waitPlay = page => page.waitForFunction(() => typeof S !== 'undefined' && S && (S.cause || document.querySelectorAll('#choices button').length > 0), null, { timeout: 30000 });

// ── 기록(실제 화면 조작) ──
async function record(browser, seed, st, name, rnd, opts) {
  const { ctx, page, errors } = await newPage(browser);
  await applySettings(page, st, name);
  const origins = await page.evaluate(() => [...document.querySelectorAll('#birth-origin option')].map(o => o.value));
  if (st.originPick) await page.evaluate(v => { const e = document.getElementById('birth-origin'); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, origins[Math.floor(rnd() * origins.length)]);
  await page.evaluate(() => { window.__lt.recording = true; });
  await page.fill('#life-seed', String(seed));
  await page.click('#btn-start');
  await waitPlay(page);
  let steps = 0, doubles = 0, autoOn = 0, focusChanges = 0, flowOn = 0;
  for (let guard = 0; guard < 4000; guard++) {
    const done = await page.evaluate(() => !!(S && S.cause) && document.getElementById('screen-result').classList.contains('active'));
    if (done) break;
    const x = rnd();
    if (opts.autoToggle && x < 0.03) { await page.click('#auto'); autoOn++; }
    else if (opts.focus && x < 0.05 && await page.locator('#b2-focus').count()) {
      const v = await page.evaluate(r => { const s = document.getElementById('b2-focus'); if (!s || s.disabled) return null; const o = [...s.options]; const v = o[Math.floor(r * o.length)].value; if (v !== s.value) { s.value = v; s.dispatchEvent(new Event('change')); } return v; }, rnd());
      if (v != null) focusChanges++;
    } else if (opts.flow && x < 0.06) { if (await page.locator('#time-flow').isVisible()) { await page.click('#time-flow'); flowOn++; } }
    const auto = await page.evaluate(() => document.getElementById('auto').checked);
    const flowing = await page.evaluate(() => typeof ptTimeFlow === 'function' && ptTimeFlow());
    if (auto || flowing) { await page.waitForTimeout(Math.floor(rnd() * 400)); }
    const r1 = rnd(), dbl = opts.doubles && rnd() < (opts.dblRate || 0.05) ? opts.doubles : false, txt = rnd() < 0.5 ? '시험 글 ' + Math.floor(rnd() * 1000) : '';
    const res = await page.evaluate(([r1, dbl, txt]) => {
      const inp = document.querySelector('#choices input, #choices textarea'); if (inp && txt) inp.value = txt;   // 성찰 카드 글(보내지 않는 자유 입력)
      const bs = [...document.querySelectorAll('#choices button')]; if (!bs.length) return 'none';
      const j = Math.floor(r1 * bs.length), b = bs[j]; b.click();
      if (dbl === 'real') { const b2 = document.querySelectorAll('#choices button')[j]; if (b2) b2.click(); }   // 사람의 빠른 두 번 누름: 두 번째는 그 자리에 새로 그려진 버튼(기록됨)
      else if (dbl === 'detached') b.click();   // 스크립트로 떨어진 버튼을 다시 누름(사람 경로 아님, 기록되지 않음)
      return dbl ? 'double' : 'click';
    }, [r1, dbl, txt]);
    if (res === 'none') await page.waitForTimeout(30); else { steps++; if (res === 'double') doubles++; }
  }
  await page.waitForFunction(() => S && S.cause && document.getElementById('screen-result').classList.contains('active'), null, { timeout: 30000 });
  await page.waitForTimeout(50);
  const out = await page.evaluate(() => ({ log: window.__lt.log, start: window.__lt.start, dig: window.__lt.digest(), fields: window.__lt.END_FIELDS }));
  out.errors = errors; out.stats = { steps, doubles, autoOn, focusChanges, flowOn };
  await ctx.close();
  return out;
}

// ── 재연(기록만으로) ──
async function replay(browser, seed, start, log, name, override) {
  const { ctx, page, errors } = await newPage(browser);
  const st = Object.assign({}, start, override || {});
  await applySettings(page, st, name);
  await page.evaluate(() => { scheduleAuto = function () { return null; }; });   // 자동 진행 · 시간 흐름 예약을 막는다(입력은 기록에서만)
  await page.fill('#life-seed', String(seed));
  await page.click('#btn-start');
  await waitPlay(page);
  let bad = null;
  for (let k = 0; k < log.length && !bad; k++) {
    const e = log[k];
    bad = await page.evaluate(async e => {
      const L = window.__lt;
      for (let w = 0; w < 200; w++) { if (e.t !== 'c' || document.querySelectorAll('#choices button').length === e.n) break; await new Promise(r => setTimeout(r, 10)); }
      if (L.rng > e.r) return { k: e, why: 'rng_ahead', rng: L.rng };
      // 난수 틈 규칙: 메운 양은 0, 또는 자동 진행 콜백이 누른 클릭(a:1)에서만 1. 1 이면 그 난수로 뽑히는 순번이 기록 순번과 같아야 한다(자동 결정의 무작위 고르기를 그대로 다시 함).
      const fill = e.r - L.rng; let pick = null;
      if (fill === 1 && e.t === 'c' && e.a) { const x = Math.random(); pick = Math.floor(x * e.n); }
      else while (L.rng < e.r) Math.random();
      (L.gaps || (L.gaps = [])).push({ fill, a: e.a ? 1 : 0, t: e.t, pickOk: pick == null ? null : pick === e.i, l: e.l, n: e.n, age: S.age });
      if (e.t === 'd') { for (let q = 0; q < e.k; q++) Math.random(); return null; }   // 헛도는 자동 콜백의 난수 소비(규칙: k = 1 만 허용, 아래 시험)
      if (e.t === 'a') { const u = document.getElementById('auto'); u.checked = e.v; u.dispatchEvent(new Event('change', { bubbles: true })); return null; }   // 2026-12-26: 공유 재연기(tests/lib/lt_replay_lib.js, UI-1 QA1 2026-12-24)와 같게 — 실제 전환처럼 change 를 보낸다(main PR 27 뒤 게임이 자동 켬 change 에서 새 예약을 걸어, 보내지 않으면 재연 쪽 예약 수가 모자람). change 처리기가 없던 이전 판에서는 전과 같음
      if (e.t === 'f') { const s = document.getElementById('b2-focus'); if (!s) return { why: 'no_focus' }; s.value = e.v; s.dispatchEvent(new Event('change')); return null; }
      const bs = [...document.querySelectorAll('#choices button')];
      if (bs.length !== e.n) return { why: 'count', want: e.n, got: bs.length, l: e.l };
      if (!bs[e.i] || bs[e.i].textContent !== e.l) return { why: 'label', want: e.l, got: bs[e.i] && bs[e.i].textContent };
      bs[e.i].click(); return null;
    }, e);
    if (bad) bad.at = k;
  }
  let dig = null;
  if (!bad) {
    const ok = await page.waitForFunction(() => S && S.cause && document.getElementById('screen-result').classList.contains('active'), null, { timeout: 5000 }).then(() => true, () => false);
    if (!ok) bad = { why: 'not_ended' };
    dig = await page.evaluate(() => window.__lt.digest());
  }
  const gaps = await page.evaluate(() => (window.__lt.gaps || []).filter(g => g.fill !== 0));
  await ctx.close();
  return { bad, dig, errors, gaps };
}
const same = (a, b) => !!(a && b && a.end === b.end && a.full === b.full && a.rng === b.rng);

(async () => {
  const browser = await chromium.launch();
  console.log(`환경: LOAD=${LOAD} LIVES=${LIVES} 정책 시드=${TSEED} node=${process.version} chromium=${browser.version()} root=${root}`);
  const rnd = mulberry(TSEED);
  const settingsCases = [];
  for (let i = 0; i < LIVES; i++) {
    settingsCases.push({
      reflect: i % 2 === 0, heavySoft: i % 3 === 1, heavySkip: i % 4 === 2, w14: ['any', 'male', 'female'][i % 3], originPick: i % 3 === 0, auto: i % 5 === 4, hint: i % 2 === 1, speed: '0.25',
    });
  }
  const flipKeys = [['reflect', v => !v], ['heavySoft', v => !v], ['heavySkip', v => !v], ['w14', v => v === 'male' ? 'female' : 'male'], ['origin', () => '__first'], ['auto', v => !v], ['hint', v => !v], ['speed', v => v === '1' ? '2' : '1']];
  const flipTally = {}; for (const [k] of flipKeys) flipTally[k] = { differ: 0, same: 0 };
  let totalClicks = 0, totalAutoGap = 0, totalDoubles = 0;
  for (let i = 0; i < LIVES; i++) {
    const seed = (Math.floor(rnd() * 0xFFFFFFFF) >>> 0) || 1, st = settingsCases[i];
    const rec = await record(browser, seed, st, i % 2 ? '기록자' : '', rnd, { autoToggle: true, focus: true, flow: i % 3 === 0, doubles: 'real' });
    const clicks = rec.log.filter(e => e.t === 'c'), idle = rec.log.filter(e => e.t === 'd').length;
    // 난수 틈 규칙(위조 방지 후보): 기록 사이 난수 증가 중 게임 논리 밖(자동 결정이 무작위로 고름)은 클릭 1번에 1회뿐이고, 자동 결정이 켜진 동안만 생긴다.
    //   재연기가 실제로 메운 양(재연 쪽 consumed)으로 판정한다: 메운 양 ∈ {0, 1}, 1 이면 그때 자동 결정이 켜져 있어야 한다.
    const gapBad = (rep) => (rep.gaps || []).filter(g => !(g.fill === 0 || (g.fill === 1 && g.a && g.pickOk)));
    totalClicks += clicks.length; totalAutoGap += rec.stats.autoOn; totalDoubles += rec.stats.doubles;
    console.log(`생애 ${i + 1}: 시드 ${seed} · 설정 ${JSON.stringify(rec.start)} · 입력 ${rec.log.length}(클릭 ${clicks.length} · 자동 전환 ${rec.stats.autoOn} · 초점 ${rec.stats.focusChanges} · 시간 흐름 ${rec.stats.flowOn} · 이중 클릭 ${rec.stats.doubles} · 헛도는 자동 콜백 ${idle}) · ${rec.dig.age}세 ${rec.dig.race} · ${rec.dig.cause} · 난수 ${rec.dig.rng}`);
    check(`L${i + 1} 기록 중 페이지 오류 0`, rec.errors.length === 0, rec.errors.slice(0, 3));
    // A · B: 같은 설정 · 같은 이름으로 재연
    const r0 = await replay(browser, seed, rec.start, rec.log, i % 2 ? '기록자' : '');
    check(`L${i + 1} A 재연 일치(끝 · 전체 · 난수)`, !r0.bad && same(rec.dig, r0.dig), r0.bad || { rec: rec.dig.end + '/' + rec.dig.full, rep: r0.dig && r0.dig.end + '/' + r0.dig.full });
    { const ds = rec.log.filter(e => e.t === 'd'); check(`L${i + 1} A 헛도는 자동 콜백 기록은 k = 1 뿐`, ds.every(e => e.k === 1), { n: ds.length, ks: ds.map(e => e.k).slice(0, 5) }); }
    { const gb = gapBad(r0); check(`L${i + 1} A 난수 틈 규칙(0, 또는 자동 클릭에서 1 + 뽑힌 순번 일치)`, gb.length === 0, { fills: r0.gaps.length, bad: gb.slice(0, 3) }); }
    // C: 이름만 바꿔 재연
    const rn = await replay(browser, seed, rec.start, rec.log, i % 2 ? '' : '다른이름');
    check(`L${i + 1} C 이름만 바꾼 재연 일치`, !rn.bad && same(rec.dig, rn.dig), rn.bad || null);
    // A 누락 검출: 가운데 클릭 1개 삭제
    if (clicks.length >= 4) {
      const cut = rec.log.indexOf(clicks[Math.floor(clicks.length / 2)]);
      const rm = await replay(browser, seed, rec.start, rec.log.filter((_, k) => k !== cut), '');
      check(`L${i + 1} A' 클릭 1개 누락 → 어긋남 검출`, !!rm.bad || !same(rec.dig, rm.dig), rm.bad ? rm.bad.why : 'digest');
      // D 순서: 인접한 클릭 두 개(서로 다른 순번) 맞바꿈
      let sw = -1; for (let k = cut; k < rec.log.length - 1; k++) if (rec.log[k].t === 'c' && rec.log[k + 1].t === 'c' && rec.log[k].i !== rec.log[k + 1].i) { sw = k; break; }
      if (sw >= 0) {
        const lg = rec.log.slice(); [lg[sw], lg[sw + 1]] = [lg[sw + 1], lg[sw]];
        const rs = await replay(browser, seed, rec.start, lg, '');
        check(`L${i + 1} D 순서 바꿈 → 어긋남 검출`, !!rs.bad || !same(rec.dig, rs.dig), rs.bad ? rs.bad.why : 'digest');
      }
    }
    // B 분류: 시작 설정 하나만 뒤집어 재연(통과/실패가 아니라 분류 기록). 기본 재연이 맞은 생애만 센다
    if (!r0.bad && same(rec.dig, r0.dig)) for (const [k, f] of flipKeys) {
      let v = f(rec.start[k]);
      if (k === 'origin') { const o = rec.start.origin; v = o ? '' : null; if (v === null) continue; }
      if (k === 'w14' && rec.start.w14 == null) continue;
      const rf = await replay(browser, seed, rec.start, rec.log, '', { [k]: v });
      const differ = !!rf.bad || !same(rec.dig, rf.dig); flipTally[k][differ ? 'differ' : 'same']++;
    }
  }
  // A'' 기록 밖 입력: 스크립트로 떨어진 버튼을 다시 누르는 생애(사람 경로 아님). '다음 해로' 는 처리기가 버튼에 직접 걸려 있어 떨어진 뒤에도 한 해가 더 지난다.
  //    이런 입력은 기록에 없으므로 재연이 반드시 어긋나야 한다(= 검증이 거짓 기록을 받아들이지 않음). 이중 클릭 비율을 높여 '다음 해로' 를 반드시 포함시킨다.
  {
    const seed = 777000777, st = Object.assign({}, settingsCases[0], { auto: false, originPick: false });
    const rec = await record(browser, seed, st, '', mulberry(TSEED ^ 0x5a5a), { autoToggle: false, focus: false, flow: false, doubles: 'detached', dblRate: 0.5 });
    const r = await replay(browser, seed, rec.start, rec.log, '');
    console.log(`A'' 떨어진 버튼 생애: 입력 ${rec.log.length} · 떨어진 두 번째 클릭 ${rec.stats.doubles} · ${rec.dig.age}세`);
    check(`A'' 기록 밖 입력(떨어진 버튼 재클릭) → 재연 어긋남 검출`, rec.stats.doubles > 0 && (!!r.bad || !same(rec.dig, r.dig)), r.bad ? r.bad.why : 'digest');
  }
  console.log(`설정 뒤집기 분류(생애 수 기준: 결과 달라짐 / 같음): ${JSON.stringify(flipTally)}`);
  console.log(`합계: 클릭 ${totalClicks} · 자동 결정 전환 ${totalAutoGap} · 이중 클릭 ${totalDoubles}`);
  await browser.close();
  console.log(`\n결과: ${total - fail}/${total} 통과 (LOAD=${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
