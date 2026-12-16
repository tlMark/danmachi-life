# 개발 보고서 v1.7.8-w4 — W-4 마법 · 스킬 개별 목록(관문 꺼짐)

- 작성: Claude (Opus 5.5) · 2026-12-15 · 기준 main 2f2ad7d · 커밋 853b5d5(구현) · aeb58ab(p1_verify 등록)
- 설계: docs/f1d4a/D-W4_MAGIC_SKILL_REQUEST_r1.md 권장안 A(목록 · 기록 · 표시만, 새 효과 없음)
- 상태: **관문 W4_GATES.list = false 로 제출**. 활성화는 루카 승인 뒤. Codex 미요청. ChatGPT 1차 미검수.

## 1. 변경 파일
| 파일 | 변경 |
|---|---|
| script.js | 파일 끝에 W-4 블록 추가(기존 줄 무변경) |
| tests/w4_magic_test.js | 신규 22항목(정적 6 · 합성 · 실제 경로 80시드) |
| tests/w4_browser_test.js | 신규, 실제 Chromium 켠 사본 · 끈 사본 |
| tests/u2_panel_browser_test.js · tests/s14_source_browser_test.js | **의도적 시험 변경**: U2-2 · S14-2 "S 대입 없음" 정적 검사 범위를 W-4 표지 앞까지로 한정(파일 끝까지 읽던 범위에 W-4 의 S.w4Known 이 들어와 실패). W-4 의 S 대입은 W4-0f 가 따로 검사(S.w4Known 하나뿐) |
| tests/p1_verify.sh | 10_w4_magic_test · 88/89_w4_browser 등록 |
| docs/f1d4a/D-W4_MAGIC_SKILL_REQUEST_r1.md | 설계 |

## 2. 실행 결과(작성자 실행, Ubuntu 24.04.5 · Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88 · 4 vCPU)
| 명령 | 종료 | 결과 | 종류 |
|---|---|---|---|
| node --check script.js | 0 | OK | 문법 |
| node tests/w4_magic_test.js | 0 | 22/22 | 정적 · 합성 · 실제 경로(Mock DOM) |
| node tests/w4_browser_test.js | 0 | 12/12 file | 실제 Chromium |
| BROWSER_LOAD=inline node tests/w4_browser_test.js | 0 | 12/12 inline | 실제 Chromium |
| node tests/rng_sites_test.js | 0 | 140/140 | 정적 |
| node tests/w2_luck_test.js | 0 | 27/27 | — |
| node tests/sc18_qa1_test.js | 0 | 24/24 | — |
| u2_panel_browser_test file / inline | 0 / 0 | 27/27 · 27/27 | 실제 Chromium(수정 전 1건 실패 → 범위 조정 뒤 통과) |
| s14_source_browser_test file / inline | 0 / 0 | 16/16 · 16/16 | 실제 Chromium(같음) |
| 켠 사본 test_runner 3,000생애 × 20261104 · 777 | — | 기준선 3d82f63 과 cmp 동일 | 실제 생애 |
| 켠 사본 48k | — | 32/32 해시 동일 | 실제 생애 |
| 끈 상태(디스크) | — | 블록이 감싸지 않으므로 기준선 그대로(CI 05q · 06q 로 확인 예정) | — |
| p1_verify 전체 | — | **CI 진행 중**(linux run 49541580669 · windows run 49541583703) | — |

lifeDigest 10/10: 켠 사본 3,000생애 바이트 동일이 digest 입력을 포함하므로 같음(CI 06q 에서 디스크판 재확인 예정).

