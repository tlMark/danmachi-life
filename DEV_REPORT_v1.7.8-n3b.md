# 개발 보고서 — F1D4A N3-b: 던전 층 자격 조건 floorReach (2026-11-29)

- 근거
  - 사용자 결정(2026-11-29): N3-b 권장안 채택(N3-6 · N3-T2 · N3-12 · N3-13 · N3-11, DECISION_LOG v25)
  - 착수 승인: 질의 응답 "구현 + 48k 비교"
  - 설계: `docs/f1d4a/D-N3B_FLOOR_GATE_r3.md`(ChatGPT 1차 QA 통과)
- 상태 표기
  - 작성자 실행이다. ChatGPT 1차 QA 전이다. Codex 는 미요청이다.
  - **결과가 바뀌는 의도적 변경**이다. 기준선은 만들지도 갱신하지도 않았다(사용자 승인 대기).
- 환경: Linux 6.18.44(Ubuntu 24.04.5), Node v22.23.4, Playwright 1.63.0 / Chromium 153.0.8010.12
- 커밋(작업 브랜치 `claude/affectionate-allen-za239g`)

| 커밋 | 내용 |
|---|---|
| 1ccb573 | DECISION_LOG v25 |
| 2a11d7f | 코드 · 데이터 · 시험 |
| 3f6e367 | 48k 도구 |
| (이 보고서) | 로그 |

## 1. 변경 파일

- 전체 diff: `logs/v178_n3b/n3b_code_and_test_changes.diff`(1ccb573 → 2a11d7f)

| 파일 | 변경 | SHA-256 |
|---|---|---|
| `script.js` | +33 −1. 줄 단위로는 다음과 같다.<br>① `match()` 에 floorReach 분기 1줄(J1)<br>② `MATCH_KEYS.push('floorReach')` · `CHOICE_COND_KEYS.push('floorReach')`(J2)<br>③ `choiceCondNormalize` 에 스냅숏 1줄(J3)<br>④ `startLife` 의 기존 줄 `eventCondMalformedSeen.clear();` 뒤에 `floorCondDiagSeen.clear();` 를 덧붙임(J5, 줄 수 불변 — 이것이 −1 · +1)<br>⑤ 파일 끝에 `floorCondDiagSeen` · `floorCondDiag` · `floorReachOk`(F1a~F1f · F2 · F2a · F2b) | 56ce6e8d…a1 |
| `events.js` | mid_floor_expedition · deep_floor_survey 의 사건 cond 에 `floorReach: { min: 13 }`(N3-T2 T-1) | f0d3ba2c…68e |
| `tests/n3b_test.js` | 신규(83 검사) | e8254c85…93c6 |
| `tests/n3a_test.js` | **의도적 시험 변경**: RF-17a 는 대상 2건의 `floorReach {min:13}` 만, 그 값일 때만 제외하고 비교한다. 위치·값 확인 검사 1개 추가 | aa413759…9eb9d |
| `tests/engine_p2_test.js` | **의도적 시험 변경**: E1-3 허용 키 목록 끝에 floorReach, EN-12 형식 표에 `{ min: 안전한 정수 ≥ 1 }` | 1cc8da56…6646 |
| `tests/rng_sites_test.js` | **의도적 시험 변경**: 줄 번호 6곳 + 호출 5곳(삽입으로 밀림, 지점 수·분류 불변) | df4cf6b2…130d12 |
| `tests/p1_verify.sh` | `10_n3b_test` 항목 추가 | 54cfef56…dc322 |
| `logs/v178_n3b/tools/n3b_copy.js` · `n3b_compare48k.js` | 48k 분석 사본·비교 도구(게임·시험 코드 아님) | c37ec829…f7 · 2f5e2937…a0a |

- 바꾸지 않은 것
  - 기록 데이터 6개(N3-5)
  - `recordReachFloor`
  - dive1(N3-11)
  - 그 밖 사건 조건·확률·효과·문구, UI·연표, 기준선 폴더

## 2. 판정 경로 대응(설계 §2a)

| 경로 | 흐름 | 확인 |
|---|---|---|
| 사건 | `nextYear` 후보 필터 → `eventCondSnapshot`(null 프로토타입 스냅숏) → `match` → floorReach 분기 → `floorReachOk` | RF-9 · RF-9m(P0 · P2 · P3) |
| 선택지 | `choiceMatch` · `choiceVerdict` → `choiceCondNormalize`(두 목록 입장 + floorReach 스냅숏) → `match` → `floorReachOk` | RF-9 · RF-9m(P1 · P2 · P3) |

## 3. 시험 결과(전부 실행함)

