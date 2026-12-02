# D-9 개종 1년 규칙 설계 r1 (2026-12-02)

- 승인: 사용자 2026-12-02 "D-9 가안 승인 — 개종 1년 규칙 설계 착수". **설계 · 정적 조사 · 관측 계획만.** 구현 착수 승인이 아니다.
- 구현 금지(별도 승인 전): 게임 코드(script.js 등) · 게임 데이터(data.js 등) 수정, 개종 처리 로직 변경, 개종 제한 상태 · 필드 추가, 기존 실행 경로 변경, 기준선 갱신, main 병합.
- 근거
  - 사용자 제시 U-2r(2026-12-02): 개종한 뒤 다음 개종까지 1년의 기한이 있다. 본편 6권(원작 근거, 권 · 쪽 미기재).
  - 2차 인용(일본어 위키, CANON r5 V-21 · V-22): "一度改宗を行うと最低1年間は再改宗できないとされる"(본편 6권 241 · 249쪽). 미코토가 1년 기한으로 개종한 사례.
  - 등록부 r6: C5-11 **충돌**(게임에 1년 판정 없음).
- 관측 계획: `D-CONVERSION_1Y_OBS_PLAN_r1.md`.

## 0. 근거 등급 표기

| 내용 | 등급 |
|---|---|
| 개종 뒤 다음 개종까지 최소 1년 | 원작 확정(사용자 제시 U-2r · 본편 6권). 2차 인용 권 · 쪽은 보조 |
| 신의 귀환(강제 승천)으로 봉인된 뒤의 재수여가 1년 제한의 예외인지 | **원작 근거 미확인.** 2차 자료(등록부 r1 §C5-11 위키 서술 "신의 귀환 예외")만 있다. 사용자 결정 대상(§5 C1Y-4) |
| 1년을 실제 나이 정수 단위로 세는 방식, 막혔을 때 게임 동작, 기록 방식 | 게임 고유 규칙(제안) |

## 1. 현재 구조(정적 조사, 커밋 079860b = 게임 파일 40a7c7a 와 같음)

### 1.1 팔나 상태와 전이 기록

| 위치 | 내용 |
|---|---|
| script.js:727 `pushFalnaTransition` | 전이 1건을 `S.falnaTransitions` 에 `{ age: S.age, from, to, holderFrom, holderTo, cause, … }` 로 쌓는다. `age` 는 **실제 나이(S.age)** 다(육체 나이 S.physicalAge 와 별개) |
| script.js:728~732 `updateConversionPending` | active → unbound(탈퇴) · active → sealed(봉인)일 때 `S.conversionPending = { since: S.age, fromFamiliaId, reason }`. active 진입이면 null |
| script.js:753~767 `classifyFalnaCause` | 전이 원인 이름: grant · drop_familia · leave_and_seal · clear_falna_only · legacy_auto_convert · legacy_rejoin · legacy_sealed_join · unclassified |
| script.js:1569 | 생애 시작 때 `falnaState: 'none', falnaHolder: null, conversionPending: null, falnaTransitions: []` 로 새로 만든다(생애 간 격리) |
| script.js:39~42 · 75~79 | 후속 선택 롤백(R1 · RB-1): `falnaState · falnaHolder · conversionPending` 은 RB-1 복원 대상, **`falnaTransitions` 는 복원 대상이 아니다**(기록 전용) |

### 1.2 "이미 팔나가 있는 인물이 다른 신의 팔나를 받는" 경로

