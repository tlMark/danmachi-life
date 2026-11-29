# 개발 보고서 — N3C · A3 · A4 결과 불변 문구 변경 (2026-11-29)

- 승인: 사용자 2026-11-29(DECISION_LOG v28)
  - N3C-A 가 · N3C-W W-가 · A3 가 · A4 가
  - 세 건 묶음 구현, 구현 착수 승인
  - Windows 워크플로 main 반영
- 설계: `docs/f1d4a/D-N3C_DIVE1_ORDER_r2.md` · `docs/f1d4a/D-A34_TEXT_r1.md`
- 커밋(작업 브랜치 `claude/affectionate-allen-za239g`)
  - 0bc8572: DECISION_LOG v28. main 을 여기까지 fast-forward 했다(아래 §6).
  - e8b996d: 구현 + 의도적 시험 변경 + a34_text_test.
  - c23e6ff: a34_browser_test + 단위·변이 로그.
  - 9b2c790: 48k 기록.
  - 이 보고서 커밋: p1_verify 기록 + 보고서.
- **결과 불변을 실측으로 확인했다**(§3). 기준선은 갱신하지 않았다(갱신 필요 없음).

## 1. 변경 파일

| 파일 | 변경 | 종류 |
|---|---|---|
| events.js | dive1.text "처음으로 던전 상층에 내려갔다." → "던전 상층으로 탐색을 나섰다." | 게임 문구(N3C W-가) |
| events.js | legend_clash.choices[1].label "후방에서 부상자를 구한다" → "쏟아지는 공격 속에서 부상자를 구해 낸다" | 게임 문구(A3 가) |
| events.js | legend_clash.choices[1].text "많은 이를 살렸고 그 일은 오래 기억되었다." → "전장 한복판을 오가며 부상자들을 끌어냈다. 많은 이가 살았고, 그 일은 오래 기억되었다." | 게임 문구(A3 가) |
| data.js | talents "none"(무재능).desc → "팔나를 받아도 타고난 마법이나 스킬이 발현되지 않는 평범한 그릇. 다만 마도서 같은 계기로 뒤늦게 마법을 얻는 길은 남아 있다." | 게임 문구(A4 가) |
| tests/n3a_test.js | RF-17a: 비교 전에 승인 3값만 이전 문구로 되돌림 + 새 값 정확 검사 1건 추가 | **의도적 시험 변경** |
| tests/n3b_test.js | RF-9b: 같은 방식 + 새 값 정확 검사 1건 추가 | **의도적 시험 변경** |
| tests/a34_text_test.js | 새 시험 13건(N3C-1·2, A34-1·2) | 추가 |
| tests/a34_browser_test.js | 새 Chromium 시험 8건(A34-5·N3C-5) | 추가 |
| tests/p1_verify.sh | 10_a34_text_test 등록(주석 1줄 + 목록 2곳) | 추가(기존 항목 불변) |

- 효과, 확률, 조건, 가중치, id, once, w, EVENT_AREA, reachFloor 는 바꾸지 않았다(A34-T2a~h 가 고정).
- A4 문구의 "뒤늦게 마법을 얻는 길"은 게임 내부 find_grimoire 효과(magic_user)를 설명한다. 원작 근거로 쓰지 않는다(원작 대응은 미확인).
- 측정 사본 `measure/base_f639c05`·`measure/measure_src` 는 f639c05 에 고정된 사본이라 바꾸지 않았다.

## 2. 의도적 시험 변경(N3C-6 · A34-6)

- 정적 조사에서 예측한 2건(RF-17a · RF-9b)이 실제로 실패했다. 그 밖의 실패는 없었다.
  - 변경 전 실측: n3a 83/84 · n3b 82/83
  - 실패한 검사: "EVENTS 전체 같음" · "달라진 사건 = 대상 2건 — [dive1, …, legend_clash]"
- 바꾼 방식
  - 이전 커밋과 비교하기 전에 **승인된 3값만** 이전 문구로 되돌린다.
  - 새 값은 승인 문구와 정확히 같은지 따로 검사한다.
  - 그 밖의 비교(cond, 선택지, 효과, 영역)는 그대로다.
- 변경 뒤: n3a 85/85 · n3b 84/84. 검사 1건씩 늘었다.

### 변이 시험(`logs/v178_a34/mutation.log`, 격리 사본 F1_GAME_ROOT, 게임 원본 불변)

| 변이 | a34_text_test | n3a_test | n3b_test |
|---|---|---|---|
| M1 legend_clash[1] fx power 6→7 | FAIL | FAIL | FAIL |
| M2 무재능 weight 400→401 | FAIL | PASS(EVENTS 만 보는 시험이라 예상대로) | PASS(같음) |
| M3 다른 사건(routine) 문구 1글자 | FAIL | FAIL | FAIL |
| M4 새 dive1 문구 마침표 삭제 | FAIL | FAIL | FAIL |
| M5 dive1 을 이전 문구로 되돌림 | FAIL | FAIL | FAIL |

- 다섯 변이 모두 최소 한 시험이 잡는다. data.js 의 무재능 항목은 a34_text_test 가 맡는다.

