# LT-R2 켜기 안내(루카용) — 아직 하지 마세요

이 문서는 **배포 게이트 승인 뒤**에 따라 할 순서다. 작업 브랜치의 코드는 사이트 키가 비어 있어 배포돼도 아무것도 하지 않는다(설계 r7 §13.4).
Cloudflare 계정에서 하는 일은 모두 루카가 한다. Claude 는 Cloudflare 계정을 만지지 않고, 저장소 쪽 커밋만 승인 뒤 만든다.
(2026-12-23 r2: 지금 배포 방식 · 기준선 id · 비밀값 순서에 맞춰 고침)

## 지금 배포 방식(2026-12-20 설정, 프로젝트 기록)
- Cloudflare Workers, GitHub 연결, main 에 들어오면 자동 빌드 · 배포.
- 빌드 명령: `mkdir -p public && cp -r index.html style.css data.js events.js script.js core public/`
- 배포 명령: `npx wrangler deploy --assets=./public --name lifeindunmanchu --compatibility-date 2026-12-20`
- 저장소에 wrangler 설정 파일 없음 → 지금 Worker 는 **정적 파일만** 있는 Worker.
- 주의: 이 빌드 명령은 `lt_collect.js` 를 복사하지 않는다. LT-R2 가 main 에 들어가면 index.html 이 lt_collect.js 를 부르므로 **병합과 같은 때 빌드 명령을 바꿔야 한다**(아니면 그 파일만 404 — 게임은 돌지만 콘솔 오류). 소재(그림 · 소리) 작업이 먼저 들어가면 그 폴더도 같은 줄에 더한다.

## 0. 먼저 정할 것(사전 승인 게이트)
- G-4 고지 문구 — **확정됨**(2026-12-23, 설계 r7 §13.10)
- LT-R2 배포 승인(main 병합 · Cloudflare 설정 변경 · 사이트 키 · 수집 켜기). 아래 1~6 은 이 승인 뒤.
- 하루 접수 상한(기본 5,000건)

## 1. 기준선 id 맞추기(Claude, 병합 커밋 안)
- `lt_collect.js` 의 `LT_CONFIG.ruleset` 과 Worker 의 `ACCEPT_RULESETS` 는 **배포 시점 main 의 현재 수집 규칙판 id** 와 같아야 한다. 보통은 기준선 id 이고, 자동 생애(기준선)는 그대로인데 플레이어가 겪는 규칙이 바뀐 때에는 그 커밋 id 를 쓴다(같은 id 를 쓰면 시드가 같은 새 기록이 조용히 빠지고 집계가 섞임: `tests/lt_ruleset_mix_test.js`). 지금 값 `d19ba99`(2026-12-30 PT3-E 학구 병합 때 3b83840 → d19ba99, 루카 결정 카드. 그 전 3b83840: 2026-12-28 FX2 병합 때 64af570 → 3b83840, 루카 결정 카드, 기준선은 64af570 그대로. 그 전 64af570: 2026-12-28 PT5 · PT6 병합 때 036e9d7 → 64af570, 루카 결정 카드. 그 전 036e9d7: 2026-12-26 RN-1 병합 때 dfdf72b → 036e9d7, 루카 결정 카드. 그 전 dfdf72b: 2026-12-25 PT4 병합 때 0949957 → dfdf72b, 루카 결정 카드. 그 전 0949957: 2026-12-25 PT3 · PT3-H 병합 때 602675e 에서 바꿈).
- 다른 작업(예: 플레이 피드백 PT3 의 새 기준선 `9a39927`)이 먼저 main 에 들어가면 두 값을 그 id 로 바꾼다. 둘이 다르면 서버가 모든 기록을 409 로 거절한다(수집이 조용히 0건).
- 기준선이 바뀔 때마다 같은 일을 한다(옛 규칙 기록과 섞이지 않게 — 설계 §6.3).

## 2. D1 데이터베이스 만들기(루카)
1. 대시보드 → Storage & Databases → D1 → Create, 이름 `lt-real`. 받은 **database_id** 를 Claude 에게 알려 준다(공개해도 되는 값).
2. 만든 DB 의 Console 에 `lt_r2/worker/schema_console.sql`(주석 없는 판 — Console 에 붙이면 줄바꿈이 사라져 `--` 주석이 뒤를 삼키므로) 내용을 붙여 Execute. Tables 에 lives · tombstones · daily 세 개면 성공.

