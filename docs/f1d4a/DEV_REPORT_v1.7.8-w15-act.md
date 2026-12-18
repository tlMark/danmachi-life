# 개발 보고서 v1.7.8-w15-act — W15 1·2단계 활성화 · 기준선 갱신

- 작성: Claude(주 개발자) · 2026-12-18
- 승인 근거: 루카 결정 카드 2026-12-18 01:34Z "1·2단계 함께 켜고 기준선 갱신"(ChatGPT W15 QA1 재검수 1차 통과 01:31Z 뒤). 설계 · 관문 끈 구현 승인은 2026-12-17(LT-1 · 2단계 카드). main 병합 · Pages 배포는 따로 묻는다.
- 작업 브랜치 claude/project-thread-o4ojy3, 기준 main c895218. 이전 기준선 logs/baseline_main_3d82f63.
- 커밋: 602675e 활성화 · 문구 · 생명표 · 시험 · b4fa471 기준선 경로 · 41eadc4 생성 스크립트 · cd615a3 새 기준선 · CI 실행
- 검수 상태: ChatGPT 1차 미제출(이 보고서와 함께) · Codex 미요청(루카 결정: 다음 Codex 는 구현률 100% 때).

## 1. 변경 내용(게임 코드 = script.js 의 W15 블록만)
- 관문: `W15_GATES = { record: true, narrative: true, table: true, hazard: true }`(이전 모두 false).
- W15-4 문구: high_excelia 성공 결과(hp −30)로 죽을 때 사인이 "불가능을 가능으로 바꾸며 엄청난 위업을 달성했다! 끝내 상처를 이겨 내지 못했다."로 어긋났다(12k 38건). 새 문구 "불가능을 가능으로 바꾸며 엄청난 위업을 달성했지만, 온몸에 깊은 상처가 남았다."(게임 문구). `W15_TEXT_FIX` 로 hazard 관문 안(applyW15Hazard)에서만 적용, 이전 문구가 예상과 다르면 예외. 효과 · 확률 그대로. 사인 문구라 digest 가 바뀐다(의도적).
- 생명표 자료(W15_TABLE_DATA): 켠 판(4개 켬 + 문구 수정) physical 4시드 × 3,000생애로 다시 만듦. 화면 표시 전용(결과에 쓰이지 않음 — 생성 뒤에도 physical lifeDigest 4개가 생성 전 12k 와 같음).
- 등급: 새 사건 · 보정 숫자 · 문구 · 생명표 모두 게임 고유 규칙 / 게임 고유 통계(원작 근거 없음, 루카 2026-12-17 "게임 오리진으로").

## 2. 의도적 시험 변경
| 시험 | 바뀐 점 | 이유 |
|---|---|---|
| w15_test | W15-0a 기대 = 모두 켬, '꺼짐' 비교(W15-1 · W15-2 A · W15-6a)는 관문 4개 false 격리 사본, W15-7 새(문구 수정 3항목) | 활성화 |
| w15_browser_test | W15B-0 은 끈 사본, W15B-0d 새(디스크 켬: 사망 칸 · '사망 · 생명표' 탭) | 활성화 |
| w15_hazard_qa1_test | QA-0a 기대 = 모두 켬, QA-1 · 3 · 4 · 5 의 '꺼짐'은 OFFP(관문 4개 false 사본) | 활성화(BASE c895218 대조는 그대로 끈 사본으로) |
| w15_hazard_browser_test | HB-0 은 끈 사본 | 활성화 |
| sc18_off_evidence | LATER_OFF 에 W15 끈 패치 추가 | BASE(1f6c609)는 W15 없음 |
| .github/long-run-extra.sh | 주석: W15 를 정하지 않은 측정 변형은 끔(이전 구성 유지), w15h = 새 디스크 구성 | 디스크 기본값 켬 |
| 새 도구 tests/lib_w15_gates.js | W15_OFF(관문 4개 false 격리 사본 패치) | lib_falnai0_gates 와 같은 방식 |
| p1_verify · 워크플로 | 05r_w15_byte_compare · 06r_digest10_strict_w15, 기준선 경로 602675e | 새 기준선 |
| engine_p2 E2-3 · PF-14a · eventcond LK-11a/c · sync_2i §8 · b2_act B2A-0 · b2f_act B2FA-0 · sc18_act SCA-1a/1b/2 | 사건 수 111 → 112 | w15_irregular 1건(applyW15Hazard 가 1회 등록) |
| p4 FA-T2a/d(+ FA-T2a4 새) · engine_p2 EN-12c | 던전 사건 20 → 21 | w15_irregular(모험자 · 팔나 · canEnterDungeon · dungeonReach) |
| n3a RF-17a · n3b RF-9b · a34 A34-T2 · feat_p5 FD-6 승인 표 | 이전 판 대조 사본에 W15_OFF 추가 | 이전 판에는 W15 사건 · 문구 수정 없음 |
| feat_p5 FD-6h | 켠 상태 추가 지급에 w15_irregular[1].ok=1 | D-W15B r2 승인 설계('맞서 싸운다' 성공 feat 1). 위업 구조 · 공식 불변 |
| u1_layout · u2_panel · u2_temperament · u3_log 기본 시드 | 7 → 9 | 시드 7 은 켠 뒤 20세에 이레귤러(w15_irregular)로 사망 → 22세 진행 화면 시험 불성립. 끈 사본에서는 시드 7 그대로 통과(u2_temperament 27/27 확인). 판정 기준 그대로 |
| u4_screens U4-11 | 칸 순서 비교에서 사망 기록 칸(w15-death) 허용 · 인생 지도 바로 앞 확인 | 1단계 화면 칸 추가 |