| 경로 | 함수 · 위치 | 전이 기록 | 게임에서 부르는 곳 | 1년 판정 |
|---|---|---|---|---|
| P-1 신의 귀환 뒤 재수여 | `applyGodReturn('regrant')`(script.js:1008) → `pickFamiliaCandidate`(주 난수 1회) → `completeConversion(cand, 'god_returned')`(script.js:1024) | active → sealed:god_returned, 이어서 sealed → active:regrant(같은 사건 · 같은 나이) | 사건 `god_gone`(events.js:202, `once: true`, 조건 active · 모험자 · 20~60세) 선택 "새 주신을 찾아 나선다" 성공 | 없음. 전제 조건은 개종 대기 기록 · 무소속 · unbound/sealed 뿐(script.js:1028) |
| P-2 탈퇴 뒤 재입단 | 사건 fx `recruit`/`familia:'roll'` → `rollFamilia(…, 'legacy_rejoin')`(script.js:1407) | unbound → active:legacy_rejoin | 모드 결정 `rollModeFor`(script.js:813). 가드 `rollModeAllowed('legacy_rejoin')` = unbound · 팔나 표지 · 열린 소속 없음 · 대기 사유 'left'(script.js:806) | 없음 |
| P-3 봉인 뒤 입단 | 같은 입단 경로, 모드 `legacy_sealed_join` | sealed → active(원인 이름은 fx 에 따라 legacy_sealed_join 또는 grant) | `rollModeAllowed('legacy_sealed_join')` = 가드 없음(script.js:809) | 없음 |
| P-4 소속 중 직접 갈아타기 | fx `familia:'rebind'` → `legacy_rebind` | active → active:legacy_auto_convert | **현재 사건 데이터에 `rebind` 를 쓰는 곳이 없다**(events.js 검색 0건) | 없음 |
| (제외) 최초 수여 | none → active:grant | 개종 아님 | 입단 · 결정 카드 · 신생아 대조군 | 대상 아님(사용자 지시) |

- 탈퇴 자체(active → unbound, `dropFamilia`, events.js:227 "은퇴하고 아이에게 전념한다")는 개종이 아니다. 원작에서도 주신 허락으로 프리가 되는 것은 언제든 된다(U-2 의 이 부분은 유지).
- `leaveFamilia()`(script.js:822)는 게임 흐름에 연결되지 않았다(N2 Q5 현행 유지).

### 1.3 실제 생애에서 일어나는 빈도(기존 기준선 산출물 읽기 · 새 실행 아님)

- 자료: 기준선 40a7c7a 48k 생성 때의 러너 로그 16개(`transitionsByPath`, 러너가 이미 집계하는 값). 로그 SHA 는 `logs/baseline_main_40a7c7a/48k_SHA256SUMS.txt` 와 같다(표본 확인).

| 전이 | 48,000생애 합 | 개종 해당 |
|---|---|---|
| none → active:grant | 26,242 | 아니오(최초 수여) |
| active → unbound:drop_familia | 6,474 | 아니오(탈퇴) |
| active → sealed:god_returned | 1,737 | 아니오(봉인) |
| sealed → active:regrant(P-1) | 688 | 예 |
| unbound → active:legacy_rejoin(P-2) | 1(newborn_parent_familia · 314159) | 예 |
| sealed → active:grant(P-3) | 1(newborn_parent_familia · 20261104) | 예 |

- 해석(잠정): 개종 해당 전이는 생애당 거의 1번 이하다. P-1 은 `god_gone` 이 생애당 한 번(once)이라 한 생애에 두 번 일어나지 않는다. **"1년 안 두 번째 개종"이 생길 수 있는 조합은 P-1 + P-2/P-3(합계 2건 안팎)뿐이다.** 다만 이 표는 생애별 간격을 담지 않는다. 그래서 관측(§OBS)으로 생애별 시각을 확인한 뒤 판단한다.
- 따라서 1년 규칙을 넣어도 현재 데이터에서는 결과가 거의(또는 전혀) 바뀌지 않을 가능성이 있다. **확정하지 않는다.** 관측 결과와 구현 뒤 48k 전후 비교로 잰다.

## 2. 설계안

### 2.1 정의

| 용어 | 정의(제안) |
|---|---|
| 개종(성공) | 팔나를 이미 받은 적이 있는 인물(직전 상태 unbound · sealed · active)이 **다른 신의 팔나 보유자(falnaHolder)** 로 active 가 되는 성공 전이. P-1 ~ P-4. 최초 수여(none → active)는 제외 |
| 개종 시각 | 그 성공 전이의 `age`(= S.age, 실제 나이). 육체 나이는 쓰지 않는다 |
| 개종 시도 | 개종 경로의 입구에 도달한 것: P-1 의 `applyGodReturn('regrant')` 호출, P-2 · P-3 의 입단 모드 판정(rollModeAllowed) 도달, P-4 의 rebind 판정 도달 |
| 1년 제한 | 직전 **개종 성공** 시각 L 이 있을 때, `S.age − L < 1` 이면 다음 개종을 막는다(정수 나이 · 연 단위 진행이므로 같은 나이 해 안에서만 막히고 다음 해부터 된다). C1Y-3 |

### 2.2 기록 방식(C1Y-6)

