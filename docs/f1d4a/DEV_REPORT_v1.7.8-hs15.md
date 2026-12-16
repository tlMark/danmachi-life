# 개발 보고서 v1.7.8-hs15 — #15 무거운 장면 빼기(관문 꺼짐)

- 작성: Claude (Opus 5.5) · 2026-12-16 · 기준 작업 브랜치 eb1c25d(W-4 켜짐 0ecc2e2 위, main 병합 전) · 구현 커밋 8db538f · Windows 시험 등록 9d8fbcc
- 설계: docs/f1d4a/D-HS15_SCENE_SKIP_r1.md(권장안: 사건 6종, 흑룡 습격 제외, 생애 단위 확인란)
- 상태: **관문 HS15_GATES.skip = false 로 제출**. 활성화는 루카 승인 뒤. ChatGPT 1차 미검수. Codex 미요청(다음 Codex 는 구현률 100% 때).
- 결과가 바뀌는 기능: 켜고 확인란을 고른 생애만 바뀐다(의도적 변경). 디스크(꺼짐)는 결과 불변.

## 1. 변경 파일
| 파일 | 변경 |
|---|---|
| script.js | 파일 끝에 #15 블록 추가(W-4 블록 다음). 중간 줄은 nextYear 후보 filter 한 줄에 `if (hs15Skip(e, cs.snap)) return false;` 덧붙임(줄 수 · 줄 번호 불변, 기존 return 줄 바이트 그대로) |
| tests/hs15_skip_test.js | 신규 23항목(정적 7 · 실행 데이터 3 · 합성 7 · Mock DOM 실제 경로 120시드 6) |
| tests/hs15_browser_test.js | 신규, 실제 Chromium(file · inline) 13항목 |
| tests/w4_magic_test.js | **의도적 시험 변경**: W-4 정적 검사 범위(BLK)를 #15 표지 앞까지로 한정(파일 끝까지 읽던 범위에 #15 블록이 들어옴). #15 블록은 HS-0 이 따로 본다 |
| tests/p1_verify.sh | 10_hs15_skip_test · 92/93_hs15_browser 등록(추가 항목) |
| .github/workflows/windows-verify.yml | B_hs15_skip_test · C_hs15_browser file/inline 추가 |
| .github/long-run-extra.sh · linux-verify.yml | 측정 변형 hs(현재 기준선 구성 + 켬 + 모두 고름) · hsg(켬 · 아무도 안 고름) 추가, 통계 사건 목록에 6종 · 흑룡 추가 |
| docs/f1d4a/D-HS15_SCENE_SKIP_r1.md | 설계 |
| logs/v178_hs15/ | 시험 · 측정 로그, 균형 요약 도구 |

## 2. 실행 결과(작성자 실행, Ubuntu 24.04.5 · Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88 · 4 vCPU)
| 명령 | 종료 | 결과 | 종류 |
|---|---|---|---|
| node --check (*.js · core · tests) | 0 | OK | 문법 |
| node tests/hs15_skip_test.js | 0 | 23/23 | 정적 · 합성 · 실제 경로(Mock DOM, 120시드) |
| node tests/hs15_browser_test.js | 0 | 13/13 file | 실제 Chromium · 실제 화면 조작 |
| BROWSER_LOAD=inline node tests/hs15_browser_test.js | 0 | 13/13 inline | 실제 Chromium(저장소 접근 거부 → 메모리 값으로 동작 확인) |
| rng_sites · rng_timer · engine_p2 · n3b · eventcond · w4_magic · b1b_heavy | 0 | 140 · 22 · 639 · 91 · 64 · 22 · 32 | 기존 시험 |
| u2_panel · u3_log · u4_screens · s14_source · b1b 브라우저 file / inline | 0 | 27/27 · 40/40 · 30/30 · 16/16 · 17/17(file) 16/16(inline) | 실제 Chromium(파일 끝 정적 검사 묶음) |
| 디스크(꺼짐) test_runner 3,000생애 × 20261104 · 777 | 0 | 기준선 3d82f63 과 cmp 바이트 동일 | 실제 생애 |
| 디스크(꺼짐) digest10 + digest10_strict(3d82f63 기준) | 0 | STRICT PASS 10/10 | 실제 생애 |
| 디스크(꺼짐) 48k | 0 | 기준선 3d82f63 과 32/32 해시 동일 | 실제 생애 |
| 켬 · 모두 고름 48k × 4표본(난수 0~3칸 밀기) | 0 | §3 | 측정 사본 |
| p1_verify 전체 · CI 48k · 측정 hs/hsg · Windows | — | **CI 진행 중**(§5) | — |

