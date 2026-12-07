# 개발 보고서 v1.7.8-w2 — W-2 발전 어빌리티 '행운'(관문 꺼짐 구현 + 켠 사본 측정)

- 작성: Claude(작성자 실행). 2026-12-07. 브랜치 claude/project-thread-e8c4ey, 구현 7b60e6d, CI 트리거 6a1ebaf(run 47734859165).
- 결정: 루카 결정 카드 2026-12-07 "권장안으로 진행"(D-LUCK_W2_REQUEST_r1: LK-1 나 · LK-2 나 · LK-3 나 · LK-4).
- 원작 근거: 습득 장면은 한국어판 4권 25~46쪽(루카 제공, 원작 확정). 효과 · 확률 · 성장 수치는 게임 고유.
- 검수: ChatGPT 1차 미요청(이 보고서로 요청 예정). Codex 미요청.
- 게이트: 디스크 관문 `W2_GATES.luck = false`. 활성화와 기준선 갱신은 별도 승인 대상이다.

## 1. 구현(script.js 파일 끝 + 기존 줄 2곳에 같은 줄로 덧붙임)

- `applyW2Gates`: 관문이 켜졌을 때만, 불러올 때 한 번 data.js luck 정의(deferred)를 교체한다.
  - 교체 값: weight 5 · 자격 `{ minLevel 2, picks 강적 이긴 경험 6키(:ok), chancePermille 50 }`.
  - 교체할 때 선택 기록 대상을 다시 만든다.
- `w2LuckChanceBonus`: 우연 선택지 4개의 판정 객체에만 랭크 비례 보정 I +1%p ~ S +10%p 를 준다. 대상은 gods_whim 0 · craft_drop_weapon 0 · merchant_trade 1 · farm_season 1. 난수 호출은 없다.
- 성장: `DEVABIL_PRACTICE[id] || (luck && 관문 ? 짝수 나이 : null)`. 팔나를 쓸 수 있을 때만이며, 문턱은 W-1 표다.
- 새 S 필드는 없다. 관문이 켜지면 자격 키 6개가 기존 `S.choicePicks` 에 기록된다.

## 2. 관문 꺼짐 = 결과 불변(작성자 실행 · CI)

| 관문 | 로컬(logs/v178_w2/off) | CI run 47734859165 |
|---|---|---|
| tr 20261104 · 777 | 기준선 d938034 와 바이트 동일 | — |
| digest10 | 10/10 동일 | — |
| 48k | 32/32 해시 동일 | run48k 32/32 같음 |
| measure w1(디스크 구성) | — | compare48k 16/16 구성 lifeDigest 같음 |

## 3. 켠 사본 측정(CI measure w2 = 현재 구성 + W2_GATES.luck 켬, 48,000생애)

| 지표 | 값 |
|---|---|
| 행운 습득 생애 | **200**(전체의 0.42%, Lv.2 이상 8,072 생애의 2.5%) |
| 습득 레벨 | Lv.2 34 · Lv.3 63 · Lv.4 47 · Lv.5 36 · Lv.6 17 · Lv.7 1 · Lv.8 2 |
| 랭크(생애 끝) | I 39 · H 32 · G 15 · F 14 · E 12 · D 16 · C 17 · B 10 · A 10 · S 35 |
| 다른 어빌리티 | 내성 1,174 → 1,172 · 나머지 같음(같은 승급에서 행운이 뽑힘) |
| 게임 결과 | 16구성 중 4구성에서 각 1생애만 달라짐(2999/3000). 사망 사유(event 1,219 · hp 4,016 · natural 42,765) · 직업 · 입단 · 사건 발생 수 모두 차이 0 |
| 런타임 예외 · 불변식 | 0 · 16/16 |

- 해석: 효과 대상 판정이 드물고 폭도 작아서, 게임 결과는 거의 바뀌지 않는다.
- 해석: 습득 수 200 은 요청서 목표("수렵자 18 보다 드묾")보다 많다. 원인은 Lv.3 이상 승급마다 다시 판정하기 때문이다(Lv.2 습득은 34).
- 다음 결정: 습득 문턱 조정(§4).

## 4. 수치 조정안(결정 요청)

