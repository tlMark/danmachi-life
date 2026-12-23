# DEV_REPORT v1.7.8-pt3 — 외부 플레이 피드백 7가지 반영(PT3-A 수정 · PT3-B/C/D 관문 꺼짐 · PT3-E 학구 설계)

- 요청: 루카 2026-12-20 외부 플레이어 피드백 7가지 전달("어떻게 적용시키면 되나요?")
- 결정: 루카 카드 "권장 순서대로 진행"(A 바로 → B·C 관문 끈 채 → D·E 설계) · 루카 "종족은 90%로 강하게"
- 반영안: docs/f1d4a/D-PT3_PLAY_FEEDBACK_r1.md(5bb0ceb) · 학구 설계 docs/f1d4a/D-PT3E_ACADEMY_r1.md(47cc590)
- 브랜치: claude/project-thread-xff2vv — 5bb0ceb(반영안) · ef2fcb9(PT3-A) · 47cc590(PT3-B·C·D 관문 꺼짐) · 5fc5bba(의도적 시험 변경). 기준 main 8d70dca. 기준선 logs/baseline_main_602675e 유지.

## 1. 분류와 변경
| 피드백 | 분류 | 이번 변경 | 상태 |
|---|---|---|---|
| ② 고른 출생지 무시 | (a) 버그 | PT3-A: startLife 출생지 추첨 줄에 b1bBirthOrigin → 고른 출생지를 문구 · 거주지 · 위치 · MODS 보정에 모두 사용 | 켜짐(결과 불변: 시뮬레이터 경로는 추첨값, digest 동일) |
| ⑦ 도달 층 18 고정 | (b) | PT3_GATES.floors: 깊은 층 사건 성공에 reachFloor 25 · 30 · 37 · 37 | 꺼짐 |
| ① 원작 사건 순서 | (b) | PT3_GATES.timeline: 골라이아스 Lv.3 이하 · 제노스 13층 도달 + Lv.2 · 길드 등록 Lv.1 이하 · 등록 가중치 200 | 꺼짐 |
| ⑥ 비전투 파밀리아 과다 | (b) | PT3C_GATES.weights: 헤파 45 · 데메테르 25 · 미아흐 12 | 꺼짐 |
| ③a 재능 무시 입단 | (b) | PT3C_GATES.talentFit: 전투 재능 × 1.5(전투 파밀리아), 대장 · 조합 재능 × 2(헤파 · 미아흐) | 꺼짐 |
| ⑤ 항쟁 역할 선택 | (b) | PT3C_GATES.roles: 가네샤 · 아스트레아 단원 전용 선택지(대피 · 순찰), 항쟁 · 도시 재해 · 괴물 소동 3사건 | 꺼짐 |
| ③b 출신지 → 종족 | (c) 원작 미확인 · 가족 모델 근처 | PT3D_GATES.originRace: 엘프의 숲 → 엘프 · 텔스큐라 → 아마조네스 90%(게임 고유 규칙) | 꺼짐 |
| ④ 학구 | (c) 직업 · 파밀리아 모델 | 설계 r1만(19권 근거 등급표, 결정 D-1~5) | 미구현 |

구현 원칙: 새 난수 지점 0(기존 추첨 줄에 키 · 곱만 덧붙임, rng_sites 140/140), 관문 블록은 파일 끝(W15-0b 때문에 "// ── " 머리 대신 "// PT3-B(" 머리), 원작 인물 직접 연관 사건 없음, 수치는 모두 '게임 고유 규칙'.

## 2. 의도적 시험 변경
- tests/b1b_features_mutation.js FM6: 변이 대상 줄을 새 출생지 줄로 옮김(24/24).
- tests/n3a_test.js S7 · tests/n3b_test.js RF-19: PT3-B 블록 안의 reachFloor · floorReach 문자열만 허용. 켤 때 RF-12b · RF-19 대상 목록 갱신 필요.
- tests/w15_hazard_qa1_test.js QA-1c · QA-1d: tests/lib_pt3_approved.js(PT3 세 줄 되돌림 + 블록 SHA-256 ea2b0c8a… 일치할 때만 제거)로 이전 판(c895218)과 비교. 승인 값과 다르면 실패.
- 새 시험: tests/pt3b_test.js 20 · tests/pt3cd_test.js 21(p1_verify 등록), b1b_birth B1B3-5 · b1b_browser B1BB-14b.

## 3. 시험(실제 실행)
환경: 로컬 Ubuntu 24.04.5 LTS · Node v22.23.5 · Chromium(Playwright 사전 설치판) / CI ubuntu-24.04 · Node v22.23.4 · Playwright 1.63.0 / Windows windows-verify.yml.

