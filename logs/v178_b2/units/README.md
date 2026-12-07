# logs/v178_b2/units — 389b901 작성 중 실행 기록(수정 전 · 1차) — 2026-12-07 B2 QA1 정리

- SUMMARY.txt 의 exit=1 다섯 줄(b1b_heavy 31/32 · b1b_source 18/19 · b2_gates_mutation 9/10 · b2_reflect 22/23 · w2_luck 26/27)은 **1차 실행 결과**다. 지우지 않고 그대로 둔다.
- 같은 폴더의 개별 .log 는 의도적 시험 변경 뒤 **재실행 결과로 덮어써져** 1차 실패 출력은 남아 있지 않다(기록 방식의 결함, ChatGPT B2 1차 수정 2).
- 1차 실패 원인과 변경(보고서 §6):
  - b1b_heavy · b1b_source · b2_reflect: 파일 끝 묶음 검사 범위가 '파일 끝까지'라 새로 붙은 가족 묶음을 함께 검사 → 다음 `// ── ` 머리줄까지로 자름.
  - w2_luck W2-1c: 확률 계산 줄 정규식이 `+ b2ChanceBonus(chance)` 를 허용하지 않음 → 허용.
  - b2_gates_mutation BGM7: 가족 묶음에서 b2FocusWeight 가 보호자 가중치 `g` 를 곱하게 바뀌어 치환 대상 `if (f === 'rest') return tags.has('dungeon') ? B2_DATA.focusRestDungeon : 1;` 이 0회 → `if (f === 'rest') return (tags.has('dungeon') ? B2_DATA.focusRestDungeon : 1) * g;` 로 바꿈(기대 실패 항목 B2G-6e 그대로).
- **최종 실행(수정 후)**: logs/v178_b2/qa1/units_final/ — 시험마다 명령 · 환경 · 종료 코드 · 출력 전체, SUMMARY.txt 79/79 통과. 실행기 logs/v178_b2/tools/run_units.sh.
