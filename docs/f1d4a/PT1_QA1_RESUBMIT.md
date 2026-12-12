# PT-1 · FALNA I0 안 B — ChatGPT 1차 '수정 후 재검수' 반영 (QA1)

- 수정자: Claude(작성자 실행, 독립 검수 아님). Codex: 미요청.
- 브랜치 claude/project-thread-2z4gxa · 기준 main de37e51 · 이전 제출 8821163/6e64651 → 수정 커밋 9489cf4(코드 · 시험) + 이 문서 · 로그 커밋.

## 1. 필수 수정 — PT-1 Chromium 로그 재실행

이전 `logs/pt1/browser/pt1_{file,inline}.log` 는 4dc5edf 시점 18/18 이었다(보고서의 23/23 은 8821163 로컬 실행 결과였으나 로그 파일을 바꾸지 않았음 — 지적이 맞다). 이전 로그는 `logs/pt1/browser/prev_4dc5edf/pt1_{file,inline}_18of18.log` 로 보존하고, HEAD 9489cf4(작업 트리 깨끗)에서 다시 실행해 교체했다.

| 항목 | file | inline |
|---|---|---|
| 명령 | `BROWSER_LOAD=file node tests/pt1_web_feedback_browser_test.js` | `BROWSER_LOAD=inline node tests/pt1_web_feedback_browser_test.js` |
| 환경 | Linux 6.18.44 x86_64 · Node v22.23.5 · Playwright 1.63.0 · Chromium 158.0.8127.88 | 같음 |
| 실행 시각(UTC) | 2026-12-12T06:38:09Z | 2026-12-12T06:38:49Z |
| 종료 코드 | 0 | 0 |
| 결과 | RESULT: PASS 23/23 | RESULT: PASS 23/23 |

PT1-1~23 개별 PASS 는 각 로그 본문(stdout · stderr 합침, `2>&1`)에 있다. PT1-18(페이지 오류 0)은 마지막에 출력된다. 지정 5항목:

- PT1-19 PASS — 관문 기본 꺼짐, 꺼짐 = 기존 이월(능력치 합 > 0, 잠재력 0)
- PT1-20 PASS — 켬 = 능력치 합 0 · 숨은 기반 50(잠재력 20 × 2.5) · 잠재력 0 · Lv.1 · 전투력 > 0
- PT1-21 PASS — 주소 없음 → 그리지 않음 · `http://evil.example/` → 거부
- PT1-22 PASS — 클릭 때만 iframe(embedded=true, 미리 채움 포함) · 다시 클릭 닫힘 · 새 창 링크(_blank) · 안내 문구에 이메일 언급 없음(이번에 조건 추가)
- PT1-23 PASS — 시드 · 생애 요약 포함 · 플레이어 이름 없음 · 브라우저는 종류 이름만(이번에 조건 추가)

PT1-19 · 20 · 21 · 22 · 23 은 [합성 주입](page.evaluate 로 S · 설정을 바꿈)이며 실제 생애 결과가 아니다. 검사 수는 23 그대로(조건만 강화).

## 2. 설문 개인정보

- `ptFeedbackInfo()` 의 브라우저 줄: 이전 `navigator.userAgent` 앞 160자 → `ptBrowserFamily()` 가 Edge/Firefox/Chrome/Safari/기타 중 이름 하나만. 판 번호 · 운영체제 · 기기 정보는 넣지 않는다.
- 게임이 미리 채우는 전체 항목: 시드 · 생애 요약(출신 · 종족 · 소속 · 직업 · 최고 레벨 · 향년) · 사인 · 화면 설정(자동 결정 · 시간 흐름 · 속도) · 브라우저 종류. 넣지 않는 것: 플레이어 이름 · 성찰 글.
- 화면 안내: "이름 · 이메일은 받지 않습니다" → "게임은 이번 생애의 시드 · 요약 · 화면 설정 · 브라우저 종류만 미리 채우며, 플레이어 이름과 성찰 글은 넣지 않습니다." (이메일 수집 여부는 설문지 설정이라 앱이 말하지 않음)
- Google Forms 이메일 수집 설정 확인 결과: **미확인** — 실제 설문지가 아직 없다(루카 결정 2026-12-12: 설문지는 나중으로). `PT_FEEDBACK.url` 은 빈 채 유지(화면에 나오지 않음). 설문지를 연결할 때 이메일 수집 '수집 안 함'을 루카와 확인한 뒤 주소를 넣는다.

## 3. 유지 사항 확인

`FALNA_I0_GATES.atGrant = false` 유지 · 활성화 안 함 · 봉인 뒤 재수여 경로(`script.js:1213` carryPotential) 그대로 · `core/growth.js` 변경 없음(이번 diff 에 없음) · 기준선 a29b041 그대로 · main 병합 안 함 · 승인 게이트 변경 없음.

## 4. 추가 확인(작성자 실행, 로컬)

- 3,000생애 시드 20261104 · 777(9489cf4): 출력이 기준선 a29b041 기록과 같음(끝 화면 함수가 하네스에서도 불리므로 확인).
- w2_luck_test 27/27 · rng_sites_test 140/140 · b1a_life_test 56/56.
- CI(p1_verify · 48k · Windows) 재실행: §5.

## 5. CI(36e0beb = 9489cf4 코드 + 로그 · 문서)

- linux-verify run 48943008218(ubuntu-24.04 · Node 22.23.4): p1_verify 명령 자체는 역사적 비교 28건으로 exit 1, 실패 목록 기준선 a29b041 과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 164, 69 · 70 PT-1 포함). run48k 기준선 a29b041 와 32/32 같음. 측정 변형 모두 성공.
- windows-verify run 48943029341(Windows Server 2025): verify(true) 131/131 · verify(false) 131/131(Windows 목록에 PT-1 시험 없음 — 미실행).
- 원시 로그: logs/pt1/ci/p1verify_job150532210964_36e0beb.log.

## 첨부

수정 diff `/mnt/project-files/pt1/QA1_fix.diff`(6e64651..9489cf4) · 로그 `logs/pt1/browser/pt1_{file,inline}.log`(+ prev_4dc5edf) · 갱신 보고서 DEV_REPORT_v1.7.8-pt1.md §6.
