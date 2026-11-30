// F1D4A P-8 팔나 수령 규칙 시험(D-P8 r1 §5 P8-1~P8-6, 사용자 결정 2026-11-30 DECISION_LOG v32).
// 표기: [합성] 상태를 시험이 직접 만든다(실제 생애에서 도달한 상태가 아님). 표시·선택은 실제 EVENTS·nextYear·showEvent·choose 를 쓴다. [정적] 소스·데이터 검사.
//       실제 생애 결과(팔나 보유율·레벨·사망)는 48k 전후 비교에서 따로 보고한다.
// 사용: node tests/p8_test.js — 실패 1건 이상이면 종료 코드 1.
const { makeCtx, makeReporter, setAge } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const fam = (T, id) => T.G('gachaData').familias.find(f => f.id === id);
const ADV = ['ares', 'ganesha', 'hephaestus', 'loki', 'freya', 'kali', 'hermes', 'astraea', 'hestia', 'takemikazuchi', 'soma'], NONADV = ['demeter', 'miach'];
// [합성] 팔나 없는 성인(또는 지정 나이)으로 시작해 지정 파밀리아에 입단시킨다(실제 rollFamilia)
function joined(T, famId, age = 20) {
  T.G('startLife()'); const s = T.S(); setAge(s, age); s.job = 'merchant'; s.hp = 100; s.flags = s.flags.filter(f => f !== 'falna');
  s.familia = null; s.familiaHistory = []; s.falnaHistory = []; s.pendingFollowup = null; s.currentEventId = null; s.falnaOfferPending = null;
  T.G(`rollFamilia(${J(famId)})`); return s;
}
const offerShown = T => J(T.buttons().map(b => b.textContent)) === J(['신에게 팔나를 받는다', '아직 받지 않는다']);
const choiceOf = (T, i) => T.G(`EVENTS.find(e => e.id === 'falna_offer').choices[${i}]`);

test('P8-T1 [합성] P8-A: 모든 파밀리아 입단에서 falnaAt 이 정해지고 role = member(데메테르·미아흐 포함)', () => {
  for (const id of ADV.concat(NONADV)) for (const seed of [1, 2, 3]) {
    const T = makeCtx({ seed }); const s = joined(T, id, 14);
    const m = s.familiaHistory[s.familiaHistory.length - 1];
    check(`P8-T1 ${id} seed${seed} falnaAt 정수 ≥ 14 · role member`, Number.isInteger(s.falnaAt) && s.falnaAt >= 14 && m && m.role === 'member', { falnaAt: s.falnaAt, role: m && m.role });
  }
  const T = makeCtx(); const src = T.G('rollFamiliaBody.toString()');
  check('P8-T1s [정적] rollFamiliaBody 에 30% 추첨(Math.random() < 0.3) 없음', !/Math\.random\(\)\s*<\s*0\.3/.test(src));
});

test('P8-T2 [합성] P8-B: 입단·예정 나이 도달은 수여하지 않고 대기 표지만(팔나·레벨·이력 불변)', () => {
  for (const id of ['loki', 'miach']) {
    const T = makeCtx(); const s = joined(T, id, 30);   // 30세 입단 → 예정 나이 = 30(이미 넘음)
    check(`P8-T2 ${id} 입단 직후 팔나 없음 · 대기 표지 = ${id}`, !s.flags.includes('falna') && s.falnaHistory.length === 0 && s.level === 0 && s.falnaOfferPending && s.falnaOfferPending.familiaId === id && s.falnaOfferPending.at === 30, { f: s.flags, p: s.falnaOfferPending, lv: s.level });
  }
  const T = makeCtx(); const s = joined(T, 'loki', 10);   // 10세 입단 → 예정 12~18
  check('P8-T2b 예정 나이 전에는 대기 표지 없음', s.falnaOfferPending === null && s.falnaAt > 10, { p: s.falnaOfferPending, at: s.falnaAt });
  setAge(s, s.falnaAt); T.G('markFalnaDue()');
  check('P8-T2c 예정 나이에 markFalnaDue → 대기 표지만(팔나 없음)', s.falnaOfferPending && !s.flags.includes('falna') && s.falnaHistory.length === 0);
});

