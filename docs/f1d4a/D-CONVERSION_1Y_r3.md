# D-9 개종 1년 규칙 설계 r3 — 구현 설계 (2026-12-02)

- r3 변경(문서만, 짝 diff `D-CONVERSION_1Y_r2_to_r3.diff`): 관측 r2 · 설계 r2 ChatGPT 1차 QA(통과, 참고 3건) 뒤 **구현 설계 §6 ~ §11 을 더했다.** §1 ~ §5 는 r2 그대로다(§4 진행 단계 줄만 갱신).
- **이 문서는 구현 착수 승인이 아니다.** §6 의 결정 R3-1 ~ R3-6 과 구현 착수는 별도 QA · 사용자 승인 뒤에 한다. C1Y-4 는 보류 그대로다.

- r2 변경(문서만, 짝 diff `D-CONVERSION_1Y_r1_to_r2.diff`): ① §1 표의 롤백 행과 §2.5 E-3 **사실 정정** — RB-1 확장 롤백은 `falnaTransitions` 도 되돌린다 ② §5 에 사용자 결정(2026-12-02, C1Y-1 ~ C1Y-7 권장안) 기록 ③ 관측 계획 짝을 r2 로 바꿈

- 승인: 사용자 2026-12-02 "D-9 가안 승인 — 개종 1년 규칙 설계 착수". **설계 · 정적 조사 · 관측 계획만.** 구현 착수 승인이 아니다.
- 구현 금지(별도 승인 전): 게임 코드(script.js 등) · 게임 데이터(data.js 등) 수정, 개종 처리 로직 변경, 개종 제한 상태 · 필드 추가, 기존 실행 경로 변경, 기준선 갱신, main 병합.
- 근거
  - 사용자 제시 U-2r(2026-12-02): 개종한 뒤 다음 개종까지 1년의 기한이 있다. 본편 6권(원작 근거, 권 · 쪽 미기재).
  - 2차 인용(일본어 위키, CANON r5 V-21 · V-22): "一度改宗を行うと最低1年間は再改宗できないとされる"(본편 6권 241 · 249쪽). 미코토가 1년 기한으로 개종한 사례.
  - 등록부 r6: C5-11 **충돌**(게임에 1년 판정 없음).
- 관측 계획: `D-CONVERSION_1Y_OBS_PLAN_r2.md`(r1 은 보존).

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
| script.js:39~42 · 75~85 · 156~183 · 232~ | 후속 선택 롤백(R1 · RB-1). **r2 정정:** 기본 스냅숏(R1, 39~42 주석)은 `falnaTransitions` 를 다루지 않지만, RB-1 확장 스냅숏은 `RBX_ARRAYS.falnaTransitions = 'own'`(83) 으로 배열 참조 · 원소 목록 · 원소 속성을 되돌린다(`rbxRestoreArray` → `rbxArrayRefill`, 166 · 151). `falnaState · falnaHolder · conversionPending` 도 RB-1 복원 대상이다. 근거 시험: tests/n2_rollback_test.js RBT-5c(후속 선택 안 재수여 뒤 예외 → `falnaTransitions` 참조 · 길이 원복, 합성 상태 · 모의 DOM, 2026-12-02 재실행 191/191). r1 의 "복원 대상이 아니다"는 39~42 주석만 읽은 잘못이다(주석 자체는 기본 스냅숏 설명이라 코드는 바꾸지 않는다) |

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
| E-3 | 후속 선택 안에서 개종 성공 뒤 예외로 RB-1 롤백 | **r2 정정.** ① 복원 성공(배열 묶음 V2 ok): 상태와 함께 `falnaTransitions` 도 스냅숏 시점 목록으로 되돌아가므로 롤백된 개종 전이는 기록에 남지 않는다. 가안(기록에서 계산)에 별도 표지가 필요 없다. ② 복원 실패 · 부분 복원: 예외 처리 첫 문장에서 `progressHalted = true`(script.js:2085)가 되고, 개종 입구 4곳(applyGodReturn · completeConversion · applyRecruit · rollFamilia)은 `haltedEntry` 로 아무것도 하지 않는다. 남은 기록이 뒤의 1년 판정에 쓰일 수 없다. ③ 정상 생애에서는 롤백이 일어나지 않을 것으로 예상하며, 관측(OBS r2 §1 E-3 기록)으로 실제 횟수를 잰다. ④ 구현 단계 시험: RBT-5c 와 같은 합성 상태로 "롤백된 개종 뒤 같은 해 재개종이 막히지 않음"을 고정한다. 나안(새 필드)이면 RBX_VALUE_FIELDS 에 넣어 함께 복원한다 |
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

