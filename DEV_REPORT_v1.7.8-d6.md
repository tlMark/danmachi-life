# 개발 보고서 — D-6 출신지 능력치 성장 편향 (2026-12-01)

- 설계: `docs/f1d4a/D-ORIGIN_BIAS_r1.md`
- 승인: 사용자 2026-12-01 "D6-1~D6-6는 모두 가로 해주세요!"(DECISION_LOG v39). 설계 r1 §7 에 따라 선택 승인 = 구현 착수.
- **결과가 바뀌는 의도적 변경이다.** 팔나 능력치 변환 공식(convertExcelia)의 가중치 입력이 바뀐다(D6-1 가 = 공식 변경 승인).
  - 48k 전후 통계: §3. 새 기준선 생성 · p1_verify 필수 비교 대상 갱신 · main 병합은 **승인 대기**.
- 커밋
  - 2e6a248: 구현 + 시험(D-2b p1_verify 가 작업 트리를 쓰는 동안 별도 작업 트리에서 만듦)
  - 40a7c7a: 작업 브랜치에 옮긴 같은 커밋(cherry-pick). 코드 · 시험 파일 내용이 2e6a248 과 같다(`git diff --stat 2e6a248 40a7c7a -- data.js events.js script.js core tests index.html style.css` 빈 결과)
- 비교 기준(A): 4893de9(D-2b). 결과가 기준선 8f94cc0 과 32/32 같은 커밋이다.

## 1. 변경

| 파일 | 내용 |
|---|---|
| events.js | `MODS.origins` 6곳에 `bias` 추가: 라키아 힘 1.3 · 내구 1.2, 메렌 기교 1.2 · 민첩 1.1, 극동 기교 1.3, 텔스큐라 힘 1.3 · 민첩 1.2, 엘프의 숲 마력 1.3, 용의 계곡 부근 내구 1.3. 오라리오는 없음. `fx` 는 그대로(D6-4 가). 줄 수 그대로 |
| core/growth.js | `convertExcelia`: 출생지 id 로 `originBias` 를 읽어 `weights = getBias(종족) × getBias(재능) × getBias(출신지)`. 자르기 · 체감 · 상한 · 리아리스는 그대로. 1줄 추가 |
| script.js | 출생 문구 끝에 `originBiasHint(origin.id)`(D6-5 가). 함수는 파일 끝에 추가(앞쪽 줄 번호 불변). 편향(>1) 칸만 적고, 편향이 없으면 빈 문자열. 상태 · 난수 미사용 |
| tests/origin_bias_test.js(새) | OB-1 ~ OB-7, 55건(§2) |
| tests/origin_bias_browser_test.js(새) | 실제 Chromium 출생 문구 확인, file:// · inline |
| tests/lib_d6_approved.js(새) | CV-7 의 승인 변경 되돌림 도구. 승인된 두 곳이 **정확히** 있을 때만 되돌린다 |
| tests/p1_verify.sh | 10_origin_bias_test · 36/37_origin_bias_browser_file/inline 추가(기존 항목 불변) |

- measure/ 의 측정 사본(고정 스냅숏)은 바꾸지 않았다.

### 1.1 의도적 시험 변경

| 시험 | 이전 | 이후 | 이유 |
|---|---|---|---|
| tests/n2_link_test.js CV-7 | convertExcelia 소스 = 406a03b | 승인된 D-6 두 곳이 정확히 있으면(CV-7w) 되돌려 비교. 다른 세 함수는 그대로 | D6-1 가 공식 변경 |
| tests/rng_sites_test.js | `core/growth.js` 난수 위치 102 줄 | 103 줄 | growth.js 1줄 추가. 난수 호출 자체는 그대로(같은 함수 rollAnnualExcelia) |
| tests/canon_d1_test.js CD1d | `MODS.origins.far_east` 전체 = `{fx:{power:2}}` | `fx` 만 비교 | bias 추가. bias 값은 OB-1 이 본다 |
| tests/canon_d2_test.js CD2d | `MODS.origins.unknown` 전체 = `{fx:{power:5}}` | `fx` 만 비교 | 같음 |

