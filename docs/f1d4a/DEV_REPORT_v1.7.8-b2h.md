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

## 6. ChatGPT B2H 1차(통과 · 보완 1건) 반영 + 루카 빈도 결정(2026-12-09) — 커밋 1d891b8, 관문 2개 꺼짐 유지
### 6.1 부모의 과거 대상 25%
- 루카 결정 카드 '절반 정도'를 고른 직후 "절반 정도가 아니라 한 25퍼로 해주세요" → B2H_DATA.ppTargetPct 25. 부모가 있는 아이 중 시드 해시 pp_target 가 25 미만인 아이만 parentPast 를 가진다(난수 0, 게임 고유).
- 시험 H-4b(대상 밖이면 없음) · H-4f(300시드 대상 비율 17~33%), 변이 BHM15(대상 비율 무시) 잡힘.
### 6.2 revealedAt 의미 = 사건이 화면에 표시된(선택한) 나이
- 이전(c5d96e4 ~ d76dc8d): b2hYearly 가 다음 해 나이 진행 뒤 저장해 revealedAt = 표시 나이 + 1 이었다. 이번 새 시험을 이전 코드(d76dc8d 사본)에 돌리면 H-7b 실패 — 표시 6 → revealedAt 7 등(qa1/h7_before_d76dc8d.log).
- 수정: revealedAt = S.age − 1(b2hYearly 는 선택한 해의 다음 해, 나이 +1 진행 직후 한 번 불림). 주석에 의미 명시.
- 시험 H-7 [실제 경로 · 켠 사본]: 5 · 8 · 10 · 15세에서 nextYear → 강제 추첨으로 실제 표시(표시 나이 6 · 9 · 11 · 16) → 실제 선택지 클릭(더 알아본다 / 담아 둔다) → '다음 해로' → b2hYearly. 8개 사례 모두 revealedAt = 표시 나이, 처리 나이 = 표시 나이 + 1. 값은 INFO 줄로 로그에 남김. 변이 BHM16(처리 나이로 저장) 잡힘.
### 6.3 실행(로컬 Linux 6.18.44 · node v22.23.5 · Chromium 158.0.8127.88)
- b2h_test 35/35 · b2h_mutation 16/16(BHM6 는 대상 조건이 같은 줄에 붙어 치환 대상 문자열만 맞춤, 첫 실행 '오류 1' 기록 남김) · b2h_browser 켠 사본 file 20/20 · inline 20/20(부모의 과거 표시 2/6) · 전체 86개 n2_link 기준 사본 미지정 2건(기존) 외 통과. 끈 상태 tr 2개 = 기준선 fc5ae5c. 원문 logs/v178_b2/hidden/qa1/.
### 6.4 CI Linux run 48354444462(checkout 1d891b8)
- run48k 기준선 fc5ae5c 32/32 같음 · measure b2hr 16/16 같음(재능 공개 결과 불변).
- measure b2h(대상 25%): 불변식 16/16 · 예외 0 · gateViol 0. b2_parent_past 표시 생애 11,258/48,000(23.5%) · 팔나 생애 −22 · 파밀리아 생애 −39 · 사망 hp 3,044→2,908(−136) · 사건 사망 −17 · 자연사 +153.
- 참고: §3.2 의 45,288/48,000(94.35%)은 w30 · 대상 100%(c5d96e4) 측정값으로 그대로 둔다.
- p1verify(작업 148483633092): 명령 자체는 역사적 비교 26건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 160, 기록 실패 0). Windows run 48354512429: crlf false · true 모두 65단계 exit=0. 원문 qa1/ci_48354444462/.
- 추가 확인(ChatGPT QA1 재검수, BHM6): logs/v178_b2/hidden/qa2/README.md — 깨끗한 사본 16/16, BHM6 은 H-4b 로 잡힘.
### 6.5 남은 사용자 확인(게임 고유) — 재능 공개 40/60 · 직업 가중치 · 마법 수식 30% · 6~16세 · w30 · 인연 +2. 대상 비율 25% 는 루카 결정.

