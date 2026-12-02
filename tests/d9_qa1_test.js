// F1D4A D-9 ChatGPT 1차 QA(구현 a4cd636 · 보고서 5f10812) 반영 시험 — F-1 열린 동기화 범위 · F-2 C1Y-4 가/나 나란히 비교.
// 표기: [합성 상태] 시작 상태 · 전이 기록을 시험이 만든다. [합성 사건] 바깥 범위는 시험용 후속 선택 종류(t_kind)로 연다 — 게임의 실제 진입점
//       chooseFollowup → withScope('followup') 를 그대로 타고, 안에서는 실제 게임 함수(rollFamilia · apply · markFalnaDue · applyFalnaChoice)만 부른다.
//       [변이] 격리 사본에만 치환을 적용해 a4cd636 의 시계(중간 관찰 없음)를 재현한다. [정적] 데이터 검사.
//       실제 생애 결과(tr · digest10 · 48k)는 여기서 판정하지 않는다.
// 사용: node tests/d9_qa1_test.js [--table 파일] — 실패 1건 이상이면 종료 코드 1. --table 이면 F-2 나란히 표를 JSON 으로 쓴다.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, setAge } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const ROOT = path.resolve(__dirname, '..');
const fam = (T, id) => T.G('gachaData').familias.find(f => f.id === id);
const grant = (age, h) => ({ age, from: 'none', to: 'active', holderFrom: null, holderTo: h, cause: 'grant' });
const drop = (age, h) => ({ age, from: 'active', to: 'unbound', holderFrom: h, holderTo: null, cause: 'drop_familia' });
const rejoin = (age, h) => ({ age, from: 'unbound', to: 'active', holderFrom: null, holderTo: h, cause: 'legacy_rejoin' });
const clearF = (age, h) => ({ age, from: 'active', to: 'sealed', holderFrom: h, holderTo: null, cause: 'clear_falna_only' });
// a4cd636 의 시계 재현(중간 관찰을 쓰지 않음). 범위 끝 누락 검출도 끈다(관찰 목록이 비어 midPre = null).
const OLD_CLOCK = [['script.js', 'const obs = open && s === S && syncOuterToken && syncOuterToken.obs ? syncOuterToken.obs : [];', 'const obs = [];'],
                   ['script.js', 'if (token.outermost) { token.obs = []; syncOuterToken = token; }', 'if (token.outermost) { token.obs = []; }']];

function base(T, age = 30) {
  T.G('startLife()');
  // 바깥 범위용 시험 후속 종류(CY-8 과 같은 방식). resolve 는 __hook 을 부르고, __throw 면 예외로 롤백 경로를 탄다.
  T.G(`document.getElementById('choices').innerHTML = ''; S.currentEventId = null; globalThis.__hook = null; globalThis.__throw = false; globalThis.__trace = [];
    FOLLOWUP_KINDS.t_kind = { prompt: '시험', options: () => [{ id: 'go', label: '간다' }, { id: 'stay', label: '머문다', stay: true }],
      resolve: (S, id) => { if (globalThis.__hook) globalThis.__hook(S); if (globalThis.__throw) throw new Error('boom'); } };
    globalThis.__applyOrig = apply;
    apply = function (fx) { const r = globalThis.__applyOrig(fx); if (fx && fx.__followup) createFollowup(fx.__followup, { tag: 'x' }); return r; };
    globalThis.__ev = { id: 't_ev', text: '시험 사건', choices: [{ label: 'a', text: '결과', fx: { bond: 0, __followup: 't_kind' } }] };`);
  T.G('showEvent(globalThis.__ev)'); T.G('choose(globalThis.__ev.choices[0])');
  const s = T.S(); setAge(s, age); s.hp = 100; s.job = 'merchant';
  s.flags = s.flags.filter(f => !['falna', 'falna_declined', 'adventurer', 'supporter'].includes(f));
  s.familia = null; s.familiaHistory = []; s.falnaHistory = []; s.nextMembershipId = 1; s.falnaAt = null; s.familiaAt = null; s.falnaOfferPending = null;
  s.falnaTransitions = []; s.conversionPending = null; s.syncBaseline = null; s.level = 1;
  return s;
}
const sync = (T, s) => { s.falnaState = T.G('deriveFalnaState()'); s.falnaHolder = T.G('deriveFalnaHolder()'); };
function setActive(T, s, h, tr) { s.flags.push('falna'); s.familia = fam(T, h); s.familiaHistory = [{ id: 1, familiaId: h, label: s.familia.label, joinedAt: 15, leftAt: null, leftReason: null, role: 'member', falnaAt: 15 }];
  s.nextMembershipId = 2; s.falnaHistory = [{ familiaId: h, at: 15, membershipIndex: 0 }]; s.falnaTransitions = tr; sync(T, s); }
