# D-9 개종 1년 규칙 — 48,000생애 관측 계획 r2 (2026-12-02)

- 짝 문서: `D-CONVERSION_1Y_r2.md`(설계). r1 은 보존(diff `D-CONVERSION_1Y_OBS_PLAN_r1_to_r2.diff`).
- 실행 승인: 사용자 2026-12-02 C1Y-7 가(DECISION_LOG v42). 이 계획대로 실행했다 — 결과는 `logs/v178_conv1y/CONV1Y_OBS_REPORT.md`.
- r2 변경: 이전 D-9 QA 참고 4건을 §7 에 정의로 반영했다(M-5 중복 집계 · Q-4 시도 대응 · Q-2 경로 대응 · E-3 롤백 기록). Q-6 판정을 tr 로그 바이트 동일로 강화했다. 관측 자료 2 의 입구 정의를 §7.1 로 바꿨다.
- 목적: 현행 게임 규칙 그대로, 실제 생애에서 개종이 언제 · 몇 번 · 얼마 간격으로 일어나는지, 1년 안 재개종이 시도 · 성공 가능한 상태가 몇 번 생기는지 잰다.

## 1. 방법 — 읽기 전용 분석 사본

| 항목 | 내용 |
|---|---|
| 대상 | 커밋 079860b 의 `git archive` 깨끗한 사본(게임 파일 = 기준선 40a7c7a) |
| 분석 사본 | 깨끗한 사본을 복사한 뒤 **분석 사본에서만** 관측 줄을 붙인다(저장소 게임 파일은 그대로). 기존 d6_cmp_copy · n4c_cmp_copy 와 같은 방식(정확 일치 패치, 일치 실패면 중단) |
| 관측 자료 1 | 생애 끝에 `S.falnaTransitions` 전체를 읽어 생애 기록(life dump)에 넣는다: age · from · to · cause · holderFrom · holderTo · reason · mode · eventId |
| 관측 자료 2 | 개종 시도 입구 4곳에서 **S 밖** 배열 `__convObs` 에 한 줄씩 넣는다: `applyGodReturn('regrant')` 진입, `rollFamiliaBody` 의 모드 판정(모드가 legacy_rejoin · legacy_sealed_join · legacy_rebind 일 때), `applyRecruit` 진입(상태가 unbound · sealed 일 때), `completeConversion` 진입. 기록 내용: S.age · 상태 · 모드 · 결과(허용/거부) · 사건 id |
| 관측 자료 3 | 생애 끝 요약: 종족 id · 생애 끝 실제 나이 · 육체 나이 · 최고 레벨 · 생애 끝 상태 · 직업 |
| 쓰기 · 난수 | **S 쓰기 0 · 난수 0.** 관측 줄은 S 의 값을 읽어 복사만 하고, 난수 함수를 부르지 않는다. 배열 원소는 원시값만 복사(참조 공유 없음) |
| 생애 격리 | `__convObs` 는 생애 시작(startLife 직후)마다 새 배열로 바꾼다. 생애 끝에 생애 기록으로 옮긴 뒤 비운다. 생애 시작 때 비어 있지 않으면 관측 오류로 센다 |
| 유효성 판정 | **r2:** 분석 사본의 16구성 tr 로그(`tr_*.log`, lifeDigest · rngCallDigest · 모든 집계 포함)가 기준선 40a7c7a 48k 의 같은 파일과 **SHA-256 이 16/16 같아야** 관측이 유효하다(r1 의 digest 비교보다 강함. 079860b 와 40a7c7a 는 게임 · 시험 러너 파일이 같다 — `git diff --stat 40a7c7a 079860b` 는 tests/p1_verify.sh 만). 하나라도 다르면 관측 무효 |

## 2. 실행 조건

