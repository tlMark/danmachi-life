# 개발 보고서 v1.7.8-w1 — W-1 발전 어빌리티(관문 3개 꺼짐, 결과 불변 제출)

- 작성: Claude(주 개발자) · 2026-12-05 · 작업 브랜치 `claude/project-thread-e8c4ey`
- 근거: D-DEVABIL_W1_REQUEST_r1 · 루카 결정(2026-12-05): DA-1 제안(단야) · DA-2 가(4종으로 시작, 원작 후보는 근거가 생기는 대로 점차 추가) · DA-3 나(레벨 2 + 그 생애의 경험) · DA-4 제안 가중치 · DA-5 효과 있음 + 기본 능력치처럼 I → S 랭크 성장 · DA-6 제안 문구.
- 진행 방식(루카 2026-12-05): 습득 · 랭크 성장 · 효과를 모두 관문을 끈 채 구현 → 측정 사본에서 켜고 48,000생애 → 그 결과를 보고 활성화와 기준선 갱신을 한 번에 결정. 설계안 별도 채택 단계는 생략.
- 원작 근거(루카 제공 한국어판 21권 691쪽 스테이터스): 벨 Lv.5 "힘 E477 내구 C698 기교 E491 민첩 C689 마력 F399 / 행운: F 내성: G 도주: G 연격: I". → 발전 어빌리티 랭크가 I 위로 오른다(원작 확정). Lv.5 에 발전 어빌리티 4개 = Lv.2 ~ Lv.5 승급마다 하나씩이라는 해석은 **추론**(습득 시점은 이 쪽에 없음).

## 1. 변경 내용

| 파일 | 내용 | 꺼진 상태 영향 |
|---|---|---|
| data.js | devAbilities: 헌터 40 · 단야(표기 변경) 40 · 조합 30 · 신비 5, 자격 `{ minLevel: 2, onlyAtLevel: 2, jobs: ['adventurer'] }` · `{ minLevel: 2, jobs: ['blacksmith'] }` · `{ minLevel: 2, jobs: ['healer'] }` · `{ minLevel: 2 }`. 행운은 `deferred: 'W-2'`(수치 null) | 정의만. 습득은 관문으로만 |
| script.js | `W1_GATES = { acquire: false, growth: false, effect: false }` + `applyW1Gates`(키 · 값 검사, `devAbilityAcquisitionEnabled` 를 acquire 값으로) | 모두 꺼짐 |
| script.js | DEV-15 검증 확장: 자격 키 minLevel(필수) · onlyAtLevel · jobs(알려진 직업, 유년기 · 은퇴 제외, 중복 금지), 미룬 정의는 수치 null 강제 | 검증만 |
| script.js | 후보: 미룬 정의 제외 · `devAbilityEligible`(레벨 · Lv.2 한정 · 그 생애 직업 경력 = 지금 직업 + setJob 직업 변경 기록, 문구 불명 기록은 근거 없음) | 습득 꺼지면 호출 안 됨 |
| script.js | 문구(DA-6): "발전 어빌리티 【{이름}】이(가) 발현했다."(공통 조사 함수) · 랭크 상승 "발전 어빌리티 【{이름}】의 랭크가 {from}에서 {to}로 올랐다." · 결과 화면 "발전 어빌리티: 단야 G · 신비 I"(보유자만) | 보유 없으면 줄 없음 |
| script.js | 랭크 성장 `devAbilityYearlyGrowth`(nextYear 의 yearlyActivity 같은 줄): 연습한 해 exp +1, 누적 문턱 H 2 · G 4 · F 7 · E 10 · D 14 · C 18 · B 23 · A 28 · S 34. 연습 = 헌터 지금 모험자 · 단야 지금 대장장이 · 조합 지금 치유사 · 신비 짝수 나이 해. 팔나 봉인 · 없음이면 성장 없음. 랭크 상승은 기존 커밋 트랜잭션(`rank_up`, 이력 덧붙임 · 실패 시 복원) | growth 꺼지면 즉시 반환 |
| script.js | 효과 `devAbilityChanceBonus`(getChoiceProbability 같은 줄): 대상 사건의 성공 확률에 (랭크 순번 + 1) × 1%p. 헌터 = 던전 전투 11사건 · 단야 = blacksmith_forge · 조합 = sick · 신비 = hieroglyph_unlock. 상한 0.95 그대로, 난수 호출 추가 없음 | effect 꺼지면 0 |
| test_runner.js | 덧붙인 생애 기록(SIM_LIFE_DUMP_EXTRA=1)에만 `da`(id:랭크:exp) · `maxLevel` | 기본 출력 · 해시 불변 |
| .github | long-run-extra.sh 변형 `w1a`(c8 + 습득만) · `w1`(c8 + 3개 모두), CI measure matrix 에 추가, `logs/v178_w1/tools/w1_stats.js`(보유 · 랭크 분포) | 측정 사본만 |
| tests | 새 `w1_test.js`(48) · `w1_mutation.js`(10), `devabil_test.js` DA-1c · DA-1d 의도적 변경, `a34_text_test.js` + `lib_w1_approved.js`(승인 정의 1키 되돌림), p1_verify 에 10_devabil_test · 10_w1_test · 19w_w1_mutation 등록 | — |