- n2_link_test 는 p1_verify 에 등록돼 있지 않다. 406a03b 깨끗한 사본으로 따로 실행했다: CV-7w · CV-7 4건 통과. **S1 3건 실패는 D-6 와 무관한 기존 실패다** — D-6 를 넣지 않은 작업 트리(4893de9)에서도 같은 3건이 같은 값으로 실패한다(72/75). 원인 조사는 이번 범위 밖이다.

## 2. 시험(구현 커밋 2e6a248 작업 트리, 단독 실행)

| 시험 | 결과 | 유형 |
|---|---|---|
| origin_bias_test | PASS 55/55 | OB-1 정적 · OB-2 ~ OB-6 합성 · OB-5d · OB-7 실제 진행 |
| origin_bias_browser_test file:// | PASS 3/3 | 실제 Chromium · 실제 진행 |
| origin_bias_browser_test inline | PASS 3/3 | 실제 Chromium · 실제 진행 |
| 기존 단위 시험 21종(p1_verify regress 목록) | 모두 통과(canon_d1 · canon_d2 는 의도적 시험 변경 뒤) | |
| rng_sites_test · rng_timer_test(lives=20) | 139/139 · 22/22 | |

- 변이 확인(합성): 가중치 식에서 출신지 곱을 빼면 OB-2x · OB-3a · OB-3b 실패(52/55). 극동 편향을 1.4 로 바꾸면 OB-1b 실패(54/55). 확인 뒤 되돌렸다.
- OB-7 참고: 25생애 가운데 8생애는 생애 끝 거주지가 출생지와 달랐고, 편향은 출생지 기준 그대로였다.

## 3. 48,000생애 전후 비교(의도적 변경)

- 표 전체: `logs/v178_d6/48k/cmp48k_d6.md`. A = 4893de9, B = 2e6a248, 16구성 × 3,000.
- 유효성: 분석 사본 lifeDigest = 같은 커밋 깨끗한 사본 A 16/16 · B 16/16, 종료 코드 0 16/16 · 16/16. 깨끗한 B 산출물 32개는 기준선 8f94cc0 과 0/32 같다(예상대로 결과가 바뀜).

| 항목 | A | B | 차이 |
|---|---|---|---|
| 팔나를 받은 생애 | 54.87% | 54.67% | −0.20%p |
| 팔나 생애 중 최고 Lv.2 이상 | 30.15% | 30.83% | +0.68%p |
| 첫 Lv.2 평균 나이 | 31.07 | 30.86 | −0.22 |
| 평균 실제 나이 · 육체 나이(생애 끝) | 86.65 · 67.87 | 86.53 · 67.89 | −0.12 · +0.02 |
| 사건 · 체력 사망 | 1,032 · 3,489 | 1,067 · 3,436 | +35 · −53 |
| 자연사 | 43,479 | 43,497 | +18 |
| **팔나 없는데 능력치 > 0 인 생애** | 0 | 0 | 비모험자 영향 없음 |

- 출신지별 편향 칸 평균(팔나 생애, 생애 끝): 라키아 힘 392.5 → 449.7, 메렌 기교 393.0 → 428.2, 극동 기교 407.6 → 473.0, 텔스큐라 힘 368.4 → 426.9 · 민첩 349.7 → 379.6, 엘프의 숲 마력 416.4 → 478.8, 용의 계곡 부근 내구 310.9 → 379.2. 오라리오는 모든 칸이 ±4 안(편향 없음).
- 출신지별 "팔나 중 Lv.2+" 변화: 오라리오 +0.20 · 라키아 +0.06 · 메렌 +2.91 · 극동 +1.81 · 텔스큐라 +0.12 · 엘프의 숲 −1.52 · 용의 계곡 부근 −5.56(%p).
- **설계 §6 판정 기준(±3%p, 게임 고유) 초과 1곳: 용의 계곡 부근(unknown) −5.56%p.**
  - 표본: 48,000생애 가운데 A 60 · B 59생애, 팔나 생애 36 정도. Lv.2+ 는 A 12 → B 10생애다. 1~2생애 차이가 5%p 로 보이는 작은 표본이다.
  - 편향 방향(내구 1.3)은 의도대로 나타났다(내구 310.9 → 379.2).
  - 판단: **표본 잡음으로 보고 수치는 바꾸지 않는다.** 크기를 줄일지는 사용자 판단으로 넘긴다(결정 요청).
