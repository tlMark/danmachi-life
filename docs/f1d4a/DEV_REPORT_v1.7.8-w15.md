# 개발 보고서 v1.7.8-w15 — W15 던전 사망 양상 · 생명표 1단계(관문 꺼짐)

- 작성: Claude (Opus 5.5), 2026-12-17 · 브랜치 `claude/project-thread-o4ojy3` · 기준 main `c895218`(기준선 `logs/baseline_main_3d82f63`)
- 커밋: 81a2651(요청서 · 12k 측정) → 08973eb(1단계 구현 · 시험) → d116154(CI 표지) → e0eaa0f(2단계 요청서 r1) → e4b2bf2(2단계 구현, 관문 꺼짐) → 2fffd91(CI Windows 실패 3건 수정)
- 결정: 루카 결정 카드 2026-12-17 11:27Z LT-1 "1단계 먼저(결과 불변)". LT-2 ~ LT-4 는 권장안(말 없으면 권장안 진행 — 요청서 §5).
- 루카 진술(2026-12-17 11:30Z): 원작 서술 근거(U-10)는 "모르기도 하고 없을 것" → **게임 고유 규칙**으로 둔다. 방향 "사건이 터지면 갈려 나가는 게 젊은 모험자" → 2단계 요청서 방향.
- 상태: 작성자 실행. ChatGPT 1차 미요청(이 보고서와 함께 요청) · Codex 미요청(100% 때 루카 결정).

## 1. 바뀐 것

| 파일 | 내용 |
|---|---|
| `script.js` 파일 끝 | W15 블록: `W15_GATES = { record, narrative, table }` 모두 false. `w15DeathRecord`(분류 · 장소 · 나이 · 몸의 나이 · 최고 레벨 · 팔나 뒤 햇수 · 무리 · 최고 도달 층) · `w15Narrative`(게임 고유 문장) · `W15_TABLE_DATA`(생명표 자료) · `w15Render`(결과 화면 '사망 기록' 칸, 생명표 접이식) · `w15LastRecord`(측정용 읽기). 관문 record 가 켜질 때만 `endLife`(시작 때 S.currentEventId 읽기) · `u4RenderResult`(칸 그리기 · 탭 추가)를 감싼다 |
| `style.css` 끝 | `#w15-death` 칸 모양 |
| `test_runner.js` | `SIM_LIFE_DUMP_W15=1` 일 때만 생애별 기록에 `w15` 필드(측정용, 기본 출력 · 해시 불변) |
| `tests/w15_test.js` · `tests/w15_browser_test.js` | 새 시험(아래 §3) |
| `tests/p1_verify.sh` · `windows-verify.yml` · `linux-verify.yml` · `.github/long-run-extra.sh` | 새 시험 등록(10_w15_test · 96/97_w15_browser), 측정 변형 `w15`(= w14 구성 + W15 켬, 깨끗한 사본과 같아야 함) |
| `tests/w14_gender_test.js` | **의도적 시험 변경**: W14 블록 범위(BLK)를 W15 표지 앞까지로(뒤에 W15 블록이 붙음). hs15_skip_test 가 W14 때 한 것과 같은 방식 |
| `logs/v178_w15/` | 측정 도구(death_profile · make_life_table) · 12k 집계 · 생명표 자료 · 입력 해시 · 로컬 시험 로그 |

## 2. 규칙 등급

- 분류(던전 · 의식 · 흑룡 · 지상 분쟁 · 바다 · 질병 · 전쟁 · 사고 · 천수 · 노쇠) · 장소(상층 · 중층 · 하층 · 심층 · 인조미궁) · 문장 · 무리 셋(모험자로 산 사람 / 팔나만 / 팔나 없음): **게임 고유 규칙**. 장소는 사건 문구에 적힌 층을 옮긴 것.
- 생명표 수치: **게임 고유 통계(모의 결과)**. 화면에 "원작의 통계가 아니며, 기준이 바뀌면 다시 만든다"로 표기.
- 사망 판정(사건 즉사 · 체력 · 노화 · 천수 공식)은 바꾸지 않았다.

