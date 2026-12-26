// LT-R1f 초점을 쓸 수 없는 때의 초점 입력(ChatGPT PT4 활성화 QA1 2026-12-24 수정 1-A: "문서 추정 말고 실행 시험으로").
//   배경: lt_r1b 1차 실행(logs/pt4/act/lt_r1b_run1.log)에서 14세에 끝난 생애의 '재연 중 기록 밖 초점 주입'이 거부되지 않았다(179/180).
//   A. 기록에 없는 초점 조작을 재연 화면에 끼움(lt_r1b 와 같은 방식): 클릭 자리마다 전부. 잠긴 자리는 결과 같음 · 열린 자리는 거부여야 한다.
//   B. 초점 기록 { t: 'f' } 을 입력 기록에 끼움(위조 기록): 잠긴 자리 전부 + 열린 자리. 옛 규칙 v4 와 새 규칙 v5 를 나란히.
//   C. 허용된 나이에 실제 마우스 · 키보드로 고른 초점은 v5 에서도 정상 재연. 그 기록을 지우거나 값을 바꾸면 거부.
//   D. 원래 생애 시드 3214734723(lt_r1b 1차 생애 2)을 같은 시작 설정 · 같은 드라이버(dhunt)로 여러 번 다시 기록해 재현 여부를 적는다.
// 모두 실제 Chromium. 상태 주입 없음(생애는 버튼으로만 진행). 게임 파일 무변경. 사용: node tests/lt_r1f_focus_gate_test.js — BROWSER_LOAD=file(기본) | inline, LT_REPRO(D 시도 수, 기본 12). 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), os = require('os');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file', REPRO = Math.max(0, Number(process.env.LT_REPRO === undefined ? 12 : process.env.LT_REPRO));
const { newPage, applySettings, replay } = require('./lib/lt_replay_lib.js').make(root, LOAD);
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined ? '  | ' + JSON.stringify(note) : ''}`); };
const same = (a, b) => !!(a && b && a.end === b.end && a.full === b.full && a.rng === b.rng);
const verdict = (rec, r) => r.bad ? r.bad.why : same(rec.dig, r.dig) ? 'accepted' : 'digest';
const SEED = 3214734723;   // lt_r1b 1차 실행에서 실패한 생애의 시드 · 시작 설정
const ST = { reflect: false, heavySoft: true, heavySkip: false, w14: 'same', origin: '', auto: false, hint: true, speed: '0.25', flow: false };
const ended = p => p.evaluate(() => !!(S && S.cause) && document.getElementById('screen-result').classList.contains('active'));
const tally = xs => xs.reduce((o, x) => { o[x] = (o[x] || 0) + 1; return o; }, {});
async function pool(items, n, fn) { const out = new Array(items.length); let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } })); return out; }
async function start(browser, st, seed = SEED) {
  const P = await newPage(browser); await applySettings(P.page, st);
  await P.page.evaluate(() => { window.__lt.recording = true; });
  await P.page.fill('#life-seed', String(seed)); await P.page.click('#btn-start');
  await P.page.waitForFunction(() => typeof S !== 'undefined' && S && (S.cause || document.querySelectorAll('#choices button').length > 0), null, { timeout: 30000 });
  return P;
}
const take = (P) => P.page.evaluate(() => ({ log: window.__lt.log, start: window.__lt.start, dig: window.__lt.digest() }));
// 사람이 첫 버튼만 누르는 정해진 생애(자동 결정 · 시간 흐름 끔 → 실행마다 같다). focusAt: { 나이: [값, 'mouse' | 'keyboard'] }
async function record(browser, focusAt, seed) {
  const P = await start(browser, ST, seed), meta = [];
  for (let g = 0; g < 2000; g++) {
    if (await ended(P.page)) break;
    const s = await P.page.evaluate(() => { const f = document.getElementById('b2-focus'), bs = document.querySelectorAll('#choices button'); return { n: bs.length, next: bs.length === 1 && bs[0].textContent === '다음 해로', age: S.age, job: S.job, locked: f.disabled, cur: f.value, opts: [...f.options].map(o => o.value) }; });
    if (!s.n) { await P.page.waitForTimeout(20); continue; }
    const want = focusAt && !s.locked && focusAt[s.age];
    if (want && s.cur !== want[0]) {
      const c = P.page.locator(`#u3-bar .u3-chip[data-focus="${want[0]}"]`);
      if (want[1] === 'keyboard') { await c.focus(); await P.page.keyboard.press('Enter'); } else await c.click();
      meta.push(Object.assign({ f: 1 }, s)); delete focusAt[s.age]; continue;
    }
    meta.push(s); await P.page.evaluate(() => document.querySelector('#choices button').click());
  }
  const out = await take(P); out.meta = meta; out.errors = P.errors; await P.ctx.close(); return out;
}
// 재연 도중 k 번째 입력 직전에 기록 없이 초점을 바꿈(lt_r1b 의 inject focus 와 같은 조작)
const forge = (log, k, v) => { const nx = log[k], lg = log.map(e => Object.assign({}, e)); lg.splice(k, 0, { t: 'f', v, r: nx.r, h: nx.h, via: 'select', sc: nx.sc }); return lg; };
(async () => {
  const browser = await chromium.launch();
  console.log(`환경: LOAD=${LOAD} node=${process.version} chromium=${browser.version()} os=${os.type()} ${os.release()} root=${root}`);
  const base = await record(browser, null), again = await record(browser, null);
  check('준비: 정해진 생애는 두 번 기록해도 입력 · 결과가 같음(재현됨)', JSON.stringify(base.log) === JSON.stringify(again.log) && same(base.dig, again.dig), { 입력: base.log.length, 끝나이: base.dig.age, 사유: base.dig.cause });
  check('준비: 입력 기록과 화면 관찰이 한 줄씩 맞음', base.log.length === base.meta.length && base.log.every(e => e.t === 'c'));
  const lockedK = base.meta.map((m, k) => m.locked ? k : -1).filter(k => k >= 0), openK = base.meta.map((m, k) => m.locked ? -1 : k).filter(k => k >= 0);
  check('잠금 경계: 초점 칸은 지금 나이 10세까지 잠기고 11세(다가오는 해 12세)부터 열림', lockedK.every(k => base.meta[k].age <= 10) && openK.every(k => base.meta[k].age >= 11) && lockedK.length > 0 && openK.length > 0, { 잠긴자리: lockedK.length, 열린자리: openK.length });
  for (const rule of ['v4', 'v5']) { const r = await replay(browser, SEED, base.start, base.log, { rule }); check(`대조: 고치지 않은 기록은 ${rule} 에서 재연 일치`, verdict(base, r) === 'accepted', r.bad); }

  // A. 기록 밖 조작
  const pick = openK.filter((k, i) => i < 6 || i % Math.ceil(openK.length / 10) === 0);
  const inj = k => replay(browser, SEED, base.start, base.log, { inject: { at: k, kind: 'focus' } }).then(r => verdict(base, r));
  const aL = await pool(lockedK, 3, inj), aO = await pool(pick, 3, inj);
  check(`A-1 잠긴 자리 ${lockedK.length}곳 전부: 기록 밖 초점 조작은 아무 효과가 없어 결과가 같음 = lt_r1b 1차 실패와 같은 현상`, aL.every(v => v === 'accepted'), tally(aL));
  check(`A-2 열린 자리 ${pick.length}곳: 기록 밖 초점 조작은 거부`, aO.every(v => v !== 'accepted'), tally(aO));

  // B. 위조 기록(초점 입력을 끼움)
  const run = (ks, v, rule) => pool(ks, 3, k => replay(browser, SEED, base.start, forge(base.log, k, typeof v === 'function' ? v(k) : v), { rule }).then(r => verdict(base, r)));
  const b4 = await run(lockedK, 'training', 'v4'), b5 = await run(lockedK, 'training', 'v5');
  check(`B-1 [옛 규칙 v4 의 빈틈 기록] 잠긴 자리 ${lockedK.length}곳에 끼운 초점 기록을 모두 받아들임(결과는 같음)`, b4.every(v => v === 'accepted'), tally(b4));
  check(`B-2 [v5] 같은 위조 기록을 모두 거부(focus_locked)`, b5.every(v => v === 'focus_locked'), tally(b5));
  const o4 = await run(pick, 'training', 'v4'), o5 = await run(pick, 'training', 'v5');
  check(`B-3 열린 자리 ${pick.length}곳에 끼운 초점 기록은 v4 · v5 모두 거부`, [...o4, ...o5].every(v => v !== 'accepted'), { v4: tally(o4), v5: tally(o5) });
  const bad = k => base.meta[k].job === 'adventurer' ? 'work' : 'dungeon';
  const p4 = await run(pick, bad, 'v4'), p5 = await run(pick, bad, 'v5');
  check('B-4 그 직업에 없는 초점 값: v5 는 모두 거부(focus_option)', p5.every(v => v === 'focus_option'), { v4: tally(p4), v5: tally(p5) });
  const s4 = await run(pick, k => base.meta[k].cur, 'v4'), s5 = await run(pick, k => base.meta[k].cur, 'v5');
  check('B-5 이미 고른 값을 다시 고른 기록: v5 는 모두 거부(focus_same)', s5.every(v => v === 'focus_same'), { v4: tally(s4), v5: tally(s5) });

  // C. 정상 초점. 원래 시드의 생애는 11세를 건너뛰어(10세 → 12세) 첫 허용 나이를 볼 수 없으므로 11세가 있는 시드 1 을 쓴다
  const CS = 1, plain = await record(browser, null, CS);
  const focusAt = {}; for (let a = 11; a <= 40; a++) focusAt[a] = [['training', 'family', 'rest'][a % 3], a % 2 ? 'mouse' : 'keyboard'];   // 첫 허용 나이부터 해마다
  const good = await record(browser, focusAt, CS), fs = good.log.map((e, k) => e.t === 'f' ? k : -1).filter(k => k >= 0);
  check('C-1 허용된 나이(첫 허용 나이 11세 포함)에 실제 마우스 · 키보드로 고른 초점이 기록됨', fs.length >= 2 && good.meta.some(m => m.f && m.age === 11), { 초점: tally(fs.map(k => good.log[k].v + ':' + good.log[k].via)), 첫초점나이: (good.meta.find(m => m.f) || {}).age, 남은계획: Object.keys(focusAt), 끝나이: good.dig.age });
  check('C-2 초점이 실제로 생애에 쓰임(초점 없는 생애와 결과가 다름)', !same(good.dig, plain.dig));
  for (const rule of ['v4', 'v5']) { const r = await replay(browser, CS, good.start, good.log, { rule }); check(`C-3 정상 초점이 든 기록은 ${rule} 에서 재연 일치`, verdict(good, r) === 'accepted', r.bad); }
  const fp = fs.filter((_, i) => i % Math.ceil(fs.length / 8) === 0);
  const del = await pool(fp, 3, k => replay(browser, CS, good.start, good.log.filter((_, i) => i !== k)).then(r => verdict(good, r)));
  const chg = await pool(fp, 3, k => replay(browser, CS, good.start, good.log.map((e, i) => i === k ? Object.assign({}, e, { v: e.v === 'rest' ? 'family' : 'rest' }) : e)).then(r => verdict(good, r)));
  check('C-4 정상 초점 기록을 지우거나 다른 값으로 바꾸면 거부', [...del, ...chg].every(v => v !== 'accepted'), { 지움: tally(del), 바꿈: tally(chg) });
  check('페이지 오류 0', [...base.errors, ...good.errors].length === 0, [...base.errors, ...good.errors].slice(0, 3));

  // D. 원래 생애 재현 시도(판정 아님 — 기록만). 드라이버는 lt_r1b 의 dhunt 와 같은 방식(자동 결정 켬 · 250ms 마다 무작위 버튼)
  if (REPRO) {
    const lives = await pool(Array.from({ length: REPRO }, (_, i) => i + 1), 3, async q => {
      let a = q >>> 0; const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const P = await start(browser, Object.assign({}, ST, { auto: true }));
      for (let g = 0; g < 1500; g++) {
        if (await ended(P.page)) break;
        await P.page.waitForTimeout(250); rnd();
        await P.page.evaluate(r => { const bs = document.querySelectorAll('#choices button'); if (bs.length) bs[Math.floor(r * bs.length)].click(); }, rnd());
      }
      const rec = await take(P); await P.ctx.close();
      const cs = rec.log.map((e, k) => e.t === 'c' ? k : -1).filter(k => k >= 0), mid = cs[Math.floor(cs.length / 2)];   // lt_r1b 와 같은 가운데 자리
      const r = await replay(browser, SEED, rec.start, rec.log, { inject: { at: mid, kind: 'focus' } });
      return { q, 끝나이: rec.dig.age, 입력: rec.log.length, 사유: rec.dig.cause, 주입자리: mid, 결과: verdict(rec, r) };
    });
    console.log(`INFO D 원래 시드 ${SEED} 재기록 ${REPRO}회: ${JSON.stringify(lives)}`);
    console.log(`INFO D 14세에 끝난 생애 ${lives.filter(x => x.끝나이 === 14).length}회 · 가운데 주입이 받아들여진 생애 ${lives.filter(x => x.결과 === 'accepted').length}회(끝 나이 ${JSON.stringify(lives.filter(x => x.결과 === 'accepted').map(x => x.끝나이))})`);
  }
  await browser.close();
  console.log(`\n결과: ${total - fail}/${total} 통과 (LOAD=${LOAD})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
