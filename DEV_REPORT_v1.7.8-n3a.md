# 개발 보고서 — F1D4A N3-a: 던전 도달 층 기록 (2026-11-29)

- 근거
  - 사용자 결정(2026-11-29): N3 설계 r2 권장안 9개 채택, N3-a 구현 지시. DECISION_LOG v24 에 기록했다.
  - 설계: `docs/f1d4a/D-N3_DUNGEON_FLOOR_r2.md`
- 상태 표기
  - 작성자 실행이다. ChatGPT 1차 QA 전이다. Codex 는 미요청이다.
  - **결과 불변 변경**이다. 기준선은 갱신하지 않았다.
- 환경: Linux 6.18.44(Ubuntu 24.04.5), Node v22.23.4, Playwright 1.63.0 / Chromium 153.0.8010.12
- 커밋(작업 브랜치 `claude/affectionate-allen-za239g`)

| 커밋 | 내용 |
|---|---|
| 12fb09f | 코드 · 데이터 · n3a_test · 분석 도구 · DECISION_LOG v24 |
| 1c327fa | 분석 결과 |
| 4a8ea7b | 의도적 시험 변경 3건 |
| fc6266e | 로그 |
| (이 보고서) | 보고서 |

## 1. 변경 파일과 diff

- 전체 diff: `logs/v178_n3a/n3a_code_and_test_changes.diff`(기준 5735c14 → HEAD, 게임·시험 파일)

| 파일 | 변경 | SHA-256 |
|---|---|---|
| `script.js` | 추가만 했다(+32, −0).<br>① `startLife`: `S.deepestFloor = 0;` 1줄(1483)<br>② `chooseBody`: 두 사망 판정 뒤 `recordReachFloor(r);` 1줄(1800)<br>③ 파일 끝: `floorDiagLog`(S 밖)·`floorDiag`·`recordReachFloor` 30줄 | 851915ca…4e23 |
| `events.js` | 결과 6개의 `fx` 에 `reachFloor` 키만 추가했다(N3-5 V-가)<br>- dive1[0] 1<br>- guild_advisor[1] ok 13 · fail 13<br>- encounter_goliath[0] ok 18 · fail 17<br>- encounter_goliath[1] 17 | cf554d56…eba |
| `tests/n3a_test.js` | 신규(83 검사) | 5725febf…c5fb |
| `tests/rng_sites_test.js` | **의도적 시험 변경**: 기대 줄 번호 5곳 + 호출 2곳(삽입 2줄로 밀림). 지점 수·분류는 그대로 | 45a9ddd7…46ef |
| `tests/feat_p5_test.js` | **의도적 시험 변경**: FD-6d 는 encounter_goliath[1] 의 `reachFloor` 가 정확히 17 일 때만 그 키를 비교에서 뺀다. 다른 키·값이면 그대로 실패한다 | 3e8f4658…b331 |
| `tests/p1_verify.sh` | `10_n3a_test` 항목을 추가했다(기존 항목 불변) | 2e42b78b…c7d3e |
| `logs/v178_n3a/tools/n3a_analysis.js` | 분석 사본 도구(게임·시험 코드 아님) | 5d06c153…7d3e |
| `docs/f1d4a/DECISION_LOG_v24.md` 외 2 | 결정 기록 | — |

- 바꾸지 않은 것
  - `RBX_VALUE_FIELDS`(이미 `deepestFloor` 가 있다, N3-R)
  - `ROLLBACK_VALUE_FIELDS`, `applyEffects`, `MATCH_KEYS`·`CHOICE_COND_KEYS`
  - 사건 조건, 확률, 난수 지점, 구조 포션, 아이템 규칙
  - UI·연표(N3-8)
  - 기준선

## 2. 기존 실행 경로와 의존성 대조