- HS-3(120시드, Mock DOM): 디스크 = filter 줄을 되돌린 이전 코드 120/120 · 켬 · 안 고름 = 꺼짐 120/120(난수 호출 수도 같음) · 꺼짐에서 목록 사건을 겪은 생애 30(징집 · 신체 접촉 · 출정 · 방임 · 의식) · 고름 생애 목록 사건 0 · 결과가 달라진 생애 35.
- Chromium: 디스크로 실제 생애를 진행해 목록 사건을 겪은 시드 6(징집) · 9(신체 접촉)를 찾고, 켠 사본에서 확인란을 켜 같은 시드 → 목록 사건 0 · 결과 화면 안내 · 시드 안내 · 오류 0, 확인란을 끈 채 같은 시드 → 디스크와 결과 같음(file · inline 모두).

## 3. 켬 · 모두 고름 48k(측정 사본, hs15Active 를 '관문이 켜져 있으면 고름'으로 치환)
- 표본: 켬 · 모두 고름 = 작업 브랜치 사본 + HS15 켬 + hs15Active 치환 + 난수 0 ~ 3칸 밀기(startLife 첫머리, 측정 전용) 4개. 꺼짐 = 현재 기준선 3d82f63 구성 + 같은 0 ~ 3칸 밀기 4개(logs/v178_fi0/balance on0 ~ on3 재사용 — W-4 는 결과 불변이라 같은 구성. off0 은 이번 디스크 48k 와 같은 값). 16구성 × 4 모두 exit 0 · allInvariantsPassed 16/16 · 런타임 예외 0.
- 목록 사건을 겪은 생애(48k, 꺼짐 off0 → 켬 4표본): 징집 6,252 → 0 · 아레스 출정 1,650 → 0 · 텔스큐라 의식 3,264 → 0 · 신체 접촉 3,295 → 0 · 방임 704 → 0 · 절망 29 → 0(4표본 모두 0).

| 지표(48k) | 꺼짐 4표본 평균 ± sd | 켬 · 고름 4표본 평균 ± sd | 차이(차이/표준오차) |
|---|---|---|---|
| 팔나 받은 생애 | 25,498.0 ± 116.2 | 26,382.5 ± 123.5 | +884.5 (10.4) |
| 최종 Lv.1 | 18,016.0 ± 79.0 | 19,246.0 ± 165.5 | +1,230.0 (13.4) |
| 최종 Lv.2 이상 | 7,482.0 ± 65.9 | 7,136.5 ± 44.8 | −345.5 (−8.7) |
| 종료 사유 사건(즉사) | 1,134.0 ± 30.8 | 399.8 ± 25.8 | −734.3 (−36.5) |
| 종료 사유 hp | 2,744.8 ± 46.7 | 2,464.8 ± 15.8 | −280.0 (−11.4) |
| 종료 사유 자연사 | 44,121.3 ± 67.7 | 45,135.5 ± 40.1 | +1,014.3 (25.8) |

