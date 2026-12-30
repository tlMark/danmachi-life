// PT3-B 시험 — 외부 플레이 피드백 1(원작 사건 시간 순서 모순) · 7(도달 층 18층 멈춤). 반영안 docs/f1d4a/D-PT3_PLAY_FEEDBACK_r1.md, 관문 PT3_GATES 꺼짐으로 제출, 2026-12-21 활성화(디스크 켬, 꺼짐 동작은 끈 사본).
// 표기: [정적] 소스 검사. [합성] startLife() 뒤 상태를 맞추고 match · recordReachFloor 를 직접 부른다(Mock DOM). 켠 동작은 격리 사본(patch)에서만 본다.
// 사용: node tests/pt3b_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const LINE = (JS.match(/const PT3_GATES = \{[^}]*\};/g) || [])[0];
const OFF = 'const PT3_GATES = { floors: false, timeline: false };';
const onLine = (f, t) => `const PT3_GATES = { floors: ${f}, timeline: ${t} };`;
const gate = (f, t) => (LINE && LINE !== onLine(f, t)) ? [['script.js', LINE, onLine(f, t)]] : [];
const MARK = '// PT3-B(2026-12-20';
const BLK = (() => { const a = JS.indexOf(MARK); return a < 0 ? '' : JS.slice(a); })();
const CODE = BLK.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
const IDS = ['deep_floor_survey', 'floor_lord_hunt', 'expedition', 'legend_clash', 'encounter_goliath', 'xenos', 'w3_guild_register'];
const evs = T => JSON.parse(T.G(`JSON.stringify(${JSON.stringify(IDS)}.map(id => EVENTS.find(e => e && e.id === id) || null))`));

test('PT3B-0 [정적] 관문 · 블록', () => {
  // 2026-12-21 활성화(루카 카드 '넷 다 켜고 기준선 갱신') 의도적 시험 변경: 디스크 관문 줄은 이제 켬. 꺼진 동작은 끈 사본(gate(false, false))에서 본다.
  check('PT3B-0a 디스크 관문 줄 = 모두 켬(1회, 활성화)', LINE === onLine(true, true) && (JS.match(/const PT3_GATES = /g) || []).length === 1, LINE);
  check('PT3B-0b 블록이 파일 끝 · Math.random 낱말 없음 · "// ── " 머리 없음(W15 블록 끝 검사 유지)', BLK.length > 1500 && !/Math\.random/.test(BLK) && !/\n\/\/ ── /.test(BLK) && !BLK.startsWith('// ── '));
  check('PT3B-0c 블록에 S 대입 · delete S. 없음', !/\bS\.[A-Za-z_$][\w$.]*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(CODE) && !/delete\s+S\./.test(CODE) && !/\bS\s*=(?!=)/.test(CODE));
  check('PT3B-0d 블록 밖 기존 코드에 PT3_ 낱말 없음', !JS.slice(0, JS.indexOf(MARK)).includes('PT3_'));
});

test('PT3B-1 [합성 · 끈 사본] 관문 꺼짐 = 사건 데이터 그대로(events.js 원래 값)', () => {
  const T = makeCtx({ patch: gate(false, false) }), [ds, fl, ex, lc, go, xe, rg] = evs(T);
  check('PT3B-1a 깊은 층 사건 성공 결과에 reachFloor 없음', [ds, fl, ex, lc].every(e => !('reachFloor' in e.choices[0].chance.ok.fx)));
  check('PT3B-1b 골라이아스 max 없음 · 제노스 floorReach · min 없음', !go.cond.max && !xe.cond.floorReach && !xe.cond.min);
  check('PT3B-1c 길드 등록 w 30 · max 없음', rg && rg.w === 30 && !rg.cond.max, rg && [rg.w, rg.cond]);
  check('PT3B-1d applyPT3Gates 한 번만 반영(두 번째 호출 false)', T.G('applyPT3Gates({ floors: true, timeline: true })') === false && !evs(T)[0].choices[0].chance.ok.fx.reachFloor);
});

