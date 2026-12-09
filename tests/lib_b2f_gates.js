// B2 가족 3항목 활성화(루카 사전 승인 2026-12-09, ChatGPT B2F QA2 1차 통과 2026-12-09) 공용 시험 도구.
// 활성화 뒤 디스크의 B2F_GATES 기본값은 3개 모두 true 다. 꺼진 동작 · 활성화 전 기준(f02ca56)과의 비교가 필요한 시험은
// 이 패치로 관문을 끈 격리 사본을 만든다(의도적 시험 변경). 디스크의 게임 파일은 바꾸지 않는다. lib_b2_gates.js 의 B2_OFF 와 같은 방식.
'use strict';
const fs = require('fs'), path = require('path');
const GAME_ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
function b2fLineOf(root = GAME_ROOT) {
  const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(/const B2F_GATES = \{[^}]*\};/g) || [];
  if (m.length !== 1) throw new Error('B2F_GATES 줄 1회 일치 아님: ' + m.length);
  return m[0];
}
function b2fGatePatch(g = {}, root = GAME_ROOT) {
  const v = k => !!g[k];
  const cur = b2fLineOf(root), to = `const B2F_GATES = { household: ${v('household')}, inheritance: ${v('inheritance')}, orphan: ${v('orphan')} };`;
  return cur === to ? [] : [['script.js', cur, to]];
}
const B2F_OFF = b2fGatePatch({});
module.exports = { B2F_OFF, b2fGatePatch, b2fLineOf };
