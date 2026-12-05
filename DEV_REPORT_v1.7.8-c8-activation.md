# 개발 보고서 v1.7.8-c8-activation — C8 2단계 활성화 · G-04 문구 · 새 기준선 3a502b8

- 작성: Claude(주 개발자) · 2026-12-05 · 작업 브랜치 `claude/project-thread-e8c4ey`
- 승인: 루카 결정 카드 2026-12-05 "ChatGPT 통과 뒤 켜기(G-04 함께)". ChatGPT 1차(C8 2단계) 2026-12-05 통과 · 차단 0.
- 성격: **의도적 결과 변경 + 기준선 갱신.** main 병합은 별도 승인.

## 1. 바꾼 것(게임 파일, 3a502b8)

| 파일 | 변경 |
|---|---|
| script.js | `C8_GATES = { familiaSites: true }` (같은 줄 주석에 승인 기록) |
| events.js | `buy_elemental_cloth` [2] 실패 문구: '화염과 극도의 추위에 …' → '화염과 거센 물살에 노출되어 심각한 피해를 입었다.' (CANON r8 §11.7 G-04, 운디네 클로스 = 물 저항 · 수압 경감과 정합) |

## 2. 의도적 시험 변경(3a502b8)

| 파일 | 내용 |
|---|---|
| tests/lib_c8_approved.js(새 파일) | `C8_OFF`: 활성화 전 기준과 비교할 때 C8 관문을 끈 격리 사본 패치 |
| tests/a34_text_test.js · n3a_test.js · n3b_test.js | 활성화 전 비교 사본 = `P3N1_OFF` + `C8_OFF` |
| tests/lib_canon_r8_text_approved.js | `R8_EV` 에 G-04 행을 넣음(보류 목록 이름은 기록으로 남김) |
| tests/canon_r8_text_test.js | R8-1a · 1b2 · 2a · 2d · 2f: G-04 적용 상태 기준으로 |
| tests/c8_step2_test.js · c8_step2_mutation.js | 기본값 켬(C8T-1), 변이 M1 반대 방향 |
| tests/c8_sites_test.js | C8S-3: 끈 사본은 키 없음 · 디스크는 대상 3사건에만 키 |
| tests/c8_text_test.js | C8T-2b: 깡총이 조건에 시설 조건 추가 |
| .github/long-run-extra.sh · linux-verify.yml | c8 변형 = 모두 켬(깨끗한 사본 대조), all = C8 끔, off = 모두 끔 |

## 3. 새 기준선 `logs/baseline_main_3a502b8`(395d02b)

- tr 2시드 · digest10(10구성 모두 exit 0 · 불변식 · 예외 0) · 48k(16구성 모두 exit 0 · 불변식 16/16 · 예외 0) 32 해시 + 16 lifeDigest. 생성 방법 · 시각 · 환경은 PROVENANCE.txt.
- p1_verify: 05e_c8_byte_compare · 06e_digest10_strict_c8 추가(현재 판정). 05d · 06d 는 역사적 비교(실패 예상 목록 18개).
- 교차 확인: 16구성 중 12구성이 CI measure(c8)(run 47477282623, C8 만 켬 · G-04 이전) 값과 같다. 나머지 4구성은 G-04 문구만 되돌린 사본에서 CI 값이 그대로 재현되고, 새 기준선과 다른 생애는 구성마다 1개 · 모두 마지막 사건이 방호포 미구매 실패 사망 · 사건 목록 동일(사망 사유 문구만 다름).

## 4. 결과 변화(48k, 활성화 전 36813b5 → 3a502b8)

- C8 부분: C8 2단계 보고서 §2.2 와 같음(듀얼 포션 발생 생애 3,690 → 3,003, 종료 사유 hp +96 · natural −105 · event +9, 생애 말 모험자 +115 등). hp +96 의 원인은 생애별 추적 전이라 추론으로 둔다(ChatGPT 1차 참고).
- G-04 부분: 48,000생애 중 4생애의 사망 사유 문구만 바뀜(사건 · 수치 · 종료 사유 분류 불변).
- 불변식 16/16 · 예외 0 유지.

