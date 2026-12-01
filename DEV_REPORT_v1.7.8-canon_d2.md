# 개발 보고서 — CANON D-2 가 · D-2b 가 비경 출신지 정정 (2026-12-01)

- 승인: 사용자 2026-12-01
  - D-2 가(DECISION_LOG v37) "D-2는 가안으로"
  - D-2b 가(v38) "D-2b는 가안으로" — 설명을 사용자 제시 U-6(용의 계곡 앞 장벽 · 감시자)에 맞춤
- 함께 처리한 사용자 결정
  - D-1 main 병합: main ba2ae64(fast-forward). 병합 전 main 63215f8.
  - 비경 조사 · D-5 원문 확인 · 자료 조사는 Gemini 에 의뢰한다: `docs/canon/GEMINI_RESEARCH_REQUEST_r1.md`
- 커밋: 98ed7f2(D-2 데이터 + 시험), 4893de9(D-2b 설명 + 승인 도우미 값), 기록 커밋
- **실측 대상은 최종 커밋 4893de9 다.** 98ed7f2 의 48k(32/32 동일)는 보존만 하고(§2.1), p1_verify 는 D-2b 결정으로 중단했다(`logs/v178_canon_d2/p1_verify_interrupted_98ed7f2/`, 결과 아님)
- **결과 불변 변경을 목표로 했다.** 표시 문구(이름 · 설명)만 바꿨다. 결과 불변 여부는 §2 의 실측으로 판정한다.

## 1. 변경

| 파일 | 내용 |
|---|---|
| data.js | origins `unknown`: 이름 "비경" → "용의 계곡 부근". 설명 "용이나 정령들이 숨어 산다고 전해지는, 세계 지도의 공백 지대." → (D-2b 최종) "용의 계곡을 가로막은 거대한 장벽 너머, 대륙 북쪽 끝의 변경. 이변을 지켜보는 이들만이 드물게 산다." id · 가중치 1 · 순서는 그대로다 |
| tests/canon_d2_test.js(새) | 정적 6건(CD2a~f): 새 이름 · 설명, id · 가중치 · 위치, 보정 { power: 5 }, REGION_IDS 유지, 옛 이름 미잔존. **합성** 변이 10건(CD2M1~10): 승인 도우미 D-1 · D-2 가 다른 출신지 · 다른 필드 · 1글자 차이 · 일부 일치 · 승인 값 밖 필드 변경을 가리지 않는지 확인한다(ChatGPT QA 참고 1). p1_verify 10 에 등록했다 |
| tests/lib_canon_d2_approved.js(새) | D-2 승인 값 확인 · 되돌림 도구. 이름과 설명이 **둘 다** 승인 값과 정확히 같을 때만 되돌린다 |
| tests/a34_text_test.js | **의도적 시험 변경**: A34-T2b 비교 전에 D-2 승인 2값도 되돌린다. 승인 값 일치 검사 A34-T2x 를 추가했다(17 → 18건) |
| tests/canon_d1_test.js | **의도적 시험 변경**: CD1e 는 D-2 보류 중 "비경 미변경"을 봤다. 이제 "D-2 승인 값 외에는 미변경"(d2Ok)을 본다 |
| tests/p1_verify.sh | 10_canon_d2_test 추가(기존 항목은 바꾸지 않음) |

- measure/ 의 측정 사본(고정 스냅숏)은 바꾸지 않았다.
- ChatGPT QA 참고 2(지역 id 기대값): id 를 바꾸지 않아 해당 없다. tests/p4_test.js · tests/region_p3_test.js 는 각각 PASS 167/167(로컬 단독 실행).

### 1.1 시험이 실제로 잡는지(변이 확인, 합성)

- data.js 의 unknown 가중치를 임시로 1 → 2 로 바꾸고 실행했다(되돌림 확인 뒤 커밋하지 않음).
  - canon_d2_test FAIL 15/16 · a34_text_test FAIL 17/18 · canon_d1_test FAIL 4/5 → 세 시험 모두 잡았다.

## 2. 결과 불변 실측

| 항목 | 결과 |
|---|---|
| tr 시드 20261104 · 777(4893de9) | 기준선 8f94cc0 과 바이트 동일(p1_verify 05b_p8n4c_byte_compare exit 0) |
| 48k(깨끗한 git archive 4893de9 사본) | 16구성 exit 0, 산출물 32개 SHA 가 기준선 8f94cc0 과 **32/32 같음**(`logs/v178_canon_d2/48k_4893de9/`) |
| p1_verify(4893de9, 작업 트리 내용 = 4893de9 + 문서 · 기록만) | 등록 63, 기록 실패 0, 실패 12 = 역사적 비교 12 만. 필수 05b · 06b(lifeDigest 10/10) 통과. 10_canon_d1 · 10_canon_d2 · 10_a34_text · 10_n4b 통과, Chromium a34 · n4b file:// · inline 각각 exit 0(`logs/v178_canon_d2/p1_verify/`) |

### 2.1 중간 커밋 98ed7f2 기록(보존)

- 48k(깨끗한 사본): 16구성 exit 0, 산출물 32개 SHA 가 기준선 8f94cc0 과 32/32 같음(`logs/v178_canon_d2/48k/`)
- p1_verify: D-2b 결정으로 중단. 부분 기록만 있고 판정하지 않는다

## 3. 미실행

- Windows · 다른 Node 판(이번 커밋).
- 수동 플레이(시작 화면 · 출생 문구 육안 확인).
- Codex.
- D-2 · D-2b main 병합(승인 대기).
- Gemini 조사(의뢰서만 작성, 회신 대기).
