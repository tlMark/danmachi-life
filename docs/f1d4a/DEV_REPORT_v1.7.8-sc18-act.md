# #18 특별 진로 활성화 · 새 기준선 645796b — 개발 보고서

- 작성: Claude(작성자 실행). 결정 근거: 루카 결정 카드 2026-12-14 "켜고 기준선 갱신(병합은 따로)" — ChatGPT SC18 QA1 재검수 1차 통과(dae407d / 41b67ae) 뒤.
- 브랜치 claude/project-thread-fdccka: 645796b(관문 켬 + 의도적 시험 변경) · 1896c4e(화면 · 타이머 시험 · p1_verify 05o/06o · CI 경로) · 5ac6e03(기준선 logs/baseline_main_645796b) · 이 보고서 커밋.
- main 병합 안 함(따로 물음). Codex 미요청. 팔나 I0 꺼짐 유지.
- 실행 환경(로컬): Ubuntu 24.04.5 · Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88(Playwright 기본) · vCPU 4.

## 1. 바뀐 것
| 구분 | 내용 |
|---|---|
| 게임 코드(결과 변경, 승인됨) | script.js `SC_GATES = { officer: true, branch: true }` 1줄. 그 밖 게임 파일 무변경 |
| 의도적 시험 변경 | 사건 105 → 111 · 던전 사건 19 → 20(engine_p2 E2-3 · EN-12c · PF-14a, eventcond LK-11a/c, p4 FA-T2a/T2d + FA-T2a3 추가, sync_2i §8, b2_act B2A-0 · b2f_act B2FA-0) |
| 〃 | 활성화 전 기준과의 대조는 SC 끈 사본: 새 도구 tests/lib_sc18_gates.js(SC18_OFF) — a34_text · n3a · n3b · w3b4_test(OFF · ALL) · sc18_off_evidence(CUR = 끈 사본) |
| 〃 | sc18_test SC-0a · sc18_mutation SCM1 · sc18_browser SCB-0 은 '디스크 켬' 기준, w3b4_browser W3BB-0 은 b4_sc_ 를 W3/B4 셈에서 뺌 |
| 〃 | rng_timer TM-2b: git 의 F1 러너 사본(61f5d63)의 roleErrors 줄을 현재 판정(scRoleProblems)으로 맞추는 어댑터 1개 추가(F1 원본 무변경) |
| CI | long-run-extra.sh: SC 를 지정하지 않은 측정 변형은 SC 끔(활성화 전 구성), sc 는 디스크 구성 대조. linux-verify · windows-verify · p1-diag 기준선 경로 645796b. p1_verify 05o_sc18_byte_compare · 06o_digest10_strict_sc18 추가(05l · 06l 은 역사적) |

## 2. 새 기준선 logs/baseline_main_645796b(PROVENANCE.txt)
- tr 20261104 · 777: exit 0 · allInvariantsPassed true · lifeDigest 2630955542 / 3357437684(b148962 와 다름 — 의도적).
- digest10: b148962 와 0/10(의도적 변경, 10구성 모두 exit 0 · 완주 3000 · inv true · exc 0).
- 48k 16구성 exit 0. lifeDigest 16/16 이 QA1 때 켠 사본 48k(21d3b63 + 관문 켬)와 같음 → QA1 조건 강화는 켠 상태에서도 결과 불변.
- 끈 사본: 645796b 의 SC_GATES 만 false 로 바꾸면 tr 두 시드가 b148962 기준선과 바이트 동일.
- 예상 실패 목록 32 = b148962 의 30 + 05l · 06l.

## 3. 시험(로컬, 작성자 실행)
- p1_verify 의 단위 시험(regress9 목록) · 변이 · 화면 시험을 개별 명령으로 실행(86개, 사전 준비가 필요한 40~42 rng_sites_compare 3개는 CI p1verify 에 맡김). 처음 실패: a34 · engine_p2 · eventcond · n3a · n3b · p4 · sc18 · sync_2i · w3b4 · rng_timer · b2_act · b2f_act · w3b4_browser · sc18_browser — 모두 '꺼짐' 또는 사건 수 가정이 원인, §1 대로 고친 뒤 각각 통과(화면 시험은 file · inline 둘 다).
- p3n1_gates_mutation 은 1차에 CPU 경합으로 시간 제한(1500초) 초과 → 다시 실행 exit 0.
- B1BB-12(같은 시드로 다시 태어나기 · 실제 타이머): 켠 판에서 실패 2회 · 통과 5회, **SC 끈 사본에서도 실패 1회 · 통과 4회** → 기존 실제 타이머 경합(2026-12-12 기록과 같은 증상), #18 무관. 같은 시나리오를 따로 재현한 탐침에서는 두 생애 글이 같았다.
- 16시드 3중 대조(sc18_off_evidence, 끈 사본): 결과 · 난수 16/16 → PASS 5/5.