- 수치 · 연습 조건 · 효과 대상 · 크기는 모두 **게임 고유 규칙**(원작 수치 아님). 표기 헌터 · 신비 · 행운은 한국어판 확인 전(재능 문구 "사냥꾼/내성" 과 헌터 표기 불일치는 확인 대기로 남김).
- script.js 는 새 코드를 파일 끝에 두고 기존 줄은 같은 줄에 덧붙였다(rng_sites 줄 번호 표 불변, 139/139).

## 2. 시험

- [정적 · 합성] w1_test W1-1 관문 꺼짐(습득 · 성장 · 효과 0, 난수 0, 관문 값 검사) · W1-2 정의 · 검증 · W1-3 자격(모험자 Lv.2 한정, 직업 경력, 근거 없는 기록) · W1-4 문구 · W1-5 랭크 성장(문턱, S 상한, 봉인, 신비 격년, 난수 0) · W1-6 효과(I +1%p · S +10%p, 다른 사건 0, 상한, 난수 0, 대상 사건 실재) · W1-8 결과 화면.
- [실제 생애 · 관문 켠 사본] W1-7 시드 60개 완주 · 예외 0 · 형식 · 자격 정합 위반 0.
- 변이 w1_mutation 10/10(등가 변이 1건은 이유를 적고 제외).
- 로컬 관문 결과: `logs/v178_w1/w1a_local/`(아래 §3). CI: §4.

## 3. 로컬 실행(관문 꺼짐 = 디스크 그대로)

환경: Linux 6.18.44 x86_64 · Node v22.23.5 · Chromium 158.0.8127.88 · 2026-12-05T11:18:56Z ~ 11:30:36Z · `logs/v178_w1/w1a_local/local_gates.sh` · 원시 로그 같은 폴더.

| 명령 | 종류 | 결과 |
|---|---|---|
| `node --check script.js` | 문법 | exit 0 |
| w1_test · devabil_test | 정적 · 합성 · 실제 생애(관문 켠 사본 60생애) | 48/48 · 133/133 |
| w1_mutation | 변이 | 10/10 |
| p3n1_harness(test_runner 변경) · rng_sites · rng_timer · n4b · a34_text · n3a · n3b · c8_sites · c8_text · c8_step2 · canon_r8_text · p3n1_gates · jobsince | 회귀 | 16 · 139 · 22 · 42 · 24 · 92 · 91 · 22 · 8 · 20 · 16 · 100 · 39 모두 통과 |
| b1a_life · speed · hint 시험 / 변이 | 회귀 | 44 · 27 · 27 / 14 · 7 · 8 |
| b1a_browser file / inline | Chromium | 17/17 · 17/17 |
| `SIM_SEED=20261104 / 777 node test_runner.js` | 실제 생애 3,000 × 2 | exit 0, 기준선 3a502b8 tr 와 본문 바이트 동일(기준선 파일 끝 `exit=0` 한 줄은 p1_verify 기록 형식) |
| digest10 + digest10_strict vs 3a502b8 | 실제 생애 10구성 | STRICT PASS 10/10 |

- 첫 실행에서 b1a_life_mutation M12 가 "치환 대상 2회"로 실패했다: W-1 의 `devAbilityJobsHeld` 에 craftCareer 와 같은 거름 줄이 생김. 찾는 문자열에 다음 줄을 붙여 craftCareer 쪽만 고르게 고친 뒤 재실행 14/14(regress.txt 에 두 줄 모두 남김).
- 관문 켠 사본 로컬 참고(시드 777 · physical · 1,000생애, 측정 아님): exit 0 · 예외 0 · 불변식 통과, Lv.2 이상 144명 모두 1개 이상 보유(신비가 언제나 후보), 1개 103 · 2개 41, 종류 헌터 90 · 신비 86 · 단야 5 · 조합 4.

## 4. CI · 측정(관문 켠 사본)

(실행 뒤 채움)

## 5. 10항목 자기 검토

1. 불변식 · 상태 모델: 팔나 · 파밀리아 · 직업 · 가족 · 연애 상태 변경 없음. 발전 어빌리티는 기존 별도 상태(S.devAbilities)만 쓴다.
2. 능력치 5종 · 레벨업 공식 · 위업 구조: 변경 없음(효과는 사건 판정 확률에만, 관문 꺼짐).
3. 결과 불변(꺼짐): tr 2시드 · lifeDigest 10/10 · 48k 로 확인(§3 · §4).
4. 난수: 습득 선택은 lineageSeed 해시(기존), 성장 · 효과는 난수 0(W1-3h · W1-5e · W1-6d).
5. 원작 표기: 랭크 성장은 21권 691쪽 근거(원작 확정), 승급마다 하나는 추론, 수치 전부 게임 고유.
6. 비모험자 던전 노출: 새 사건 없음. 헌터 효과 대상은 기존 모험자 전용 사건.
7. 실패 내성: 정의 오류 · 시드 오류 fail-closed(기존 DEV 계약), 랭크 상승도 같은 커밋 트랜잭션.
8. Mock DOM 과 실제 생애(시험 주행기)를 구분, 관문 켠 시험은 사본 패치로만.
9. 기존 파일 삭제 · 축약 없음.
10. 남은 것: 측정 결과를 본 활성화 · 기준선 결정(루카). DA-2 후보 확장(21권 691쪽의 내성 · 도주 · 연격은 이제 한국어판 이름 근거가 있음, 습득 조건은 미확인) · 행운은 W-2.

## 6. 검수 상태

- ChatGPT 1차: 미검수 · Codex: 미요청
