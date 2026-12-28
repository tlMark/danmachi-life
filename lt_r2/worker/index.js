// LT-R2 실제 플레이 기록(익명) 받는 Worker — 설계 D-LT_REAL_PLAY_LIFE_TABLE r6 §3 · §4 · §5.1 · §6 · §8.3a.
// 배포 설정(wrangler)은 저장소 루트에 두지 않는다: lt_r2/wrangler.example.jsonc 는 예시일 뿐이고, 실제 연결 · 배포는 루카 승인 뒤(사전 승인 게이트).
// 경로: /api/lt/v1/submit (POST) · /api/lt/v1/delete (POST) · /api/lt/v1/status (GET) · /api/admin/export (GET, 비밀 토큰). 나머지 /api/* 는 404, 그 밖은 정적 파일(env.ASSETS).
// 저장하지 않는 것: 접속 주소 · 브라우저 정보 · 이름 · 시각(초) · 요청 본문 로그. 로그 출력 함수를 쓰지 않는다.
// 응답 통일: 접수 · 중복 · 삭제된 번호 · 같은 시드 중복은 모두 같은 {ok:true, receipt} 를 돌려준다(저장 여부를 밖에서 알 수 없게).

import { handleHall } from './hall.js';

const MAX_BODY = 262144;            // 256 KiB
const MAX_INPUTS = 20000;
const INPUT_KEYS = new Set(['t', 'i', 'n', 'l', 'r', 'a', 'ad', 'ac', 'h', 'kb', 'tid', 'tk', 'sc', 'v', 'via', 'k', 'as', 'fk', 'dev']);
const INPUT_TYPES = new Set(['c', 'a', 'f', 'p', 'z', 's', 'd']);
const TOP_KEYS = new Set(['v', 'id', 'del', 'build', 'ruleset', 'seed', 'seedMode', 'settings', 'inputs', 'endDigest', 'fullDigest', 'rng', 'death', 'race', 'sex', 'ts']);
const SETTING_KEYS = new Set(['reflect', 'heavySoft', 'heavySkip', 'w14', 'origin', 'auto', 'hint', 'speed', 'flow']);
const DEATH_KEYS = new Set(['kind', 'cat', 'place', 'age', 'phase', 'maxLevel', 'career', 'group', 'deep', 'evId']);
const HEX = n => new RegExp(`^[0-9a-f]{${n}}$`);
const isHex32 = s => typeof s === 'string' && HEX(32).test(s);
const shortStr = (s, n) => typeof s === 'string' && s.length <= n && !/[\u0000-\u001f\u007f]/.test(s);
const intIn = (x, lo, hi) => Number.isSafeInteger(x) && x >= lo && x <= hi;
const nullOr = (x, f) => x === null || f(x);

const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const today = () => new Date().toISOString().slice(0, 10);
async function sha256hex(text) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function safeEqual(a, b) {   // 길이 · 내용 비교(짧은 쪽 조기 종료 없이)
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
const list = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);

// 재연 묶음 검사(v ~ rng). 통계 접수와 명예의 전당(hall.js)이 함께 쓴다
export function validateReplayPart(p) {
  if (p.v !== 1) return 'v';
  if (!isHex32(p.id) || !isHex32(p.del)) return 'id';
  if (!shortStr(p.build, 12) || !HEX(12).test(p.build)) return 'build';
  if (!shortStr(p.ruleset, 16) || !/^[0-9a-z_]+$/.test(p.ruleset)) return 'ruleset';
  if (!intIn(p.seed, 0, 0xFFFFFFFF)) return 'seed';
  if (!['random', 'typed', 'again'].includes(p.seedMode)) return 'seedMode';
  if (!p.settings || typeof p.settings !== 'object' || Array.isArray(p.settings)) return 'settings';
  for (const [k, v] of Object.entries(p.settings)) { if (!SETTING_KEYS.has(k)) return 'settings:' + k; if (!(v === null || typeof v === 'boolean' || shortStr(v, 24))) return 'settings:' + k; }
  if (!Array.isArray(p.inputs) || p.inputs.length > MAX_INPUTS) return 'inputs';
  for (const e of p.inputs) {
    if (!e || typeof e !== 'object' || Array.isArray(e) || !INPUT_TYPES.has(e.t)) return 'input';
    for (const [k, v] of Object.entries(e)) {
      if (!INPUT_KEYS.has(k)) return 'input:' + k;
      if (!(v === null || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e9) || shortStr(v, k === 'l' ? 120 : 24))) return 'input:' + k;
    }
  }
  if (!shortStr(p.endDigest, 16) || !shortStr(p.fullDigest, 16)) return 'digest';
  if (!intIn(p.rng, 0, 1e9)) return 'rng';
  return null;
}