| 경로 | 전 | 후 |
|---|---|---|
| `chooseBody` | 1~6 판정·apply·tryRescue·die·hp ≤ 0, 7 이주 제안, 8 후속, 9 다음 해 | 6 과 7 사이에 `recordReachFloor(r)` 만 추가. 앞 단계의 순서·입력 불변 |
| `apply`/`applyEffects` | 키별 처리. 모르는 키는 무시 | 같다. `reachFloor` 처리 코드가 없다(R7 이중 방어) |
| `withScope`/`syncAtScopeEnd` | 특정 키만 읽는다 | 같다(`reachFloor` 를 읽지 않음) |
| 후속 선택 롤백 | 스냅숏 1880 → 55 → 183, 복원 1891 → 234, 검증 235 | 같다. `deepestFloor` 는 RBX 에서 값 필드로 저장·복원된다(RF-16a·b 실행 확인) |
| 난수 | 지점 21 · 호출 10 | 같다(줄 번호만 이동, RF-10, rng_sites 139/139, RNG 3환경 대조 일치) |
| lifeDigest 입력 | 11개 항목 | 같다(`deepestFloor` 는 입력이 아님) |

## 3. C1~C8 · S1~S7 대응표

| 계약 | 구현(script.js) | 검증 |
|---|---|---|
| C1 입력은 `r.fx.reachFloor`·`S.deepestFloor` 만 | own 서술자로 두 값만 읽는다 | RF-2·RF-15b(S 차이 = deepestFloor 만) |
| C2 없으면 무동작·진단 0 | 서술자가 없으면 return | RF-2 |
| C3 형식 검사 · fail-closed · 진단 1 | `Number.isSafeInteger(n) && n >= 1`, `d >= 0` | RF-4(값 7종·deepest 4종) |
| C4 `n > d` 일 때만 대입. 그 밖 쓰기·난수·출력 0 | `if (n > d) S.deepestFloor = n` | RF-1·RF-3·RF-10 |
| C5 예외 격리(진단 실패 포함) | 본문 전체 try, catch 안 진단도 try | RF-13a·b, 변이 M2 검출 |
| C6 진행 보장 | 예외가 밖으로 나가지 않는다 | RF-13a(다음 해로)·RF-13c(relocate 후속 표시) |
| C7 원자성 | 대입 한 번 | RF-3 · 변이 M4 검출 |
| C8 접근자 미호출 | 서술자 `'value' in` 검사 | RF-4(getter 호출 0) |
| S1 같은 갈래 die + reachFloor | 정적 검사기 | 변이 2종 검출 |
| S2 갈래 객체의 fx 밖 die | 같음 | 변이 검출 |
| S3 chance 선택지의 상위 fx | 같음 | 변이 검출 |
| S4 다른 갈래 die 는 허용 | 같음 | 허용 확인(위반 0) |
| S5 · S5b 허용 밖 위치·다른 루트(MODS·gachaData·FOLLOWUP_KINDS) | 같음 | 변이 5종 검출 |
| S6 비 dungeon 사건 | 같음 | 변이(free_supporter_route) 검출 |
| S7 소스 문자열·deepestFloor 대입 위치 | 같음 | 변이 2종 검출. 실제 소스 위반 0(RF-12a) |

## 4. RBX 등록과 복원·검증 경로

- 등록: `RBX_VALUE_FIELDS`(script.js:77)에 1회 있고, `ROLLBACK_VALUE_FIELDS` 에는 0회다(RF-16c 실행 확인).
- 저장
  1. `chooseFollowup` 1880 `takeRollbackSnapshot()`
  2. 55 `takeRollbackSnapshotExt()`
  3. 183 `{ has, value }`
- 복원: 1891 `restoreRollbackSnapshotExt` → 234 대입 → 235 검증
- 실행 결과
  - RF-16a: 기록 18 → relocate 처리 예외 → 롤백 뒤 18, 보고 `ok`
  - RF-16b: 처리 중 30 으로 바꾼 뒤 예외 → 18 로 복원, 보고 `ok`

## 5. 시험 결과(전부 실행함)