## 3. Turnstile 위젯 만들기(루카)
1. 대시보드 → Turnstile → Add widget. 호스트 이름 `lifeindunmanchu.augusti.workers.dev`, 모드 Managed.
2. **사이트 키**(공개값)는 Claude 에게 알려 준다 — 6단계에서 넣는다.
3. **비밀 키**는 Claude 에게 보내지 말고 5단계에서 직접 넣는다.

## 진행 기록
- 2026-12-23 2단계 완료: D1 `lt-real` database_id `72b0ce01-35f2-4d7e-b833-e05ee33b47da`(표 lives · tombstones · daily 확인, wrangler.example.jsonc 에 기입).
- 2026-12-23 3단계 완료: Turnstile 위젯 `lifeinorario`(Managed, 호스트 lifeindunmanchu.augusti.workers.dev). 사이트 키 `0x4AAAAAAG9asPu63V8Y6pRO`(공개값, 6단계 승인 전까지 lt_collect.js 에 넣지 않음). 위젯 생성 화면 스크린샷에 비밀 키가 보여 루카에게 비밀 키 교체(rotate)를 요청함 — 비밀 키는 저장소 · 기록 어디에도 적지 않음.

- 2026-12-23 4·5단계 완료: PR 25 병합 main 844e5f1(빌드 명령 lt_collect.js 추가 · 배포 `npx wrangler deploy`). 처음 넣은 비밀값은 Build 변수 칸에 들어가 accepting:false → 코드 배포 뒤 Runtime variables and secrets 에 Secret 으로 다시 넣어 accepting:true(06:43Z). 정적 파일만 있는 Worker 는 실행 비밀값 칸이 막혀 있음(이번에 확인 — 위 '미확인'은 해소).
- 2026-12-23 6단계: 루카 카드 "지금 켜기"(06:44Z) → lt_collect.js siteKey 입력.

## 4. Worker 코드 배포(Claude 커밋 → 루카가 빌드 설정 변경)
- Claude: `lt_r2/wrangler.example.jsonc` 를 저장소 루트 `wrangler.jsonc` 로 만들고 `database_id` 를 채운다(assets 폴더 `./public`, `/api/*` 만 Worker 코드). **사이트 키는 아직 빈 값**.
- 루카: Workers → lifeindunmanchu → Settings → Build 에서
  - 빌드 명령: `mkdir -p public && cp -r index.html style.css data.js events.js script.js lt_collect.js core public/`(소재 폴더가 있으면 더함)
  - 배포 명령: `npx wrangler deploy`(설정은 wrangler.jsonc 에서 읽음 — `--assets` · `--name` 을 빼야 설정 파일과 겹치지 않음)
- main 병합 → 자동 배포. 이때 Worker 에 코드가 생기지만 비밀 키가 없어 `/api/lt/v1/status` 는 `accepting:false`, 제출은 503(접수 안 함), 화면은 사이트 키가 비어 꺼짐.
- 순서 이유: 지금은 정적 파일만 있는 Worker 라, 코드가 배포되기 전에는 비밀값을 넣을 곳이 없을 수 있다(대시보드에서 막히는지는 **미확인** — 공식 문서 '비밀값' 쪽에는 이런 제한이 적혀 있지 않음). 코드부터 올리면 이 문제를 피하고, 비밀값 없이도 안전하다(503).

## 5. 비밀값(루카, 4단계 배포 뒤)
- 대시보드 → Workers → lifeindunmanchu → Settings → Variables and Secrets → Add → 종류 **Secret**:
  - `TURNSTILE_SECRET` = Turnstile 비밀 키
  - `ADMIN_TOKEN` = 내보내기용 긴 무작위 문자열(루카만 보관)
- 공식 문서: 대시보드에서 Secret 을 추가하고 Deploy 를 누르면 새 판이 배포된다(`wrangler secret put` 도 새 판을 바로 배포). 이후 Git 자동 배포가 이 비밀값을 지우지 않는지는 **미확인(추론: wrangler deploy 는 설정 파일에 없는 비밀값을 유지)** → 다음 배포 뒤 status 로 확인.
- 확인: `https://lifeindunmanchu.augusti.workers.dev/api/lt/v1/status` → `{"ok":true,"accepting":true,"rulesets":["<1단계 id>"]}`

## 6. 수집 켜기(Claude 커밋, 루카 승인 = '수집 활성화')
- `lt_collect.js` 의 `siteKey` 에 3단계 사이트 키를 넣고 main 병합 → 자동 배포.
- 확인: 시작 화면에 '익명 통계 보내기' 줄 · 기본 '끔' · 첫 끝 화면 안내 카드와 '자세히 보기'.
- 수집된 기록은 LT-R3(서버 재연 검증) 전까지 `verify = pending` 으로만 쌓인다(생명표에 아직 안 씀).