function setUnbound(T, s, lastH, tr) { s.flags.push('falna'); s.falnaHistory = [{ familiaId: lastH, at: 15, membershipIndex: 0 }];
  s.familiaHistory = [{ id: 1, familiaId: lastH, label: fam(T, lastH).label, joinedAt: 15, leftAt: s.age, leftReason: 'left', role: 'member', falnaAt: 15 }]; s.nextMembershipId = 2;
  s.conversionPending = { since: s.age, fromFamiliaId: lastH, reason: 'left' }; s.falnaTransitions = tr; sync(T, s); }
function setSealed(T, s, lastH, tr) { s.falnaHistory = [{ familiaId: lastH, at: 15, membershipIndex: 0 }];
  s.familiaHistory = [{ id: 1, familiaId: lastH, label: fam(T, lastH).label, joinedAt: 15, leftAt: s.age, leftReason: 'left', role: 'member', falnaAt: 15 }]; s.nextMembershipId = 2;
  s.conversionPending = { since: s.age, fromFamiliaId: lastH, reason: 'sealed_other' }; s.falnaTransitions = tr; sync(T, s); }
// 바깥 범위 안에서 steps 를 차례로 실행하고, 각 단계 뒤 상태 · 시계를 남긴다(__trace). 각 단계는 게임 함수 호출 한 줄.
function runScope(T, steps, opts = {}) {
  T.G(`globalThis.__throw = ${opts.throwAtEnd ? 'true' : 'false'}; globalThis.__trace = [];
    globalThis.__hook = S => { for (const [name, code] of ${J(steps)}) { const ret = eval(code);
      const c = conversionClock(); globalThis.__trace.push({ name, ret: ret === undefined ? null : ret, st: deriveFalnaState(), h: deriveFalnaHolder(), fam: S.familia ? S.familia.id : null, L: c.lastAge, lastH: c.lastHolder, blocked: conversionBlocked(), depth: syncDepth }); } };`);
  const n0 = T.G('syncInvariantLog.length');
  let err = null; try { T.G("chooseFollowup('go')"); } catch (e) { err = e; }
  const trace = T.G('globalThis.__trace'), inv = T.G('syncInvariantLog').slice(n0);
  const c = T.G('conversionClock()');
  return { err, trace: JSON.parse(J(trace)), inv: JSON.parse(J(inv)), after: { L: c.lastAge, lastH: c.lastHolder, st: T.G('deriveFalnaState()'), h: T.G('deriveFalnaHolder()'), fam: T.S().familia ? T.S().familia.id : null },
    halted: T.G('progressHalted'), rollback: err ? T.G('lastRollbackReport').rollback : null };
}
const step = (tr, name) => tr.find(x => x.name === name) || {};
const convRej = s => s.falnaTransitions.filter(x => x.reason === 'conversion_1y').map(x => x.via);

