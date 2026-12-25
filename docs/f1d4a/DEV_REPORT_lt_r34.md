# 개발 보고서 — LT-R3 재연 검증 · LT-R4 집계 · 실제 플레이 생명표 열(관문 꺼짐)

- 작성: Claude · 2026-12-24 · 작업 브랜치 `claude/project-thread-h1ce2v`(main a0f892f 위) · 커밋 4dbf4ea
- 요청: 루카 2026-12-24 "지금 설계만 있고 구현 전인 것들 전부 구현해 주세요"(이 스레드 몫: 설계 r7 §5.3 · §5.4 · §8)
- 설계: `docs/f1d4a/D-LT_REAL_PLAY_LIFE_TABLE_r7.md` §14(이번에 추가)
- 상태: 관문 꺼짐(LT_REAL_GATES.show = false) · 스냅숏 워크플로 수동 · 비밀값 없음 → **바깥 변경 없음**. main 병합 · 표시 켜기 · 비밀값 · 예약 실행은 루카 승인 대기.
- 검수: ChatGPT 미요청 · Codex 미요청.

## 1. 무엇을 만들었나
| 부분 | 파일 | 요약 |
|---|---|---|
| 게임판 찾기 | lt_r3/build_map.js | 기록의 build(12자리) → git 첫 부모 줄 커밋 → 그 커밋의 게임 파일만 꺼냄 |
| 재연 검증 | lt_r3/verify.js | 재연 계약 v4 로 Chromium file:// 재연, 끝 지문 3개 + 사망 기록 칸 12개 대조 |
| 집계 | lt_r3/aggregate.js | ok 만 · 현재 규칙판 · 같은 시드 1건 · 무작위 시드 본표 · 몰린 날 보류 → 나이별 건수 |
| 표시 | script.js 끝 블록 | 관문 켜질 때만 모의 표 아래 '실제 플레이 생명표'(n ≥ 200 · lx ≥ 30 · Wilson 95%) |
| 실행 | .github/workflows/lt-snapshot.yml | 수동 · 비밀값 없으면 건너뜀 · 기본 dry_run · PR 은 한 줄만 |
| 공용 | tests/lib/lt_replay_lib.js | replay(…, { probe }) — 명예의 전당 스레드와 같이 씀 |

## 2. 찾은 결함과 수정(배포판에도 있음)
- 성찰 카드 '다음부터 띄우지 않기' → 성찰은 꺼지지만 시작 화면 확인란은 켜진 채. 기록기가 확인란 값을 적어 다음 생애 기록이 실제와 다름 → 재연 rng_gap.
- 확인 방법: 기록 페이지와 재연 페이지의 Math.random 호출 스택을 순서대로 대조 → 갈라진 곳에서 재연만 성찰 카드(r5)를 띄움 · 기록 페이지 reflectionOff() = true 확인.
- 수정: script.js 1999줄(같은 줄에 덧붙임, 표시 전용) · lt_collect.js settings 한 줄 · verify.js 'ok_reflect' 보정(지문 일치 때만).
- 시험 장치 쪽 발견: 시험이 자동 확인란을 change 없이 바꾸던 것은 실제 사용자 경로가 아니라 change 를 보내도록 고침(이번 결함의 원인은 아니었음 — 고친 뒤에도 재현되어 위 원인을 찾음).

