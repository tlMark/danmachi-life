# B2 활성화 QA2 — 최초 실패 12개 ↔ 최종 원문 대응(생성: 2026-12-09T00:21:05.439Z, HEAD f207b36ac3ad813e093c429c489e5741be4aba11)

원본 폴더: 활성화 전 logs/v178_b2/qa1c/units_final_b4c5669(b4c5669 깨끗한 worktree) · 최초 logs/v178_b2/act/units_first(f02ca56 직전 작업 트리: script.js 관문 줄만 켬, 시험 미수정) · 최종 logs/v178_b2/act/units_f815d59(f815d59 깨끗한 worktree dirty=0).
시험 diff 기준: git diff 6e0f25b f02ca56(활성화 커밋의 시험 변경). 이후 f02ca56..f815d59 에서 이 12개 시험 파일은 바뀌지 않음(아래 각 절의 "f02ca56..f815d59 변경" 줄).

## b2_gates_test

**최초 실행(원문)** — # 명령: node tests/b2_gates_test.js · # 종료 코드: 1
```
FAIL B2G-1a 디스크 관문 줄 = 모두 꺼짐(1회) — "const B2_GATES = { market: true, school: true, treatment: true, focus: true };"
FAIL B2G-2a EVENTS 에 b2_ 사건 없음
FAIL B2G-2b 초점 칸 없음 · 직접 고른 값이 있어도 초점 null · 가중치 배율 1
FAIL B2G-2c 학구 표지가 있어도 확률 보정 0
RESULT: FAIL 42/46 (b2_gates_test)
```
**diff tests/b2_gates_test.js**(6e0f25b → f02ca56) · f02ca56..f815d59 변경: 없음
```diff
diff --git a/tests/b2_gates_test.js b/tests/b2_gates_test.js
index f2f4e76..bd91ca7 100644
--- a/tests/b2_gates_test.js
+++ b/tests/b2_gates_test.js
@@ -10,6 +10,7 @@ const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..')
 const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
 const GATE_LINE = (JS.match(/const B2_GATES = \{[^}]*\};/g) || [])[0];
 const OFF = 'const B2_GATES = { market: false, school: false, treatment: false, focus: false };';
+const ACT = 'const B2_GATES = { market: true, school: true, treatment: true, focus: true };';   // 2026-12-08 활성화(루카 결정 카드 "4개 활성화·기준선·병합 진행") 의도적 시험 변경: 디스크 기본값 = 4개 켬, 꺼진 동작은 끈 사본(gate({}))
 const gate = o => { const to = `const B2_GATES = { market: ${!!o.market}, school: ${!!o.school}, treatment: ${!!o.treatment}, focus: ${!!o.focus} };`; return GATE_LINE && GATE_LINE !== to ? [['script.js', GATE_LINE, to]] : []; };
 const ALL = { market: true, school: true, treatment: true, focus: true };
 const ids = T => T.G('EVENTS.map(e => e.id)');
@@ -18,14 +19,22 @@ const life = (T, o = {}) => { T.G('startLife()'); const s = T.S(); setAge(s, o.a
 const ok = (T, id) => T.G(`match(EVENTS.find(e => e.id === ${J(id)}).cond || {}, EVENTS.find(e => e.id === ${J(id)}))`);
 
 test('B2G-1 [정적] 관문 기본 꺼짐 · 위치 · 연결 2곳 · 난수 없음', () => {
-  check('B2G-1a 디스크 관문 줄 = 모두 꺼짐(1회)', GATE_LINE === OFF && (JS.match(/const B2_GATES = /g) || []).length === 1, GATE_LINE);
+  check('B2G-1a 디스크 관문 줄 = 4개 모두 켬(1회, 2026-12-08 활성화)', GATE_LINE === ACT && (JS.match(/const B2_GATES = /g) || []).length === 1, GATE_LINE);
   const at = JS.indexOf('// ── B2 결과가 바뀌는 화면 기능'), blk = JS.slice(at).split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
   check('B2G-1b 묶음은 파일 끝(B2-1 뒤) · Math.random 없음', at > JS.indexOf('// ── B2-1 #8 자동 진행 중 성찰 표시') && !/Math\.random/.test(blk));
   check('B2G-1c 기존 줄 연결 2곳(판정 확률 + b2ChanceBonus · 가중치 × b2FocusWeight)', /w2LuckChanceBonus\(chance\) \+ b2ChanceBonus\(chance\);/.test(JS) && /\? 0\.12 : 1\) \* b2FocusWeight\(e\) \}/.test(JS));
 });
 
-test('B2G-2 [합성] 꺼짐: 사건 · 화면 · 보정 모두 그대로', () => {
-  const T = makeCtx(); life(T, { age: 20, region: 'orario' });
+test('B2G-1d [합성 · 디스크 기본] 활성화 뒤 기본 구성(2026-12-08): b2_ 사건 3개 · 지역 등록 · 진학 보정 · 초점 켬 · 가족 3개 꺼짐', () => {
+  const T = makeCtx(); const L = ids(T);
+  check('B2G-1d1 기본 EVENTS 에 b2_market · b2_school · b2_treatment 각 1개(b2_borrow 없음)', ['b2_market', 'b2_school', 'b2_treatment'].every(x => L.filter(y => y === x).length === 1) && !L.includes('b2_borrow'), L.filter(x => /^b2_/.test(x)));
+  check('B2G-1d2 세 사건 모두 EVENT_AREA 등록', ['b2_market', 'b2_school', 'b2_treatment'].every(x => Array.isArray(T.G(`EVENT_AREA[${J(x)}]`))));
+  check('B2G-1d3 디스크 B2_GATES 4개 켬 · B2F_GATES 3개 꺼짐', J(T.G('B2_GATES')) === J({ market: true, school: true, treatment: true, focus: true }) && J(T.G('B2F_GATES')) === J({ household: false, inheritance: false, orphan: false }));
+  check('B2G-1d4 치료 회복량 +15 그대로', J(T.G("EVENTS.find(e => e.id === 'b2_treatment').choices[0].fx.hp")) === '15');
+});
+
+test('B2G-2 [합성 · 끈 사본] 꺼짐: 사건 · 화면 · 보정 모두 그대로', () => {
+  const T = makeCtx({ patch: gate({}) }); life(T, { age: 20, region: 'orario' });   // 2026-12-08 활성화 뒤 의도적 시험 변경: 꺼진 동작은 끈 사본으로
   check('B2G-2a EVENTS 에 b2_ 사건 없음', !ids(T).some(x => /^b2_/.test(x)));
   T.G("b2FocusUi = 'dungeon'; b2FocusAge = S.age"); check('B2G-2b 초점 칸 없음 · 직접 고른 값이 있어도 초점 null · 가중치 배율 1', T.G('b2FocusSelect') === null && T.G('b2FocusNow()') === null && T.G("EVENTS.every(e => b2FocusWeight(e) === 1)") === true); T.G("b2FocusUi = 'auto'");
   T.G("S.flags.push('b2_academy'); S.currentEventId = 'theology'");
```
**항목 이름 전후**: 활성화 전 46개 → 최종 50개. 이름이 사라진 항목 1 · 새 이름 5(문구가 바뀐 항목은 양쪽에 1번씩 나타남)
```
- B2G-1a 디스크 관문 줄 = 모두 꺼짐(1회)
+ B2G-1a 디스크 관문 줄 = 4개 모두 켬(1회, 2026-12-08 활성화)
+ B2G-1d1 기본 EVENTS 에 b2_market · b2_school · b2_treatment 각 1개(b2_borrow 없음)
+ B2G-1d2 세 사건 모두 EVENT_AREA 등록
+ B2G-1d3 디스크 B2_GATES 4개 켬 · B2F_GATES 3개 꺼짐
+ B2G-1d4 치료 회복량 +15 그대로
```
**최종 실행(원문)** — # 명령: node tests/b2_gates_test.js · # 환경: head=f815d59 dirty=0 node=v22.23.5 os=Linux 6.18.44-fc-v1401 date=2026-12-08T23:35:08Z · # 종료 코드: 0 · RESULT: PASS 50/50 (b2_gates_test)

