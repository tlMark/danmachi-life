// FX2(2026-12-24, 올해의 초점 휴식 · 일 효과) 승인 변경 되돌림 도구. 시험 하네스 전용(lib_pt3_approved.js 와 같은 방식).
// 블록은 script.js 의 FX2 머리부터 PT5 머리 앞까지(2026-12-28 PT5 · PT6 이 들어온 main 에 맞춘 뒤)이고 다른 줄은 바꾸지 않았다. SHA-256 이 다르면 예외 → 비교 실패(몰래 바뀐 블록을 되돌리지 않는다).
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const HEAD = '\n\n// FX2(2026-12-24', TAIL = '\n\n// PT5(2026-12-24', SHA256 = '619de83bf386b3411b05dea26099800b2545e7f6e47962b1a105bc274720b4a0';
function fx2Block(root) {
  const src = fs.readFileSync(path.join(root || path.join(__dirname, '..'), 'script.js'), 'utf8');
  if (src.split(HEAD).length !== 2 || src.split(TAIL).length !== 2 || src.indexOf(HEAD) > src.indexOf(TAIL)) throw new Error('lib_fx2_approved: FX2 블록 표지가 정확히 1회가 아님');
  const blk = src.slice(src.indexOf(HEAD), src.indexOf(TAIL)), h = crypto.createHash('sha256').update(blk, 'utf8').digest('hex');
  if (h !== SHA256) throw new Error('lib_fx2_approved: FX2 블록이 승인 값과 다름 ' + h);
  return blk;
}
function fx2Off(root) { return [['script.js', fx2Block(root), '']]; }
module.exports = { SHA256, fx2Block, fx2Off };
