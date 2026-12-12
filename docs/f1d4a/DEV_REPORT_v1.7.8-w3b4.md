# 개발 보고서 v1.7.8-w3b4 — W-3(전쟁유희 · 길드 · 신회) · B4(동기 · 직급 · 원작 사건 소문) · W13 (관문 6개 꺼짐)

- 결정: 루카 카드 2026-12-11 "권장안 전부(W-3도 함께)" — 요청서 docs/f1d4a/D-B4_W13_REQUEST_r1.md 의 B4-1 · B4-2 · B4-3 안 A 와 W-3 을 한 묶음으로. 세부 설계 docs/f1d4a/D-B4_W13_DESIGN_r1.md.
- 원칙(루카 2026-12-11): 원작 인물과는 스쳐 지나가는 정도만. 이 묶음의 인물은 모두 게임 고유 인물이고, 원작 인물 이름은 문구에 없다(시험 W-0d · W-0e).
- 기준: 작업 브랜치 claude/project-thread-e8c4ey, 직전 2b19222(A2 보고), 구현 커밋 **da78bc2**. 현재 기준선 logs/baseline_main_a29b041.
- 관문은 모두 꺼져 있다. 활성화 · 기준선 갱신은 ChatGPT 1차 뒤 루카의 별도 승인이 필요하다. A2(B2M) 도 아직 꺼져 있다.

