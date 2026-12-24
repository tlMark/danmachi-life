// EL(2026-12-24, 루카 플레이 피드백 — '엘리' 생애의 어색한 글) 승인 변경 되돌림 도구. 시험 하네스 전용(표시 전용 · 결과 불변 변경).
// 이전 판과 전역 함수 · 화면 글을 통째로 비교하는 시험(w15_hazard_qa1 · sc18_off_evidence)이 EL 블록만 빼고 비교하도록 쓴다. 블록은 EL 머리부터 PT-2 머리 앞까지이고 script.js 의 다른 줄은 바꾸지 않았다.
// SHA-256 이 승인 값과 다르면 예외 → 비교 실패(몰래 바뀐 블록을 되돌리지 않는다). 블록을 고치면 이 값도 함께 고친다.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const HEAD = '\n// EL(2026-12-24', TAIL = "\n// PT-2(2026-12-20, 표시 전용)", SHA256 = '6816caa5cd5ba5d69fe4abceef3a739b71211da9233e1716af43ee8a7a864625';
function elBlock(root) {
  const src = fs.readFileSync(path.join(root || path.join(__dirname, '..'), 'script.js'), 'utf8');
  if (src.split(HEAD).length !== 2 || src.split(TAIL).length !== 2 || src.indexOf(HEAD) > src.indexOf(TAIL)) throw new Error('lib_el_approved: EL 블록 표지가 정확히 1회가 아님');
  const blk = src.slice(src.indexOf(HEAD), src.indexOf(TAIL)), h = crypto.createHash('sha256').update(blk, 'utf8').digest('hex');
  if (h !== SHA256) throw new Error('lib_el_approved: EL 블록이 승인 값과 다름 ' + h);
  return blk;
}
function elOff(root) { return [['script.js', elBlock(root), '']]; }
function stripEl(src) { const b = elBlock(); if (src.split(b).length !== 2) throw new Error('lib_el_approved: 블록 1회 아님'); return src.replace(b, () => ''); }
module.exports = { SHA256, elBlock, elOff, stripEl };
