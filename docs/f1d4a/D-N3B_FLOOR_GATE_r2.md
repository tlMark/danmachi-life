# D-N3B 던전 층 자격 조건 설계 r2 (2026-11-29, 설계 문서 전용)

- r2 변경(ChatGPT 1차 QA "N3-b 설계 r1 — 수정 후 재검수"). r1 은 `D-N3B_FLOOR_GATE_r1.md` 로 보존한다.
  - B-1(차단): §2a 를 새로 넣었다.
    - 사건·선택지 조건 판정 경로를 현행 코드와 대조했다
    - 공통 판정 함수 `match()` 와 경로별 입장·값 형태의 차이를 적었다
    - 두 경로 공통의 구현 계약 J1~J6
    - §4 구현 범위를 정정했다
  - M-1: §2 F1 을 구체 정의 F1a~F1g 로 바꿨다. 특수 객체(Proxy 등)는 정적 검사와 런타임의 책임을 나눴다. 최소 시험은 RF-9c 다.
  - M-2: §2 F2 진단 범위를 한정했다(`floorReach` 가 없으면 상태를 읽지도 진단하지도 않음). 진단 방식을 다시 검토해 N3-13 권장을 (나)로 바꿨다.
  - M-3: §3a 조건 의미를 새로 넣었다. `min: 13` = "13층 이상 도달 기록 보유"이고, 하층 도달 기록이 아니다.
  - M-4: §6 RF-21 상태 조합 표를 넣었다.
  - 48k 보고 지표: 발생 수·발생 생애 수·생애당 발생 횟수(§5)
  - 그 밖은 r1 과 같다.

- 근거: 사용자 지시 "N3-b 설계를 진행해주세요"(2026-11-29)
- 선행
  - N3-a 구현(main e6f8a51, 1차 QA 통과)
  - 설계 `D-N3_DUNGEON_FLOOR_r3.md` §2·§10
  - DECISION_LOG v24(N3-4 (가) 단계 분리, N3-6 은 N3-b 설계 때 결정)
- 상태
  - 설계 문서뿐이다. 구현·시험 코드·기준선 변경은 0 이다.
  - 모든 결정 항목은 미결정이다.
- **N3-b 는 결과가 바뀌는 의도적 변경이다.** 그래서 다음 순서를 거친다.
  1. 구현 승인
  2. 48k 전후 비교(RF-18b)
  3. 사용자 승인
  4. 새 기준선 폴더 생성
- 근거 등급: 원작 확정 / 추론 / 미확인 / 게임 고유 규칙. 이 문서에 원작 확정 항목은 없다.

---

## 0. 요약

| 항목 | 설계(권장, 미결정) |
|---|---|
| 조건 키 | `cond.floorReach: { min: n }`. 판정은 `S.deepestFloor >= n`(FR-가). 판정 전용이다: S 쓰기 0, 난수 0, 비정상이면 거짓 |
| 등록 | `MATCH_KEYS`·`CHOICE_COND_KEYS` 양쪽. 판정은 공통 판정 함수 `match()` 안의 한 분기다(§2a). 선택지 경로는 `choiceCondNormalize` 에서 값도 스냅숏한다. N3-b 데이터는 **사건 조건에만** 쓴다 |
| 대상 사건(권장 T-1) | `mid_floor_expedition`(중층 탐사대)·`deep_floor_survey`(하층 조사)에 `floorReach: { min: 13 }` |
| 기록 데이터 | 바꾸지 않는다(N3-5 V-가 6개 유지) |
| 예상 영향(1차 추정) | - 중층 탐사 발생 약 50% 유지<br>- 하층 조사 발생 약 67~72% 유지<br>- 던전 사건 총수 약 5% 감소<br>- 실제 값은 48k 로 확인한다(§5) |
| 불변식 | 노출은 줄기만 한다(AND 추가). 새 사망 경로 0, 비모험자 노출 불변, D-2 불변, 상태 독립 유지 |

---