## 1. 구현 범위
| 묶음 | 관문 | 내용 | 근거 등급 |
|---|---|---|---|
| W8 전쟁유희 | W3_GATES.wargame | w3_wargame_watch(오라리오 주민 중계 구경 · 내기) · w3_wargame_support(소속 비모험자 뒷바라지) | 전쟁유희 중계는 원작 일반 설정이나 권 · 쪽 없음 → 미확인. 값 게임 고유 |
| W11 길드 | W3_GATES.guild | w3_guild_register(팔나 모험자 등록 1회) · w3_magic_stone(마석 환전, 지상) · w3_guild_quest(던전 의뢰) | 길드 등록 · 마석 환전 · 의뢰는 원작 일반 설정, 권 · 쪽 없음 → 미확인 |
| W12 신회 | W3_GATES.denatus | w3_denatus_news(소속원이 신회 소식 · 이명을 듣는 장면) | 신회는 원작 일반 설정, 권 · 쪽 없음 → 미확인 |
| B4-1 동기(#9 · W13) | B4_GATES.companion | 입단 첫해 동료 1~3명(해시), 해마다 죽음 · 은퇴 · 레벨업 · 이직 소식(해시), 사건 b4_companion_dive · work · news | 게임 고유 |
| B4-2 직급(#18) | B4_GATES.promotion | 근속 0 · 3 · 8년 문턱, 비모험자 8개 직업 3단계 이름, 사건 b4_promotion(맡음 +600 · 인연 +1) | 게임 고유 |
| B4-3 원작 사건(#19) | B4_GATES.canonEvents | b4_monster_festival(괴물제 구경) · b4_city_rumor(이름 없는 신참 소문) | 괴물제는 원작 일반 설정, 권 · 쪽 없음 → 미확인. 소문은 이름 없이 스쳐 감 |
- 사건 12개 모두 관문이 켜질 때만 적재 시 1회 EVENTS 에 넣는다(applyW3B4Gates, w3b4Applied 가드). 던전 사건 2개(w3_guild_quest · b4_companion_dive)는 job ['adventurer'] · canEnterDungeon · 지역 dungeon 이 걸려 비모험자에게 나오지 않는다(W-2d).
- 상태: S.b4Companions · S.b4JobRank 는 관문이 켜졌을 때만 생긴다. 해마다 함수(w3b4Yearly)는 주 난수를 쓰지 않는다(lineageSeed 해시).
- 기존 줄을 고친 곳(같은 줄 덧붙임, 줄 수 불변):
  1. 해마다 연결 줄 `b2fYearly(); b2hYearly(); b2mYearly(); w3b4Yearly();`
  2. showEvent 본문 줄: b4_ 사건이면 b4EventText(e)(표시 문구만, 사건 데이터는 평범한 문자열 — engine_p2 PF-14a 와 맞음)
  3. 생애 요약 기질 줄 끝에 b4SummaryLines(S)('직급: …', '동기: 이름(상태, Lv)')
  4. test_runner.js 의 SIM_LIFE_DUMP_EXTRA=1 기록에 b4c · b4r(기본 출력 · 해시 불변)
- 요청서 문안과 다르게 한 점(공개):
  - 동료를 S.relations(type companion) 대신 **S.b4Companions** 에 둔다. 관계 모듈의 해마다 난수(관계 사망 위험 등)와 엮지 않으려는 것이다. 파밀리아 · 가족 · 연애 상태 모델은 바꾸지 않는다.
  - **모험자 역할 승진은 넣지 않았다**(모험자는 레벨이 그 역할). 승진은 비모험자 8개 직업만.
  - **원작 인물 스쳐 감(B4-1c)은 넣지 않았다.** 루카 원칙에 맞춰 이름 없는 소문(b4_city_rumor)으로만 둔다.
  - 동료의 죽음은 동료 상태일 뿐이다. 플레이어의 사망 · 부상 · 은퇴 판정은 바꾸지 않는다.
- 시험만 고친 곳: tests/b2m_test.js(생애 끝 판정 S.dead → S.cause; S.dead 라는 필드는 없다. M-5 무재능 69생애 중 발현 58, 27/27 유지) · tests/eventcond_test.js LK-S8a7(새 반영 함수 본문을 EVENTS 수정 검사에서 뺀다 — 이전 반영 함수들과 같은 방식, 의도적 시험 변경).

## 2. 시험(로컬: Linux 6.18.44 · node v22.23.5 · Chromium 158.0.8127.88 · Ubuntu 24.04, 작성자 실행)
- w3b4_test 41/41: [정적] W-0(원작 인물 이름 검사 포함) · [꺼짐] W-1 · [합성] W-2 관문별 사건 · 던전 사건은 모험자만 · W-3 동료(분포, 3명 사본 이름 겹침 없음, 표지 지움, 비모험자 이직, 17세 소속 변경, 레벨업 90% 사본 상한 Lv.5) · W-4 승진 · [실제 경로 · Mock DOM] W-5 60시드 생애.
- w3b4_mutation 18/18(오류 0, 판정기 대조 통과). 첫 실행에서 5개를 놓쳐(WBM8 · 11 · 12 · 16 · 17) 시험과 이름 고르기(윗자리 비트)를 고친 뒤 다시 돌렸다.
- w3b4_browser(실제 Chromium, 관문 6개 켠 임시 사본, 합성 주입 없음, 시드 1~6): file 15/15, inline 15/15.
- 켠 사본 seed 777 × 3,000생애(로컬): exit 0, allInvariantsPassed true, 사건 12개 모두 발생.
- 단위 · 변이 전체(로컬 /tmp/fa_w3 → logs/v178_b2/w3b4/local/units): 첫 실행에서 eventcond_test LK-S8a 1건 실패(위 LK-S8a7 로 고침, 다시 63/63). n2_link_test 65/67 은 이전부터(기준 사본 인자 없음, 미등록).
- p1_verify 등록 Chromium 44단계(로컬, logs/v178_b2/w3b4/local/browser): 44/44 exit=0.
- 꺼진 상태 tr_20261104 · tr_777: logs/baseline_main_a29b041 과 바이트 동일(logs/v178_b2/w3b4/local/tr_off_cmp.txt).

## 3. CI — Linux run 48718358828(checkout da78bc2, ubuntu-24.04)
- run48k: "48k: 기준선 a29b041 와 32/32 같음"(관문 꺼짐 → 결과 불변).
- measure 3개 모두 success, 불변식 16/16 · 런타임 예외 0 · F-1 러너 불변식 위반 0(48,000생애, A = 기준선 구성, B = 켠 사본):

| 지표 | w3(W-3 3개) | b4x(B4 3개) | w3b4(6개) |
|---|---|---|---|
| 팔나 이력 생애 | 54.43 → 54.37% | 54.43 → 53.00% | 54.43 → 52.72% |
| 종료 사유 hp | −10 | −249 | −167 |
| 종료 사유 event | +68 | +14 | +34 |
| 종료 사유 natural | −58 | +235 | +133 |
| 최종 직업 상인 | +191 | +504 | +789 |
| 최종 직업 모험자 | −57 | −43 | −81 |

- 새 사건 생애 수(w3b4): 전쟁유희 구경 19,864 · 뒷바라지 10,349 · 길드 등록 4,794 · 마석 3,035 · 의뢰 2,638 · 신회 10,688 · 동료 던전 2,008 · 동료 일 10,873 · 동료 소식 9,226 · **승진 39,995(83%)** · 괴물제 20,276 · 소문 18,654.
- 원문 logs/v178_b2/w3b4/ci_48718358828/(measure_w3 · measure_b4x · measure_w3b4 · run48k).
- p1verify(작업 149758378860): 명령 자체는 역사적 비교 28건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 항목 170, 기록 실패 0). 새 항목 10_w3b4_test · 19w3b4_w3b4_mutation · 67/68_w3b4_browser 통과.
- CI Windows run 48718363541: crlf false · true 모두 71단계 exit=0(w3b4 3단계 포함). 원문 logs/v178_b2/w3b4/ci_win_48718363541/.

### 3.1 차이 분석(작성자, 로컬 재현)
- **상인 증가의 원인 = 사건 순서 변화.** 기존 경로: 은퇴 사건(retire, w30, 45~70세, 1회)으로 'retired' 가 된 뒤, 늦게 나온 career_pivot(w12, 25~65세, 1회)에서 '안전한 생업'을 고르면 상인이 되어 생을 마친다. 새 사건 가중치가 더해지면 두 사건이 모두 늦어지면서 이 순서가 더 자주 생긴다.
  - 로컬 seed 20261104 · physical × 3,000(B4 3개 켬): 두 사건을 다 겪은 생애 2,841 → 2,838 중 career_pivot 이 은퇴 뒤에 온 생애 237 → 376, 그중 상인으로 끝 82 → 129. 최종 상인 90 → 136(전부 승진 대상 상인 직급 0이 대부분 — 127/136).
  - 이 경로는 이번 변경 전부터 있던 것이다(은퇴 뒤 상인 전환). 고칠지는 이번 범위 밖이라 그대로 두고 루카 확인 항목에 올린다.
- **hp 사망 감소(b4x −249)**: 새 사건(대부분 위험 없음)이 해마다 추첨에 끼면서 위험한 기존 사건의 차례가 줄어든 가중치 희석이다. 사망 판정 자체는 바꾸지 않았다.
- **팔나 이력 감소(−1.7%p, w3b4)**: 같은 희석으로 theology · join 등 입단 계기 사건이 줄었다(theology 생애 −2,064).
- **승진 83%**: 표지가 서는 해에 w60 이라 거의 바로 나온다. 비모험자 대부분이 3년 · 8년 근속을 넘기므로 생애당 1~2회. 빈도를 줄일지는 루카 확인 항목.

## 4. 루카 확인이 필요한 값(모두 게임 고유, 원작 근거 없음)
1. 동료 수 1 · 2 · 3명 = 50 · 35 · 15%, 이름 16개(게임 고유), 성격 6개.
2. 동료 해마다 확률: 모험자 죽음 2% · 은퇴 4% · 레벨업 8%(상한 Lv.5), 비모험자 이직 5%.
3. 승진 문턱 0 · 3 · 8년, 직업별 직급 이름, 맡으면 +600 발리스 · 인연 +1, 사건 가중치 60(현재 비모험자 생애 대부분에서 나옴).
4. 사건 가중치 · 간격 · 발리스 값(설계서 §1 표).
5. 원작 사건 축: 괴물제 · 전쟁유희 중계 · 이름 없는 소문만. 연도는 원작 연표가 아니라 게임 고유 주기.
6. 은퇴 뒤 career_pivot 으로 상인이 되는 기존 경로가 늘어나는 것(§3.1)을 그대로 둘지.

## 5. 10항목 자기 검토
1. 범위: 루카 카드의 권장안 전부(B4-1 · B4-2 · B4-3 안 A + W-3). 관문 6개 모두 꺼짐. 공개한 차이 3개(§1).
2. 불변식: 비모험자에게 던전 사건 없음(W-2d, 켠 사본 불변식 16/16 × 3 변형). 사망 · 은퇴 · 부상 판정은 바꾸지 않았다. 동료의 죽음은 동료 상태뿐이다.
3. 팔나 · 능력치 5종 · 레벨업 공식 · 위업 구조: 바꾸지 않았다. w3_guild_quest 성공의 위업 +1 은 기존 fx 키를 쓴다.
4. 상태 모델: 파밀리아 · 직업 · 가족 · 연애 상태는 바꾸지 않는다. 전쟁유희에서 져도 소속은 그대로. 직급은 S.job 과 별개 기록.
5. 결과 불변(꺼짐): CI run48k 32/32, 로컬 tr 2개 바이트 동일.
6. 의도적 변경(켬)은 측정 사본에서만 쟀다(§3). 차이 원인을 사건 순서 · 가중치 희석으로 분해했다(§3.1).
7. 기존 파일 · 시험 · 기준선을 지우지 않았다. 기존 줄은 같은 줄 덧붙임 3곳(+ test_runner 기록 1곳). 시험 고침 2곳 공개.
8. 원작 인물 원칙: 원작 인물 이름 없음(W-0d · W-0e), 원작 인물 스쳐 감 장면도 넣지 않음.
9. 구분: 로컬과 CI, 합성 · Mock 실제 경로 · 실제 Chromium, file 과 inline, 켠 임시 사본과 꺼진 실제 코드를 나눠 적었다.
10. 남은 일: ChatGPT 1차(요청서 대조 보완 docs/f1d4a/QA1_B4_W13_RESPONSE.md) → 루카 값 확인 → 활성화 · 기준선 승인 → main 병합 승인 → 구현률 r5 → 90% 면 Codex 최종 QA. Codex: 미요청.

## 6. ChatGPT 1차 결과(2026-12-11, 루카 전달) — 1차 통과, 차단 0
- 요청서 대조 답변 docs/f1d4a/QA1_B4_W13_RESPONSE.md(b7093d7) 뒤 최종 1차 통과. 관문 OFF · 기준선 · main 유지 지시.
- 결정 목록: docs/f1d4a/D-B4_W13_DECISIONS_r1.md — 구현 누락 N1~N5, 설계 변경 C1~C2, 밸런스 B1~B3(결함 아님), 권장안 포함.
- 표기 정정: 단위 · 변이 89개 중 87개 exit 0, eventcond 1(LK-S8a7 반영 뒤 63/63), **n2_link 65/67 실패(기존)** — '전체 통과'로 쓰지 않는다. LK-S8a7 범위 설명과 변이 확인은 결정 목록 §5.

## 7. 권장안 반영 r2(루카 카드 2026-12-11 "권장안 전부") — 구현 2ccb6c5, 관문 6개 꺼짐 유지
- 반영: N1 무소속 동기(키 job:직업@시작 나이) · N2 동료 종족(출생 가중치 해시, 아마조네스 · 제노스 제외, 표시만) · N3 동료 부상(모험자 동료 6%, 다음 해 회복 70% · 은퇴 30%, 플레이어 판정 무관) · N5 b4_city_upheaval(오라리오 몬스터 소동, hp 변화 없음, 게임 고유) · B1 승진 가중치 60 → 20. N4 근속만 · C1 · C2 구조 유지 · B2 유지 · B3 수용. 설계 D-B4_W13_DESIGN_r1 §6.
- 변경 범위: script.js 끝 W-3 · B4 블록 안(기존 줄 변경 없음), 시험 3개, long-run-extra 통계 목록. 사건 13개.
- 의도적 시험 변경: W-3g(소속이 없어지면 파밀리아 동료는 헤어지고, 동기 대상 직업이면 직업 동기가 새로 생김) + W-3g2(대상 직업도 없으면 모두 헤어짐). WBM11 치환 대상을 키가 바뀌는 쪽으로 좁힘(같은 줄이 2곳이 됨). 브라우저 W3BB-0 사건 수 12 → 13.

### 7.1 시험(로컬: Linux 6.18.44 · Ubuntu 24.04.5 · node v22.23.5 · Chromium 158.0.8127.88, 작성자 실행, 원문 logs/v178_b2/w3b4/r2/local/)
| 시험 | 명령 | 종료 코드 | 결과 |
|---|---|---|---|
| w3b4_test | node tests/w3b4_test.js | 0 | 52/52(W-6 11개 추가: N1 3 · N2 2 · N3 3 · N5 1 · B1 1 · 정적 등) |
| w3b4_mutation | node tests/w3b4_mutation.js | 0 | 26/26 잡힘, 오류 0(첫 실행 WBM19 는 W-6b 예외로 '오류' → 시험이 예외 없이 실패하게 보강 뒤 잡힘) |
| w3b4_browser file · inline | node tests/w3b4_browser_test.js · BROWSER_LOAD=inline … | 0 · 0 | 15/15 · 15/15(켠 임시 사본, 합성 주입 없음) |
| 단위 · 변이 전체 89개 | 각 node | 88개 0, n2_link 1 | n2_link 65/67 실패(기존, 기준 사본 인자 필요 · 미등록). 전체 통과 아님 |
| p1_verify 등록 Chromium 44단계 | run 20~68 줄 명령 | 44개 모두 0 | — |
| 꺼진 상태 tr 2개 | SIM_SEED=20261104 · 777 node test_runner.js | 0 · 0 | a29b041 기준선과 바이트 동일 |

### 7.2 CI Linux run 48743926961(checkout 2ccb6c5)
- run48k: 기준선 a29b041 과 32/32 같음.
- measure w3 · b4x · w3b4: success ×3, 런타임 예외 0, 불변식 16/16, F-1 러너 위반 0.

| 지표(48k, A = 기준선 구성) | r1 w3b4(da78bc2) | **r2 w3b4(2ccb6c5)** | r2 b4x | r2 w3(r1 과 같음) |
|---|---|---|---|---|
| 팔나 이력 생애 | 54.43 → 52.72% | 54.43 → **53.04%** | 52.93% | 54.37% |
| 종료 사유 hp | −167 | **−321** | −263 | −10 |
| 종료 사유 event | +34 | **−11** | +41 | +68 |
| 종료 사유 natural | +133 | **+332** | +222 | −58 |
| 최종 직업 상인 | +789 | **+946** | +739 | +191 |
| 최종 직업 모험자 | −81 | **−162** | −31 | −57 |
| 승진 사건 생애 | 39,995(83%) | **37,061(77%)** | 37,080 | — |
| 동기 사건(일 · 소식) 생애 | 10,873 · 9,226 | **26,342 · 17,702** | 26,828 · 18,309 | — |
| 도시 몬스터 소동 생애 | — | 18,551 | — | — |
- 해석(작성자):
  - B1: 가중치를 20 으로 낮춰도 승진 생애는 83 → 77% 로 조금만 줄었다. 설계 문서에 적은 대로 표지가 사건이 나올 때까지 남기 때문이다(그해 밀어내기만 줄어듦). 빈도 자체를 줄이려면 결정 목록 B1 의 대안(해마다 50% 로 묻기)이 필요하다 — 루카 결정 대상.
  - N1 로 무소속 직장인 동기가 생기면서 동기 사건 생애가 약 2.5배가 되었다. 새 사건이 더 자주 끼어 가중치 희석이 커져 hp 사망 −321 · 자연사 +332 · 상인 +946(은퇴 뒤 career_pivot 경로, §3.1 과 같은 원인)이 r1 보다 커졌다. 사망 · 은퇴 판정 자체는 바꾸지 않았다.
### 7.3 p1verify · Windows
- CI p1verify(작업 149842715858, 2ccb6c5): 명령 자체는 역사적 비교 28건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 항목 170, 기록 실패 0). 원문 logs/v178_b2/w3b4/r2/ci_48743926961/p1verify.log. 변이가 26개로 늘어 작업 시간이 약 2시간 31분(r1 약 1시간 50분)으로 늘었다.
- CI Windows run 48743924549: crlf false · true 모두 71단계 exit 0. 원문 logs/v178_b2/w3b4/r2/ci_win_48743924549/.
- 상태: ChatGPT 1차 대기 · Codex 미요청. 관문 6개 · B2M 모두 꺼짐, 기준선 · main 변경 없음.

## 8. r3 — ChatGPT r2 1차(수정 후 재검수, 차단 0) 수정 1건: 던전 동행자 적격 조건 (구현 8dce5aa, 관문 꺼짐)
- 지적: 던전 동행 사건 후보는 b4_cmp_active(활동 동료가 있으면)만 보고, 실제 선택 b4CompanionPick(true) 은 부상만 보았다. 그래서 (1) 활동 동료가 모두 다쳐도 후보, (2) 비모험자 동료만 남은 상태에서 플레이어가 모험자가 되면 비모험자가 동행자로 뽑힘, (3) 적격 동료가 없을 때 기본 문구 '동료와 함께 던전에 들어갔다.'가 동행을 암시할 수 있었다.
- 수정(W-3 · B4 블록 안만, 기존 줄 변경 없음):
  - `b4DiveEligible(c)` = status active · adventurer true · injured 없음. 해마다 갱신 끝에 적격 동료가 있을 때만 표지 **b4_cmp_dive** 를 세우고, 없으면 지운다.
  - b4_companion_dive 조건 flags 를 ['falna', 'b4_cmp_active'] → ['falna', 'b4_cmp_dive'] 로 바꿨다. 실제 선택 `b4CompanionPick(true)` 도 같은 함수를 쓴다. 그래서 후보 조건과 선택 조건이 하나다.
  - 표시: 적격 동료가 없으면 '함께 들어갈 동료가 없어, 던전 입구에서 발길을 돌렸다.'(후보 조건상 나오지 않는 방어 문구). 사건 기본 text 도 '던전에 들어갈 채비를 했다.'(중립)로 바꿨다.
  - 유지: N1 키 · N2 종족 · N3 플레이어 독립 · N5 hp 불변 · 승진 가중치 20 · 상태 분리 · 관문 OFF · 기준선 a29b041.
- 시험(로컬, 환경 §7.1 과 같음, 원문 logs/v178_b2/w3b4/r3/local/):

| 시험 | 명령 | 종료 코드 | 결과 |
|---|---|---|---|
| w3b4_test | node tests/w3b4_test.js | 0 | 58/58(W-6k1~6 추가) |
| w3b4_mutation | node tests/w3b4_mutation.js | 0 | 31/31 잡힘, 오류 0(WBM27~31 추가, WBM23 대상을 적격 함수로 갱신) |
| w3b4_browser file · inline | node tests/w3b4_browser_test.js · BROWSER_LOAD=inline | 0 · 0 | 15/15 · 15/15 |
| 단위 · 변이 전체 89개 | 각 node | 88개 0, n2_link 1 | n2_link 65/67 실패(기존). 전체 통과 아님 |
| p1_verify 등록 Chromium 44단계 | run 20~68 | 44개 모두 0 | — |
| 꺼진 상태 tr 2개 | SIM_SEED=20261104 · 777 node test_runner.js | 0 · 0 | a29b041 과 바이트 동일 |

- W-6k(모두 [합성], 플레이어 = 오라리오 · 팔나 · 모험자, 후보 = 실제 추첨 경로와 같은 eventCondSnapshot + match 판정):
  1. W-6k1: 활동 동료가 모두 다쳤을 때 후보 0 · 선택 0이고, 본문이 동행을 말하지 않는다.
  2. W-6k2: 활동 동료가 모두 비모험자면 후보 0 · 선택 0이다(b4_cmp_active 는 섬).
  3. W-6k3: 모험자와 비모험자가 섞여 있으면 후보가 있고, 44해 동안 선택이 모두 모험자다.
  4. W-6k4: 모험자는 다치고 비모험자만 활동하면 후보 0이다.
  5. W-6k5: 적격 1명(다친 동료 · 헤어진 동료 · 죽은 동료 · 비모험자와 섞임)일 때만 후보가 있고, 선택과 본문은 그 1명이다.
  6. W-6k6: 40시드 × 43해 실제 해시 진행(부상 · 회복 · 은퇴 · 죽음) 뒤 해마다 '후보 ⇔ 적격 동료 있음', '선택 ⊂ 적격'이 성립한다(1,720해: 후보 600 · 아님 1,120).
- 새 변이(각각 기대 항목에서 실패 = 잡힘):
  - WBM27 적격 조건에서 모험자 빠짐(W-6k2 · k3).
  - WBM28 동행 사건이 활동 표지만 봄(W-6k1 · k2 · k4).
  - WBM29 선택이 적격 조건을 안 씀(W-6k3 · k5).
  - WBM30 후보 표지가 부상을 안 봄(W-6k1 · k4).
  - WBM31 동행 없을 때 본문이 동행을 말함(W-6k1).
- CI Linux run 48771420227(8dce5aa): run48k 기준선 a29b041 과 32/32 같음. measure w3 · b4x · w3b4 success, 불변식 16/16 · 예외 0 · F-1 위반 0.

| 지표(48k w3b4 켬) | r2(2ccb6c5) | **r3(8dce5aa)** | r3 b4x |
|---|---|---|---|
| 던전 동행 사건 생애 | 1,783 | **1,691** | 1,915 |
| 팔나 이력 | 53.04% | **53.29%** | 52.66% |
| 종료 사유 hp · event · natural | −321 · −11 · +332 | **−305 · −34 · +339** | −265 · +66 · +199 |
| 최종 상인 · 모험자 | +946 · −162 | **+909 · −198** | +725 · +1 |
| 승진 사건 생애 | 37,061 | **37,001** | 37,022 |
- 해석: 비적격 상태(동료 부상 · 비모험자 동료만)에서 던전 동행 후보가 빠져 동행 사건 생애가 1,783 → 1,691 로 줄었다. 나머지 변화는 r2 와 같은 경향(희석)이며 판정 코드는 바꾸지 않았다.
### 8.1 p1verify · Windows
- CI p1verify(작업 149936225675, 8dce5aa): 명령 자체는 역사적 비교 28건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 항목 170, 기록 실패 0). 원문 logs/v178_b2/w3b4/r3/ci_48771420227/p1verify.log.
- CI Windows run 48771417838: crlf false · true 모두 71단계 exit 0. 원문 logs/v178_b2/w3b4/r3/ci_win_48771417838/.
- 상태: ChatGPT 재검수 대기 · Codex 미요청. 관문 6개 · B2M 꺼짐, 기준선 a29b041 · main 변경 없음.

