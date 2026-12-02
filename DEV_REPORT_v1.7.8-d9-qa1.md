# 개발 보고 — D-9 ChatGPT 1차 QA 반영 · C1Y-4 나 (v1.7.8-d9-qa1, 2026-12-02)

- 대상 QA: ChatGPT 1차 — D-9 구현 a4cd636 / 보고서 5f10812, 판정 차단 1 · 수정 2 · 참고 3(1차 검수 보류).
- 사용자 결정(같은 메시지, DECISION_LOG **v45**): C1Y-4 **나** · D-9 main 병합 승인 · P6 AL-1 ~ AL-6 권장안 · P6 구현 착수 · D-9 구현 착수(재확인).
- 구현 커밋: **ace1038**(작업 브랜치 `claude/project-thread-tpjne1`, a4cd636 · 5f10812 위). 기록 커밋: 이 보고서가 든 커밋.
- **판정: 결과 불변 변경.** 두 시드 tr 바이트 동일 2/2 · lifeDigest 10/10 · 깨끗한 사본 48k 32/32 가 기준선 40a7c7a 와 같다. 새 기준선 불필요(만들지 않음).

## 1. QA 항목별 처리

| 항목 | 처리 | 근거 |
|---|---|---|
| **B-1** C1Y-4 세부 정책 미승인 | 지적 수용. a4cd636 의 `exempt_no_clock`(가)은 R3-4 임시값이었지 C1Y-4 승인이 아니었다. 사용자 결정 **나** 를 v45 에 기록하고 `CONVERSION_1Y.godReturn = 'exempt_clock'` 으로 바꿨다(P-1 자체는 예외 · 시계 갱신 → P-1 뒤 1년 안 P-2 · P-3 · P-4 막힘). 등급: 게임 고유 규칙(원작 미확인) | script.js `CONVERSION_1Y` · CY-1m · CY-F2 |
| **F-1** 열린 동기화 범위 | 세 상황을 실제 코드 호출로 시험했다(§2). **a4cd636 에 실제 틈이 있었다**: 범위 안에서 개종 뒤 탈퇴 · 팔나 해제로 현재 상태가 active 가 아니게 되면 I-1 비교가 그 개종을 잊어, 같은 범위 안 두 번째 개종이 허용됐다(CY-F1c-5 · CY-F1d-5 변이로 재현). **보강**: 가장 바깥 범위 토큰(S 밖)에 안쪽 범위 시작 · 끝 시점의 상태 · holder 관찰을 남기고 시계가 이를 전이 기록 순서(trIndex)대로 끼워 넣는다. 범위 끝 기록(시작 · 끝 차이 1건)이 중간 개종을 담지 못하면 `conversion_1y_mid_lost` 를 syncInvariantLog 에 남겨 하네스 실패로 드러낸다(기록 모델 · S 필드 변경 없음) | §2 · §3 |
| **F-2** 가/나 차이 | P-1 직후 같은 해 P-2 · P-3 · P-4(P-4 는 합성 — 사건 데이터에 rebind 없음)를 가 · 나 각각 실제 함수로 실행, 시계 L · 차단 · 난수 · 상태 · 거부 기록 · 연표를 나란히 정리 | §4 · `logs/v178_d9_qa1/cy_f2_table.json` |
| R-1 | 확인만(변경 없음) | — |
| **R-2** 결과 불변 · 48k 발동 0 | **48k 실제 생애(ace1038 분석 사본)에서 1년 규칙 거부 기록(conversion_1y) 0건 · 늦은 검사(conversion_1y_late) 0건 · 중간 누락(conversion_1y_mid_lost) 0건.** 규칙의 차단 동작은 합성 · 변이 시험(CY-2 ~ CY-7 · CY-L · CY-M · CY-F1 · CY-F2)으로만 입증된다 | §5 |
| **R-3** p1_verify 실패 14 = 기준선 목록 | 원본 파일 대조 명시: `diff logs/v178_d9_qa1/p1_verify_run1/failed_steps.txt logs/baseline_main_40a7c7a/verify_after_creation/failed_steps.txt` → 앞 14줄 같음, 차이는 아래 6줄(환경: 얕은 복제)뿐. 같은 대조를 5f10812 의 `logs/v178_d9/p1_verify_run2/failed_steps.txt` 에 다시 실행 → **diff 출력 없음(동일)** | §6 |

