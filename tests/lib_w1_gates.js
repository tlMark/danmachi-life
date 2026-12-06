// W-1 발전 어빌리티 활성화(루카 승인 2026-12-06: "W-1 기능을 활성화하고 기준선 갱신, 수렵자는 현 조건 유지", ChatGPT 1차 r5b 통과) 공용 시험 도구.
// 활성화 뒤 디스크의 W1_GATES 기본값은 { acquire: true, growth: true, effect: true } 다. 꺼진 동작 · 활성화 전 기준과의 비교가 필요한 시험은
// 이 패치로 관문을 끈 격리 사본을 만든다(의도적 시험 변경). 디스크의 게임 파일은 바꾸지 않는다. lib_c8_approved.js 의 C8_OFF 와 같은 방식.
'use strict';
const fs = require('fs'), path = require('path');
const GAME_ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
function w1LineOf(root = GAME_ROOT) {
  const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(/const W1_GATES = \{[^}]*\};/g) || [];
  if (m.length !== 1) throw new Error('W1_GATES 줄 1회 일치 아님: ' + m.length);
  return m[0];
}
function w1GatePatch(a, g, e, root = GAME_ROOT) { const cur = w1LineOf(root), to = `const W1_GATES = { acquire: ${!!a}, growth: ${!!g}, effect: ${!!e} };`; return cur === to ? [] : [['script.js', cur, to]]; }
const W1_OFF = w1GatePatch(false, false, false);
module.exports = { W1_OFF, w1GatePatch, w1LineOf };
