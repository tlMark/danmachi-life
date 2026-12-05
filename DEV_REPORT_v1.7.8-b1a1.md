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
| `node tests/b1a_speed_test.js` | 정적 · 합성 · 실제 진행(B1S-6) | 로컬 | 27/27 exit 0 — 로그 `logs/v178_b1a/b1a_speed_test_with_B1S6.log`(B1S-6 포함 최종 소스), 재실행 `logs/v178_b1a/qa1_fix/b1a_speed_test.log`. `logs/v178_b1a/b1a3/b1a_speed_test.log`(24/24)는 B1S-6 추가 전 판의 기록(§4b) |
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
10. 남은 것: ~~B1a 나머지(#7 속도 · 일시정지 · #25 이름 짓기 · #13 삶의 결 · #31 인생 지도).~~ (정정 2026-12-05, ChatGPT 참고 3: 이 문구는 B1a-1 단계에서 쓴 것이다. #7 은 B1a-2, #25 · #13 · #31 은 B1a-3 에서 구현 완료 — §1a · §1b. B1a 화면 기능 6개는 모두 구현됨.) 판정 선택지가 성공 · 실패 모두 같은 방향일 때(예: 감기 "그냥 버틴다" 체력↓ / 체력↓) 크기 차이는 숫자를 숨기는 규칙상 보이지 않는다.

## 6. 검수 상태

- ChatGPT 1차: 미검수(C8 2단계 검수 때 B1a 는 보고서 · CI 로그 확인 전까지 미검수로 판정됨, 이번에 제출) · Codex: 미요청

## 4b. ChatGPT 1차(C8 활성화 + B1a, 2026-12-05) 반영

판정: 1차 통과 · 차단 0 · 수정 1 · 참고 3.

### 수정 1 — 삶의 결 은퇴자 손 점수

- 문제: `lifeTexture()` 가 은퇴자이고 직업 기록이 하나라도 있으면 `나이 − jobSince` 로 근속을 셌다. `setJob()` 은 직업이 바뀔 때 `jobSince = S.age` 로 두므로 은퇴자의 jobSince 는 은퇴 시점 → 은퇴 뒤 지낸 기간이 근속이 되고, 전직 모험자도 손 점수를 받았다.
- 수정: `craftCareer(s)`(script.js 끝, S 읽기만) 를 새로 두고 `setJob` 이 남기는 직업 변경 기록(type 'job', kind 없음, 문구 "직업이 {이름}(으)로 바뀌었다.")으로 구간을 되살린다. 손 직업(CRAFT_JOBS) 구간만 더하고, 은퇴 · 모험자 · 서포터 구간은 더하지 않는다. 지금 직업이 손 직업이면 이전과 같이 `나이 − jobSince`. 문구를 알아볼 수 없거나 나이가 이상한 기록, 고용 종료 기록(kind 있음)은 근거 없음 → 더하지 않는다. 마지막 기록이 지금 직업이 아니면(은퇴 기록 누락) jobSince 까지만 센다. 이유 줄은 가장 오래 한 손 직업과 햇수("대장장이의 길을 걸었다 · 40년").
- 점수 규칙: 손 경력이 있으면 2 + min(3, ⌊손 경력 햇수 / 10⌋). 기준은 게임 고유(원작 설정 아님).
- 시험(b1a_life_test 44/44, 이전 29 + 15):
  - [합성 · 실제 setJob] B1L-6a 모험자 → 은퇴 · 6b 서포터 → 은퇴 · 6c 대장장이 40년 → 은퇴(40년, 은퇴 24년 제외) · 6d 은퇴 뒤 1년과 82년이 같은 점수 · 6e 손 · 모험자 · 손 혼합 · 6f 지금 손 직업(이전과 같음) · 6g 모험자 → 은퇴 → 서포터 → 은퇴 · 6h 모든 경우 S 변경 0 · 주 난수 0 · 6i 근거 없는 기록 · 6j 은퇴 기록 누락.
  - [실제 생애] B1L-7 시드 1~40 시험 주행기 완주(40/40, 은퇴자로 끝난 생애 37): 은퇴자 손 경력 ≤ 은퇴 전 손 직업 기간 · ≤ 은퇴 나이, 분류 S 변경 0 · 난수 0.
- 변이(b1a_life_mutation 14/14, 이전 9 + 5): M10 수정 전 로직 복원 · M11 은퇴 구간 더함 · M12 고용 종료 기록 셈 · M13 마지막 기록을 지금 나이까지 셈 · M14 200세 생략 표시 없음 — 모두 잡힘.
- 결과 불변: 표시 전용(endLife 결과 문구 · 화면). lifeDigest 입력 · 난수 경로 미관여. 확인 로그 §4b 아래 표.

### 참고 1 — 인생 지도 200세 초과

- 200세 넘는 생애는 머리말을 "인생 지도 (200세까지 · 이후 N년 생략)" 으로 바꾼다(B1L-8a · 8b, 변이 M14). 칸 수 상한 200 은 그대로.

### 참고 2 — B1S-6 포함 로그 연결

- 최종 소스 `tests/b1a_speed_test.js` 는 B1S-6 을 포함한 27개. 로그 `logs/v178_b1a/b1a_speed_test_with_B1S6.log`(27/27) · 재실행 `logs/v178_b1a/qa1_fix/b1a_speed_test.log`. `logs/v178_b1a/b1a3/b1a_speed_test.log`(24/24)는 B1S-6 추가 전(6500c54 시점) 기록이며 파일은 지우지 않고 남긴다.

### 참고 3 — §5.10 문구

- §5.10 의 "남은 것" 문구를 정정(취소선 + 정정 메모, 원문 보존).

### 실행 로그(수정 판)

- `logs/v178_b1a/qa1_fix/` — 아래 표는 그 폴더의 원시 로그를 옮긴 것.

| 명령(로컬 Linux 6.18 · Node v22.23.5 · Chromium 158.0.8127.88, `logs/v178_b1a/qa1_fix/local_gates.sh`) | 종류 | 결과 |
|---|---|---|
| `node tests/b1a_life_test.js` | 정적 · 합성 · 실제 생애(B1L-7, 40생애) | 44/44 exit 0 |
| `node tests/b1a_life_mutation.js` | 변이 | 14/14 exit 0 |
| `node tests/b1a_speed_test.js` · `b1a_hint_test.js` | 정적 · 합성 · 실제 진행(B1S-6) | 27/27 · 27/27 exit 0 |
| `node tests/b1a_speed_mutation.js` · `b1a_hint_mutation.js` | 변이 | 7/7 · 8/8 exit 0 |
| `node tests/b1a_browser_test.js` file / inline | Chromium | 17/17 · 17/17 exit 0 |
| rng_sites · rng_timer · n4b · a34_text · n3a · n3b · c8_sites · c8_text · c8_step2 · canon_r8_text · p3n1_gates · jobsince | 회귀 | 139 · 22 · 42 · 23 · 92 · 91 · 22 · 8 · 20 · 16 · 100 · 39 모두 통과 exit 0 |
| `SIM_SEED=20261104/777 node test_runner.js` | 실제 생애 3,000 × 2 | exit 0, 기준선 3a502b8 tr 와 본문 바이트 동일(기준선 파일 끝 `exit=0` 한 줄은 p1_verify 기록 형식) |
| digest10 + `tests/digest10_strict.js` vs 3a502b8 | 실제 생애 10구성 | STRICT PASS 10/10 |

- 결과 불변 판정: 이번 수정은 결과 화면 문구 · 인생 지도 머리말만 바꾼다. lifeDigest 10/10 · tr 2시드 동일. 48k · p1_verify 는 CI 에서 확인(§4b CI 줄은 실행 뒤 추가).
- ChatGPT 1차: 수정 반영 · 재검수 요청 · Codex: 미요청
- CI(run 47512992028 @ 06c1318, ubuntu-24.04): p1_verify 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록 기준선 3a502b8 과 동일 · 신규 실패 0(10_b1a_life_test · 19l_b1a_life_mutation · 05e · 06e 는 실패 목록에 없음), 후처리 비교 통과로 CI p1verify 작업 성공. run48k 기준선 3a502b8 와 32/32 같음. measure all · off · c8 성공. 원 로그 `logs/v178_b1a/qa1_fix/ci/`.

## 4c. ChatGPT 1차 재검수(2026-12-05) 수정 2 — craftCareer 경계 사례

- 확인 방법: 실행 시험(b1a_life_test B1L-9, 합성 기록 12경우 + 실제 생애 20개).
- 알아볼 수 없는 직업 기록은 `job: null` 구간으로 남는다. 그 구간은 어떤 손 직업에도 더하지 않고, 앞 손 직업 구간의 **끝**으로만 쓴다(나이가 정상일 때). 나이가 비정상이면 앞 구간의 끝을 알 수 없으므로 앞 구간을 0으로 둔다(보수적).
- **재검수 시험으로 찾은 결함**: 음수 나이 기록(예: 상인 −5세 → 은퇴 40세)이 그대로 쓰여 상인 45년이 더해졌다. 직업 기록 나이는 숫자이고 0 이상 · 지금 나이 이하일 때만 쓰도록 고쳤다(그 밖은 NaN 과 같게). 변이 M15(이 검사 제거)로 고정.
- 결과(모두 실행 확인): ① 대장장이 → 불명(나이 정상) → 상인 → 은퇴 = 10 + 0 + 10 ② 불명 기록 나이 비정상 → 앞 대장장이 0 · 상인 10 ③ 나이 역전 0 ④ 같은 나이 변경: 앞 0 · 뒤만 ⑤ 중간 기록 누락: 다음 기록까지로 묶임(은퇴 뒤 기간은 더하지 않음) ⑥ 은퇴 기록 누락: jobSince 까지 ⑦ 은퇴 뒤 재취업: 이전 구간 + 지금 구간(은퇴 구간 제외) ⑧ 근거 없는 기록만: 0 ⑨ 음수 나이: 0 ⑩ 지금 나이 초과 나이: 0 · 모든 경우 S 직렬화 불변 · 난수 0.
- 남는 한계: 중간 기록이 실제로 빠지면(⑤) 그 구간은 다음 기록까지 손 직업으로 묶인다. 실제 게임에서는 setJob 이 직업이 바뀔 때마다 기록을 남기므로, 실제 생애 20개(시드 101~120)에서 직업 기록이 모두 해석 가능 · 나이 단조 · 마지막 기록 = 지금 직업 · jobSince 임을 확인했다(B1L-9k).
- 시험 수: b1a_life_test 56/56, b1a_life_mutation 15/15.
- CI(run 47527961946 @ ebe938a): p1_verify 명령 자체는 역사적 비교 18건으로 exit 1, 실패 목록 기준선과 동일 · 신규 실패 0, 후처리 비교 통과로 CI p1verify 작업 성공. 48k 32/32. 로컬 tr 2시드 · lifeDigest 10/10 동일(`logs/v178_w1/qa_r2_local/`).