| 안 | 내용 | 장점 | 단점 |
|---|---|---|---|
| 가(권장) | **새 필드 없음.** 직전 개종 시각을 `S.falnaTransitions` 에서 계산한다(마지막 개종 성공 전이의 age) | 상태 필드 추가 0. 생애 시작 때 이미 비워진다(격리). 기존 기록과 어긋날 일이 없다 | `falnaTransitions` 는 RB-1 복원 대상이 아니다 → 후속 선택 안에서 개종했다가 예외로 롤백되면 기록만 남는다. 계산 때 "롤백된 전이"를 빼는 규칙이 필요하다(§2.5) |
| 나 | 새 필드 `S.lastConversionAge`(개종 성공 때 S.age, 없으면 null) | 읽기 쉽다 | 필드 추가(승인 필요). RB-1 복원 목록(RBX_VALUE_FIELDS)과 생애 초기화 · 시험 상태 주입 · 측정 사본에 모두 넣어야 한다 |

### 2.3 상태별 유지 · 초기화 조건(가안 기준)

| 상황 | 직전 개종 시각 L | 비고 |
|---|---|---|
| 생애 시작 | 없음 | falnaTransitions = [] |
| 최초 수여(none → active) | 바뀌지 않음(없음 그대로) | 개종 아님 |
| 개종 성공(P-1 ~ P-4) | 그 전이의 age 로 갱신 | |
| 탈퇴(active → unbound, 주신 허락 프리) | 유지 | 탈퇴는 언제든 가능. 시계는 멈추지 않는다 |
| 강제 승천 · 봉인(active → sealed:god_returned) | 유지 | 봉인 자체는 개종이 아니다 |
| 봉인 뒤 재수여(P-1) | C1Y-4 결정에 따름 | 원작 미확인 |
| 주신 변경 없이 같은 신에게 돌아오는 경우 | 현재 경로 없음(P-1 은 송환된 신을 후보에서 뺀다) | 기록만 |
| 사망 · 은퇴 · 도피 · 부상 · 흑룡 격퇴 · 영웅 | 해당 없음 | 사망 아님 불변식과 무관(개종 규칙은 생애 끝 판정을 건드리지 않는다) |

### 2.4 막혔을 때의 동작(C1Y-5)

| 안 | 내용 |
|---|---|
| 가(권장) | 개종 경로 입구에서 **난수를 쓰기 전에** 판정하고 시도를 거부한다. 상태는 그대로(unbound/sealed 와 개종 대기 기록 유지). 전이 기록에 `cause: 'rejected', reason: 'conversion_1y'` 를 남기고(기존 거부 기록 형식), 연표에 한 줄을 적는다(예: "개종한 지 1년이 지나지 않아 다른 신의 팔나를 받을 수 없었다"). 직업 · 가족 · 연애는 바꾸지 않는다 |
| 나 | 1년이 지날 때까지 대기했다가 다음 기회에 자동 개종 |

- 가에서 P-1 은 후보 선택(주 난수 1회) 전에 판정해야 한다. 그렇지 않으면 막혀도 난수가 소비된다.
- P-2 · P-3 은 기존 `applyRecruit` 가 `rollModeAllowed` 를 난수 전에 보는 구조라 같은 자리에서 판정할 수 있다.

### 2.5 경계 · 예외 조건

| 번호 | 조건 | 처리(제안) |
|---|---|---|
| E-1 | 같은 나이 해 안에서 개종 → 다시 개종 시도 | 막는다(S.age − L = 0) |
| E-2 | 다음 해(S.age − L = 1) | 허용 |
| E-3 | 후속 선택 안에서 개종 성공 뒤 예외로 RB-1 롤백 | 상태는 복원되지만 falnaTransitions 기록은 남는다. **현재 롤백 보고(lastRollbackReport, script.js:85 · 322)에는 전이 범위가 없다.** 그래서 가안을 고르면 "스냅숏 이후 추가된 전이"를 L 계산에서 뺄 표지가 필요하다(방법은 구현 설계 때 정함). 롤백은 예외 경로 전용이라 정상 생애에서는 일어나지 않는다. 합성 상태 시험으로 고정한다. 나안(새 필드)이면 RBX_VALUE_FIELDS 에 넣어 함께 복원한다 |
| E-4 | 정지(halt) 가드 중 진입 | 기존 haltedEntry 규칙대로 아무것도 하지 않는다 |
| E-5 | 시험용 합성 상태(falnaTransitions 를 직접 주입) | 실제 생애 결과와 구분해 보고한다 |
| E-6 | 신생아 대조군(newborn_parent_familia) | 최초 수여만 있으므로 대상 아님. P-2 · P-3 이 이 모드에서 관측됐으므로(§1.3) 관측은 모드별로 나눈다 |