## 2. F-1 시험(tests/d9_qa1_test.js CY-F1a ~ F1g)

바깥 범위는 시험용 후속 선택 종류(t_kind)로 연다 — 실제 진입점 `chooseFollowup → withScope('followup')`. 안에서는 실제 게임 함수만 부른다([합성 사건 · 합성 상태]).

| 상황 | 실제 코드로 발생? | 범위 안 시계(수정 뒤) | 범위 끝 | 롤백 뒤 | a4cd636 시계(변이) |
|---|---|---|---|---|---|
| ① active loki → rebind hermes → rebind loki (CY-F1a) | A→B 발생, B→A 는 1년 규칙 거부(via rebind) | L 30 · 막힘 | active loki→active hermes 1건, L 30 · lastHolder hermes · 진단 0 | ok · 기록 · 소속 · 이력 원복 · L null · lastHolder loki · 토큰 해제 | 같음(I-1 이 잡음) |
| ① active loki → 탈퇴 → 재입단 (CY-F1b) | **불가**: conversionPending 은 범위 끝에서만 갱신 → legacy_rejoin 기본 가드 거부(1년 규칙 아님) | — | — | — | — |
| ① unbound(loki) → hermes → 탈퇴 → loki (CY-F1c) | A→B 발생, 두 번째(B→A)는 **수정 뒤 거부** | 탈퇴 뒤에도 L 30 · lastHolder hermes | 시작 · 끝 unbound → 기록 0 → `conversion_1y_mid_lost` 1(pre L 30 / post L null) | ok · 원복 · L null · 진단 0 | **탈퇴 뒤 L null → loki 재입단 허용**(틈 재현) |
| ② sealed(hermes, L 25) → freya 입단 · 수여 → 팔나 해제 → 탈퇴 → ares 입단 · 수여 시도 (CY-F1d) | sealed→active→sealed 발생, ares 수여는 **수정 뒤 보류 · 거부** | 해제 뒤에도 L 30 · lastHolder freya | sealed→sealed → 기록 0 → mid_lost 1 | ok · 전이 · 팔나 · 이력 · falna 표지 원복 · L 25 | **해제 뒤 L 25 · lastHolder hermes → ares 수여 허용** |
| ③ 시작 = 끝(unbound), 중간 개종 1 (CY-F1e) | 발생 | 개종 직후 · 탈퇴 뒤 L 30 | 기록 0 · conversionPending 불변 · mid_lost 1 | ok · 원복 · 진단 0 | — |
| 대조: unbound → 재입단 1건(실제 흔한 경우, CY-F1e-5) | 발생 | L 30 | 기록 1 · 진단 0 | — | 같음 |

- CY-F1f: 관찰 함수 · 시계 — S 불변 · 난수 0, 범위 밖 관찰 없음, 변화 없으면 관찰 0건.
- CY-F1g [정적]: EVENTS · MODS 의 효과(fx, 조건 cond 제외) 중 한 효과 안 다중 소속 · 팔나 전이 조합 **0건**, MODS.familias fx(입단 직후 중첩 apply)에 전이 키 0, 후속 선택 종류 = relocate · recruit_after_fail 둘뿐. → 현재 데이터에서 ①(unbound 시작) · ② · ③ 은 도달하지 않는다. 48k 관측 Q-4 "한 시도에 개종 2건 이상 0" 과 일치.
- 남는 한계(기록): 범위가 닫힌 뒤에는 시계가 전이 기록만 본다. 그래서 ③ 같은 중간 개종은 범위 끝에서 **하네스 실패로 드러날 뿐 기록에 남지 않는다**. 기록까지 남기려면 falnaTransitions 기록 모델 변경(사전 승인 항목)이 필요해 하지 않았다. 앞으로 사건 데이터가 이 조합을 만들면 p1_verify(두 시드)와 48k 가 실패한다.

## 3. 바꾼 것(ace1038)

