# B2G-1d 전용 변이가 없는 이유 · BGM1 · BGM12 가 대신하는 범위 · 추가 시험 설계안(미실행)

## 현재 상태(원문 근거)
- B2G-1d(tests/b2_gates_test.js 28~34줄)는 디스크 기본 구성 확인 4항목: 1d1 b2_ 사건 3개(b2_borrow 없음) · 1d2 EVENT_AREA · 1d3 B2_GATES 4개 켬 · B2F_GATES 3개 꺼짐 · 1d4 치료 +15.
- B2G-1d 는 활성화 커밋 f02ca56 에서 함께 추가했고, 이를 겨냥한 변이는 만들지 않았다(이유: 활성화 커밋의 시험 변경을 '끈 전제가 깨진 시험 고치기'로 좁혔고, 관문 줄 자체는 기존 BGM1 이 이미 지킨다고 판단). 이 판단은 작성자 판단이며 검수로 확인된 것이 아니다.

## BGM1 · BGM12 가 실제로 대신하는 범위(최종 로그 logs/v178_b2/act/units_f815d59/b2_gates_mutation.log)
- BGM1(디스크 `market: true,` → `false,`): 결과 `FAIL 46/50` = 4항목 실패. 판정기는 기대 항목(B2G-1a)만 이름으로 출력하고 나머지 실패 이름은 출력하지 않는다.
  - 추론(실패 수 근거, 이름 미출력): market 이 꺼지면 b2_market 이 EVENTS · EVENT_AREA 에서 빠지므로 B2G-1a · 1d1 · 1d2 · 1d3 이 실패해야 하고, 4 라는 실패 수와 맞는다. 1d4(치료 값)는 영향 없음.
- BGM12(B2_DATA 치료 `hp: 15` → `25`): 결과 `FAIL 48/50` = 2항목 실패. 추론: 켠 사본의 B2G-5j 와 디스크 기본의 B2G-1d4 가 같은 데이터를 보므로 2 와 맞는다.
- 덮지 못하는 것: (a) school · treatment · focus 를 하나씩 끄는 변이(1d1 · 1d3 이 잡을 것으로 예상하나 실행 근거 없음), (b) B2F_GATES 하나를 켜는 변이(1d1 의 b2_borrow 없음 · 1d3 이 잡을 것으로 예상, 실행 근거 없음).

## 함께 발견한 표기 문제(코드 미변경)
- tests/b2_gates_test.js 21줄 시험 묶음 제목이 아직 `B2G-1 [정적] 관문 기본 꺼짐 · …` 이다. 그 안의 B2G-1a 판정은 '4개 모두 켬'으로 바뀌었으므로 묶음 제목이 내용과 어긋난다. 판정에는 영향이 없다(제목은 출력되지 않는 묶음 이름).

## 추가 시험 설계안(승인 전 실행하지 않음)
```diff
--- a/tests/b2_gates_mutation.js
+++ b/tests/b2_gates_mutation.js
+  ['BGM17 디스크 진학 관문 끔', 'b2_gates_test', 'script.js', "school: true, treatment: true, focus: true };", "school: false, treatment: true, focus: true };", ['B2G-1d1', 'B2G-1d3']],
+  ['BGM18 디스크 치료 관문 끔', 'b2_gates_test', 'script.js', "treatment: true, focus: true };", "treatment: false, focus: true };", ['B2G-1d1', 'B2G-1d3']],
+  ['BGM19 디스크 초점 관문 끔', 'b2_gates_test', 'script.js', "treatment: true, focus: true };", "treatment: true, focus: false };", ['B2G-1d3']],
+  ['BGM20 가족 관문 하나 켬(형편)', 'b2_gates_test', 'script.js', "const B2F_GATES = { household: false,", "const B2F_GATES = { household: true,", ['B2G-1d3']],
--- a/tests/b2_gates_test.js
-test('B2G-1 [정적] 관문 기본 꺼짐 · 위치 · 연결 2곳 · 난수 없음', () => {
+test('B2G-1 [정적] 관문 기본 켬(2026-12-08 활성화) · 위치 · 연결 2곳 · 난수 없음', () => {
```
- 예상: 변이 16 → 20, 모두 지정 항목으로 잡힘. 판정기 출력에 실패 이름 전체를 붙이는 변경(현재는 기대 항목만)은 BGM1 의 4항목을 이름으로 보이게 하지만 판정기 자체 변경이라 이번 설계안에는 넣지 않았다.
- 게임 코드 · B2 관문 · 기준선 변경 없음. 승인되면 적용 → 변이 · 단위 전체 · 깨끗한 worktree 실행 로그를 제출한다.
