// PT5 · PT6(2026-12-24, 루카 결정 카드 '뺀다(Lv.4부터 중층 이하)' · '못 고르게 한다', 2026-12-25 활성화 뒤 둘 다 켜짐) 승인 변경 되돌림 도구. 시험 하네스 전용.
// 이전 판과 전역 함수를 통째로 비교하는 시험(w15_hazard_qa1)이 PT5 · PT6 블록만 빼고 비교하도록 쓴다. 블록은 PT5 머리부터(PT6 이 바로 뒤) PT3-B 머리 앞까지이고 script.js 의 다른 줄은 바꾸지 않았다.
// SHA-256 이 승인 값과 다르면 예외 → 비교 실패. 블록을 고치면(관문을 켤 때 포함) 이 값도 함께 고친다.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const HEAD = '\n\n// PT5(2026-12-24', TAIL = '\n\n// PT3-B(2026-12-20', SHA256 = 'caf4541f70759ed901d7c50d82a46757a4dd8a5d972d4f169792a05742331fe5';
function pt5Block(root) {
  const src = fs.readFileSync(path.join(root || path.join(__dirname, '..'), 'script.js'), 'utf8');
  if (src.split(HEAD).length !== 2 || src.split(TAIL).length !== 2 || src.indexOf(HEAD) > src.indexOf(TAIL)) throw new Error('lib_pt5_approved: PT5 블록 표지가 정확히 1회가 아님');
  const blk = src.slice(src.indexOf(HEAD), src.indexOf(TAIL)), h = crypto.createHash('sha256').update(blk, 'utf8').digest('hex');
  if (h !== SHA256) throw new Error('lib_pt5_approved: PT5 블록이 승인 값과 다름 ' + h);
  return blk;
}
function pt5Off(root) { return [['script.js', pt5Block(root), '']]; }
module.exports = { SHA256, pt5Block, pt5Off };
