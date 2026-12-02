# 변경 보고 — D-9 구현 · 출신지 합성 재확인 · 결정 기록 v44 (2026-12-02)

| 커밋 | 내용 |
|---|---|
| 887bcc2 | 0153938 QA 수정 2건(발췌 V-34 UTF-8 복구 · CANON C5-19 두 층 분리, 문서만) — `docs/canon/CHANGES_CANON_r7a_QA1.md` |
| a4cd636 | **D-9 구현(게임 코드)** + 시험 2개 + p1_verify 등록 + rng_sites 줄 이동(의도적 시험 변경) |
| (이 커밋) | 개발 보고 `DEV_REPORT_v1.7.8-d9.md` · 실행 기록 `logs/v178_d9/` · 출신지 합성 재확인 `logs/v178_origin_recheck/` · DECISION_LOG v44(+ diff · CHANGES) · 이 보고 |

- 결과: **결과 불변**(두 시드 tr 바이트 동일 · lifeDigest 10/10 · 48k 32/32). 기준선 · main 변경 없음.
- 출신지 재확인(합성): 용의 계곡 부근 고정 48k × 2, 내구 1.3 유무 "팔나 중 Lv.2+" 차이 +0.30%p(±0.38).
- 미실행: Windows · 다른 Node 판 · 수동 플레이 · Codex.