test('PT3B-2 [합성 · 켠 사본] floors: 깊은 층 사건 성공 → 도달 층 기록', () => {
  const T = makeCtx({ patch: gate(true, false) }), [ds, fl, ex, lc, go, xe] = evs(T);
  check('PT3B-2a 성공 결과 reachFloor 25 · 30 · 37 · 37', ds.choices[0].chance.ok.fx.reachFloor === 25 && fl.choices[0].chance.ok.fx.reachFloor === 30 && ex.choices[0].chance.ok.fx.reachFloor === 37 && lc.choices[0].chance.ok.fx.reachFloor === 37);
  check('PT3B-2b 실패 결과 · 다른 선택지는 그대로(층 기록 없음)', [ds, fl, ex, lc].every(e => !('reachFloor' in (e.choices[0].chance.fail.fx || {})) && !('reachFloor' in (e.choices[1].fx || {}))));
  check('PT3B-2c floors 만 켜면 시간 조건은 그대로', !go.cond.max && !xe.cond.floorReach);
  T.G('startLife()'); T.G('S.deepestFloor = 18');
  T.G("recordReachFloor(EVENTS.find(e => e.id === 'expedition').choices[0].chance.ok)");
  check('PT3B-2d 18층 생애가 심층 원정 성공 → 37층(단조 증가)', T.G('S.deepestFloor') === 37);
  T.G("recordReachFloor(EVENTS.find(e => e.id === 'deep_floor_survey').choices[0].chance.ok)");
  check('PT3B-2e 더 얕은 기록(25)은 37 을 낮추지 않음', T.G('S.deepestFloor') === 37);
});

test('PT3B-3 [합성 · 켠 사본] timeline: 골라이아스 Lv.3 이하 · 제노스 13층 · Lv.2 · 길드 등록 Lv.1', () => {
  const T = makeCtx({ patch: gate(false, true) });
  T.G("startLife(); S.age = 15; rollFamilia('ganesha', rollModeFor('roll')); S.age = Math.max(15, S.falnaAt); checkFalna(); S.age = 25; S.phase = 25; S.physicalAge = 25; S.job = 'adventurer'; S.location = { regionId: 'orario', since: 0 }; S.residence = { regionId: 'orario', since: 0 };");
  check('PT3B-3 준비: 가네샤 입단 · 팔나 활성 · 던전 출입 가능(실제 입단 함수)', T.G("S.familia && S.familia.id === 'ganesha' && S.flags.includes('falna') && canEnterDungeon(S)") === true);
  const ok = id => T.G(`match(EVENTS.find(e => e.id === '${id}').cond, EVENTS.find(e => e.id === '${id}'))`);
  const at = (lv, deep) => T.G(`S.level = ${lv}; S.maxLevel = ${lv}; S.deepestFloor = ${deep}`);
  at(3, 0); const g3 = ok('encounter_goliath'); at(4, 0); const g4 = ok('encounter_goliath');
  check('PT3B-3a 골라이아스: Lv.3 가능 · Lv.4 불가', g3 === true && g4 === false, [g3, g4]);
  at(2, 12); const x12 = ok('xenos'); at(2, 13); const x13 = ok('xenos'); at(1, 18); const x1 = ok('xenos');
  check('PT3B-3b 제노스: Lv.2 · 12층 불가 · Lv.2 · 13층 가능 · Lv.1 · 18층 불가', x12 === false && x13 === true && x1 === false, [x12, x13, x1]);
  const has = T.G("!!EVENTS.find(e => e.id === 'w3_guild_register')");
  if (has) {
    at(1, 0); const r1 = ok('w3_guild_register'); at(2, 0); const r2 = ok('w3_guild_register');
    check('PT3B-3c 길드 등록: Lv.1 가능 · Lv.2 불가 · 가중치 200', r1 === true && r2 === false && T.G("EVENTS.find(e => e.id === 'w3_guild_register').w") === 200, [r1, r2]);
  } else check('PT3B-3c 길드 등록 사건 있음(W3 길드 관문 켜짐)', false);
  check('PT3B-3d timeline 만 켜면 층 기록은 그대로', !T.G("'reachFloor' in EVENTS.find(e => e.id === 'expedition').choices[0].chance.ok.fx"));
});

test('PT3B-4 [합성] 관문 꺼짐 · 켬 모두 사건 조건 형식 검사 통과(LUCK-15 같은 진단 0)', () => {
  for (const [f, t] of [[false, false], [true, true]]) {
    const T = makeCtx({ patch: gate(f, t) }); T.G('startLife()');
    const bad = T.G(`(${JSON.stringify(IDS)}).filter(id => { const e = EVENTS.find(x => x && x.id === id); return !e || !eventCondSnapshot(e.cond).ok; })`);
    check(`PT3B-4 floors=${f} timeline=${t}: 형식 검사 실패 0`, Array.isArray(bad) && bad.length === 0, bad);
  }
});

R.finish('pt3b_test');
