// PT-2(2026-12-20, 루카 카드 "흐를 때만 보이기") 승인 변경 되돌림 도구. 시험 하네스 전용(표시 전용 · 결과 불변 변경).
// 이전 판과 전역 함수 · index.html 을 통째로 비교하는 시험(w15_hazard_qa1 QA-1c · QA-1d, u4_screens U4-4)이 PT-2 변경만 되돌려 비교하도록 쓰는 공용 정의(의도적 시험 변경).
// 되돌림은 "승인 값과 정확히 같을 때만" 한다(lib_f1_ctx patch 는 정확히 1회 일치해야 적용 · 아니면 예외). 다르면 비교가 실패한다.
const PT2_SCRIPT = [
  ["        p.style.transition = 'none'; p.style.width = '0%'; ptTrackShow(ms > 0);   // PT-2: 셀 때만 보이기(파일 끝)\n", "        p.style.transition = 'none'; p.style.width = '0%';\n"],
  ["    if (on) ptKickFlow(); else if (!($('auto') && $('auto').checked)) ptProgress(0);   // PT-2: 멈추면 막대 숨김\n", "    if (on) ptKickFlow();\n"],
  ["\n// PT-2(2026-12-20, 표시 전용): 나이 아래 막대는 '다음 해로'가 저절로 눌리기를 기다리는 동안만 보인다.\n// 다 차면(해가 넘어가면) 숨기고, 다음 '다음 해로'가 다시 예약될 때 나타난다. 선택지 · 성찰 카드 · 멈춤 상태에서는 숨김.\nfunction ptTrackShow(on) {\n    try {\n        const t = $('timebar-track'); if (!t || !t.classList) return;\n        t.classList.toggle('counting', !!on);\n    } catch (_) {}\n}\n{\n    const p = $('timebar-progress');\n    if (p && p.addEventListener) p.addEventListener('transitionend', e => { if (!e || e.propertyName === 'width') ptTrackShow(false); });\n}\n", '\n'],
];
const PT2_INDEX = ['<div class="timebar-track" id="timebar-track">', '<div class="timebar-track">'];
// lib_f1_ctx makeCtx({ patch }) 용 [파일, 찾을 글, 바꿀 글] 목록
const PT2_OFF = PT2_SCRIPT.map(([a, b]) => ['script.js', a, b]);
// index.html 글을 PT-2 이전으로(승인 값이 정확히 1회 있을 때만)
function stripPt2Index(html) { const [a, b] = PT2_INDEX; return html.split(a).length === 2 ? html.replace(a, b) : html; }
function stripPt2Script(src) { let s = src; for (const [a, b] of PT2_SCRIPT) if (s.split(a).length === 2) s = s.replace(a, () => b); return s; }
module.exports = { PT2_SCRIPT, PT2_INDEX, PT2_OFF, stripPt2Index, stripPt2Script };