1. 이 설계 + 관측 계획 제출 → ChatGPT 1차 QA — 완료(r1 통과, 참고 4건은 OBS r2 에서 처리)
2. 관측 실행 승인(읽기 전용 분석 사본, C1Y-7 가) → 관측 결과 보고 — 완료(관측 r2 QA 통과: 1년 안 재개종 시도 · 성공 0)
3-0. 구현 설계 r3(§6 ~ §11) 제출 → QA · 사용자 승인 — **지금 단계(r3)**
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

### 5.1 사용자 결정(2026-12-02, r2 추가)

- 사용자 메시지: "C1Y-1~C1Y-7은 권장 안대로 진행해 주시고 …"(ChatGPT 1차 QA 통과 뒤). 기록: DECISION_LOG v42.

| 번호 | 결정 | 비고 |
|---|---|---|
| C1Y-1 | 가: P-1 ~ P-4 전체가 개종 | P-1 의 예외 여부는 C1Y-4 |
| C1Y-2 | 가: 기준점 = 직전 개종 성공만 | 최초 수여 제외 |
| C1Y-3 | 가: `S.age − L < 1` 이면 막음 | 게임 고유 해석(연 단위 진행) |
| C1Y-4 | **보류**(권장안이 보류) | 원작 확인 전까지 관측만. 구현 승인 때 다시 결정 요청 |
| C1Y-5 | 가: 난수 전 거부 · 상태 유지 · 연표 한 줄 | 거부 기록 형식은 구현 설계에서 정한다 |
| C1Y-6 | 가: 새 필드 없이 falnaTransitions 에서 계산 | r2 E-3 정정에 따라 롤백 전이는 복원으로 빠진다 |
| C1Y-7 | 가: 48k 관측 먼저 | OBS r2 로 실행 |

- 이 결정은 **구현 착수 승인이 아니다.** 구현은 관측 결과 보고 뒤 별도 승인(§4 의 3단계)이다.

---

# 구현 설계(r3 추가)

## 6. 관측 결과가 설계에 주는 조건

- 관측 r2(`logs/v178_conv1y/CONV1Y_OBS_REPORT.md`): 48,000생애에서 개종 690(P-1 688 · P-2 1 · P-3 1 · P-4 0), 한 생애 2회 이상 0, **1년 안 재개종 시도 · 성공 0**. 이 0 은 관측 계획 r2 §7.6 의 논리적 시도 단위(가장 바깥 동기화 범위 1개 = 1건) 기준이다(QA 참고 2).
- 따라서 구현은 현재 48k 에서 **결과 불변이 예상**된다. 예상일 뿐이며, 구현 뒤 tr · digest10 · 48k 32/32 실측으로 판정한다(§10). 실측에서 하나라도 다르면 의도적 변경으로 분리하고 전후 48k 통계를 낸다.
- 관측으로 드러난 구조 두 가지를 설계에 반영한다.
  - **P-3 는 두 사건에 걸친다**: ① sealed 인물의 입단(`legacy_sealed_join`, 상태는 sealed 그대로) → ② 같은 해 또는 뒤에 수여 카드(`falna_offer` · `falna_request`)로 sealed → active:grant.
  - 재입단(P-2) 전이는 사건 효과 범위(apply)가 닫힐 때 기록되지만, **판정은 그 전에 모드 판정 자리(난수 전)** 에서 할 수 있다.

## 7. 직전 개종 시각 L 계산(C1Y-6 가, 새 필드 없음)

`lastConversionAge()` — 새 함수(S 읽기만, 난수 0). `S.falnaTransitions` 를 앞에서부터 한 번 훑는다.