## 3. 시험(작성자 실행 · Linux · Node v22.23.5 · Chromium 158.0.8127.88)
| 시험 | 결과 | 로그 |
|---|---|---|
| tests/lt_r34_browser_test.js(실제 생애 6개) ×2 | 25/25 ×2 | logs/lt_r3/lt_r34_browser_6lives_run*.log |
| 같은 시험(실제 생애 8개) ×2 | 25/25 ×2 | logs/lt_r3/lt_r34_browser_8lives_run*.log |
| 수정 전 같은 시험(8생애) ×3 | 21/23 · 18/23 · 21/23(실제 기록 2~3건 rng_gap) | 결함 재현(로그는 본문 §2 요약) |
| tests/lt_r2_collect_browser_test.js | 43/43 | (이번 세션 실행) |
| tests/lt_r2_worker_test.js | 47/47 | |
| n4b · b2_reflect · b1b_seed · rng_sites · rng_timer · w15 | 42/42 · 23/23 · 20/20 · 140/140 · 22/22 · 41/41 | logs/lt_r3/*.log |
- 시험 내용: A 실제 게임 기록기로 생애 보내기 · build 계산 일치 / B 재연 검증 · 손댄 기록 7종 거부 · 수정 전 판 기록 흉내 ok_reflect / C 같은 시드 · 지정 시드 · 다른 판 · 실패 · 몰린 날 · 개인 원값 없음 · 한 줄 교체 / D 관문 꺼짐 무변화 · 켠 사본(합성 자료) 표본 기준 · Wilson · 출처 — file:// · inline 따로.
- 합성과 실제 구분: A · B 의 생애는 실제 게임 플레이(자동 + 무작위 선택, 사람 손 아님), C 의 합성 표 · D 의 표 자료는 합성. Turnstile · D1 은 흉내.
- 실제 Cloudflare 내보내기 · 실제 받은 기록 검증: **미실행**(이 세션은 배포 주소 접속 불가 · 비밀값 없음).

## 4. CI(p1-fast mode=full, run 51507052989)
- 대상 4dbf4ea, 2026-12-24 04:16Z 대기열 진입 → 10:0xZ 완료(저장소 대기열 탓에 약 6시간). 작업 21개 중 20 success · merge 1 failure.
- 48k 4모드: run48k 작업 4개 모두 "판정: 48k 기준선과 같음(모드 8/8 파일)" → 32/32.
- p1_verify(분할 전체 실행): 명령 자체는 역사적 비교 36건 + 1건으로 exit 1. 후처리 판정 '기준선에 없는 새 실패' = **98_w15_hazard_qa1 1건**(30/32). 나머지 실패 36건은 기준선 602675e 실패 목록과 같음.
- 원인(로컬 재현, BASE = git archive c895218): QA-1c "BASE 의 전역 함수 소스 동일" 이 showReflection(성찰 끄기 줄 수정)에서, QA-1d "새 전역 함수는 w15 접두뿐" 이 ltRealRender · ltRealTableData · ltWilson 에서 걸림. 게임 결과 차이가 아니라 '이전 판과 전역 함수를 통째로 비교'하는 시험이 승인된 표시 전용 변경을 몰라서 생긴 실패(PT-2 때와 같은 유형).
- 수정(시험 쪽만, 의도적 시험 변경): tests/lib_lt_r4_approved.js 새로 — 성찰 끄기 줄은 승인 문자열 정확 일치 때만, 파일 끝 LT-R4 블록은 자료 한 줄을 정규화한 SHA-256(dc299ca6…) 일치 때만 떼어 되돌림. 되돌린 script.js = main a0f892f 와 바이트 동일(확인). w15_hazard_qa1 QA-1 의 B 사본 patch 에 PT2_OFF 다음으로 추가.
- 수정 뒤 로컬: w15_hazard_qa1 32/32(logs/lt_r3/ci_4dbf4ea/local_w15_hazard_qa1_after_fix.log), p1_ci_test ALL PASS. CI 재확인은 수정 커밋의 자동 실행(바뀐 시험만) — 결과는 §4.1 에 기입.
- 원시 로그: logs/lt_r3/ci_4dbf4ea/(merge · part3 꼬리 · run48k 판정 · jobs.tsv).

### 4.1 수정 뒤 CI(77f702c, p1-fast 자동 · 바뀐 시험만)
- run 51563995510: plan · shard(part1) · merge success, run48k skipped(게임 파일 무변경). 고른 항목 01_syntax · 98_w15_hazard_qa1 둘 다 exit=0. 판정 "기준선 실패 목록과 같음" · 기준선에 없는 새 실패 0. 로그 logs/lt_r3/ci_4dbf4ea/rerun_77f702c_merge_job_159374584181.log.
- 종합: 4dbf4ea 전체 실행(48k 32/32 · 새 실패 1 = 시험 쪽) + 77f702c 수정 재실행(새 실패 0). 9354116 · 77f702c 는 게임 파일 무변경(문서 · 시험 · 로그).

## 5. 결과 불변 근거
- 바뀐 게임 코드: script.js 1999줄(확인란 표시만) · 파일 끝 블록(관문 꺼짐이면 함수 정의만, w15Render 감싸지 않음) · lt_collect.js(배포 주소에서만 켜짐, 기록 설정 값만).
- lifeDigest · 48k: CI 전체 실행으로 확인(§4).

## 6. 10항목 자기 검토
1. 요청 범위: LT-R3 · LT-R4 구현, 활성화 · 병합 · 비밀값 없음 — 지킴.
2. 불변식: S · 난수 · 사망 판정 무변경. 비모험자 던전 노출 없음.
3. 원작 표기: 모든 수치(200 · 30 · 10배 · 95%)는 게임 고유 운영 규칙으로 표기.
4. 개인정보: 공개 자료는 건수만, 로그는 건수만, 원본은 러너 임시 폴더만, 아티팩트 없음.
5. 경계 조건: 0건 · 무리 없음 · 120세 넘는 나이 · 줄 없음 · 모르는 게임판 · 깨진 기록 · 재연 시간 초과.
6. 합성 vs 실제: 표에 구분.
7. file vs inline: D 에서 따로.
8. 실패 경로: 비밀값 없음 → 건너뜀, PR 생성 실패 → 작업 실패(병합 안 됨).
9. 남은 위험: 몰린 날 규칙은 날 3개 미만이면 꺼짐 · 사람이 아닌 '진짜 생애' 대량 전송은 재연으로 못 거름(설계 §5.3 그대로).
10. 미확인: Actions 의 PR 생성 허용 설정 · 실제 배포판 바이트와 git 파일의 build 일치(시험 흉내에서는 일치).

## 7. ChatGPT 1차(2026-12-24 11:39Z, ec8ffa2) 반영 — 차단 1 · 수정 1
### 7.1 [차단] lt-snapshot.yml 셸 명령 주입
- 재현: 옛 방식(`RS="${{ github.event.inputs.ruleset }}"`)에 `602675e"; touch …; echo "` 를 넣으면 명령이 실행됨(logs/lt_r3/qa1/old_workflow_injection_repro.txt).
- A: run 본문의 `${{ }}` 를 모두 없앰 — 입력 · 단계 출력 · 저장소 이름 · run_id 는 단계 env 로만 넘기고 셸에서는 변수로 읽음.
- B: 새 lt_r3/ruleset_check.js — 입력을 env(LT_RULESET_IN)로만 받아 형식 `^[0-9a-f]{7,40}$` + 허용 목록(lt_collect.js ruleset ∪ wrangler.jsonc ACCEPT_RULESETS) 검사. 내보내기 전 단계에서 거부하고, 거부 때 입력 원문은 찍지 않음(길이만).
- C: LT_ADMIN_TOKEN 을 job env 에서 빼고 '토큰 확인' · '내보내기' 두 단계 env 에만. 검증(Chromium 재연) · 집계 단계는 토큰 없이 돎.
- D: checkout `persist-credentials: false`. PR 단계만 그 단계 env 의 GH_TOKEN 을 http extraheader(마스킹)로 써서 push.
- E: 새 tests/lt_snapshot_wf_test.js 28/28 — 정적 9(run 본문 `${{` 0 · 토큰 단계 2개 · persist-credentials · 단계 순서 · 트리거 dispatch 만 · 업로드 0 · 권한) + 워크플로의 검사 단계 run 본문을 bash 로 직접 실행: 정상 2 · 허용 밖 1 · 악성 15종(큰/작은따옴표 · $() · 백틱 · ; · 개행 · 개행으로 GITHUB_OUTPUT 주입 · 파이프 · && · ${HOME} · 경로 · ::명령 · 대문자 · 41자 · 공백) 모두 exit≠0 · 표식 파일 미생성 · 출력 없음 · 로그에 원문 없음 + 모듈 1.
### 7.2 [수정] ok_reflect 보정 범위
- verify.js legacyReflectOf(root): 그 판의 lt_collect.js 가 성찰 설정을 `val('reflect-show')` 로만 적으면 결함 판, `!reflectionOff()` 를 적으면 수정된 판. 판 소스로 정하므로 수정 전 main 에 올라간 다른 판도 결함 판으로 잡힘. 보정은 결함 판에서만 시도.
- reflectLog 옵션(시험 · 진단용): reflect:true 기록마다 { build, legacy, retried, verdict }.
- tests/lt_r34_browser_test.js B 를 4갈래로(결함 판 흉내 = 흉내 배포 폴더에서 두 줄만 a0f892f 판으로 되돌린 사본, 지문 다름): ① 결함 판 결함 기록 → ok_reflect(보정 시도) ② 수정된 판 같은 변조 → 보정 시도 0 · 거부(replay_bad:rng_gap) ③ 결함 판 참 reflect:true → ok(시도 없음) ④ 결함 판 결함 기록 + 나이 · 끝 지문 · 입력 · 다른 설정 변조 → 모두 거부. 실행 29/29 × 2(6생애 · 8생애, logs/lt_r3/qa1/).
### 7.3 그 밖
- 게임 파일(script.js · lt_collect.js 등) 무변경 — w15_hazard_qa1 32/32 재확인. 전체 235항목 재실행: 이 수정 뒤 미실행(4dbf4ea 전체 + 77f702c 바뀐 시험만). '전체 검증 완료'로 쓰지 않음.
- 승인 범위 유지: LT_REAL_GATES.show=false · LT_ADMIN_TOKEN 미등록 · 워크플로 실행 0 · 예약 없음 · main 병합 미실행.

## 8. 병합 전 전체 CI(c9cbdb2 = QA1 4cdc0f0 + main 0134f7f)
- p1-fast mode=full run 51593494747 success: p1_verify 명령 자체는 역사적 비교로 exit 1 — 후처리 판정 "기준선 실패 목록과 같음" · 기준선에 없는 새 실패 0. 48k 4모드 "기준선과 같음" 32/32. 로그 logs/lt_r3/ci_c9cbdb2/.
- 합칠 때 정리: tests/w15_hazard_qa1_test.js QA-1 B 사본 patch(UI-1 · PT-2 · LT-R4 되돌림 함께) · QA-0d(stripLtR4Script(stripUi1Script) = a0f892f SHA), .github/p1-fast.trigger.

## 9. RN-AUTO(main b9edf73) 전후 기록 재연 확인 — 2026-12-25, 결과 불변(시험 · 문서만)
- 배경: RN-AUTO 전 판에서는 자동 결정 켬 + 사람이 먼저 고르면 남은 사건 예약이 다음 화면 단추를 대신 눌렀다(소재 스레드 발견). 이미 모인 실제 기록에 이런 자동 클릭이 들어 있을 수 있음.
- 새 시험 tests/lt_r3_stale_auto_test.js(Chromium, 배포 주소 흉내 · 합성 사이트 키 · Mock D1). 수정 전 판 흉내 = 현재 파일에서 RN-AUTO 두 곳만 lib_rn_auto_approved 로 되돌린 사본(지문 ac0868528a47 ≠ 수정 후 7d568938a9ed). 남은 예약 감지는 페이지 쪽 scheduleAuto 감싸기(난수 0 · 파일 무변경, 감싼 함수의 소스 문자열은 원래 것 — 기록기 kindOf 가 소스로 종류를 가림).
- 결과(run3, Linux · Node v22.23.5 · Chromium 158.0.8127.88) 5/5: ① 수정 전 판 6생애, 생애마다 남은 예약 실제 클릭 48~75회(합 365) → 재연 검증 6/6 ok. ② 수정 후 판 3생애, 남은 예약 실행 91~163회 · 실제 클릭 0 → 3/3 ok.
- 관찰 ③: 남은 예약 클릭이 있던 수정 전 판 기록을 수정 후 판 지문으로 바꿔 달아도 6/6 ok. 원인: 재연 계약 v4 는 자동 클릭을 게임의 예약 함수로 다시 돌리지 않고 기록된 토큰 · 난수 위치로 직접 재현하며, 'c' 자동 클릭의 토큰이 지금 화면 것인지는 보지 않음. 영향: 집계는 규칙판 기준이라 생명표 숫자 영향 없음(두 판의 사망 판정 규칙 동일). 다만 '수정 후 판에서는 일어날 수 없는 생애'를 수정 후 판 기록으로 받아들일 수 있음.
- 강화안(미구현, 공유 재연기 변경이라 다른 스레드의 계약 v5 작업과 함께 정할 일): 수정 후 판(showEvent 에 RN-AUTO 줄이 있는 판)에서는 자동 클릭 토큰이 그 화면에서 걸린 예약인지 검사.
- 실행 기록: run1 은 감시 감싸기가 예약 종류를 가려 모두 token_kind 로 거부(시험 장치 결함, 수정), run2 는 ③ 을 '거부 기대'로 두어 FAIL(위 관찰). 원시 로그 logs/lt_r3/rn_auto/.
