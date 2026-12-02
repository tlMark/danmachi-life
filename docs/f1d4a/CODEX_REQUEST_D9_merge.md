# [Codex 전달문] D-9 개종 1년 규칙 · main 병합 이정표 (2026-12-02)

- 상태: **Codex 미요청**(사용자가 보낼 때까지 독립 검수 아님).
- 재현 대상: 저장소 `tlMark/danmachi-life`, 커밋 = 이 문서가 든 커밋(게임 코드는 ace1038 과 같음). ZIP 은 `git archive <커밋> -o d9.zip` 로 만든다. **전체 이력이 필요**하다(얕은 복제면 a34_text · fsr_g1 · n3a · n3b · rng_timer 가 `git show <옛 커밋>` 에서 실패 — 이번 작성자 1차 실행에서 실제로 발생).

## 명령 · 기대값

| # | 명령 | 기대값 |
|---|---|---|
| 1 | `for f in *.js core/*.js tests/*.js; do node --check "$f" \|\| echo FAIL $f; done` | 출력 없음 |
| 2 | `node tests/d9_qa1_test.js` | `RESULT: PASS 43/43` |
| 3 | `node tests/d9_conversion_1y_test.js` | `RESULT: PASS 97/97` |
| 4 | `node tests/rng_sites_test.js` | `RESULT: PASS 139/139` |
| 5 | `bash tests/p1_verify.sh <출력>` | 등록 72 · 실패 14 · `failed_steps.txt` 가 `logs/baseline_main_40a7c7a/verify_after_creation/failed_steps.txt` 와 같음(역사적 비교만). 05c 두 시드 tr 바이트 동일 · 06c 10/10 · 38/39 d9 Chromium 6/6 |
| 6 | `git archive <커밋> \| tar -x -C <사본>` → `MAX_PARALLEL=2 node logs/v178_f1/tools/run48k.js <사본> <출력>` → 출력 32 파일 sha256 | 16/16 exit 0, `logs/baseline_main_40a7c7a/48k_SHA256SUMS.txt` 와 32/32 같음 |

## 확인을 부탁하는 점

1. C1Y-4 나: P-1 직후 같은 해 P-2 · P-3 · P-4 가 막히고(난수 0), P-1 자체는 막히지 않는가(CY-F2).
2. F-1: 열린 범위 안 중간 개종이 시계에 남는가 · 범위 끝에서 기록이 담지 못하면 `conversion_1y_mid_lost` 로 하네스가 실패하는가(CY-F1c · d · e) · 롤백 뒤 원복.
3. 환경 차이: Windows(CRLF) · Node v20/v24/v26 에서 1 ~ 5 결과.

## 작성자 로그

- `logs/v178_d9_qa1/p1_verify_run1/`(1차: 실패 20 = 14 + 환경 6) · `p1_verify_rerun_failed/`(환경 6 재실행 통과) · `48k_clean_ace1038_SHA256SUMS.txt` · `obs_rerun/` · `d9_qa1_test.log` · `cy_f2_table.json`
- 작성자 환경: Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.36.
