# 개발 보고서 — F1D4A P-8 팔나 수령 규칙 (2026-11-30)

- 승인: 사용자 2026-11-30(DECISION_LOG v32) "P-8과 N4를 구현과 시험을 진행". D-P8 r1 권장안 P8-A~D 가를 채택했다.
- 설계: `docs/f1d4a/D-P8_FALNA_GRANT_r1.md`(ChatGPT 1차 QA 통과)
- 커밋: abb0de2(구현 + 의도적 시험 변경 + 새 시험) · 00228fe(분석 도구) · 이 보고서 커밋(기록)
- **결과가 바뀌는 의도적 변경이다.** 기준선(571ff95)은 갱신하지 않았다. main 에도 병합하지 않았다.
- N4-4c 와 동시에 구현하지 않았다(QA 조건). 4c 는 이 커밋 위에서 따로 구현한다.

## 1. 변경

| 파일 | 내용 |
|---|---|
| script.js | **P8-A**: rollFamiliaBody 의 팔나 예정 나이를 모든 입단에 정한다. `(m.adv \|\| Math.random() < 0.3) ? … : null` 에서 `Math.max(S.age, rnd(m.falna \|\| DEFAULT_FALNA))` 로 바꿨다 |
| script.js | **P8-B**: 자동 경로(입단 직후 · 해마다)는 `checkFalna()` 대신 `markFalnaDue()` 를 부른다. 이 함수는 같은 'checkFalna' 동기화 범위에서 수여 대기 표지 `S.falnaOfferPending` 만 남긴다. nextYear 는 표지가 유효하면 ① 해를 넘기기 전(입단 직후)에, 또는 ② 그해 사건 추첨 대신에 결정 카드 `falna_offer` 를 보인다(난수 0) |
| script.js | 결정 효과: `falnaAccept` → `checkFalna()`(수여 본문 그대로). `falnaDecline` → falnaAt null, role protected, 플래그 falna_declined. `falnaRequest`(P8-C) → 소속 · 팔나 · 거절 표지를 따로 확인한 뒤 수여. `falnaOfferValid()` 는 탈퇴 · 다른 파밀리아 · 이미 팔나인 경우 표지를 지운다 |
| script.js | **P8-D**: 사건의 `autoChoice` 를 기본 선택 표식(`data-auto=default`)으로 단다. 화면 자동 진행은 그것을 고른다(난수 0) |
| script.js | `S.falnaOfferPending` 을 롤백 대상(RBX_VALUE_FIELDS)에 등록. 새 생애에서 null. 추첨 후보에서 `system` 사건을 뺀다. 동기화 분류: 결정 카드로 받은 팔나도 'grant' |
| events.js | 새 사건 2개 · EVENT_AREA 2개<br>- `falna_offer`(system · autoChoice 0 · 조건 없음, "신에게 팔나를 받는다 / 아직 받지 않는다")<br>- `falna_request`(달력 12~80 · 소속 · falna_declined · 팔나 없음, "주신에게 팔나를 청한다 / 지금처럼 지낸다")<br>- 문구는 모두 게임 고유 |
| tests/lib/driver_core.js | 시뮬레이터 드라이버: 기본 선택 표식이 있으면 그 버튼을 고른다(`event_default`, 난수 0) |
| 시험 | 새 시험 p8_test 81건 · p8_browser_test 7건(p1_verify 10_p8_test · 26 · 27). 의도적 시험 변경은 §2 |

- 바꾸지 않은 것
  - checkFalna 수여 본문(플래그 · 이력 · Lv.1 · carryPotential · convertExp)
  - 레벨업 공식 · 능력치 5종 · 팔나 판정 함수(canUpdateStatus 등)
  - 팔나 4상태 정의
  - 파밀리아 · 직업 · 가족 · 연애 독립(결정 카드는 직업을 바꾸지 않음, P8-T4)

## 2. 의도적 시험 변경(정적 조사 + 실행으로 확정)

| 시험 | 변경 | 이유 |
|---|---|---|
| sync_2i N1 | 입단 직후 전이 0 · 대기 표지 확인을 넣고, 수여 전이는 결정 카드 "받는다"에서 1건(scopeKind apply · grant) | 입단 즉시 수여하지 않는다 |
| sync_2i N8m | 관찰 대상을 checkFalna → markFalnaDue 로 | 자동 경로 함수 이름이 바뀌었다. 'checkFalna' 동기화 범위는 그대로여서 N8j-2(복구 범위 종류)는 수정 없이 통과한다 |
| sync_2i §8 · eventcond LK-11a/c · engine_p2 E2-3 · PF-14a | 사건 수 81 → 83 | 새 사건 2개 |
| eventcond LUCK-19a(+19a2) | showEvent 호출 = 후보 경로 1곳 + 결정 카드 2곳. falna_offer 가 조건 없는 system 사건인지 따로 검사한다 | 조건 스냅숏 경로를 우회하지 않음 |
| p4 FA2-T0c | rollFamiliaBody 끝: `markFalnaDue(); noteFamiliaJoined(...)` | 호출 이름 변경 |
| rng_sites | Math.random 직접 21 → 20, 전체 33 → 32, 줄 번호 이동 | 30% 추첨 제거 |
| n3a RF-17a · n3b RF-9b · a34 A34-T2 | 승인된 P-8 사건 2건(맨 끝, 승인 값과 바이트 동일할 때만)과 EVENT_AREA 2항목만 비교에서 뺀다(`tests/lib_p8_approved.js`). 승인 값 일치 검사를 1건씩 더했다 | 새 사건 추가 |