## 1. 현행 사실(관측, 조건 적용 없음)

- 도구: `logs/v178_n3b_design/tools/n3b_presurvey.js`(분석 사본에 관측 push 만 추가)
- 실행: 시드 20261104·777 × 3,000생애
- 유효성: 사본과 원본의 lifeDigest(780928835 · 3640313501)와 표준 출력 전체가 같다
- 표의 값: 사건을 처리하는 순간의 `deepestFloor` 분포. 각 칸은 "발생 수 중 deepestFloor ≥ N 인 수"다
- 결과: `logs/v178_n3b_design/presurvey/`

| 사건 | 지문 층 | 20261104 발생 · ≥13 · ≥18 | 777 발생 · ≥13 · ≥18 | ≥13 비율(두 시드) |
|---|---|---|---|---|
| mid_floor_expedition | 중층 | 204 · 101 · 42 | 235 · 119 · 37 | 49.5% · 50.6% |
| deep_floor_survey | 하층 | 90 · 60 · 37 | 111 · 80 · 27 | 66.7% · 72.1% |
| expedition | 심층 | 140 · 49 · 20 | 161 · 55 · 16 | 35.0% · 34.2% |
| encounter_goliath | 17계층 | 110 · 27 · 0 | 123 · 26 · 0 | 24.5% · 21.1% |
| floor_boss_upper | 상층 | 397 · 102 · 35 | 413 · 132 · 34 | — |
| dive1 | "처음으로 상층" | 277 · **30** · 2 | 278 · **26** · 0 | — |
| supporter_route | 없음 | 199 · 0 · 0 | 230 · 0 · 0 | — |

- 생애 끝 기록 분포(N3-a RF-18a): `deepestFloor ≥ 13` 인 생애는 3,000 중 125(20261104), 136(777)이다.
- 이 값은 **조건 없는 현행 흐름의 관측**이다. 조건을 넣으면 사건이 빠지면서 이후 성장·나이·사건 흐름이 바뀐다. 그래서 위 비율은 1차 추정치이며 48k 결과를 대신하지 않는다.

발견(§7 N3-11 로 분리)
- dive1("처음으로 던전 상층에 내려갔다")이 이미 13층 기록이 있는 생애에서 26~30회 일어난다.
- 원인: guild_advisor [1](중층 직행, 14~20세)이 dive1 보다 먼저 일어날 수 있다.
- 기존 사건 순서의 서사 불일치이며, N3 이 만든 문제가 아니다. 관측으로 드러났다.

---

## 2. N3-6 판정 규칙

| 안 | 스키마 | 판정 | 평가 |
|---|---|---|---|
| **FR-가 권장** | `floorReach: { min: n }`, n 은 1 이상의 안전한 정수 | `deepestFloor >= n` | 값이 데이터에 그대로 보인다. 암묵 계산이 없다 |
| FR-나 | `floorReach: n` | `deepestFloor >= n − 1`("한 단계 앞까지") | "한 단계"의 뜻이 층 단위인지 구간 단위인지 모호하다. 데이터 값과 실제 요구 층이 달라 읽기 어렵다 |
| FR-다 | `floorReach: { min?, max? }` | min 이상 · max 이하 | max 는 N3-11(dive1 순서) 같은 "아직 못 가 본 사람" 조건에 쓸 수 있다. N3-b 대상에는 필요 없다 |

판정 계약(FR-가 기준, r2 구체화)

함수 `floorReachOk(v)`(판정 전용)의 계약. `match()` 의 `floorReach` 분기에서만 부른다(§2a J1).