// ── 형식 검사(모르는 키 · 큰 값 거부). 통과하면 null, 아니면 이유 문자열 ──
export function validateSubmission(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return 'body';
  for (const k of Object.keys(p)) if (!TOP_KEYS.has(k)) return 'key:' + k;
  const bad = validateReplayPart(p); if (bad) return bad;
  const d = p.death;
  if (!d || typeof d !== 'object' || Array.isArray(d)) return 'death';
  for (const k of Object.keys(d)) if (!DEATH_KEYS.has(k)) return 'death:' + k;
  if (!shortStr(d.kind, 16) || !shortStr(d.cat, 16) || !shortStr(d.place, 24) || !shortStr(d.group, 24)) return 'death';
  if (!intIn(d.age, 0, 100000) || !intIn(d.phase, 0, 100000) || !intIn(d.maxLevel, 0, 20) || !nullOr(d.career, x => intIn(x, 0, 100000)) || !intIn(d.deep, 0, 1000) || !nullOr(d.evId, x => shortStr(x, 48))) return 'death';
  if (!shortStr(p.race, 24) || !nullOr(p.sex, x => shortStr(x, 16))) return 'race';
  if (!shortStr(p.ts, 2048) || !p.ts) return 'ts';
  return null;
}

async function verifyTurnstile(env, token, hostname) {
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: token }),   // remoteip 는 보내지 않는다(IP 를 다루지 않음)
  });
  if (!r.ok) return false;
  const v = await r.json().catch(() => null);
  if (!v || v.success !== true) return false;
  const allowed = list(env.ALLOWED_HOSTS);   // 닫힘 방식: 허용 목록이 비었거나 hostname 이 없거나 다르면 거부
  return allowed.length > 0 && typeof v.hostname === 'string' && allowed.includes(v.hostname);
}

function originOk(env, request) {   // 같은 사이트에서 온 요청만. 브라우저는 POST 에 Origin 을 늘 붙이므로 없으면 거부(닫힘 방식)
  const o = request.headers.get('origin'); if (!o) return false;
  try { return list(env.ALLOWED_HOSTS).includes(new URL(o).hostname); } catch (_) { return false; }
}

async function readJson(request) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_BODY) return { err: 'size' };
  const text = await request.text();
  if (text.length > MAX_BODY) return { err: 'size' };
  try { return { body: JSON.parse(text) }; } catch (_) { return { err: 'json' }; }
}

export async function handleSubmit(request, env) {
  if (!env.TURNSTILE_SECRET || !env.DB) return json({ ok: false, error: 'not_configured' }, 503);
  if (!originOk(env, request)) return json({ ok: false, error: 'origin' }, 403);
  const { body: p, err } = await readJson(request);
  if (err) return json({ ok: false, error: err }, err === 'size' ? 413 : 400);
  const bad = validateSubmission(p);
  if (bad) return json({ ok: false, error: 'invalid' }, 400);   // 어떤 칸이 틀렸는지는 밖에 알리지 않음
  if (!list(env.ACCEPT_RULESETS).includes(p.ruleset)) return json({ ok: false, error: 'ruleset' }, 409);
  if (!(await verifyTurnstile(env, p.ts, new URL(request.url).hostname))) return json({ ok: false, error: 'challenge' }, 403);
  const day = today(), cap = Number(env.DAILY_CAP || 5000);
  const cnt = await env.DB.prepare('INSERT INTO daily(day, n) VALUES (?1, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1 RETURNING n').bind(day).first();
  if (cnt && cnt.n > cap) return json({ ok: false, error: 'busy' }, 429);
  const receipt = (await sha256hex('r:' + p.id)).slice(0, 12);
  const tomb = await env.DB.prepare('SELECT 1 AS x FROM tombstones WHERE id_hash = ?1').bind(await sha256hex(p.id)).first();   // 묘비는 번호의 SHA-256 만(§8.3a)
  if (!tomb) {
    const d = p.death;
    await env.DB.prepare(`INSERT INTO lives (id, del_hash, day, v, build, ruleset, seed, seed_mode, settings, inputs, end_digest, full_digest, rng,
        race, sex, grp, kind, cat, place, age, phase, max_level, career, deep, ev_id)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23, ?24, ?25)
        ON CONFLICT DO NOTHING`)
      .bind(p.id, await sha256hex(p.del), day, p.v, p.build, p.ruleset, p.seed, p.seedMode, JSON.stringify(p.settings), JSON.stringify(p.inputs), p.endDigest, p.fullDigest, p.rng,
        p.race, p.sex, d.group, d.kind, d.cat, d.place, d.age, d.phase, d.maxLevel, d.career, d.deep, d.evId).run();
  }
  return json({ ok: true, receipt });
}

