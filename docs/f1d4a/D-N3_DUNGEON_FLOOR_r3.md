# D-N3 던전 층 설계 r3 (2026-11-29, 설계 문서 전용)

- r3 변경(N3-a 1차 QA "통과 및 문서 정정 요청" 1항). r2 는 `D-N3_DUNGEON_FLOOR_r2.md` 로 보존한다.
  - §3.3 B6 정정
    - 원래 문구: "구조 포션이 발동했는데도 사망"
    - 정정 문구: "구조 포션을 사용할 수 없는 경우(소모품 미보유 또는 사용 횟수 소진)의 사망"
    - 근거: `tryRescue` 는 `hp = max(hp, 0) + 회복량`(회복량 > 0)으로 회복한다. 그래서 한 번이라도 사용하면 hp > 0 이다(N3-a 구현 중 발견, DEV_REPORT_v1.7.8-n3a §10)
  - §9 RF-6b 의 입력·기대값을 실제 시험(사용 횟수 소진)과 맞췄다. 시험 코드는 바꾸지 않았다.
  - 그 밖의 내용은 r2 와 같다.


- r2 변경(ChatGPT 1차 QA "N3 설계 r1 수정 요청" 반영). r1 은 `D-N3_DUNGEON_FLOOR_r1.md` 로 보존한다.
  - QA 1: §3 을 다시 썼다.
    - `chooseBody` 분기표(구조 포션 발동 조건 hp ≤ 25 포함)
    - 생존·사망 결과 분리
    - N3-2 선택안 정밀화
    - 기록 함수 예외 계약
  - QA 1: §8 에 `die`·`reachFloor` 조합 검사 계약을 넣었다(갈래별, 상위 객체, `chance`+상위 `fx`).
  - QA 2: §7a(롤백 계약)를 새로 넣었다.
    - `ROLLBACK_VALUE_FIELDS` 와 `RBX_VALUE_FIELDS` 의 구분
    - 스냅숏 생성·복원 위치
    - 진입 전 확정값 보존과 처리 중 변경 복원의 구분
    - 정적 차단 범위
  - QA 3: §4 에 dungeon 17건 조건표를 넣었다. 노출 보장을 정적 검사·RF 시험에 연결했다.
  - QA 4: §9 RF-14~RF-18 을 실행 함수·입력 상태·기대값·보호 불변식 형식으로 다시 썼다. 48k 비교 시험 RF-18b 를 넣었다.
  - 사용자 요청: §12 에 권장안별 채택 근거를 넣었다.
  - 그 밖의 절(§0·§1.1·§2·§5·§6·§10·§11)은 r1 과 같다. 줄 번호 참조만 다시 확인했다.

- 근거
  - 사용자 선택 "다음 작업 선택 — N3 던전 층 설계"(2026-11-29). 범위는 설계 문서와 결정 요청서다. 구현은 하지 않는다.
  - 선행 설계: REVIEW v27 §5(N3 최소 설계안), §5.3a~§5.3c(층 데이터의 세 의미, 반영 위치, 기록 함수 계약), §9 RF-1~RF-13(시험 ID)
  - 결정 기록: DECISION_LOG v23
    - N3 착수 승인(2026-11-23), 게이트 충족 전 착수 금지
    - RB-3 `deepestFloor` 롤백 포함(2026-11-22)
- 기준 코드: main `788eba5`. 게임 코드는 G1 기준선 `605fdf4` 와 같다.
- 이 문서는 REVIEW v27 §5 를 지우거나 바꾸지 않는다. 현재 코드(P4·G1 반영 뒤)로 다시 확인하고, 결정 대상을 정리하는 후속 설계다.
- 근거 등급 표기
  - **원작 확정**: 원문 권·장 대조 완료
  - **추론**: 원작 서술에서 끌어냈지만 원문 대조가 없음
  - **미확인**: 근거가 없거나, 조사 보고만 있음
  - **게임 고유 규칙**: 원작과 무관하게 게임이 정함
  - 이 문서에는 원작 확정 항목이 **없다.**

---

## 0. 요약

| 항목 | 설계 |
|---|---|
| 새 상태 | `S.deepestFloor` 1개. 생애 최고 도달 층이다. 정수이며 0 은 기록 없음 |
| 기록 방법 | 사건 선택지 결과 데이터 `fx.reachFloor: n`(고정 정수)을 `chooseBody` 의 **사망 판정을 통과한 뒤** 한 번 읽어 `max` 로 기록한다(N3-1 (가) 권장). `reachFloor` 는 **상태 변경 지시 데이터**이고, 판정에 쓰는 값이 아니다 |
| 조회·자격 | `floorReach`: 사건·선택지 **조건 키**다. 판정 전용(읽기)이며 `deepestFloor` 만 본다 |
| 단계 분리(권장) | **N3-a** 기록만 한다. 사건 후보·난수·결과가 바뀌지 않는다(05g·06g 바이트 동일로 검증).<br>**N3-b** 자격 키를 사건에 붙인다. 결과가 바뀌는 의도적 변경이며 48k 전후 비교를 한다 |
| 층 수치 | 권장 V-가: **지문에 층이 명시된 결과에만** 기록한다. 선택지 결과 6개, 값은 1·13·17·18 |
| 범위 | N3-3 (가) 권장: dungeon 영역 사건 17건만 `reachFloor` 를 쓸 수 있다 |
| 불변식 | 새 사망 경로 0, 기존 사망 판정 순서 불변, 난수 소비 불변, 비모험자 노출 불변, 상태 독립성 유지 |

---

## 1. 현재 코드 사실(main 788eba5, 읽기 전용 확인)

### 1.1 던전 사건과 지문 속 층 표기

- `cond.dungeonReach: true` 인 사건은 17건이다. `EVENT_AREA` 에서 `'dungeon'` 을 포함한 사건 수와 같다.
- `free_supporter_route` 는 G1-가 이후 `['surface']` 라서 이 목록에 없다.

