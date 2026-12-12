# B4 · W13 · W-3 1차 검수 추가 확인 답변 (2026-12-11)

- 대상: ChatGPT B4/W13 1차(정적 검토 차단 0, 요청서 원문 대조 미완) — 루카 전달 2026-12-11.
- 이 답변에서 코드 · 관문은 바꾸지 않았다. W3_GATES 3개 · B4_GATES 3개 · B2M_GATES.awaken 모두 false(da78bc2 그대로). main 병합 없음.
- 구현 커밋 da78bc2, 보고서 docs/f1d4a/DEV_REPORT_v1.7.8-w3b4.md.

## 1. 요청서 원문
- 저장소 경로: **docs/f1d4a/D-B4_W13_REQUEST_r1.md**(커밋 2b19222에서 추가, 이후 변경 없음).
- 공유 폴더 사본 /mnt/project-files/b4/D-B4_W13_REQUEST_r1.md 와 바이트 동일(cmp).
- 'B4_W13_REQUEST.md' 라는 이름의 파일은 없다. 이번 ZIP 에 원문을 그대로 넣었다(docs/f1d4a/D-B4_W13_REQUEST_r1.md).
- 루카 결정: 카드 2026-12-11 "권장안 전부(W-3도 함께)". 요청서에 권장이 없던 세부(B4-1b 동료 수 · 사망, B4-1c 원작 인물 스쳐 감, 모험자 역할 승진)는 보고에 적는 조건으로 작성자가 정했다.

## 2. 요청서 ↔ 설계서(D-B4_W13_DESIGN_r1) · 구현(da78bc2) 항목별 대조
판정: 일치 / 변경(이유 공개) / 누락(구현 안 함).