- 해석(작성자): 모든 지표가 잡음 표본 대비 분명한 효과다(|차이/SE| ≥ 8). 즉사 감소는 대부분 텔스큐라 의식 '정면으로 싸운다' 실패(die)가 사라진 몫, hp 사망 감소는 징집 · 출정 · 의식의 hp 피해가 사라진 몫으로 본다. Lv.2 이상 감소는 의식 성공의 위업(feat) · 징집의 전투력이 사라진 파생 효과로 본다(직접 원인 분해는 미실행).
- 파생 결과(활성화 판단 자료): 최종 직업 병사 116 → 9 ~ 18(징집이 병사 표지의 주된 길), 국경 경비 사건 생애 4,877 → 2,390 ~ 2,442, 흑룡 습격 생애 244 → 209 ~ 230(목록 밖이지만 Lv.6 도달이 줄어 함께 감소).
- 이 수치는 **모든 생애가 고른 극단 측정**이다. 실제 기본값은 꺼짐이라 고르지 않은 생애는 꺼짐과 같다(HS-3b 120시드 · HSB-8 Chromium, CI hsg 48k 대조 §5).
- 산출: logs/v178_hs15/balance/(SUMMARY.txt · p3n1_stats_on0~3 · levels_on0~3 · on0~3_run.out · on0~3_SHA256SUMS.txt), 도구 logs/v178_hs15/tools/hs15_balance_summary.js. 디스크 꺼짐 대조 logs/v178_hs15/off/.

## 4. 10항목 자기 검토
1. 요구 충족: #15 ● 조건(고르면 무거운 장면 사건이 실제로 빠짐 · 범위 확대)을 사건 풀 변경으로 구현하고, 시작 화면 → 생애 → 결과 화면까지 실제 흐름에 연결(Chromium 실제 화면 조작으로 확인).
2. 결과: 디스크(꺼짐)는 기준선과 바이트 동일(48k 32/32 · tr 2시드 · digest10 10/10). 켬 · 안 고름 = 꺼짐(HS-3b · HSB-8, CI hsg). 켬 · 고름만 바뀜(의도적 변경, §3).
3. 관문: 꺼짐 제출. 꺼지면 hs15Skip 첫 줄 false, 확인란 · 감싸기 자체를 만들지 않음(HS-0e · HS-0f · HSB-0).
4. 불변식: 사망 · 은퇴 · 도피 · 부상 판정 규칙, 팔나 · 능력치 · 레벨업 · 위업 무변경(사건이 후보에서 빠질 뿐). 48k 켬 표본 모두 allInvariantsPassed 16/16. 비모험자 던전 노출 무관(던전 사건은 목록에 없음).
5. 상태 독립성: 팔나 · 파밀리아 · 직업 · 가족 · 연애 상태 모델 무변경. 다만 징집이 빠지면 라키아 병사 직업 · 징집 이력이 거의 생기지 않는 등 **파생 결과**가 크다(§3) — 활성화 때 D15-2 로 판단.
6. 원작 표기: 분류와 목록은 **게임 고유 규칙**(원작 설정 아님). 새 원작 사실 주장 없음.
7. 경계: 저장소 접근 거부(inline) → 메모리 값, 다음 생애로 고름이 이어지지 않음(HS-2e), 같은 시드 다시 태어나기는 그때 확인란 값을 다시 읽음(시드 칸 안내), 목록 사건이 그해 조건을 통과했을 때만 '뺀 사건'으로 기록.
8. 줄 번호 · 난수: 중간 줄은 같은 줄 덧붙임 1곳 → rng_sites 140/140. 블록에 Math.random 없음. 추첨 횟수 · 난수 소비 수는 같고 후보 목록만 짧아짐.
9. 시험 구분: 합성(HS-2) · Mock DOM 실제 경로(HS-3, 고름은 격리 사본 치환으로 주입) · 실제 Chromium(file · inline, 확인란 실제 클릭)을 분리 기록.
10. 남은 위험: (a) 흑룡 습격을 넣을지(D15-1), 목록 범위(D15-2)는 루카 결정 필요. (b) 확인란 고름은 공유 카드 · 추모관 기록에는 표시하지 않음(결과 화면 · 시드 칸에만). (c) hs15Skip 은 목록 사건에 한해 match · visibleChoices 를 한 번 더 부름(읽기 전용, 목록 사건에는 floorReach 조건 없음 → 진단 기록 중복 없음). (d) Windows · p1_verify 전체는 CI 결과 전 미확정.

