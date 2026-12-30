// lt_r1e 정책 시드 20261224 에서 '끈질기게 문을 두드린다'(join_hard: 나이 12~22 · 소속 없음 · 휴먼/파룸)가 나오지 않은 이유 진단 · 도달 시드 탐색(ChatGPT PT4 활성화 QA1 수정 1-B).
// 사용: 저장소 맨 위에서 node logs/pt4/qa1/r1e_join_hard_diag.js life1 | four | scan 시작 끝 출생지.  시간만 1/40 로 줄인 자동 진행(선택 · 난수 순서는 실제 자동 진행과 같음), 게임 파일 무변경
const { chromium } = require('playwright'); const { newPage, applySettings } = require(require('path').resolve('tests/lib/lt_replay_lib.js')).make(process.env.F1_GAME_ROOT || process.cwd(), 'file');
const mul = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const ST = { reflect: false, heavySoft: false, heavySkip: false, w14: 'any', origin: '', auto: true, hint: true, speed: '0.5', flow: false };
async function one(b, seed, pick) { const P = await newPage(b); await applySettings(P.page, ST);
  const o = await P.page.evaluate(() => [...document.querySelectorAll('#birth-origin option')].map(x => x.value).filter(v => v && v !== 'orario')); const origin = typeof pick === 'string' ? pick : o[Math.floor(pick * o.length)];
  await P.page.selectOption('#birth-origin', origin);
  await P.page.evaluate(() => { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / 40, ...a); window.__d = { rows: [], hit: null };
    const n0 = nextYear; nextYear = function () { const r = n0.apply(this, arguments); try { const e = EVENTS.find(x => x.id === 'join_hard'); const c = document.querySelectorAll('#choices button'); if (S.age >= 11 && S.age <= 24) window.__d.rows.push([S.age, S.familia ? S.familia.id : null, S.currentEventId]); if (S.currentEventId === 'join_hard') window.__d.hit = S.age; } catch (x) { window.__d.err = String(x); } return r; }; });
  await P.page.fill('#life-seed', String(seed)); await P.page.click('#btn-start');
  await P.page.waitForFunction(() => typeof S !== 'undefined' && S && (S.cause || S.age > 24), null, { timeout: 60000 }).catch(() => {});
  const r = await P.page.evaluate(() => ({ race: S.race, age: S.age, d: window.__d })); await P.ctx.close(); return { seed, origin, ...r }; }
(async () => { const b = await chromium.launch(); const [cmd, a1, a2, a3] = process.argv.slice(2); const show = r => console.log(JSON.stringify({ 시드: r.seed, 출생지: r.origin, 종족: r.race.label, 끈질기게나이: r.d.hit, '첫 소속 나이': (r.d.rows.find(x => x[1]) || [null])[0], '12~22세 사건': cmd === 'scan' ? undefined : r.d.rows.filter(x => x[0] >= 12 && x[0] <= 22).map(x => x[0] + ':' + x[2]).join(' ') }));
  if (cmd === 'life1') { const rnd = mul(20261224); show(await one(b, Math.floor(rnd() * 0xFFFFFFFF) >>> 0, rnd())); }
  else if (cmd === 'four') { for (const s of [109791159, 3173684466, 1947486120]) for (const r of await Promise.all(['rakia', 'melen', 'far_east', 'telskyura', 'elven_forest', 'unknown'].map(o => one(b, s, o)))) show(r); }
  else for (let s = +a1; s <= +a2; s += 6) for (const r of await Promise.all([0, 1, 2, 3, 4, 5].filter(k => s + k <= +a2).map(k => one(b, s + k, a3)))) if (r.d.hit) show(r);
  await b.close(); })();