## 9. 활성화 — 루카 결정 카드 2026-12-11 "둘 다 켜고 기준선 한 번 갱신" (커밋 b148962 · 기준선 514eda3)

ChatGPT W3/B4 r3 1차 통과 · B2M(A2) 1차 통과 뒤 W3 3개 · B4 3개 · B2M 1개를 함께 켜고 새 기준선 하나를 만들었다. 값은 보고서대로 확정(B2M 3% · 1~5년 · 일반 마법만, 승진 w20 등 §7). main 병합은 하지 않았다(루카에게 따로 묻는다).

### 9.1 바뀐 것(b148962)
- script.js 관문 줄 3개: `B2M_GATES = { awaken: true }` · `W3_GATES` 3개 true · `B4_GATES` 3개 true.
- **게임 코드 변경 1건(활성화 때 발견, 공개)**: `w3_magic_stone`(마석 환전, 지상 사건)의 cond 에 `dungeonReach: true` 가 있었다. P4 계약은 "dungeonReach 는 던전 지역 사건에만" 이다. 관문이 켜지자 p4_test FA-T2d 와 engine_p2_test EN-12c 가 이를 검출했다(관문 꺼진 r1~r3 에서는 사건이 EVENTS 에 없어 검출되지 않았다). 고친 조건: `{ canEnterDungeon: true, age: [12, 65], job: ['adventurer'], flags: ['falna'], locationIn: ['orario'] }`. 환전소는 오라리오 길드 시설이므로 오라리오 조건을 넣었다. 새 시험 W-2i(지상 W3/B4 사건 중 dungeonReach 0 · 마석 환전 = 오라리오 + canEnterDungeon) · 변이 WBM32(dungeonReach 되살리면 W-2i 실패).
  - 영향: **결과 불변**. 새 기준선 48k lifeDigest 16구성이 r3 CI(48771420227) measure (w3b4) B 열(고치기 전 조건)과 16/16 같다(act/base/w_r3B_vs_new.txt). 사유: `dungeonReach(e) = reachO1() || reachSecret(e)` 에서 reachO1 은 현재 위치가 오라리오인지이고, reachSecret 은 비밀 경로 대상 사건 id 만 보므로(마석 환전은 대상 아님) `locationIn: ['orario']` 와 후보 조건이 같다. 그래서 §7 · §8 의 r2 · r3 켠 사본 측정 수치가 활성화 결과 그대로다.
