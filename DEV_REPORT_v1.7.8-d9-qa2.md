# 개발 보고 — D-9 QA2 수정 F-1: mid_lost 실제 하네스 실패 검증 (2026-12-02)

- 대상 QA: ChatGPT 1차 — D-9 QA1 및 P6(차단 1 · 수정 2 · 참고 4). 이 보고는 **D-9 수정 F-1** 만 다룬다(P6 항목은 P6 작업에서 처리).
- 기준: main **453ca25**. 작업 브랜치 `claude/project-thread-tpjne1`. **게임 코드 · 데이터 · 기록 모델 변경 0**(`git diff 453ca25 -- script.js data.js events.js core` 출력 없음). main 병합 없음.
- 보고서 v1.7.8-d9-qa1 §2 끝의 한계(범위가 닫힌 뒤 중간 개종은 영구 전이 기록이 아니라 하네스 실패로만 드러남)는 그대로 유지한다.

## 1. 시험 tests/d9_mid_lost_harness_test.js(CY-L3, 새 파일 · p1_verify `10_d9_mid_lost_harness_test` 등록)

CY-L2(conversion_1y_late)와 같은 방식: 저장소를 임시 사본으로 복사하고 사본에서만 치환한 뒤 `test_runner.js` 로 **실제 생애**를 진행한다.

| 사본 | 치환(사본에만) | 구분 |
|---|---|---|
| 무변이 | 없음 | 실제 진행 |
| 변이 | `applyGodReturn` 재수여를 `completeConversion`(스스로 기록) 대신 팔나 표지 복구 → `rollFamilia(후보, 'legacy_rebind')`(안쪽 범위) → `apply({ dropFamilia: true })` · 이주 제안 정리로 바꿈 → 같은 바깥 범위에서 개종 뒤 탈퇴, 범위 끝 기록은 sealed → unbound(holder null)뿐 | 실제 진행 · 합성 경로(변이) |
| 대조 변이 | 변이 + `syncAtScopeEnd` 의 누락 진단 push 1줄만 끔 | 실제 진행 · 합성 경로(변이) |

## 2. 결과(`logs/v178_d9_qa2/d9_mid_lost_harness_run.log`)

환경: Linux 6.18.44 · Node v22.23.5. 각 `SIM_RUNS=400 SIM_SEED=20261104 node <사본>/test_runner.js`.

| 사본 | exit | completed | invariantFailures | 판정 |
|---|---|---|---|---|
| 무변이 | **0** | 400 | 없음 | CY-L3a PASS |
| 변이 | **1** | 400 | **`sync:conversion_1y_mid_lost` 1건뿐** | CY-L3b · L3c PASS |
| 대조 변이 | **0** | 400 | 없음 | CY-L3d PASS → 변이 사본의 exit 1 은 mid_lost 때문 |

- `RESULT: PASS 4/4`. 첫 시도 변이에는 `p4:offer_familia_mismatch` 가 섞였다(입단 때 만든 이주 제안이 탈퇴 뒤 남음). 변이에서 이주 제안을 함께 지워 mid_lost 하나만 남게 했고, 대조 변이로 원인을 분리했다.
- 함께 재실행: d9_qa1_test 43/43 · d9_conversion_1y_test 97/97(`logs/v178_d9_qa2/`).
- tr · lifeDigest · 48k: **재실행하지 않음**. 게임 코드가 453ca25 와 같아 결과가 바뀔 수 없다(453ca25 의 결과: tr 2/2 · digest 10/10 · 48k 32/32, 보고서 d9-qa1 §5). p1_verify 전체도 미실행(새 시험 1개 등록만, 해당 시험은 위에서 직접 실행).
- ChatGPT(이번 변경): 미요청. Codex: 사용자 지시에 따라 참고 게임 대비 구현률 90% 시점에 진행(이번에는 전달문 없음).
