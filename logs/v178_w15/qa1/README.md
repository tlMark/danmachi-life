# W15 QA1 — hazard 경로 실행 시험 보강 기록(2026-12-17, 작성자 실행)

환경: Linux 6.18.44 · Ubuntu 24.04.5 · Node v22.23.5 · Chromium 158.0.8127.88(Playwright). BASE = main c895218 을 git archive 로 꺼낸 사본.

| 파일 | 명령 | 종료 코드 | 결과 |
|---|---|---|---|
| w15_hazard_qa1.log | node tests/w15_hazard_qa1_test.js /tmp/w15base | 0 | PASS 32/32 |
| w15_hazard_browser_file.log | node tests/w15_hazard_browser_test.js | 0 | PASS 7/7 |
| w15_hazard_browser_inline.log | BROWSER_LOAD=inline node tests/w15_hazard_browser_test.js | 0 | PASS 7/7 |
| w15_test.log | node tests/w15_test.js | 0 | PASS 38/38(시험 파일만 추가, 게임 코드 무변경 재확인) |
| MUTANT_M1_off_wraps.log | 변이: 관문 꺼짐에서도 감싸기 | 1 | 9건 FAIL(QA-1a~h · 4e · 5a) |
| MUTANT_M2_all_fx.log | 변이: 실패 결과 식별(w15IsFailFx) 제거 | 1 | 2건 FAIL(QA-3b · 3c) |
| MUTANT_M3_all_events.log | 변이: 이레귤러 사건 제한 제거 | 1 | 4건 FAIL(QA-2b · 2e · 2f · 3a) |
| MUTANT_M4_double.log | 변이: 사건 중복 검사 제거 | 1 | 2건 FAIL(QA-2d · 2e) |
| MUTANT_M5_job_cond.log | 변이: w15_irregular 조건에서 모험자 직업 제거 | 1 | 2건 FAIL(QA-4b · 4d) |

변이 기록(MUTANT_*)은 정상 코드가 아니다(첫 줄에 표시).
