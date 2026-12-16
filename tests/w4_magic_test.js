// W-4 마법 · 스킬 개별 목록 시험(설계 docs/f1d4a/D-W4_MAGIC_SKILL_REQUEST_r1.md 권장안 A, 관문 W4_GATES.list 꺼짐으로 제출).
// 표기: [정적] 소스 검사. [합성] startLife() 뒤 상태를 맞추고 w4Entries 등을 직접 부른다(Mock DOM). [실제 경로] startLife → 버튼 click · nextYear 로 생애 끝까지(Mock DOM, 시드 고정).
// 켠 동작은 격리 사본 패치로만 본다(디스크 기본값 = 꺼짐). 이름 · 설명 · 3칸은 게임 고유(3칸은 원작 일반 설정으로 알려졌으나 미확인).
// 사용: node tests/w4_magic_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, setAge, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const LINE = (JS.match(/const W4_GATES = \{[^}]*\};/g) || [])[0];
const OFF = 'const W4_GATES = { list: false };', ON = 'const W4_GATES = { list: true };';
const gate = on => (LINE && LINE !== (on ? ON : OFF)) ? [['script.js', LINE, on ? ON : OFF]] : [];
const BLK = (() => { const a = JS.indexOf('// ── W-4 마법 · 스킬 개별 목록'), z = JS.indexOf('// ── #15 무거운 장면 빼기'); return a < 0 ? '' : JS.slice(a, z > a ? z : undefined); })();   // 2026-12-16 #15 블록이 뒤에 붙음 → W-4 블록만(의도적 시험 변경, #15 는 hs15_skip_test HS-0 이 따로 봄)
const CODE = BLK.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
const STEPS = Number(process.env.W4_STEPS || 1500), SEEDS = Number(process.env.W4_SEEDS || 80);
const KEY = T => T.G('JSON.stringify([S.age, S.level, S.job, S.familia ? S.familia.id : null, Math.round(S.hp * 1000), S.valis, S.bond, S.power, S.cause])');
function play(T) { T.G('startLife()'); for (let i = 0; i < STEPS && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) bs[0].click(); else T.G('nextYear()'); } }
// 합성: 팔나 받은 상태로 맞춘다
const prep = (T, talent, extra = '') => { T.G(`S.talent = gachaData.talents.find(t => t.id === '${talent}'); if (!S.flags.includes('falna')) S.flags.push('falna'); S.level = Math.max(1, S.level || 0); ${extra}`); setAge(T.S(), 20); };

