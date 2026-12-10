# DEV_REPORT v1.7.8-b2f — B2 가족 3항목 켠 사본 측정 (새 기준선 f02ca56 위)

- 작성: Claude(작성자 실행 — 독립 검수 아님) · 2026-12-09
- 대상 커밋: 4304176(43041762270104634cf8b74b40f26555e5ca0ed9), 작업 브랜치 claude/project-thread-e8c4ey
- 디스크 상태: B2_GATES 4개 true(활성, main d8e5529), **B2F_GATES{household, inheritance, orphan} 모두 false 그대로**. 게임 코드 변경 0.
- 측정은 모두 '켠 사본'(CI 작업 공간 안 사본 · 로컬 보관 사본)에서만. 저장소 파일의 관문은 건드리지 않았다.
- 설계: docs/f1d4a/D-B2_FAMILY_r1.md(aadff4b, 루카 승인 2026-12-07), 구현 389b901, 시험 b2_family 33 · 변이 10.
- 승인 상태: ChatGPT 1차 통과 시 가족 3개 활성화 + 기준선 갱신은 루카 사전 승인(2026-12-09). **가족 묶음 main 병합은 별도 확인 필요.** Codex: 미요청.

## 1. 실행 환경
| 구분 | 환경 |
|---|---|
| CI | GitHub Actions linux-verify run 48217503867(head 4304176), ubuntu-24.04, Node 22(작업 로그 env.txt) |
| 로컬 | Linux 6.18.44-fc-v1422, Node v22.23.5, 2026-12-09T03:01~03:05Z, 시드 20261104 · 777 × 3,000 |
| Chromium | 미실행(이번 측정은 시뮬레이터 하네스만. 관문이 꺼진 디스크 판의 브라우저 시험은 B2 활성화 때 결과 그대로) |

## 2. 결과 불변 확인(디스크 판 = 관문 꺼짐)
- CI run48k(148009013253): **"48k: 기준선 f02ca56 와 32/32 같음"** (원문 logs/v178_b2/family_meas/ci_48217503867/run48k.log 157행).
- CI measure b2a(B2 4개 = 디스크 그대로): 깨끗한 판과 모든 지표 차이 0, lifeDigest 다른 구성 0/16 → 측정 도구 자체가 결과를 바꾸지 않음.
- 로컬: 계수 패치만 넣은 꺼진 사본(off)의 tr 로그가 기준선 f02ca56 과 바이트 동일(lifeDigest 2140265220 / 867125400).
- CI p1verify(148009013851): 이 보고 작성 시점 **진행 중(미완료)**. 끝나면 §8 에 덧붙인다.

## 3. CI 48,000생애 관문별 측정(A = 깨끗한 f02ca56, B = 켠 사본)
4시드 × 4모드 × 3,000. 원문: ci_48217503867/{b2s,b2fh,b2fi,b2fo,b2a}.log.

| 지표 | 기준 A | b2s(3개 모두) | b2fh(가계만) | b2fi(유산·빌린 돈만) | b2fo(고아만) | b2a(대조) |
|---|---|---|---|---|---|---|
| 런타임 예외 | 0 | 0 | 0 | 0 | 0 | 0 |
| 불변식 통과 구성 | 16/16 | 16/16 | 16/16 | 16/16 | 16/16 | 16/16 |
| 관문 위반 gateViol | 0 | 0 | 0 | 0 | 0 | 0 |
| lifeDigest 다른 구성 | – | 16/16 | 16/16 | 16/16 | 14/16 | 0/16 |
| 종료 event | 1,119 | +34 | +29 | +50 | +12 | 0 |
| 종료 hp | 3,053 | +1 | −18 | −7 | +23 | 0 |
| 종료 natural | 43,828 | −35 | −11 | −43 | −35 | 0 |
| ev 생애수 b2_borrow | 0 | 6,228 | 0 | 9,153 | 0 | 0 |
| ev 생애수 b2_market | 2,223 | +299 | +25 | +89 | −30 | 0 |
| ev 생애수 b2_school | 2,395 | −36 | −49 | −63 | 0 | 0 |
| ev 생애수 b2_treatment | 6,373 | +349 | −1 | +193 | +61 | 0 |
| 팔나 이력 생애 | 26,150 | +97 | +112 | +87 | +120 | 0 |
| 소속 이력 생애 | 26,242 | +93 | +111 | +77 | +119 | 0 |

생애 말 직업(차이): 
| 직업 | b2s | b2fh | b2fi | b2fo |
|---|---|---|---|---|
| adventurer | +85 | +20 | +36 | +3 |
| merchant | −13 | −45 | +19 | −25 |
| soldier | −26 | −18 | −3 | +3 |
| healer | +14 | 0 | +19 | 0 |
| child | +14 | 0 | +6 | +5 |
| retired | −70 | +39 | −63 | +12 |
| 기타(blacksmith · farmer · guild_staff · supporter · waitstaff) | −11 · −9 · +1 · +9 · +6 | +3 · −14 · 0 · +12 · +3 | −3 · −16 · −1 · +2 · +4 | −2 · +2 · +1 · 0 · +1 |

## 4. 로컬 계수 측정(2시드 × 3,000 = 6,000생애, 사본 전용 계수)
원문: logs/v178_b2/family_meas/local_4304176/agg.txt · RUN.txt · tr_*.log. 도구 fam_stats.sh · fam_agg.js(사본에만 계수 필드 `__` 를 붙임, 저장소 코드 불변).

