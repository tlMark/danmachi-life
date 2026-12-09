# B2 활성화 QA2 원본 증거 묶음(2026-12-09)

대상: HEAD f815d59(게임 파일 = f02ca56). 이 묶음을 만든 뒤 커밋은 기록만 더한다(게임 · 시험 코드 · 관문 · 기준선 변경 없음).
상태: B2 4개 켬 · B2F 3개 꺼짐 · 치료 +15 · 자동 초점 가중치 없음 · 기준선 f02ca56 보존 · main 병합 · 기준선 갱신 보류.

| 요청 | 파일 |
|---|---|
| 1. 끈 사본 동등성 원문(명령 · 파일별 결과 · 종료 코드) | offcopy_equiv_f815d59.txt (도구 offcopy_equiv.sh, 종료 코드 0) |
| 2. 최초 실패 12개 ↔ 최종 원문(실패 assertion · diff · 항목 이름 전후 · 최종 명령 · 종료 코드) | per_test_f815d59.md (도구 per_test.js) |
| 3. 등록 수 · 삭제 0 · 추가 내역 | registration_counts.txt · per_test_f815d59.md 각 절 '항목 이름 전후' · 합계 |
| 3. B2G-1d 변이 범위 · 설계안(미실행) | B2G1D_MUTATION_SCOPE.md |
| 4. 최종 실행 로그 | ../units_f815d59/(83개 시험 개별 로그 · SUMMARY.txt) |
| 4. CI run 48120270359 | ../run48k_f815d59_job.log · ../p1verify_f815d59_job.log |
| 4. 24건 = 기준 목록 · 신규 0 근거 | ci_failed_steps_compare.txt |
| 참고: 최초 69/81 · 활성화 전 81/81 원본 | ../units_first/ · ../../qa1c/units_final_b4c5669/ |
| 참고: 시험 diff 전체 | ../qa_tests_diff_6e0f25b_f02ca56.patch · ../qa_p1verify_diff_c4bebe7.patch · ../qa_tests_diff_f02ca56_bc85a37.patch |

실행 환경: 작성자 로컬 Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88 / CI GitHub Actions ubuntu-24.04 · Node v22.23.4. 로컬과 CI 는 서로 다른 실행. Windows 미실행. Codex 미요청.
