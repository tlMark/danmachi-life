# 검증 보고서 — 다른 Node 판 호환성 (2026-11-28)

- 근거: 사용자 결정 "Node 판 검증 후에 윈도우스 검증도 합시다!"(2026-11-28). 이 보고서는 Node 판 부분이다. Windows 는 별도로 진행한다.
- 대상: main `e9cd6d7`(= G1 기준선 `605fdf4` 의 게임 코드). 기준선 대조 대상은 `logs/baseline_main_605fdf4`.
- 실행: 이 컨테이너(Linux 6.18.44, Ubuntu 24.04.5 LTS, x64).
  - 각 Node 판의 공식 linux-x64 바이너리를 받아, nodejs.org `SHASUMS256.txt` 와 SHA-256 을 대조해 일치를 확인했다(`logs/v178_nodecompat/node_binaries_SHA256.txt`). `SHASUMS256.txt` 자체의 GPG 서명은 확인하지 않았다.
  - `PATH` 맨 앞에 그 판의 node 를 두고 실행했다. 그래서 하위 도구가 부르는 `node` 도 같은 판이다.
- 상태 표기: 작성자 실행. 독립 검수(Codex)는 사용자 결정에 따라 요청하지 않았다.
- 도구: `logs/v178_nodecompat/tools/run_node_compat.sh`(게임 코드 아님)

## 1. 결과

| 검사 | v20.20.2 | v22.23.4(기존 기준) | v24.22.3 | v26.13.1 |
|---|---|---|---|---|
| A 두 시드 × 3000생애 출력 — G1 기준선과 바이트 비교 | 동일 · 동일 | 동일(기준 생성 판) | 동일 · 동일 | 동일 · 동일 |
| A 10구성 digest 엄격 대조(G1 기준선) | 10/10 동일 | 10/10(06g) | 10/10 동일 | 10/10 동일 |
| B 단위 시험 18종(Mock DOM) | 전부 exit 0 | 전부 exit 0(p1_verify) | 전부 exit 0 | 전부 exit 0 |
| C Chromium file:// · inline(24생애) | exit 0 · 0 | exit 0 · 0 | exit 0 · 0 | exit 0 · 0 |
| D 측정 사본 ⑫ · ⑫-neg | 통과 · 57/57 | 통과 · 57/57 | 통과 · 57/57 | 통과 · 57/57 |
| D 측정 사본 고장 주입 | 51/51 | 51/51 | 51/51 | 1차 50/51 → 시험 수정 뒤 51/51(§2) |
| D 측정 사본 비간섭 3000 × 2 | PASS | PASS | PASS | PASS |

- 결론
  - **게임 결과(실제 생애)는 네 Node 판에서 바이트 단위로 같다.**
  - 단위 시험·Chromium·측정 사본 시험도 네 판에서 통과한다(v26 은 §2 의 시험 수정 뒤).
- C 의 Chromium 은 같은 Playwright 1.63.0·Chromium 153.0.8010.12 다. 바뀐 것은 Playwright 를 구동하는 Node 판뿐이다.

## 2. v26.13.1 에서 발견한 것 — Node 내장 리스너 구성 차이

| Node 판 | `newListener` 내장 리스너 이름 | `removeListener` |
|---|---|---|
| v20.20.2 · v22.23.4 · v24.22.3 | `['', 'startListeningIfSignal']` | `['', 'stopListeningIfSignal']` |
| v26.13.1 | `['startListeningIfSignal']` | `['stopListeningIfSignal']` |

- 측정 장치 영향: 없음.
  - D-1 (나)의 기준은 같은 판의 깨끗한 자식 프로세스에서 얻으므로, 판별 차이를 자연히 따라간다.
  - v26 에서도 정상 실행은 `active`·보고 `valid` 이고, 선점은 검출한다.
  - 설계 원안(리스너 0개)은 v26 에서도 무효다(내장 1개).
- 시험 결함과 수정:
  - LIMIT 사례 `C5a-disguise` 는 "첫 번째 내장 리스너는 익명"이라고 가정하고, 대리 함수를 익명으로 만들었다.
  - v26 에서는 첫 번째가 `startListeningIfSignal` 이라 이름이 달라져 검출됐다. 그래서 "미검출 관측"이 어긋나 FAIL 이 났다.
  - 대리 함수가 바꿔치기하는 원래 리스너의 이름을 그대로 갖도록 시험을 고쳤다(`measure/tests/meas_fault_test.js`, 측정 모듈 불변).
  - 수정 뒤 네 판 모두 51/51 이고, 위장 선점은 네 판 모두 똑같이 LIMIT(미검출)이다(`D_meas_fault_r3_after_test_fix.log`).
- 의미: 가정 P1(기준 자식과 측정 프로세스는 같은 실행 조건)이 왜 필요한지 보여 준다. 판이 달라지면 내장 구성도 달라진다.

## 3. 미실행

| 항목 | 상태 |
|---|---|
| Windows | 미실행(다음 단계) |
| macOS, ARM(linux-arm64 등) | 미실행 |
| 다른 판의 RNG 3환경 대조(p1_verify 40~42)·변이 시험(11~14)·48k | 미실행(A 의 digest10 10구성이 결과 동일성을 대신 확인) |
| `SHASUMS256.txt` GPG 서명 확인 | 미실행 |

---

## 3. 2차 실행(2026-11-30, P-8 + N4-4c 커밋 f316550)

