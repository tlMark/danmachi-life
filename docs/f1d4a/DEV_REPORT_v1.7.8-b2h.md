# DEV_REPORT v1.7.8-b2h — 숨겨진 재능 공개 시점 · 부모의 과거(관문 꺼짐)

- 작성: Claude · 2026-12-09 · 작업 브랜치 claude/project-thread-e8c4ey · 구현 커밋 c5d96e4(전체 c5d96e4a942ecf3ca091f9b6e735d5c4980cfa26)
- 근거: 설계 docs/f1d4a/D-B2_HIDDEN_r1.md §6 · §8 · §9, 루카 승인 2026-12-09 "재능·혈통 설계안 구현: 승인하고 실행해 주세요!"(ChatGPT B2F 활성화 최종 1차 통과 회신과 함께)
- 상태: 관문 B2H_GATES { reveal: false, parentPast: false } — 디스크 결과 불변. 활성화 · 기준선 갱신 · main 병합은 하지 않음(별도 승인). Codex 미요청.

## 1. 구현 범위
| 항목 | 내용 | 등급 |
|---|---|---|
| reveal(A1) | 재능을 출생 때 공개(40%) 또는 재능의 징후 나이(3~11세)에 처음 공개(60%), lineageSeed 해시 · 난수 0. 무재능은 출생 때 숨기고 징후 뒤 "(타고난 재능: 무재능)" 한 줄. 화면 문구만, S 필드 없음 | 게임 고유(비율). 분위기 근거는 §9 고대 영웅 사례(2차 자료 · 미확인) — 문구에 쓰지 않음 |
| parentPast(HD-2) | 출생 때 살아 있는 부모 1명의 옛 직업(게임 직업 9종, 가중치 농부 20 · 상인 16 · 종업원 12 · 대장장이 10 · 병사 10 · 모험자 10 · 치유사 8 · 길드 직원 8 · 서포터 6, 모험자의 30% 는 '마법을 쓰던 모험자'). S.household.parentPast = { parentId, parent, job, magic, revealedAt }. 6~16세 사건 b2_parent_past(once · w30 · surface): 살아 있으면 회상, 돌아가셨으면 유품 문구. '더 알아본다' 인연 +2 / '담아 둔다' 변화 없음 | 게임 고유(비율 · 나이 · 인연 값) |
| 넣지 않은 것 | 크로조 혈통(루카: 벨프는 선조 환생), 실제 재능 발현 A2(원작 권 · 쪽 근거 뒤 r2), 사건 가중치 효과(설계 §6 '소폭'은 이번에 넣지 않음 — 효과는 기록 + 인연뿐) | — |
- 불변식: 능력치 5종 · 레벨업 · 팔나 · 직업 · 파밀리아 · 연애 상태 불변(H-4e · BHM12), 비모험자 던전 비노출(사건 지역 surface, 문구에 '던전' 없음, gateViol 0).
- 기존 줄 연결 4곳(같은 줄 덧붙임): 출생 줄 재능 부분 → b2hBirthTalent(꺼짐 = 이전 문자열 그대로) · b2fInitHousehold(); b2hInit(); · b2fYearly(); b2hYearly(); · recordTalentSign(...) && b2hRevealAfterSign().

