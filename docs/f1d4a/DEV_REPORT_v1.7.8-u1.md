# 개발 보고서 v1.7.8-u1 — U1 화면 뼈대(표시 전용)

- 근거: 화면 개편안 r1(docs/f1d4a/UI_REDESIGN_r1.md §5) · 루카 결정 카드 2026-12-12 "U1~U4 차례로 진행"
- 기준: main `0cd54c8` · 기준선 `logs/baseline_main_a29b041`(변경 없음) · 작업 브랜치 `claude/project-thread-fdccka` 커밋 `a862916`
- 성격: **결과 불변 화면 변경.** script.js · data.js · events.js · core/ 무변경.
- 검수: ChatGPT 1차 요청(전달문 /mnt/project-files/ui/u1/U1_CHATGPT_HANDOFF.md) · Codex 미요청

## 1. 바뀐 것

| 파일 | 내용 |
|---|---|
| index.html | 진행 화면 안에 감싸는 요소만 추가: `.play-grid` > `.play-side`(stats · abil · familia · relations · inventory) + `.play-main`(log · choices · `.play-opts`(자동 결정 · 육성 힌트)). id · 문구 · 요소 순서 그대로 |
| style.css | 파일 끝에 U1 묶음 추가. 넓은 화면(≥ 900px) 2단(왼쪽 320px 따라 내려옴), 시작 · 로딩 440px · 결과 680px 유지, 저작권 문구 `fixed` → 흐름 안(static), 휴대폰(≤ 560px) 상태 표 · 능력치 표를 5칸 한 줄로 |
| tests/u1_layout_browser_test.js | 새 시험 33항목(정적 4 + 화면 폭 4가지 × 7 + 폭 간 기록 동일 1) |
| tests/p1_verify.sh | 71_u1_browser_file · 72_u1_browser_inline 등록(설명 주석 1줄) |

- 개편안 §5 의 "휴대폰 탭"은 **U2 로 옮겼다.** U1 에서는 왼쪽 열이 짧아(표 + 3줄) 탭의 쓸모가 작고, 탭 전환에는 스크립트가 필요해 "script.js 무변경" 원칙과 부딪혀서다.
- 올해의 초점 칸: 코드가 `$('auto').parentNode.parentNode` 에 덧붙이므로 이제 `.play-opts` 안(자동 결정 · 육성 힌트와 같은 줄)에 들어간다. 코드 변경 없음.

## 2. 고친 문제(개편안 §1 번호)

- #1 넓은 화면 500px 한 줄 → 1180px 안 2단
- #5 휴대폰 상태 표 빈칸 → 5칸 한 줄
- #6 저작권 문구가 선택지 버튼 위에 겹침 → 흐름 안 문구(U1-7 이 겹침 0 을 확인)
- #7 · #8 초점 칸 · 설정이 흩어짐 → 설정 줄(`.play-opts`) 하나로
- 나머지(#2 · #3 · #4 · #9 · #10)는 U2 ~ U4 범위

## 3. 실제로 실행한 것(로컬)

실행 환경: Ubuntu 24.04.5 LTS · Node v22.23.5 · Chromium 158.0.8127.88(Playwright)

| 항목 | 결과 |
|---|---|
| 문법 검사(*.js core tests tests/lib, node --check) | 실패 0 |
| tr 시드 20261104 · 777(3,000생애 각) | exit 0. **main 0cd54c8 사본의 같은 실행과 바이트 동일**(cmp). 기준선 a29b041 의 tr_*.log 와는 p1_verify 래퍼가 붙이는 끝줄 `exit=0` 1줄만 다름(diff 확인) |
| lifeDigest 10/10(digest10_strict, B2H a29b041 기준) | STRICT PASS 동일 10/10 |
| index.html · style.css 를 읽는 기존 시험 42개(p1_verify 의 해당 run 줄, 6개 병렬) | 41 통과 · 1 실패(50_b1b_browser_inline B1BB-12) |
| 위 실패 재확인: 같은 시험을 U1 에서 3회(단독) + 8회(8개 병렬) | 11/11 통과. main 사본 3 + 8회도 11/11 통과 |
| u1_layout_browser_test file / inline | 33/33 · 33/33 |
| u1_layout_browser_test 를 개편 전 main 사본에 실행(변이 대조) | 실패(U1-3 순서 · U1-7 겹침 · U1-8 빈칸, 360px 에서 `.play-side` 없음 예외) — 시험이 개편 전 화면을 잡아냄 |
| p1_verify 전체 · 48k | CI(§7) |
| Windows 검증 | 미실행(워크플로가 다른 브랜치 전용) |

- B1BB-12 실패 분석: 결과 화면의 "같은 시드로 다시" 뒤 시험이 첫 선택지를 직접 누르는데, 자동 결정이 켜진 채라 자동 타이머와 시험의 클릭이 경합하면 다른 선택이 될 수 있다(시험 쪽 타이밍). U1 은 스크립트를 바꾸지 않고, 같은 조건 재실행 11회 모두 통과했다. 원인 확정은 못 했으므로 **"재현 안 됨, 1/12 관측"** 으로 남긴다.

## 4. 결과 불변 근거
- script.js 등 게임 코드 무변경(git diff 대상: index.html · style.css · 시험 2개 · 트리거 파일).
- tr 로그 바이트 동일(main 사본 대비) · lifeDigest 10/10 동일.
- 화면 폭 4가지에서 같은 시드 · 같은 클릭 → 기록 글 동일(U1-12).

## 5. 10항목 자기 검토
1. 요구 범위: U1(뼈대)만. U2 이후 손대지 않음 — 예
2. 게임 결과: 무변경 근거 §4 — 예
3. 기존 id · 고정 문자열: U1-1 · U1-2 정적 확인 — 예
4. 기존 시험: 관련 42개 로컬 + p1_verify 전체 CI(신규 실패 0) — 예
5. 경계: 360 · 390 · 820 · 1280px, 900px 경계 양쪽 — 예(899 정확 경계는 미확인)
6. file:// · inline 분리 — 예
7. 실제 진행 vs 합성: U1 시험은 실제 진행(시드 777, 실제 클릭) — 예
8. 접근성: 요소 순서 유지라 읽기 순서 변화 없음. 대비 · 글자 크기 큰 변화 없음 — 예
9. 다른 브랜치 충돌: PR 15 는 index.html · style.css 무변경. p1_verify.sh 등록 줄은 PR 15 와 같은 줄을 고쳐 병합 때 손 충돌 해소 필요 — 알려진 위험
10. 원작 근거: U1 은 배치만, 원작 표기 없음 — 해당 없음

## 6. 남은 것
- ChatGPT 1차 → (통과 뒤) main 병합은 루카에게 따로 묻기
- U2(상태 패널 · 휴대폰 탭) 착수

## 7. CI 결과(GitHub Actions linux-verify run 48962717681, 커밋 a862916, ubuntu-24.04 · Node 22.23.4 · Playwright 1.63.0 Chromium)
- p1verify 작업(150595392463, 10:21~11:53 UTC): 명령 자체는 역사적 비교 28건으로 exit 1, 실패 목록 기준선 a29b041 과 동일 · 신규 실패 0(등록 166개 = 기존 164 + 71 · 72), 후처리 비교 통과로 CI p1verify 작업 성공. 71_u1 · 72_u1 · 50_b1b_browser_inline 모두 실패 목록에 없음.
- run48k 작업(150595392159): run48k exit=0, 16개 구성 모두 exit=0, **기준선 a29b041 과 32/32 같음**.
- measure 16개 변형(측정 사본): 모두 성공(완주). 수치 비교는 U1 과 무관해 생략.
