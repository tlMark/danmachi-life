// C8 2단계 활성화(사용자 결정 카드 "ChatGPT 통과 뒤 켜기(G-04 함께)" 2026-12-05, ChatGPT 1차 통과) 공용 시험 도구.
// 활성화 뒤 디스크의 C8_GATES 기본값은 { familiaSites: true } 다. 활성화 전 기준(커밋 · 승인 표)과 EVENTS 를 바이트 비교하는 시험은
// 이 패치로 관문을 끈 격리 사본을 만들어 비교한다(의도적 시험 변경). 켠 상태 = 끈 상태 + 대상 3사건의 atFamiliaSiteOf 라는 점은
// tests/c8_step2_test.js 의 C8T-1c · C8T-2d 가 따로 잡는다. 디스크의 게임 파일은 바꾸지 않는다.
'use strict';
const fs = require('fs'), path = require('path');
const GAME_ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
function c8LineOf(root = GAME_ROOT) {
  const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(/const C8_GATES = \{[^}]*\};/g) || [];
  if (m.length !== 1) throw new Error('C8_GATES 줄 1회 일치 아님: ' + m.length);
  return m[0];
}
function c8GatePatch(on, root = GAME_ROOT) { const cur = c8LineOf(root), to = `const C8_GATES = { familiaSites: ${!!on} };`; return cur === to ? [] : [['script.js', cur, to]]; }
const C8_OFF = c8GatePatch(false);
module.exports = { C8_OFF, c8GatePatch, c8LineOf };