| # | 사건 | 대상 | 지문 속 층 표기 | 선택지 결과(효과 키) | `die` |
|---|---|---|---|---|---|
| 1 | dive1 | 모험자 | 사건 "던전 상층" | [0] "1층만 신중하게 돈다" → power·valis<br>[1] "욕심내서 더 깊이" ok / fail(hp −60) | 없음 |
| 2 | routine | 모험자 | 없음 | [0] 안전 구간<br>[1] "한 계층 더 내려간다" ok / fail(hp −20) — **상대 표기** | 없음 |
| 3 | minotaur | 모험자 | 사건 "상층" | [0] 도망 ok(hp −15) / fail(hp −55)<br>[1] 맞섬 ok / fail(hp −65) | 없음 |
| 4 | expedition | 모험자 | 사건 "심층 원정대" | [0] 참가 ok(flags·feat) / **fail die**<br>[1] 지상에 남는다 | fail 에 있음 |
| 5 | xenos | 모험자 | 사건 "미궁 깊은 곳" | [0]·[1] 판정 없음 | 없음 |
| 6 | purple_moth | 모험자 | 사건 "상층" | [0] 물러남<br>[1] 맞섬 ok / fail(hp −30) | 없음 |
| 7 | high_excelia | 모험자 | 없음 | [0] ok(hp −30) / fail(hp −60)<br>[1] ok / fail(hp −35) | 없음 |
| 8 | guild_advisor | 모험자 Lv≤1 | [0] "상층(1~12계층)"<br>[1] "중층(13~24계층)으로 직행" | [0] 판정 없음<br>[1] ok "중층에서 간신히 살아남아" / fail "**13계층**에서 헬 하운드의 화염에 큰 화상을 입고 도망쳤다"(hp −30) | 없음 |
| 9 | encounter_goliath | 모험자 Lv≥2 | 사건 "**17계층** 통곡의 대벽" | [0] ok "골라이아스를 토벌하고 **18계층** 리빌라 마을로 무사히 진입" / fail(hp −50)<br>[1] 패스 퍼레이드(hp −10) | 없음 |
| 10 | find_grimoire | 모험자 Lv≥3 | 없음 | 판정 없음 | 없음 |
| 11 | daedalus_orb | 모험자 Lv≥3 | "인조 미궁 크노소스" — 던전 층이 아니다 | [0] ok / fail(hp −60) | 없음 |
| 12 | supporter_route | 서포터(팔나 + 소속 member) — **D-2 예외** | 없음 | [0] 판정 없음<br>[1] ok / fail(hp −12) | 없음 |
| 13 | floor_boss_upper | 모험자 Lv≥1 | 사건 "상층" | [0] ok / fail(hp −18)<br>[1] 판정 없음 | 없음 |
| 14 | mid_floor_expedition | 모험자 Lv≥2 | 사건 "중층" | [0] ok / fail(hp −28)<br>[1] 판정 없음 | 없음 |
| 15 | deep_floor_survey | 모험자 Lv≥3 | 사건 "하층" | [0] ok / fail(hp −35)<br>[1] 판정 없음 | 없음 |
| 16 | floor_lord_hunt | 모험자 Lv≥4 | "계층 주인급"(층 번호 없음) | [0] ok / fail(hp −40)<br>[1] 판정 없음 | 없음 |
| 17 | legend_clash | 모험자 Lv≥5 | 없음 | [0] ok / fail(hp −45)<br>[1] 판정 없음 | 없음 |

### 1.2 엔진 경로

- `chooseBody`(script.js:1756) 순서(QA 지적 순서와 같음)
  1. 숨은 선택지 거부(1761~1765)
  2. 확률 판정: `chance` 가 있으면 `r = Math.random() < p ? c.ok : c.fail`(1778). 없으면 `r = ch`
  3. `apply(r.fx)`(1782)
  4. `r.fx.die` 가 아니면 `tryRescue()`(1783)
  5. `r.fx.die` → `endLife`(1785~1793)
  6. `S.hp <= 0` → `endLife`(1795~1798)
  7. P4 이주 제안 → `createFollowup('relocate')`(1802~1806)
  8. 후속 선택 표시(1808~1812)
  9. "다음 해로"(1813)
- `chance` 가 있는 선택지는 상위 `ch.fx` 를 읽지 않는다(`r` 이 ok/fail 로 바뀜). 현재 데이터에 `chance` 와 상위 `fx` 를 함께 가진 선택지는 0건이다(확인).
- `die` 는 `r.fx.die` 만 읽는다.
  - 현재 데이터의 `fx.die` 갈래는 4개다: expedition[0].fail, ritual[0].fail, ritual[1].fail, hero_sacrifice[0].fail
  - `fx` 밖의 `die` 는 0건이다(확인).
- `tryRescue`(1542)의 발동 조건은 `takeRescue`(core/items.js:100)의 `S.hp <= RESCUE_HP` 이고, `RESCUE_HP = 25` 다.
  - 이 값은 core/items.js:7 에 "임의 밸런스 값"으로 표기돼 있다.
  - 즉 **hp 가 0 이하일 때만이 아니라 1~25 일 때도 발동한다.**
  - 회복 소모품이 있으면 최대 8회 사용하고, hp > 0 이 되면 멈춘다.
- `apply()` 를 부르는 곳은 6곳이다.
  - 1782: 사건 결과
  - 983: 연례 수입 `{ valis }`
  - 1362: 조직 fx
  - 1395: 후속·모집 등 `m.fx`
  - 1486~1488: 출생 출신·종족·재능 fx
- `applyEffects`(1263)에는 층 처리가 없다. `deepestFloor` · `floorReach` · `reachFloor` 는 게임 코드 어디에도 없다.
- 예외: `RBX_VALUE_FIELDS`(script.js:76~77)에는 `'deepestFloor'` 가 이미 들어 있다(N2-1 에서 RB-3 결정을 반영). 필드가 없으면 "없음" 상태로 저장하고 복원한다. 즉 롤백 쪽 준비는 끝나 있다.
- 조건 키 목록
  - `MATCH_KEYS`(463~466): `dungeonReach` 는 사건 조건에만 있다
  - `CHOICE_COND_KEYS`(546~547): `dungeonReach` 없음
- lifeDigest(test_runner.js:1017) 입력: age · physicalAge · level · job · familia · hp · valis · bond · power · cause · 사건 목록. `deepestFloor` 는 입력이 아니다.

---

## 2. 세 이름의 의미·관계·갱신 시점 (지시 3)

| 이름 | 종류 | 의미 | 쓰기/읽기 | 갱신 시점 |
|---|---|---|---|---|
| `S.deepestFloor` | **상태**(S 최상위 필드, 0 이상의 안전한 정수) | 이 생애에서 **실제로 도달했다고 기록된** 가장 깊은 층. 0 = 기록 없음 | 쓰기: `recordReachFloor` 한 곳뿐<br>읽기: `floorReach` 판정, 분석·표시 | ① `startLife` 에서 0 으로 초기화<br>② 사건 결과가 사망 판정을 통과한 뒤(N3-1 (가)) `max` 로만 늘어난다. 감소·초기화·대입은 없다 |
| `fx.reachFloor` | **데이터**(사건 선택지 결과 안의 고정 정수, 1 이상) | "이 결과는 n 층에 도달한 결과다"라는 사건 데이터의 선언 | 상태를 바꾸는 **지시 데이터**다. 판정·조회에 쓰지 않는다. `applyEffects` 는 무시한다(R7) | 데이터라 실행 중에 바뀌지 않는다. 읽히는 때는 위 ② 한 번뿐이다 |
| `cond.floorReach` | **조건 키**(사건 `cond`·선택지 `cond`) | "이 사건·선택지는 `deepestFloor` 가 조건을 만족하는 사람만 만난다" | **판정 전용**이다(S 쓰기 0, 난수 0). `deepestFloor` 만 읽는다 | 갱신 없음. 사건 후보를 만들 때와 선택지를 표시할 때 판정한다 |

관계
- `reachFloor` → (사망 판정 통과) → `deepestFloor = max(deepestFloor, reachFloor)` → `floorReach` 판정이 읽는다.
- `deepestFloor` 와 `floorReach` 는 섞지 않는다.
  - `deepestFloor` 는 **사람의 기록**이다.
  - `floorReach` 는 **사건이 요구하는 자격**이다.
  - `floorReach` 의 값을 `deepestFloor` 로 옮겨 적는 경로는 없다.