- 끈 사본 도구 `tests/lib_w3b4_gates.js`(W3B4_OFF: 7개 false). 기존 비교 시험(a34_text · n3a · n3b · feat_p5 FD-6)은 P3N1_OFF 에 W3B4_OFF 를 이어 붙여 활성화 전 구성과 대조한다.
- long-run-extra.sh: w3 · b4x · w3b4 · b2m 변형만 각자 값, 지정하지 않은 관문과 나머지 변형은 셋 다 끔(활성화 전 측정과 같은 구성).

### 9.2 의도적 시험 변경(모두 "2026-12-11 … 의도적 시험 변경" 주석과 이전 기대값을 남김, 시험 삭제 없음)
| 시험 | 바뀐 기대 | 사유 |
|---|---|---|
| sync_2i §8 · engine_p2 E2-3 · PF-14a · eventcond LK-11a · LK-11c · b2_act_browser B2A-0 · b2f_act_browser B2FA-0 | 사건 92 → 105 | W3 6개 · B4 7개 |
| engine_p2 EN-12c | 던전 사건 17 → 19 | w3_guild_quest · b4_companion_dive |
| p4 FA-T2a/FA-T2a2/FA-T2d/FA-T2e | 던전 19 · 오라리오 목록에 7개 추가 | 위와 같음, 지상 오라리오 사건 7개 |
| feat_p5 FD-6h | 위업 부여 분기 추가 2건: `ares_mobilization[0].ok{falna}=1` · `w3_guild_quest[1].ok=1` | 활성화로 위업 부여 경로가 새로 생김(§1 에 공개한 대로, 선례 A1). **위업 구조는 바꾸지 않았다**(기존 부여 함수 호출만) |
| w3b4_test W-0a · b2m_test M-0a | 디스크 기본 켬 기대 | 활성화 |
| w3b4_mutation WBM1/WBM2 · b2m_mutation BMM1 | 변이 방향 켬→끔(활성화 되돌림) | 활성화 |

