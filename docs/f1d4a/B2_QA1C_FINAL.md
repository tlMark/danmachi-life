# [ChatGPT 전달문] B2 QA1c 증거 최종 확인 재검수 요청 (2026-12-08)

## 수정자
Claude(주 개발자·통합 책임). 작업 브랜치 `claude/project-thread-e8c4ey`.

## 수정 내용
- **게임 코드 변경 없음.** script.js · core · data.js · events.js · index.html · style.css 는 8fad171 그대로(`git diff 8fad171 b4c5669 -- <게임 파일>` 빈 결과).
- 시험만 추가: b4c5669 — b2_focus_draw_test B2FD-12(실제 takeRollbackSnapshot / restoreRollbackSnapshot 사용 R1~R3, 단계별 INFO 로그). 전체 53/53.
- 기록·보고: b7bbb10(로그) · 4830a93(보고서 §12.6) · 이번 커밋(§12.6 에 run 48050214715 run48k 결과 덧붙임).
- 초점 UI 값을 자동으로 지우는 코드는 **추가하지 않음**(요청대로 별도 설계 변경으로 남김).
- 상태 유지: B2_GATES 4개 · B2F_GATES 3개 모두 OFF, 치료 +15(OFF), 자동 초점 가중치 없음, 기준선 875fb92 보존. 활성화 / 기준선 갱신 / main 병합 미실행.

## 검수 요청
1. CI run 48041327569 최종 결과(보고서 §12.6 표 1)
   - checkout 1552c96be62aa1cebbe39f5d9001ef6dcf30ee3f(= 8fad171 + CI 표시 1줄)
   - run: completed · success
   - run48k: success · "48k: 기준선 875fb92 와 32/32 같음"
   - p1verify 작업: success(10:35:52Z ~ 12:40:01Z) · 명령 종료 코드 `p1_verify exit=1`
   - 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 138 · 기록 실패 0)
   - 10구성 lifeDigest: 06h_digest10_strict_w2(875fb92 digest10.json strict 비교)와 05h_w2_byte_compare 는 등록 138개 안에 있고 실패 18개에 없음 → exit 0. 단계별 원본은 아티팩트(ID 16168297906)에 있으나 이 세션 프록시가 내려받기를 막아 첨부 못 함.
   - **서로 다른 실행**: (가) CI 48k 32/32 (나) CI p1verify (다) 작성자 로컬 깨끗한 worktree 81/81(b8629c0 · b4c5669). 로컬 81/81 은 CI 결과가 아니다.
2. 롤백 후 초점 방어 원본 로그(§12.6 표 2): R3.0 상인·일 → R3.1 setJob 모험자 즉시 자동 → R3.2 롤백 상인 복원·자동 → R3.3 **[합성 주입]** UI 던전 → b2FocusNow null, 실제 조건 통과 후보 22개 b2FocusWeight 모두 1, S 그대로, Math.random 0 → R3.4 다음 추첨 now null, 난수 A 5 = B 5.
3. 팔나 카드 A/B 원본 경로와 핵심 줄(§12.6 3항): 6A.1/6A.2 · 6B.1/6B.2.
4. 위 증거로 QA1c 보류 사유가 해소됐는지 판정.

## 요약
QA1c 는 증거 요청이었고 게임 코드는 바뀌지 않았다. CI 1552c96 의 48k·p1verify 최종 결과, 롤백·팔나 원본 로그를 보고서 §12.6 에 넣었다. 추가 CI run 48050214715(ea21c97, b8629c0 시험 포함)은 run48k 32/32 success · measure 9종 success, p1verify 도 success(역사적 18 · 신규 0 · 등록 138, 원본 logs/v178_b2/qa1c/p1verify_ea21c97_job.log).

## 실행 환경
- CI: GitHub Actions ubuntu-24.04 · Node v22.23.4
- 작성자 로컬: Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88 (Playwright, file:// 21/21 · inline 21/21 따로 기록)

## 상태
- ChatGPT 1차: 이번 재검수 대기
- Codex: 미요청

## 첨부 목록
- docs/f1d4a/DEV_REPORT_v1.7.8-b2.md §12.5 · §12.6 (사본 /mnt/project-files/b2/DEV_REPORT_v1.7.8-b2.md)
- logs/v178_b2/qa1c/run48k_1552c96_job.log · p1verify_1552c96_job.log · run48k_ea21c97_job.log
- logs/v178_b2/qa1c/rollback_cases_b4c5669.log
- logs/v178_b2/qa1c/falna_cases_b4c5669.log · falna_cases_b8629c0.log
- logs/v178_b2/qa1c/units_final_b8629c0/ · units_final_b4c5669/ (로컬 81/81)
- logs/v178_b2/qa1c/sjob_write_search.txt
