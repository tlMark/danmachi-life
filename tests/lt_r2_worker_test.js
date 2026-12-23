// LT-R2 Worker 단위 시험(Node, Mock D1 = node:sqlite, Turnstile siteverify = 시험용 흉내).
// 실제 Cloudflare(Workers 런타임 · D1 · Turnstile)는 쓰지 않는다 — 보고서에 '로컬 흉내'로 적는다.
// 사용: node tests/lt_r2_worker_test.js  (실패 1건 이상이면 종료 코드 1)
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
const { fakeD1 } = require('./lib/fake_d1');
const ROOT = path.join(__dirname, '..');
const WORKER = path.join(ROOT, 'lt_r2', 'worker', 'index.js');
const SCHEMA = path.join(ROOT, 'lt_r2', 'worker', 'schema.sql');
let total = 0, fail = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined ? '  | ' + JSON.stringify(note) : ''}`); };

// Turnstile siteverify 흉내: Cloudflare 문서의 시험용 비밀 키 동작(1x…AA 통과 · 2x…AA 실패 · 3x…AA timeout-or-duplicate)을 따라 한다.
const TS = { calls: [], hostname: 'lifeindunmanchu.augusti.workers.dev' };
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url) === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    const b = JSON.parse(init.body); TS.calls.push(b);
    const ok = b.secret === '1x0000000000000000000000000000000AA' && typeof b.response === 'string' && b.response.length > 0;
    const codes = b.secret === '3x0000000000000000000000000000000AA' ? ['timeout-or-duplicate'] : ok ? [] : ['invalid-input-response'];
    return new Response(JSON.stringify({ success: ok, 'error-codes': codes, hostname: TS.hostname }), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  TS.other = (TS.other || 0) + 1; throw new Error('시험 중 외부 요청 금지: ' + url);
};
const hex = n => [...crypto.getRandomValues(new Uint8Array(n / 2))].map(x => x.toString(16).padStart(2, '0')).join('');
function payload(over = {}) {
  return Object.assign({
    v: 1, id: hex(32), del: hex(32), build: 'abcdef012345', ruleset: '602675e', seed: 12345, seedMode: 'random',
    settings: { reflect: true, heavySoft: false, heavySkip: false, w14: 'any', origin: '', auto: false, hint: true, speed: '1', flow: false },
    inputs: [{ t: 'c', i: 0, n: 2, l: '정면으로 싸운다', r: 10, a: 0, ad: 0, ac: false, h: 'abc', kb: 0, tid: null, tk: null, sc: 0 }, { t: 's', v: '0.25', r: 12, h: 'def', via: 'ui', sc: 1 }],
    endDigest: '1a2b3c4d', fullDigest: '5e6f7a8b', rng: 99,
    death: { kind: 'event', cat: 'dungeon', place: 'middle', age: 31, phase: 31, maxLevel: 2, career: 9, group: 'adventurer', deep: 18, evId: 'minotaur' },
    race: 'human', sex: 'male', ts: 'XXXX.DUMMY.TOKEN.XXXX',
  }, over);
}
const ENV0 = () => ({ DB: fakeD1(SCHEMA), TURNSTILE_SECRET: '1x0000000000000000000000000000000AA', ACCEPT_RULESETS: '602675e', ALLOWED_HOSTS: 'lifeindunmanchu.augusti.workers.dev', ADMIN_TOKEN: 'admintoken-test', ASSETS: { fetch: async req => new Response('ASSET ' + new URL(req.url).pathname) } });
const BASE = 'https://lifeindunmanchu.augusti.workers.dev';
// 브라우저는 같은 사이트 POST 에도 Origin 을 붙인다 → 기본으로 붙이고, headers.origin === null 이면 뺀다(Origin 누락 시험).
const post = (p, body, headers = {}) => { const h = Object.assign({ 'content-type': 'application/json', origin: BASE }, headers); if (h.origin === null) delete h.origin;
  return new Request(BASE + p, { method: 'POST', headers: h, body: typeof body === 'string' ? body : JSON.stringify(body) }); };
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
const rows = async env => (await env.DB.prepare('SELECT * FROM lives').all()).results;

(async () => {
  console.log(`환경: node=${process.version} os=${process.platform} (Mock D1 = node:sqlite, Turnstile = 시험용 흉내 — 실제 Cloudflare 아님)`);
  const W = await import(pathToFileURL(WORKER).href);
  const app = W.default;
  const src = fs.readFileSync(WORKER, 'utf8');

  // W1 설정 안 됨
  { const env = ENV0(); delete env.TURNSTILE_SECRET; const r = await app.fetch(post('/api/lt/v1/submit', payload()), env); check('W1 비밀 키 없으면 503 not_configured(접수 안 함)', r.status === 503 && (await r.json()).error === 'not_configured'); }
  // W2 정상 접수
  const env = ENV0();
  const p1 = payload(); let r1 = null;
  { const r = await app.fetch(post('/api/lt/v1/submit', p1), env); const j = await r.json(); const rs = await rows(env);
    check('W2 정상 접수: 200 · ok · 접수 번호 12자리 hex', r.status === 200 && j.ok === true && /^[0-9a-f]{12}$/.test(j.receipt), j);
    check('W2 D1 에 1건 저장 · 사망 기록 · 입력 기록 그대로', rs.length === 1 && rs[0].id === p1.id && rs[0].ev_id === 'minotaur' && JSON.parse(rs[0].inputs).length === 2 && rs[0].verify === 'pending');
    check('W2 삭제 코드 원문은 어느 칸에도 없음(SHA-256 만)', !JSON.stringify(rs).includes(p1.del) && rs[0].del_hash.length === 64);
    check('W2 표에 IP · User-Agent · 이름 · 시각 칸 없음', !Object.keys(rs[0]).some(k => /(^|_)(ip|ua|agent|user_agent|name|time|at|ts|created)$/i.test(k)), Object.keys(rs[0]));
    check('W2 Turnstile 검증에 remoteip 를 보내지 않음', TS.calls.length === 1 && !('remoteip' in TS.calls[0]), TS.calls[0] && Object.keys(TS.calls[0]));
    r1 = j; }
  // W3 · W4 · W13 중복 · 같은 시드 · 응답 통일
  { const r = await app.fetch(post('/api/lt/v1/submit', p1), env); const j = await r.json(); check('W3 같은 전송 번호 다시 → 같은 응답, 저장 1건 그대로', JSON.stringify(j) === JSON.stringify(r1) && (await rows(env)).length === 1); }
  { const p2 = payload({ seed: p1.seed }); const r = await app.fetch(post('/api/lt/v1/submit', p2), env); const j = await r.json(); check('W4 같은 규칙 · 같은 시드 다른 번호 → ok(형식 같음), 저장은 1건 유지', j.ok === true && /^[0-9a-f]{12}$/.test(j.receipt) && (await rows(env)).length === 1); }
  // W5 형식 거부
  for (const [name, body, st] of [
    ['모르는 최상위 키', payload({ ip: '1.2.3.4' }), 400], ['모르는 입력 키', payload({ inputs: [{ t: 'c', who: 'x' }] }), 400], ['입력 종류 이상', payload({ inputs: [{ t: 'x' }] }), 400],
    ['이름 칸 추가(설정)', payload({ settings: { name: '루카' } }), 400], ['전송 번호 형식', payload({ id: 'abc' }), 400], ['시드 범위', payload({ seed: -1 }), 400],
    ['토큰 없음', payload({ ts: '' }), 400], ['사망 기록 모르는 키', payload({ death: Object.assign({}, payload().death, { note: 'x' }) }), 400],
  ]) { const r = await app.fetch(post('/api/lt/v1/submit', body), env); check(`W5 형식 거부: ${name} → ${st} invalid`, r.status === st && (await r.json()).error === 'invalid'); }
  { const r = await app.fetch(post('/api/lt/v1/submit', '{bad'), env); check('W5 JSON 아님 → 400', r.status === 400); }
  { const big = payload({ inputs: Array.from({ length: 3000 }, () => ({ t: 'c', l: '가'.repeat(100), i: 0, n: 2, r: 1, h: 'x'.repeat(20) })) }); const r = await app.fetch(post('/api/lt/v1/submit', big), env); check('W5 본문 256 KiB 초과 → 413', r.status === 413, r.status); }
  // W6 ruleset
  { const r = await app.fetch(post('/api/lt/v1/submit', payload({ ruleset: 'oldrule' })), env); check('W6 받지 않는 ruleset → 409', r.status === 409); }
  // W7 · W8 Turnstile
  for (const [sec, nm] of [['2x0000000000000000000000000000000AA', '항상 실패 키'], ['3x0000000000000000000000000000000AA', 'timeout-or-duplicate 키']]) {
    const e2 = Object.assign(ENV0(), { TURNSTILE_SECRET: sec }); const r = await app.fetch(post('/api/lt/v1/submit', payload()), e2); check(`W7 Turnstile ${nm} → 403 challenge, 저장 0`, r.status === 403 && (await rows(e2)).length === 0); }
  { TS.hostname = 'evil.example'; const e2 = ENV0(); const r = await app.fetch(post('/api/lt/v1/submit', payload()), e2); check('W8 Turnstile 이 다른 호스트에서 풀린 토큰 → 403', r.status === 403 && (await rows(e2)).length === 0); TS.hostname = 'lifeindunmanchu.augusti.workers.dev'; }
  // W9 Origin
  { const e2 = ENV0(); const r = await app.fetch(post('/api/lt/v1/submit', payload(), { origin: 'https://evil.example' }), e2); check('W9 다른 사이트 Origin → 403', r.status === 403); const r2 = await app.fetch(post('/api/lt/v1/submit', payload(), { origin: BASE }), e2); check('W9 같은 사이트 Origin → 200', r2.status === 200); }
  // W8b · W9b (ChatGPT LT-R2 1차 수정 2 · 참고 2): hostname · Origin 닫힘 방식
  { const e2 = ENV0(); TS.hostname = undefined; const r = await app.fetch(post('/api/lt/v1/submit', payload()), e2); TS.hostname = 'lifeindunmanchu.augusti.workers.dev';
    check('W8b siteverify 응답에 hostname 없음 → 403, 저장 0', r.status === 403 && (await rows(e2)).length === 0); }
  { const e2 = ENV0(); const r = await app.fetch(post('/api/lt/v1/submit', payload()), e2); check('W8b 정상 hostname → 200, 저장 1', r.status === 200 && (await rows(e2)).length === 1); }
  { const e2 = ENV0(); e2.ALLOWED_HOSTS = ''; const r = await app.fetch(post('/api/lt/v1/submit', payload()), e2); check('W8b 허용 목록 비어 있음 → 403(전부 거부), 저장 0', r.status === 403 && (await rows(e2)).length === 0); }
  { const e2 = ENV0(); const n0 = TS.calls.length; const r = await app.fetch(post('/api/lt/v1/submit', payload(), { origin: null }), e2);
    check('W9b Origin 누락 submit → 403 origin, 저장 0, siteverify 부르지 않음', r.status === 403 && (await r.json()).error === 'origin' && (await rows(e2)).length === 0 && TS.calls.length === n0); }
  { const e2 = ENV0(); const p = payload(); await app.fetch(post('/api/lt/v1/submit', p), e2); const r = await app.fetch(post('/api/lt/v1/delete', { id: p.id, del: p.del }, { origin: null }), e2);
    check('W9b Origin 누락 delete → 403, 기록 그대로', r.status === 403 && (await rows(e2)).length === 1); }
  // W10 삭제
  { const r = await app.fetch(post('/api/lt/v1/delete', { id: p1.id, del: hex(32) }), env); const j = await r.json(); check('W10 틀린 삭제 코드 → 같은 {ok:true}, 기록 그대로', j.ok === true && (await rows(env)).length === 1); }
  { const r = await app.fetch(post('/api/lt/v1/delete', { id: p1.id, del: p1.del }), env); const j = await r.json(); const t = (await env.DB.prepare('SELECT * FROM tombstones').all()).results;
    check('W10 맞는 삭제 코드 → {ok:true}, 기록 삭제 · 묘비 1건', j.ok === true && (await rows(env)).length === 0 && t.length === 1);
    check('W10b 묘비는 SHA-256(번호)만 · 원본 번호는 묘비 표 어느 칸에도 없음', t[0].id_hash === await sha(p1.id) && !('id' in t[0]) && !JSON.stringify(t).includes(p1.id), Object.keys(t[0])); }
  { const r = await app.fetch(post('/api/lt/v1/submit', p1), env); const j = await r.json(); check('W10 지운 번호로 다시 보냄 → 같은 형식 응답, 저장 안 됨', j.ok === true && j.receipt === r1.receipt && (await rows(env)).length === 0); }
  { const r = await app.fetch(post('/api/lt/v1/delete', { id: p1.id, del: p1.del, extra: 1 }), env); check('W10 삭제 요청 모르는 키 → 400', r.status === 400); }
  // W11 내보내기
  { const r = await app.fetch(new Request(BASE + '/api/admin/export'), env); check('W11 내보내기 토큰 없음 → 401', r.status === 401); }
  { await app.fetch(post('/api/lt/v1/submit', payload({ seed: 777 })), env); const r = await app.fetch(new Request(BASE + '/api/admin/export', { headers: { authorization: 'Bearer admintoken-test' } }), env); const j = await r.json();
    check('W11 내보내기(토큰) → 기록 · 묘비, del_hash 칸은 내보내지 않음', r.status === 200 && j.lives.length === 1 && !('del_hash' in j.lives[0]) && j.tombstones.length === 1);
    check('W11b 내보내기 묘비에 원본 번호 없음(id_hash 만)', !JSON.stringify(j.tombstones).includes(p1.id) && j.tombstones[0].id_hash === await sha(p1.id) && !('id' in j.tombstones[0])); }
  { const r = await app.fetch(new Request(BASE + '/api/admin/export', { headers: { authorization: 'Bearer admintoken-tesX' } }), env); check('W11 틀린 토큰 → 401', r.status === 401); }
  // W12 하루 상한
  { const e2 = Object.assign(ENV0(), { DAILY_CAP: '2' }); const st = []; for (let k = 0; k < 3; k++) st.push((await app.fetch(post('/api/lt/v1/submit', payload({ seed: 1000 + k })), e2)).status); check('W12 하루 상한 2 → 세 번째 429', JSON.stringify(st) === '[200,200,429]', st); }
  // W14 경로
  { const r = await app.fetch(new Request(BASE + '/index.html'), env); check('W14 /api 밖은 정적 파일(ASSETS)로', (await r.text()) === 'ASSET /index.html'); }
  { const r = await app.fetch(new Request(BASE + '/api/nope'), env); check('W14 모르는 /api 경로 → 404', r.status === 404); }
  { const r = await app.fetch(new Request(BASE + '/api/lt/v1/submit'), env); check('W14 submit GET → 405', r.status === 405); }
  { const r = await app.fetch(new Request(BASE + '/api/lt/v1/status'), env); const j = await r.json(); check('W14 status: 받는 중 · ruleset 목록(비밀값 노출 없음)', j.accepting === true && j.rulesets[0] === '602675e' && !JSON.stringify(j).includes('1x0000')); }
  // W16 서버 오류 숨김
  { const e2 = ENV0(); e2.DB = { prepare: () => { throw new Error('secret detail'); } }; const r = await app.fetch(post('/api/lt/v1/submit', payload()), e2); const t = await r.text(); check('W16 내부 오류 → 500 server, 내용 숨김', r.status === 500 && !t.includes('secret detail')); }
  // W15 소스 점검
  check('W15 Worker 소스에 console.* 없음(본문 로그 남기지 않음)', !/console\./.test(src));
  check('W15 Worker 소스가 IP · User-Agent 헤더를 읽지 않음', !/cf-connecting-ip|x-forwarded-for|user-agent|request\.cf/i.test(src));
  check('W15 시험 중 siteverify 흉내 밖으로 나가려 한 요청 0', !TS.other, { siteverify: TS.calls.length, other: TS.other || 0 });
  globalThis.fetch = realFetch;
  console.log(`\n결과: ${total - fail}/${total} 통과`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
