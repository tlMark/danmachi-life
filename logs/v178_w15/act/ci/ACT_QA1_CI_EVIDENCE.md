# W15 활성화 ChatGPT 1차 수정 1 — CI 원본 로그 근거 (2026-12-18)

요청: 최종 Linux run 50244649958 의 p1verify 원본 작업 로그와 후처리 비교 로그, p1_verify 명령 exit 1 과 CI 작업 success 의 구분, 05r · 06r 실제 결과, 등록 218 · 기록 실패 0 · 신규 실패 0 · 역사적 36 근거, Windows run 50239616973 두 verify 요약.

## 0. 원본 로그 (GitHub API `actions/jobs/<id>/logs` 로 받은 그대로, 편집 없음)
폴더 `logs/v178_w15/act/ci/raw/`
| 파일 | run · job | 커밋 | 작업 결론 |
|---|---|---|---|
| linux_p1verify_job154965244763.log | 50244649958 · p1verify | a29cd7e | success (07:01:25Z~10:14:51Z) |
| linux_run48k_job154965245172.log | 50244649958 · run48k | a29cd7e | success |
| linux_measure_w15h_job154977042904.log | 50244649958 · measure (w15h) | a29cd7e | success |
| windows_verify_true_job154948810813.log | 50239616973 · verify (true) | add059b | success |
| windows_verify_false_job154948811312.log | 50239616973 · verify (false) | add059b | success |

run 결과물(artifact) `linux-verify-p1`(id 17215024152, 438,430 바이트, 05r · 06r 로그 원문 포함)은 이 작성 환경의 네트워크가 결과물 저장소 호스트를 막아 내려받지 못했다(미실행). GitHub 화면에서 직접 열 수 있다: https://github.com/tlMark/danmachi-life/actions/runs/50244649958 → Artifacts → linux-verify-p1 → `p1/logs/05r_w15_byte_compare.log` · `p1/logs/06r_digest10_strict_w15.log`.

## 1. 명령 exit 1 과 작업 success 의 구분 (linux_p1verify 원본 줄 번호)
- 445행: `node v22.23.4 · Linux runnervmdxvd2 7.0.0-1020-azure … · a29cd7e30662feaa6331991182d74df5477a9ad4`
- 446행: `p1_verify exit=1` ← p1_verify.sh 명령 자체의 종료 코드. 워크플로는 `set +e` 로 이 값을 기록만 한다(428행 명령 원문).
- 448행: `FAILED_STEPS: 36 (등록 항목 218 개, 기록 실패 0 건)` ← tests/lib/verify_run.sh 의 vr_finish 출력. 등록 218 = vr_expect 로 등록한 항목 수, 기록 실패 0 = 판정 파일 I/O 실패 없음(있으면 종료 코드 3).
- 1245~1281행: `===== failed_steps (이번) =====` 아래 36줄. 05_ · 06_ 계열의 이전 기준선 비교(f1 · a1 · p8n4c · d6 · p3n1 · c8 · w1 · g1 · w2 · b2 · b2f · b2h · w3b4 · main · n3b · sc18 · p5 · fi0) 18쌍 = 36, 모두 `exit=1`. 05r · 06r 는 목록에 없다(0건).
- 1282행: `===== 기준선 생성 때 실패 목록과의 차이 =====` 다음 diff 출력이 없다(빈 diff).
- 1283행: `판정: 기준선 실패 목록과 같음(역사적 비교만 실패)` ← 후처리 비교. 같은 로그 440 · 441행(워크플로 명령 원문) 규칙상 목록이 없거나 diff 가 비어 있지 않으면 `exit 1` 로 작업이 실패한다. 이 줄이 찍혔으므로 그 분기를 지나지 않았고, 작업 단계 5 'p1_verify' 결론 success.
- 작성자 대조: 1246~1281행 36줄을 `logs/baseline_main_602675e/verify_after_creation/failed_steps.txt`(36줄, 기준선 생성 때 사전 작성)와 정렬 비교 → 동일. 따라서 신규 실패 0.