| 시험 | 구분 | 명령 | 종료 코드 | 결과 |
|---|---|---|---|---|
| n3a_test 전체 | 합성·정적·실제 데이터 | `node tests/n3a_test.js` | 0 | **83/83** |
| RF-14a 생애 간 초기화 | 합성 | 같음 | 0 | 새 생애 0, own 데이터 속성 |
| RF-14b 생애 시작값 | **실제**(분석 사본) | `node logs/v178_n3a/tools/n3a_analysis.js <repo> <work> <seed> 3000` | 0·0 | 시드 20261104 · 777 각각 3,000생애 시작값 전부 0 |
| RF-15a 전이 후 유지(13개 전이 + P4 이주) | 합성 | n3a_test | 0 | 14/14 유지 |
| RF-15b 기록이 다른 상태를 바꾸지 않음 | 합성 | 같음 | 0 | S 차이 = deepestFloor 만 |
| RF-16a·b·c 롤백 | 합성·정적 | 같음 | 0 | 위 §4 |
| RF-17a 조건 불변(G1 605fdf4 대비) | 정적 | 같음 | 0 | 사건 cond · 선택지 cond · EVENT_AREA 동일. `reachFloor` 를 뺀 EVENTS 전체 동일 |
| RF-17b sync_2i §6 보호 집합 | 정적+합성 | p1_verify 10_sync_2i_test | 0 | 기대 노출 0 집합 위반 0 |
| RF-17c 상태 조합 노출 | 합성 | n3a_test | 0 | 7조합 모두 기대대로. D-2 는 서포터 + active + member 일 때만 |
| RF-18a 실행 경로·결과 보존 | **실제**(분석 사본) | 위 도구 | 0·0 | 아래 표 |

RF-18a 실제 수치(시드 2개 × 3,000생애)

| 항목 | 20261104 | 777 |
|---|---|---|
| lifeDigest 분석 사본 / 원본 | 780928835 / 780928835 | 3640313501 / 3640313501 |
| 표준 출력 전체가 원본과 같음 | 예 | 예 |
| 기록 호출 / 실제 증가 | 296 / 274 | 302 / 287 |
| 사건별 기록 호출 | dive1 146 · encounter_goliath 106 · guild_advisor 44 | dive1 141 · encounter_goliath 117 · guild_advisor 44 |
| 기록 시점 job | adventurer 296 | adventurer 302 |
| 기록 시점 팔나 | active 296 | active 302 |
| 비모험자 · 팔나 미보유 기록 | 0 · 0 | 0 · 0 |
| 생애 끝 deepestFloor | 0:2795 · 1:80 · 13:19 · 17:50 · 18:56 | 0:2782 · 1:82 · 13:19 · 17:73 · 18:44 |

- 기록이 있는 생애의 끝 직업
  - 시드 20261104: retired 135 · adventurer 61 · merchant 9
  - 시드 777: retired 143 · adventurer 67 · merchant 8
- 해석: 모험자로 기록한 뒤 전직한 경우다. 상태 독립성대로 기록이 유지된 것이다.

그 밖의 회귀(최종 상태 4a8ea7b)

| 시험 | 결과 |
|---|---|
| p1_verify 2회차(`logs/v178_n3a/p1_verify_r2/`) | **(r1 정정, 1차 QA 2026-11-29)** 기준은 `status/`·`logs/99_done.log` 다.<br>- 등록 항목 37개, 기록 실패 0건<br>- exit 0: 31개, exit 1: 6개<br>- 실패는 역사적 비교 6항목뿐이다: `05_f1_byte_compare`, `05m_main_byte_compare`, `05p_p5_byte_compare`, `06_digest10_strict`, `06m_digest10_strict_main`, `06p_digest10_strict_p5`(VERIFY_BASELINE_POLICY 계약대로)<br>- G1 비교 05g·06g 는 통과<br>~~39항목 중 33 exit 0~~ (원래 문장. `logs/` 의 파일 수(`04_digest10.json`·`99_done.log` 포함)를 항목 수로 잘못 셌다) |
| p1_verify 포함 항목 | 단위 시험 13종, 변이 시험 4종(11~14), Chromium file:// · inline, rng_sites 139/139, rng_timer, RNG 3환경 대조 40~42(physical·off·cal_newborn, node = file = inline, UNKNOWN 0) |
| p1_verify 밖 단위 시험 | engine_p2 639/639 · region_p3 167/167 · eventcond 56/56 · devabil 133/133 · n2_rollback 191/191 |
| 측정 사본 | ⑫ fails 0 · ⑫-neg 57/57 · 고장 주입 51/51 |
| N3-a 변이 5종 | 전부 검출(M1 기록을 사망 판정 앞으로 → RF-5·6·6b 실패 / M2 예외 격리 제거 / M3 초기화 제거 / M4 max 제거 / M5 데이터 값 변경) |