| 항목 | all(3개) | hh(가계만) | inh(유산만) | orph(고아만) |
|---|---|---|---|---|
| lifeDigest(20261104 / 777) | 2971624527 / 179726742 | 3971078688 / 39954865 | 3958817736 / 2793279625 | 2140265220 / 867125400(= 꺼짐과 같음) |
| 형편 어려움 · 보통 · 넉넉 | 1,890 · 3,164 · 946 | 1,759 · 3,302 · 939 | 1,789 · 3,293 · 918 | 1,803 · 3,221 · 976 |
| 고아(12세 전 부모 0명) 친척 · 시설 · 신 | 57 · 26 · 17 (합 100, 평균 2.2세) | – | – | 75 · 26 · 9 (합 110, 평균 2.2세) |
| 유산 받은 생애 · 건수 · 발리스 | 5,708 · 10,163 · 16,006,500 | 0 | 5,699 · 10,138 · 15,583,000 | 0 |
| 빌린 돈 생애 · 상환 · 5년 미상환 인연 −5 | 455 · 197 · 286 | 0 | 662 · 309 · 429 | 0 |

주: 형편 등급은 어느 관문이든 켜지면 S.household 를 만들 때 정해지므로(lineageSeed 해시) 모든 변형에 숫자가 있다. 화면 표시(HH-5)와 지출 분담(HH-3)은 household 관문일 때만 걸린다.

## 5. 해석(작성자 판단 — 원작 확정 아님)
1. **불변식**: 4개 변형 모두 16/16 통과, 예외 0, 관문 위반 0. 가족 코드는 사망·부상 판정에 들어가지 않는다(script.js 3274 주석 · b2_family 시험).
2. **사망 수 변화의 성격(추론)**: 가족 코드가 사망 판정식에 들어가지 않는데도 종료 사유가 수십 건 움직이는 것은, 형편에 따른 발리스 변화가 사건 조건(max valis 등)과 선택을 바꿔 그 뒤 난수열이 갈라지기 때문으로 본다. 근거: 첫 불일치 생애가 0~5번째(compare48k 표)로 매우 이르고, 증감 방향이 변형마다 엇갈린다(hp: b2fh −18, b2fo +23, b2s +1). 48k 기준 ±50 은 종료 사유 전체의 0.1% 수준.
3. **빌린 돈**: b2_borrow 는 inheritance 관문에 묶여 있다(b2fh 0, b2fi 9,153). 3개 모두 켤 때(6,228)가 유산만 켤 때보다 적은 것은 가계 관문의 넉넉한 집 · 지출 분담으로 발리스 999 이하 조건을 덜 만나기 때문으로 본다(추론, 로컬 빌린 돈 생애 455 vs 662 와 방향 일치).
4. **고아만**: 로컬 physical 2시드는 꺼짐과 lifeDigest 동일, CI 48k 도 같은 두 구성(physical/20261104 · 777)만 같고 나머지 14/16 은 다르다 → 고아 경로가 드문 사건(6,000생애 중 110)이라 시드·모드에 따라 걸리는 정도가 다르다. OR-3(신이 거둔 아이 입단 사건 ×1.5)은 대상이 9~17명이라 통계로 효과가 드러나지 않는다(게임 고유 수치).
5. **원작 표기**: 오라리오의 시설 보호는 '다이달로스 거리의 고아원'(원작 확정, 9권 191쪽, cc9d784). 다른 지역 '보호 시설' · 형편 3단계 · 유산 · 빌린 돈 수치는 게임 고유 규칙.

