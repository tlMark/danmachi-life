// W-3 · B4 · W13 + A2(B2M) 활성화(루카 카드 2026-12-11 "둘 다 켜고 기준선 한 번 갱신", ChatGPT W3/B4 r3 · B2M 1차 통과 뒤) 공용 시험 도구.
// 활성화 뒤 디스크의 W3_GATES 3개 · B4_GATES 3개 · B2M_GATES.awaken 은 모두 true 다. 꺼진 동작 · 활성화 전 기준(a29b041)과의 비교가 필요한 시험은
// 이 패치로 관문을 끈 격리 사본을 만든다(의도적 시험 변경). 디스크의 게임 파일은 바꾸지 않는다. lib_b2h_gates.js 의 B2H_OFF 와 같은 방식.
'use strict';
const fs = require('fs'), path = require('path');
const GAME_ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
function lineOf(re, name, root = GAME_ROOT) {
  const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(re) || [];
  if (m.length !== 1) throw new Error(name + ' 줄 1회 일치 아님: ' + m.length);
  return m[0];
}
const w3Line = root => lineOf(/const W3_GATES = \{[^}]*\};/g, 'W3_GATES', root);
const b4Line = root => lineOf(/const B4_GATES = \{[^}]*\};/g, 'B4_GATES', root);
const b2mLine = root => lineOf(/const B2M_GATES = \{[^}]*\};/g, 'B2M_GATES', root);
function w3b4GatePatch(w = {}, b = {}, m = {}, root = GAME_ROOT) {
  const out = [];
  const tw = `const W3_GATES = { wargame: ${!!w.wargame}, guild: ${!!w.guild}, denatus: ${!!w.denatus} };`;
  const tb = `const B4_GATES = { companion: ${!!b.companion}, promotion: ${!!b.promotion}, canonEvents: ${!!b.canonEvents} };`;
  const tm = `const B2M_GATES = { awaken: ${!!m.awaken} };`;
  for (const [cur, to] of [[w3Line(root), tw], [b4Line(root), tb], [b2mLine(root), tm]]) if (cur !== to) out.push(['script.js', cur, to]);
  return out;
}
const W3B4_OFF = w3b4GatePatch();   // W3 · B4 · B2M 모두 끔 = 활성화 전(a29b041) 구성
module.exports = { W3B4_OFF, w3b4GatePatch, w3Line, b4Line, b2mLine };