| 시험 | 구분 | 결과 |
|---|---|---|
| n3b_test 전체(`node tests/n3b_test.js`) | 합성 · 정적 · 변이 | **83/83**, exit 0 |
| RF-9 두 경로 × deepestFloor 0·12·13·14·18 | 합성 | 사건 · choiceMatch · choiceVerdict 가 모두 같다 |
| RF-9b 데이터 차이(e6f8a51 대비) | 정적 | 달라진 사건 = 대상 2건, 차이 = floorReach 뿐, EVENT_AREA 동일 |
| RF-9c 비정상·특수 객체 16종 | 합성 | QA 최소 시험 5종 포함<br>- 직접·사건·선택지 모두 거짓, 예외 0, getter 호출 0, S 쓰기 0<br>- null 프로토타입: 직접 참, 사건 경로 원본은 LUCK-20 으로 거부, 선택지 경로 참 |
| RF-9d F2a · F2b | 합성 | 비대상 사건 판정 시 deepestFloor 읽기 0 · 진단 0<br>진단은 (종류, 사건) 생애당 1회, 새 생애에서 초기화 |
| RF-9m0~6 경로별 계측 | 변이 · 계측 | 아래 표 |
| RF-9m-NI 계측 래퍼 비간섭(QA 참고 사항) | 합성 | - 판정 결과가 같다(조건 5 × 상태 4 × 두 경로)<br>- 같은 시드로 nextYear 5회 진행한 뒤 S 전체와 난수 호출 수가 같다<br>- 반환 객체 형태가 같다 |
| RF-19 선언 데이터 스키마 | 정적 | 실제 위반 0, 변이 11종 모두 검출 |
| RF-20 AND 독립 | 합성 | 대상 2건이 d0 에서 거짓, d13 에서 참<br>직업 · 팔나 none · sealed · 위치 · 레벨 중 하나라도 어긋나면 d13 이어도 거짓 |
| RF-21 C1~C8 × d0 · d13 | 합성 | D-2 는 C4 에서만 열린다. d13 으로 늘어난 노출은 C8 의 대상 2건뿐이다 |
| RF-22 판정 전용 | 합성 | S 차이 0 · 난수 0 · 화면 변경 0 |

RF-9m 결과(설계 §6a)

| 변이 | 깨진 계약 | 판정 결과 | 계측 분류 |
|---|---|---|---|
| m0 원본 | — | d12 두 경로 거짓, d13 두 경로 참, J4 거짓 | 위반 0 |
| m1 선택지 키 미등록 | J2 | d13 사건 참 · 선택지 거짓(갈림) | 정규화 거부만 |
| m2 스냅숏 생성 누락 | J3 생성 | 원본과 같음 | R1(선택지)만 |
| m3 전달 누락 | J3 전달 · J1 | 원본과 같음 | R2(선택지)만 |
| m4 match 분기 누락 | J1 | d12 에서도 두 경로 참 | P3 없음(두 경로) |
| m5 형식 검사 생략 | J4 | 경로 계측 위반 0 | 비정상 원본 직접 입력이 참, getter 호출 1 |
| m6 사건 경로 스냅숏 우회 | 사건 경로 형식 경계 · J1 | 원본과 같음 | R2(사건)만 |

- 작성 중 고친 **시험 쪽 결함** 1건
  - 처음 실행에서 m0 의 사건 경로에 R3 위반이 잘못 나왔다.
  - 원인: P3 래퍼가 실제 대상 사건 2건의 `floorReachOk` 호출까지 기록했다.
  - 수정: P3 도 합성 사건 `__n3b`(사건 경로)와 선택지 경로 호출만 기록하게 했다. 게임 코드는 바꾸지 않았다.

회귀

| 항목 | 결과 |
|---|---|
| p1_verify(`logs/v178_n3b/p1_verify/`, status·99_done 기준) | 등록 38 · 기록 실패 0 · exit 0 30 · exit 1 8 |
| 실패 8 | 역사적 6(05 · 05m · 05p · 06 · 06m · 06p) + **05g · 06g(의도적 결과 변경)** |
| 05g | 두 시드 출력이 G1 기준선과 다름(의도) |
| 06g | 10구성 모두 다름. 10구성 모두 exit 0 · completed 3000 · 불변식 true · 예외 0 |
| p1_verify 그 밖 | 단위 14종(n3a 84/84 · n3b 83/83 포함) · 변이 4종 · Chromium file:// · inline · rng_sites 139/139 · rng_timer · RNG 3환경 대조 40~42(node = file = inline, UNKNOWN 0) 모두 exit 0 |
| p1_verify 밖 단위 | engine_p2 639/639 · region_p3 167/167 · eventcond 56/56 · devabil 133/133 · n2_rollback 191/191 |

새 lifeDigest(B, 의도적 변경)

