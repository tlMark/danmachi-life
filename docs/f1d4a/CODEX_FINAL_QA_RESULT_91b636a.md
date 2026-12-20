# Codex 최종 QA 결과 기록 — main 91b636a(전체 구현률 100% 이정표)

- 전달문: docs/f1d4a/CODEX_FINAL_QA_HANDOFF_main_91b636a.md(2026-12-19, 21bfa04). 결과 회신: 루카 전달 2026-12-19 10:41Z. 원문 사본 logs/codex_91b636a/CODEX_QA_REPORT_91b636a_original.md(Codex 원시 로그는 Codex 로컬 환경에 있어 저장소에 없음).
- 1차 판정(2026-12-19): 조건부 확인(Codex). 차단 · 수정 지적 없음. 조건 = 아래 §2 의 미실행 4종.
- **최종 판정(2026-12-20, 보완 재확인): PASS(기준선 예외 명시)** — §5.
- Codex 는 저장소 · GitHub 를 바꾸지 않았다(detached HEAD 91b636a, git status 깨끗).

## 1. Codex 독립 실행(회신 요약)
- 환경: Windows NT 10.0.26300.0 · Node v24.22.3(전달문의 Linux · Node 22 와 다름).
- 정적: 91b636a = 지정 SHA. a29cd7e 대비 변경은 CI trigger/workflow · 보고서 · logs 뿐, JS · HTML · CSS · 셸 시험 구현 변경 없음. workflow 추가분(05r/06r 원문 · 등록 단계 수 · 종료 상태 출력)은 진단 출력이며 기준선 실패 목록 비교 관문 유지 → PASS.
- GitHub 상태 조회에서 91b636a 에 연결된 체크 실행이 없었다 → 저장소 안 과거 CI 기록은 참고 증거로만 취급(91b636a 의 CI PASS 로 보지 않음).
- 독립 재실행 PASS: w15_test 41/41 · w15_hazard_qa1_test 32/32 · w14_gender_test 36/36 · hs15_skip_test 23/23 · sc18_test 39/39 · sc18_qa1_test 24/24 · sc18_off_evidence 5/5 · test_runner 20261104 · 777 각 3,000생애 불변식 실패 0, 기준선 602675e 출력과 바이트 일치(14,844 · 14,727 바이트).
- 브라우저: 수동 Edge 데스크톱 · 390px — 초기 화면 · 조작 보임, 가로 넘침 없음(제한적 PASS). Playwright 자동 시험 NOT RUN(Chromium CDN DNS 실패, Edge 연결 실패).

## 2. 미실행(Codex 환경) → 작성자 보완
| Codex 미실행 | 사유(회신) | 보완 | 상태 |
|---|---|---|---|
| tests/p1_verify.sh 전체 | Windows · Git Bash 접근 거부 · WSL 없음 | GitHub CI linux-verify, **정확히 91b636a**(main, workflow_dispatch) run 50477505764 — p1verify job 155752095679(ubuntu-24.04 · Linux 7.0.0-1018-aws · Node v22.23.4, 10:41 ~ 14:24Z) | **완료: 명령 자체는 역사적 비교 36건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(`FAILED_STEPS: 36 (등록 항목 218 개, 기록 실패 0 건)` · `판정: 기준선 실패 목록과 같음`), 후처리 비교 통과로 CI p1verify 작업 success.** 05r_w15_byte_compare: tr 20261104 · 777 SHA-256 74fbfce4… · a2911366… 기준선과 바이트 동일, exit=0. 로그 logs/codex_91b636a/ci/linux_p1verify_job155752095679_91b636a.log |
| 48,000생애 대조(run48k) | 약 20분 결과 없어 중단 | 같은 run 의 run48k 작업 job 155752095861(HEAD 91b636a, Node v22.23.4 · 4 vCPU) | **success — `48k: 기준선 602675e 와 32/32 같음`**(10:41 ~ 11:30Z). 로그 logs/codex_91b636a/ci/linux_run48k_job155752095861_91b636a.log. 측정 matrix 27변형도 모두 success |
| digest10 대조 | 같은 이유 중단 | p1verify 안의 06r_digest10_strict_w15(기준선 602675e digest10.json 엄격 대조) | **`STRICT: PASS — 동일 10/10, 문제 0건`**, 10구성 모두 exit=0 · completed 3000 · inv=true · exc 0 |
| Playwright Chromium 자동 시험 | 브라우저 설치 실패 | p1verify 등록 시험의 Chromium file · inline 시험 74단계 + **Windows run 50477507562(HEAD 91b636a) success**: verify true job 155752100577 · false job 155752100358, MINGW64_NT-10.0-26100 · Node v22.23.4 · playwright 1.63.0 Chromium, 각 99단계 모두 exit=0 — tr 20261104 · 777 기준선 602675e 와 바이트 동일 · digest10 strict exit=0 · Chromium file · inline 시험 포함. 로그 logs/codex_91b636a/ci/windows_verify_job*_91b636a.log | **완료**: Linux p1verify 등록 218단계 중 Chromium 시험 74단계(file · inline, Chrome for Testing 153.0.8010.12 / playwright 1.63.0) 모두 실패 목록 밖(기준선 실패 36줄은 모두 05* · 06* 역사적 비교) · Windows 두 판 success |
- 91b636a 로 바로 돌리기 위해 기본 브랜치(main, 머리 = 91b636a)에서 수동 실행했다. 게임 코드 · main 내용 변경 없음.
- 참고(앞선 실행, 같은 게임 · 시험 파일): Linux run 50244649958(a29cd7e) · 50306140762(f7f7a49), Windows run 50239616973(add059b) · 50465133509(d95c409) 모두 success — Codex 지적대로 91b636a 자체 결과는 아니다.

