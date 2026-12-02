# 변경 보고 — P6 D-ALIAS 구현 r1 (2026-12-02)

- data.js: `aliases` 5개 라벨 · 설명을 게임 고유 문안으로 교체(id · weight 보존, AL-3 가), 새 키 `aliasPools`(AL-2 가 목록, W-ALIAS_LIST_r1).
- script.js: `tryLevelUp` 의 이명 2줄을 재심사 호출 2줄로 교체(줄 수 같음), 이명 함수 9개 추가(`pickAlias` 뒤가 아니라 앞, 난수 지점보다 뒤), `endLife` 결과 화면 이명 줄 교체. `pickAlias()` 는 남김(게임 흐름 미사용).
- 시험: tests/p6_alias_test.js · tests/p6_browser_test.js · tests/lib_p6_approved.js(새), tests/p1_verify.sh 등록 3항목.
- 의도적 시험 변경 2: tests/f1_transition_test.js RB-M7/M8 이명 기대값(rookie → stat.str.0), tests/a34_text_test.js 기준 비교에서 승인된 P6 데이터만 되돌림(A34-T2y 추가).
