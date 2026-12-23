// PT3-H 시험 — 레벨 상한 9 · 상층 터주급 토벌 Lv.2 까지 · Lv.3 이상 상층 이레귤러 의뢰(외부 플레이 피드백 추가 2건, 루카 결정 카드 2026-12-22 '9로 낮춤(게임 고유 상한)', r2 루카 요청 2026-12-23).
// r2: 새 사건 pt3h_upper_irregular(PT3H-4c · 5 · 6) 추가. 상층 터주급 상한은 Lv.2 그대로(루카 2026-12-23 정정).
// 관문 PT3H_GATES { levelCap, upperBoss } 꺼짐으로 제출 → 2026-12-23 활성화(루카 결정 카드 "둘 다 켜고 기준선 갱신")로 디스크 = 켬.
// 꺼짐 · 한쪽만 켬 동작은 격리 사본(patch)에서 본다(의도적 시험 변경: PT3H-0a 디스크 = 켬, PT3H-1 = 끈 사본). 디스크 게임 파일은 바꾸지 않는다.
// 표기: [정적] 소스 검사. [합성] startLife() 뒤 상태를 맞추고 tryLevelUp · match 를 직접 부른다(Mock DOM). [흐름] nextYear() 를 실제로 여러 해 불러 본다(시드 고정).
// 사용: node tests/pt3h_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const OFF = 'const PT3H_GATES = { levelCap: false, upperBoss: false };', ONL = 'const PT3H_GATES = { levelCap: true, upperBoss: true };';
const LINE = (JS.match(/const PT3H_GATES = \{[^}]*\};/g) || [])[0];
const gate = (cap, boss) => { const to = `const PT3H_GATES = { levelCap: ${cap}, upperBoss: ${boss} };`; return LINE && LINE !== to ? [['script.js', LINE, to]] : []; };
const MARK = '\n\n// PT3-H(2026-12-22';
const BLK = (() => { const a = JS.indexOf(MARK); return a < 0 ? '' : JS.slice(a); })();
const CODE = BLK.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
const LV_LINE = '    if (level >= pt3hLevelCap() || feat < level) return false;';
// 모험자 · 팔나 · 오라리오(실제 입단 함수로 가네샤 입단, pt3g_test READY 와 같은 준비)
const READY = "startLife(); S.age = 15; rollFamilia('ganesha', rollModeFor('roll')); S.age = Math.max(15, S.falnaAt); checkFalna(); S.age = 25; S.phase = 25; S.physicalAge = 25; S.chronologicalAge = 25; S.hp = GameCore.Items.hpCap(S); S.job = 'adventurer'; S.location = { regionId: 'orario', since: 0 }; S.residence = { regionId: 'orario', since: 0 };";
// 레벨업 직전 상태: 위업 · 능력치 조건을 넉넉히 채운다(상한만 남김)
const LV_READY = lv => `S.level = ${lv}; S.maxLevel = ${lv}; S.feat = 99; S.abil = { str: 999, vit: 999, dex: 999, agi: 999, mag: 999 };`;
const BOSS = "EVENTS.find(e => e.id === 'floor_boss_upper')";