| 항목 | 값 |
|---|---|
| 구성 | 시드 20261104 · 777 · 314159 · 8675309 × 모드 physical · calendar · off · newborn_parent_familia × SIM_RUNS=3000 = 16구성 48,000생애(기준선과 같은 구성표) |
| 명령 | `node <도구>/conv1y_obs_copy.js <저장소> 079860b <분석 사본>` → `MAX_PARALLEL=3 SIM_LIFE_DUMP=1 node logs/v178_f1/tools/run48k.js <분석 사본> <출력>` → `node <도구>/conv1y_obs_tally.js <출력> <기준선 48k SHA 목록> <보고 md>` |
| 도구 위치 | `logs/v178_conv1y/tools/`(게임 · 시험 코드 아님) |
| 기록 | 실행 환경(node 판 · OS · CPU 수), 시작 · 끝 시각, 구성별 종료 코드 · 완주 수(completed) · 불변식 결과, 산출물 SHA-256 |

## 3. 관측 지표

| 번호 | 지표 | 정의 |
|---|---|---|
| M-1 | 개종이 일어난 생애 수 | 개종 성공 전이(설계 §2.1, P-1 ~ P-4)가 1건 이상인 생애 |
| M-2 | 개종 횟수 분포 | 생애당 개종 성공 0 · 1 · 2 · 3+ 건 |
| M-3 | 개종 시각 | 개종 성공 전이의 실제 나이(S.age) 분포. 육체 나이는 따로 적는다 |
| M-4 | 경로별 개종 | P-1(regrant) · P-2(legacy_rejoin) · P-3(sealed → active 입단) · P-4(legacy_auto_convert) 건수 |
| M-5 | 1년 안 재개종 시도 | 직전 개종 성공 L 이 있고 `S.age − L < 1` 인 시점에 개종 시도 입구(관측 자료 2)에 도달한 횟수 |
| M-6 | 1년 안 재개종 성공 | M-5 가운데 실제 성공(전이 기록)한 횟수 = 1년 규칙을 넣으면 막힐 사례 |
| M-7 | 1년 초과 재개종 | `S.age − L ≥ 1` 인 재개종 성공 횟수와 간격(년) 분포 |
| M-8 | 강제 승천 · 봉인 | active → sealed:god_returned 건수, 그 뒤 재수여 성공 · 봉인 유지(seal) · 재수여 실패 건수 |
| M-9 | 신의 귀환 뒤 재수여의 앞뒤 | 재수여(P-1) 앞 1년 안에 다른 개종이 있었던 생애 · 뒤 1년 안에 다른 개종이 있었던 생애(C1Y-4 판단 자료) |
| M-10 | 분포 | M-1 · M-5 · M-6 을 종족 · 개종 시 실제 나이(10세 단위) · 시도 직전 상태(unbound/sealed/active) · 모드별로 나눈다 |
| M-11 | 기준점 비교 | 기준점을 "개종만"(C1Y-2 가)과 "개종 + 최초 수여"(C1Y-2 나)로 바꿔 M-5 · M-6 을 다시 센다 |
| M-12 | 계산 경계 비교 | `S.age − L < 1`(C1Y-3 가)과 `< 2`(C1Y-3 나)로 M-6 을 다시 센다 |

- 모든 비율 · 기준은 게임 고유 관측값이다(원작 수치 아님).
- 실제 생애 관측만 쓴다. 시험용 합성 상태 주입은 이 관측에 없다.

## 4. 집계 검사(누락 · 중복 · 오류)

| 번호 | 검사 | 통과 조건 |
|---|---|---|
| Q-1 | 생애 수 | 구성마다 생애 기록 3,000건, 합 48,000. 생애 번호 중복 0 |
| Q-2 | 전이 합 대조 | 생애 기록의 전이를 경로별로 더한 값 = 러너가 따로 집계한 `transitionsByPath`(구성별)와 같다 |
| Q-3 | 전이 중복 | 한 생애 안에서 (age · from · to · cause · holderTo · 순번) 같은 기록 중복 0 |
| Q-4 | 시도 · 성공 대응 | 개종 성공 전이마다 같은 나이의 시도 기록이 1건 이상 있다(없으면 관측 누락) |
| Q-5 | 생애 격리 | 생애 시작 때 `__convObs` 길이 0 이 48,000/48,000 |
| Q-6 | 비간섭 | 분석 사본 lifeDigest · rngCallDigest = 깨끗한 사본 16/16(§1) |
| Q-7 | 나이 구분 | 전이 age 가 정수이고 생애 끝 실제 나이 이하다. 육체 나이와 섞이지 않는다 |
| Q-8 | 불변식 | 구성별 invariantFailures [] · exit 0 · completed 3000 |

