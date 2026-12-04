# 개발 보고서 — P3/N1 묶음 2 · 3 · 4 활성화 v1.7.8-p3n1-act (2026-12-04)

- 기준 커밋: 36813b5(관문 켬) · 6defe44(새 기준선 · p1_verify · CI 설정). 작업 브랜치 `claude/project-thread-14jhlr`.
- 승인 근거: 루카 결정 카드 "2 · 3 · 4 모두 켜기"(2026-12-04) — ChatGPT 1차가 QA1b(a91ab63, 변이 M15 · M16) 수정을 확인하면 묶음 2 · 3 · 4 를 켜고 새 기준선을 만든 뒤 main 병합 PR. ChatGPT 1차 QA1b 확인 2026-12-04("이전 지적 해소").
- 분류: **결과가 바뀌는 의도적 변경**(관문 활성화) + **기준선 갱신**(logs/baseline_main_36813b5). main 병합은 이 보고서 범위 밖이며 루카 확인 뒤 진행한다.

## 1. 바뀐 것

| 파일 | 내용 |
|---|---|
| script.js | `P3N1_GATES` 5개 모두 true(같은 줄 주석에 승인 근거 추가, 줄 수 불변). 그 밖 게임 코드 · 수치 변경 없음 |
| tests/lib_p3n1_approved.js(새) | 현재 관문 줄을 읽어 "모두 끈 사본" 패치를 만드는 공용 도구 |
| tests/p3n1_gates_test.js | 관문 줄을 디스크에서 읽음. G0 은 끈 사본에서, 새 GON 은 기본값(모두 켬)을 확인 · 끈 대조 경로는 `prepOff` |
| tests/p3n1_gates_mutation.js | M11 · M17 = 기본값 하나가 꺼짐(활성화 일부 되돌림)을 잡는지 |
| tests/p3n1_harness_test.js · p3n1_browser_test.js · .github/long-run-extra.sh | 현재 관문 줄을 읽어 치환(long-run-extra 에 `off` 변형 추가) |
| a34 · n3a · n3b · feat_p5(FD-6 · DF) · recruit_2bb(RB-3) | 활성화 전 기준과의 바이트 대조는 끈 사본으로(의도적 시험 변경). feat_p5 FD-6h · recruit_2bb RB-3d 로 켠 상태 차이를 따로 단언 |
| engine_p2 · eventcond · sync_2i | 사건 수 84 → 86 |
| region_p3 HOLD-1 · p4 RD-1 | conscript 조건에 `notFamiliaIn: ['ares']` |
| region_p3 HOLD-2 | tavern · lost_child 를 보류 목록에서 빼고 HOLD-2t · HOLD-2l 단언으로 옮김 |
| b1_text_test B1-T5 · T6 | 강제 후보 ares 입단 시험을 [합성] 위치 rakia 에서(오라리오에서는 C9 필터로 ares 가 빠져 후보가 빔) |
| eventcond LK-S8a | 승인된 적재 시 반영 함수 `applyP3N1Gates` 본문만 검사 제외, 새 LK-S8a2 로 정의 1 · 호출 1 · 가드 확인. **이 실패는 활성화 전부터 있었다**(dc48743 이후, eventcond_test 는 p1_verify 에 등록되지 않아 CI 에 드러나지 않음) |
| logs/baseline_main_36813b5(새) | tr 2시드 · digest10 · 48k 해시 32 + lifeDigest 16 · PROVENANCE · 예상 실패 목록 |
| tests/p1_verify.sh | 05d_p3n1_byte_compare · 06d_digest10_strict_p3n1 추가. 05c · 06c 는 역사적 비교로 남김(재정의 없음) |
| .github/workflows/*.yml | 기준선 경로를 36813b5 로. 측정 matrix 를 [all, off] 로 |

## 2. 승인과 다르거나 승인에 없는 것

- 없음. 관문 값 외 게임 수치 · 문구 변경 없음. 시험 변경은 모두 '의도적 시험 변경' 주석을 달았고 단언을 느슨하게 한 것은 없다(끈 사본 대조 + 켠 상태 추가 단언).

## 3. 자동 관문(실제 실행 결과만)

환경: Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.36(Playwright) · vCPU 4. 작성자 실행.

| 항목 | 결과 |
|---|---|
| 문법 | 바뀐 파일 `node --check` 통과 |
| 단위 · 비교 시험(tests/*_test.js 전부, 로컬) | 수정 뒤 실패 0. 단 n2_link_test 는 기준 사본 인자가 없으면 2건을 "미실행"으로 실패 처리하는 기존 동작(p1_verify 안에서는 인자를 줌) |
| p3n1_gates_test / mutation | 100/100 · 17/17 |
| p3n1_harness_test(실제 하네스) | 16/16 |
| p3n1_browser_test Chromium | file:// 10/10 · inline 10/10 |
| test_runner 3,000생애(777 · 20261104) | 예외 0 · 불변식 통과(기준선 tr 로그) |
| lifeDigest 10구성 | 모두 exit 0 · 불변식 통과(새 기준선 digest10.json) — 결과가 바뀌는 변경이라 옛 기준과 10/10 이 아님(의도) |
| 48k(16구성) | 모두 exit 0 · 불변식 통과 · 예외 0. lifeDigest 16개가 2026-12-03 CI 측정 measure(all)(da2157b 관문 켠 사본) B 열과 16/16 같음 |
| p1_verify 전체 · CI 48k 재현 | **GitHub Actions 실행 중**(6defe44). 결과는 §7 에 추가 |
| Windows | 미실행 |

## 4. 결과 변경 분석(48,000생애, A = 관문 끔 40a7c7a 기준 → B = 관문 켬)

출처: CI measure(all) run 47153617751 / job 144429756712(da2157b 관문 켠 측정 사본 = 36813b5 와 게임 동작 같음, lifeDigest 16/16 일치로 확인).

| 항목 | A | B | 차이 |
|---|---|---|---|
| 불변식 통과 구성 · 예외 | 16 · 0 | 16 · 0 | 0 |
| 입단 아레스 / 카리 | 7,254 / 2,216 | 4,245 / 1,251 | −3,009 / −965 |
| 입단 가네샤 · 헤파이스토스 · 프레이야 · 로키 | 4,253 · 2,911 · 2,013 · 2,010 | 5,112 · 3,628 · 2,452 · 2,387 | +859 · +717 · +439 · +377 |
| 팔나 이력 생애 | 26,242 | 26,193 | −49 |
| 생애 말 모험자 / 병사 | 1,800 / 233 | 2,451 / 161 | +651 / −72 |
| 종료 사유 hp / event / natural | 3,436 / 1,067 / 43,497 | 3,920 / 1,210 / 42,870 | +484 / +143 / −627 |
| tavern / local_tavern 생애 | 46,025 / 0 | 22,176 / 33,921 | −23,849 / +33,921 |
| conscript / ares_mobilization 생애 | 8,686 / 0 | 6,521 / 1,733 | −2,165 / +1,733 |
| soldier_patrol 생애 | 8,082 | 5,158 | −2,924 |
| lost_child 생애 | 46,016 | 45,619 | −397 |

- 해석(작성자 추론): hp 사망 +484 는 오라리오에 있는 사람이 아레스 · 카리 대신 오라리오 모험 파밀리아에 들어가 던전 생애가 늘어난 결과(모험자 +651)로 보인다. 선봉 부상(hp −25)으로 끝난 생애는 실제 하네스에서 0(p3n1_harness_test H1, 하한 hp 26). 체감 난이도가 오르는 부산물이며, 활성화 결정 때 함께 보도록 이전 보고서(b2 §4.2)에도 적었다.
- 고용 종료(C6)는 48k 통계 · lifeDigest 입력에 고용처가 없어 위 표에 나타나지 않는다. 실제 하네스 대조(H2)에서 3,000생애 중 102건.

## 5. 자기 검토 10항목

1. **활성화 범위**: 관문 줄 값만 바꿈. 같은 줄 주석에 근거를 적어 줄 번호 고정 시험(rng_sites 139/139)이 그대로다. 되돌리기는 이 한 줄.
2. **불변식**: 팔나 · 능력치 5종 · 레벨업 · 사망/은퇴/도피/부상 판정 코드 변경 없음. 은퇴 · 부상은 사망이 아님(H1 선봉 피해 사망 0). 비모험자 던전 노출 변화 없음(새 사건은 지상 영역 복사).
3. **상태 독립**: C6 은 고용처만 지움(직업 · 소속 · 팔나 · 연애 · 가족 불변, C6-3 · H2 생애별 대조).
4. **난수**: 새 Math.random 0. C9 필터는 후보 목록만 줄이고 후보 선택 1회는 그대로(RB-3d: 켠 상태에서도 주 RNG 호출 수 같음).
5. **합성 · 실제 구분**: B1-T5 · T6 의 위치 rakia 는 [합성]. 48k · tr · digest10 · H1/H2 는 실제 생애.
6. **기존 시험 변경**: 16개 파일. 모두 끈 사본 대조 또는 새 수(86) · 새 조건 반영이며 단언 삭제 없음(HOLD-2 의 두 사건은 더 강한 단언으로 옮김).
7. **원작 등급**: 이번 변경에서 새 원작 확정 없음. 수치 · 문구는 v51 승인 그대로(게임 고유).
8. **삭제 · 축약**: 없음. 옛 기준선 폴더 모두 보존.
9. **재현**: `git archive 36813b5 | tar -x` 사본에서 `SIM_SEED=777 node test_runner.js`, `node logs/v178_f1/tools/digest10.js <사본> out.json`, `MAX_PARALLEL=3 node logs/v178_f1/tools/run48k.js <사본> <출력>` → logs/baseline_main_36813b5 와 비교.
10. **남은 위험**: Windows 미실행. 48k 는 Linux 뿐(작성자 실행 + CI). Codex 미요청. 체감 난이도 상승(hp 사망 +484).

## 6. 검수 상태

- ChatGPT 1차: 묶음 2 ~ 4 구현 · QA1 · QA1b 통과. **활성화 커밋 자체(시험 변경 16종 · 기준선)는 미검수** — 이 보고서로 요청.
- Codex: Codex 미요청(구현률 약 90% 시점에 진행하기로 한 결정).
- 남은 승인: main 병합(루카).

## 7. CI 결과(6defe44)

- run 47285921713(ubuntu-24.04 · Node v22.23.4): **run48k 32/32 새 기준선과 같음**(독립 환경 재현) · measure(all) 차이 0 · measure(off) = §4 의 정확한 역방향.
- p1verify: 실패 17 = 예상 역사적 비교 16 + **13_recruit_2bb_mutation**. 05d · 06d 통과.
  - 원인 ① 변이 시험 사본에 새 도구 lib_p3n1_approved.js 를 복사하지 않음(M-RB0 require 오류). ② RB-7d 가 한 번 추첨이라 관문 켠 뒤 M-RB4 를 우연히 놓침.
  - 수정: 사본 목록 추가 · RB-7h(거절 생애 60개 전수) 추가. 로컬 recruit_2bb_test 51/51 · recruit_2bb_mutation 10/10. 다음 CI 결과로 다시 확인(아래).
  - 교훈: 시험이 require 하는 새 파일은 사본을 만드는 변이 시험의 복사 목록도 함께 본다. 로컬 전체 실행에서 이 변이 실패를 보고도(시험 수정 전 결과) 수정 뒤 다시 돌리지 않았다.
- 상세: logs/baseline_main_36813b5/verify_after_creation/CI_CONFIRM.txt
- 재실행 run 47295539132(37c653f, ubuntu-24.04 · Node v22.23.4): **p1verify 성공**(실패 16 = 역사적 비교만, 기준선 실패 목록과 같음) · run48k 32/32 · measure all/off 성공. PR 4 mergeable(clean).
