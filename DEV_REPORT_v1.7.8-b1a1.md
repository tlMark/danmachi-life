# 개발 보고서 v1.7.8-b1a1 — B1a-1 · B1a-2 · B1a-3: 효과 방향 · 육성 힌트 · 자동 기본 표시 · 속도 · 일시정지 · 이름 · 삶의 결 · 인생 지도

- 작성: Claude(주 개발자) · 2026-12-05 · 작업 브랜치 `claude/project-thread-e8c4ey`(C8 2단계 커밋 위)
- 근거: DECISION_LOG v52 · v54(순서 B+: B0 → **B1a** → W-1 …), D-DENOM_ORDER_r1 §4 · §5.2. 참고 게임 기능 #27 · #28 · #30(B1a-1, 0b69d00) · #7(B1a-2, 365a630) · #25 · #13 · #31(B1a-3). B1a 7개 항목 모두.
- 성격: **결과 불변 화면 기능(위임 범위 안).** 게임 상태 · 난수 · 버튼 글자를 바꾸지 않는다.

## 1. 바꾼 것

| 파일 | 내용 |
|---|---|
| script.js | `showEvent` 버튼 생성 줄 끝에 `applyChoiceHint(b, ch)` 1개 추가(줄 수 불변 → rng_sites 줄 표 영향 없음). 파일 끝에 `choiceHint` · `fxHintParts` · `applyChoiceHint` · `hintsOff` · `setHintsOff` · 확인란 연결 |
| index.html | 진행 화면에 `육성 힌트` 확인란(기본 체크) |
| style.css | `data-hint` → `::after`, `data-auto="default"` → `::before`("자동 결정 기본 · "), `#choices.hints-off` 면 둘 다 숨김 |
| tests | `b1a_hint_test.js`(27) · `b1a_hint_mutation.js`(8종) · `b1a_browser_test.js`(Chromium 9, file:// · inline), p1_verify 등록(추가 항목) |

## 1a. B1a-2(#7) 바꾼 것

| 파일 | 내용 |
|---|---|
| script.js | `scheduleAuto` 의 기존 두 줄 끝에 일시정지 대기 · `autoDelay(ms)` 적용, `clearAutoTimers` 같은 줄에 대기열 비우기(줄 수 불변). 파일 끝에 `autoSpeed` · `setAutoSpeed` · `autoDelay` · `setAutoPaused` · 화면 연결 |
| index.html | 진행 화면 속도 선택(느리게 2배 · 보통 1배(기본) · 빠르게 0.5배 · 아주 빠르게 0.25배) · 일시정지 버튼 |
| style.css | 선택 상자 · 버튼 모양 |
| tests | `b1a_speed_test.js`(24) · `b1a_speed_mutation.js`(7종) · `b1a_browser_test.js` 에 #7 확인 3개 추가(12개) |

- 속도는 타이머 지연만 바꾼다. 일시정지는 울린 타이머의 본문(난수 · 클릭)을 대기열에 미뤄 두고, 재개하면 원래 순서대로 세대 · 정지 검사를 다시 거쳐 실행한다(B1S-3e: 본문이 받는 난수 값이 정지 없을 때와 같음). 새 생애 · 세대 변경 · 진행 정지 뒤에는 실행하지 않는다.
- 기본값(보통 · 정지 안 함)에서는 지연 · 실행 경로가 이전과 같다.

## 1b. B1a-3(#25 · #13 · #31) 바꾼 것

| 파일 | 내용 |
|---|---|
| script.js | `endLife` 결과 줄에 이름 줄(이름이 있을 때만) · 삶의 결 줄 · `renderLifeMap` 호출, 환생하기 처리기에 이름 읽기 1줄(모두 마지막 Math.random 지점 2246 뒤라 줄 표 영향 없음). 파일 끝에 `cleanPlayerName` · `setPlayerName` · `lifeTexture` · `lifeMapCells` · `renderLifeMap` |
| index.html | 시작 화면 이름 칸(최대 12자) · 결과 화면 `life-map` 칸 |
| style.css | 이름 칸 · 인생 지도 격자(한 줄 10칸) · 범례 |
| tests | `b1a_life_test.js`(29) · `b1a_life_mutation.js`(9종) · `b1a_browser_test.js` #25 · #13 · #31 확인 3개 추가(15개) |

- 이름: S 밖 변수(`playerName`)에 두어 생애 기록 · lifeDigest 입력과 섞지 않는다. 비우면 결과 문구가 이전과 같다(B1L-4d). 꺾쇠 · 제어문자 제거, 12자.
- 삶의 결(게임 고유 분류): 모험(최고 레벨 ×2 + 위업 + 던전 기록) · 손(직업 · 근속) · 사람(자녀 · 반려 · 인연) · 재물(발리스) · 길(거처 · 위치 이동) 다섯 점수 중 가장 큰 것, 같으면 앞 순서, 모두 3 미만이면 "고요한 삶". 이유 한 줄을 함께 적는다.
- 인생 지도: 0세 ~ 향년(상한 200) 한 해 한 칸. 칸 종류 우선순위 업적 > 레벨 > 사건 > 일 > 조용한 해. 칸 제목에 그해 업적 · 첫 사건 문구.
- 첫 구현에서 이름 읽기를 환생하기 버튼에 처리기를 하나 더 다는 방식으로 했다가 n4b_test 5건이 실패했다(모의 DOM 은 처리기를 하나만 둠). 기존 처리기 안에서 읽도록 고쳤다.

## 2. 표시 규칙(게임 고유)

- 수치 효과는 방향만: 돈 · 체력 · 힘 · 인연 ↑/↓, 위업. 숫자(액수 · 확률)는 보이지 않는다.
- 그 밖: 아이템 · 일(직업 · 고용) · 이동(거주 · 위치) · 관계 · 파밀리아(입단 시도 · 탈퇴 · 신 귀환) · 팔나 받음/청함/미룸 · 죽음(있으면 그것만).
- 판정 선택지: `판정 · 성공 … / 실패 …`(방향만).
- 숨은 값(플래그 · 기질 · 성찰 등)은 보이지 않는다. 효과가 숨은 값뿐이면 힌트 없음(189개 중 10개).
- #30: 자동 결정이 고를 기본 선택(P-8 `autoChoice`)에 "자동 결정 기본" 표시. 이미 있던 `data-auto` 표식을 CSS 가 쓴다.
- #28: 확인란을 끄면 힌트 · 기본 표시 모두 숨김. 브라우저 저장(`danmachi.hintsOff`), 저장 실패해도 이 페이지에서는 동작.

## 3. 결과 불변 확인(작성자 실행, 로컬 Linux 6.18 · Node v22.23.5 · Chromium 158.0.8127.88)

- 시드 20261104 · 777 × 3,000생애: exit 0 · 기준선 tr 로그와 같음
- lifeDigest 10/10: 36813b5 기준 동일
- rng_sites 139/139(줄 표 변경 없음)
- 기존 단위 · 비교 시험 묶음 + 변이 7종: 전부 exit 0
- Chromium 자동 플레이 browser_test 24생애: file:// · inline 각각 exit 0
- b1a_browser_test: file:// 9/9 · inline 9/9(합성 표시)
- B1a-2 뒤 재실행(로컬): 시드 2개 기준선 tr 과 같음 · lifeDigest 10/10 동일 · rng_sites 139/139 · rng_timer 22/22 · 기존 시험 · 변이 47개 exit 0 · browser_test file:// · inline exit 0 · b1a_browser file:// 12/12 · inline 12/12 (`logs/v178_b1a/b1a2/`)
- B1a-3 뒤 재실행(로컬): 시드 2개 기준선 tr 과 같음 · lifeDigest 10/10 동일 · rng_sites 139/139 · rng_timer 통과 · 기존 시험 · 변이 50개 exit 0(n4b 42/42 포함) · browser_test file:// · inline exit 0 · b1a_browser file:// 15/15 · inline 15/15 (`logs/v178_b1a/b1a3/`)
- 48k · p1_verify 전체: CI 에서 실행(§4)
- 원 로그: `logs/v178_b1a/`(스크린샷 3장 포함)

## 4. CI

- run 47491639635 @ 6500c54(B1a-1 · 2 · 3 전체, ubuntu-24.04 · Node v22.23.4): p1verify 작업 성공 — p1_verify 명령 자체는 역사적 비교 16건으로 exit 1, 실패 목록 기준선(36813b5)과 동일 · 신규 실패 0, 후처리 비교 통과. run48k: 기준선 36813b5 와 32/32 같음. measure all · off · c8 성공. 원 로그 `logs/v178_b1a/ci/`.
- run 47489322424 @ 0b34532(B1a-1 · 2): 같은 판정(p1verify · run48k · measure 3종 성공).
- B1a 시험은 p1_verify 에 등록되어 CI 에서도 실행됐다(10_b1a_* · 19*_b1a_* · 47/48_b1a_browser).

## 4a. ChatGPT 1차(2026-12-05) 요청 4항목

### (1) 힌트 표시 전후 화면 · 데이터 출력 차이

| 구분 | 힌트 켬 | 힌트 끔 / 힌트 코드 제거 사본 | 근거 |
|---|---|---|---|
| 버튼 글자(textContent) | 라벨 그대로 | 같음 | B1H-3a · B1B-2 |
| DOM 속성 | `data-hint="돈↓ 아이템"` 등 추가 | 끔: 속성은 남고 CSS 로 숨김 / 제거 사본: 없음 | B1B-3 · B1B-4 |
| 화면 | 라벨 아래 작은 글씨로 방향, 기본 선택 앞 "자동 결정 기본 · " | 숨김 | 스크린샷 `logs/v178_b1a/b1a_hint_on.png` · `b1a_hint_off.png` · `b1a_auto.png` |
| S · 난수 · Mock DOM 직렬화 | — | 힌트 코드 제거 사본과 같음 | B1H-3c [합성] |
| 실제 생애 결과 | — | tr 2시드 기준선과 바이트 같음 · lifeDigest 10/10 · 48k 32/32 | §3 · §4 [실제 실행] |

### (2) 확률 · 액수 · 내부 상태 노출 경로

- DOM 속성 · `::after` 내용: 모든 사건 선택지(150개 이상)를 Chromium 에서 차례로 그려 숫자 0 · 내부 키 이름 0 · `title` · `aria-*` 추가 0 (B1B-16, file:// · inline 각각) [합성 표시].
- 접근성 텍스트: CSS 생성 내용은 접근성 이름에 들어간다. `ariaSnapshot` 결과 `button "비상용으로 듀얼 포션을 대량 구매한다 돈↓ 아이템"` — 방향 힌트만, 숫자 없음(B1B-17, `logs/v178_b1a/aria_snapshot_buy_dual_potion.txt`).
- 콘솔: 힌트 함수는 콘솔에 쓰지 않는다(B1B-16 에서 console.log 0, B1B-9 console.error 0).
- 데이터 경로: `choiceHint` 는 방향 기호만 만든다(Node 정적 B1H-2b 전 선택지 숫자 0 · B1H-2c 숨은 키 0). 확률 `p` · `per` · 액수는 읽지 않는다(변이 M3 이 숫자 노출을 잡음).
- 남는 경로: 게임 전역 변수(`EVENTS` 등)는 개발자 도구로 원래부터 볼 수 있다. B1a 가 새로 여는 경로는 없다.

### (3) 일시정지 전후 같은 시드의 난수 호출 수 · 순서 · 결과

- [실제 진행] B1S-6: 자동 결정을 켠 한 생애를 모의 타이머로 끝까지 진행. 시드 20261104 · 777 · 314159 각각 ① 정지 없음 ② 타이머 3번째마다 정지 → 울림(대기) → 재개(52 · 50 · 26회) ③ 아주 빠르게(0.25배). 세 경우의 난수 상태(LCG 상태가 같으면 그때까지의 순서열이 같음) · 호출 수 · 최종 S 직렬화가 모두 같다.
- [합성] B1S-3e: 두 본문이 받는 난수 값 자체가 정지 없을 때와 같음.
- [Chromium] rng_timer_test 22/22(자동 진행 Node 동기 · Chromium 비동기 사건 순서 · 지점 순서), B1B-12(실제 타이머로 정지 중 미실행 · 재개 뒤 1회).

### (4) 명령 · 환경 · 종료 코드(실제 실행 / 합성 구분)

| 명령 | 종류 | 환경 | 결과 |
|---|---|---|---|
| `SIM_SEED=20261104 node test_runner.js` · `SIM_SEED=777 …` | 실제 생애 3,000 × 2 | 로컬 Linux 6.18 · Node v22.23.5 | exit 0, 기준선 tr 와 같음 |
| `node logs/v178_f1/tools/digest10.js` + `tests/digest10_strict.js` | 실제 생애 10구성 | 로컬 | STRICT PASS 10/10 |
| linux-verify run48k | 실제 생애 48,000 | CI ubuntu-24.04 · Node v22.23.4 | 32/32 기준선 일치 |
| `node tests/b1a_hint_test.js` | 정적 · 합성 | 로컬 | 27/27 exit 0 |
| `node tests/b1a_speed_test.js` | 정적 · 합성 · 실제 진행(B1S-6) | 로컬 | 27/27 exit 0 |
| `node tests/b1a_life_test.js` | 정적 · 합성 | 로컬 | 29/29 exit 0 |
| `node tests/b1a_*_mutation.js` | 변이 | 로컬 | 8/8 · 7/7 · 9/9 exit 0 |
| `node tests/b1a_browser_test.js` (BROWSER_LOAD=file / inline) | Chromium 합성 표시 + 실제 클릭 | 로컬 Chromium 158.0.8127.88 | 17/17 · 17/17 exit 0 |
| `node tests/rng_timer_test.js` | Node · Chromium 실제 진행 | 로컬 | 22/22 exit 0 |
| `bash tests/p1_verify.sh` | 전체 | CI | 명령 exit 1(역사적 비교 16건) · 실패 목록 기준선과 동일 · 작업 성공 |

- B1S-6 · B1B-16 · B1B-17 은 ChatGPT 요청을 받고 추가했다. 이 시험들은 run 47499503104 @ 8419212(C8 활성화 판)의 p1_verify 에서 실행되어 실패 목록에 없다(통과). 원 로그 `logs/v178_c8/activation_ci/p1verify.log`.

## 5. 10항목 자기 검토

1. 불변식 · 상태 모델 · 공식: 변경 없음(표시만).
2. 결과 불변: 시뮬레이션 경로에서 새 난수 0(변이 M8 로 고정), S 쓰기 0(B1H-2d · B1H-3c).
3. 버튼 글자 불변: textContent 를 읽는 기존 시험 · 자동 진행과 충돌 없음(B1H-3a · B1B-2, 변이 M2).
4. 원작 표기: 힌트 문구는 게임 고유 UI 문구. 원작 설정 주장 없음.
5. 숨은 정보: 확률 · 액수 · 숨은 플래그 비노출(B1H-2b · 2c, 변이 M3 · M4).
6. 비모험자 던전 노출: 해당 없음(새 사건 없음).
7. 저장소 실패 내성: 읽기 실패 = 켜짐(B1H-4f), inline 에서도 동작(B1B-5).
8. Mock DOM 과 실제 Chromium 을 따로 시험했다.
9. 기존 파일 삭제 · 축약 없음. 기존 시험 · 기준선 파일 미변경.
10. 남은 것: B1a 나머지(#7 속도 · 일시정지 · #25 이름 짓기 · #13 삶의 결 · #31 인생 지도). 판정 선택지가 성공 · 실패 모두 같은 방향일 때(예: 감기 "그냥 버틴다" 체력↓ / 체력↓) 크기 차이는 숫자를 숨기는 규칙상 보이지 않는다.

## 6. 검수 상태

- ChatGPT 1차: 미검수(C8 2단계 검수 때 B1a 는 보고서 · CI 로그 확인 전까지 미검수로 판정됨, 이번에 제출) · Codex: 미요청
