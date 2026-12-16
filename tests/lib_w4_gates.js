// W-4 마법 · 스킬 목록 활성화(루카 결정 카드 2026-12-16 "지금 켜기(병합은 따로)") 공용 시험 도구.
// 활성화 뒤 디스크의 W4_GATES.list 는 true 다. W-4 가 없던 판(예: 1f6c609)과 S 전체 · 화면을 대조하는 시험은
// 이 패치로 관문을 끈 격리 사본을 만든다(의도적 시험 변경). 디스크의 게임 파일은 바꾸지 않는다. lib_falnai0_gates.js 와 같은 방식.
'use strict';
const fs = require('fs'), path = require('path');
const GAME_ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
function w4Line(root = GAME_ROOT) {
  const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(/const W4_GATES = \{[^}]*\};/g) || [];
  if (m.length !== 1) throw new Error('W4_GATES 줄 1회 일치 아님: ' + m.length);
  return m[0];
}
function w4GatePatch(g = {}, root = GAME_ROOT) {
  const to = `const W4_GATES = { list: ${!!g.list} };`, cur = w4Line(root);
  return cur === to ? [] : [['script.js', cur, to]];
}
const W4_OFF = w4GatePatch();   // 끔 = 활성화 전(0ecc2e2 이전) 구성
module.exports = { W4_OFF, w4GatePatch, w4Line };