| 안 | 내용 | 예상 습득(48k) |
|---|---|---|
| **가(권장)** | `onlyAtLevel: 2` 추가(벨처럼 Lv.2 랭크 업 때만, 4권 25~46쪽) · 50‰ 유지 | 약 34(측정 값의 Lv.2 습득 수) |
| 나 | 모든 승급 유지 · 10‰ 로 낮춤 | 약 40(추정, 측정 필요) |
| 다 | 지금 그대로 | 200 |

- 가안은 엔진에 이미 있는 키라 새 코드가 필요 없다. 고른 뒤 다시 측정하고, ChatGPT 1차를 거쳐 활성화 승인을 요청한다.

## 5. 시험

- w2_luck_test 27/27(정적 · 합성, 켠 동작은 격리 사본 패치)
- w2_luck_mutation 11/11
- 회귀(모두 통과): w1_test 233 · w1_chance 18 · w1_rollback 45 · devabil 134 · rng_sites 140 · rng_timer 22 · b1b_source 19 · a34 24 · n4b 42 · f1_transition 145
- CI p1verify(run 47734859165, 50‰ 판): 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 항목 123개, 기록 실패 0), 후처리 비교 통과로 CI p1verify 작업 성공. 10‰ 판(run 47744912717) p1verify: 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 항목 123개, 기록 실패 0), 후처리 비교 통과로 CI p1verify 작업 성공
- 미실행: Windows 수동 워크플로 · 실제 Chromium 시험(이번 변경은 화면 코드를 바꾸지 않아 미실행)

## 6. 루카 결정 반영 — 확률 10‰(2026-12-07, 결정 카드 "모든 승급, 확률 1%")

- 변경: `chancePermille` 50 → 10(5836d94). 모든 승급(Lv.2 이상)에서 판정하는 방식은 그대로다.
- 관문 꺼짐 결과 불변(작성자 실행): tr 2시드 기준선 바이트 동일(logs/v178_w2/off_r2).
- CI run 47744912717(cdcd610): run48k 32/32 같음 · measure w1 16/16 구성 같음 · 다른 변형 성공.

| 지표(켠 사본 48k, measure w2) | 50‰ | **10‰** |
|---|---|---|
| 행운 습득 생애 | 200 | **42**(Lv.2 이상 생애의 0.52%) |
| 습득 레벨 | Lv.2 34 · 3 63 · 4 47 · 5 36 · 6 17 · 7 1 · 8 2 | Lv.2 11 · 3 11 · 4 11 · 5 8 · 6 1 |
| 랭크(생애 끝) | I 39 … S 35 | I 12 · H 6 · G 2 · F 4 · D 4 · C 2 · B 3 · A 3 · S 6 |
| 다른 어빌리티 | 내성 1,172 | 내성 1,174(활성화 전과 같음) · 나머지 같음 |
| 게임 결과가 달라진 생애 | 4구성 × 1생애 | **1구성(calendar/8675309) × 1생애** |
| 사망 사유(event · hp · natural) | 차이 0 | 차이 0 |

- 해석: 습득 42 는 수렵자 18 보다 많지만, 요청서 표의 "약 40(추정)"과 맞는다. 게임 결과 영향은 48k 에서 1생애다.
- 활성화 요청 조건: ChatGPT 1차 통과 → 루카 승인(활성화 + 기준선 갱신). 활성화하면 S 상태 · 연표 · 결과 화면(행운 습득 · 랭크 문구)이 바뀌고, calendar/8675309 의 lifeDigest 가 바뀐다(새 기준선 필요).

## 7. ChatGPT 1차 검수 반영(2026-12-07, "수정 후 재검수 요청")

범위: 지적 4항목만 고쳤다. W2_GATES.luck 는 꺼진 채이고, 활성화와 기준선 갱신은 하지 않았다. W-1 관문과 다른 발전 어빌리티 성장 정책은 바꾸지 않았다. 커밋 ef90327(수정) · 77baf80(CI 실행). diff 는 /mnt/project-files/w2/qa1/W2_QA1_FIX.diff.

### 7.1 수정 1 — 행운 출처 문구 통일(data.js)