## 3. 10항목 자기 검토
1. 요구 충족: W7 의 빠진 요소(개별 목록)를 기록 · 시트 · 끝 화면에 연결. 실제 게임 흐름 연결은 켠 사본 Chromium 생애로 확인.
2. 결과 불변: 켠 사본 48k 32/32 · tr 두 시드 바이트 동일. 주 난수 호출 0(lineageSeed 해시).
3. 관문: 꺼짐 제출, 꺼지면 함수 감싸기 자체를 안 함(W4-0e).
4. 불변식: 팔나 · 능력치 · 레벨업 · 사망 판정 무변경. 비모험자 던전 사건 노출 없음(목록은 팔나 받은 생애만).
5. 상태 독립성: 파밀리아 · 직업 · 가족 · 연애 상태 무변경. S 쓰기는 S.w4Known 하나(켜짐에서만).
6. 원작 표기: 이름 전부 게임 고유. 마법 3칸은 **미확인**(권 · 쪽 미제출). 원작 인물 마법 · 스킬 이름 없음(W4-0d).
7. 경계: 팔나 없음 → 목록 없음, 마법 4개 이상 출처 → 3칸에서 자름, 늦은 발현과 마도서 중복 방지, 같은 생애 다시 읽어도 같은 이름.
8. 줄 번호: 파일 끝 블록만 → rng_sites 140/140, 'Math.random' 낱말 없음.
9. 시험 구분: 합성(W4-1) · Mock DOM 실제 경로(W4-3) · 실제 Chromium(file · inline) 분리 기록.
10. 남은 위험: 켠 상태 Windows 미실행(켜기 승인 뒤 측정 사본으로). 기존 시험 2개의 정적 범위를 좁힌 것은 의도적 변경 — 그 묶음들의 원래 대상(U2~#14)은 여전히 검사 범위 안.

## 4. 승인 필요
- W4_GATES.list 켜기(결과 불변이라 기준선 갱신은 없음 — 켠 뒤 05q/06q 가 그대로 통과해야 함).
- main 병합은 따로.

## 5. CI 1회차(aeb58ab) 결과와 수정
- Windows run 49541583703: **실패** — u3_log_browser U3-2 · u4_screens_browser U4-2(file · inline, 두 판 모두). 원인은 U2-2 · S14-2 와 같다(정적 "S 대입 없음" 검사가 파일 끝까지 읽어 W-4 의 S.w4Known 을 잡음). 작성자 로컬 관문에서 u3 · u4 를 돌리지 않아 놓쳤다.
- 수정 2ef5b9e: U3-2 · U4-2 범위도 W-4 표지 앞까지(의도적 시험 변경). 로컬 u3 file/inline 40/40 · u4 file/inline 30/30.
- linux run 49541580669 은 같은 실패가 예상돼 취소(run48k 32/32 · 측정 23 성공은 완료됨). 재실행: linux 49588401902 · windows 49588397358(2ef5b9e) 진행 중.
- **CI 2회차(2ef5b9e)**: linux-verify run 49588401902 — p1verify 명령 자체는 역사적 비교 34건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 204), 후처리 비교 통과로 CI p1verify 작업 성공 · run48k 기준선 3d82f63 와 32/32 같음 · 측정 22 성공. windows-verify run 49588397358 — verify(true) · verify(false) 각 162단계 실패 0. 환경: ubuntu-24.04 · node v22.23.4 / windows runner.