| 파일 | 내용 |
|---|---|
| script.js | `CONVERSION_1Y.godReturn = 'exempt_clock'`(C1Y-4 나) · `syncOuterToken`(모듈 변수, S 밖) · `withScope`: 바깥 범위 토큰 obs, 안쪽 범위 시작 · 정상 종료 때 `syncObserveMid()` · `conversionClock`: obs 를 trIndex 순서로 병합(열린 정상 범위 · 현재 S 일 때만) · `syncAtScopeEnd`: obs 가 있으면 닫기 전 · 후 시계 비교 → 다르면 `conversion_1y_mid_lost`. 새 Math.random 0 · 새 S 필드 0(+36 / −7) |
| tests/d9_qa1_test.js(새) | CY-F1a ~ F1g · CY-F2, 43 검사 |
| tests/d9_conversion_1y_test.js | **의도적 시험 변경**: CY-1m 기대값 exempt_no_clock → exempt_clock, CY-L2 변이 치환 문자열 같은 값으로, CY-L1e 이름만(검사 식 그대로) |
| tests/rng_sites_test.js | **의도적 시험 변경(줄 이동만)**: 직접 393→394, 1666→1695, 1916→1945, 2012→2041, 2044→2073, 2133→2162 / 호출 917→946, 1496→1525, 1621~1623→1650~1652, 1668→1697, 1937→1966. 지점 수 · 분류 그대로 |
| tests/p1_verify.sh | `10_d9_qa1_test` 등록(기존 항목 그대로) |

## 4. F-2 가 / 나 나란히(CY-F2, 합성 시작 상태 · 실제 함수, 나이 30, P-1 = 실제 `apply({ godReturn: 'regrant' })` → hermes)

| 시도(같은 해) | 정책 | P-1 뒤 L | 시도 전 막힘 | 결과 | 난수(시도) | 상태 · 보유 신 | 거부 기록 | 연표 |
|---|---|---|---|---|---|---|---|---|
| P-2 탈퇴 → 다른 신 재입단 | 가 | null | 아니오 | 허용 | 1 | active · freya, L 30 | 0 | 0 |
| | **나** | **30** | **예** | **거부** | **0** | unbound · 없음 | conversion_1y · via rejoin · mode legacy_rejoin | W-1 1줄 |
| P-3 봉인 → 다른 신 입단 → 수여 카드 | 가 | null | 아니오 | 같은 해 카드 → 받음 | 0 | active · freya, L 30 | 0 | 0 |
| | **나** | **30** | **예** | **카드 보류(표지 유지)**, 31세 카드 표시 | **0** | sealed · 소속 freya | conversion_1y · via falna_offer | W-2 1줄 |
| P-4 rebind [합성 — 데이터 미도달] | 가 | null | 아니오 | 허용 | 1 | active · freya, L 30 | 0 | 0 |
| | **나** | **30** | **예** | **거부** | **0** | active · hermes(P-1 신) | conversion_1y · via rebind · mode legacy_rebind | W-1 1줄 |

- 공통: P-1 자체는 가 · 나 모두 1년 제한의 예외(직전 개종 같은 해에도 재수여, 늦은 검사 진단 0). P-1 후보 선택 난수 1 은 두 정책이 같다(같은 hermes). 나: 다음 해(31) P-4 허용. P-2 의 전이 원인 `unclassified` 는 시험이 rollFamilia 를 바깥 범위에서 직접 불렀기 때문(사건 효과 경로면 legacy_rejoin).
- 원시 표: `logs/v178_d9_qa1/cy_f2_table.json`.

## 5. 시험 · 회귀 결과(실행한 것만)

환경: Linux 6.18.44(클라우드 컨테이너) · Node v22.23.5 · Chromium 158.0.8127.36(Playwright) · 4 vCPU.

