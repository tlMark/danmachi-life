// PT3-G 시험 — 길드 등록 시점(외부 플레이 피드백 1 후속, ChatGPT PT3 1차 2026-12-20 "길드 등록 시점 수정은 별도 의도적 변경으로 분리하고 별도 측정").
// 관문 PT3G_GATES.registerOnAdventurer 꺼짐으로 제출. 켠 동작은 격리 사본(patch)에서만 본다.
// 표기: [정적] 소스 검사. [합성] startLife() 뒤 상태를 맞추고 pt3gKeep 을 합성 후보 배열에 직접 부른다(Mock DOM). [흐름] nextYear() 를 실제로 불러 그해 사건을 본다.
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
const off = () => (LINE && LINE !== OFF) ? [['script.js', LINE, OFF]] : [];   // 2026-12-21 활성화(루카 카드 '넷 다 켜고 기준선 갱신') 의도적 시험 변경: 끈 사본
const MARK = '// PT3-G(2026-12-20';
// 2026-12-22 PT3-H(루카 카드 '9로 낮춤') 의도적 시험 변경: PT3-G 블록 뒤에 PT3-H 블록이 붙었으므로 PT3-G 블록은 PT3-H 표지 앞까지로 자른다(PT3-H 는 pt3h_test 가 본다). 0c 의 '파일 끝'은 'BLK 뒤 = 없음 또는 PT3-H 블록'으로 본다(BLK_TAIL_OK).
const H_MARK = '\n\n// PT3-H(2026-12-22';
const BLK = (() => { const a = JS.indexOf(MARK); if (a < 0) return ''; const b = JS.indexOf(H_MARK, a); return b < 0 ? JS.slice(a) : JS.slice(a, b); })();
const BLK_TAIL_OK = (() => { const a = JS.indexOf(MARK); return a >= 0 && (JS.slice(a + BLK.length) === '' || JS.slice(a + BLK.length).startsWith(H_MARK)); })();
const CODE = BLK.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
// 모험자 · 팔나 · 오라리오(실제 입단 함수로 가네샤 입단, PT3B-3 과 같은 준비)
const READY = "startLife(); S.age = 15; rollFamilia('ganesha', rollModeFor('roll')); S.age = Math.max(15, S.falnaAt); checkFalna(); S.age = 25; S.phase = 25; S.physicalAge = 25; S.chronologicalAge = 25; S.hp = GameCore.Items.hpCap(S); S.job = 'adventurer'; S.location = { regionId: 'orario', since: 0 }; S.residence = { regionId: 'orario', since: 0 }; S.done = S.done.filter(x => x !== 'w3_guild_register');";