### 2.6 바꾸지 않는 것

- 팔나 · 능력치 5종 · 레벨업 공식 · 위업 구조(불변식).
- 개종 때 엑세리아 · 잠재력 처리(N2 컨버젼 보충, N2-3c 이월). **예전 N2 의 "1년 보류 정책"(엑세리아 보류, 게임 고유, 철회)과는 다른 규칙이며 섞지 않는다.**
- 탈퇴 경로 · 봉인 경로 · 파밀리아/직업/가족/연애 독립성.
- 비모험자 던전 사건 비노출(개종 규칙은 사건 노출 조건을 바꾸지 않는다).

## 3. 구현 범위(승인 뒤에만, 가안 기준 예상)

| 파일 | 예상 변경 |
|---|---|
| script.js | 직전 개종 시각 계산 함수 1개, P-1 후보 선택 전 · P-2/P-3 모드 판정 · P-4 판정에 1년 검사, 거부 기록 · 연표 한 줄 |
| events.js · data.js | 없음(예상) |
| tests | 새 시험(정의 · 경계 E-1 ~ E-6 · 난수 전 거부 · 롤백 · 비모험자 · 생애 격리) + p1_verify 등록. 의도적 시험 변경은 구현 때 확인 |
| measure/ | 측정 사본은 바꾸지 않는다 |

- 결과가 바뀌는지는 미확정이다(§1.3). 바뀌면 의도적 변경으로 48k 전후 비교 → 새 기준선 승인. 바뀌지 않으면 결과 불변 실측(tr · digest10 · 48k 32/32)으로 판정한다.

## 4. 진행 순서와 게이트

1. 이 설계 + 관측 계획 제출 → ChatGPT 1차 QA — **지금 단계**
2. 관측 실행 승인(읽기 전용 분석 사본) → 관측 결과 보고
3. §5 결정 → 구현 승인
4. 구현 + 시험 + 회귀(lifeDigest 10/10, 두 시드 3,000생애, Chromium file:// · inline) + 48k 전후 비교
5. 결과가 바뀌면 새 기준선 승인 → main 병합(각각 별도 승인)

## 5. 사용자 결정 요청

| 번호 | 질문 | 선택안 | 권장 |
|---|---|---|---|
| C1Y-1 | 개종의 범위 | 가: §2.1 정의(팔나 경험자의 holder 변경 성공, P-1 ~ P-4) / 나: P-2 · P-4 만(자발적 개종만) | **가.** 원작 문장은 개종 일반을 말한다. P-1 은 C1Y-4 로 따로 정한다 |
| C1Y-2 | 기준점 | 가: 직전 **개종** 성공만(최초 수여 뒤 1년 안 첫 개종은 허용) / 나: 직전 개종 또는 최초 수여 | **가.** U-2r "개종 후 다음 개종까지"와 사용자 지시(최초 수여 제외)에 맞춘다 |
| C1Y-3 | 1년 계산 | 가: `S.age − L < 1` 이면 막음(같은 나이 해만) / 나: `S.age − L < 2`(만 1년을 확실히 넘기도록 한 해 더) | **가.** 게임은 연 단위 진행이라 다음 해면 1년이 지난 것으로 본다(게임 고유) |
| C1Y-4 | 신의 귀환 뒤 재수여(P-1) | 가: 제한 대상 아님 · 시계도 갱신하지 않음(예외) / 나: 제한 대상 아님 · 시계는 갱신 / 다: 일반 개종과 같음 | **결정 보류 권장.** 원작 근거 미확인(2차 자료만). 사용자가 원작을 확인할 때까지 관측만 하고, 구현 승인 때 정한다 |
| C1Y-5 | 막혔을 때 | 가: 난수 전 거부 · 상태 유지 · 연표 한 줄 / 나: 대기 후 자동 개종 | **가** |
| C1Y-6 | 기록 방식 | 가: 새 필드 없이 falnaTransitions 에서 계산(롤백 전이 제외) / 나: 새 필드 lastConversionAge | **가** |
| C1Y-7 | 관측 실행 | 가: 관측 계획(OBS r1)대로 48k 관측을 먼저 실행 / 나: 관측 없이 구현 설계로 | **가** |