| # | 요청서 항목 | 설계서 · 구현 | 판정 |
|---|---|---|---|
| 0 | B4-0: W-3 을 같은 묶음으로 | W3_GATES{wargame,guild,denatus} 같은 커밋 | 일치 |
| 1-1 | B4-1 안 A: 게임 고유 인물 1~3명 | 1 · 2 · 3명 = 50 · 35 · 15%(해시) | 일치 |
| 1-2 | 파밀리아에 들어갈 때 lineageSeed 해시로 생성 | b4CompanionsInit: 파밀리아@입단나이 키, w3b4Hash | 일치 |
| 1-3 | (또는 오라리오에서 같은 해에 모험자가 될 때) | 파밀리아 소속일 때만 만든다 | **누락** — 무소속 모험자 · 무소속 직장인에게는 동기가 없다 |
| 1-4 | 이름 · **종족** · 성격 한 줄 | 이름(게임 고유 16개) · 성격(6개)만 | **누락** — 종족 필드 없음 |
| 1-5 | S.relations 에 type 'companion' 으로 기록 | S.b4Companions 에 따로 기록 | **변경** — 관계 모듈의 해마다 난수(관계 사망 위험 등)와 엮지 않으려고. 상태 모델(가족 · 연애 · 파밀리아)은 그대로. 보고서 §1 공개 |
| 1-6 | 해마다 레벨 · **부상** · 은퇴 · 사망이 해시로 진행 | 레벨업 8% · 은퇴 4% · 사망 2%(모험자), 이직 5%(비모험자) | **누락(부상)** — 부상 상태는 없다. 은퇴 소식 문구에만 '부상 끝에'가 있다 |
| 1-7 | 함께 던전 · 승급 소식 · 동료를 잃음 사건 | b4_companion_dive · b4_companion_news(level · dead · retired · moved) | 일치 |
| 1-8 | 원작 인물 이름 · 이명 쓰지 않음 | 시험 W-0d · W-0e(원작 인물 이름 목록 대조) | 일치 |
| 1-9 | 비모험자에게 던전 사건 없음 → 직장 동기 형태 | dive 는 job adventurer · canEnterDungeon · 지역 dungeon. 비모험자는 b4_companion_work(지상). 시험 W-2d | 일치(단 1-3 대로 파밀리아 소속 비모험자만) |
| 1-10 | 동료 죽음은 플레이어 사망 판정을 바꾸지 않음 | 동료 status 만 'dead'. S.cause · 사망 판정 코드 변경 없음 | 일치 |
| 1-11 | B4-1b 동료 수 · 사망 허용 | 1~3명, 사망 허용(2%) | 작성자 결정(공개) |
| 1-12 | B4-1c 원작 인물 스쳐 감 | 넣지 않음 | 작성자 결정 — 루카 원칙(원작 인물 직 · 간접 연관 금지)과 요청서 "근거가 없으면 넣지 않는다" |
| 2-1 | B4-2 안 A: 새 상태 없이 근속 연수로 직급 계산 | 직급 = 근속 0 · 3 · 8년 문턱. 다만 S.b4JobRank{job,since,rank,asked,offer} 기록을 둔다 | **변경** — 받아들임 / 남음 선택 결과와 '같은 직급 다시 안 묻기'를 기억할 곳이 필요. S.job · S.jobSince 는 안 바꾼다 |
| 2-2 | 근속 연수**와 그 직업 사건 경험**으로 | 근속 연수만 | **누락** — 사건 경험은 반영하지 않음 |
| 2-3 | 직업마다 3단계 이름(게임 고유) | 비모험자 8직업 × 3단계(rankNames) | 일치 |
| 2-4 | 오르는 해에 승진 사건 1번, 받아들인다 / 남는다 | b4_promotion(표지 b4_promo_ready, w60) 2지선다 | 일치 |
| 2-5 | 효과는 발리스 · 인연, 능력치 · 팔나 불변 | 맡음 +600 · 인연 +1, 남음 인연 +1 | 일치 |
| 2-6 | 모험자 역할 승진 넣기 / 빼기 | 뺌(레벨이 그 역할) | 작성자 결정(공개) |
| 3-1 | B4-3 안 A: 오라리오 큰 사건 소문 · 목격 | b4_monster_festival · b4_city_rumor(+ W-3 의 w3_wargame_watch) | 일치 |
| 3-2 | 예시 '도시를 뒤흔든 사건' | 넣지 않음(소문 1개로 대신) | **누락** |
| 3-3 | 오라리오 거주 · 나이 조건, 연도는 게임 고유 주기 | locationIn ['orario'] · age, cool 4 · 5 | 일치 |
| 3-4 | 사건마다 원작 권 · 쪽 — 제공분만 원작 확정, 나머지 미확인 또는 넣지 않음 | 루카 근거 제공 없음 → 모두 '미확인'으로 표기하고 넣음 | 일치(표기 방식) — 넣지 않는 쪽을 원하면 관문 canonEvents 를 끈 채 두면 된다 |
| 4 | 관문 꺼진 채 구현 → 켠 사본 48k → ChatGPT → 활성화 승인 | 관문 6개 false, CI measure w3 · b4x · w3b4 | 일치 |

- 누락 5건(1-3 무소속 동기 · 1-4 종족 · 1-6 부상 · 2-2 사건 경험 · 3-2 도시 사건)과 변경 2건(1-5 · 2-1)은 이번 피드백 지시("코드 · 관문 변경 금지")에 따라 고치지 않았다. 보완할지, 그대로 둘지는 루카 결정 사항이다.

## 3. 실제 시험 로그(명령 · 환경 · 종료 코드 · 시험 수 · 실패 수)
환경(로컬, 작성자 실행): Linux 6.18.44-fc-v1523 · Ubuntu 24.04.5 LTS · node v22.23.5 · Chromium 158.0.8127.88(Playwright 내장) · vCPU 4. 원문은 ZIP 의 logs/v178_b2/w3b4/.