test('PT3G-0 [정적] 관문 · 연결 · 블록', () => {
  check('PT3G-0a 디스크 관문 줄 = 켬(1회, 2026-12-21 활성화)', LINE === ON && (JS.match(/const PT3G_GATES = /g) || []).length === 1, LINE);
  check('PT3G-0b nextYear 연결은 후보 배열 줄 끝 .filter(pt3gKeep) 1곳(추첨 · 재검사 · showEvent 경로는 원래 그대로)', (JS.match(/\.filter\(pt3gKeep\)/g) || []).length === 1 && (JS.match(/function pt3gKeep\(/g) || []).length === 1 && /eventCondSnapByCand\.set\(rec, yearCondSnaps\.get\(e\)\); return rec; \}\)\.filter\(pt3gKeep\);/.test(JS) && JS.includes("const e = getRandomItemByWeight([...pool, { w: 5, none: true }], 'w');"));
  check('PT3G-0c 블록이 파일 끝 · Math.random 낱말 없음 · "// ── " 머리 없음 · eventCondSnapshot · showEvent 호출 없음', BLK.length > 500 && BLK_TAIL_OK && !/Math\.random/.test(BLK) && !/\n\/\/ ── /.test(BLK) && !/eventCondSnapshot\(|showEvent\(/.test(CODE));
  check('PT3G-0d 블록에 S 대입 · delete S. · EVENTS 수정 없음(바꾸는 것은 그해 후보 레코드의 w 뿐)', !/\bS\.[A-Za-z_$][\w$.]*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(CODE) && !/delete\s+S\./.test(CODE) && !/\bS\s*=(?!=)/.test(CODE) && !/\.push\(/.test(CODE) && !/\bEVENTS\b/.test(CODE));
});

const POOL = "[{ id: 'routine', w: 30 }, { id: 'w3_guild_register', w: 30 }, { id: 'dive1', w: 40 }]";
test('PT3G-1 [합성 · 끈 사본] 관문 꺼짐: 후보 · 가중치 그대로', () => {
  const T = makeCtx({ patch: off() }); T.G(READY);
  check('PT3G-1a 준비 상태: 모험자 · 팔나 · 던전 출입 가능 · 등록 사건 조건 충족', T.G("S.job === 'adventurer' && S.flags.includes('falna') && canEnterDungeon(S) && match(EVENTS.find(e => e.id === 'w3_guild_register').cond, EVENTS.find(e => e.id === 'w3_guild_register'))") === true);
  check('PT3G-1b pt3gKeep 은 모두 true · w 그대로', T.G(`JSON.stringify(${POOL}.filter(pt3gKeep))`) === T.G(`JSON.stringify(${POOL})`));
});

test('PT3G-2 [합성 · 켠 사본] 후보 좁히기 조건별', () => {
  const T = makeCtx({ patch: on() }); T.G(READY);
  check('PT3G-2a 모험자 · 등록 후보 있음 → 등록 하나만 · w 1e9', T.G(`JSON.stringify(${POOL}.filter(pt3gKeep))`) === JSON.stringify([{ id: 'w3_guild_register', w: 1e9 }]));
  T.G("S.job = 'merchant'"); const j = T.G(`${POOL}.filter(pt3gKeep).length`); T.G("S.job = 'adventurer'");
  const none = T.G("[{ id: 'routine', w: 30 }, { id: 'dive1', w: 40 }].filter(pt3gKeep).length");
  check('PT3G-2b 모험자 아님 → 그대로 3 · 등록 후보 없음 → 그대로 2', j === 3 && none === 2, [j, none]);
  check('PT3G-2c EVENTS 의 등록 사건 w 는 그대로(레코드 복사본만 바뀜)', T.G("EVENTS.find(e => e.id === 'w3_guild_register').w") !== 1e9);
});

test('PT3G-3 [흐름 · 켠 사본] nextYear: 그해 사건 = 길드 등록, 한 번만, 난수 소비 횟수 같음', () => {
  const T = makeCtx({ patch: on() }); T.G(READY);
  const c0 = T.calls(); T.G('nextYear()'); const c1 = T.calls();
  check('PT3G-3a nextYear 뒤 보이는 사건 = w3_guild_register · S.done 에 기록', T.G("S.currentEventId === 'w3_guild_register' && S.done.includes('w3_guild_register')") === true, T.G('S.currentEventId'));
  T.G("choose(EVENTS.find(e => e.id === 'w3_guild_register').choices[1])");
  check('PT3G-3b 선택 뒤 다음 해 후보에 등록 없음(once)', T.G("EVENTS.filter(e => e.id === 'w3_guild_register' && !S.done.includes(e.id)).length") === 0);
  const U = makeCtx({ patch: off() }); U.G(READY); const u0 = U.calls(); U.G('nextYear()'); const u1 = U.calls();
  check('PT3G-3c 켠 사본 · 끈 사본 그해 난수 소비 횟수 같음(추첨 1회 그대로)', (c1 - c0) === (u1 - u0), [c1 - c0, u1 - u0]);
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8], onIds = [], offIds = [];
  for (const sd of seeds) { const A = makeCtx({ patch: on(), seed: sd }); A.G(READY); A.G('nextYear()'); onIds.push(A.G('S.currentEventId')); const B = makeCtx({ patch: off(), seed: sd }); B.G(READY); B.G('nextYear()'); offIds.push(B.G('S.currentEventId')); }
  check('PT3G-3d 시드 8개: 켠 사본은 모두 등록 · 끈 사본은 추첨이라 등록 아닌 해가 있음', onIds.every(x => x === 'w3_guild_register') && offIds.some(x => x !== 'w3_guild_register'), { onIds, offIds });
});

R.finish('pt3g_test');