- 사건 `floor: [최소, 최대]` 메타데이터(REVIEW v27 §5.3a ②)는 **이번 범위 밖**이다(결정 N3-8).
- `dungeonReach`(P4)는 위치 관문이다(불리언). 층 정보를 담지 않는다.

`deepestFloor` 가 바뀌지 **않는** 경우(상태 독립성)
- 아래 사건은 `deepestFloor` 를 바꾸지 않는다. 바꾸는 곳은 `recordReachFloor` 한 곳뿐이다.
  - 이주
  - 거주지·위치 변경
  - 파밀리아 입단·탈퇴·전향
  - 팔나 봉인·재수여·컨버젼
  - 직업 변경(은퇴 포함)
  - 연애·결혼·가족 사건
  - 부상·회복
  - 나이 변화
- 반대로 `deepestFloor` 는 위 상태를 하나도 바꾸지 않는다.

---

## 3. N3-1 기록 지점과 사망·구조 포션 분기 (QA 1, 지시 1)

### 3.1 원칙

- 기록은 **기존 사망 판정 두 개(5단계 `fx.die`, 6단계 `S.hp <= 0`)를 모두 통과한 생존 경로에서만** 실행한다.
- 기록은 사망 판정의 입력·순서·결과를 바꾸지 않는다.

### 3.2 반영 위치 선택안

| 안 | 위치 | 사망 결과 | 장점 | 단점 |
|---|---|---|---|---|
| **(가) 권장** | 6단계(`S.hp <= 0` → `endLife` 반환) **직후**, 7단계(이주 제안) **전**에 `recordReachFloor(r)` 한 번 | 5·6단계에서 `return endLife()` 로 함수를 떠나므로 이 지점에 오지 않는다. **구조적으로 기록되지 않는다** | 사망 판정 순서·난수 불변. 되돌리는 경로가 없다. 후속 선택(7·8단계)보다 먼저 기록한다(§7a) | 다른 `apply` 경로 5곳은 처리하지 않는다. 그래서 정적 차단이 필요하다(§8) |
| (나) | `applyEffects` 에서 기록하고, 사망 시 되돌림 | 사망 경로에 복원 코드가 필요하다 | 효과 처리가 한 곳에 모인다 | 사망 경로에 상태 변경이 새로 생긴다. 복원이 실패하면 사망 생애에 기록이 남는다. 비권장 |
| (다) | `applyEffects` 에서 기록하고 유지 | 사망 생애에도 남는다 | 단순 | "생존 경로에서만" 원칙 위반. 채택 불가 |

### 3.3 결과 분기표(N3-1 (가) 기준)

용어: `hpA` = 3단계 `apply` 직후의 hp, `hpB` = 4단계 `tryRescue` 뒤의 hp

| # | 경우 | 4단계 구조 포션 | 5·6단계 | 기록 |
|---|---|---|---|---|
| B1 | `r.fx.die` 있음 | 부르지 않음 | 5단계 사망 | **없음**(구조적). 정적 검사로 같은 갈래의 `reachFloor` 금지(§8 S1) |
| B2 | `hpA > 25` | 발동 안 함 | 통과 | 있음(`reachFloor` 가 있으면) |
| B3 | `0 < hpA ≤ 25`, 회복 소모품 있음 | 발동(생존 중 자동 사용) | 통과 | 있음. **N3-2 와 무관하다**(hp 가 0 이하가 된 적이 없음) |
| B4 | `0 < hpA ≤ 25`, 소모품 없음 | 발동 안 함 | 통과 | 있음 |
| B5 | `hpA ≤ 0`, 구조 포션으로 `hpB > 0` | 발동 | 통과 | **N3-2 결정에 따름**: (가) 있음 / (나) 없음 |
| B6 | `hpA ≤ 0`, **구조 포션을 사용할 수 없음**(회복 소모품 미보유 또는 사용 횟수 소진)이라 `hpB = hpA ≤ 0` | 사용 안 됨 | 6단계 사망 | **없음**(구조적).<br>(r3 정정) 구조 포션이 한 번이라도 사용되면 `hp = max(hp, 0) + 회복량 > 0` 이 되어 B5 가 된다. 그래서 "사용했는데도 사망"은 현행 코드에서 일어나지 않는다 |

- B5 와 B6 를 가르는 것은 **6단계를 통과했는가** 하나뿐이다. 구조 포션 사용 여부는 사망·생존 판정의 입력이 아니다.
- B3 은 r1 에서 빠진 경우다. 구조 포션이 hp 1~25 에서도 발동하므로, "구조 포션을 썼다"와 "죽을 뻔했다가 살았다"는 다른 조건이다.

### 3.4 N3-2 선택안(정밀화)

| 안 | 규칙 | 필요한 추가 정보 | 평가 |
|---|---|---|---|
| **(가) 권장** | 6단계를 통과한 모든 결과를 같은 규칙으로 기록한다(B2~B5) | 없음 | 기록 규칙의 입력이 "생존했는가" 하나뿐이다 |
| (나) | `hpA ≤ 0` 이었던 결과(B5)는 기록하지 않는다 | `hpA` 를 3단계 직후 S 밖 지역 변수에 보관(난수 0) | 새 판별 지점이 생긴다. 게임 고유 규칙이 하나 늘어난다 |
| (다) | 구조 포션이 한 번이라도 발동한 결과(B3·B5)는 기록하지 않는다 | `tryRescue()` 반환값(used) 보관 | 생존 중 자동 사용(B3)까지 기록에서 빠진다. 지문과 무관한 이유로 기록이 사라진다. 비권장 |

### 3.5 기록 함수 계약 `recordReachFloor(r)`

| # | 계약 |
|---|---|
| C1 | 입력: 2단계에서 정해진 결과 객체 `r`(선택지 자신 또는 `chance.ok` / `chance.fail`). 읽는 값은 `r.fx.reachFloor` 와 `S.deepestFloor` 뿐이다 |
| C2 | `r.fx` 가 없거나 `reachFloor` own 데이터 속성이 없으면 아무것도 하지 않는다. 진단 0 |
| C3 | 형식: `Number.isSafeInteger(n) && n >= 1`, 현재 `deepestFloor` 는 `Number.isSafeInteger(d) && d >= 0`. 어느 하나라도 아니면 쓰기 0 + S 밖 진단 1건 |
| C4 | 쓰기: `n > d` 일 때만 `S.deepestFloor = n`. 그 밖의 S 쓰기 0, 난수 0, 화면·연표 출력 0(N3-8 (가)) |
| C5 | 예외 격리(REVIEW v27 §5.3c R1·R2 유지): 함수 본문 전체가 try 안이다. 예외가 나면 쓰기를 하지 않고(C4 이전) S 밖 진단 1건만 시도한다. 진단 기록 자체의 예외도 삼킨다. **바깥으로 던지지 않는다** |
| C6 | 진행 보장: C5 덕분에 7단계(이주 제안)·8단계(후속 선택)·9단계("다음 해로")가 언제나 실행된다. 기록 실패는 생애 진행·후속 선택 생성·자동 진행을 막지 않는다 |
| C7 | 원자성: 쓰기는 대입 한 번이다. 부분 갱신 상태가 없다 |
| C8 | 접근자: `r.fx` 와 `reachFloor` 는 own 데이터 속성으로만 읽는다. getter 는 호출하지 않는다. 접근자면 C3 의 형식 위반으로 처리한다 |