| 항목 | 결과 |
|---|---|
| 로컬 단위 묶음(pt3b · pt3cd · b1b_birth · 변이 등) | 72/72 |
| 로컬 b1b_birth | 33/33(옛 코드는 "투국 텔스큐라에서" 재현 = 실패) |
| 로컬 Chromium b1b_browser file / inline | 18/18 · 17/17 |
| 로컬 rng_sites | 140/140 |
| 로컬 w15_hazard_qa1(BASE c895218) | 32/32 |
| 로컬 lifeDigest 3,000 × 시드 20261104 · 777(관문 꺼짐) | 1223938537 · 632278167 = 기준선 602675e |
| CI linux 50665808544(5fc5bba) p1verify | p1_verify 명령 자체는 역사적 비교 36건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 222, 기록 실패 0), 후처리 비교 통과로 CI p1verify 작업 성공 |
| CI run48k | 48k: 기준선 602675e 와 32/32 같음 |
| CI measure 28변형(pt3f · pt3t · pt3b · pt3c · pt3d · pt3all 포함) | 전부 success |
| CI Windows 50665806381 verify(false) · verify(true) | 둘 다 success(exit=0 193줄 · 비영 exit 0). 단 pt3b · pt3cd 는 Windows 목록 미등록 |

원시 로그: logs/pt3_feedback/ci_5fc5bba/(p1verify · run48k · measurept3* · windows_*), logs/pt3_feedback/ci_47cc590/(1차 측정 · Windows 실패 로그 — w15_hazard_qa1 QA-1c/d → 5fc5bba 로 수정).

## 4. 켠 사본 측정(48k, 깨끗한 사본 대비, 실제 생애)
| 변형 | 주요 차이 |
|---|---|
| pt3f(층) | 모험자 −87 · hp 사망 −10 · 로컬 3k 최고 도달 층 18 → 37 |
| pt3t(순서) | hp 사망 −8 · 로컬 3k 제노스 중층 이전 46 → 4, 던전 뒤 길드 등록 75% → 34%(남음) |
| pt3b(둘 다) | 모험자 −36 |
| pt3c(가중치 · 재능 · 역할) | 모험자 +588 · hp 사망 +458 · 영웅 희생 +64 · 헤파 입단 −1,685 · 가네샤 +1,023 · 프레이야 +528 · 로키 +522 |
| pt3d(출신 → 종족) | 팔나 생애 +331 · 소속 생애 +351 · hp 사망 +204 · 자연사 −157 |
| pt3all | 모험자 +615 · 상인 −115 · hp 사망 +549 · 사건 사망 +92 · 영웅 희생 +127 · 헤파 −1,605 · 가네샤 +1,163 · 소속률 53.45 → 53.87% |

해석: 피드백 방향(전투 파밀리아 · 깊은 층)대로 움직이나 사망이 함께 늘어난다(pt3c · pt3d 는 모험자가 늘어서). 활성화 여부와 값은 루카 결정.

## 5. 미실행 · 남은 것
- 미실행: 관문 켠 상태 Chromium 자동 플레이, pt3 시험의 Windows 등록, 켠 상태 lifeDigest(기준선 갱신 사항이라 활성화 때).
- 남은 결함: 길드 등록이 던전 사건 뒤에 오는 생애 34%(다음 수정안: 모험자가 되는 순간 등록).
- 학구: 결정 D-1~D-5 대기, 구현 안 함.
- 검수: ChatGPT 1차 미요청(이 보고서와 함께 전달문 제출) · Codex 미요청.

## 6. 자기 검토 10항목
1. 실제 흐름 연결: 출생지는 시작 화면 선택 → 실제 생애에 반영(Chromium 14b). 관문 기능은 기존 사건 · 입단 추첨 줄에 연결.
2. 결과 불변(꺼짐): 48k 32/32 · digest 2시드 같음 · p1 신규 0.
3. 난수: 새 추첨 지점 0, 같은 호출 횟수(종족은 같은 목록에 키만).
4. 경계: 고른 출생지 7종 전부 시험, 무작위(5d) 경로 따로 시험. 역할 선택은 팔나 · 소속 · hp 하한 조건.
5. 불변식: 비모험자에게 던전 사건 노출 없음(층 수정은 기존 던전 사건 결과만), 사망 판정 · 팔나 공식 무변경.
6. 상태 독립: 종족 편향은 출생 추첨에만, 파밀리아 · 직업 상태 모델 무변경.
7. 원작 표기: 25 · 30 · 37층, 90%, 가중치는 모두 '게임 고유 규칙'. 학구 근거는 19권(쪽 번호 없음) 원작 확정 후보와 2차 자료 분리.
8. 합성 주입과 실제 생애 분리: pt3b/pt3cd 는 합성 상태 주입 시험, 측정은 실제 생애.
9. 의도적 시험 변경은 승인 값 고정 되돌림으로만.
10. 기존 파일 삭제 · 축약 없음.