| 구성 | 값 |
|---|---|
| physical/20261104 | 2850711203 |
| physical/777 | 844253991 |
| physical/314159 | 3639171404 |
| physical/8675309 | 3554300962 |
| off/20261104 | 833960956 |
| off/777 | 4146332929 |
| off/314159 | 1912430303 |
| off/8675309 | 4268006019 |
| calendar/20261104 | 4146010485 |
| newborn_parent_familia/20261104 | 1819238816 |

## 4. 48,000생애 전후 비교(RF-18b)

- 전체 표: `logs/v178_n3b/48k/cmp48k_n3b.md`
- 조건
  - A = e6f8a51(N3-a), B = 2a11d7f(N3-b)
  - 16구성 × 3,000
  - 관측 push 만 넣은 분석 사본
- 분석 사본 비간섭
  - A 사본 lifeDigest 가 원본(G1 48k 출력)과 **16/16 같다**
  - B 사본이 원본(N3-b p1_verify digest10)과 **10/10 같다**
  - 나머지 B 6구성은 원본 대조값이 없다(digest10 밖)

| 지표 | A | B | B−A |
|---|---|---|---|
| 구성 exit 0 · 불변식 통과 · 완료 · 예외 | 16 · 16 · 48000 · 0 | 16 · 16 · 48000 · 0 | — |
| **일반 16건 노출 위반**(처리 시점 모험자 · 팔나 active/unbound 아님) | 0 | **0** | 0 |
| **supporter_route 노출 위반**(서포터 · active · member 아님) | 0 | **0** | 0 |
| 던전 사건 총 발생 | 41,197 | 39,609 | −1,588(−3.9%) |
| 던전 사건 1건 이상 생애 | 6,856 | 6,884 | +28 |
| 팔나 이력 생애 | 24,145 | 24,210 | +65 |

대상 사건(발생 수 · 발생 생애 수 · 생애당)

| 사건 | A | B | 발생 B/A | 사전 추정(§1 설계) |
|---|---|---|---|---|
| mid_floor_expedition | 3,303 · 2,208 · 1.496 | 1,857 · 1,318 · 1.409 | **56.2%** | 약 50% |
| deep_floor_survey | 1,572 · 1,215 · 1.294 | 1,137 · 868 · 1.310 | **72.3%** | 약 67~72% |

그 밖 던전 사건 15건
- 발생 B/A 는 87.1%(daedalus_orb) ~ 106.0%(encounter_goliath) 사이다.
- 표 3 에 15건 전부를 발생 수 · 생애 수 · 생애당으로 실었다.
- Lv 3~5 이상 사건(find_grimoire 94.1%, daedalus_orb 87.1%, floor_lord_hunt 90.6%, legend_clash 89.2%)이 함께 줄었다.
  - 해석(**추론**): 중층 탐사의 power · feat 보상이 줄어 고레벨 도달이 줄었기 때문으로 보인다. 아래 레벨 분포와 방향이 같다.

| 지표 | A | B |
|---|---|---|
| 사망 원인 event · hp · natural | 1,033 · 3,337 · 43,630 | 1,079 · 3,300 · 43,621 |
| 생애 최대 레벨 4 이상 | 1,145 | 1,029(−10.1%) |
| 생애 끝 위업 합계 · 위업 > 0 생애 | 6,556 · 3,114 | 6,282 · 3,076 |
| 생애 끝 deepestFloor ≥ 13 | 2,005 | 2,101 |
| hero_sacrifice · retire | 269 · 44,633 | 239 · 44,604 |

- 사망 원인 event +46
  - N3-b 는 사망 데이터(`die`)를 바꾸지 않았다. 바꾼 것은 사건 조건 2건뿐이다. 그래서 새 사망 경로는 없다(RF-9b · RF-17a 정적 확인).
  - 증가의 출처 사건은 생애 기록에 사인 사건 id 가 없어 **분해하지 않았다(미확인)**.
  - 추정 근거: 사망(`die`)이 있는 사건은 expedition fail · ritual · hero_sacrifice 4갈래다. expedition 발생이 +40(101.8%), hero_sacrifice 가 −30 이다. 그래서 난수 흐름 변화에 따른 발생 분포 차이로 **추정**한다.
- 비사망 종료: retire 사건 44,633 → 44,604, 생애 끝 retired 43,805 → 43,788. 은퇴 · 도피 등은 사망 원인에 들어가지 않는다(deathCauses 3종만, 기존 불변식 통과).

## 5. 불변식