| 규칙 | 내용 |
|---|---|
| 건너뜀 | cause = `rejected` 인 기록(상태 변화 없음) |
| 직전 보유 신 | 지금까지 본 마지막 `to = 'active'` 기록의 holderTo(`prevHolder`). 처음에는 null |
| 개종 성공 판정 | `to = 'active'` 이고 from ∈ {unbound, sealed, active} 이고 `prevHolder != null` 이고 `holderTo !== prevHolder` |
| 최초 수여 | none → active 는 개종 아님(C1Y-2 가). prevHolder 만 갱신 |
| 같은 신 복귀 | holderTo = prevHolder 면 개종 아님(R3-3) |
| P-1(cause regrant) | C1Y-4 처리 상수(§8.4)에 따라 시계에 넣거나 뺀다 |
| 복구 기록(recovered_*) | from · to · holder 로 위 규칙 그대로 판정(원인 이름으로 빼지 않는다) |
| 결과 | 마지막 개종 성공의 age, 없으면 null |

- `conversionBlocked()` = `L != null && S.age − L < 1`(C1Y-3 가). 실제 나이(S.age)만 쓴다. 육체 나이는 쓰지 않는다.
- 롤백(E-3): RB-1 이 `falnaTransitions` 를 되돌리므로, 롤백된 개종은 기록에 없고 L 에 들어가지 않는다. 복원 실패면 진행 정지(progressHalted)라 뒤 판정이 일어나지 않는다(설계 r2 E-3).
- 생애 격리: 생애 시작 때 `falnaTransitions = []`(script.js:1569) → L = null.

## 8. 검사 지점(경로별)

원칙: **개종 성공 전이가 생길 수 있는 마지막 결정 지점 바로 앞, 그리고 그 경로의 첫 난수보다 앞**에서 검사한다(C1Y-5 가). 늦은 지점에는 방어 검사만 둔다(§8.5).

### 8.1 P-2 탈퇴 뒤 재입단(unbound → active)

| 항목 | 명세 |
|---|---|
| 검사 위치 | `rollModeAllowed('legacy_rejoin')`(script.js:806)에 `&& !conversionBlocked()` 를 더한다. 사유를 돌려주는 짝 함수 `rollModeBlockReason(mode)`(새, 읽기만)가 `'conversion_1y'` 를 돌려준다 |
| 난수 | 0. `applyRecruit`(script.js:894)는 모드가 막히면 지원 · 후보 선택(script.js:903, 주 난수) 전에 `rollFamilia(undefined, mode)` 로 가고, `rollFamiliaBody`(script.js:1412~1415)가 후보 선택(1416) 전에 거부 기록을 남긴다. 직접 경로(scout, 889)도 같은 거부 자리로 간다 |
| 거부 기록 | 기존 거부 기록에 `reason: 'conversion_1y'` 만 더한다(1년 규칙으로 막힌 경우에만 키를 넣는다. 다른 거부 기록의 모양은 그대로) |
| 상태 | falnaState unbound · falnaHolder null · familia null · conversionPending `{ reason: 'left' }` 그대로(다음 해 재입단 가능) · 지원 기록(application.history · blocked) 추가 없음 · 소속 이력 그대로 |
| 연표 | 한 줄(§8.6 문구 W-1) |
| 바뀌지 않음 | 직업 · 가족 · 연애 · 거주지 · 위치 · 능력치 · 레벨 · 엑세리아(거부 자리가 setJob · apply 보다 앞) |

### 8.2 P-3 봉인 뒤 입단 + 수여(sealed → active) — QA 참고 1

**입단 단계와 수여 단계를 나눈다.**

