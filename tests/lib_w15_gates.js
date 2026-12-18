// W15 활성화(루카 카드 2026-12-18 "1·2단계 함께 켜고 기준선 갱신", ChatGPT QA1 1차 통과 뒤) 공용 시험 도구.
// 활성화 뒤 디스크의 W15_GATES 는 모두 true 다. 꺼진 동작 · 활성화 전 기준(3d82f63 이하)과의 비교가 필요한 시험은
// 이 패치로 관문을 끈 격리 사본을 만든다(의도적 시험 변경). 디스크의 게임 파일은 바꾸지 않는다. lib_falnai0_gates.js 의 FI0_OFF 와 같은 방식.
// high_excelia 문구 수정(W15-4)은 hazard 관문 안(applyW15Hazard)에서만 적용되므로 W15_OFF 사본은 이전 문구 그대로다.
'use strict';
const fs = require('fs'), path = require('path');
const GAME_ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
function w15Line(root = GAME_ROOT) {
  const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(/const W15_GATES = \{[^}]*\};/g) || [];
  if (m.length !== 1) throw new Error('W15_GATES 줄 1회 일치 아님: ' + m.length);
  return m[0];
}
function w15GatePatch(g = {}, root = GAME_ROOT) {
  const to = `const W15_GATES = { record: ${!!g.record}, narrative: ${!!g.narrative}, table: ${!!g.table}, hazard: ${!!g.hazard} };`, cur = w15Line(root);
  return cur === to ? [] : [['script.js', cur, to]];
}
const W15_OFF = w15GatePatch();   // 끔 = 활성화 전(3d82f63 기준선) 구성
module.exports = { W15_OFF, w15GatePatch, w15Line };
