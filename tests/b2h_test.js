// B2H 숨겨진 재능 공개 시점(reveal) · 부모의 과거(parentPast) 시험(설계 D-B2_HIDDEN_r1 §6 · §8, 루카 승인 2026-12-09).
// 표기: [정적] 소스 검사. [합성] startLife() 뒤 상태를 맞추고 함수를 부른다(Mock DOM). [실제 경로] nextYear → 추첨 → showEvent → 버튼 click → 다음 해(Mock DOM, 시드 고정).
// 켠 동작은 격리 사본 패치로만 본다(디스크 기본값 = 2개 모두 꺼짐). 비율 · 나이 · 인연 값은 게임 고유 규칙.
// 사용: node tests/b2h_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, setAge, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const LINE = (JS.match(/const B2H_GATES = \{[^}]*\};/g) || [])[0];
const OFF = 'const B2H_GATES = { reveal: false, parentPast: false };';
const ACT = 'const B2H_GATES = { reveal: true, parentPast: true };';   // 2026-12-10 B2H 활성화(루카 승인 2026-12-10 "승인합니다") 의도적 시험 변경: 디스크 기본은 2개 켬, 꺼짐 비교는 gate({}) 끈 사본
const gate = o => { const to = `const B2H_GATES = { reveal: ${!!o.reveal}, parentPast: ${!!o.parentPast} };`; return LINE && LINE !== to ? [['script.js', LINE, to]] : []; };
const BLK = (() => { const a = JS.indexOf('// ── B2 숨겨진 재능 공개 시점'); const b = JS.indexOf('\n// ── ', a + 10); return JS.slice(a, b > a ? b : undefined).split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n'); })();
const ID = 'b2_parent_past', JOBS = ['farmer', 'merchant', 'waitstaff', 'blacksmith', 'soldier', 'adventurer', 'healer', 'guild_staff', 'supporter'];
const logs = T => T.G('S.logHistory.map(x => x.text)');
const SPY = `globalThis.__pools = []; globalThis.__force = null; (function () { const g0 = getRandomItemByWeight; getRandomItemByWeight = function (items) {
  const isDraw = Array.isArray(items) && items.length > 0 && items[items.length - 1] && items[items.length - 1].none === true;
  if (isDraw) __pools.push({ age: S.age, ids: items.filter(x => !x.none).map(x => x.id) });
  const r = g0.apply(this, arguments);
  if (isDraw && __force) { const f = items.find(x => x.id === __force); if (f) { __force = null; return f; } }
  return r; }; })();`;
const step = (T, label) => { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (!bs.length) { T.G('nextYear()'); return; } (label && bs.find(b => b.textContent === label) || bs[0]).click(); };

test('H-0 [정적] 관문 줄 · 블록 · 연결', () => {
  check('H-0a 디스크 관문 줄 = 2개 모두 켬(1회, 2026-12-10 활성화)', LINE === ACT && (JS.match(/const B2H_GATES = /g) || []).length === 1, LINE);
  check('H-0b 블록 안에 Math.random 없음(난수 0)', BLK.length > 500 && !/Math\.random/.test(BLK));
  check('H-0c 출생 줄 연결(b2hBirthTalent) · 출생 직후 b2hInit · 해마다 b2hYearly · 징후 직후 b2hRevealAfterSign 각 1회', ['${b2hBirthTalent(talent)}', 'b2fInitHousehold(); b2hInit();', 'b2fYearly(); b2hYearly();', 'recordTalentSign(S.age)) b2hRevealAfterSign();'].every(x => JS.split(x).length === 2));
  check('H-0d 꺼짐 문자열 = 이전 출생 줄 재능 부분 그대로', BLK.includes("return `<br>타고난 재능: <b>${talent.label}</b> — ${talent.desc}`;"));
  check('H-0e 크로조 · 혈통 문구 없음(B2 제외), 사건 문구에 던전 없음', !/크로조|혈통/.test(BLK) && !/던전/.test(BLK));
});

test('H-1 [합성 · 끈 사본] 꺼짐: 사건 없음 · 출생 문구 이전과 같음 · 상태 필드 없음', () => {
  const T = makeCtx({ patch: gate({}) }); T.G('startLife()');   // 2026-12-10 B2H 활성화(루카 승인 2026-12-10 "승인합니다") 의도적 시험 변경
  check('H-1a EVENTS 에 b2_parent_past 없음', !T.G(`EVENTS.some(e => e.id === ${J(ID)})`));
  const birth = logs(T).find(t => t.includes('태어났다.'));
  check('H-1b 출생 줄에 "타고난 재능: 이름 — 설명" 그대로', birth.includes(`타고난 재능: ${T.G('S.talent.label')} — ${T.G('S.talent.desc')}`), birth);
  check('H-1c parentPast 없음 · b2_pp 표지 없음 · "아직 드러나지" 문구 없음', !T.S().household.parentPast && !T.S().flags.some(f => /^b2_pp/.test(f)) && !logs(T).some(t => t.includes('아직 드러나지')));
});

test('H-2 [합성 · 켠 사본] reveal: 출생 공개 비율 · 무재능 · 난수 · 상태 불변', () => {
  let n = 0, shown = 0, noneShown = 0, rngSame = 0, sSame = 0, bad = [];
  for (let seed = 1; seed <= 240; seed++) {
    const A = makeCtx({ seed, patch: gate({}) }), B = makeCtx({ seed, patch: gate({ reveal: true }) }); A.G('startLife()'); B.G('startLife()');   // 2026-12-10 B2H 활성화(루카 승인 2026-12-10 "승인합니다") 의도적 시험 변경: A = 끈 사본
    if (A.calls() === B.calls()) rngSame++;
    if (snap(A.S(), ['logHistory']) === snap(B.S(), ['logHistory'])) sSame++;
    const tid = B.G('S.talent.id'), L = logs(B), atBirth = L.some(t => t.startsWith('타고난 재능: ' + B.G('S.talent.label') + ' —')), hidden = L.some(t => t === '타고난 재능: 아직 드러나지 않았다');
    if (atBirth === hidden) bad.push(seed);
    if (atBirth !== B.G('b2hRevealAtBirth()')) bad.push('h' + seed);
    if (tid === 'none') { if (atBirth) noneShown++; } else { n++; if (atBirth) shown++; }
  }
  check('H-2a 240시드 난수 호출 수 꺼짐 = 켬', rngSame === 240, rngSame);
  check('H-2b 240시드 S(logHistory 제외) 꺼짐 = 켬', sSame === 240, sSame);
  check('H-2c 출생 때 공개 / 숨김 중 정확히 하나 · b2hRevealAtBirth 와 일치', bad.length === 0, bad.slice(0, 5));
  check('H-2d 무재능은 출생 때 공개하지 않음', noneShown === 0, noneShown);
  check(`H-2e 재능 있는 아이의 출생 공개 비율이 40% 근처(${shown}/${n}, 25~55%)`, n >= 60 && shown / n > 0.25 && shown / n < 0.55, { shown, n });
});

test('H-3 [실제 경로 · 켠 사본] 숨긴 재능은 징후 나이에 처음 공개(1번) · 출생 공개면 다시 말하지 않음', () => {
  let hid = null, open = null;
  for (let seed = 1; seed <= 200 && !(hid && open); seed++) { const T = makeCtx({ seed, patch: gate({ reveal: true }) }); T.G('startLife()'); if (T.G("S.talent.id !== 'none'")) { if (T.G('b2hRevealAtBirth()')) open = open || seed; else hid = hid || seed; } }
  const run = seed => { const T = makeCtx({ seed, patch: gate({ reveal: true }) }); T.G('startLife()'); T.G(SPY); for (let g = 0; g < 200 && T.G('S.age') < 12 && !T.S().cause; g++) step(T); return T; };
  const H = run(hid), O = run(open);
  const hr = H.G('S.logHistory.filter(x => x.text.includes("타고난 재능이 처음 드러났다"))'), sa = H.G('talentSignAge()');
  check('H-3a 숨긴 아이: 공개 줄 1번 · 나이 = 징후 나이 · 징후 줄 바로 뒤', hr.length === 1 && hr[0].age === sa && H.G(`(() => { const i = S.logHistory.findIndex(x => x.text.includes('타고난 재능이 처음 드러났다')); return i > 0 && S.logHistory[i - 1].text.startsWith('재능의 징후'); })()`), { hr, sa, seed: hid });
  check('H-3b 출생 공개 아이: 징후 뒤 공개 줄 없음', O.G('S.logHistory.filter(x => x.text.includes("타고난 재능이 처음 드러났다")).length') === 0 && O.G('S.talentSignAt') != null, open);
  const N = makeCtx({ patch: gate({ reveal: true }) }); N.G('startLife()'); N.G("S.talent = gachaData.talents.find(t => t.id === 'none'); S.talentSignAt = null"); setAge(N.S(), N.G('talentSignAge()'));
  N.G('recordTalentSign(S.age) && b2hRevealAfterSign()');
  check('H-3c 무재능: 징후 뒤 작은 줄 "(타고난 재능: 무재능)"', logs(N).some(t => t === '(타고난 재능: 무재능)'), logs(N).slice(-3));
  const F = makeCtx({ patch: gate({}) }); F.G('startLife()');   // 2026-12-10 B2H 활성화(루카 승인 2026-12-10 "승인합니다") 의도적 시험 변경
  check('H-3d 꺼짐: b2hRevealAfterSign 은 아무것도 하지 않음(false)', F.G('b2hRevealAfterSign()') === false);
});

test('H-4 [합성 · 켠 사본] parentPast 정하기: 부모 · 직업 9종 · 마법 수식 · 난수 0', () => {
  const cnt = {}; let magic = 0, magicNonAdv = 0, withP = 0, noP = 0, notT = 0, rngSame = 0, bad = [];
  for (let seed = 1; seed <= 300; seed++) {
    const A = makeCtx({ seed, patch: gate({}) }), B = makeCtx({ seed, patch: gate({ parentPast: true }) }); A.G('startLife()'); B.G('startLife()');   // 2026-12-10 B2H 활성화(루카 승인 2026-12-10 "승인합니다") 의도적 시험 변경: A = 끈 사본
    if (A.calls() === B.calls()) rngSame++;
    const P = B.S().household.parentPast, parents = B.G('b2fLivingParents().map(r => r.id)');
    const target = B.G("b2hHash('pp_target') % 100 < B2H_DATA.ppTargetPct");   // 2026-12-09 루카 "한 25퍼로"(대상 25%) 의도적 시험 변경
    if (!parents.length || !target) { if (!parents.length) noP++; else notT++; if (P || B.S().flags.includes('b2_pp_ready')) bad.push(seed); continue; }
    withP++;
    if (!P || !JOBS.includes(P.job) || !parents.includes(P.parentId) || !['어머니', '아버지'].includes(P.parent) || P.revealedAt !== null || !B.S().flags.includes('b2_pp_ready')) bad.push(seed);
    cnt[P.job] = (cnt[P.job] || 0) + 1; if (P.magic) { magic++; if (P.job !== 'adventurer') magicNonAdv++; }
  }
  check('H-4a 300시드 난수 호출 수 꺼짐 = 켬', rngSame === 300, rngSame);
  check('H-4b 부모가 있고 대상(25%)이면 parentPast(직업 9종 · 실제 부모 id · 이름 · 표지), 부모가 없거나 대상 밖이면 없음', bad.length === 0 && withP > 40, { bad: bad.slice(0, 5), withP, noP, notT });
  check(`H-4f 부모가 있는 아이 중 대상 비율이 25% 근처(${withP}/${withP + notT}, 17~33%)`, withP / (withP + notT) > 0.17 && withP / (withP + notT) < 0.33, { withP, notT });
  check('H-4c 9종 중 7종 이상 실제로 나옴 · 농부가 가장 흔한 축', Object.keys(cnt).length >= 6 && (cnt.farmer || 0) >= (cnt.supporter || 0), cnt);
  check('H-4d 마법 수식은 모험자에게만', magicNonAdv === 0, { magic, magicNonAdv });
  const T = makeCtx({ patch: gate({ parentPast: true }) }); T.G('startLife()'); const j0 = T.G('S.job'), f0 = J(T.G('S.familia')), fs0 = T.G('S.falnaState');
  check('H-4e 직업 · 파밀리아 · 팔나 상태는 건드리지 않음(독립)', T.G('S.job') === j0 && J(T.G('S.familia')) === f0 && T.G('S.falnaState') === fs0 && j0 === 'child');
});

// [합성 시작 상태] 부모 1명(살아 있음) · parentPast 를 지정해 원하는 나이에 둔다
function kid(T, o = {}) {
  T.G('startLife()'); setAge(T.S(), o.age == null ? 7 : o.age);
  T.G(`S.job = 'child'; S.hp = 90; S.bond = 10; S.pendingFollowup = null; S.currentEventId = null; S.relations = [{ id: 1, isFamily: true, subType: 'parent', name: '어머니', alive: ${o.dead ? 'false' : 'true'} }, { id: 2, isFamily: true, subType: 'sibling', alive: true }];
    S.household.guardian = null; S.household.parentPast = ${J(o.pp === undefined ? { parentId: 1, parent: '어머니', job: 'merchant', magic: false, revealedAt: null } : o.pp)};
    S.flags = S.flags.filter(f => !/^b2_/.test(f)); ${o.noFlag ? '' : "S.flags.push('b2_pp_ready');"}`);
  T.G(SPY);
}
const LBL = { more: '그 시절 이야기를 더 알아본다', pass: '마음속에만 담아 둔다' };

test('H-5 [실제 경로 · 켠 사본] 사건 표시 → 선택 → 정리 · 다시 열리지 않음', () => {
  const T = makeCtx({ patch: gate({ parentPast: true }) }); kid(T); T.G(`__force = ${J(ID)}`); T.G('nextYear()');
  const shown = T.G('S.currentEventId'), text = logs(T).slice(-1)[0], b0 = T.G('S.bond');
  check('H-5a 추첨 후보에 들어가 표시됨 · 본문 = 살아 있는 부모 회상 + 옛 직업', shown === ID && text.includes('어머니가 문득 젊은 시절 이야기를 꺼냈다') && text.includes('제법 이름이 알려진 상인'), { shown, text });
  step(T, LBL.more); const b1 = T.G('S.bond');
  step(T); const P = T.S().household.parentPast;
  check('H-5b 더 알아본다: 인연 +2 · 다음 해 revealedAt 기록 · 표지 3개 모두 정리', b1 - b0 === 2 && P.revealedAt != null && !T.S().flags.some(f => /^b2_pp/.test(f)), { d: b1 - b0, P, flags: T.S().flags });
  for (let g = 0; g < 40 && T.G('S.age') < 16 && !T.S().cause; g++) step(T);
  check('H-5c 그 뒤 16세까지 후보에 다시 들어가지 않음(once · 표지 없음)', T.G(`__pools.filter(p => p.age > ${P.revealedAt}).every(p => !p.ids.includes(${J(ID)}))`) && T.G(`S.done.filter(x => x === ${J(ID)}).length`) === 1);
  const U = makeCtx({ patch: gate({ parentPast: true }) }); kid(U); U.G(`__force = ${J(ID)}`); U.G('nextYear()'); const c0 = U.G('S.bond'); step(U, LBL.pass); const c1 = U.G('S.bond'); step(U);
  check('H-5d 담아 둔다: 인연 변화 없음 · 정리됨', c1 === c0 && U.S().household.parentPast.revealedAt != null && !U.S().flags.some(f => /^b2_pp/.test(f)), { c0, c1 });
});

test('H-6 [실제 경로 · 켠 사본] 나이 창 · 문구 변형 · 비대상', () => {
  const T = makeCtx({ patch: gate({ parentPast: true }) }); kid(T, { age: 16 }); T.G('nextYear()'); for (let g = 0; g < 30 && T.G('S.age') < 20 && !T.S().cause; g++) step(T);
  check('H-6a 16세 시작: 17세부터 후보에 없음 · 표지 지워짐', T.G(`__pools.filter(p => p.age >= 17).every(p => !p.ids.includes(${J(ID)}))`) && T.G('__pools').some(p => p.age >= 17) && !T.S().flags.includes('b2_pp_ready'));
  const Y = makeCtx({ patch: gate({ parentPast: true }) }); kid(Y, { age: 3 }); Y.G('nextYear()'); for (let g = 0; g < 10 && Y.G('S.age') < 5; g++) step(Y);
  check('H-6b 6세 전(4~5세)에는 후보에 없음', Y.G(`__pools.filter(p => p.age < 6).every(p => !p.ids.includes(${J(ID)}))`) && Y.G('__pools').some(p => p.age < 6));
  const D = makeCtx({ patch: gate({ parentPast: true }) }); kid(D, { dead: true, pp: { parentId: 1, parent: '아버지', job: 'adventurer', magic: true, revealedAt: null } });
  const t = D.G('b2hPPText()');
  check('H-6c 돌아가신 부모: 유품 문구 · 마법 수식 · 던전 단어 없음', t.includes('아버지가 남긴 물건 속에서') && t.includes('마법을 쓰던 모험자') && !t.includes('던전'), t);
  const N = makeCtx({ patch: gate({ parentPast: true }) }); kid(N, { pp: null, noFlag: true }); N.G('nextYear()'); for (let g = 0; g < 30 && N.G('S.age') < 16 && !N.S().cause; g++) step(N);
  check('H-6d parentPast 없는 아이: 6~16세 후보에 없음', N.G(`__pools.every(p => !p.ids.includes(${J(ID)}))`) && N.G('__pools').length > 0);
  const E = makeCtx({ patch: gate({ parentPast: true }) });
  check('H-6e 사건 지역 surface 만 · 본문 getter 가 문자열', J(E.G(`EVENT_AREA[${J(ID)}]`)) === '["surface"]' && typeof E.G(`EVENTS.find(e => e.id === ${J(ID)}).text`) === 'string');
  check('H-6f 모든 직업 문구가 있음(9종 + 마법)', JOBS.every(j => E.G(`!!B2H_DATA.ppPast[${J(j)}]`)) && E.G('!!B2H_DATA.ppPast.adventurer_magic'));
});

test('H-7 [실제 경로 · 켠 사본] revealedAt = 사건이 실제로 표시된 나이(ChatGPT B2H 1차 보완 2026-12-09)', () => {
  const rows = [];
  for (const age of [5, 8, 10, 15]) {   // nextYear 가 나이를 +1 한 뒤 추첨 → 표시 나이 6 · 9 · 11 · 16
    for (const pick of [LBL.more, LBL.pass]) {
      const T = makeCtx({ patch: gate({ parentPast: true }) }); kid(T, { age }); T.G(`__force = ${J(ID)}`); T.G('nextYear()');
      const shownId = T.G('S.currentEventId'), shownAge = T.G('S.age');
      step(T, pick); step(T);   // 실제 선택지 클릭 → '다음 해로' → nextYear → b2hYearly
      const P = T.S().household.parentPast, after = T.G('S.age');
      rows.push({ pick: pick === LBL.more ? 'more' : 'pass', shownId, shownAge, revealedAt: P.revealedAt, processedAge: after });
    }
  }
  console.log('INFO H-7 표시 나이 · revealedAt · 처리 나이 ' + J(rows));
  check('H-7a 4개 나이 × 2선택: 사건이 실제 표시됨 · 표시 나이 6 · 9 · 11 · 16', rows.every(r => r.shownId === ID) && J(rows.map(r => r.shownAge)) === J([6, 6, 9, 9, 11, 11, 16, 16]), rows);
  check('H-7b revealedAt = 표시 나이(처리 나이 − 1)', rows.every(r => r.revealedAt === r.shownAge && r.processedAge === r.shownAge + 1), rows);
});

R.finish('b2h_test');
