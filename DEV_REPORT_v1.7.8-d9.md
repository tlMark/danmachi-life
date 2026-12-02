# 개발 보고 — D-9 개종 1년 규칙 구현 (v1.7.8-d9, 2026-12-02)

- 승인: 사용자 2026-12-02 "D-9 구현 착수 승인 여부 … 승인합니다"(DECISION_LOG v44). 설계: `docs/f1d4a/D-CONVERSION_1Y_r3.md` §7 ~ §10, 결정 R3-1 ~ R3-6 가(v43), C1Y-1 · 2 · 3 · 5 · 6 가(v42).
- 구현 커밋: **a4cd636**(작업 브랜치 `claude/affectionate-allen-za239g`). 기준선 · main 은 바꾸지 않았다.
- **판정: 결과 불변 변경.** 두 시드 tr 로그 바이트 동일 · lifeDigest 10/10 · 깨끗한 사본 48k 32/32 가 기준선 40a7c7a 와 같다. 새 기준선 불필요(만들지 않음).

## 1. 바꾼 것

### 1.1 script.js(+69 / −3)

| 위치(함수) | 내용 | 설계 |
|---|---|---|
| `CONVERSION_1Y` | P-1 처리값 `{ godReturn: 'exempt_no_clock' }`. 시험에서만 바꾼다 | §8.4 · R3-4 가 |
| `conversionClock` · `lastConversionAge` · `conversionBlocked` | 전이 기록에서 마지막 개종 성공의 실제 나이와 마지막 보유 신 계산(rejected 무시 · 최초 수여 제외 · 같은 신 복귀 제외 · recovered 기록도 같은 규칙). `S.age − L < 1` 이면 막힘. S 읽기만 · 난수 0 · 새 S 필드 0 | §7 · C1Y-2 · 3 · 6 가 · R3-3 가 |
| `grantWouldConvert` · `falnaGrantBlocked` | P-3: sealed 이고 소속 신 ≠ 마지막 보유 신이면 수여가 개종 | §8.2 |
| `noteConversion1yRejected` | 거부 기록 1건(cause rejected · reason conversion_1y · via) + 연표 1줄. **같은 나이 · 같은 via 는 한 번만** | §8.2 · §8.6 · QA r3 참고 1 |
| `falnaOfferReady` | `falnaOfferValid()` 이고 막히지 않음. 막히면 표지 유지 · 거부 기록 · false | §8.2 · R3-2 가 |
| `rollModeBlockReason` · `rollModeAllowed` → `rollModeBaseAllowed` 분리 | P-2(legacy_rejoin) · P-4(legacy_rebind)는 기본 가드 통과 뒤 1년 검사. 기본 가드 본문은 그대로 옮김 | §8.1 · §8.3 |
| `rollFamiliaBody` 거부 자리 | 1년 사유면 `noteConversion1yRejected('rejoin'|'rebind', { mode })`, 아니면 기존 거부 기록 그대로(reason · via 키 없음) | §8.1 |
| `applyGodReturn` | 처리값이 `'same'` 일 때만 후보 선택(주 난수) 전 검사. 현행값(exempt_no_clock)에서는 동작 그대로 | §8.4 |
| `completeConversion` | 늦은 지점 방어: 막힌 상태로 도달하면 `syncInvariantLog conversion_1y_late` + 거부, 상태 변경 0(P-1 은 exempt 값에서 제외) | §8.5 · R3-6 가 |
| `applyFalnaChoice` | accept · request 맨 앞 방어 검사(표지 · flags 변경 전). 진단 `falna_choice_conversion_1y` | §8.5 |
| `nextYear` | 카드 표시 2곳 `falnaOfferValid()` → `falnaOfferReady()`, 추첨 후보에서 막힌 동안 `falna_request` 제외 | §8.2 · R3-5 가 |

### 1.2 설계 r3 대비 구현 차이(모두 결과 불변, 기록)

