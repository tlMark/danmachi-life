# 개발 보고서 — CANON D-2 가 비경 출신지 정정 (2026-12-01)

- 승인: 사용자 2026-12-01(DECISION_LOG v37) "D-2는 가안으로"
- 함께 처리한 사용자 결정
  - D-1 main 병합: main ba2ae64(fast-forward). 병합 전 main 63215f8.
  - 비경 조사 · D-5 원문 확인 · 자료 조사는 Gemini 에 의뢰한다: `docs/canon/GEMINI_RESEARCH_REQUEST_r1.md`
- 커밋: 98ed7f2(데이터 + 시험), 기록 커밋
- **결과 불변 변경을 목표로 했다.** 표시 문구(이름 · 설명)만 바꿨다. 결과 불변 여부는 §2 의 실측으로 판정한다.

## 1. 변경

| 파일 | 내용 |
|---|---|
| data.js | origins `unknown`: 이름 "비경" → "용의 계곡 부근", 설명 "용이나 정령들이 숨어 산다고 전해지는, 세계 지도의 공백 지대." → "세 비경 가운데 하나인 용의 계곡에 가까운, 대륙 북쪽 끝의 변경. 사람이 드물게 사는 땅이다." id · 가중치 1 · 순서는 그대로다 |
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
| tr 시드 20261104 · 777 | (실행 후 채움) |
| 48k(깨끗한 git archive 98ed7f2 사본) | 16구성 exit 0, 산출물 32개(life json 16 · tr 로그 16) SHA 가 기준선 8f94cc0 과 **32/32 같음**(`logs/v178_canon_d2/48k/`) |
| p1_verify | (실행 후 채움) |

## 3. 미실행

- Windows · 다른 Node 판(이번 커밋).
- 수동 플레이(시작 화면 · 출생 문구 육안 확인).
- Codex.
- D-2 main 병합(승인 대기).
- Gemini 조사(의뢰서만 작성, 회신 대기).
