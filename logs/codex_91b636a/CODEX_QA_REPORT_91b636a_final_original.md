# main 91b636a 최종 QA 보고서

검수일: 2026-12-20  
저장소: tlMark/danmachi-life  
대상: main 커밋 91b636a61f8bf3c3269ef00624e1bdaafb21bc51

## 최종 판정: PASS (기준선 예외 명시)

앞선 조건부 확인에서 미실행이었던 Linux 전체 P1, Chromium 자동 시험, 48,000생애, digest10 항목을 이번 보충 CI 자료와 GitHub Actions 원본 기록으로 재확인했습니다. 두 workflow run 모두 정확한 대상 SHA에서 workflow_dispatch로 실행되어 완료/성공했고, 관련 job 로그의 SHA-256이 첨부 로그와 GitHub API 원본 로그에서 일치했습니다.

P1 실행기의 내부 종료 코드는 1입니다. 이는 실패 36개가 모두 과거 기준선과의 비교 단계이며, 실제 실패 목록이 제공된 기준선 목록 36개와 정확히 같고 차이가 없기 때문입니다. 등록 218단계 중 종료 코드 0은 182개, 기준선에 기록된 역사적 비교 실패는 36개, 기록 실패는 0건입니다. P1 job 자체는 이 기준선 비교를 확인한 뒤 성공으로 끝났습니다. 아래에는 이 예외를 별도로 밝혔으며 숨기지 않았습니다.

저장소 코드는 수정하지 않았습니다. 대상 체크아웃은 지정 SHA의 detached HEAD였고 최종 저장소 상태는 깨끗했습니다. 커밋·병합·배포 및 GitHub 쓰기 작업은 수행하지 않았습니다.

## GitHub Actions 대상 확인

GitHub Actions API에서 확인한 두 실행은 모두 main의 정확한 SHA를 대상으로 했습니다.