test('P8-T3 [합성] nextYear: 대기 표지가 있으면 해를 넘기지 않고 결정 카드(난수 0)', () => {
  const T = makeCtx(); const s = joined(T, 'miach', 25);
  const age0 = s.age, ph0 = s.phase, c0 = T.calls();
  T.G('nextYear()');
  check('P8-T3 결정 카드 버튼 = [받는다, 아직 받지 않는다]', offerShown(T), T.buttons().map(b => b.textContent));
  check('P8-T3 나이·육체 나이 불변 · 난수 0 · currentEventId = falna_offer', s.age === age0 && s.phase === ph0 && T.calls() === c0 && s.currentEventId === 'falna_offer', { age: s.age, rng: T.calls() - c0 });
  check('P8-T3 자동 기본 선택 표식은 [받는다] 1개', T.buttons().filter(b => b.dataset && b.dataset.auto === 'default').map(b => b.textContent).join() === '신에게 팔나를 받는다');
});

test('P8-T4 [합성] "받는다" → 수여(플래그·이력·Lv.1·grant 전이), 대기 표지 해제, role member', () => {
  const T = makeCtx(); const s = joined(T, 'miach', 25); T.G('nextYear()');
  T.G(`choose(EVENTS.find(e => e.id === 'falna_offer').choices[0])`);
  const tr = s.falnaTransitions[s.falnaTransitions.length - 1], m = s.familiaHistory[s.familiaHistory.length - 1];
  check('P8-T4 팔나 플래그 · 이력 1 · Lv.1 · 대기 표지 null', s.flags.includes('falna') && s.falnaHistory.length === 1 && s.falnaHistory[0].familiaId === 'miach' && s.level === 1 && s.falnaOfferPending === null);
  check('P8-T4 전이 none→active grant 1건', s.falnaTransitions.length === 1 && tr.from === 'none' && tr.to === 'active' && tr.cause === 'grant', s.falnaTransitions);
  check('P8-T4 role member · falnaAt 기록', m.role === 'member' && m.falnaAt === 25);
  check('P8-T4 직업·소속 불변(팔나는 직업을 정하지 않음)', s.job === 'merchant' && s.familia.id === 'miach');
});

test('P8-T5 [합성] "아직 받지 않는다" → 팔나·레벨·이력 불변, falnaAt null, role protected, falna_declined, 다음 해 다시 안 묻음', () => {
  const T = makeCtx(); const s = joined(T, 'loki', 25); T.G('nextYear()');
  const lv0 = s.level, ab0 = J(s.abil);
  T.G(`choose(EVENTS.find(e => e.id === 'falna_offer').choices[1])`);
  const m = s.familiaHistory[s.familiaHistory.length - 1];
  check('P8-T5 팔나 없음 · 이력 0 · 레벨·능력치 불변', !s.flags.includes('falna') && s.falnaHistory.length === 0 && s.level === lv0 && J(s.abil) === ab0);
  check('P8-T5 falnaAt null · 대기 표지 null · role protected · falna_declined · 소속 유지', s.falnaAt === null && s.falnaOfferPending === null && m.role === 'protected' && s.flags.includes('falna_declined') && s.familia.id === 'loki');
  check('P8-T5 전이 0', s.falnaTransitions.length === 0, s.falnaTransitions);
  // 다음 해: 다시 결정 카드가 나오지 않는다(P8-C 가)
  let again = false; for (let y = 0; y < 3; y++) { T.G("$('choices').innerHTML = ''"); s.currentEventId = null; T.G('nextYear()'); if (s.currentEventId === 'falna_offer') again = true; if (s.cause) break; const b = T.buttons(); if (b.length) { T.G('S.currentEventId = null'); } }
  check('P8-T5b 그 뒤 3년 동안 falna_offer 재표시 0', !again);
});

