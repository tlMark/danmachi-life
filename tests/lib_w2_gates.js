// W-2 행운 활성화(루카 승인 2026-12-07: "행운 게이트 활성화와 기준선 갱신의 승인을 허가합니다", ChatGPT 재검수 1차 통과 fa5d46d) 공용 시험 도구.
// 활성화 뒤 디스크의 W2_GATES 기본값은 { luck: true } 다. 꺼진 동작 · 활성화 전 기준(d938034)과의 비교가 필요한 시험은
// 이 패치로 관문을 끈 격리 사본을 만든다(의도적 시험 변경). 디스크의 게임 파일은 바꾸지 않는다. lib_w1_gates.js 의 W1_OFF 와 같은 방식.
'use strict';
const fs = require('fs'), path = require('path');
const GAME_ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
function w2LineOf(root = GAME_ROOT) {
  const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(/const W2_GATES = \{[^}]*\};/g) || [];
  if (m.length !== 1) throw new Error('W2_GATES 줄 1회 일치 아님: ' + m.length);
  return m[0];
}
function w2GatePatch(luck, root = GAME_ROOT) { const cur = w2LineOf(root), to = `const W2_GATES = { luck: ${!!luck} };`; return cur === to ? [] : [['script.js', cur, to]]; }
const W2_OFF = w2GatePatch(false);
module.exports = { W2_OFF, w2GatePatch, w2LineOf };
