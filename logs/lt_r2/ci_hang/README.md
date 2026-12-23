# LT-R2 CI p1verify 시간 초과 원인 (2026-12-21)
- CI run 50705340245(b7efcb7) p1verify: 01:08Z 시작 → 06:43Z `timeout 335m` 로 exit 124. 단계 로그는 03:08Z 이후 끊김(p1verify_job156463456128.log).
- 원인(로컬 재현, Linux · Node v22.23.5 · Chromium 158.0.8127.88, 시험마다 600초 제한, 3개 병렬): 게임 파일을 따로 복사해 file:// · inline 으로 여는 시험들이 복사 목록에 새 파일 lt_collect.js 를 넣지 않음.
  - file:// → `Failed to load resource: net::ERR_FILE_NOT_FOUND` 콘솔 오류로 '오류 0' 검사 실패.
  - inline → 사본에 없는 파일을 읽다 ENOENT. p3n1_browser inline · b2_focus_browser inline 은 예외 뒤에도 프로세스가 끝나지 않아 **멈춤**(rc=124) — CI 는 시험별 제한이 없어 전체 제한까지 멈춤.
  - U4-4 는 index.html 을 이전 판과 통째로 비교 → script 한 줄 차이로 실패.
  - 수정 전 로컬: 브라우저 시험 80개 중 22개 실패 · 2개 멈춤(local_browser_before_fix.txt).
- 수정(시험 쪽만, 게임 코드 무변경): tests/lib_lt_r2_approved.js(LT_FILES · stripLtIndex). 복사 목록 33곳에 LT_FILES(있을 때만) 추가, U4-4 는 LT-R2 script 한 줄만 되돌려 비교(의도적 시험 변경, PT-2 와 같은 방식).
- 수정 뒤 로컬: 실패 · 멈춤 23개 재실행 모두 rc=0, 단위 · 변이 89개 중 실패 4개(fsr_g1 · n3a · n3b · a34_text)는 이 환경 얕은 복제로 기준 커밋을 못 읽는 기존 현상(수정 전 CI 에서도 같은 환경 아님), 변이 2개는 600초 제한에 걸려 시간 늘려 재실행(local_after_fix.txt).

## 두 번째 CI(run 50754426025, 653eabf)
- run48k: success — 48k 기준선 602675e 와 32/32 같음.
- p1verify: 4시간 32분에 끝남(시간 초과 없음, 멈춤 해결). FAILED_STEPS 42 · 등록 220 · 기록 실패 0. 기준선 목록(역사적 36)과 차이 = **40_cmp_physical · 41_cmp_off · 42_cmp_cal_newborn(+ bg 3줄) 6줄 신규**.
- 원인: tests/rng_sites_compare.js 의 inline 조립이 index.html 의 script 태그를 게임 파일 9개만 허용하고 그 밖은 'unexpected extra <script src>' 로 거부 → inline 환경 전부 실패(node = file 은 digest · rng · 순서열 모두 같음).
- 수정: 승인된 lt_collect.js 태그 한 개만 같은 자리에 인라인('other' 조각, RNG 지점 표 밖)으로 넣고 그 밖의 추가 태그는 전처럼 오류. 로컬 physical/777 · off/777 100생애: node · file · inline PASS 2/2(ci_653eabf/local_rng_sites_compare_after_fix.log). 3,000생애 전체 비교는 다음 CI.
