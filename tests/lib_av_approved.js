// 소재 연결(av.js, 2026-12-23) 승인 변경 되돌림 도구. 시험 하네스 전용(표시 전용 · 결과 불변 변경).
// index.html 을 이전 판과 통째로 비교하는 시험(u4_screens U4-4)이 av.js 불러오기 2줄만 되돌려 비교하도록 쓰는 공용 정의(의도적 시험 변경).
// 되돌림은 승인 값과 정확히 1회 일치할 때만 한다. 다르면 비교가 실패한다.
const AV_INDEX = [
  '    <!-- 소재(배경 그림 · 배경음 · 효과음) 표시 전용 · 결과 불변 · 소리 기본 꺼짐. 게임 코드 뒤에 따로 불러온다(av.js, 2026-12-23) -->\n' +
  "    <script>(function(){try{var s=document.createElement('script');s.src='av.js';s.async=true;document.body.appendChild(s);}catch(e){}})();</script>\n",
  ''
];
function stripAvIndex(html) { const [a, b] = AV_INDEX; return html.split(a).length === 2 ? html.replace(a, b) : html; }
module.exports = { AV_INDEX, stripAvIndex };