## 3. 시험(작성자 실행, Linux 6.18.44 · Ubuntu 24.04.5 · Node v22.23.5 · Chromium 158.0.8127.88)

| 시험 | 결과 | 로그 |
|---|---|---|
| 문법(`node --check` script · test_runner · 새 시험) | 통과 | — |
| `w15_test`(Mock DOM, 60시드 실제 경로 포함) | PASS 30/30, exit 0 | logs/v178_w15/local/w15_test.log |
| `w15_browser_test` file:// | PASS 10/10, exit 0 | logs/v178_w15/local/w15_browser_file.log |
| `w15_browser_test` inline | PASS 10/10, exit 0 | logs/v178_w15/local/w15_browser_inline.log |
| 3,000생애 × 4시드 켬 · 끔 | tr 로그 4쌍 바이트 동일, lifeDigest 4개 모두 기준선 3d82f63 physical 값과 같음, allInvariantsPassed true | logs/v178_w15/local/onoff_12k.txt |
| CI linux-verify · windows-verify | §6 | §6 |

- 합성 주입(W15-3 분류 · 서술, W15-4 자료)과 실제 생애(W15-2 · W15-5 · Chromium)는 시험 이름의 [합성] / [실제 경로] 표기로 나눴다.
- 비모험자 불변식: 60시드 실제 경로에서 던전 분류는 던전 사건 · 팔나 보유자뿐(W15-2c), 12k 켠 사본에서 던전 분류 314건은 모두 '모험자로 산 사람' 무리.

## 4. 12,000생애 측정에서 본 것(켠 사본, 결과는 끈 판과 같음)

- 분류: 천수 11,356 · 던전 314 · 의식 153 · 지상 분쟁 97 · 노쇠 39 · 흑룡 15 · 사고 13 · 바다 7 · 질병 6.
- 던전 사망 314건의 팔나 뒤 햇수: 0~4년 23 · 5~9년 49 · 10~14년 62 · 15~19년 61 · 20년 이상 119 → 신참 때보다 중견 때 많이 죽는다. 루카 방향("사건이 터지면 갈려 나가는 게 젊은 모험자")과 반대 → **2단계 요청서 과제**.
- `high_excelia` 성공 문구 + 사망 38건(요청서 W15-4): 다음 기준선 갱신 때 함께 고친다(LT-4 권장안).

## 5. 자기 검토 10항목

1. 위임 범위: 결과 불변 기록 · 표시만. 사망 판정 · 상태 모델 · 능력치 · 팔나 무변경 — 예.
2. 관문: 모두 꺼짐으로 제출, 꺼짐이면 감싸기 0(W15-1a · W15B-0) — 예.
3. 결과 불변: 켬 · 끔 12k 로그 바이트 동일, 60시드 난수 호출 수 같음, Chromium 2시드 결과 같음 — 예. CI 48k · digest10 은 진행 중.
4. S 쓰기 0 · 난수 0 · S.cause 불변: 정적 검사 W15-0d · 0f, 합성 W15-3f — 예.
5. 비모험자 던전 노출 없음 — 예(§3).
6. 원작 표기: 원작 수치 · 원작 서술 없음, 모두 게임 고유 표기 — 예.
7. 무거운 장면 빼기 켬: 사건 사망 서술을 줄임(W15-3e) — 예.
8. 기존 파일 삭제 · 축약 없음. 기존 함수는 감싸기만, 중간 줄 수정 0(W15-0c) — 예.
9. 의도적 시험 변경 1건(w14_gender_test 범위) 기록 — 예.
10. 남은 것: CI 결과 기입, ChatGPT 1차, 활성화 승인(결과 불변이라 기준선 유지 예정), 구현률 r9 판정, 2단계 요청서.

## 6. CI 결과(GitHub, 작성자가 띄운 실행 — 독립 검수 아님)

