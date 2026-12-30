// LT-R3 재연 검증기(설계 D-LT_REAL_PLAY_LIFE_TABLE r7 §5.3 · §5.3a~g): 받은 기록을 그 기록의 게임판(build) 파일로 Chromium 에서 다시 돌려
// 끝 지문(endDigest · fullDigest · 난수 횟수)과 저장된 사망 기록 칸(무리 · 나이 · 분류 …)이 모두 같을 때만 'ok'(또는 'ok_reflect', 아래) 로 판정한다.
// 재연기는 재연 계약 v4(tests/lib/lt_replay_lib.js, LT-R1e · LT-R2 끝-끝 시험에서 쓴 것 그대로)를 file:// 로 쓴다.
// 개인정보: 기록 원문(id · 시드 · 입력 기록)은 화면 · 로그에 찍지 않는다. 표준 출력에는 판정별 건수만. 판정 목록(id → 판정)은 --out 파일에만 쓴다.
// 사용(모듈): const { verifyAll } = require('./lt_r3/verify'); await verifyAll(exportJson, { repo, ref, extraDirs, browser })
// 사용(명령): node lt_r3/verify.js --export export.json --out verdicts.json [--ref origin/main] [--extra-dir 폴더]... [--limit N]
// 이 파일은 게임 고유 운영 도구다(원작 무관). 게임 파일 · 사망 판정을 바꾸지 않는다.
'use strict';
const fs = require('fs'), path = require('path');
const { scanBuilds, materialize, buildIdOfDir } = require('./build_map');

const REPLAY_TIMEOUT_MS = 180000;
// 재연이 끝난 화면에서 읽는 값(저장된 칸과 대조). w15LastRecord 는 게임이 사망 때 만든 기록.
const PROBE = () => { const w = typeof w15LastRecord === 'function' ? w15LastRecord() : null; return { w: w ? { kind: w.kind, cat: w.cat, place: w.place, age: w.age, phase: w.phase, maxLevel: w.maxLevel, career: w.career, group: w.group, deep: w.deep, evId: w.evId } : null, race: S ? String(S.race) : null, sex: S && S.gender != null ? String(S.gender) : null }; };
// D1 칸 ↔ 재연 값
const COLS = [['grp', p => p.w.group], ['kind', p => p.w.kind], ['cat', p => p.w.cat], ['place', p => p.w.place], ['age', p => p.w.age], ['phase', p => p.w.phase], ['max_level', p => p.w.maxLevel],
  ['career', p => p.w.career], ['deep', p => p.w.deep], ['ev_id', p => p.w.evId], ['race', p => p.race], ['sex', p => p.sex]];
const norm = v => (v === undefined || v === null ? null : typeof v === 'number' ? v : String(v));

// 성찰 기록기 결함이 있던 판인가(ok_reflect 보정 허용 조건). 그 판의 lt_collect.js 가 성찰 설정을 시작 화면 확인란 값(val('reflect-show'))으로만 적으면 결함 판,
// 실제 상태(reflectionOff())를 적으면 수정된 판이다. 판 자체의 소스로 정하므로 수정 전에 main 에 올라간 다른 판(빌드 지문이 다른 것)도 함께 결함 판으로 잡힌다.
// 2026-12-24 ChatGPT LT-R3/R4 1차 수정 2: 수정된 판의 reflect:true 기록은 보정 없이 그대로 판정(거부)한다.
const REFLECT_FIXED_RE = /reflect:\s*typeof reflectionOff === 'function' \? !reflectionOff\(\)/;
const REFLECT_LEGACY_RE = /reflect:\s*val\('reflect-show'\)/;
function legacyReflectOf(root) {
  let src = ''; try { src = fs.readFileSync(path.join(root, 'lt_collect.js'), 'utf8'); } catch (_) { return false; }
  return !REFLECT_FIXED_RE.test(src) && REFLECT_LEGACY_RE.test(src);
}
function parseJson(s) { if (s && typeof s === 'object') return s; try { return JSON.parse(s); } catch (_) { return undefined; } }
function withTimeout(pr, ms) { let t; return Promise.race([pr, new Promise((_, rej) => { t = setTimeout(() => rej(new Error('timeout')), ms); })]).finally(() => clearTimeout(t)); }

