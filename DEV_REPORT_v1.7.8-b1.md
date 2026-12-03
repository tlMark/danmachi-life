# 개발 보고서 — P3/N1 묶음 1(문구) v1.7.8-b1 (2026-12-03)

- 기준: main 011d8d9 → 작업 브랜치 `claude/project-thread-14jhlr`. 구현 커밋 9ab728a, 사용자 확인 반영 · 보고 커밋(이 보고서와 같은 커밋).
- 승인: DECISION_LOG v49(r3 권장안 · 묶음 1 구현 착수) · v50(승인 문구와 다른 3곳 승인 · join[1] 범위 확대).
- **판정: 결과 불변 변경(화면 문구만).** 깨끗한 사본 48k 32/32 SHA 가 기준선 40a7c7a 와 같고, 두 시드 3,000생애 tr 바이트 동일, lifeDigest 10/10 동일. 새 기준선 불필요(만들지 않음).
- 기능 활성화: 문구 교체라 켜고 끄는 관문이 없다. 결과 불변 실측으로 "게임 결과가 바뀌는 기능"이 아니라고 판단했다(활성화 승인 대상 아님 — 판단 근거는 §5-1, 사용자 확인 필요 시 알려 주세요).
- 실행 환경: Ubuntu 24.04.5 LTS · Node v22.23.5 · Chromium 158.0.8127.36(Playwright 내장). Windows · 다른 Node 판: 미실행.

## 1. 바뀐 것

| 항목 | 파일 | 내용 | 등급 |
|---|---|---|---|
| C5 | events.js join_hard[1] · join[1] | "길드 주변에서 서포터 일을 구한다" → "모험자들 곁에서 서포터 일을 구한다"(join[1] 은 v50) | 게임 고유 문구 |
| C7 | events.js buy_pyonkichi.text | "신참 대장장이의 공방에서 메탈 래빗의 모피로 만든 독특한 경갑, 깡총이 Mk-2를 맞춰 주겠다는 제안을 받았다."(v50) | 제작품이라는 설정은 미확인(QA 판정) |
| C9-문구 | events.js career_choice '모험자 파밀리아에 들어간다' recruit 에 `okTextNoDungeon` 추가 · script.js `recruitOkText` | 합격 문구 "팔나를 받고 던전에 도전할 기회를 얻었다."는 본거지가 오라리오이고 adv 인 파밀리아에만. 그 밖(ares · kali · miach · demeter · astraea 등)은 "신의 권속으로 받아들여졌다."(v50) | 게임 고유 문구 |
| F1 | script.js `josa` 신설 · 출생 문구 | `<b>{종족}</b>{로/으로} 태어났다.` 받침 없음 · ㄹ → 로, 그 밖 → 으로. 끝 괄호 덧붙임은 떼고 판단. `aliasParticle`(P6)은 그대로 | 게임 고유 규칙 |
| F4 | events.js parent_wellbeing.text | "고향에서 부모님의 소식이 전해졌다." → "부모님에게서 소식이 전해졌다." | 게임 고유 문구 |
| 시험 | tests/b1_text_test.js(42) · b1_text_mutation.js(6) · lib_b1_approved.js · b1_birth_browser_check.js(보조) | §3 | — |
| 시험 갱신(의도적) | a34_text_test · n3a_test · n3b_test | 이전 커밋과 EVENTS 를 통째 비교하는 단언에서 승인 문구 5값만 되돌려 비교(승인 값과 정확히 같을 때만) | — |
| 시험 갱신(의도적) | rng_sites_test | `recruitOkText` 8줄 삽입으로 난수 지점 줄만 이동(지점 수 · 분류 그대로, 새 Math.random 0) | — |
| 시험 갱신 | f1_joinhard_test | F1-T9 시험 이름의 옛 문구만 고침(단언 불변) | — |
| 등록 | tests/p1_verify.sh | 10_b1_text_test · 15_b1_text_mutation 추가 | — |
| 결정 | DECISION_LOG v49 · v50 · diff · CHANGES | §0 | — |

## 2. 설계 이탈(모두 v50 에서 사용자 승인)