- 독립성: 팔나 비율의 출신지별 변화는 −1.13 ~ +0.92%p 다. 편향은 팔나 수령 경로를 건드리지 않는다(convertExcelia 는 팔나 뒤에만 작동). 변화는 같은 시드에서 생애 흐름이 갈라진 결과다.

## 4. 회귀(p1_verify, 40a7c7a 작업 트리)

- 기록: `logs/v178_d6/p1_verify/`. 등록 66, 기록 실패 0, 실패 14.
- **실패 14 = 역사적 비교 12 + 필수 05b · 06b.**
  - 05b(tr 바이트 비교): **실패.** 03_tr_777 이 기준선 8f94cc0 과 8번째 줄부터 다르다.
  - 06b(lifeDigest 10/10 비교): **실패, 동일 0/10.** 10구성 모두 exit 0 · completed 3000 · inv=true 이지만 lifeDigest · rngCallDigest 가 기준선과 다르다.
  - 결과가 바뀌는 변경이라 예상한 실패다. **통과로 적지 않는다.** 새 기준선은 사용자 승인 뒤에 만든다.
- tr 시드 20261104 · 777: 각각 completed 3000, exit 0, invariantFailures [], invalidPartnerStates 0(**완주 확인. 기준선 일치는 아님**).
- 통과: 10_origin_bias_test · 10_canon_d1_test · 10_canon_d2_test · 10_a34_text_test, Chromium 36/37 origin_bias file:// · inline, 22/23 a34 file:// · inline 각각 exit 0. 나머지 등록 항목도 위 14건 말고는 모두 exit 0.

## 5. 미실행

- 새 기준선 생성(승인 대기).
- Windows · 다른 Node 판.
- 수동 플레이(출생 문구 육안 확인은 Chromium 시험으로만 했다).
- Codex.
- main 병합(승인 대기).

## 6. 승인 뒤 처리(2026-12-02, DECISION_LOG v40)

- 사용자 결정(ChatGPT 1차 QA 통과 뒤): 새 기준선 생성 · 용의 계곡 부근 내구 1.3 유지 · D-2 · D-2b · D-6 main 병합 · Windows · Node v20 · v24 · v26 재검증.
- **예외 판단 기록**: 용의 계곡 부근 −5.56%p 는 설계 §6 기준(±3%p) 초과다. 통과로 보지 않는다. 소표본(약 60생애 · 팔나 약 36)에 따라 내구 1.3 을 유지하는 예외 판단이며, 후속 시드 · 표본에서 다시 확인한다.

| 단계 | 결과 | 기록 |
|---|---|---|
| 새 기준선 | `logs/baseline_main_40a7c7a`(git archive 40a7c7a). 재현: tr 두 시드 = 40a7c7a p1_verify 바이트 동일, digest10 10/10, 48k 32/32(2e6a248 깨끗한 사본) | PROVENANCE.txt · SHA256SUMS |
| p1_verify(생성 직후) | 등록 68, 기록 실패 0. **필수 05c · 06c 통과**(tr 바이트 동일, lifeDigest 10/10). 실패 14 = 역사적 비교만(05b · 06b 포함) | `logs/baseline_main_40a7c7a/verify_after_creation/` |
| 중단 기록 | 컨테이너 재시작 2회로 중단된 p1_verify 부분 기록 2개 보존, 판정 안 함 | `verify_interrupted_restart` · `verify_interrupted_restart2` |
| main 병합 | ba2ae64 → 2559969(fast-forward) | |
| Windows 8회차 | crlf false · true 모두 success, tr 두 시드 기준선 40a7c7a 와 바이트 동일 | DEV_REPORT_windows §15 |
| Node v20 · v24 · v26 | 각 38/38 exit 0, tr 두 시드 바이트 동일 | DEV_REPORT_node_compat §5 |

- 여전히 미실행: 수동 플레이 · Codex · Windows 의 다른 Node 판.