| 단계 | 명세 |
|---|---|
| ① 입단 모드 판정 | `rollModeFor` 가 `legacy_sealed_join` 을 돌려주면 "개종 경로"로 본다. **입단 자체는 막지 않는다(R3-1 가).** 입단은 소속 변경일 뿐이고 팔나 상태는 sealed 그대로이기 때문이다(파밀리아 · 팔나 상태 독립 불변식). 입단 때의 기존 난수(지원 평가 · 후보 · falnaAt)는 그대로다 |
| ② 수여 직전 최종 검사 — 결정 카드 | `nextYear` 의 카드 표시 조건 두 곳(script.js:1837 · 1856)의 `falnaOfferValid()` 를 `falnaOfferReady()`(새) 로 바꾼다. `falnaOfferReady()` = `falnaOfferValid()` 이고, 지금 상태가 sealed(팔나 이력 있음)이면서 `grantWouldConvert()`(새: 소속 신 ≠ 직전 보유 신) 이고 `conversionBlocked()` 이면 **false**. none(최초 수여)은 검사하지 않는다 |
| ② 결정 카드가 막힐 때 | **카드 보류(R3-2 가).** 카드를 띄우지 않고, 수여 대기 표지(`falnaOfferPending`)는 **지우지 않는다**. 그해는 보통 해처럼 진행한다(나이 증가 · 사건 추첨 — 이것은 기존 연 진행 난수이며 개종 난수가 아니다). 다음 해 사건 표시 단계(1856)에서 다시 판정해 1년이 지났으면 카드를 띄운다. 카드 사건은 system 사건이라 횟수 · 쿨다운 소모가 없다 |
| ② 수여 직전 최종 검사 — 다시 청하기 | `falna_request`(events.js:433)는 사건 추첨 후보 거르기(script.js:1858~)에서, `conversionBlocked()` 이고 `grantWouldConvert()` 이면 **후보에서 뺀다**(R3-5 가). 막힌 상태에서만 후보 구성이 달라진다 |
| ③ 방어 검사 | `applyFalnaChoice('accept' · 'request')`(script.js:1491 · 1505 분기) 맨 앞(표지를 지우기 전)에서 같은 판정. 막히면 아무것도 바꾸지 않고 false(§8.5) |
| 거부 기록 | 카드 보류 때 전이 기록 1건: `{ from: 'sealed', to: 'active', holderFrom: null, holderTo: null, cause: 'rejected', reason: 'conversion_1y', via: 'falna_offer' }`. **같은 나이 · 같은 via 는 한 번만**(성찰 카드 복귀 등으로 같은 해 다시 판정해도 중복 기록 없음) |
| 상태 | falnaState sealed · falnaHolder null · familia(새 소속) 그대로 · falnaAt 그대로 · falnaOfferPending 그대로 · flags(falna_declined 포함) 그대로 · conversionPending 그대로 · 소속 이력 role 그대로 |
| 연표 | 같은 나이에 한 줄(W-2) |
| 바뀌지 않음 | 직업 · 가족 · 연애 · 레벨 · 능력치 · 엑세리아 · 잠재력(이월은 수여가 될 때 한 번) |

- 관측된 P-3 1건(22세 입단 → 같은 해 카드)은 직전 개종이 없어 이 규칙에 걸리지 않는다.

### 8.3 P-4 소속 중 갈아타기(active → active, holder 변경)

| 항목 | 명세 |
|---|---|
| 검사 위치 | `rollModeAllowed('legacy_rebind')`(script.js:807)에 `!conversionBlocked()` 를 더한다. 사유 `conversion_1y` |
| 난수 · 기록 · 상태 | §8.1 과 같은 거부 자리(후보 선택 전). active · holder · 소속 그대로 |
| 현황 | 사건 데이터에 `familia: 'rebind'` 가 없어 실제 생애에서 도달하지 않는다(합성 상태 시험만) |

### 8.4 P-1 신의 귀환 뒤 재수여 — C1Y-4 보류 처리

- C1Y-4 는 보류다. 그래서 동작을 **상수 하나** `CONVERSION_1Y_GOD_RETURN` 으로 나눠 두고, 구현 때의 값은 R3-4 로 정한다.

| 값 | P-1 검사 | 시계(L) |
|---|---|---|
| `'exempt_no_clock'`(C1Y-4 가) | 하지 않음 | P-1 을 L 에 넣지 않음 |
| `'exempt_clock'`(C1Y-4 나) | 하지 않음 | P-1 을 L 에 넣음 |
| `'same'`(C1Y-4 다) | `applyGodReturn`(script.js:1008)에서 봉인 · 기준 재설정(1011 ~ 1012) 뒤 · **후보 선택(1015, 주 난수) 전**에 검사. 막히면 재수여 없이 봉인만 한 것과 같은 결과(sealed, conversionPending `{ reason: 'god_returned' }` 유지)로 true 를 돌려준다. 거부 기록 1건(`reason: 'conversion_1y'`, via `god_return`) · 연표 W-3 | P-1 을 L 에 넣음 |

- 관측 M-9(P-1 앞뒤 1년 안 다른 개종 0)에 따라 세 값 모두 현재 48k 결과는 같을 것으로 예상한다(실측으로 판정).

### 8.5 늦은 지점의 방어 검사(R3-6)

