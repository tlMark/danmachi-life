# 개발 보고서 — CANON D-1 극동 설명 문구 정정 (2026-12-01)

- 승인: 사용자 2026-12-01(DECISION_LOG v36) "D-1 … 권장에 위키 정보 참고해서 진행"
- 근거: 원작 고증 감사 A4 충돌 항목 far_east. U-4(사용자 제시 "섬나라가 맞다") · 작가 발언(근거 규칙 R-1).
- 커밋: 1ea2d2b(데이터 + 새 시험), a34 의도적 시험 변경 커밋, 기록 커밋
- **결과 불변 변경**이다. 표시 문구만 바꿨다.

## 1. 변경

| 파일 | 내용 |
|---|---|
| data.js | far_east.desc "오라리오에서 아득히 먼 동쪽, 독자적인 문화와 기술이 발달한 미지의 땅." → "오라리오에서 바다 건너 아득히 먼 동쪽의 섬나라. 조정 아래 독자적인 문화와 기술이 발달했다." id · 이름 · 가중치 · 보정은 그대로다 |
| tests/canon_d1_test.js | 새 정적 시험 5건. 새 문구, 출신지 7개 id · 가중치 · 순서, 극동 보정, 비경 미변경(D-2 보류)을 확인한다. p1_verify 10 에 등록했다 |
| tests/lib_canon_d1_approved.js · tests/a34_text_test.js | **의도적 시험 변경**: a34 A34-T2b 는 gachaData 가 기준(2a11d7f)과 승인된 1값만 다른지 본다. 승인된 극동 설명이 **승인 값과 정확히 같을 때만** 되돌려 비교한다. 승인 값 일치 검사 A34-T2w 를 추가했다 |

- measure/ 의 측정 사본(고정 스냅숏)은 바꾸지 않았다.

## 2. 결과 불변 실측

| 항목 | 결과 |
|---|---|
| tr 시드 20261104 · 777 | 기준선 8f94cc0 과 바이트 동일 |
| 48k(깨끗한 git archive 1ea2d2b 사본) | 16구성 exit 0, 산출물 32개 SHA 가 기준선과 **32/32 같음**(`logs/v178_canon_d1/48k/`) |
| p1_verify 1회차(a34 시험 변경 전) | 등록 62, 기록 실패 0, 실패 13 = 역사적 비교 12 + a34_text_test 1. a34 실패는 위 의도적 시험 변경의 원인이다. 보존: `logs/v178_canon_d1/p1_verify_run1_before_a34fix/` |
| p1_verify 2회차(a34 시험 변경 뒤) | 등록 62, 기록 실패 0, 실패 12 = 역사적 비교 12 만(§3) |

## 3. p1_verify 2회차

- 보존: `logs/v178_canon_d1/p1_verify/`(step_status.txt · failed_steps.txt · logs/)
- 등록 62 단계, 기록 실패 0, FAILED_STEPS 12.
- 실패 12 는 모두 설계상 실패하는 역사적 비교다: 05 · 05a · 05g · 05m · 05n · 05p · 06 · 06a · 06g · 06m · 06n · 06p.
- 필수 비교(기준선 8f94cc0)
  - 05b_p8n4c_byte_compare: exit 0(tr 바이트 동일)
  - 06b_digest10_strict_p8n4c: exit 0, "동일 10/10, 문제 0건"
- 이번 변경 관련
  - 10_a34_text_test: PASS 17/17
  - 10_canon_d1_test: PASS 5/5
  - 22 · 23 a34 Chromium file:// · inline: 각각 exit 0
  - 10_n4b_test · 34 · 35 N4B Chromium file:// · inline: 각각 exit 0
- 판정: 1회차의 a34 실패 1건은 의도적 시험 변경으로 해소됐고, 새 실패는 없다.

## 4. 미실행

- Windows · 다른 Node 판(이번 문구 변경 커밋).
- 수동 플레이.
- Codex.
- main 병합(승인 대기).
