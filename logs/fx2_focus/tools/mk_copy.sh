#!/bin/bash
# FX2 측정 사본 만들기(2026-12-26 FK-1 '고른 초점 유지' 규칙에 맞춰 다시 씀. 옛 판은 git 511d766). 사용: mk_copy.sh <변형> <사본 폴더>. 저장소 파일은 바꾸지 않는다.
#   on   = 관문 둘 다 켬 · 초점 자동(고르지 않은 생애)
#   r0   = 관문 끔 · 휴식 유지 | r1 = rest 켬 · 휴식 유지      (12세부터 고를 수 있으면 고르고 바꾸지 않음 = 한 번 고르고 그대로 둔 플레이어)
#   w0   = 관문 끔 · 일 유지   | w1 = work 켬 · 일 유지        (모험자가 되면 게임 규칙대로 풀리고, 다시 고를 수 있게 되면 다시 고름)
#   r0b1 · r0b2 · w0b1 · w0b2 = r0 · w0 과 규칙이 같고 12세 뒤 첫 추첨 직전에 난수만 1 · 2회 버림 → 우연만 다른 비교군
# 초점은 화면 선택 상자와 같은 두 값(b2FocusUi · b2FocusAge)만 넣고 실제 b2FocusValid · 초기화 코드를 지난다. 계측은 난수 0(on 이 기준선과 같은지로 확인).
set -eu
V=$1; D=$2; ROOT=$(cd "$(dirname "$0")/../../.." && pwd); mkdir -p "$D"
git -C "$ROOT" ls-files -z -- '*.js' core tests/lib ':!archive' ':!measure' ':!logs' | (cd "$ROOT" && tar --null -T - -c) | tar -x -C "$D"
node - "$D" "$V" <<'N'
const fs = require('fs'), path = require('path'), [, , dir, v] = process.argv, F = { s: path.join(dir, 'script.js'), t: path.join(dir, 'test_runner.js') };
const T = { s: fs.readFileSync(F.s, 'utf8'), t: fs.readFileSync(F.t, 'utf8') };
const rep = (k, a, b) => { if (T[k].split(a).length !== 2) throw new Error('일치 1회 아님: ' + a.slice(0, 50)); T[k] = T[k].replace(a, () => b); };
const m = /^(on|r0|r1|w0|w1)(?:b([12]))?$/.exec(v); if (!m || (m[2] && !/^[rw]0$/.test(m[1]))) throw new Error('모르는 변형 ' + v);
const rest = m[1] === 'on' || m[1] === 'r1', work = m[1] === 'on' || m[1] === 'w1', focus = m[1][0] === 'r' ? 'rest' : m[1][0] === 'w' ? 'work' : null;
rep('s', T.s.match(/const FX2_GATES = \{[^}]*\};/)[0], `const FX2_GATES = { rest: ${rest}, work: ${work} };`);
rep('s', '        const yearCondSnaps = new Map();', '        fxmSel(); const yearCondSnaps = new Map();');
const DRAW = "        const e = getRandomItemByWeight([...pool, { w: 5, none: true }], 'w'); b2FocusAfterDraw();";
rep('s', DRAW, '        fxmPre(pool);\n' + DRAW + ' fxmPost(e);');
T.s += `
// [측정 사본 전용]
var FXM = ${JSON.stringify({ focus, burn: +(m[2] || 0) })}, fxmGen = null, fxmM = null;
function fxmLife() { if (fxmGen !== lifeGen || !fxmM) { fxmGen = lifeGen; fxmM = { draws: 0, act: 0, eff: 0, pick: 0, burned: false, up0: 0, up1: 0, dn0: 0, dn1: 0, cd: 0, ca: 0, ce: 0, badD: 0, job: {} }; } return fxmM; }
function fxmSel() {
    const M = fxmLife(); if (S.age < B2_DATA.focusFrom) return;
    if (FXM.burn && !M.burned) { M.burned = true; for (let i = 0; i < FXM.burn; i++) Math.random(); }
    if (!FXM.focus || b2FocusUi === FXM.focus || !b2FocusAllowed().includes(FXM.focus)) return;
    b2FocusUi = FXM.focus; b2FocusAge = S.age; M.pick++;
}
function fxmPre(pool) {   // 같은 추첨 상태에서 끈 배율 · 켠 배율의 확률을 함께 계산(읽기만)
    if (S.age < B2_DATA.focusFrom) return;
    const M = fxmLife(), f = b2FocusNow(); M.draws++; if (S.job === 'child') M.cd++; if (!f) return; M.act++; if (S.job === 'child') M.ca++;
    let t0 = 5, t1 = 5, u0 = 0, u1 = 0, d0 = 0, d1 = 0, hit = false;
    for (const r of pool) {
        const e = EVENTS.find(x => x.id === r.id), cat = b2FocusCat.get(r.id), old = f === 'rest' ? (cat && cat.has('dungeon') ? B2_DATA.focusRestDungeon : 1) : cat && cat.has(f) ? B2_DATA.focusMul : 1;
        const calm = FX2_DATA.calm.includes(r.id), risky = fx2Risky(e), cw = S.job === 'child' && FX2_DATA.childWork.includes(r.id);
        const neu = f === 'rest' ? (calm ? B2_DATA.focusMul : risky ? B2_DATA.focusRestDungeon : old) : f === 'work' && cw ? B2_DATA.focusMul : old;
        const on = f === 'rest' ? FX2_GATES.rest : FX2_GATES.work, cur = on ? neu : old, b = r.w / cur; if (cur !== 1) hit = true;
        t0 += b * old; t1 += b * neu;
        if (f === 'rest' ? calm : cw) { u0 += b * old; u1 += b * neu; } else if (f === 'rest' && risky) { d0 += b * old; d1 += b * neu; }
    }
    if (hit) { M.eff++; if (S.job === 'child') M.ce++; } const J = M.job[S.job] || (M.job[S.job] = [0, 0]); J[0]++; if (hit) J[1]++;
    M.up0 += u0 / t0; M.up1 += u1 / t1; M.dn0 += d0 / t0; M.dn1 += d1 / t1;
}
function fxmPost(e) {   // 비모험자(소속 서포터 제외) · 팔나 없는 사람에게 던전 사건이 나왔는지
    if (!e.none && (EVENT_AREA[e.id] || [])[0] === 'dungeon' && !(S.flags.includes('falna') && (S.job === 'adventurer' || (S.job === 'supporter' && S.familia)))) fxmLife().badD++;
}
function fxmTake() { const M = fxmLife(); fxmM = null; return M; }
`;
rep('t', 'ev: currentLifeEvents.slice() });', 'ev: currentLifeEvents.slice(), fxm: fxmTake() });');
for (const k in F) fs.writeFileSync(F[k], T[k]);
N