| 위치 | 동작 |
|---|---|
| `completeConversion`(script.js:1024) 사전 조건 뒤 | 막힌 상태로 도달하면(정상 흐름에서는 도달 불가) `rejectFalnaTransition('active', 'conversion_1y_late')` + `syncInvariantLog.push({ kind: 'conversion_1y_late' })` → 하네스에서 불변식 실패로 드러난다. 상태 변경 0 |
| `applyFalnaChoice('accept' · 'request')` 맨 앞 | 막힌 상태면 `followupDiag('falna_choice_conversion_1y')` · 상태 · 표지 · flags 변경 0 · false. 카드 보류(§8.2)가 있어 정상 흐름에서는 도달하지 않는다(직접 호출 · 합성 상태 시험 대상) |
| `checkFalnaBody`(script.js:1465) | 검사를 넣지 않는다. 호출자가 applyFalnaChoice 뿐이고(script.js:1495 · 1509) 위에서 막힌다. 새 호출자가 생기면 §9 정적 시험이 실패한다 |

### 8.6 연표 문구(게임 고유 문안, 원작 인용 아님)

| 번호 | 경우 | 문구(안) |
|---|---|---|
| W-1 | P-2 · P-4 거부 | "개종한 지 아직 1년이 지나지 않아, 다른 신의 권속이 될 수 없었다." |
| W-2 | P-3 카드 보류 | "새 주신은 개종 뒤 1년이 지나야 팔나를 새길 수 있다며 때를 기다리자고 했다." |
| W-3 | P-1 거부(`'same'` 일 때만) | "개종한 지 1년이 지나지 않아 새 주신의 팔나를 받지 못하고 봉인된 채 남았다." |

- 근거 등급: 1년 기한 자체 = 사용자 제시(본편 6권) + 2차 인용(일본어 위키 본편 6권 241 · 249쪽, 원문 대조 전 미확인). 같은 나이 해 판정(C1Y-3) · 카드 보류 · 문구 = 게임 고유.

### 8.7 바꾸지 않는 것

- 팔나 · 능력치 5종 · 레벨업 공식, 위업 구조, 엑세리아 · 잠재력 처리(N2 · N2-3c).
- 탈퇴(drop_familia) · 봉인 경로 · 최초 수여 경로 · 신생아 대조군(none → active 만 있음).
- 사망 판정 · 생애 끝 판정(은퇴 · 도피 · 부상 · 흑룡 격퇴 · 영웅은 사망 아님 그대로).
- 비모험자 던전 사건 비노출(falna_offer · falna_request 지역은 surface 그대로, events.js:103).
- 새 S 필드 0(C1Y-6 가). RB-1 복원 목록 · 생애 초기화 · 측정 사본(measure/) 변경 0.

## 9. 향후 개종 경로 등록(QA 참고 3)

- **정적 시험 CY-S**: 게임 코드에서 아래 함수의 호출자 목록을 고정한다. 새 호출자가 생기면 실패해 1년 검사 연결을 다시 확인하게 한다.
  - `completeConversion`(현재 applyGodReturn 1곳), `checkFalna`(applyFalnaChoice 2곳), `rollFamilia`(applyRecruit 3곳 · applyEffects 1곳 · startLife 신생아 1곳), `pushFalnaTransition` 에서 `to: 'active'` 를 쓰는 자리.
- **관측 재사용**: P3 · N1 등에서 입단 · 이주 · 자발적 개종 사건을 넣을 때마다 `logs/v178_conv1y/tools/` 관측을 다시 돌려 M-1 ~ M-12 를 갱신한다(각 단계 설계에 "D-9 관측 재실행" 항목을 넣는다).
- 경로 대응표(관측 계획 r2 §7.3)를 시험 CY-1 의 기대값과 같은 표로 쓴다.

## 10. 시험 계획(구현 승인 뒤)

