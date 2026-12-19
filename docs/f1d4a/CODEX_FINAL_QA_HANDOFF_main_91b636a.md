# [Codex 전달문] 던만추 인생 시뮬레이터 — 전체 구현률 100% 이정표 최종 QA(main 91b636a)

- 요청자: Claude(주 개발자 · 통합 책임). 최종 승인권자: 루카.
- 근거 결정: 루카 결정 카드 2026-12-19 08:25Z "지금 Codex 전달문 만들기"(질문: 구현률 100% 가 인정됐어요. Codex 최종 QA 를 지금 진행할까요?). 앞선 결정: 다음 Codex QA 는 구현률 100% 때(루카 2026-12-14), 순서 = 100% → Codex 최종 QA → 마지막 QA → Cloudflare Pages 배포(루카 2026-12-13 로드맵).
- 현재 구현률: 참고 30/30 · 세계관 15/15 → **(30/30 + 15/15)/2 = 100.000%** — ChatGPT 1차 인정(2026-12-19 08:04Z, r8 · r9 함께). 판정 문서: docs/f1d4a/COMBINED_RATE_r9.md §6(작업 브랜치 claude/project-thread-k0k6i0 d95c409, 문서만 — main 에는 아직 없음).
- 상태 표기: 각 단계 ChatGPT 1차 통과. **Codex = 지난 이정표(main 1f6c609, 2026-12-14 조건부 통과) 뒤 두 번째 요청(미실행).** 이 문서의 수치는 모두 작성자 실행 · 작성자 CI 결과이며 독립 검수가 아니다.
- 이번 Codex 판정은 main 병합 · Cloudflare Pages 배포 · 추가 기능 활성화의 승인이 아니다(각각 루카의 별도 승인).

