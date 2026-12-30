// PT5 시험 — Lv.4 이상은 상층 · 중층 사건으로 위업을 쌓지 않는다(루카 결정 카드 2026-12-24 '뺀다(Lv.4부터 중층 이하)'). 2026-12-25 활성화(디스크 = 켬).
// 켠 동작은 격리 사본(patch)에서만 본다. 디스크의 게임 파일은 바꾸지 않는다.
// 표기: [정적] 소스 검사. [합성] 상태를 맞추고 실제 showEvent · choose 를 부른다(Mock DOM). [실제 생애] startLife 부터 끝까지 무작위 선택.
// 사용: node tests/pt5_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const OFFL = 'const PT5_GATES = { easyFeat: false };', ONL = 'const PT5_GATES = { easyFeat: true };';
const { PT6_OFF, PT56_OFF } = require('./lib_pt56_gates.js'), ON = PT6_OFF, OFF = PT56_OFF;   // 2026-12-25 활성화 뒤 디스크 = 둘 다 켬. ON = PT5 만 켠 사본, OFF = 둘 다 끈 사본(의도적 시험 변경)
const MARK = '\n\n// PT5(2026-12-24', END = '\n\n// PT3-B(2026-12-20', BLK = JS.slice(JS.indexOf(MARK), JS.indexOf(END));
const READY = "startLife(); S.age = 30; S.phase = 30; S.physicalAge = 30; S.chronologicalAge = 30; S.job = 'adventurer'; if (!S.flags.includes('falna')) S.flags.push('falna'); S.abil = { str: 0, vit: 0, dex: 0, agi: 0, mag: 0 };";
// 사건의 위업 선택지를 성공으로 고른다. 판정은 사본의 확률만 1 로 바꿔 실제 choose 를 지난다.
const PLAY = (id, lv) => `(() => { S.level = ${lv}; S.maxLevel = ${lv}; S.feat = 0; S.hp = 90; S.pendingFollowup = null; S.cause = '';
  const e = EVENTS.find(x => x.id === '${id}'), ch = e.choices.find(c => c.chance && c.chance.ok.fx && c.chance.ok.fx.feat > 0), keep = getChoiceProbability;
  S.currentEventId = e.id; const hint = choiceHint(ch), v0 = S.valis, x0 = JSON.stringify(e);
  getChoiceProbability = () => 1; const cond = ch.cond; delete ch.cond; try { choose(ch); } finally { getChoiceProbability = keep; if (cond) ch.cond = cond; }
  return { feat: S.feat + (S.level > ${lv} ? ${lv} : 0), want: ch.chance.ok.fx.feat, valis: S.valis - v0, wantValis: ch.chance.ok.fx.valis || 0, hint: hint.includes('위업'), same: JSON.stringify(e) === x0 }; })()`;
const EASY = ['dive1', 'minotaur', 'guild_advisor', 'floor_boss_upper', 'encounter_goliath', 'mid_floor_expedition'], KEEP = ['deep_floor_survey', 'expedition', 'floor_lord_hunt', 'legend_clash', 'high_excelia', 'w15_irregular', 'daedalus_orb', 'wargame', 'w3_guild_quest', 'city_disaster'];

