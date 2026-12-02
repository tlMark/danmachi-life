# D-9 설계 단계 변경 보고 (2026-12-02)

- 근거: 사용자 결정 "D-9 가안 승인 — 개종 1년 규칙 설계 착수"(설계 · 정적 조사 · 관측 계획만)
- **문서만 추가했다.** 게임 코드 · 데이터 · 시험 · 기준선 변경 없음. 관측 실행 없음.

## 추가 파일

| 파일 | 내용 |
|---|---|
| docs/f1d4a/D-CONVERSION_1Y_r1.md | 설계: 근거 등급, 정적 조사(경로 P-1 ~ P-4 · 전이 기록 · 롤백 범위), 기존 기준선 산출물 읽기(개종 해당 전이 48k 합 690), 정의 · 기록 방식 · 상태별 유지/초기화 · 막혔을 때 동작 · 경계 E-1 ~ E-6, 결정 요청 C1Y-1 ~ C1Y-7 |
| docs/f1d4a/D-CONVERSION_1Y_OBS_PLAN_r1.md | 48k 관측 계획: 읽기 전용 분석 사본, 지표 M-1 ~ M-12, 집계 검사 Q-1 ~ Q-8, 보고 형식 |
| docs/f1d4a/CHANGES_D9_design_r1.md | 이 문서 |

- 기존 파일 수정 없음. diff 는 새 파일 추가뿐이다(`git show --stat` 참고).

## ChatGPT QA 참고 R3(커밋 계보) 확인

- 로컬 `git log --format='%h %p'` 와 GitHub REST(`repos/tlMark/danmachi-life/commits/<sha>` 의 parents)로 확인했다.
  - 079860b 의 부모 = 8e720ce
  - 8e720ce 의 부모 = 297233a
  - 297233a 의 부모 = f6f870d
  - f6f870d 의 부모 = 2559969
- `git merge-base --is-ancestor 8e720ce 079860b` 성공. 계보는 f6f870d → 297233a → 8e720ce → 079860b 로 **직렬**이다. QA 가 본 "079860b 의 부모 = f6f870d"는 GitHub 에서 확인한 값과 다르다(GitHub API 도 8e720ce 를 돌려준다).
- main 은 297233a 이고, 8e720ce · 079860b · 이번 설계 커밋은 작업 브랜치에만 있다.