## 7. ChatGPT 1차(2026-12-20 23:01Z, PT3-A 타당 · PT3-B/C/D 활성화 보류) 반영 — bc24964
요청 4건: ① 관문 켠 상태 Chromium 자동 플레이 ② 켠 상태 digest · 결과 영향 ③ PT3-C/D 사망 증가 원인 · 수치 해석 ④ 길드 등록 시점 수정은 별도 의도적 변경 · 별도 측정. 진행 경계(활성화 · 기준선 · 학구 · main 병합 금지)는 그대로 지킴 — 디스크 관문 5줄 모두 꺼짐.

### 7.1 PT3-G 길드 등록 시점(새 관문, 꺼짐 — 결과가 바뀌는 별도 의도적 변경) — r2
- r1(bc24964): nextYear 수여 카드 줄에 등록 사건을 추첨 없이 바로 보여 주는 연결을 덧붙였으나, Windows 시험 eventcond_test LUCK-16("eventCondSnapshot 호출은 nextYear ⑩ 1곳뿐")에 걸림(조건 판정 경로가 둘이 됨, LUCK-19a showEvent 호출 수도 늘어남). 이 시험은 p1_verify 미등록이라 로컬에서 놓침.
- r2(지금): 원래 nextYear 경로는 그대로 두고, 그해 후보 배열 줄 끝에 같은 줄로 `.filter(pt3gKeep)` 를 덧붙임(줄 번호 불변). 관문을 켜면 모험자에게 등록 후보가 있는 해에 후보를 등록 하나로 좁히고 그 후보 레코드(그해 새로 만든 복사본)의 w 를 1e9 로 한다. 조건 판정 · 스냅숏 재검사 · showEvent 는 원래 경로 1곳 그대로, 추첨 난수 1회도 그대로(‘사건 없음’ 확률 5 / (1e9 + 5)). 꺼지면 pt3gKeep = true(후보 · 가중치 그대로).
- 등급: 등록 → 던전은 2차 자료 N-G6 지지(미확인), 시점은 게임 고유 규칙.
- 꺼진 상태: 로컬 3,000 × 2시드 lifeDigest 1223938537 · 632278167 = 기준선 602675e(logs/pt3_feedback/qa1/r2/off_digest_*.log).
- 시험: tests/pt3g_test.js 13/13(정적 4: 연결 1곳 · 블록에 eventCondSnapshot · showEvent · EVENTS 없음 / 꺼짐 2 / 켠 사본 후보 좁히기 3 / nextYear 흐름 4: 켠 · 끈 사본 그해 난수 소비 횟수 같음, 시드 8개 모두 등록). eventcond_test 65/65 · b2_focus_draw 53/53 · 변이 6/6 · d9_conversion_1y 97/97 · rng_sites 140/140 · n3a 92/92 · n3b 91/91 · w15 41/41 · pt3b 20/20 · pt3cd 21/21 · w15_hazard_qa1(BASE c895218) 32/32.
- 의도적 시험 변경: tests/lib_pt3_approved.js 연결 줄 · 블록 SHA ea2b0c8a… → aac1a5a0…(되돌린 script.js = main 8d70dca 바이트 동일, 로컬 확인).
- 측정(로컬 켠 사본, 시드 20261104 × 3,000): 던전 사건 뒤 등록 187/249 → 0/361(pt3g) · 0/339(pt3tg) · 0/477(pt3allg). 6,000생애(2시드) 모험자 1인당 천수 아닌 사망률 29.48% → 29.21%, 1,000년당 3.77 → 3.78(변화 없음). 원문 logs/pt3_feedback/qa1/r2/register_analysis_r2.txt.

### 7.2 관문 켠 사본 실제 Chromium 자동 플레이(tests/pt3_on_browser_test.js, p1_verify 103 · 104)
[켠 사본] = 임시 폴더에서 PT3 · PT3C · PT3D · PT3G 관문 줄만 켬. [실제 화면 조작] = 태어날 곳 · 시드 · 환생하기 · 첫 선택지 버튼 클릭(상태 주입 없음). [관찰] = 클릭 전 S 읽기만. 사람 손 조작은 미실행.
| 항목 | file | inline |
|---|---|---|
| 관문 4줄 켬 · 데이터 반영 | PASS | PASS |
| 엘프의 숲 고름 30생애 → 엘프 | 29/30(디스크 3/30) | 같음 |
| 텔스큐라 고름 30생애 → 아마조네스 | 28/30(디스크 1/30) | 같음 |
| 오라리오 출생 10생애 끝까지 · 사인 있음 | 10/10(최고 도달 37층, Lv.9 생애 1) | 같음 |
| 던전 사건은 던전 출입 가능할 때만(비모험자 노출 0) | 0건 위반 | 0 |
| 골라이아스 Lv.3 이하 · 제노스 Lv.2 · 13층 이상 | 0건 위반 | 0 |
| 길드 등록 6회 모두 던전 사건보다 먼저 · Lv.1(r1 · r2 모두) | PASS | PASS |
| 항쟁 역할 선택지(6회 보임) 해당 단원에게만 | PASS | PASS |
| 페이지 · 콘솔 오류 | 0 | 0 |
| file ↔ inline 10생애 지문 · 종족 120회 같음 | — | PASS |
| 결과(r1 bc24964 · r2 각각 실행) | 10/10 | 11/11 |
환경: Linux 6.18 · Node v22.23.5 · Chromium 158.0.8127.88(Playwright 사전 설치판).