### 9.3 로컬(작성자 실행: Linux 6.18.44 · Ubuntu 24.04.5 · node v22.23.5 · Chromium 158.0.8127.88, 원문 logs/v178_b2/w3b4/act/)
- 1회차(시험 고치기 전, units_r1/SUMMARY): 의도적 변경으로 11개 실패(위 표) + 마석 환전 P4 위반 발견.
- 2회차 단위 · 변이 89개(units/SUMMARY): n2_link_test 65/67 실패(기존 실패, 활성화 전과 같음) 외 88개 통과. w3b4_test 59/59 · w3b4_mutation 32/32 · b2m_test 27/27 · b2m_mutation 13/13 · p4 168/168 · engine_p2 639/639 · feat_p5 235/235.
- Chromium 44단계(file:// 22 · inline 22, browser/SUMMARY): 1차 40/44 — b2_act · b2f_act 의 사건 수 92 기대(file · inline 각각) → 105 로 고친 뒤 그 4단계 재실행 4/4(*.r2.log). 합계 44/44.
- 끈 사본: b148962 의 관문 7개를 false 로 바꾼 사본의 tr_20261104 · tr_777 이 a29b041 기준선과 바이트 동일(base/w_off_cmp.txt).

### 9.4 새 기준선 logs/baseline_main_b148962(로컬 생성, PROVENANCE.txt)
- git archive b148962 깨끗한 사본 2개. tr 2개 exit=0 · allInvariantsPassed true. digest10 a29b041 대비 0/10(의도적, 10구성 exit=0 · completed 3000 · inv=true · exc=0). 48k 16구성 exit=0.
- p1_verify: 05l_w3b4_byte_compare · 06l_digest10_strict_w3b4 추가, 05k · 06k 는 역사적. 예상 실패 30 = 28 + 05k/06k.
- CI 경로: linux-verify.yml(p1verify 실패 목록 · run48k 해시) · windows-verify.yml BL → b148962.

### 9.5 CI(작성자가 결과 읽음 · 독립 검수 아님)
**1차 Linux run 48810273300(checkout 514eda3, ubuntu-24.04 · node v22.23.4)**
- run48k: 기준선 b148962 와 32/32 같음.
- measure 18변형: 모두 success, 런타임 예외 0 · 불변식 16/16. w3b4 변형(= 디스크 구성)이 깨끗한 사본과 lifeDigest 16/16 같음. b2h 변형(= a29b041 구성, W3 · B4 · B2M 끔)의 B 열이 a29b041 기준선 48k 와 16/16 같음 → long-run-extra 의 "지정 안 한 관문 끔" 이 맞게 동작.
- 활성화 효과(b2h 변형 = 활성화 전 vs 깨끗한 사본 = 활성화 뒤, 48,000생애): 최종 직업 상인 1,456 → 2,365(+909) · 종료 사유 hp 2,908 → 2,603(−305) · event 1,138 → 1,104(−34) · 자연사 43,954 → 44,293(+339). r3 켠 사본 측정(§8)과 같은 수치.
- **p1verify 실패**: 명령 자체는 exit 1, 실패 40건 = 예상 30 + **신규 10**(02/03 tr · 05l/06l · 40_cmp_physical · 42_cmp_cal_newborn · bg 4). 결과물(artifact) 은 이 세션 네트워크가 막아 받지 못했다.
**원인 조사**
- 같은 단계(rng 비교 3개 병렬 → tr 2개 + digest10 병렬)를 로컬(/tmp, 원문 act/local_p1sim_SUM.txt)과 CI 진단 워크플로 p1-diag run 48852206859(9eda391, 원문 act/ci_p1diag_48852206859.log)에서 돌리면 모두 exit 0 · 기준선과 같음(CI 진단 tr 380 · 390초).
- linux-verify 에 실패 단계 로그 출력을 넣고 재실행(run 48866112051, 3a9b777, 원문 act/ci_48866112051/p1verify.log): 신규 10건 모두 `테스트 러너 자체 실행 오류: Error: Script execution timed out after 600000ms`(test_runner.js 의 vm 실행 제한 10분). rng 비교의 node 실행도 physical 20261104 · 777, calendar 20261104, newborn 20261104 가 같은 오류(off 4개 · physical 314159 · 8675309 는 exit 0).
- 활성화로 한 실행이 길어졌다: 로컬 tr seed 777 단독 120초(a29b041) → 143초(활성화, 약 +19%). p1verify 작업 안 병렬 부하에서 10분 경계를 넘었다(결과 차이가 아니라 시간 초과).
**수정 fb4ddd2(시험 실행기만, 게임 코드 불변)**: test_runner.js 1286행 `runInContext` 제한 10분 → 30분(같은 행, 줄 수 불변). 로컬: tr 2개 기준선 b148962 바이트 동일 · n4b 42/42 · d3_wiring_mutation 6/6 · rng_sites 140/140 · rng_timer 22/22(act/timeout_fix_local.txt).
**재실행 Linux run 48897978058(checkout fb4ddd2, node v22.23.4)** — 원문 act/ci_48897978058/
- run48k: 기준선 b148962 와 32/32 같음.
- measure 18변형: 모두 success, 예외 0 · 불변식 16/16, w3b4 = 깨끗한 사본 16/16.
- p1verify: 명령 자체는 역사적 비교 30건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 항목 172, 기록 실패 0). 새 05l_w3b4_byte_compare · 06l_digest10_strict_w3b4 통과.
**Windows run 48897981370(fb4ddd2, node v22.23.4 · MINGW64_NT-10.0-26100)**: crlf false · true 각 71단계 exit 0, tr 2개 기준선 b148962 와 바이트 동일(원문 act/ci_win_48897981370/). 1차 48810277066(514eda3)도 71×2 exit 0.

