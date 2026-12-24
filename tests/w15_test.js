// W15 던전 사망 양상 · 생명표 1단계 시험(설계 docs/f1d4a/D-W15_LIFE_TABLE_REQUEST_r1.md W15-1 ~ W15-3, 관문 W15_GATES 꺼짐으로 제출).
// 표기: [정적] 소스 검사. [합성] startLife() 뒤 상태를 맞추고 함수를 직접 부른다(Mock DOM). [실제 경로] startLife → 첫 버튼 click · nextYear 로 생애 끝까지(Mock DOM, 시드 고정).
// 켠 동작은 격리 사본(patch)에서만 본다. 실제 화면 경로(Chromium file:// · inline)는 w15_browser_test 가 본다.
// 사용: node tests/w15_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const LINE = (JS.match(/const W15_GATES = \{[^}]*\};/g) || [])[0];
const OFF = 'const W15_GATES = { record: false, narrative: false, table: false, hazard: false };';
const ON4 = 'const W15_GATES = { record: true, narrative: true, table: true, hazard: true };';   // 2026-12-18 활성화(루카 카드 "1·2단계 함께 켜고 기준선 갱신") — 디스크는 모두 켬. 꺼진 동작은 gate(false, false, false, false) 격리 사본(의도적 시험 변경)
const onLine = (r, n, t, h = false) => `const W15_GATES = { record: ${r}, narrative: ${n}, table: ${t}, hazard: ${h} };`;
const gate = (r = true, n = true, t = true, h = false) => (LINE && LINE !== onLine(r, n, t, h)) ? [['script.js', LINE, onLine(r, n, t, h)]] : [];
const MARK = '// ── W15 던전 사망 양상 · 생명표 1단계';
const BLK = (() => { const a = JS.indexOf(MARK); return a < 0 ? '' : JS.slice(a).replace(require('./lib_pt3e_approved.js').pt3eBlock(ROOT), () => ''); })();   // 2026-12-24 PT3-E 학구 진로 블록(생애 기록 S.academy 등을 쓴다)은 W15 의 '상태를 바꾸지 않음' 검사 대상이 아니므로 SHA 확인 뒤 뺀다(의도적 시험 변경)
const CODE = BLK.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
const STEPS = Number(process.env.W15_STEPS || 1500), SEEDS = Number(process.env.W15_SEEDS || 60);
const KEY = T => T.G('JSON.stringify([S.age, +S.physicalAge.toFixed(3), S.level, S.job, S.familia ? S.familia.id : null, Math.round(S.hp * 1000), S.valis, S.bond, S.power, S.cause, S.done, S.eventCounts, S.flags])');
function play(T) { T.G('startLife()'); for (let i = 0; i < STEPS && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) bs[0].click(); else T.G('nextYear()'); } }
const rec = T => JSON.parse(T.G('JSON.stringify(w15LastRecord())'));