### 7.3 켠 상태 lifeDigest(결과가 바뀌므로 기준선과 다른 것이 정상 — 활성화 전이라 기준선 갱신 없음)
| 구성 | 20261104 | 777 | 불변식 · 런타임 예외 |
|---|---|---|---|
| 기준선 602675e(꺼짐, 로컬 측정 사본 clean = 같음) | 1223938537 | 632278167 | 0 · 0 |
| pt3c(로컬 = CI physical 값 일치) | 1451549403 | 697162656 | 0 · 0 |
| pt3d(로컬 = CI 일치) | 4122567632 | 1249327161 | 0 · 0 |
| pt3g r2(로컬) | 2946966940 | 3952524284 | 0 · 0 |
| pt3tg r2(로컬) | 3656024190 | 미실행 | 0 · 0 |
| pt3allg r2(로컬) | 3233159962 | 미실행 | 0 · 0 |
(r1 값 pt3g 3726206170 · pt3tg 2019260454 · pt3allg 1200325563 은 r1 방식, 폐기)
CI 48k 16구성 digest(pt3f · pt3t · pt3b · pt3c · pt3d · pt3all)는 logs/pt3_feedback/ci_5fc5bba/measurept3*.log "구성별 lifeDigest" 표, 6변형 모두 불변식 16/16 · 런타임 예외 0. 관문 꺼짐 동일성으로 켠 상태 결과 불변을 주장하지 않는다(켠 상태는 모든 구성에서 digest 가 달라짐).

### 7.4 PT3-C · D 사망 증가 원인(로컬 시드 20261104 · 777 × 3,000 = 6,000생애, 생애 기록 SIM_LIFE_DUMP_W15)
분석 도구 logs/pt3_feedback/qa1/tools(death_cmp.js · by_group.js), 원문 logs/pt3_feedback/qa1/death_and_register_analysis.txt. 6,000생애라 출신지 · 파밀리아 칸마다 ±15 안팎은 표본 잡음.
- **PT3-C(가중치 · 재능 · 역할)**: 모험자 경험 생애 1,106 → 1,271(+165, +15%). 천수 아닌 사망 430 → 476(+46) 가운데 모험자 쪽 +67 · 비모험자 −21. 모험자 1인당 비율 29.5% → 30.9%, 모험자 1,000년당 3.77 → 3.96. 모험자 수만 늘고 비율이 그대로라면 예상 375 → 실제 393: 증가 67 가운데 약 49 는 노출(모험자 증가), 약 18 은 비율 변화. 사인은 던전(+29: 이레귤러 +21 · 골라이아스 +9)과 전쟁유희 · 신의 변덕 · 항쟁(+29). 파밀리아별로 헤파이스토스 · 데메테르 · 미아흐(비전투, 사망 거의 0) 입단이 줄고 가네샤 · 헤르메스 · 프레이야 · 로키 · 타케미카즈치(전투) 입단이 늘어난 만큼 사망이 옮겨감. 역할 선택지는 체력 13 이상에서만 보이고 실패 피해가 −12 라 그 선택만으로는 죽지 않는다(항쟁 사망 31 → 37).
  → 해석: 사망 증가는 '더 많은 사람이 모험자가 됨'(피드백 6 · 3 의 의도)의 결과이며, 모험자 한 명의 위험은 거의 그대로.
- **PT3-D(출신지 → 종족 90%)**: 텔스큐라 출생의 천수 아닌 사망 109 → 115(이미 대부분이 텔스큐라 의식 사망 91 → 82, 종족과 무관한 출신지 사건). 그래서 '아마조네스 사망 11 → 122'는 같은 죽음이 아마조네스로 다시 이름 붙은 것. 엘프의 숲 출생은 엘프 51 → 532 로 바뀌어 평균 수명 91 → 224세, 모험자 햇수 11,433 → 27,002(+136%), 천수 아닌 사망 29 → 48(+19). 다른 출신지 차이는 난수 경로가 달라진 잡음 범위(±15).
  → 해석: 오래 사는 엘프가 더 오래 모험자로 지내 노출 햇수가 늘어서다. CI 48k 의 hp 사망 +204 · 자연사 −157 도 같은 방향(천수 대신 모험 중 사망). 모험자 1,000년당 사망은 3.77 → 3.61 로 오히려 낮음.
