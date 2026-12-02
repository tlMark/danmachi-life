# 변경 보고 — D-9 결정 기록 · 설계 r2 · 관측 계획 r2 · 48k 관측 실행 (2026-12-02)

- 근거: 사용자 메시지(2026-12-02) "C1Y-1~C1Y-7은 권장 안대로 진행해 주시고 … D-9 → P6 → P3/N1 → 발전 어빌리티·행운 → 이정표마다 수동 플레이로 진행해 주세요. 그리고 개발 진행이 참고 게임들에 비해 얼마나 개발됐는지, 그리고 던만추 세계관의 구현은 얼마나 됐는지 알려주세요."
- **게임 코드 · 데이터 · 시험 · 기준선 변경 없음.** 저장소에 더한 것은 문서 · 관측 도구(logs 아래, 게임 · 시험 코드 아님) · 관측 기록이다. 그래서 실행 ZIP 은 만들지 않았다.

## 1. 문서

| 파일 | 내용 |
|---|---|
| docs/f1d4a/DECISION_LOG_v42.md(+ v41_to_v42.diff, CHANGES_v41_to_v42_LOG.md) | C1Y-1 ~ 7 결정(C1Y-4 보류), 진행 순서, QA 참고 3건 기록 |
| docs/f1d4a/D-CONVERSION_1Y_r2.md(+ r1_to_r2.diff) | **사실 정정**: RB-1 확장 롤백은 falnaTransitions 도 되돌린다(r1 E-3 · §1 표 잘못). 결정 기록 §5.1 |
| docs/f1d4a/D-CONVERSION_1Y_OBS_PLAN_r2.md(+ r1_to_r2.diff) | QA 참고 M-5 · Q-4 · Q-2 · E-3 처리(§7.1 ~ 7.5), Q-6 을 tr 바이트 동일로 강화, 실행 중 개정 §7.6(시도 단위 = 가장 바깥 동기화 범위) |
| docs/f1d4a/STATUS_REF_CANON_2026-12-02.md | 참고 게임 대비 · 세계관 구현 정도(목록 기준 비율, 작성자 판정) |
| docs/f1d4a/CHANGES_D9_obs_r2.md | 이 보고 |

## 2. 관측 도구 · 기록(logs/v178_conv1y/)

| 파일 | 내용 |
|---|---|
| tools/conv1y_obs_copy.js · conv1y_obs_tally.js | 2회차(유효) 도구 |
| tools/conv1y_obs_copy_run1.js · conv1y_obs_tally_run1.js | 1회차(Q-4 실패) 도구, 재현용 보존 |
| tools_SHA256SUMS.txt | 도구 SHA |
| CONV1Y_OBS_REPORT.md | 관측 결과 보고 |
| conv1y_obs_tally.md · .json | 2회차 집계 |
| run2_48k_SHA256SUMS.txt · run2_run48k.out | 2회차 산출물 SHA · 종료 코드 |
| run1_conv1y_obs_tally_Q4fail.md · .json · run1_48k_SHA256SUMS.txt · run1_run48k.out | 1회차 기록(무효, 해석에 쓰지 않음) |

## 3. 시험 · 실행

| 항목 | 결과 | 유형 |
|---|---|---|
| 48k 관측 2회차(16구성 × 3,000) | exit 0 16/16, Q-1 ~ Q-8 통과, tr 로그 기준선 40a7c7a 와 SHA 16/16 같음 | 실제 생애(Node 러너, 분석 사본) |
| 48k 관측 1회차 | exit 0 16/16, tr SHA 16/16 같음, **Q-4 실패** → 무효 | 같음 |
| 분석 사본 연기 시험(200생애, 시드 777) | 깨끗한 사본과 tr 로그 바이트 같음(1 · 2회차 도구 각각) | 실제 생애 |
| tests/n2_rollback_test.js | PASS 191/191(RBT-5c 포함) | 합성 상태 · 모의 DOM. p1_verify 미등록 시험, 설계 r2 정정 근거로 단독 실행 |
| p1_verify · lifeDigest 10/10 · 두 시드 3,000생애 · Chromium file:// · inline | **미실행**(게임 파일 변경 없음. 관측 Q-6 의 tr 바이트 동일이 결과 불변을 따로 보여 주지만 p1_verify 통과로 적지 않는다) | — |
| Windows · 다른 Node 판 · 수동 플레이 · Codex | 미실행 | — |