// ── F-1 ①: 열린 범위에서 active holder A → B → A ──
test('CY-F1a [합성 사건] active loki 시작 · P-4(rebind) A→B 뒤 B→A: 범위 안 시계 L=30 → 두 번째 거부 · 범위 끝 기록 1건 · 롤백 원복', () => {
  const steps = [['rebind_hermes', "rollFamilia('hermes', 'legacy_rebind')"], ['rebind_loki', "rollFamilia('loki', 'legacy_rebind')"]];
  const T = makeCtx(); const s = base(T); setActive(T, s, 'loki', [grant(15, 'loki')]);
  const r = runScope(T, steps);
  check('CY-F1a-1 [실제 코드 호출] A→B 발생(rebind hermes 성공) · 범위 안 L = 30 · 막힘', step(r.trace, 'rebind_hermes').fam === 'hermes' && step(r.trace, 'rebind_hermes').h === 'hermes' && step(r.trace, 'rebind_hermes').L === 30 && step(r.trace, 'rebind_hermes').blocked === true, r.trace);
  check('CY-F1a-2 B→A 거부(1년 규칙 · via rebind) · 소속 hermes 유지', step(r.trace, 'rebind_loki').ret === false && step(r.trace, 'rebind_loki').fam === 'hermes' && J(convRej(s)) === J(['rebind']), { tr: r.trace, rej: convRej(s) });
  check('CY-F1a-3 범위 끝: active loki→active hermes 1건 · 시계 L = 30 · lastHolder hermes · 누락 진단 없음', !r.err && r.after.L === 30 && r.after.lastH === 'hermes' && !r.inv.some(x => x.kind === 'conversion_1y_mid_lost')
    && s.falnaTransitions.filter(x => x.cause !== 'rejected').slice(-1)[0].holderTo === 'hermes', { after: r.after, inv: r.inv });
  // 롤백: 같은 단계 뒤 예외 → 전이 기록 · 소속 · 시계가 범위 전 값으로
  const T2 = makeCtx(); const s2 = base(T2); setActive(T2, s2, 'loki', [grant(15, 'loki')]); const pre = J([s2.falnaTransitions, s2.familia.id, s2.familiaHistory]);
  const r2 = runScope(T2, steps, { throwAtEnd: true });
  check('CY-F1a-4 롤백 ok · 전이 기록 · 소속 · 이력 원복 · 시계 L = null · lastHolder loki · 범위 토큰 해제', !!r2.err && r2.rollback === 'ok' && J([s2.falnaTransitions, s2.familia.id, s2.familiaHistory]) === pre && r2.after.L === null && r2.after.lastH === 'loki' && T2.G('syncOuterToken') === null, { after: r2.after, rb: r2.rollback });
});

test('CY-F1b [합성 사건] active loki 시작 · 탈퇴 → 재입단(P-2) 은 같은 범위 안에서 기본 가드에 막힘(발생 불가 확인)', () => {
  const T = makeCtx(); const s = base(T); setActive(T, s, 'loki', [grant(15, 'loki')]);
  const r = runScope(T, [['drop', 'apply({ dropFamilia: true })'], ['rejoin_hermes', "rollFamilia('hermes', 'legacy_rejoin')"]]);
  const rj = s.falnaTransitions.filter(x => x.cause === 'rejected').slice(-1)[0] || {};
  check('CY-F1b-1 범위 안 conversionPending 은 범위 끝에서만 갱신 → legacy_rejoin 기본 가드 거부(1년 규칙 아님, reason 키 없음) · 소속 없음', step(r.trace, 'rejoin_hermes').ret === false && step(r.trace, 'rejoin_hermes').fam === null && rj.mode === 'legacy_rejoin' && !('reason' in rj), { tr: r.trace, rj });
});