## 4. N3-3 dungeon 사건 한정과 노출 보장 (QA 3, 지시 2)

### 4.1 선택안

| 안 | 내용 | 영향 범위 |
|---|---|---|
| **(가) 권장** | `reachFloor` 는 `EVENT_AREA[e.id]` 에 `'dungeon'` 이 있는 사건의 허용 경로(§8 ①~③)에서만 쓸 수 있다 | 대상 17건(§4.2). 층 기록은 기존 던전 사건 조건을 통과한 사람에게만 생긴다 |
| (나) | 모든 사건에 허용 | 지상 사건으로 비모험자도 층 기록을 얻을 수 있다. 비권장 |

### 4.2 dungeon 17건 조건표(events.js, main 788eba5)

공통: 17건 모두 `dungeonReach: true` 이다. 아래 열은 그 밖의 핵심 조건이다. "팔나"는 `flags:['falna']` 다.

| 묶음 | # | 사건 | job | canEnterDungeon | 팔나 | 그 밖 |
|---|---|---|---|---|---|---|
| 일반 모험자 | 1 | dive1 | adventurer | true | 필요 | age 15~40, once |
| | 2 | routine | adventurer | true | 필요 | age 16~50 |
| | 3 | minotaur | adventurer | true | 필요 | age 16~40, max.power 35, once |
| | 4 | expedition | adventurer | true | 필요 | age 25~55, min.power 55, once |
| | 5 | xenos | adventurer | true | 필요 | age 20~50, once |
| | 6 | purple_moth | adventurer | true | 필요 | age 15~50, once |
| | 7 | high_excelia | adventurer | true | 필요 | age 18~50 |
| | 8 | guild_advisor | adventurer | true | 필요 | age 14~20, max.level 1 |
| | 9 | encounter_goliath | adventurer | true | 필요 | min.level 2, once |
| | 10 | find_grimoire | adventurer | true | 필요 | age 15~60, min.level 3, once |
| | 11 | daedalus_orb | adventurer | true | 필요 | min.level 3, once |
| | 12 | floor_boss_upper | adventurer | true | 필요 | age 15~55, min.level 1 |
| | 13 | mid_floor_expedition | adventurer | true | 필요 | age 18~55, min.level 2 |
| | 14 | deep_floor_survey | adventurer | true | 필요 | age 20~55, min.level 3 |
| | 15 | floor_lord_hunt | adventurer | true | 필요 | age 20~58, min.level 4 |
| | 16 | legend_clash | adventurer | true | 필요 | age 20~60, min.level 5 |
| **D-2 예외** | 17 | supporter_route | **supporter** | **없음** | 필요 | `hasFamilia: true`, `familiaRole: ['member']`, age 16~60 |
| 대상 밖 | — | free_supporter_route | — | — | — | `EVENT_AREA ['surface']`(G1-가). `dungeonReach` 없음. **N3 대상이 아니다** |

- 일반 모험자 16건: 모험자 직업 AND 던전 진입 자격 AND 팔나 AND 위치다.
- D-2 예외 1건: 서포터 직업 AND 팔나 AND 소속 member AND 위치다. 비모험자 노출 불변식의 예외로 사용자가 승인했다(D-2 = (가), 게임 고유 규칙).
- N3-5 V-가의 기록 대상 6개 결과는 모두 일반 모험자 묶음(dive1·guild_advisor·encounter_goliath)에 있다. **supporter_route 에는 `reachFloor` 를 넣지 않는다.**

### 4.3 노출 보장의 연결

| 보장 | 근거 | 검사 |
|---|---|---|
| N3-a 는 사건 조건을 하나도 바꾸지 않는다 | 데이터 변경은 결과 객체의 `fx.reachFloor` 추가뿐이다 | RF-17a(정적): 17건의 `cond` 가 G1 기준선(605fdf4)과 바이트 단위로 같은지 비교 |
| 층 기록은 dungeon 사건 안에서만 생긴다 | N3-3 (가) | RF-12(정적): 비 dungeon 사건의 `reachFloor` → 실패 |
| 비모험자·팔나 미보유자 노출 집합 불변 | 기존 sync_2i §6 보호 집합 시험 | RF-17b(정적+합성): sync_2i §6 "protected 기대 노출 0 집합"과 허용 목록이 N3 전후로 같은지 확인 |
| 실제 생애에서 비모험자 기록 0(직업 이력 기준) | 기록 대상 6개 결과가 모두 모험자 사건이다 | RF-18a(실제): 48k 에서 기록이 생긴 시점의 job 이 전부 adventurer |
| N3-b 의 `floorReach` 는 조건을 더하기만 한다 | AND 결합 | RF-9b(정적, N3-b): `floorReach` 가 붙은 사건의 다른 조건 키가 N3-a 와 같은지 비교 |

## 5. 층 수치 후보와 근거 등급 (지시 4)

### 5.1 층 구분 경계

| 구분 | 조사 보고 값 | 등급 | 이 설계의 쓰임 |
|---|---|---|---|
| 상층 | 1~12 | **미확인**(QA 전달 조사 보고, 원문 권·장 미대조 — REVIEW v27 §2.2) | 기록 값의 근거로 쓰지 않는다(V-나를 고를 때만) |
| 중층 | 13~24 | 미확인(같음). 게임 지문 guild_advisor [1] 에 "중층(13~24계층)"이 이미 있다 | 같음 |
| 하층 | 25~36 | 미확인(같음) | 같음 |
| 심층 | 37 이상 | 미확인(같음) | 같음 |
| 17계층 골라이아스 · 18계층 리빌라 | 게임 지문(encounter_goliath)에 이미 있다 | **미확인**(원문 권·장 미대조). 기존 지문을 쓰는 것은 **게임 고유 규칙**이다 | V-가의 값 |

- 레벨별 권장 층을 차단 조건으로 쓰지 않는다(REVIEW v27 §2.2).
- 사건별 `min.level` 은 기존 게임 규칙으로 그대로 둔다.

### 5.2 기록 값 후보

| 안 | 대상 결과와 값 | 근거 등급 | 결과 영향(N3-a) |
|---|---|---|---|
| **V-가 권장** | 지문에 층이 **숫자로 명시된** 결과만 기록한다.<br>- dive1 [0] "1층만" → **1**<br>- guild_advisor [1] ok "중층에서 살아남아" → **13** (구간 하한)<br>- guild_advisor [1] fail "13계층에서 … 도망쳤다" → **13**<br>- encounter_goliath [0] ok "18계층 리빌라 진입" → **18**<br>- encounter_goliath [0] fail(17계층에서 중상) → **17**<br>- encounter_goliath [1] 패스 퍼레이드(17계층 조우 후 생존) → **17**<br>**총 6개 결과** | 값은 게임 자체 지문에 근거한다(**게임 고유 규칙**).<br>- 원작 일치 여부는 **미확인**<br>- guild_advisor ok 의 13 은 "중층 진입 = 13계층" **추론**이고, 경계값 자체는 미확인 | 상태만 늘고, 사건·난수·결과는 불변 |
| V-나 | V-가 + 지문에 구간 이름만 있는 결과를 **구간 하한값**으로 기록한다.<br>- mid_floor_expedition [0] ok → 13<br>- deep_floor_survey [0] ok → 25<br>- expedition [0] ok → 37<br>- dive1 [1] ok·floor_boss_upper [0] ok·purple_moth [1] ok·minotaur ok → 1 | 구간 경계가 **미확인**이므로 값도 미확인 기반이다. 하한값을 고르는 것은 **게임 고유 규칙** | 같음(불변) |
| V-다 | 결과마다 개별 정수(예: expedition ok → 50, deep_floor_survey ok → 27)를 정한다 | **게임 고유 규칙**. 원작 근거 없음 | 같음(불변) |

