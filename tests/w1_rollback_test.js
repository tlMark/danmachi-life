// W-1 활성화 뒤 롤백 시험 — ChatGPT 1차 QA(2026-12-06) 보완 B3(RB-M7/M8 보강).
// f1_transition_test 의 RB-M7/M8 fixture(서포터 전직 resolve 안에서 실제 tryLevelUp Lv.1 → Lv.2, 지점 e = 퇴직금 연표 직후 예외)를 그대로 써서
// 발전 어빌리티가 (0) 꺼진 사본 (1) 켜짐 · 이전 보유 없음 · 이번에 발현 (2) 켜짐 · 이전 보유 있음 · 이번에 하나 더 (3) 켜짐 · 필드 자체가 없음
// 네 상태에서 정상 실행 기대값과 예외 뒤 복원(S 전체 · devAbilities · devAbilityHistory · logHistory · levelHistory 의 내용과 존재 여부)을 본다.
// 모든 사례는 [합성 상태 주입 · 시험용 퇴직금 액수]. 게임 코드는 바꾸지 않는다.
// 사용: node tests/w1_rollback_test.js — 실패 1건 이상이면 종료 코드 1. 변이: node tests/w1_rollback_mutation.js
const { makeReporter, snap } = require('./lib_f1_ctx');
const { openFollowup } = require('./lib_f1_fixture');
const { W1_OFF } = require('./lib_w1_gates.js');
const { check, test, finish } = makeReporter();
const AMT_PATCH = [['script.js', 'const SEVERANCE_AMOUNT = null;', 'const SEVERANCE_AMOUNT = 1234;']];   // 시험용 값(실제 액수 아님)
const RB_EXC = ['pendingFollowup', 'currentEventId', 'syncBaseline'];
const unbound = "S.flags.push('falna'); S.falnaState = 'unbound'; S.falnaHistory = [{ familiaId: 'loki', at: 15, membershipIndex: 0 }]; ";
const M7 = unbound + "S.level = 1; S.maxLevel = 1; S.feat = 1; S.excelia = 0; S.hidden = 0; S.abil = { str: 600, vit: 0, dex: 0, agi: 0, mag: 0 }; S.alias = gachaData.aliases.find(a => a.id === 'none'); S.levelHistory = [{ age: 15, kind: 'falna', from: 0, to: 1 }]; S.items = []; recompute();";
const HELD_BS = "S.devAbilities = Object.freeze([Object.freeze({ id: 'blacksmith', rank: 'H', exp: 5, acquiredAtLevel: 2, age: 16 })]); S.devAbilityHistory = [Object.freeze({ kind: 'acquire', id: 'blacksmith', from: null, to: 'I', level: 2, age: 16 }), Object.freeze({ kind: 'rank_up', id: 'blacksmith', from: 'I', to: 'H', level: 2, age: 18 })];";
const INJ_E = "globalThis.__inj = true; { const o = sayDomOnly; sayDomOnly = function (t) { const r = o.apply(this, arguments); if (globalThis.__inj && /퇴직금/.test(t)) { globalThis.__inj = false; throw new Error('inj-e'); } return r; }; }";
const J = v => JSON.stringify(v, (k, x) => (typeof x === 'number' && !Number.isFinite(x)) ? String(x) : x);
const has = (s, k) => Object.prototype.hasOwnProperty.call(s, k);
const DA_LINE = /^발전 어빌리티 【/;
const CASES = {
  W0: { name: '관문 끈 사본(발전 어빌리티 없음 · 기존 기대값)', patch: W1_OFF, extra: '', gain: null },
  W1: { name: '켜짐 · 이전 보유 없음 · 이번 승급에서 조합 발현(실제 정의)', patch: [], extra: '', gain: 'mixing' },
  W2: { name: '켜짐 · 단야 H 보유(합성) · 이번 승급에서 조합 하나 더', patch: [], extra: HELD_BS, gain: 'mixing' },
  W3: { name: '켜짐 · devAbilities · devAbilityHistory · levelHistory 필드 자체가 없음', patch: [], extra: 'delete S.devAbilities; delete S.devAbilityHistory; delete S.levelHistory;', gain: 'mixing' }
};
const open = c => { const f = openFollowup({ job: 'healer', tenure: 5, age: 20, ctx: { patch: AMT_PATCH.concat(c.patch) } }); f.T.G(M7); if (c.extra) f.T.G(c.extra); return f; };
const state = s => ({ hasDa: has(s, 'devAbilities'), da: J(s.devAbilities), daRef: s.devAbilities, hasDh: has(s, 'devAbilityHistory'), dh: J(s.devAbilityHistory), dhRef: s.devAbilityHistory, dhLen: Array.isArray(s.devAbilityHistory) ? s.devAbilityHistory.length : null,
  dhItems: Array.isArray(s.devAbilityHistory) ? s.devAbilityHistory.slice() : null, hasLh: has(s, 'levelHistory'), lh: J(s.levelHistory), lhRef: s.levelHistory, log: J(s.logHistory), logLen: s.logHistory.length });