- 하나라도 통과하지 못하면 관측 결과를 쓰지 않고 원인을 먼저 보고한다.

## 5. 보고 형식(관측 결과 보고서)

1. 실행 기록: 명령 · 도구 SHA · 분석 사본 패치 목록 · 환경 · 시각 · 구성별 exit · completed · 불변식
2. 유효성: Q-1 ~ Q-8 표(통과/실패와 값)
3. 지표 M-1 ~ M-12 표. 0 인 칸도 0 으로 적는다
4. 해석: 1년 규칙을 넣으면 막힐 사례(M-6)의 수와 성격, 결과가 바뀔 가능성(구현 뒤 48k 로 다시 확인한다는 단서)
5. 미실행 · 한계: 예) 롤백 경로는 정상 생애에서 일어나지 않아 관측되지 않는다(합성 시험 대상)
6. 첨부: 생애 기록 SHA 목록(생애 기록 JSON 자체는 크기 때문에 저장소 밖), 집계 md

## 6. 이 계획에서 바꾸지 않는 것

- 저장소의 게임 코드 · 데이터 · 시험 · 기준선. 분석 사본은 scratchpad(저장소 밖)에 만든다. 저장소에는 도구 · 집계 · 보고만 남긴다.

## 7. r2 추가 — 이전 QA 참고 4건의 처리

### 7.1 논리적 시도 하나 = 1건(M-5 중복 집계) — 1회차 정의(입구 깊이). **2회차에서 §7.6 으로 바꿨다**

- 감싸개 입구: `applyGodReturn` · `completeConversion` · `applyRecruit` · `rollFamiliaBody`. 입구마다 깊이 계수(`__CO.depth`)를 올리고 `finally` 에서 내린다.
- **깊이 0 에서 들어온 관련 입구만 시도를 연다.** 그 안에서 불린 다른 입구(예: applyGodReturn → completeConversion, applyRecruit → rollFamilia → rollFamiliaBody)는 같은 시도의 `path` 에 이어 적고 새 시도를 만들지 않는다.
- "관련 입구" 판정(입구 진입 때 S 를 읽기만):

| 입구 | 시도로 보는 조건 |
|---|---|
| applyGodReturn | 인자 'regrant'(P-1). 'seal' 은 시도가 아니며 호출 수만 센다(M-8) |
| completeConversion | 항상(현행 호출자는 applyGodReturn 뿐이라 단독 시도는 0 예상) |
| applyRecruit | 진입 때 `S.falnaState` 가 unbound · sealed |
| rollFamiliaBody | 모드 legacy_rejoin · legacy_sealed_join · legacy_rebind, 또는 모드 initial_join 이면서 상태 active(현행 가드가 거부하는 다른 파밀리아 입단 시도), 또는 모드 없음이면서 unbound · sealed |

- 시도 기록: id(생애 사이에도 겹치지 않는 일련번호) · 나이 · 육체 나이 · 입구 · 모드 · 진입 상태 · holder · 소속 · 사건 id · 진입 때 전이 수(len0) · 끝날 때 전이 수(len1) · 예외 여부 · 경로(path).
- M-5 는 이 시도 기록 수로 센다. 같은 시도 안 입구 수는 세지 않는다.

### 7.2 성공 전이 ↔ 시도 id(Q-4)

- `pushFalnaTransition` 감싸개가 전이 1건마다 S 밖 표지 `{ i: 전이 순번, att: 지금 열린 시도 id 또는 null, pa: 육체 나이 }` 를 남긴다.
- Q-4 통과 조건(r2): ① 개종 성공 전이(P-1 ~ P-4)마다 표지의 att 가 null 이 아니고, 같은 생애 시도 기록에 그 id 가 있다 ② 롤백이 없던 생애에서 표지 수 = 전이 수 ③ 한 시도에 개종 성공 2건 이상 0. r1 의 "같은 나이 시도 1건 이상"보다 엄격하다.

### 7.3 전이 → 경로 대응표(Q-2)

- 원인(cause) 이름만으로 정하지 않고, 전이 기록의 from → to 와 holder 변화로 정한다.