test('CY-F1c [합성 사건] unbound(loki) 시작 · null→B→null→A(A→B→A 보유 신 순서): 수정 뒤 두 번째 개종 거부, a4cd636 시계로는 허용', () => {
  const steps = [['rejoin_hermes', "rollFamilia('hermes', 'legacy_rejoin')"], ['drop', 'apply({ dropFamilia: true })'], ['rejoin_loki', "rollFamilia('loki', 'legacy_rejoin')"]];
  const T = makeCtx(); const s = base(T); setUnbound(T, s, 'loki', [grant(15, 'loki'), drop(30, 'loki')]);
  const r = runScope(T, steps);
  check('CY-F1c-1 [실제 코드 호출] B 재입단 성공 → 범위 안 L = 30', step(r.trace, 'rejoin_hermes').h === 'hermes' && step(r.trace, 'rejoin_hermes').L === 30, r.trace);
  check('CY-F1c-2 범위 안 탈퇴 뒤(unbound)에도 L = 30 · lastHolder hermes 유지(중간 관찰)', step(r.trace, 'drop').st === 'unbound' && step(r.trace, 'drop').L === 30 && step(r.trace, 'drop').lastH === 'hermes' && step(r.trace, 'drop').blocked === true, step(r.trace, 'drop'));
  check('CY-F1c-3 A(loki) 재입단 거부(via rejoin) · 소속 없음', step(r.trace, 'rejoin_loki').ret === false && step(r.trace, 'rejoin_loki').fam === null && J(convRej(s)) === J(['rejoin']), { tr: r.trace, rej: convRej(s) });
  check('CY-F1c-4 범위 끝: 시작 · 끝 모두 unbound(holder null) → 전이 기록 없음 → 중간 개종 누락 진단 conversion_1y_mid_lost 1건(하네스 실패)', !r.err && J(r.inv.map(x => x.kind)) === J(['conversion_1y_mid_lost']) && r.inv[0].pre.lastAge === 30 && r.inv[0].post.lastAge === null, r.inv);
  // a4cd636 시계(중간 관찰 없음): 탈퇴 뒤 시계가 B 를 잊어 A 재입단이 같은 해에 허용된다(QA F-1 우려 재현)
  const O = makeCtx({ patch: OLD_CLOCK }); const so = base(O); setUnbound(O, so, 'loki', [grant(15, 'loki'), drop(30, 'loki')]);
  const ro = runScope(O, steps);
  check('CY-F1c-5 [변이 · a4cd636 시계] 탈퇴 뒤 L = null(B 망각) · A 재입단 허용 · 범위 끝 기록은 unbound→active loki 1건(개종 아님으로 계산) · 진단 없음',
    step(ro.trace, 'drop').L === null && step(ro.trace, 'rejoin_loki').fam === 'loki' && ro.after.L === null && ro.after.lastH === 'loki' && ro.inv.length === 0, { tr: ro.trace, after: ro.after, inv: ro.inv });
  // 롤백
  const T2 = makeCtx(); const s2 = base(T2); setUnbound(T2, s2, 'loki', [grant(15, 'loki'), drop(30, 'loki')]); const pre = J([s2.falnaTransitions, s2.familiaHistory, s2.conversionPending]);
  const r2 = runScope(T2, steps, { throwAtEnd: true });
  check('CY-F1c-6 롤백 ok · 기록 · 이력 · conversionPending 원복 · 시계 L = null · lastHolder loki · 누락 진단 없음(범위 끝 미도달)', !!r2.err && r2.rollback === 'ok' && J([s2.falnaTransitions, s2.familiaHistory, s2.conversionPending]) === pre && r2.after.L === null && r2.after.lastH === 'loki' && r2.inv.every(x => x.kind !== 'conversion_1y_mid_lost'), { after: r2.after, inv: r2.inv });
});

// ── F-1 ②: sealed → active → sealed ──
test('CY-F1d [합성 사건] sealed(hermes, L=25) 시작 · freya 입단 · 수여(active) · 팔나 해제(sealed) · 탈퇴 · ares 입단 · 수여 시도', () => {
  const tr0 = () => [grant(15, 'loki'), drop(18, 'loki'), rejoin(25, 'hermes'), clearF(29, 'hermes')];
  const steps = [['join_freya', "rollFamilia('freya', 'legacy_sealed_join')"], ['due', 'S.falnaAt = S.age; markFalnaDue()'], ['accept_freya', "applyFalnaChoice('accept')"],
    ['clear', "apply({ clearFlags: ['falna'] })"], ['drop', 'apply({ dropFamilia: true })'], ['join_ares', "rollFamilia('ares', 'legacy_sealed_join')"], ['due2', 'S.falnaAt = S.age; markFalnaDue()'],
    ['ready_ares', 'falnaOfferReady()'], ['accept_ares', "applyFalnaChoice('accept')"]];
  const T = makeCtx(); const s = base(T); setSealed(T, s, 'hermes', tr0());
  const r = runScope(T, steps);
  check('CY-F1d-1 [실제 코드 호출] sealed→active(freya) 발생 · 범위 안 L = 30', step(r.trace, 'accept_freya').st === 'active' && step(r.trace, 'accept_freya').h === 'freya' && step(r.trace, 'accept_freya').L === 30, r.trace);
  check('CY-F1d-2 active→sealed(팔나 해제) 뒤에도 L = 30 · lastHolder freya(중간 관찰)', step(r.trace, 'clear').st === 'sealed' && step(r.trace, 'clear').L === 30 && step(r.trace, 'clear').lastH === 'freya', step(r.trace, 'clear'));
  check('CY-F1d-3 ares 수여 카드 보류(falnaOfferReady 거짓) · accept 방어 거부 · sealed 유지 · 거부 기록 via falna_offer 1건',
    step(r.trace, 'ready_ares').ret === false && step(r.trace, 'accept_ares').ret === false && step(r.trace, 'accept_ares').st === 'sealed' && J(convRej(s)) === J(['falna_offer']), { tr: r.trace, rej: convRej(s) });
  check('CY-F1d-4 범위 끝: sealed→sealed(holder null) 기록 없음 → conversion_1y_mid_lost 1건', !r.err && J(r.inv.map(x => x.kind)) === J(['conversion_1y_mid_lost']), r.inv);
  const O = makeCtx({ patch: OLD_CLOCK }); const so = base(O); setSealed(O, so, 'hermes', tr0());
  const ro = runScope(O, steps);
  check('CY-F1d-5 [변이 · a4cd636 시계] 팔나 해제 뒤 L = 25 · lastHolder hermes(freya 망각) → ares 수여 허용(같은 해 두 번째 개종)',
    step(ro.trace, 'clear').L === 25 && step(ro.trace, 'clear').lastH === 'hermes' && step(ro.trace, 'accept_ares').st === 'active' && step(ro.trace, 'accept_ares').h === 'ares', { tr: ro.trace });
  const T2 = makeCtx(); const s2 = base(T2); setSealed(T2, s2, 'hermes', tr0()); const pre = J([s2.falnaTransitions, s2.falnaHistory, s2.familiaHistory, s2.flags.includes('falna')]);
  const r2 = runScope(T2, steps, { throwAtEnd: true });
  check('CY-F1d-6 롤백 ok · 전이 · 팔나 · 소속 이력 · falna 표지 원복 · 시계 L = 25 · lastHolder hermes', !!r2.err && r2.rollback === 'ok' && J([s2.falnaTransitions, s2.falnaHistory, s2.familiaHistory, s2.flags.includes('falna')]) === pre && r2.after.L === 25 && r2.after.lastH === 'hermes', { after: r2.after });
});