| 번호 | 차이 | 이유 |
|---|---|---|
| I-1 | `conversionClock` 이 **열린 동기화 범위 안의 변화**(syncBaseline 정상 상태 대비 active · holder 변경)도 시계에 넣는다(읽기만) | 전이는 가장 바깥 범위가 닫힐 때 기록된다(관측 r2 §1.1). 같은 범위 안에서 개종한 직후의 두 번째 시도를 놓치지 않게 했다. 시험 CY-8b 작성 중 발견. 현재 데이터에서는 한 범위 안 두 번 시도가 없어 결과 불변 |
| I-2 | P-2 · P-4 거부 기록 모양: 설계는 "기존 거부 기록에 reason 만 더한다". 구현은 `noteConversion1yRejected` 로 `to: 'active'` · `via` · `mode` 를 함께 남긴다 | P-1 · P-3 거부 기록과 같은 모양으로 통일(같은 해 중복 방지 키가 via). 1년 규칙과 무관한 기존 거부 기록은 그대로(CY-2f) |
| I-3 | P-1 식별 = `cause 'regrant' && reason 'god_returned'` | 설계 §7 "cause regrant" 를 좁혔다(completeConversion 이 앞으로 다른 reason 으로 불릴 때 P-1 로 잘못 세지 않게) |
| I-4 | 처리값을 문자열 상수 대신 객체 `CONVERSION_1Y.godReturn` 로 둠 | 시험(CY-1k · CY-6 · CY-L1)에서 격리 사본 패치 없이 값을 바꾸기 위해. 게임 흐름에서 쓰는 값은 `exempt_no_clock` 하나 |
| I-5 | scout(직접 경로) 거부 때 `applyRecruit` 반환값은 true | 기존 계약(직접 경로는 항상 true). 입단 여부는 소속으로 판정(CY-2a 주석) |

### 1.3 시험(새 파일 2 · 등록 3 · 의도적 시험 변경 1)

| 파일 | 내용 |
|---|---|
| tests/d9_conversion_1y_test.js(새) | CY-1 ~ CY-10 · CY-3d · CY-L1 · CY-L2 · CY-S · CY-M, 97 검사 |
| tests/d9_browser_test.js(새) | CY-B: 카드 보류 문구 W-2 · 다음 해 카드 · 수여 · 재입단 거부 문구 W-1, 실제 Chromium |
| tests/p1_verify.sh | `10_d9_conversion_1y_test` · `38_d9_browser_file` · `39_d9_browser_inline` 추가. 기존 항목 변경 없음 |
| tests/rng_sites_test.js | **의도적 시험 변경(줄 이동만)**: 난수 지점 수 20 · 32 · 분류 그대로, 새 함수가 앞에 들어가 줄 번호만 이동(직접 1601→1666, 1851→1916, 1946→2012, 1978→2044, 2067→2133 / 호출 861→917, 1433→1496, 1556~1558→1621~1623, 1603→1668, 1871→1937). 새 Math.random 0. 1차 p1_verify 에서 이 시험만 실패 → 수정 뒤 재실행 통과 |

### 1.4 QA r3 참고 3건 반영

| 참고 | 시험 | 결과 |
|---|---|---|
| ① P-3 카드 보류: 추가 난수 0 · 표지 유지 · 다음 해 재표시 · 같은 해 중복 기록 0 | CY-3c(난수 0 · 표지 유지) · CY-3f(31세 카드) · CY-3g · CY-3d-a/b(같은 해 재판정 · 성찰 복귀 경로에도 기록 1) · CY-3d-c(보류된 해의 난수 소비 = 표지 없는 같은 상태의 해) | PASS |
| ② recovered_*: 단순 복구와 보유 신 변경 구분 | CY-1g(입력: unbound→active holderTo = 직전 보유 신 loki → 개종 아님) · CY-1h(holderTo = hermes → 개종, L = 22) | PASS |
| ③ conversion_1y_late 가 하네스 실패로 | CY-L1(직접 도달 → 거부 · syncInvariantLog 1건 · 상태 불변) · **CY-L2(변이 사본 400생애 실제 진행 → test_runner exit 1 · invariantFailures 에 sync:conversion_1y_late, 무변이 사본은 exit 0)** | PASS |

## 2. 시험 · 회귀 결과