## 3. 결과 불변 실측(N3C-3·4 · A34-3·4) — 모두 실행함

| 항목 | 결과 | 근거 |
|---|---|---|
| 시드 20261104 · 777 × 3,000 tr | 기준선 `logs/baseline_main_2a11d7f` 와 **바이트 동일** | p1_verify 05n_n3b_byte_compare exit 0 |
| lifeDigest 10구성 | **10/10 동일** | p1_verify 06n_digest10_strict_n3b exit 0 |
| 48,000생애(4시드 × 4모드) 산출물 32개(tr 16 + 생애 기록 16) | 기준선 48k SHA 와 **32/32 일치** | `logs/v178_a34/48k/cmp_vs_baseline_2a11d7f.txt`. e8b996d 의 깨끗한 git archive 사본, MAX_PARALLEL=2 |

- 결론: 결과는 바뀌지 않았다. 48k 결과가 같으므로 전후 통계 차이는 0 이다.
- 기준선 갱신은 필요 없다. 하지도 않았다.

## 4. p1_verify 전체(`logs/v178_a34/p1_verify/`)

- 등록 41개(기존 40 + 10_a34_text_test), 기록 실패 0건.
- 통과한 것
  - 05n · 06n
  - 10_n3a_test 85/85 · 10_n3b_test 84/84 · 10_a34_text_test 13/13
  - 20_browser_file · 21_browser_inline
  - 그 밖 전부
- 실패 8건: 05 · 05g · 05m · 05p · 06 · 06g · 06m · 06p
  - 모두 이전 기준선(F1 · G1 · main 3859123 · P5)과의 비교다.
  - **새 기준선 생성 직후 실패 목록(`logs/baseline_main_2a11d7f/verify_after_creation/failed_steps.txt`)과 같다**(diff 0).
- 실행 경과
  - 첫 실행은 백그라운드 작업 기본 시간 제한(30분)에 걸려 중단됐다. 5단계까지만 끝났다.
  - 같은 커밋으로 처음부터 다시 실행해 끝까지 완료했다. 위 결과는 두 번째 실행이다.

## 5. Chromium 화면 표시(A34-5 · N3C-5)

| 시험 | file:// | inline |
|---|---|---|
| a34_browser_test(새 시험, `logs/v178_a34/browser/`) | **PASS 8/8** | **PASS 8/8** |
| browser_test 24생애(p1_verify 20·21) | exit 0 | exit 0 |

- a34_browser_test 는 **[합성] 표시**다. 시험이 게임 함수(startLife · showEvent)를 직접 불러 해당 문구를 화면에 띄운다. 실제 생애에서 그 문구가 나온 결과가 아니다.
- 확인한 것
  - 출생 줄의 무재능 새 설명
  - dive1 사건 줄과 선택지 2개
  - legend_clash [1] 버튼 라벨. 실제 클릭 뒤 결과 줄도 확인했다.
  - 화면에 이전 문구 0
  - 페이지 오류·console.error 0
- 시험 작성 중 수정 1건
  - 처음에는 [1] 클릭 뒤 power 가 정확히 +6 이라고 기대했다. 실제로는 +3 이었다. 게임의 apply 가 power 에 성장 보정을 적용하기 때문이다(기존 규칙).
  - 기대값을 "feat +1 · bond +6 · power 증가"로 고쳤다.
  - 효과 데이터 `{power:6, feat:1, bond:6}` 자체는 정적 시험 A34-T2f 가 고정한다.
- a34_browser_test 는 p1_verify 에 등록하지 않았다.
  - p1_verify 가 실행 중일 때 그 스크립트를 고치면 bash 실행이 깨질 수 있어서다.
  - 별도로 실행해 기록했다. 다음 작업 때 등록할지는 결정 사항이다.

## 6. Windows 워크플로 main 반영(사용자 승인)

- main 을 348167f 에서 0bc8572 로 fast-forward 했다.
- 그 범위에서 docs·logs·md 밖의 변경은 `.github/workflows/windows-verify.yml` 과 `.github/windows-verify.trigger` 2개뿐이다(게임 파일 변경 0).
- 같은 범위에 설계·기록 문서와 관측 도구(logs/)도 함께 들어갔다. 이력을 직선으로 유지하려고 fast-forward 로 했다.
- **이번 구현 커밋(e8b996d 이후)은 main 에 넣지 않았다.** 병합은 별도 승인 사항이다.

## 7. 불변식

- 팔나, 능력치 5종, 레벨업 공식: 손대지 않았다(문구만).
- 비모험자 던전 노출: 조건이 바뀌지 않았다(A34-T2g · RF-17a cond 비교).
- 사망과 사망 아님의 구분, 상태 독립성, 나이 구분: 관련 코드 변경 0.

## 8. 미실행

- Windows 에서의 이번 구현 실행. main 의 워크플로는 이 구현을 포함하지 않는다.
- 다른 Node 버전.
- 수동 플레이.
- PR · Codex.
- 이번 구현의 main 병합(미승인).