// ── F-1 ③: 시작 · 끝 상태가 같고 중간에 개종 ──
test('CY-F1e [합성 사건] 시작 = 끝(unbound · holder null), 중간에 개종 1건(rejoin B → 탈퇴)', () => {
  const steps = [['rejoin_hermes', "rollFamilia('hermes', 'legacy_rejoin')"], ['drop', 'apply({ dropFamilia: true })']];
  const T = makeCtx(); const s = base(T); setUnbound(T, s, 'loki', [grant(15, 'loki'), drop(28, 'loki')]);
  const n0 = s.falnaTransitions.length; const r = runScope(T, steps);
  check('CY-F1e-1 [실제 코드 호출] 범위 안: 개종 직후 L = 30 · 탈퇴 뒤에도 L = 30 · 막힘', step(r.trace, 'rejoin_hermes').L === 30 && step(r.trace, 'drop').L === 30 && step(r.trace, 'drop').blocked === true, r.trace);
  check('CY-F1e-2 범위 끝: 시작 · 끝 같음 → 전이 기록 0건 추가 · conversionPending 불변 · conversion_1y_mid_lost 1건(pre L 30 / post L null)',
    s.falnaTransitions.length === n0 && r.inv.length === 1 && r.inv[0].kind === 'conversion_1y_mid_lost' && r.inv[0].pre.lastAge === 30 && r.inv[0].pre.lastHolder === 'hermes' && r.inv[0].post.lastAge === null && r.inv[0].post.lastHolder === 'loki', { n: s.falnaTransitions.length - n0, inv: r.inv });
  // 같은 해 실제 하네스가 이 상태를 만나면 실패로 끝난다(conversion_1y_late 와 같은 처리). 범위 닫힌 뒤 시계는 기록만 본다(기록 모델 변경 없음).
  check('CY-F1e-3 범위 닫힌 뒤 시계 = 기록 기준(L = null · lastHolder loki), 열린 범위 토큰 해제', r.after.L === null && r.after.lastH === 'loki' && T.G('syncOuterToken') === null);
  const T2 = makeCtx(); const s2 = base(T2); setUnbound(T2, s2, 'loki', [grant(15, 'loki'), drop(28, 'loki')]); const pre = J([s2.falnaTransitions, s2.familiaHistory]);
  const r2 = runScope(T2, steps, { throwAtEnd: true });
  check('CY-F1e-4 롤백 ok · 기록 · 이력 원복 · 시계 L = null · 누락 진단 없음', !!r2.err && r2.rollback === 'ok' && J([s2.falnaTransitions, s2.familiaHistory]) === pre && r2.after.L === null && r2.inv.every(x => x.kind !== 'conversion_1y_mid_lost'));
  // 대조: 중간 변화가 범위 끝 기록에 그대로 담기는 실제 흔한 경우(unbound → 재입단 1건)는 진단 없음
  const T3 = makeCtx(); const s3 = base(T3); setUnbound(T3, s3, 'loki', [grant(15, 'loki'), drop(28, 'loki')]);
  const r3 = runScope(T3, [['rejoin_hermes', "rollFamilia('hermes', 'legacy_rejoin')"]]);
  check('CY-F1e-5 대조: 개종 1건이 범위 끝 기록과 같으면 진단 0 · L = 30', r3.inv.length === 0 && r3.after.L === 30 && r3.after.lastH === 'hermes', { inv: r3.inv, after: r3.after });
});