test('W15-0 [정적] 관문 · 블록 · 연결', () => {
  check('W15-0a 디스크 관문 줄 = 모두 켬(1회, 2026-12-18 활성화)', LINE === ON4 && (JS.match(/const W15_GATES = /g) || []).length === 1, LINE);
  check('W15-0b 블록이 파일 끝(마지막 블록) · Math.random 낱말 없음', BLK.length > 3000 && !/Math\.random/.test(BLK) && !/\n\/\/ ── /.test(BLK.slice(5)));
  const before = JS.slice(0, JS.indexOf(MARK));
  const beforeX = before.split('\n').filter(l => !/^\s*w15_irregular: \['original', /.test(l)).join('\n');   // 2026-12-17 2단계: #14 출처 표(TEXT_SOURCE_GRADES)의 사건 등급 한 줄만 예외(S14-3 요구)
  check('W15-0c 블록 밖 기존 코드에 w15 · W15_ 낱말 없음(예외: #14 출처 표의 w15_irregular 등급 한 줄)', !beforeX.includes('w15') && !beforeX.includes('W15_') && before.split('\n').filter(l => l.includes('w15')).length === 1);
  check('W15-0d 블록에 S 대입 · delete S. · S = 없음', !/\bS\.[A-Za-z_$][\w$.]*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(CODE) && !/delete\s+S\./.test(CODE) && !/\bS\s*=(?!=)/.test(CODE));
  check('W15-0e 감싸기(endLife · u4RenderResult)는 if (W15_GATES.record) 안에서만', /if \(W15_GATES\.record\) \{[\s\S]*endLife = function[\s\S]*u4RenderResult = function/.test(BLK) && (CODE.match(/^\s*(endLife|u4RenderResult) = function/gm) || []).length === 2);
  check('W15-0f 사인(S.cause)을 쓰지 않음 — 블록 안 cause 는 읽기뿐', !/\.cause\s*=(?!=)/.test(CODE));
  check('W15-0g 생명표 출처 표기 = 게임 고유 통계 · 원작 통계 아님', /게임 고유 통계/.test(BLK) && /원작의 통계가 아니며/.test(BLK));
  check('W15-0h events.js 무변경 영역: 사건 조건에 w15 없음', !fs.readFileSync(path.join(ROOT, 'events.js'), 'utf8').includes('w15'));
});

test('W15-1 [합성] 꺼진 사본(관문 4개 false): 아무것도 감싸지 않음', () => {
  const T = makeCtx({ patch: gate(false, false, false, false) });
  T.G('startLife()');
  check('W15-1a 꺼짐: endLife · u4RenderResult 가 원래 함수(이름 그대로)', T.G('endLife.name') === 'endLife' && T.G('u4RenderResult.name') === 'u4RenderResult');
  check('W15-1b 꺼짐: U4_TABS 에 death 칸 없음', T.G("U4_TABS.some(t => t[0] === 'death')") === false);
  play(T);
  check('W15-1c 꺼짐: 생애 끝 뒤 w15LastRecord() = null · w15-death 칸 비어 있음', T.G('w15LastRecord()') === null && T.el('w15-death').kids.length === 0);
});

test('W15-2 [실제 경로] 켬 = 끔(결과 · 난수 호출 수) · 기록 불변식', () => {
  let same = 0, n = 0, dungeon = 0, badDungeon = [], kinds = {}, nonNull = 0;
  for (let k = 0; k < SEEDS; k++) {
    const seed = 20261104 + k * 7919;
    const A = makeCtx({ seed, patch: gate(false, false, false, false) }), B = makeCtx({ seed, patch: gate() });
    play(A); play(B); n++;
    if (KEY(A) === KEY(B) && A.calls() === B.calls() && A.G('S.age') === B.G('S.age')) same++;
    const r = rec(B); if (r) nonNull++; else continue;
    kinds[r.cat] = (kinds[r.cat] || 0) + 1;
    if (r.cat === 'dungeon') {
      dungeon++;
      const ok = B.G(`w15IsDungeonEvent(${JSON.stringify(r.evId)})`) === true && (r.group === 'adventurer' || B.G("S.levelHistory.some(h => h && h.kind === 'falna')"));
      if (!ok) badDungeon.push(r);
    }
    if (r.kind === 'natural' && !/^긴 생을 마치고/.test(B.G('S.cause'))) badDungeon.push({ natural: r });
  }
  console.log('INFO W15-2 ' + JSON.stringify({ n, same, nonNull, dungeon, kinds }));
  check('W15-2a 같은 시드 켬 · 끔: 생애 결과 · 난수 호출 수 모두 같음', same === n, { same, n });
  check('W15-2b 켬: 모든 생애에 사망 기록', nonNull === n, { nonNull, n });
  check('W15-2c 던전 분류는 던전 사건 · 팔나 보유자에게만(비모험자 던전 노출 없음) · 천수 분류는 천수 사인만', badDungeon.length === 0, badDungeon.slice(0, 3));
});

test('W15-3 [합성] 분류 · 장소 · 서술', () => {
  const T = makeCtx({ patch: gate() });
  T.G('startLife()');
  const R0 = (cause, ev, extra = '') => JSON.parse(T.G(`(() => { const s = Object.assign({}, S, { cause: ${JSON.stringify(cause)}, age: 30, phase: 30 ${extra} }); return JSON.stringify(w15DeathRecord(s, ${JSON.stringify(ev)})); })()`));
  const s0 = snap(T.S()), c0 = T.calls();
  const nat = R0('긴 생을 마치고 조용히 눈을 감았다.', null), fr = R0('몸이 더는 버티지 못했다.', null);
  check('W15-3a 사건 없음: 천수 / 노쇠', nat.kind === 'natural' && nat.cat === 'natural' && fr.kind === 'frail' && fr.cat === 'frail', { nat, fr });
  const d1 = R0('x', 'dive1'), gol = R0('x', 'encounter_goliath'), ex = R0('x', 'expedition'), cl = R0('x', 'buy_elemental_cloth'), rt = R0('x', 'routine'), ko = R0('x', 'daedalus_orb');
  check('W15-3b 던전 장소: 상층 · 중층 · 심층 · 장비 부족(중층) · 층 기록 없음 · 인조미궁', d1.place === 'upper' && gol.place === 'middle' && ex.place === 'deep' && cl.place === 'middle' && cl.cat === 'dungeon' && rt.place === 'dungeon' && ko.place === 'knossos', { d1, gol, ex, cl, rt, ko });
  const ri = R0('x', 'ritual'), hs = R0('x', 'hero_sacrifice'), sea = R0('x', 'sea'), tv = R0('x', 'tavern'), ws = R0('x', 'wargame');
  check('W15-3c 던전 밖: 의식 · 흑룡 · 바다 · 사고 · 지상 분쟁(전쟁유희는 지상)', ri.cat === 'ritual' && ri.place === 'telskyura' && hs.cat === 'dragon' && sea.place === 'sea' && tv.cat === 'accident' && tv.place === 'surface' && ws.cat === 'conflict' && ws.place === 'surface', { ri, hs, sea, tv, ws });
  const nr = (r) => T.G(`w15Narrative(${JSON.stringify(r)})`);
  check('W15-3d 서술: 신참(팔나 뒤 2년 이하) · 경력 · 천수(몸의 나이)', /아직 던전이 낯설던/.test(nr(Object.assign({}, d1, { career: 1 }))) && /12년을 모험자로/.test(nr(Object.assign({}, gol, { career: 12 }))) && /몸의 나이 70세/.test(nr(Object.assign({}, nat, { age: 300, phase: 70 }))));
  T.G('setHeavySoft(true)');
  check('W15-3e 무거운 장면 빼기 켬: 사건 사망 서술은 줄임 · 천수는 그대로', nr(d1) === '마지막 순간의 자세한 이야기는 줄였습니다.' && /천수/.test(nr(nat)));
  T.G('setHeavySoft(false)');
  check('W15-3f 분류 · 서술 함수는 난수 0 · S 불변', T.calls() === c0 && snap(T.S()) === s0);
  const g = JSON.parse(T.G("JSON.stringify([w15Group({ job: 'adventurer', levelHistory: [] }), w15Group({ job: 'retired', logHistory: [{ type: 'job', text: '직업이 모험자(으)로 바뀌었다.' }] }), w15Group({ job: 'supporter', levelHistory: [{ kind: 'falna' }] }), w15Group({ job: 'farmer', levelHistory: [] })])"));
  check('W15-3g 무리: 모험자 경험 · 팔나만 · 없음', JSON.stringify(g) === JSON.stringify(['adventurer', 'adventurer', 'falna', 'none']), g);
});

test('W15-4 [합성] 생명표 자료 · 계산', () => {
  const T = makeCtx({ patch: gate() });
  const D = JSON.parse(T.G('JSON.stringify(W15_TABLE_DATA)'));
  check('W15-4a 자료 있음 · 무리 3개 · 인원 합 = lives', !!D && ['adventurer', 'falna', 'none'].every(k => D.groups[k] && D.groups[k].n > 0) && Object.values(D.groups).reduce((a, g) => a + g.n, 0) === D.lives, D && D.lives);
  check('W15-4b 무리마다 사망 수 합 = 인원 · 사건 사망 ≤ 사망', !!D && Object.values(D.groups).every(g => Object.values(g.d).reduce((a, b) => a + b, 0) === g.n && Object.keys(g.e).every(k => g.e[k] <= (g.d[k] || 0))));
  const rows = JSON.parse(T.G("JSON.stringify(w15BandRows(W15_TABLE_DATA.groups.adventurer))"));
  check('W15-4c 구간 lx 단조 감소 · 첫 구간 lx = 인원 · qx ∈ [0, 1]', rows[0].lx === D.groups.adventurer.n && rows.every((r, i) => i === 0 || r.lx <= rows[i - 1].lx) && rows.every(r => r.qx >= 0 && r.qx <= 1));
  check('W15-4d 이 나이 전 사망 수: 0세 = 0 · 9999세 = 인원', T.G('w15DiedBefore(W15_TABLE_DATA.groups.none, 0)') === 0 && T.G('w15DiedBefore(W15_TABLE_DATA.groups.none, 9999)') === D.groups.none.n);
});

test('W15-5 [실제 경로] 결과 화면 칸(켬)', () => {
  const T = makeCtx({ patch: gate() });
  play(T);
  const box = T.el('w15-death'), texts = [];
  const walk = e => { if (e.textContent) texts.push(e.textContent); (e.kids || []).forEach(walk); };
  walk(box);
  const all = texts.join('\n');
  console.log('INFO W15-5 ' + JSON.stringify(texts.slice(0, 16)));
  check('W15-5a 제목 · 분류 · 나이 줄', texts.includes('사망 기록') && texts.includes('분류') && texts.includes('나이'));
  check('W15-5b 서술 한 줄 · 무리 내 위치 한 줄 · 생명표 표 · 출처', box.kids.some(k => k.className === 'w15-narr') && /1,000명 중 약 \d+명이/.test(all) && /게임 고유 통계/.test(all));
  check('W15-5c U4 칸 "사망 · 생명표" 추가(한 번만)', T.G("U4_TABS.filter(t => t[0] === 'death').length") === 1 && T.G("U4_TABS.find(t => t[0] === 'death')[1]") === '사망 · 생명표');
  play(T);
  check('W15-5d 다음 생애 끝에도 칸 1개 · 기록 새로 계산', T.G("U4_TABS.filter(t => t[0] === 'death').length") === 1 && !!T.G('w15LastRecord()'));
  const Tr = makeCtx({ patch: gate(true, false, false) }); play(Tr);
  check('W15-5e 기록만 켬: 서술 · 생명표 없음 · 칸 이름 "사망 기록"', !Tr.el('w15-death').kids.some(k => k.className === 'w15-narr' || k.className === 'w15-table') && Tr.G("U4_TABS.find(t => t[0] === 'death')[1]") === '사망 기록');
});

test('W15-6 [합성] 2단계 hazard(이레귤러 · 신참 보정) — 꺼짐 · 켬 모두 격리 사본', () => {
  const Toff = makeCtx({ patch: gate(false, false, false, false) });
  check('W15-6a 꺼짐: w15_irregular 사건 없음 · getChoiceProbability · apply 원래 함수', Toff.G("EVENTS.some(e => e.id === 'w15_irregular')") === false && Toff.G('getChoiceProbability.name') === 'getChoiceProbability' && Toff.G('apply.name') === 'apply');
  const T = makeCtx({ patch: gate(false, false, false, true) });
  const ev = JSON.parse(T.G("JSON.stringify((() => { const i = EVENTS.findIndex(e => e.id === 'w15_irregular'); return { n: EVENTS.filter(e => e.id === 'w15_irregular').length, after: EVENTS[i - 1] && EVENTS[i - 1].id, area: EVENT_AREA.w15_irregular, cond: EVENTS[i].cond }; })())"));
  check('W15-6b 켬: 사건 1개 · minotaur 바로 뒤 · 던전 영역 · 조건 = 모험자 · 팔나 · 던전 접근', ev.n === 1 && ev.after === 'minotaur' && ev.area[0] === 'dungeon' && JSON.stringify(ev.cond.job) === '["adventurer"]' && JSON.stringify(ev.cond.flags) === '["falna"]' && ev.cond.dungeonReach === true && ev.cond.canEnterDungeon === true, ev);
  T.G('startLife()');
  const probe = (career, evId, choiceIdx) => JSON.parse(T.G(`(() => { S.age = 30; S.chronologicalAge = 30; S.levelHistory = [{ kind: 'falna', age: ${30 - career} }]; S.currentEventId = ${JSON.stringify(evId)};
    const e = EVENTS.find(x => x.id === ${JSON.stringify(evId)}), ch = e.choices.filter(c => c.chance && c.chance.fail && c.chance.ok)[${choiceIdx}].chance; const p = getChoiceProbability(ch);
    S.hp = 100; apply(ch.fail.fx); const fail = 100 - S.hp; S.hp = 100; apply(ch.ok.fx); const ok = 100 - S.hp; S.currentEventId = null; return JSON.stringify({ p, fail, ok }); })()`));
  const base = JSON.parse(T.G(`(() => { S.currentEventId = null; const ch = EVENTS.find(x => x.id === 'minotaur').choices[0].chance; return JSON.stringify({ p: getChoiceProbability(ch) }); })()`));
  const r1 = probe(1, 'minotaur', 0), r3 = probe(3, 'minotaur', 0), r10 = probe(10, 'minotaur', 0), r20 = probe(20, 'minotaur', 0), d1 = probe(1, 'dive1', 0);
  console.log('INFO W15-6 ' + JSON.stringify({ base, r1, r3, r10, r20, d1 }));
  check('W15-6c 미노타우로스 실패 피해: 1년 ×1.7(−93, Math.round(−93.5)) · 3년 ×1.3(−71) · 10년 ×1(−55) · 20년 ×0.8(−44)', r1.fail === 93 && r3.fail === 71 && r10.fail === 55 && r20.fail === 44, { r1, r3, r10, r20 });
  check('W15-6d 성공 결과 피해는 배율 없음(−15 그대로)', r1.ok === 15 && r20.ok === 15);
  check('W15-6e 성공 확률: 1년 −0.2 · 3년 −0.1 · 10년 0 · 20년 +0.08(0.05 ~ 0.95 안)', Math.abs((r10.p - r1.p) - 0.2) < 1e-9 && Math.abs((r10.p - r3.p) - 0.1) < 1e-9 && Math.abs((r20.p - r10.p) - 0.08) < 1e-9 && Math.abs(r10.p - base.p) < 1e-9, { r1, r3, r10, r20, base });
  const d1same = JSON.parse(T.G(`(() => { S.levelHistory = [{ kind: 'falna', age: S.age - 1 }]; const ch = EVENTS.find(x => x.id === 'dive1').choices.filter(c => c.chance && c.chance.fail && c.chance.ok)[0].chance; S.currentEventId = 'dive1'; const a = getChoiceProbability(ch); S.hp = 100; apply(ch.fail.fx); const da = 100 - S.hp; S.currentEventId = null; const b = getChoiceProbability(ch); S.hp = 100; apply(ch.fail.fx); const db = 100 - S.hp; return JSON.stringify([a, b, da, db]); })()`));
  check('W15-6f 이레귤러가 아닌 던전 사건(dive1)은 보정 없음(같은 상태에서 사건 문맥 있음 · 없음 비교)', d1same[0] === d1same[1] && d1same[2] === d1same[3], d1same);
  const nf = JSON.parse(T.G(`(() => { S.levelHistory = []; S.currentEventId = 'minotaur'; S.hp = 100; apply(EVENTS.find(x => x.id === 'minotaur').choices[0].chance.fail.fx); const d = 100 - S.hp; S.currentEventId = null; return JSON.stringify(d); })()`));
  check('W15-6g 팔나 기록이 없으면 보정 없음', nf === 55, nf);
  let lives = 0, irr = 0, bad = 0;
  for (let k = 0; k < 20; k++) { const U = makeCtx({ seed: 777 + k * 104729, patch: gate(true, true, true, true) }); play(U); lives++; const n = U.G("S.eventCounts.w15_irregular || 0"); if (n) { irr++; if (!U.G("S.levelHistory.some(h => h && h.kind === 'falna') && w15EverAdventurer(S)")) bad++; } }
  console.log('INFO W15-6h ' + JSON.stringify({ lives, irr, bad }));
  check('W15-6h [실제 경로] 켬 20생애 완주 · 이레귤러를 겪은 생애는 모두 팔나 · 모험자 경험', lives === 20 && bad === 0, { lives, irr, bad });
});

test('W15-7 [합성] W15-4 high_excelia 성공 문구 수정(hazard 관문 안, 2026-12-18 활성화)', () => {
  const A = makeCtx({ patch: gate(false, false, false, true) }), B = makeCtx({ patch: gate(false, false, false, false) });
  const fx = T => JSON.parse(T.G("JSON.stringify(EVENTS.find(e => e.id === 'high_excelia').choices[0].chance.ok)"));
  const fix = JSON.parse(A.G('JSON.stringify(W15_TEXT_FIX.high_excelia)')), a = fx(A), b = fx(B);
  check('W15-7a 켬: 새 문구(상처를 남김) · 꺼짐: 이전 문구', a.text === fix[1] && b.text === fix[0] && /상처/.test(fix[1]) && /달성했다!$/.test(fix[0]), { a: a.text, b: b.text });
  check('W15-7b 효과 · 확률은 그대로(문구만): ok.fx · 선택지 확률 키 같음', JSON.stringify(a.fx) === JSON.stringify(b.fx) && A.G("JSON.stringify(Object.assign({}, EVENTS.find(e => e.id === 'high_excelia').choices[0].chance, { ok: 0 }))") === B.G("JSON.stringify(Object.assign({}, EVENTS.find(e => e.id === 'high_excelia').choices[0].chance, { ok: 0 }))"));
  check('W15-7c 디스크(켬) 문맥도 새 문구', fx(makeCtx()).text === fix[1]);
});

R.finish('w15_test');
