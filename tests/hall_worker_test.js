// 명예의 전당 Worker 시험(Node, Mock D1 = node:sqlite, siteverify 흉내). 실제 Cloudflare 는 쓰지 않는다.
// 사용: node tests/hall_worker_test.js (실패 1건 이상이면 종료 코드 1)
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { fakeD1 } = require('./lib/fake_d1');
const DIR = path.join(__dirname, '..', 'lt_r2', 'worker'), HOST = 'https://lifeindunmanchu.augusti.workers.dev';
let total = 0, fail = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && note !== undefined ? '  | ' + JSON.stringify(note) : ''}`); };
globalThis.fetch = async (u, init) => { if (String(u) !== 'https://challenges.cloudflare.com/turnstile/v0/siteverify') throw new Error('바깥 요청 금지 ' + u); return new Response(JSON.stringify({ success: JSON.parse(init.body).response === 'good', hostname: 'lifeindunmanchu.augusti.workers.dev' })); };
const hex = n => [...crypto.getRandomValues(new Uint8Array(n / 2))].map(x => x.toString(16).padStart(2, '0')).join('');
let seq = 0;
const card = (o = {}) => ({ v: 1, origin: '오라리오', originId: 'orario', bornChosen: false, race: '휴먼', raceId: 'human', gender: '여성', talent: '무재능', talentId: 'none', temperament: null, familia: null, job: '모험자', extra: [], maxLevel: 2, levels: [[14, 'falna', null, 1], [20, 'levelup', 1, 2]], abil: [1, 2, 3, 4, 5], dev: [], magic: [], skill: [], age: 60, phase: 60, cause: '천수', texture: null, alias: null, milestones: [], feats: 1, deep: 12, ...o });
const body = (o = {}) => ({ v: 1, id: hex(32), del: hex(32), build: 'abcdef012345', ruleset: '602675e', seed: 1, seedMode: 'random', settings: { reflect: true }, inputs: [{ t: 'c', i: 0, n: 1, l: '다음 해로', r: 1 }], endDigest: 'aa', fullDigest: (++seq).toString(16), rng: 9, card: card(), name: null, ts: 'good', ...o });
(async () => {
  const W = (await import(pathToFileURL(path.join(DIR, 'index.js')).href)).default;
  const mk = (o = {}) => { const DB = fakeD1(path.join(DIR, 'schema.sql')); DB._raw.exec(fs.readFileSync(path.join(DIR, 'hall_schema.sql'), 'utf8')); return { DB, HALL_ENABLED: '1', TURNSTILE_SECRET: 's', ADMIN_TOKEN: 'adm', ACCEPT_RULESETS: '602675e', ALLOWED_HOSTS: 'lifeindunmanchu.augusti.workers.dev', HF_BANNED: '금칙어, BadWord', ...o }; };
  const call = async (env, method, p, b, headers = { origin: HOST }) => { const r = await W.fetch(new Request(HOST + p, { method, headers, body: b === undefined ? undefined : JSON.stringify(b) }), env); return { s: r.status, j: await r.json() }; };
  const post = (env, p, b, h) => call(env, 'POST', '/api/hf/v1/' + p, b, h), list = async (env, q = '') => (await call(env, 'GET', '/api/hf/v1/list?' + q)).j, decide = (env, pid, action) => call(env, 'POST', '/api/admin/hf/decide', { pid, action }, { authorization: 'Bearer adm' });
  const rows = env => env.DB._raw.prepare('SELECT * FROM hall').all();
  let env = mk();
  check('A1 콘솔용 표 만들기 글 = 설명 있는 글(같은 표 · 색인)', (() => { const dump = f => { const d = fakeD1(path.join(DIR, 'schema.sql'))._raw; d.exec(fs.readFileSync(path.join(DIR, f), 'utf8')); return JSON.stringify(['hall', 'hall_reports'].map(t => d.prepare(`PRAGMA table_info(${t})`).all()).concat(d.prepare("SELECT name FROM sqlite_master WHERE type = 'index' ORDER BY name").all())); }; return dump('hall_schema.sql') === dump('hall_schema_console.sql') && !fs.readFileSync(path.join(DIR, 'hall_schema_console.sql'), 'utf8').includes('--'); })());
  for (const [n, e] of [['값 없음', undefined], ['0', '0'], ['true', 'true']]) check(`A2 HALL_ENABLED ${n} → 404 · 저장 0`, (await post(mk({ HALL_ENABLED: e }), 'submit', body())).s === 404);
  check('A3 표가 없는 지금 배포(관문 없음)에서도 통계 상태 응답 그대로', (await call({ DB: fakeD1(path.join(DIR, 'schema.sql')), TURNSTILE_SECRET: 's', ACCEPT_RULESETS: '602675e' }, 'GET', '/api/lt/v1/status')).j.accepting === true);
  const p1 = body(), r1 = await post(env, 'submit', p1); check('B1 접수 · 번호 12자리', r1.j.ok && /^[0-9a-f]{12}$/.test(r1.j.receipt), r1);
  check('B2 같은 생애 다시 → duplicate', (await post(env, 'submit', body({ fullDigest: p1.fullDigest }))).j.error === 'duplicate');
  check('B3 같은 시드 · 다른 선택(지문 다름)은 따로 받음', (await post(env, 'submit', body())).j.ok);
  for (const [n, o] of [['모르는 칸', { x: 1 }], ['카드 모르는 칸', { card: { ...card(), html: '<b>' } }], ['카드 빠진 칸', { card: (() => { const c = card(); delete c.cause; return c; })() }], ['카드 긴 글', { card: card({ cause: 'ㄱ'.repeat(81) }) }], ['__proto__ 칸', { card: JSON.parse('{"__proto__":1}') }], ['레벨 글자', { card: card({ maxLevel: '9' }) }], ['입력 형식', { inputs: [{ t: 'q' }] }], ['토큰 없음', { ts: '' }], ['이름 빠짐', { name: undefined }]]) { const n0 = rows(env).length, r = await post(env, 'submit', body(o)); check(`B4 거부: ${n}`, (r.s === 400) && rows(env).length === n0, r); }
  for (const nm of ['금칙어', '금 칙.어', 'ＢＡＤword', 'a\u200bb', '\u202eabc', ' 앞칸', '', '열세글자가넘는이름입니다요', '줄\n바꿈', 'ㅤ']) check(`B5 이름 거부: ${JSON.stringify(nm)}`, (await post(env, 'submit', body({ name: nm }))).j.error === 'name');
  check('B6 규칙이 다른 판 → 409', (await post(env, 'submit', body({ ruleset: 'old' }))).s === 409); check('B7 사람 확인 실패 → 403', (await post(env, 'submit', body({ ts: 'bad' }))).s === 403);
  check('B8 다른 사이트 · Origin 없음 → 403', (await post(env, 'submit', body(), { origin: 'https://evil.example' })).s === 403 && (await post(env, 'submit', body(), {})).s === 403);
  { const e = mk({ HALL_DAILY_CAP: '2' }); await post(e, 'submit', body()); await post(e, 'submit', body()); check('B9 하루 상한 → 429 · 통계 접수 수와 따로', (await post(e, 'submit', body())).s === 429 && e.DB._raw.prepare("SELECT COUNT(*) n FROM daily WHERE day LIKE '2%'").get().n === 0); }
  // 공개 조건
  env = mk(); const mkRow = async (o, c) => { await post(env, 'submit', body({ ...o, card: card(c) })); return env.DB._raw.prepare('SELECT pid FROM hall ORDER BY rowid DESC LIMIT 1').get().pid; };
  const a = await mkRow({ name: '아이즈스타' }, { age: 90, maxLevel: 3, deep: 5, feats: 9 }), b = await mkRow({}, { age: 30, maxLevel: 7, talentId: 'liaris', deep: 40, feats: 2, milestones: ['hero'], levels: [[12, 'levelup', 1, 2]] }), c = await mkRow({}, { age: 50, maxLevel: 0, deep: 0, feats: 0, levels: [], abil: null });
  check('C1 검증 전 목록 0 · 다시 보기 404 · 신고해도 쌓이지 않음', (await list(env)).items.length === 0 && (await call(env, 'GET', '/api/hf/v1/replay?pid=' + a)).s === 404 && (await post(env, 'report', { pid: a, reason: 'name', ts: 'good' })).j.ok && env.DB._raw.prepare('SELECT COUNT(*) n FROM hall_reports').get().n === 0);
  for (const x of [a, b, c]) await decide(env, x, 'verify_ok');
  let l = await list(env); check('C2 검증 뒤 3건 · 이름은 승인 전 null · 전송 번호 · 해시 · 이름 상태가 응답에 없음', l.items.length === 3 && l.items.every(x => x.name === null && Object.keys(x).sort().join() === 'card,day,name,pid,ruleset,seed'));
  await decide(env, a, 'name_ok'); check('C3 이름 승인', (await list(env)).items.find(x => x.pid === a).name === '아이즈스타'); await decide(env, a, 'name_no'); check('C3a 이름 거절 → 저장된 이름도 지움', rows(env).find(x => x.pid === a).name === null);
  const order = async q => (await list(env, q)).items.map(x => ({ [a]: 'a', [b]: 'b', [c]: 'c' })[x.pid]).join('');
  for (const [k, want] of [['age', 'acb'], ['level', 'ba'], ['deep', 'ba'], ['hero', 'b'], ['feats', 'ab'], ['fast2', 'ba'], ['notalent', 'a']]) { const got = await order('board=' + k); check(`C4 분야 ${k} → ${want}`, got === want, got); }
  check('C5 모르는 분야 · 음수 자리 · SQL 글자 → 400', (await Promise.all(['board=x', 'at=-1', 'at=1e9', 'board=constructor', "era='%20OR%201"].map(q => call(env, 'GET', '/api/hf/v1/list?' + q)))).every(r => r.s === 400));
  { const e2 = { ...env, ACCEPT_RULESETS: 'new1,new2' }; check('C6 규칙이 바뀌면 이전 판으로 옮겨짐', (await list(e2)).items.length === 0 && (await list(e2, 'era=old')).items.length === 3 && (await list(env, 'era=old')).items.length === 0); }
  { const r = await call(env, 'GET', '/api/hf/v1/replay?pid=' + b); check('C7 다시 보기 자료: 재연에 필요한 칸만', Object.keys(r.j.record).sort().join() === 'endDigest,fullDigest,inputs,ruleset,seed,settings'); }
  // 신고
  const rep = () => post(env, 'report', { pid: b, reason: 'other', ts: 'good' }); await rep(); await rep(); check('D1 신고 2건: 아직 보임', (await list(env)).items.length === 3); await rep(); check('D2 신고 3건: 자동 숨김 · 다시 보기도 막힘', (await list(env)).items.length === 2 && (await call(env, 'GET', '/api/hf/v1/replay?pid=' + b)).s === 404);
  await decide(env, b, 'show'); await rep(); check('D3 운영자가 문제없음으로 확인하면 신고로 다시 숨지 않음', (await list(env)).items.length === 3); await decide(env, b, 'hide'); check('D4 운영자 숨김', (await list(env)).items.length === 2);
  check('D5 신고 이유 · 칸 검사', (await post(env, 'report', { pid: b, reason: 'x', ts: 'good' })).s === 400 && (await post(env, 'report', { pid: b, reason: 'name', ts: 'good', memo: '글' })).s === 400);
  // 운영자
  check('E1 비밀 토큰 없음 · 틀림 · 빈 설정 → 401', (await call(env, 'GET', '/api/admin/hf/export')).s === 401 && (await call(env, 'GET', '/api/admin/hf/export', undefined, { authorization: 'Bearer x' })).s === 401 && (await call({ ...env, ADMIN_TOKEN: '' }, 'GET', '/api/admin/hf/export', undefined, { authorization: 'Bearer ' })).s === 401);
  check('E2 모르는 결정 → 400', (await decide(env, a, 'constructor')).s === 400 && (await decide(env, 'zz', 'hide')).s === 400); await decide(env, c, 'remove'); check('E3 remove 는 기록을 지움', rows(env).every(x => x.pid !== c));
  // 삭제
  const d = body(); await post(env, 'submit', d); const n = rows(env).length; const wrong = await post(env, 'delete', { id: d.id, del: hex(32) }); check('F1 틀린 코드: 같은 응답 · 안 지움', wrong.j.ok && rows(env).length === n); await post(env, 'delete', { id: d.id, del: d.del }); check('F2 맞는 코드: 지움', rows(env).length === n - 1);
  check('G1 소스가 IP · User-Agent 를 읽지 않고 로그를 남기지 않음', !/cf-connecting-ip|x-forwarded|user-agent|request\.cf|console\./i.test(fs.readFileSync(path.join(DIR, 'hall.js'), 'utf8')));
  console.log(`\n결과: ${total - fail}/${total} 통과`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