| 시험 | 명령(저장소 루트) | 종료 코드 | 시험 수 | 실패 | 원문 |
|---|---|---|---|---|---|
| w3b4_test(정적 · 꺼짐 · 합성 · Mock 실제 경로 60시드) | node tests/w3b4_test.js | 0 | 41 | 0 | local/units/w3b4_test.log |
| w3b4_mutation(변이 18개, 판정기 대조) | node tests/w3b4_mutation.js | 0 | 18 | 0(놓침 0 · 오류 0) | local/units/w3b4_mutation.log |
| w3b4_browser file(실제 Chromium, 6관문 켠 임시 사본, 합성 주입 없음) | node tests/w3b4_browser_test.js | 0 | 15 | 0 | local/browser/67_w3b4_browser_file.log |
| w3b4_browser inline | BROWSER_LOAD=inline node tests/w3b4_browser_test.js | 0 | 15 | 0 | local/browser/68_w3b4_browser_inline.log |
| eventcond_test(LK-S8a7 반영 뒤) | node tests/eventcond_test.js | 0 | 63 | 0 | local/units/eventcond_test_after_fix.log |
| eventcond_test(반영 전, 첫 실행) | 같음 | 1 | 62 | 1(LK-S8a) | local/units/eventcond_test.log |
| b2m_test(S.dead → S.cause 시험 수정 뒤) | node tests/b2m_test.js | 0 | 27 | 0 | local/units/b2m_test.log |
| 단위 · 변이 전체 89개 | tests/*_test.js · *_mutation.js 각각 node | 87개 0, eventcond 1(위), n2_link 1 | — | n2_link 65/67(이전부터, 기준 사본 인자 필요 · p1_verify 미등록) | local/units/SUMMARY |
| p1_verify 등록 Chromium 44단계 | tests/p1_verify.sh 의 run 20~68 줄 명령 그대로 | 44개 모두 0 | 44단계 | 0 | local/browser/SUMMARY |
| 꺼진 상태 tr 바이트 비교 | SIM_SEED=20261104 · 777 node test_runner.js → cmp logs/baseline_main_a29b041/tr_*.log | cmp 0 · 0 | 2 | 0 | local/tr_off_cmp.txt |
| 켠 사본 3,000생애(da78bc2 git archive, 관문 6개 true — 차이는 oncopy_script.diff 두 줄) | SIM_SEED=777 · 20261104 SIM_RUNS=3000 node test_runner.js | 0 · 0 | 3,000 × 2 | allInvariantsPassed true × 2 | local/oncopy/ |

CI(GitHub Actions, checkout da78bc2):

| 작업 | 실행 | 결론 | 내용 | 원문 |
|---|---|---|---|---|
| run48k(Linux ubuntu-24.04) | run 48718358828 | success | 기준선 a29b041 과 32/32 같음 | ci_48718358828/run48k.log |
| measure w3 · b4x · w3b4 | 같은 run | success ×3 | 16구성 48,000생애, 런타임 예외 0, 불변식 통과 16/16, F-1 러너 위반 0 | ci_48718358828/measure_*.log |
| p1verify | 같은 run | success | 명령 자체는 역사적 비교 28건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 항목 170, 기록 실패 0). 새 항목 10_w3b4_test · 19w3b4_w3b4_mutation · 67/68_w3b4_browser 통과. | ci_48718358828/p1verify.log |
| Windows verify(false) | run 48718363541 | success | 71단계 exit=0(w3b4 3단계 포함) | ci_win_48718363541/verify_false.log |
| Windows verify(true) | 같은 run | success | 71단계 exit=0 | ci_win_48718363541/verify_true.log |

## 4. 관문 상태(재확인)
- script.js(da78bc2 · 현재 HEAD): `const W3_GATES = { wargame: false, guild: false, denatus: false };` · `const B4_GATES = { companion: false, promotion: false, canonEvents: false };` · `const B2M_GATES = { awaken: false };`
- 켠 상태는 임시 사본(시험 · CI measure)에서만 쟀다.

## 5. 상태 표기
- ChatGPT 1차: B2M/A2 통과 · B4/W13 정적 차단 0(요청서 대조 미완 → 이 문서로 보완).
- Codex: 미요청.