| # | 계약 |
|---|---|
| F1a 객체 | `v` 는 `choiceIsPlainObj(v)` 가 참인 값이다. 즉 프로토타입이 null 이거나, 어느 realm 의 기본 `Object.prototype` 이다. 배열·함수·클래스 인스턴스·사용자 프로토타입이면 거짓 |
| F1b 자체 키 | `Object.getOwnPropertySymbols(v).length === 0` 이고 `Object.getOwnPropertyNames(v)` 가 정확히 `['min']` 이다. 비열거 자체 키가 하나라도 더 있으면 이름 목록이 2개라서 거짓 |
| F1c 상속 | 상속된 `min` 은 인정하지 않는다. 자체 키가 아니므로 F1b 에서 거짓 |
| F1d 서술자 | `Object.getOwnPropertyDescriptor(v, 'min')` 이 열거 가능한 **데이터** 속성(`'value' in d`)이어야 한다. 접근자면 거짓이고 **getter 를 호출하지 않는다** |
| F1e 값 | `Number.isSafeInteger(d.value) && d.value >= 1` |
| F1f 예외 | 위 검사 중 예외(서술자 조회·프로토타입 조회 trap 등)가 나면 거짓. 예외를 밖으로 던지지 않는다 |
| F1g 특수 객체 책임 분리 | **정적 검사(RF-19)**: EVENTS 의 `floorReach` 는 리터럴 일반 객체 `{ min: 정수 }` 뿐이어야 한다. 데이터 단계에서 Proxy·접근자·추가 키를 막는다.<br>**런타임(F1a~F1f)**: 우회 데이터가 들어와도 fail-closed 로 거짓 처리하고 예외를 전파하지 않는다.<br>**한계**: 투명 Proxy(trap 이 정상 값을 돌려줌)는 일반 객체와 구별하지 못한다. 기존 choiceInspect ⑤ 와 같은 한계이며, 정적 검사가 책임진다 |
| F2 상태 | `floorReach` 분기에 들어온 경우에만 `S.deepestFloor` 를 읽는다. own 데이터 속성이고 `Number.isSafeInteger && >= 0` 이 아니면 거짓 |
| F2a 범위 한정 | `floorReach` 키가 없는 조건(현재 사건 대부분)에서는 `deepestFloor` 를 **읽지도, 검사하지도, 진단하지도 않는다** |
| F2b 진단(N3-13) | 형식 오류(F1 실패)와 상태 오류(F2 실패)는 S 밖 `floorDiagLog`(N3-a 의 층 전용 진단)에 남긴다. 중복은 생애당 (종류, 사건 id) 1회로 막는다. 이 중복 방지 집합은 `startLife` 에서 비우며 S 밖에 있다. 상세는 §2a J5 |
| F3 | S 쓰기 0, 난수 0, 화면·연표 0 |
| F4 | 두 경로(사건·선택지)가 같은 `match()` 분기와 같은 `floorReachOk` 를 쓴다(§2a) |
| F5 | F1d 와 같다(getter 미호출) |
| F6 | 다른 조건 키와 AND 다. `dungeonReach`·`canEnterDungeon`·`job`·`flags`·`min.level` 을 대신하지 않는다 |

## 2a. 사건·선택지 조건 판정 경로(B-1, 현행 코드 대조: main e6f8a51)

| 단계 | 사건 조건(후보 필터·표시 전 재검사) | 선택지 조건(표시·직접 호출) |
|---|---|---|
| 진입 | `nextYear` 후보 필터(script.js:1662~1672)·재검사(1678) | `choiceMatch`(599) · `choiceVerdict`/`choiceInspect`(611~) ← `visibleChoices`·`chooseBody` |
| 형식 검사 | `eventCondSnapshot`(1622): cond 는 같은 realm 리터럴 객체, 자체 키는 열거 가능한 데이터 속성.<br>중첩 객체는 `ecSnapObject`(1614)로 **null 프로토타입 스냅숏**을 만든다(값은 원시값만, 접근자·Symbol·비열거 거부).<br>실패하면 `noteEventCondMalformed`(1636)로 진단하고 사건을 제외한다 | `choiceCondNormalize`(584): cond 자체는 `choiceSnapshot`.<br>**키는 `CHOICE_COND_KEYS` 와 `MATCH_KEYS` 양쪽에 있어야** 한다(587).<br>`min`·`max` 만 다시 스냅숏하고, **그 밖 중첩 값은 원본 참조 그대로** 넘긴다 |
| 키 목록 소비 | `MATCH_KEYS` 를 **쓰지 않는다**(모르는 키는 `match` 가 무시) | `CHOICE_COND_KEYS`·`MATCH_KEYS` 로 입장 판정. 목록 밖 키면 숨김 |
| 판정 | `match(cs.snap, e)` (1672·1678) | `match(n, e)` (600·625) |
| 예외 | `eventCondSnapshot` 의 catch → 형식 위반 | `choiceMatch` 의 catch → 거짓. `choiceInspect` → cond_malformed |