### 9.6 사전 승인 · 상태
- 활성화 · 기준선 갱신: 루카 결정 카드 2026-12-11 "둘 다 켜고 기준선 한 번 갱신" 범위. main 병합은 하지 않았다(따로 승인 필요).
- 공개 사항 3건: (1) 마석 환전 조건 수정(결과 불변) (2) feat_p5 FD-6h 위업 부여 분기 2건 추가(위업 구조 불변) (3) test_runner.js 실행 제한 30분(시험 실행기, 결과 불변).
- 독립 검수: ChatGPT 최종 미검수(이 보고로 요청) · Codex 미요청.

## 10. ChatGPT 활성화 재검수 1차(2026-12-12, 수정 후 재검수) 반영

### 10.1 A1 Chromium 44단계 로그
- 원인: act/browser/SUMMARY 는 1차 실행 기록이라 55~58(b2_act · b2f_act, file · inline) 이 exit=1 로 남았다. 기대값 92→105 수정 뒤 그 4단계만 다시 돌린 결과는 *.r2.log 에만 있었다.
- 대조: 55~58 의 .r2.log 끝 줄 = RESULT: PASS 6/6 · 6/6 · 10/10 · 10/10. 원래 SUMMARY 는 지우지 않고 옆에 act/browser/SUMMARY_FINAL.txt(최종 결과 반영, 재실행 명령 포함)를 만들었다.
- **전체 재실행(2026-12-12, HEAD 855f4b6, 로컬 node v22.23.5 · Chromium 158.0.8127.88)**: p1_verify run 20~68 의 명령 그대로(act/qa1/browser/COMMANDS.txt) 44단계 → **44개 exit 0**(file 22 · inline 22). SUMMARY 에 단계마다 종료 코드 · 걸린 시간 · RESULT 줄을 적었다(act/qa1/browser/SUMMARY). 20/21 browser_test 는 RESULT 대신 'SUMMARY: 19/19 passed' 를 쓴다.