test('CY-F1f 관찰 자체는 S · 난수를 바꾸지 않는다 · 정상 범위 밖에서는 관찰하지 않는다', () => {
  const T = makeCtx(); const s = base(T); setUnbound(T, s, 'loki', [grant(15, 'loki'), drop(28, 'loki')]);
  const snapS = JSON.stringify(s), c0 = T.calls();
  T.G('syncObserveMid(); conversionClock(); conversionBlocked()');
  check('CY-F1f-1 범위 밖 syncObserveMid · conversionClock: S 불변 · 난수 0 · 토큰 없음', JSON.stringify(s) === snapS && T.calls() === c0 && T.G('syncOuterToken') === null);
  const n = T.G("(() => { let k = -1; withScope('apply', {}, () => { syncObserveMid(); syncObserveMid(); k = syncOuterToken.obs.length; }); return k; })()");
  check('CY-F1f-2 범위 안 상태 변화 없으면 관찰 0건', n === 0, n);
});

// [정적] 현재 데이터에서 한 범위 안 두 번 이상의 holder 변경이 가능한 효과 조합이 있는가
test('CY-F1g [정적] 사건 · 모드 데이터에 한 효과(fx) 안 다중 소속 · 팔나 전이 조합 없음', () => {
  const T = makeCtx(); const all = [];
  const walk = (v, where) => { if (!v || typeof v !== 'object') return; if (Array.isArray(v)) { v.forEach((x, i) => walk(x, where + '[' + i + ']')); return; }
    const join = ['familia', 'recruit', 'falnaAccept', 'falnaRequest'].filter(k => k in v && (k !== 'familia' || ['roll', 'rebind'].includes(v.familia))).concat(v.godReturn === 'regrant' ? ['godReturn:regrant'] : []);
    const leave = (v.dropFamilia ? ['dropFamilia'] : []).concat(Array.isArray(v.clearFlags) && v.clearFlags.includes('falna') ? ['clearFlags:falna'] : []).concat(v.godReturn ? ['godReturn'] : []).concat(Array.isArray(v.flags) && v.flags.includes('falna') ? ['flags:falna'] : []);
    if (join.length + leave.length) all.push({ where, join, leave });
    for (const k of Object.keys(v)) if (k !== 'cond') walk(v[k], where + '.' + k); };   // cond(조건)는 효과가 아니다
  walk(T.G('EVENTS'), 'EVENTS'); walk(T.G('MODS'), 'MODS');
  // 적용 순서(applyEffects): godReturn → clearFlags → dropFamilia → familia → recruit → falnaAccept/Request. 가입 뒤 이탈이 같은 fx 에 오려면 godReturn:regrant + 이탈이거나, 가입 2개 이상이어야 한다.
  const multi = all.filter(x => x.join.length >= 2 || (x.join.includes('godReturn:regrant') && x.leave.some(l => l !== 'godReturn')) || x.leave.includes('flags:falna'));
  check('CY-F1g-1 다중 전이 가능 fx 0건', multi.length === 0, multi);
  check('CY-F1g-2 MODS.familias fx(입단 직후 중첩 apply)에 소속 · 팔나 전이 키 없음', !all.some(x => x.where.startsWith('MODS')), all.filter(x => x.where.startsWith('MODS')));
  const src = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
  const fk = src.split('\n').filter(l => /^FOLLOWUP_KINDS\.\w+ = /.test(l)).map(l => l.match(/^FOLLOWUP_KINDS\.(\w+)/)[1]);
  check('CY-F1g-3 후속 선택 종류 = [relocate, recruit_after_fail](소속 · 팔나 전이 함수 호출 없음은 CY-S1 ~ S3 호출자 고정으로 확인)', J(fk) === J(['relocate', 'recruit_after_fail']), fk);
});