- 결론: **공통 판정 함수는 `match()` 하나다.** `floorReach` 분기를 `match()` 에 넣으면 두 경로가 같은 판정을 쓴다.
- 단 두 경로에는 두 가지 차이가 있다. 키 등록만으로는 같은 판정이 보장되지 않는다.
  - ① 입장: 선택지 경로는 두 목록 모두에 있어야 하고, 사건 경로는 목록과 무관하다.
  - ② 값 형태: 사건 경로는 null 프로토타입 스냅숏이고, 선택지 경로는 원본 객체다.

구현 계약(두 경로 공통)

| # | 계약 |
|---|---|
| J1 | `match()` 에 `if (Object.prototype.hasOwnProperty.call(c, 'floorReach')) { if (!floorReachOk(c.floorReach, event)) return false; }` 분기 **하나**를 둔다. 키 존재로 검사한다(값의 참·거짓 아님, P3 DI-4 와 같은 방식) |
| J2 | `MATCH_KEYS.push('floorReach')`(EN-12·sync_2i §8 대조와 선택지 입장용). `CHOICE_COND_KEYS.push('floorReach')`(선택지 입장용, N3-12 (가)) |
| J3 | `choiceCondNormalize` 에서 `floorReach` 가 있으면 `choiceSnapshot(n.floorReach)` 로 스냅숏해 바꾼다. null 이면 형식 오류로 숨긴다. 그러면 두 경로 모두 `match()` 에 **원본이 아닌 스냅숏**을 넘긴다(min·max 와 같은 처리) |
| J4 | `floorReachOk` 는 스냅숏이든 원본이든 같은 F1a~F1f 를 다시 검사한다(이중 방어). 사건 경로의 null 프로토타입 스냅숏은 F1a 를 통과한다 |
| J5 | 진단은 `floorReachOk` 안에서 `floorDiag` 로 남기고, 생애당 (종류, 사건 id) 1회만 남긴다.<br>- 종류: `floor_reach_cond_malformed`(F1 실패), `deepest_floor_invalid_at_cond`(F2 실패)<br>- 사건 경로와 선택지 경로에서 같은 사건으로 여러 번 불려도 1회다<br>- 사건 경로의 형식 위반 중 `eventCondSnapshot` 단계에서 이미 잡히는 것은 기존대로 `event_cond_malformed`(사건 제외) 하나만 남는다. 예: 같은 realm 이 아닌 객체, 접근자, 원시값이 아닌 min |
| J6 | 시험 RF-9 는 같은 조건을 ① 사건 경로(`nextYear` 후보 필터와 같은 `eventCondSnapshot` → `match`) ② 선택지 경로(`choiceMatch`) 양쪽에 넣는다. 그리고 deepestFloor 12·13·14 에서 결과가 같은지 확인한다. 한쪽만 구현된 변이(사건 경로만, 선택지 정규화 누락)를 검출하는 변이 시험을 둔다 |

---

## 3. 대상 사건과 값(N3-b 결정 T)

