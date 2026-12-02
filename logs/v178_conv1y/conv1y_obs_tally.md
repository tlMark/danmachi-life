# D-9 개종 1년 규칙 — 48,000생애 관측 집계(현행 규칙, 결과 불변 분석 사본)

- 입력: `c1y_48k2`(분석 사본 run48k 출력), 기준선 SHA 목록 `logs/baseline_main_40a7c7a/48k_SHA256SUMS.txt`
- 모든 수는 게임 고유 관측값이다(원작 수치 아님). 실제 생애만 센다. 반복 전 하네스 자체 시험(합성 상태)이 남긴 관측은 `__CO_preLoop` 에서 지우고 따로 적는다(§4).

## 1. 유효성

| 검사 | 결과 | 값 |
|---|---|---|
| Q-1 생애 수 | 통과 | 48000 생애, 구성별 3000 · 번호 중복 0: 16/16 |
| Q-2 전이 합 = 러너 transitionsByPath | 통과 | 구성 16 중 일치 16 |
| Q-3 중복 | 통과 | 연속 같은 기록 0 · 같은 순번 표지 중복 0 |
| Q-4 성공 ↔ 시도 대응 | 통과 | 개종 성공 690 중 시도 id 대응 690 · 미대응 0 · 표지 수 ≠ 전이 수(롤백 없는 생애) 0 · 한 시도에 개종 2건 이상 0 |
| Q-5 생애 격리 | 통과 | 생애 시작 때 비어 있지 않음 0/48000 · 생애 끝 깊이 ≠ 0 0 · 열린 시도 0 |
| Q-6 비간섭(tr 로그 바이트 동일) | 통과 | 기준선 40a7c7a 와 SHA 같음 16/16 |
| Q-7 나이 구분 | 통과 | 전이 35143 건 중 age 비정수 · 생애 끝 실제 나이 초과 0 · 육체 나이 초과 0 |
| Q-8 불변식 | 통과 | exit 0 · completed 3000 · invariantFailures [] : 16/16 |
| 관측 코드 오류 | 통과 | 감싸개 예외 0 · 생애 기록 실패 0 |
| E-3 롤백 | 관측 0 | 확장 스냅숏 13003 회 · 복원 0 회 · 복원으로 전이 기록이 줄어든 경우 0 |

### 1.1 구성별 tr 로그 · lifeDigest · rngCallDigest

| 구성 | tr SHA = 기준선 | lifeDigest | rngCallDigest |
|---|---|---|---|
| physical_20261104 | 같음 | 3696899557 | 336772907 |
| physical_777 | 같음 | 2094710612 | 3588800056 |
| physical_314159 | 같음 | 500106304 | 2871227198 |
| physical_8675309 | 같음 | 3833677726 | 3601824070 |
| calendar_20261104 | 같음 | 2819804634 | 37280475 |
| calendar_777 | 같음 | 253944653 | 3319868731 |
| calendar_314159 | 같음 | 617905481 | 681549449 |
| calendar_8675309 | 같음 | 1900399816 | 3233539974 |
| off_20261104 | 같음 | 2280305402 | 2756428424 |
| off_777 | 같음 | 1894427982 | 1685913699 |
| off_314159 | 같음 | 2913526973 | 1956832002 |
| off_8675309 | 같음 | 2321158909 | 1874059591 |
| newborn_parent_familia_20261104 | 같음 | 1922135296 | 923002467 |
| newborn_parent_familia_777 | 같음 | 3680402221 | 274579404 |
| newborn_parent_familia_314159 | 같음 | 4029412156 | 2533061801 |
| newborn_parent_familia_8675309 | 같음 | 2365831457 | 557651843 |

## 2. 경로 대응표(Q-2, 전이 기록의 from → to · holder 변화 기준)

| 러너 키(from->to:cause) | 분류 | 48k 건수 |
|---|---|---|
| active->sealed:god_returned | SEAL | 1737 |
| active->unbound:drop_familia | LEAVE | 6474 |
| none->active:grant | G | 26242 |
| sealed->active:grant | P-3 | 1 |
| sealed->active:regrant | P-1 | 688 |
| unbound->active:legacy_rejoin | P-2 | 1 |

- 분류: G 최초 수여(개종 아님) · P-1 봉인 → 재수여(cause regrant) · P-2 unbound → active · P-3 sealed → active(regrant 아닌 원인, 예: grant) · P-4 active → active 이면서 holder 바뀜 · SEAL · LEAVE · REJ 거부 기록 · RECOVERED 복구 기록 · SAME holder 같은 active 유지

## 3. 지표