| # | r3 | 구현 | 이유 |
|---|---|---|---|
| D-1 | C9-문구 "adv 파밀리아에만" | 본거지 오라리오 + adv | ares · kali 도 adv 라 adv 기준만으로는 F2(오라리오 주민이 아레스에 들어가 "던전" 문구)가 남는다 |
| D-2 | "팔나를 받고 정식 권속이 되었다." | "신의 권속으로 받아들여졌다." | P-8 이후 팔나 수령 카드가 입단 직후 따로 나온다 |
| D-3 | C7 예시 "…맞췄다." | "…맞춰 주겠다는 제안을 받았다." | 뒤의 구매 · 포기 선택지와 시제를 맞춤 |
| D-4 | C5 는 join_hard[1] 만 | join[1] 도 | 같은 문구가 join 에도 있었다 |

- 참고(범위 밖, 후속 후보): adv 파밀리아의 "팔나를 받고 던전에 도전할 기회를 얻었다."도 P-8 수령 카드보다 먼저 팔나를 말한다. 이번에는 승인 범위 밖이라 그대로 두었다.

## 3. 자동 관문(작성자 실행 · 실제 결과만)

| 관문 | 결과 | 대상 · 로그 | 유형 |
|---|---|---|---|
| 문법 | PASS(01_syntax) | p1_verify 9ab728a | — |
| b1_text_test | **42/42** (v50 뒤 다시 42/42) | 종족 라벨 9개 전체 기대 조사 고정 · C9 파밀리아 13개 · 상태 · 난수 불변 | [정적] · [합성] · [실제 진행](Mock DOM) |
| b1_text_mutation | **6/6 잡힘**(v50 뒤 다시 6/6) | `logs/v178_b1/b1_text_mutation.log` | 변이 |
| p1_verify 전체(9ab728a) 03:06Z 시작 → 03:59Z 종료 | 77단계 중 실패 15 = **기준선 생성 때와 같은 역사적 비교 14**(`logs/baseline_main_40a7c7a/verify_after_creation/failed_steps.txt` 와 동일) + 30_rng_sites_test 1(줄 번호) | `logs/v178_b1/p1_verify_9ab728a/` | — |
| 30_rng_sites_test 줄 번호 수정 뒤 | **139/139** (실패한 1단계만 다시 실행) | `logs/v178_b1/30_rng_sites_rerun_after_linefix.log` | — |
| 05c · 06c(필수 비교, 기준선 40a7c7a) | PASS(9ab728a) | p1_verify | 실제 생애 |
| 깨끗한 사본 48k(git archive 9ab728a) 03:06Z → 03:17Z | **32/32 SHA 동일**, 16/16 exit 0 | `logs/v178_b1/48k_clean_9ab728a_SHA256SUMS.txt` | 실제 생애 |
| Chromium file:// · inline(p1_verify 20 · 21 · 22 ~ 44) | PASS(9ab728a) | p1_verify | 실제 Chromium |
| 출생 문구 Chromium 보조 확인 | file:// 30 · inline 30, **조사 오류 0 · pageerror 0**(르나르로 1건 포함) | `logs/v178_b1/birth_chromium_9ab728a.log` | 실제 Chromium · 실제 시작(시드 미고정) |
| v50 변경(join[1] 문구) 뒤 재확인 | tr 20261104 · 777 기준선과 바이트 동일(기준선 로그 끝의 실행 래퍼 줄 `exit=0` 제외) · lifeDigest **10/10** STRICT PASS · browser_test file 19/19 · inline 19/19 · 출생 문구 조사 오류 0 · a34 · n3a · n3b · f1_joinhard · recruit_2bb · b1 PASS | `logs/v178_b1/after_v50/` | 실제 생애 · 실제 Chromium |

- v50 변경 뒤 p1_verify 전체 · 48k 는 다시 돌리지 않았다(선택지 문구 1개 교체, 위 표의 짧은 관문으로 확인). 긴 실행은 앞으로 GitHub 에서 돌리기로 했으나 저장소에 Linux 워크플로가 아직 없다.

## 4. 결과 변경 분석