test('PT5-0 [정적]', () => {
  check('PT5-0a 관문 줄 = 켬(1회)', JS.split(ONL).length === 2 && !JS.includes(OFFL));
  check('PT5-0b 블록에 난수 · S 대입 없음', BLK.length > 500 && !/Math\.random/.test(BLK) && !/\bS\.[A-Za-z_$][\w$.]*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(BLK));
  const T = makeCtx(); const ids = T.G("EVENTS.filter(e => JSON.stringify(e).includes('\"feat\":') && ['upper', 'middle'].includes(W15_PLACE[e.id])).map(e => e.id).sort().join()");
  check('PT5-0c 위업이 있는 상층 · 중층 사건 목록이 아는 6개와 같음(새 사건이 생기면 다시 본다)', ids === EASY.slice().sort().join(), ids);
});
test('PT5-1 [합성] 끔: 지금 규칙 그대로', () => {
  const T = makeCtx({ patch: OFF }); T.G(READY);
  for (const id of EASY.concat(KEEP)) { const r = T.G(PLAY(id, 7)); check(`PT5-1 ${id} Lv.7 위업 +${r.want}`, r.feat === r.want && r.hint, r); }
});
test('PT5-2 [합성 · 켠 사본]', () => {
  const T = makeCtx({ patch: ON }); T.G(READY);
  for (const id of EASY) {
    const a = T.G(PLAY(id, 3)), b = T.G(PLAY(id, 4)), c = T.G(PLAY(id, 9));
    check(`PT5-2a ${id} Lv.3 은 그대로, Lv.4 · 9 는 위업 0 · 힌트에도 없음`, a.feat === a.want && a.hint && b.feat === 0 && !b.hint && c.feat === 0 && !c.hint, { a, b, c });
    check(`PT5-2b ${id} 돈은 그대로 · 사건 데이터 무변경`, b.valis === b.wantValis && a.same && b.same, b);
  }
  for (const id of KEEP) { const r = T.G(PLAY(id, 7)); check(`PT5-2c ${id} Lv.7 그대로 +${r.want}`, r.feat === r.want && r.hint, r); }
  check('PT5-2d 이미 쌓은 위업은 줄지 않음 · 사건 밖 위업은 그대로', T.G("S.level = 5; S.feat = 3; S.currentEventId = 'dive1'; apply({ feat: 1 }); const f1 = S.feat; S.currentEventId = null; apply({ feat: 1 }); f1 + ',' + S.feat") === '3,4');
});
test('PT5-3 [실제 생애] 끔 · 켬', () => {
  // 끈 판에서 Lv.4 이상이 상층 · 중층 사건으로 위업을 얻는 시드(1~3000 을 훑어 찾은 11개 전부) + 그런 일이 없는 시드 4개. 2026-12-26 main 11b81a8(PT4 · RN-1) 위로 옮기며 다시 찾음(의도적 시험 변경, logs/pt5_pt6/act/seed_search/feat_scan.js)
  // 2026-12-28 ChatGPT 활성화 QA1 수정 1: 달라진 시드의 번호를 기록해 후보 안에만 있는지 보고, 후보 · 대조 시드를 하나씩 따로 확인한다(PT5-3c ~ 3e).
  // 2026-12-29 PT3-E(학구) 합친 판에서 1~3000 을 다시 훑음(의도적 시험 변경, logs/pt3e/final/seed_search): 12개 전부(1669 빠짐, 1195 · 1886 들어옴)
  // 2026-12-30 JB1(직업 다시 고르기) 합친 판에서 1~3000 을 다시 훑음(의도적 시험 변경, logs/jb1/final/seed_search): 13개 전부(31 들어옴)
  const CAND = [31, 54, 218, 248, 626, 1195, 1423, 1878, 1886, 2354, 2462, 2570, 2787], CTRL = [1, 2, 3, 4], SEEDS = [...CAND, ...CTRL], N = SEEDS.length; let bad = [], gained = 0, blocked = 0, done = 0;
  const diffSeeds = [], res = {};
  for (const seed of SEEDS) {
    const run = patch => { const T = makeCtx({ seed, patch }); T.G("globalThis.__f = []; { const c0 = choose; choose = function (ch) { const id = S.currentEventId, l = S.level, f = S.feat, p = W15_PLACE[id], had = JSON.stringify(ch).includes('\"feat\":'); const r = c0.apply(this, arguments); if (had && (p === 'upper' || p === 'middle')) __f.push([id, l, S.feat - f, S.level]); return r; }; } startLife()");
      let r = seed * 7919; for (let i = 0; i < 2500 && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) { r = (r * 1103515245 + 12345) & 0x7fffffff; bs[Math.floor(r / 0x7fffffff * bs.length)].click(); } else T.G('nextYear()'); }
      if (T.G('!!S.cause')) done++; return { key: snap(T.S(), ['logHistory']) + T.calls(), all: snap(T.S()), rng: JSON.stringify(T.rng()), f: JSON.parse(T.G('JSON.stringify(__f)')) }; };
    const a = run(OFF), b = run(ON); res[seed] = { a, b }; if (a.key !== b.key) diffSeeds.push(seed);
    gained += a.f.filter(x => x[1] >= 4 && x[2] > 0).length; b.f.filter(x => x[1] >= 4).forEach(x => { blocked++; if (x[2] > 0) bad.push([seed, x]); });
  }
  check(`PT5-3a 모두 끝까지 감 ${done}/${2 * N}`, done === 2 * N);
  check(`PT5-3b 켠 판: Lv.4 이상 상층 · 중층 사건 ${blocked}번에서 위업 증가 0`, blocked > 0 && bad.length === 0, bad);
  const out = diffSeeds.filter(x => !CAND.includes(x));
  check(`PT5-3c 끈 판에서는 실제로 위업을 얻음 ${gained}번(빈 통과 방지) · 결과가 다른 생애 ${diffSeeds.length}개 [${diffSeeds.join(', ')}] 는 모두 후보 ${CAND.length}개 시드 안`, gained >= CAND.length && diffSeeds.length > 0 && out.length === 0, { gained, diffSeeds, out });
  const easy = f => f.filter(x => x[1] >= 4);
  for (const seed of CAND) {   // 첫 위업 획득까지는 두 판의 진행이 같으므로, 끈 판에서 위업을 처음 얻은 바로 그 순서의 사건을 켠 판에서 찾아 짝짓는다
    const { a, b } = res[seed], k = a.f.findIndex(x => x[1] >= 4 && x[2] > 0), x = a.f[k], y = b.f[k];
    check(`PT5-3d 후보 시드 ${seed}: 끔 ${x ? `${x[0]} Lv.${x[1]} 위업 +${x[2]}` : '획득 없음'} → 켬 같은 사건 ${y ? `+${y[2]}` : '없음'}, 켠 판 Lv.4 이상 ${easy(b.f).length}번 모두 증가 0`,
      !!x && !!y && y[0] === x[0] && y[1] === x[1] && y[2] === 0 && easy(b.f).every(z => z[2] <= 0), { off: a.f, on: b.f });
  }
  for (const seed of CTRL) {
    const { a, b } = res[seed];
    check(`PT5-3e 대조 시드 ${seed}: 끔 · 켬의 끝 상태 전체(연표 포함) · 난수 상태와 호출 수(${JSON.parse(a.rng).calls}) 같음, 끈 판에 Lv.4 이상 획득 없음`, a.all === b.all && a.rng === b.rng && !easy(a.f).some(x => x[2] > 0), { same: a.all === b.all, off: a.rng, on: b.rng });
  }
});
R.finish('pt5_test');