## 4. 균형 측정(측정 사본, ChatGPT 참고 '활성화 뒤 균형 추가 검증')
- 켠 48k 표본 4개(sc · sc1 · on2 · on3 = 난수 0~3칸 밀기)와 꺼짐 표본 5개(clean · nul1~4). logs/v178_sc/act/balance/SUMMARY.txt.

| 지표 | 켬 4표본 평균 ± sd | 꺼짐 5표본 평균 ± sd | 차이(표준오차 배수) |
|---|---|---|---|
| 팔나 생애 | 25,440 ± 122 | 25,372 ± 151 | +68 (0.75) |
| Lv.2+ | 8,167 ± 96 | 8,125 ± 142 | +41 (0.52) |
| 사망 event | 1,134 ± 44 | 1,125 ± 23 | +9 (0.37) |
| 사망 hp | 2,613 ± 25 | 2,585 ± 33 | +28 (1.44) |
| 자연사 | 44,253 ± 45 | 44,290 ± 50 | −37 (−1.16) |

- 해석(잠정): 모든 지표에서 차이가 표준오차 1.5배 안 — 효과 검출 안 됨. hp 사망 +28(약 +1.1%)은 가장 큰 쪽이라 계속 관찰 항목.
- 원정 지휘 hp −14(ChatGPT 참고): 사인 기록 12,000생애(physical 4시드 × 3000, 켬/끔, SIM_LIFE_DUMP_EXTRA) — #18 사건 결과 문구가 사인이 된 생애 0. 원정 지휘를 겪은 생애 123 중 hp 사망 14 · event 6 · 자연사 103(원정 지휘 대상은 Lv.2+ 간부 모험자라 일반 집단과 직접 비교 못 함). 같은 시드의 hp 사망 합계는 끔 415 → 켬 395. logs/v178_sc/act/balance/causes_12k.txt.
- 무게 · 수치 변경 없음.

## 5. CI(5ac6e03 run 49291524096)
- run48k(job 151659929331): '48k: 기준선 645796b 와 32/32 같음'.
- p1verify(job 151659929938, 12:57~16:30Z): 명령 자체는 역사적 비교 32건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 항목 195개, 기록 실패 0건), 후처리 비교 통과로 CI p1verify 작업 성공. 새 05o · 06o 통과, 05l · 06l 은 예상대로 역사적 실패.
- 측정 변형 23개 모두 success.
- Windows(5ac6e03, run 49291533608): crlf 두 판 각 87단계 모두 exit 0, tr 두 시드 기준선 645796b 와 바이트 동일.
- Windows(관문 꺼진 488b5a1, run 49271533674): success.

## 6. 자기 검토 10항목
1. 실제 게임 흐름 연결: 관문을 켜 실제 생애에서 간부 · 단장 · 갈래가 나온다(48k 간부 1,702 · 단장 77 — QA1 측정과 같은 판).
2. 결과 변경 기록: 의도적 변경으로 분리, 새 기준선 폴더(기존 폴더 덮어쓰지 않음).
3. 끈 사본 = 이전 기준선 바이트 동일 → 관문 외 변경 없음.
4. 상태 독립: 역할은 열린 소속 기록 · 갈래는 S.scCareer(QA1 근거 문서 §2).
5. 비모험자 던전 노출 없음: 던전 사건 20건 계약(p4 FA-T2a3 · engine EN-12c).
6. 불변식: roleErrors 강화판(scRoleProblems) 그대로, 4시드 · 48k 모두 allInvariantsPassed true.
7. 원작 표기: 새 원작 확정 없음(간부 · 단장 · 갈래 = 게임 고유 규칙).
8. 기존 코드 삭제 · 축약 없음(시험 변경은 같은 줄 교체 + 주석, 기대값 기록).
9. 남은 위험: hp 사망 +1.1%(표본 차이 1.44 표준오차) 관찰, B1BB-12 타이머 경합(기존).
10. 미실행: 실기기, Codex(미요청).