| 커밋 | 작업 | 결과 |
|---|---|---|
| d116154 | linux 50042923276 · windows 50042919411 | 취소(e4b2bf2 가 1단계를 포함해 다시 돌림) |
| e4b2bf2 | windows 50049170564 | **실패**: 두 판(autocrlf true · false) 모두 같은 3건 — ① eventcond LK-S8a(2단계가 EVENTS 에 사건을 넣는 코드가 승인 함수 밖) ② s14 S14-3(출처 표에 w15_irregular 없음) ③ w15_browser W15B-1(시험의 켠 사본 저장 줄이 주석에 덮임). → 2fffd91 에서 고침(의도적 시험 변경 2건: LK-S8a9 · W15-0c, 아래 §7) |
| e4b2bf2 | linux 50049174432 | run48k success(깨끗한 48k 해시 = 기준선 3d82f63) · measure w15 success(**48k 1단계 켬 = 깨끗한 사본, 16/16 구성 lifeDigest · 생애별 3000/3000 동일**) · measure w15h success(2단계 켠 사본, §8) · p1verify 는 고친 판을 돌리려고 취소 |
| 2fffd91 | windows 50082001056 | **success** — verify(true) · verify(false) 모두 실패 단계 0(w15_test · w15_browser file/inline · eventcond · s14 browser 포함) |
| 2fffd91 | linux 50082005884 | run48k success · measure w15 success · measure w15h success · p1verify 명령 자체는 역사적 비교 34건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0(등록 213), 후처리 비교 통과로 CI p1verify 작업 success(job 154405012264, 14:57~19:00Z) |

## 7. 의도적 시험 변경(2단계 · CI 수정)

- `tests/eventcond_test.js` LK-S8a9: `applyW15Hazard`(적재 시 1회, w15HazardApplied 가드, 관문 꺼지면 돌아감) 본문만 EVENTS 수정 검사에서 뺀다. B2 · B2F · B2H · W3B4 · SC 와 같은 방식.
- `tests/w15_test.js` W15-0c: W15 블록 밖 w15 낱말 금지에서 #14 출처 표 `w15_irregular` 등급 한 줄만 예외(S14-3 은 소스의 사건 id 전부를 요구).
- `script.js` TEXT_SOURCE_GRADES.events 에 `w15_irregular: ['original', …]` 한 줄(표시 전용, 관문 꺼짐이면 사건이 없어 보이지 않음).

## 8. 2단계(관문 W15_GATES.hazard 꺼짐) — 측정 사본 결과(결과가 바뀌는 변경, 활성화 전)

- 설계: `D-W15B_YOUNG_ADVENTURER_RISK_r2.md`. 루카 결정 카드 "이레귤러 + 신참 보정"(2026-12-17, 말로 답함).
- 12k(로컬, physical 4시드) 2회: 1회차 값은 신참 비율 23.7% · 모험자 천수 아닌 사망 31.75%로 목표 경계 → 2회차(제출 값)로 조정. `logs/v178_w15/hazard/`.

| 지표(12k, 1단계 켠 사본 대비) | 전 | 후 |
|---|---|---|
| 던전 사망 중 팔나 뒤 0 ~ 4년 | 7.3% | 26.0% |
| 모험자로 산 사람의 천수 아닌 사망 | 22.43% | 30.10% |
| 던전 사망 / 이레귤러 3사건 사망 | 314 / 158 | 477 / 297 |
| 비모험자 던전 사망 | 0 | 0 |
| Lv.2 이상 도달 생애 | 1,728 | 1,704(−1.4%) |

- 48k(CI measure w15h, e4b2bf2 · 2fffd91 같은 코드): 16구성 모두 완주 · 런타임 예외 0 · 불변식 16/16. 종료 사유 hp 2,748 → 3,348(+600) · 천수 44,143 → 43,550(−593) · 사건 1,109 → 1,102. 생애 말 직업 모험자 +552 · 은퇴자 −596. 팔나 이력 생애 25,610 → 25,582. physical 4시드 lifeDigest 는 로컬 2회차와 같음(재현). `logs/v178_w15/ci/compare48k_w15h_e4b2bf2.txt`.
- 끈 판(디스크): 4시드 lifeDigest = 기준선, 48k w15 변형 16/16 동일.
