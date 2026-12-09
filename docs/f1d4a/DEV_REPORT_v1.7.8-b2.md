# 개발 보고서 v1.7.8-b2 — B2 결과가 바뀌는 화면 기능(관문 꺼짐 구현 + 켠 사본 측정)

- 기준: main 4ea3a59(W-2 행운 활성화 병합) · 기준선 logs/baseline_main_875fb92
- 작업 브랜치: claude/project-thread-e8c4ey
- 커밋: b2cec7b(요청서) → 341ad72(B2-1 + B2_GATES) → bb9af63(CI) → aadff4b(가족 설계서) → 389b901(가족 3항목) → 7d667ad(CI 측정 변형 이름 수정) → 이 보고서 커밋
- 루카 결정(2026-12-07): 결정 카드 "권장안으로 진행" · "문서에 있는 결정 요청들 전부 권장으로 진행" · 가족 설계 카드 "권장안 승인"
- 상태: **모든 관문 꺼짐**(B2_GATES 4개 · B2F_GATES 3개 false). 활성화 · 기준선 갱신 · main 병합은 별도 승인 대상(미승인)
- 실행 환경(작성자): Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88(Playwright 1243). CI: ubuntu-24.04 · Node v22.23.4
- 독립 검수: ChatGPT 1차 미검수 · Codex 미요청

## 1. 구현 요약

| 항목 | 구현 | 관문 | 결과 |
|---|---|---|---|
| #8 자동 진행 성찰(B2-1) | 자동 진행 중 성찰 시점에 멈추지 않고 기록 창에 "성찰 — N세 (자동 진행 중이라 멈추지 않음)" 표시. DOM 전용(logHistory · S 불변) | 없음(항상) | **결과 불변** |
| #32 상점(b2_market) | 오라리오 모험자 15~70세, 2,000발리스 이상. 듀얼 포션(−2,000, 미보유일 때만) · 장비 손질(−1,500, hp +8) · 구경만 | B2_GATES.market | 결과 변경 |
| #5a 진학 카드(b2_school) | 오라리오 12세 아이 1회. 학구 진학(b2_academy 표지, 인연 +1) · 집안일(+300발리스). 학구 표지면 theology 선택 0 성공률 +15%p(b2ChanceBonus) | B2_GATES.school | 결과 변경 |
| #5b 치료 카드(b2_treatment) | 오라리오 15~90세, hp 40 이하 · 1,500발리스 이상. 치료(−1,500, hp +25) · 버팀 | B2_GATES.treatment | 결과 변경 |
| #4 올해의 초점 | 12세부터 선택(자동 · 수련 · 일 · 가족 · 휴식 · 던전). 해당 분류 사건 가중치 ×1.5, 휴식이면 던전 사건 ×0.7. **능력치 · 레벨업 공식 불변**(가중치만) | B2_GATES.focus | 결과 변경 |
| #3 가계 | S.household.tier(부유 · 보통 · 가난), lineageSeed 해시로 정함(난수 0). 18세 전 발리스 변화에 아이 몫 비율(부유 0 · 보통 0.5 · 가난 1) | B2F_GATES.household | 결과 변경 |
| #21 유산 | 부모 사망 때 1회(부유 5,000 · 보통 1,500 · 가난 0), 빚 먼저 갚음, 18세 전이면 18세까지 보류 | B2F_GATES.inheritance | 결과 변경 |
| 빌린 돈 | 사건 b2_borrow(18~45세, 999발리스 이하): 1,500 빌림 → S.household.debt. 발리스 ≥ 빚×2 이면 자동 상환, 5년 못 갚으면 인연 −5(1회) | B2F_GATES.household | 결과 변경 |
| #22 고아 | 12세 전 부모 모두 사망 → 보호자 친척 · 보호 시설 · 신(파밀리아 소속 신). 신이 아니면 가계 가난. **S.familia 는 바꾸지 않음**(상태 독립 유지). 보호자가 신이면 입단 사건 가중치 ×1.5 | B2F_GATES.orphan | 결과 변경 |

- 기존 줄은 같은 줄에 덧붙이기만(rng_sites 줄 번호 표 유지): 확률 계산 `+ b2ChanceBonus(chance)`, 사건 가중치 `* b2FocusWeight(e)`, 성찰 분기 `else b2AutoReflectionMark()`, 생애 시작 `b2fInitHousehold()`, 해마다 `b2fYearly()`, applyEffects `b2fChildShare(k, …)`.
- 관문이 꺼지면 덧붙인 함수는 0 · 1 · 원래 값을 돌려주고, 사건을 EVENTS 에 넣지 않는다. S.household 는 가족 관문이 하나라도 켜질 때만 만든다.
- 원작 표기: 상점 · 진학 · 치료 · 초점 · 가계 · 유산 · 빚 · 고아 수치는 모두 **게임 고유 규칙**. 보호 시설의 원작 근거(OR-4)는 루카 답 대기 — 근거가 없으면 '보호 시설'(게임 고유)로 둔다.

## 2. 작성자 해석 — 치료 카드와 부상 판정 게이트

- 루카 지시("결정 요청 전부 권장으로")에 따라 치료 카드는 "hp 회복량만 바꾸고 부상 · 사망 판정 규칙은 바꾸지 않는다 = 부상 판정 게이트 밖"으로 보고 구현했다. **작성자 해석**이다.
- 다만 §4 측정에서 치료 카드는 **hp 사망을 약 17% 줄인다**(2시드 × 3,000, 300 → 248). 판정 규칙은 그대로지만 사망 결과에는 크게 영향을 준다. 활성화 승인 때 이 점을 함께 판단해 주기를 요청한다(대안: 치료 hp +25 → +15, 또는 비용 ↑).

## 3. 관문 꺼짐 = 결과 불변(작성자 실행 · CI)

| 대상 | 시험 | 결과 |
|---|---|---|
| 341ad72 | 시드 20261104 · 777 × 3,000 (tr ×2 바이트 비교) | SAME · SAME |
| 341ad72 | digest10 strict(875fb92 기준) | PASS 10/10 |
| 341ad72 | 48k 로컬 | 875fb92 와 32/32 같음 |
| 389b901 | tr 20261104 · 777 | SAME · SAME |
| 389b901 | digest10 strict | PASS 10/10(문제 0건) — logs/v178_b2/389b901_neutral |
| 389b901 | 48k 로컬 | **미완료**(컨테이너 중단) → CI 로 대체 |
| CI run48k | bb9af63(341ad72) · 389b901 · 7d667ad | 세 번 모두 "48k: 기준선 875fb92 와 32/32 같음" |

- 불변식: 위 실행 모두 runtimeExceptions 0 · allInvariantsPassed true.

## 4. 켠 사본 측정

### 4.1 CI measure(run 47817587806, 7d667ad, 48,000생애, A = 현재 구성 깨끗한 실행)

| 지표 | A | b2a(B2 4개) | 차이 | b2s(B2 4개 + 가족 3개) | 차이 |
|---|---|---|---|---|---|
| 완료 / 예외 / 불변식 | 48000 / 0 / 16 | 48000 / 0 / 16 | 0 | 48000 / 0 / 16 | 0 |
| b2_market 생애 | 0 | 2,295 | +2,295 | 2,619 | +2,619 |
| b2_school 생애 | 0 | 2,224 | +2,224 | 2,238 | +2,238 |
| b2_treatment 생애 | 0 | 6,486 | +6,486 | 6,745 | +6,745 |
| b2_borrow 생애 | 0 | 0 | 0 | 5,805 | +5,805 |
| theology 생애 | 23,806 | 23,196 | −610 | 23,112 | −694 |
| 팔나 이력 생애 | 26,303 | 26,066 | −237 | 26,131 | −172 |
| 종료 사유 hp | 4,016 | 3,194 | **−822** | 3,045 | **−971** |
| 종료 사유 event | 1,219 | 1,261 | +42 | 1,305 | +86 |
| 종료 사유 natural | 42,765 | 43,545 | +780 | 43,650 | +885 |
| 생애 말 모험자 | 2,566 | 2,478 | −88 | 2,380 | −186 |

- 같은 실행의 measure w2(현재 구성 그대로)는 A 와 종료 사유 3종 모두 차이 0(측정 장치 대조).
- lifeDigest 는 16구성 모두 바뀜(사건 추가로 난수 소비가 달라짐 — 예상한 결과).
- 원시 로그: logs/v178_b2/ci/measure_b2a_7d667ad_job.log · measure_b2s_7d667ad_job.log · measure_w2_7d667ad_job.log.

