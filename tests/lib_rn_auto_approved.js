// RN-AUTO(2026-12-24, 같은 시드 반복 결과가 갈리던 문제 수정) 승인 변경 되돌림 도구. 시험 하네스 전용.
// showEvent 의 자동 선택 예약이 자기 사건의 단추만 누르게 한 변경(줄 수 같음). 옛 판과 함수를 통째로 비교하는 시험(u3 U3-4 · w15_hazard_qa1 QA-0d · QA-1)이 이 변경만 되돌려 비교하도록 쓴다(의도적 시험 변경).
// 되돌림은 승인 값과 정확히 1회 일치할 때만 한다(아니면 예외).
const L = lines => lines.map(l => l + '\n').join('');
const RN_AUTO_SCRIPT = [
  [L([
    "    if ($('auto').checked) { const own = [...$('choices').querySelectorAll('button')]; scheduleAuto(() => {   // 2026-12-24 RN-AUTO: 이 사건의 단추를 기억",
    "        const bs = [...$('choices').querySelectorAll('button')].filter(x => own.includes(x)); if (!bs.length) return;   // 사람이 먼저 골라 화면이 바뀌었으면 남은 예약은 아무것도 누르지 않는다(난수 0) — 다음 화면을 대신 누르던 문제"
  ]), L([
    "    if ($('auto').checked) scheduleAuto(() => {",
    "        const bs = $('choices').querySelectorAll('button');"
  ])],
  [L([
    "        if (def) def.click(); else if (bs.length) bs[Math.floor(Math.random() * bs.length)].click();",
    "    }, 800); }",
    "    return true;   // E-1.3: 정상 표시"
  ]), L([
    "        if (def) def.click(); else if (bs.length) bs[Math.floor(Math.random() * bs.length)].click();",
    "    }, 800);",
    "    return true;   // E-1.3: 정상 표시"
  ])],
];
const RN_AUTO_OFF = RN_AUTO_SCRIPT.map(([a, b]) => ['script.js', a, b]);
function stripRnAutoScript(src) { let s = src; for (const [a, b] of RN_AUTO_SCRIPT) { if (s.split(a).length !== 2) throw new Error('RN-AUTO 되돌림 불일치: ' + a.slice(0, 60)); s = s.replace(a, () => b); } return s; }
module.exports = { RN_AUTO_SCRIPT, RN_AUTO_OFF, stripRnAutoScript };
