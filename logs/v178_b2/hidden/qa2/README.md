# B2H QA1 재검수 추가 확인 — BHM6 변이 실행 경위(2026-12-09, 게임 코드 변경 없음)

환경: Linux 6.18.44 · node v22.23.5 · 로컬(작성자 실행). 기준 HEAD 5fd0053(게임 코드 = 1d891b8).

## 경위
1. 1d891b8 에서 대상 25% 조건이 같은 줄에 붙으면서(`if (!ps.length) return true;` → `if (!ps.length || !(b2hHash('pp_target') % 100 < B2H_DATA.ppTargetPct)) return true;`) BHM6 의 옛 치환 문자열이 0회 일치 → 판정기가 '오류 — 치환 대상 0회'로 기록(qa1/units/b2h_mutation.log 6행, SUMMARY 15/16). 이 전체 실행은 BHM6 수정 전에 시작한 것이다.
2. BHM6 치환 문자열만 새 줄에 맞춤(tests/b2h_mutation.js 11행, 변이 의도 = 부모 없는 아이에게도 가짜 부모를 넣어 parentPast 생성). 다시 실행한 결과가 qa1/units/b2h_mutation_after_bhm6.log: 6행 'PASS BHM6 … 잡힘 — 실패한 기대 항목 H-4b', 18행 'RESULT: PASS 16/16 … 오류 0 · 판정기 대조 통과'. 앞선 보고의 '16/16' 은 이 파일이다.

## 이번 확인(qa2/)
- BHM6 는 실행 목록에 있다: tests/b2h_mutation.js MUT 배열 11행(16개 중 6번째).
- 정확히 한 번 적용: 판정기는 일치 횟수가 1이 아니면 '오류'로 끝낸다(tests/b2h_mutation.js 34행). 직접 적용 기록 bhm6_direct.log: 치환 대상 일치 1회 · 적용 뒤 변이 문자열 1회 · 원래 문자열 0회.
- 결함 검출: 변이 사본에서 b2h_test 34/35, 실패는 H-4b 하나 — {"bad":[1],"withP":86,"noP":5,"notT":209}(부모 없는 5시드 중 시드 1 에 parentPast 가 잘못 생김). 다른 시험은 통과(변이가 다른 동작을 건드리지 않음).
- 깨끗한 사본(git archive 5fd0053) 전체 재실행: b2h_mutation_clean_HEAD_5fd0053.log — BHM6 PASS(잡힘, H-4b) · RESULT: PASS 16/16 · 오류 0 · 판정기 대조 통과 · exit=0.