## 5. CI(8db538f · 9d8fbcc)
- windows-verify run 49702731587(9d8fbcc): verify(crlf true) · verify(crlf false) 두 판 모두 성공, 실패 단계 0 — B_hs15_skip_test · C_hs15_browser_file · C_hs15_browser_inline 모두 exit=0.
- linux-verify run 49702698703(8db538f): run48k 성공 — '48k: 기준선 3d82f63 와 32/32 같음'. 측정 hsg(관문만 켬 · 아무도 안 고름) 성공 — compare48k 16구성 모두 lifeDigest 같음 · 3000/3000 순번 동일(= 깨끗한 사본). 측정 hs 성공. **p1verify 실패**: 명령 자체는 역사적 비교 34건 + 85_sc18_off_evidence 로 exit 1, 실패 목록이 기준선과 1건 다름(신규 실패 1 = 85_sc18_off_evidence E-3 'CUR = BASE(1f6c609) S 전체 · 화면 15/16'). 원인은 #15 가 아니라 W-4 활성화(0ecc2e2) — 같은 실패가 W-4 활성화 CI 49699679129 에도 있음. 수정은 §9.

## 6. 승인 필요
- HS15_GATES.skip 켜기(결과가 바뀌는 기능 활성화). 확인란 기본값이 꺼짐이라 켜도 시뮬레이터 · 기준선 생애는 그대로일 것으로 예상(hsg 측정으로 확인) → 기준선 갱신 불필요 예상.
- D15-1(흑룡 습격 포함 여부) · D15-2(목록 범위).
- main 병합은 따로.

## 7. ChatGPT 1차(2026-12-16 04:43Z, 루카 전달)
- 판정: **1차 통과 — 차단 0 · 수정 0**. 관문 false 유지, filter 연결 · S 밖 기록 · 꺼짐 경로 보존 · 판정 로직 무변경 · 게임 고유 분류 · 흑룡 제외 · W-4 정적 범위 분리(의도적 시험 변경) 인정.
- 인정 시험: hs15_skip 23/23 · Chromium file/inline 13/13 · rng_sites 140 · 디스크 48k 32/32 · tr 2시드 · digest10_strict 10/10 · Windows 49702731587 두 판 · Linux run48k · measure hsg/hs.
- 조건: Linux p1verify 는 진행 중 — 전체 Linux CI 완료로 표기하지 않음. 활성화 · main 병합 · Pages 배포는 루카 별도 승인 전 금지.
- QA 권장: D15-1 흑룡 습격 넣지 않음 · D15-2 설계 §2 의 6개 유지. 루카 결정 카드로 질문.