## 2. 05r · 06r 실제 결과
### 2.1 CI 안 (run 50244649958)
- 작업 로그에는 통과 단계의 원문을 찍지 않는 설정이라 05r · 06r 원문은 없다. 남은 근거: ① 1187행 `05r_w15_byte_compare.log` 568 바이트(08:48:08) · 1207행 `06r_digest10_strict_w15.log` 1,630 바이트(10:14:43) 존재 ② 두 단계 모두 실패 목록(1245~1281행)에 없음 = exit 0.
- 원문은 artifact 에 있다(§0). 앞으로 원문이 작업 로그에 남도록 linux-verify.yml 에 출력 줄을 추가했다(f7f7a49: 05r · 06r 원문, expected_steps.txt 줄 수와 목록, step_status.txt exit=0 / 그 밖 개수). 재실행 run 50306140762 (f7f7a49, 게임 · 시험 코드는 a29cd7e 와 같음, 진행 중 — 결과는 따로 기록).
### 2.2 같은 커밋 로컬 재실행 (작성자 실행, 독립 검수 아님)
환경: Linux 6.18.44 · Ubuntu 24.04.5 · Node v22.23.5. `git worktree add a29cd7e` 깨끗한 사본, p1_verify 와 같은 명령(02 · 03 · 04 단계 명령 → 05r 의 w15cmp 와 같은 cmp, 06r 과 같은 digest10_strict). 원문 `logs/v178_w15/act/ci/local_05r_06r/`.
- 05r 해당: tr_20261104 SHA-256 74fbfce47a02b492… = 기준선 74fbfce47a02b492…, cmp 바이트 동일. tr_777 a2911366c0cab3b5… = 기준선 같음, cmp 바이트 동일. (run 래퍼가 붙이는 마지막 `exit=0` 줄 포함. 붙이기 전 66줄 · 붙인 뒤 67줄 = 기준선 67줄.)
- 06r 해당: `STRICT: PASS — 동일 10/10, 문제 0건`, exit=0. 10구성 모두 exit=0 · completed 3000 · inv=true · exc=0.
- 참고: 04 digest10 자체는 옛 F1 기준과 0/10(의도적, 역사적).

## 3. 다른 CI 작업 (같은 run)
- run48k 161행: `48k: 기준선 602675e 와 32/32 같음`.
- measure (w15h) 267행: `런타임 예외 / 불변식 통과 구성 | 0 / 16/16 | 0 / 16/16`, 깨끗한 사본과 lifeDigest 16/16 같음(246행 표).

## 4. Windows run 50239616973 (add059b, workflow_dispatch)
add059b → a29cd7e 차이: 게임 코드 없음, tests/sc18_act_browser_test.js 7줄(사건 수 111→112)과 로그 · 트리거 파일. 이 한 줄 변경 판은 Windows 미실행.
| job | crlf | summary 단계 | exit=0 | 그 밖 | 기준선 대조 |
|---|---|---|---|---|---|
| verify (true) 154948810813 | true | 456~556행 93단계 | 93 | 0 | `A tr_20261104 · tr_777: 기준선(logs/baseline_main_602675e)과 바이트 동일`, `A_digest10_strict exit=0` |
| verify (false) 154948811312 | false | 407~507행 93단계 | 93 | 0 | 같음 |
환경: node v22.23.4 · MINGW64_NT-10.0-26100 · Chrome for Testing 153.0.8010.12(playwright chromium v1243). W15 시험(B_w15_test · C_w15_browser_file/inline · B_w15_hazard_qa1 · C_w15_hazard_browser_file/inline) 모두 exit=0.

## 5. 상태
작성자 정리 · ChatGPT 1차 재검수 대기 · Codex 미요청. 코드 변경 없음(워크플로 진단 출력 4줄만 추가).

## 6. 후속 CI run 50306140762 (f7f7a49) — 05r · 06r 원문 (2026-12-18 19:40Z 확인)
f7f7a49 의 게임 · 시험 코드는 a29cd7e 와 같다(워크플로 진단 출력과 기록 파일만 다름). 원본 작업 로그 `raw/linux_p1verify_job155172272705_f7f7a49.log`. 작업 29개 전부 success, run48k `48k: 기준선 602675e 와 32/32 같음`.
- 449행 node v22.23.4 · Linux 7.0.0-1020-azure · f7f7a49f04ee…, 450행 `p1_verify exit=1`(명령), 452행 `FAILED_STEPS: 36 (등록 항목 218 개, 기록 실패 0 건)`, 1531행 `판정: 기준선 실패 목록과 같음(역사적 비교만 실패)` → 작업 success(18:39:31Z).
- 1249~1258행 05r 원문: tr_20261104 74fbfce47a02b492… = 기준선, `cmp: 바이트 단위 동일`; tr_777 a2911366c0cab3b5… = 기준선, `cmp: 바이트 단위 동일`; `exit=0`. 로컬 재실행(§2.2)과 SHA-256 같음.
- 1259~1271행 06r 원문: SAME 10줄, `STRICT: PASS — 동일 10/10, 문제 0건`, `exit=0`.
- 1272~1273행 expected_steps.txt 줄 수 218(등록 목록 원문 한 줄).
- 1275~1492행 step_status.txt 218줄(형식 '단계 이름 종료코드'): 종료 0 = 182, 종료 1 = 36. 1 인 36개를 기준선 사전 목록과 정렬 비교 → 동일. 05r · 06r · 98 · 99 · 100 은 0.
- 주의: 1274행 요약 머리줄 `exit=0 0 · 그 밖 218` 은 진단 줄의 셈 방식 오류(' exit=0' 꼴을 찾음)로 틀리게 찍힌 것이다. 판정에는 쓰이지 않는다(판정은 452 · 1531행). 워크플로 진단 줄을 ' 0' 꼴로 고쳤다(다음 실행부터 반영, 이번 커밋에서 재실행 안 함).
