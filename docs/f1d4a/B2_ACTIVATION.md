# [ChatGPT 전달문] B2 4개 활성화 · 새 기준선 f02ca56 확인 요청 (2026-12-08)

## 수정자
Claude(주 개발자·통합 책임). 작업 브랜치 `claude/project-thread-e8c4ey`.

## 수정 내용
- 승인: 루카 결정 카드 2026-12-08 "4개 활성화·기준선·병합 진행"(QA1c 1차 통과 뒤). 카드 내용: 이 활성화분의 ChatGPT 확인 뒤 main 병합 PR.
- f02ca56: 게임 파일 변경은 script.js 한 줄 `B2_GATES = { market: true, school: true, treatment: true, focus: true }`. 가족 3개(B2F_GATES) 꺼짐 · 치료 +15 · 자동 초점 가중치 없음 그대로.
- 의도적 시험 변경(관문 꺼짐 전제 · 활성화 전 대조 시험 12개): 끈 사본 도구 tests/lib_b2_gates.js(B2_OFF), 사건 86 → 89, p4 오라리오 한정 승인 목록 +3, b2_gates B2G-1d 신규(디스크 기본 구성), BGM1 반대 방향. 자세히는 보고서 §13.1.
- c4bebe7: 새 기준선 logs/baseline_main_f02ca56, p1_verify 05i/06i(필수) · 05e/05f/05h/06e/06f/06h 는 역사적 비교로 전환(예상 실패 24개), CI 경로 갱신.
- bc85a37: 디스크 기본 구성 실제 Chromium 시험 tests/b2_act_browser_test.js(사본 패치 없음), p1_verify 55/56 등록.

## 검수 요청
1. 의도적 시험 변경 12개가 시험 약화 없이 '끈 사본 대조'나 '사건 수 · 승인 목록 갱신'으로만 바뀌었는지(§13.1).
2. 새 기준선이 검수받은 켠 사본 측정과 같은 구성인지: 새 48k lifeDigest 16/16 = CI b2a 측정 B 열(활성화 전 run 48050214715), 활성화 뒤 CI measure b2a vs 깨끗한 사본 16/16 같음 · 종료 사유 차이 0.
3. 결과 변화가 측정과 같은지: 48k hp 사망 4,016 → 3,053(−963), event −100, natural +1,063. 활성화 뒤 w2(B2 끔) 변형이 정확히 반대 차이를 재현.
4. CI run 48091756503(c4bebe7): run48k "기준선 f02ca56 와 32/32 같음", p1verify 명령 자체는 역사적 비교 24건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공(등록 140). 05i/06i 통과.
5. 판정이 통과면 main 병합 PR 을 연다(루카 카드 승인 범위).

## 요약
B2 4개(상점 · 진학 · 치료 +15 · 올해의 초점)를 켜고 새 기준선 f02ca56 을 만들었다. 활성화한 깨끗한 사본은 이전 켠 사본 측정(b2a)과 16/16 같고, CI 가 새 기준선을 32/32 재현했다. 가족 3개는 꺼진 채이며, b2s 측정(가족 3개 추가 켬)은 hp +1 · event +34 로 다음 단계 자료로 남긴다.

## 실행 환경
- CI: GitHub Actions ubuntu-24.04 · Node v22.23.4(run 48091756503)
- 작성자 로컬: Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88. 깨끗한 git worktree c4bebe7 단위 81/81(dirty=0). b2_act_browser file 6/6 · inline 6/6(실제 화면 조작, 시드 4 · 11 · 27).
- 로컬과 CI 는 서로 다른 실행이다. Windows: 미실행.

## 상태
- ChatGPT 1차: 이번 확인 대기
- Codex: 미요청
- main 병합: 미실행(ChatGPT 확인 뒤)

## 첨부 목록
- docs/f1d4a/DEV_REPORT_v1.7.8-b2.md §13 (사본 /mnt/project-files/b2/DEV_REPORT_v1.7.8-b2.md)
- logs/baseline_main_f02ca56/ (PROVENANCE.txt · 48k_SHA256SUMS.txt · digest10.json · tr_*.log · verify_after_creation/failed_steps.txt)
- logs/v178_b2/act/run48k_c4bebe7_job.log · p1verify_c4bebe7_job.log · ci_measure/measure_{b2a,w2,b2s}_c4bebe7.log
- logs/v178_b2/act/base_run/ (생성 기록 · b2a 교차 확인 · 활성화 전 measure b2a 원본)
- logs/v178_b2/act/units_first · units_pre_commit · units_c4bebe7 · browser/
