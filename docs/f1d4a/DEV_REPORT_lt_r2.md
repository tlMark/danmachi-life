# 개발 보고서 — LT-R2 실제 플레이 기록 받기(작업 브랜치)

- 작성: Claude · 2026-12-21 · 작업 브랜치 `claude/project-thread-h1ce2v`(기준 e400c73 → b7efcb7~)
- 승인: 루카 카드 2026-12-21 00:29Z "LT-R2 작업 브랜치에서 착수" — **작업 브랜치 구현 · 시험까지**. Cloudflare 설정 · 사이트 키 · main 병합 · 배포는 별도 승인(설계 r7 §13.6).
- 설계: docs/f1d4a/D-LT_REAL_PLAY_LIFE_TABLE_r7.md §13

## 1. 바뀐 것
- 새 게임 파일 `lt_collect.js` + `index.html` script 1줄 + `style.css` 끝 `.lt-*` 규칙. **사이트 키 빈 값이라 기본 꺼짐**(배포 주소에서도).
- 새 폴더 `lt_r2/`: Worker · D1 표 · 예시 설정(적용 안 됨) · 루카용 켜기 안내.
- 새 시험: `tests/lt_r2_worker_test.js`(40) · `tests/lt_r2_collect_browser_test.js`(29) · `tests/lib/fake_d1.js` · `tests/lib/lt_replay_lib.js`(r1e 재연기를 옮김, r1e 파일은 그대로).
- `.github/linux-verify.trigger` 한 줄(작업 브랜치 CI 실행).

## 2. 결과(작성자 실행 — 독립 검수 아님)
| 시험 | 결과 | 환경 · 구분 |
|---|---|---|
| Worker 단위 | 40/40 | Node v22.23.5 · Mock D1(node:sqlite) · Turnstile siteverify 흉내 |
| 끝-끝 Chromium | 29/29 | Chromium 158.0.8127.88 headless · 배포 주소 흉내(route) · 켠 사본 = siteKey 를 시험용 키로 바꾼 합성 · Turnstile 스크립트 흉내 |
| 재연 대조(E4) | file · inline 모두 거부 없음 · endDigest · fullDigest · rng 같음 | 게임 쪽 기록기가 만든 실제 생애 기록(드라이버 조작) |
| digest10 | 10/10 SAME(기준선 602675e) | 게임 파일 사본, 시뮬레이터 |
| tr 3,000 × 2 | **20261104 · 777 모두 기준선 602675e 와 바이트 동일** | 게임 파일 사본(logs/lt_r2/tr_*.log) |
| 48k(CI) | 32/32 같음(기준선 602675e) | GitHub Actions ubuntu-24.04 |
| p1_verify(CI) | **대기**(03:21Z 진행 중) | |
| Windows | 미실행 | |

## 3. 발견 사항
- '같은 시드로 다시'를 누르면 탄생 화면을 거쳐 새 생애가 시작되므로, 시험이 곧바로 '환생하기'를 누르면 안 됨(시험 쪽 수정, 게임 무관).
- Worker 원본 점검 시험이 주석의 낱말(로그 · 브라우저 정보)에도 걸려 주석 표현을 바꿈.
- 설계 §6.3 의 'build 상수 + CI 비교' 대신, 보낼 때 같은 주소의 게임 파일을 다시 받아 해시하는 방식으로 바꿈(지킬 상수가 없음). 변조된 클라이언트는 어느 방식이든 값을 꾸밀 수 있으므로 서버 재연(LT-R3)이 최종 판정.

## 4. 자기 검토 10항목
1. 실제 게임 흐름 연결: 시작 화면 설정 줄 · 끝 화면 카드 · 실제 endLife 뒤. 단 사이트 키가 빈 값이라 배포판에서는 아직 안 보임(의도).
2. 경계: 끔 · 안내 1회 · 묻기 · 자동(확인) · GPC · 직전 철회 · 실패 · 재전송 · 같은 번호 · 같은 시드 · 묘비 · 하루 상한 · 형식 위반 · 다른 Origin · 다른 호스트 토큰.
3. 결과 불변: 꺼짐이면 함수 감싸기 0(E1 · E2 확인), 켜져도 S 를 쓰지 않고 난수는 호출 수만 셈 — 재연 대조로 확인. digest10 10/10.
4. 불변식: 팔나 · 능력치 · 사망 판정 · 상태 모델 무변경. 비모험자 던전 노출 없음(문구 추가는 동의 · 접수 안내뿐).
5. 위조: Turnstile + 형식 검사 + (ruleset, seed) 1건 + 하루 상한. 최종 거르기는 LT-R3 재연(아직 없음 → 저장 상태 pending).
6. 개인정보: 이름 · 성찰 문장 · 시각 · 주소 · 브라우저 정보 안 보냄/안 저장(W2 · E4 확인). 삭제 코드는 해시만.
7. Mock 과 실제 구분: Cloudflare 런타임 · D1 · Turnstile 은 모두 흉내. 실제 동작 미실행.
8. file:// · inline 따로: E1 두 경우 모두 꺼짐, E4 재연 두 경우 모두 같음.
9. 합성 주입: 켠 사본의 siteKey · Turnstile 스크립트 · siteverify 는 합성. 생애 자체는 실제 게임 진행(드라이버 클릭).
10. 남은 것: G-4 문구 확정 · 배포 게이트 · 실제 Cloudflare 확인 · Windows · 실제 사람 손 조작 · LT-R3.