## b2_gates_mutation

**최초 실행(원문)** — # 명령: node tests/b2_gates_mutation.js · # 종료 코드: 1
```
FAIL BGM1 관문 기본 켜짐(시장): 오류 — 치환 대상 0회
RESULT: FAIL 15/16 (b2_gates_mutation) 오류 1 · 판정기 대조 통과
```
**diff tests/b2_gates_mutation.js**(6e0f25b → f02ca56) · f02ca56..f815d59 변경: 없음
```diff
diff --git a/tests/b2_gates_mutation.js b/tests/b2_gates_mutation.js
index 1967433..3635809 100644
--- a/tests/b2_gates_mutation.js
+++ b/tests/b2_gates_mutation.js
@@ -3,7 +3,7 @@
 const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
 const root = path.resolve(__dirname, '..');
 const MUT = [
-  ['BGM1 관문 기본 켜짐(시장)', 'b2_gates_test', 'script.js', "const B2_GATES = { market: false,", "const B2_GATES = { market: true,", ['B2G-1a', 'B2G-2a']],
+  ['BGM1 관문 기본 꺼짐(시장, 2026-12-08 활성화 뒤 반대 방향)', 'b2_gates_test', 'script.js', "const B2_GATES = { market: true,", "const B2_GATES = { market: false,", ['B2G-1a']],
   ['BGM2 확률 보정이 관문을 안 봄', 'b2_gates_test', 'script.js', "if (!B2_GATES.school || !S || !chance", "if (!S || !chance", ['B2G-2c']],
   ['BGM3 초점이 관문을 안 봄', 'b2_gates_test', 'script.js', "if (!B2_GATES.focus || !S || !Number.isInteger(S.age)", "if (!S || !Number.isInteger(S.age)", ['B2G-2b']],
   ['BGM4 보정이 모든 판정에', 'b2_gates_test', 'script.js', "return ch && ch.chance === chance ? B.add : 0;", "return B.add;", ['B2G-5e2']],
```
**항목 이름 전후**: 활성화 전 17개 → 최종 17개. 이름이 사라진 항목 1 · 새 이름 1(문구가 바뀐 항목은 양쪽에 1번씩 나타남)
```
- BGM1 관문 기본 켜짐(시장): 잡힘
+ BGM1 관문 기본 꺼짐(시장, 2026-12-08 활성화 뒤 반대 방향): 잡힘
```
**최종 실행(원문)** — # 명령: node tests/b2_gates_mutation.js · # 환경: head=f815d59 dirty=0 node=v22.23.5 os=Linux 6.18.44-fc-v1401 date=2026-12-08T23:35:08Z · # 종료 코드: 0 · RESULT: PASS 16/16 (b2_gates_mutation) 오류 0 · 판정기 대조 통과

## b2_focus_draw_test

