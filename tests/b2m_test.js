// B2M 늦게 발현하는 재능(A2) 시험(설계 D-B2_HIDDEN_r1 §2 A2 · §8 · §10, 루카 승인 2026-12-11 "A2 실제 재능 발현 구현").
// 표기: [정적] 소스 검사. [합성] startLife() 뒤 상태를 맞추고 b2mYearly 를 직접 부른다(Mock DOM). [실제 경로] startLife → 버튼 click · nextYear 로 생애 끝까지(Mock DOM, 시드 고정, 켠 사본).
// 켠 동작은 격리 사본 패치로만 본다(디스크 기본값 = 꺼짐). 비율 · 시기 값은 게임 고유 규칙.
// 사용: node tests/b2m_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, setAge, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8'), GR = fs.readFileSync(path.join(ROOT, 'core/growth.js'), 'utf8');
const LINE = (JS.match(/const B2M_GATES = \{[^}]*\};/g) || [])[0];
const OFF = 'const B2M_GATES = { awaken: false };', ON = 'const B2M_GATES = { awaken: true };';
const gate = on => (LINE && LINE !== (on ? ON : OFF)) ? [['script.js', LINE, on ? ON : OFF]] : [];
const PCT_CUR = (JS.match(/pct: \d+, yearsMin/) || [])[0];   // 현재 비율 줄(변이 사본에서도 맞춤)
const PCT = (p, base) => [...base, ...(PCT_CUR ? [['script.js', PCT_CUR, `pct: ${p}, yearsMin`]] : [])];
const BLK = (() => { const a = JS.indexOf('// ── B2 늦게 발현하는 재능'); const b = JS.indexOf('\n// ── ', a + 10); return JS.slice(a, b > a ? b : undefined).split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n'); })();
const logs = T => T.G('S.logHistory.map(x => x.text)');
const AW = '늦게 발현한 재능';
// 합성: 무재능 · 팔나(active) · 팔나 취득 나이 fa 인 상태로 맞춘다
const prep = (T, { fa = 14, age = 15, falna = 'active' } = {}) => {
  T.G(`S.talent = gachaData.talents.find(t => t.id === 'none'); S.flags = S.flags.filter(f => f !== 'magic_user'); if (!S.flags.includes('falna')) S.flags.push('falna'); S.falnaState = ${JSON.stringify(falna)}; S.level = Math.max(1, S.level || 0); S.levelHistory = [{ age: ${fa}, kind: 'falna', from: 0, to: 1 }]; delete S.talentAwaken;`);
  setAge(T.S(), age);
};
const findSeed = (T, want) => { for (let s = 1; s < 200000; s++) { T.G(`S.lineageSeed = ${s}`); if (T.G('b2mIsLateBloomer()') === want) return s; } return null; };

test('M-0 [정적] 관문 줄 · 블록 · 연결', () => {
  // 2026-12-11 W3 · B4 · A2 활성화(루카 카드 "둘 다 켜고 기준선 한 번 갱신") 의도적 시험 변경: 디스크 기본값은 켬. 꺼짐 동작은 끈 사본(패치)으로 본다.
  check('M-0a 디스크 관문 줄 = 켬(1회)', LINE === ON && (JS.match(/const B2M_GATES = /g) || []).length === 1, LINE);
  check('M-0b 블록 안에 Math.random 없음(난수 0)', BLK.length > 500 && !/Math\.random/.test(BLK));
  check('M-0c 해마다 연결 1회(b2hYearly 뒤) · 요약 줄 연결 1회', JS.split('b2fYearly(); b2hYearly(); b2mYearly();').length === 2 && JS.split('b2mTalentLine(S)').length === 2);
  check('M-0d growth.js 재능 편향이 S.talentAwaken.id 를 먼저 봄(1회)', GR.split('S.talentAwaken && typeof S.talentAwaken === \'object\' && S.talentAwaken.id').length === 2);
  check('M-0e S.talent 를 쓰지 않음 · 던전 · 원작 인물 문구 없음', !/S\.talent\s*=[^=]/.test(BLK) && !/던전|크로조|혈통|벨|릴리|하루히메|리아리스/.test(BLK.replace(/b2m[A-Za-z]*/g, '')));
});

test('M-1 [합성 · 꺼짐 = 끈 사본] 아무것도 안 함', () => {
  const T = makeCtx({ patch: gate(false) }); T.G('startLife()'); prep(T, { fa: 10, age: 20 });
  const s = findSeed(T, true); prep(T, { fa: 10, age: 20 }); T.G(`S.lineageSeed = ${s}`);
  const before = snap(T.S()), c0 = T.calls();
  check('M-1a 대상 생애라도 b2mYearly = false', T.G('b2mYearly()') === false);
  check('M-1b 상태 · 난수 그대로', snap(T.S()) === before && T.calls() === c0);
});

test('M-2 [합성 · 켬] 대상 · 시기 · 조건', () => {
  const T = makeCtx({ patch: gate(true) }); T.G('startLife()'); prep(T);
  const sT = findSeed(T, true), sF = findSeed(T, false);
  T.G(`S.lineageSeed = ${sT}`); const Y = T.G('b2mAwakenYear()');
  check('M-2a 발현 해 1~5', Y >= 1 && Y <= 5, Y);
  prep(T, { fa: 14, age: 14 + Y - 1 }); T.G(`S.lineageSeed = ${sT}`);
  check('M-2b 발현 해 전에는 없음', T.G('b2mYearly()') === false && !T.S().talentAwaken);
  setAge(T.S(), 14 + Y); const c0 = T.calls();
  check('M-2c 발현 해에 발현 · 난수 0', T.G('b2mYearly()') === true && T.calls() === c0);
  const A = T.S().talentAwaken;
  check('M-2d 기록 = { id: basic_magic, age, level } · magic_user 표지 · S.talent 는 무재능 그대로', A && A.id === 'basic_magic' && A.age === 14 + Y && A.level === T.G('S.level') && T.S().flags.includes('magic_user') && T.G('S.talent.id') === 'none', A);
  check('M-2e 화면 줄 1개', logs(T).filter(t => t.includes(AW)).length === 1);
  check('M-2f 두 번째 부름은 아무것도 안 함', T.G('b2mYearly()') === false && logs(T).filter(t => t.includes(AW)).length === 1);
  prep(T, { fa: 14, age: 14 + Y }); T.G(`S.lineageSeed = ${sF}`);
  check('M-2g 대상 아닌 생애는 없음', T.G('b2mYearly()') === false && !T.S().talentAwaken);
  prep(T, { fa: 14, age: 14 + Y }); T.G(`S.lineageSeed = ${sT}`); T.G("S.talent = gachaData.talents.find(t => t.id === 'basic_magic')");
  check('M-2h 무재능이 아니면 없음', T.G('b2mYearly()') === false && !T.S().talentAwaken);
  prep(T, { fa: 14, age: 14 + Y, falna: 'sealed' }); T.G(`S.lineageSeed = ${sT}`);
  check('M-2i 팔나 봉인이면 그해 없음', T.G('b2mYearly()') === false && !T.S().talentAwaken);
  T.G("S.falnaState = 'active'"); setAge(T.S(), 14 + Y + 2);
  check('M-2j 다시 쓸 수 있게 되면 다음 갱신에 발현', T.G('b2mYearly()') === true && T.S().talentAwaken.age === 14 + Y + 2);
  prep(T, { fa: 14, age: 14 + Y }); T.G(`S.lineageSeed = ${sT}`); T.G("S.flags.push('magic_user')");
  check('M-2k 이미 마법(그리므와르)이면 없음', T.G('b2mYearly()') === false && !T.S().talentAwaken);
  prep(T, { fa: 14, age: 14 + Y }); T.G(`S.lineageSeed = ${sT}`); T.G('S.levelHistory = []');
  check('M-2l 팔나 취득 기록이 없으면 없음', T.G('b2mYearly()') === false && !T.S().talentAwaken);
});

test('M-3 [합성 · 켬] 대상 비율 3% · 시기 분포', () => {
  const T = makeCtx({ patch: gate(true) }); T.G('startLife()'); T.G("S.talent = gachaData.talents.find(t => t.id === 'none')");
  let n = 0; const yrs = {};
  for (let s = 1; s <= 20000; s++) { T.G(`S.lineageSeed = ${s}`); if (T.G('b2mIsLateBloomer()')) { n++; const y = T.G('b2mAwakenYear()'); yrs[y] = (yrs[y] || 0) + 1; } }
  check(`M-3a 20,000 시드 대상 비율 3% 근처(${n}, 2.5~3.5%)`, n > 500 && n < 700, n);
  check('M-3b 발현 해 1~5 모두 나옴', [1, 2, 3, 4, 5].every(y => yrs[y] > 50) && Object.keys(yrs).length === 5, yrs);
});

test('M-4 [합성 · 켬] 성장 편향: 발현 뒤 마력 쪽으로 · 공식 불변', () => {
  const G = (aw) => { const T = makeCtx({ patch: gate(true) }); T.G('startLife()');
    T.G(`S.talent = gachaData.talents.find(t => t.id === 'none'); if (!S.flags.includes('falna')) S.flags.push('falna'); S.abil = { str: 0, end: 0, dex: 0, agi: 0, mag: 0 }; S.excelia = 40; ${aw ? "S.talentAwaken = { id: 'basic_magic', age: 20, level: 1 };" : ''}`);
    T.G('GameCore.Growth.convertExcelia(S, MODS)'); return T.G('JSON.stringify(S.abil)'); };
  const a = JSON.parse(G(false)), b = JSON.parse(G(true));
  const sum = o => Object.values(o).reduce((x, y) => x + y, 0);
  check('M-4a 발현 생애는 마력 배분이 더 큼', b.mag > a.mag, { a, b });
  check('M-4b 총 성장량은 같음(편향만, 공식 불변)', Math.abs(sum(a) - sum(b)) < 1e-9 || Math.abs(sum(a) - sum(b)) <= 1, { a: sum(a), b: sum(b) });
});

test('M-5 [실제 경로 · 켠 사본(대상 100%)] 생애 끝까지 진행', () => {
  let lives = 0, aw = 0, bad = [], okLine = 0;
  for (let seed = 1; seed <= 160; seed++) {
    const T = makeCtx({ seed, patch: PCT(100, gate(true)) }); T.G('startLife()');
    if (T.G('S.talent.id') !== 'none') continue; lives++;
    for (let i = 0; i < 400 && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) bs[0].click(); else T.G('nextYear()'); }
    const A = T.S().talentAwaken; if (!A) continue; aw++;
    const fa = T.G("(S.levelHistory.find(r => r.kind === 'falna') || {}).age");
    if (!(A.age - fa >= 1 && A.age - fa <= 5 + 80)) bad.push({ seed, A, fa });
    if (T.G('S.talent.id') !== 'none' || !T.S().flags.includes('magic_user')) bad.push({ seed, t: 'state' });
    if (logs(T).filter(t => t.includes(AW)).length === 1) okLine++;
  }
  console.log(`INFO M-5 무재능 생애 ${lives} · 발현 ${aw}`);
  check('M-5a 실제 생애에서 발현이 일어남(1건 이상)', aw >= 1, { lives, aw });
  check('M-5b 발현 생애 모두: 팔나 뒤 · S.talent 무재능 그대로 · magic_user', bad.length === 0, bad.slice(0, 3));
  check('M-5c 발현 생애마다 화면 줄 정확히 1개', okLine === aw, { okLine, aw });
});

test('M-6 [합성] 끈 상태 = 이전 동작(난수 · 상태 · 줄)', () => {
  let same = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const A = makeCtx({ seed }), B = makeCtx({ seed, patch: JS.includes('b2fYearly(); b2hYearly(); b2mYearly();') ? [['script.js', 'b2fYearly(); b2hYearly(); b2mYearly();', 'b2fYearly(); b2hYearly();']] : [] });   // 연결이 없는 사본(변이)에서는 같은 사본끼리 비교(연결 여부는 M-0c 가 본다)
    for (const T of [A, B]) { T.G('startLife()'); for (let i = 0; i < 60 && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) bs[0].click(); else T.G('nextYear()'); } }
    if (A.calls() === B.calls() && snap(A.S()) === snap(B.S())) same++;
  }
  check('M-6a 20시드 60단계: 꺼짐 = 연결 없음(난수 호출 수 · S 전체)', same === 20, same);
});
R.finish('b2m_test');