| Workflow run | 이벤트 / 대상 | 상태 |
|---|---|---|
| [Linux run 50477505764](https://github.com/tlMark/danmachi-life/actions/runs/50477505764) | workflow_dispatch / 91b636a61f8bf3c3269ef00624e1bdaafb21bc51 | completed / success |
| [Windows run 50477507562](https://github.com/tlMark/danmachi-life/actions/runs/50477507562) | workflow_dispatch / 91b636a61f8bf3c3269ef00624e1bdaafb21bc51 | completed / success |

Linux run의 job은 29개, Windows run의 job은 2개였고 조회된 모든 job의 결론은 success였습니다. Linux run에는 p1verify, run48k 및 측정 matrix job이 포함됐습니다. Windows run에는 crlf=true와 crlf=false 검증 job이 포함됐습니다.

통합 commit-status API의 status 목록은 비어 있었지만, workflow_dispatch 실행을 조회한 Actions run/job API에는 위 두 완료 실행이 확인됩니다.

## 보충된 Linux 검증

환경: Ubuntu 24.04 계열, Linux 7.0.0-1018-aws x86_64, 4 vCPU, Node v22.23.4.

- 전체 P1 등록 단계: 218.
- 각 단계 상태: 182개 종료 코드 0, 36개 종료 코드 1, 기록 실패 0건.
- P1 명령 자체: exit 1. 실패 36개는 모두 과거 05* / 06* 기준선 비교 단계입니다.
- 첨부된 expected_failed_steps_602675e.txt와 실행 실패 목록: 고유 항목 36/36 일치, 비교 차이 없음.
- 신규 현재 기준선 대조 05r_w15_byte_compare: PASS. seed 20261104와 777 모두 baseline_main_602675e 로그와 바이트 단위 동일. SHA-256은 각각 74fbfce47a02b4926122b387d69d275cfc0e269a0bc8e33a086839fd10ef961f 및 a2911366c0cab3b54d1d7ee0ed8246af812037e6f45c0673438e3bf785d15ea5.
- 신규 digest10 strict 06r_digest10_strict_w15: STRICT PASS 10/10. 10구성 모두 exit 0, completed 3000, inv=true, exc=0.
- Chromium file/inline 자동 시험: 등록 목록에서 74단계(37쌍)를 확인했고, 기준선 실패 목록에는 browser 단계가 없습니다. 해당 단계들은 P1에서 종료 코드 0으로 끝났습니다.
- 전체 P1 workflow job 결론: success.

## 보충된 48,000생애 검증

- Linux run의 run48k job 155752095861: exit 0.
- 16개 시나리오 하위 실행이 모두 exit 0.
- baseline_main_602675e와 결과 파일 32/32 동일.
- 측정 matrix job도 모두 success.

## 보충된 Windows 검증

환경: Git Bash/MINGW64_NT-10.0-26100, Node v22.23.4, Playwright 1.63.0, Chrome for Testing 153.0.8010.12.

- crlf=true job 155752100577: 완료/성공, 고유 검증 단계 99개 모두 exit 0, 비정상 종료 단계 0.
- crlf=false job 155752100358: 완료/성공, 고유 검증 단계 99개 모두 exit 0, 비정상 종료 단계 0.
- 두 job의 Chromium file/inline 시험도 포함되어 성공했습니다.

## 이전 로컬 재실행 결과와 제한

이전 Windows 호스트의 독립 재실행에서 통과한 항목도 그대로 유효합니다. 환경은 Windows NT 10.0.26300.0, Node v24.22.3이었습니다.

| 시험 | 결과 |
|---|---:|
| tests/w15_test.js | PASS 41/41 |
| tests/w15_hazard_qa1_test.js | PASS 32/32 |
| tests/w14_gender_test.js | PASS 36/36 |
| tests/hs15_skip_test.js | PASS 23/23 |
| tests/sc18_test.js | PASS 39/39 |
| tests/sc18_qa1_test.js | PASS 24/24 |
| tests/sc18_off_evidence.js | PASS 5/5; 16개 시드 근거 포함 |
| test_runner.js seed 20261104, 3,000회 | PASS; invariant 실패 0, baseline 바이트 일치 |
| test_runner.js seed 777, 3,000회 | PASS; invariant 실패 0, baseline 바이트 일치 |

Windows 로컬 Playwright 실행과 로컬 장기 검증은 도구/시간 제약으로 완료되지 않았으나, 위 정확한 대상 SHA의 GitHub CI가 Chromium, 전체 P1, digest10 및 48,000생애 항목을 완료해 이 미실행을 보완했습니다. 수동 Edge 확인에서는 데스크톱과 390px 폭에 가로 넘침이 없었습니다. 한국어 제목 마지막 한 음절이 다음 줄에 홀로 놓이는 시각적 다듬기 사항은 남아 있으며 QA blocker는 아닙니다.

## 첨부 로그와 GitHub 원본 대조

첨부 ZIP SHA-256: FA3C1611EEB7C3006F7FB07E46F9269A79CDFFB7B799328624D325672F2F0CF0.

첨부된 네 작업 로그를 GitHub job-log API에서 같은 job ID로 다시 받아 SHA-256을 비교했습니다. 네 파일 모두 바이트 단위로 일치했습니다.

| 첨부 파일 | Job ID | SHA-256 |
|---|---:|---|
| linux_p1verify_job155752095679_91b636a.log | 155752095679 | 6c577d7604118e2570283a78ad5675e06d4146e049605219616ebdb59a6971fd |
| linux_run48k_job155752095861_91b636a.log | 155752095861 | a66571c6c23804035df3e78f3f62cdfa5c8b0836c2d09010dbfba142197c31f4 |
| windows_verify_job155752100577_91b636a.log | 155752100577 | 3cca89bcef4e457a51aba1b135b9a62cf1a7886e43839f9d6f3c83cb4e3ae989 |
| windows_verify_job155752100358_91b636a.log | 155752100358 | 5bab7295f43758cc076acf592c5e428a0afffcf7d072eca5af8044ccf22f809f |

## 증거 링크

- [이전 독립 테스트 환경](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/environment.txt)
- [Linux P1 로그](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/supplement_91b636a/supp/linux_p1verify_job155752095679_91b636a.log)
- [Linux 48k 로그](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/supplement_91b636a/supp/linux_run48k_job155752095861_91b636a.log)
- [Windows crlf=true 로그](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/supplement_91b636a/supp/windows_verify_job155752100577_91b636a.log)
- [Windows crlf=false 로그](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/supplement_91b636a/supp/windows_verify_job155752100358_91b636a.log)
- [기준선 실패 36항목](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/supplement_91b636a/supp/expected_failed_steps_602675e.txt)
- [W15 단위 시험 로그](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/w15_test.log)
- [48k 독립 시드 로그](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/tr_20261104.log), [두 번째 시드](C:/Users/user/.codex/visualizations/2026/11/15/01a1ddb2-2d2d-7302-a052-9d526330786d/qa-main-91b636a-results/tr_777.log)

