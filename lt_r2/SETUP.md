# LT-R2 켜기 안내(루카용) — 아직 하지 마세요

이 문서는 **배포 게이트 승인 뒤**에 따라 할 순서다. 지금 작업 브랜치의 코드는 사이트 키가 비어 있어 배포돼도 아무것도 하지 않는다(설계 r7 §5.4).
모든 단계는 루카 계정에서 하는 일이고, Claude 는 Cloudflare 계정을 만지지 않는다.

## 0. 먼저 정할 것(사전 승인 게이트)
- G-4 수집 안내 문구(설계 r7 §5.6 초안) 확정
- LT-R2 배포 승인(main 병합 · Cloudflare 설정 변경)
- 하루 접수 상한(기본 5,000건 — D1 무료 한도 하루 쓰기 100,000행 안쪽)

## 1. D1 데이터베이스 만들기
1. Cloudflare 대시보드 → Storage & Databases → D1 → Create, 이름 `lt-real`.
2. 만든 DB 의 Console 에 `lt_r2/worker/schema.sql` 내용을 붙여 실행.

## 2. Turnstile 위젯 만들기
1. 대시보드 → Turnstile → Add widget. 호스트 이름 `lifeindunmanchu.augusti.workers.dev`, 모드 Managed.
2. **사이트 키**(공개값)는 Claude 에게 알려 주면 `lt_collect.js` 의 `siteKey` 에 넣는다.
3. **비밀 키**는 Claude 에게 보내지 말고 4단계에서 직접 넣는다.

## 3. Worker 설정 바꾸기(배포 설정 변경)
- `lt_r2/wrangler.example.jsonc` 를 저장소 루트 `wrangler.jsonc` 로 옮기고 `database_id` 를 채운다(이 커밋은 Claude 가 승인 뒤 만든다).
- 정적 파일 업로드에서 시험 · 기록 폴더를 빼는 `.assetsignore`(tests/, logs/, docs/, lt_r2/, measure/, archive/ 등)를 함께 둔다 — 지금 배포가 무엇을 올리는지 대시보드에서 먼저 확인.

## 4. 비밀값
- `TURNSTILE_SECRET` = Turnstile 비밀 키
- `ADMIN_TOKEN` = 내보내기용 긴 무작위 문자열(루카만 보관)
- 대시보드 → Workers → 해당 Worker → Settings → Variables and Secrets 에서 Secret 으로 추가.

## 5. 확인
- `https://lifeindunmanchu.augusti.workers.dev/api/lt/v1/status` → `{"ok":true,"accepting":true,...}`
- 게임 시작 화면에 '익명 통계 보내기' 줄이 보이고 기본값이 '끔'인지.

## 끄는 법(언제든)
- 가장 빠름: Worker 의 `TURNSTILE_SECRET` 을 지우면 접수가 즉시 멈춘다(503).
- 화면까지 없애려면 `lt_collect.js` 의 `siteKey` 를 다시 빈 값으로.