## 7. 활성화(루카 승인 2026-12-10 "승인합니다", ChatGPT B2H QA2 1차 통과 뒤) — 커밋 a29b041 · 기준선 163b01c
승인 범위: 두 관문 켜기 + 기준선 갱신 + 값 확정(재능 공개 출생 40% / 징후 60% · 부모 직업 가중치 현재값 · 마법 모험자 30% · 인연 +2 · 대상 25%). B2H main 병합은 ChatGPT 최종 검수 뒤 루카에게 따로 확인한다(이번 제출에 병합 없음). A2(실제 재능 발현) · 크로조 혈통은 넣지 않았다.
### 7.1 바뀐 것(a29b041)
- script.js 관문 줄: `B2H_GATES = { reveal: true, parentPast: true }`.
- **QA 뒤 게임 코드 변경(공개)**: 관문만 켠 첫 로컬 실행에서 engine_p2 PF-14a 가 b2_parent_past 사건의 text 접근자(getter, "accessors EVENTS.91.text")를 EVENTS 데이터 위반으로 검출했다. 그래서 (1) applyB2HGates 의 `Object.defineProperty(D,'text',{get:b2hPPText})` 를 지우고, (2) 사건 기본 text 를 '부모의 옛이야기' → '어린 시절, 부모의 옛이야기를 알게 되었다.'(b2hPPText 의 부모 없음 문구와 같음)로 바꾸고, (3) showEvent 의 say 줄(기존 줄 덧붙임)에서 b2_parent_past 일 때만 새 함수 b2hEventText(e) 로 화면 본문을 만든다. 상태 · 난수 소비는 같다 — 48k lifeDigest 가 getter 판(1d891b8) CI b2h 측정 B 열과 16/16 같다(§7.3). diff 원문 logs/v178_b2/hidden/act/diff/script_1d891b8_a29b041.diff.
- 시험(의도적 변경 주석 포함): 사건 수 91 → 92(eventcond LK-11a/c · engine_p2 E2-3/PF-14a · sync_2i §8 · b2_act_browser B2A-0 · b2f_act_browser B2FA-0), 끈 전제 시험에 B2H_OFF 연결(a34_text · n3a · n3b · b2_gates gate()), b2h_test H-0a 켜짐 기대 · 켠 쪽 시험은 gate({}), 변이 BHM1 켬→끔. 새 tests/lib_b2h_gates.js(B2H_OFF). diff logs/v178_b2/hidden/act/diff/tests_1d891b8_a29b041.diff.
### 7.2 로컬(Linux 6.18.44 · node v22.23.5 · Chromium 158.0.8127.88, 작성자 실행)
- 첫 실행(관문만 켬): 실패 10 — logs/v178_b2/hidden/act/first_run/SUMMARY.
- 수정 뒤: tests/*_test.js · *_mutation.js 85개 중 n2_link(기준 사본 인자 없는 2건 '미실행', 기존) 외 전부 통과, 시험 수 qa1 과 같음. b2h_mutation 16/16. Chromium(실제) b2h_browser 20/20 · b2_act_browser 6/6 · b2f_act_browser 10/10, file:// 와 inline 각각. 원문 act/units · act/browser.
### 7.3 새 기준선 logs/baseline_main_a29b041(로컬 생성, PROVENANCE.txt)
- git archive a29b041 깨끗한 사본. tr 2개 exit=0 · 불변식 통과, fc5ae5c 와 다름(의도적). digest10 10구성 exit=0 · inv · exc 0, fc5ae5c 와 0/10(의도적, act/base/h_d10_vs_fc.txt). run48k 16구성 exit=0.
- 48k lifeDigest = CI 48354444462(1d891b8) measure b2h B 열 16/16(act/base/h_new_digests.txt · h_ci_b2h_B.txt).
- 끈 사본(B2H 2개 false): tr 2개가 fc5ae5c 기준선과 바이트 동일(act/base/h_off_cmp.txt).
- p1_verify: 05k_b2h_byte_compare · 06k_digest10_strict_b2h 추가, 05j · 06j 는 역사적 비교로. 예상 실패 28 = 26 + 05j/06j(verify_after_creation/failed_steps.txt).
### 7.4 CI Linux run 48517513212(checkout 163b01ce2570aa8e1c26ac1f01ab9d1b2e28714b, ubuntu-24.04, node v22.23.4)
- run48k: exit=0, 기준선 a29b041 와 32/32 같음.
- measure b2h: A(깨끗한 사본) = B lifeDigest 16/16(켠 상태가 기본), b2_parent_past 생애 11,258 · 차이 0, 불변식 16/16 · 예외 0. measure b2hr(재능 공개만, 부모의 과거 끔): B 열 lifeDigest 가 fc5ae5c 기준선 값과 같다(physical/20261104 1665647466 등) — 재능 공개는 결과 불변, 부모의 과거만 결과를 바꾼다.
- p1verify(작업 149051333297, 163b01c): 판정 실패 — 실패 목록이 기준선 예상 28개에 더해 22_a34_browser_file · 23_a34_browser_inline 2개(신규). 원인과 수정은 §7.6.
- 원문 logs/v178_b2/hidden/act/ci_48517513212/.
### 7.5 CI Windows run 48517516451(node v22.23.4, MINGW64 10.0.26100)
- crlf false · true 모두 65단계 exit=0, tr 2개 기준선 a29b041 와 바이트 동일. 원문 act/ci_win_48517516451/.
### 7.6 CI p1verify 1차 실패(신규 2건) → 시험 수정
- 원인: tests/a34_browser_test.js A34-B1([합성] 재능 목록을 무재능 1개로 두고 startLife → 출생 줄에 A4 무재능 설명)이 재능 공개 켜짐에서는 성립하지 않는다. 켜진 상태에서 무재능은 출생 때 '타고난 재능: 아직 드러나지 않았다'로 숨기고, 징후 뒤 '(타고난 재능: 무재능)' 한 줄만 낸다(설계대로). 로컬 재현: 7/8 실패(A34-B1).
- 작성자 누락: 활성화 로컬 실행에서 Chromium 시험은 b2h · b2_act · b2f_act 3개만 돌렸다. 이번에 p1_verify 에 등록된 Chromium 단계 40개(20~29 · 32~39 · 43~64)를 같은 명령으로 모두 돌려 40/40 exit=0 을 확인했다(logs/v178_b2/hidden/act/browser_all/SUMMARY, a34 수정 뒤).
- 수정(시험만, 게임 코드 불변): A34-B1 은 같은 페이지에서 B2H_GATES.reveal 을 잠시 false 로 두고(끝나면 되돌림 · 되돌림 확인) A4 설명 표시를 본다. 새 A34-B1h 는 켠 상태에서 무재능이 출생 때 숨겨지는지 본다. a34_browser file 9/9 · inline 9/9.
### 7.7 화면 영향(루카 참고)
- 재능 공개가 켜지면 A4 에서 고친 무재능 설명 문구("팔나를 받아도 … 마도서 같은 계기로 …")는 실제 생애 화면에 더 이상 나오지 않는다(무재능은 출생 때 숨김 → 징후 뒤 '(타고난 재능: 무재능)'). 설계서 D-B2_HIDDEN_r1 의 '무재능은 공개 문구 없이' 그대로다. 설명을 징후 줄에 붙일지는 루카 선택 사항(결과 불변 문구 변경)이다.
### 7.8 CI Linux 재실행 run 48546258972(checkout 73fe409e626e2cc23fdd4adb39708a6a6efef595, ubuntu-24.04, node v22.23.4)
- 16작업 모두 success. run48k: 기준선 a29b041 와 32/32 같음.
- p1verify(작업 149151104797): 명령 자체는 역사적 비교 28건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 항목 162). 05k · 06k · 22/23_a34_browser 통과.
- Windows 는 163b01c 실행(65/65 ×2)을 그대로 쓴다: 73fe409 는 tests/a34_browser_test.js 만 바꿨고 windows-verify 는 그 시험을 돌리지 않는다(재실행 미실행).
- 원문 logs/v178_b2/hidden/act/ci_48546258972/.
### 7.9 자기 검토(10항목)
1 범위: 승인된 두 관문 · 기준선만. A2 · 크로조 없음. 2 불변식: tr · digest10 · 48k 불변식 통과, 비모험자 던전 노출 없음(부모의 과거는 지역 surface). 3 결과 변경 분리: 48k = 켠 사본 측정과 같음, 끈 사본 = 이전 기준선. 4 QA 뒤 코드 변경 공개(§7.1, getter → 표시 함수, 결과 불변 확인). 5 시험 변경은 모두 '의도적 변경' 주석. 6 기존 시험 · 기준선 삭제 없음. 7 로컬 · CI · Windows 구분, 합성(a34 · b2h 브라우저) vs 실제 생애(48k) 구분. 8 누락 1건(Chromium 전체 미실행)을 CI 가 잡음 → 보완 · 교훈 기록. 9 원작 표기: 값은 모두 게임 고유. 10 남은 일: ChatGPT 최종 · B2H main 병합 루카 확인 · §7.7 무재능 설명 문구 선택.