### 10.2 A2 feat_p5_test
- 막힌 항목은 없다. 'BLOCKED: 0 (통과로 세지 않음)' 은 막힌(BLOCKED) 항목 수가 0 이라는 마지막 줄이고, 결과 줄은 그 위 'RESULT: PASS 235/235' 다. 이전 요약표가 로그 끝줄만 옮겨 오해가 생겼다 → 요약 도구가 RESULT 줄과 BLOCKED 줄을 함께 적도록 바꿨다(act/qa1/units/SUMMARY).
- FD-6h = **실제 데이터 정적 대조**(합성 아님): 디스크 기본(관문 켬) EVENTS 의 위업 지급 갈래 전체와 끈 사본(P3N1_OFF + W3B4_OFF) 을 비교. 추가 = ares_mobilization[0].ok{falna}=1 · w3_guild_quest[1].ok=1 둘뿐, 제거 0 → PASS. FD-6a~6g(승인 표 17갈래 · 제거 7갈래 · 보류 항목)도 그대로 PASS.
- **새 시험 FD-6i = 합성 상태 주입**: 팔나 활동 모험자 30세(합성), 판정 확률만 1 · 0 으로 고정(합성), 데이터 · choose · apply 는 실제. 성공: feat 3→4 · valis +900 · hp 그대로. 실패: feat 3→3 · valis +400 · hp −15 → 2/2 PASS. 위업 구조 · 레벨업 공식 · 게임 코드는 바꾸지 않았다(시험 파일만).
- 결과: feat_p5_test **RESULT: PASS 237/237 · BLOCKED 0**(act/qa1/feat_p5_test_single.log, 전체 재실행에도 같음).
- 미측정: 실제 생애에서 w3_guild_quest[1] 성공 갈래가 몇 번 나왔는지는 48k 기록(사건 id 만 기록)에 없어 세지 않았다. 사건 자체가 나온 생애는 2,539(CI measure w3b4).

### 10.3 단위 · 변이 전체 재실행(2026-12-12, 로컬, act/qa1/units/)
- 89개 중 88개 exit 0, n2_link_test 65/67(기존 실패, 활성화 전과 같음 — 전체 통과 아님).

### 10.4 A3 48k · 결과 비교표(48k 구성: 시드 20261104 · 777 · 314159 · 8675309 × 모드 physical · calendar · off · newborn_parent_familia × 3000생애 = 16구성 48,000생애)

**표 1. a29b041 기준선 대비 새 활성화 구성의 의도적 차이**
| 비교 | 기준 | 대상 | 결과 | 종료 코드 |
|---|---|---|---|---|
| tr 2시드(3000생애씩) | logs/baseline_main_a29b041/tr_*.log (sha b8b6bf05… · c6e63bfd…) | baseline_main_b148962/tr_*.log (f51d5f3f… · 00c1acb1…) | 둘 다 다름(의도적) | 모두 exit=0 · allInvariantsPassed true |
| digest10(10구성 × 3000) | a29b041 digest10.json | b148962 digest10.json | 0/10 같음(의도적) | 10구성 exit 0 · inv true · exc 0 (act/base/w_d10_vs_a29.txt) |
| 48k 16구성 lifeDigest | a29b041 48k_SHA256SUMS | b148962 48k_SHA256SUMS | 16/16 다름(의도적, 아래) | 16구성 exit 0 (act/base/48k_run.out) |
| 48k 지표(CI 48897978058 measure b2h: A = 깨끗한 사본 fb4ddd2, B = a29b041 구성) | B | A | 상인 1,456→2,365 · hp 사망 2,908→2,603 · event 1,138→1,104 · 자연사 43,954→44,293 | 예외 0 · 불변식 16/16 양쪽 |