### 4.2 관문별 분해(작성자 로컬, 시드 20261104 · 777 × 3,000, physical)

| 구성 | hp 사망(합) | event 사망 | natural |
|---|---|---|---|
| 모두 꺼짐 | 300 | 155 | 5,545 |
| 상점만 | 291 | 150 | 5,559 |
| 진학만 | 310 | 149 | 5,541 |
| 치료만 | **248** | 136 | 5,616 |
| 초점만 | **357** | 149 | 5,494 |

- 치료 카드가 hp 사망을 줄이는 주된 원인이다. 초점(자동 = 모험자면 던전)은 던전 사건을 더 자주 만나게 해 hp 사망을 늘린다. 둘이 서로 일부 상쇄된다.
- 로그: logs/v178_b2/gate_split_local/.

### 4.3 정정 — 이전 CI measure "b2"

- run 47807966609 · 47811769379 의 measure (b2) 는 **B2 측정이 아니다**. long-run-extra.sh 의 예전 P3/N1 묶음 2 변형 `b2)` 가 먼저 걸려 B2 관문이 켜지지 않았다(로그의 B2_GATES 줄이 false). 7d667ad 에서 변형 이름을 b2a · b2s 로 바꿨다.
- logs/v178_b2/ 폴더에는 P3/N1 묶음 2 시절 로그(measure1_dc48743 등)도 같이 있다. 이 보고서의 B2 로그는 b2_1 · 341ad72_neutral · 389b901_neutral · units · ci · gate_split_local 이다.

## 5. 시험

| 시험 | 결과 | 비고 |
|---|---|---|
| b2_reflect_test | 23/23 | 성찰 표시 조건 · DOM 전용 · logHistory 불변 |
| b2_reflect_mutation | 8/8 잡힘 · 오류 0 | 대조 변이(적재 때 예외) = 오류로 분류 |
| b2_reflect_browser_test | file:// 4/4 · inline 4/4 | 실제 Chromium 158 |
| b2_gates_test | 34/34 | 관문 꺼짐 = 사건 미삽입 · 보정 0 · 가중치 1, 켜짐 동작 |
| b2_gates_mutation | 10/10 잡힘 · 오류 0 | |
| b2_family_test | 33/33 | 해시 결정성 · 난수 0 · 고아가 S.familia 를 안 바꿈 · 빚 · 유산 |
| b2_family_mutation | 10/10 잡힘 · 오류 0 | |
| 기존 단위 · 변이 전체 | 통과(1차 5개 실패 → §6 의도적 시험 변경 뒤 재실행 통과) | logs/v178_b2/units/SUMMARY.txt |
| p1_verify(CI, bb9af63) | 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 132) | |
| p1_verify(CI, 7d667ad) | 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 134) | |
| 초점 선택 상자 실제 Chromium(켠 사본) | **미실행** | Mock DOM 시험만(b2_gates_test) |

## 6. 의도적 시험 변경

- w2_luck W2-1c: 확률 계산 줄 정규식이 뒤에 `+ b2ChanceBonus(chance)` 를 허용.
- w2_luck_mutation WM9: 치환 대상 " + w2LuckChanceBonus(chance)".
- eventcond LK-S8a: `\bEVENTS` 로 바꿈(기존 DEVABIL_EFFECT_EVENTS 오검출 수정) · applyB2Gates · applyB2FGates 본문 제외 · LK-S8a3 · LK-S8a4 추가.
- b1b_source · b1b_heavy · b2_reflect: 묶음 검사 범위를 다음 `// ── ` 머리줄까지로 자름(파일 끝에 새 묶음이 붙어 오검출).
- b2_gates_mutation BGM7: 가족 묶음 추가로 치환 대상 문자열 변경.

## 7. 10항목 자기 검토

1. 실제 게임 흐름 연결: 사건은 EVENTS · EVENT_AREA 에, 보정은 기존 판정 줄에, 가족은 해마다 처리에 연결(관문 켜면 실제 생애에서 발생 — §4.1).
2. 관문 꺼짐 결과 불변: tr · digest10 · 48k(CI 3회) 확인.
3. 사전 승인 게이트: 능력치 5종 · 레벨업 공식 · 팔나 불변. 가족 상태 모델(S.household)은 루카 승인(설계서 카드). 치료 카드는 §2 작성자 해석.
4. 상태 독립: 고아 보호자가 신이어도 S.familia · 직업 불변(b2_family_test).
5. 비모험자 던전 노출: 상점은 모험자만, 초점 '던전'은 가중치만 바꾸고 기존 던전 조건 유지(BGM5 변이로 확인).
6. 난수열: 가계 · 고아는 해시(난수 0). 사건 추가는 관문 켤 때만 난수 소비 변화.
7. 경계: 18세 전 유산 보류 · 빚이 유산보다 큼 · 부모 한 명만 사망 · 12세 이후 고아 아님 · 발리스 부족 때 선택지 숨김.
8. 원작 표기: 모두 게임 고유 규칙, 보호 시설 OR-4 대기.
9. 보고 구분: Mock DOM / Chromium, file:// / inline, 합성 주입(단위 시험) / 실제 생애(test_runner · 48k) 분리.
10. 남은 위험: 치료 카드의 사망 감소폭(§2), 초점 자동의 hp 사망 증가, 이전 measure "b2" 오측정(§4.3).

## 8. 결정 요청(활성화 때)

- B2-A: 활성화 범위 — 4+3 모두 / B2 4개만 / 치료 제외.
- B2-B: 치료 카드 회복량 유지(+25) 또는 조정.
- B2-C: 초점 '자동'이 모험자에게 던전을 고르는 동작 유지 또는 '자동 = 가중치 없음'.
- 위 결정 뒤 ChatGPT 1차 → 활성화 · 기준선 갱신 · main 병합 승인.

## 9. CI(run 47817587806, 7d667ad)

- run48k: 875fb92 32/32 같음 · measure 8종(all · off · c8 · w1a · w1 · w2 · b2a · b2s) 성공.
- p1verify(작업 146623574718): 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 134, 기록 실패 0). 로그 logs/v178_b2/ci/p1verify_7d667ad_job.log.

## 10. ChatGPT 1차 검수(보류) 반영 · 루카 활성화 방향(2026-12-07)

- 대상: a6314a0 → 144d87a(코드 · 시험) · e93b63d(CI) · cc9d784(OR-4). 변경 전후 diff: logs/v178_b2/qa1/diff_a6314a0_144d87a.patch.
- 모든 관문 꺼짐 유지(B2_GATES 4개 · B2F_GATES 3개). 기준선 875fb92 보존. 활성화 · 기준선 갱신 · main 병합은 하지 않았다.
- 참고: 저장소 루트의 DEV_REPORT_v1.7.8-b2.md 는 P3/N1 묶음 2~5(2026-12-03) 보고서다. 이 보고서와 다른 문서이며, logs/v178_b2/ 의 measure1_dc48743 등도 그 시절 로그다.

### 10.1 차단 1 — 치료 카드

- §2 의 '부상 판정 게이트 밖' 해석은 **철회**한다. 치료 카드는 판정 공식은 그대로지만 hp 사망 결과를 바꾸므로 부상 · 사망 판정 게이트 대상으로 다루고, 활성화는 다른 B2 기능과 따로 루카 승인을 받는다(코드 주석도 고침).
- 회복량 hp +25 → **+15**(루카 B2-B). 관문은 꺼짐.

### 10.2 수정 2 — 시험 로그(수정 전 / 수정 후 구분)

- 수정 전(1차): logs/v178_b2/units/SUMMARY.txt 의 exit=1 다섯 줄을 그대로 두고, 개별 .log 가 재실행 결과로 덮어써졌다는 사실과 원인을 logs/v178_b2/units/README.md 에 적었다.
- BGM7: 처음 대상 `if (f === 'rest') return tags.has('dungeon') ? B2_DATA.focusRestDungeon : 1;` 는 가족 묶음(389b901)에서 b2FocusWeight 가 보호자 가중치 `g` 를 곱하게 바뀌어 0회 → 대상 `if (f === 'rest') return (tags.has('dungeon') ? B2_DATA.focusRestDungeon : 1) * g;`, 기대 실패 항목 B2G-6e 그대로.
- 수정 후(최종): 실행기 logs/v178_b2/tools/run_units.sh — 시험마다 명령 · 환경(head · dirty · Node · OS) · 종료 코드 · 출력 전체.
  - logs/v178_b2/qa1/units_final/: a6314a0 + 작업 트리(144d87a 와 같은 내용, dirty=5) 79/79 통과.
  - logs/v178_b2/qa1/units_final_cc9d784/: **cc9d784 깨끗한 트리(dirty=0)** 79/79 통과. Node v22.23.5 · Linux 6.18.44.
  - B2 시험: b2_gates_test 37/37 · b2_gates_mutation 12/12(BGM11 자동 초점 예전 규칙 · BGM12 치료 +25 되돌림 추가) · b2_family_test 34/34(B2F-5h) · b2_family_mutation 11/11(BFM11) · b2_reflect 23/23 · 변이 8/8 · 브라우저 4/4 × 2.

