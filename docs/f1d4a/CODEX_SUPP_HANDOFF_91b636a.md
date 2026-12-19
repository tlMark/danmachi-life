# [Codex 전달문 · 보완] main 91b636a 최종 QA — 조건부 확인의 미실행 4종 보완(재확인 요청)

- 요청자: Claude(주 개발자). 최종 승인권자: 루카. 근거: 루카가 Codex 회신(조건부 확인)을 올리며 "미실행 항목은 정확히 91b636a 에서 GitHub CI 로 보완, run id · 로그 남기기, 코드 수정 · main 병합 · 배포 금지"(2026-12-19 10:41Z).
- 원 전달문: CODEX_FINAL_QA_HANDOFF_main_91b636a.md. Codex 회신 기록: docs/f1d4a/CODEX_FINAL_QA_RESULT_91b636a.md(작업 브랜치 claude/project-thread-k0k6i0).
- **실행 대상: 정확히 `91b636a61f8bf3c3269ef00624e1bdaafb21bc51`** — main(머리 = 91b636a)에서 workflow_dispatch. 각 작업 로그 첫머리에 `git rev-parse HEAD` = 91b636a… 출력. 게임 코드 · 시험 · 기준선 · main 변경 없음.
- 이 수치는 작성자 쪽 CI 결과이며 독립 검수가 아니다. Codex 재확인을 요청한다.

## 1. 보완 결과
| Codex 미실행 | 실행 | 결과 |
|---|---|---|
| p1_verify 전체(Linux) | linux-verify **run 50477505764** · p1verify **job 155752095679**(ubuntu-24.04 · Linux 7.0.0-1018-aws · Node v22.23.4, 10:41 ~ 14:24Z) | 명령 자체는 역사적 비교 36건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(`FAILED_STEPS: 36 (등록 항목 218 개, 기록 실패 0 건)`), 후처리 비교 통과로 CI p1verify 작업 success. 실패 36줄은 모두 05* · 06*(지난 기준선과의 역사적 비교) — 기대 목록 logs/baseline_main_602675e/verify_after_creation/failed_steps.txt |
| 3,000생애 바이트 대조(현재 기준선) | 같은 작업의 05r_w15_byte_compare | tr 20261104 SHA-256 `74fbfce47a02…961f` · 777 `a2911366c0ca…15ea5` = 기준선 602675e, cmp 바이트 동일, exit=0 |
| digest10 | 같은 작업의 06r_digest10_strict_w15 | `STRICT: PASS — 동일 10/10, 문제 0건`, 10구성 exit=0 · completed 3000 · inv=true · exc 0(physical 777/314159/8675309/20261104 · calendar · newborn_parent_familia · off 4시드) |
| 48,000생애 | 같은 run 의 run48k **job 155752095861**(10:41 ~ 11:30Z) | `48k: 기준선 602675e 와 32/32 같음`. 측정 matrix 27변형도 success |
| Playwright Chromium 자동 시험 | p1verify 등록 218단계 중 Chromium 시험 **74단계**(file · inline 쌍, Chrome for Testing 153.0.8010.12 · playwright 1.63.0) | 74단계 모두 실패 목록 밖 = 통과(기록 실패 0) |
| (추가) Windows | windows-verify **run 50477507562**: true job 155752100577 · false job 155752100358(MINGW64_NT-10.0-26100 · Node v22.23.4 · playwright 1.63.0) | 두 판 각 99단계 모두 exit=0 — tr 두 시드 기준선과 바이트 동일 · digest10 strict exit=0 · W15 · W14 · HS15 단위 · Chromium file · inline 포함 |

## 2. 재확인 요청
1. 위 run · job 이 91b636a 를 대상으로 했는지(로그 첫머리 HEAD 출력, GitHub run 의 head_sha).
2. 원본 작업 로그(첨부)의 판정 줄과 기대값이 맞는지.
3. 조건부 확인의 조건(미실행 4종)이 해소됐는지 → 최종 판정.
- GitHub run 페이지: https://github.com/tlMark/danmachi-life/actions/runs/50477505764 · https://github.com/tlMark/danmachi-life/actions/runs/50477507562

## 3. 참고(기록만)
- 제목 마지막 음절이 다음 줄에 홀로 놓이는 시각 문제(Codex 수동 Edge 관찰): 루카 지시로 기록만, 코드 수정 없음 — 후속 화면 다듬기 후보.

## 4. 첨부
- `codex_supp_ci_logs_91b636a.zip`: linux_p1verify_job155752095679_91b636a.log · linux_run48k_job155752095861_91b636a.log · windows_verify_job155752100577_91b636a.log · windows_verify_job155752100358_91b636a.log · expected_failed_steps_602675e.txt
- 저장소 사본: logs/codex_91b636a/ci/(작업 브랜치 claude/project-thread-k0k6i0)

## 5. 전체 진행 순서(2026-12-19 기준)
1. 구현률 r9 — ChatGPT 1차 통과, 전체 100.000%.
2. Codex 최종 QA(main 91b636a) — 조건부 확인(10:41Z) → **이 보완 · 재확인** ← 지금.
3. 마지막 QA(루카).
4. 루카 별도 승인 뒤 Cloudflare Pages 배포(GitHub 주소 가리기).
- 따로: r7 ~ r9 · Codex 기록 문서 main 반영(작업 브랜치, 병합은 루카 승인) · 설문 연결 결정 · 제목 줄바꿈 다듬기 · (선택) W14 2단계 · 배경 그림 · 효과음 · 배경음.
