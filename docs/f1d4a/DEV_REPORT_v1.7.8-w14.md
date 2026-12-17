# 개발 보고서 v1.7.8-w14 — W14 성별(관문 꺼짐)

- 작성: Claude (Opus 5.5) · 2026-12-16 · 기준 main 497e42a(W-4 · #15 켜짐) + 작업 브랜치 8079b14(r7) · 9d7e930(설계) · 구현 커밋 17b38a0
- 설계: docs/f1d4a/D-W14_GENDER_REQUEST_r1.md — 루카 결정 카드(2026-12-16 12:39Z) "권장안 전부로 구현"(D14-1 A · D14-2 A · D14-3 A · D14-4 1단계만 · D14-5 A).
- 상태: **관문 W14_GATES.gender = false 로 제출**. 켜기는 사용자 승인 뒤(사전 승인 게이트: 상태 모델 변경). ChatGPT 1차 미검수. Codex 미요청(다음 Codex 는 구현률 100% 때).
- 결과 영향: **결과 불변 목표 기능**. 켠 사본에서도 생애 결과 · 난수열이 기준선과 같아야 통과로 설계했고, 그렇게 측정됐다(§3). 성별은 사건 조건 · 확률 · 수치 어디에도 쓰지 않는다.

## 1. 변경 파일
| 파일 | 변경 |
|---|---|
| script.js | 파일 끝에 W14 블록 추가(#15 블록 다음). **중간 줄 수정 0**(연결은 모두 파일 끝에서 기존 함수 감싸기: b2hInit · b1bPrepareBirth · GameCore.Relations.createRomanticPartner · createChild · bondListLines · u2RenderPanel · u4RenderResult) |
| tests/w14_gender_test.js | 신규 36항목(정적 8 · 합성 20 · Mock DOM 실제 경로 120시드 5 · 변이 3) |
| tests/w14_browser_test.js | 신규, 실제 Chromium(file · inline) 14항목 |
| tests/hs15_skip_test.js | **의도적 시험 변경**: #15 정적 검사 범위(BLK)를 W14 표지 앞까지로 한정(파일 끝까지 읽던 범위에 W14 블록이 들어옴). W14 블록은 W14-0 이 따로 본다 |
| tests/p1_verify.sh | 10_w14_gender_test · 94/95_w14_browser 등록(추가 항목) |
| .github/workflows/windows-verify.yml | B_w14_gender_test · C_w14_browser file/inline 추가 |
| .github/long-run-extra.sh · linux-verify.yml | 측정 변형 w14(현재 구성 + W14 켬, 깨끗한 사본과 같아야 함) 추가 |
| docs/f1d4a/D-W14_GENDER_REQUEST_r1.md | 설계 요청서(9d7e930) |
| logs/v178_w14/ | 시험 · 측정 로그 |

## 2. 동작(켠 상태, 1단계 = 표시 · 기록)
- 출생 직후(lineageSeed 확정 뒤) `S.gender` = 'female' | 'male'(제노스 null). 파생 시드 `fnv(lineageSeed, 'w14:self')` + murmur3 섞기의 낮은 비트로 50 : 50. 아마조네스는 언제나 'female'. 로그에 "**딸**로 태어났다." / "**아들**로 태어났다." 한 줄.
  - 섞기를 넣은 이유(구현 중 발견): FNV-1a 의 최하위 비트는 입력 글자의 최하위 비트와 선형이라, 그대로 쓰면 자녀 'child:N' 의 성별이 id 홀짝으로 번갈아 나오는 등 패턴이 생긴다. 4,000 연속 시드 시험에서 정확히 2000/2000(교대)으로 드러나 고쳤다 → 1992/2008.
- 연인: 생성될 때 `rel.gender` 기록. 시작 화면 '연인 성별'(상관없음 = 파생 시드 50 : 50 · 이성 · 동성, 저장 키 danmachi.partnerGender, S 밖, 환생하기 때 그 생애에 적용). 아마조네스 주인공의 연인은 계속 아마조네스가 아니다(기존 규칙 그대로).
- 자녀: `rel.gender` 기록, 이름 '자녀' → '딸' / '아들'(사망 문구 "딸이(가) …" 등은 기존 이름 규칙으로 자연히 따라감).
- 무작위 이름(이름 칸을 비움): 성별 목록(PT_NAMES 30개를 여 15 · 남 15로 나눈 것, 게임 고유)에서 파생 시드로 다시 고름. 직접 쓴 이름은 그대로.
- 화면: 인물 기록 첫머리 "여성 · 휴먼 · …", 관계 목록 "연인 · 남성(…)", 묘비 "여성 · … 출신 휴먼 · 향년 …".
- 시뮬레이터 · 시험 하네스(startLife 직접)는 연인 설정 = 상관없음.
- 원작 등급: 아마조네스 여성 고정 → **게임 기존 규칙**(원작 근거 권 · 쪽 확보 전까지 이 등급으로 표시, ChatGPT 설계 확인 조건 3). 비율 · 연인 설정 · 이름 목록 · 제노스 성별 없음 → 게임 고유 규칙.

## 3. 실행 결과(작성자 실행, Ubuntu 24.04.5 · Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88 · 4 vCPU)
| 명령 | 종료 | 결과 | 종류 |
|---|---|---|---|
| node --check script.js | 0 | OK | 문법 |
| node tests/w14_gender_test.js | 0 | 36/36 | 정적 · 합성 · 실제 경로(Mock DOM, 120시드) · 변이 |
| node tests/w14_browser_test.js | 0 | 14/14 file | 실제 Chromium · 실제 화면 조작 |
| BROWSER_LOAD=inline node tests/w14_browser_test.js | 0 | 14/14 inline | 실제 Chromium(저장소 접근 거부 → 메모리 값으로 동작) |
| rng_sites · rng_timer · engine_p2 · n3b · eventcond · w4_magic · hs15_skip · b2h · b1b_heavy | 0 | 140 · 22 · 639 · 91 · 64 · 22 · 23 · 35 · 32 | 기존 시험(hs15 는 의도적 범위 변경 뒤) |
| u1_layout · u2_panel · u3_log · u4_screens · pt1 · b1b · s14_source 브라우저 file / inline | 0 | 65 · 27 · 40 · 30 · 23 · 17(file)/16(inline) · 16 — 모두 통과 | 실제 Chromium |
| 디스크(꺼짐) · 켠 사본 test_runner 3,000생애 × 20261104 · 777 | 0 | 넷 모두 기준선 3d82f63 과 바이트 동일(기준선 파일 끝의 `exit=0` 줄 제외 — 기준선은 래퍼가 덧붙인 줄) | 실제 생애 |
| 디스크(꺼짐) · 켠 사본 digest10 + digest10_strict(3d82f63) | 0 · 0 | 둘 다 STRICT PASS 10/10 | 실제 생애 |
| 디스크(꺼짐) · 켠 사본 48k | 0 · 0 | 둘 다 기준선 3d82f63 과 32/32 해시 동일 | 실제 생애 |
| p1_verify 전체 · CI 48k · 측정 w14 · Windows | — | CI 3baeb70 — §5 | CI |

- W14-3(120시드, Mock DOM): 켠 사본 = 디스크 결과 · 사건 · 표지 120/120, 난수 호출 수 120/120, 여 65 · 남 55, 연인 104명 모두 성별 기록, 자녀 80명 모두 딸/아들, 디스크 생애에 gender 필드 0.
- 변이(변이 사본 — 정상 코드 판정 아님): M1 아마조네스 고정 지움 → W14-1e 깨짐, M2 성별에 게임 난수 → 난수 호출 수 달라짐, M3 동성 설정 무시 → W14-2a 깨짐. 셋 다 검출.
- Chromium: 켠 사본에서 '동성'으로 시드 1 · 2(여성) · 3(남성) 실제 생애 → 출생 문장 · 인물 기록 · 묘비 · 이름 목록 · 연인 = 주인공 성별 · 자녀 딸/아들 · 오류 0, 같은 시드 디스크 → 결과 같음 · 성별 표시 없음(file · inline 모두).

### 3.1 48k · digest10
- 방법: 커밋 17b38a0 을 `git archive` 로 꺼낸 깨끗한 사본 두 개(/tmp/w14off = 디스크 그대로 꺼짐, /tmp/w14on = 관문 줄만 true 로 치환 1회)에서 `MAX_PARALLEL=2 node logs/v178_f1/tools/run48k.js <사본> <출력>`, `node logs/v178_f1/tools/digest10.js <사본> <json>` 뒤 `node tests/digest10_strict.js <json> logs/baseline_main_3d82f63/digest10.json 3d82f63`.
- 48k: 꺼짐 16구성 exit 0 · 켬 16구성 exit 0, 생애 기록 JSON 16 + test_runner 로그 16 = 32개 해시가 기준선 logs/baseline_main_3d82f63/48k_SHA256SUMS.txt 와 **꺼짐 32/32 · 켬 32/32 같음**(logs/v178_w14/48k/off_SHA256SUMS.txt · on_SHA256SUMS.txt).
- digest10: 꺼짐 · 켬 모두 STRICT PASS 10/10(lifeDigest · rngCallDigest · exit 0 · 3000생애 완주 · 불변식 통과, logs/v178_w14/48k/d10_*_strict.log).
- **구분(ChatGPT 1차 참고 1)**: 위 48k 32/32 · digest10 10/10 은 **W14 켬/끔 동등성 시험**(작성자 로컬, 기준선 3d82f63 대조)이다. CI p1_verify 로그의 digest10 strict 항목 06 · 06a~06p 가 '0/10 동일'로 실패한 것은 옛 기준선(F1 · a1 · … · p5)과의 **역사적 비교**이며 W14 와 무관하다(기준선 생성 때부터 실패 목록에 있음). 현재 기준선 3d82f63 대조 06q 는 CI 에서도 통과.
- 해석: 켠 상태도 결과 불변 → 활성화해도 기준선 갱신이 필요 없을 것으로 예상(CI 측정 변형 w14 로 다시 확인). 균형 비교(전후 통계)는 결과가 같아 불필요.

## 4. 불변식 점검
- 팔나 · 능력치 5종 · 레벨업 공식 · 위업, 사망 · 은퇴 · 도피 · 부상 판정: 바꾸지 않음(코드 경로에 성별 조건 없음 — W14-0h 정적 검사: events.js · 블록 밖 script.js 에 gender 낱말 0).
- 파밀리아 · 직업 · 가족 · 연애 · 팔나 상태 독립: `S.gender` 는 새 독립 필드, 연인 · 자녀는 기존 관계 레코드에 표시용 `gender` 만 더함(관계 전이 규칙 불변).
- 실제 나이 / 육체 나이 · 비모험자 던전 사건: 관계 없음.
- 이전 생애 승계 없음(새 S), 옛 기록(성별 없음)은 표시만 생략(W14-2j · 2l). 저장 데이터: 게임이 localStorage 에 쓰는 것은 설정 · 지난 생애 기록(lifeRecord) · 수집뿐이고 생애 진행 중 S 저장은 없다. lifeRecord 형식은 꺼짐 = 켬(W14-2m) → 구버전 저장 데이터와 호환. 새 저장 키는 danmachi.partnerGender(이상한 값 → 상관없음, W14-2g).
- 임의 수치 표기: 50 : 50 · 이름 목록 · 연인 설정은 '게임 고유 규칙'으로 주석 표기.

## 5. CI(3baeb70 기준 — 그 뒤 8c56a58 은 주석 1줄 · 시험 2항목 · 문서)
- Linux linux-verify 49806691232: **최종 conclusion success**(완료 2026-12-16T17:19:33Z).
  - p1verify 작업 success: p1_verify 명령 자체는 **exit=1**(역사적 비교 34건) — **FAILED_STEPS 34 / 등록 항목 210, 기록 실패 0건**. 실패 34건 = 05 · 05a~05p 바이트 비교 17 + 06 · 06a~06p digest10 엄격 대조 17(모두 옛 기준선과의 역사적 비교). CI 후처리 판정: "기준선 실패 목록과 같음(역사적 비교만 실패)" → **신규 실패 0**. 현재 기준선 비교 05q · 06q 는 통과. 등록 210 = 이전 207 + 10_w14_gender_test · 94/95_w14_browser.
  - run48k success(깨끗한 사본 48k = 기준선 3d82f63 해시 대조), measure 24개 success(w14 = 현재 구성 + W14 켬 포함).
- Windows windows-verify 49806700468: success(W14 핵심 시험 · Chromium file · inline exit 0, verify true/false 두 판 success).
- 미실행: 8c56a58 판 CI(동작 변경 없음 — 로컬에서 w14_gender 36/36 · Chromium file/inline 14/14 · rng_sites · hs15 · b2h 재실행 통과).

## 6. 자기 검토 10항목
1. 요구 범위: 결정 카드의 권장안 5개 모두 구현, 2단계(결과가 바뀌는 연결)는 만들지 않음.
2. 결과 불변: 난수 0(정적 · 변이 M2), 켠 사본 = 디스크(Mock 120시드 · Chromium 3시드 · tr 2시드 · 48k · digest10).
3. 중간 줄 수정 0 → rng_sites 줄 번호 표 · 다른 시험 치환 문자열 영향 없음(W14-0c).
4. 관문 꺼짐: 설정 칸 · 감싸기 7개 모두 `if (W14_GATES.gender)` 안(W14-0e), 디스크 화면 그대로(WB-0, 화면 시험 7종 × 2방식).
5. 경계: 제노스(성별 없음 · 이름 그대로), 아마조네스(여성 고정 · 동성 설정 시 연인 여성 비아마조네스), 이상한 저장 값(상관없음), 저장소 거부(inline, 메모리 값), 옛 기록.
6. 합성 주입과 실제 생애 구분: W14-1/2 = 합성, W14-3 = Mock 실제 경로, WB = 실제 Chromium.
7. 의도적 시험 변경 1건(hs15_skip 범위)만, 기대값 완화 없음.
8. 원작 미확인 확정 없음: 아마조네스 여성 고정은 '게임 기존 규칙'으로 표시.
9. 남은 위험: 파생 시드라 같은 출생 조건(출신 · 종족 · 재능 · 가족)이면 같은 성별 — 시드 재현에는 장점, 다양성은 4,000 시드 47~53% 로 확인.
10. CI 3baeb70: Linux success(p1_verify 역사적 34 · 신규 0 · 등록 210) · Windows success. 8c56a58 판 CI 미실행(동작 불변). Codex 미요청.

## 7. ChatGPT 설계 확인 조건 대조(2026-12-16 14:57Z 전달, 설계 요청서 r1 기준)
- 순서 기록: 루카 결정 카드 승인 **2026-12-16 12:39Z "권장안 전부로 구현"** → 구현 17b38a0. ChatGPT 의 설계 확인(“사용자 결정 전 구현 금지”)은 그 승인을 보지 않고 요청서만 본 확인이며, 조건 7개는 아래처럼 구현에서 지켜진다. 1차 구현 QA 는 별도(미검수).

| # | 조건 | 구현 | 근거(시험 · 위치) |
|---|---|---|---|
| 1 | S.gender 독립 필드 · 출생 때 한 번 | 충족 | w14Init(출생 직후 1회, `S.gender !== undefined` 면 다시 정하지 않음) · 블록의 S 대입은 S.gender 하나(W14-0d) · 다음 생애 새로 정함(W14-1g) |
| 2 | 파생 시드만 · Math.random 추가 없음 | 충족 | 블록에 Math.random 없음(W14-0b) · 함수 난수 0(W14-1f) · 켬 = 꺼짐 난수 호출 수(W14-1c · 3b, 120시드) · 변이 M2 검출(W14-4b) · 48k · digest10 rng 동일 |
| 3 | 아마조네스 여성 고정 = 게임 기존 규칙 표시 | 충족(이번에 문구 정정) | 주석 '원작 확정 후보' → '게임 기존 규칙'(W14-0g), 화면 도움말엔 등급 주장 없음. 정정은 주석 · 시험 · 문서만(동작 불변) |
| 4 | 제노스 성별 없음 = 게임 고유 규칙 | 충족 | w14GenderFor → null, 표시 생략(W14-1e · 2h) · 주석 '게임 고유 규칙'(W14-0g) |
| 5 | 1단계 표시 · 기록만 | 충족 | events.js · 블록 밖 script.js 에 gender 0(W14-0h) · 결과 · 사건 · 표지 동일(W14-3a) · 48k 32/32 · digest10 10/10 · tr 동일(켬) |
| 6 | 2단계 미구현 | 충족 | have_child · 성별 조건 사건 · 동성 자녀 조건 변경 없음(events.js 무변경, W14-0h) |
| 7 | 구버전 저장 데이터 호환 | 충족 | 옛 관계 · 상태 표시(W14-2j · 2l) · lifeRecord 형식 불변(W14-2m) · 이상한 설정 값(W14-2g) · 저장소 거부(inline WB-2) |

## 8. ChatGPT 1차 QA 결과(2026-12-17 00:48Z 전달)
- 판정: **관문 꺼짐 상태 1차 통과** — 차단 0 · 수정 0 · 참고 1(§3.1 구분 문장으로 반영). W14_GATES.gender 는 false 유지. 켜기 · main 병합 · 배포는 사용자 별도 승인 전 진행하지 않는다. Codex 미요청.

## 9. 활성화(2026-12-17, 루카 결정 카드 00:50Z "지금 켜기(병합은 따로)")
- script.js 관문 줄 1줄: `W14_GATES = { gender: true }`. 기준선 3d82f63 유지(켬 · 끔 결과 동일, §3.1).
- 의도적 시험 변경: w14_gender W14-0a 디스크 = 켜짐 · '꺼짐' 대조는 끈 사본(gate(false)) / w14_browser WB-0 디스크 = 켜짐, WB-0b 끈 사본 칸 없음, WB-7 끈 사본 대조 / u4_screens U4-9 묘비 기대값에 성별 앞머리 / pt1 PT1-1 도움말 6 → 7('연인 성별') / sc18_off_evidence LATER_OFF 에 W14 끈 패치 / long-run-extra 는 w14 변형만 켬 · 나머지 끔.
- 로컬(작성자 실행, 같은 환경): w14_gender 36/36 · sc18_off_evidence 5/5(SC18_BASE_ROOT = 1f6c609 사본) · hs15 23 · rng_sites 140 · rng_timer 22 · b2h 35 · eventcond 64. Chromium file/inline 모두 통과: w14 15 · hs15 13 · u1 65 · u2 27 · u3 40 · u4 30 · pt1 23 · b1b 17/16 · s14 16 · sc18_act 12 · w4 12. 디스크(켜짐) tr 20261104 · 777 = 기준선 3d82f63 바이트 동일. 로그 logs/v178_w14/act/.
- CI: §10. main 병합 · 배포는 사용자 별도 승인.

## 10. 활성화 판 CI(97d2abe)
- Linux linux-verify 49949437115: **최종 conclusion success**(p1verify job success 2026-12-17T04:24:04Z).
  1. p1_verify 명령 자체 종료 코드: **exit=1**.
  2. **FAILED_STEPS 34 / 등록 항목 210, 기록 실패 0건**.
  3. 기준선 실패 목록과의 차이: **없음**(CI 판정 "기준선 실패 목록과 같음(역사적 비교만 실패)"). **역사적 실패 34** = 05 · 05a~05p 바이트 비교 17 + 06 · 06a~06p digest10 엄격 대조 17(옛 기준선 대상, W14 전부터 있던 목록). **신규 실패 0**.
  4. 현재 기준선 비교 **05q_fi0_byte_compare · 06q_digest10_strict_fi0: 통과**(실패 목록에 없음) → 켜진 디스크가 기준선 3d82f63 과 같음.
  5. run48k success(기준선 32/32), measure w14 포함 측정 작업 success.
- Windows windows-verify 49949435007: success(verify true/false 두 판).
- 로그: /mnt/project-files/w14/act/logs/ci_linux_49949437115_p1verify.log.

## 11. ChatGPT 활성화 1차 통과(2026-12-17 07:51Z 전달) · 참고 1 반영
- 판정: 97d2abe 활성화 1차 통과(차단 0 · 수정 0). main 병합 · 배포는 사용자 별도 승인.
- 참고 1(PT1-1 로그 구분):
  1. **커밋에 포함된 최초 실패 로그**: logs/v178_w14/act/act_pt1_web_feedback_browser_test_{file,inline}.log = FAIL 22/23(PT1-1), act_u4_screens_browser_test_{file,inline}.log = FAIL 28/30(U4-9 두 폭). 관문을 켠 직후, 시험 기대값을 고치기 **전** 실행 결과다.
  2. **재실행 명령 · 환경**: `BROWSER_LOAD=file|inline node tests/pt1_web_feedback_browser_test.js`, `BROWSER_LOAD=file|inline node tests/u4_screens_browser_test.js` — Ubuntu 24.04.5 · Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88 · 4 vCPU(작성자 실행). 대상 코드 = 97d2abe 와 같은 script.js · 시험 파일.
  3. **재실행 결과**: pt1 file 23/23 · inline 23/23, u4 file 30/30 · inline 30/30, 넷 모두 exit=0(logs/v178_w14/act/rerun_*.log — 끝 줄에 종료 코드).
  4. **달라진 원인**: 시간 경합이나 재현 불안정이 아니라 **의도적 시험 변경** 때문이다. 관문을 켜면 시작 화면에 '연인 성별' 도움말이 1개 늘고(6 → 7), 묘비 부제 앞에 '여성 · ' / '남성 · ' 가 붙는다. 최초 실행은 옛 기대값(6개 · 성별 없는 부제)으로 실패했고, 기대값을 켜진 화면에 맞춘(§9) 뒤 재실행에서 통과했다. 옛 기대값 그대로면 지금도 같은 실패가 재현된다(결정적).