## 7. ChatGPT SC18-ACT 1차 '수정 1건 후 재확인'(2026-12-15) 반영 — 76da792

관문 · 기준선 · 가중치 · 균형 · script.js 무변경(SC_GATES 둘 다 켬 유지, 기준선 645796b 유지, 팔나 I0 꺼짐 유지, main 병합 안 함).

| 요청 | 반영 |
|---|---|
| 수정: sc18_browser_test 머리 주석 | "디스크 관문 꺼짐 · 임시 사본에서 켬" → "디스크 관문 둘 다 켬, SCB-0 이 디스크를 직접 확인, SCB-1~6 의 임시 사본도 켠 상태(디스크와 같음)"로 정정. 코드 무변경. 재실행 file 13/13 · inline 13/13 |
| 추가 1: 새로고침 뒤 b4_sc 6개 정확히 1회 | 새 시험 tests/sc18_act_browser_test.js SCA-1b(새 전역인지 표지로 확인한 뒤 사건 111 · id 유일 · b4_sc_ 6개 각 1회) |
| 추가 2: 여러 생애 연속 중복 없음 | SCA-2 × 3(시드 17 · 25 · 11, 다시 시작 버튼 → 시드 입력 → 시작 → 끝까지 첫 선택). 각 생애 시작 전 · 끝 뒤 사건 수 · 중복 · 역할 확인 |
| 추가 3: wargame · neglect · supporter_route 역할 확장 중복 없음 | SCA-3a(새로고침 뒤) · SCA-3b(생애 3개 뒤): 셋 모두 정확히 ["member","officer","captain"], 전체 사건 familiaRole 중복 0 |
| 추가 4: W3 · B4 활성화와 충돌 없음 | SCA-4a 관문 8개 켬 · SCA-1a W3/B4 사건 13개 그대로 · SCA-4b 한 생애에 B4 상태와 #18 상태 공존 · SCA-4c 끝 화면에 B4 요약과 #18 요약 함께 · SCA-4d 오류 0 |
| 실제 브라우저 / 정적 구분 | 항목 꼬리표 [실제 브라우저 · file/inline] 와 [정적](SCA-S, 소스의 scApplied 표지 · includes 확인) 분리 |

- 실행(작성자, 로컬): sc18_act_browser file 12/12 exit 0 · inline 12/12 exit 0. inline 은 같은 전역 재사용을 피하려고 about:blank 로 이동한 뒤 setContent(새로고침 모사).
- 변이 확인(임시 사본, 디스크 무변경): M1 각 SC 사건 두 번 넣기 → FAIL 7/10(사건 117) · M2 역할 확장 includes 확인 제거 → FAIL 4/10. 디프 · 로그 logs/v178_sc/act/qa1/mut_M*.{diff,log}.
- p1_verify 등록 86_sc18_act_browser_file · 87_sc18_act_browser_inline(추가만, bash -n 통과). CI run 49426394187(d7a8199, ubuntu 러너 node v22.23.4): p1verify — 명령 자체는 역사적 비교 32건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 197 = 195 + 86·87, 기록 실패 0), 후처리 비교 통과로 CI p1verify 작업 성공 · run48k 기준선 645796b 와 32/32 같음 · 측정 22개 모두 성공.
- 검수: ChatGPT SC18-ACT QA1 재검수 1차 통과(2026-12-15, 수정 사항 해소 · 추가 코드 수정 불필요, 참고: SCA-4b 는 상태 객체 공존 확인이며 내부 상태 독립성 전체 증명은 아님). 루카 카드(2026-12-15) "CI 통과 뒤 병합".
- 환경: Ubuntu 24.04.5 LTS · Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88(logs/v178_sc/act/qa1/ENV.txt).
- 검수 상태: ChatGPT 재확인 1차 통과 · Codex 미요청(루카 2026-12-14: 이 묶음에 Codex QA 안 함).