## 6. 활성화(2026-12-16, 커밋 0ecc2e2)
- 승인: 루카 결정 카드 "W-4 마법·스킬 목록을 켤까요?" → "지금 켜기(병합은 따로)"(2026-12-16 02:02:32Z). ChatGPT W-4 1차: 수정 요구 없음(활성화는 별도 승인 필요, Windows 켠 상태는 승인 뒤 확인).
- 변경: script.js W4_GATES.list = true. 기준선 갱신 없음(켠 사본 48k 32/32 · tr 두 시드가 기준선 3d82f63 과 바이트 동일 — §2).
- 의도적 시험 변경: W4-0a · W4B-0 이 디스크 관문 '켜짐'을 기대.
- 로컬(켠 상태): 브라우저 시험 66개 + w4_magic · rng_sites · rng_timer · sc18_qa1 · w3b4 = 71/71 exit 0(logs/v178_w4/act/local/).
- CI: linux 49699679129 · windows 49699677138 진행 중(완료 결과만 덧붙임).
- **CI 1회차(0ecc2e2) 완료**
  - linux-verify run 49699679129 conclusion=**failure**. 실행 환경 ubuntu-24.04 · node v22.23.4 · Linux 7.0.0-1018-aws. 명령 `bash tests/p1_verify.sh`(워크플로 linux-verify.yml p1verify 작업) → FAILED_STEPS 35(등록 204, 기록 실패 0) — 기준선 34 + **85_sc18_off_evidence exit=1**(신규 1). run48k 작업 success: 48k 기준선 3d82f63 와 32/32 같음. 측정 22 작업 success.
  - 원인: sc18_off_evidence 는 CUR(작업 트리)을 W-4 가 없는 BASE(main 1f6c609)와 S 전체 · 화면으로 대조한다. W-4 를 켜면 S.w4Known · 마법 기록 줄이 생겨 E-3 이 15/16 으로 실패(로컬 재현: SC18_BASE_ROOT=1f6c609 사본, exit 1, 4/5). 로컬 71개 묶음에 이 시험이 빠져 있었다.
  - 수정 ae57ec5: tests/lib_w4_gates.js W4_OFF(관문 끈 격리 사본, 팔나 I0 의 FI0_OFF 와 같은 방식)를 CUR · NOBLK 에 함께 적용(의도적 시험 변경). 로컬 재실행 exit 0 · 5/5(logs/v178_w4/act/sc18_off_evidence_fix.log).
  - windows-verify run 49699677138 conclusion=success: windows-2025(windows-2025-vs2026) · node 22.23.4, verify(true) · verify(false) 각 162단계 실패 0. **단, 이 워크플로의 단계 목록에 w4 시험이 없어 Windows 에서 W4_GATES true 디스크 로드 시험은 실행되지 않았다(미실행).** → ae57ec5 에서 C_w4_magic · C_w4_browser_file/inline · C_sc18_branch_browser_file/inline 추가.
- CI 2회차(ae57ec5): linux 49731431325 · windows 49731428926 진행 중.
- **CI 2회차(ae57ec5) 완료 — 둘 다 conclusion=success**
  - linux-verify run 49731431325: ubuntu-24.04 · node v22.23.4 · Linux 7.0.0-1018-aws. p1verify(`bash tests/p1_verify.sh`) 명령 자체는 역사적 비교 34건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 204), 후처리 비교 통과로 CI p1verify 작업 성공(85_sc18_off_evidence 해소). run48k: 기준선 3d82f63 와 32/32 같음. 측정 22 작업 success.
  - windows-verify run 49731428926: windows-2025-vs2026 · node 22.23.4 · Playwright Chromium(Chrome for Testing 153.0.8010.12). verify(true) · verify(false) 각 172단계 실패 0. 그중 **W4_GATES true 디스크 로드**: C_w4_magic exit 0, C_w4_browser_file exit 0, C_w4_browser_inline exit 0(W4B-0 은 디스크 관문 true 를 검사), C_sc18_branch_browser_file · inline exit 0 — 두 판 모두. Windows 워크플로는 통과한 단계의 항목 수를 로그에 남기지 않는다(실패 때만 FAIL 줄 출력) → Windows 는 172단계 성공까지만 기록하고, 개별 항목 수는 미기록(Linux · 로컬과 같다고 추정하지 않음).

## 7. ChatGPT W-4 활성화 1차 최종 통과(2026-12-16 12:21Z)
- 대상 0ecc2e2(활성화) · ae57ec5(CI 보완). 차단 0 · 수정 0 · 참고 1(Windows 개별 항목 수는 미기록, 172단계 성공까지만 기록 — §6 문구 고침).
- 구현률 재판정 때 W-4 를 활성화된 기능으로 반영 가능.
- main: PR 20(main 497e42a, #15 브랜치 경유, 루카 카드 승인)에 W-4 활성화가 들어가 배포됨. 이 브랜치의 ae57ec5(lib_w4_gates · Windows 단계 추가) · 문서 기록 커밋은 main 에 아직 없음 — 다음 병합 때 함께(병합은 루카 승인). sc18_off_evidence.js 는 main 판(LATER_OFF, W-4 · #15 관문 끔)을 따름.
