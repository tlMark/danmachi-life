# 변경 보고 — N3 던전 층 설계 r1 (2026-11-29, 설계 문서만)

## 신규 문서
| 파일 | 내용 |
|---|---|
| `docs/f1d4a/D-N3_DUNGEON_FLOOR_r1.md` | N3 설계 r1. 내용은 다음과 같다.<br>- 현재 코드 사실(§1)<br>- 세 이름의 의미와 갱신 시점(§2)<br>- N3-1(§3), N3-3(§4)<br>- 층 수치와 등급(§5)<br>- P4 연결(§6), 불변식 영향(§7), 정적 차단(§8)<br>- 시험 RF-1~RF-18(§9)<br>- 단계 계획(§10) |
| `docs/f1d4a/N3_DECISION_REQUEST_r1.md` | 결정 요청서. A: 이번 결정 8개, B: 나중 결정 3개, C: 확인 4개, D: 착수 조건 |
| `docs/f1d4a/CHANGES_N3_design_r1.md` | 이 보고 |

## 변경하지 않은 것
- 게임 코드·시험 코드·기준선·digest
- 기존 문서(REVIEW v27, DECISION_LOG v23, DECISION_SHEET v14). REVIEW v27 §5 의 기존 설계는 지우지 않고 참조만 한다.

## 실행한 확인(읽기 전용)
- 실제 데이터 로드
  - 방법: data.js·events.js 를 vm 으로 읽었다. 게임 코드는 바꾸지 않았다.
  - 결과: `dungeonReach` 사건 17건 = `EVENT_AREA` dungeon 17건
  - 함께 정리한 것: 지문의 층 표기, 선택지 효과 키
- 소스 확인
  - `chooseBody` 순서(script.js:1756~1813), `apply` 호출 6곳, `MATCH_KEYS`·`CHOICE_COND_KEYS`, lifeDigest 입력(test_runner.js:1017)
  - `deepestFloor` 가 `RBX_VALUE_FIELDS`(script.js:77)에만 있는 것

## 미실행
- 시험: 모두 미작성·미실행(설계 단계)
- 원작 조사(N3-10): 미요청