## 2. 시험(로컬: Linux 6.18.44 · node v22.23.5 · Chromium 158.0.8127.88)
- tests/b2h_test.js 32/32: [정적] 관문 · 연결 · 난수 없음 · 꺼짐 문자열, [합성 · 끈/켠 사본] 240시드 난수 호출 수 · S 동일(reveal), 300시드 parentPast 분포 · 마법 수식 · 독립, [실제 경로] nextYear → 추첨 → 버튼 → 다음 해: 징후 나이 공개 1번, 사건 표시 · 인연 +2 · 표지 정리 · once, 6세 전 · 16세 뒤 · 비대상 미노출, 유품 문구.
- tests/b2h_mutation.js 14/14 잡힘 · 오류 0 · 판정기 대조 통과.
- tests/b2h_browser_test.js(켠 임시 사본, 실제 화면 조작, 시드 4 · 11 · 27 · 58 · 73 · 90): file:// 24/24 · inline 24/24. 출생 공개 2/6, 징후 공개 4, 부모의 과거 표시 6/6.
- 전체 tests/*_test.js + *_mutation.js 85개: 84 통과 + n2_link 기준 사본 미지정 2건(기존과 같음). eventcond 는 새 적재 함수 예외 LK-S8a6 추가 뒤 62/62(첫 실행 60/61 = 의도적 시험 변경 필요 확인).
- b2_family_test: ChatGPT B2F 활성화 1차 후속 참고 반영 — 주석 · 시험 이름 '관문 꺼짐' 문구를 현재 상태로(검사 · check id 불변, 34/34).
- 원문: logs/v178_b2/hidden/units/ · browser/.

## 3. 측정
### 3.1 로컬(작업 트리 tar 사본 · 관문 줄만 치환, logs/v178_b2/hidden/b2h_d10.sh)
- 끈 상태(디스크): tr 2개 = 기준선 fc5ae5c 바이트 동일.
- reveal 만 켬: tr 2개 = 기준선 바이트 동일, digest10 10/10 동일(strict_r.txt) → 결과 불변 확인.
- 둘 다 켬: digest10 0/10(의도적, 10구성 exit=0 · completed 3000 · inv=true · exc=0, strict_both.txt), tr 2개 allInvariantsPassed true.
### 3.2 CI Linux run 48319154131(checkout c5d96e4a942e…, ubuntu-24.04)
- run48k: 기준선 fc5ae5c 32/32 같음(디스크 결과 불변).
- measure b2hr(reveal 만): 깨끗한 사본과 lifeDigest 16/16 같음.
- measure b2h(둘 다 켬, 깨끗한 사본 A 대비 B): 불변식 16/16 · 예외 0 · gateViol 0. 주요 차이: b2_parent_past 표시 생애 45,288/48,000 · 팔나 생애 −168 · 파밀리아 생애 −185 · 사망 hp 3,044→2,973(−71) · 사건 사망 +12 · 자연사 +59 · b2_borrow +373 · 숨겨진 유산 +13 · 최종 직업 상인 +71 · 모험자 −115. 원인(추론): 6~16세 사건 슬롯 하나를 차지해 다른 사건(입단 · 신성문자 등) 표시가 조금 밀림. 능력치 공식 · 판정은 그대로.
- p1verify(작업 148356607575): 명령 자체는 역사적 비교 26건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공. 등록 항목 160개(이전 156 + 10_b2h_test · 19b2h_b2h_mutation · 63/64_b2h_browser), 기록 실패 0건. 원문 ci_48319154131/p1verify.log.
### 3.3 CI Windows run 48319239605
- verify(crlf=false) 성공: 65단계 exit=0, B_b2h_test · C_b2h_browser file/inline 포함. verify(crlf=true) 성공: 65단계 exit=0(win_verify_true.log).

## 4. 루카 확인이 필요한 값(게임 고유, 원작 근거 없음)
1. 재능 출생 공개 비율 40%(징후 공개 60%).
2. 부모 옛 직업 가중치(위 표) · 마법 수식 30%.
3. 부모의 과거 사건 빈도: 지금 w30 · 6~16세 · 한 번이라 거의 모든 아이(94%)가 겪음. '드물게'를 원하면 w 를 낮추거나 시드 해시로 대상 비율을 정할 수 있음.
4. 효과: 인연 +2 만. 설계서의 '사건 가중치 소폭'(예: 모험자 부모 → 모험자 지망 사건 가중치)은 넣지 않음.

## 5. 10항목 자기 검토
1 범위: 설계 §6 · §8 의 A1 · HD-2 만, B2 · A2 제외. 2 게임 코드: script.js 끝 새 블록 + 기존 줄 4곳 덧붙임. 3 불변식: 끈 · 켠 사본 모두 inv=true · 예외 0 · gateViol 0. 4 결과 변경: parentPast 만(관문 꺼짐), reveal 은 결과 불변(16/16 · 10/10). 5 관문: 키 · 값 검사, 적재 시 1회 가드. 6 시험 삭제 0(b2_family_test 는 문구만). 7 file:// · inline 따로. 8 합성 · 실제 구분(시험 머리줄 표기). 9 로컬 · CI 구분(§3.1 · §3.2). 10 남은 일: ChatGPT 1차 → 루카 값 확인 → 활성화 · 기준선(별도 승인), main 병합 별도.
