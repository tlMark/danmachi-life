// PT3-G 시험 — 길드 등록 시점(외부 플레이 피드백 1 후속, ChatGPT PT3 1차 2026-12-20 "길드 등록 시점 수정은 별도 의도적 변경으로 분리하고 별도 측정").
// 관문 PT3G_GATES.registerOnAdventurer 꺼짐으로 제출. 켠 동작은 격리 사본(patch)에서만 본다.
// 표기: [정적] 소스 검사. [합성] startLife() 뒤 상태를 맞추고 함수를 직접 부른다(Mock DOM). [흐름] nextYear() 를 실제로 불러 그해 첫 사건을 본다.
// 사용: node tests/pt3g_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const OFF = 'const PT3G_GATES = { registerOnAdventurer: false };', ON = 'const PT3G_GATES = { registerOnAdventurer: true };';
const LINE = (JS.match(/const PT3G_GATES = \{[^}]*\};/g) || [])[0];
const on = () => (LINE && LINE !== ON) ? [['script.js', LINE, ON]] : [];
const MARK = '// PT3-G(2026-12-20';
const BLK = (() => { const a = JS.indexOf(MARK); return a < 0 ? '' : JS.slice(a); })();
const CODE = BLK.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
// 모험자 · 팔나 · 오라리오(실제 입단 함수로 가네샤 입단, PT3B-3 과 같은 준비)
const READY = "startLife(); S.age = 15; rollFamilia('ganesha', rollModeFor('roll')); S.age = Math.max(15, S.falnaAt); checkFalna(); S.age = 25; S.phase = 25; S.physicalAge = 25; S.chronologicalAge = 25; S.hp = GameCore.Items.hpCap(S); S.job = 'adventurer'; S.location = { regionId: 'orario', since: 0 }; S.residence = { regionId: 'orario', since: 0 }; S.done = S.done.filter(x => x !== 'w3_guild_register');";

test('PT3G-0 [정적] 관문 · 연결 · 블록', () => {
  check('PT3G-0a 디스크 관문 줄 = 꺼짐(1회)', LINE === OFF && (JS.match(/const PT3G_GATES = /g) || []).length === 1, LINE);
  check('PT3G-0b nextYear 연결은 pt3gRegisterDue 호출 1곳(수여 카드 줄과 같은 줄)', (JS.match(/= pt3gRegisterDue\(\)/g) || []).length === 1 && /if \(falnaOfferReady\(\)\) \{[^\n]*\} \{ const rg = pt3gRegisterDue\(\);/.test(JS));
  check('PT3G-0c 블록이 파일 끝 · Math.random 낱말 없음 · "// ── " 머리 없음', BLK.length > 500 && JS.endsWith(BLK) && !/Math\.random/.test(BLK) && !/\n\/\/ ── /.test(BLK));
  check('PT3G-0d 블록에 S 대입 · delete S. 없음(읽기만)', !/\bS\.[A-Za-z_$][\w$.]*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(CODE) && !/delete\s+S\./.test(CODE) && !/\bS\s*=(?!=)/.test(CODE) && !/\.push\(/.test(CODE));
});

test('PT3G-1 [합성] 관문 꺼짐: 조건이 갖춰져도 null · nextYear 는 원래 추첨', () => {
  const T = makeCtx(); T.G(READY);
  check('PT3G-1a 준비 상태: 모험자 · 팔나 · 던전 출입 가능 · 등록 사건 조건 충족', T.G("S.job === 'adventurer' && S.flags.includes('falna') && canEnterDungeon(S) && match(EVENTS.find(e => e.id === 'w3_guild_register').cond, EVENTS.find(e => e.id === 'w3_guild_register'))") === true);
  check('PT3G-1b pt3gRegisterDue() === null', T.G('pt3gRegisterDue()') === null);
});

test('PT3G-2 [합성 · 켠 사본] 조건별 판정', () => {
  const T = makeCtx({ patch: on() }); T.G(READY);
  check('PT3G-2a 조건 충족 → EVENTS 의 원본 사건 객체', T.G("pt3gRegisterDue() === EVENTS.find(e => e.id === 'w3_guild_register')") === true);
  T.G("S.job = 'merchant'"); const j = T.G('pt3gRegisterDue()'); T.G("S.job = 'adventurer'");
  T.G("S.location = { regionId: 'melen', since: 0 }"); const loc = T.G('pt3gRegisterDue()'); T.G("S.location = { regionId: 'orario', since: 0 }");
  T.G("S.flags = S.flags.filter(f => f !== 'falna')"); const fa = T.G('pt3gRegisterDue()'); T.G("S.flags.push('falna')");
  T.G("S.done.push('w3_guild_register')"); const dn = T.G('pt3gRegisterDue()'); T.G("S.done = S.done.filter(x => x !== 'w3_guild_register')");
  check('PT3G-2b 모험자 아님 · 오라리오 밖 · 팔나 없음 · 이미 등록 → 모두 null', j === null && loc === null && fa === null && dn === null, [j, loc, fa, dn]);
  check('PT3G-2c 상태를 돌린 뒤 다시 충족', T.G("pt3gRegisterDue() !== null") === true);
  const T2 = makeCtx({ patch: on().concat([['script.js', "ev: { id: 'w3_guild_register',", "ev: { id: 'w3_guild_register_x',"]]) });
  check('PT3G-2d 사건이 없으면(W3 길드 관문 꺼진 판과 같음) null · 예외 없음', (() => { try { T2.G(READY); return T2.G("!EVENTS.some(e => e.id === 'w3_guild_register') && pt3gRegisterDue() === null"); } catch (e) { return String(e); } })() === true);
});

test('PT3G-3 [흐름 · 켠 사본] nextYear: 그해 첫 사건 = 길드 등록(추첨 없음), 한 번만', () => {
  const T = makeCtx({ patch: on() }); T.G(READY);
  const c0 = T.calls(); T.G('nextYear()'); const c1 = T.calls();
  check('PT3G-3a nextYear 뒤 보이는 사건 = w3_guild_register · S.done 에 기록', T.G("S.currentEventId === 'w3_guild_register' && S.done.includes('w3_guild_register')") === true, T.G('S.currentEventId'));
  T.G("choose(EVENTS.find(e => e.id === 'w3_guild_register').choices[1])");
  check('PT3G-3b 선택 뒤 다시 판정하면 null(once)', T.G('pt3gRegisterDue()') === null);
  // 같은 상태의 끈 사본과 비교: 켠 사본은 그해 사건 추첨(getRandomItemByWeight 1회)을 쓰지 않는다
  const U = makeCtx(); U.G(READY); const u0 = U.calls(); U.G('nextYear()'); const u1 = U.calls();
  check('PT3G-3c 끈 사본은 같은 해에 추첨을 해서 난수를 더 쓴다(켠 사본 < 끈 사본)', (c1 - c0) < (u1 - u0), [c1 - c0, u1 - u0]);
  check('PT3G-3d 끈 사본의 그해 사건은 등록이 아닐 수 있음(추첨) — 켠 사본만 확정', typeof U.G('S.currentEventId') !== 'undefined');
});

R.finish('pt3g_test');