| 안 | 대상 · 값 | 근거 | 1차 추정 유지율 |
|---|---|---|---|
| T-0 | 대상 없음(키만 등록, 데이터 0) | 기록 원천이 6개뿐이니 기록을 늘린 뒤에 적용 | 100%(결과 불변) |
| **T-1 권장** | mid_floor_expedition · deep_floor_survey 에 `{ min: 13 }` | - "중층 탐사대 참가"·"하층 조사"는 중층에 가 본 사람에게만 온다(게임 고유 규칙)<br>- 13 = 게임 지문 "중층(13~24계층)"의 하한(guild_advisor [1] 지문, **게임 고유 규칙**)<br>- 원작 경계 수치는 미확인 | 중층 약 50%, 하층 약 67~72% |
| T-2 | T-1 + deep_floor_survey 를 `{ min: 18 }`(17계층 골라이아스 통과 = 리빌라 도달) | 지문 encounter_goliath ok "18계층 리빌라"(게임 고유) | 하층 약 24~41% |
| T-3 | T-1 + expedition(심층 원정) `{ min: 13 }` | 심층 원정도 중층 경험 전제 | 심층 원정 약 34~35% |

### 3a. 조건의 의미(M-3)

- `floorReach: { min: 13 }` 의 뜻은 **"이 생애에 13층 이상 도달 기록(`deepestFloor ≥ 13`)이 있다"** 하나뿐이다.
- `deep_floor_survey` 의 지문은 "하층 조사"지만, `min: 13` 은 **하층(25층 이상) 도달 기록을 요구하지 않는다.**
  - 이 조건이 나타내는 게임 규칙: "중층에 들어가 본 적이 있는 모험자에게만 하층 조사 의뢰가 온다"(**게임 고유 규칙**)
  - 하층 도달 자체를 기록하는 데이터는 N3-a·N3-b 어디에도 없다(V-가 기록 값 최대 18)
- 값 13 의 근거: 게임 자체 지문 "중층(13~24계층)"(guild_advisor [1])의 하한이다. **원작 확정이 아니다.** 원작의 구간 경계는 미확인이다(D-N3 r3 §5.1).
- 지문 명칭과 조건 값은 섞지 않는다.

| 사건 | 지문 명칭 | 조건(T-1) | 조건의 의미 |
|---|---|---|---|
| mid_floor_expedition | "중층 탐사대" | `min: 13` | 13층 이상 도달 기록 보유(= 중층 진입 경험) |
| deep_floor_survey | "하층 조사" | `min: 13` | 13층 이상 도달 기록 보유(= 중층 진입 경험). **하층 도달 기록 아님** |

대상에서 빼는 사건과 이유

| 사건 | 이유 |
|---|---|
| encounter_goliath | 17·18 기록의 **유일한 원천**이다. 걸면 상위 기록이 거의 생기지 않는다(순환) |
| guild_advisor · dive1 | 13·1 기록의 원천이다. 초심자 사건이다 |
| supporter_route | D-2 예외 조건을 그대로 둔다(사용자 결정). 지문에 층이 없다 |
| floor_boss_upper · purple_moth · minotaur · routine | 상층 사건이다. 기록 1 의 원천이 dive1[0] 하나뿐이라 걸면 크게 줄어든다 |
| xenos · high_excelia · find_grimoire · daedalus_orb · floor_lord_hunt · legend_clash | 지문에 층이 없다(새 수치를 만들지 않는다 — N3-5 와 같은 원칙) |
| expedition(T-1 에서) | "심층"의 근거가 되는 기록(25 이상)이 없다. 13 으로 거는 것은 T-3 에서 선택 |

---

## 4. 구현 범위(승인 뒤, 참고)