## 6. 활성화 때 할 일(사전 승인 범위, ChatGPT 1차 통과 뒤)
- script.js 3279 B2F_GATES 3개 true(같은 줄), 끈 사본 도구 tests/lib_b2f_gates.js(B2F_OFF) 추가, 끈 전제 시험을 끈 사본으로 옮김.
- 새 기준선 logs/baseline_main_<sha>, p1_verify 05j/06j, 이전 05i/06i 는 역사적 비교로 이동.
- tests/*_test.js 전체(로컬 실행기 86개 + 미등록 시험 검색) · Chromium file:// / inline · CI linux-verify · windows-verify.
- main 병합은 루카 별도 확인.

## 7. 10항목 자기 검토
1. 게임 코드 변경 없음(4304176 은 CI 측정 변형만) — git diff d8e5529..4304176 -- script.js data.js 없음 확인 대상.
2. 디스크 관문 꺼짐 유지 — run48k 32/32, b2a 0/16.
3. 합성 주입 없음 — 모두 실제 생애(시뮬레이터 하네스). 계수 필드는 사본 전용.
4. 로컬과 CI 구분 — §3 CI, §4 로컬.
5. 불변식 16/16 × 4변형.
6. 사망·부상 판정식 불변 — 변화는 간접 경로로 해석(§5-2, 추론 표기).
7. 상태 독립 — S.household 외 파밀리아·직업·연애·팔나 상태 쓰기 없음(설계·시험 b2_family).
8. 원작/게임 고유 구분 — §5-5.
9. 미실행 항목: Chromium(이번 측정 범위 밖), Windows, CI p1verify 미완료(§2).
10. 독립 검수: ChatGPT 1차 대기 · Codex 미요청.

## 8. CI p1verify
- 작성 시점 진행 중. 완료 뒤 결과를 덧붙인다.

## 9. ChatGPT 1차 보류(2026-12-09) 보완 — QA1
상태 유지: B2F 3개 디스크 OFF · B2 4개 ON(치료 +15, 초점 자동 가중치 없음) · 기준선 f02ca56 · main 병합 없음.

### 9.1 요청 1 — CI p1verify
- run 48217503867(4304176): §9.6 에 최종 결론 · 로그 · 종료 코드를 적는다.
- 판정 기준: 현 기준선 f02ca56 의 바이트 비교는 **05i_b2_byte_compare · 06i_digest10_strict_b2**. 05j/06j 는 아직 없다 — 가족 3개 활성화 때 새 기준선과 함께 만드는 단계(§6)이므로 이번 측정의 판정 근거가 아니다.
- 기록 방식: 명령 자체의 exit 코드와 후처리 비교(failed_steps 가 기준선 목록과 같은지) 결과를 따로 적는다.

### 9.2 요청 2 — engine_p2_test 수정 경위
- 수정: d5bdc41, tests/engine_p2_test.js 의 두 검사 E2-3 · PF-14a 기대값 86 → 89(B2 활성화로 b2_market · b2_school · b2_treatment 3건 추가, 의도적 시험 변경). 게임 코드 변경 없음.
- 놓친 이유: engine_p2_test 는 **로컬 실행기(run_units.sh)와 p1_verify 어디에도 등록되지 않았고** windows-verify 목록에만 있었다. 그래서 B2 활성화(f02ca56) 때 로컬 69/81 · 83/83 실행에 빠졌고, 2026-12-09 Windows 1차(run 48198625123 · head 40a425c, run 48198735872 · head 1ac4d78 — 네 작업 모두 `B_engine_p2_test exit=1`, 원문 logs/v178_b2/act/qa3/windows/job_14794*.log)에서 처음 실패로 드러났다.
- 수정 뒤 Windows: run **48207770834**(head d5bdc41f7b866191ed5cf6eb1195318cb7952955) conclusion **success**, 작업 verify(true) 147975860914 · verify(false) 147975861114 둘 다 success, 두 작업 모두 `B_engine_p2_test exit=0`(원문 logs/v178_b2/act/qa3/windows/job_d5bdc41_*.log). 단계 함수는 시험마다 exit 코드를 남기고, 하나라도 exit≠0 이면 작업이 exit 1 로 끝난다.
- 로컬: logs/v178_b2/act/qa3/extra/engine_p2_test_fixed.log, 깨끗한 worktree d5bdc41 86/86(logs/v178_b2/act/qa3/units_d5bdc41/SUMMARY.txt).
- 등록 점검(tests/*_test.js · *_mutation.js 전체 대 p1_verify): p1_verify 미등록 7개.

| 시험 | p1_verify | 로컬 실행기 | windows-verify | 비고 |
|---|---|---|---|---|
| engine_p2_test | 없음 | d5bdc41 에서 추가 | 있음 | E2-3 · PF-14a |
| eventcond_test | 없음 | 있음 | 있음 | |
| n2_rollback_test | 없음 | d5bdc41 에서 추가 | 있음 | |
| region_p3_test | 없음 | d5bdc41 에서 추가 | 있음 | |
| n2_link_test | 없음 | 없음 | 없음 | 인자로 406a03b 기준 사본이 필요(없으면 S1 '미실행' FAIL 로 셈, 65/67) |
| n2_array_realm_browser_test · n2_browser_rollback_test | 없음 | 없음 | 없음 | Chromium 시험 |

- **결정(작성자, 근거)**: 가족 3개 활성화 커밋에서 p1_verify 에 engine_p2 · eventcond · n2_rollback · region_p3 4개를 등록한다. 근거: (1) 넷 다 인자 없이 독립 실행되고 현재 통과, (2) 활성화 때 사건 수 · 조건 기대값이 바뀌면 바로 걸리는 시험, (3) p1_verify 는 활성화 때 05j/06j 를 넣으며 어차피 고치므로 등록 수(142)를 한 번만 바꾼다. n2_link 는 기준 사본 인자가 필요해 등록하지 않고(설계상 수동 시험) 이유를 p1_verify 주석에 남긴다. n2 Chromium 2개는 B2 Chromium 시험과 같은 방식으로 file:// · inline 둘 다 활성화 때 1회 실행해 기록한다. 이번 보완에서는 p1_verify 를 고치지 않았다(요청: 최소 변경).

### 9.3 요청 3 — S.bond 의미
- 선언: script.js startLife `... hidden: 0, bond: 0, valis: 0, ...`(1738행) — **S 의 전역 숫자 하나**. 관계(S.relations) 원소에는 인연 값이 없다.
- 쓰기: applyEffects 의 fx.bond(1474~1482행, 사건 선택 효과 전체 — events.js 의 bond 효과 약 90곳: 술집 · 축제 · 연애 · 파밀리아 · 출신지 등), handleRelationEvents 가족 · 연인 별세 −4/−8/−10(1846행), 가족 묶음 DB-4 −5(3352행), 롤백 복원 필드(41행).
- 읽기: 화면 '인연'(1286행) · 결말 요약(2418행) · 삶의 결 people(2644 · 2655행) · 사건 조건 min/max bond(mentor · community_role · curse_awaken · ares 선봉 bond ≥ 50) · 선택 확률 stat 'bond'(연애 고백 · 화해 · 협력 등).
- 결론: **S.bond 는 부모와의 인연이 아니라 가족 · 연애 · 사회 관계가 함께 쓰는 전역 '인연' 점수**다. DB-4 의 −5 는 이 전역 값을 깎는다 → 부모 관계'만' 바뀌는 것이 아니다.
- 설계와 구현의 불일치: 설계서 DB-4 문구는 "그 부모와의 인연(bond)이 −5". 구현은 전역 S.bond −5. 원인: 게임에 부모별 인연 값이 없어 기존 선례(부모 별세 때 전역 S.bond −4)를 따랐고, 설계서 문구를 그에 맞게 고치지 않았다(작성자 누락).
- 상태 독립: DB-4 는 연애 **상태**(S.relations · partnerId · relationship)를 쓰지 않는다(시험 Q3a~Q3f). 다만 S.bond 가 연애 고백 확률의 stat 이므로 −5 는 연애 성공 확률에 **간접 영향**이 있다(부모 별세 −4 와 같은 성격).
- 루카 결정 카드(2026-12-09) **"전역 인연 유지, 설계서 고침"** 선택 → 코드 그대로, 설계서 D-B2_FAMILY_r1 DB-4 줄에 정정 문구를 덧붙임(원문 보존). 측정값 영향 없음.

### 9.4 요청 4 — 가족 분기 시험 tests/b2f_qa1_test.js(35)
- Q4-1 관문 단독 효과(같은 장면): 가계만 = 지출 분담만 · 유산만 = 빌리기 사건 + 유산 보류만 · 고아만 = 보호자만 · 3개 = 셋 다 · 형편 문구는 가계일 때만.
- Q4-2 중첩: 넉넉 5,000 · 빚 1,000 → 받는 돈 4,000 · 빚 0(같은 해 상환 단계 추가 차감 없음) / 빚 4,500 · 발리스 9,000 → 유산 1,500 상계 후 남은 3,000 상환(합 4,500) / 같은 해 부모 2명 별세 / 같은 해 빌림 + 별세 / 18세 전 보류 1회 지급 / 발리스 0 미만 없음.
- Q4-3 보호 경계: 11세 진입 · 12세 없음 · 출생 때 부모 0명 → 바로 보호 · 보호자 고정 · 17세 유지 · 18세 해제 안내 1회 · 19세 반복 없음.
- Q4-4 던전: b2_borrow = surface · 던전/팔나 조건 없음 · ×1.5 대상 입단 사건 중 던전 0 · 신이 거둔 아이도 던전 사건 가중치 1 · 가족 묶음에 던전 코드 없음. 실제 생애: CI 48k 4변형 gateViol 0(test_runner eventGateViolations 는 사건 노출마다 'dungeon-without-falna-or-job' 을 검사, test_runner.js 734행).
- Q3 S.bond: −5 때 바뀐 S 필드 = bond · household · logHistory 뿐, 관계 목록 · partnerId 그대로, 가족 묶음이 쓰는 S 필드는 household · valis · bond · flags(b2_ 표지만).
- **시험 중 찾은 결함 1건 → 최소 수정**: 유산이 빚을 다 갚을 때 debtSince 만 지우고 debtPenalized 를 안 지워서, 그 뒤 새로 빌린 빚은 5년 미상환이어도 −5 가 걸리지 않았다(상환 경로는 둘 다 지움). 수정 39b8171, script.js 같은 줄 1곳(`if (!H.debt) { H.debtSince = null; H.debtPenalized = false; }`, diff logs/v178_b2/family_meas/qa1/script_js_fix.diff). inheritance 관문 안쪽이라 디스크(꺼짐) 결과 불변. 변이 확인: 수정을 되돌린 사본에서 Q4-2i · Q4-2j 실패(33/35, exit 1, mutation_revert_fix.log).
- **참고(설계 순서 그대로, 바꾸지 않음)**: 넉넉한 집 아이가 12세 전 부모를 모두 잃고 친척 · 시설 보호가 되면 같은 해 형편이 '어려움'(OR-5)으로 먼저 바뀌어 유산이 0 이 된다(Q4-2h2 로 현행 동작 고정). 신이 거두면 형편이 그대로라 유산을 받는다. 바꾸려면 설계 결정이 필요하다. → 루카 질문(2026-12-09, '아이가 가진 재산도 0 이 되는가'): 아니다 — 0 이 되는 것은 유산뿐이고 S.valis 는 그대로(켠 사본 합성 확인: 10세 · 300발리스 → 300). 루카 결정 카드(2026-12-09) **"지금처럼 유지"** → 코드 · 측정 변경 없음.

### 9.6 CI 결과(작업 로그 원문 logs/v178_b2/family_meas/qa1/ci_*/)
| run | head | 작업 | 결과 |
|---|---|---|---|
| 48217503867 | 4304176(43041762270104634cf8b74b40f26555e5ca0ed9) | 전체 run | **completed · success** |
| 〃 | 〃 | run48k 148009013253 | success, "48k: 기준선 f02ca56 와 32/32 같음" |
| 〃 | 〃 | p1verify 148009013851(03:00:23Z~05:20:36Z) | 명령 자체는 역사적 비교 24건으로 exit 1(`p1_verify exit=1`, `FAILED_STEPS: 24 (등록 항목 142 개, 기록 실패 0 건)`), 실패 목록 기준선(logs/baseline_main_f02ca56/verify_after_creation/failed_steps.txt)과 동일 · 신규 실패 0, 후처리 비교 통과(`판정: 기준선 실패 목록과 같음(역사적 비교만 실패)`)로 CI p1verify 작업 성공. 현 기준선 판정 단계 05i_b2_byte_compare · 06i_digest10_strict_b2 는 실패 목록에 없음 = 통과 |
| 48227155486 | 39b8171(QA1 수정) | run48k 148041613327 | success, "48k: 기준선 f02ca56 와 32/32 같음" |
| 〃 | 〃 | measure b2s · b2fh · b2fi · b2fo · b2a | 모두 success. 수정 전(4304176)과 비교: 집계 지표(종료 사유 · ev 생애수 · 직업 · 불변식 · 팔나/소속) **전부 동일**, lifeDigest 다른 구성 b2s 7/16 · b2fi 11/16 · b2fh 0/16 · b2fo 0/16(fix_digest_diff.txt) → 수정은 inheritance 관문이 켜진 변형에서만, 드문 생애의 인연 값에만 영향 |
| 〃 | 〃 | p1verify 148041612972 | §9.7 |