| 불변식 | 확인 |
|---|---|
| 비모험자 · 팔나 미보유자 던전 노출 금지, D-2 예외 | 48k 실제 노출 위반 0(일반 · supporter_route) · RF-21 · sync_2i §6 · RF-20 |
| 새 사망 경로 0 · 사망 판정 순서 불변 | 사망 데이터 · chooseBody 변경 0. 16구성 불변식 통과 |
| 판정 전용(S 쓰기 · 난수 0) | RF-22 · RF-9m-NI. RNG 지점 표 불변(줄만 이동) |
| 상태 독립 · 나이 · 팔나 공식 | 변경 없음 |

## 6. 의도적 변경과 비의도적 변경

| 구분 | 내용 |
|---|---|
| 의도적 게임 변경 | 대상 2건에 floorReach 조건을 붙였다 → 사건 후보 감소 → 이후 난수 흐름과 결과 전체가 바뀐다(05g · 06g · 48k) |
| 의도적 시험 변경 | n3a RF-17a · engine_p2 E1-3/EN-12 · rng_sites 줄 번호 · p1_verify 항목 |
| 비의도적 변경 | 발견 0. 근거: RF-9b(데이터 차이가 대상 2건의 키뿐) · 노출 위반 0 · 불변식 통과 · 분석 사본 비간섭 |

## 7. 미실행 · 승인 대기

| 항목 | 상태 |
|---|---|
| **새 기준선 폴더 생성**(B 를 기준선으로 인정) | 사용자 승인 대기. 기존 `logs/baseline_main_605fdf4` 는 보존한다 |
| main 병합 · PR · Codex | 미실행(승인 대상) |
| 사망 원인 event 증가의 사건별 분해 | 미실행(생애 기록에 사인 사건 id 없음). 필요하면 분석 사본에 필드를 추가해 측정 |
| Windows Actions 재실행 · 다른 Node 판 | 미실행 |
| 실제 브라우저 수동 플레이 | 미실행(Chromium 자동 시험으로 대신함) |

---

## 8. 추가(검수 후속, 2026-11-29)

기존 §1~§7 은 수정하지 않았다. 아래는 1차 통과 검수 요청과 사용자 승인에 따른 후속 기록이다.

### 8.1 event 사망 +46 원인 분해(검수 요청 1)
- 방법: 관측 전용 사망 분석 사본 A(e6f8a51)·B(2a11d7f), 48k 동일 조건. 사본 비간섭 lifeDigest A 16/16 · B 16/16 동일.
- 결과: +46 = ritual +43(721→764) · expedition +27(215→242) · hero_sacrifice −24(97→73). die 분기 외 event 사망은 A·B 모두 0.
- N3-b 대상 두 사건(mid_floor_expedition·deep_floor_survey)에는 die 가 없어 새 사망 경로 0.
- 근사 z 는 모두 |z|<2. 우연 변동과 구분되지 않는다(추론). expedition 의 힘 보상 감소 기제는 추론이며 미검증.
- 상세: `logs/v178_n3b/death/death_cause_breakdown.md`

### 8.2 B 비교 범위(검수 요청 2)
- 기존 48k(§4) 는 변경하지 않았다. 당시 기록: A 16/16, B 10/16.
- 기준선 생성 때 얻은 원본 2a11d7f 48k 16개 원자료로 B 분석 사본 나머지 6개를 대조했다. 결과는 lifeDigest 16/16, 바이트 16/16 동일.
- 그래서 B 도 이제 16/16 이다. 이는 별도 대조 결과로 기록하며, §4 의 수치는 그대로 둔다.

### 8.3 새 기준선(사용자 승인)
- `logs/baseline_main_2a11d7f/`: 깨끗한 git archive 사본으로 tr 2시드, digest10, 48k SHA 를 생성했다.
- 재현 확인 결과:
  - tr 은 p1_verify 출력과 바이트가 같다.
  - digest10 은 10/10 같다.
  - 48k 는 16/16 같다.
- 생성 후 p1_verify 를 전체 실행했다(`verify_after_creation/`).
  - 등록 40, 기록 실패 0.
  - 05n_n3b_byte_compare 0, 06n_digest10_strict_n3b 0, 10_n3b_test 0.
  - 실패는 8건이다. 이전 기준선과 비교하는 05·05m·05p·06·06m·06p 6건은 기존부터 있던 실패이고, 05g·06g 2건은 N3-b 의 의도적 결과 변경 때문이다. 모두 예상된 실패이다.
- 이전 기준선은 모두 그대로 보존했다.

### 8.4 main 병합(사용자 승인)
- 2a11d7f 이후 게임 파일 변경은 0이다. 이후 추가된 것은 기록, 시험, 도구뿐이다.
- origin/main 이 HEAD 의 조상임을 확인했고, fast-forward 로 병합했다.

### 8.5 여전히 미실행
- PR, Codex(요청 없음).
- Windows 재실행, 다른 Node 버전, 수동 플레이.
- dive1 보정(N3-11), expedition 힘 기제 검증.
