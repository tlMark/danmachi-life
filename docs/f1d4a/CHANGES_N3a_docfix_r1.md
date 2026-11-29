# 변경 보고 — N3-a 문서 정정(2026-11-29, 문서만)

- 근거: ChatGPT 1차 QA "N3-a 1차 QA 결과 — 통과 및 문서 정정 요청" 1·2항
- 변경 범위: 문서만이다. 게임 코드·시험 코드·기준선·digest 는 변경 0 이다.

| # | 문서 | 정정 | diff |
|---|---|---|---|
| 1 | `docs/f1d4a/D-N3_DUNGEON_FLOOR_r3.md`(신규, r2 보존) | - §3.3 B6: "구조 포션이 발동했는데도 사망" → "구조 포션을 사용할 수 없는 경우(소모품 미보유 또는 사용 횟수 소진)의 사망"<br>- §9 RF-6b: 입력·기대값을 실제 시험과 맞춤<br>- 머리말에 r3 변경 이력 | `docs/f1d4a/D-N3_DUNGEON_FLOOR_r2_to_r3.diff` |
| 2 | `DEV_REPORT_v1.7.8-n3a.md` | - §5 p1_verify 2회차 집계: `status/`·`99_done.log` 기준으로 등록 37 · 기록 실패 0 · exit 0 31 · exit 1 6(역사적 6항목 이름 명시). 원래 문장은 취소선으로 보존<br>- §10: r3 반영 위치 1줄 추가 | `logs/v178_n3a/DEV_REPORT_n3a_r0_to_r1.diff` |

- 확인 근거
  - `logs/v178_n3a/p1_verify_r2/status/*.status` 37개의 마지막 필드: 0 = 31, 1 = 6
  - `logs/v178_n3a/p1_verify_r2/logs/99_done.log` 첫 줄: "FAILED_STEPS: 6 (등록 항목 37 개, 기록 실패 0 건)"
