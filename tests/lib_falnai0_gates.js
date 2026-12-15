// 팔나 I0 활성화(루카 요청 2026-12-15 "팔나 I0 … 켜 주시고", D-FALNA_I0 안 B) 공용 시험 도구.
// 활성화 뒤 디스크의 FALNA_I0_GATES.atGrant 는 true 다. 꺼진 동작 · 활성화 전 기준(645796b 이하)과의 비교가 필요한 시험은
// 이 패치로 관문을 끈 격리 사본을 만든다(의도적 시험 변경). 디스크의 게임 파일은 바꾸지 않는다. lib_sc18_gates.js 의 SC18_OFF 와 같은 방식.
'use strict';
const fs = require('fs'), path = require('path');
const GAME_ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
function fi0Line(root = GAME_ROOT) {
  const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(/const FALNA_I0_GATES = \{[^}]*\};/g) || [];
  if (m.length !== 1) throw new Error('FALNA_I0_GATES 줄 1회 일치 아님: ' + m.length);
  return m[0];
}
function fi0GatePatch(g = {}, root = GAME_ROOT) {
  const to = `const FALNA_I0_GATES = { atGrant: ${!!g.atGrant} };`, cur = fi0Line(root);
  return cur === to ? [] : [['script.js', cur, to]];
}
const FI0_OFF = fi0GatePatch();   // 끔 = 활성화 전(645796b) 구성
module.exports = { FI0_OFF, fi0GatePatch, fi0Line };
