# DEV_REPORT v1.7.8-pt2 — 나이 아래 막대: 자동으로 다음 해를 기다릴 때만 보이기

- 요청: 루카 2026-12-20 "나이 아래 타이머는 필요 없는 기능 같은데 쓸모 있게 바꾸거나 없애도"
- 결정: 루카 카드 "흐를 때만 보이기"(2026-12-20 02:54 UTC)
- 분류: 표시 전용 · 결과 불변(관문 없음). 기준선 logs/baseline_main_602675e 유지.
- 브랜치: claude/project-thread-9wo6d2 — f76f600(구현) · d0b187e(의도적 시험 변경). 기준 main 91b636a.

## 변경
- script.js: `ptProgress` 같은 줄에 `ptTrackShow(ms > 0)` · `ptSetTimeFlow` 같은 줄에 "끄면(자동 결정도 꺼져 있으면) 막대 숨김" · 파일 끝에 `ptTrackShow` 와 transitionend(다 차면 숨김). 줄 번호 표(rng_sites) 영향 없음.
- index.html: `.timebar-track` 에 `id="timebar-track"` 추가.
- style.css 끝: `.timebar-track` 평소 visibility hidden(자리 유지), `.counting` 때 보임.
- 시험: tests/pt2_timebar_browser_test.js(9항목, p1_verify 101 · 102 등록).
- 의도적 시험 변경: tests/lib_pt2_approved.js(승인 값과 정확히 같을 때만 되돌림) → u4_screens U4-4(index.html 7e93999 비교) · w15_hazard_qa1 QA-1(전역 함수 BASE 비교)에 적용. 되돌린 script.js · index.html 은 91b636a 와 바이트 동일(로컬 확인).

## 시험(실제 실행)
| 항목 | 결과 |
|---|---|
| 로컬 pt2 file / inline (Chromium 158.0.8127.88, Node v22.23.5, Linux) | 9/9 · 9/9 |
| 로컬 pt1 file / inline | 23/23 · 23/23 |
| 로컬 u1 file / inline | 65/65 · 65/65 |
| 로컬 rng_sites · rng_timer(전체 이력 받은 뒤) | 140/140 · 22/22 |
| 로컬 u4 file / inline · w15_hazard_qa1(BASE c895218) | 30/30 · 30/30 · 32/32 |
| CI 1차 run 50573109501(f76f600) | 48k 32/32 같음 · p1_verify 신규 실패 3(u4 ×2 · w15_hazard_qa1) → d0b187e 로 수정 |
| CI 2차 run 50600620558(d0b187e, ubuntu-24.04, Node v22.23.4) | 48k 기준선 602675e 와 32/32 같음 · p1_verify 명령 자체는 역사적 비교 36건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 220), 후처리 비교 통과로 CI p1verify 작업 성공 · lifeDigest 06r 10/10 SAME |

미실행: Windows 시험(windows-verify.yml), 48k 전후 통계 비교(결과 불변이라 해당 없음).
검수: ChatGPT 1차 대기 · Codex 미요청.

## 자기 검토 10항목
1. 실제 흐름 연결: 진행 화면 기존 막대 그대로, 보임 조건만 추가.
2. 결과 불변: S · 난수 · 클릭 경로 무변경. 48k 32/32 · digest 10/10 같음.
3. 경계: 선택지 · 성찰 카드 대기 → 숨김, 흐름 끄기 → 즉시 숨김, 자동 결정 켜짐에서 흐름 끄기 → 자동 결정 막대 유지.
4. 레이아웃: visibility 로 숨겨 자리 유지(켜고 끌 때 화면 흔들림 없음, PT2-1).
5. 기존 id · 문자열 유지(u1 65/65).
6. 줄 번호 의존 시험: 기존 줄은 같은 줄 덧붙이기, 새 코드는 파일 끝.
7. 알려진 한계(기존부터): 일시정지 중에도 CSS 막대는 계속 차오름(타이머 본문은 미뤄짐). 이번 범위 밖.
8. 합성 주입 없음: pt2 시험은 모두 실제 진행(환생하기 → 클릭).
9. 의도적 시험 변경 3단계는 되돌림 lib 로만 처리, 승인 값과 다르면 실패하도록 유지.
10. 원작 설정 관련 없음(게임 화면 규칙).