test('P8-T6 [합성] P8-C falna_request: 소속·팔나 상태를 따로 검사, "청한다" → 수여', () => {
  const T = makeCtx(); const s = joined(T, 'loki', 25); T.G('nextYear()'); T.G(`choose(EVENTS.find(e => e.id === 'falna_offer').choices[1])`);
  const req = 'EVENTS.find(e => e.id === "falna_request")';
  const m = () => T.G(`(() => { const e = ${req}; const cs = eventCondSnapshot(e.cond); return cs.ok && match(cs.snap, e); })()`);
  check('P8-T6 거절 뒤 소속 중 → 조건 참', m() === true);
  const keepF = s.familia; s.familia = null; check('P8-T6 소속 없음 → 조건 거짓(팔나 상태와 별개로 소속 검사)', m() === false); s.familia = keepF;
  s.flags.push('falna'); check('P8-T6 팔나 있음 → 조건 거짓', m() === false); s.flags = s.flags.filter(f => f !== 'falna');
  setAge(s, 11); check('P8-T6 달력 나이 11 → 조건 거짓', m() === false); setAge(s, 25);
  // 효과 함수 자체도 소속·거절 표지를 따로 검사한다(사건 조건을 우회한 직접 호출 방어)
  s.familia = null; const r1 = T.G("applyFalnaChoice('request')"); check('P8-T6c 소속 없음 → request 거부(팔나 없음)', r1 === false && !s.flags.includes('falna')); s.familia = keepF;
  s.flags = s.flags.filter(f => f !== 'falna_declined'); const r2 = T.G("applyFalnaChoice('request')"); check('P8-T6d falna_declined 없음 → request 거부', r2 === false && !s.flags.includes('falna')); s.flags.push('falna_declined');
  T.G(`showEvent(${req})`); T.G(`choose(${req}.choices[0])`);
  const mm = s.familiaHistory[s.familiaHistory.length - 1];
  check('P8-T6 청한다 → 팔나 · Lv.1 · falna_declined 해제 · role member', s.flags.includes('falna') && s.level === 1 && !s.flags.includes('falna_declined') && mm.role === 'member' && s.falnaHistory.length === 1);
  check('P8-T6 수여 전이 grant', s.falnaTransitions.some(t => t.cause === 'grant' && t.to === 'active'), s.falnaTransitions);
});

test('P8-T7 [합성] 대기 표지 무효화: 탈퇴·다른 파밀리아·이미 팔나 → 표지 해제(난수 0)', () => {
  for (const [name, mut] of [['탈퇴', s => { s.familia = null; }], ['다른 파밀리아', (s, T) => { s.familia = fam(T, 'hestia'); }], ['이미 팔나', s => { s.flags.push('falna'); }]]) {
    const T = makeCtx(); const s = joined(T, 'loki', 25); mut(s, T); const c0 = T.calls();
    const v = T.G('falnaOfferValid()');
    check(`P8-T7 ${name} → falnaOfferValid 거짓 · 표지 null · 난수 0`, v === false && s.falnaOfferPending === null && T.calls() === c0);
  }
  const T = makeCtx(); const s = joined(T, 'loki', 25); s.falnaOfferPending = null; const before = J(s.flags);
  const r = T.G("applyFalnaChoice('accept')");
  check('P8-T7b 대기 표지 없이 accept → 변화 0 · 진단', r === false && J(s.flags) === before && T.G("followupDiagLog.some(d => d.event === 'falna_choice_invalid')"));
});

test('P8-T8 [합성] 팔나 4 상태: active·unbound 는 대기 표지 없음, sealed(재취득)는 대기 표지', () => {
  for (const st of ['none', 'active', 'unbound', 'sealed']) {
    const T = makeCtx(); T.G('startLife()'); const s = T.S(); setAge(s, 25); s.flags = s.flags.filter(f => f !== 'falna'); s.falnaHistory = []; s.familiaHistory = [];
    s.familia = fam(T, 'loki'); s.falnaAt = 20; s.falnaOfferPending = null;
    if (st === 'active' || st === 'unbound') s.flags.push('falna');
    if (st === 'unbound') s.familia = fam(T, 'loki');
    if (st === 'sealed') s.falnaHistory.push({ familiaId: 'freya', at: 15, membershipIndex: 0 });
    T.G('markFalnaDue()');
    const want = !(st === 'active' || st === 'unbound');
    check(`P8-T8 ${st} → 대기 표지 ${want ? '있음' : '없음'}`, !!s.falnaOfferPending === want, s.falnaOfferPending);
  }
});

