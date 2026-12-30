'use strict';
// JB1 측정(시험 전용, 게임 파일 불변). 사용: node jb1_measure.js <게임폴더> <again 0|1> <wait 0|1> <시드> <생애 수> <출력.json>
// test_runner 와 같은 모의 DOM · 난수 · 공통 드라이버(driver_core)로 생애를 돌리고 직업 이력만 모은다. 관문은 메모리 속 소스에서만 바꾼다. 단위 시험 단계가 없어 난수열은 test_runner 와 다르다.
const fs = require('fs'), path = require('path'), vm = require('vm');
const [root, again, wait, seed, n, out] = [path.resolve(process.argv[2]), process.argv[3] === '1', process.argv[4] === '1', +process.argv[5], +process.argv[6], process.argv[7]];
const { createRng } = require(path.join(root, 'tests/lib/rng_core.js')), { makeDocument } = require(path.join(root, 'tests/lib/mock_dom.js'));
const rng = createRng(seed), math = Object.create(Math); Object.defineProperty(math, 'random', { value: rng });
const rd = f => fs.readFileSync(path.join(root, f), 'utf8');
let game = ['data.js', 'events.js', 'core/aging.js', 'core/growth.js', 'core/relations.js', 'core/items.js', 'core/recruit.js', 'core/lineage.js', 'script.js'].map(rd).join('\n;\n');
const G = (game.match(/const JB1_GATES = \{[^}]*\};/g) || []).join('|');   // 2026-12-30 활성화 뒤에도 쓰도록 현재 줄을 찾는다
if (!G || game.split(G).length !== 2) throw new Error('JB1_GATES 줄이 정확히 1회가 아님');
game = game.replace(G, `const JB1_GATES = { again: ${again}, wait: ${wait} };`);
const sb = { console, Math: math, document: makeDocument(), window: { scrollTo() {} }, setTimeout(f) { if (typeof f === 'function') f(); return 0; }, clearTimeout() {}, Number, String, Boolean, Array, Object, Set, Map, Date, JSON, Intl, __out: null };
const drv = rd('tests/lib/driver_core.js');
// JB1_POLICY=adv : 진로 · 입단 사건에서 언제나 입단을 고르는 합성 정책(모험자를 바라는 플레이어 흉내, 나머지는 무작위, 재도전이 숨은 해에는 지금처럼 지낸다). 실제 플레이 통계가 아니다.
// 속도: 화면만 그리는 함수는 비우고, 적재 뒤 바뀌지 않는 사건 조건의 스냅숏은 한 번만 만든다. JB1_FULL=1 이면 원래 함수 그대로(결과가 같은지 대조용).
const fast = process.env.JB1_FULL === '1' ? '' : `
;(function () { for (const f of ['b2FocusRefresh', 'u4RenderBirth', 'u3RenderBar', 'u2Ensure', 'u2RenderPanel', 'renderStats']) if (eval('typeof ' + f) === 'function') eval(f + ' = function () {}');
  const memo = new Map(), s0 = eventCondSnapshot; eventCondSnapshot = function (c) { if (!c || typeof c !== 'object') return s0(c); let r = memo.get(c); if (!r) { r = s0(c); memo.set(c, r); } return r; }; })();`;
const run = `
;(function () {
  const lives = [], WANT = { career_choice: '모험자 파밀리아에 들어간다', join: '파밀리아의 문을 두드리고 다닌다', join_hard: '끈질기게 문을 두드린다', jb1_work_again: '다시 파밀리아의 문을 두드린다' };
  for (let i = 0; i < ${n}; i++) {
    startLife(); let a = 0; const jobs = [['child', 0, 0]], ev = {}; let prev = null;
    const L = { race: S.race.id, origin: S.origin.id };
    while (!S.cause && a++ < 3000) {
      const us = ($('choices').kids || []).filter(b => typeof b.onclick === 'function');
      const cur = S.currentEventId;
      if (${process.env.JB1_FOCUS === 'work'} && S.job === 'child' && S.age >= 12) { b2FocusUi = 'work'; b2FocusAge = S.age; }   // 유년기 '일' 초점을 늘 고른 합성 정책(FX2 와 겹치는 효과 확인용)
      if (cur && !S.pendingFollowup) (ev[cur] ||= []).push(S.age);
      const pk = driverChoose(us, S.pendingFollowup); if (!pk.button) throw new Error(pk.message || 'stall');
      if (${process.env.JB1_POLICY === 'adv'} && !S.pendingFollowup && WANT[cur]) { const w = us.find(b => b.textContent === WANT[cur]); if (w) pk.button = w; else if (cur === 'jb1_work_again' && S.age <= 35) pk.button = us.find(b => b.textContent === '아직은 지금처럼 지낸다') || pk.button; }
      if (cur === 'career_choice') L.cc = pk.button.textContent;
      if (cur === 'jb1_work_again') (L.jb ||= []).push(pk.button.textContent);
      pk.button.onclick();
      if (S.job !== jobs[jobs.length - 1][0]) jobs.push([S.job, S.age, +S.phase.toFixed(1)]);
    }
    if (!S.cause) throw new Error('action guard');
    Object.assign(L, { age: S.age, phase: S.phase, jobs, ev, cause: S.cause, hp0: S.hp <= 0, fam: (S.familiaHistory || []).length, falna: (S.falnaHistory || []).length > 0, lv: S.maxLevel || 0, valis: S.valis,
      hist: (S.application && S.application.history || []).map(h => [h.route, h.at, h.outcome]), blk: (S.application && S.application.blocked || []).map(b => [b.route, b.at, b.reason]) });
    lives.push(L);
  }
  __out = JSON.stringify({ lives, sync: syncInvariantLog.length, malformed: typeof eventCondMalformedLog !== 'undefined' ? eventCondMalformedLog.length : null });
})();`;
vm.createContext(sb); vm.runInContext(game + '\n;\n' + drv + fast + run, sb, { filename: 'jb1_measure' });
fs.writeFileSync(out, sb.__out); console.log(path.basename(out), 'ok');