## 3. 새 기준선 logs/baseline_main_602675e
- tr_20261104 · tr_777: exit=0 · completed 3000 · allInvariantsPassed true. lifeDigest 20261104 = 1223938537(이전 572763284) · 777 = 632278167(이전 371859019).
- digest10: 3d82f63 와 0/10 같음(의도적), 10구성 모두 exit 0 · inv true · exc 0.
- 48k: 16구성 exit 0 · allInvariantsPassed true.
- 끈 사본(602675e + W15 4개 false): tr 두 시드가 3d82f63 기준선과 바이트 동일 → 관문 말고 바뀐 것 없음.
- 예상 실패 36 = 3d82f63 의 34 + 05q · 06q(이제 역사적 비교). 새 05r · 06r 통과 예상.
- 생성: 깨끗한 git archive 사본 두 개(mkbase_602675e.sh). 앞선 두 번은 클라우드 환경 재시작으로 끊겨 다시 실행(03:11Z ~ 03:46Z).

## 4. 로컬 시험(작성자 실행)
- w15_test 41/41 · w15_hazard_qa1_test 32/32(BASE c895218) · w15_browser file 11/11 · inline 11/11 · w15_hazard_browser file 7/7 · inline 7/7 · sc18_off_evidence 5/5(BASE 1f6c609).
- 12k(physical 4시드, 켬): 옛 성공 문구 사망 0 · 새 문구 사망 45 · 모험자 천수 아닌 사망 30.10% · 불변식 4/4.
- 회귀 64개(regress9 목록) 모두 exit 0 · 변이 · 난수 28개 모두 exit 0(p3n1_gates_mutation 은 작성자 시간 제한 900초에 걸려 제한 없이 다시 실행, 17/17) — logs/v178_w15/act/local/RESULT.txt.
- 브라우저(실패 반영분): b2_act 6/6 · b2f_act 10/10 · u1 65/65 · u2 27/27 · u2 기질 27/27 · u3 40/40 · u4 30/30 · s14 16/16 · sc18_act 12/12 — file · inline 모두.
- 첫 CI(cd615a3)에서 의도적 변경 없이 깨진 시험 = Windows 20단계 · p1_verify 신규 24건 → 모두 사건 수 · 이전 판 대조 · 시드 · 칸 순서 문제(§2), 게임 코드 수정 없음.
- p1_verify 전체: 로컬 미실행(환경 재시작으로 백그라운드가 끊겨 CI 로 대신, §6).
- 환경: Ubuntu 24.04.5 LTS · Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88 · 4 vCPU.

## 5. 균형(측정 사본 48k, 켠 상태 = w15h 변형)
- CI measure w15h(e4b2bf2 · 2fffd91, 문구 수정 전 — 문구는 사인 글자만 바꿔 생애 결과 같음): 종료 사유 hp 2,748 → 3,348(+600) · 천수 44,143 → 43,550(−593). 생애 말 직업 모험자 +552 · 은퇴자 −596. 팔나 이력 생애 25,610 → 25,582.
- 12k: 신참(팔나 뒤 0~4년) 던전 사망 비율 7.3% → 26.0%, 모험자 천수 아닌 사망 22.4% → 30.1%, Lv.2+ −1.4%, 비모험자 던전 사망 0.
- 이 CI 의 measure w15h(cd615a3) = 새 디스크 구성이라 깨끗한 사본과 같아야 한다(대조, §6).

