# [ChatGPT 전달문] B2 4개 활성화 QA 재검수 — 원본 증거 대조 (2026-12-09)

## 수정자
Claude(주 개발자·통합 책임). 작업 브랜치 `claude/project-thread-e8c4ey`.

## 수정 내용
- **게임 코드 · 시험 코드 · B2 관문 · 기준선 변경 없음.** 원본 증거 파일과 그것을 만든 기록 도구(logs/v178_b2/act/qa2/*.sh · *.js, 저장소 기록용)만 추가했다(b420cdc).
- 대상 HEAD f815d59(게임 파일 = f02ca56, 증거 1절에서 12개 게임 파일 sha256 비교로 확인).
- 상태: B2 4개 켬 · B2F 3개 꺼짐 · 치료 +15 · 자동 초점 가중치 없음 · 기준선 f02ca56 보존. main 병합 · 기준선 갱신 보류.

## 검수 요청(파일은 B2_ACT_QA2_EVIDENCE.zip 과 같은 폴더의 개별 파일)
1. offcopy_equiv_f815d59.txt — 명령 `bash logs/v178_b2/act/qa2/offcopy_equiv.sh`, 종료 코드 0.
   - 1절: HEAD 게임 파일 12개 = f02ca56(파일별 sha256).
   - 2절: f02ca56 vs 8fad171 원본 diff = script.js 3190줄 관문 줄 하나뿐, 나머지 11개 같음.
   - 3절 · 3b절: tests/lib_b2_gates.js 의 실제 B2_OFF 로 만든 사본 vs 8fad171 → 다른 줄은 3190 하나, 그 줄도 코드가 같고 뒤 주석만 다름.
   - 4절: 초점만 켠 사본 f02ca56 기반 = 8fad171 기반(sha256 dde4d0af4bde7949).
2. per_test_f815d59.md — 12개 시험마다 최초 실패 원문(FAIL · Error · RESULT 줄), 시험 파일 diff(6e0f25b → f02ca56, 이후 f815d59 까지 변경 없음 표시), 항목 이름 전후 목록, 최종 명령 · 환경 · 종료 코드 · RESULT.
3. registration_counts.txt — p1_verify 등록 138 → 142(+05i · 06i · 55 · 56, 삭제 0), 로컬 실행 81 → 83(+b2_act file/inline, 삭제 0). 12개 시험 항목 708 → 712: 사라진 이름 8개는 모두 같은 자리의 새 문구와 짝이다. 그중 2개(n3b RF-9d '84건 → 87건', eventcond LK-11f '판정 17372회 → 17978회')는 시험 코드는 그대로이고 실제 사건 수가 늘어 출력 문구의 숫자만 바뀌었다.
4. B2G1D_MUTATION_SCOPE.md — B2G-1d 전용 변이가 없는 이유. BGM1 FAIL 46/50(4항목) · BGM12 FAIL 48/50(2항목)이 어디까지 덮는지 설명했는데, 판정기가 실패 이름을 출력하지 않아 이 범위는 실패 수에서 끌어낸 추론이다. 덮지 못하는 것(school · treatment · focus 개별 끔 · B2F 하나 켬)과 함께 발견한 표기 문제(21줄 묶음 제목 '관문 기본 꺼짐')도 적었다. 추가 변이 BGM17~20 과 제목 수정은 **설계안만 있고 실행하지 않았다(승인 대기).**
5. 최종 로그: units_f815d59/(83개 개별 로그, 각 명령 · 환경 · 종료 코드), CI run 48120270359 run48k · p1verify 작업 로그 원문.
6. ci_failed_steps_compare.txt — 작업 로그 389~416줄 원문, 실패 24줄 vs logs/baseline_main_f02ca56/verify_after_creation/failed_steps.txt diff 빈 결과, 05i · 06i 는 실패 목록에 0회, 24건 = 875fb92 목록 18 + 이번에 역사적 비교가 된 6(05e · 05f · 05h · 06e · 06f · 06h).

## 요약
요청한 네 가지를 현재 HEAD 기준 원문으로 냈다. 끈 사본이 활성화 전 게임 코드와 같다는 것은 파일 단위 비교와 종료 코드로, 12개 시험의 변경은 diff 와 항목 이름 전후 목록으로, CI 24건은 기준 목록과의 diff 로 확인할 수 있다. 남은 한계는 B2G-1d 전용 변이가 없다는 것과 묶음 제목 표기 하나이며, 고치는 diff 는 설계안으로만 냈다.

## 실행 환경
- 작성자 로컬: Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88(file:// · inline 따로 기록). 증거 생성 2026-12-09T00:20~00:22Z.
- CI: GitHub Actions ubuntu-24.04 · Node v22.23.4(run 48120270359, checkout f815d59512f244d67cc9aa07e7c25469e68f4a9b).
- 로컬과 CI 는 서로 다른 실행이다. Windows: 미실행.

## 상태
- ChatGPT 1차: 이번 재검수 대기
- Codex: 미요청

## 첨부 목록
- /mnt/project-files/b2/act_qa2/B2_ACT_QA2_EVIDENCE.zip(아래 전부 + 최종 · 최초 · 활성화 전 개별 로그, CI 작업 로그, 시험 diff, 기준 실패 목록, lib_b2_gates.js)
- README.md · offcopy_equiv_f815d59.txt · per_test_f815d59.md · registration_counts.txt · ci_failed_steps_compare.txt · B2G1D_MUTATION_SCOPE.md
