# 개발 보고서 v1.7.8-ui2 : 시작 화면 안내 두 줄 · 연인 성별 이성 고정

기준: main 2c5aae8 (PR 27 병합). 작업 브랜치 claude/project-thread-n6jenn. main 병합 · 배포 미승인. Codex 미요청.

## 1. 요청 (루카, 2026-12-24)
- 시작 화면 안내를 두 줄로 바꾼다.
- 연인 성별은 무조건 이성으로 한다.

## 2. 바뀐 것
| 파일 | 내용 |
|---|---|
| index.html | 안내 문구의 첫 문장 뒤에 줄바꿈 |
| style.css | 안내 문구 최대 폭 360px → 480px (둘째 줄이 PC에서 다시 꺾이지 않게) |
| script.js (W14 묶음) | 고르는 칸 삭제, 기본값 `opposite` 고정. 예전에 브라우저에 저장된 선택(`danmachi.partnerGender`)은 불러올 때 지움. `w14SetPref` 는 예전 기록 재연용으로만 남고 저장하지 않음 |
| lt_collect.js | 플레이 기록의 `settings.w14` 를 실제 값에서 읽음 |
| tests/lib/lt_replay_lib.js | 고르는 칸이 없으면 `w14SetPref` 로 기록된 값을 적용 |
| tests/lib_ui2_approved.js (새) | 승인된 변경 되돌림 표 (되돌리면 2c5aae8 과 SHA 같음) |
| tests/w14_gender_test.js · w14_browser_test.js · u4_screens_browser_test.js · w15_hazard_qa1_test.js · lt_r2_collect_browser_test.js | 의도적 시험 변경: 고르는 칸이 있다는 기대를 '없음 · 항상 이성' 으로 바꾸고, 예전 값 재연을 추가 |

## 3. 게임 결과에 미치는 영향
- 이전 기본값은 '상관없음'(반반)이었고, 시뮬레이터와 기준선도 이 값으로 돌았다.
- 연인 성별은 화면 표시에만 쓰인다. 사건 조건 · 확률 · 난수 · lifeDigest 에 들어가지 않는다. 기준선 갱신은 필요 없다.
- 예외: 제노스 연인은 성별 구분이 없는 기존 규칙(게임 고유)이라 표시가 이전처럼 반반이다.
- 이미 모인 기록: 전체 상태 비교(fullDigest)에는 연인 성별이 들어가므로 기록된 설정값을 적용해야 재연이 맞는다. 'same' · 'any' · 'opposite' 세 값으로 확인했다. 서버 검증(LT-R3) · 지난 생애(HF) 브랜치는 자체 재연 코드에서 `w14SetPref(st.w14)` 를 써야 한다(이 브랜치 범위 밖).

## 4. 작성자 실행 (Linux 컨테이너 · Node v22.24.0 · Chromium 159.0.8154.112)
로그: logs/ui2/. 작성자 실행이며 독립 검수가 아니다.

| 시험 | 구분 | 결과 |
|---|---|---|
| w14_gender | Node | 38 통과 |
| w14_browser | Chromium file · inline | 16 · 16 통과 (PC 폭 정확히 두 줄 포함) |
| u4_screens | Chromium file · inline | 34 · 34 통과 |
| u1_layout | Chromium file · inline | 65 · 65 통과 |
| b1b_heavy / b1b_browser / hs15_browser | Node / Chromium file / Chromium file | 32 / 17 / 13 통과 |
| w15_hazard_qa1 · rng_sites | Node | 34 · 140 통과 |
| lt_r2_collect (기록과 재연) | Chromium, 재연은 file · inline | 60 통과 |
| 3,000생애 × 시드 20261104 · 777 | 시뮬레이터 | 출력이 기준선 602675e 와 바이트 단위로 같음 |

b1b · hs15 · w15 · rng · w14_gender · lt_r2 · 3,000생애는 안내 폭(style.css) 한 줄을 바꾸기 전에 돌렸다. 게임 코드는 그 뒤로 바뀌지 않았고, 최종 판은 아래 CI 가 전부 다시 돈다.

## 5. GitHub 전체 실행
실행 대기 중. 결과는 끝난 뒤 적는다.

## 6. 10항목 자기 검토
1. 요청 반영: 두 줄 · 이성 고정 모두 반영.
2. 결과 불변: 3,000생애 두 시드 기준선과 같음.
3. 핵심 규칙: 연애 · 가족 · 팔나 상태 모델과 판정은 바꾸지 않음.
4. 난수: 새 난수 지점 없음(rng_sites 통과).
5. 저장 자료: 예전 선택값 하나만 지움. 다른 저장값은 건드리지 않음.
6. 예전 기록: 세 설정값 재연 일치.
7. 화면: PC(1100px)에서 두 줄. 휴대폰(390px)에서는 둘째 문장이 폭보다 길어 한 번 더 꺾임.
8. 원작 표기: 새 원작 설정 없음. 이성 고정은 게임 고유 규칙.
9. 범위: PT3 · PT4 · 소재(AV) 변경과 섞지 않음.
10. 미실행: Windows, 실제 휴대폰, Codex.