- **PT3-G 단독**: r2 6,000생애 모험자 1인당 사망률 그대로(§7.1). r1 의 CI 48k(아래 §7.5)는 hp 사망 −122 · 자연사 +162 · 모험자 −90 — r1 방식 값이라 r2 CI 로 다시 잰다.

### 7.5 CI
- r1 bc24964: linux-verify 50694213968 — run48k "기준선 602675e 와 32/32 같음", measure pt3g · pt3allg · pt3all · pt3b · pt3c · pt3d · pt3f · pt3t 모두 success(불변식 16/16 · 런타임 예외 0). 48k pt3g(r1): 모험자 −90 · 상인 +48 · 등록 생애 4,176 → 5,920 · hp 사망 −122 · 사건 사망 −40 · 자연사 +162. pt3allg(r1): 모험자 +597 · hp 사망 +494 · 자연사 −491 · 등록 생애 7,370. p1verify 는 r2 로 대체되어 취소. windows-verify 50694213050 failure: eventcond_test LUCK-16(§7.1 r1) → r2 에서 수정. 원시 로그 logs/pt3_feedback/qa1/ci_bc24964/.
- r2 3b13b1f: linux-verify 50707493280 — run48k "기준선 602675e 와 32/32 같음", measure 8변형 모두 success(불변식 16/16 · 런타임 예외 0). windows-verify 50707491928 verify(false) · verify(true) 모두 success(exit=0 193줄 · 비영 0, B_eventcond_test exit=0). p1verify: 명령 자체는 역사적 비교 36건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 225, 기록 실패 0), 후처리 비교 통과로 CI p1verify 작업 성공. 원시 로그 logs/pt3_feedback/qa1/ci_3b13b1f/.
  - 48k pt3g(r2, 깨끗한 사본 대비): 모험자 −47 · 상인 +23 · 등록 생애 4,176 → 6,074 · hp 사망 −13 · 사건 사망 −3 · 자연사 +16 · 소속 이력 53.45 → 52.86% → 사망 영향은 잡음 수준, r1 의 hp −122 는 r1 방식(추첨 없는 별도 표시) 때문이었음.
  - 48k pt3allg(r2): 모험자 +664 · 상인 −152 · 등록 생애 7,495 · hp 사망 +537 · 사건 사망 +71 · 자연사 −608 · 소속 이력 53.79%. pt3all(G 없음)과 같은 방향 — 사망 증가 원인은 §7.4(PT3-C 모험자 증가 · PT3-D 엘프 장수).

### 7.6 미실행 · 남은 것
- 미실행: 사람 손 조작, 켠 상태 Windows 실행, pt3g · pt3tg · pt3allg 의 777 시드 로컬 digest(CI 48k 로 대체).
- 활성화 · 기준선 갱신 · 학구 구현 · main 병합은 하지 않음(진행 경계). 학구 D-2 던전 실습은 '비모험자 던전 노출 금지' 불변식 예외라 별도 승인 항목으로 표시.
- 검수: ChatGPT 재검수 대기 · Codex 미요청.

### 7.7 검수 상태
- 2026-12-21 05:42Z ChatGPT 재검수 1차 통과(차단 0 · 수정 0 · 참고 4: 종족 30생애는 편향 확인용이지 90% 장기 분포 입증 아님, 첫 선택지 자동 플레이는 사람 손 조작 대체 아님, p1 보고 방식 적절). 활성화 · 값 · 기준선 · 학구 D-1~D-5 · main 병합은 루카 결정. Codex 미요청.