## 6. 05g · 06g 바이트 비교

| 항목 | 결과 |
|---|---|
| 05g 시드 20261104 · 777 출력 vs `logs/baseline_main_605fdf4` | **바이트 단위 동일**(1회차 · 2회차) |
| 06g 10구성 digest 엄격 대조 | **동일 10/10, 문제 0건**(1회차 · 2회차) |

## 7. 실행 로그

| 항목 | 위치 |
|---|---|
| p1_verify 1회차 핵심 로그(시험 갱신 전, 의도적 시험 변경 2건 실패 기록 포함) | `logs/v178_n3a/p1_verify_r1/` |
| p1_verify 2회차 전체(logs·status·stdout) | `logs/v178_n3a/p1_verify_r2/` |
| n3a_test | `logs/v178_n3a/unit/` |
| 분석 사본 | `logs/v178_n3a/analysis/`(JSON, 종료 코드) |
| 변이 | `logs/v178_n3a/mutation/` |
| p1_verify 밖 단위 시험 | `logs/v178_n3a/extra_unit/` |
| 측정 사본 | `logs/v178_n3a/measure/` |

## 8. 미실행과 사유

| 항목 | 사유 |
|---|---|
| RF-18b · 48k 전후 비교 | N3-b 범위(지시상 제외) |
| N3-b(`floorReach`) | 지시상 제외 |
| 측정 사본 비간섭 3000 × 2 | 측정 사본은 고정 사본(f639c05)이라 N3-a 가 바꾸지 않는다. ⑫·고장 주입은 실행했다 |
| Windows Actions 재실행 | 이번 지시 범위 밖. 필요하면 트리거로 실행 가능 |
| 다른 Node 판 | 범위 밖 |
| 실제 브라우저 수동 플레이 | 미실행. Chromium 자동 시험(file:// · inline)으로 대신했다 |

## 9. 의도적 변경과 비의도적 변경

| 구분 | 내용 |
|---|---|
| 의도적 게임 변경 | 새 상태 `S.deepestFloor` 와 6개 결과의 층 기록. 게임 결과·화면에는 영향 0(05g · 06g · RF-18a) |
| 의도적 시험 변경 | rng_sites 줄 번호, feat_p5 FD-6d 의 승인 키 제외, p1_verify 항목 추가 |
| 비의도적 변경 | **0건.** 확인 근거: 05g 바이트 동일, 06g 10/10, RF-17a(reachFloor 를 뺀 EVENTS 전체 동일), 분석 사본 표준 출력 전체 동일, RNG 3환경 일치 |
| 편집 중 발견·정정 | 편집 도구가 기존 두 줄의 끝 공백을 지웠다. 원래대로 되돌렸다. 최종 diff 는 script.js 추가만(+32 −0) |

## 10. 설계 r2 대비 발견 사항

- 구조 포션은 `hp = max(hp, 0) + 회복량` 으로 회복한다(script.js `tryRescue`). 포션이 한 번이라도 쓰이면 반드시 hp > 0 이다.
- 그래서 설계 r2 §3.3 B6 의 "구조 포션이 발동했는데도 사망" 경우는 **현행 코드에서 일어나지 않는다.** B6 는 쓸 수 있는 소모품이 없을 때만 생긴다.
- RF-6b 는 이 경우(사용 횟수 소진)로 시험했다.
- (r1 추가) 설계 정정은 `docs/f1d4a/D-N3_DUNGEON_FLOOR_r3.md` §3.3 B6 에 반영했다(1차 QA 2026-11-29 요청). 시험 코드는 바꾸지 않았다.