| 위치 | 이전 | 이후 |
|---|---|---|
| luck.source.name | 습득 장면 3권 에필로그~4권 1장(위치·원문 미확인) | 습득 장면 한국어판 4권 25~46쪽(Lv.2 랭크 업 때 습득, 루카 제공 2026-12-07 — 3권은 Lv.1, 랭크 업 언급만) |
| luck.source.effect | 정성적 서술만, 원작 수치 미확인(W-2 에서 정함) | 효과 · 확률 · 성장 수치는 게임 고유(W-2, 관문 W2_GATES.luck) · 원작의 실제 효과 수치는 미확인 |
| data.js 주석 59행 | 3권 에필로그 ~ 4권 1장, 위치 미확인 | 4권 25~46쪽(원작 확정), 이전 기재는 대체됐다고 적음 |

- 등급: 존재 · 습득 장면 = 원작 확정. 효과 · 확률 · 성장 수치 = 게임 고유. 원작의 실제 효과 수치 = 미확인. script.js SOURCE_GRADES(이미 4권 25~46쪽)와 같은 근거를 가리킨다.
- 의도적 시험 변경: tests/lib_w1_approved.js 의 승인값 되돌림에 이 문구 변경(W2_LUCK_SRC_NEW → OLD)을 더했다. 그래야 a34 · n3a · n3b · p3n1_gates 의 데이터 바이트 비교가 이전 승인값과 계속 맞는다.
- 문구는 S 상태나 난수에 들어가지 않는다. 결과 불변은 §7.4 에서 실행으로 확인했다.

### 7.2 수정 2 — W1_GATES.growth × W2_GATES.luck 4조합(tests/w2_gate_combo_test.js, 14항목)

격리 사본에서 W1 줄을 `{ acquire: true, growth: X, effect: true }`, W2 줄을 `{ luck: Y }` 로 바꾼다. 합성 상태(팔나 활성 · 모험자 · 22세 · 행운 I exp 4 · 내성 I exp 4)를 넣고 한 해 성장, 효과 보정, 습득 후보를 잰다. 실제 생애가 아니라 합성 주입이다.

| growth | luck | 행운 exp | 내성 exp | 행운 효과 | 습득 후보(1,500 시드) |
|---|---|---|---|---|---|
| 끔 | 끔 | 4 | 4 | 0 | 0 |
| 끔 | 켬 | 4 | 4 | +0.01 | 12 |
| 켬 | 끔 | 4 | 5 | 0 | 0 |
| 켬 | 켬 | 5 | 5 | +0.02(성장으로 랭크 H) | 12 |

설계 의도:
- 행운 성장은 W1_GATES.growth 를 따른다. W-2 가 W-1 성장 관문을 우회하지 않는다(growth 끔이면 luck 을 켜도 자라지 않음).
- 행운 습득과 효과는 W2_GATES.luck 만 본다. luck 끔이면 후보도 효과도 0 이다.
- 내성 등 다른 어빌리티의 성장은 W2_GATES.luck 와 무관하다.
- 네 조합 모두 성장 · 효과 · 후보 판정에 난수 호출 0.
- 참고(바꾸지 않음): 행운 효과는 W1_GATES.effect 를 보지 않는다. W1_GATES.effect 는 W-1 어빌리티 4종의 효과 관문이고, 행운 효과는 W-2 관문 하나로 켜고 끈다는 설계다. 바꾸려면 별도 결정이 필요하다.

### 7.3 수정 3 — 변이 하네스 판정 강화(tests/w2_luck_mutation.js)

- 변이마다 기대 실패 항목을 적었다(예: WM4 → W2-3a · W2-3d).
- 판정:
  - 오류: 실행 실패 · 신호 · 시간 초과 · 종료 코드 ≠ 1 · 마지막 줄이 `RESULT: FAIL n/m (w2_luck_test)` 가 아님 · `— 예외` 줄이 있음.
  - 놓침: 기대 항목이 하나도 실패하지 않음.
  - 그 밖은 잡힘.
- 판정기 대조: 불러올 때 예외를 던지는 변이를 넣어, 이것이 '잡힘'이 아니라 '오류'로 분류되는지 확인한다.
- 결과: `RESULT: PASS 11/11 (w2_luck_mutation) 오류 0 · 판정기 대조 통과`.

### 7.4 수정 4 — 실행 증거

환경(작성자 로컬): Linux 6.18 · Ubuntu 24.04.5 LTS · Node v22.23.5 · 4 vCPU(logs/v178_w2/qa1/ENV.txt). Chromium 시험은 화면 코드를 바꾸지 않아 미실행.