// ── F-2: C1Y-4 가(exempt_no_clock) / 나(exempt_clock) 나란히 — P-1 직후 같은 해 P-2 · P-3 · P-4 ──
const TABLE = [];
function afterP1(v, attempt) {
  const T = makeCtx(); T.G(`CONVERSION_1Y.godReturn = ${J(v)}`);
  const s = base(T); s.pendingFollowup = null; setActive(T, s, 'loki', [grant(15, 'loki')]);   // F-2 는 바깥 시험 범위를 쓰지 않는다(대기 중 후속 선택 제거)
  T.G("apply({ godReturn: 'regrant' })");   // P-1: 실제 applyGodReturn(봉인 → 후보 선택 → completeConversion)
  const X = s.familia.id, L1 = T.G('lastConversionAge()');
  const other = ['hermes', 'freya', 'ares', 'hestia', 'ganesha'].find(id => id !== X && id !== 'loki' && fam(T, id));
  let prep = '', act = '';
  if (attempt === 'P-2') { prep = 'apply({ dropFamilia: true })'; act = `rollFamilia(${J(other)}, rollModeFor('roll'))`; }
  if (attempt === 'P-3') { prep = `apply({ clearFlags: ['falna'], dropFamilia: true }); rollFamilia(${J(other)}, rollModeFor('roll')); S.falnaAt = S.age; markFalnaDue();`; act = 'falnaOfferReady()'; }   // nextYear 의 카드 표시 판정 자리(같은 해)
  if (attempt === 'P-4') { prep = ''; act = `rollFamilia(${J(other)}, rollModeFor('rebind'))`; }   // [합성] 현재 사건 데이터에 rebind 없음(CY-7c)
  if (prep) T.G(prep);
  const blockedBefore = T.G('conversionBlocked()'), wouldConvert = attempt === 'P-3' ? T.G('grantWouldConvert()') : null;
  const n0 = s.falnaTransitions.length, log0 = (s.logHistory || []).length, c0 = T.calls(), age0 = s.age;
  const ret = T.G(act);
  let used = T.calls() - c0;
  let p3card = null;
  if (attempt === 'P-3') {   // 같은 해 카드 판정이 참이면 실제 카드(showEvent → choose '받는다')로 받는다. 거짓이면 카드 보류(표지 유지).
    p3card = ret === true;
    if (p3card) { const c1 = T.calls(); T.G('showEvent(falnaOfferEvent())'); T.G("choose(EVENTS.find(e => e.id === 'falna_offer').choices[0])"); used += T.calls() - c1; }
  }
  const added = s.falnaTransitions.slice(n0);
  const row = { policy: v, attempt, p1Holder: X, target: other, L_afterP1: L1, blockedBeforeAttempt: blockedBefore, grantWouldConvert: wouldConvert,
    result: attempt === 'P-3' ? (p3card ? 'card_shown_and_accepted' : 'card_withheld') : (ret === false ? 'rejected' : 'allowed'),
    rngUsed: used, ageAtAttempt: age0, offerPendingKept: attempt === 'P-3' ? !!(s.falnaOfferPending && s.falnaOfferPending.familiaId === other) : null, state: T.G('deriveFalnaState()'), holder: T.G('deriveFalnaHolder()'), familia: s.familia ? s.familia.id : null,
    L_after: T.G('lastConversionAge()'), rejections: added.filter(x => x.cause === 'rejected').map(x => ({ reason: x.reason || null, via: x.via || null, mode: x.mode || null })),
    transitionsAdded: added.filter(x => x.cause !== 'rejected').map(x => x.cause + ':' + x.from + '>' + x.to + ':' + x.holderTo),
    logLines: (s.logHistory || []).slice(log0).map(x => x.text).filter(t => /1년/.test(t)) };
  TABLE.push(row); return { T, s, row };
}
test('CY-F2 [합성 상태 · 실제 함수] P-1 직후 같은 해 P-2 · P-3 · P-4: 가 / 나 시계 · 차단 · 난수 · 상태 · 거부 기록', () => {
  for (const att of ['P-2', 'P-3', 'P-4']) {
    const a = afterP1('exempt_no_clock', att).row, b = afterP1('exempt_clock', att).row;
    check(`CY-F2 ${att} P-1 시계: 가 L = null · 나 L = 30`, a.L_afterP1 === null && b.L_afterP1 === 30, [a.L_afterP1, b.L_afterP1]);
    check(`CY-F2 ${att} 같은 P-1 결과(후보 선택 같은 난수): 가 · 나 P-1 보유 신 같음`, a.p1Holder === b.p1Holder, [a.p1Holder, b.p1Holder]);
    if (att === 'P-2') {
      check('CY-F2 P-2 가: 재입단 허용(active · 다른 신) · 난수 사용 · 거부 기록 0', a.result === 'allowed' && a.state === 'active' && a.holder === a.target && a.rngUsed > 0 && a.rejections.length === 0, a);
      check('CY-F2 P-2 나: 거부 · 난수 0 · unbound 유지 · 거부 기록 conversion_1y via rejoin · 연표 W-1', b.result === 'rejected' && b.rngUsed === 0 && b.state === 'unbound' && J(b.rejections) === J([{ reason: 'conversion_1y', via: 'rejoin', mode: 'legacy_rejoin' }]) && b.logLines.length === 1, b);
    }
    if (att === 'P-3') {
      check('CY-F2 P-3 가: 같은 해 카드 표시 → 수여(active · 다른 신) · 거부 기록 0', a.result === 'card_shown_and_accepted' && a.state === 'active' && a.holder === a.target && a.rejections.length === 0, a);
      check('CY-F2 P-3 나: 카드 보류(난수 0 · 표지 유지) · sealed 유지 · 거부 기록 conversion_1y via falna_offer · 연표 W-2', b.result === 'card_withheld' && b.rngUsed === 0 && b.offerPendingKept === true && b.state === 'sealed' && b.familia === b.target && J(b.rejections) === J([{ reason: 'conversion_1y', via: 'falna_offer', mode: null }]) && b.logLines.length === 1, b);
    }
    if (att === 'P-4') {
      check('CY-F2 P-4 가: rebind 허용(active · 다른 신) · 난수 사용', a.result === 'allowed' && a.holder === a.target && a.rngUsed > 0, a);
      check('CY-F2 P-4 나: 거부 · 난수 0 · 보유 신 = P-1 신 · 거부 기록 via rebind · 연표 W-1', b.result === 'rejected' && b.rngUsed === 0 && b.holder === b.p1Holder && J(b.rejections) === J([{ reason: 'conversion_1y', via: 'rebind', mode: 'legacy_rebind' }]) && b.logLines.length === 1, b);
    }
  }
  // 나: P-3 카드는 다음 해(31) 사건 표시 단계에서 다시 뜬다(R3-2 가 카드 보류)
  { const { T, s } = afterP1('exempt_clock', 'P-3'); TABLE.pop(); T.G('nextYear()');
    check('CY-F2 나: P-3 보류 카드가 다음 해(31) 표시', s.age === 31 && s.currentEventId === 'falna_offer' && s.falnaOfferPending && s.falnaOfferPending.familiaId === s.familia.id, { age: s.age, ev: s.currentEventId }); }
  // 나: 다음 해(31)에는 허용
  const { T, s } = afterP1('exempt_clock', 'P-4'); TABLE.pop(); setAge(s, 31);
  const c0 = T.calls(); T.G("rollFamilia('hermes' === s_ph() ? 'freya' : 'hermes', 'legacy_rebind')".replace('s_ph()', J(s.familia.id)));
  check('CY-F2 나: P-1 다음 해(31) P-4 허용(난수 사용)', T.calls() > c0 && T.G('conversionBlocked()') === true && T.G('lastConversionAge()') === 31);
  // P-1 자체는 나에서도 1년 제한의 예외(직전 개종 30 → 같은 해 송환 재수여 허용)
  const T2 = makeCtx(); T2.G("CONVERSION_1Y.godReturn = 'exempt_clock'"); const s2 = base(T2); setActive(T2, s2, 'loki', [grant(15, 'hestia'), drop(20, 'hestia'), rejoin(30, 'loki')]);
  const c2 = T2.calls(); T2.G("apply({ godReturn: 'regrant' })");
  check('CY-F2 나: 직전 개종 같은 해에도 P-1 자체는 허용(예외) · 늦은 검사 진단 0', T2.G('deriveFalnaState()') === 'active' && s2.familia.id !== 'loki' && T2.calls() - c2 === 1 && !T2.G("syncInvariantLog.some(x => x.kind === 'conversion_1y_late')"));
  check('CY-F2 구현 기본값 = 나(exempt_clock)', makeCtx().G('CONVERSION_1Y.godReturn') === 'exempt_clock');
});

R.finish('d9_qa1_test');
const ti = process.argv.indexOf('--table');
if (ti > 0 && process.argv[ti + 1]) fs.writeFileSync(process.argv[ti + 1], JSON.stringify(TABLE, null, 1) + '\n');
