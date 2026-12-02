# 변경 보고 — D-9 ChatGPT 1차 QA 반영 · C1Y-4 나 · 결정 기록 v45 (2026-12-02)

| 커밋 | 내용 |
|---|---|
| ace1038 | **게임 코드**: C1Y-4 나(`exempt_clock`) · 열린 범위 중간 관찰(S 밖 토큰) · `conversion_1y_mid_lost` 하네스 검사. 시험 `tests/d9_qa1_test.js`(43) 등록 · 의도적 시험 변경 2건(d9_conversion_1y 기대값 · rng_sites 줄 이동) |
| (이 커밋) | 개발 보고 `DEV_REPORT_v1.7.8-d9-qa1.md` · 실행 기록 `logs/v178_d9_qa1/` · DECISION_LOG v45(+ diff · CHANGES) · Codex 전달문 `docs/f1d4a/CODEX_REQUEST_D9_merge.md` · 이 보고 |

- 결과: **결과 불변**(tr 2/2 · lifeDigest 10/10 · 48k 32/32 · 관측 tr 16/16). 새 기준선 없음.
- 48k 실제 생애 1년 규칙 발동(거부 · 늦은 검사 · 중간 누락) 0건.
- 미실행: Windows · 다른 Node 판 · 수동 플레이. ChatGPT(이번 변경) · Codex 미요청.