- 없음. 48k · tr · lifeDigest 모두 동일. 바뀌는 것은 화면 · 연표 문구뿐이며 lifeDigest 입력(나이 · 레벨 · 직업 · 소속 · hp · valis · bond · power · 사인 · 사건 id)에 들어가지 않는다.

## 5. 자기 검토 10항목

1. **결과 불변 · 활성화**: 48k 32/32 · tr 바이트 · lifeDigest 10/10 실측. 문구 교체라 관문을 끈 상태로 따로 제출할 수 없는 변경이다. 결과 불변 지표로 활성화 승인을 추정하지 말라는 QA 지시(v48)가 있었으므로, 이 판단이 맞는지 확인을 요청한다.
2. **불변식**: 팔나 · 능력치 · 레벨업 공식 · 사망/은퇴 판정 · 상태 모델 손대지 않음. 비모험자 던전 노출 변화 없음(C9 는 오히려 비오라리오 파밀리아에서 던전 문구를 뺐다).
3. **경계 조건**: josa — 빈 문자열 · null · 숫자 · 영문 · 괄호 라벨 · 알 수 없는 kind(예외). recruitOkText — spec 없음 · okTextNoDungeon 없음 · FAMILIA_HOME 에 없는 id · astraea(null 본거지).
4. **난수**: 새 Math.random 0(rng_sites 20 · 32 그대로). C9 문구 선택은 상태 · 난수에 영향 없음(B1-T6 두 사본 비교).
5. **합성 · 실제 구분**: 표 유형 열. C9 합격 문구 시험은 [합성](후보 · 심사 결과 고정, 격리 사본 소스 치환).
6. **기존 시험 변경**: 비교 시험 3종은 승인 값과 정확히 같을 때만 되돌리는 도우미로 갱신(의도적 시험 변경), rng_sites 는 줄 번호만. 단언 완화 없음.
7. **원작 등급**: 모든 새 문구는 게임 고유. 깡총이 Mk-2 제작품 설정은 미확인(QA 판정).
8. **삭제 · 축약**: 없음. r2 · DECISION_LOG 이전 판 보존.
9. **재현**: `node tests/b1_text_test.js` · `node tests/b1_text_mutation.js` · `bash tests/p1_verify.sh <폴더>` · `node logs/v178_f1/tools/run48k.js <사본> <출력>`.
10. **남은 위험**: 표본에 이단아(제노스)가 Mock DOM 400시드 · Chromium 60생애 모두에서 나오지 않았다(정적 시험 B1-T1 으로만 확인). Windows · 다른 Node 판 미실행.

## 6. 검수 상태

- ChatGPT 1차: 요청서 r2 1차 통과(2026-12-03) · 구현 결과 **미검수**.
- Codex: **Codex 미요청**(구현률 약 90% 시점).
- 남은 승인: main 병합(미승인). 묶음 2 · 3 · 4 · 5 착수(미승인).

## 7. ChatGPT 1차 검수(2026-12-03, 1차 통과 · 차단 없음 · 수정 확인 2건) 반영 — 코드 변경 없음

### 7.1 승인값 되돌림 도우미(tests/lib_b1_approved.js)의 코드 수준 설명