## 5. 재현
```
node tests/lt_r2_worker_test.js
node tests/lt_r2_collect_browser_test.js
node logs/v178_f1/tools/digest10.js <게임 사본> out.json logs/baseline_main_602675e/digest10.json
SIM_SEED=20261104 node test_runner.js ; SIM_SEED=777 node test_runner.js   # 기준선 tr 와 바이트 비교
```

## 6. CI · 3,000×2
- tr 3,000 × 2: logs/lt_r2/tr_20261104.log · tr_777.log — `cmp` 로 logs/baseline_main_602675e 와 바이트 동일.
- digest10: logs/lt_r2/digest10_run.log — SUMMARY 10/10 SAME.
- 단위 · 끝-끝 원시 로그: logs/lt_r2/worker_test.log(40/40) · collect_browser_test.log(29/29, exit=0).
- CI(linux-verify, b7efcb7): run 50705340245
  - run48k(job 156463455897): success — "48k: 기준선 602675e 와 32/32 같음".
  - measure 변형 27개: 26 success, falnai0 1개 2026-12-21 03:21Z 기준 진행 중.
  - p1verify(job 156463456128): **2026-12-21 03:21Z 기준 진행 중 — 결과 미확인(대기)**. 신규 실패 수는 끝난 뒤 기입. 'p1_verify 통과'로 적지 않음.
- Windows: 미실행.

## 7. QA1 — ChatGPT LT-R2 1차 통과(2026-12-21 05:23Z, 기준 d60ff26) 수정 4 · 참고 2 반영
- 변경 파일: `lt_r2/worker/index.js`(묘비 해시 · hostname 닫힘 · Origin 누락 거부) · `lt_r2/worker/schema.sql`(tombstones.id_hash) · `lt_collect.js`(원문 미리보기 · 칸 설명 · 보낸 내용 보기 · 삭제 코드 복사 · 보존 선택 · 남긴 기록 목록 · POST 직전 동의 재확인) · `style.css`(끝에 `.lt-*` 5줄) · 시험 2개 · 설계 r7 §13.8. script.js · data.js · events.js · core 무변경.
- 대응표: 설계 r7 §13.8.

| 시험 | 결과 | 환경 · 구분 |
|---|---|---|
| Worker 단위 | 47/47(40 → 47: W8b ×3 · W9b ×2 · W10b · W11b) | Node v22.23.5 · Mock D1 · siteverify 흉내 — logs/lt_r2/worker_test_qa1.log |
| 끝-끝 Chromium | 39/39 exit 0(29 → 39: E14a ×2 · E14b · E14c ×4 · E14d · E15 · E16) | Chromium 158.0.8127.88 headless · 배포 주소 흉내 · 합성 사이트 키 — logs/lt_r2/collect_browser_test_qa1.log |
| 변이: POST 직전 재확인 줄 제거 | E15 만 FAIL(submit 1 · D1 1), 38 PASS | logs/lt_r2/mutation_e15_no_recheck.log |
| 변이: hostname 이전 식 · Origin 누락 허용 | W8b 1건 · W9b 2건 FAIL | 작성자 실행(로그 미보관 — 명령은 §7 아래) |
| digest10 | §7a | |
| tr 3,000×2 · 48k · p1_verify · Windows | 이번 수정 뒤 미실행(시뮬레이터는 lt_collect.js · style.css · lt_r2 를 읽지 않음 — test_runner.js · digest10.js 에서 grep 0건) | |

- 변이 재현: `sed` 로 index.js 의 hostname 식을 `return !allowed.length || !v.hostname || allowed.includes(v.hostname);` 로, Origin 줄을 `if (!o) return true;` 로 바꾸고 `node tests/lt_r2_worker_test.js`.
- E4 재연 대조(file · inline)는 이번 실행에서도 거부 없음 · digest 같음(39/39 안).

### 7a. digest10(QA1 뒤 게임 파일 사본)
- logs/lt_r2/digest10_qa1_run.log — **SUMMARY: 10/10 SAME vs ref**(기준선 602675e), exit=0.

