// B2-1 #8 자동 진행 중 성찰 표시 시험(D-B2_REQUEST_r1 B2-8 가, 루카 결정 카드 2026-12-07 "권장안으로 진행").
// 표기: [실제 진행] 시작 화면 버튼(환생하기)으로 연 생애를 자동 진행 타이머로 끝까지. [합성] 시험이 상태를 직접 만든다. [정적] 소스 검사. 모두 Mock DOM(실제 Chromium 아님).
// 핵심 계약: 표시 한 줄은 DOM 전용이다. S(reflections 포함) · 난수 · logHistory 를 바꾸지 않는다. 하네스(startLife 직접 호출)에서는 나타나지 않는다.
// 사용: node tests/b2_reflect_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const SRC = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const HOOK = ' else b2AutoReflectionMark();';
const autoEntries = T => T.el('log').kids.filter(k => /reflection-auto/.test(k.className || ''));
const txt = k => k.kids.map(c => c.textContent).join(' | ');
// 시작 화면 버튼으로 자동 진행 생애를 끝까지 연다(타이머 실행). b1bPrepareSeed 는 막아 페이지 Math.random(시드 고정)을 그대로 쓴다(n4b_test 와 같은 방식)
function autoLife(opts = {}) {
  const T = makeCtx({ seed: opts.seed || 5, timers: 'queue', patch: opts.patch || [] });
  if (opts.off) T.G('setReflectionOff(true)');
  T.G('b1bPrepareSeed = () => null');
  T.el('auto').checked = true; T.el('btn-start').click();
  const ended = () => T.G("typeof S === 'object' && !!S && !!S.cause");
  let g = 0; while (T.timers.length && !ended() && g++ < 20000) T.runTimer();
  return T;
}

