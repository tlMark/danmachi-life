# 변경 보고 — N3 설계 r1 → r2 (2026-11-29, 설계 문서만)

근거: ChatGPT 1차 QA "N3 설계 r1 — 1차 QA 수정 요청"(수정 후 재검수), 사용자 요청(권장안 근거 설명)

## 신규 문서(r1 보존)
- `docs/f1d4a/D-N3_DUNGEON_FLOOR_r2.md`
- `docs/f1d4a/N3_DECISION_REQUEST_r2.md`
- `docs/f1d4a/CHANGES_N3_design_r1_to_r2.md`(이 보고)
- diff: `docs/f1d4a/D-N3_DUNGEON_FLOOR_r1_to_r2.diff`, `docs/f1d4a/N3_DECISION_REQUEST_r1_to_r2.diff`

## QA 항목별 반영

| QA | 반영 위치 | 내용 |
|---|---|---|
| 1 기록 지점·사망·구조 포션 | 설계 §1.2·§3 | - `chooseBody` 순서를 QA 지적과 맞췄다<br>- 분기표 B1~B6<br>- 구조 포션 발동 조건 hp ≤ 25 반영: r1 에서 빠졌던 B3(생존 중 자동 사용)을 분리했다<br>- 생존(B5)과 사망(B6)을 6단계 통과 여부 하나로 구분했다<br>- N3-2 (가)(나)(다) 정밀화<br>- 기록 함수 계약 C1~C8(예외 격리·진행 보장) |
| 1 die 조합 | 설계 §8 | 검사 계약 S1~S7<br>- 같은 갈래 `fx.die` 금지<br>- `fx` 밖 `die` 금지<br>- `chance` + 상위 `fx` 금지<br>- 다른 갈래 `die` 허용<br>- 다른 루트·후속 효과·소스 |
| 2 롤백 | 설계 §7a(신설) | - `ROLLBACK_VALUE_FIELDS` 와 `RBX_VALUE_FIELDS` 의 구분<br>- 스냅숏·복원·검증 줄 번호<br>- RB-3 ①(진입 전 보존)·②(처리 중 원자 복원)<br>- 정책과 정적 차단<br>- **정정:** REVIEW v27 의 "`ROLLBACK_VALUE_FIELDS` 에 추가"는 N2-1 에서 RBX 등록으로 대체됨<br>- 새 결정 항목 N3-R |
| 3 조건표 | 설계 §4.2·§4.3 | - 17건 조건표(일반 16 / D-2 예외 1 / 대상 밖 free_supporter_route)<br>- 노출 보장 ↔ RF-12·RF-17a~c·RF-18a·RF-9b 연결 |
| 4 시험 | 설계 §9 | - 전 시험을 "단계·구분·실행 함수와 입력·기대값·보호 불변식" 형식으로 다시 적었다<br>- RF-6b·RF-7b·RF-9b 추가<br>- RF-14a·b, RF-15a·b, RF-16a~c, RF-17a~c, RF-18a·b 구체화(48k 비교 = RF-18b) |
| 사용자 요청 | 설계 §12(신설) | 권장안 9개의 채택 근거와 다른 안을 고르지 않은 이유 |

## 유지한 경계
- N3-a 결과 불변(05g·06g 통과 조건), N3-b 의도적 변경 분리
- V-가 등급: 원작 확정 0, 경계 미확인, 지문 기반 값은 게임 고유 규칙
- routine 상대 기록은 N3-9 로 분리
- 모든 결정 항목 미결정, 구현 0

## 실행한 확인(읽기 전용)
- `takeRescue` 조건 `S.hp <= RESCUE_HP(25)`(core/items.js:7·102)
- 데이터
  - `fx` 밖 `die` 0건
  - `chance` + 상위 `fx` 0건
  - `fx.die` 갈래 4개(expedition[0].fail, ritual[0].fail, ritual[1].fail, hero_sacrifice[0].fail)
- 롤백 경로 줄 번호(41·44·55·58·76~78·181·183·229·234·235·1880·1889·1891)
- RF-15a 가 부르는 함수 8개가 존재함

## 변경하지 않은 것
게임 코드·시험 코드·기준선·digest·기존 문서(r1 포함)
