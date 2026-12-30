// JB1 시험 — 직업을 정하지 못한 인물에게 일을 고를 기회 다시 주기(루카 플레이 피드백 2026-12-24). 꺼짐으로 제출한 뒤 2026-12-30 활성화(디스크 = 켬). 끈 동작과 하나만 켠 동작은 격리 사본(patch)에서 본다.
// 표기: [정적] 소스 · 데이터 검사. [합성] startLife() 뒤 나이 · 직업 · 지원 이력을 맞추고 match · showEvent · choose 를 직접 부른다(Mock DOM). [생애] 시드를 정해 끝까지 돌린 Mock DOM 생애.
// 사용: node tests/jb1_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js'), J = require('./lib_jb1_approved.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const LINE = (JS.match(/const JB1_GATES = \{[^}]*\};/g) || [])[0];
const gate = (again, wait) => { const to = `const JB1_GATES = { again: ${again}, wait: ${wait} };`; return LINE === to ? [] : [['script.js', LINE, to]]; };
const CODE = J.jb1Block(JS).split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
const EV = id => `EVENTS.find(e => e.id === '${id}')`, NEW = EV('jb1_work_again');
const at = (age, job = 'child', phase = age) => `startLife(); document.getElementById('choices').innerHTML = ''; S.age = S.chronologicalAge = ${age}; S.phase = S.physicalAge = ${phase}; S.familia = null; S.employer = null; S.hp = 50; S.job = '${job}'; S.application = { current: null, history: [], blocked: [] };`;
const rej = age => `S.application.history.push({ route: 'self_apply', at: ${age}, attempt: 1, familiaId: 'loki', outcome: 'rejected' });`;
const ok = (T, id) => T.G(`match(${EV(id)}.cond, ${EV(id)})`);
const orario = "S.location = { ...S.location, regionId: 'orario' };";