export async function handleDelete(request, env) {
  if (!env.DB) return json({ ok: false, error: 'not_configured' }, 503);
  if (!originOk(env, request)) return json({ ok: false, error: 'origin' }, 403);
  const { body: p, err } = await readJson(request);
  if (err || !p || !isHex32(p.id) || !isHex32(p.del) || Object.keys(p).some(k => k !== 'id' && k !== 'del')) return json({ ok: false, error: 'invalid' }, 400);
  const h = await sha256hex(p.del);
  const row = await env.DB.prepare('SELECT del_hash FROM lives WHERE id = ?1').bind(p.id).first();
  if (row && safeEqual(row.del_hash, h)) {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM lives WHERE id = ?1').bind(p.id),
      env.DB.prepare('INSERT INTO tombstones(id_hash, day) VALUES (?1, ?2) ON CONFLICT DO NOTHING').bind(await sha256hex(p.id), today()),
    ]);
  }
  return json({ ok: true });   // 지웠든 없든 같은 응답
}

export async function handleExport(request, env) {
  const auth = request.headers.get('authorization') || '';
  if (!env.ADMIN_TOKEN || !safeEqual(auth, 'Bearer ' + env.ADMIN_TOKEN)) return json({ ok: false, error: 'auth' }, 401);
  const { results } = await env.DB.prepare(`SELECT id, day, v, build, ruleset, seed, seed_mode, settings, inputs, end_digest, full_digest, rng,
      race, sex, grp, kind, cat, place, age, phase, max_level, career, deep, ev_id, verify, verified_day FROM lives ORDER BY day, id`).all();
  const tomb = (await env.DB.prepare('SELECT id_hash, day FROM tombstones ORDER BY day, id_hash').all()).results;   // 원본 번호는 저장 · 내보내기 모두 없음
  return json({ ok: true, lives: results, tombstones: tomb });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', { status: 404 });
    try {
      if (url.pathname === '/api/lt/v1/submit') return request.method === 'POST' ? await handleSubmit(request, env) : json({ ok: false, error: 'method' }, 405);
      if (url.pathname === '/api/lt/v1/delete') return request.method === 'POST' ? await handleDelete(request, env) : json({ ok: false, error: 'method' }, 405);
      if (url.pathname === '/api/lt/v1/status') return json({ ok: true, accepting: !!(env.TURNSTILE_SECRET && env.DB), rulesets: list(env.ACCEPT_RULESETS) });
      if (url.pathname.startsWith('/api/hf/v1/') || url.pathname.startsWith('/api/admin/hf/')) return await handleHall(request, env, url, { json, readJson, originOk, verifyTurnstile, validateReplayPart, sha256hex, safeEqual, isHex32, list, today });   // 명예의 전당(HALL_ENABLED 없으면 404)
      if (url.pathname === '/api/admin/export') return request.method === 'GET' ? await handleExport(request, env) : json({ ok: false, error: 'method' }, 405);
      return json({ ok: false, error: 'not_found' }, 404);
    } catch (_) {
      return json({ ok: false, error: 'server' }, 500);   // 내부 오류 내용은 밖에 알리지 않음
    }
  },
};