| 구성 | a29b041 | b148962 | 판정 |
|---|---|---|---|
| | calendar/20261104 | 2712846419 | 2331583944 | 다름 |
| | calendar/314159 | 3931256175 | 4240428285 | 다름 |
| | calendar/777 | 2911916528 | 725982956 | 다름 |
| | calendar/8675309 | 3756689402 | 2193081593 | 다름 |
| | newborn_parent_familia/20261104 | 368298879 | 2704564301 | 다름 |
| | newborn_parent_familia/314159 | 1601319746 | 831172244 | 다름 |
| | newborn_parent_familia/777 | 2214467363 | 1392876096 | 다름 |
| | newborn_parent_familia/8675309 | 2580088836 | 2006943915 | 다름 |
| | off/20261104 | 3939837497 | 2243069991 | 다름 |
| | off/314159 | 518553874 | 4062669752 | 다름 |
| | off/777 | 3454765939 | 1858685661 | 다름 |
| | off/8675309 | 3504261695 | 4013036534 | 다름 |
| | physical/20261104 | 4080521218 | 1255162013 | 다름 |
| | physical/314159 | 1385931274 | 4015462987 | 다름 |
| | physical/777 | 4031452768 | 1372824342 | 다름 |
| | physical/8675309 | 1537959284 | 3915409057 | 다름 |

**표 2. b148962 기준선 = 활성화 디스크 구성**
| 비교 | 기준 | 대상(checkout) | 결과 | 종료 코드 |
|---|---|---|---|---|
| CI run48k(48897978058) | b148962 48k_SHA256SUMS(32파일) | git archive fb4ddd2 깨끗한 사본 48k | 32/32 해시 같음 | 16구성 exit 0 |
| CI measure w3b4(같은 run) | 깨끗한 사본 48k(A) | long-run-extra w3b4 변형(B = 디스크 구성 그대로) | lifeDigest 16/16 같음 · 순번 동일 3000/3000 | 예외 0 · 불변식 16/16 |
| CI p1verify(같은 run) 05l · 06l | b148962 tr · digest10 | p1_verify 실행 | 통과(바이트 동일 · digest10 10/10) | 작업 success |
| Windows 48897981370 | b148962 tr | fb4ddd2 crlf false · true | tr 2시드 바이트 동일 | 71단계 × 2 exit 0 |

**표 3. 관문 7개 OFF 사본 = a29b041**
| 비교 | 기준 | 대상 | 결과 | 종료 코드 |
|---|---|---|---|---|
| tr 2시드(로컬) | a29b041 tr(b8b6bf05… · c6e63bfd…) | b148962 사본에서 W3 3 · B4 3 · B2M 1 = false | 바이트 동일(해시 같음, act/qa1/off_copy/tr_sha.txt) | exit=0 |
| 48k 16구성(CI 48897978058 measure b2h B 열) | a29b041 48k lifeDigest | long-run-extra b2h 변형(fc5ae5c 구성 + B2H 켬 · W3/B4/B2M 끔 = a29b041 구성) | 16/16 같음 | 예외 0 · 불변식 16/16 |

**표 4. r3 CI w3b4 변형 B 열 = 새 기준선**
| 비교 | 기준 | 대상 | 결과 |
|---|---|---|---|
| 48k 16구성 lifeDigest | r3 CI 48771420227(checkout 8dce5aa) measure (w3b4) B 열 = a29b041 구성 + 7개 켬(마석 환전 고치기 전) | b148962 48k lifeDigest | 16/16 같음(act/base/w_r3B_vs_new.txt · r3B_digests.txt). r3 측 종료 코드: measure 작업 success, 불변식 16/16 · 예외 0 |

**표 5. w3_magic_stone 조건 수정 전후 결과 불변**
| 비교 | 기준 | 대상 | 결과 | 종료 코드 |
|---|---|---|---|---|
| 48k 16구성 | 수정 전 = 표 4 r3 B 열 | 수정 후 = b148962 | 16/16 같음 | 위와 같음 |
| tr 2시드(로컬, 2026-12-12) | b148962 tr(f51d5f3f… · 00c1acb1…) | HEAD 사본에서 마석 환전만 수정 전 조건으로 되돌림(act/qa1/magic_stone/revert.diff, 1줄) | 바이트 동일(tr_cmp.txt) | exit=0 |
| digest10(로컬) | b148962 digest10 | 같은 되돌린 사본 | STRICT PASS 10/10 같음(d10_vs_b148962.txt) | 10구성 exit 0 · inv true · exc 0 |
| 이유 | dungeonReach(e) = reachO1()(현재 위치 오라리오) \|\| reachSecret(e)(비밀 경로 대상 사건 id). 마석 환전은 비밀 경로 대상이 아니므로 locationIn ['orario'] 와 후보 조건이 같다 | | | |

### 10.5 유지 사항
- W3 3 · B4 3 · B2M 1 켬 유지, B2 · B2F · B2H 등 기존 상태 유지, N2_GATES 등 다른 관문 변경 없음, 기준선 b148962 덮어쓰지 않음, main 병합 없음.
- 이번 변경: tests/feat_p5_test.js(FD-6i 추가, 기존 시험 그대로) · 로그 · 보고서. 게임 코드(script.js · data.js · core) · test_runner.js 변경 없음.

### 10.6 CI(재검수 제출 HEAD cba6746, 작성자가 결과 읽음)
- Linux run 48934141348(checkout cba6746, ubuntu-24.04 · node v22.23.4): run48k 기준선 b148962 와 32/32 같음 · measure 18변형 success(예외 0 · 불변식 16/16) · p1verify: 명령 자체는 역사적 비교 30건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 172, 기록 실패 0). 원문 act/qa1/ci_48934141348/.
- Windows run 48934140140(cba6746, node v22.23.4 · MINGW64_NT-10.0-26100): crlf false · true 각 71단계 exit 0, tr 2시드 기준선 b148962 바이트 동일. 원문 act/qa1/ci_win_48934140140/.