### 9.7 CI run 48227155486(39b8171) p1verify
- 작업 148041612972(04:16:01Z~05:52:48Z) success. 명령 자체는 역사적 비교 24건으로 exit 1(`p1_verify exit=1`, `FAILED_STEPS: 24 (등록 항목 142 개, 기록 실패 0 건)`), 실패 목록 기준선 f02ca56 과 동일 · 신규 실패 0, 후처리 비교 통과(`판정: 기준선 실패 목록과 같음(역사적 비교만 실패)`)로 CI p1verify 작업 성공. 05i/06i 는 실패 목록에 없음 = 통과. 원문 qa1/ci_48227155486/p1verify.log.

## 10. 루카 추가 요청(2026-12-09) — 유산 위탁 · 숨겨진 유산 발견
상태: B2F 3개 디스크 OFF 그대로 · 기준선 f02ca56 · 병합 없음. 전체 diff(측정판 4304176 → 79544fe, script.js): qa1/script_js_4304176_to_79544fe.diff.

### 10.1 결정 경과
- 루카 질문 "아이가 가진 재산도 0 이 되는가" → 아니다(유산만 0, S.valis 그대로). 카드 "지금처럼 유지"(고아 → 형편 어려움 → 유산 0 이 기본).
- 루카 요청: 부모가 죽기 전 아이를 맡긴 사람(친척 등)이 유산을 맡아 두었다가 물려주는 경우 구현 → 카드 빈도 **"드물게(25%)"**.
- 루카 질문 "75% 아이들에게 숨겨진 유산 발견 같은 사건은?" → 없음 확인, 추가안 제시 → 카드 **"유산 구현 + 재능·혈통 설계서"**.