### 7b. CI p1verify(run 50705340245, b7efcb7)
- 2026-12-21 06:07Z 기준 아직 진행 중(01:08Z 시작, 작업 제한 335분). 결과 미확인 — 통과로 적지 않음. 끝나면 신규 실패 수 · 원시 로그 기입.

## 8. QA1b — ChatGPT QA1 재검수 1차 통과(06:28Z) 수정 1 · 참고 반영
- 수정 1(삭제 코드 기본 보존): 안 A 채택(기본 남기지 않음) — 비교는 설계 r7 §13.9. 바뀐 파일: lt_collect.js(기본값 · 안내 2개 · MAX_SAVED 50 상수) · 시험 1개 · 설계 r7 §13.9.
- 참고 1(50건 안내): 체크 시 안내 · 시작 화면 목록 머리 안내, E14e 로 상한 동작 확인.
- 끝-끝 Chromium **41/41** exit 0(Chromium 158.0.8127.88, 배포 주소 흉내 · 합성 사이트 키) — logs/lt_r2/collect_browser_test_qa1b.log.
- Worker 무변경(47/47 은 0d70903 결과, 이번 재실행 안 함). digest10 · tr 3,000×2 · 48k: 이번 수정 뒤 **미실행**(b7efcb7 · 0d70903 결과를 이 판 검증으로 쓰지 않음; 시뮬레이터는 lt_collect.js 를 읽지 않음).
- CI: run 50705340245(b7efcb7) p1verify · run 50740456689(74baf26) p1verify · run48k — 06:32Z 모두 진행 중, 결과 미확인.

## 9. CI p1verify 시간 초과 원인 · 수정(2026-12-21)
- run 50705340245(b7efcb7) p1verify: **실패(시간 초과, exit 124, 335분)**. 'p1_verify 통과' 아님. 원인 · 근거: logs/lt_r2/ci_hang/README.md.
- 원인: 게임 파일을 따로 복사하는 시험들이 lt_collect.js 를 복사하지 않음 → file:// 콘솔 오류 · inline ENOENT, 그중 inline 2개(p3n1_browser · b2_focus_browser)가 끝나지 않고 멈춤. U4-4 는 index.html 통째 비교.
- 수정 653eabf(시험 쪽만, 게임 코드 무변경): tests/lib_lt_r2_approved.js · 복사 목록 33곳 · U4-4 되돌림 비교(의도적 시험 변경).
- 로컬(작성자 실행): 수정 전 브라우저 80개 중 실패 22 · 멈춤 2 → 수정 뒤 그 23개(+ U4 inline) 모두 rc=0. 단위 · 변이 89개: 실패 4(fsr_g1 · n3a · n3b · a34_text — 이 환경 얕은 복제로 기준 커밋을 못 읽음, 수정과 무관), w3b4 변이 32/32(1,028초), p3n1 변이는 1,700초 제한에 걸려 미완(진행 중 전부 '잡힘').
- run 50740456689(74baf26): 같은 원인으로 멈출 것이라 **취소**. 새 CI run 50754426025(653eabf) 진행 중 — 결과 기입 대기.
- 2차 CI run 50754426025(653eabf): run48k success 32/32 같음 · p1verify 4시간 32분에 끝남(멈춤 해결), 신규 실패 40/41/42(rng_sites_compare inline 조립이 추가 script 태그 거부) → eca8b94 시험 쪽 수정(승인된 lt_collect.js 태그 한 개만 받아들임, 의도적 시험 변경). 근거 logs/lt_r2/ci_hang/README.md.
- **3차 CI run 51017738440(eca8b94)**: 작업 29개 모두 success. run48k: "48k: 기준선 602675e 와 32/32 같음". p1verify(3시간 43분): 명령 자체는 역사적 비교 36건으로 exit 1, FAILED_STEPS 36 · 등록 220 · 기록 실패 0, "판정: 기준선 실패 목록과 같음(역사적 비교만 실패)" — 신규 실패 0. 원본 작업 로그 logs/lt_r2/ci_eca8b94/p1verify_job157509695578.log.
- 1eb0aa3 이후 게임 코드(lt_collect.js · style.css · index.html) 무변경, 이 CI 가 1eb0aa3 게임 코드 + 시험 수정에 대한 결과. Windows 미실행.
- 보완(ChatGPT CI 시험 수정 1차 통과, 2026-12-23): p1_verify 명령 결과(exit=1)와 후처리 판정(기준선 실패 목록 동일)을 분리해 기록 · 1eb0aa3..eca8b94 실제 변경 파일 목록(게임 코드 0건) · run48k 원본 작업 로그와 비교 방법 · 한계(32개 sha 목록은 결과물 ZIP 에만 있어 미보존) — logs/lt_r2/ci_eca8b94/EVIDENCE.md. p1_verify 시험별 시간 제한은 별도 CI 안정성 과제.