- 대상: 작업 브랜치 a6e7dd1(게임 파일은 f316550 과 같음).
- 비교 대상: `logs/v178_n4c/linux_ref_f316550`. 같은 커밋을 Linux node v22.23.4 로 돌린 tr 두 시드 · digest10 이다(플랫폼 · 런타임 호환성 확인용, 결과 기준선 아님).
- 도구: `logs/v178_nodecompat/tools/run_node_compat_v2.sh`
  - v1 과 같고, 비교 대상(BL)과 단위 시험 목록만 환경 변수로 바꿀 수 있다.
  - 단위 시험 24종: n3a · n3b · a34 · a1 · p8 · n4c 추가.
- Node 바이너리: 1차와 같은 공식 linux-x64 tar.xz. SHA-256 이 `node_binaries_SHA256.txt` 와 같은 것을 다시 확인했다.
- 로그: `logs/v178_nodecompat/run_2026-11-30_f316550/<판>/`

| 검사 | v20.20.2 | v24.22.3 | v26.13.1 |
|---|---|---|---|
| A 두 시드 × 3000 — Linux v22 참조와 바이트 | 동일 · 동일 | 동일 · 동일 | 동일 · 동일 |
| A digest10 엄격 대조 | exit 0(10/10) | exit 0 | exit 0 |
| B 단위 시험 24종 | 전부 exit 0 | 전부 exit 0 | 전부 exit 0 |
| C Chromium file:// · inline | exit 0 · 0 | exit 0 · 0 | exit 0 · 0 |
| D 측정 사본 4종 | 전부 exit 0 | 전부 exit 0 | 전부 exit 0 |
| 단계 합계 | 32/32 exit 0 | 32/32 | 32/32 |

- 결론: P-8 · N4-4c 를 넣은 뒤에도 **게임 결과는 Node 판 4개(v20 · v22 · v24 · v26)에서 바이트 단위로 같다.**

## 4. 3차 실행(2026-12-01, N4B 커밋 63215f8)

- 도구: `logs/v178_nodecompat/tools/run_node_compat_v2.sh`
  - BL = logs/baseline_main_8f94cc0
  - 단위 시험 25종(n4b_test 추가)
- 바이너리: 2차와 같은 공식 linux-x64 바이너리(SHA 대조 완료분).
- 로그: `logs/v178_nodecompat/run_2026-12-01_63215f8/`

| Node 판 | 단계 | exit 0 | tr 두 시드 |
|---|---|---|---|
| v20.20.2 | 33 | 33 | 기준선과 바이트 동일 |
| v24.22.3 | 33 | 33 | 기준선과 바이트 동일 |
| v26.13.1 | 33 | 33 | 기준선과 바이트 동일 |

- 단계 구성
  - digest10 엄격 대조
  - 단위 시험 25종
  - Chromium file:// · inline(browser_test)
  - 측정 사본 4단계
- n4b 브라우저 시험(34 · 35)은 이 도구에 없다. Linux v22 p1_verify 와 Windows 7회차 C 단계(browser_test)에서 실행했다.

### 4.1 "33/33" 집계 정의(ChatGPT QA 참고 1, 2026-12-01)

- **33 은 단계(명령) 수**이고, 각 단계의 종료 코드가 0 이었다는 뜻이다.
  - A digest 2
  - B 단위 시험 25
  - C 브라우저 2
  - D 측정 사본 4
- tr 두 시드의 바이트 비교 2줄은 33 에 들어가지 않는다. 별도로 "바이트 동일"이라고 적는다.
- **개별 검사 수는 다르다.** 각 단계 로그의 RESULT 줄 분모 합은 2,962건이다(v20 · v24 · v26 같음).
- 집계 줄이 없는 단계는 합에서 빠진다: A_digest10 · D_ast_check(지점 200, fails 0) · D_meas_noninterf(fails 0).

## 5. 4차 실행(2026-12-02, D-2 · D-2b · D-6 main 병합 2559969)

- 비교 대상: 새 기준선 `logs/baseline_main_40a7c7a`(사용자 승인 v40). 도구: `run_node_compat_v2.sh`(BL · UNIT_TESTS 지정) + origin_bias 브라우저 2단계(같은 Node 판으로 추가 실행).
- 실행 위치: 작업 트리(내용 = main 2559969, 게임 파일은 40a7c7a 와 같음). Linux 6.18.44, Node 실행 파일은 2차와 같은 공식 배포본(`node_binaries_SHA256.txt`).
- 로그: `logs/v178_nodecompat/run_2026-12-02_2559969/`

| Node 판 | 단계 | exit 0 | 개별 검사(RESULT 분모 합) | tr 두 시드 |
|---|---|---|---|---|
| v20.20.2 | 38 | 38 | 3,008 | 기준선과 바이트 동일 |
| v24.22.3 | 38 | 38 | 3,008 | 기준선과 바이트 동일 |
| v26.13.1 | 38 | 38 | 3,008 | 기준선과 바이트 동일 |

- 38 = A digest 2 + B 단위 시험 28(canon_d1 · canon_d2 · origin_bias 추가) + C browser_test 2 + C origin_bias 브라우저 2 + D 측정 사본 4. tr 바이트 비교 2줄은 따로 적는다(4.1 집계 정의와 같음).
- 미실행: Windows 의 다른 Node 판.