test('B2R-1 [정적] 위치 · 연결 · 난수 없음', () => {
  check('B2R-1a 기존 줄에 같은 줄로 연결(1회)', SRC.split(HOOK).length === 2 && /if \(reflectPoint\) \{ renderStats\(\); return showReflection\(reflectPoint, skipped\); \} else b2AutoReflectionMark\(\);/.test(SRC));
  const at = SRC.indexOf('// ── B2-1 #8 자동 진행 중 성찰 표시'), blk = SRC.slice(at, SRC.indexOf('\n// ── ', at + 1) < 0 ? undefined : SRC.indexOf('\n// ── ', at + 1)).split('\n').filter(l => !/^\s*\/\//.test(l)).map(l => l.replace(/\/\/.*$/, '')).join('\n');   // 주석 제외
  check('B2R-1b 묶음은 파일 끝 · W-2 묶음 뒤 · Math.random 없음 · S 대입 없음', at > SRC.indexOf('// ── W-2 발전 어빌리티') && !/Math\.random/.test(blk) && !/\bS\.[a-zA-Z_]+\s*=(?!=)/.test(blk) && !/logHistory/.test(blk));
});

test('B2R-2 [실제 진행] 자동 진행 생애: 멈추지 않고 지점마다 한 줄, S 불변', () => {
  for (const seed of [5, 7, 11]) {
    const T = autoLife({ seed }); const s = T.S(), es = autoEntries(T);
    const ages = es.map(e => Number((txt(e).match(/성찰 — (\d+)세/) || [])[1]));
    const points = T.G('REFLECTION_POINTS.map(p => p.age)');
    check(`B2R-2a seed ${seed}: 생애 끝남 · 카드 버튼 없음 · reflections 0`, !!s.cause && T.buttons().every(b => !(b.dataset && b.dataset.reflection)) && s.reflections.length === 0, { cause: s.cause, n: s.reflections.length });
    check(`B2R-2b seed ${seed}: 표시 나이는 지점 나이 · 각 1회 · 살았던 나이 안(한 개 이상)`, ages.length > 0 && ages.every(a => points.includes(a) && a <= s.age) && new Set(ages).size === ages.length, { ages, end: s.age });
    check(`B2R-2c seed ${seed}: 줄 구성 = 제목 · 요약 · 질문`, es.every(e => e.kids.length === 3 && /자동 진행 중이라 멈추지 않음/.test(e.kids[0].textContent)), es.map(txt).slice(0, 2));
    check(`B2R-2d seed ${seed}: logHistory 에 성찰 문구 없음`, !T.G('JSON.stringify(S.logHistory)').includes('자동 진행 중이라 멈추지 않음'));
  }
});

test('B2R-3 [실제 진행] 결과 불변: 표시를 뺀 사본과 같은 생애 · 같은 난수 호출 수', () => {
  for (const seed of [5, 7, 11]) {
    const A = autoLife({ seed }), B = autoLife({ seed, patch: SRC.includes(HOOK) ? [['script.js', HOOK, '']] : [] });   // 연결 줄이 없으면(변이) 패치 없이 비교 → 표시 0 으로 B2R-3a 실패
    const pick = T => J({ s: T.G('JSON.stringify({ age: S.age, phase: S.phase, cause: S.cause, level: S.level, job: S.job, valis: S.valis, hp: S.hp, reflections: S.reflections, events: S.eventHistory || null })'), log: T.G('JSON.stringify(S.logHistory)'), calls: T.calls() });
    check(`B2R-3a seed ${seed}: 상태 · logHistory · 난수 호출 수 같음(표시 ${autoEntries(A).length}줄 / 뺀 사본 ${autoEntries(B).length}줄)`, pick(A) === pick(B) && autoEntries(B).length === 0 && autoEntries(A).length > 0);
  }
});

test('B2R-4 [실제 진행 · 합성] 꺼지는 경우', () => {
  { const T = autoLife({ seed: 5, off: true }); check('B2R-4a 성찰 끄기(다음부터 띄우지 않기)를 고르면 표시 0', !!T.S().cause && autoEntries(T).length === 0); }
  { const T = makeCtx({ seed: 5 }); T.el('auto').checked = true; T.G('startLife()'); let g = 0; while (!T.S().cause && g++ < 400) T.G('nextYear()');
    check('B2R-4b 하네스(startLife 직접 호출) + 자동 켬: 표시 0', autoEntries(T).length === 0 && T.G('b2AutoReflectionDue()') === null); }
  { const T = makeCtx({ seed: 5, timers: 'sync' }); T.G('b1bPrepareSeed = () => null'); T.el('btn-start').click(); T.el('auto').checked = false;
    T.G("S.age = 5; $('choices').innerHTML = ''");
    check('B2R-4c 사람이 연 생애 + 자동 끔: 표시 판정 null(카드 쪽 reflectionDue 가 맡음)', T.G('b2AutoReflectionDue()') === null && T.G('reflectionDue() && reflectionDue().id') === 'r5'); }
  { const T = makeCtx({ seed: 5, timers: 'sync' }); T.G('b1bPrepareSeed = () => null'); T.el('btn-start').click(); T.el('auto').checked = true; T.G('S.age = 5');
    const c0 = T.calls(), b0 = T.G('JSON.stringify(S)');
    const first = T.G('b2AutoReflectionMark()'), again = T.G('b2AutoReflectionMark()');
    check('B2R-4d [합성] 같은 지점 두 번째는 표시 안 함 · S 문자열 그대로 · 난수 0', first === true && again === false && T.G('JSON.stringify(S)') === b0 && T.calls() === c0);
    T.G('S.age = 6'); check('B2R-4e [합성] 지점 아닌 나이: 표시 안 함', T.G('b2AutoReflectionMark()') === false);
    T.G("S.age = 100; S.race = { id: 'human' }"); check('B2R-4f [합성] 장수 종족 전용 지점(100세)은 인간에게 표시 안 함', T.G('b2AutoReflectionMark()') === false); }
});

R.finish('b2_reflect_test');