| 항목 | 명령 | 종료 코드 · 결과 | 로그 |
|---|---|---|---|
| 결과 불변 tr 2시드 | `SIM_SEED=20261104/777 node test_runner.js` → `cmp` 기준선 d938034 | exit 0, 두 시드 바이트 동일 | qa1/off/RUN.txt |
| lifeDigest 10 | digest10.js → digest10_strict.js | exit 0, STRICT PASS 10/10, 문제 0 | qa1/off/strict.out |
| 48k 관문 꺼짐 | run48k.js(MAX_PARALLEL=2) | exit 0, 하위 16/16 exit 0, SHA256 32/32 기준선과 같음 | qa1/off/48k_run.out · 48k_SHA256SUMS.txt |
| 4조합 | node tests/w2_gate_combo_test.js | exit 0, 14/14 | qa1/w2_gate_combo_test_run.log |
| 변이 | node tests/w2_luck_mutation.js | exit 0, 11/11, 오류 0 | qa1/w2_luck_mutation_run.log |
| 단위 회귀 16종 | w2_luck 27 · combo 14 · 변이 11 · a34 24 · n3a 92 · n3b 91 · devabil 134 · rng_sites 140 · rng_timer 22 · b1b_source 19 · w1 233 · w1_chance 18 · w1_rollback 45 · w1_mutation 28 · p3n1_gates 100 | 모두 exit 0 · 신규 실패 0 | qa1/unit/SUMMARY.txt |

- 결과 불변 실행은 수정 diff(ef90327 직전 작업 사본)에서 했다. 그 뒤 바뀐 것은 data.js 주석 한 줄뿐이라 실행 코드는 같다. 커밋 판은 CI(§7.5)가 다시 확인한다.
- 기존 48k 수치는 고치지 않았다. §3(50‰, CI 47734859165)과 §6(10‰, CI 47744912717)은 그대로 둔다. 원시 작업 로그는 logs/v178_w2/ci(50‰)와 logs/v178_w2/ci_r2(10‰: measure_w2 · measure_w1 · run48k · p1verify)에 있다.
- p1verify(10‰ 판, CI 47744912717): 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 123개), 후처리 비교 통과로 CI p1verify 작업 성공.

### 7.5 켠 사본 48k 재측정(작성자 로컬, 기존 CI 수치와 구분)

원시 로그를 함께 내기 위해 수정 판(77baf80)으로 measure w2 를 로컬에서 다시 돌렸다. 기존 §6 수치를 대체하지 않는 별도 실행이다.

- 명령: `bash .github/long-run-extra.sh w2 /tmp/w2m /tmp/b1bf/48k`(비교 기준 = §7.4 관문 꺼짐 48k), 05:35~05:40Z, RC=0(run48k · compare48k · p3n1_stats · w1_stats · w1_level_stats 모두 exit 0).
- 집계: CI 47744912717(10‰ 판)의 measure w2 작업 로그와 줄 단위로 같다. 정렬 비교로 확인한 범위는 어빌리티 집계, compare48k 표, p3n1_stats 표다. 수치: 행운 42 · 습득 레벨 Lv.2 11 · 3 11 · 4 11 · 5 8 · 6 1 · 랭크 I 12 · H 6 · G 2 · F 4 · D 4 · C 2 · B 3 · A 3 · S 6 · 내성 1,174 · 단야 309 · 조합 99 · 신비 25 · 수렵자 18.
- tr 로그 중 관문 꺼짐과 다른 것은 calendar/8675309 하나다(§6 의 결과 차이 1생애와 같음). life_*.json 16개가 다른 것은 측정용 추가 기록(SIM_LIFE_DUMP_EXTRA) 때문이다.
- 집계 · 해시 · 실행 출력은 logs/v178_w2/qa1/measure_w2_local/ 에 있다. 원시 48k(life · tr 32개, 49 MB)는 /mnt/project-files/w2/qa1/measure_w2_local_48k_raw.tar.gz 에 있다.

### 7.6 CI(run 47756560998, 77baf80 = 수정 ef90327 + 실행 표시)