### 10.3 수정 3 — 초점 선택 실제 Chromium(tests/b2_focus_browser_test.js)

- 켠 사본(임시 폴더, focus 만 true) · Chromium 158.0.8127.88 · file:// 8/8 · inline 8/8(logs/v178_b2/qa1/b2_focus_browser_*.log, p1_verify 53 · 54 등록).
- [실제 화면 조작] 상자 표시 · 선택 6개 · 기본 자동(B2FB-1), 선택 → b2FocusUi 반영(B2FB-2), 선택 5회 전후 S 같음 · S 에 초점 필드 없음 · Math.random 호출 0(B2FB-5).
- [실제 화면 조작 + 합성 상태] 휴식 → 던전 ×0.7 · 무관 ×1(B2FB-3), 자동 → 20세 모험자도 ×1(B2FB-3b), 비모험자 + 던전 선택 → 던전 사건 자격 0개 · 가중치만 ×1.5(B2FB-4). 페이지 · 콘솔 오류 0(B2FB-6).
- Mock DOM 시험(b2_gates_test B2G-6)과 따로 적는다.

### 10.4 B2-C 초점 '자동' = 가중치 없음

- b2FocusAuto 는 null 을 돌려준다(모험자 자동 던전 · 아이 수련 · 노인 휴식 규칙 제거). 직접 고른 초점만 가중치 적용.
- 확인: 초점만 켠 사본 2시드 × 3,000 출력이 관문 꺼짐과 **바이트 동일**(하네스는 언제나 자동).

### 10.5 측정

CI(run 47918995636, 144d87a, 48,000생애, A = 현재 구성 깨끗한 실행):

| 지표 | A | b2t(치료만 +15) | 차이 | b2a(B2 4개) | 차이 | b2s(4 + 가족 3) | 차이 |
|---|---|---|---|---|---|---|---|
| 예외 / 불변식 | 0 / 16 | 0 / 16 | 0 | 0 / 16 | 0 | 0 / 16 | 0 |
| 종료 사유 hp | 4,016 | 3,251 | −765 | 3,053 | −963 | 3,054 | −962 |
| 종료 사유 event | 1,219 | 1,148 | −71 | 1,119 | −100 | 1,153 | −66 |
| 종료 사유 natural | 42,765 | 43,601 | +836 | 43,828 | +1,063 | 43,793 | +1,028 |
| 팔나 이력 생애 | 26,303 | 25,918 | −385 | 26,150 | −153 | 26,247 | −56 |
| 생애 말 모험자 | 2,566 | 2,317 | −249 | 2,117 | −449 | 2,202 | −364 |
| b2_treatment 생애 | 0 | 6,495 | | 6,373 | | 6,722 | |
| b2_market · b2_school | 0 | 0 · 0 | | 2,223 · 2,395 | | 2,522 · 2,359 | |

- 관문 꺼짐: CI run48k "48k: 기준선 875fb92 와 32/32 같음". 10구성 lifeDigest 는 같은 CI 의 p1verify(digest10 strict) 로 확인한다(로컬 digest10 은 컨테이너 재시작 2회로 미완료).

작성자 로컬(cc9d784, 시드 20261104 · 777 × 3,000, physical; logs/v178_b2/qa1/split_local_cc9d784):

| 구성 | hp 사망 | event | natural | 예외 · 불변식 |
|---|---|---|---|---|
| 모두 꺼짐 | 300 | 155 | 5,545 | 0 · 통과 |
| 치료만 · 회복 0(대조) | 319 | 124 | 5,557 | 0 · 통과 |
| 치료만 · +15 | 244 | 148 | 5,608 | 0 · 통과 |
| (이전) 치료만 · +25 | 248 | 136 | 5,616 | 0 · 통과 |
| 초점만(자동) | 300 | 155 | 5,545 | 꺼짐과 바이트 동일 |
| B2 4개 | 221 | 131 | 5,648 | 0 · 통과 |

- 판단: 회복 0 대조에서는 hp 사망이 줄지 않으므로 감소 원인은 회복이다. 그러나 **+15 와 +25 의 차이는 거의 없다**(244 vs 248, 48k 에서도 −765). 회복량을 줄여도 사망 감소폭은 줄지 않았다. hp 40 이하에서 15만 회복해도 그해 사망 문턱을 넘기기에 충분한 경우가 대부분인 것으로 보인다(추론, 분포는 미측정).
- 초점 자동 = 가중치 없음으로 초점의 hp 사망 증가는 사라졌다.

### 10.6 OR-4(루카 2026-12-07, 한국어판 9권 191쪽)

- 원작 확정: 오라리오 '다이달로스 거리'에 고아원이 있다. 오라리오에서 보호 시설 경로면 '다이달로스 거리의 고아원', 다른 지역은 '보호 시설'(게임 고유). 가족 관문 꺼짐(cc9d784, B2F-5h · BFM11).

### 10.7 남은 결정

- 치료 +15 의 사망 감소폭(48k hp −765, −19%)을 받아들일지, 다른 방식(비용 · 출현 빈도 · 대상 hp 문턱)으로 더 줄일지.
- ChatGPT 재검수 → B2 4개 활성화 · 새 기준선 · main 병합(루카: "결과 확인 후 진행").

### 10.8 CI p1verify(run 47918995636, 144d87a, 작업 146976561619)

- 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 136, 기록 실패 0). 현재 기준선 대조 05h(바이트) · 06h(digest10 strict, 875fb92) 는 실패 목록에 없음 = 10구성 lifeDigest 875fb92 와 같음. 로그 logs/v178_b2/qa1/p1verify_144d87a_job.log.
- cc9d784(OR-4 문구, 가족 관문 꺼짐)는 CI 미실행 — 활성화 때 CI 에서 함께 확인.

## 11. ChatGPT B2 재검수(1차 통과 · 국소 결함 수정 요청) 반영 — 초점 연도 · 생애 범위(2026-12-08)

- 대상: cda3c1e → 2fa58fc(코드 · 시험) · be1c2be(CI 실행 표시). diff: logs/v178_b2/qa1b/diff_cda3c1e_2fa58fc.patch.
- 모든 관문 꺼짐 유지(B2_GATES 4 · B2F_GATES 3), 치료 +15 · 자동 초점 가중치 없음 유지, 기준선 875fb92 보존. 활성화 · 기준선 갱신 · main 병합 미실행.

### 11.1 동작

- 초점 선택의 범위: 화면에서 지금 나이 N 에 고른 초점은 **다음 사건 추첨 1번(= 다가오는 N+1세의 해)** 에만 쓰고, 추첨 직후 자동으로 돌린다(b2FocusAfterDraw, 추첨 줄에 같은 줄로 연결). 고른 때의 나이(b2FocusAge, S 밖)를 기록해 나이가 N+1 을 넘으면 쓰지 않는다(사건 없이 해가 지나거나 팔나 수여 카드로 그해 추첨이 없었던 경우).
- 같은 해 안의 흐름은 추첨 전에 돌아오므로 초점을 지우지 않는다: 후속 선택 대기(nextYear 첫머리에서 막힘) · 성찰 카드 재개 · 팔나 수여 카드.
- 새 생애: startLife 첫머리에서 b2FocusReset(같은 줄 연결).
- 선택 칸 켜짐: 다가오는 해의 나이가 12세 이상(= 화면 나이 11세 이상)일 때. 12세(달력 나이)부터의 해마다 고르는 설계(B2-4)를, 선택이 다가오는 해에 적용되는 흐름에 맞춘 해석이다(작성자 해석).
- 직업별 선택지(D-B2_REQUEST_r1 B2-4): 비모험자 자동 · 수련 · 일 · 가족 · 휴식 / 모험자 자동 · 던전 · 수련 · 휴식 · 가족. renderStats 때마다 맞추고(b2FocusRefresh, 같은 줄 연결), 직업이 바뀌어 허용되지 않는 선택은 자동으로 초기화. 판정(b2FocusNow → b2FocusValid)도 허용 목록과 나이 범위를 다시 본다.
- S 에 넣지 않고 난수를 부르지 않는다. 관문이 꺼지면 선택 칸이 없고 b2FocusUi 는 언제나 'auto'.