## 5. 시험(작성자 실행, 로컬 Linux 6.18 · Node v22.23.5)

- 단위 · 비교 시험 묶음(regress9 전체 + engine_p2 · region_p3 · eventcond): 활성화 직후 4개 실패(a34 · n3a · n3b · c8_text, 모두 활성화 전 비교) → §2 의도적 시험 변경 뒤 모두 통과. c8_sites_mutation 6/6 · c8_step2_mutation 7/7 · canon_r8_text 16/16.
- tr 777 을 저장소에서 다시 돌려 기준선 파일과 바이트 같음.
- p1_verify 전체 · Chromium(file:// · inline): CI(8419212)에서 실행 중 → 결과는 아래 §6.

## 6. CI

- run 47499503104 @ 8419212(ubuntu-24.04 · Node v22.23.4):
  - p1verify: 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록이 새 기준선 예상 목록(18개)과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공. 05e_c8_byte_compare · 06e_digest10_strict_c8 은 실패 목록에 없음(통과). p1_verify 안 Chromium(file:// · inline 쌍, B1a 감사 시험 포함)도 실패 목록에 없음.
  - run48k: 기준선 3a502b8 와 32/32 같음(CI 재현).
  - measure c8(모두 켬) = 깨끗한 사본과 16/16 같음(대조). measure all(C8 끔) = 활성화 전 방향 차이(듀얼 포션 생애 +687, hp −96). measure off(모두 끔) 성공.
- 원 로그: `logs/v178_c8/activation_ci/`.

## 7. 10항목 자기 검토

1. 승인 범위: 카드 선택 그대로(C8 켬 + G-04). main 병합 미포함.
2. 불변식 · 상태 모델 · 공식 변경 없음.
3. 비모험자 던전 노출: 대상 사건은 지상 · 모험자 조건 그대로.
4. 원작 표기: 시설 등급은 원작 장면, 연결 규칙은 게임 고유, G-04 문구는 게임 문구(원작 문장 인용 아님).
5. 기준선은 새 폴더로 만들고 이전 폴더를 덮어쓰지 않았다.
6. 활성화 전 비교 시험은 끈 사본 패치로 유지(시험을 지우지 않음).
7. 교차 확인으로 기준선 차이를 C8 · G-04 두 원인으로 모두 설명했다.
8. 측정 변형 의미를 바꿨다(c8 = 대조). CI 판정 스크립트의 실패 조건은 그대로.
9. 기존 파일 삭제 · 축약 없음.
10. 남은 것: main 병합 승인, Codex 미요청(90% 기준).

## 8. 검수 상태

- ChatGPT 1차: 활성화 커밋은 미요청(이 보고서로 요청) · Codex: 미요청(전체 구현률 90% 때)

## 보강(ChatGPT 1차 2026-12-05 요청): G-04 되돌림 격리 사본 실행 원본

- 폴더 `logs/v178_c8/g04_revert/`: 실행 스크립트 `run_g04_revert.sh` · 정확한 패치 `g04_revert.patch` · 환경과 종료 코드 `env.txt` · 비교 도구 `compare_g04.js` · 비교 결과 `compare_g04.txt` · tr 원 로그 12개(A_default · A_extra · B_extra × 4구성) · 생애별 기록 해시 `SHA256SUMS_run.txt`(life JSON 원본은 크기 때문에 저장소 밖, 프로젝트 파일 zip 에 포함).
- 사본 생성: A = `git archive 3a502b8`(새 기준선 코드 그대로). B = A 의 events.js `buy_elemental_cloth` [2] 실패 문구 한 줄만 '화염과 거센 물살에 …' → '화염과 극도의 추위에 노출되어 심각한 피해를 입었다.'(정확히 1회 일치 검사 후 치환). 다른 파일 차이 없음.
- 명령: `SIM_RUNS=3000 SIM_SEED=<seed> SIM_HP_REGEN_MODE=<mode> SIM_LIFE_DUMP=<file> [SIM_LIFE_DUMP_EXTRA=1] node <사본>/test_runner.js`. A_default 는 기준선과 같은 기본 기록(해시 대조용), A_extra · B_extra 는 생애별 사망 사유를 덧붙인 기록(기본 출력 · lifeDigest 불변, 생애 대조용).
- 환경: 로컬 Linux 6.18.44 x86_64 · Node v22.23.5 · nproc 4 · 2026-12-05T10:52:56Z ~ 10:57:39Z. 12실행 모두 exit 0.

| 구성 | A(3a502b8) lifeDigest | 기준선 3a502b8 | B(G-04 되돌림) | CI measure c8(run 47477282623 @ 7a40093, G-04 이전) | 다른 생애 i | 마지막 사건 | 나이 · 직업 |
|---|---|---|---|---|---|---|---|
| calendar/314159 | 1198908727 | 1198908727 | 2734714056 | 2734714056 | 340 | buy_elemental_cloth | 54 · adventurer |
| off/314159 | 1590050044 | 1590050044 | 1631849739 | 1631849739 | 2093 | buy_elemental_cloth | 48 · adventurer |
| off/777 | 2728908258 | 2728908258 | 584074385 | 584074385 | 503 | buy_elemental_cloth | 42 · adventurer |
| off/8675309 | 2631868303 | 2631868303 | 822886388 | 822886388 | 2707 | buy_elemental_cloth | 61 · adventurer |

- 사망 사유(네 생애 모두 같은 꼴): A "화염과 거센 물살에 노출되어 심각한 피해를 입었다. 끝내 상처를 이겨 내지 못했다." / B "화염과 극도의 추위에 노출되어 심각한 피해를 입었다. 끝내 상처를 이겨 내지 못했다."
- 다른 생애의 사건 목록은 A · B 같음, 생애별 기록에서 d(생애 해시) · cause 말고 다른 항목 차이 없음. 구성마다 다른 생애 1개(0부터 센 번호).
- A_default 의 tr · life 해시 = 기준선 `48k_SHA256SUMS.txt` 4/4 · 4/4. A_extra 생애별 d = A_default 3000/3000(덧붙인 기록이 결과를 바꾸지 않음).
- 비교 판정 `compare_g04.js` RESULT PASS(4/4). 첫 비교에서는 tr 해시 4건이 false 였고 원인은 끝 줄 형식뿐이었다(run48k.js `"\nexit=0\n"` / 이 스크립트 `"exit=0\n"`). 비교 도구에서 run48k 형식에 맞춰 다시 계산했다(`NOTE_first_compare.txt`). 본문 · life JSON 해시는 처음부터 일치.
- 결론: 기준선 3a502b8 과 CI measure(c8) 의 4구성 차이는 G-04 문구가 사망 사유에 들어간 4생애뿐이다(실행 확인).

### G-04 증거 인덱스(ChatGPT 1차 재검수 2026-12-05 수정 1)

모든 경로는 저장소 `logs/v178_c8/g04_revert/` 기준. 생애별 JSON 원본 12개는 크기 때문에 저장소 밖(프로젝트 파일 `g04_revert_raw_with_life_json.zip` 의 `out/`), 해시는 저장소에 있다.

| # | 요청 항목 | 원시 파일 | 내용 |
|---|---|---|---|
| 1 | 되돌린 패치 · 대상 파일 | `g04_revert.patch` · 생성 절차 `run_g04_revert.sh` 8~11행 | 대상은 사본 B 의 `events.js` 한 파일, `buy_elemental_cloth` [2] `chance.fail.text` 한 줄(정확히 1회 일치 검사 뒤 치환). 사본 A · B 모두 `git archive 3a502b8`. events.js sha256 A `edcf793b…` / B `d99772ad…`(`env.txt`) |
| 2 | 명령 · 환경 · 종료 코드 | `run_g04_revert.sh`(run 함수) · `env.txt` · 각 tr 로그 끝 `exit=` 줄 | `SIM_RUNS=3000 SIM_SEED=<seed> SIM_HP_REGEN_MODE=<mode> SIM_LIFE_DUMP=<file> SIM_LIFE_DUMP_EXTRA=<0/1> node <사본>/test_runner.js`. Linux 6.18.44 x86_64 · Node v22.23.5 · nproc 4 · 10:52:56Z ~ 10:57:39Z. 12실행 모두 exit=0 |
| 3 | lifeDigest · 생애별 JSON 해시 | tr 로그 `lifeDigest:` 줄(`A_default/` · `A_extra/` · `B_extra/`), `SHA256SUMS_run.txt`, 대조 `compare_g04.txt` | A_default life JSON 4개 해시 = 기준선 `logs/baseline_main_3a502b8/48k_SHA256SUMS.txt` 의 같은 이름 4개(예: life_off_777 `a3806435…`). A_extra · B_extra 는 사망 사유를 덧붙인 기록이라 해시가 다르다(비교 대상 아님) |
| 4 | 다른 생애 번호(0부터) | `compare_g04.txt` "다른 생애" 줄 | calendar/314159 i=340 · off/314159 i=2093 · off/777 i=503 · off/8675309 i=2707, 구성마다 1개 |
| 5 | 마지막 사건 · 사망 사유 · 다른 항목 | `compare_g04.txt` i= 줄 3개씩 | 네 생애 모두 마지막 사건 buy_elemental_cloth · 사건 목록 A = B · 사망 사유만 "거센 물살"(A) / "극도의 추위"(B) · d · cause 외 다른 항목 "없음"(덧붙인 기록의 employer · quitC6 · quitAll · falnaState · partner · familia · job · age · pf · sup · fam · falna · ev 모두 같음) |
| 6 | CI measure(c8) 값과 구성별 일치 | `compare_g04.txt` "B = CI measure: true" · CI 값 원본 `logs/v178_c8/ci_measure_c8_summary.txt`(run 47477282623 @ 7a40093 B 열) | B lifeDigest 2734714056 · 1631849739 · 584074385 · 822886388 = CI 4구성 값 4/4 |

**줄 끝 형식 정규화(최초 비교 실패 원인)**
- 대상: **tr 로그의 해시 계산 하나뿐**, 그것도 파일 맨 끝의 종료 코드 줄 한 곳. 이 스크립트는 출력 뒤에 `exit=N\n` 을 붙였고 기준선을 만든 run48k.js 는 `\nexit=N\n`(빈 줄 하나 더)을 붙인다. `compare_g04.js` 의 `shaTr` 는 파일 끝의 `exit=N\n` 을 `\nexit=N\n` 으로 바꾼 문자열의 해시를 계산한다(본문 바이트는 바꾸지 않음, 디스크 파일도 그대로). 그래서 `SHA256SUMS_run.txt` 의 tr 해시(원본 바이트)는 기준선 tr 해시와 다르고, `compare_g04.txt` 의 "tr 해시 = 기준선 true" 는 정규화 뒤 값이다.
- **lifeDigest 비교와 생애 JSON 비교에는 정규화를 쓰지 않는다**: lifeDigest 는 tr 본문 `lifeDigest:` 줄의 숫자를 그대로 읽고, life JSON 은 원본 바이트 해시(`sha`)와 JSON 파싱 값으로 비교한다. 최초 비교에서도 lifeDigest · life JSON 해시 · 생애 대조는 모두 일치했고, false 는 tr 해시 4건뿐이었다(`NOTE_first_compare.txt`).

**결론(G-04 문구 하나만 되돌린 비교로 한정)**: 3a502b8 사본에서 events.js 의 G-04 실패 문구 한 줄만 이전 문구로 되돌리면, 네 구성(calendar/314159 · off/314159 · off/777 · off/8675309)의 lifeDigest 가 CI measure(c8) 값과 같아지고, 되돌리지 않은 사본과 다른 생애는 구성마다 1개이며 그 차이는 사망 사유 문구뿐이다. 이 결론은 이 네 구성 · 이 한 줄 되돌림에만 해당한다.
