# main 91b636a 최종 QA 보고서

검수일: 2026-12-19  
대상: tlMark/danmachi-life, main 병합 커밋 91b636a61f8bf3c3269ef00624e1bdaafb21bc51

## 판정 요약

조건부 확인입니다. 검수 가능한 정적 diff와 완료된 독립 회귀 시험은 모두 통과했고, 실행한 시뮬레이션에서도 회귀를 발견하지 못했습니다. 다만 Linux 기반 전체 P1, 자동 브라우저 시험, 48,000생애 및 digest10 대조는 이 실행 환경에서 완료되지 않아 전체 QA의 무조건 PASS로 판정할 수 없습니다.

저장소 코드는 수정하지 않았습니다. 대상 체크아웃은 정확한 SHA의 detached HEAD였고 최종 git status는 깨끗했습니다.

## 대상 커밋과 변경 범위

- HEAD: 91b636a61f8bf3c3269ef00624e1bdaafb21bc51 — 지정 커밋과 일치.
- a29cd7e 대비 변경 파일은 CI trigger/workflow, 개발 보고서 및 logs 증거 파일입니다.
- JS, HTML, CSS, 셸 테스트 구현 파일 변경은 없었습니다.
- CI workflow 정적 검토: PASS. 추가된 부분은 05r/06r 원문, 등록 단계 수, 종료 상태 목록을 로그에 남기는 진단 출력입니다. 기존 기준선 실패 목록 비교 게이트는 유지됐습니다.
- GitHub 상태 조회에서 요청 SHA에 연결된 체크 실행/상태는 반환되지 않았습니다. 저장소에 포함된 과거 CI 기록은 참고 증거로만 취급했고, 91b636a에서 새로 실행된 CI PASS로 간주하지 않았습니다.

## 독립 재실행 — PASS

아래 항목은 모두 Windows NT 10.0.26300.0, Node v24.22.3에서 실행했습니다. 해당 환경은 전달문에 적힌 Linux/Node 22 환경과 다릅니다.

| 시험 | 결과 |
|---|---:|
| tests/w15_test.js | PASS 41/41 |
| tests/w15_hazard_qa1_test.js | PASS 32/32 |
| tests/w14_gender_test.js | PASS 36/36 |
| tests/hs15_skip_test.js | PASS 23/23 |
| tests/sc18_test.js | PASS 39/39 |
| tests/sc18_qa1_test.js | PASS 24/24 |
| tests/sc18_off_evidence.js | PASS 5/5; 16개 시드의 출력/RNG 근거 비교 포함 |
| test_runner.js, seed 20261104, 3,000회 | PASS; invariant 실패 0, baseline 출력 바이트 일치 |
| test_runner.js, seed 777, 3,000회 | PASS; invariant 실패 0, baseline 출력 바이트 일치 |

시뮬레이션 비교 출력은 각각 14,844바이트와 14,727바이트였고, 해당 기준 로그와 완전히 같았습니다.

## 브라우저 확인

- 수동 Edge 확인: PASS(제한적). 데스크톱 화면과 390px 폭에서 초기 화면 및 컨트롤이 보였고 가로 넘침은 관찰되지 않았습니다. 한국어 제목 마지막 한 음절이 다음 줄에 홀로 배치되는 시각적 다듬기 사항은 관찰했습니다.
- Playwright 자동 브라우저 시험: NOT RUN. Chromium 설치는 CDN DNS 조회 실패로 중단됐고, 설치된 Edge를 Playwright에서 실행하는 시도도 프로세스가 종료됐습니다. Playwright 버전은 1.62.1, Edge는 159.0.4402.55였습니다. 수동 확인은 자동 시험을 대체하지 않습니다.

## 미완료 시험 — NOT RUN

- 전체 tests/p1_verify.sh: NOT RUN. 현재 호스트는 Windows입니다. Git Bash 실행은 NT 디렉터리 객체 접근 거부로 실패했고 WSL은 사용할 수 없어, 요구된 Linux/GNU 도구 환경에서 검증하지 못했습니다.
- 48,000생애 대조(run48k.js): NOT RUN. 실행을 시작했지만 약 20분 동안 결과 파일이 생성되지 않아 중단했습니다. 실패 시험 결과가 아니라 미완료입니다.
- digest10 대조: NOT RUN. 동일하게 결과 파일이 생성되기 전에 중단했습니다.
- Bash 4.4, macOS 및 전달문에서 지정한 미실행 조합은 실행하지 않았습니다.

## 증거 파일

- 실행 환경: [environment.txt](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/environment.txt)
- 시험 로그: [w15_test.log](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/w15_test.log), [w15_hazard_qa1_test.log](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/w15_hazard_qa1_test.log), [w14_gender_test.log](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/w14_gender_test.log), [hs15_skip_test.log](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/hs15_skip_test.log), [sc18_test.log](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/sc18_test.log), [sc18_qa1_test.log](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/sc18_qa1_test.log), [sc18_off_evidence_correct_base.log](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/sc18_off_evidence_correct_base.log)
- 3,000회 시뮬레이션: [tr_20261104.log](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/tr_20261104.log), [tr_777.log](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/tr_777.log)
- 브라우저 설치 및 실행 확인: [playwright_browser_install.log](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/playwright_browser_install.log), [browser_smoke.log](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/browser_smoke.log)

저장소 최종 상태: 변경 파일 없음. 커밋, 병합, 배포 또는 GitHub 쓰기 작업은 수행하지 않았습니다.
