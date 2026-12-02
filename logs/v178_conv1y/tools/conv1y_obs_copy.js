'use strict';
// D-9 개종 1년 규칙 48k 관측용 분석 사본(게임·시험 코드 아님). 계획: docs/f1d4a/D-CONVERSION_1Y_OBS_PLAN_r2.md §7(r2.1)
// 2회차(run2): 시도 단위를 '가장 바깥 동기화 범위(withScope)' 로 바꿨다. 1회차 도구는 conv1y_obs_copy_run1.js(입구 깊이 단위, Q-4 실패 2건).
//   이유: 전이는 가장 바깥 범위가 닫힐 때(syncAtScopeEnd) 기록되므로, 입구 함수가 끝난 뒤에 쌓이는 전이가 있다.
// 1) <커밋> 의 git archive 깨끗한 사본을 <출력 폴더> 에 만든다.
// 2) 분석 사본 script.js 끝에 관측 감싸개를 붙인다(앞쪽 줄 번호 불변). 감싸개는 원래 함수를 그대로 부르고, 앞뒤에서 S 를 읽어 S 밖 __CO 에 원시값만 적는다.
//    S 쓰기 0 · 난수 0. 관측 코드의 예외는 삼켜 __CO.err 에 센다(게임 흐름에 영향 없음).
// 3) 분석 사본 test_runner.js 의 생애 반복에 경계 호출(반복 전 · 생애 시작 전 · 생애 기록)을 붙인다. 정확 일치 패치, 일치 실패면 중단.
// 유효성: 분석 사본 tr_*.log 16개가 기준선 40a7c7a 48k 의 tr_*.log 와 바이트 같아야 한다(집계 도구가 SHA 로 확인).
// 사용: node conv1y_obs_copy.js <저장소> <커밋> <출력 폴더>
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const [REPO, REV, OUT] = process.argv.slice(2);
if (!REPO || !REV || !OUT) throw new Error('usage: node conv1y_obs_copy.js <repo> <rev> <out>');
if (fs.existsSync(OUT) && fs.readdirSync(OUT).length) throw new Error('출력 폴더가 비어 있지 않다: ' + OUT);
fs.mkdirSync(OUT, { recursive: true });
execSync(`git -C "${REPO}" archive ${REV} | tar -x -C "${OUT}"`, { stdio: 'inherit', shell: '/bin/bash' });

const patch = (file, from, to) => {
  const p = path.join(OUT, file), s = fs.readFileSync(p, 'utf8');
  if (s.split(from).length !== 2) throw new Error('patch 일치 실패 ' + file + ': ' + from.slice(0, 60));
  fs.writeFileSync(p, s.replace(from, () => to));
};