| 위치 | 변경 |
|---|---|
| script.js | (r2 정정: r1 은 `match` 분기만 적어 선택지 경로의 입장·값 정규화가 빠졌다)<br>- `floorReachOk(v, event)` 신설(F1a~F1f · F2 · J5)<br>- `match()` 분기(J1)<br>- `MATCH_KEYS`·`CHOICE_COND_KEYS` 등록(J2)<br>- `choiceCondNormalize` 에서 floorReach 스냅숏(J3)<br>- 진단 중복 방지 집합과 `startLife` 비우기(J5) |
| events.js | T 안에 따른 사건 cond 에 `floorReach: { min: 13 }`(T-1 이면 2건) |
| 시험 | 신규 `tests/n3b_test.js`(§6), p1_verify 항목 추가 |
| 시험(의도적 변경 예상) | - rng_sites 줄 번호(삽입 위치에 따라)<br>- p4_test FA-T2 등 사건 cond 를 고정 비교하는 시험<br>- sync_2i §8(키 구현 확인)은 통과 예상<br>- N3-a RF-17a(조건이 605fdf4 와 같음)는 **대상 2건이 달라지므로 의도적으로 바꿔야 한다** |
| 기준선 | 05g·06g 는 **달라지는 것이 정상**이다. 승인 뒤 새 기준선 폴더를 만든다(기존 폴더 보존) |

---

## 5. 영향과 48k 비교 계획(RF-18b)

- A = main e6f8a51(N3-a), B = N3-b 구현본
- 같은 16구성 × 3,000 = 48,000생애(기존 48k 절차)

비교 지표

| 지표 | 목적 |
|---|---|
| 16구성 exit 0 · 불변식 통과 · 런타임 예외 0 | 안정성 |
| 대상 사건 **발생 수 · 발생 생애 수 · 생애당 발생 횟수**(발생 수 ÷ 발생 생애 수) | 의도한 감소 확인(QA 요청: 세 값을 모두 보고) |
| 그 밖 던전 사건 15건 발생 수 · 발생 생애 수 · 생애당 발생 횟수 | 파급 영향 |
| 던전 사건 총수, 던전 1건+ 생애 | 전체 규모 |
| 사망 원인 3종(event · hp · natural) | 새 사망 경로 0 확인 |
| 레벨 분포(최대 레벨), 팔나 이력 생애, 위업(feat) 분포 | 성장 영향(중층 탐사의 power · feat 보상이 빠짐) |
| `deepestFloor` 생애 끝 분포 | 기록 변화(대상 사건은 기록 원천이 아니라서 1차로는 작을 것으로 추정) |
| 비모험자 · 팔나 미보유자의 던전 노출 0 · supporter_route 발생 | D-2 · 노출 불변 |
| 은퇴 · 도피 · 영웅 등 비사망 종료 분포 | 비사망 불변식 |

- 1차 추정
  - 중층 탐사 −약 1,650회(3,303의 50%)
  - 하층 조사 −약 470회(1,572의 30%)
  - 합계 약 −2,100회(던전 사건 41,197의 약 5%)
- 추정 근거: §1 관측 비율 × G1 48k 발생 수(`logs/v178_g1/48k/cmp48k_general.md`). 실제 값은 48k 가 정한다.

---

## 6. 시험 설계(미작성·미실행)

