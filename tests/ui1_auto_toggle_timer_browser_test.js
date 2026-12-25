// UI-1 자동 결정 켜고 끄기 × 시간 단추 × 실제 타이머(ChatGPT 1차 2026-12-24 수정 1건). 실제 Chromium 에서 index.html 을 열고 브라우저 타이머를 그대로 돌린다(가짜 시계 없음).
// 관측만 더한다: setTimeout · clearTimeout 을 감싸 예약 / 취소 / 콜백 실행을, scheduleAuto 본문을 감싸 '본문이 실제로 돌았는가'를, nextYear · Math.random 을 감싸 횟수를 센다. S 를 쓰지 않는다.
//   취소 표시(clearTimeout)와 콜백 미실행(fired=false) · 본문 미실행(ran=0)은 따로 확인한다.
// 단추는 실제 마우스 클릭(page.click). '즉시'가 필요한 시나리오만 같은 순간에 이어 누르려고 페이지 안에서 click() 한다(로그에 via=direct).
// 사용: node tests/ui1_auto_toggle_timer_browser_test.js — BROWSER_LOAD=file(기본) | inline, UI1_ROUNDS=10(기본), UI1_GAME_ROOT=다른 판 폴더(고치기 전 판에서 실패하는지 볼 때). 실패 1건 이상이면 종료 코드 1.
'use strict';
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(process.env.UI1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file', ROUNDS = Number(process.env.UI1_ROUNDS) || 10;
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const inlineHtml = () => read('index.html').replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, f) => '<style>' + read(f) + '</style>').replace(/<script src="([^"]+)"><\/script>/g, (m, f) => '<script>' + read(f) + '\n</script>');
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && note !== undefined ? '  | ' + JSON.stringify(note).slice(0, 700) : ''}`); };

function probe() {   // 페이지 안: 게임 파일을 읽은 뒤 · 환생하기 전에 한 번
  const T = window.__T = { timers: [], years: 0, rng: 0, maxPending: 0, track: false };   // track: 준비 단계(사람이 자동을 켠 채 빠르게 눌러 지나감)는 '동시에 기다리는 예약' 셈에서 뺀다
  const byId = new Map(), st0 = window.setTimeout, ct0 = window.clearTimeout, sa0 = scheduleAuto, ny0 = nextYear, ps0 = b1bPrepareSeed;
  let cur = null;
  T.pending = () => T.timers.filter(t => !t.fired && !t.cancelled).length;
  window.setTimeout = function (fn, ms) {
    if (!cur) return st0.apply(window, arguments);
    const t = cur, id = st0.call(window, function () { t.fired = true; t.queued = autoPaused; return fn.apply(this, arguments); }, ms);
    t.ms = ms; byId.set(id, t); return id;
  };
  window.clearTimeout = function (id) { const t = byId.get(id); if (t && !t.fired) t.cancelled = true; return ct0.call(window, id); };
  scheduleAuto = function (fn, ms) {
    const s = String(fn), t = { n: T.timers.length, kind: s.includes('gen === lifeGen') ? 'resume' : s.includes('ptTimeFlow') ? 'flow' : s.includes("querySelectorAll('button')") ? 'event' : 'nextyear', fired: false, cancelled: false, queued: false, ran: 0 };
    T.timers.push(t); const prev = cur; cur = t;
    try { return sa0.call(this, function () { t.ran++; return fn.apply(this, arguments); }, ms); } finally { cur = prev; if (T.track) T.maxPending = Math.max(T.maxPending, T.pending()); }
  };
  nextYear = function () { T.years++; return ny0.apply(this, arguments); };
  b1bPrepareSeed = function () { const r = ps0.apply(this, arguments), base = Math.random; Math.random = function () { T.rng++; return base(); }; return r; };
  T.snap = () => ({ autoPaused, queue: autoPausedQueue.length, reserved: T.timers.length, pending: T.pending(), fired: T.timers.filter(t => t.fired).length, cancelled: T.timers.filter(t => t.cancelled).length, ran: T.timers.reduce((a, t) => a + t.ran, 0), years: T.years, age: S.age, rng: T.rng, auto: document.getElementById('auto').checked, flow: ptTimeFlow(), label: document.getElementById('time-flow').textContent });
  T.state = () => JSON.stringify([S, T.rng, T.years], (k, v) => v instanceof Map ? [...v] : v instanceof Set ? [...v] : v);
  T.isNext = () => { const b = document.querySelectorAll('#choices button'); return b.length === 1 && b[0].textContent === '다음 해로'; };
}
async function open(browser, seed, errors) {
  const page = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
  await page.evaluate(probe);
  await page.fill('#life-seed', String(seed)); await page.evaluate(() => { const t = document.getElementById('reflect-show'); if (t.checked) t.click(); });
  await page.click('#btn-start'); await page.waitForSelector('#screen-play.active'); await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0);
  return page;
}
const snap = p => p.evaluate(() => __T.snap());
const flow = p => p.click('#time-flow');
const next = p => p.evaluate(() => __T.isNext());
const speed = (p, v) => p.evaluate(x => { setAutoSpeed(x); }, v);
// 사람이 첫 선택지를 눌러 '다음 해로'만 남을 때까지
async function toNext(p) { for (let i = 0; i < 20 && !(await next(p)); i++) await p.locator('#choices button').first().click(); if (!(await next(p))) throw new Error('다음 해로 없음'); }
// 자동 결정을 켠 채 사람이 선택지를 눌러 '다음 해로' 예약(600ms)이 걸린 상태를 만든다(자동 고르기 난수 0)
//   후속 선택이 끼는 해는 사람이 먼저 눌러 지나간 예약(버튼이 사라져 헛도는 것)이 하나 더 남으므로, 정리하고 다음 해로 준비한다.
async function armed(p) {
  await speed(p, 1); await p.evaluate(() => { __T.track = false; });
  for (let k = 0; k < 8; k++) {
    if (await p.isChecked('#auto')) await p.uncheck('#auto');
    await p.evaluate(() => { if (__T.pending()) { const f = document.getElementById('time-flow'); f.click(); if (ptTimeFlow()) f.click(); } });
    await p.evaluate(() => { for (let i = 0; i < 30 && __T.isNext(); i++) document.querySelector('#choices button').click(); });   // 선택지가 있는 해까지
    await p.check('#auto');
    await p.evaluate(() => { for (let i = 0; i < 20 && !__T.isNext(); i++) document.querySelector('#choices button').click(); });
    const s = await snap(p); if (s.pending === 1) { await p.evaluate(() => { __T.track = true; }); return s; }
  }
  throw new Error('예약 준비 실패 ' + JSON.stringify(await snap(p)));
}
// 기다리는 타이머가 없어지고 그 뒤로도 충분히(900ms > 가장 긴 자동 예약 800ms) 지난다
async function drain(p) { await p.waitForFunction(() => __T.pending() === 0, null, { timeout: 15000 }); await p.waitForTimeout(900); }
// 저절로 넘기기로 딱 한 해가 넘어가면 곧바로 멈춘다(그 순간 페이지 안에서 단추를 누름)
const oneYearThenStop = (p, y0) => p.evaluate(y => new Promise((res, rej) => { const t0 = performance.now(), f = () => { if (__T.years > y) { if (ptTimeFlow() || document.getElementById('auto').checked) document.getElementById('time-flow').click(); res(); } else if (performance.now() - t0 > 9000) rej(new Error('해가 넘어가지 않음')); else requestAnimationFrame(f); }; f(); }), y0);

const SCEN = {
  // 필수 순서 1~9 (예약이 울리기 전에 멈춤)
  A: { name: '자동 ON → 예약 → 멈춤 → 바로 자동 OFF → (모두 소진) → 다시 켜기', seed: 31337, async run(p, L) {
    const a = await armed(p), old = a.reserved - 1; L('예약', a); await flow(p); L('멈춤', await snap(p)); await p.uncheck('#auto'); const b = await snap(p); L('자동OFF', b);
    await drain(p); const c = await snap(p); L('소진', c);
    await speed(p, 0.25); await flow(p); const d = await snap(p); L('다시켜기', d); await oneYearThenStop(p, d.years); await drain(p); const e = await snap(p); L('한해뒤멈춤·소진', e);
    const o = await p.evaluate(n => __T.timers[n], old);
    return { stopped: c.years === a.years && c.rng === a.rng && c.age === a.age && c.ran === a.ran, oldDead: o.ran === 0 && !o.fired && o.cancelled, oneNew: d.reserved === a.reserved + 1 && d.pending === 1, oneYear: e.years === a.years + 1, clean: !b.autoPaused && b.queue === 0 && !b.flow };
  } },
  B: { name: '멈춘 뒤 예약이 울려 대기열에 들어간 다음 자동 OFF → 즉시 재개', seed: 777, async run(p, L) {
    const a = await armed(p), old = a.reserved - 1; await flow(p); await p.waitForFunction(() => autoPausedQueue.length === 1); const q = await snap(p); L('대기열', q); await p.uncheck('#auto'); const b = await snap(p); L('자동OFF', b);
    await speed(p, 0.25); await flow(p); const d = await snap(p); L('즉시재개', d); await oneYearThenStop(p, d.years); await drain(p); const e = await snap(p); L('한해뒤멈춤·소진', e);
    const o = await p.evaluate(n => __T.timers[n], old);
    return { stopped: b.years === a.years && b.rng === a.rng, oldDead: o.ran === 0 && o.queued, oneNew: d.reserved === a.reserved + 1 && d.pending === 1, oneYear: e.years === a.years + 1, clean: q.queue === 1 && b.queue === 0 && !b.autoPaused };
  } },
  C: { name: '멈춤 → 자동 OFF → 재개를 같은 순간에(via=direct)', seed: 2026, async run(p, L) {
    const a = await armed(p), old = a.reserved - 1; await speed(p, 0.25);
    await p.evaluate(() => { const f = document.getElementById('time-flow'), u = document.getElementById('auto'); f.click(); u.click(); f.click(); }); const d = await snap(p); L('멈춤·OFF·재개', d);
    await oneYearThenStop(p, a.years); await drain(p); const e = await snap(p); L('한해뒤멈춤·소진', e); const o = await p.evaluate(n => __T.timers[n], old);
    return { oldDead: o.ran === 0 && o.cancelled && !o.fired, oneNew: d.reserved === a.reserved + 1 && d.pending === 1, oneYear: e.years === a.years + 1 };
  } },
  D: { name: '예약이 있는 채 자동 · 시간 단추를 여러 번 전환(회차마다 3 + 회차 번)', seed: 20261104, async run(p, L, i) {
    const a = await armed(p), k = 3 + i; await flow(p);
    let maxP = 0; for (let j = 0; j < k; j++) maxP = Math.max(maxP, await p.evaluate(() => { let m = 0; for (const id of ['auto', 'time-flow', 'time-flow', 'auto', 'time-flow', 'auto', 'auto', 'time-flow']) { document.getElementById(id).click(); m = Math.max(m, __T.pending()); } return m; }));
    await p.evaluate(() => { const u = document.getElementById('auto'), f = document.getElementById('time-flow'); if (u.checked) u.click(); if (ptTimeFlow()) f.click(); }); const b = await snap(p); L(`전환 ${k}묶음 뒤 멈춤`, b);
    await drain(p); const c = await snap(p); L('소진', c); await speed(p, 0.25); await flow(p); const d = await snap(p); L('다시켜기', d); await oneYearThenStop(p, d.years); await drain(p); const e = await snap(p); L('한해뒤멈춤·소진', e);
    return { stopped: b.pending === 0 && c.years === a.years && c.rng === a.rng && c.ran === a.ran, maxOnePending: maxP <= 1, oneNew: d.reserved === c.reserved + 1 && d.pending === 1, oneYear: e.years === a.years + 1 };
  } },
  E: { name: '사건 선택지에서 자동 고르기 예약(난수 쓰는 예약) → 멈춤 → 자동 OFF', seed: 42, async run(p, L) {
    await speed(p, 1); await p.evaluate(() => { __T.track = false; }); await toNext(p); await p.evaluate(() => { for (let i = 0; i < 30 && __T.isNext(); i++) document.querySelector('#choices button').click(); }); await p.evaluate(() => { document.getElementById('auto').click(); });
    // 자동을 켠 채 사람이 선택지 → 다음 해로를 눌러 다음 사건을 띄운다 → 사건 자동 고르기 800ms 예약
    await p.evaluate(() => { for (let i = 0; i < 60; i++) { const t = __T.timers[__T.timers.length - 1]; if (t && t.kind === 'event' && !t.fired && !t.cancelled) break; document.querySelector('#choices button').click(); } });
    const a = await snap(p); L('사건 예약', a); await flow(p); await p.uncheck('#auto'); await p.evaluate(() => { __T.track = true; }); const b = await snap(p); L('멈춤·자동OFF', b); await drain(p); const c = await snap(p); L('소진', c); await flow(p); await p.waitForTimeout(300); const d = await snap(p); L('다시켜기(선택지에서 기다림)', d); await flow(p);
    const kind = await p.evaluate(n => __T.timers[n].kind, a.reserved - 1);
    return { stopped: kind === 'event' && c.years === a.years && c.rng === a.rng && c.ran === a.ran, noNew: d.reserved === a.reserved && d.pending === 0 };
  } },
  F: { name: '멈춤 → 자동 켠 채 재개(기존 일시정지 경로)', seed: 7, async run(p, L) {
    const a = await armed(p), old = a.reserved - 1; await flow(p); await p.waitForFunction(() => autoPausedQueue.length === 1); const b = await snap(p); L('대기열', b); await flow(p); await oneYearThenStop(p, a.years); await p.uncheck('#auto'); await drain(p); const e = await snap(p); L('재개 · 한해뒤멈춤·OFF·소진', e);
    const o = await p.evaluate(n => __T.timers[n], old);
    return { stopped: b.years === a.years && b.rng === a.rng, onceOnly: o.ran === 1, oneYear: e.years === a.years + 1 };
  } },
  G: { name: '멈춤 → 자동 OFF → 다시 자동 ON', seed: 99, async run(p, L) {
    const a = await armed(p), old = a.reserved - 1; await flow(p); await p.uncheck('#auto'); await p.check('#auto'); const d = await snap(p); L('OFF→ON', d); await oneYearThenStop(p, a.years); await p.uncheck('#auto'); await drain(p); const e = await snap(p); L('한해뒤멈춤·OFF·소진', e);
    const o = await p.evaluate(n => __T.timers[n], old);
    return { oldDead: o.ran === 0 && o.cancelled && !o.fired, oneNew: d.pending === 1 && d.reserved === a.reserved + 1, oneYear: e.years === a.years + 1 };
  } },
  H: { name: '멈추지 않고 자동 OFF → 곧바로 저절로 넘기기 켰다 끔(멈춤)', seed: 555, async run(p, L) {
    const a = await armed(p); await p.evaluate(() => { document.getElementById('auto').click(); document.getElementById('time-flow').click(); }); const b = await snap(p); L('OFF·켜기', b); await p.evaluate(() => { document.getElementById('time-flow').click(); }); const c0 = await snap(p); await drain(p); const c = await snap(p); L('끄기·소진', c);
    return { oneNew: b.pending === 1, stopped: c0.pending === 0 && c.years === a.years && c.rng === a.rng && c.ran === a.ran };
  } },
};
async function scenario(browser, key) {
  const sc = SCEN[key], errors = [], lines = [], rows = []; let page, crashed = null, end = null, ref = null, dup = null;
  try {
    page = await open(browser, sc.seed, errors);
    for (let i = 1; i <= ROUNDS; i++) { const r = await sc.run(page, (w, s) => lines.push(`LOG   ${key} ${String(i).padStart(2, '0')}회 ${w} ${JSON.stringify(s)}`), i); rows.push(r); lines.push(`ROUND ${key} ${String(i).padStart(2, '0')}회 ${Object.values(r).every(Boolean) ? 'ok' : 'NG'} ${JSON.stringify(r)}`); }
    await page.evaluate(() => { const u = document.getElementById('auto'); if (u.checked) u.click(); if (ptTimeFlow()) document.getElementById('time-flow').click(); }); await toNext(page);
    end = await page.evaluate(() => ({ s: __T.state(), y: __T.years, rng: __T.rng, age: S.age })); dup = await page.evaluate(() => ({ over: __T.timers.filter(t => t.ran > 1).length, zombie: __T.timers.filter(t => t.cancelled && (t.fired || t.ran)).length, maxPending: __T.maxPending, all: __T.timers.length, fired: __T.timers.filter(t => t.fired).length, cancelled: __T.timers.filter(t => t.cancelled).length, ran: __T.timers.filter(t => t.ran).length }));
    const q = await open(browser, sc.seed, errors);   // 대조: 같은 시드를 타이머 없이 사람이 첫 선택지만 눌러 같은 해까지
    ref = await q.evaluate(y => { for (let i = 0; i < 5000 && !(__T.years === y && __T.isNext()); i++) document.querySelector('#choices button').click(); return { s: __T.state(), y: __T.years, rng: __T.rng, age: S.age, timers: __T.timers.length }; }, end.y);
  } catch (e) { crashed = String(e.message).split('\n')[0]; }
  return () => {
    console.log(`\n── ${key} ${sc.name} (시드 ${sc.seed}, ${ROUNDS}회) ──`); lines.forEach(l => console.log(l));
    if (dup) console.log(`SUM   ${key} ${JSON.stringify({ ...dup, years: end.y, age: end.age, rng: end.rng, refRng: ref && ref.rng, pageerror: errors.filter(e => e.startsWith('pageerror')).length, consoleError: errors.filter(e => e.startsWith('console')).length })}`);
    const KEYS = { stopped: '멈춘 동안 해 · 나이 · 난수 · 예약 본문 실행 0', oldDead: '옛 예약의 본문이 끝까지 돌지 않음(취소 표시와 별도 확인)', oneNew: '다시 켜면 새 예약 정확히 1개', oneYear: '소진 뒤 넘어간 해 정확히 1', clean: 'autoPaused · 대기열 정리됨', maxOnePending: '전환 중 기다리는 예약 최대 1개', noNew: '선택지 앞에서는 새 예약 0', onceOnly: '미뤄 둔 예약은 재개 뒤 한 번만' };
    for (const k of Object.keys(rows[0] || {})) { const bad = rows.map((r, i) => r[k] ? 0 : i + 1).filter(Boolean); check(`${key} ${KEYS[k]} — ${rows.length - bad.length}/${ROUNDS}회`, rows.length === ROUNDS && !bad.length, { 실패회차: bad }); }
    check(`${key} 모든 회차 끝까지 실행`, !crashed && rows.length === ROUNDS, crashed);
    check(`${key} 예약마다 본문 최대 1번 · 취소된 예약의 콜백 실행 0 · 동시에 기다리는 예약 최대 1개(준비 단계 제외)`, !!dup && dup.over === 0 && dup.zombie === 0 && dup.maxPending <= 1, dup);
    check(`${key} 손으로만 누른 같은 시드와 상태 전체 · 난수 호출 수 · 해 수 같음`, !!ref && ref.timers === 0 && ref.s === end.s, ref && { y: [end.y, ref.y], rng: [end.rng, ref.rng], age: [end.age, ref.age] });
    check(`${key} pageerror 0 · console.error 0`, errors.length === 0, errors);
  };
}
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} os=${process.platform} load=${LOAD} rounds=${ROUNDS} root=${root}`);
  const keys = (process.env.UI1_ONLY || Object.keys(SCEN).join('')).split(''), out = [];
  for (let i = 0; i < keys.length; i += 4) out.push(...await Promise.all(keys.slice(i, i + 4).map(k => scenario(browser, k))));
  out.forEach(f => f()); await browser.close();
  console.log(`\nRESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (ui1_auto_toggle_timer_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
