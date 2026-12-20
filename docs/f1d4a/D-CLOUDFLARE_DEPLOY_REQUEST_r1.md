# 배포 승인 요청 r1 — Cloudflare 배포(GitHub 주소 가리기)

- 작성: Claude · 2026-12-20 · 문서만. 사전 승인 게이트(배포).
- 전제: 구현률 100.000%(ChatGPT 1차 인정 2026-12-19) · Codex 최종 QA main 91b636a **PASS(기준선 예외 명시)**(2026-12-20). 루카 로드맵(2026-12-12 · 12-13): 100% → Codex → 마지막 QA → Cloudflare Pages(GitHub 주소 가리기).
- 대상: main 91b636a(게임 파일 = Codex 검수 판). 지금 GitHub Pages 가 main 을 자동 배포 중(https://tlmark.github.io/danmachi-life/ 로 추정).

## 1. 게임 쪽 준비 상태(작성자 확인)
- 정적 파일만(index.html · style.css · data.js · events.js · script.js, 빌드 없음), 상대 경로. 외부 요청은 설문 링크 1개(Google Forms)뿐.
- Codex: file:// · inline 모두 통과 → 다른 정적 호스트에서도 같게 동작할 것으로 봄(추론, Cloudflare 에서 실제 확인은 배포 뒤).

## 2. Cloudflare 쪽 방식(2026-12 Cloudflare 문서 기준)
- Cloudflare 는 새 정적 사이트에 Workers 정적 자산(Workers static assets)을 권하고, GitHub Pages → Workers 이전 안내를 따로 둔다. Pages 도 계속 쓸 수 있다. 둘 다 GitHub 저장소 연결로 main 푸시마다 자동 배포, 주소는 *.workers.dev 또는 *.pages.dev(자기 도메인 연결 가능).
- 출처: developers.cloudflare.com/workers/static-assets/migration-guides/github-pages-to-workers/ · /workers/static-assets/migrate-from-pages/

## 3. 결정할 것
| # | 쟁점 | 권장 | 다른 안 |
|---|---|---|---|
| CF-1 | 배포 방식 | **A. Cloudflare 계정에서 이 저장소를 Git 연결(main 자동 배포)** — 루카가 Cloudflare 대시보드에서 연결, Claude 는 설정값(빌드 없음 · 출력 폴더 = 저장소 루트) 안내와 배포 뒤 확인 | B. 파일 직접 올리기(대시보드 업로드, 갱신마다 수동) · C. GitHub Actions + API 토큰(저장소 비밀값 필요) |
| CF-2 | Pages 인가 Workers 정적 자산인가 | 루카 로드맵대로 Pages(익숙한 이름) — 다만 Cloudflare 권장은 Workers. 어느 쪽이든 게임 쪽 변경 없음 | Workers 정적 자산 |
| CF-3 | GitHub 주소 가리기 범위 | Cloudflare 주소가 확인된 뒤 GitHub Pages 끄기(별도 확인) | 둘 다 유지 · 저장소 비공개 전환(지금 공개 저장소라 코드 주소는 그대로 보임) |
| CF-4 | 제목 줄바꿈(Codex 비차단) | 배포 뒤 다듬기 묶음으로(코드 변경 · 검수 필요) | 배포 전에 고치기 |

- 배포 · GitHub Pages 끄기 · 저장소 공개 범위는 되돌리기 어려운 바깥 변경이라 각각 루카 승인 뒤 진행한다. Claude 는 Cloudflare 계정에 접근할 수 없어 계정 작업은 루카가 한다.