- 기록하지 않는 결과
  - `die` 가 있는 갈래(expedition [0] fail)는 정적 검사로 금지한다(규칙 3).
  - 층이 없는 결과도 기록하지 않는다: xenos, high_excelia, find_grimoire, floor_lord_hunt, legend_clash, daedalus_orb(크노소스는 던전 층이 아님), supporter_route.
  - routine [1] "한 계층 더"는 **상대 표기**다. 고정 정수 스키마로 표현할 수 없어 V-가·V-나 모두 기록하지 않는다. 상대 기록(`deepestFloor + 1`)은 새 스키마라서 **N3-9 로 분리**한다.
- 부상 결과(hp 감소)의 기록: 지문이 그 층에 있었다고 말할 때만 기록한다(guild_advisor fail, encounter_goliath fail·[1]). hp ≤ 0 이 되면 사망 판정이 먼저라 기록되지 않는다.

---

## 6. P4 던전 도달 구조와의 연결 (지시 5)

| P4 요소 | N3 와의 관계 |
|---|---|
| `dungeonReach`(위치 불리언: 현재 위치 orario OR 유효한 비밀 접근) | 층 기록은 dungeon 사건 결과에서만 생긴다(N3-3 (가)). 그 사건은 모두 `dungeonReach` 가 필요하므로, **기록 시점에는 항상 던전 접근 가능 위치**였다. 층 정보는 `dungeonReach` 에 넣지 않는다 |
| `reachSecret`(비밀 경로, `S.dungeonAccess` 미생성 → 실제 생애에서 항상 거짓) | 바꾸지 않는다. 비밀 경로로 들어간 경우의 층 규칙은 비밀 경로 구현 때 다시 정한다 |
| P4 이주(relocate 후속 선택, `noteFamiliaJoined`) | 이주는 `deepestFloor` 를 바꾸지 않는다. 오라리오를 떠나도 기록은 남는다. 생애 최고 기록이며 현재 능력이 아니다 |
| 이주 제안과 순서 | (가) 기록은 이주 제안(7단계) **전**이다. 같은 결과에서 기록이 먼저 끝나므로, relocate 후속 선택의 롤백 스냅숏이 기록된 값을 보존한다(RB-3, R4) |
| `floorReach`(N3-b)와 AND 결합 | 던전 사건 조건 = 팔나(`canEnterDungeon`·`flags`) AND 직업(`job`) AND 소속 역할(`familiaRole`) AND 위치(`dungeonReach`) AND 레벨(`min.level`) AND 층 자격(`floorReach`). 각각 따로 판정한다. 하나가 다른 하나를 대신하지 않는다 |
| `CHOICE_COND_KEYS` | P4 는 `dungeonReach` 를 선택지 조건에 넣지 않았다. `floorReach` 는 양쪽에 등록한다(REVIEW v27 §5.3b 규칙 7). 사건 조건과 선택지 조건이 같은 함수로 판정한다 |

---

## 7. 기존 상태·사건·사망 판정·생애 지속 불변식에 미치는 영향 (지시 6)

| 불변식 | N3-a(기록만) | N3-b(자격 키) |
|---|---|---|
| 은퇴·도피·부상·흑룡 격퇴·영웅 달성은 사망 아님 | 새 사망 경로 0. 기록은 사망 판정 **뒤**라 사망 판정을 바꾸지 않는다. 부상 결과에 기록이 붙어도 사망이 되지 않는다. hp ≤ 0 이면 기존 사망 판정이 그대로다 | 같음. 사건 후보가 줄어들 뿐 사망 판정은 같다 |
| 사망 판정 순서·조건 | 불변(1~6단계 그대로) | 불변 |
| 생애 지속(endLife 조건) | 불변 | 불변 |
| 비모험자 · 팔나 미보유자 던전 노출 금지, D-2 예외 | 노출 집합 불변(사건 조건을 바꾸지 않음). 기록 경로도 dungeon 사건 안뿐이다 | `floorReach` 는 조건을 **더할** 뿐이다. 노출을 넓히지 않는다. sync_2i §6 보호 집합 시험으로 확인한다 |
| 가족·연애·파밀리아·직업·팔나 독립 | `deepestFloor` 는 이 다섯 상태를 읽지도 쓰지도 않는다. 반대 방향도 0 | 같음(판정에서 읽는 것은 `deepestFloor` 뿐) |
| 실제/육체 나이, 종족 수명·노화 억제 | 관계없음 | 관계없음 |
| 팔나 · 능력치 5종 · 레벨업 공식 | 변경 0 | 변경 0 |
| 난수 소비 | 불변. 기록은 난수 0 이다. RNG 지점 표(rng_sites)도 불변 | 사건 후보가 바뀌면 이후 난수 흐름이 바뀐다(의도적 변경) |
| lifeDigest·기준선 | **불변 기대.** 05g·06g 바이트 동일이 통과 조건이다 | **바뀐다.** 의도적 변경으로 분리하고, 48k 전후 비교 뒤 승인을 받아야 새 기준선을 만든다 |
| 롤백 | `RBX_VALUE_FIELDS` 에 이미 등록돼 있다. 기록은 후속 선택 **밖**(chooseBody)에서 일어난다. 후속 선택 효과의 `reachFloor` 는 금지한다(N3-7) | 같음 |

---

## 7a. 롤백 계약 (QA 2)

### 7a.1 두 목록의 구분(현행 코드)

| 목록 | 위치 | 스냅숏 함수 | 복원 함수 | 복원 뒤 검증 | `deepestFloor` |
|---|---|---|---|---|---|
| `ROLLBACK_VALUE_FIELDS` | script.js:41~42 | `takeRollbackSnapshot`(44): `{has, value}` 저장 | `restoreRollbackSnapshot`(58) | 없음(대입만) | **없음** |
| `RBX_VALUE_FIELDS` | script.js:76~78(N2-1 확장) | `takeRollbackSnapshotExt`(181~183). `takeRollbackSnapshot` 안에서 불린다(55) | `restoreRollbackSnapshotExt`(229, 234: `has` 면 대입, 아니면 delete) | 있음(235: 복원 뒤 값이 다르면 `bad`, 묶음 결과 보고) | **있음**(77) |