for (const [id, c] of Object.entries(CASES)) {
  test('RB-' + id + ' 정상 실행(실제 레벨업 · 연표 · 상태): ' + c.name + ' [합성 상태 주입]', () => {
    const n = open(c); const b = state(n.s);
    n.T.G("chooseFollowup('supporter')");
    const s = n.s, added = s.logHistory.slice(b.logLen).map(x => x.text || '');
    const daLines = added.filter(t => DA_LINE.test(t));
    check('RB-' + id + 'a 레벨 1→2 · levelHistory 에 levelup 1→2 한 줄 추가', s.level === 2 && Array.isArray(s.levelHistory) && s.levelHistory.filter(h => h.kind === 'levelup' && h.from === 1 && h.to === 2).length === 1, { lh: s.levelHistory });
    if (!c.gain) {
      check('RB-' + id + 'b 발전 어빌리티 변화 0 · 연표 줄 0 · 연표 +4(전직 · 레벨업 · 이명 · 퇴직금)', J(s.devAbilities) === b.da && J(s.devAbilityHistory) === b.dh && daLines.length === 0 && added.length === 4, { added });
    } else {
      const prev = b.hasDa ? JSON.parse(b.da) : [];
      check('RB-' + id + 'b 발현: devAbilities = 이전 + ' + c.gain + ' I(동결) · 이력 + acquire 1(Lv.2) · 연표 발전 어빌리티 1줄 · 연표 +5', Array.isArray(s.devAbilities) && Object.isFrozen(s.devAbilities) && s.devAbilities.length === prev.length + 1
        && s.devAbilities.some(r => r.id === c.gain && r.rank === 'I' && r.acquiredAtLevel === 2) && prev.every(p => s.devAbilities.some(r => J(r) === J(p)))
        && s.devAbilityHistory.length === (b.dhLen || 0) + 1 && J(s.devAbilityHistory[s.devAbilityHistory.length - 1]) === J({ kind: 'acquire', id: c.gain, from: null, to: 'I', level: 2, age: 20 })
        && daLines.length === 1 && added.length === 5, { da: s.devAbilities, dh: s.devAbilityHistory, added });
      // 연표 순서: 전직 → 레벨업 → 이명 → 발전 어빌리티 → 퇴직금
      const order = added.map(t => /^직업이/.test(t) ? 'job' : /위계가 승화/.test(t) ? 'lv' : /이명/.test(t) ? 'alias' : DA_LINE.test(t) ? 'da' : /퇴직금/.test(t) ? 'sev' : '?');
      check('RB-' + id + 'c 연표 순서 전직 → 레벨업 → 이명 → 발전 어빌리티 → 퇴직금', J(order) === J(['job', 'lv', 'alias', 'da', 'sev']), order);
      check('RB-' + id + 'c2 생애 요약 줄(devAbilitySummary)에 조합 I 표시(RB-k 의 양성 대조)', /조합 I/.test(n.T.G('devAbilitySummary(S)') || ''), n.T.G('devAbilitySummary(S)'));
      if (b.dhItems) check('RB-' + id + 'd 기존 이력 항목 참조 · 내용 불변(append-only)', b.dhItems.every((e, i) => s.devAbilityHistory[i] === e));
    }
  });
  test('RB-' + id + ' 예외(지점 e, 퇴직금 연표 직후) → 원자 롤백: ' + c.name + ' [예외 주입 · 합성 상태]', () => {
    const n = open(c); n.T.G(INJ_E);
    const pre = snap(n.s, RB_EXC), b = state(n.s), sum0 = n.T.G('devAbilitySummary(S)');
    let err = null; try { n.T.G("chooseFollowup('supporter')"); } catch (e) { err = e; }
    const s = n.s, a = state(s);
    check('RB-' + id + 'e 예외 발생 · 정지', !!err && n.T.G('progressHalted') === true, String(err));
    check('RB-' + id + 'f S 전체 = 스냅숏(제외: pending · currentEventId · syncBaseline)', snap(s, RB_EXC) === pre);
    check('RB-' + id + 'g devAbilities 존재 여부 · 참조 · 내용 복원', a.hasDa === b.hasDa && a.daRef === b.daRef && a.da === b.da, { before: [b.hasDa, b.da], after: [a.hasDa, a.da] });
    check('RB-' + id + 'h devAbilityHistory 존재 여부 · 참조 · 길이 · 내용 · 항목 참조 복원', a.hasDh === b.hasDh && a.dhRef === b.dhRef && a.dhLen === b.dhLen && a.dh === b.dh && (!b.dhItems || b.dhItems.every((e, i) => s.devAbilityHistory[i] === e)), { before: [b.hasDh, b.dhLen], after: [a.hasDh, a.dhLen] });
    check('RB-' + id + 'i logHistory 길이 · 내용 복원(발전 어빌리티 줄 없음)', a.logLen === b.logLen && a.log === b.log && !s.logHistory.some(x => DA_LINE.test(x.text || '')));
    check('RB-' + id + 'j levelHistory 존재 여부 · 참조 · 내용 복원 · 레벨 1', a.hasLh === b.hasLh && a.lhRef === b.lhRef && a.lh === b.lh && s.level === 1 && s.maxLevel === 1, { before: [b.hasLh, b.lh], after: [a.hasLh, a.lh] });
    // 생애 요약 줄(결과 화면 DA-6)도 복원된 S 기준: 예외 전과 같다(이번 발현 조합이 남지 않음)
    check('RB-' + id + 'k 생애 요약 줄(devAbilitySummary) = 예외 전 값 · 조합 없음', n.T.G('devAbilitySummary(S)') === sum0 && !/조합/.test(n.T.G('devAbilitySummary(S)') || ''), [sum0, n.T.G('devAbilitySummary(S)')]);
  });
}
test('RB-W4 예외 뒤 새 생애: 정지 해제 · 발전 어빌리티 빈 상태(승계 없음)', () => {
  const n = open(CASES.W2); n.T.G(INJ_E); try { n.T.G("chooseFollowup('supporter')"); } catch (_) {}
  n.T.G('startLife()'); const s2 = n.T.S();
  check('RB-W4 새 생애 정상 시작 · devAbilities [] · devAbilityHistory []', n.T.G('progressHalted') === false && Array.isArray(s2.devAbilities) && s2.devAbilities.length === 0 && Array.isArray(s2.devAbilityHistory) && s2.devAbilityHistory.length === 0);
});
finish('w1_rollback_test');
