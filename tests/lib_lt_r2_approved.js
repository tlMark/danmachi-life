// LT-R2(2026-12-21, 루카 카드 "LT-R2 작업 브랜치에서 착수") 승인 변경 되돌림 도구 · 사본 목록. 시험 하네스 전용.
// lt_collect.js 는 배포 주소 + 사이트 키가 있을 때만 켜지고 file:// · inline · 시뮬레이터에서는 아무것도 하지 않는다(설계 r7 §13.4).
// - LT_FILES: 게임 파일을 따로 복사해 file:// · inline 으로 여는 시험이 새 파일도 함께 복사하도록 쓰는 목록(빠지면 file:// 은 ERR_FILE_NOT_FOUND, inline 은 ENOENT).
// - stripLtIndex: index.html 을 이전 판과 통째로 비교하는 시험(u4_screens U4-4)이 LT-R2 script 한 줄만 되돌려 비교(의도적 시험 변경). 승인 값이 정확히 1회 있을 때만 되돌린다.
const LT_INDEX = ['    <script src="script.js"></script>\n    <script src="lt_collect.js"></script>\n', '    <script src="script.js"></script>\n'];
const LT_FILES = ['lt_collect.js'];
const HALL_INDEX = '    <script src="core/hall.js"></script>\n';   // 명예의 전당(2026-12-24) script 한 줄도 같은 방식으로 되돌림(core 폴더째 복사하는 시험은 목록 추가 불필요)
function stripHallIndex(html) { return html.split(HALL_INDEX).length === 2 ? html.replace(HALL_INDEX, '') : html; }
function stripLtIndex(html) { html = stripHallIndex(html); const [a, b] = LT_INDEX; return html.split(a).length === 2 ? html.replace(a, () => b) : html; }
module.exports = { HALL_INDEX, stripHallIndex, LT_INDEX, LT_FILES, stripLtIndex };