### 11.2 시험

- 단위(Mock DOM · 합성 상태) b2_gates_test 46/46: B2G-8a~8i(그해 적용 · 나이 범위 · 추첨 뒤 초기화 · startLife 초기화(화면 맞추기 · 추첨 초기화를 막은 채) · 직업별 목록 · 허용 안 됨 · 난수 0). 기존 B2G-2b · 6b · 6d · 6e · 6f 는 고른 나이(b2FocusAge)를 함께 넣도록 고침.
- 변이 b2_gates_mutation 16/16 · 오류 0: BGM13 추첨 뒤 초기화 빠짐 · BGM14 새 생애 초기화 빠짐 · BGM15 나이 범위 검사 빠짐 · BGM16 직업별 허용 검사 빠짐 추가.
- 실제 Chromium(158.0.8127.88, 켠 사본) tests/b2_focus_browser_test.js — file:// 18/18 · inline 18/18:

| 요청 | 항목 | 구분 |
|---|---|---|
| 1 11→12 활성화 | B2FB-Q1 10세 이하 화면 꺼짐 · 11세 화면 켜짐 | 실제 진행(시드 4, 첫 선택지 실제 클릭) |
| 2 그해만 적용 | B2FB-Q2 11세에 고른 수련이 12세 추첨에만 쓰이고 그다음 해 추첨은 자동(추첨마다 나이:초점 기록) | 실제 화면 조작 + 실제 진행 |
| 3 다음 해 초기화 | B2FB-Q3 해가 넘어간 뒤 칸 · b2FocusUi 자동 | 실제 진행 |
| 4 환생 | B2FB-Q4 '다시 환생하기' 클릭 → 이전 선택(휴식) 없음 | 실제 화면 조작(생애 종료만 합성 hp) |
| 5 선택지 | B2FB-Q5a 비모험자(실제 진행 아이) · Q5b 모험자(합성 직업) | 실제 진행 / 합성 상태 |
| 6 직업 변경 | B2FB-Q6 모험자 던전 → 비모험자 되면 자동 · 목록 교체 | 합성 상태 |
| 7 S · 난수 | B2FB-Q7a 선택 변경 · Q7b 초기화: S 같음 · Math.random 0, B2FB-5 선택 5회 | 실제 화면 조작 / 합성 상태 |
| 8 던전 자격 | B2FB-Q8 · B2FB-4 비모험자 던전 선택지 없음 · 던전 사건 자격 0 | 합성 상태 |

- 기존 B2FB-1 · 2 · 4 · 5 는 0세 화면에서 칸이 꺼지므로 합성 15세 비모험자로 바꾸고 기대값을 직업별 목록으로 고침. inline 은 같은 창에 다시 쓰면 전역 선언이 겹쳐 QA1b 부분은 새 페이지로 연다.
- 전체 최종 실행: logs/v178_b2/qa1b/units_final_2fa58fc/ — be1c2be(= 2fa58fc + CI 표시) 깨끗한 트리 79/79 통과, Node v22.23.5 · Linux 6.18.44.
- 관문 꺼짐 결과 불변(작성자 로컬): 시드 20261104 · 777 × 3,000 출력이 389b901 과 같음(logs/v178_b2/qa1b/neutral). CI(run 47951521395): 아래 줄에 덧붙인다.
- 초점만 켠 사본(2fa58fc) 2시드 × 3,000 출력 = 관문 꺼짐과 바이트 동일(하네스는 언제나 자동 → 직접 선택 경로를 타지 않음). 켠 사본 48k 재측정은 미실행.
- CI run48k(run 47951521395, be1c2be): "48k: 기준선 875fb92 와 32/32 같음"(logs/v178_b2/qa1b/run48k_2fa58fc_job.log). p1verify 는 작성 시점 실행 중.
- CI p1verify(run 47951521395, be1c2be, 작업 147090549870): 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 136). 로그 logs/v178_b2/qa1b/p1verify_2fa58fc_job.log.

## 12. ChatGPT B2 QA1b 재검수(1차 보류 · 차단 없음) 보완 — 추첨 경계 · 직업 변경(2026-12-08)

- 대상: a484e3f → 8fad171(코드 · 시험) · 1552c96(CI 실행 표시). diff: logs/v178_b2/qa1c/diff_a484e3f_8fad171.patch.
- 관문 모두 꺼짐 · 치료 +15(OFF) · 자동 초점 가중치 없음 · 기준선 875fb92 보존. 활성화 · 기준선 갱신 · main 병합 미실행. 초점 켠 사본 48k 재측정은 별도 계획(미실행).

### 12.1 코드

- setJob 의 `S.job = job;` 바로 뒤(같은 줄)에 b2FocusOnJobChange(): 허용되지 않게 된 초점(모험자→비모험자의 던전, 비모험자→모험자의 일)만 즉시 자동으로, 허용되는 초점은 유지, 화면 칸도 맞춤. 게임에서 S.job 을 쓰는 곳은 setJob 하나뿐(script.js · core 검색, startLife 의 초기 객체 제외).
- 가중치 계산 직전 방어: 후보마다 부르는 b2FocusWeight → b2FocusNow → b2FocusValid 가 허용 목록 · 나이 범위를 다시 본다(읽기만). setJob 을 거치지 않은 직업 변경(합성)에서도 적용되지 않음을 시험(B2FD-8).

### 12.2 추첨 경계 시험 tests/b2_focus_draw_test.js(40/40, Mock DOM · 같은 시드 사본 A(초점) / B(자동) 비교)

| 경로 | 구분 | 확인 |
|---|---|---|
| 1 일반 추첨 | 실제 경로 | 21세 추첨에 수련 1회 · 후보 가중치 수련 표지 ×1.5 · 나머지 같음 · 그 뒤 자동 · 난수 A = B · S 차이는 뽑힌 사건 관련 키만 |
| 2 사건 없음 | 합성 강제(추첨 결과를 none 으로) | 21세 적용 → 22세 추첨 자동 · 난수 A = B |
| 3 재검사 실패 continue | 합성 강제(맵에 없는 후보 반환) · event_recheck_failed 진단 확인 | 21세 적용 → 22세 자동 · 난수 A = B |
| 4 후속 선택 대기 | 실제 경로(pendingFollowup 합성) | 대기 중 추첨 없음 · 초점 유지 · S 그대로 · 난수 0 → 풀린 뒤 21세 1회 |
| 5 성찰 카드 | 실제 경로(실제 reflectionDue · 15세) | 카드 단계 추첨 없음 · 유지 · S · 난수 A = B → 돌아온 뒤 같은 15세 1회 |
| 6 팔나 수여 카드 | 합성 강제(falnaOfferReady · falnaOfferEvent 대체) | (가) 해 넘기기 전 카드: 유지 → 다음 21세 1회. (나) 그해 추첨 자리 카드(21세): 22세 추첨은 나이 범위 밖이라 자동 |
| 직업 변경 | 합성 호출(setJob 직접) | 모험자→비모험자 던전 즉시 자동 · 비모험자→모험자 일 즉시 자동 · 수련 · 가족 · 휴식 유지 · S A = B · 난수 0 |
| 11 → 12 | 실제 경로 | 11세 선택 → 12세 추첨 1회 · 그 뒤 자동. 10세에 넣은 값은 11세 추첨에서 자동 |

- 변이 tests/b2_focus_draw_mutation.js 6/6 · 오류 0: DM1 추첨 뒤 초기화 빠짐 · DM2 setJob 검사 빠짐 · DM3 나이 범위 빠짐 · DM4 해 첫머리 초기화(잘못된 경계) · DM5 허용 초점까지 지움 · DM6 가중치 직전 허용 검사 빠짐.

### 12.3 실제 Chromium(tests/b2_focus_browser_test.js, 21항목)

- 명령 · 환경 · 종료 코드: logs/v178_b2/qa1c/b2_focus_browser_test_file.log · _inline.log 머리 · 끝 줄(명령 `node tests/b2_focus_browser_test.js` / `env BROWSER_LOAD=inline node tests/b2_focus_browser_test.js`, Chromium 158.0.8127.88 · Node v22.23.5 · Linux 6.18.44, 종료 코드 0). file:// 21/21 · inline 21/21.
- 추가: B2FB-Q2 를 '11세 화면에서 고른 초점 → 12세 추첨에만'으로 고정(추첨마다 나이:초점 기록과 연결, 실제 진행). B2FB-Q6b~d [합성 호출] 게임의 setJob 을 직접 불러 renderStats 없이 즉시 자동 · 허용 유지 · 난수 0 — **실제 생애의 직업 변경 사건이 아님**.
- 기존 B2FB-Q6 은 [합성 상태](S.job 직접 대입 + renderStats) — 실제 생애의 직업 변경 아님.

