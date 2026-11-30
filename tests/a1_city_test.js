// P5 A1 · A1-연령 · A2 시험(D-A1 r1 §5 A1-4 · A1-5, 사용자 결정 2026-11-30 DECISION_LOG v29).
// 표기: [합성] 팔나 상태·나이·hp 를 시험이 직접 만든다(실제 생애에서 도달한 상태가 아님). 표시·선택은 실제 EVENTS·visibleChoices·showEvent·choose 를 쓴다.
//       실제 생애 결과(노출·선택·위업·레벨·사망 분포)는 48k 전후 비교에서 따로 보고한다.
// 사용: node tests/a1_city_test.js — 실패 1건 이상이면 종료 코드 1.
const { makeCtx, makeReporter, setAge } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const STATES = ['none', 'active', 'unbound', 'sealed'];
const L0 = '이웃을 대피시키는 일을 돕는다', L1 = '안전한 곳으로 피신한다', L2 = '불길 속에 남은 주민을 구하러 들어간다';

// [합성] feat_p5_test life() 와 같은 방식: 팔나 상태를 플래그·소속·이력으로 직접 구성
function life(T, st, { phase = 20, age, hp = 100 } = {}) {
  T.G('startLife()'); const s = T.S(); setAge(s, phase); if (age !== undefined) { s.age = age; s.chronologicalAge = age; }
  s.hp = hp; s.pendingFollowup = null; s.currentEventId = null; T.G("$('choices').innerHTML = ''");
  s.flags = s.flags.filter(f => f !== 'falna'); s.familia = null; s.falnaHistory = []; s.falnaHolder = null;
  const fam = T.G('gachaData.familias[0]');
  if (st === 'active') { s.flags.push('falna'); s.familia = fam; s.falnaHistory.push({ familiaId: fam.id, at: 15, membershipIndex: 0 }); s.falnaHolder = fam.id; }
  if (st === 'unbound') { s.flags.push('falna'); s.falnaHistory.push({ familiaId: fam.id, at: 15, membershipIndex: 0 }); }
  if (st === 'sealed') { s.falnaHistory.push({ familiaId: fam.id, at: 15, membershipIndex: 0 }); }
  s.falnaState = st;
  return s;
}
const visLabels = T => T.G("visibleChoices(EVENTS.find(e => e.id === 'city_disaster')).map(c => c.label + (c.cond && c.cond.flags ? '{falna}' : c.cond && c.cond.noFlags ? '{nofalna}' : ''))");

test('A1-T1 [합성] 4 상태 × 육체 나이 15·16·80·81 × hp 18·19 — 보이는 선택지', () => {
  for (const st of STATES) for (const phase of [15, 16, 80]) for (const hp of [18, 19]) {
    const T = makeCtx(); life(T, st, { phase, hp }); const falna = T.G('hasFalna()');
    const want = [L0, L1].concat(phase >= 16 && phase <= 80 && hp >= 19 ? [L2 + (falna ? '{falna}' : '{nofalna}')] : []);
    check(`A1-T1 ${st} phase=${phase} hp=${hp} → ${want.length} 개${want.length === 3 ? (falna ? '(팔나판)' : '(비팔나판)') : ''}`, J(visLabels(T)) === J(want), visLabels(T));
  }
  // 사건 조건(age 10~80)의 경계 밖은 사건 자체가 안 나오므로, 선택지 조건만 따로 본다
  const T = makeCtx(); life(T, 'active', { phase: 81 });
  check('A1-T1b 선택지 조건 age [16,80]: 육체 나이 81 → 거짓', T.G("choiceMatch(EVENTS.find(e => e.id === 'city_disaster').choices[2].cond)") === false);
});

test('A1-T2 [합성] 달력 나이와 육체 나이가 다를 때 육체 나이로 판정(노화 억제 종족 가정)', () => {
  for (const [phase, age, want] of [[15, 40, 2], [16, 12, 3], [16, 200, 3], [15, 15, 2]]) {
    const T = makeCtx(); life(T, 'active', { phase, age });
    check(`A1-T2 육체 ${phase} · 달력 ${age} → 선택지 ${want} 개`, visLabels(T).length === want, visLabels(T));
  }
});

