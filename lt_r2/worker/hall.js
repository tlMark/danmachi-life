// 명예의 전당 서버(설계 docs/f1d4a/D-HALL_OF_FAME_r1.md §3~§5 · r2). LT-R2 Worker 위에 표 둘(hall · hall_reports)만 더한다. lives 표는 건드리지 않는다.
// 관문: env.HALL_ENABLED === '1' 일 때만 받는다. 값이 없으면(지금 배포 설정) 모든 경로가 404 disabled — 표가 없어도 안전하다.
// 경로: /api/hf/v1/submit · delete · report (POST), list · replay (GET) · /api/admin/hf/export (GET) · /api/admin/hf/decide (POST, 비밀 토큰).
// 공개 조건: 재연 검증 통과(verify = 'ok') 그리고 숨김 아님(hidden = 0). 이름은 name_state = 'ok' 일 때만 내보낸다(직접 쓴 이름은 운영자 확인 뒤).
// 저장하지 않는 것: 접속 주소 · 브라우저 정보 · 시각(초). 전송 번호(id)는 밖에 내보내지 않고, 목록에는 해시로 만든 공개 번호(pid)만 쓴다.

const REPORT_HIDE = 3;      // 신고가 이만큼 모이면 운영자가 볼 때까지 자동 숨김(운영자가 '문제없음'으로 확인한 기록은 다시 자동으로 숨기지 않음)
const PAGE = 20, MAX_AT = 1000;
const TOP = new Set(['v', 'id', 'del', 'build', 'ruleset', 'seed', 'seedMode', 'settings', 'inputs', 'endDigest', 'fullDigest', 'rng', 'card', 'name', 'ts']);
const REASONS = new Set(['name', 'privacy', 'other']);
const HIDDEN_CHARS = /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u2028-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0]/;

const int = (x, lo, hi) => Number.isSafeInteger(x) && x >= lo && x <= hi;
const str = (s, n) => typeof s === 'string' && s.length <= n && !/[\u0000-\u001f\u007f]/.test(s);
const orNull = f => x => x === null || f(x);
const strs = (n, len = 80) => a => Array.isArray(a) && a.length <= n && a.every(x => str(x, len));
const LEVEL_KINDS = new Set(['falna', 'falna_again', 'levelup']);
const CARD = {   // core/hall.js cardOf 가 만드는 칸 전부. 모르는 칸 · 빠진 칸은 거부
  v: x => x === 1, origin: x => str(x, 60), originId: orNull(x => str(x, 32)), bornChosen: x => typeof x === 'boolean', race: x => str(x, 60), raceId: orNull(x => str(x, 32)),
  gender: orNull(x => str(x, 8)), talent: x => str(x, 60), talentId: orNull(x => str(x, 32)), temperament: orNull(x => str(x, 24)), familia: orNull(x => str(x, 60)), job: x => str(x, 60), extra: strs(4),
  maxLevel: x => int(x, 0, 20), levels: a => Array.isArray(a) && a.length <= 24 && a.every(l => Array.isArray(l) && l.length === 4 && int(l[0], 0, 100000) && LEVEL_KINDS.has(l[1]) && orNull(x => int(x, 0, 20))(l[2]) && orNull(x => int(x, 0, 20))(l[3])),
  abil: orNull(a => Array.isArray(a) && a.length === 5 && a.every(x => int(x, 0, 1e7))), dev: strs(12), magic: strs(3), skill: strs(3),
  age: x => int(x, 0, 100000), phase: x => int(x, 0, 100000), cause: x => str(x, 80), texture: orNull(x => str(x, 40)), alias: orNull(x => str(x, 40)), milestones: strs(20, 48), feats: x => int(x, 0, 1e6), deep: x => int(x, 0, 1000),
};
export function validCard(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return false;
  const keys = Object.keys(c);
  return keys.length === Object.keys(CARD).length && keys.every(k => Object.hasOwn(CARD, k) && CARD[k](c[k]));
}
// 이름: 1~12자, 앞뒤 빈칸 · 보이지 않는 글자 · 방향 바꿈 글자 거부. 금칙어 목록은 저장소에 두지 않고 비밀값 HF_BANNED(쉼표 구분)로 받는다
export function nameOk(name, banned) {
  if (!str(name, 12) || !name || name !== name.trim() || HIDDEN_CHARS.test(name)) return false;
  const flat = name.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return !banned.some(w => { const b = w.normalize('NFKC').toLowerCase(); return b && flat.includes(b); });
}
const BOARDS = {   // 정렬은 이 표에 적힌 것만(요청 글자를 SQL 에 넣지 않음)
  recent: ['', 'day DESC, pid'], age: ['', 'age DESC, pid'], level: ['AND max_level >= 1', 'max_level DESC, age, pid'], deep: ['AND deep >= 1', 'deep DESC, age, pid'],
  hero: ['AND hero = 1', 'max_level DESC, age DESC, pid'], feats: ['AND feats >= 1', 'feats DESC, age, pid'], fast2: ['AND lv2_age IS NOT NULL', 'lv2_age, pid'], notalent: ['AND no_talent = 1 AND max_level >= 1', 'max_level DESC, age, pid'],
};
const PUBLIC = "verify = 'ok' AND hidden = 0";

