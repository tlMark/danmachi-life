// B2H 재능 공개 · 부모의 과거 활성화(루카 승인 2026-12-10 "승인합니다", ChatGPT B2H QA2 1차 통과) 공용 시험 도구.
// 활성화 뒤 디스크의 B2H_GATES 기본값은 2개 모두 true 다. 꺼진 동작 · 활성화 전 기준(fc5ae5c)과의 비교가 필요한 시험은
// 이 패치로 관문을 끈 격리 사본을 만든다(의도적 시험 변경). 디스크의 게임 파일은 바꾸지 않는다. lib_b2f_gates.js 의 B2F_OFF 와 같은 방식.
'use strict';
const fs = require('fs'), path = require('path');
const GAME_ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
function b2hLineOf(root = GAME_ROOT) {
  const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(/const B2H_GATES = \{[^}]*\};/g) || [];
  if (m.length !== 1) throw new Error('B2H_GATES 줄 1회 일치 아님: ' + m.length);
  return m[0];
}
function b2hGatePatch(g = {}, root = GAME_ROOT) {
  const v = k => !!g[k];
  const cur = b2hLineOf(root), to = `const B2H_GATES = { reveal: ${v('reveal')}, parentPast: ${v('parentPast')} };`;
  return cur === to ? [] : [['script.js', cur, to]];
}
const B2H_OFF = b2hGatePatch({});
module.exports = { B2H_OFF, b2hGatePatch, b2hLineOf };