| 항목 | 결과 | 유형 |
|---|---|---|
| 문법(`node --check` *.js core tests) | 실패 0 | 정적 |
| tests/d9_qa1_test.js | **PASS 43/43** | 합성(Mock DOM) + 변이 + 정적 |
| tests/d9_conversion_1y_test.js | **PASS 97/97** | 합성 + 실제 진행(CY-10d 3생애 · CY-L2 400생애 × 2) |
| p1_verify 1차(작업 트리 = ace1038, 11:29:54Z → 12:40:35Z) | 등록 72 · 실패 20 = 역사적 비교 14 + **환경 6**(얕은 복제라 `git show <옛 커밋>` 실패: 10_a34_text · 10_fsr_g1 · 10_n3a · 10_n3b · 31_rng_timer · bg:rngtests) | 실제 생애 + 단위 + Chromium |
| 환경 6건 재실행(`git fetch --unshallow` 뒤 해당 시험만) | **a34_text 18/18 · fsr_g1 11/11 · n3a 88/88 · n3b 87/87 · rng_timer 22/22 PASS**(bg:rngtests = 30 + 31 묶음, 30 은 1차에서 139/139 통과) | `logs/v178_d9_qa1/p1_verify_rerun_failed/` |
| 05c 두 시드 tr 바이트 비교(기준선 40a7c7a) | **바이트 동일 2/2** | 실제 생애 3,000 × 2 |
| 06c lifeDigest strict | **동일 10/10** | 실제 생애 |
| 38 · 39 d9 Chromium | **file:// 6/6 · inline 6/6** | 실제 Chromium(상태는 합성 주입) |
| 깨끗한 사본 48k(git archive ace1038, 11:30:09Z → 11:46:11Z) | **16/16 exit 0 · 32/32 SHA 동일**(기준선 48k_SHA256SUMS) | 실제 생애 48,000 |
| D-9 관측 재실행(분석 사본 ace1038, → 12:07:38Z) | Q-1 ~ Q-8 · E-3 통과 · tr 16/16 기준선 동일 · 개종 690(P-1 688 · P-2 1 · P-3 1 · P-4 0) · M-5 0 · M-6 0 · M-9 앞 0 / 뒤 0 · **conversion_1y · _late · _mid_lost 0건** | 실제 생애(분석 사본) |
| Windows · 다른 Node 판 · 수동 플레이 | **미실행** | — |
| ChatGPT 1차(이번 변경) · Codex | **미요청**(독립 검수 아님) | — |

- 나(exempt_clock)로 바꿔도 결과가 같은 이유: 48k 에서 P-1 뒤 1년 안 다른 개종 시도가 0(M-9 뒤 0)이라 시계 갱신이 판정에 쓰이지 않는다. 관찰(obs)은 읽기만 한다.

## 6. R-3 대조 명령(원본 파일)

```
$ diff logs/v178_d9/p1_verify_run2/failed_steps.txt logs/baseline_main_40a7c7a/verify_after_creation/failed_steps.txt
(출력 없음 — 동일)
$ diff logs/v178_d9_qa1/p1_verify_run1/failed_steps.txt logs/baseline_main_40a7c7a/verify_after_creation/failed_steps.txt
15,20d14   (← 환경 6줄만 추가, 1 ~ 14 줄 동일)
```

## 7. 불변식

| 불변식 | 확인 |
|---|---|
| 은퇴 · 도피 · 부상 · 흑룡 · 영웅은 사망 아님 | 생애 끝 판정 변경 없음, 48k 32/32 |
| 파밀리아 · 직업 · 가족 · 연애 · 팔나 독립 | 상태 모델 · 기록 모델 변경 없음(관찰은 S 밖) |
| 실제 / 육체 나이 | 시계는 S.age 만(CY-1p · 1q 유지) |
| 팔나 · 능력치 5종 · 레벨업 공식 | 변경 없음(CY-S8, 난수 지점 수 불변) |
| 비모험자 던전 사건 비노출 | 사건 데이터 변경 없음 |
| 원작 표기 | 1년 기한 = 원작(U-2r). C1Y-4 나 · 범위 관찰 · mid_lost = 게임 고유 |

## 8. 자기 검토 10항목

1. 범위: C1Y-4 값 · F-1 보강 · 시험 · 기록만. 위임 밖 변경 없음(기록 모델 변경은 하지 않고 한계로 적음).
2. 결과 불변: tr 2/2 · digest 10/10 · 48k 32/32 · 관측 tr 16/16.
3. 난수: 새 Math.random 0, 관찰 · 시계 난수 0(CY-F1f · CY-1r).
4. S 필드: 새 필드 0. `syncOuterToken` 은 모듈 변수, 예외 때 finally 에서 해제(CY-F1a-4).
5. 롤백: 세 상황 모두 예외 롤백 뒤 기록 · 시계 원복(CY-F1a-4 · c-6 · d-6 · e-4).
6. 경계: 범위 밖 · 비정상 기준값(pending_after_exception)에서는 관찰을 쓰지 않음.
7. 의도적 시험 변경 2건(d9_conversion_1y 기대값 · rng_sites 줄 이동) 분리 기록.
8. 실패를 성공으로 쓰지 않음: p1_verify 1차 20 실패를 그대로 적고 원인별로 나눔.
9. 합성 · 변이 · 실제 생애 구분 표기.
10. 남은 위험: 범위 닫힌 뒤 중간 개종은 기록이 아니라 하네스 실패로만 드러남(§2 끝).