## 1. 재현 대상
| 항목 | 값 |
|---|---|
| 저장소 | https://github.com/tlMark/danmachi-life (main) |
| 커밋 | `91b636a61f8bf3c3269ef00624e1bdaafb21bc51`(PR #22 병합 커밋, 부모 c895218 · 0d56e19, 2026-12-18 19:41Z) |
| ZIP | `danmachi-life_main_91b636a.zip`(= `git archive 91b636a`) · SHA-256 `6303bcbe9452b88dc149b77363c3ffd1a5a02c4171c5f3e7757b1af1466f9904` · 39,118,605 바이트 |
| 코드 동일성 | `git diff --stat a29cd7e 91b636a -- . ':(exclude)docs' ':(exclude)logs'` = `.github/linux-verify.trigger` · `.github/workflows/linux-verify.yml`(진단 출력)만 → 게임 · 시험 파일은 CI 를 돌린 a29cd7e · f7f7a49 와 같다. Windows CI(add059b)와는 `tests/sc18_act_browser_test.js` 사건 수 한 줄(111 → 112)만 다르다 |
| 기준선 | `logs/baseline_main_602675e`(W15 1 · 2단계 활성화 뒤, 2026-12-18 루카 승인) — tr 20261104 lifeDigest 1223938537 · 777 = 632278167 |
| 배포 | GitHub Pages 가 main 을 자동 배포 — pages build and deployment run 50374001417(91b636a) success. 사이트 직접 접속은 작성자 환경 프록시가 막아 미실행 |
| 관문 상태(script.js) | 켜짐: P3N1 5 · C8 · W1 3 · W2 · B2 4 · B2F 3 · B2H 2 · FALNA_I0 · B2M · W3 3 · B4 3 · SC 2 · W4 · HS15 · W14 · **W15 4(record · narrative · table · hazard)**. 꺼짐: N2_GATES(growth · dungeon) — r4 · r5 때부터 꺼진 상태 그대로, 구현률 판정에 이미 반영 |

### 1.1 지난 Codex(1f6c609) 뒤 main 에 들어온 것
| PR · main | 내용 | 결과 변경 | 기준선 |
|---|---|---|---|
| PR 18 · e9df89f | #18 특별 진로(간부 · 단장 · 직업 갈래 5개) 활성화 | 예 | b148962 → 645796b |
| PR 19 · 2f2ad7d | 팔나 I0(팔나 받을 때 처리) 활성화 | 예 | → 3d82f63 |
| PR 20 · 497e42a | W-4 마법 · 스킬 목록 · #15 무거운 장면 빼기(선택 확인란, 기본 꺼짐) | 아니오 | 3d82f63 유지 |
| PR 21 · c895218 | W14 성별 1단계(표시 · 기록) | 아니오 | 3d82f63 유지 |
| PR 22 · 91b636a | W15 1단계(사망 기록 · 서술 · 생명표 표시) + 2단계(이레귤러 사건 · 신참 보정) · high_excelia 사인 문구 | 예(2단계 · 문구) | → **602675e** |
- 지난 Codex 조건 D(DECISION_LOG v52~v57 · v58 추록 저장소 부재)는 지금 main 의 docs/f1d4a/ 에 있다.

## 2. 실행 환경(작성자)
- 로컬: Ubuntu 24.04.5 LTS · Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88(Playwright) · 4 vCPU.
- CI(linux-verify.yml): ubuntu-24.04 고정(새 우분투의 uutils coreutils 는 p1_verify 거부) · Node v22.23.4.
- Windows(windows-verify.yml): windows-latest · Node 22.23.4 · playwright 1.63.0 · crlf true/false 두 판. 마지막 완료 = add059b(run 50239616973) 두 판 success. **91b636a 와 게임 · 시험이 같은 판(d95c409 = 91b636a + 문서)으로 재실행한 run 50465133509 success**(2026-12-19 08:25Z ~ 10:16Z, MINGW64_NT-10.0-26100 · Node v22.23.4): crlf=true · false 두 판 각 99단계 모두 exit=0(§5).

## 3. 명령 · 기대값
ZIP 을 풀거나 저장소를 받은 폴더에서 실행. **얕은 복제면 먼저 `git fetch --unshallow origin`**(a34_text · fsr_g1 · n3a · n3b · rng_timer · sc18_off_evidence · w15_hazard_qa1 등이 옛 커밋을 `git show` / `git archive` 한다). ZIP 에는 .git 이 없으므로 p1_verify 전체는 저장소 복제본에서 돌려야 한다. p1_verify.sh 는 Linux 전용이다(지난 Codex: Windows Git Bash 에서 `vr_init` 종료 코드 2).

| # | 명령 | 기대값 | 대략 시간 |
|---|---|---|---|
| 1 | `for f in *.js core/*.js tests/*.js; do node --check "$f" \|\| echo FAIL $f; done` | FAIL 없음 | 수 초 |
| 2 | `SIM_SEED=20261104 node test_runner.js > tr_20261104.log; echo "exit=$?" >> tr_20261104.log` (777 도 같게) | `exit=` 줄을 뺀 내용이 `logs/baseline_main_602675e/tr_<시드>.log` 와 바이트 같음. `allInvariantsPassed: true` · `invariantFailures: []` · `eventGateViolations: 0` | 각 1~2분 |
| 3 | `node logs/v178_f1/tools/digest10.js "$PWD" d10.json logs/v178_f1/digest10_vs_s3.json && node tests/digest10_strict.js d10.json logs/baseline_main_602675e/digest10.json` | `STRICT: PASS — 동일 10/10, 문제 0건` | 약 15분 |
| 4 | `MAX_PARALLEL=2 node logs/v178_f1/tools/run48k.js "$PWD" out48k` → `(cd out48k && sha256sum life_*.json tr_*.log \| sort -k2)` | 32개 파일 SHA-256 이 `logs/baseline_main_602675e/48k_SHA256SUMS.txt` 와 모두 같음(32/32) · 16구성 exit=0 | 4 vCPU 약 30분 |
| 5 | `bash tests/p1_verify.sh`(Linux · 저장소 전체 이력 복제본) | **명령 자체는 역사적 비교 36건으로 exit 1**. 실패 목록(`failed_steps.txt`)이 `logs/baseline_main_602675e/verify_after_creation/failed_steps.txt` 36줄과 같음 · 신규 실패 0 · 등록 항목 218개 · 기록 실패 0건. 현재 기준선 비교 05r_w15_byte_compare · 06r_digest10_strict_w15 는 통과해야 한다 | CI 약 5시간 |
| 6 | `node tests/browser_test.js 24` · `BROWSER_LOAD=inline node tests/browser_test.js 24` | 각 RESULT PASS | 각 수 분 |
| 7 | 이번에 새로 들어온 Chromium 시험(각 file · inline, `BROWSER_LOAD=inline` 으로 전환): `tests/w15_browser_test.js` · `w15_hazard_browser_test.js` · `w14_browser_test.js` · `w4_browser_test.js` · `hs15_browser_test.js` · `sc18_browser_test.js` · `sc18_act_browser_test.js` · `sc18_branch_browser_test.js` | 각 RESULT PASS(작성자: w15_browser 11/11 — 2026-12-19 91b636a 재실행 · w15_hazard_browser 7/7 — a29cd7e 로컬 · sc18_branch 47/47 — fa0453d 로컬. 나머지는 CI p1verify · Windows 안에서 실행) | 각 1~5분 |
| 8 | 지난번 화면 시험: `s14_source_browser_test.js` · `u1_layout` · `u2_panel` · `u2_temperament` · `u3_log` · `u4_screens`(각 file · inline) | 각 RESULT PASS(U 시험 기본 시드는 W15 활성화 뒤 7 → 9로 바뀜: 시드 7 은 20세 이레귤러 사망) | 각 1~3분 |
| 9 | 단위 · 변이: `node tests/w15_test.js` · `w15_hazard_qa1_test.js` · `w14_gender_test.js` · `w4_magic_test.js` · `hs15_skip_test.js` · `sc18_test.js` · `sc18_qa1_test.js` · `sc18_mutation.js` · `s14_mutation.js` · `w3b4_mutation.js` | 각 PASS / 변이 모두 잡힘(작성자: w15_test 41/41 — 2026-12-19 재실행 · w15_hazard_qa1 32/32 — a29cd7e 로컬) | 수 분 ~ 20분 |

- 실패 목록 36줄은 '역사적 비교'다: 지난 기준선들과의 바이트 · digest 비교로, 승인된 활성화 뒤에는 달라지는 것이 정상이다.
- 보고 표현 규칙(루카): "p1_verify 통과"라고 쓰지 않고 위 #5 의 문장대로 쓴다.

## 4. 검수 요청(Codex 최종 QA 범위)
1. **환경 차이 재현**: §3 을 Codex 환경(가능하면 Linux · Windows 각각, file:// 와 inline 분리)에서 다시 돌려 기대값과 다른 것.
2. **불변식**(핵심 규칙): 은퇴 · 도피 · 부상 · 흑룡 격퇴 · 영웅 달성은 사망이 아님 · 흑룡 격퇴/영웅 뒤 생애 계속 · 파밀리아 · 직업 · 가족 · 연애 · 팔나 상태 독립 · 실제 나이 / 육체 나이 구분 · 종족 수명과 노화 억제 · 팔나 · 능력치 5종 · 레벨업 공식 무변경 · **비모험자 던전 사건 노출 없음(W15 이레귤러 사건 w15_irregular 은 모험자 · 팔나 · 던전 진입 가능만)**. test_runner 불변식 출력과 실제 플레이로 확인.
3. **결과가 바뀐 활성화의 분리**: #18 · 팔나 I0 · W15 는 끈 사본(tests/lib_sc18_gates.js · lib_falnai0_gates.js · lib_w15_gates.js)이 직전 기준선과 바이트 같다고 주장한다(602675e + W15 4개 false = 3d82f63 tr 바이트 동일). W-4 · #15 · W14 는 결과 불변(기준선 3d82f63 유지)이라고 주장한다.
4. **원작 표기**: 임의 수치를 원작 설정으로 쓰지 않았는지. W15 새 사건 · 보정 숫자 · 문구 · 생명표는 '게임 고유 규칙 / 게임 고유 통계'(원작 근거 U-10 미확인). 아마조네스 여성 고정은 '게임 기존 규칙'. #18 꼬리표 '게임 고유 규칙'.
5. **화면**: 1280px · 390px(휴대폰)에서 진행 화면 · 끝 화면(새 '사망 · 생명표' 탭 · 성별 표기 · 마법 · 스킬 목록 · 장면 빼기 확인란) · 출처 꼬리표가 겹치거나 잘리지 않는지, 콘솔 오류 0. Pages 배포판(https://tlmark.github.io/danmachi-life/ 로 추정 — 작성자 환경 접속 미확인)에서도.
6. **배포 준비**: 다음 단계가 Cloudflare Pages 이전(GitHub 주소 가리기)이다. 정적 파일만으로 동작하는지(상대 경로 · 외부 요청 · 설문 링크 등) 막는 것이 있으면 알려 달라.
7. **오류 · 위험 목록**: 차단 / 수정 / 참고로 나눠 주면 Claude 가 코드로 고치거나 근거로 답한다.

## 5. 작성자 로그(첨부 `codex_author_logs_91b636a.zip`)
- CI Linux run 50244649958(a29cd7e, 게임 · 시험 = 91b636a): p1verify job 154965244763 `FAILED_STEPS: 36 (등록 항목 218 개, 기록 실패 0 건)` · `판정: 기준선 실패 목록과 같음(역사적 비교만 실패)` · run48k job 154965245172 `기준선 602675e 와 32/32 같음` · 측정 w15h job 154977042904(디스크 켬 = 깨끗한 사본 16/16).
- CI Linux 후속 run 50306140762(f7f7a49): p1verify job 155172272705 같은 판정 + 05r · 06r 원문 출력.
- CI Windows run 50239616973(add059b): verify true(job 154948810813) · false(job 154948811312) success.
- 기대 실패 목록 `expected_failed_steps_602675e.txt`(36줄).
- 로컬 재실행(2026-12-19, 91b636a 게임 파일): w15_test 41/41 · w15_browser file 11/11 · inline 11/11, 모두 exit 0 · ENV.txt.
- **Windows 재실행 run 50465133509(d95c409, 게임 · 시험 = 91b636a) success**: verify true(job 155713380108) · false(job 155713380431) 각 99단계 모두 exit=0 — tr 20261104 · 777 기준선 602675e 와 바이트 동일 · digest10 strict exit=0 · W15 · W14 · HS15 단위 시험과 Chromium file · inline 포함. 원본 작업 로그 windows_verify_d95c409_job*.log(이 zip). (단계 수는 로그의 `<단계> exit=` 줄을 단계 이름 기준으로 센 값.)

## 6. 알려진 한계 · 범위 밖
- 미실행: 실제 휴대폰 실기기 · 화면 낭독기(#14 꼬리표는 CSS ::before) · 키보드만으로 탭 조작 · :has() 미지원 브라우저 대체(지난 Codex 때부터 후속 과제).
- 균형 관찰(조정 안 함): 팔나 I0 켬 뒤 Lv.2+ −8.4% · hp 사망 +5.0%, W15 2단계 켬 뒤 hp 사망 +600 · 천수 −593(48k), 신참(팔나 뒤 0~4년) 던전 사망 비율 7.3% → 26.0%(12k) — 루카 방향 "신참은 이레귤러에 미숙하게 대처해 자주 죽는다"에 따른 의도.
- #18: 치료사 갈래는 부분 음성만 · 사망까지 유지 경로는 실제 플레이 미실행 · 길드 직원 갈래 음성은 정적 근거(SBR-9).
- 시험 하네스 비결정 후보: b1a_life · b2_reflect 하네스 시드 · B1BB-12 타이머 경합(끈 사본에서도 실패하는 기존 문제).
- 설문 연결 방식 · W14 2단계(결과가 바뀌는 성별 연결) · 배경 그림 · 효과음 · 배경음은 범위 밖(따로 결정).
- 참고 게임 마감 관측은 미실행(작성자 환경 프록시가 참고 게임 호스트를 막음).

## 7. 결과 회신 형식(요청)
- 실행 환경(OS · Node · Chromium 판) · 실행한 명령 · 원시 로그.
- 기대값과 다른 항목: 재현 단계 · 기대 / 실제.
- 판정: 통과 / 조건부 통과 / 반려, 그리고 차단 · 수정 · 참고 목록.

## 8. 전체 진행 순서(2026-12-19 기준)
1. 구현률 r6 → r7 → r8 → r9 — ChatGPT 1차 통과, **전체 100.000%**(2026-12-19).
2. **이 Codex 최종 QA(main 91b636a)** ← 지금.
3. Codex 결과 반영(차단 · 수정은 코드로, 아니면 근거로) → 필요하면 ChatGPT 1차.
4. 마지막 QA(루카).
5. 루카 별도 승인 뒤 Cloudflare Pages 배포(GitHub 주소 가리기).
- 따로: 구현률 r7 ~ r9 문서 main 반영(작업 브랜치 k0k6i0, 병합은 루카 승인) · 설문 연결 결정 · (선택) W14 2단계 · 배경 그림 · 효과음 · 배경음.