## 3. 참고 사항(기록만, 코드 수정 없음)
- **제목 마지막 음절 줄바꿈**: 수동 Edge 에서 한국어 제목의 마지막 한 음절이 다음 줄에 홀로 놓이는 모습(시각적 다듬기). 루카 지시로 기록만 한다 — 후속 화면 다듬기 후보(예: `text-wrap: balance` 또는 `word-break: keep-all`), 지금은 고치지 않음.
- Node v24 · Windows 11 계열(NT 10.0.26300)에서도 단위 시험 · 3,000생애 바이트 일치 → 환경 차이에 따른 결과 차이 관찰 없음.

## 4. 남은 일
- CI 두 run 결과 §2 기입 완료(2026-12-19 15:5xZ). 보완 전달문 /mnt/project-files/codex/main_91b636a/supp/CODEX_SUPP_HANDOFF_91b636a.md → Codex 재확인 대기.
- main 병합 · 배포 · 코드 수정 없음(루카 지시). Cloudflare Pages 배포는 Codex 확인 · 마지막 QA 뒤 별도 승인.

## 5. Codex 재확인 — 최종 PASS(기준선 예외 명시), 2026-12-20
- 원문 사본: logs/codex_91b636a/CODEX_QA_REPORT_91b636a_final_original.md(루카 전달 2026-12-20 02:32Z).
- 대상 확인: Actions API 로 run 50477505764(Linux, job 29개) · 50477507562(Windows, job 2개) 모두 workflow_dispatch · head_sha 91b636a · completed/success. 통합 commit-status 목록은 비어 있으나 run/job API 로 확인.
- 첨부 로그 4개를 GitHub job-log API 로 다시 받아 SHA-256 바이트 일치(p1verify 6c577d76… · run48k a66571c6… · win true 3cca89bc… · win false 5bab7295…). 첨부 ZIP SHA-256 FA3C1611….
- Linux p1: 등록 218 = exit 0 182 + 역사적 비교 실패 36 · 기록 실패 0, 실패 목록 = expected_failed_steps_602675e 36/36(차이 없음). 05r 바이트 동일 · 06r STRICT 10/10 · Chromium file/inline 74단계(37쌍) exit 0. **기준선 예외**: p1 명령 자체 exit 1 은 역사적 비교 36건 때문이며 숨기지 않고 명시.
- 48k: run48k 16시나리오 exit 0, 602675e 와 32/32 동일 · 측정 matrix 모두 success. Windows: 두 판 각 99단계 exit 0.
- 이전 Windows 로컬(Node v24) 재실행 결과 유효. 로컬 Playwright · 장기 검증 미실행은 정확한 SHA 의 CI 로 보완된 것으로 인정.
- 남은 지적(비차단): 한국어 제목 마지막 한 음절 줄바꿈 — 시각 다듬기, QA blocker 아님.
- Codex 는 커밋 · 병합 · 배포 · GitHub 쓰기 안 함. 이 판정은 배포 승인이 아니다 → Cloudflare 배포는 루카 별도 승인(D-CLOUDFLARE_DEPLOY_REQUEST_r1).
