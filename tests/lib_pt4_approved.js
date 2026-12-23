// PT4(2026-12-23, 루카 플레이 피드백) 승인 변경 되돌림 도구. 시험 하네스 전용(lib_pt3_approved.js 와 같은 방식).
// 이전 판과 전역 함수 · 화면 문구를 통째로 비교하는 시험(w15_hazard_qa1 등)이 PT4 블록만 빼고 비교하도록 쓴다. 블록은 PT4 머리부터 PT3-B 머리 앞까지이고 다른 줄은 바꾸지 않았다.
// SHA-256 이 승인 값과 다르면 예외 → 비교 실패(몰래 바뀐 블록을 되돌리지 않는다).
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const HEAD = '\n\n// PT4(2026-12-23', TAIL = '\n\n// PT3-B(2026-12-20', SHA256 = '6a1f34201c7aa910dbb3e4dc71350ed3eb94e07fd09e63c11640a1e369683c38';
function pt4Block(root) {
  const src = fs.readFileSync(path.join(root || path.join(__dirname, '..'), 'script.js'), 'utf8');
  if (src.split(HEAD).length !== 2 || src.split(TAIL).length !== 2 || src.indexOf(HEAD) > src.indexOf(TAIL)) throw new Error('lib_pt4_approved: PT4 블록 표지가 정확히 1회가 아님');
  const blk = src.slice(src.indexOf(HEAD), src.indexOf(TAIL)), h = crypto.createHash('sha256').update(blk, 'utf8').digest('hex');
  if (h !== SHA256) throw new Error('lib_pt4_approved: PT4 블록이 승인 값과 다름 ' + h);
  return blk;
}
function pt4Off(root) { return [['script.js', pt4Block(root), '']]; }
module.exports = { SHA256, pt4Block, pt4Off };