| ID | 구분 | 실행 함수 · 입력 | 기대값 | 보호 불변식 |
|---|---|---|---|---|
| RF-9 | 합성 | 같은 조건 `{ floorReach: { min: 13 } }` 을 ① 사건 경로(`eventCondSnapshot` → `match`, 합성 사건의 `nextYear` 후보 판정) ② 선택지 경로(`choiceMatch`·`choiceVerdict`)에 넣는다. deepestFloor 12·13·14 | 두 경로 모두 거짓·참·참 | 두 경로 같은 판정(F4 · J1~J4) |
| RF-9m | 정적+합성(변이) | 사본 변이: ① `CHOICE_COND_KEYS` 등록 누락 ② `choiceCondNormalize` 스냅숏 누락 ③ `match` 분기 누락 | ① deepestFloor 13 에서 사건 경로 참 · 선택지 경로 숨김으로 갈라져 검출<br>② J4 이중 검사 때문에 판정 값은 같다. 그래서 **결과로는 검출되지 않는다.** 대신 `floorReachOk` 호출 인수를 계측해, 선택지 경로에서 인수가 원본 데이터 객체와 같은 참조면 실패로 처리해 검출한다<br>③ deepestFloor 12 에서도 두 경로가 참이 되어 RF-9 실패로 검출 | J2 · J3 · J1 누락 검출 |
| RF-9b | 정적 | N3-b 데이터 vs N3-a(e6f8a51) | 대상 사건 cond 의 차이가 `floorReach` 키 추가 **뿐**이다. 비대상 사건 cond 바이트 동일 | 노출 축소만 허용(F6) |
| RF-9c | 합성 | `floorReachOk` 직접 + 두 경로. 사례(M-1 최소 시험 포함):<br>① null 프로토타입 `Object.assign(Object.create(null), {min:13})`<br>② 상속 min 만 `Object.create({min:13})`<br>③ min getter(호출 횟수 계측)<br>④ 비열거 자체 추가 키 `Object.defineProperty({min:13}, 'x', {value:1, enumerable:false})`<br>⑤ 서술자 조회 예외(Proxy `getOwnPropertyDescriptor` trap 이 던짐)<br>⑥ 숫자·배열·null·`{min:0}`·`{min:1.5}`·`{min:'13'}`·`{min:13, max:20}`·Symbol 키 추가 | ① `floorReachOk` 직접 호출은 참(F1a 허용). 사건 경로 원본 데이터라면 `eventCondSnapshot` 이 같은 realm 리터럴이 아니라고 거부한다(LUCK-20, 기존 규칙). 선택지 경로는 스냅숏 뒤 참<br>②~⑥ 모두 거짓 · getter 호출 0 · 예외 미전파 · S 쓰기 0 · 난수 0 · 진단 규칙(J5)대로 | fail-closed(F1a~F1g) |
| RF-9d | 합성 | ① `floorReach` 없는 조건으로 판정할 때 deepestFloor 를 비정상 값으로 바꿔도 결과·진단 변화 0. `S` 의 deepestFloor 서술자에 접근 계측을 걸어 읽기 0 확인<br>② floorReach 있음 + deepestFloor 비정상 → 거짓 + 진단 1(같은 사건 반복 시 생애당 1) | ① 읽기 0 · 진단 0<br>② 규칙대로 | F2a 범위 한정 · F2b |
| RF-19 | 정적 | 전체 데이터 | `floorReach` 는 승인된 대상 사건의 cond 에만 있다. 값은 승인 값, 스키마는 F1. 선택지 cond 에는 0 | 범위 한정 |
| RF-20 | 합성 | 모험자 · 팔나 active · 오라리오 · Lv 3, deepestFloor 0 / 13 | 대상 사건이 0 에서 거짓, 13 에서 참. 다른 조건(직업 · 팔나 · 위치 · 레벨)이 하나라도 거짓이면 deepestFloor 와 무관하게 거짓 | AND 독립 판정 |
| RF-21 | 정적+합성 | sync_2i §6 보호 집합(정적·합성) + 아래 상태 조합표(합성). 각 조합을 deepestFloor 0 과 13 으로 두 번 판정한다. 대상 17건의 `match` 결과를 본다. 공통: 오라리오 · 나이 25 · Lv 5 · power 60 | 아래 표. **deepestFloor 13 이 노출을 늘리는 조합은 0** | 노출 차단 · D-2 한정 |

RF-21 상태 조합(M-4)

