// LT-R3 · R4(2026-12-24, 루카 "설계만 있는 것 전부 구현") 승인 변경 되돌림 도구. 시험 하네스 전용(표시 전용 · 결과 불변 변경).
// 이전 판과 전역 함수를 통째로 비교하는 시험(w15_hazard_qa1 QA-1c · QA-1d)이 LT-R3 · R4 변경만 되돌려 비교하도록 쓰는 공용 정의(의도적 시험 변경).
//   ① showReflection 의 '다음부터 띄우지 않기' 한 줄(시작 화면 확인란도 끔 — 기록 설정 reflect 불일치 결함 수정)
//   ② 파일 끝 [LT-R4 실제 플레이 생명표 열] 블록(관문 LT_REAL_GATES.show 꺼짐)
// 되돌림은 "승인 값과 정확히 같을 때만" 한다. ②는 자료 한 줄(const LT_REAL_TABLE_DATA = ...)이 스냅숏마다 바뀌므로
// 그 줄만 정규화한 뒤 SHA-256 이 승인 값과 같을 때만 블록을 뗀다. 다르면 예외 → 비교 시험이 실패한다.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const LT_R4_LINE = [
  "    if (first) button('다음부터 띄우지 않기', 'off', () => { setReflectionOff(true); try { const rs = $('reflect-show'); if (rs) rs.checked = false; } catch (_) {} closeReflection(token, p, null); });   // LT-R3(2026-12-24): 시작 화면 확인란도 함께 끈다(표시 전용, S · 난수 무관) — 전에는 확인란이 켜진 채로 남아 다음 생애의 기록 설정(reflect)이 실제와 달라 재연 검증에서 걸렀다\n",
  "    if (first) button('다음부터 띄우지 않기', 'off', () => { setReflectionOff(true); closeReflection(token, p, null); });\n",
];
const LT_R4_MARK = '\n\n// [LT-R4 실제 플레이 생명표 열]';
const LT_R4_BLOCK_SHA = 'dc299ca662e03a1c24f4bec5aacb28c13aa29fa04748432d666867f4df6905b6';
const normBlock = b => b.replace(/^const LT_REAL_TABLE_DATA = Object\.freeze\(.*\);$/m, 'const LT_REAL_TABLE_DATA = Object.freeze(<자료>);');
const shaOf = s => crypto.createHash('sha256').update(s).digest('hex');
// script.js 글에서 LT-R4 블록(표지부터 파일 끝까지)을 찾아 돌려준다. 표지가 정확히 1회 · 승인 SHA 일치일 때만.
function ltR4Block(src) {
  const n = src.split(LT_R4_MARK).length - 1; if (n !== 1) throw new Error('LT-R4 블록 표지 ' + n + '회');
  const blk = src.slice(src.indexOf(LT_R4_MARK)); const h = shaOf(normBlock(blk));
  if (h !== LT_R4_BLOCK_SHA) throw new Error('LT-R4 블록 SHA 다름(승인 값 아님): ' + h);
  return blk;
}
// lib_f1_ctx makeCtx({ patch }) 용 [파일, 찾을 글, 바꿀 글] 목록(디스크 script.js 기준)
function ltR4Off(root) {
  const src = fs.readFileSync(path.join(root || path.join(__dirname, '..'), 'script.js'), 'utf8');
  return [['script.js', LT_R4_LINE[0], LT_R4_LINE[1]], ['script.js', ltR4Block(src), '\n']];
}
function stripLtR4Script(src) { let s = src; if (s.split(LT_R4_LINE[0]).length === 2) s = s.replace(LT_R4_LINE[0], () => LT_R4_LINE[1]); if (s.split(LT_R4_MARK).length === 2) { const b = ltR4Block(s); s = s.slice(0, s.length - b.length) + '\n'; } return s; }
module.exports = { LT_R4_LINE, LT_R4_MARK, LT_R4_BLOCK_SHA, normBlock, ltR4Block, ltR4Off, stripLtR4Script };
