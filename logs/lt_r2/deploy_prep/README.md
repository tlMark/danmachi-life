# LT-R2 병합 준비 작성자 실행 기록(2026-12-23, 루카 카드 "병합 준비 진행")
환경: Linux 컨테이너 · Node v22.23.5 · Chromium 158.0.8127.88 · wrangler 4(npx)
- origin/main 932dba3 병합(충돌 0). 저장소 루트 wrangler.jsonc 추가(D1 72b0ce01…, ruleset 602675e = main 기준선 602675e).
- 빌드 흉내: git archive → `mkdir -p public && cp -r index.html style.css data.js events.js script.js lt_collect.js core public/` → `wrangler deploy --dry-run`: 자산 13파일, 바인딩 DB(lt-real) · ASSETS · 변수 3개. 비밀값 없음.
- `wrangler dev --local`(로컬 D1 에 schema.sql): `/` 200 · `/lt_collect.js` 200 · `/api/lt/v1/status` 200 `{"ok":true,"accepting":false,"rulesets":["602675e"]}` · `/api/nope` 404 · submit 503 not_configured. 로그 wrangler_dev_local.log.
- tests/lt_r2_worker_test.js 47/47.
- tests/lt_r2_collect_browser_test.js 4회: 1회차 41/42(출력 미보존 — 어느 항목인지 모름, 기록된 사실은 '1건 실패'뿐), 2~4회차 42/42(3·4회차 로그 보존). 간헐 실패 원인 미확인.
- 실제 Cloudflare 배포 · 원격 D1 · Turnstile 실제 확인: 미실행(이 세션은 Cloudflare 계정 접근 없음, workers.dev 도 프록시가 막음).

## CI 병합 전 전체 실행(p1-fast run 51239886421, 20166a1, mode=full)
- 21개 작업 모두 success. merge 작업 158326394750 판정: "기준선 실패 목록과 같음(고른 항목 안에서 역사적 비교만 실패)" — 기준선 602675e 실패 목록 36개와 같음 · 기준선에 없는 새 실패 0 · 기준선 실패인데 통과 0. 원문 ci_20166a1/p1fast_merge_job158326394750.log.
- run48k 4모드: off · calendar · physical · newborn_parent_familia 각 "기준선과 같음(8/8 파일)" = 32/32.
- 표현 규칙: p1_verify 각 항목 명령은 역사적 비교 36건으로 exit 1, 후처리 판정 기준선 실패 목록과 같음 · 신규 실패 0.

## 배포판 실제 확인(루카, 2026-12-23 13:10Z 보고, main a0f892f 배포)
- 실제 Turnstile · 실제 D1 로 한 생애 보내기 성공(접수 번호 68c61b8f01d5) → '이 기록 지우기' 로 "지웠습니다" 확인. 루카 화면 3장(이 세션에서 직접 접속은 못 함 — 프록시가 workers.dev 차단).
- 남은 것: 끝 화면 카드 줄 배치 정리(루카 요청) — "화면 불편한 점 고치기" 스레드가 lt_collect.js 배치만 고침.