test('PT3H-0 [정적] 관문 · 연결 · 블록', () => {
  check('PT3H-0a 디스크 관문 줄 = 켬(1회, 2026-12-23 활성화)', LINE === ONL && (JS.match(/const PT3H_GATES = /g) || []).length === 1, LINE);
  check('PT3H-0b tryLevelUp 연결은 상한 줄 1곳(pt3hLevelCap), MAX_LEVEL 을 직접 비교하는 줄 없음 · 위업/능력치 조건 그대로', JS.split(LV_LINE).length === 2 && !/level >= MAX_LEVEL/.test(JS) && (JS.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n').match(/(?<!function )pt3hLevelCap\(\)/g) || []).length === 1 && /feat < level/.test(JS));
  check('PT3H-0c 블록이 파일 끝 · Math.random 낱말 없음 · "// ── " 머리 없음 · showEvent · eventCondSnapshot 호출 없음', BLK.length > 500 && JS.endsWith(BLK) && !/Math\.random/.test(BLK) && !/\n\/\/ ── /.test(BLK) && !/showEvent\(|eventCondSnapshot\(/.test(CODE));
  check('PT3H-0d 블록에 S 대입 · delete S. 없음(바꾸는 것은 floor_boss_upper 조건의 max.level · 새 사건 추가뿐)', !/\bS\.[A-Za-z_$][\w$.]*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(CODE) && !/delete\s+S\./.test(CODE) && !/\bS\s*=(?!=)/.test(CODE));
  check('PT3H-0e 등급 표기: 원작 상한이 아니라 "알려진 최고 레벨에 맞춘 게임 고유 규칙"으로 적음', /알려진 최고 레벨/.test(BLK) && /게임 고유 규칙/.test(BLK) && !/원작 상한/.test(BLK));
  const ev = fs.readFileSync(path.join(ROOT, 'events.js'), 'utf8');
  check('PT3H-0f events.js MAX_LEVEL = 12 그대로(상한 변경은 관문 함수로만)', /^const MAX_LEVEL = 12;$/m.test(ev));
});

test('PT3H-1 [합성 · 끈 사본] 관문 꺼짐: 상한 12 · 사건 조건 그대로', () => {
  const T = makeCtx({ patch: gate(false, false) }); T.G(READY);
  check('PT3H-1a pt3hLevelCap() = MAX_LEVEL = 12', T.G('pt3hLevelCap()') === 12 && T.G('MAX_LEVEL') === 12);
  T.G(LV_READY(9)); const up = T.G('tryLevelUp()'), lv = T.G('S.level');
  check('PT3H-1b Lv.9 에서 레벨업 됨(→ Lv.10)', up === true && lv === 10, { up, lv });
  T.G(LV_READY(12)); check('PT3H-1c Lv.12 에서는 레벨업 안 됨', T.G('tryLevelUp()') === false && T.G('S.level') === 12);
  check('PT3H-1d floor_boss_upper 조건에 max 없음 · min.level 1 · 새 사건 pt3h_upper_irregular 없음 · EVENT_AREA 에도 없음', T.G(`JSON.stringify(${BOSS}.cond.max || null)`) === 'null' && T.G(`${BOSS}.cond.min.level`) === 1 && T.G("!EVENTS.some(e => e.id === 'pt3h_upper_irregular') && !('pt3h_upper_irregular' in EVENT_AREA)"));
  T.G('S.level = 5'); check('PT3H-1e Lv.5 모험자에게 floor_boss_upper 조건 충족(꺼짐 = 지금처럼 나옴)', T.G(`match(${BOSS}.cond, ${BOSS})`) === true);
});

test('PT3H-2 [합성 · 켠 사본] levelCap: 상한 9', () => {
  const T = makeCtx({ patch: gate(true, false) }); T.G(READY);
  check('PT3H-2a pt3hLevelCap() = 9 · MAX_LEVEL 은 12 그대로', T.G('pt3hLevelCap()') === 9 && T.G('MAX_LEVEL') === 12);
  T.G(LV_READY(8)); const a = [T.G('tryLevelUp()'), T.G('S.level'), T.G('S.feat')];
  check('PT3H-2b Lv.8 → Lv.9 레벨업은 그대로(위업 8 소모 · 공식 불변)', a[0] === true && a[1] === 9 && a[2] === 99 - 8, a);
  const b = [T.G('tryLevelUp()'), T.G('S.level'), T.G('S.feat')];
  check('PT3H-2c Lv.9 에서는 조건을 넘쳐도 레벨업 안 됨 · 위업 소모 없음', b[0] === false && b[1] === 9 && b[2] === 91, b);
  check('PT3H-2d upperBoss 꺼짐이면 floor_boss_upper 조건 그대로', T.G(`JSON.stringify(${BOSS}.cond.max || null)`) === 'null');
});

test('PT3H-3 [합성 · 켠 사본] upperBoss: floor_boss_upper 는 Lv.2 까지', () => {
  const T = makeCtx({ patch: gate(false, true) }); T.G(READY);
  check('PT3H-3a 조건 max.level = 2 · 나머지 조건 그대로(min.level 1 · 나이 15~55 · 모험자 · 팔나)', T.G(`${BOSS}.cond.max.level`) === 2 && T.G(`${BOSS}.cond.min.level`) === 1 && T.G(`JSON.stringify(${BOSS}.cond.age)`) === '[15,55]' && T.G(`JSON.stringify(${BOSS}.cond.job)`) === '["adventurer"]');
  const r = [1, 2, 3, 7].map(lv => (T.G(`S.level = ${lv}`), T.G(`match(${BOSS}.cond, ${BOSS})`)));
  check('PT3H-3b Lv.1 · 2 충족, Lv.3 · 7 불충족', JSON.stringify(r) === '[true,true,false,false]', r);
  check('PT3H-3c levelCap 꺼짐이면 상한 12 그대로', T.G('pt3hLevelCap()') === 12);
  check('PT3H-3d 다시 불러도 한 번만 적용(applyPT3HGates() = false)', T.G('applyPT3HGates()') === false);
});

test('PT3H-4 [흐름 · 켠 사본] 실제 nextYear 로 여러 해: Lv.3 이상에서 floor_boss_upper 0 · 레벨 9 초과 0 · 이레귤러 의뢰는 Lv.3 이상에서만', () => {
  let shownHigh = 0, shownLow = 0, over = 0, years = 0, irrLow = 0, irrHigh = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const T = makeCtx({ seed, patch: gate(true, true) }); T.G(READY);
    T.G(`globalThis.__pt3h = []; const s0 = showEvent; showEvent = function (e) { __pt3h.push([e && e.id, S.level]); return s0.apply(this, arguments); };`);
    T.G('S.feat = 40; S.abil = { str: 900, vit: 900, dex: 900, agi: 900, mag: 900 };');   // 레벨업이 잘 일어나게(합성 준비, 흐름은 실제)
    for (let y = 0; y < 30; y++) { if (T.G('!!S.cause')) break; T.G('try { nextYear(); } catch (e) {} if (typeof S.pendingChoice !== "undefined") {}'); T.G('S.feat = Math.max(S.feat, 40)'); T.G('tryLevelUp()'); years++; if (T.G('S.level') > 9) over++; }
    for (const [id, lv] of T.G('__pt3h')) { if (id === 'floor_boss_upper') { if (lv >= 3) shownHigh++; else shownLow++; } if (id === 'pt3h_upper_irregular') { if (lv >= 3) irrHigh++; else irrLow++; } }
  }
  check('PT3H-4a 레벨 9 초과 0', over === 0, { over, years });
  check('PT3H-4b Lv.3 이상에서 floor_boss_upper 표시 0(Lv.1~2 표시는 있음 — 사건 자체는 살아 있음)', shownHigh === 0 && shownLow > 0, { shownHigh, shownLow, years });
  check('PT3H-4c pt3h_upper_irregular 는 Lv.3 미만에서 0', irrLow === 0, { irrLow, irrHigh });
  console.log('INFO PT3H-4 ' + JSON.stringify({ shownHigh, shownLow, over, years, irrLow, irrHigh }));
});

const IRR = "EVENTS.find(e => e.id === 'pt3h_upper_irregular')";
test('PT3H-5 [합성 · 켠 사본] upperBoss r2: 상층 이레귤러 의뢰 사건', () => {
  const T = makeCtx({ patch: gate(false, true) }); T.G(READY);
  const info = T.G(`(() => { const e = ${IRR}, i = EVENTS.indexOf(e); return e && { after: EVENTS[i - 1].id, area: EVENT_AREA[e.id], w: e.w, cool: e.cool, min: e.cond.min, job: e.cond.job, falna: e.cond.flags, dr: e.cond.dungeonReach, ce: e.cond.canEnterDungeon, n: e.choices.length, place: W15_PLACE[e.id], grade: TEXT_SOURCE_GRADES.events[e.id][0], feat: JSON.stringify(e).includes('feat'), lvfx: JSON.stringify(e).includes('level\":') && false }; })()`);
  check('PT3H-5a 사건 1개 · floor_boss_upper 바로 뒤 · EVENT_AREA dungeon · 가중치 3 · 쉬는 해 8 · Lv.3 이상 · 모험자 · 팔나 · 던전 출입 조건 · 선택지 3', !!info && info.after === 'floor_boss_upper' && JSON.stringify(info.area) === '["dungeon"]' && info.w === 3 && info.cool === 8 && info.min.level === 3 && JSON.stringify(info.job) === '["adventurer"]' && JSON.stringify(info.falna) === '["falna"]' && info.dr === true && info.ce === true && info.n === 3 && T.G("EVENTS.filter(e => e.id === 'pt3h_upper_irregular').length") === 1, info);
  check('PT3H-5b 장소 upper · 출처 등급 게임 고유(original) · 위업(feat) 효과 없음', info && info.place === 'upper' && info.grade === 'original' && info.feat === false, info);
  const r = [2, 3, 9].map(lv => (T.G(`S.level = ${lv}`), T.G(`match(${IRR}.cond, ${IRR})`)));
  check('PT3H-5c Lv.2 불충족 · Lv.3 · 9 충족', JSON.stringify(r) === '[false,true,true]', r);
  T.G("S.level = 5; S.job = 'merchant'"); const nonAdv = T.G(`match(${IRR}.cond, ${IRR})`);
  check('PT3H-5d 비모험자(상인)에게는 불충족(던전 사건 비노출)', nonAdv === false);
  check('PT3H-5e W15 신참 이레귤러 보정 대상 아님', T.G("!W15_IRREGULAR.includes('pt3h_upper_irregular')"));
});
test('PT3H-6 [정적] 꺼진 디스크에서도 출처 표 · 장소 표에 id 가 있음(S14-3 은 소스의 사건 id 전부를 요구) · 사건 문구에 원작 고유 이름 없음', () => {
  const T = makeCtx();
  check('PT3H-6a TEXT_SOURCE_GRADES · W15_PLACE 에 pt3h_upper_irregular', T.G("TEXT_SOURCE_GRADES.events.pt3h_upper_irregular[0] === 'original' && W15_PLACE.pt3h_upper_irregular === 'upper'"));
  const ev = JS.slice(JS.indexOf('const PT3H_IRREGULAR_EVENT'), JS.indexOf('let pt3hApplied'));
  check('PT3H-6b 문구에 원작 인물 · 파벌 이름 없음(로키 · 프레이야 · 헤스티아 · 가네샤 · 벨 · 아이즈 등)', ev.length > 200 && !/로키|프레이야|헤스티아|가네샤|헤파이스토스|벨|아이즈|오탈|핀|리베리아/.test(ev));
});

R.finish('pt3h_test');