## 8. 활성화 · 기준선 갱신(루카 결정 카드 2026-12-21 05:43Z "넷 다 켜고 기준선 갱신")
- 9a39927: script.js PT3_GATES · PT3C_GATES · PT3D_GATES · PT3G_GATES 모두 true(관문 줄만 바뀜). 끈 사본 도구 tests/lib_pt3_gates.js(PT3_ALL_OFF · pt3OffPatch).
- 99f5cf1 의도적 시험 변경: pt3b · pt3cd · pt3g(디스크 = 켬, 꺼짐 동작은 끈 사본) · pt3_on_browser(끈 사본도 관문 줄을 바꿔 만듦) / 이전 판 대조 a34_text · n3a · n3b(P3N1_OFF 끈 사본 사슬에 PT3_ALL_OFF 추가) · n3a RF-12b(V-가 6개 + PT3-B 4경로) · n3b RF-9d · RF-19 · RF-21(PT3_GATES 만 끈 사본 — xenos floorReach 는 pt3b 가 봄) · feat_p5 FD-1(PT3C 끈 사본 — 역할 선택지 2개) · b1b_birth B1B3-2b · 2c(PT3D 끈 사본) / lib_pt3_approved 블록 SHA 05e57110… / p1_verify 05s_pt3_byte_compare · 06s_digest10_strict_pt3 / 워크플로 기준선 경로 9a39927.
- b7a89b3 새 기준선 logs/baseline_main_9a39927: lifeDigest 20261104 = 3233159962 · 777 = 2652638538, digest10 602675e 대비 0/10(10구성 모두 exit 0 · inv true · exc 0), 48k 16구성 exit 0 · 불변식 통과. 끈 사본(PT3_ALL_OFF) tr 2시드 = 602675e 바이트 동일. 예상 실패 38(36 + 05r · 06r).
- 로컬 단위 · 변이 96개(p1_verify 의 10_ · 11~19 묶음, logs/pt3_feedback/act/local): 첫 실행에서 이전 판 대조 5개 실패(a34_text · b1b_birth · feat_p5 · n3a · n3b) → 위 의도적 시험 변경 뒤 재실행 모두 통과(unit_rerun_fixed.txt), 나머지 91개 통과. Chromium 켠 사본 시험 file 10/10 · inline 11/11(file ↔ inline 같음).
- CI 1차(b7a89b3, linux 50744761864 · Windows 50744760866): run48k '기준선 9a39927 와 32/32 같음' · measure 8종 성공(pt3allg = 깨끗한 사본 16/16 같음). Windows 2종 실패: ① w15_hazard_qa1 QA-1f · g · h · 4b — c895218 과의 생애 대조가 PT3 켠 채 돌아감 → OFFC(= 관문 4개 끈 사본 + PT3_ALL_OFF) · QA-4 는 HZ + PT3X(의도적 시험 변경) ② s14_browser S14-9 — 사건 밖 랭크업 줄('위업을 인정받아 위계가 승화되었다')이 출처 꼬리표 없이 남음(PT3 켠 생애에서 처음 나타남) → say 래퍼 같은 줄 끝에 levelup 분기(미확인 등급, 표시 전용). lib_pt3_approved PT3_LINES 에 이 줄 되돌림 추가(되돌린 script.js = main 8d70dca 동일). 커밋 1d4f8cc. 로컬: tr 2시드 기준선 9a39927 과 바이트 동일(digest 불변), s14 browser file · inline 16/16, rng_sites 140/140, eventcond 65/65, s14_mutation 9/9, w15_hazard_qa1(BASE c895218) 32/32, pt3b 20 · pt3cd 21 · pt3g 13.
- CI 2차(1d4f8cc, linux 50778929974 · Windows 50778927679): Windows 성공, run48k 32/32, p1verify 05s · 06s 통과 · 새 실패 5(#18 시드 고정 실제 플레이 시험: 83 · 84 sc18_browser SCB-4, 85 sc18_off_evidence E-3 7/16 · E-4 8/16, 90 · 91 sc18_branch SBR-1~4 · 6 · 6b). 원인: PT3 켠 뒤 같은 시드의 생애가 달라져 간부 제안 · 해당 직업 자격 단계가 없어짐, off_evidence 는 BASE 1f6c609 와의 대조에 PT3 가 켜진 채. → dfed1c2(게임 코드 무변경): off_evidence 에 PT3_ALL_OFF + 랭크업 꼬리표 되돌림, sc18_browser 시드 11 · 17 → 23 · 21(시드 1~60 실제 화면 조사), sc18_branch 시드 63 → 115 · 53 → 95 · 48 → 694(기존 탐색 도구 search · neg · neg2 재실행, logs/pt3_feedback/act/local/sc18_branch_seed_search). 판정 식 무변경. 로컬 off_evidence 5/5 · sc18_browser file · inline 13/13 · sc18_branch file · inline 47/47.
- CI 3차(dfed1c2, linux 51025204763, 37작업 모두 success): p1verify '판정: 기준선 실패 목록과 같음(역사적 비교만 실패)' — 명령 자체는 역사적 비교 38건으로 exit 1, 실패 목록 기준선 9a39927 과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 227, 05s · 06s 통과). run48k '기준선 9a39927 와 32/32 같음'. measure pt3allg 런타임 예외 0 · 불변식 16/16. 원본 작업 로그 logs/pt3_feedback/act/ci3(p1verify · run48k · measure_pt3allg · jobs.tsv). Windows 는 1d4f8cc(50778927679) 성공이 마지막 — dfed1c2 는 시험 3개만 바뀌었고 그 셋은 Windows 미등록이라 다시 돌리지 않음.
- 남은 것: ChatGPT 활성화 확인(1차) → main 병합은 루카에게 따로. Codex 미요청.