## 6. CI

### 6.1 첫 CI (cd615a3)
- run48k 32/32 · 예상 실패 36 목록 일치. p1verify 신규 실패 24(사건 수 111→112 · 던전 20→21 · 이전 판 대조에 W15_OFF 누락 · U 시험 기본 시드 7(20세 이레귤러 사망) · U4 칸 순서 · sc18_act 사건 수). Windows 20단계 실패(같은 원인).
- 전부 시험 쪽 의도적 변경으로 고침(add059b · a29cd7e, 게임 코드 무변경). 요약 logs/v178_w15/act/ci/p1verify_cd615a3_summary.txt.

### 6.2 최종 CI
- Linux run 50244649958 (a29cd7e, ubuntu-24.04): 모든 작업 success.
  - run48k: 기준선 602675e 와 32/32 같음.
  - 측정 matrix: w15h(디스크 켬) = 깨끗한 사본 lifeDigest 16/16 같음, invOk 16, 예외 0.
  - p1verify: 명령 자체는 역사적 비교 36건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 218, 기록 실패 0), 후처리 비교 통과로 CI p1verify 작업 success. 요약 logs/v178_w15/act/ci/p1verify_a29cd7e_summary.txt.
- Windows run 50239616973 (add059b, workflow_dispatch): verify true/false 두 판 success. a29cd7e 의 추가 변경은 sc18_act_browser 사건 수 한 줄(Linux 로 확인).
- 독립 검수: ChatGPT 1차 대기 · Codex 미요청.

## 7. 자기 검토 10항목
1. 승인 범위: 카드 문구(관문 4개 켬 · high_excelia 문구 · 생명표 재생성 · 새 기준선 · ChatGPT 검수) 안. main 병합 · 배포 안 함.
2. 불변식: 은퇴 · 도피 · 부상 판정 불변, 비모험자 던전 노출 0(QA-4, 12k), 팔나 · 능력치 · 레벨업 공식 불변.
3. 결과 변경 분리: 끈 사본 = 이전 기준선 바이트 동일 → 결과 차이는 W15 관문 때문.
4. 등급 표기: 원작 확정 표기 없음(게임 고유).
5. 문구 수정은 사인 글자만 — 효과 · 확률 시험(W15-7b).
6. 생명표는 표시 전용 — 생성 전후 digest 같음.
7. 기존 기준선 · 파일 삭제 · 덮어쓰기 없음.
8. 합성 / 실제 생애 / Chromium 구분 표기.
9. 알려진 잔여: 없음(high_excelia 38건 해결). 관찰: 신참 사망 증가가 플레이 체감에 맞는지는 웹 플레이 의견으로 볼 것.
10. Codex 미요청, ChatGPT 1차 대기.

## 8. ChatGPT 1차 검수 기록
- 2026-12-18 13:23Z 1차 보류(차단 0 · 수정 1 · 참고 2): CI 원본 로그 · 05r/06r 실제 결과 보강 요청 → ae12379 (logs/v178_w15/act/ci/ACT_QA1_CI_EVIDENCE.md, 원본 작업 로그 5개, 같은 커밋 로컬 05r 바이트 동일 · 06r 10/10), f7f7a49 CI 진단 출력 추가.
- 2026-12-18 14:24Z 재검수 1차 통과(차단 0 · 수정 0 · 참고 2): ① 후속 CI run 50306140762 의 새 진단 출력은 아직 별도 확인 안 됨 ② Windows 는 add059b 기준, 그 뒤 한 줄 시험 변경은 Linux 로 확인된 것으로 유지.
- 범위: W15 활성화 1차 검수 통과. main 병합 · Pages 배포는 별도 사용자 승인 전까지 하지 않음. Codex 미요청.

## 9. main 병합 · 배포
- 후속 CI run 50306140762(f7f7a49): 작업 29개 success, p1verify 신규 실패 0(등록 218) · 05r 바이트 동일 · 06r 10/10 원문 확인, run48k 32/32. 근거 logs/v178_w15/act/ci/ACT_QA1_CI_EVIDENCE.md §6.
- 루카 카드(2026-12-18 14:24Z) "후속 CI 확인 뒤 병합" → PR 22 병합 main 91b636a(2026-12-18 19:41Z), Pages 빌드 · 배포 run 50374001417 success(19:42Z). 현 기준선 logs/baseline_main_602675e. Codex 미요청.