- 역할: 두 목록 모두 "후속 선택 처리 중 예외가 나면 최상위 값 필드를 스냅숏 값으로 되돌린다"는 같은 목적이다.
- 차이: RBX 쪽은 N2-1(RB-1 (가))에서 추가된 확장 층이다. 복원 결과 검증과 보고가 있다.
- REVIEW v27 §5.3c "`ROLLBACK_VALUE_FIELDS` 에 추가" 서술은 N2-1 구현이 `RBX_VALUE_FIELDS` 에 등록하는 것으로 대체했다.
- **r2 정정:** RB-3 의 실제 등록 위치는 `RBX_VALUE_FIELDS` 다.
- 권장(N3-R): 두 목록에 중복 등록하지 않고 RBX 한 곳만 둔다. 중복하면 같은 값을 두 번 복원하고, 검증은 한쪽에서만 한다.

### 7a.2 스냅숏·복원 경로

1. 후속 선택은 `chooseBody` 7~8단계에서 만들어진다(`createFollowup` → `renderFollowup`). 이 시점의 `deepestFloor` 는 이미 N3-1 (가) 기록이 끝난 값이다.
2. 사용자가 선택하면 `chooseFollowup`(1873)이 검증한다. 이어서 1880 `takeRollbackSnapshot()` 이 기본 스냅숏을 찍고, 그 안에서 `takeRollbackSnapshotExt()` 를 부른다.
   - 여기서 `x.values.deepestFloor = { has: rbxHas(S,'deepestFloor'), value: S.deepestFloor }` 로 저장된다.
3. 1882 `resolve` 실행 중 예외가 나면 1889 `restoreRollbackSnapshot(rb)` → 1891 `restoreRollbackSnapshotExt(rb.ext)` 순서로 복원한다.
   - 234: `deepestFloor` 를 저장값으로 대입한다(없었으면 delete).
   - 235: 복원 결과를 검증한다.
   - 그 뒤 정지(halt)하고 원래 예외를 다시 던진다.
4. 예외가 없으면 복원하지 않는다.

### 7a.3 RB-3 의 두 부분

| 부분 | 내용 | 보장 방법 |
|---|---|---|
| ① 진입 전 확정값 보존 | 후속 선택 진입 **전**(`chooseBody` 생존 경로)에 기록된 값은 롤백해도 사라지지 않는다 | 스냅숏(2)이 기록(N3-1 (가)) **뒤**에 찍힌다. 그래서 확정값이 스냅숏 값 자체다. 롤백은 그 값으로 돌아간다 |
| ② 처리 중 변경의 원자적 복원 | 후속 선택 처리(`resolve`) **중** `deepestFloor` 가 바뀐 뒤 예외가 나면 진입 시점 값으로 돌아간다 | RBX 복원(234)과 검증(235). N2-1 의 원자 롤백 계약(RB-1 (가))에 묶여 다른 필드와 함께 복원한다 |

### 7a.4 정책과 정적 차단

- 정책: **후속 선택 처리 중에는 `deepestFloor` 를 바꾸지 않는다**(N3-7 (가)). ②는 정책 위반이나 장래 경로에 대비한 방어다.
- 정적 차단(§8)
  - S5: `FOLLOWUP_KINDS` 와 그 하위, 후속 선택이 `apply` 에 넘기는 효과 데이터에 `reachFloor` 키가 있으면 실패
  - S7: `deepestFloor` 에 대입하는 소스는 `recordReachFloor` 와 `startLife` 초기화 두 곳뿐이어야 한다. 롤백 복원 코드는 `RBX_VALUE_FIELDS` 순회라 문자열 대입이 아니다
- 기록 함수는 후속 선택 안에서 불리지 않는다. `chooseFollowup` 은 `chooseBody` 를 부르지 않는다. RF-16c 로 확인한다.

## 8. 정적 차단(허용 경로·die 조합) — REVIEW v27 §5.3c R5~R7 확장 (QA 1)

허용 경로(정확히 세 패턴. N3-3 (가)면 dungeon 사건만)

| 경로 | 조건 |
|---|---|
| ① `EVENTS[i].choices[j].fx.reachFloor` | 그 선택지에 `chance` 가 **없다** |
| ② `EVENTS[i].choices[j].chance.ok.fx.reachFloor` | — |
| ③ `EVENTS[i].choices[j].chance.fail.fx.reachFloor` | — |

die 조합 검사 계약(실패 조건, 하나라도 맞으면 정적 검사 실패)

| # | 실패 조건 | 이유 |
|---|---|---|
| S1 | 같은 갈래에 `reachFloor` 와 `die` 가 함께 있다: ①의 `ch.fx.die`, ②의 `ok.fx.die`, ③의 `fail.fx.die` | 사망 결과에는 기록하지 않는다(B1). 구조적으로도 기록되지 않지만 데이터 의도를 막는다 |
| S2 | 같은 갈래 객체의 `fx` 밖에 `die` 키가 있다(`ch.die`, `ok.die`, `fail.die`)인데 그 갈래에 `reachFloor` 가 있다 | 엔진은 `fx` 밖 `die` 를 읽지 않는다. 데이터 의도가 모호하므로 금지한다. 현재 이런 데이터는 0건이다 |
| S3 | `chance` 가 있는 선택지의 상위 `ch.fx` 에 `reachFloor` 가 있다 | 엔진이 상위 `fx` 를 읽지 않으므로 효과가 없는 데이터다(① 의 조건 위반) |
| S4 | 다른 갈래의 `die` 는 막지 않는다. 예: `ok.fx.reachFloor` + `fail.fx.die` 는 **허용** | 갈래가 다르면 결과가 다르다(B1 은 fail 갈래에만 해당) |
| S5 | 허용 경로 밖의 `reachFloor`. 예: EVENTS 안의 다른 위치, `fx` 안의 중첩 객체 | 기록 경로 한정 |
| S5b | 다른 데이터 루트의 `reachFloor`: `MODS` 전체, `gachaData` 전체, `FAMILIA_BIAS`, `EVENT_AREA`, `FOLLOWUP_KINDS` 와 후속 효과 | 기록 경로 한정 |
| S6 | N3-3 (가): `EVENT_AREA[e.id]` 에 `'dungeon'` 이 없는 사건의 `reachFloor` | 비모험자 경로 차단 |
| S7 | 소스: 문자열 `reachFloor` 는 `recordReachFloor`·정적 검사기·형식 검사 코드에만 나온다. `deepestFloor` 대입은 `recordReachFloor` 와 `startLife` 에만 있다 | 코드로 효과를 만드는 우회 차단 |

- 검사 방법은 REVIEW v27 §5.3c R6 그대로다.
  - 재귀로 훑으며 경로 문자열을 만든다.
  - 순환 참조는 방문 집합으로 막는다.
  - own 키만 보고, 접근자는 호출하지 않는다.
- 이중 방어: `applyEffects` 에는 `reachFloor` 처리 코드가 없다(R7).

## 9. 시험 설계 초안 (QA 4, 지시 7)

- 구분
  - **합성** = 시험용 상태 주입 또는 사건 데이터 사본 변형(vm 문맥, `tests/lib_f1_ctx.js` 방식)
  - **실제** = 실제 생애 실행 결과(test_runner·digest10·48k 분석 사본)
  - **정적** = 소스·데이터 검사
- 합성 시험의 통과는 실제 생애 결과로 표기하지 않는다.
- 모든 시험은 **미작성·미실행**이다. 단계 열: a = N3-a, b = N3-b.