| 항목 | 결과 | 유형 |
|---|---|---|
| tests/d9_conversion_1y_test.js | **PASS 97/97** | 합성 상태(Mock DOM) + CY-10d 실제 진행 3생애 + CY-L2 실제 진행(변이 사본 400생애 · 무변이 400생애) |
| tests/d9_browser_test.js file:// | **PASS 6/6** | 실제 Chromium 153.0.8010.12(상태는 합성 주입 — 실제 생애 결과 아님) |
| tests/d9_browser_test.js inline | **PASS 6/6** | 같음 |
| p1_verify 1차(a4cd636 직전 작업 트리) | 등록 71 · 실패 15 = 역사적 비교 14 + `30_rng_sites_test`(줄 번호 표) | 기록용. 30 은 §1.3 의도적 시험 변경으로 수정 |
| **p1_verify 2차(커밋 a4cd636)** | 등록 71 · **통과 57 · 실패 14**. 실패 14건은 기준선 40a7c7a 생성 직후 실패 목록(`logs/baseline_main_40a7c7a/verify_after_creation/failed_steps.txt`)과 **같은 집합**(05 · 05m · 05p · 05g · 05n · 05a · 05b · 06 · 06m · 06p · 06g · 06n · 06a · 06b = 이전 기준선과의 역사적 비교) | 실제 생애 + 단위 + Chromium |
| 05c 두 시드 tr 바이트 비교(기준선 40a7c7a) | **바이트 동일 2/2** | 실제 생애(시드 20261104 · 777 각 3,000) |
| 06c lifeDigest strict(기준선 40a7c7a) | **동일 10/10** | 실제 생애 |
| 깨끗한 사본 48k(git archive a4cd636) | **32/32 SHA 동일**(기준선 48k_SHA256SUMS), 16/16 exit 0, 08:08:58Z → 08:20:36Z | 실제 생애 |
| D-9 관측 재실행(M-5 · M-6) | §2.1 | 실제 생애(분석 사본) |
| Windows · 다른 Node 판 · 수동 플레이 · Codex | **미실행** | — |

- 1차 · 2차 p1_verify 로그: `logs/v178_d9/p1_verify_run1/` · `logs/v178_d9/p1_verify_run2/`(logs · status · failed_steps · step_status).
- 48k SHA: `logs/v178_d9/48k_clean_a4cd636_SHA256SUMS.txt`.

### 2.1 D-9 관측 재실행

- 설계 §10 회귀 항목. 같은 관측 도구(`logs/v178_conv1y/tools/conv1y_obs_copy.js` · `conv1y_obs_tally.js`)를 **a4cd636** 에 적용(분석 사본 패치 정확 일치), `MAX_PARALLEL=3 run48k.js`, 09:48:36Z → 10:00:22Z, 16/16 exit 0.
- 결과(`logs/v178_d9/obs_rerun/conv1y_obs_tally.md`): Q-1 ~ Q-8 · E-3 모두 통과, **Q-6 tr 로그 16/16 기준선 40a7c7a 와 SHA 동일**, 개종 690(P-1 688 · P-2 1 · P-3 1 · P-4 0) — 관측 r2 와 같음, **M-5 = 0 · M-6 = 0 유지**, M-9 앞 0 · 뒤 0, M-11 · M-12 = 0. 48k 실제 생애에서 1년 규칙 거부 기록(conversion_1y)은 0건이다(규칙은 현재 데이터에서 발동하지 않는 안전장치).

## 3. 불변식 확인

| 불변식 | 확인 |
|---|---|
| 은퇴 · 도피 · 부상 · 흑룡 격퇴 · 영웅은 사망 아님 | 생애 끝 판정 코드 변경 없음. 48k 32/32 동일 |
| 파밀리아 · 직업 · 가족 · 연애 · 팔나 독립 | P-3 입단 허용(R3-1 가), 거부 때 직업 · 가족 · 연애 · 거주 불변(CY-2c) |
| 실제 / 육체 나이 구분 | 1년 판정은 S.age(실제 나이)만(CY-1p · 1q) |
| 팔나 · 능력치 5종 · 레벨업 공식 | 변경 없음(CY-S8, rng 지점 수 불변) |
| 비모험자 던전 사건 비노출 | 사건 지역 표 변경 없음(CY-10c) |
| 원작 표기 | 1년 기한 = 원작(사용자 제시 U-2r · 본편 6권, 2차 인용 241 · 249쪽 미확인). 같은 나이 해 판정 · 카드 보류 · 문구 W-1 ~ W-3 · P-1 예외 처리값 = 게임 고유 |

## 4. 남은 것 · 승인 대기

- C1Y-4: 사용자 의견 "예외를 두는 쪽"(v44) → 구현값 `exempt_no_clock`(예외 · 시계 미갱신)이 이미 예외다. 시계 갱신 여부(가 · 나)만 확인 요청. 어느 쪽이든 현재 48k 결과는 같을 것으로 예상(관측 M-9 = 0), 값을 바꾸면 다시 실측한다.
- main 병합 · 새 기준선: 미승인(결과 불변이라 새 기준선은 필요 없음).
- Windows · 다른 Node 판 · 수동 플레이 · Codex: 미실행.