### 10.2 유산 위탁(4e73306, 게임 고유)
- 12세 전 부모를 모두 잃고 친척 · 보호 시설 보호가 된 아이(형편이 '어려움'으로 바뀌는 경우)에서, 유산 관문이 켜져 있고 원래 형편이 넉넉 · 보통이면 시드 해시 25%(entrustPct, 난수 0)로 H.entrustTier = 원래 형편, H.entrustBy = 보호자(친척 · 보호 시설 · 오라리오는 다이달로스 거리의 고아원).
- 유산은 entrustTier 기준(넉넉 5,000 · 보통 1,500)으로 보류되었다가 18세에 "○○이(가) 부모의 부탁으로 맡아 두었던 유산 N발리스를 어른이 된 당신에게 물려주었다" 로 지급. 나머지 75% 는 기존대로 0. 신이 거둔 아이는 형편이 그대로라 원래대로 유산을 받음(해당 없음).
### 10.3 숨겨진 유산 발견(79544fe, 게임 고유)
- 대상: 위 75%(위탁 없이 형편을 잃은 아이, H.lostTier = 원래 형편). 18~30세 사이 사건 b2_hidden_legacy(w 40, once, surface) 1회: "부모가 남긴 낡은 상자" — 팔기(넉넉 1,000 · 보통 500발리스) / 간직(인연 +2).
- 유산 · 고아 관문이 **둘 다** 켜질 때만 사건 등록(applyB2FLegacy, 적재 시 1회 가드). 금액 처리는 b2fLegacyYearly(난수 0, b2_legacy_* 표지만).
- 의도적 시험 변경 2건: eventcond LK-S8a 에 applyB2FLegacy 본문 제외 + LK-S8a5 가드 검사 추가 / b2_family_mutation BFM11 치환 대상을 say 문구 쪽으로 좁힘(위탁 보호자 이름이 같은 식을 써서 2회 일치).
### 10.4 시험
- tests/b2f_qa1_test.js 55/55: Q5(위탁 9) · Q6(숨겨진 유산 12) 추가 — 비율 25% ±8%p(400 시드), 같은 시드 같은 결과 · 난수 0, 소지금 불변, 원래 어려움 · 신이 거둠 제외, 위탁과 숨겨진 유산 대상 배타, 17/18/30/31세 경계, 1회만, 관문 조합별 사건 등록.
- 깨끗한 worktree 79544fe 전체 87/87(Chromium file:// · inline 포함, qa1/units_79544fe/SUMMARY.txt).
### 10.5 로컬 측정(2시드 × 3,000, 켠 사본, qa1 도구 = family_meas/fam_stats.sh · fam_agg.js)
| 항목 | 4304176(이전) | 79544fe |
|---|---|---|
| 꺼진 사본 tr | 기준선 f02ca56 과 바이트 동일 | 동일(4e73306 · 79544fe 모두) |
| 고아만 · 가계만 · 유산만 변형 tr | — | 4e73306 과 바이트 동일(새 분기는 유산+고아 둘 다 켤 때만) |
| 3개 모두: 고아 | 100 | 101(친척 55 · 시설 28 · 신 18) |
| 유산 위탁 생애 | — | 16(친척 9 · 보호 시설 4 · 다이달로스 거리의 고아원 3), 모두 지급 끝남 |
| 숨겨진 유산 대상 · 사건 | — | 45 · 42(판매 23 · 간직 19) |
| lifeDigest(20261104 / 777) | 2971624527 / 179726742 | 1665647466 / 3635689368 |
- CI 48k 재측정(run 48243266398, 79544fe): §10.6.
### 10.6 CI run 48243266398(79544fe, 79544fe 전체 SHA 는 작업 로그 checkout 줄)
- run48k 148095337427 success: "48k: 기준선 f02ca56 와 32/32 같음"(디스크 꺼짐 결과 불변).
- measure 5개 모두 success. 단일 관문 변형 b2fh · b2fi · b2fo 는 39b8171 과 집계 · lifeDigest **전부 동일**(위탁 · 숨겨진 유산은 유산 + 고아 둘 다 켤 때만 작동). b2a = 깨끗(0/16).

| 지표(기준 A = f02ca56) | b2s 4304176 | b2s 79544fe |
|---|---|---|
| 예외 · 불변식 · gateViol | 0 · 16/16 · 0 | 0 · 16/16 · 0 |
| 종료 event / hp / natural | +34 / +1 / −35 | +36 / −9 / −27 |
| ev 생애수 b2_borrow | 6,228 | 6,296 |
| ev 생애수 b2_market / school / treatment | +299 / −36 / +349 | +330 / −15 / +321 |
| 최종 직업 adventurer / retired | +85 / −70 | +111 / −96 |
| lifeDigest 다른 구성 | 16/16 | 16/16 |
- b2_hidden_legacy 는 CI 통계 도구의 사건 목록(p3n1_stats EVS)에 없어 로컬 계수(§10.5: 6,000생애 42건)로 본다. 48k 에서도 고아 대상이 드물어(6,000생애 중 45) 종료 사유 변화는 난수열 갈라짐 수준(±10)으로 해석(추론).
- p1verify 148095337956(06:22:47Z~08:03:48Z) success: 명령 자체는 역사적 비교 24건으로 exit 1(`FAILED_STEPS: 24 (등록 항목 142 개, 기록 실패 0 건)`), 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과(`판정: 기준선 실패 목록과 같음(역사적 비교만 실패)`)로 CI p1verify 작업 성공. 원문 qa1/ci_48243266398/p1verify.log.

## 11. ChatGPT QA1 재검수(2026-12-09, 1차 보류 유지) 보완 — 숨겨진 유산 실제 엔진 경로
상태 유지: B2F 3개 OFF · B2 4개 ON(치료 +15, 초점 자동 가중치 없음) · 기준선 f02ca56 · 활성화 · 기준선 갱신 · 병합 없음. **게임 코드 변경 0**(git diff 79544fe..03b33f0 -- script.js data.js events.js core index.html 빈 결과). 시험만 추가.

### 11.1 통합 시험 tests/b2f_legacy_flow_test.js(20) — 실제 경로
nextYear()(나이 진행 → b2fYearly → 추첨 pool → getRandomItemByWeight → showEvent) → 실제 버튼 click(clickEventChoice → choose → chooseBody → '다음 해로' 버튼) → 다음 nextYear() 의 b2fLegacyYearly. 관문은 격리 사본 패치로만 켬. 추첨은 원래 함수를 그대로 불러(난수 소비 동일) pool 을 기록하고, 강제 선택이 필요한 사례만 엔진이 만든 pool 의 그 후보 레코드를 돌려준다.
| 요청 | 시험 |
|---|---|
| 18~30세 대상자에게 후보로 넣고 추첨 가능 | LF-1a 표지 · LF-1b 18세 pool 포함 · 가중치 > 0 · LF-1c 선택되면 showEvent 표시(버튼 2개 · once 기록) |
| 판매 → 다음 해 원래 형편 발리스 1회 | LF-2a 클릭 직후 임시 표지만 · LF-2b 19세 처리에서 정확히 +1,000 · 1회(b2fLegacyYearly 감싸 발리스 변화 기록) · LF-2d 30세까지 지급 1회 |
| 간직 → 인연 정확히 +2 | LF-3a 클릭 직후 bond +2 · 발리스 그대로 · LF-3b 지급 없음 |
| 처리 뒤 표지 정리 | LF-2c · LF-3b(b2_legacy_ready · sell · keep 모두 없음) |
| 처리된 H.legacy 는 다시 안 열림 | LF-2d · LF-3c(이후 pool 에 없음) · LF-4d(legacy = sold 상태로 시작 → 18~30세 pool · 표지 없음) |
| 비대상: 위탁 · 원래 어려움 · 신이 거둠 · 30세 초과 | LF-4a · 4b · 4c · 4e(31~34세 pool · 표지 없음) |
| 관문 하나라도 꺼지면 등록 · 상태 · 난수 · 결과 불변 | LF-5 유산만 · 고아만 · 가계+고아 · 모두 꺼짐: 8세 고아 → 35세 실제 진행(추첨 10회 이상), 실제 코드 vs 숨겨진 유산 3곳 무력화 사본의 S · 연표 · 난수 호출 수 동일, 사건 미등록. LF-5e 대조: 세 관문 모두 켜면 등록됨(시험 민감도) |

### 11.2 변이(b2_family_mutation, 기존 11 + 신규 7 = 18/18 잡힘 · 오류 0 · 판정기 대조 통과)
BFM12 판매 금액을 바뀐 형편으로(LF-2b) · BFM13 표지 정리 안 함(LF-2c · LF-3b) · BFM14 간직 인연 +3(LF-3a) · BFM15 처리 뒤 다시 열림(LF-4d) · BFM16 관문 하나만 켜도 등록(LF-5) · BFM17 30세 넘어도 표지(LF-4e) · BFM18 위탁받은 아이도 대상(b2f_qa1 Q6c). 원문 qa2/b2_family_mutation.log.
- 작성 중 고친 것(시험 쪽): LF-5 무력화 사본이 관문 조건 식 문자열을 치환하던 방식은 BFM16 사본에서 치환 대상이 사라져 예외('오류')가 났다 → b2fLegacyApplied 초기값을 true 로 바꾸는 방식으로 바꿈(조건 식과 무관). LF-4e 에 표지 검사 추가(사건 cond 의 cage 가 pool 을 먼저 막아 BFM17 을 놓칠 수 있어서).

### 11.3 시험 수 전후 · 삭제(qa2/test_count.txt)
| 시험 | ChatGPT 재검수판 ab6f369 | 03b33f0 | 사라진 항목 |
|---|---|---|---|
| eventcond_test | 61 통과(항목 id 40) | 같음 | 0 |
| b2_family_test | 34 | 34 | 0 |
| b2_family_mutation | 11 | 18 | 0 |
| b2f_qa1_test | 55 | 55 | 0 |
| b2f_legacy_flow_test | — | 20 | — |
- git diff --stat ab6f369..03b33f0 -- tests: 2 files changed, 109 insertions(+), 삭제 줄 0.
- 의도적 시험 변경 2건(eventcond LK-S8a/LK-S8a5 · BFM11 대상 좁힘)은 그대로이며, 새 통합 시험 추가 뒤에도 eventcond 61/61 · 변이 18/18.
- 참고: 39b8171 의 Q4-2h2(고아 → 유산 0 현행 고정)는 4e73306 에서 루카 결정(유산 위탁 25%)으로 동작이 바뀌어 Q5 로 대체(ab6f369 판에는 이미 반영).

### 11.4 실행
- 깨끗한 worktree 03b33f0 전체 88/88(Linux 6.18.44, Node v22.23.5, b2 Chromium file:// · inline 포함) — qa2/units_03b33f0/SUMMARY.txt.
- CI: 게임 코드 변경이 없어 새 CI 실행 없음. 79544fe CI(run 48243266398) run48k 32/32 · p1verify 성공(§10.6)이 그대로 유효.

## 12. B2F 가족 3개 활성화 · 새 기준선(2026-12-09, 루카 사전 승인 · ChatGPT B2F QA2 1차 통과)

### 12.1 범위(QA2 검수문 그대로)
- B2F household · inheritance · orphan 켬 / 끈 사본 tests/lib_b2f_gates.js B2F_OFF / 끈 전제 시험은 끈 사본으로 / 새 기준선 / p1_verify 05j·06j 추가, 05i·06i 역사적 / 로컬 전체 시험 · 미등록 시험 검색 / Chromium file:// · inline / Linux · Windows CI / engine_p2 · eventcond · n2_rollback · region_p3 p1_verify 등록 / N2 Chromium 2개 실행 기록.
- 유지: B2 4개 켬 · 치료 +15 · 자동 초점 = 가중치 없음. 하지 않은 것: main 병합(사용자 별도 확인 전), 재능 · 혈통 설계안 구현.

### 12.2 커밋
| 커밋 | 내용 |
|---|---|
| fc5ae5c | script.js B2F_GATES 한 줄(false×3 → true×3). 다른 게임 코드 불변(마지막 게임 코드 변경 79544fe). 시험 의도적 변경 · lib_b2f_gates · b2f_act_browser_test · long-run-extra.sh · 로컬 로그 |
| f3b8290 | 기준선 logs/baseline_main_fc5ae5c · p1_verify 05j/06j · 등록 · CI 기준선 경로 · Windows 시험 목록 |
실제 diff: logs/v178_b2/family_act/script_js_activation.diff(13줄) · tests_ci_activation.diff(463줄, 95391d9..f3b8290 의 tests/ · .github/).

### 12.3 시험 의도적 변경(모두 기대값 교체, check 삭제 0 · 시험 수 전후 동일 — 03b33f0 실행과 RESULT 줄 비교)
| 시험 | 이전 | 이후 |
|---|---|---|
| eventcond LK-11a · LK-11c / engine_p2 E2-3 · PF-14a / sync_2i §8 / b2_act_browser B2A-0 | 사건 89 | 91(b2_borrow · b2_hidden_legacy) |
| a34_text · n3a · n3b(활성화 전 기준과 바이트 대조) | P3N1_OFF + B2_OFF | + B2F_OFF(끈 사본) |
| b2_gates_test gate() · B2G-1d1 · B2G-1d3 | 가족 꺼짐 전제 | 끈 사본 B2F_OFF 를 붙임 · 가족 사건 2개 각 1회 · B2F 3개 켬 |
| b2_family_test B2F-1a · B2F-2 · B2F-3b | LINE === OFF | LINE === ACT, 꺼짐 비교는 gate({}) |
| 변이 BGM20 · BFM1 | 꺼짐→켬 변이 | 켬→끔 변이(같은 시험이 잡음) |
| long-run-extra.sh | B2F 는 변수 있을 때만 | 변수 없으면 3개 끔(가족 외 변형은 활성화 전 구성 유지) |

### 12.4 로컬 실행(작성자, Linux 6.18.44 · node v22.23.5 · Chromium 158.0.8127.88, 작업 트리 = fc5ae5c 내용)
- tests/*_test.js + *_mutation.js(브라우저 제외) 83개: 82 통과. n2_link_test 65/67 = 기준 사본 인자 없음 '미실행' 2건(통과로 세지 않음). 기준 사본 406a03b 를 주면 72/76 이고 활성화 전 95391d9 사본도 같은 4건(CV-7 · S1×3, 옛 406a03b 소스와 비교하는 역사적 시험) → 활성화와 무관, p1_verify 미등록 유지(사유 주석). 원문 logs/v178_b2/family_act/units/.
- 변이: b2_family 18/18 · b2_gates 20/20 · b2_focus_draw 6/6 · b2_reflect 8/8(오류 0 · 판정기 대조 통과).
- 새로 등록한 시험: engine_p2 639/639 · eventcond 61/61 · n2_rollback 191/191 · region_p3 167/167 · b2f_qa1 55/55 · b2f_legacy_flow 20/20.
- 실제 Chromium(file:// / inline 따로): n2_array_realm 12/12 · 12/12 · n2_browser_rollback 23/23 · 23/23 · b2_act 6/6 · 6/6 · b2f_act(신규, 사본 패치 없이 디스크 그대로, 시드 4 · 11 · 27 · 58 실제 화면 조작) 10/10 · 10/10 · b2_focus 21/21 · 21/21 · b2_reflect 4/4 · 4/4. 원문 logs/v178_b2/family_act/browser/.
  - b2f_act INFO: 형편 어려움 2 · 보통 2, b2_borrow 표시 3회(27@22 · 27@44 · 58@18), 보호자 경로 0(4생애 표본, 고아 경로는 단위 · 통합 시험이 담당).

### 12.5 새 기준선 logs/baseline_main_fc5ae5c(로컬 생성, PROVENANCE.txt)
- tr_20261104 · tr_777: f02ca56 와 다름(의도적), exit=0 · allInvariantsPassed true.
- digest10: f02ca56 와 0/10(10구성 exit=0 · completed 3000 · inv=true · exc=0).
- 48k: 16구성 모두 exit=0, lifeDigest 가 CI 48243266398(79544fe) measure b2s B 열 16/16 과 같음 → 활성화 사본 = 켠 사본 측정 구성.
- 끈 사본(B2F 3개 false) tr 2개 = f02ca56 기준선 바이트 동일(off_cmp.txt).
- 예상 실패 26 = 이전 24 + 05i_b2 · 06i_b2.

### 12.6 CI(작업 브랜치, checkout f3b8290547f14ae98fe77c0a431c4af4bbeed85e — 작업 로그 checkout 줄)
- Linux run 48277976316(ubuntu-24.04): run48k 작업 148212643842 성공 — "48k: 기준선 fc5ae5c 와 32/32 같음"(CI 재생성 = 로컬 기준선). measure 12변형 모두 성공: b2s(가족 켬 = 디스크) A=B 16/16, b2a · off · c8 등 가족 외 변형은 가족 끔 구성으로 정상 종료. 원문 logs/v178_b2/family_act/ci_48277976316/.
- Windows run 48278037165(windows-2025 · MINGW64 · node v22.23.4): verify(crlf=false) · verify(crlf=true) 둘 다 성공, 각 62단계 exit=0 · tr 2개 기준선 fc5ae5c 와 바이트 동일 · 새 단계 C_b2f_act · C_n2_array_realm · C_n2_browser_rollback file/inline 모두 exit=0. 원문 logs/v178_b2/family_act/ci_win_48278037165/.
- p1verify 작업 148212644292: 12.7 에 적는다.

### 12.7 CI p1verify(작업 148212644292, checkout f3b8290547f14ae98fe77c0a431c4af4bbeed85e, ubuntu-24.04 · node v22.23.4)
- 명령 자체는 역사적 비교 26건으로 exit 1, 실패 목록 기준선(logs/baseline_main_fc5ae5c/verify_after_creation/failed_steps.txt 26개)과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공. 등록 항목 156개(이전 142 + 05j · 06j · 단위 6 · Chromium 6), 기록 실패 0건.
- 새 필수 비교 05j_b2f_byte_compare · 06j_digest10_strict_b2f 통과, 05i · 06i 는 예상대로 역사적 실패. 원문 logs/v178_b2/family_act/ci_48277976316/p1verify.log.

### 12.8 10항목 자기 검토
1 범위: QA2 검수문 범위만(관문 줄 · 끈 사본 · 기준선 · p1_verify · CI). 재능 · 혈통 미구현. 2 게임 코드: script.js 한 줄. 3 불변식: tr · digest10 · 48k 모두 inv=true · 예외 0. 4 결과 변경: 의도적(가족 3개), 켠 사본 측정(b2s)과 16/16 같음. 5 끈 사본: f02ca56 바이트 동일. 6 시험 삭제 0 · 수 전후 같음. 7 file:// · inline 따로 기록. 8 합성/실제: b2f_act 는 실제 화면 조작, 단위 · 통합 시험은 합성 주입 포함(각 시험 머리줄 표기). 9 로컬/CI 구분: 12.4 · 12.5 로컬, 12.6 · 12.7 CI. 10 남은 일: main 병합은 사용자 별도 확인 전 하지 않음. Codex 미요청.