| 번호 | 지표 | 값 |
|---|---|---|
| M-1 | 개종(P-1 ~ P-4)이 일어난 생애 | 690 / 48000 (1.44%) |
| M-2 | 생애당 개종 횟수 | 0회 47310 · 1회 690 · 2회 0 · 3+회 0 |
| M-3 | 개종 시 실제 나이(10세 단위) | 20대 176 · 40대 169 · 30대 186 · 50대 98 · 60대 33 · 70대 20 · 80대 7 · 90대 1 |
| M-3b | 개종 시 육체 나이(10세 단위) | 20대 321 · 30대 218 · 40대 149 · 50대 2 |
| M-4 | 경로별 개종 | P-1 688 · P-2 1 · P-3 1 · P-4 0 |
| M-5 | 1년 안 재개종 시도(바깥 시도 1회 = 1건) | 0  |
| M-6 | 1년 안 재개종 성공 = 규칙을 넣으면 막힐 사례 | 0 |
| M-7 | 1년 이상 간격 재개종 | 0  |
| M-8 | 신의 귀환 봉인 · 재수여 | active → sealed:god_returned 1737 · seal 모드 호출 1049 · regrant 시도 688(성공 688 · 실패 0) |
| M-9 | P-1 앞 · 뒤 1년 안 다른 개종 | P-1 688 건 중 앞 0 · 뒤 0 |
| M-11 | 기준점에 최초 수여 포함(C1Y-2 나) | 시도 0 · 성공 0 |
| M-12 | 경계 `< 2`(C1Y-3 나) | 시도 0 · 성공 0 |

### 3.1 M-10 분포

| 모드:항목 | 수 |
|---|---|
| calendar:conv | 167 |
| calendar:lives | 12000 |
| newborn_parent_familia:conv | 216 |
| newborn_parent_familia:lives | 12000 |
| off:conv | 156 |
| off:lives | 12000 |
| physical:conv | 151 |
| physical:lives | 12000 |

| 종족:항목 | 수 |
|---|---|
| amazon:conv | 35 |
| amazon:lives | 1721 |
| beastman:conv | 125 |
| beastman:lives | 9591 |
| dwarf:conv | 103 |
| dwarf:lives | 5805 |
| elf:conv | 78 |
| elf:lives | 3273 |
| half_elf:conv | 30 |
| half_elf:lives | 2348 |
| human:conv | 241 |
| human:lives | 19203 |
| pallum:conv | 75 |
| pallum:lives | 5827 |
| renard:conv | 1 |
| renard:lives | 199 |
| xenos:conv | 2 |
| xenos:lives | 33 |

| 나이대:항목 | 수 |
|---|---|
| 20대:conv | 176 |
| 30대:conv | 186 |
| 40대:conv | 169 |
| 50대:conv | 98 |
| 60대:conv | 33 |
| 70대:conv | 20 |
| 80대:conv | 7 |
| 90대:conv | 1 |

| 시도 직전 상태:항목 | 수 |
|---|---|

### 3.2 개종 시도(가장 바깥 동기화 범위 1개 = 1건, 그 안의 입구는 같은 시도)

- [사유] entry = 관련 입구 호출 · state = unbound/sealed 상태에서 입단 · 팔나 효과 범위 · conv = 범위 안에서 개종 전이 발생. 입구 끝의 * = 관련 입구

| 범위 [사유] 입구 | 시도 |
|---|---|
| scope:apply [conv+state] | 1 |
| scope:apply [entry+conv] applyGodReturn:regrant*>completeConversion* | 688 |
| scope:apply [entry+conv+state] applyRecruit*>rollFamiliaBody:legacy_rejoin* | 1 |
| scope:apply [entry+state] applyRecruit*>rollFamiliaBody:legacy_sealed_join* | 1 |

| 범위:결과 | 건수 |
|---|---|
| scope:apply:no_transition | 1 |
| scope:apply:success | 690 |

- active 상태에서 다른 파밀리아 입단 시도(initial_join) 가 현행 가드로 거부된 수: 0

### 3.3 M-6 사례 목록

- 없음(0건)

## 4. 반복 전 하네스 자체 시험 관측(합성 상태, 집계 제외)

- physical_20261104: {"a":2,"t":5,"rb":0,"seal":0,"err":0}
- physical_777: {"a":2,"t":6,"rb":1,"seal":0,"err":0}
- physical_314159: {"a":2,"t":5,"rb":1,"seal":0,"err":0}
- physical_8675309: {"a":2,"t":4,"rb":0,"seal":0,"err":0}
- calendar_20261104: {"a":2,"t":5,"rb":0,"seal":0,"err":0}
- calendar_777: {"a":2,"t":6,"rb":1,"seal":0,"err":0}
- calendar_314159: {"a":2,"t":5,"rb":1,"seal":0,"err":0}
- calendar_8675309: {"a":2,"t":4,"rb":0,"seal":0,"err":0}
- off_20261104: {"a":2,"t":5,"rb":0,"seal":0,"err":0}
- off_777: {"a":2,"t":5,"rb":1,"seal":0,"err":0}
- off_314159: {"a":2,"t":5,"rb":1,"seal":0,"err":0}
- off_8675309: {"a":2,"t":4,"rb":0,"seal":0,"err":0}
- newborn_parent_familia_20261104: {"a":2,"t":5,"rb":0,"seal":0,"err":0}
- newborn_parent_familia_777: {"a":2,"t":6,"rb":1,"seal":0,"err":0}
- newborn_parent_familia_314159: {"a":2,"t":5,"rb":1,"seal":0,"err":0}
- newborn_parent_familia_8675309: {"a":2,"t":4,"rb":0,"seal":0,"err":0}