| 조건 | 분류 |
|---|---|
| cause = rejected | REJ(거부 기록, 상태 변화 없음) |
| cause 가 recovered_ · unclassified | RECOVERED(따로 센다) |
| none → active | G 최초 수여(개종 아님) |
| sealed → active, cause regrant | P-1 |
| sealed → active, 다른 cause(legacy_sealed_join · grant 등) | P-3(`sealed->active:grant` 도 P-3) |
| unbound → active(cause 무관, grant 포함) | P-2 |
| active → active, holderFrom ≠ holderTo | P-4 |
| active → active, holder 같음 | SAME |
| → sealed | SEAL · active → unbound LEAVE · 나머지 OTHER |

- Q-2 통과 조건: 생애 기록 전이를 러너 키(`from->to:cause`)로 더한 값이 러너 `transitionsByPath` 와 구성 16/16 같다. 보고서에 키 → 분류 표를 싣는다.

### 7.4 롤백 기록(E-3)

- 사실(설계 r2 정정): RB-1 확장 롤백은 `falnaTransitions` 를 스냅숏 목록으로 되돌린다. 복원 실패면 정지(progressHalted)되어 뒤 입구가 모두 막힌다.
- 관측: `takeRollbackSnapshotExt` · `restoreRollbackSnapshotExt` 감싸개가 스냅숏 때 전이 수, 복원 전 · 뒤 전이 수, 복원 결과(rollback)를 S 밖에 적는다.
- 기대: 실제 생애에서 복원 0. 복원이 있으면 그 생애는 Q-4 ② 에서 빼고 "롤백 영향 생애"로 따로 적는다.

### 7.5 하네스 자체 시험(합성 상태) 분리

- 러너는 생애 반복 전에 자체 단위 시험을 돌린다(합성 상태). 그때 감싸개가 남긴 관측은 `__CO_preLoop()` 가 지우고 수만 따로 적는다(보고서 §4). 실제 생애 집계에 섞지 않는다.

### 7.6 실행 중 개정(r2.1) — 시도 단위 = 가장 바깥 동기화 범위

- 1회차(§7.1 정의) 결과: Q-4 **실패**. 개종 성공 690 중 688 만 시도 id 에 대응했고 2건(P-2 1 · P-3 1)이 미대응이었다. 계획 §4 에 따라 1회차 결과는 쓰지 않는다(기록은 `logs/v178_conv1y/run1_*` 에 보존).
- 원인(코드 확인):
  - 상태 전이는 **가장 바깥 동기화 범위가 닫힐 때** `syncAtScopeEnd`(script.js:790~799 `withScope`)가 기록한다. 사건 효과(apply) 안에서 `applyRecruit → rollFamilia` 로 재입단하면, 입구 함수가 끝난 **뒤** apply 범위가 닫히면서 `unbound->active:legacy_rejoin` 이 쌓인다. 입구 깊이로 연 시도는 이미 닫혀 있었다.
  - `sealed->active:grant` 1건은 sealed 인물이 join 사건으로 프레이야에 입단한 같은 해(22세)에 **다른 사건**(falna_offer, 수여 카드)으로 팔나를 받은 경우다. 입구 4곳 어디도 거치지 않는다.
- 2회차 정의:
  - `withScope` 를 감싸, 게임 전역 `syncDepth` 가 0 일 때 열리는 범위(가장 바깥 범위) 하나를 시도 후보 하나로 본다. 중첩 범위 · 그 안의 입구는 같은 시도에 이어 적는다. 범위 밖에서 입구가 불리면 입구 자체를 시도로 연다(예외 경로).
  - 시도로 남기는 조건(하나라도): ① 관련 입구 호출(§7.1 표) ② 범위를 열 때 상태가 unbound · sealed 이고 범위가 checkFalna 이거나 효과 키에 falnaAccept · falnaRequest · familia · recruit · godReturn 이 있음 ③ 범위 안에서 개종 전이(unbound/sealed → active, active → active holder 변경)가 기록됨.
  - 나머지 범위는 수만 센다(frames).
- 쓰기 · 난수 0, tr 로그 바이트 동일 판정은 같다.