## 끄는 법(언제든)
- 가장 빠름: Worker 의 `TURNSTILE_SECRET` 을 지우면 접수가 즉시 멈춘다(503).
- 화면까지 없애려면 `lt_collect.js` 의 `siteKey` 를 다시 빈 값으로(병합 → 배포).
- 기록 내보내기: `GET /api/admin/export`(헤더 `Authorization: Bearer <ADMIN_TOKEN>`).

---

# 명예의 전당 켜기 순서(2026-12-28 루카 카드 "위업·돈 규칙 배포 뒤에" — 1 · 2 를 마친 뒤 3 · 4 를 한 번에 병합)
이 문서가 있는 판은 화면 `HALL_CONFIG.upload = true` · 서버 `HALL_ENABLED = "1"` 이다. 표(1번)가 없는 채 배포하면 올리기와 모두의 기록만 오류가 나고, 게임과 익명 통계에는 영향이 없다.
빌드 명령은 바꿀 필요 없다(`core` 폴더째 복사). 이전 판(`old/`)을 쓰게 되면 그때 빌드 명령에 `old` 를 더한다.
1. (루카) D1 `lt-real` Console 에 `lt_r2/worker/hall_schema_console.sql` 붙여 Execute → 표 `hall` · `hall_reports` 확인.
2. (루카) Worker → Settings → Variables and Secrets 에 Secret `HF_BANNED`(이름 금칙어, 쉼표 구분. 목록은 저장소 · 대화에 남기지 않음).
3. (Claude, 승인 뒤) 저장소 `wrangler.jsonc` vars 에 `"HALL_ENABLED": "1"`(필요하면 `"HALL_DAILY_CAP": "500"`) 추가 → main 병합 · 자동 배포. `/api/hf/v1/list?board=recent` 가 빈 목록이면 성공.
4. (Claude, 승인 뒤) `core/hall.js` `upload: true` → main 병합 · 자동 배포.
5. (운영) 새로 올라온 기록은 확인 전까지 공개되지 않는다. GitHub Actions → **hall-verify** → Run workflow(먼저 apply `false` 로 판정만 보고, 괜찮으면 `true`)로 재연 확인한다. 자동(예약) 실행은 아직 없다.
   - 직접 쓴 이름은 사람이 정한다. D1 Console: `SELECT pid, name FROM hall WHERE verify = 'ok' AND name_state = 'pending';` → 공개 `UPDATE hall SET name_state = 'ok' WHERE pid = '번호';` · 이름만 빼기 `UPDATE hall SET name = NULL, name_state = 'none' WHERE pid = '번호';`
   - 신고로 숨은 기록: `SELECT pid, name, card FROM hall WHERE hidden = 1 AND reviewed = 0;` → 다시 보이기 `UPDATE hall SET hidden = 0, reviewed = 1 WHERE pid = '번호';` · 계속 숨기기 `UPDATE hall SET reviewed = 1 WHERE pid = '번호';`
- 검증기의 `error` · `skip:build` 는 **실행 화면에만 나오는 판정**이고 서버에 저장되는 상태가 아니다. 재생이 멈췄거나 카드를 읽지 못했거나(error) 게임판이 다른(skip:build) 기록에는 아무 결정도 보내지 않으므로, 서버에는 확인 전(`verify = 'pending'`)으로 남고 공개되지 않는다. 원인을 고친 뒤(또는 `--root` 로 그 기록의 게임판을 지정해) 다시 실행한다.
- 끄는 법: `HALL_ENABLED` 를 지우면 서버가 즉시 닫히고, `upload: false` 면 화면에서 사라진다.
- 기준선(규칙 id)이 바뀌면: `ACCEPT_RULESETS` · `LT_CONFIG.ruleset` 과 함께, 바뀌기 전 판에서 `node lt_r2/hall_archive.js` 를 한 번 실행하고 `HALL_CONFIG.archive` 에 등록해야 옛 기록을 다시 볼 수 있다.
- 신고: 3건이 모이면 자동으로 숨는다. 신고자 정보를 저장하지 않으므로 **서로 다른 3명이라는 뜻이 아니다**(한 사람이 여러 번 신고했을 수 있음). 숨은 기록은 운영자가 보고 `decide` 의 show · remove 로 정한다.
