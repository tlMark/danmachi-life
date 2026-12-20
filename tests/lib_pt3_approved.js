// PT3(2026-12-20, 루카 카드 "권장 순서대로 진행") 승인 변경 되돌림 도구. 시험 하네스 전용.
// 이전 판과 전역 함수를 통째로 비교하는 시험(w15_hazard_qa1 QA-1c · QA-1d 등)이 PT3 변경만 되돌려 비교하도록 쓰는 공용 정의(의도적 시험 변경).
// PT3-A(출생지 버그 수정): startLife 첫 추첨 줄. 시뮬레이터 경로에서는 b1bBirthOrigin 이 추첨값을 그대로 돌려주므로 결과 불변.
// PT3-B · C · D(관문 모두 꺼짐): 연결 2줄(후보 가중치 · 종족 추첨 키) + 파일 끝 블록. PT3-G(관문 꺼짐): nextYear 연결 1줄 + 같은 파일 끝 블록.
// 되돌림은 "승인 값과 정확히 같을 때만" 한다: 줄은 문자열이 정확히 1회 일치해야 하고(lib_f1_ctx patch 규칙), 파일 끝 블록은 SHA-256 이 승인 값과 같아야 한다. 다르면 예외 → 비교 실패.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const PT3_LINES = [
  ["    const origin = b1bBirthOrigin(getRandomItemByWeight(gachaData.origins));   // PT3-A: 고른 출생지를 출생 문구 · 거주지 · 위치 · 보정 모두에 쓴다(추첨 난수 1회는 그대로, 시뮬레이터 경로는 추첨값)\n", "    const origin = getRandomItemByWeight(gachaData.origins);\n"],
  ["    const race = getRandomItemByWeight(gachaData.races, pt3dRaceKey(origin));   // PT3-D: 관문 꺼짐 = 'weight'(같은 목록 · 같은 호출 1회)\n", "    const race = getRandomItemByWeight(gachaData.races);\n"],
  ["        return { ...f, w: f.weight * bias * parentBias * pt3cTalentMul(f.id) };   // PT3-C talentFit: 관문 꺼짐 = 1\n", "        return { ...f, w: f.weight * bias * parentBias };\n"],
  // PT3-G(관문 꺼짐, 길드 등록 시점): nextYear 수여 카드 줄 뒤에 같은 줄로 덧붙인 등록 확인
  ["        if (falnaOfferReady()) { renderStats(); if (skipped) say(`평온하게 ${skipped}년이 흘렀다.`, 'result'); return showEvent(falnaOfferEvent()); } { const rg = pt3gRegisterDue(); if (rg) { renderStats(); if (skipped) say(`평온하게 ${skipped}년이 흘렀다.`, 'result'); return showEvent(rg); } }   // F1D4A P-8(P8-B): 그해 사건 표시 단계에서 결정 카드(추첨 없음)   // PT3-G: 관문 켜면 모험자가 된 뒤 첫 사건 자리에 길드 등록(추첨 없음, 꺼지면 null)\n", "        if (falnaOfferReady()) { renderStats(); if (skipped) say(`평온하게 ${skipped}년이 흘렀다.`, 'result'); return showEvent(falnaOfferEvent()); }   // F1D4A P-8(P8-B): 그해 사건 표시 단계에서 결정 카드(추첨 없음)\n"]
];
const BLOCK_MARK = '\n\n// PT3-B(2026-12-20', BLOCK_SHA256 = 'f38a121738696cfdd81cab01465edf129d30b582fc16e62621a4f94a94b4dd95'   // PT3-G 추가(2026-12-20 ChatGPT PT3 1차 뒤) 전 값 ea2b0c8a…;
function pt3Block(root) {
  const src = fs.readFileSync(path.join(root || path.join(__dirname, '..'), 'script.js'), 'utf8'), i = src.indexOf(BLOCK_MARK);
  if (i < 0 || src.indexOf(BLOCK_MARK, i + 1) >= 0) throw new Error('lib_pt3_approved: PT3 블록 표지가 정확히 1회가 아님');
  const blk = src.slice(i), h = crypto.createHash('sha256').update(blk, 'utf8').digest('hex');
  if (h !== BLOCK_SHA256) throw new Error('lib_pt3_approved: PT3 블록이 승인 값과 다름 ' + h);
  return blk;
}
// lib_f1_ctx makeCtx({ patch }) 용 [파일, 찾을 글, 바꿀 글] 목록(블록은 파일 끝까지를 빈 글로)
function pt3Off(root) { return PT3_LINES.map(([a, b]) => ['script.js', a, b]).concat([['script.js', pt3Block(root), '\n']]); }
module.exports = { PT3_LINES, BLOCK_SHA256, pt3Block, pt3Off };