// h: index.js 의 공용 도구 { json, readJson, originOk, verifyTurnstile, validateReplayPart, sha256hex, safeEqual, isHex32, list, today }
export async function handleHall(request, env, url, h) {
  const { json } = h, admin = url.pathname.startsWith('/api/admin/hf/');
  if (admin && (!env.ADMIN_TOKEN || !h.safeEqual(request.headers.get('authorization') || '', 'Bearer ' + env.ADMIN_TOKEN))) return json({ ok: false, error: 'auth' }, 401);
  if (env.HALL_ENABLED !== '1') return json({ ok: false, error: 'disabled' }, 404);
  if (!env.DB || !env.TURNSTILE_SECRET) return json({ ok: false, error: 'not_configured' }, 503);
  const name = url.pathname.slice(admin ? '/api/admin/hf/'.length : '/api/hf/v1/'.length);
  const route = (admin ? { export: ['GET', adminExport], decide: ['POST', adminDecide] } : { submit: ['POST', submit], delete: ['POST', remove], report: ['POST', report], list: ['GET', listPublic], replay: ['GET', replay] });
  if (!Object.hasOwn(route, name)) return json({ ok: false, error: 'not_found' }, 404);
  const [method, fn] = route[name];
  if (request.method !== method) return json({ ok: false, error: 'method' }, 405);
  if (method === 'GET') return fn(env, url, h);
  if (!admin && !h.originOk(env, request)) return json({ ok: false, error: 'origin' }, 403);
  const { body, err } = await h.readJson(request);
  if (err) return json({ ok: false, error: err }, err === 'size' ? 413 : 400);
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ ok: false, error: 'invalid' }, 400);
  return fn(env, url, h, body);
}

async function underCap(env, h, kind) {   // 하루 상한(통계 접수와 따로 셈)
  const r = await env.DB.prepare('INSERT INTO daily(day, n) VALUES (?1, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1 RETURNING n').bind(`${kind}:${h.today()}`).first();
  return !r || r.n <= Number(env.HALL_DAILY_CAP || 500);
}

async function submit(env, url, h, p) {
  const { json } = h;
  if (Object.keys(p).some(k => !TOP.has(k)) || h.validateReplayPart(p) || !validCard(p.card) || !str(p.ts, 2048) || !p.ts) return json({ ok: false, error: 'invalid' }, 400);
  if (p.name !== null && !nameOk(p.name, h.list(env.HF_BANNED))) return json({ ok: false, error: 'name' }, 400);
  if (!h.list(env.ACCEPT_RULESETS).includes(p.ruleset)) return json({ ok: false, error: 'ruleset' }, 409);
  if (!(await h.verifyTurnstile(env, p.ts))) return json({ ok: false, error: 'challenge' }, 403);
  if (!(await underCap(env, h, 'hf'))) return json({ ok: false, error: 'busy' }, 429);
  const c = p.card, two = c.levels.find(l => l[1] === 'levelup' && l[3] === 2), pid = (await h.sha256hex('hf:' + p.id)).slice(0, 16);
  const r = await env.DB.prepare(`INSERT INTO hall (id, pid, del_hash, day, build, ruleset, seed, seed_mode, settings, inputs, end_digest, full_digest, rng, card, name, name_state,
      age, max_level, deep, feats, hero, lv2_age, no_talent)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23) ON CONFLICT DO NOTHING`)
    .bind(p.id, pid, await h.sha256hex(p.del), h.today(), p.build, p.ruleset, p.seed, p.seedMode, JSON.stringify(p.settings), JSON.stringify(p.inputs), p.endDigest, p.fullDigest, p.rng, JSON.stringify(c), p.name, p.name === null ? 'none' : 'pending',
      c.age, c.maxLevel, c.deep, c.feats, c.milestones.includes('hero') ? 1 : 0, two ? two[0] : null, c.talentId === 'none' ? 1 : 0).run();
  if (!r.meta.changes) return json({ ok: false, error: 'duplicate' }, 409);
  return json({ ok: true, receipt: pid.slice(0, 12) });
}

async function remove(env, url, h, p) {
  const { json } = h;
  if (!h.isHex32(p.id) || !h.isHex32(p.del) || Object.keys(p).length !== 2) return json({ ok: false, error: 'invalid' }, 400);
  const row = await env.DB.prepare('SELECT pid, del_hash FROM hall WHERE id = ?1').bind(p.id).first();
  if (row && h.safeEqual(row.del_hash, await h.sha256hex(p.del))) await drop(env, row.pid);
  return json({ ok: true });   // 지웠든 없든 같은 응답
}
const drop = (env, pid) => env.DB.batch([env.DB.prepare('DELETE FROM hall WHERE pid = ?1').bind(pid), env.DB.prepare('DELETE FROM hall_reports WHERE pid = ?1').bind(pid)]);

