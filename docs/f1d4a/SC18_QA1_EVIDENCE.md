# #18 특별 진로 — ChatGPT SC18 1차 보류(근거 보완 요청) 대응 근거 QA1

- 작성: Claude(작성자 실행). 독립 검수 아님. ChatGPT 재검수 대기 · Codex 미요청(#18 은 이정표 전).
- 대상 커밋: 작업 브랜치 `claude/project-thread-fdccka` 41b67ae(QA1 코드 · 시험 · 로그). 비교 대상: main 1f6c609(#18 코드 전, PR 17 병합 판) · 기준선 logs/baseline_main_b148962.
- 관문: `SC_GATES = { officer: false, branch: false }` 그대로. 활성화 · 기준선 갱신 · main 병합 없음.
- 실행 환경(로컬): Ubuntu 24.04.5 LTS · Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88(Playwright 기본 설치판). CI: linux-verify run 49204354211(41b67ae, ubuntu-24.04) — 결과는 §7.
- 구분: [실제] = 게임 함수로 생애를 끝까지 진행. [합성] = 시험이 상태를 직접 만들어 넣음. [정적] = 소스 문자열 검사.

## 0. QA1 에서 바뀐 코드(모두 관문 꺼짐에서 결과 불변 — §1 로 확인)

| 파일 | 내용 | 성격 |
|---|---|---|
| script.js #18 블록 | `b4_sc_officer_duty` 조건에 `familiaRole: ['officer','captain']`, `b4_sc_expedition_lead` 조건에 `hasFamilia: true` · `familiaRole: ['officer','captain']` 추가 | 방어 강화(표지 `sc_officer` 만 남은 상태에서 나오지 않게) |
| script.js #18 블록 | 순수 함수 `scRoleProblems(s, m)` 추가(읽기만, 난수 0) | 3항 검증기 |
| script.js #18 블록 | 간부 · 단장 출처 꼬리표 글 '원작 일반 설정, 권 · 쪽 미기재 …' → '게임 고유 규칙 — 역할 · 승급 조건 · 수치 모두 게임 구성, 원작 확정 표기 없음' | 5항(표시 글만) |
| test_runner.js · measure/measure_runner.js | roleErrors: member · protected 외 역할은 `scRoleProblems(S, m)` 가 빈 목록일 때만 허용(이전: memberRoles 에 있고 팔나 받은 소속이면 허용) | 3항 — 시험 판정 강화(의도적 시험 변경) |
| tests/p1_verify.sh | `10_sc18_qa1_test` · `85_sc18_off_evidence`(main 1f6c609 를 git archive 로 풀어 BASE 로 씀) 등록 | 추가만 |

켠 사본(SC_GATES 둘 다 true) seed 20261104 × 3000생애 lifeDigest = 2630955542 로 강화 전(logs/v178_sc/on3000/scon_20261104.log)과 같다 → 조건 강화는 켠 상태 결과도 바꾸지 않았다(이 시드에서 기존 조건이 이미 그 상태를 함의).

## 1. 관문 꺼짐 회귀 — '결과 동일'과 '난수 소비 동일'을 나눠 확인

### 1-a. 16시드 3중 대조(sc18_off_evidence) [실제]
- 명령: `node tests/sc18_off_evidence.js /tmp/base1f6` (BASE 폴더 = `git archive 1f6c609`). p1_verify 에서는 `85_sc18_off_evidence`(같은 동작, 임시 폴더).
- 방식: 시드 1~16 각각 생애를 끝까지(≤900단계) 진행. CUR = 작업 트리 · NOBLK = #18 블록을 최소 대체로 지운 사본 · BASE = main 1f6c609. `Math.random` 을 감싸 호출마다 부른 함수 이름 · 값을 기록.
- 비교 항목: 결과(생애 끝 S 전체 해시 · 화면 DOM 해시) / 난수(호출 수 · 부른 함수 열 해시 = 소비 순서 · 값 열 해시).
- 종료 코드 0. 결과: E-0 블록 찾음 · 관문 꺼짐 / E-1 결과 CUR=NOBLK 16/16 / E-2 난수 CUR=NOBLK 16/16 / E-3 결과 CUR=BASE 16/16 / E-4 난수 CUR=BASE 16/16 → PASS 5/5. 전체 난수 호출 7,568회.
- 대조군: 같은 도구를 관문 켠 사본에 돌리면 FAIL 0/5(결과 0/16, 난수 13/16 같음) — 도구가 차이를 잡는다. 로그 logs/v178_sc/qa1/off_evidence_control_gate_on.log.
- 원시 로그: logs/v178_sc/qa1/r2/off_evidence.log(QA1 코드), logs/v178_sc/qa1/off_evidence.log(QA1 전 21d3b63 코드). 실패 · 예외 0.

### 1-b. test_runner 두 시드 [실제]
- 명령: `SIM_SEED=20261104 node test_runner.js` · `SIM_SEED=777 node test_runner.js`(각 3000생애).
- 종료 코드 0 · 0. 기준선 logs/baseline_main_b148962/tr_*.log 와 `cmp` 바이트 동일(종료 줄 포함). 20261104: lifeDigest 1255162013 · rngCallDigest 3628198408 · rngCallsTotal 1659088. 777: 1372824342 · 448849757 · 1631436. allInvariantsPassed true.
- rngCallDigest 는 생애별 난수 호출 수 열의 해시(test_runner 1005행) → '난수 소비 수 동일'의 근거. 값 · 순서까지는 1-a 가 본다.
- 원시 로그: logs/v178_sc/qa1/r2/tr_20261104.log · tr_777.log.

### 1-c. lifeDigest 10/10 [실제]
- 명령: `node logs/v178_f1/tools/digest10.js <repo> digest10.json logs/v178_f1/digest10_vs_s3.json` → `node tests/digest10_strict.js digest10.json logs/baseline_main_b148962/digest10.json 'b148962 기준'`.
- 종료 코드 0 · 0. STRICT: PASS — 동일 10/10(lifeDigest · rngCallDigest · 종료 코드 · 완주 3000 · 불변식), 문제 0건.
- 원시 로그: logs/v178_sc/qa1/r2/digest10.json · digest10_run.log · digest10_strict.log.

### 1-d. 48k 32/32 원시 로그 [실제]
- 관문 꺼짐 48k 16구성(4시드 × 4모드 × 3000)의 tr 로그 16개 원본: logs/v178_sc/qa1/48k_clean_tr/(+ SHA256SUMS). 16/16 이 기준선 logs/baseline_main_b148962/48k_SHA256SUMS.txt 의 해시와 같다. (이 산출은 QA1 전 코드 21d3b63. QA1 코드의 48k 는 CI run48k — §7.)
- '32/32' = 16구성 × (lifeDigest · rngCallDigest) — compare48k 출력 logs/v178_sc/48k/clean_vs_baseline.txt.

## 2. familiaRole 상태 모델(sc18_qa1_test Q2 · Q2s) [합성 + 정적]
- 명령: `node tests/sc18_qa1_test.js` — 종료 0, PASS 24/24. 로그 logs/v178_sc/qa1/r2/sc18_qa1_test.log.
- Q2-1 승급은 열린 소속 기록에만 / Q2-2 탈퇴 → 닫힌 기록의 officer 보존 · 현재 역할 없음 · 간부 표지 지움 / Q2-3 이적: 새 기록은 역할 값 없이 열리고 입단 경로가 member 로 정함 — 이전 officer 전파 없음 / Q2-4 이적 직후 간부 제안 없음 / Q2-5 새 소속 근속 4년 뒤 다시 가능 / Q2-6 단장 = 간부 roleAt 기준 5년(29세 없음 · 30세 있음) / Q2-7 간부 = 열린 소속 joinedAt 기준 4년 / Q2-8 요약 화면은 닫힌 기록도 이력으로 표시(판정은 열린 소속만).
- Q2s(정적): `'member'` · familiaRole · role 판정 지점 21곳 전수(script.js 461 · 675 · 690 · 691 · 1209 · 1613 · 1687 · #18 블록 안 11곳, events.js 191 · 212 · 332). 블록 밖 판정은 조건 키(461) · currentFamiliaRole 정의(675) · canEnterDungeon2ii(690, 관문 켜야 officer/captain 포함) · 그 위임(691)뿐, 대입 지점(1209 · 1613 · 1680 · 1687)은 새 소속 열기 · 팔나 거절/요청뿐이라 간부를 member 로 되돌리는 경로 없음. events.js 의 `familiaRole: ['member']` 3곳(wargame · neglect · supporter_route)은 관문을 켜면 #18 블록이 officer/captain 을 더한다(누락 없음). core/ · data.js · index.html 판정 없음.

## 3. roleErrors 변경 — 승인 범위와 완화 범위 분리
- SC-2 승인 범위: familiaRole 에 officer · captain 값 추가(루카 카드 2026-12-13). 시험 판정은 이 두 값만, 그것도 '정상 승급'으로 생긴 경우만 허용하도록 좁혔다.
- 정상 승급 정의(scRoleProblems 빈 목록): 팔나 받은 소속 · roleAt 이 입단 나이 이상(닫힌 기록이면 탈퇴 나이 이하) · scCareer 이력에 같은 파밀리아 · 같은 나이의 승급 기록 · 단장은 그 전 간부 기록 · 대형 파밀리아(loki · freya · ganesha · hephaestus · ares) 단장 아님. 그 밖의 역할 값은 `unknown_role`.
- Q3 [합성]: 실제 함수로 승급한 단장 = 문제 0 / 잘못된 상태 8종(팔나 없음 · roleAt 없음 · 입단 전 · 탈퇴 뒤 · 이력 없음 · 대형 단장 · 간부 없이 단장 · 알 수 없는 값) 각각 검출 / member · protected 문제 0 / 두 runner 에 판정 줄이 각 1회, roleErrors 가 allInvariantsPassed 에 들어감.
- 실제 runner 변이 [실제, 켠 사본 seed 20261104 × 3000]: 정상 판 roleErrors 0 · exit 0(역할 member 1446 · officer 112 · captain 3) / 승급 이력 기록 빼기 → roleErrors 115 · allInvariantsPassed false · exit 1 / roleAt 기록 빼기 → roleErrors 102 · exit 1. 로그 logs/v178_sc/qa1/r2/runner_mut/(on · mut_hist · mut_roleat.log, patches.diff).

## 4. 던전 노출(Q4 · Q4r)
- [합성] 5상태 표: 모험자 · 팔나 active · 간부만 원정 지휘 후보 true. 비모험자(대장장이) 간부 · 팔나 없는 protected · 탈퇴(unbound) 뒤 표지만 남은 경우 · member 는 false. 표에 canEnterDungeon · canEnterDungeon2ii · dungeonReach 값을 함께 기록(로그 INFO 줄). 원정 지휘 조건에 job · canEnterDungeon · dungeonReach · falna · familiaRole · hasFamilia 모두 있음(Q4-x).
- 참고: 비모험자 대장장이도 canEnterDungeon 자체는 true(N2_GATES.dungeon 꺼짐 → canUseFalna). 비모험자 차단은 사건의 `job: ['adventurer']` 조건이 맡는다 — 기존 구조 그대로.
- [실제] 켠 사본 200생애: 원정 지휘 12회 · 훈련 13회 · 던전 사건 451회 모두 유효 상태에서만, 비모험자 · 비서포터 던전 사건 0, 실제 승급 기록 scRoleProblems 0(Q4r-1 · 2).

## 5. 원작 표기
- 간부 · 단장 관련 원작 확정 꼬리표 없음. 출처 표의 #18 사건 6개는 모두 'original'(게임 고유), 꼬리표 글도 '게임 고유 규칙'으로 바꿈(§0). 직업 갈래 5개도 게임 구성.
- 시설 · 직업의 원작 근거(FAMILIA_SITES 등 C8 원작 확정 항목)와 #18 의 역할 · 조건 · 수치는 섞지 않는다.

## 6. 켠 48k 원인 분리(측정 사본만) — 잠정 추정
- 명령: 측정 사본마다 `MAX_PARALLEL=4 node logs/v178_f1/tools/run48k.js <사본> <출력>`(4시드 × 4모드 × 3000) → `node logs/v178_b2/tools/p3n1_stats.js <깨끗> <측정>` · `node logs/v178_sc/tools/sc48_levels.js <깨끗> <측정>` → `node logs/v178_sc/qa1/tools/noise_summary.js`. 모든 구성 exit 0, invOk 16/16.
- 사본(모두 21d3b63 코드 기준, 패치 logs/v178_sc/qa1/48k_noise/*_patch.diff): nul k = 규칙 그대로 + startLife 첫머리 난수 k칸 밀기(k = 1~4, 게임 규칙 무변경), sc1 = 둘 다 켬 + 1칸 밀기. 켠 사본은 QA1 조건 강화 전 코드지만, §0 대로 켠 상태 lifeDigest 가 강화 전후 같다(seed 20261104).
- [실제] 측정 사본만. 저장소 관문은 꺼짐.

| 표본 | 팔나 생애 | Lv.2+ | 사망 event | 사망 hp | 자연사 |
|---|---|---|---|---|---|
| clean(꺼짐, 밀기 0) | 25,577 | 8,233 | 1,104 | 2,603 | 44,293 |
| nul1(꺼짐, 1) | 25,437 | 8,245 | 1,160 | 2,625 | 44,215 |
| nul2(꺼짐, 2) | 25,395 | 8,186 | 1,134 | 2,593 | 44,273 |
| nul3(꺼짐, 3) | 25,197 | 8,049 | 1,117 | 2,542 | 44,341 |
| nul4(꺼짐, 4) | 25,255 | 7,914 | 1,110 | 2,563 | 44,327 |
| **꺼짐 5표본 평균 ± 표준편차** | **25,372 ± 151** | **8,125 ± 142** | 1,125 ± 23 | 2,585 ± 33 | 44,290 ± 50 |
| sc(둘 다 켬, 0) | 25,260 | 8,025 | 1,094 | 2,592 | 44,314 |
| sc1(둘 다 켬, 1) | 25,500 | 8,224 | 1,193 | 2,601 | 44,206 |
| of(간부 · 단장만, 0) | 25,525 | 8,126 | 1,110 | 2,597 | 44,293 |
| br(직업 갈래만, 0) | 25,392 | 8,056 | 1,133 | 2,602 | 44,265 |

- 해석(잠정 추정):
  1. 1차 보고의 팔나 −317 · Lv.2+ −208 은 'sc − clean' 한 쌍의 차이였다. 관문을 건드리지 않고 난수만 1~4칸 민 꺼짐 표본끼리도 팔나 −140 ~ −380, Lv.2+ +12 ~ −319 가 나온다. 48k 는 한 시드 안에서 3000생애가 난수 흐름을 이어 쓰므로, 어느 생애에서 난수 한 번만 더 쓰여도 그 뒤 생애가 모두 다른 표본이 된다(관문을 켜면 첫 #18 사건부터 이렇게 된다).
  2. 켠 두 표본 평균(팔나 25,380 · Lv.2+ 8,125)은 꺼짐 평균과 +8 · −1 차이로, 꺼짐 표준편차(151 · 142, 약 0.6% · 1.7%) 안이다. 두 번째 켠 표본은 같은 밀기의 꺼짐 표본보다 팔나 +63 · Lv.2+ −21 이다.
  3. 따라서 '팔나 생애 1~2.5% 감소 가능성'(1차 보고)은 근거가 약하다. 현재 표본으로는 팔나 생애 · Lv.2+ 에 #18 의 효과가 검출되지 않으며(대략 ±0.6% · ±1.7% 아래로는 구분 불가), 간부(of) · 갈래(br) 분리 값도 모두 꺼짐 범위 안이다. 원인 분리는 '구분 불가'로 기록한다(잠정).
  4. 사건 사망: sc1 은 1,193 으로 꺼짐 범위(1,104~1,160)보다 높고 sc 는 1,094 로 낮다. #18 사건이 생애의 마지막 사건인 경우는 sc 0건 · sc1 원정 지휘 1건뿐(나머지는 노년 직업 갈래 사건 뒤 자연사로 보이는 51 · 44건, 종료 사유는 생애 기록에 없음) — logs/v178_sc/qa1/48k_noise/sc_last_event.txt. #18 사건이 직접 사망을 늘린다는 근거는 없지만, 원정 지휘(hp −14 선택지)는 켤 때 다시 볼 항목으로 남긴다.
- 무게 30 → 12 같은 균형 변경은 하지 않았다(포함 안 함). 필요하면 별도 '의도적 균형 변경'으로 제안한다.
- 원시 로그: logs/v178_sc/qa1/48k_noise/(p3n1_stats_* · levels_* · SUMMARY.txt · *_SHA256SUMS.txt · run.sh), 이전 표본 logs/v178_sc/48k/. 생애별 JSON 은 저장소 밖(/tmp, 용량).

## 7. CI
- 41b67ae run 49204354211(ubuntu-24.04):
  - run48k(job 151369022230, 03:45Z): '48k: 기준선 b148962 와 32/32 같음' — QA1 코드의 관문 꺼짐 48k 결과 불변.
  - measure sc · scof · scbr: 모두 success.
  - p1verify(job 151369022546): 작업 시간 제한 240분에 걸려 07:18Z 취소(cancelled) — 판정 없음(미완료). 결과물 내려받기는 이 세션 프록시가 막아 어느 단계였는지 확인 못 함. 지난 판(3f8b7a3)은 3시간 15분 걸렸다.
  - 조치: 1dd6b48 에서 p1verify 작업 제한 355분 · 안쪽 timeout 335m(시간 초과여도 진단 출력 남김)로 늘려 run 49234577345 재실행(코드는 41b67ae 와 같음).
- 재실행 run 49234577345(1dd6b48 — 코드는 41b67ae 와 같고 워크플로 시간 제한만 다름, ubuntu-24.04 · Node v22.23.4):
  - p1verify(job 151466259961, 07:22~09:58Z, 2시간 36분): 명령 자체는 역사적 비교 30건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 항목 193개 — 10_sc18_qa1_test · 85_sc18_off_evidence 포함, 기록 실패 0건), 후처리 비교 통과로 CI p1verify 작업 성공.
  - run48k(job 151466260360): 기준선 b148962 와 32/32 같음.


## 8. 실패 · 예외 목록
- 시험 작성 중 실패 1건: sc18_qa1_test Q2s-2 가 줄 번호와 글자 위치를 섞어 비교한 시험 쪽 오류 → 고친 뒤 24/24. 게임 코드 문제 아님.
- 그 밖 실패 · 예외 0. 미실행: Windows(이번 QA1 판), 실기기.

## 9. 검수 기록
- 2026-12-14 ChatGPT SC18 QA1 재검수(대상 dae407d · 핵심 코드 41b67ae): **1차 통과**. 보류 사유 6개 모두 해소. 참고: Windows 미실행 · 활성화 뒤 균형 추가 검증 · 원정 지휘 hp −14 관찰. 승인 범위: 1차 검수 통과만 — SC_GATES 활성화 · 기준선 갱신 · main 병합은 별도 사용자 승인. Codex 미요청.