## 9. PT3-H 레벨 상한 9 · 상층 터주급 Lv.2(외부 플레이 피드백 추가 2건, 2026-12-22)
### 9.1 요청 · 결정
- 피드백(루카 전달 2026-12-22 10:43Z): ① 레벨 최대치를 9로(원작 최대가 9라서) ② 높은 레벨인데 상층에 계층 터주급이 나와 파티를 모아 처치했다는 서술이 부자연스러움.
- 확인: `events.js` `MAX_LEVEL = 12`(게임 고유). 고증 등록부 C5-15 는 '원작 알려진 최고 Lv.9'로만 적는다 → 상한 규정이 아니라 **알려진 최고 기록**. `floor_boss_upper`(상층 터주급 토벌 의뢰)는 `min.level 1` 이고 상한이 없다.
- 루카 결정 카드(2026-12-22 11:04Z) "9로 낮춤(게임 고유 상한)": 관문 끈 채 구현 · 측정 뒤 활성화. 표기는 '원작에 알려진 최고 레벨에 맞춘 게임 고유 규칙'(원작 상한 아님).
### 9.2 구현(2adce5d, 관문 PT3H_GATES { levelCap: false, upperBoss: false })
- `tryLevelUp` 상한 줄만 `level >= pt3hLevelCap()` 로(관문 꺼짐 = MAX_LEVEL 12). 위업 · 능력치 조건 · 소모 · 계산은 그대로. `events.js` 무변경.
- `applyPT3HGates`: 관문 upperBoss 가 켜지면 `floor_boss_upper.cond.max.level = 2`. 다른 조건 · 선택지 · 문구 그대로. 새 난수 지점 0, S 대입 0.
- 블록은 파일 끝(PT3-G 뒤). "// ── " 머리 없음, Math.random 낱말 없음.
- 의도적 시험 변경: pt3g_test 블록 경계(PT3-H 표지 앞까지) · lib_pt3_approved 블록 SHA(1ca134c4…) · 상한 줄 되돌림(되돌린 script.js = main 8d70dca 같음) · n2_link CV-7h(tryLevelUp 은 승인된 상한 줄만 되돌려 비교 — 이 시험은 p1 미등록이고 다른 5건 실패는 이전부터 같음) · lib_pt3_gates OFF_LINES 에 PT3H 추가(지금 패치 0).
- 새 시험: tests/pt3h_test.js 21항목([정적] · [합성] 디스크/켠 사본 · [흐름] 켠 사본 6시드 180해) · tests/pt3h_browser_test.js(켠 사본 Chromium 8생애 + [합성] 상한 경계, file 6 · inline 7, file ↔ inline 지문 같음). p1_verify 10_pt3h_test · 105/106 등록.
### 9.3 로컬 결과(작성자 실행, logs/pt3_feedback/pt3h)
- 꺼진 디스크 tr 2시드 = 기준선 9a39927 바이트 동일(결과 불변).
- 기존 시험: pt3g 13 · pt3b 20 · pt3cd 21 · rng_sites 140 · eventcond 65 · p8 84 · devabil 135 · n3a 92 · n3b 91 · w15_hazard_qa1(BASE c895218) 32 모두 통과.
- 켠 사본 6,000생애(tr 2시드 × 3,000, 측정 사본 덤프만 더함): 상층 터주급 1,052 → 815회, **그해 시작 때 Lv.3 이상에서 나온 것 265 → 0**(같은 해 사건 뒤 랭크업 27건은 사건 때 Lv.2). 최고 레벨 Lv.9 0 → 1명, Lv.10+ 0. 사망 사유 hp 337 → 326 · event 150 → 136 · natural 5,513 → 5,538. 켠 사본 lifeDigest 2113000469 · 1061132150.
### 9.4 CI(2adce5d, linux 51100746475 · Windows 51100742743)
- Windows 성공. run48k(꺼짐) '기준선 9a39927 와 32/32 같음'.
- 48k 켠 사본(원본 로그 logs/pt3_feedback/pt3h/ci): **pt3hc(상한만) = 깨끗한 사본 lifeDigest 16/16 같음**(48,000생애 중 Lv.10 에 닿는 생애가 없어 상한 9 는 지금 규칙에서 결과를 바꾸지 않음). pt3hb(상층만) · pt3h(둘 다) 같은 값: 종료 사유 hp 3,885 → 3,817(−68) · natural +64 · event +4, 런타임 예외 0 · 불변식 16/16.
- p1verify(job 157794951046): '판정: 기준선 실패 목록과 같음(역사적 비교만 실패)' — 명령 자체는 역사적 비교 38건으로 exit 1, 실패 목록 기준선 9a39927 과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 230 = 227 + 10_pt3h_test · 105/106 pt3h_browser).
### 9.5 남은 것
- ChatGPT 1차 → 루카 활성화 · 기준선 결정(levelCap 은 48k 에서 결과 불변이라 켜도 지금 기준선 숫자는 그대로일 가능성이 크고, upperBoss 는 결과가 바뀌므로 새 기준선 필요). Codex 미요청.