### 12.4 전체 · 결과 불변

- logs/v178_b2/qa1c/units_final_8fad171/: 1552c96(= 8fad171 + CI 표시) 깨끗한 트리 81/81 통과(기존 79 + b2_focus_draw_test · 변이).
- 작성자 로컬: 관문 꺼짐 2시드 × 3,000 출력이 389b901 과 같음(logs/v178_b2/qa1c/neutral). CI(1552c96): 아래 줄에 덧붙인다.
- CI run48k(run 48041327569 https://github.com/tlMark/danmachi-life/actions/runs/48041327569, checkout 1552c96be62aa1cebbe39f5d9001ef6dcf30ee3f): "48k: 기준선 875fb92 와 32/32 같음"(logs/v178_b2/qa1c/run48k_1552c96_job.log).

### 12.5 QA1c 1차 보류(차단 없음) 증거 보완(2026-12-08)

**1. 실행 SHA**
- 정정: §12.4 의 `units_final_8fad171`(81/81)은 **작성자 로컬 실행**이다(CI 아님). 기록된 head 는 1552c96(= 8fad171 + CI 표시 파일 1줄, 게임 · 시험 파일 차이 없음), dirty=0.
- CI: run 48041327569 의 checkout 전체 SHA = 1552c96be62aa1cebbe39f5d9001ef6dcf30ee3f(run48k 작업 로그의 `git log -1 --format=%H` 출력). 이 run 의 p1verify 는 8fad171 에서 등록한 10_b2_focus_draw_test · 19b2d_b2_focus_draw_mutation · 53/54 초점 브라우저를 포함한다. 결과는 아래 줄에 덧붙인다. 이전에 인용된 be1c2be(run 47951521395)는 QA1b 실행이며 QA1c 근거로 쓰지 않는다.
- 증거 보완 시험을 더한 b8629c0(b8629c07ecc102cf51a0a0d76b0fe5a788bd2524, 시험 파일만 추가 · `git diff 8fad171 b8629c0 -- script.js core data.js events.js index.html style.css` 빈 결과)을 **깨끗한 git worktree**(detached, dirty=0)에서 다시 실행: logs/v178_b2/qa1c/units_final_b8629c0/ — 81/81 통과. 각 .log 머리에 명령 · 환경(head · dirty · Node v22.23.5 · Linux 6.18.44), 끝에 종료 코드, 브라우저 로그에 Chromium 158.0.8127.88.
  - b2_focus_draw_test 47/47(명령 `node tests/b2_focus_draw_test.js`, 종료 코드 0) · b2_focus_draw_mutation 6/6 · 오류 0(`node tests/b2_focus_draw_mutation.js`) · b2_focus_browser file:// 21/21(`node tests/b2_focus_browser_test.js`) · inline 21/21(`env BROWSER_LOAD=inline node tests/b2_focus_browser_test.js`).

**2. 팔나 수여 카드 경계(합성 강제: falnaOfferReady · falnaOfferEvent 를 시험이 대체, 실제 수여 조건으로 생긴 카드 아님)** — 원본 logs/v178_b2/qa1c/falna_cases_b8629c0.log

| 단계 | 나이 | b2FocusUi | b2FocusNow | 추첨 기록 | 난수 A / B |
|---|---|---|---|---|---|
| A0 고른 직후 | 20 | 던전 | 던전 | – | – |
| A1 해 넘기기 전 카드(nextYear 첫머리) | 20 | 던전(유지) | 던전 | 없음 | 0 / 0 · S A = B |
| A2 카드 처리 뒤 nextYear | 21 | 자동 | null | 21세: 던전 1회 | 5 / 5 |
| B0 고른 직후 | 20 | 던전 | 던전 | – | – |
| B1 21세 추첨 자리 카드 | 21 | 던전(남음) | 던전 | 없음(21세 소비 안 됨) | 4 / 4 |
| B2 다음 nextYear | 22 | 자동 | null | 22세: ui 던전이지만 now null(나이 범위 밖) | 5 / 5 |

- (A) 카드는 나이가 늘기 전(해를 넘기기 전)에 나오므로, '카드 처리 뒤 같은 해 추첨'은 다가오는 21세 추첨이다. 고른 초점의 해 = 21세.

**3. 직업 변경 경로** — 검색 원본 logs/v178_b2/qa1c/sjob_write_search.txt
- script.js · core/ 에서 `S.job =` 대입은 setJob 한 곳뿐. setJob 호출 8곳: 서포터 고용(1154) · 사건 효과 fx.job(1503) · 서포터 표지(1504) · 병사 표지(1505) · 모험자 표지 해제(1530) · 파밀리아 탈퇴(1532) · 조직 합류(1575) · 파밀리아 입단(1604). core/ 의 job 쓰기 없음.
- setJob 을 거치지 않는 경로: startLife 초기 객체(job 'child', 새 생애라 초점도 초기화) · **롤백 복원**(ROLLBACK_VALUE_FIELDS 에 job, 선택 처리 실패 때 이전 값으로 직접 대입) · renderStatsFromClone(복제본만, 실제 S 아님).
- 실제 사건 효과 경로 시험 B2FD-10(choose() 로 실제 사건 선택지를 고름 — 상태 준비와 choose 직접 호출은 합성, 버튼 클릭 아님): career_pivot '안전한 생업으로 전환한다'(모험자→상인) 던전 즉시 자동 · 수련 유지, join '파밀리아의 문을 두드리고 다닌다'(아이→모험자, 입단이 난수라 시드 1~60 중 처음 모험자가 된 경우) 일 즉시 자동, join '서포터 일을 구한다'(아이→서포터) 일 유지. 실제 사건 경로에서는 applyEffects 끝의 renderStats → b2FocusRefresh 도 같은 검사를 하므로, DM2(setJob 검사 빠짐) 변이는 이 항목이 아니라 setJob 직접 호출 시험 B2FD-7 로 잡힌다.
- 합성 호출 B2FD-7(setJob 직접) · 가중치 직전 방어 B2FD-8(setJob 을 거치지 않은 대입) · 롤백 경로 B2FD-11(합성: 롤백 뒤 초점은 자동으로 남음 · 허용 안 되는 값은 방어로 적용 안 됨)은 따로 구분한다. 실제 생애에서 직업 변경이 일어난 것으로 표시하지 않는다.

### 12.6 QA1c 증거 보완 재검수(1차 보류 · 차단 없음) — 실행 증거 최종 확인(2026-12-08)

게임 코드 변경 없음(script.js 등은 8fad171 그대로). 관문 모두 OFF · 치료 +15 OFF · 자동 초점 가중치 없음 · 기준선 875fb92 보존 · 활성화 / 기준선 갱신 / main 병합 미실행.

**1. CI run 48041327569 최종 결과**(https://github.com/tlMark/danmachi-life/actions/runs/48041327569)

| 항목 | 값 | 근거(원본) |
|---|---|---|
| checkout SHA | 1552c96be62aa1cebbe39f5d9001ef6dcf30ee3f(= 8fad171 + CI 표시 1줄) | 두 작업 로그의 `git log -1 --format=%H` 다음 줄 |
| run 결론 | completed · success | GitHub API runs/48041327569 |
| run48k 작업(147391097745) | success · "48k: 기준선 875fb92 와 32/32 같음" | logs/v178_b2/qa1c/run48k_1552c96_job.log |
| p1verify 작업(147391098067) | success(10:35:52Z ~ 12:40:01Z) | logs/v178_b2/qa1c/p1verify_1552c96_job.log |
| p1_verify 명령 종료 코드 | 1 (`p1_verify exit=1`) | 같은 로그 |
| 실패 목록 비교 | 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(FAILED_STEPS 18, 등록 항목 138, 기록 실패 0) | "판정: 기준선 실패 목록과 같음(역사적 비교만 실패)" · 비교 기준 logs/baseline_main_875fb92/verify_after_creation/failed_steps.txt |
| 10구성 lifeDigest · 875fb92 | 06h_digest10_strict_w2(digest10 10구성을 logs/baseline_main_875fb92/digest10.json 과 strict 비교)와 05h_w2_byte_compare(875fb92 기준선 로그 바이트 비교)는 등록 138개 안에 있고 실패 18개 목록에 없다 → 두 단계 exit 0 | 실패 18개는 모두 05·05a~p · 06·06a~p(875fb92 이전 기준선과의 역사적 비교). 단계별 원본 출력은 아티팩트 linux-verify-p1(ID 16168297906)에 있으나 이 세션은 아티팩트 내려받기가 프록시로 막혀 직접 첨부하지 못함 |

- 서로 다른 실행: (가) CI run48k 의 48k 32/32 = GitHub Actions(ubuntu-24.04 · Node v22.23.4) · 1552c96. (나) CI p1verify = 같은 run · 같은 SHA. (다) 81/81 = **작성자 로컬** 깨끗한 git worktree 두 번 — b8629c0(시험 추가, logs/v178_b2/qa1c/units_final_b8629c0) · b4c5669(롤백 로그 시험 추가, logs/v178_b2/qa1c/units_final_b4c5669), Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88, dirty=0. 세 실행은 서로 다른 실행이다. b8629c0 · b4c5669 의 게임 파일은 8fad171 과 같다(`git diff 8fad171 <sha> -- script.js core data.js events.js index.html style.css` 빈 결과).
- ea21c97(b8629c0 시험 포함) CI run 48050214715: checkout ea21c97282e3c82b08c0a7a4165142e0e0ea327e, run48k 작업(147421743622) success · "48k: 기준선 875fb92 와 32/32 같음"(logs/v178_b2/qa1c/run48k_ea21c97_job.log), measure 9종 success. p1verify 작업(147421743928)은 이 기록 시점(2026-12-08)에 실행 중 → 끝나면 이 줄 아래에 덧붙인다.
  - (덧붙임 2026-12-08) p1verify 작업(147421743928) success(11:29:21Z ~ 13:27:39Z), checkout ea21c97282e3c82b08c0a7a4165142e0e0ea327e, `p1_verify exit=1`: 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(FAILED_STEPS 18, 등록 항목 138, 기록 실패 0). run 48050214715 결론 completed · success. 원본 logs/v178_b2/qa1c/p1verify_ea21c97_job.log.

**2. 롤백 후 초점 방어 — 원본 logs/v178_b2/qa1c/rollback_cases_b4c5669.log**(b2_focus_draw_test B2FD-12, 실제 롤백 함수 takeRollbackSnapshot / restoreRollbackSnapshot 사용, 실패를 일으키는 사건 처리 자체는 합성. 초점 자동 지우기 코드는 추가하지 않음)

| 단계 | 직업 | UI 초점 | b2FocusNow | 비고 |
|---|---|---|---|---|
| R3.0 롤백 직전 | 상인 | 일 | 일 | |
| R3.1 거래 안 setJob(모험자) | 모험자 | 자동 | null | setJob 즉시 검사 |
| R3.2 롤백 직후 | 상인(복원) | 자동 | null | 초점은 S 밖이라 복원되지 않음 |
| R3.3 [합성 주입] UI 던전 남김 | 상인 | 던전 | **null** | 실제 조건 통과 후보 22개 b2FocusWeight 모두 1 · 던전 사건 가중치 모두 1 · S 그대로 · Math.random 0 |
| R3.4 다음 nextYear | 상인 | 자동 | null | 31세 추첨 기록 ui 던전 · now null · 난수 A 5 = B 5 |

- R1(모험자 · 수련 → 상인 → 롤백 모험자): 수련 유지 · now 수련 · 복원 난수 0. R2(모험자 · 던전 → 상인(즉시 자동) → 롤백 모험자): 자동으로 남음.

**3. 팔나 카드 A/B — 원본 logs/v178_b2/qa1c/falna_cases_b4c5669.log**(B2FD-6, 합성 강제: falnaOfferReady · falnaOfferEvent 대체)
- 핵심 줄 A: `INFO 6A.1 첫머리 카드 nextYear {"age":20,"ui":"dungeon","now":"dungeon","draws":[],"rngA":0,"rngB":0,"S_A_eq_B":true}` → `INFO 6A.2 카드 처리 뒤 nextYear {"age":21,"ui":"auto","now":null,"draws":[{"age":21,"now":"dungeon"}],"rngA":5,"rngB":5}`
- 핵심 줄 B: `INFO 6B.1 21세 추첨 자리 카드 nextYear {"age":21,"ui":"dungeon","now":"dungeon","draws":[],"rngA":4,"rngB":4}` → `INFO 6B.2 다음 nextYear {"age":22,"ui":"auto","now":null,"draws":[{"age":22,"ui":"dungeon","now":null}],"rngA":5,"rngB":5}`
- (같은 내용이 b8629c0 실행 원본 falna_cases_b8629c0.log 에도 있다.)

## 13. B2 4개 활성화 · 새 기준선 f02ca56(2026-12-08, 의도적 결과 변경)

승인: 루카 결정 카드 2026-12-08 "4개 활성화·기준선·병합 진행"(ChatGPT QA1c 1차 통과 뒤). main 병합 PR 은 카드 내용대로 이 활성화분에 대한 ChatGPT 확인 뒤에 연다. 가족 3개(B2F_GATES)는 꺼진 채 유지. Codex: 미요청.

### 13.1 변경
- 게임 파일 변경은 script.js 한 줄: `const B2_GATES = { market: true, school: true, treatment: true, focus: true };`(같은 줄 주석). 치료 회복량 +15 · 자동 초점 가중치 없음 · 가족 3개 꺼짐은 그대로(f02ca56).
- tests/lib_b2_gates.js: B2_OFF · b2GatePatch(현재 줄을 읽어 치환) — 꺼진 동작 · 활성화 전(875fb92) 비교용 끈 사본. lib_w2_gates.js 와 같은 방식.
- 의도적 시험 변경(f02ca56): b2_gates B2G-1a 기본 켬 · B2G-2 끈 사본 · B2G-1d 신규(디스크 기본 구성: b2_ 사건 3개 · EVENT_AREA · 가족 3개 꺼짐 · 치료 +15), b2_gates_mutation BGM1 반대 방향(켬 → 끔), b2_focus_draw · b2_focus_browser 는 디스크 줄을 읽어 초점만 켠 격리 사본(시험 내용 불변), a34 · n3a · n3b 의 활성화 전 바이트 대조에 B2_OFF 추가, eventcond LK-11 · sync_2i §8 사건 86 → 89, p4 FA-T2e 오라리오 한정 사건 승인 목록에 b2_market · b2_school · b2_treatment 추가.
- .github/long-run-extra.sh: b2s · b2t · b2a 외 변형은 B2 끔(활성화 전 측정과 같은 구성).
- 새 시험 tests/b2_act_browser_test.js(bc85a37): 사본 패치 없이 디스크 기본 구성을 실제 Chromium 으로 열고, 시드 4 · 11 · 27 생애를 첫 선택지 클릭으로 끝까지 진행. p1_verify 55/56 등록.

### 13.2 새 기준선 logs/baseline_main_f02ca56(c4bebe7)
- 생성: git archive f02ca56 깨끗한 사본 2개(logs/v178_b2/act/mkbase.sh), 작성자 로컬 Linux 6.18.44 · Node v22.23.5, 2026-12-08T14:56:39Z ~ 15:14:30Z, run48k · digest10 exit 0.
- 875fb92 와 비교: tr_20261104 · tr_777 다름(cmp), digest10 0/10 같음, 48k 32/32 파일 다름 — 모두 의도적 변경.
- 교차 확인: 새 48k 16구성 lifeDigest 가 CI run 48050214715 measure (b2a) 작업 147428278464 의 B 열(875fb92 구성 + B2 4개 켠 사본)과 16/16 같다(logs/v178_b2/act/base_run/b2a_measure_147428278464_lifedigest.txt). 즉 활성화한 깨끗한 사본 = 검수받은 켠 사본 측정 구성.
- 결과 변화(같은 b2a 측정, A = 875fb92 깨끗한 사본, B = B2 4개 켬, 48k): 종료 사유 hp 4,016 → 3,053(−963) · event 1,219 → 1,119(−100) · natural 42,765 → 43,828(+1,063). 사건 발생 생애 b2_market 2,223 · b2_school 2,395 · b2_treatment 6,373 · b2_borrow 0(가족 꺼짐). 생애 말 직업 adventurer −449 · retired +534 · merchant +62. 런타임 예외 0 · 불변식 16/16(양쪽). 원본 logs/v178_b2/act/base_run/measure_b2a_147428278464_job.log.
- p1_verify: 05i_b2_byte_compare · 06i_digest10_strict_b2 추가(현재 판정 필수 비교). 예상 실패 목록 = 875fb92 의 역사적 18개 + 이번 변경으로 역사적 비교가 되는 6개(05e · 05f · 05h · 06e · 06f · 06h) = 24개(verify_after_creation/failed_steps.txt). CI 경로(linux-verify.yml 실패 목록 · 48k 해시, windows-verify.yml BL)를 f02ca56 로 바꿈.

### 13.3 시험(작성자 로컬)
- 첫 실행(작업 트리, 커밋 전) 69/81 — 실패 12개는 모두 관문 꺼짐 전제 · 활성화 전 대조 시험(원본 logs/v178_b2/act/units_first). 13.1 의 의도적 시험 변경 뒤 81/81(units_pre_commit).
- 깨끗한 git worktree c4bebe7(dirty=0) 81/81: logs/v178_b2/act/units_c4bebe7(Chromium 158.0.8127.88: b2_focus_browser file 21/21 · inline 21/21, b2_reflect_browser file 4/4 · inline 4/4).
- b2_act_browser_test(bc85a37 작업 트리, 게임 파일 = f02ca56): file 6/6 · inline 6/6(logs/v178_b2/act/browser/). [실제 화면 조작] 시드 4 · 11 · 27 생애 끝까지(종료 나이 74 · 33 · 84) 페이지 · 콘솔 오류 0, 초점 칸이 다음 추첨 나이 12 미만이면 꺼짐 · 12 이상이면 켜짐, 실제 진행 중 b2_treatment 표시 1회(시드 11, 22세). 시장 · 진학 사건은 이 세 생애에서 나오지 않았다(실제 빈도는 48k 측정 값).
- 변이: b2_gates_mutation 16/16 · b2_focus_draw_mutation 6/6(판정기 대조 통과).

#### 13.3.1 최초 실패 12개 ↔ 최종 대응표(QA 2026-12-09 보완)

원본: 최초 = logs/v178_b2/act/units_first(작업 트리 f02ca56 직전, script.js 관문 줄만 켬 · 시험 미수정), 활성화 전 = logs/v178_b2/qa1c/units_final_b4c5669(깨끗한 worktree), 최종 = logs/v178_b2/act/units_c4bebe7(깨끗한 worktree, dirty=0) 및 logs/v178_b2/act/units_f815d59(현재 HEAD 깨끗한 worktree, 아래 13.3.3). 시험 diff = logs/v178_b2/act/qa_tests_diff_6e0f25b_f02ca56.patch(11파일 +47 −15, 그중 lib_b2_gates.js 신규 18줄).

분류: **[ON]** B2 기능의 켠 동작 검증 · **[OFF]** 끈 격리 사본의 기존 동작 검증 · **[89]** 사건 수 86 → 89 에 따른 승인 목록 · 사건 목록 대조 · **[기준]** 기준선 비교 대상 변경(활성화 전 원본과의 바이트 대조).

| # | 최초 실패 시험 · 실패 항목(최초 결과) | 실패 원인 | OFF 전제 깨짐? | 분류 | 변경한 시험의 새 검증 대상 | 약화 아님 근거 | 최종(c4bebe7) 결과 · 종료 코드 |
|---|---|---|---|---|---|---|---|
| 1 | b2_gates_test B2G-1a(디스크 관문 = 모두 꺼짐) · B2G-2a/2b/2c(꺼짐: b2_ 사건 없음 · 초점 null · 보정 0) — FAIL 42/46 | 디스크 기본값이 켬으로 바뀜. B2G-2 는 디스크 기본 사본(makeCtx())에서 꺼짐 동작을 봄 | 예 | [ON] B2G-1a · 신규 B2G-1d / [OFF] B2G-2 | B2G-1a: 디스크 줄 = 4개 켬(1회). B2G-2: 같은 항목을 끈 사본 gate({}) 에서 확인. 신규 B2G-1d1~4: 디스크 기본 EVENTS 에 b2_ 3개(b2_borrow 없음) · EVENT_AREA 등록 · B2F 3개 꺼짐 · 치료 +15 | 항목 46 → 50(삭제 0). B2G-2 의 판정식 그대로, 사본만 바뀜. 변이 BGM2 · BGM3(관문 안 봄)이 최종에서 B2G-2c · B2G-2b 로 잡힘. B2G-4~8(켠 사본 기능 시험) 변경 없음 | PASS 50/50 · exit 0 |
| 2 | b2_gates_mutation BGM1(관문 기본 켜짐) — FAIL 15/16, "치환 대상 0회" | 변이 원문 `market: false,` 가 디스크에 없음 | 예 | [ON] | BGM1 방향 반대: 디스크 `market: true,` → `false,` 로 바꾸면 B2G-1a 가 잡아야 함 | 변이 16개 유지. 최종 BGM1 잡힘(B2G-1a). 최초 실행의 BGM2~16 '잡힘'은 기준 시험이 이미 실패한 상태라 무효였고, 최종에서 기준 50/50 위에서 다시 잡힘 | PASS 16/16 · exit 0 |
| 3 | b2_focus_draw_test B2FD-0d(디스크 관문 꺼짐) + B2FD-1~12 예외 — FAIL 3/16(블록) | 초점만 켠 사본 패치의 치환 원문이 '꺼짐 줄' 고정 → 일치 0회 | 예(패치 원문) | [ON] 초점 기능(격리 사본) / [ON] B2FD-0d | ON 패치가 디스크 줄을 읽어 `focus: true` 만 켠 줄로 바꿈. B2FD-0d: 디스크 = 4개 켬 · 꺼짐 줄 없음 | 만든 사본이 활성화 전(8fad171) 사본과 같음: `f02ca56 기반 초점만 켠 사본 == 8fad171 기반` true(logs/v178_b2/act/qa_offcopy_equiv.txt). 항목 53 = 53. 판정식 변경 없음 | PASS 53/53 · exit 0 |
| 4 | b2_focus_draw_mutation DM1~DM6 — FAIL 0/6(오류 6) | 기준 시험(3)이 예외로 끝나 변이 판정 불가 | 예(간접) | [ON] | 변경 없음(파일 그대로) | 3 을 고친 뒤 DM1~6 모두 지정 항목으로 잡힘, 판정기 대조 통과 | PASS 6/6 · exit 0 |
| 5 | b2_focus_browser_test(file) — 예외 "관문 줄을 찾지 못함" | 사본 만들기가 '꺼짐 줄' 고정 | 예(패치 원문) | [ON] 실제 Chromium | 디스크 줄을 읽어 초점만 켠 사본(관문 줄 1회 일치 확인) | 3 과 같은 사본 동등성. B2FB-0(사본 = 초점만 켬) 포함 21 = 21 | PASS 21/21 · exit 0 |
| 6 | b2_focus_browser_test(inline) — 같은 예외 | 같음 | 예 | [ON] | 같음 | 같음 | PASS 21/21 · exit 0 |
| 7 | a34_text_test A34-T2a/T2c/T2d — FAIL 21/24 | 활성화 전 기준(2a11d7f 계열)과 EVENTS · EVENT_AREA 바이트 대조인데 b2_ 3개가 끼고 순서가 밀림 | 예 | [기준] | 대조용 끈 사본 패치에 B2_OFF 추가(P3N1_OFF · C8_OFF · W2_OFF 와 같은 방식) | OFF 사본 script.js = 8fad171 script.js(관문 줄 주석만 다름, qa_offcopy_equiv.txt). 비교 기준 · 허용 차이(dive1 · legend_clash) 그대로, 항목 24 = 24 | PASS 24/24 · exit 0 |
| 8 | n3a_test RF-17a 5항목 — FAIL 87/92 | 같음(활성화 전 EVENTS 대조) | 예 | [기준] | P3N1_OFF 에 B2_OFF 추가 | 7 과 같음. 항목 92 = 92 | PASS 92/92 · exit 0 |
| 9 | n3b_test RF-9b 2항목 — FAIL 89/91 | 같음 | 예 | [기준] | P3N1_OFF 에 B2_OFF 추가 | 7 과 같음. 항목 91 = 91 | PASS 91/91 · exit 0 |
| 10 | eventcond_test LK-11a(86개 · 전부 ok) · LK-11c(id 유일 86) — FAIL 58/60 | 실제 EVENTS 가 89개 | 예 | [89] | LK-11a: 89개 전부 형식 통과 · LK-11c: id 유일 89 | 형식 검사 대상이 b2_ 3개까지 넓어짐(검사 강화). 판정식 그대로, 항목 60 = 60 | PASS 60/60 · exit 0 |
| 11 | p4_test FA-T2e(locationIn orario 사건 = 승인 목록 4개) — FAIL 166/167 | b2_market · b2_school · b2_treatment 가 cond.locationIn: ['orario'] | 예 | [89] | 승인 목록 7개(기존 4 + b2_ 3개, 이름 명시) — 정확 일치 비교 유지 | 목록 외 사건이 하나라도 생기면 여전히 실패(정확 일치). 항목 167 = 167 | PASS 167/167 · exit 0 |
| 12 | sync_2i_test §8(EVENT_AREA 86개 전수) — FAIL 1/109(실패 1건) | 실제 EVENTS 89개 | 예 | [89] | 89개 전수가 EVENT_AREA 를 가짐 | 전수 검사 유지(대상 +3). 항목 109 = 109 | PASS 109/109 · exit 0 |

- ON 동작은 1(B2G-1a · B2G-1d) · 2 · 3~6(초점 격리 사본) 과 별도 b2_act_browser_test(디스크 기본 그대로 실제 Chromium, file 6/6 · inline 6/6)가 맡고, 켠 사본 기능 시험 B2G-4~8 은 이번에 바뀌지 않았다.
- OFF 동작은 1(B2G-2 끈 사본)이 맡는다. 끈 사본이 활성화 전 게임과 같다는 근거 = qa_offcopy_equiv.txt 3줄 모두 true.
- [89] 3건은 숫자 · 목록만 바꿨고 정확 일치 · 전수 검사 형태를 유지했다. [기준] 3건은 비교 대상(활성화 전 기준)을 그대로 두고 대조 사본을 끈 상태로 만든다.
- 남은 한계(참고): 신규 B2G-1d 에 전용 변이는 없다(관문 줄은 BGM1 이 덮음). 필요하면 시험 추가 diff 를 먼저 제출한다.

#### 13.3.2 시험 diff
- logs/v178_b2/act/qa_tests_diff_6e0f25b_f02ca56.patch — 활성화 커밋의 시험 변경 전체(a34 · b2_focus_browser · b2_focus_draw · b2_gates_mutation · b2_gates · eventcond · lib_b2_gates(신규) · n3a · n3b · p4 · sync_2i).
- logs/v178_b2/act/qa_p1verify_diff_c4bebe7.patch — p1_verify 05i/06i 등록. logs/v178_b2/act/qa_tests_diff_f02ca56_bc85a37.patch — b2_act_browser_test 신규 · p1_verify 55/56.

#### 13.3.3 최종 깨끗한 worktree 실행(QA 2026-12-09)
- 현재 HEAD f815d59(게임 파일 = f02ca56), git worktree dirty=0, Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88, 작성자 로컬. 83/83 통과(단위 · 변이 77 + 브라우저 b2_reflect · b2_focus · b2_act 각 file/inline 6). 원본 logs/v178_b2/act/units_f815d59/(시험마다 명령 · 환경 · 종료 코드 · 전체 출력).
- 이번 보완에서 게임 코드 · 시험 코드 변경 없음(기록 · 보고서만). 상태: B2 4개 켬 · B2F 3개 꺼짐 · 치료 +15 · 자동 초점 가중치 없음 · 기준선 f02ca56 보존 · main 병합 미실행.

### 13.4 CI
- run 48091756503(https://github.com/tlMark/danmachi-life/actions/runs/48091756503): checkout c4bebe7e7b398e6321daa57e8ff65772482aa834, GitHub Actions ubuntu-24.04 · Node v22.23.4, run 결론 completed · success.
  - run48k(147566966536) success: "48k: 기준선 f02ca56 와 32/32 같음" — 작성자 로컬에서 만든 새 기준선을 CI 가 다른 환경에서 재현(logs/v178_b2/act/run48k_c4bebe7_job.log).
  - p1verify(147566967134) success(15:17:51Z ~ 17:34:30Z): `p1_verify exit=1`. 명령 자체는 역사적 비교 24건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(FAILED_STEPS 24, 등록 항목 140, 기록 실패 0, "판정: 기준선 실패 목록과 같음"). 새 필수 비교 05i_b2_byte_compare · 06i_digest10_strict_b2 는 등록 140개 안에 있고 실패 24개에 없다 → 통과(logs/v178_b2/act/p1verify_c4bebe7_job.log). 등록 140 = c4bebe7 기준(55/56 b2_act_browser 는 bc85a37 에서 등록, 이 run 에 없음).
  - measure 9종 모두 success. 핵심(logs/v178_b2/act/ci_measure/):
    - b2a(B2 4개 켬 · 가족 꺼짐) vs 깨끗한 사본: lifeDigest 16/16 같음 · 종료 사유 차이 0 → 디스크 기본값 = b2a 구성.
    - w2(B2 끔 = 활성화 전 구성) vs 깨끗한 사본: 16/16 다름, 종료 사유 hp 3,053 → 4,016(+963) · event +100 · natural −1,063 = 13.2 의 활성화 효과를 반대 방향으로 정확히 재현.
    - b2s(+ 가족 3개 켬) vs 깨끗한 사본: 16/16 다름, hp +1 · event +34 · natural −35. 가족 3개 활성화 측정(다음 단계)의 첫 자료. 가족 3개는 꺼진 채다.
- 로컬과 CI 는 서로 다른 실행이다: 기준선 생성 · 단위 81/81 · b2_act_browser = 작성자 로컬(Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88), run48k · p1verify · measure = CI.
- run 48120270359(f815d59, checkout f815d59512f244d67cc9aa07e7c25469e68f4a9b, 55/56 b2_act_browser 포함): completed · success. run48k "48k: 기준선 f02ca56 와 32/32 같음". p1verify `p1_verify exit=1`: 명령 자체는 역사적 비교 24건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(FAILED_STEPS 24, 등록 항목 142, 기록 실패 0). 원본 logs/v178_b2/act/run48k_f815d59_job.log · p1verify_f815d59_job.log.
- Codex: 미요청. Windows 실행: 미실행.

### 13.6 QA2 1차 통과 뒤 추가 변이 · Windows 시험(2026-12-09, 루카 승인)
- ChatGPT B2 활성화 QA2 1차 통과(2026-12-09). 루카 승인: BGM17~20 실행 · Windows 시험 실행 · 결정 카드 "BGM17~20·Windows 끝나면 바로 병합".
- c7d0afe(시험만): b2_gates_mutation BGM17~20(디스크 진학 · 치료 · 초점 관문 끔, 가족 형편 관문 켬 → B2G-1d 지정 항목), b2_gates_test B2G-1 묶음 제목 '관문 기본 켬', B2G-1d4 를 치료 사건이 없을 때 예외 대신 FAIL 로(설계안과 다른 점: BGM18 첫 실행이 '오류'로 끝나 판정 불가였음 — 원본 logs/v178_b2/act/qa3/b2_gates_mutation_local_first.log). 변이 20/20(logs/v178_b2/act/qa3/b2_gates_mutation_local.log).
- Windows 1차(run 48198625123 기존 목록 · 48198735872 B2 시험 추가 목록, crlf true/false 각각): engine_p2_test 만 실패(E2-3 · PF-14a 가 사건 86개를 기대). 나머지(tr 2시드 기준선 f02ca56 과 바이트 동일, digest10 strict, 단위 · B2 변이, b2_focus · b2_act Chromium file/inline) 통과. 원본 logs/v178_b2/act/qa3/windows/.
  - 원인: engine_p2_test 는 로컬 실행기 · p1_verify 에 등록되어 있지 않아 활성화(f02ca56) 때 돌리지 않았다. §13.3.1 의 '최초 실패 12개'는 실제로는 13개였다(작성자 누락).
  - d5bdc41(루카 결정 카드 "수정 포함해 통과 뒤 병합"): 사건 86 → 89 두 줄([89] 분류와 같은 종류). 고치기 전 637/639 → 뒤 639/639(logs/v178_b2/act/qa3/extra/). 로컬 실행기에 engine_p2 · n2_rollback · region_p3 추가(n2_link_test 는 기준 사본 인자가 필요한 시험이라 제외 — 인자 없이 실행하면 '미실행' 2건, 활성화와 무관).
- 재실행: Windows run 48207770834(d5bdc41) completed · success, crlf true/false 모두 실패 0. 깨끗한 git worktree d5bdc41 86/86(logs/v178_b2/act/qa3/units_d5bdc41). Linux CI run 48198626920(40a425c) success: 48k 기준선 f02ca56 32/32, p1verify 명령 자체는 역사적 비교 24건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 142).
- 상태: B2 4개 켬 · B2F 3개 꺼짐 · 치료 +15 · 자동 초점 가중치 없음 · 기준선 f02ca56. Codex: 미요청.
