// PT3-E(2026-12-24, 학구 진로) 변경 되돌림 도구. 시험 하네스 전용(lib_pt3_approved.js 와 같은 방식).
// 이전 판과 전역 함수 · 표를 통째로 비교하는 시험이 PT3-E 변경만 빼고 비교하도록 쓴다: 블록('// PT3-E(2026-12-24' ~ '// PT3-E 끝')과 문구별 출처 표 한 줄.
// 블록의 SHA-256 이 아래 값과 다르면 예외 → 비교 실패(몰래 바뀐 블록을 되돌리지 않는다).
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const HEAD = '\n\n// PT3-E(2026-12-24', TAIL = '\n// PT3-E 끝', SHA256 = '5f1c94bbc4178f0627c690982df448c646e748246b6fb78c2635e029dbfeab0e';
const GRADE_LINE = ["        ...scGradeEntries(), ...pt3eGradeEntries(),   // #18 특별 진로 사건 6개(모두 게임 고유) · PT3-E 학구 사건 6개\n", "        ...scGradeEntries(),   // #18 특별 진로 사건 6개(모두 게임 고유)\n"];
function pt3eBlock(root) {
  const src = fs.readFileSync(path.join(root || path.join(__dirname, '..'), 'script.js'), 'utf8');
  if (src.split(HEAD).length !== 2 || src.split(TAIL).length !== 2 || src.indexOf(HEAD) > src.indexOf(TAIL)) throw new Error('lib_pt3e_approved: PT3-E 블록 표지가 정확히 1회가 아님');
  const blk = src.slice(src.indexOf(HEAD), src.indexOf(TAIL) + TAIL.length), h = crypto.createHash('sha256').update(blk, 'utf8').digest('hex');
  if (h !== SHA256) throw new Error('lib_pt3e_approved: PT3-E 블록이 승인 값과 다름 ' + h);
  return blk;
}
function pt3eOff(root) { return [['script.js', pt3eBlock(root), ''], ['script.js', ...GRADE_LINE]]; }
// 닫힌 목록 시험(d9 CY-S · sc18_qa1 Q2s · sc18_branch SBR-9)용: 줄 번호를 지키려고 SHA 확인한 블록을 같은 수의 빈 줄로 바꾼다. 블록 안의 호출은 pt3e_test PT3E-8 이 따로 닫힌 목록으로 본다.
function pt3eBlank(root, src) { const b = pt3eBlock(root); return src.replace(b, () => '\n'.repeat(b.split('\n').length - 1)); }
module.exports = { SHA256, pt3eBlock, pt3eOff, pt3eBlank };