- `b1Ok(list)`: 5개 경로가 **모두** 승인값과 문자열로 정확히 같을 때만 true — `join.choices[1].label` · `join_hard.choices[1].label` · `buy_pyonkichi.text` · `parent_wellbeing.text` · `okTextNoDungeon` 키를 가진 recruit 가 **정확히 1개**이고 그 `okTextNoDungeon` 과 `okText`(던전 문구)가 승인값.
- `stripB1(list)`: 입력을 `JSON.parse(JSON.stringify(list))` 로 깊은 복사한 뒤 복사본에서만 `b1Ok` 를 다시 검사한다. false 면 **복사본을 그대로** 돌려준다(되돌림 0). true 면 복사본의 위 5경로만 옛 값으로 되돌리고(`okTextNoDungeon` 은 키 삭제) 돌려준다. 원본 · 게임 안 객체 · 전역 S 에는 쓰지 않는다.
- 세 비교 시험은 되돌림 전에 `b1Ok` 를 **별도 단언**으로 검사한다(A34-T2v · RF-17a · RF-9b). 승인값이 어긋나면 그 단언이 먼저 실패하고, 되돌림이 일어나지 않아 기존 바이트 비교 단언도 실패한다. 기존 단언(사건 수 · 순서 · cond · 선택지 cond · EVENT_AREA · 전체 바이트 비교)은 한 줄도 지우거나 느슨하게 하지 않았다 — 입력 앞에 `stripB1` 한 겹을 더한 것뿐이다.
- 실행 확인(분석 도구 `logs/v178_b1/tools/b1_helper_check.js`, 389bb6c 작업 트리): **18/18 PASS** — H2 되돌림으로 바뀐 경로가 정확히 승인 5개 · H3 원본 EVENTS · 입력 사본 불변 · H4 전역 S 불변 · H5.1 ~ 5.6 승인 경로 값이 한 글자라도 다르면 되돌림 0 · H6.1 ~ 6.8 승인 경로 밖(다른 사건 문구 · 같은 사건 다른 선택지 · 조건 · 선택지 수 · 효과 · 확률 · 같은 recruit 의 다른 키 · 가중치)이 바뀌면 되돌린 결과가 정상과 달라져 비교가 실패. 로그 `logs/v178_b1/b1_helper_check_at_389bb6c.log`.

### 7.2 최종 커밋과 짧은 관문 로그의 연결

- 앞의 `logs/v178_b1/after_v50/` 는 **9ab728a + 커밋 전 작업 트리**(events.js join[1] 문구 · 시험 갱신)에서 돌렸다. 그 뒤 게임 파일은 고치지 않고 커밋했지만(389bb6c), 대상 커밋을 직접 가리키지 못하므로 아래와 같이 **389bb6c 자체**에서 다시 돌렸다.
- 대상: `git worktree add --detach <폴더> 389bb6c`(실행 전후 `git status --short` 0줄 = 수정 없는 깨끗한 작업 트리). `target_commit.txt` = 389bb6c419149d4fe6b4c1cbf6b268a8615200c2. 게임 파일 SHA256 은 `game_files_sha256.txt`.
- 환경: Ubuntu 24.04.5 LTS · Node v22.23.5 · Chromium 158.0.8127.36.
- 결과(`logs/v178_b1/at_389bb6c/exit_codes.txt`, 모두 exit=0):

| 관문 | 명령 | 결과 |
|---|---|---|
| tr 두 시드 | `SIM_SEED=20261104 node test_runner.js` · `SIM_SEED=777 …` | 기준선 40a7c7a tr 와 바이트 동일(기준선 끝의 실행 래퍼 줄 `exit=0` 제외) |
| lifeDigest | `node logs/v178_f1/tools/digest10.js` → `node tests/digest10_strict.js … logs/baseline_main_40a7c7a/digest10.json` | STRICT PASS 10/10 |
| 단위 · 비교 시험 | `node tests/{b1_text_test,a34_text_test,n3a_test,n3b_test,f1_joinhard_test,rng_sites_test}.js` | 모두 PASS |
| 변이 | `node tests/b1_text_mutation.js` | 6/6 |
| Chromium | `node tests/browser_test.js 24` · `BROWSER_LOAD=inline …` · `node tests/b1_birth_browser_check.js` | 19/19 · 19/19 · 조사 오류 0 · pageerror 0 |

- 검증 이력 구분(유지): **9ab728a** — p1_verify 전체 · 깨끗한 사본 48k 32/32 · tr · lifeDigest. **389bb6c(v50 뒤)** — 위 짧은 관문만. **v50 뒤 p1_verify 전체 · 48k 는 다시 돌리지 않았다.**

### 7.3 검수 결과 기록

- ChatGPT 1차: 구현 결과 **1차 통과**(차단 없음, 수정 확인 2건 → 이 절). 활성화 승인 불필요 판단에 동의.
- 사용자 결정(DECISION_LOG v51): 활성화 승인 불필요 · 새 기준선 불필요 · **main 병합 승인** · **묶음 2 ~ 5 구현 착수 승인**.
- Codex: **Codex 미요청**.