// 한 기록 판정. root = 그 build 의 게임 파일 폴더
async function verifyOne(browser, root, row, libCache) {
  const settings = parseJson(row.settings), inputs = parseJson(row.inputs);
  if (!settings || typeof settings !== 'object' || !Array.isArray(inputs) || !Number.isInteger(row.seed)) return 'malformed';
  const lib = libCache.get(root) || require(path.join(__dirname, '..', 'tests', 'lib', 'lt_replay_lib')).make(root, 'file');
  libCache.set(root, lib);
  const run = async st => { try { return await withTimeout(lib.replay(browser, row.seed >>> 0, st, inputs, { probe: PROBE }), REPLAY_TIMEOUT_MS); } catch (e) { return { err: /timeout/.test(String(e && e.message)) ? 'replay_timeout' : 'replay_error' }; } };
  let rr = await run(settings), tag = 'ok';
  // 알려진 기록기 결함(2026-12-24 수정 전 판 — legacyReflectOf 가 참인 판만): 끝 화면 '다음부터 띄우지 않기'로 성찰을 끈 뒤에도 시작 화면 확인란이 켜진 채라 다음 생애 기록에 reflect:true 가 적혔다.
  // 그런 기록은 reflect:false 로 한 번 더 재연해, 끝 지문 · 사망 기록이 모두 맞을 때만 'ok_reflect' 로 인정한다(지문 일치가 같은 생애라는 근거). 다른 설정은 바꾸지 않는다.
  // 보정은 결함 판(legacyReflectOf)에서만 시도한다. 수정된 판의 reflect:true 는 첫 재연 판정 그대로.
  if (!libCache.legacy) libCache.legacy = new Map();
  if (!libCache.legacy.has(root)) libCache.legacy.set(root, legacyReflectOf(root));
  const legacy = libCache.legacy.get(root);
  let retried = false;
  if ((rr.err || rr.bad) && settings.reflect === true && legacy) { retried = true; const r2 = await run(Object.assign({}, settings, { reflect: false })); if (!r2.err && !r2.bad) { rr = r2; tag = 'ok_reflect'; } }
  const v = judge(rr, row, inputs, libCache, tag);
  if (libCache.reflectLog && settings.reflect === true) libCache.reflectLog.push({ build: row.build, legacy, retried, verdict: v });   // 시험 · 진단용(기록 원문 없음)
  return v;
}
function judge(rr, row, inputs, libCache, tag) {
  if (rr.err) return rr.err;
  if (rr.bad) { if (libCache.detail) libCache.detail.push({ id: row.id, bad: rr.bad, n: inputs.length, t: inputs[rr.bad.at] && inputs[rr.bad.at].t }); return 'replay_bad:' + rr.bad.why; }
  if (!rr.dig || rr.dig.end !== row.end_digest) return 'mismatch:end_digest';
  if (rr.dig.full !== row.full_digest) return 'mismatch:full_digest';
  if (rr.dig.rng !== row.rng) return 'mismatch:rng';
  const p = rr.probe;
  if (!p || !p.w) return 'mismatch:no_death_record';
  for (const [col, get] of COLS) if (norm(row[col]) !== norm(get(p))) return 'mismatch:' + col;
  return tag;
}

// exportJson = /api/admin/export 응답({ ok, lives, tombstones }). 반환: { verdicts: [{ id, verdict }], counts, builds }
async function verifyAll(exportJson, opts = {}) {
  const repo = opts.repo || path.join(__dirname, '..');
  const lives = Array.isArray(exportJson && exportJson.lives) ? exportJson.lives : [];
  const map = new Map();   // build → 폴더(필요할 때 꺼냄)
  for (const d of opts.extraDirs || []) map.set(buildIdOfDir(d), { dir: d });
  const need = new Set(lives.map(r => r.build).filter(b => typeof b === 'string' && !map.has(b)));
  if (need.size && opts.ref !== false) for (const [b, c] of scanBuilds(repo, opts.ref || 'HEAD')) if (need.has(b) && !map.has(b)) map.set(b, { commit: c });
  let browser = opts.browser, own = false;
  if (!browser) { browser = await require('playwright').chromium.launch(); own = true; }
  const libCache = new Map(), verdicts = [], counts = {};
  if (opts.detail) libCache.detail = opts.detail;   // 시험 · 진단용: 재연 거부 위치(기록 원문 아님)
  if (opts.reflectLog) libCache.reflectLog = opts.reflectLog;   // 시험 · 진단용: reflect:true 기록마다 { build, legacy(결함 판), retried(보정 시도), verdict }
  try {
    const list = Number.isInteger(opts.limit) ? lives.slice(0, opts.limit) : lives;
    for (const row of list) {
      let v;
      const m = map.get(row.build);
      if (!m) v = 'unknown_build';
      else {
        if (!m.dir) m.dir = materialize(repo, m.commit);
        v = await verifyOne(browser, m.dir, row, libCache);
      }
      verdicts.push({ id: row.id, verdict: v });
      counts[v] = (counts[v] || 0) + 1;
      if (opts.progress) opts.progress(verdicts.length, list.length);
    }
  } finally { if (own) await browser.close(); }
  const builds = [...map.entries()].filter(([, m]) => m.dir).map(([b, m]) => ({ build: b, commit: m.commit || null }));
  return { verdicts, counts, builds };
}
module.exports = { verifyAll, verifyOne, legacyReflectOf, PROBE, COLS };

if (require.main === module) {
  const args = process.argv.slice(2), get = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const extraDirs = []; args.forEach((a, i) => { if (a === '--extra-dir') extraDirs.push(path.resolve(args[i + 1])); });
  const exp = get('--export'), out = get('--out');
  if (!exp || !out) { console.error('사용: node lt_r3/verify.js --export export.json --out verdicts.json [--ref origin/main] [--extra-dir 폴더] [--limit N]'); process.exit(2); }
  const lim = get('--limit');
  verifyAll(JSON.parse(fs.readFileSync(exp, 'utf8')), { ref: get('--ref') || 'HEAD', extraDirs, limit: lim ? Number(lim) : undefined,
    progress: (i, n) => { if (i % 25 === 0 || i === n) console.log(`재연 ${i}/${n}`); } })
    .then(r => {
      fs.writeFileSync(out, JSON.stringify({ verdicts: r.verdicts }) + '\n');
      console.log('판정별 건수: ' + JSON.stringify(r.counts));
      console.log('쓴 게임판: ' + JSON.stringify(r.builds));
    })
    .catch(e => { console.error('검증 실패: ' + (e && e.message)); process.exit(1); });
}