test('A1-T3 [합성] showEvent 버튼 순서 = [0] · [1] · [2](보이는 복제본 하나)', () => {
  for (const st of STATES) {
    const T = makeCtx(); life(T, st, { phase: 30 });
    T.G("showEvent(EVENTS.find(e => e.id === 'city_disaster'))");
    check(`A1-T3 ${st} 버튼 = [${L0}, ${L1}, ${L2}]`, J(T.buttons().map(b => b.textContent)) === J([L0, L1, L2]), T.buttons().map(b => b.textContent));
  }
});

test('A1-T4 [합성] 실제 choose — 팔나판 성공 feat+1·bond+5 / 비팔나판 성공 feat 0·bond+5 / 실패 hp −18 · 사망 0', () => {
  for (const st of ['active', 'none']) {
    const seen = { ok: 0, fail: 0 };
    for (let seed = 1; seed <= 60 && (!seen.ok || !seen.fail); seed++) {
      const T = makeCtx({ seed }); const s = life(T, st, { phase: 30, hp: 19 }); s.power = 0;   // p = .6(능력치 보정 0)
      const before = { feat: s.feat, bond: s.bond, hp: s.hp };
      T.G("showEvent(EVENTS.find(e => e.id === 'city_disaster'))");
      const idx = T.G(`(() => { const e = EVENTS.find(x => x.id === 'city_disaster'); return e.choices.indexOf(visibleChoices(e)[2]); })()`);
      T.G(`choose(EVENTS.find(x => x.id === 'city_disaster').choices[${idx}])`);
      const after = { feat: s.feat, bond: s.bond, hp: s.hp, cause: s.cause || null, result: T.G("document.getElementById('screen-result').classList.contains('active')") };
      const okv = after.bond === before.bond + 5 && after.hp === before.hp, failv = after.hp === before.hp - 18 && after.bond === before.bond;
      if (okv) { seen.ok++; check(`A1-T4 ${st} seed ${seed} 성공 → feat +${st === 'active' ? 1 : 0}`, after.feat === before.feat + (st === 'active' ? 1 : 0), { before, after }); }
      else if (failv) { seen.fail++; check(`A1-T4 ${st} seed ${seed} 실패 → hp 19 → 1 · feat 불변 · 사망 아님`, after.hp === 1 && after.feat === before.feat && !after.cause && !after.result, { before, after }); }
      else check(`A1-T4 ${st} seed ${seed} 성공·실패 어느 쪽 효과와도 같아야 함`, false, { before, after });
      check(`A1-T4 ${st} seed ${seed} 선택한 복제본 = ${st === 'active' ? '팔나판 [2]' : '비팔나판 [3]'}`, idx === (st === 'active' ? 2 : 3), idx);
    }
    check(`A1-T4 ${st} 성공·실패 두 갈래 모두 실제로 지나감`, seen.ok > 0 && seen.fail > 0, seen);
  }
});

test('A1-T5 [합성] 숨은 쪽 직접 호출 거부(나이 15 · hp 18 · 반대 복제본) — 상태·난수 불변', () => {
  for (const [st, phase, hp, idx] of [['active', 15, 100, 2], ['active', 30, 18, 2], ['active', 30, 100, 3], ['none', 30, 100, 2]]) {
    const T = makeCtx(); const s = life(T, st, { phase, hp });
    const d0 = T.G("followupDiagLog.filter(d => d.event === 'hidden_choice_rejected').length"), c0 = T.calls(), f0 = s.feat, h0 = s.hp;
    T.G(`S.currentEventId = 'city_disaster'; choose(EVENTS.find(e => e.id === 'city_disaster').choices[${idx}])`);
    check(`A1-T5 ${st} phase=${phase} hp=${hp} [${idx}] → hidden_choice_rejected · 난수 0 · feat·hp 불변`,
      T.G("followupDiagLog.filter(d => d.event === 'hidden_choice_rejected').length") === d0 + 1 && T.calls() === c0 && s.feat === f0 && s.hp === h0);
  }
});

R.finish('a1_city_test');
