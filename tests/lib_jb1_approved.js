// JB1(2026-12-24, 루카 플레이 피드백 — 직업 고를 기회 다시 주기) 승인 변경 되돌림 도구. 시험 하네스 전용(lib_pt2_approved.js 와 같은 방식).
// 이전 판과 전역 함수 · script.js 를 통째로 비교하는 시험(w15_hazard_qa1)이 JB1 만 빼고 비교하도록 쓴다. 블록(파일 끝까지)의 SHA-256 이 다르면 예외 → 몰래 바뀐 블록을 되돌리지 않는다.
// JB1 블록을 고치면 SHA256 도 함께 고친다.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const HEAD = '\n// JB1(2026-12-24', TAIL = '\napplyJB1Gates();\n', SHA256 = 'a923b08f17c28abb92968461dc3cfdc222886e09b7598e79ddad49bd2d1ff090';
const GRADE = " jb1_work_again: ['original', '진로 장면(JB1, 게임 고유)'],";
function jb1Block(src) {
  const i = src.indexOf(HEAD), j = src.indexOf(TAIL);
  if (src.split(HEAD).length !== 2 || src.split(TAIL).length !== 2 || i > j || src.split(GRADE).length !== 2) throw new Error('lib_jb1_approved: JB1 표지가 정확히 1회가 아님');
  const blk = src.slice(i, j + TAIL.length), h = crypto.createHash('sha256').update(blk, 'utf8').digest('hex');
  if (h !== SHA256) throw new Error('lib_jb1_approved: JB1 블록이 승인 값과 다름 ' + h);
  return blk;
}
function stripJb1Script(src) { return src.replace(jb1Block(src), () => '').replace(GRADE, () => ''); }
function jb1Off(root) { const blk = jb1Block(fs.readFileSync(path.join(root || path.join(__dirname, '..'), 'script.js'), 'utf8')); return [['script.js', blk, ''], ['script.js', GRADE, '']]; }
module.exports = { SHA256, jb1Block, jb1Off, stripJb1Script };