// ── script.js 끝에 붙이는 관측 코드(정확히 이 문자열) ──
const OBS = `
// ===== D-9 관측(분석 사본 전용, conv1y_obs_copy.js) — S 쓰기 0 · 난수 0 =====
var __CO = { a: [], t: [], rb: [], seal: 0, err: 0, frames: 0, cur: null, nid: 0 };
function __coSafe(fn) { try { return fn(); } catch (e) { __CO.err += 1; return undefined; } }
function __coLen() { return Array.isArray(S && S.falnaTransitions) ? S.falnaTransitions.length : 0; }
function __coRelevant(entry, args) {
  const st = S.falnaState;
  if (entry === 'applyGodReturn') return args[0] === 'regrant';
  if (entry === 'completeConversion') return true;
  if (entry === 'applyRecruit') return st === 'unbound' || st === 'sealed';
  if (entry === 'rollFamiliaBody') {
    const m = args[1];
    if (m === 'legacy_rejoin' || m === 'legacy_sealed_join' || m === 'legacy_rebind') return true;
    if (m === 'initial_join' && st === 'active') return true;     // active 상태의 다른 입단 시도(현행 가드가 거부)
    if (m === undefined && (st === 'unbound' || st === 'sealed')) return true;
    return false;
  }
  return false;
}
function __coOpen(kind, extra) {
  return { id: ++__CO.nid, kind, age: S.age, pa: +Number(S.physicalAge).toFixed(3), st: S.falnaState == null ? null : String(S.falnaState), holder: S.falnaHolder == null ? null : String(S.falnaHolder),
    fam: S.familia ? String(S.familia.id) : null, ev: S.currentEventId == null ? null : String(S.currentEventId), len0: __coLen(), len1: null, threw: false, entries: [], rel: false, fxk: extra || [] };
}
function __coClose(f, threw) {
  f.len1 = __coLen(); f.threw = threw;
  let conv = false;
  for (let i = f.len0; i < f.len1; i++) { const x = S.falnaTransitions[i]; if (x && x.cause !== 'rejected' && x.to === 'active' && (x.from === 'unbound' || x.from === 'sealed' || (x.from === 'active' && x.holderFrom !== x.holderTo))) conv = true; }
  const stRel = (f.st === 'unbound' || f.st === 'sealed') && (f.kind === 'checkFalna' || f.fxk.some(k => k === 'falnaAccept' || k === 'falnaRequest' || k === 'familia' || k === 'recruit' || k === 'godReturn'));
  f.why = [f.rel ? 'entry' : null, conv ? 'conv' : null, stRel ? 'state' : null].filter(Boolean).join('+');
  if (f.why) { f.entries = f.entries.join('>'); f.fxk = f.fxk.join(','); __CO.a.push(f); }
  __CO.frames += 1;
}
// 가장 바깥 동기화 범위 = 시도 하나. syncDepth(게임 전역)는 읽기만 한다.
withScope = (function (orig) {
  return function (kind, fx, body) {
    let opened = false;
    __coSafe(() => { if (syncDepth === 0 && !__CO.cur) { __CO.cur = __coOpen('scope:' + kind, fx && typeof fx === 'object' ? Object.keys(fx) : []); opened = true; } });
    let threw = false;
    try { return orig.apply(this, arguments); }
    catch (e) { threw = true; throw e; }
    finally { __coSafe(() => { if (opened) { const f = __CO.cur; __CO.cur = null; __coClose(f, threw); } }); }
  };
})(withScope);
// 입구 감싸개: 열린 시도에 입구 이름을 적는다. 범위 밖에서 불리면(예외적) 입구 자체를 시도로 연다.
function __coWrap(name, orig) {
  return function () {
    const args = arguments;
    let opened = false;
    __coSafe(() => {
      if (name === 'applyGodReturn' && args[0] === 'seal') __CO.seal += 1;
      const rel = __coRelevant(name, args);
      if (!__CO.cur) { __CO.cur = __coOpen('entry:' + name, []); opened = true; }
      __CO.cur.entries.push(name + (args[1] !== undefined && name === 'rollFamiliaBody' ? ':' + String(args[1]) : name === 'applyGodReturn' ? ':' + String(args[0]) : '') + (rel ? '*' : ''));
      if (rel) __CO.cur.rel = true;
    });
    let threw = false;
    try { return orig.apply(this, args); }
    catch (e) { threw = true; throw e; }
    finally { __coSafe(() => { if (opened) { const f = __CO.cur; __CO.cur = null; __coClose(f, threw); } }); }
  };
}
applyGodReturn = __coWrap('applyGodReturn', applyGodReturn);
completeConversion = __coWrap('completeConversion', completeConversion);
applyRecruit = __coWrap('applyRecruit', applyRecruit);
rollFamiliaBody = __coWrap('rollFamiliaBody', rollFamiliaBody);
pushFalnaTransition = (function (orig) {
  return function () {
    const r = orig.apply(this, arguments);
    __coSafe(() => { __CO.t.push({ i: __coLen() - 1, att: __CO.cur ? __CO.cur.id : null, pa: +Number(S.physicalAge).toFixed(3) }); });
    return r;
  };
})(pushFalnaTransition);
takeRollbackSnapshotExt = (function (orig) {
  return function () {
    const r = orig.apply(this, arguments);
    __coSafe(() => { __CO.rb.push({ k: 'take', age: S.age, len: __coLen() }); });
    return r;
  };
})(takeRollbackSnapshotExt);
restoreRollbackSnapshotExt = (function (orig) {
  return function () {
    const before = __coSafe(() => __coLen());
    const r = orig.apply(this, arguments);
    __coSafe(() => { __CO.rb.push({ k: 'restore', age: S.age, before, after: __coLen(), rollback: r && r.rollback != null ? String(r.rollback) : null }); });
    return r;
  };
})(restoreRollbackSnapshotExt);
// 하네스 경계(분석 사본 test_runner.js 에서만 부른다)
var __coPre = null, __coQ5 = { lives: 0, dirty: 0 };
function __CO_preLoop() { __coPre = { a: __CO.a.length, t: __CO.t.length, rb: __CO.rb.length, seal: __CO.seal, err: __CO.err }; __CO.a = []; __CO.t = []; __CO.rb = []; __CO.seal = 0; __CO.err = 0; __CO.frames = 0; __CO.cur = null; }
function __CO_lifeStart() {
  __coQ5.lives += 1;
  if (__CO.a.length || __CO.t.length || __CO.rb.length || __CO.seal || __CO.frames || __CO.cur) __coQ5.dirty += 1;
  __CO.a = []; __CO.t = []; __CO.rb = []; __CO.seal = 0; __CO.frames = 0; __CO.cur = null;
}
function __CO_lifeEnd() {
  return __coSafe(() => {
    const ft = (S.falnaTransitions || []).map(x => ({ age: x.age, from: x.from == null ? null : String(x.from), to: x.to == null ? null : String(x.to),
      hf: x.holderFrom == null ? null : String(x.holderFrom), ht: x.holderTo == null ? null : String(x.holderTo), cause: x.cause == null ? null : String(x.cause),
      reason: x.reason == null ? null : String(x.reason), mode: x.mode == null ? null : String(x.mode), ev: x.eventId == null ? null : String(x.eventId) }));
    const o = { ft, a: __CO.a, t: __CO.t, rb: __CO.rb, seal: __CO.seal, err: __CO.err, frames: __CO.frames, depthEnd: syncDepth, curEnd: !!__CO.cur,
      rc: S.race ? String(S.race.id) : null, ca: S.age, pa: +Number(S.physicalAge).toFixed(3), lv: S.level, fs: S.falnaState == null ? null : String(S.falnaState),
      q5: { lives: __coQ5.lives, dirty: __coQ5.dirty }, pre: __coPre };
    __CO.a = []; __CO.t = []; __CO.rb = []; __CO.seal = 0; __CO.err = 0; __CO.frames = 0;
    return o;
  }) || { obsFailed: true };
}
`;
fs.appendFileSync(path.join(OUT, 'script.js'), OBS);