### 변이 시험(`logs/v178_p8/mutation.log`, 격리 사본)
- 30% 추첨 복원, 즉시 수여 복원, system 필터 제거, autoChoice 제거, 거절 시 falnaAt 유지, request 의 소속 검사 제거: **6종 모두 p8_test 가 잡는다.**
- 마지막 변이(request 의 소속 검사 제거)는 처음 판에서 놓쳤다. 효과 함수 직접 호출 검사(P8-T6c · T6d)를 더한 뒤 잡았다.

## 3. 시험 결과(모두 실행함)

| 시험 | 결과 | 구분 |
|---|---|---|
| p8_test | **81/81** | [합성] 상태 + 실제 rollFamilia · nextYear · showEvent · choose, [정적] |
| p8_browser_test(실제 Chromium) | file:// **7/7** · inline **7/7** | [합성] 표시(입단 → 결정 카드 · 받는다 · 거절 · 자동 진행) |
| p1_verify 전체(`logs/v178_p8/p1_verify/`) | 등록 51, 기록 실패 0. 새 · 기존 시험 · 변이 · 브라우저 20~27 · RNG 지점 · cmp 40~42 모두 exit 0 | |
| 시드 2개 × 3,000 · digest10 10구성 | 모두 완주, exit 0 | |
| 실패 12건 | 이전 기준선 대조 10건 + **05a · 06a(현재 기준선 571ff95 대조)**. digest10 0/10 같음 | 05a · 06a 는 P-8 의 의도적 결과 변경 때문이다. 기준선 승인 전까지 실패로 남는다 |

## 4. 48k 전후 비교(`logs/v178_p8/48k/cmp48k_p8.md`)

- A = 571ff95(기준선), B = abb0de2. 분석 사본 비간섭: 깨끗한 사본과 lifeDigest 16/16 · 16/16 같다. 종료 코드 16/16 · 16/16.

| 항목 | A | B | 차이 |
|---|---|---|---|
| 팔나를 받은 생애 | 24,086 | 26,064 | **+1,978(+8.2%)** |
| 생애 끝 마지막 소속이 protected(팔나 없는 단원) | 1,951 | **0** | −1,951 |
| 데메테르 소속 중 팔나 | 32.7% | **99.6%** | |
| 미아흐 소속 중 팔나 | 28.8% | **99.9%** | |
| adv 파밀리아 11곳의 팔나 비율 | 97.9~100% | 97.9~100% | 같은 수준 |
| falna_offer 표시 | — | 26,064(= 팔나 받은 생애 수와 같음) | 자동 진행은 모두 받았다. falna_request 0 · 거절 0(P8-D) |
| 최고 레벨 0 → 1 | 23,914 · 16,125 | 21,936 · 18,104 | Lv0 −1,978 · Lv1 +1,979 |
| Lv2 이상 생애 | 7,961 | 7,960 | **−1(사실상 같음)** |
| 던전 사건 노출(모험자 · 서포터 · 그 밖) | 36,427 · 3,442 · **0** | 34,791 · 3,621 · **0** | 비모험자 노출 0 유지 |
| 사망 event · hp · natural | 1,126 · 3,437 · 43,437 | 1,050 · 3,423 · 43,527 | −76 · −14 · +90 |
| 생애당 일반 사건 수(결정 카드 제외) | 49.594 | 49.685 | 팔나 생애만 보면 51.474 → 51.336 |

- 해석(추론)
  - 팔나 없는 단원이 사라졌다. 늘어난 팔나 생애는 거의 Lv1 에 머문다(Lv2 이상 불변). 데메테르 · 미아흐는 adv 가 아니라 직업이 상인 계열이고, 던전에 들지 않으므로 위업 · 레벨업 경로가 거의 없다.
  - 결정 카드가 그해 사건 칸을 하나 차지한다. 그래서 팔나 생애의 일반 사건이 생애당 약 0.14 줄었다.
  - event 사망 −76 은 ritual −74 가 대부분이다. 결정 카드가 사건 칸과 난수 경로를 바꾼 결과로 본다. ritual 의 판정 · 데이터는 바뀌지 않았다. 원인 분해는 하지 않았다(추론).
  - 모험자 던전 사건 노출 −1,636 도 같은 경로 변화로 본다(추론).

## 5. 기준선 · 병합

- 기준선 갱신 · main 병합: **하지 않았다.** 결과 보고 뒤 별도 승인 사항이다.
- 승인될 경우 후보: abb0de2 깨끗한 사본 48k 산출물(`logs/v178_p8/48k/48k_clean_B_SHA256SUMS.txt`). 기준선 폴더는 승인 뒤 PROVENANCE 와 함께 만든다.

## 6. 미실행

- 수동 플레이에서의 거절 · 재요청 흐름. 실제 생애 자동 진행에서는 거절이 0 이라, 거절 · 재요청은 [합성] 시험과 Chromium [합성] 표시로만 확인했다.
- Windows · 다른 Node 판(현재 기준선 대상 실행은 별도 진행 예정).
- event 사망 −76 의 원인 분해.
- Codex.
