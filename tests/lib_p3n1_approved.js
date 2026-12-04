// P3/N1 묶음 2 · 3 · 4 활성화(사용자 승인 2026-12-04 결정 카드 "2 · 3 · 4 모두 켜기", ChatGPT 1차 QA1b 확인 뒤) 공용 시험 도구.
// 활성화 뒤 디스크의 P3N1_GATES 기본값은 5개 모두 true 다. 활성화 전 기준(커밋 · 승인 표)과 바이트 비교하는 시험은
// 이 패치로 관문을 모두 끈 격리 사본을 만들어 비교한다(의도적 시험 변경). 켠 상태 = 끈 상태 + applyP3N1Gates() 1회라는 점은
// tests/p3n1_gates_test.js 의 G0f(끈 사본 = 반영 호출 지운 사본) · GON-d(디스크 기본값 = gatePatch(ALL) 사본)와 C3 · C4 · C1/C2 · C6 세부 단언이 따로 잡는다.
// 디스크의 게임 파일은 바꾸지 않는다. 관문 줄은 게임 폴더(F1_GAME_ROOT 또는 이 저장소)의 현재 줄을 읽는다.
'use strict';
const fs = require('fs'), path = require('path');
const GAME_ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const GATE_KEYS = Object.freeze(['regionFilter', 'localTavern', 'lostChildLocal', 'rakia', 'employEnd']);
function gateLineOf(root = GAME_ROOT) {
  const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(/const P3N1_GATES = \{[^}]*\};/g) || [];
  if (m.length !== 1) throw new Error('P3N1_GATES 줄 1회 일치 아님: ' + m.length);
  return m[0];
}
const gateLine = on => 'const P3N1_GATES = { ' + GATE_KEYS.map(k => `${k}: ${on.includes(k)}`).join(', ') + ' };';
// makeCtx({ patch }) 형식. 현재 줄이 이미 모두 꺼져 있으면 빈 패치(치환 0회 오류 방지).
function p3n1GatePatch(on = [], root = GAME_ROOT) { const cur = gateLineOf(root), to = gateLine(on); return cur === to ? [] : [['script.js', cur, to]]; }
const P3N1_OFF = p3n1GatePatch([]);
module.exports = { P3N1_OFF, p3n1GatePatch, gateLineOf, gateLine, GATE_KEYS };