test('JB1-0 [정적] 관문 · 블록', () => {
  check('JB1-0a 디스크 관문 줄 = 둘 다 켬(1회, 2026-12-30 활성화)', LINE === 'const JB1_GATES = { again: true, wait: true };' && JS.split('const JB1_GATES = ').length === 2, LINE);
  check('JB1-0b 블록에 Math.random · S 대입 없음', !/Math\.random/.test(CODE) && !/\bS(\.[\w$]+)*\s*(=(?!=|>)|\+=|-=|\+\+|--)/.test(CODE));
});
test('JB1-1 [합성 · 끔] 지금 동작 그대로', () => {
  const T = makeCtx({ patch: gate(false, false) }), O = makeCtx({ patch: J.jb1Off(ROOT) }), ser = 'JSON.stringify([EVENTS, EVENT_AREA])';
  check('JB1-1a 사건 데이터 = JB1 을 뺀 판', T.G(ser) === O.G(ser)); check('JB1-1b match · choiceVerdict 를 감싸지 않음', T.G('match.toString() + choiceVerdict') === O.G('match.toString() + choiceVerdict'));
  T.G(at(30)); check('JB1-1c 직업 없이도 career_pivot 이 나옴(지금 동작)', ok(T, 'career_pivot') === true);
  T.G(at(15) + rej(14)); check('JB1-1d 쉬는 기간에도 입단 사건이 나옴(지금 동작)', T.G(`${EV('join')}.cond.cage[1]`) === 22 && T.G(`match({ cage: [12, 22] }, ${EV('join')})`) === true);
});
test('JB1-2 [정적 · 켠 사본] 사건 데이터', () => {
  const T = makeCtx({ patch: gate(true, true) });
  check('JB1-2a 사건 1개 추가 · career_choice 바로 뒤 · 지상 사건', T.G("EVENTS.filter(e => e.id === 'jb1_work_again').length") === 1 && T.G("EVENTS[EVENTS.findIndex(e => e.id === 'career_choice') + 1].id") === 'jb1_work_again' && T.G('JSON.stringify(EVENT_AREA.jb1_work_again)') === '["surface"]');
  check('JB1-2b 조건 형식 검사 통과', T.G(`eventCondSnapshot(${NEW}.cond).ok`) === true);
  const jobs = id => T.G(`JSON.stringify(${EV(id)}.choices.filter(c => c.fx.job).map(c => [c.fx, c.cond || null]))`);
  check('JB1-2c 일자리 7개의 효과 · 지역 조건 = career_choice 와 같음', jobs('jb1_work_again') === jobs('career_choice') && T.G(`${NEW}.choices.filter(c => c.fx.job).length`) === 7);
  check('JB1-2d 다시 불러도 한 번만 적용', T.G('applyJB1Gates()') === false && T.G("EVENTS.filter(e => e.id === 'jb1_work_again').length") === 1);
});
test('JB1-3 [합성 · 켠 사본] again 조건', () => {
  const T = makeCtx({ patch: gate(true, false) });
  for (const [age, job, phase, want] of [[15, 'child', 15, false], [16, 'child', 16, true], [60, 'child', 60, true], [61, 'child', 61, false], [150, 'child', 50, true], [30, 'merchant', 30, false], [30, 'adventurer', 30, false], [50, 'retired', 50, false]]) {
    T.G(at(age, job, phase)); check(`JB1-3a ${age}세(육체 ${phase}) ${job}: ${want ? '나옴' : '안 나옴'}`, ok(T, 'jb1_work_again') === want);
  }
  T.G(at(30)); check('JB1-3b 직업이 없으면 career_pivot 이 안 나옴', ok(T, 'career_pivot') === false);
  T.G(at(30, 'merchant')); check('JB1-3c 직업이 있으면 career_pivot 그대로', ok(T, 'career_pivot') === true);
  const vis = () => T.G(`visibleChoices(${NEW}).map(c => c.label)`), JOIN = '다시 파밀리아의 문을 두드린다';
  T.G(at(35)); check('JB1-3d 35세까지 입단 선택지', vis().includes(JOIN)); T.G(at(36)); check('JB1-3e 36세부터 입단 선택지 없음 · 일자리는 남음', !vis().includes(JOIN) && vis().length >= 6, vis());
  T.G(at(20) + "S.familia = gachaData.familias.find(f => f.id === 'loki');"); check('JB1-3f 소속이 있으면 입단 선택지 없음', !vis().includes(JOIN));
});
test('JB1-4 [합성 · 켠 사본] wait 조건', () => {
  const T = makeCtx({ patch: gate(false, true) }), J1 = "S.race = gachaData.races.find(r => r.id === 'amazon');", J2 = "S.race = gachaData.races.find(r => r.id === 'human');";
  T.G(at(15) + J1 + rej(14)); check('JB1-4a 클로에 상황(14세에 떨어진 15세): 입단 사건을 미룸', ok(T, 'join') === false);
  T.G(at(16) + J1 + rej(14)); check('JB1-4b 쉬는 기간(2년)이 끝나면 다시 나옴', ok(T, 'join') === true);
  T.G(at(15) + J2 + rej(14)); check('JB1-4c join_hard 도 미룸', ok(T, 'join_hard') === false && ok(T, 'career_choice') === false);
  T.G(at(22) + J1 + rej(21)); check('JB1-4d 미루면 나이 범위를 넘는 때는 미루지 않음', ok(T, 'join') === true);
  T.G(at(20) + J1 + rej(20)); check('JB1-4e 기간 끝이 나이 상한과 같으면 미룸', ok(T, 'join') === false);
  T.G(at(18) + J1 + rej(3) + rej(5) + rej(7) + rej(17)); check('JB1-4f 생애 지원 상한은 쉬는 기간으로 보지 않음(미루지 않음)', ok(T, 'join') === true);
  T.G(at(15) + J1 + "S.application.history.push({ route: 'scout', at: 14, attempt: null, familiaId: 'loki', outcome: 'rejected', direct: true });"); check('JB1-4g 신의 직접 권유 기록은 세지 않음', ok(T, 'join') === true);
  T.G(at(15) + J1 + 'delete S.application;'); check('JB1-4h 지원 이력이 없어도 예외 없음', ok(T, 'join') === true);
  check('JB1-4i wait 만 켜면 사건은 늘지 않음', T.G("EVENTS.some(e => e.id === 'jb1_work_again')") === false);
});
test('JB1-5 [합성 · 켠 사본] 실제 showEvent · choose', () => {
  const T = makeCtx({ patch: gate(true, true) });
  const pick = (re, pre = '', rnd = 0.5) => T.G(at(20) + orario + pre + `(() => { const e = ${NEW}, shown = showEvent(e), c = visibleChoices(e).find(c => ${re}.test(c.label)), m = Math.random; Math.random = () => ${rnd}; try { choose(c); } finally { Math.random = m; }
      return { shown, job: S.job, since: S.jobSince, emp: S.employer && S.employer.id, fam: S.familia && S.familia.id, falna: hasFalna(), once: S.done.includes(e.id), follow: S.pendingFollowup && S.pendingFollowup.kind, cause: S.cause || null }; })()`);
  for (const [re, job, emp] of [['/길드/', 'guild_staff', 'guild'], ['/주점/', 'waitstaff', 'hostess'], ['/상점/', 'merchant', null], ['/농장/', 'farmer', null], ['/치유사/', 'healer', null], ['/대장간/', 'blacksmith', null], ['/서포터/', 'supporter', null]]) {
    const r = pick(re); check(`JB1-5a ${job}: 직업만 바뀜(소속 · 팔나 그대로) · 근속 시작 20세`, r.shown === true && r.job === job && r.since === 20 && r.emp === emp && !r.fam && !r.falna && !r.cause, r);
  }
  const stay = pick('/지금처럼/'); check('JB1-5b 지금처럼 지낸다: 직업 없음 그대로 · 사건은 소진되지 않음', stay.job === 'child' && stay.once === false && !stay.cause, stay);
  T.G('var __ev = GameCore.Recruit.evaluateApplication;');
  const force = o => `GameCore.Recruit = { ...GameCore.Recruit, evaluateApplication: () => ({ p: 0.5, roll: 0.5, outcome: '${o}' }) };`;
  let r = null; try { r = pick('/파밀리아/', force('rejected')); } catch (e) { r = { err: String(e) }; }
  check('JB1-5c 입단에 떨어지면 서포터 / 지금 생활 후속 선택이 이어짐', r.follow === 'recruit_after_fail' && r.job === 'child' && !r.fam, r);
  r = pick('/파밀리아/', force('accepted')); check('JB1-5d 입단에 붙으면 소속과 직업이 생김', !!r.fam && r.job !== 'child', r);
});
// QA1(ChatGPT 1차 수정 2026-12-25): 쉬는 기간에도 일자리는 고를 수 있고 입단 재도전만 숨는다. 관문을 각각 · 함께 켠 사본 모두 확인
const BTN = T => T.buttons().map(b => b.textContent), JOBS7 = 7, REJOIN = '다시 파밀리아의 문을 두드린다';
for (const [name, a, w] of [['again만', true, false], ['둘 다', true, true]]) test(`JB1-7 [합성 · 켠 사본 ${name}] 쉬는 기간`, () => {
  const T = makeCtx({ patch: gate(a, w) }), show = age => { T.G(at(age) + orario + rej(14)); const s0 = T.G(`(() => { const c = JSON.stringify(S); visibleChoices(${NEW}); return c === JSON.stringify(S); })()`), n0 = T.calls(); const m = ok(T, 'jb1_work_again'); T.G(`visibleChoices(${NEW})`); const pure = s0 && T.calls() === n0; const shown = T.G(`showEvent(${NEW})`); return { m, shown, pure, btn: BTN(T), rng: T.calls() - n0 }; };
  // 사건은 16세부터라 실제 생애에서는 15세에 나오지 않는다. 7a · 7b 는 실제 조건(15세 거절 → 16세), 7c 는 검수 요청 상태(14세 거절 → 15세)에서 showEvent 를 직접 불러 선택지 표시만 본다
  T.G(at(16) + orario + rej(15)); const n1 = T.calls(), v = T.G(`(() => { const c = JSON.stringify(S); const r = { m: match(${NEW}.cond, ${NEW}), lab: visibleChoices(${NEW}).map(x => x.label) }; r.same = c === JSON.stringify(S); return r; })()`);
  check('JB1-7a 15세 거절 → 16세: 사건은 후보에 남음 · 판정이 S 와 난수를 바꾸지 않음', v.m === true && v.same && T.calls() === n1, v);
  T.G(`showEvent(${NEW})`); const b = BTN(T); check('JB1-7b 실제 버튼: 일자리 7개 + 지금처럼 = 8개, 입단 재도전만 없음', b.length === JOBS7 + 1 && !b.includes(REJOIN), b);
  const f15 = show(15); check('JB1-7c 14세 거절 → 15세 선택지 표시: 일자리 7개 · 입단 재도전 숨김 · S · 난수 그대로', f15.shown === true && f15.pure && f15.rng === 0 && f15.btn.length === JOBS7 + 1 && !f15.btn.includes(REJOIN), f15);
  const f16 = show(16); check('JB1-7d 14세 거절 → 16세(쉬는 기간 끝): 입단 재도전이 다시 보임', f16.m === true && f16.btn.length === JOBS7 + 2 && f16.btn.includes(REJOIN), f16.btn);
  T.G(at(16) + orario + rej(15) + `showEvent(${NEW});`); T.buttons().find(x => /상점/.test(x.textContent)).onclick();
  const nx = BTN(T); check('JB1-7e 쉬는 기간에 일자리를 누르면 직업이 바뀌고 다음 해 단추가 나옴', T.G('S.job') === 'merchant' && T.G('S.jobSince') === 16 && nx.length === 1 && nx[0] === '다음 해로', nx);
  T.buttons()[0].onclick(); check('JB1-7f 다음 해로 진행', T.G('S.age') >= 17 || T.G('!!S.cause'), T.G('S.age'));
  T.G(at(16) + orario + rej(15) + `S.currentEventId = 'jb1_work_again'; chooseBody(${NEW}.choices.find(c => c.fx.recruit));`);
  check('JB1-7g 숨은 재도전을 직접 불러도 거부(지원 기록 그대로)', T.G('S.application.history.length') === 1 && T.G('S.application.blocked.length') === 0 && T.G('S.job') === 'child');
  T.G(at(30) + rej(17) + rej(19) + rej(21) + rej(23)); const cap = T.G(`visibleChoices(${NEW}).map(x => x.label)`); check('JB1-7h 생애 지원 상한을 다 쓴 뒤에도 재도전만 숨음', !cap.includes(REJOIN) && cap.length >= 6, cap);
  T.G(at(15) + rej(14)); const hold = ['join', 'join_hard', 'career_choice'].map(id => T.G(`jb1Hold(${EV(id)})`)); check(`JB1-7i 쉬는 기간의 join · join_hard · career_choice: ${w ? '미룸' : '그대로 나옴'}`, hold.every(x => x === w), hold);
});
test('JB1-8 [합성 · wait만] 선택지 판정 그대로', () => { const T = makeCtx({ patch: gate(false, true) }), O = makeCtx({ patch: J.jb1Off(ROOT) }); check('JB1-8a choiceVerdict 를 감싸지 않음', T.G('choiceVerdict.toString()') === O.G('choiceVerdict.toString()')); });
test('JB1-6 [생애] 끝까지 — 켠 사본에서 직업 없는 인물이 일을 얻음', () => {
  const T = makeCtx({ seed: 20261104, patch: gate(true, true) }); let shown = 0, got = 0, bad = 0, lives = 0;
  for (let i = 0; i < 120; i++) {
    T.G('startLife()'); lives++;
    for (let a = 0; a < 3000 && !T.G('!!S.cause'); a++) {
      const id = T.G('S.currentEventId'), job = T.G('S.job'), bs = T.buttons().filter(b => typeof b.onclick === 'function');
      if (!bs.length) { bad++; break; }
      const want = { career_choice: '모험자 파밀리아에 들어간다', join: '파밀리아의 문을 두드리고 다닌다', join_hard: '끈질기게 문을 두드린다' }[id];
      if (id === 'jb1_work_again' && !T.G('!!S.pendingFollowup')) { shown++; if (job !== 'child') bad++; }
      if (id === 'career_pivot' && job === 'child') bad++;
      (bs.find(b => b.textContent === want) || bs[T.G(`Math.floor(Math.random() * ${bs.length})`)]).onclick();
      if (id === 'jb1_work_again' && T.G('S.job') !== 'child') got++;
    }
    if (!T.G('!!S.cause')) bad++;
  }
  check('JB1-6a 다시 고르기 사건이 실제로 나오고 일을 얻음', shown > 0 && got > 0, { lives, shown, got }); check('JB1-6b 직업이 있는데 나오거나, 직업 없이 career_pivot 이 나오거나, 멈춘 생애 0', bad === 0, bad);
  check('JB1-6c 동기화 불변식 기록 0', T.G('syncInvariantLog.length') === 0, T.G('JSON.stringify(syncInvariantLog.slice(0, 3))'));
});
// 2026-12-30 합친 판: 나중에 main 에 들어온 학구(PT3-E) · 올해의 초점(FX2)과 만나는 곳
for (const o of ['accepted', 'rejected']) test(`JB1-9 [합성] 학구를 도중에 떠나 유년기로 돌아온 인물 — 입단 재도전 ${o}`, () => {
  const T = makeCtx({ seed: 7 });
  T.G(at(12) + orario); const r = T.G(`(() => { const e = ${NEW}, set = a => { S.age = S.chronologicalAge = S.phase = S.physicalAge = a; }; const enroll = pt3eEnroll(); set(17); const student = match(e.cond, e); apply({ dropFamilia: true }); set(18); const back = { job: S.job, falna: deriveFalnaState() }, m = match(e.cond, e); showEvent(e);
    const n = syncInvariantLog.length; GameCore.Recruit = { ...GameCore.Recruit, evaluateApplication: () => ({ p: 0.5, roll: 0.5, outcome: '${o}' }) }; choose(e.choices.find(c => c.fx.recruit));
    return { enroll, student, back, m, job: S.job, fam: S.familia && S.familia.kind !== 'academy' ? S.familia.id : null, falna: deriveFalnaState(), log: syncInvariantLog.length - n }; })()`);
  check('JB1-9a 학생에게는 나오지 않고, 도중에 떠나면(팔나 unbound) 나옴', r.enroll === true && r.student === false && r.back.job === 'child' && r.back.falna === 'unbound' && r.m === true, r);
  check(`JB1-9b ${o}: ${o === 'accepted' ? '새 소속 · 팔나 active' : '소속 없음 · 팔나 unbound 그대로'} · 불변식 기록 0`, r.log === 0 && (o === 'accepted' ? !!r.fam && r.falna === 'active' : !r.fam && r.falna === 'unbound' && r.job === 'child'), r);
});
test('JB1-10 [합성] 올해의 초점과 겹침', () => {
  const T = makeCtx({}), w = f => { T.G(at(20) + `b2FocusUi = '${f}'; b2FocusAge = S.age;`); return T.G(`b2FocusWeight(${NEW})`); }, base = w('auto');
  check("JB1-10a 유년기 '일' 초점이면 다시 고르기 비중 1.5배(career_choice 와 같은 배율 · 한 번만)", Math.abs(w('work') / base - 1.5) < 1e-9 && T.G(`b2FocusWeight(${EV('career_choice')})`) / base === 1.5, [base, w('work')]);
  check("JB1-10b '휴식' 초점은 그대로(쉬는 사건도 위험 사건도 아님)", w('rest') === base, w('rest'));
});
R.finish('jb1');