test('P8-T9 [정적] 데이터·엔진 계약', () => {
  const T = makeCtx(); const fo = T.G("EVENTS.find(e => e.id === 'falna_offer')"), fr = T.G("EVENTS.find(e => e.id === 'falna_request')"), A = T.G('EVENT_AREA');
  check('P8-T9a falna_offer: system · autoChoice 0 · cond 없음 · 선택지 2(받는다/아직)', fo.system === true && fo.autoChoice === 0 && !('cond' in fo) && fo.choices.length === 2 && J(fo.choices.map(c => Object.keys(c.fx))) === '[["falnaAccept"],["falnaDecline"]]');
  check('P8-T9b falna_request: cond = 달력 12~80 · 소속 · falna_declined · 팔나 없음', J(fr.cond) === J({ cage: [12, 80], hasFamilia: true, flags: ['falna_declined'], noFlags: ['falna'] }));
  check('P8-T9c 두 사건 모두 surface(던전 아님 — 비모험자 노출 문제 없음)', J(A.falna_offer) === '["surface"]' && J(A.falna_request) === '["surface"]');
  check('P8-T9d 롤백 대상에 falnaOfferPending 등록', T.G("RBX_VALUE_FIELDS.includes('falnaOfferPending')") === true);
  const ny = T.G('nextYear.toString()');
  check('P8-T9e nextYear 추첨 후보에서 system 사건 제외', /if \(e\.system\) return false;/.test(ny));
  check('P8-T9f checkFalna 본문(수여) 불변: 플래그·이력·Lv.1·carryPotential·convertExp', /S\.flags\.push\('falna'\)/.test(T.G('checkFalnaBody.toString()')) && /carryPotential/.test(T.G('checkFalnaBody.toString()')));
  check('P8-T9g 레벨업 공식 불변(feat < level · 능력치 500)', /feat < level/.test(T.G('tryLevelUp.toString()')) && T.G('LEVELUP_ABIL') === 500);
  const startSrc = T.G('startLife.toString()');
  check('P8-T9h 새 생애는 대기 표지를 승계하지 않음', /S\.falnaOfferPending = null/.test(startSrc));
});

test('P8-T10 [합성] 자동 진행: 드라이버는 기본 선택 [받는다] 를 난수 없이 고른다', () => {
  const T = makeCtx(); const s = joined(T, 'demeter', 25); T.G('nextYear()');
  // 하네스 드라이버(tests/lib/driver_core.js)를 별도 vm 에서 읽는다. 그 vm 의 Math.random 은 세어 기본 선택 경로가 난수를 쓰지 않는지 본다
  const vm = require('vm'), fs = require('fs'), path = require('path');
  let drvRng = 0; const dctx = { Math: Object.assign(Object.create(Math), { random: () => { drvRng++; return 0.5; } }) }; vm.createContext(dctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'lib', 'driver_core.js'), 'utf8') + '\n;globalThis.__dc = driverChoose;', dctx);
  const usable = T.buttons().filter(b => typeof b.onclick === 'function'); const c0 = T.calls();
  const pick = dctx.__dc(usable, s.pendingFollowup);
  check('P8-T10b 드라이버 난수 0', drvRng === 0, drvRng);
  check('P8-T10 kind event_default · 버튼 [받는다] · 난수 0', pick && pick.kind === 'event_default' && pick.button.textContent === '신에게 팔나를 받는다' && T.calls() === c0, pick && pick.kind);
});


test('P8-T11 [합성] QA r1: 소속이 끝나거나 다른 파밀리아에 입단하면 옛 수여 대기 표지가 바로 지워진다', () => {
  { const T = makeCtx(); const s = joined(T, 'loki', 30); T.G('apply({ dropFamilia: true })');
    check('P8-T11a 탈퇴(dropFamilia) 직후 대기 표지 null', s.falnaOfferPending === null, s.falnaOfferPending); }
  { const T = makeCtx(); const s = joined(T, 'loki', 30); T.G('apply({ dropFamilia: true })'); T.G("rollFamilia('hestia')");
    check('P8-T11b 탈퇴 후 헤스티아 입단 → 대기 표지는 헤스티아(로키 아님)', s.falnaOfferPending && s.falnaOfferPending.familiaId === 'hestia', s.falnaOfferPending); }
  { const T = makeCtx(); const s = joined(T, 'loki', 30); s.falnaOfferPending = { familiaId: 'loki', at: 30 }; s.familia = null; T.G("rollFamilia('freya')");
    check('P8-T11c 옛 표지(loki)가 남은 채 다른 입단 경로 → 새 소속 기준으로 바뀜', s.falnaOfferPending && s.falnaOfferPending.familiaId === 'freya', s.falnaOfferPending); }
});
R.finish('p8_test');