async function report(env, url, h, p) {
  const { json } = h;
  if (!/^[0-9a-f]{16}$/.test(String(p.pid)) || !REASONS.has(p.reason) || !str(p.ts, 2048) || !p.ts || Object.keys(p).length !== 3) return json({ ok: false, error: 'invalid' }, 400);
  if (!(await h.verifyTurnstile(env, p.ts))) return json({ ok: false, error: 'challenge' }, 403);
  if (!(await underCap(env, h, 'hfr'))) return json({ ok: false, error: 'busy' }, 429);
  const row = await env.DB.prepare(`SELECT pid FROM hall WHERE pid = ?1 AND ${PUBLIC}`).bind(p.pid).first();
  if (row) await env.DB.batch([
    env.DB.prepare('INSERT INTO hall_reports(pid, reason, day) VALUES (?1, ?2, ?3)').bind(p.pid, p.reason, h.today()),
    env.DB.prepare('UPDATE hall SET hidden = 1 WHERE pid = ?1 AND reviewed = 0 AND (SELECT COUNT(*) FROM hall_reports WHERE pid = ?1) >= ?2').bind(p.pid, REPORT_HIDE),
  ]);
  return json({ ok: true });
}

async function listPublic(env, url, h) {
  const q = url.searchParams, board = q.get('board') || 'recent', era = q.get('era') || 'now', at = Number(q.get('at') || 0);
  if (!Object.hasOwn(BOARDS, board) || !['now', 'old'].includes(era) || !int(at, 0, MAX_AT)) return h.json({ ok: false, error: 'invalid' }, 400);
  const now = h.list(env.ACCEPT_RULESETS), [cond, order] = BOARDS[board], marks = now.map((_, i) => `?${i + 3}`).join(', ');
  const { results } = await env.DB.prepare(`SELECT pid, name, name_state, day, ruleset, seed, card FROM hall WHERE ${PUBLIC} AND ruleset ${era === 'now' ? 'IN' : 'NOT IN'} (${marks || 'NULL'}) ${cond} ORDER BY ${order} LIMIT ?1 OFFSET ?2`).bind(PAGE + 1, at, ...now).all();
  return h.json({ ok: true, more: results.length > PAGE && at + PAGE <= MAX_AT, items: results.slice(0, PAGE).map(r => ({ pid: r.pid, name: r.name_state === 'ok' ? r.name : null, day: r.day, ruleset: r.ruleset, seed: r.seed, card: JSON.parse(r.card) })) });
}

async function replay(env, url, h) {
  const pid = url.searchParams.get('pid') || '';
  const r = /^[0-9a-f]{16}$/.test(pid) ? await env.DB.prepare(`SELECT ruleset, seed, settings, inputs, end_digest, full_digest FROM hall WHERE pid = ?1 AND ${PUBLIC}`).bind(pid).first() : null;
  if (!r) return h.json({ ok: false, error: 'not_found' }, 404);
  return h.json({ ok: true, record: { ruleset: r.ruleset, seed: r.seed, settings: JSON.parse(r.settings), inputs: JSON.parse(r.inputs), endDigest: r.end_digest, fullDigest: r.full_digest } });
}

// 운영자: 재연 검증기(lt_r2/hall_verify.js)와 이름 · 신고 확인이 쓴다. 전송 번호 · 삭제 코드 해시는 내보내지 않는다
async function adminExport(env, url, h) {
  const todo = url.searchParams.get('all') === '1' ? '' : "WHERE verify = 'pending' OR (verify = 'ok' AND name_state = 'pending') OR (hidden = 1 AND reviewed = 0)";
  const { results } = await env.DB.prepare(`SELECT pid, day, build, ruleset, seed, seed_mode, settings, inputs, end_digest, full_digest, rng, card, name, name_state, verify, hidden, reviewed,
      (SELECT COUNT(*) FROM hall_reports r WHERE r.pid = hall.pid) AS reports FROM hall ${todo} ORDER BY day, pid LIMIT 200`).all();
  return h.json({ ok: true, records: results });
}
const DECIDE = {
  verify_ok: "UPDATE hall SET verify = 'ok' WHERE pid = ?1 AND verify = 'pending'",
  name_ok: "UPDATE hall SET name_state = 'ok' WHERE pid = ?1 AND name IS NOT NULL", name_no: "UPDATE hall SET name = NULL, name_state = 'none' WHERE pid = ?1",
  hide: 'UPDATE hall SET hidden = 1, reviewed = 1 WHERE pid = ?1', show: 'UPDATE hall SET hidden = 0, reviewed = 1 WHERE pid = ?1',
};
async function adminDecide(env, url, h, p) {
  if (!/^[0-9a-f]{16}$/.test(String(p.pid)) || Object.keys(p).length !== 2) return h.json({ ok: false, error: 'invalid' }, 400);
  if (p.action === 'remove') { await drop(env, p.pid); return h.json({ ok: true }); }   // 검증 실패 · 내려야 하는 기록
  if (!Object.hasOwn(DECIDE, String(p.action))) return h.json({ ok: false, error: 'invalid' }, 400);
  const r = await env.DB.prepare(DECIDE[p.action]).bind(p.pid).run();
  return h.json({ ok: true, changed: r.meta.changes });
}