## 8. 활성화(2026-12-16, 커밋 fb714ac)
- 승인: 루카 결정 카드 "#15 무거운 장면 빼기를 어떤 범위로 켤까요?" → "권장대로 켜기(6종, 흑룡 제외)"(2026-12-16 04:47:35Z). D15-1 = 흑룡 습격 넣지 않음, D15-2 = 설계 §2 의 6개 유지. ChatGPT 1차 통과(§7) 뒤.
- 변경: script.js HS15_GATES.skip = true. 기준선 갱신 없음 — 확인란 기본값 꺼짐이라 시뮬레이터 · 기준선 생애는 고르지 않는다(측정 hsg 16구성 lifeDigest 동일 · HS-3b 120시드).
- 의도적 시험 변경: HS-0a · HSB-0 디스크 관문 '켜짐' 기대, pt1 PT1-1 시작 화면 도움말 5 → 6개.
- 로컬(켠 상태): p1_verify 브라우저 시험 66개 + hs15_skip = 67개 통과(pt1 2개는 수정 뒤 재실행), 디스크 tr 2시드 기준선과 cmp 동일(logs/v178_hs15/act/).
- CI: linux 49724053031 · windows 49724050292 진행 중(완료 결과만 덧붙임). 이전 판(8db538f, 꺼짐) p1verify run 49702698703 도 진행 중.
- main 병합 · Pages 배포는 따로 묻는다.
- ChatGPT 활성화 확인(2026-12-16 05:48Z, 루카 전달): 코드 변경 차단 · 수정 0. 기준선 유지 근거(hsg 16구성 · HS-3b · 디스크 켬 tr 2시드 · HS15 23/23)와 PT1-1 5 → 6 의도적 변경 인정. 최종 1차 통과는 CI(linux 49724053031 · windows 49724050292) 완료 결과 기록 뒤 확정 — conclusion · 주요 job · HS15 단계 종료 코드 · 전체 검증 실패 여부를 덧붙일 것. main 병합 · Pages 배포는 별도 승인 전 금지.

## 9. CI 신규 실패 1건(85_sc18_off_evidence) 수정 — 커밋 a74c73a
- 원인: sc18_off_evidence 의 BASE(main 1f6c609)에는 W-4 · #15 코드가 없는데, CUR · NOBLK 사본은 디스크 관문(W-4 켜짐)을 그대로 써서 W-4 기록(S.w4Known · 기록 줄)이 생긴 1시드가 BASE 와 달라짐. W-4 활성화 CI(49699679129, 0ecc2e2)에서 처음 나타났고 #15 꺼짐 판(49702698703)에서도 같음.
- 수정(의도적 시험 변경): CUR · NOBLK 에 W4_GATES.list · HS15_GATES.skip 을 끈 패치를 함께 적용(FI0_OFF 와 같은 방식). 로컬 5/5(logs/v178_hs15/act/local/85_sc18_off_evidence_fix.log). 난수 비교(E-2 · E-4)는 수정 전에도 16/16.
- 재실행: linux-verify 49735567694(a74c73a). fb714ac 판 linux 49724053031 은 같은 실패가 예상돼 취소. windows 49724050292(fb714ac)는 계속 진행(이 시험은 Windows 목록에 없음).

## 10. 활성화 판 CI 최종(2026-12-16 10:30Z 확인)
- **linux-verify 49735567694(a74c73a) — conclusion success.** run48k success: '48k: 기준선 3d82f63 와 32/32 같음'. p1verify success: 명령 자체는 역사적 비교 34건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 207, 기록 실패 0), 후처리 비교 통과('기준선 실패 목록과 같음(역사적 비교만 실패)'). 10_hs15_skip_test · 92/93_hs15_browser · 85_sc18_off_evidence 는 실패 목록에 없음(통과). measure 24개 변형 모두 success — hsg(관문 켬 · 안 고름) 깨끗한 사본과 같음, hs(모두 고름) 목록 사건 0(예: 징집 6,252 → 0 · 의식 3,264 → 0 · 신체 접촉 3,295 → 0).
- **windows-verify 49724050292(fb714ac) — conclusion success.** verify(crlf false) · verify(crlf true) 두 job success, 실패 단계 0. B_hs15_skip_test · C_hs15_browser_file · C_hs15_browser_inline 두 판 모두 exit=0. (pt1 시험과 85_sc18_off_evidence 는 Windows 목록에 없음 — Linux 에서만 실행.)
- 전체 검증 실패 여부: 신규 실패 0. fb714ac linux 49724053031 은 85_sc18_off_evidence 수정 전 판이라 취소(결과 없음).
- 환경: ubuntu-24.04 · node v22.23.4 / windows runner(CI), 작성자 로컬 Ubuntu 24.04.5 · Node v22.23.5 · Chromium 158.0.8127.88.
