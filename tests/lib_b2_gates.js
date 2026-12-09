// B2 4개 활성화(루카 결정 카드 2026-12-08 "4개 활성화·기준선·병합 진행", ChatGPT QA1c 1차 통과 뒤) 공용 시험 도구.
// 활성화 뒤 디스크의 B2_GATES 기본값은 4개 모두 true 다. 꺼진 동작 · 활성화 전 기준(875fb92)과의 비교가 필요한 시험은
// 이 패치로 관문을 끈 격리 사본을 만든다(의도적 시험 변경). 디스크의 게임 파일은 바꾸지 않는다. lib_w2_gates.js 의 W2_OFF 와 같은 방식.
'use strict';
const fs = require('fs'), path = require('path');
const GAME_ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
function b2LineOf(root = GAME_ROOT) {
  const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(/const B2_GATES = \{[^}]*\};/g) || [];
  if (m.length !== 1) throw new Error('B2_GATES 줄 1회 일치 아님: ' + m.length);
  return m[0];
}
function b2GatePatch(g = {}, root = GAME_ROOT) {
  const v = k => !!g[k];
  const cur = b2LineOf(root), to = `const B2_GATES = { market: ${v('market')}, school: ${v('school')}, treatment: ${v('treatment')}, focus: ${v('focus')} };`;
  return cur === to ? [] : [['script.js', cur, to]];
}
const B2_OFF = b2GatePatch({});
module.exports = { B2_OFF, b2GatePatch, b2LineOf };