- run48k: 16구성 모두 exit 0, 48k 는 기준선 d938034 와 32/32 같다(관문 꺼짐 결과 불변).
- p1verify: 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 항목 124개 = 이전 123 + w2_gate_combo_test, 기록 실패 0), 후처리 비교 통과로 CI p1verify 작업 성공.
- measure 6종(all · off · c8 · w1a · w1 · w2) 모두 성공. measure w2 의 어빌리티 집계 · compare48k · p3n1_stats 는 CI 47744912717(§6)과 같다. measure w1 은 깨끗한 사본과 16/16 lifeDigest 같다.
- 작업 로그: logs/v178_w2/qa1/ci/(run48k · p1verify · measure_w2 · measure_w1).
- 독립 검수: ChatGPT 재검수 대기 · Codex 미요청.

## 8. 활성화 · 기준선 갱신(루카 승인 2026-12-07)

- 승인: 루카 "행운 게이트 활성화와 기준선 갱신의 승인을 허가합니다"(ChatGPT 재검수 1차 통과 뒤). main 병합은 이 승인에 포함되지 않는다(별도 승인 대기).
- 활성화 875fb92: script.js `W2_GATES = { luck: true }` 한 줄(같은 줄 주석). 게임 파일 변경은 이것뿐이다.
- 의도적 시험 변경(875fb92):
  - tests/lib_w2_gates.js(W2_OFF · w2GatePatch) 추가.
  - w2_luck W2-1a 는 기본 켬을 확인하고, W2-2 는 끈 사본에서 본다.
  - w2_luck_mutation 의 WM1 과 대조 변이를 반대로 바꿨다.
  - w2_gate_combo W2C-0a 는 디스크 W2 = 켬을 확인한다.
  - w1_test: W1-2 · W1-14k 는 W-2 끈 사본에서 보고, W1-2z · W1-14l(켠 상태)을 추가했다.
  - devabil: DA-1d 는 끈 사본에서 보고, DA-1d2 를 추가했다.
  - a34: 활성화 전 대조에 W2_OFF 를 더했다.
  - long-run-extra.sh: w2 외 변형은 W-2 를 끈다.
- 로컬 시험(작성자, 활성화 뒤):
  - 1차 실행에서 단위 68종 중 3종(a34 · devabil · w1)이 실패했다. 위 의도적 시험 변경 뒤 모두 통과했다.
  - 변이 17종 모두 통과했다.
  - 로그: logs/v178_w2/act/units_SUMMARY.txt · mutations_SUMMARY.txt
- 새 기준선 logs/baseline_main_875fb92. git archive 875fb92 깨끗한 사본 두 개에서 만들었다.

| 항목 | 이전 기준선 d938034 대비 |
|---|---|
| tr_20261104 · tr_777 | 바이트 동일 |
| digest10 | 10/10 같음(STRICT PASS) |
| 48k 파일 32개 | 30 같음 · 2 다름(life_calendar_8675309.json · tr_calendar_8675309.log) |
| 48k lifeDigest 16구성 | 15 같음 · calendar/8675309 2780202897 → 1355848413 |

- 해석: 켠 사본 측정에서 본 "결과 차이 1생애(calendar/8675309)"와 같다.
- tr · digest10 이 같으므로 예상 실패 목록은 d938034 의 역사적 비교 18개 그대로다. 05f · 06f 는 계속 통과하고, 새 05h · 06h 도 통과할 것으로 예상한다.
- p1_verify: 05h_w2_byte_compare · 06h_digest10_strict_w2 를 추가했다. CI 의 기준선 경로는 875fb92 로 바꿨다(aec2b50).
- CI run 47772935360(aec2b50): 결과는 §8.1 에 적는다.

### 8.1 CI(run 47772935360, aec2b50)

- run48k: 16구성 모두 exit 0, 새 기준선 875fb92 와 32/32 같다.
- p1verify: 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 항목 126개, 기록 실패 0), 후처리 비교 통과로 CI p1verify 작업 성공. 05f · 06f(d938034) · 05h · 06h(875fb92) 모두 통과.
- measure 6종 성공.
  - w2 변형(= 활성화된 깨끗한 사본)은 16/16 같다. 행운 42 · 랭크 · 습득 레벨 분포는 §6 과 같다.
  - off 등 W-2 를 끈 변형의 calendar/8675309 는 새 기준선과 다르다. 활성화 전 구성이므로 예상대로다.
- 작업 로그: logs/v178_w2/act/ci/(run48k · p1verify · measure_w2 · measure_w1 · measure_off).
- 독립 검수: ChatGPT 1차(활성화분) 미요청 상태 · Codex 미요청.
