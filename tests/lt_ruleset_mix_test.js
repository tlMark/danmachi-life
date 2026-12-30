// FX2 활성화와 수집 규칙판(ruleset) 시험(2026-12-28 ChatGPT FX2 활성화 확인 7항): 기준선은 같아도 규칙이 바뀐 판이 같은 규칙판 id 를 쓰면 무엇이 섞이는지, 새 id 를 쓰면 무엇이 달라지는지.
// 실제 Worker 코드(lt_r2/worker) · 실제 집계 코드(lt_r3/aggregate.js)를 Mock D1(node:sqlite) · Turnstile 흉내로 돌린다. 실제 Cloudflare 는 쓰지 않는다(미실행). 자료는 합성.
// 사용: node tests/lt_ruleset_mix_test.js — 실패 1건 이상이면 종료 코드 1. p1_verify 미등록(lt_r2_worker_test 와 같음).
'use strict';
const path = require('path'), { pathToFileURL } = require('url');
const { fakeD1 } = require('./lib/fake_d1');
const { aggregate } = require('../lt_r3/aggregate.js');
const ROOT = path.join(__dirname, '..'), dir = path.join(ROOT, 'lt_r2', 'worker'), HOST = 'lifeindunmanchu.augusti.workers.dev', BASE = 'https://' + HOST;
const OLD = 'aaaaaaa', NEW = 'bbbbbbb', OLD_BUILD = 'aaaaaaaaaaaa', NEW_BUILD = 'bbbbbbbbbbbb';   // 시험용 id(실제 규칙판 아님)
let total = 0, fail = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined ? '  | ' + JSON.stringify(note) : ''}`); };
globalThis.fetch = async (url, init) => { if (!String(url).startsWith('https://challenges.cloudflare.com/')) throw new Error('시험 중 외부 요청 금지'); return new Response(JSON.stringify({ success: !!JSON.parse(init.body).response, hostname: HOST }), { headers: { 'content-type': 'application/json' } }); };
const hex = n => [...crypto.getRandomValues(new Uint8Array(n / 2))].map(x => x.toString(16).padStart(2, '0')).join('');
const life = (ruleset, build, seed, age) => ({ v: 1, id: hex(32), del: hex(32), build, ruleset, seed, seedMode: 'random',
  settings: { reflect: true, heavySoft: false, heavySkip: false, w14: 'any', origin: '', auto: false, hint: true, speed: '1', flow: false }, inputs: [{ t: 'c', i: 0, n: 2, l: '쉰다', r: 10, a: 0, ad: 0, ac: false, h: 'abc', kb: 0, tid: null, tk: null, sc: 0 }],
  endDigest: hex(8), fullDigest: hex(8), rng: 99, death: { kind: 'natural', cat: 'natural', place: 'none', age, phase: age, maxLevel: 0, career: 0, group: 'none', deep: 0, evId: null }, race: 'human', sex: 'male', ts: 'T' });
(async () => {
  const app = (await import(pathToFileURL(path.join(dir, 'index.js')).href)).default;
  const env = accept => ({ DB: fakeD1(path.join(dir, 'schema.sql')), TURNSTILE_SECRET: 's', ACCEPT_RULESETS: accept, ALLOWED_HOSTS: HOST });
  const send = async (e, p) => { const r = await app.fetch(new Request(BASE + '/api/lt/v1/submit', { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE }, body: JSON.stringify(p) }), e); return { status: r.status, body: await r.json() }; };
  const rows = async e => (await e.DB.prepare('SELECT * FROM lives').all()).results;
  const agg = (L, ruleset) => aggregate({ lives: L }, { verdicts: L.map(r => ({ id: r.id, verdict: 'ok' })) }, { ruleset, asOf: '2026-12-28' });
  { // 같은 id 를 그대로 쓰는 경우
    const e = env(OLD), a = life(OLD, OLD_BUILD, 777, 70), b = life(OLD, NEW_BUILD, 777, 80), c = life(OLD, NEW_BUILD, 778, 81);
    const ra = await send(e, a), rb = await send(e, b), rc = await send(e, c), L = await rows(e);
    check('RM-A 같은 id · 같은 시드: 새 판 기록은 저장되지 않음(옛 판 기록만 남음)', L.filter(r => r.seed === 777).length === 1 && L.find(r => r.seed === 777).build === OLD_BUILD, L.map(r => [r.build, r.seed]));
    check('RM-B 그런데 응답은 성공이라 보낸 사람은 알 수 없음', ra.status === 200 && rb.status === 200 && rb.body.ok === true && rc.body.ok === true, rb);
    const g = agg(L, OLD); check('RM-C 옛 규칙 · 새 규칙 생애가 표 하나로 집계됨', g.data.lives === 2 && new Set(L.map(r => r.build)).size === 2, g.summary);
  }
  { // 새 id 로 바꾸는 경우: 옛 판이 받던 DB 를 그대로 두고 배포로 받는 id 만 바뀐다
    const e = env(OLD), a = life(OLD, OLD_BUILD, 777, 70); await send(e, a); e.ACCEPT_RULESETS = NEW;
    const b = life(NEW, NEW_BUILD, 777, 80), rb = await send(e, b), late = await send(e, life(OLD, OLD_BUILD, 900, 60)), L = await rows(e);
    check('RM-D 새 id · 같은 시드: 둘 다 저장(DB 모양 변경 없음)', rb.status === 200 && L.length === 2 && L.some(r => r.id === b.id) && L.some(r => r.id === a.id), L.map(r => [r.ruleset, r.seed]));
    check('RM-E 집계는 규칙판마다 따로', agg(L, NEW).data.lives === 1 && agg(L, OLD).data.lives === 1 && agg(L, NEW).summary.otherRuleset === 1);
    check('RM-F 배포 전에 열어 둔 화면이 옛 id 로 보내면 409 로 거절(저장 안 됨, 기존 규칙판 변경 때와 같음)', late.status === 409 && late.body.error === 'ruleset', late);
  }
  console.log(`결과: ${total - fail}/${total} 통과`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
