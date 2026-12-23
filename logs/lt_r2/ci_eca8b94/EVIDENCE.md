# LT-R2 CI 근거(ChatGPT CI 시험 수정 1차 통과 보완 요청, 2026-12-23)

## 1. p1_verify 명령 결과와 후처리 판정(분리 기록)
- 명령: `timeout 335m bash tests/p1_verify.sh` → **p1_verify exit=1**(명령 자체는 실패로 끝남. PASS 아님).
- 명령 안 실패 단계: FAILED_STEPS 36 · 등록 220 · 기록 실패 0 — 모두 역사적 비교 단계(05*·06* 옛 기준선 대조).
- 후처리(워크플로 다음 단계): `diff <(sort 기준선 실패 목록) <(sort failed_steps.txt)` 가 비어 있음 → "판정: 기준선 실패 목록과 같음(역사적 비교만 실패)" → CI p1verify 작업 success. 즉 '신규 실패 0'은 후처리 판정이며 명령 PASS 가 아님.
- 원본: p1verify_job157509695578.log(줄: 456 'p1_verify exit=1', 458 'FAILED_STEPS', 1355 판정 출력).

## 2. run48k 32/32(재검증 경로)
- 원본 작업 로그: run48k_job157509694947.log(run 51017738440, eca8b94, 4 vCPU, node v22.23.4).
- 비교 방법(로그 150~161줄 원문): `git archive HEAD` 깨끗한 사본 → run48k.js 16구성 → life_*.json · tr_*.log 32개 sha256 → 저장소 logs/baseline_main_602675e/48k_SHA256SUMS.txt 와 diff. diff 가 비면 '32/32 같음', 구성 exit=0 이 16개가 아니면 실패.
- 로그 결과: 'run48k exit=0' · '48k: 기준선 602675e 와 32/32 같음' · 그 바로 뒤 `cat 48k_vs_baseline.diff` 출력 없음 · 구성 16개 exit=0 줄(169줄~).
- 한계: 32개 파일의 실제 sha256 목록(wout/48k_SHA256SUMS.txt)은 결과물 ZIP 에만 있고 이 세션 프록시가 결과물 내려받기를 막아 보존하지 못함(artifact zip digest cb005e34… / 3d325916… 만 로그에 있음). 재검증은 같은 명령을 eca8b94 사본에서 다시 돌리거나 GitHub 에서 결과물 linux-verify-48k 를 받아 대조.

## 3. 1eb0aa3..eca8b94(시험 수정) 실제 변경 파일 목록 — 게임 코드 0건
```
$ git diff --name-status 1eb0aa3 eca8b94
M	.github/linux-verify.trigger
M	docs/f1d4a/D-LT_REAL_PLAY_LIFE_TABLE_r7.md
M	docs/f1d4a/DEV_REPORT_lt_r2.md
A	logs/lt_r2/ci_653eabf/local_rng_sites_compare_after_fix.log
A	logs/lt_r2/ci_653eabf/p1verify_job156618546874.log
A	logs/lt_r2/ci_hang/README.md
A	logs/lt_r2/ci_hang/before_46_p3n1_browser_inline.log
A	logs/lt_r2/ci_hang/before_53_b2_focus_browser_file.log
A	logs/lt_r2/ci_hang/before_54_b2_focus_browser_inline.log
A	logs/lt_r2/ci_hang/before_64_b2h_browser_inline.log
A	logs/lt_r2/ci_hang/before_79_u4_browser_file.log
A	logs/lt_r2/ci_hang/local_after_fix.txt
A	logs/lt_r2/ci_hang/local_browser_before_fix.txt
A	logs/lt_r2/ci_hang/local_long_mutations.txt
A	logs/lt_r2/ci_hang/p1verify_job156463456128.log
M	tests/b1_text_mutation.js
M	tests/b1a_hint_mutation.js
M	tests/b1a_life_mutation.js
M	tests/b1a_speed_mutation.js
M	tests/b1b_screens_mutation.js
M	tests/b2_family_mutation.js
M	tests/b2_focus_browser_test.js
M	tests/b2_focus_draw_mutation.js
M	tests/b2_gates_mutation.js
M	tests/b2_reflect_mutation.js
M	tests/b2h_browser_test.js
M	tests/b2h_mutation.js
M	tests/b2m_browser_test.js
M	tests/b2m_mutation.js
M	tests/c8_sites_mutation.js
M	tests/c8_step2_mutation.js
M	tests/hs15_browser_test.js
A	tests/lib_lt_r2_approved.js
M	tests/p3n1_browser_test.js
M	tests/p3n1_gates_mutation.js
M	tests/p3n1_gates_test.js
M	tests/p3n1_harness_test.js
M	tests/rng_sites_compare.js
M	tests/sc18_browser_test.js
M	tests/sc18_mutation.js
M	tests/u4_screens_browser_test.js
M	tests/w14_browser_test.js
M	tests/w15_browser_test.js
M	tests/w15_hazard_browser_test.js
M	tests/w1_chance_mutation.js
M	tests/w1_mutation.js
M	tests/w1_rollback_mutation.js
M	tests/w2_luck_mutation.js
M	tests/w3b4_browser_test.js
M	tests/w3b4_mutation.js
M	tests/w4_browser_test.js

$ git diff --name-only 1eb0aa3 eca8b94 -- index.html style.css script.js data.js events.js core lt_collect.js lt_r2 | wc -l
0
```
- 1eb0aa3..HEAD 의 그 뒤 커밋(be8fe04 · 1948ad5 · 이 문서)은 문서 · 로그만.

## 4. 남긴 과제
- p1_verify 시험별 시간 제한 없음 — 한 시험이 멈추면 전체 335분을 먹음. 별도 CI 안정성 과제(CI 검증 시간 작업에도 기록됨).
