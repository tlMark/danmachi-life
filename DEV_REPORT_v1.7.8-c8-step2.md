# 개발 보고서 v1.7.8-c8-step2 — C8 2단계: 시설 사건 연결(관문 꺼짐)

- 작성: Claude(주 개발자) · 2026-12-05 · 작업 브랜치 `claude/project-thread-e8c4ey`
- 기준: main e976834(PR #5 병합, 기준선 `logs/baseline_main_36813b5`)
- 근거: 설계 `docs/f1d4a/C8_FACILITY_DESIGN_r1.md` §5-2 · §5-3(안 A, 루카 채택 2026-12-04), DECISION_LOG v51(묶음 2 ~ 5 착수 승인, 활성화 · 기준선 · 병합은 별도)
- 성격: **결과가 바뀌는 기능. 관문 `C8_GATES.familiaSites` 를 끈 채 제출.** 켠 상태는 측정 사본에서만 쟀다. 활성화는 사전 승인 항목.

## 1. 바꾼 것

| 파일 | 내용 |
|---|---|
| events.js | `C8_DATA.familiaSiteTargets`(동결): `buy_dual_potion → miach` · `buy_pyonkichi → hephaestus` · `craft_drop_weapon → hephaestus` |
| script.js | `const C8_GATES = { familiaSites: false }` · `applyC8Gates()`(1회만, 없는 사건 · 시설 없는 파밀리아면 오류로 멈춤) · 관문이 하나라도 켜졌을 때만 호출 |
| tests/c8_step2_test.js | 20단언(정적 · 합성) |
| tests/c8_step2_mutation.js | 변이 7종 |
| tests/p1_verify.sh | 위 두 시험 등록(추가 항목, 기존 항목 불변) |
| .github/long-run-extra.sh · workflows/linux-verify.yml | 측정 변형 `c8`(P3N1 5개 켬 + familiaSites 켬) |
| logs/v178_b2/tools/p3n1_stats.js | `STATS_EVS_EXTRA` 환경 변수로 셀 사건 추가(없으면 이전과 같음) |

- 대상 선정 기준: **사건 문구가 그 파밀리아의 가게 · 대장장이를 직접 말하는 사건만.** 시설 표 등급은 모두 원작 장면(루카 제공 한국어판 스크린샷).
- 제외: `magic_sword_crozzo`(판매자 불명, 문구도 "이름 없는 마검"), `buy_elemental_cloth`(원작은 바벨 구매 · 길드 쿠폰, 파밀리아 불명 → 시설 표 미등록). 방호포를 오라리오 위치 조건(`locationIn:['orario']`)으로 묶는 안은 별도 후보로 남긴다(미구현).
- 조건 뜻: "현재 위치(`S.location`)에 그 파밀리아 시설이 있음". 거주지 · 소속 · 직업과 무관(1단계 시험 C8S-2 와 같음).

## 2. 결과 영향

### 2.1 관문 꺼짐(제출 상태) — 결과 불변

| 관문 | 결과 | 환경 |
|---|---|---|
| 시드 20261104 · 777 × 3,000생애 | exit 0 · 완주 · 불변식 통과, 출력이 기준선 tr 로그와 같음(기준선 파일 끝 `exit=0` 줄만 차이) | 로컬 |
| lifeDigest 10/10 | `STRICT: PASS — 동일 10/10`(36813b5 기준) | 로컬 |
| 48k | 기준선 36813b5 와 32/32 같음 | CI run 47477282623 run48k |
| 측정 all(대조) | 깨끗한 사본과 16/16 lifeDigest 같음 | CI measure (all) |
| p1_verify | §4 참조 | CI p1verify |

### 2.2 관문 켬(측정 사본, CI measure (c8)) — 의도적 변경

- 16구성 모두 exit 0 · 완주 48,000 · 예외 0 · 불변식 16/16. lifeDigest 16/16 다름(의도대로).

| 항목 | 꺼짐 | 켬 | 차이 |
|---|---:|---:|---:|
| buy_dual_potion 발생 생애 | 3,690 | 3,003 | **−687(−18.6%)** |
| buy_pyonkichi | 909 | 944 | +35 |
| craft_drop_weapon | 875 | 932 | +57 |
| magic_sword_crozzo(대상 아님) | 622 | 641 | +19 |
| buy_elemental_cloth(대상 아님) | 1,074 | 1,072 | −2 |
| 종료 사유 hp | 3,920 | 4,016 | +96 |
| 종료 사유 natural | 42,870 | 42,765 | −105 |
| 종료 사유 event | 1,210 | 1,219 | +9 |
| 생애 말 모험자 | 2,451 | 2,566 | +115 |
| 생애 말 상인 | 1,390 | 1,311 | −79 |
| 입단 아레스 / 헤파이스토스 | 4,245 / 3,628 | 4,158 / 3,737 | −87 / +109 |

- 해석(추론, 생애별 원인 추적은 미실행): 듀얼 포션(hp +40 소모품)을 오라리오 밖 모험자가 더 이상 사지 못해 hp 사망이 늘었다(+96). 깡총이 · 드롭 무기 · 마검의 소폭 증가와 입단 · 직업 분포 변화는 사건 표 변화로 난수 흐름이 갈라진 나비 효과로 본다(대상 사건이 모두 이미 오라리오 위주로 나와 직접 감소는 작음).
- 원 출력: `logs/v178_c8/ci_measure_c8_summary.txt`.

## 3. 시험(작성자 실행)

- 로컬 Linux 6.18 · Node v22.23.5: p1_verify 의 단위 · 비교 시험 묶음(regress9 34개 + 변이 2종) 전부 exit 0 (`logs/v178_c8/local_regress.txt`). c8_step2_test 20/20 · c8_step2_mutation 7/7 (변이 M2 는 첫 판에서 놓쳐 C8T-1f 추가 후 잡힘).
- CI(ubuntu-24.04 · Node v22.23.4): run 47477282623.
- Chromium 자동 플레이(file:// · inline): p1_verify 안의 브라우저 항목으로 CI 에서 실행(§4). 로컬 별도 실행은 미실행.
- 합성 주입(C8T-3)과 실제 생애(48k 측정)는 구분해 적었다.

## 4. p1_verify(CI)

- 1차(run 47477282623 @ 7a40093): 신규 실패 1건 `30_rng_sites_test` — Math.random 지점 줄 번호 표가 C8_GATES 블록(+16줄)만큼 밀림. 작성자 로컬 묶음에 rng_sites 를 넣지 않아 놓쳤다. 줄 이동만 반영(371b0c3, 새 Math.random 0), 로컬 139/139.
- 2차(run 47484227808 @ 371b0c3, ubuntu-24.04 · Node v22.23.4): 명령 자체는 역사적 비교 16건으로 exit 1, 실패 목록 기준선(36813b5)과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공. 같은 실행의 run48k 32/32 기준선 일치 · measure all(대조) 16/16 같음 · measure c8 결과는 1차와 같음(§2.2).
- p1_verify 안 Chromium 자동 플레이(20_browser_file · 21_browser_inline 등 file:// · inline 쌍)는 위 실패 목록에 없음(통과).

## 5. 10항목 자기 검토

1. 불변식: 사망 · 은퇴 판정, 팔나 · 능력치 · 레벨업 공식, 상태 모델 변경 없음. 조건 키 1개를 사건 3개에 붙이는 데이터 변경뿐(관문 꺼짐).
2. 파밀리아 · 직업 · 고용 독립: 키는 위치만 봄. 시설 표는 조직(고용처)과 분리 유지.
3. 비모험자 던전 노출: 대상 사건은 모두 지상(`EVENT_AREA` surface) · 모험자 조건 그대로.
4. 원작 표기: 시설 등급 = 원작 장면(권 기재 · 쪽 미기재). 연결 대상 선정 규칙(문구가 그 가게를 말함)은 게임 고유 규칙.
5. 꺼진 상태 결과 불변: EVENTS · EVENT_AREA 직렬화가 반영 호출을 지운 사본과 같음(C8T-1c), 48k 32/32 · digest 10/10.
6. 켠 상태: 대상 3개에만 키, 키를 지우면 꺼진 사본과 같음(C8T-2d).
7. fail-closed: 없는 사건 · 시설 없는 파밀리아 → 오류(C8T-4, 변이 M4).
8. 1회 반영: 두 번째 호출은 false · 직렬화 불변(C8T-2f, 변이 M3).
9. 기존 시험 · 기준선 파일 미변경(추가만). 기존 도구 수정은 p3n1_stats.js 의 선택 환경 변수 1개(기본 동작 불변, measure all/off 결과로 확인).
10. 남은 위험: 오라리오 밖 모험자의 듀얼 포션 감소로 hp 사망 +96. 활성화 여부는 루카 결정. 방호포 오라리오 조건은 미결 후보.

## 6. 검수 상태

- ChatGPT 1차: 미요청(이 보고서와 함께 요청)
- Codex: 미요청(전체 구현률 90% 때 진행)