test('W4-0 [정적] 관문 · 블록 · 연결', () => {
  check('W4-0a 디스크 관문 줄 = 켜짐(1회, 루카 카드 2026-12-16 "지금 켜기(병합은 따로)")', LINE === ON && (JS.match(/const W4_GATES = /g) || []).length === 1, LINE);
  check('W4-0b 블록이 파일 끝(마지막 블록) · Math.random 낱말 없음', BLK.length > 3000 && !/Math\.random/.test(BLK));
  check('W4-0c 효과 필드를 쓰지 않음(power · abil · hp · valis · bond · level · flags push · talent 대입 없음)', !/S\.(power|abil|hp|valis|bond|level|talent|excelia|potential|hidden)\s*[+\-*]?=[^=]/.test(CODE) && !/flags\.push/.test(CODE));
  check('W4-0d 원작 인물 마법 · 스킬 이름 없음(파이어볼트 · 아르고노트 · 윈 피앙세 · 라이트닝 · 레어 등)', !/파이어\s*볼트|아르고노트|윈\s*피앙세|에어리얼|루미너스|레어\s*마법|헬\s*피네가스|다이달로스|리베라/.test(BLK));
  check('W4-0e 꺼지면 감싸지 않음(if (W4_GATES.list) 안에서만 대입)', /if \(W4_GATES\.list\) \{\s*const y0 = w3b4Yearly, s0 = b4SummaryLines, p0 = u2RenderPanel;/.test(BLK));
  check('W4-0f S 대입은 S.w4Known 하나뿐(delete S. · S = 없음)', [...CODE.matchAll(/\bS\.([A-Za-z_$][\w$.]*)\s*(=(?!=)|\+=|-=|\+\+|--)/g)].every(m => m[1] === 'w4Known') && !/delete\s+S\./.test(CODE) && !/\bS\s*=(?!=)/.test(CODE));
});

test('W4-1 [합성 · 켠 사본] 재능별 목록 · 3칸 · 결정성', () => {
  const T = makeCtx({ patch: gate(true) }); T.G('startLife()');
  prep(T, 'basic_magic'); const a = T.G('JSON.stringify(w4Entries(S))'), b = T.G('JSON.stringify(w4Entries(S))');
  const ea = JSON.parse(a);
  check('W4-1a 일반 마법 재능 → 마법 1 · 스킬 0 · 같은 생애면 같은 이름', ea.magic.length === 1 && ea.skill.length === 0 && a === b, ea);
  prep(T, 'chantless'); const ec = JSON.parse(T.G('JSON.stringify(w4Entries(S))'));
  check('W4-1b 무영창 재능 → 무영창 마법 1', ec.magic.length === 1 && /무영창/.test(ec.magic[0].kind), ec);
  prep(T, 'rare_skill'); const er = JSON.parse(T.G('JSON.stringify(w4Entries(S))'));
  check('W4-1c 초희귀 스킬 재능 → 스킬 1 · 마법 0', er.skill.length === 1 && er.magic.length === 0, er);
  prep(T, 'liaris'); const el = JSON.parse(T.G('JSON.stringify(w4Entries(S))'));
  check('W4-1d 동경일도 재능 → 기존 재능 이름의 스킬 1', el.skill.length === 1 && el.skill[0].id === 's_liaris', el);
  prep(T, 'none'); const en = JSON.parse(T.G('JSON.stringify(w4Entries(S))'));
  check('W4-1e 무재능 · 표지 없음 → 빈 목록', en.magic.length === 0 && en.skill.length === 0, en);
  prep(T, 'curse', "S.flags.push('magic_user'); S.flags.push('cursed');"); const e3 = JSON.parse(T.G('JSON.stringify(w4Entries(S))'));
  check('W4-1f 저주 재능 + 마도서 + 저주 각성 → 마법 3칸, id 서로 다름', e3.magic.length === 3 && new Set(e3.magic.map(x => x.id)).size === 3, e3);
  T.G("S.talentAwaken = { id: 'basic_magic', age: 22, level: 1 }"); const e4 = JSON.parse(T.G('JSON.stringify(w4Entries(S))'));
  check('W4-1g 슬롯은 3칸을 넘지 않음(늦은 발현까지 더해도 3)', e4.magic.length === 3, e4);
  T.G("S.flags = S.flags.filter(f => f !== 'falna'); S.levelHistory = []");
  const e5 = JSON.parse(T.G('JSON.stringify(w4Entries(S))'));
  check('W4-1h 팔나 기록이 없으면 재능이 있어도 빈 목록(팔나 전)', e5.magic.length === 0 && e5.skill.length === 0, e5);
  const T2 = makeCtx({ patch: gate(true) }); T2.G('startLife()'); prep(T2, 'basic_magic'); const names = new Set();
  for (let s = 1; s <= 60; s++) { T2.G(`S.lineageSeed = ${s}`); names.add(T2.G('w4Entries(S).magic[0].id')); }
  check('W4-1i 생애(lineageSeed)에 따라 이름이 갈림(60생애에 일반 마법 4종 이상)', names.size >= 4, [...names]);
});

test('W4-2 [합성] 읽기만 · 난수 0', () => {
  const T = makeCtx({ patch: gate(true) }); T.G('startLife()'); prep(T, 'curse', "S.flags.push('magic_user');");
  const s0 = snap(T.S()), c0 = T.calls(); T.G('w4Entries(S); w4SummaryLines(S); w4SheetFoot(S)');
  check('W4-2a w4Entries · w4SummaryLines · w4SheetFoot 는 S · 난수를 바꾸지 않음', snap(T.S()) === s0 && T.calls() === c0);
  const c1 = T.calls(); T.G('w4Yearly()'); const k = T.G('JSON.stringify(S.w4Known)'), log1 = T.G('S.logHistory.filter(x => /스테이터스에 새/.test(x.text)).length');
  T.G('w4Yearly()'); const log2 = T.G('S.logHistory.filter(x => /스테이터스에 새/.test(x.text)).length');
  check('W4-2b w4Yearly 는 새 항목을 한 번만 알림 · S.w4Known 기록 · 난수 0', log1 === 1 && log2 === 1 && JSON.parse(k).length === 2 && T.calls() === c1, { k, log1, log2 });
  const foot = T.G('JSON.stringify(w4SheetFoot(S))');
  check('W4-2c 시트 줄 = 마법 슬롯 3칸(빈 칸 —) · 스킬 없음', /마법 슬롯: 【[^】]+】 【[^】]+】 —/.test(foot) && /스킬: 없음/.test(foot), foot);
  const Toff = makeCtx({ patch: gate(false) }); Toff.G('startLife()'); prep(Toff, 'basic_magic'); const so = snap(Toff.S()), co = Toff.calls();
  Toff.G('w4Yearly()');
  check('W4-2d 끈 사본: w4Yearly 는 아무것도 안 함(S · 난수 그대로)', snap(Toff.S()) === so && Toff.calls() === co && Toff.G('S.w4Known === undefined'));
});

test(`W4-3 [실제 경로] 켬 vs 끔 ${SEEDS}시드: 결과 · 난수 같음, 기록만 다름`, () => {
  let same = 0, rngSame = 0, withList = 0, lineOk = 0, noFalnaClean = 0, nf = 0; const bad = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    const A = makeCtx({ seed, patch: gate(false) }), B = makeCtx({ seed, patch: gate(true) });
    play(A); play(B);
    const ka = KEY(A), kb = KEY(B);
    if (ka === kb) same++; else bad.push(seed);
    if (A.calls() === B.calls()) rngSame++;
    const e = JSON.parse(B.G('JSON.stringify(w4Entries(S))')), known = B.G('JSON.stringify(S.w4Known || [])'), n = e.magic.length + e.skill.length;
    const lines = B.G('S.logHistory.filter(x => /스테이터스에 새/.test(x.text)).length');
    if (n > 0) { withList++; if (JSON.parse(known).length === n && lines >= 1 && lines <= n) lineOk++; }
    if (!B.G('w4HadFalna(S)')) { nf++; if (known === '[]' && lines === 0) noFalnaClean++; }
    if (A.G('S.w4Known') !== undefined) bad.push('off-w4Known@' + seed);
  }
  console.log(`INFO W4-3 시드 ${SEEDS} · 결과 같음 ${same} · 난수 호출 수 같음 ${rngSame} · 목록 있는 생애 ${withList}(알림 맞음 ${lineOk}) · 팔나 없는 생애 ${nf}(깨끗 ${noFalnaClean})`);
  check('W4-3a 켬 = 끔: lifeDigest 입력 항목(나이 · 레벨 · 직업 · 소속 · hp · 발리스 · 인연 · 전투력 · 사인) 같음', same === SEEDS && bad.length === 0, bad);
  check('W4-3b 켬 = 끔: 난수 호출 수 같음', rngSame === SEEDS);
  check('W4-3c 목록이 있는 생애는 모든 항목이 S.w4Known 에 있고 알림 줄 1 ~ n개 · 팔나 없는 생애는 기록 0', lineOk === withList && noFalnaClean === nf);
});

R.finish('w4_magic_test');