| # | 조합 | 일반 16건 | supporter_route | 비고 |
|---|---|---|---|---|
| C1 | 비모험자(farmer) + 팔나 active(member) | 0 | 0 | 직업 조건에서 거짓 |
| C2 | 모험자 + 팔나 none | 0 | 0 | 팔나 조건에서 거짓 |
| C3 | 모험자 + 팔나 sealed | 0 | 0 | 같음 |
| C4 | 서포터 + 팔나 active + member | 0 | **1** | **D-2 예외가 열리는 유일한 조합** |
| C5 | 서포터 + 팔나 active + 비member(protected) | 0 | 0 | 소속 역할 조건에서 거짓 |
| C6 | 서포터 + 팔나 none | 0 | 0 | 팔나 조건에서 거짓 |
| C7 | 서포터 + 팔나 sealed | 0 | 0 | 같음 |
| C8(대조) | 모험자 + 팔나 active + member | deepestFloor 0: 대상 2건 거짓 · 나머지는 기존 조건대로<br>13: 대상 2건 참 | 0 | floorReach 가 대상 2건에만 작용함 |
| RF-22 | 합성 | 조건 판정 전후 S 깊은 비교 · 난수 호출 수 | 차이 0 | 판정 전용(F3) |
| RF-18b | 실제(48k) | §5 | 차이를 의도적 변경으로 보고. 불변식 위반 0 | 결과 변화의 분리 · 승인 |
| (회귀) | 실제 | p1_verify, Chromium file:// · inline, RNG 3환경 | 05g · 06g 는 다름(의도). 그 밖 exit 0 | — |

---

## 7. 결정 항목 요약(결정 요청서 `N3B_DECISION_REQUEST_r1.md`)

| ID | 질문 | 권장 |
|---|---|---|
| N3-6 | 판정 규칙 | FR-가 `{ min: n }` |
| N3-T2 | 대상 사건 · 값 | T-1(mid_floor_expedition · deep_floor_survey, min 13) |
| N3-12 | 선택지 조건 키 등록 | 등록하되 N3-b 데이터 0 |
| N3-13 | 진단 방식 | **(r2 변경) (나)** 층 전용 `floorDiagLog`, 생애당 (종류, 사건 id) 1회 |
| N3-11 | dive1 순서 불일치 | 이번 범위에서 제외하고 별도 항목으로 기록 |

---

## 8. 권장 근거

| 항목 | 이유 |
|---|---|
| FR-가 | 요구 층이 데이터에 그대로 보인다. "한 단계"처럼 해석이 필요한 규칙이 없다. 정적 검사(RF-19)도 단순하다 |
| T-1 | ① 지문이 이미 "중층"·"하층"이라고 말하는 사건만 대상이다<br>② 값 13 은 게임 지문에 있는 수치다(새 수치를 만들지 않음)<br>③ 기록 원천(guild_advisor · goliath)은 걸지 않아 순환이 없다<br>④ 감소 폭(던전 사건 약 5%)이 T-2 · T-3 보다 작아, 첫 결과 변경으로 분리 · 검증하기 쉽다 |
| 선택지 키 등록 | N3 설계 규칙 7(양쪽 등록)과 같다. 데이터를 쓰지 않으므로 결과 영향은 없다 |
| 진단 (r2 변경) | r1 은 eventCondMalformed 재사용을 권했다. 대조해 보니 그 진단은 `eventCondSnapshot` **형식 단계**에서 사건 전체를 후보에서 빼는 경로다. `match()` 안에서는 사건 경로와 선택지 경로를 구별하지 않고 불린다. 그래서 `match()` 안의 floorReach 오류를 그 진단으로 남기면 선택지 경로 오류도 'EVENTS:id' 키에 섞인다. 상태 오류(deepestFloor)는 조건 형식 오류도 아니다. 그래서 N3-a 의 층 전용 진단(S 밖)에 종류별로 1회 남기는 (나)를 권한다. 형식 단계에서 잡히는 위반은 기존 진단을 그대로 쓴다(J5) |
| N3-11 분리 | dive1 순서 문제는 기존 사건 순서 문제다. 바로잡으려면 `max` 스키마(FR-다)나 사건 조건 변경이 필요하다. N3-b 의 결과 변경과 섞으면 원인 분리가 어렵다 |

## 9. 남은 위험

- 중층 탐사 감소로 power · feat 보상이 줄어 레벨 분포가 바뀔 수 있다. 48k 로 확인한다.
- 기록 원천이 적다는 구조 문제(V-가 6개)는 남는다. 이후 기록 확장(N3-9 상대 기록, 원작 조사 N3-10)과 함께 다시 검토한다.