**최초 실행(원문)** — # 명령: node tests/b2_focus_draw_test.js · # 종료 코드: 1
```
FAIL B2FD-0d 디스크 관문 꺼짐
FAIL B2FD-1 [실제 경로] 일반 사건 추첨 — 예외 Error: patch #0 (script.js) 일치 0회: const B2_GATES = { market: false, school: false, treatment:  |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:127 |     at Array.forEach (<anonymous>) |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:13
FAIL B2FD-2 [합성 강제] 사건 없음이 뽑힌 경우 — 예외 Error: patch #0 (script.js) 일치 0회: const B2_GATES = { market: false, school: false, treatment:  |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:127 |     at Array.forEach (<anonymous>) |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:13
FAIL B2FD-3 [합성 강제] 사건 재검사 실패로 continue — 예외 Error: patch #0 (script.js) 일치 0회: const B2_GATES = { market: false, school: false, treatment:  |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:127 |     at Array.forEach (<anonymous>) |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:13
FAIL B2FD-4 [실제 경로] 후속 선택 대기 중에는 유지, 풀린 뒤 추첨 1번에 적용 — 예외 Error: patch #0 (script.js) 일치 0회: const B2_GATES = { market: false, school: false, treatment:  |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:127 |     at Array.forEach (<anonymous>) |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:13
FAIL B2FD-5 [실제 경로] 성찰 카드에서 돌아오는 경우(같은 해) — 예외 Error: patch #0 (script.js) 일치 0회: const B2_GATES = { market: false, school: false, treatment:  |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:127 |     at Array.forEach (<anonymous>) |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:13
FAIL B2FD-6 [합성 강제] 팔나 수여 카드가 먼저 표시되는 경우(falnaOfferReady · falnaOfferEvent 를 시험이 대체 — 실제 팔나 수여 조건으로 생긴 카드가 아님) — 예외 Error: patch #0 (script.js) 일치 0회: const B2_GATES = { market: false, school: false, treatment:  |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:127 |     at Array.forEach (<anonymous>) |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:13
FAIL B2FD-7 [합성 호출] 직업 변경 즉시 검사(setJob 직접 호출 — 실제 생애의 직업 변경 사건이 아님) — 예외 Error: patch #0 (script.js) 일치 0회: const B2_GATES = { market: false, school: false, treatment:  |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:127 |     at Array.forEach (<anonymous>) |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:13
FAIL B2FD-10 [실제 사건 효과 경로] choose() 로 실제 사건 선택지를 고름(상태 준비 · choose 직접 호출은 합성, 버튼 클릭 아님) — 예외 Error: patch #0 (script.js) 일치 0회: const B2_GATES = { market: false, school: false, treatment:  |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:127 |     at Array.forEach (<anonymous>) |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:13
FAIL B2FD-11 [합성] 되돌리기(롤백)가 S.job 을 setJob 없이 되돌리는 경로 — 가중치 직전 방어로 처리 — 예외 Error: patch #0 (script.js) 일치 0회: const B2_GATES = { market: false, school: false, treatment:  |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:127 |     at Array.forEach (<anonymous>) |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:13
FAIL B2FD-12 [롤백 복원 함수 실제 사용 + 합성 주입] 롤백 뒤 초점 방어 — 원본 로그(INFO R…) — 예외 Error: patch #0 (script.js) 일치 0회: const B2_GATES = { market: false, school: false, treatment:  |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:127 |     at Array.forEach (<anonymous>) |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:13
FAIL B2FD-8 [합성] 가중치 계산 직전 방어(화면 맞추기 · setJob 검사를 거치지 않은 경우) — 예외 Error: patch #0 (script.js) 일치 0회: const B2_GATES = { market: false, school: false, treatment:  |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:127 |     at Array.forEach (<anonymous>) |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:13
FAIL B2FD-9 [실제 경로] 11세 선택 → 12세 추첨에 1회 적용 · 10세 선택은 12세로 넘어가지 않음 — 예외 Error: patch #0 (script.js) 일치 0회: const B2_GATES = { market: false, school: false, treatment:  |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:127 |     at Array.forEach (<anonymous>) |     at /home/claude/danmachi-life/tests/lib_f1_ctx.js:36:13
RESULT: FAIL 3/16 (b2_focus_draw_test)
```
**diff tests/b2_focus_draw_test.js**(6e0f25b → f02ca56) · f02ca56..f815d59 변경: 없음
```diff
diff --git a/tests/b2_focus_draw_test.js b/tests/b2_focus_draw_test.js
index 724df7e..3036984 100644
--- a/tests/b2_focus_draw_test.js
+++ b/tests/b2_focus_draw_test.js
@@ -12,7 +12,9 @@ const J = v => JSON.stringify(v);
 const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
 const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
 const OFF = 'const B2_GATES = { market: false, school: false, treatment: false, focus: false };';
-const ON = [['script.js', OFF, 'const B2_GATES = { market: false, school: false, treatment: false, focus: true };']];
+const DISK = (JS.match(/const B2_GATES = \{[^}]*\};/g) || [])[0];   // 2026-12-08 활성화 뒤 의도적 시험 변경: 디스크 줄(4개 켬)을 읽어 초점만 켠 격리 사본으로 바꾼다
+const ACT = 'const B2_GATES = { market: true, school: true, treatment: true, focus: true };';
+const ON = [['script.js', DISK, 'const B2_GATES = { market: false, school: false, treatment: false, focus: true };']];
 const SPY = `globalThis.__log = []; globalThis.__force = null; (function () { const g0 = getRandomItemByWeight; getRandomItemByWeight = function (items) {
   const isDraw = Array.isArray(items) && items.length > 0 && items[items.length - 1] && items[items.length - 1].none === true;
   if (isDraw) __log.push({ age: S.age, ui: b2FocusUi, now: b2FocusNow(), w: items.filter(x => !x.none).map(x => [x.id, x.w, b2FocusCat && b2FocusCat.get(x.id) ? [...b2FocusCat.get(x.id)] : []]) });
@@ -37,7 +39,7 @@ test('B2FD-0 [정적] 연결: 추첨 직후 초기화 · setJob 즉시 검사 ·
   check('B2FD-0a 추첨 줄 끝에 b2FocusAfterDraw() (같은 줄)', /const e = getRandomItemByWeight\(\[\.\.\.pool, \{ w: 5, none: true \}\], 'w'\); b2FocusAfterDraw\(\);/.test(JS));
   check('B2FD-0b setJob 의 S.job = job 바로 뒤 b2FocusOnJobChange() (같은 줄)', /S\.job = job; b2FocusOnJobChange\(\);/.test(JS));
   check('B2FD-0c b2FocusNow 가 b2FocusValid(허용 목록 · 나이 범위)를 다시 봄', /B2_DATA\.focusList\.includes\(b2FocusUi\) && b2FocusValid\(\) \? b2FocusUi/.test(JS));
-  check('B2FD-0d 디스크 관문 꺼짐', JS.includes(OFF));
+  check('B2FD-0d 디스크 관문 = 4개 켬(2026-12-08 활성화)', DISK === ACT && !JS.includes(OFF));
 });
 
 test('B2FD-1 [실제 경로] 일반 사건 추첨', () => {
```
**항목 이름 전후**: 활성화 전 53개 → 최종 53개. 이름이 사라진 항목 1 · 새 이름 1(문구가 바뀐 항목은 양쪽에 1번씩 나타남)
```
- B2FD-0d 디스크 관문 꺼짐
+ B2FD-0d 디스크 관문 = 4개 켬(2026-12-08 활성화)
```
**최종 실행(원문)** — # 명령: node tests/b2_focus_draw_test.js · # 환경: head=f815d59 dirty=0 node=v22.23.5 os=Linux 6.18.44-fc-v1401 date=2026-12-08T23:35:08Z · # 종료 코드: 0 · RESULT: PASS 53/53 (b2_focus_draw_test)

## b2_focus_draw_mutation

**최초 실행(원문)** — # 명령: node tests/b2_focus_draw_mutation.js · # 종료 코드: 1
```
FAIL DM1 추첨 뒤 초기화 연결 빠짐: 오류 — RESULT: FAIL 2/16 (b2_focus_draw_test) · 기대 B2FD-0a·B2FD-1b · 실패한 기대 항목 B2FD-0a · 종료 코드 1 · 예외로 끝난 시험 블록 있음
FAIL DM2 setJob 즉시 검사 빠짐: 오류 — RESULT: FAIL 2/16 (b2_focus_draw_test) · 기대 B2FD-0b·B2FD-7a·B2FD-7b · 실패한 기대 항목 B2FD-0b · 종료 코드 1 · 예외로 끝난 시험 블록 있음
FAIL DM3 나이 범위 검사 빠짐: 오류 — RESULT: FAIL 3/16 (b2_focus_draw_test) · 기대 B2FD-6f · 실패한 기대 항목 - · 종료 코드 1 · 예외로 끝난 시험 블록 있음
FAIL DM4 해 첫머리에서 초기화(잘못된 경계): 오류 — RESULT: FAIL 3/16 (b2_focus_draw_test) · 기대 B2FD-4b·B2FD-5c·B2FD-6c · 실패한 기대 항목 - · 종료 코드 1 · 예외로 끝난 시험 블록 있음
FAIL DM5 직업 변경 때 허용 초점도 지움: 오류 — RESULT: FAIL 3/16 (b2_focus_draw_test) · 기대 B2FD-7c · 실패한 기대 항목 - · 종료 코드 1 · 예외로 끝난 시험 블록 있음
FAIL DM6 가중치 직전 허용 검사 빠짐: 오류 — RESULT: FAIL 3/16 (b2_focus_draw_test) · 기대 B2FD-8a · 실패한 기대 항목 - · 종료 코드 1 · 예외로 끝난 시험 블록 있음
RESULT: FAIL 0/6 (b2_focus_draw_mutation) 오류 6 · 판정기 대조 통과
```
**diff**: 시험 파일 변경 없음(git diff 6e0f25b f815d59 -- tests/b2_focus_draw_mutation.js = 빈 결과)
**항목 이름 전후**: 활성화 전 7개 → 최종 7개. 이름이 사라진 항목 0 · 새 이름 0(문구가 바뀐 항목은 양쪽에 1번씩 나타남)
**최종 실행(원문)** — # 명령: node tests/b2_focus_draw_mutation.js · # 환경: head=f815d59 dirty=0 node=v22.23.5 os=Linux 6.18.44-fc-v1401 date=2026-12-08T23:35:08Z · # 종료 코드: 0 · RESULT: PASS 6/6 (b2_focus_draw_mutation) 오류 0 · 판정기 대조 통과

## b2_focus_browser_test_file

**최초 실행(원문)** — # 명령: node tests/b2_focus_browser_test.js · # 종료 코드: 1
```
Error: 관문 줄을 찾지 못함(기본값이 꺼짐이 아님?)
```
**diff tests/b2_focus_browser_test.js**(6e0f25b → f02ca56) · f02ca56..f815d59 변경: 없음
```diff
diff --git a/tests/b2_focus_browser_test.js b/tests/b2_focus_browser_test.js
index 9cbca1f..e7e9ae7 100644
--- a/tests/b2_focus_browser_test.js
+++ b/tests/b2_focus_browser_test.js
@@ -13,8 +13,9 @@ function makeCopy() {
   for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js']) fs.copyFileSync(path.join(root, f), path.join(dir, f));
   fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
   const p = path.join(dir, 'script.js'), s = fs.readFileSync(p, 'utf8');
-  if (s.split(OFF).length !== 2) throw new Error('관문 줄을 찾지 못함(기본값이 꺼짐이 아님?)');
-  fs.writeFileSync(p, s.replace(OFF, ON));
+  const cur = (s.match(/const B2_GATES = \{[^}]*\};/g) || []);   // 2026-12-08 활성화 뒤 의도적 시험 변경: 디스크 줄(4개 켬)을 읽어 초점만 켠 사본으로 바꾼다
+  if (cur.length !== 1) throw new Error('관문 줄 1회 일치 아님: ' + cur.length);
+  fs.writeFileSync(p, s.replace(cur[0], ON));
   return dir;
 }
 function inlineHtml(dir) {
```
**항목 이름 전후**: 활성화 전 21개 → 최종 21개. 이름이 사라진 항목 0 · 새 이름 0(문구가 바뀐 항목은 양쪽에 1번씩 나타남)
**최종 실행(원문)** — # 명령: node tests/b2_focus_browser_test.js · # 환경: head=f815d59 dirty=0 node=v22.23.5 os=Linux 6.18.44-fc-v1401 date=2026-12-08T23:35:08Z · # 종료 코드: 0 · RESULT: PASS 21/21 (b2_focus_browser_test file)

## b2_focus_browser_test_inline

**최초 실행(원문)** — # 명령: env BROWSER_LOAD=inline node tests/b2_focus_browser_test.js · # 종료 코드: 1
```
Error: 관문 줄을 찾지 못함(기본값이 꺼짐이 아님?)
```
**diff tests/b2_focus_browser_test.js**(6e0f25b → f02ca56) · f02ca56..f815d59 변경: 없음
```diff
diff --git a/tests/b2_focus_browser_test.js b/tests/b2_focus_browser_test.js
index 9cbca1f..e7e9ae7 100644
--- a/tests/b2_focus_browser_test.js
+++ b/tests/b2_focus_browser_test.js
@@ -13,8 +13,9 @@ function makeCopy() {
   for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js']) fs.copyFileSync(path.join(root, f), path.join(dir, f));
   fs.cpSync(path.join(root, 'core'), path.join(dir, 'core'), { recursive: true });
   const p = path.join(dir, 'script.js'), s = fs.readFileSync(p, 'utf8');
-  if (s.split(OFF).length !== 2) throw new Error('관문 줄을 찾지 못함(기본값이 꺼짐이 아님?)');
-  fs.writeFileSync(p, s.replace(OFF, ON));
+  const cur = (s.match(/const B2_GATES = \{[^}]*\};/g) || []);   // 2026-12-08 활성화 뒤 의도적 시험 변경: 디스크 줄(4개 켬)을 읽어 초점만 켠 사본으로 바꾼다
+  if (cur.length !== 1) throw new Error('관문 줄 1회 일치 아님: ' + cur.length);
+  fs.writeFileSync(p, s.replace(cur[0], ON));
   return dir;
 }
 function inlineHtml(dir) {
```
**항목 이름 전후**: 활성화 전 21개 → 최종 21개. 이름이 사라진 항목 0 · 새 이름 0(문구가 바뀐 항목은 양쪽에 1번씩 나타남)
**최종 실행(원문)** — # 명령: env BROWSER_LOAD=inline node tests/b2_focus_browser_test.js · # 환경: head=f815d59 dirty=0 node=v22.23.5 os=Linux 6.18.44-fc-v1401 date=2026-12-08T23:35:08Z · # 종료 코드: 0 · RESULT: PASS 21/21 (b2_focus_browser_test inline)

## a34_text_test

**최초 실행(원문)** — # 명령: node tests/a34_text_test.js · # 종료 코드: 1
```
FAIL A34-T2a EVENTS: 3값을 되돌리면 기준과 바이트 같음
FAIL A34-T2c EVENT_AREA 같음
FAIL A34-T2d 달라진 사건 = dive1 · legend_clash — ["dive1","b2_school","hieroglyph_unlock","gods_whim","high_excelia","curse_awaken","blacksmith_forge","have_child","hero_sacrifice","guild_advisor","buy_pyonkichi","magic_sword_crozzo","encounter_goliath","buy_elemental_cloth","craft_drop_weapon","buy_dual_potion","b2_market","find_grimoire","daedalus_orb","career_choice","guild_counter","merchant_trade
RESULT: FAIL 21/24 (a34_text_test)
```
**diff tests/a34_text_test.js**(6e0f25b → f02ca56) · f02ca56..f815d59 변경: 없음
```diff
diff --git a/tests/a34_text_test.js b/tests/a34_text_test.js
index e75aed0..030a0da 100644
--- a/tests/a34_text_test.js
+++ b/tests/a34_text_test.js
@@ -13,7 +13,7 @@ const { r8EvOk, r8GOk, stripR8Ev, stripR8G } = require('./lib_canon_r8_text_appr
 const { b1Ok, stripB1 } = require('./lib_b1_approved.js');   // P3/N1 묶음 1(2026-12-03 v49) 의도적 시험 변경: 승인된 문구 5값만 되돌린다
 const { P3N1_OFF: P3N1_ONLY_OFF } = require('./lib_p3n1_approved.js');
 const { C8_OFF } = require('./lib_c8_approved.js');   // C8 2단계 활성화(사용자 결정 2026-12-05) 의도적 시험 변경: 활성화 전 기준과 비교할 때 C8 관문도 끈 사본을 쓴다
-const P3N1_OFF = P3N1_ONLY_OFF.concat(C8_OFF).concat(require('./lib_w2_gates.js').W2_OFF);   // 2026-12-07 W-2 행운 활성화(루카 승인) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조에 W-2 도 끈 사본
+const P3N1_OFF = P3N1_ONLY_OFF.concat(C8_OFF).concat(require('./lib_w2_gates.js').W2_OFF).concat(require('./lib_b2_gates.js').B2_OFF);   // 2026-12-08 B2 4개 활성화(루카 결정 카드) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조에 B2 도 끈 사본   // 2026-12-07 W-2 행운 활성화(루카 승인) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조에 W-2 도 끈 사본
    // P3/N1 묶음 2 · 3 · 4 활성화(사용자 승인 2026-12-04, ChatGPT 1차 QA1b 확인 뒤) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조는 관문을 끈 사본으로 한다
 const { p6Ok, stripP6 } = require('./lib_p6_approved.js');
 const { w1Ok, stripW1 } = require('./lib_w1_approved.js');   // W-1a(루카 결정 2026-12-05) 의도적 시험 변경: 승인된 발전 어빌리티 정의 1키만 되돌린다   // P6 D-ALIAS(2026-12-02 AL-1 ~ AL-6) 의도적 시험 변경: 승인된 aliases 문안 5개 · aliasPools 키만 되돌린다
```
**diff tests/lib_b2_gates.js**(6e0f25b → f02ca56) · f02ca56..f815d59 변경: 없음
```diff
diff --git a/tests/lib_b2_gates.js b/tests/lib_b2_gates.js
new file mode 100644
index 0000000..68899c8
--- /dev/null
+++ b/tests/lib_b2_gates.js
@@ -0,0 +1,18 @@
+// B2 4개 활성화(루카 결정 카드 2026-12-08 "4개 활성화·기준선·병합 진행", ChatGPT QA1c 1차 통과 뒤) 공용 시험 도구.
+// 활성화 뒤 디스크의 B2_GATES 기본값은 4개 모두 true 다. 꺼진 동작 · 활성화 전 기준(875fb92)과의 비교가 필요한 시험은
+// 이 패치로 관문을 끈 격리 사본을 만든다(의도적 시험 변경). 디스크의 게임 파일은 바꾸지 않는다. lib_w2_gates.js 의 W2_OFF 와 같은 방식.
+'use strict';
+const fs = require('fs'), path = require('path');
+const GAME_ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
+function b2LineOf(root = GAME_ROOT) {
+  const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(/const B2_GATES = \{[^}]*\};/g) || [];
+  if (m.length !== 1) throw new Error('B2_GATES 줄 1회 일치 아님: ' + m.length);
+  return m[0];
+}
+function b2GatePatch(g = {}, root = GAME_ROOT) {
+  const v = k => !!g[k];
+  const cur = b2LineOf(root), to = `const B2_GATES = { market: ${v('market')}, school: ${v('school')}, treatment: ${v('treatment')}, focus: ${v('focus')} };`;
+  return cur === to ? [] : [['script.js', cur, to]];
+}
+const B2_OFF = b2GatePatch({});
+module.exports = { B2_OFF, b2GatePatch, b2LineOf };
```
**항목 이름 전후**: 활성화 전 24개 → 최종 24개. 이름이 사라진 항목 0 · 새 이름 0(문구가 바뀐 항목은 양쪽에 1번씩 나타남)
**최종 실행(원문)** — # 명령: node tests/a34_text_test.js · # 환경: head=f815d59 dirty=0 node=v22.23.5 os=Linux 6.18.44-fc-v1401 date=2026-12-08T23:35:08Z · # 종료 코드: 0 · RESULT: PASS 24/24 (a34_text_test)

## n3a_test

**최초 실행(원문)** — # 명령: node tests/n3a_test.js · # 종료 코드: 1
```
FAIL RF-17a 사건 수·순서 같음
FAIL RF-17a 사건 cond 전부 같음(N3-b 대상 2건의 floorReach {min:13} 제외)
FAIL RF-17a 선택지 cond 전부 같음(승인된 A1 [2]·[3] 제외)
FAIL RF-17a EVENT_AREA 같음
FAIL RF-17a reachFloor 와 승인된 문구 3값(N3C·A3·A4)을 뺀 EVENTS 전체 같음(확률·효과·그 밖 문구 불변)
RESULT: FAIL 87/92 (n3a_test)
```
**diff tests/n3a_test.js**(6e0f25b → f02ca56) · f02ca56..f815d59 변경: 없음
```diff
diff --git a/tests/n3a_test.js b/tests/n3a_test.js
index 22c44d5..c43738d 100644
--- a/tests/n3a_test.js
+++ b/tests/n3a_test.js
@@ -9,7 +9,7 @@ const fs = require('fs'), path = require('path'), vm = require('vm'), { execFile
 const { makeCtx, makeReporter, setAge, snap, GAME_ROOT } = require('./lib_f1_ctx.js');
 const { P3N1_OFF: P3N1_ONLY_OFF } = require('./lib_p3n1_approved.js');
 const { C8_OFF } = require('./lib_c8_approved.js');   // C8 2단계 활성화(사용자 결정 2026-12-05) 의도적 시험 변경: 활성화 전 기준과 비교할 때 C8 관문도 끈 사본을 쓴다
-const P3N1_OFF = P3N1_ONLY_OFF.concat(C8_OFF);   // P3/N1 묶음 2 · 3 · 4 활성화(사용자 승인 2026-12-04, ChatGPT 1차 QA1b 확인 뒤) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조는 관문을 끈 사본으로 한다
+const P3N1_OFF = P3N1_ONLY_OFF.concat(C8_OFF).concat(require('./lib_b2_gates.js').B2_OFF);   // 2026-12-08 B2 4개 활성화(루카 결정 카드) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조에 B2 도 끈 사본 ·   // P3/N1 묶음 2 · 3 · 4 활성화(사용자 승인 2026-12-04, ChatGPT 1차 QA1b 확인 뒤) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조는 관문을 끈 사본으로 한다
 const R = makeReporter(); const { check, test } = R;
 
 const DUN17 = ['dive1', 'routine', 'minotaur', 'expedition', 'xenos', 'purple_moth', 'high_excelia', 'guild_advisor', 'encounter_goliath', 'find_grimoire',
```
**diff tests/lib_b2_gates.js**(6e0f25b → f02ca56) · f02ca56..f815d59 변경: 없음
```diff
diff --git a/tests/lib_b2_gates.js b/tests/lib_b2_gates.js
new file mode 100644
index 0000000..68899c8
--- /dev/null
+++ b/tests/lib_b2_gates.js
@@ -0,0 +1,18 @@
+// B2 4개 활성화(루카 결정 카드 2026-12-08 "4개 활성화·기준선·병합 진행", ChatGPT QA1c 1차 통과 뒤) 공용 시험 도구.
+// 활성화 뒤 디스크의 B2_GATES 기본값은 4개 모두 true 다. 꺼진 동작 · 활성화 전 기준(875fb92)과의 비교가 필요한 시험은
+// 이 패치로 관문을 끈 격리 사본을 만든다(의도적 시험 변경). 디스크의 게임 파일은 바꾸지 않는다. lib_w2_gates.js 의 W2_OFF 와 같은 방식.
+'use strict';
+const fs = require('fs'), path = require('path');
+const GAME_ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
+function b2LineOf(root = GAME_ROOT) {
+  const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(/const B2_GATES = \{[^}]*\};/g) || [];
+  if (m.length !== 1) throw new Error('B2_GATES 줄 1회 일치 아님: ' + m.length);
+  return m[0];
+}
+function b2GatePatch(g = {}, root = GAME_ROOT) {
+  const v = k => !!g[k];
+  const cur = b2LineOf(root), to = `const B2_GATES = { market: ${v('market')}, school: ${v('school')}, treatment: ${v('treatment')}, focus: ${v('focus')} };`;
+  return cur === to ? [] : [['script.js', cur, to]];
+}
+const B2_OFF = b2GatePatch({});
+module.exports = { B2_OFF, b2GatePatch, b2LineOf };
```
**항목 이름 전후**: 활성화 전 92개 → 최종 92개. 이름이 사라진 항목 0 · 새 이름 0(문구가 바뀐 항목은 양쪽에 1번씩 나타남)
**최종 실행(원문)** — # 명령: node tests/n3a_test.js · # 환경: head=f815d59 dirty=0 node=v22.23.5 os=Linux 6.18.44-fc-v1401 date=2026-12-08T23:35:08Z · # 종료 코드: 0 · RESULT: PASS 92/92 (n3a_test)

## n3b_test

**최초 실행(원문)** — # 명령: node tests/n3b_test.js · # 종료 코드: 1
```
FAIL RF-9b 달라진 사건 = 대상 2건 — ["b2_school","hieroglyph_unlock","gods_whim","high_excelia","curse_awaken","blacksmith_forge","have_child","hero_sacrifice","guild_advisor","buy_pyonkichi","magic_sword_crozzo","encounter_goliath","buy_elemental_cloth","craft_drop_weapon","buy_dual_potion","b2_market","find_grimoire","daedalus_orb","career_choice","guild_counter","merchant_trade","farm_season","healer_s
FAIL RF-9b EVENT_AREA 동일(승인된 P-8 2건 제외)
RESULT: FAIL 89/91 (n3b_test)
```
**diff tests/n3b_test.js**(6e0f25b → f02ca56) · f02ca56..f815d59 변경: 없음
```diff
diff --git a/tests/n3b_test.js b/tests/n3b_test.js
index 687c507..ef06eef 100644
--- a/tests/n3b_test.js
+++ b/tests/n3b_test.js
@@ -5,7 +5,7 @@ const fs = require('fs'), path = require('path'), vm = require('vm'), { execFile
 const { makeCtx, makeReporter, setAge, snap, GAME_ROOT } = require('./lib_f1_ctx.js');
 const { P3N1_OFF: P3N1_ONLY_OFF } = require('./lib_p3n1_approved.js');
 const { C8_OFF } = require('./lib_c8_approved.js');   // C8 2단계 활성화(사용자 결정 2026-12-05) 의도적 시험 변경: 활성화 전 기준과 비교할 때 C8 관문도 끈 사본을 쓴다
-const P3N1_OFF = P3N1_ONLY_OFF.concat(C8_OFF);   // P3/N1 묶음 2 · 3 · 4 활성화(사용자 승인 2026-12-04, ChatGPT 1차 QA1b 확인 뒤) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조는 관문을 끈 사본으로 한다
+const P3N1_OFF = P3N1_ONLY_OFF.concat(C8_OFF).concat(require('./lib_b2_gates.js').B2_OFF);   // 2026-12-08 B2 4개 활성화(루카 결정 카드) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조에 B2 도 끈 사본 ·   // P3/N1 묶음 2 · 3 · 4 활성화(사용자 승인 2026-12-04, ChatGPT 1차 QA1b 확인 뒤) 의도적 시험 변경: 활성화 전 기준과의 바이트 대조는 관문을 끈 사본으로 한다
 const R = makeReporter(); const { check, test } = R;
 const T1 = ['mid_floor_expedition', 'deep_floor_survey'];
 const DUN17 = ['dive1', 'routine', 'minotaur', 'expedition', 'xenos', 'purple_moth', 'high_excelia', 'guild_advisor', 'encounter_goliath', 'find_grimoire',
```
**diff tests/lib_b2_gates.js**(6e0f25b → f02ca56) · f02ca56..f815d59 변경: 없음
```diff
diff --git a/tests/lib_b2_gates.js b/tests/lib_b2_gates.js
new file mode 100644
index 0000000..68899c8
--- /dev/null
+++ b/tests/lib_b2_gates.js
@@ -0,0 +1,18 @@
+// B2 4개 활성화(루카 결정 카드 2026-12-08 "4개 활성화·기준선·병합 진행", ChatGPT QA1c 1차 통과 뒤) 공용 시험 도구.
+// 활성화 뒤 디스크의 B2_GATES 기본값은 4개 모두 true 다. 꺼진 동작 · 활성화 전 기준(875fb92)과의 비교가 필요한 시험은
+// 이 패치로 관문을 끈 격리 사본을 만든다(의도적 시험 변경). 디스크의 게임 파일은 바꾸지 않는다. lib_w2_gates.js 의 W2_OFF 와 같은 방식.
+'use strict';
+const fs = require('fs'), path = require('path');
+const GAME_ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
+function b2LineOf(root = GAME_ROOT) {
+  const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(/const B2_GATES = \{[^}]*\};/g) || [];
+  if (m.length !== 1) throw new Error('B2_GATES 줄 1회 일치 아님: ' + m.length);
+  return m[0];
+}
+function b2GatePatch(g = {}, root = GAME_ROOT) {
+  const v = k => !!g[k];
+  const cur = b2LineOf(root), to = `const B2_GATES = { market: ${v('market')}, school: ${v('school')}, treatment: ${v('treatment')}, focus: ${v('focus')} };`;
+  return cur === to ? [] : [['script.js', cur, to]];
+}
+const B2_OFF = b2GatePatch({});
+module.exports = { B2_OFF, b2GatePatch, b2LineOf };
```
**항목 이름 전후**: 활성화 전 91개 → 최종 91개. 이름이 사라진 항목 1 · 새 이름 1(문구가 바뀐 항목은 양쪽에 1번씩 나타남)
```
- RF-9d ① 비대상 사건 84건 판정 → deepestFloor 읽기 0 · 층 진단 0
+ RF-9d ① 비대상 사건 87건 판정 → deepestFloor 읽기 0 · 층 진단 0
```
**최종 실행(원문)** — # 명령: node tests/n3b_test.js · # 환경: head=f815d59 dirty=0 node=v22.23.5 os=Linux 6.18.44-fc-v1401 date=2026-12-08T23:35:08Z · # 종료 코드: 0 · RESULT: PASS 91/91 (n3b_test)

## eventcond_test

**최초 실행(원문)** — # 명령: node tests/eventcond_test.js · # 종료 코드: 1
```
FAIL LK-11a 86개 · 전부 ok — []
FAIL LK-11c 사건 id 전역 유일(진단 키 EVENTS:id 와 1:1)
RESULT: FAIL 58/60 (eventcond_test)
```
**diff tests/eventcond_test.js**(6e0f25b → f02ca56) · f02ca56..f815d59 변경: 없음
```diff
diff --git a/tests/eventcond_test.js b/tests/eventcond_test.js
index 2947d1a..b609ba8 100644
--- a/tests/eventcond_test.js
+++ b/tests/eventcond_test.js
@@ -16,9 +16,10 @@ test('LK-11a 실제 EVENTS 81개 전부 형식 통과(제외 0) · 구조 동일
   // F1D4A P-8(사용자 결정 2026-11-30, DECISION_LOG v32) 의도적 시험 변경: 사건 81 → 83
   // F1D4A N4-4c(2026-11-30) 의도적 시험 변경: 사건 83 → 84(temperament)
   // P3/N1 묶음 2 · 3 · 4 활성화(사용자 승인 2026-12-04, ChatGPT 1차 QA1b 확인 뒤) 의도적 시험 변경: 사건 84 → 86(local_tavern · ares_mobilization)
-  check('LK-11a 86개 · 전부 ok', n === 86 && res.every(r => r.ok), res.filter(r => !r.ok));
+  // B2 4개 활성화(루카 결정 카드 2026-12-08 "4개 활성화·기준선·병합 진행", ChatGPT QA1c 1차 통과 뒤) 의도적 시험 변경: 사건 86 → 89(b2_market · b2_school · b2_treatment, EVENT_AREA 도 applyB2Gates 가 등록)
+  check('LK-11a 89개 · 전부 ok', n === 89 && res.every(r => r.ok), res.filter(r => !r.ok));
   check('LK-11b null 조건 0', res.filter(r => r.nul).length === 0);
-  check('LK-11c 사건 id 전역 유일(진단 키 EVENTS:id 와 1:1)', new Set(res.map(r => r.id)).size === 86);
+  check('LK-11c 사건 id 전역 유일(진단 키 EVENTS:id 와 1:1)', new Set(res.map(r => r.id)).size === 89);
   const same = T.G(`EVENTS.every(e => { const c = e.cond, sn = eventCondSnapshot(c).snap; if (c === undefined) return Object.keys(sn).length === 0 && Object.getPrototypeOf(sn) === null;
     const ks = Object.keys(c); if (Object.getPrototypeOf(sn) !== null || Object.keys(sn).join() !== ks.join()) return false;
     return ks.every(k => { const a = c[k], b = sn[k]; if (Array.isArray(a)) return Array.isArray(b) && b !== a && a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
```
**항목 이름 전후**: 활성화 전 60개 → 최종 60개. 이름이 사라진 항목 2 · 새 이름 2(문구가 바뀐 항목은 양쪽에 1번씩 나타남)
```
- LK-11a 86개 · 전부 ok
- LK-11f 판정 17372회 비교, 불일치 0
+ LK-11a 89개 · 전부 ok
+ LK-11f 판정 17978회 비교, 불일치 0
```
**최종 실행(원문)** — # 명령: node tests/eventcond_test.js · # 환경: head=f815d59 dirty=0 node=v22.23.5 os=Linux 6.18.44-fc-v1401 date=2026-12-08T23:35:08Z · # 종료 코드: 0 · RESULT: PASS 60/60 (eventcond_test)

## p4_test

**최초 실행(원문)** — # 명령: node tests/p4_test.js · # 종료 코드: 1
```
FAIL FA-T2e locationIn:[orario] 사건 = 승인 목록(healer_shift HS-1, hero_sacrifice F-D, clash·festival P3 §3.3) — ["b2_market","b2_school","b2_treatment","clash","festival","healer_shift","hero_sacrifice"]
RESULT: FAIL 166/167 (p4_test)
```
**diff tests/p4_test.js**(6e0f25b → f02ca56) · f02ca56..f815d59 변경: 없음
```diff
diff --git a/tests/p4_test.js b/tests/p4_test.js
index d05ba41..6cf011e 100644
--- a/tests/p4_test.js
+++ b/tests/p4_test.js
@@ -44,7 +44,7 @@ test('FA-T2 정적: 던전 17건 dungeonReach === true, 17건에 locationIn 없
   check('FA-T2c 17건 중 locationIn 0건', DUN17.every(id => !('locationIn' in E(T, id).cond)));
   check('FA-T2d 17건 밖 사건 조건·선택지 조건에 dungeonReach 0건', EV.filter(e => !DUN17.includes(e.id)).every(e => !('dungeonReach' in (e.cond || {})) && (e.choices || []).every(ch => !ch.cond || !('dungeonReach' in ch.cond))));
   const withO1 = EV.filter(e => e.cond && Array.isArray(e.cond.locationIn) && e.cond.locationIn.includes('orario')).map(e => e.id).sort();
-  check('FA-T2e locationIn:[orario] 사건 = 승인 목록(healer_shift HS-1, hero_sacrifice F-D, clash·festival P3 §3.3)', JSON.stringify(withO1) === JSON.stringify(['clash', 'festival', 'healer_shift', 'hero_sacrifice']), withO1);
+  check('FA-T2e locationIn:[orario] 사건 = 승인 목록(healer_shift HS-1, hero_sacrifice F-D, clash·festival P3 §3.3, b2_market · b2_school · b2_treatment = B2 4개 활성화 2026-12-08 루카 결정 카드, 의도적 시험 변경)', JSON.stringify(withO1) === JSON.stringify(['b2_market', 'b2_school', 'b2_treatment', 'clash', 'festival', 'healer_shift', 'hero_sacrifice']), withO1);
   check('HS-1 healer_shift 조건 = {age,job,locationIn:[orario]}', JSON.stringify(E(T, 'healer_shift').cond) === '{"age":[18,80],"job":["healer"],"locationIn":["orario"]}');
   // P3/N1 묶음 2 · 3 · 4 활성화(사용자 승인 2026-12-04, ChatGPT 1차 QA1b 확인 뒤) 의도적 시험 변경: C1 가′ 로 conscript 조건에 notFamiliaIn ['ares'] 가 붙는다(아레스 소속은 징집 제외). 규칙 D(출생 · 거주 rakia)는 그대로.
   check('RD-1 conscript 조건 = 출생 rakia + 거주 rakia(규칙 D) + 아레스 소속 제외(P3/N1 C1 가′)', JSON.stringify(E(T, 'conscript').cond) === '{"cage":[17,28],"origin":["rakia"],"residenceIn":["rakia"],"notFamiliaIn":["ares"]}', E(T, 'conscript').cond);
```
**항목 이름 전후**: 활성화 전 167개 → 최종 167개. 이름이 사라진 항목 1 · 새 이름 1(문구가 바뀐 항목은 양쪽에 1번씩 나타남)
```
- FA-T2e locationIn:[orario] 사건 = 승인 목록(healer_shift HS-1, hero_sacrifice F-D, clash·festival P3 §3.3)
+ FA-T2e locationIn:[orario] 사건 = 승인 목록(healer_shift HS-1, hero_sacrifice F-D, clash·festival P3 §3.3, b2_market · b2_school · b2_treatment = B2 4개 활성화 2026-12-08 루카 결정 카드, 의도적 시험 변경)
```
**최종 실행(원문)** — # 명령: node tests/p4_test.js · # 환경: head=f815d59 dirty=0 node=v22.23.5 os=Linux 6.18.44-fc-v1401 date=2026-12-08T23:35:08Z · # 종료 코드: 0 · RESULT: PASS 167/167 (p4_test)

## sync_2i_test

**최초 실행(원문)** — # 명령: node tests/sync_2i_test.js · # 종료 코드: 1
```
FAIL §8 EVENT_AREA 86개 전수(P-8 2건 · N4-4c 1건 · P3/N1 활성화 2건 포함) — 89
RESULT: FAIL 1/109
```
**diff tests/sync_2i_test.js**(6e0f25b → f02ca56) · f02ca56..f815d59 변경: 없음
```diff
diff --git a/tests/sync_2i_test.js b/tests/sync_2i_test.js
index dc9e8c4..ee548c3 100644
--- a/tests/sync_2i_test.js
+++ b/tests/sync_2i_test.js
@@ -449,7 +449,8 @@ test('§8 완전성', () => {
   // F1D4A P-8(사용자 결정 2026-11-30, DECISION_LOG v32) 의도적 시험 변경: 사건 81 → 83(falna_offer · falna_request)
   // F1D4A N4-4c(2026-11-30) 의도적 시험 변경: 사건 83 → 84(temperament)
   // P3/N1 묶음 2 · 3 · 4 활성화(사용자 승인 2026-12-04, ChatGPT 1차 QA1b 확인 뒤) 의도적 시험 변경: 사건 84 → 86(local_tavern · ares_mobilization, EVENT_AREA 도 같이 등록)
-  check('§8 EVENT_AREA 86개 전수(P-8 2건 · N4-4c 1건 · P3/N1 활성화 2건 포함)', T.G('EVENTS').every(e => T.G('EVENT_AREA')[e.id]) && T.G('EVENTS').length === 86, T.G('EVENTS').length);
+  // B2 4개 활성화(루카 결정 카드 2026-12-08 "4개 활성화·기준선·병합 진행", ChatGPT QA1c 1차 통과 뒤) 의도적 시험 변경: 사건 86 → 89(b2_market · b2_school · b2_treatment, EVENT_AREA 도 applyB2Gates 가 등록)
+  check('§8 EVENT_AREA 89개 전수(P-8 2건 · N4-4c 1건 · P3/N1 활성화 2건 · B2 활성화 3건 포함)', T.G('EVENTS').every(e => T.G('EVENT_AREA')[e.id]) && T.G('EVENTS').length === 89, T.G('EVENTS').length);
 });
 
 // ───────── §3f R1~R7 (r1 'roll' ↔ 2-i 'rebind') ─────────
```
**항목 이름 전후**: 활성화 전 109개 → 최종 109개. 이름이 사라진 항목 1 · 새 이름 1(문구가 바뀐 항목은 양쪽에 1번씩 나타남)
```
- §8 EVENT_AREA 86개 전수(P-8 2건 · N4-4c 1건 · P3/N1 활성화 2건 포함)
+ §8 EVENT_AREA 89개 전수(P-8 2건 · N4-4c 1건 · P3/N1 활성화 2건 · B2 활성화 3건 포함)
```
**최종 실행(원문)** — # 명령: node tests/sync_2i_test.js · # 환경: head=f815d59 dirty=0 node=v22.23.5 os=Linux 6.18.44-fc-v1401 date=2026-12-08T23:35:08Z · # 종료 코드: 0 · RESULT: PASS 109/109

## 합계

12개 시험 항목: 활성화 전 708 → 최종 712. 사라진 이름 8 · 새 이름 12. (사라진 이름은 모두 같은 자리의 새 문구와 짝 — 위 각 절 참조)
