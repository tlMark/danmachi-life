// PT5 · PT6 활성화(루카 결정 카드 2026-12-25 "둘 다 켠다", ChatGPT 1차 통과 뒤) 공용 시험 도구. 시험 하네스 전용.
// 활성화 뒤 디스크의 PT5_GATES · PT6_GATES 는 모두 true 다. 활성화 전 기준(0949957 이하)과 비교하는 시험은 이 패치로 두 관문을 끈 격리 사본을 만든다(의도적 시험 변경). 디스크의 게임 파일은 바꾸지 않는다.
// 줄은 정확히 1회 일치해야 한다(lib_f1_ctx patch 규칙). lib_pt3_gates.js 와 같은 방식.
'use strict';
const PT5_OFF = [['script.js', 'const PT5_GATES = { easyFeat: true };', 'const PT5_GATES = { easyFeat: false };']];
const PT6_OFF = [['script.js', 'const PT6_GATES = { needMoney: true };', 'const PT6_GATES = { needMoney: false };']];
const PT56_OFF = [...PT5_OFF, ...PT6_OFF];
module.exports = { PT5_OFF, PT6_OFF, PT56_OFF };
