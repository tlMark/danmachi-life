# lt_r1 계열 시험(p1 미등록) main 11b81a8 에서 실패 — 원인 · 수정(2026-12-26)
환경: Linux · Node v22.23.5 · Chromium 158.0.8127.88, 브랜치 claude/project-thread-h1ce2v = main 11b81a8 합침(c9316b8) + 시험 수정.
## 원인(모두 시험 쪽, 실제 수집 · 검증 영향 없음)
1. 시험 파일 안의 재연기 사본(lt_r1 · r1b · r1c · r1d · r1e 5개)이 자동 결정 입력('a')을 `checked = v` 로만 바꿨다. main PR 27(UI-1 QA1) 뒤 게임은 자동 결정 change 때 새 예약을 걸므로, 재연 쪽 예약이 하나 모자라 sched_count 로 거부(lt_r1c 114/119). 공유 재연기 tests/lib/lt_replay_lib.js(실제 검증기 lt_r3/verify.js 가 쓰는 것)는 2026-12-24 에 이미 change 를 보내도록 고쳐져 있었다 → 5개 사본을 같게.
2. lt_r1d 속도 드라이버: UI-1 뒤 속도 칸은 #timebar.pt-on 일 때만 보이는데, 드라이버가 자동 결정을 change 없이 켜서 칸이 숨은 채 속도 변경 0회 → '속도 ui · direct 기록' 검사 실패. 게임의 표시 전용 함수 ptRenderFlowButton() 으로 표시만 맞춤(난수 · S 무관).
3. lt_r1d 머무르기(stay) 찾기: 찾기 생애 시드가 앞 생애 타이밍에 따라 달라져 14생애 안에 stay 가 안 나오는 실행이 있었음(stay 0 · relocate 4). 같은 시드로도 재현 안 됨(관찰자 클릭 시점). 상한 14 → 40(둘 다 나오면 바로 멈춤).
## 결과
- 수정 전: lt_r1c file 114/119(sched_count 5건).
- 수정 뒤: lt_r1 file 85/85 · lt_r1b file 176/176 · lt_r1c file 129/129 · inline 129/129 · lt_r1d file 317/317(stay 는 찾기 16번째 생애) · lt_r1e file 264/264(NOT_REACHED 0).
- 미실행: lt_r1 · r1b · r1d · r1e 의 inline.
- 중간 실패 로그도 남김: lt_r1d_after_changefix_file_FAIL_speed.log(2번), lt_r1d_after_speedfix_file_FAIL_stay.log(3번).