### 9.6 r2 상층 이레귤러 해결 의뢰(루카 요청 2026-12-23, ChatGPT PT3-H 1차 통과 뒤)
- ChatGPT PT3-H 1차(2026-12-23 00:55Z 전달): **1차 통과 — 차단 0 · 수정 0 · 참고 3**(대체 상층 사건은 필수 아님 · levelCap / upperBoss 기준선 분리 · 활성화는 사용자 결정). 관문 꺼짐 유지.
- 루카 요청(같은 메시지, 00:56Z 수정본): "상층 터주급 이벤트는 최대 레벨 2로 제한을 두고 종종 레벨 3 이상부터는 아주 가끔 상층의 이레귤러를 해결해 달라는 의뢰가 들어오는 이벤트가 있었으면 좋겠네요." → 상층 터주급 상한 Lv.2 그대로, 새 사건을 upperBoss 관문 안에 더함(관문 꺼짐 제출).
- 새 사건 `pt3h_upper_irregular`(게임 고유 규칙, 원작 인물 · 고유 명칭 없음): 가중치 3 · 쉬는 해 8 · 던전 출입 · 팔나 · 모험자 · 나이 18~80 · **Lv.3 이상**. 선택지 3(직접 해결: 성공 80% 보수 3000 · 인연 3 · 힘 2 / 실패 hp −15 · 보수 1500 · 인연 2, 후배를 이끌고: 보수 1500 · 인연 4, 거절: 효과 없음). 위업 · 레벨 변화 없음. EVENT_AREA dungeon, W15 장소 upper, 출처 등급 original. W15 신참 이레귤러 보정 대상 아님.
- 연결: `applyPT3HGates` 가 upperBoss 일 때 floor_boss_upper 바로 뒤에 넣는다(적재 시 1회, pt3hApplied 가드). 출처 등급 표 · W15 장소 표는 frozen 이라 기존 줄 끝에 id 를 덧붙임(S14-3 은 관문과 무관하게 소스의 사건 id 전부를 요구) → lib_pt3_approved 되돌림 줄 2개 추가(되돌린 script.js = main 8d70dca), 블록 SHA 갱신.
- 의도적 시험 변경: eventcond LK-S8a10(applyPT3HGates 본문을 EVENTS 수정 검사에서 뺌, 정의 · 호출 1곳 · 가드 확인) · pt3h_test r2(PT3H-4c · 5a~e · 6a~b 추가, 29항목) · pt3h_browser(PT3HB-1 사건 수 · PT3HB-4 의뢰 Lv.3 이상 모험자만).
- 로컬: 꺼진 디스크 tr 2시드 = 기준선 9a39927 바이트 동일. pt3h 29/29 · eventcond 66/66 · s14 browser 16/16 · w15 41 · w15_hazard_qa1 32 · rng_sites 140 · n3a 92 · n3b 91 · devabil 135 · pt3b 20 · pt3cd 21 · pt3g 13. Chromium 켠 사본 file 6/6 · inline 7/7(지문 같음).
- 켠 사본 6,000생애(둘 다 켬, logs/pt3_feedback/pt3h/measure6000_r2.txt): 상층 터주급은 그해 시작 Lv.1 476 · Lv.2 309(Lv.3+ 0). 이레귤러 의뢰 75회 · 받은 생애 69명(최고 Lv.3+ 생애 408명의 약 17%) · 그해 시작 Lv.3 미만 0. 최고 Lv.9 2명 · Lv.10+ 0. 사망 사유 hp 354 · event 144 · natural 5,502(꺼짐 337 · 150 · 5,513). 켠 사본 lifeDigest 3885428781 · 301817761.
- CI r2(9614fdd, linux 51223912132 · Windows 51223910402, 원본 로그 logs/pt3_feedback/pt3h/ci_r2): Windows 성공. p1verify '판정: 기준선 실패 목록과 같음(역사적 비교만 실패)' — 명령 자체는 역사적 비교 38건으로 exit 1, 실패 목록 기준선 9a39927 과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 230, 로컬에서 끝까지 못 돌린 16_p3n1_gates_mutation 포함). run48k(꺼짐) 기준선과 32/32 같음. 48k 켠 사본: pt3hc(상한만) = 깨끗한 사본 lifeDigest 16/16 같음 · pt3hb = pt3h(상층 Lv.2 + 이레귤러 의뢰): 종료 사유 event 1,173 → 1,103(−70) · hp 3,885 → 3,860(−25) · natural +95, 예외 0 · 불변식 16/16.
