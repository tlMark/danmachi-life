// PT3 활성화(루카 결정 카드 2026-12-21 "넷 다 켜고 기준선 갱신", ChatGPT PT3 재검수 1차 통과 뒤) 공용 시험 도구.
// 활성화 뒤 디스크의 PT3_GATES · PT3C_GATES · PT3D_GATES · PT3G_GATES 는 모두 true 다. 꺼진 동작 · 활성화 전 기준(602675e 이하)과의
// 비교가 필요한 시험은 이 패치로 관문을 끈 격리 사본을 만든다(의도적 시험 변경). 디스크의 게임 파일은 바꾸지 않는다. lib_w15_gates.js 의 W15_OFF 와 같은 방식.
'use strict';
const fs = require('fs'), path = require('path');
const GAME_ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const OFF_LINES = {
  PT3_GATES: 'const PT3_GATES = { floors: false, timeline: false };',
  PT3C_GATES: 'const PT3C_GATES = { weights: false, talentFit: false, roles: false };',
  PT3D_GATES: 'const PT3D_GATES = { originRace: false };',
  PT3G_GATES: 'const PT3G_GATES = { registerOnAdventurer: false };',
  PT3H_GATES: 'const PT3H_GATES = { levelCap: false, upperBoss: false };',   // 2026-12-22 PT3-H 추가, 2026-12-23 활성화(루카 결정 카드 "둘 다 켜고 기준선 갱신") 뒤 패치 1개
  PT4_GATES: 'const PT4_GATES = { travelPermit: false, promoTiming: false };',   // 2026-12-24 PT4 활성화(루카 결정 카드 '둘 다 켜기')
  RN_GATES: 'const RN_GATES = { farEast: false };',   // 2026-12-25 RN-1(극동 르나르 5%) 활성화(루카 결정 카드 "5%로 켜기") 뒤 패치 1개. PT3 이전 기준과 비교하는 사본은 RN 도 함께 끈다
  PT3E_GATES: 'const PT3E_GATES = { academy: false, practice: false };',   // 2026-12-25 활성화(루카 결정 카드 '권장값 그대로 켜기', ChatGPT PT3-E 1차 통과 뒤)
  JB1_GATES: 'const JB1_GATES = { again: false, wait: false };'   // 2026-12-30 JB1(직업 다시 고르기) 활성화(루카 결정 카드 '둘 다 켜기') 뒤. PT3 이전 기준과 비교하는 사본은 JB1 도 함께 끈다
};
function gateLine(name, root = GAME_ROOT) {   // 주석 앞까지(관문 객체 줄)만
  const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(new RegExp('const ' + name + ' = \\{[^}]*\\};', 'g')) || [];
  if (m.length !== 1) throw new Error(name + ' 줄 1회 일치 아님: ' + m.length);
  return m[0];
}
function pt3OffPatch(names = Object.keys(OFF_LINES), root = GAME_ROOT) {
  return names.map(n => [n, gateLine(n, root)]).filter(([n, cur]) => cur !== OFF_LINES[n]).map(([n, cur]) => ['script.js', cur, OFF_LINES[n]]);
}
const PT3_ALL_OFF = pt3OffPatch();   // 끔 = PT3 활성화 전(602675e 기준선) 구성
const RN_OFF = pt3OffPatch(['RN_GATES']);   // RN-1 만 끔. 2026-12-28: 학구(PT3-E)는 켜 둔 채
const PT3E_OFF = pt3OffPatch(['PT3E_GATES']);   // PT3-E 만 끔 = PT3-E 활성화 전(현 main 64af570 기준선) 구성(2026-12-25, 2026-12-28 최신 main 에 맞춤)
const JB1_OFF = pt3OffPatch(['JB1_GATES']);   // JB1 만 끔 = JB1 활성화 전(d19ba99 기준선) 구성(2026-12-30)
const PT4_OFF = pt3OffPatch(['PT4_GATES', 'RN_GATES', 'PT3E_GATES', 'JB1_GATES']);   // PT4 와 그 뒤의 RN-1 · PT3-E 를 끔 = PT4 활성화 전(0949957 기준선) 구성(2026-12-24)
const PT3X_OFF = pt3OffPatch(Object.keys(OFF_LINES).filter(n => n !== 'PT4_GATES' && n !== 'PT3E_GATES'));   // PT3-E · PT4 블록을 통째로 되돌리는 시험(lib_pt4_approved pt4Off)용: 관문 줄이 블록과 함께 빠지므로 둘은 뺀다(PT3-E 는 lib_pt3e_approved pt3eOff 로 되돌린다)
const PT3H_OFF = pt3OffPatch(['PT3H_GATES', 'PT4_GATES', 'RN_GATES', 'PT3E_GATES', 'JB1_GATES']);   // PT3-H 만 끔 = PT3-H 활성화 전(9a39927 기준선) 구성(2026-12-23)
module.exports = { PT3_ALL_OFF, PT3H_OFF, PT4_OFF, PT3E_OFF, PT3X_OFF, RN_OFF, JB1_OFF, pt3OffPatch, gateLine, OFF_LINES };