patch('test_runner.js', 'for (let run = 0; run < ${RUNS}; run++) {', '__CO_preLoop(); for (let run = 0; run < ${RUNS}; run++) {');
patch('test_runner.js', "if (activeShowEventContext.length !== 0) throw new Error('harness: activeShowEventContext not empty at life start');\n            startLife();",
  "if (activeShowEventContext.length !== 0) throw new Error('harness: activeShowEventContext not empty at life start');\n            __CO_lifeStart(); startLife();");
patch('test_runner.js', 'ev: currentLifeEvents.slice() });', 'ev: currentLifeEvents.slice(), co: __CO_lifeEnd() });');

fs.writeFileSync(path.join(OUT, 'CONV1Y_ANALYSIS_COPY.txt'), [
  `base: git archive ${REV}`,
  'script.js: D-9 관측 감싸개를 파일 끝에 추가(run2: withScope 가장 바깥 범위 = 시도 · applyGodReturn · completeConversion · applyRecruit · rollFamiliaBody · pushFalnaTransition · takeRollbackSnapshotExt · restoreRollbackSnapshotExt)',
  'test_runner.js: __CO_preLoop()(반복 전) · __CO_lifeStart()(startLife 직전) · 생애 기록 co 필드',
  'S 쓰기 0 · 난수 0. 유효성은 tr 로그 바이트 동일로 판정.', ''].join('\n'));
console.log('ok conv1y obs copy', REV, OUT);