### 9.1 RF-1~RF-13

| ID | 단계 | 구분 | 실행 함수 · 입력 상태 | 기대값 | 보호 불변식 |
|---|---|---|---|---|---|
| RF-1 | a | 합성 | `chooseBody`. 사건 사본 선택지 `fx:{reachFloor:5}`, `deepestFloor 0`, hp 100 | `deepestFloor` 5, 생애 계속 | 기록 정확성(B2) |
| RF-2 | a | 합성 | 같음, `reachFloor` 없음 | `deepestFloor` 0, 진단 0, S 의 다른 필드 차이 0 | 의도하지 않은 변경 0 |
| RF-3 | a | 합성 | `deepestFloor 18` + `reachFloor 13` | 18 유지 | 단조 증가 |
| RF-4 | a | 합성 | `reachFloor` ∈ {0, −1, 1.5, NaN, '5', 2^53, getter}. 또는 `deepestFloor` ∈ {−1, 1.5, '3', null} | 쓰기 0, S 밖 진단 1, 예외 0, "다음 해로" 생성 | fail-closed(C3·C8) |
| RF-5 | a | 정적+합성 | 정적: S1~S4 각 변이(같은 갈래 die+reachFloor → 실패, 다른 갈래 → 통과). 합성: `fx:{die:true}` 결과 | 정적 판정이 기대와 같다. 합성은 `endLife`, 기록 0 | 사망 결과 비기록(B1) |
| RF-6 | a | 합성 | hp 10, `fx:{hp:-50, reachFloor:5}`, 회복 소모품 없음(B6) | 기존 사인 문구로 `endLife`, 기록 0 | 사망 판정 불변 |
| RF-6b | a | 합성 | 같음 + 회복 소모품 보유, 사용 횟수 0(소진) → 구조 불가 → `hpB ≤ 0`(B6). (r3 정정: r2 의 "회복량 < 부족분"은 현행 코드에서 일어날 수 없음) | `endLife`, 기록 0, 소모품 보유 상태 유지 | 구조 불가 시 사망 처리 불변 |
| RF-7 | a | 합성 | `hpA ≤ 0` → 구조 포션으로 `hpB > 0`(B5) | N3-2 (가)면 기록, (나)면 0 | N3-2 |
| RF-7b | a | 합성 | `0 < hpA ≤ 25` + 소모품 → 자동 사용(B3) | 기록(N3-2 선택과 무관). (다)를 고르면 0 | B3 분리 |
| RF-8 | a | 합성 | 부상 생존 결과(`hp:-30, reachFloor:13`, hp 100) | 생애 계속, `S.cause` 미설정, 기록 13 | 부상·후퇴는 사망 아님 |
| RF-9 | b | 합성 | `match`·`choiceMatch` 에 `floorReach` 경계값 n−1·n·n+1, 비정상 `deepestFloor` | 두 함수 판정이 같다. 비정상이면 거짓 | 조건 일관성, fail-closed |
| RF-9b | b | 정적 | N3-b 데이터 | `floorReach` 를 붙인 사건의 다른 조건 키가 N3-a 와 같다 | 노출 축소만 허용 |
| RF-10 | a | 실제 | rng_sites 지점 표, 사건 1건 처리의 `Math.random` 호출 수(기록 있음·없음 사본) | 지점 표 불변, 호출 수 같음 | 난수 소비 불변 |
| RF-11 | a | 실제 | 시드 20261104·777 × 3,000생애, 10구성 digest(Node·file://·inline) | G1 기준선과 바이트 동일(05g·06g) | N3-a 결과 불변 |
| RF-12 | a | 정적 | S5·S5b·S6·S7 각각의 변이 데이터·소스 | 변이마다 실패를 검출. 원본은 통과 | 기록 경로 한정 |
| RF-13 | a | 합성 | 진단 기록 함수가 던지도록 주입 / `r.fx` 접근이 던지도록 주입(C5) | 예외 미전파, `deepestFloor` 불변, 이주 제안·후속 선택·"다음 해로" 정상 | 예외 격리·진행 보장(C6) |

### 9.2 RF-14~RF-18(신설 제안, N3-T 결정 대상)

| ID | 단계 | 구분 | 실행 함수 · 입력 상태 | 기대값 | 보호 불변식 |
|---|---|---|---|---|---|
| RF-14a | a | 합성 | 이전 생애를 `deepestFloor 18` 로 끝낸 뒤 `startLife()` | 새 생애 `deepestFloor === 0`(own 데이터 속성) | 생애 간 초기화 |
| RF-14b | a | 실제 | 3,000생애 실행 중 생애 시작 시점의 값 관측(러너 집계, 출력 비교와 분리) | 전 생애 시작값 0 | 생애 간 독립(실제) |
| RF-15a | a | 합성 | `deepestFloor 13` 상태에서 각 전이 함수 실행: `noteFamiliaJoined`+relocate 이주, `leaveFamilia`, 팔나 봉인(`sealByGodReturn`)·재수여(`completeConversion`), 전직(`setJob`, 은퇴 포함), 연애·결혼 사건 처리, 가족 사건(`handleRelationEvents`) | 각 실행 뒤 `deepestFloor === 13` | 다른 상태 → 층 기록 독립 |
| RF-15b | a | 합성 | `recordReachFloor` 기록 전후의 가족(relations) · 연애(partnerId) · 파밀리아(familia·familiaHistory) · 직업(job·jobSince) · 팔나(falnaState·flags) 깊은 비교 | 차이 0 | 층 기록 → 다른 상태 독립 |
| RF-16a | a | 합성 | `chooseBody` 기록(→18) 뒤 relocate 후속 선택에서 `resolve` 예외 주입 | 롤백 뒤 `deepestFloor === 18`. RBX 보고 `rollback ok` | RB-3 ①(진입 전 확정값 보존) |
| RF-16b | a | 합성 | 후속 선택 `resolve` 안에서 `S.deepestFloor = 30` 을 쓰고 예외(시험용 패치) | 롤백 뒤 진입 시점 값, 235 검증 통과 | RB-3 ②(처리 중 변경 원자 복원) |
| RF-16c | a | 정적 | `chooseFollowup`·`FOLLOWUP_KINDS` 소스 | `recordReachFloor`·`chooseBody` 호출 0, `deepestFloor` 대입 0(S7) | 후속 선택 중 변경 금지(N3-7) |
| RF-17a | a | 정적 | dungeon 17건 `cond` 를 G1 기준선(605fdf4)과 비교 | 바이트 동일 | N3-a 노출 불변 |
| RF-17b | a | 정적+합성 | sync_2i §6: protected 기대 노출 0 집합(던전 16 + wargame + neglect + supporter_route)과 허용 목록 | N3 전후 같음 | 비모험자·팔나 미보유자 노출 차단 |
| RF-17c | a | 합성 | 상태 조합(job ∈ 서포터·비모험 직업, 팔나 none·sealed·unbound, 소속 없음·비 member)에서 17건 후보 판정 | 일반 16건 거짓. supporter_route 는 서포터 + 팔나 active + member 일 때만 참(D-2) | D-2 예외 범위 고정 |
| RF-18a | a | 실제(분석 사본) | 48k(16구성 × 3,000)에서 기록 이벤트마다 그 시점의 job · 팔나 상태 · 사건 id 를 집계 | 기록 시점 job 전부 adventurer, 팔나 보유. 생애 끝 `deepestFloor` 분포 제출 | 실제 생애 비모험자 기록 0 |
| RF-18b | b | 실제(분석 사본) | N3-b 전후 같은 조건 48k 비교: 사건별 발생 수, 사망 원인 3종, 던전 사건 총수, 레벨 분포, `deepestFloor` 분포, 비모험자 던전 노출 0 | 차이를 의도적 변경으로 보고한다. 불변식 위반 0. 기준선 갱신은 사용자 승인 뒤 | N3-b 결과 변화의 분리·승인 절차 |

- RF-14b·RF-18a 는 분석 사본(러너 사본)에서 집계한다. test_runner 원본의 출력은 바꾸지 않는다. 그래야 RF-11 의 바이트 비교가 유지된다.

## 10. 단계 계획(권장, 승인 대상)

| 단계 | 내용 | 결과 영향 | 게이트 |
|---|---|---|---|
| N3-a | `S.deepestFloor` · `recordReachFloor` · 정적 검사 · V-가 데이터 6개 결과 · 단계 a 시험(RF-1~RF-8, RF-10~RF-18a) | 불변(05g·06g 동일) | N3-1 · N3-2 · N3-3 · N3-4 · N3-5 · N3-7 · N3-8 결정 + 이 설계 QA |
| N3-b | `floorReach` 조건 키 등록, 대상 사건 지정, 단계 b 시험(RF-9·RF-9b·RF-18b) | 변경(48k 전후 비교, 기준선 갱신 승인) | N3-a 완료 + N3-6 결정(판정 규칙·대상 사건·값) + 별도 설계 |

- N3-b 를 미루는 이유
  - V-가에서는 층 기록을 얻는 결과가 6개뿐이다.
  - 그래서 `floorReach` 를 걸면 사건이 대부분의 생애에서 사라질 수 있다.
  - N3-a 의 실제 분포(RF-18)를 본 뒤 값을 정하는 것이 안전하다.

---

## 11. 남은 위험

- V-가 기록 대상이 적다. 대부분 생애의 `deepestFloor` 가 0 이나 1 일 수 있다. N3-a 만으로는 플레이 변화가 없다(의도).
- 경계·층 번호는 원작 근거가 미확인이다. 원작 조사(N3-10)를 하면 Gemini 결과를 출처 검증 뒤에만 반영한다.
- 상대 기록(routine "한 계층 더")과 원정 다년 상태(`S.expedition`)는 범위 밖이다.

---

## 12. 권장안별 채택 근거 (사용자 요청)

| 항목 | 권장 | 왜 이 안인가 | 다른 안을 고르지 않은 이유 |
|---|---|---|---|
| N3-1 기록 위치 | (가) 사망 판정 직후 | ① 사망 판정을 통과하지 못한 결과는 코드 흐름상 이 지점에 오지 않는다. "사망 결과는 기록하지 않는다"가 검사가 아니라 **구조**로 보장된다<br>② 사망 판정 순서·난수를 건드리지 않아 N3-a 결과 불변(05g·06g)을 지킬 수 있다<br>③ 후속 선택 스냅숏보다 앞이라 RB-3 ①이 자동으로 성립한다 | (나)는 사망 경로에 되돌리기가 새로 생긴다. 실패하면 사망 생애에 기록이 남는다. (다)는 원칙 위반이다 |
| N3-2 구조 포션 | (가) 생존이면 기록 | ① 기록 규칙의 입력이 "6단계를 통과했는가" 하나라서 계약이 가장 단순하다<br>② 구조 포션은 hp 1~25 에서도 발동한다(B3). "포션을 썼다"로 거르면 지문과 무관한 이유로 기록이 빠진다<br>③ 살아 돌아왔다면 그 층에 갔던 사실은 그대로다 | (나)는 `hpA` 보관과 새 게임 고유 규칙이 필요하다. (다)는 B3 까지 잘못 거른다 |
| N3-3 범위 | (가) dungeon 17건 | ① 층 기록이 기존 던전 사건 조건(팔나·직업·위치·D-2)을 통과한 사람에게만 생긴다. 비모험자 노출 금지와 같은 경계를 쓴다<br>② 정적 검사가 "dungeon 밖이면 실패"로 단순해진다 | (나)는 지상 사건 하나로 비모험자가 층 기록을 얻을 수 있게 된다. 불변식 취지와 어긋난다 |
| N3-4 단계 분리 | (가) a → b | ① a 는 결과 불변이라 바이트 비교로 정확히 검증된다. 결과 변경(b)과 섞이면 결함과 의도를 구분할 수 없다<br>② V-가 기록 대상이 6개뿐이다. 바로 자격 조건을 걸면 사건이 대부분의 생애에서 사라질 수 있다. a 의 실제 분포(RF-18a)를 보고 b 값을 정하는 편이 안전하다<br>③ 사용자 원칙 "결과가 바뀌는 변경은 의도적 변경으로 분리"와 같다 | (나)는 한 번에 결과가 바뀌어 원인 분리가 어렵다 |
| N3-5 층 수치 | V-가 지문 명시 6개 | ① 게임 지문에 이미 적힌 층 번호만 쓴다. **새 수치를 만들지 않는다**<br>② 원작 근거가 미확인인 구간 경계를 기록 값에 쓰지 않는다. 등급 위험이 가장 적다 | V-나는 미확인 경계(25·37 등)를 값으로 쓴다. V-다는 근거 없는 임의 수치다. 둘 다 원작 조사(N3-10) 뒤에 검토하는 편이 낫다 |
| N3-7 후속 효과 금지 | (가) 금지 | ① 기록 경로를 `chooseBody` 한 곳으로 묶으면 롤백 소유가 명확하다(RB-3 ②는 방어로만 남음)<br>② 후속 선택은 이주·전직 같은 지상 결정이라 층 도달과 관계가 없다 | (나)는 후속 선택 안의 기록·롤백 상호작용을 새로 설계해야 한다 |
| N3-8 표시 | (가) 표시 안 함 | ① a 단계를 결과 불변 + 화면 불변으로 유지한다. Chromium 출력 비교도 그대로 쓸 수 있다<br>② 표시 문구·위치는 플레이 경험 결정이라 별도로 정하는 편이 낫다 | (나)·(다)는 UI·연표·메타데이터 범위가 늘어 a 의 검증 범위가 커진다 |
| N3-T 시험 신설 | (가) RF-14~RF-18 | QA 가 요구한 다섯 영역이 RF-1~RF-13 에 없다: 생애 간 초기화, 상태 독립, 후속 선택 롤백, 노출 차단, 48k 비교 | (나)는 그 영역을 시험 없이 남긴다 |
| N3-R 롤백 등록 위치 | RBX 단일 | 이미 RBX 에 등록돼 있고 검증(235)이 있다. 중복 등록은 복원을 두 번 하면서 검증은 한쪽만 한다 | `ROLLBACK_VALUE_FIELDS` 추가는 REVIEW v27 문구를 따르지만 현행 구조와 중복된다 |