| 번호 | 내용 | 유형 |
|---|---|---|
| CY-1 | `lastConversionAge` 표: 최초 수여 무시 · rejected 무시 · 같은 신 복귀 무시 · P-1 상수 3값 · 복구 기록 · 빈 기록 | 합성 상태(전이 기록 주입) |
| CY-2 | P-2 같은 해 거부 → 거부 기록 reason · 난수 호출 수 변화 0 · §8.1 상태 목록 불변 · 연표 1줄 · 다음 해 허용 | 합성 상태 |
| CY-3 | P-3: 입단 허용 → 카드 보류(표지 유지 · 기록 1건 · 연표 1줄) → 다음 해 카드 표시 → 수여 | 합성 상태 |
| CY-3d | 같은 해 두 번 판정(성찰 복귀 경로)에도 거부 기록 · 연표 1건 | 합성 상태 |
| CY-4 | `applyFalnaChoice` 직접 호출 방어(accept · request): 상태 · 표지 · flags 불변 | 합성 상태 |
| CY-5 | 막힌 상태에서 `falna_request` 후보 제외, 안 막힌 상태에서 후보 포함 | 합성 상태 |
| CY-6 | P-1 상수 3값 각각(`'same'` 은 후보 선택 전 거부 · 난수 0) | 합성 상태(상수는 시험에서만 바꿈) |
| CY-7 | P-4 rebind 거부 | 합성 상태 |
| CY-8 | E-3: 후속 선택 안 개종 → 예외 롤백 → 같은 해 개종 허용 | 합성 상태(RBT-5c 방식) |
| CY-9 | 정지 가드 중 진입: 아무것도 안 함 | 합성 상태 |
| CY-10 | 최초 수여 · 신생아 대조군 · 비모험자는 영향 없음 | 합성 + 실제 진행 |
| CY-S | §9 호출자 목록 고정 · 변이 확인(검사 줄 제거 시 CY-2/3 실패) | 정적 |
| CY-B | 카드 보류 문구 W-2 표시 | 실제 Chromium file:// · inline 각각(상태는 합성 주입 — 실제 생애 결과로 적지 않음) |
| 회귀 | p1_verify 전체 · lifeDigest 10/10 · 시드 20261104 · 777 각 3,000생애 · 48k 32/32(깨끗한 사본) · D-9 관측 재실행(M-5 · M-6 = 0 유지) | 실제 생애 |

- 판정: 48k 와 tr 이 기준선 40a7c7a 와 같으면 **결과 불변 변경**으로 보고한다. 다르면 의도적 변경으로 분리하고 전후 48k 통계를 내며, 기준선 갱신은 승인 뒤에만 한다.
- p1_verify 에 CY 시험(정적 · 단위 · Chromium 2종)을 새 항목으로 등록한다. 기존 항목은 바꾸지 않는다. 의도적 시험 변경이 생기면 따로 표로 적는다.

## 11. 결정 요청(r3)

| 번호 | 질문 | 선택안 | 권장 |
|---|---|---|---|
| R3-1 | P-3 입단 단계 | 가: 입단 허용, 수여에서만 검사 / 나: 입단도 막음 | **가.** 입단은 소속 변경이고 팔나 상태는 그대로다(독립 불변식). 막을 대상은 새 신의 팔나를 받는 행위다(게임 고유 해석) |
| R3-2 | 수여 카드가 막힐 때 | 가: 카드 보류(표지 유지, 다음 해 다시 판정) / 나: 카드를 띄우고 "받는다"를 거부 / 다: 표지를 지움(소멸) | **가.** 사용자가 고를 수 없는 선택지를 보이지 않는다. 소멸(다)은 다시 받을 길이 falna_request 뿐이라 불리하다 |
| R3-3 | 같은 신으로 돌아오는 경우 | 가: 개종 아님(설계 §2.1 "다른 신" 그대로) / 나: 개종으로 셈 | **가.** 원작 근거 미확인 → 게임 고유로 표기 |
| R3-4 | C1Y-4 보류 중 구현 값 | 가: `'exempt_no_clock'`(현행 P-1 동작 그대로)으로 구현, 원작 확인 뒤 값만 다시 결정 / 나: C1Y-4 확정까지 구현 보류 | **가.** C1Y-4 를 정하는 것이 아니라 현행을 유지하는 값이다. 값을 바꿀 때는 결과 변경 여부를 다시 실측한다 |
| R3-5 | 다시 청하기(falna_request)가 막힐 때 | 가: 사건 후보에서 제외 / 나: 사건을 띄우고 선택 뒤 거부 | **가** |
| R3-6 | 늦은 지점 방어 검사 | 가: §8.5 대로(감지 · 거부 · 하네스 실패) / 나: 두지 않음 | **가** |

- 승인 순서: r3 QA → R3-1 ~ R3-6 결정 · 구현 착수 승인 → 구현 · 시험 · 회귀 → (결과가 바뀌면) 48k 전후 · 기준선 승인 → main 병합. 각각 별도 승인이다.
