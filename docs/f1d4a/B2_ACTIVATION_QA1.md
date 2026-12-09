# [ChatGPT 전달문] B2 4개 활성화 QA 보완 — 최초 69/81 ↔ 최종 대응표 (2026-12-09)

## 수정자
Claude(주 개발자·통합 책임). 작업 브랜치 `claude/project-thread-e8c4ey`.

## 수정 내용
- **게임 코드 · 시험 코드 변경 없음.** 기록과 보고서만 추가했다(보고서 §13.3.1~13.3.3, §13.4 에 CI run 48120270359 줄 추가).
- 상태 유지: B2 4개 켬 · B2F 3개 꺼짐 · 치료 +15 · 자동 초점 가중치 없음 · 기준선 f02ca56 보존. main 병합 · 기준선 갱신 미실행.

## 검수 요청
1. 대응표(§13.3.1): 최초 실패 12개마다 실패 항목 · 원인 · OFF 전제 깨짐 여부 · 새 검증 대상 · 약화 아님 근거 · 최종 결과 · 종료 코드. 분류는 [ON] 켠 동작 / [OFF] 끈 격리 사본 / [89] 사건 86 → 89 목록 대조 / [기준] 활성화 전 기준과의 대조 사본.
   - [ON] 1(B2G-1a · 신규 B2G-1d) · 2(BGM1 반대 방향) · 3~6(초점만 켠 격리 사본: 패치 원문만 '디스크 줄 읽기'로 바뀜)
   - [OFF] 1(B2G-2: 같은 판정식을 끈 사본 gate({})에서)
   - [89] 10(eventcond LK-11 89개 전부 형식 통과) · 11(p4 FA-T2e 정확 일치 목록 4 → 7, 이름 명시) · 12(sync_2i 전수 89)
   - [기준] 7 · 8 · 9(a34 · n3a · n3b 대조 사본에 B2_OFF 추가)
2. 끈 사본 = 활성화 전 코드라는 근거(logs/v178_b2/act/qa_offcopy_equiv.txt): f02ca56 + B2_OFF 의 script.js 가 8fad171 과 같고(관문 줄 주석만 다름), 초점만 켠 사본도 f02ca56 기반 = 8fad171 기반. 게임 파일 diff 8fad171..f02ca56 = script.js 1줄.
3. 항목 수: 12개 시험 모두 활성화 전과 같은 항목 수(b2_gates 만 46 → 50, B2G-1d 4개 추가). 삭제된 항목 0. 변이: b2_gates 16/16 · b2_focus_draw 6/6 이 최종 통과 기준 위에서 지정 항목으로 잡힘(최초 실행의 '잡힘'은 기준 시험이 실패한 상태라 무효였음을 표에 적음).
4. 최종 깨끗한 worktree: 현재 HEAD f815d59(게임 파일 = f02ca56), dirty=0, 83/83 통과.

## 요약
최초 실패 12개는 모두 '관문 꺼짐'을 전제로 하거나 활성화 전 EVENTS 와 바이트 대조하는 시험이었다. 켠 동작 · 끈 사본 · 사건 수 · 기준 대조로 나눠 고쳤고, 끈 사본이 활성화 전 코드와 같다는 것을 바이트로 확인했다. 시험 항목은 줄지 않았다. 남은 한계: 신규 B2G-1d 에는 전용 변이가 없다(관문 줄은 BGM1 이 덮음). 필요하면 시험 추가 diff 를 먼저 제출한다.

## 실행 환경
- 작성자 로컬: Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88(file:// 와 inline 따로 기록)
- CI: run 48091756503(c4bebe7, 등록 140) · run 48120270359(f815d59, 등록 142), GitHub Actions ubuntu-24.04 · Node v22.23.4. 두 run 모두 48k 기준선 f02ca56 과 32/32 같음, p1_verify 명령 자체는 역사적 비교 24건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공.
- 로컬과 CI 는 서로 다른 실행이다. Windows: 미실행.

## 상태
- ChatGPT 1차: 이번 재검수 대기
- Codex: 미요청

## 첨부 목록
- docs/f1d4a/DEV_REPORT_v1.7.8-b2.md §13.3.1~13.3.3 (사본 /mnt/project-files/b2/DEV_REPORT_v1.7.8-b2.md)
- logs/v178_b2/act/qa_tests_diff_6e0f25b_f02ca56.patch · qa_p1verify_diff_c4bebe7.patch · qa_tests_diff_f02ca56_bc85a37.patch
- logs/v178_b2/act/qa_offcopy_equiv.txt
- logs/v178_b2/act/units_first/(최초 69/81) · units_c4bebe7/(81/81) · units_f815d59/(최종 83/83)
- logs/v178_b2/act/run48k_f815d59_job.log · p1verify_f815d59_job.log
