// #15 무거운 장면 빼기 시험(설계 docs/f1d4a/D-HS15_SCENE_SKIP_r1.md, 관문 HS15_GATES.skip 꺼짐으로 제출).
// 표기: [정적] 소스 검사. [합성] startLife() 뒤 상태를 맞추고 함수를 직접 부른다(Mock DOM). [실제 경로] startLife → 첫 버튼 click · nextYear 로 생애 끝까지(Mock DOM, 시드 고정).
// '고름'은 실제로는 환생하기 처리기(b1bPrepareBirth 감싸기)가 정한다. Mock DOM 의 실제 경로 시험은 startLife 를 직접 부르므로
//   [고름 주입] = 격리 사본에서 hs15Active 본문을 '관문이 켜져 있으면 고름'으로 바꾼 것(48k 측정 사본과 같은 치환). 실제 확인란 경로는 hs15_browser_test(Chromium)가 본다.
// 사용: node tests/hs15_skip_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const LINE = (JS.match(/const HS15_GATES = \{[^}]*\};/g) || [])[0];   // 2026-12-16 활성화: 디스크 = 켜짐(뒤 주석은 줄 밖)
const OFF = 'const HS15_GATES = { skip: false };', ON = 'const HS15_GATES = { skip: true };';
const ACT = 'function hs15Active() { return HS15_GATES.skip && hs15Gen === lifeGen; }', FORCE = 'function hs15Active() { return HS15_GATES.skip; }';
const POOL_NEW = 'yearCondSnaps.set(e, cs.snap); if (hs15Skip(e, cs.snap)) return false;', POOL_OLD = 'yearCondSnaps.set(e, cs.snap);';
const gate = on => (LINE && LINE !== (on ? ON : OFF)) ? [['script.js', LINE, on ? ON : OFF]] : [];
const chosen = on => gate(on).concat([['script.js', ACT, FORCE]]);          // [고름 주입]
const BLK = (() => { const a = JS.indexOf('// ── #15 무거운 장면 빼기'), b = JS.indexOf('// ── W14 성별'); return a < 0 ? '' : JS.slice(a, b > a ? b : undefined); })();   // 2026-12-16 의도적 변경: 뒤에 W14 블록이 붙어 #15 블록 끝 = W14 표지 앞
const CODE = BLK.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
const STEPS = Number(process.env.HS15_STEPS || 1500), SEEDS = Number(process.env.HS15_SEEDS || 120);
const IDS = ['conscript', 'ares_mobilization', 'ritual', 'elf_touch', 'neglect', 'curse_awaken'];
const KEY = T => T.G('JSON.stringify([S.age, S.level, S.job, S.familia ? S.familia.id : null, Math.round(S.hp * 1000), S.valis, S.bond, S.power, S.cause, S.done, S.eventCounts])');
function play(T) { T.G('startLife()'); for (let i = 0; i < STEPS && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) bs[0].click(); else T.G('nextYear()'); } }
const hits = T => JSON.parse(T.G(`JSON.stringify(${JSON.stringify(IDS)}.filter(id => (S.eventCounts[id] || 0) > 0 || S.done.includes(id)))`));

test('HS-0 [정적] 관문 · 블록 · 연결', () => {
  check('HS-0a 디스크 관문 줄 = 켜짐(1회, 루카 카드 2026-12-16 "권장대로 켜기")', LINE === ON && (JS.match(/const HS15_GATES = /g) || []).length === 1, LINE);
  check('HS-0b 블록이 파일 끝(마지막 블록 — 2026-12-16 W14 블록 표지 앞까지) · Math.random 낱말 없음', BLK.length > 2000 && !/Math\.random/.test(BLK) && !/\n\/\/ ── /.test(BLK.slice(5)));
  check('HS-0c 추첨 후보 filter 한 곳만 바뀜(nextYear, 조건 스냅숏 직후 같은 줄 · 기존 return 줄은 바이트 그대로)', JS.split(POOL_NEW).length === 2 && JS.split('hs15Skip(').length - 1 === 2 && JS.includes('return match(cs.snap, e) && visibleChoices(e).length > 0;   // E-1.2 ⑩'), JS.split('hs15Skip(').length - 1);
  check('HS-0d 블록의 S 대입 없음(S. 대입 · delete S. · S = 없음)', ![...CODE.matchAll(/\bS\.([A-Za-z_$][\w$.]*)\s*(=(?!=)|\+=|-=|\+\+|--)/g)].length && !/delete\s+S\./.test(CODE) && !/\bS\s*=(?!=)/.test(CODE));
  check('HS-0e 꺼지면 확인란 · 감싸기를 만들지 않음(if (HS15_GATES.skip) 안에서만 대입)', /if \(HS15_GATES\.skip\) \{[\s\S]*const n0 = renderHeavyNotice, sd0 = renderB1bSeed, pb0 = b1bPrepareBirth;/.test(BLK));
  check('HS-0f hs15Skip 첫 줄 = 관문 꺼지면 false', /function hs15Skip\(e, snap\) \{[^\n]*\n\s*if \(!HS15_GATES\.skip\) return false;/.test(BLK));
  check('HS-0g 블록 안 문구가 원작 설정이라고 적지 않음 · 분류는 게임 고유 규칙 표기', /게임 고유 규칙/.test(BLK) && !/원작 확정/.test(BLK));
});

test('HS-1 [정적 · 실행 데이터] 빼는 사건 목록', () => {
  const T = makeCtx({}); const ids = JSON.parse(T.G('JSON.stringify(HS15_IDS)'));
  const evs = JSON.parse(T.G('JSON.stringify(EVENTS.map(e => e.id))')), area = JSON.parse(T.G('JSON.stringify(HS15_IDS.map(id => EVENT_AREA[id] || null))'));
  check('HS-1a 목록 = 6개(전쟁 3 · 침해 1 · 방임 1 · 절망 1) · 중복 없음', JSON.stringify(ids) === JSON.stringify(IDS) && new Set(ids).size === 6, ids);
  check('HS-1b 모두 실제 EVENTS 에 있음', ids.every(id => evs.includes(id)), ids.filter(id => !evs.includes(id)));
  check('HS-1c 흑룡 습격(hero_sacrifice · 영웅 달성 유일 경로) · 던전 사건 · 시스템 사건은 목록에 없음', !ids.includes('hero_sacrifice') && !ids.includes('falna_offer') && area.every(a => !a || !a.includes('dungeon')), area);
});

test('HS-2 [합성] hs15Skip · 고름 범위 · 읽기 전용', () => {
  const Toff = makeCtx({ patch: gate(false) }); Toff.G('startLife()'); Toff.G('hs15Gen = lifeGen');
  check('HS-2a 끈 사본: 생애를 골라 둬도 hs15Skip = false · 기록 없음', Toff.G("hs15Skip(EVENTS.find(e => e.id === 'conscript'))") === false && Toff.G('hs15SkippedThisLife().length') === 0);
  const T = makeCtx({ patch: gate(true) }); T.G('startLife()');
  check('HS-2b 켠 사본 · 고르지 않음(시뮬레이터 경로): hs15Skip = false', T.G("hs15Skip(EVENTS.find(e => e.id === 'conscript'))") === false);
  T.G('hs15Gen = lifeGen'); const s0 = snap(T.S()), c0 = T.calls();
  const r = JSON.parse(T.G(`JSON.stringify(EVENTS.filter(e => hs15Skip(e)).map(e => e.id))`));
  check('HS-2c 켠 사본 · 이 생애 고름: 목록 6개만 true(순서 무관)', JSON.stringify(r.slice().sort()) === JSON.stringify(IDS.slice().sort()), r);
  check('HS-2d S · 난수 불변, 뺀 사건은 S 밖(hs15SkippedThisLife)에 기록', snap(T.S()) === s0 && T.calls() === c0 && T.G('hs15SkippedThisLife().length') === 6);
  T.G('startLife()');
  check('HS-2e 다음 생애(lifeGen +1)에는 고름 · 기록이 이어지지 않음', T.G("hs15Skip(EVENTS.find(e => e.id === 'elf_touch'))") === false && T.G('hs15SkippedThisLife().length') === 0);
  T.G('hs15SetStored(true)'); T.G('b1bPrepareBirth()');
  check('HS-2f 환생하기 처리기의 b1bPrepareBirth 감싸기 → 다음 생애 세대에 고름(hs15Gen = lifeGen + 1)', T.G('hs15Gen === lifeGen + 1'));
  T.G('hs15SetStored(false)'); T.G('b1bPrepareBirth()');
  check('HS-2g 확인란 꺼짐이면 고르지 않음(hs15Gen = -1)', T.G('hs15Gen') === -1);
});

test(`HS-3 [실제 경로] ${SEEDS}시드 — 디스크 = 이전 코드, 켬(안 고름) = 꺼짐, 켬(고름) = 목록 사건 0`, () => {
  let sameOld = 0, sameOnNo = 0, rngOnNo = 0, offHit = 0, onHit = 0, diff = 0, seenOk = 0; const bad = [], hitIds = new Set();
  for (let seed = 1; seed <= SEEDS; seed++) {
    const D = makeCtx({ seed }), O = makeCtx({ seed, patch: [['script.js', POOL_NEW, POOL_OLD]] }), N = makeCtx({ seed, patch: gate(true) }), Y = makeCtx({ seed, patch: chosen(true) });
    play(D); play(O); play(N); play(Y);
    const kd = KEY(D), ko = KEY(O), kn = KEY(N), ky = KEY(Y);
    if (kd === ko && D.calls() === O.calls()) sameOld++; else bad.push('old@' + seed);
    if (kn === kd) sameOnNo++; else bad.push('onNo@' + seed);
    if (N.calls() === D.calls()) rngOnNo++;
    const hd = hits(D), hy = hits(Y); hd.forEach(x => hitIds.add(x));
    if (hd.length) offHit++;
    if (hy.length) { onHit++; bad.push('onYes-hit@' + seed + ':' + hy.join(',')); }
    if (ky !== kd) diff++;
    const seen = JSON.parse(Y.G('JSON.stringify(hs15SkippedThisLife())'));
    if (seen.every(id => IDS.includes(id)) && (!hd.length || seen.length > 0)) seenOk++; else bad.push('seen@' + seed);
  }
  console.log(`INFO HS-3 시드 ${SEEDS} · 디스크=이전 ${sameOld} · 켬(안 고름)=꺼짐 ${sameOnNo}(난수 ${rngOnNo}) · 꺼짐에서 목록 사건 겪은 생애 ${offHit}(${[...hitIds].join(',')}) · 고름 생애 목록 사건 ${onHit} · 고름으로 결과가 달라진 생애 ${diff}`);
  check('HS-3a 디스크(켜짐 · 확인란 안 고름) = filter 줄을 되돌린 이전 코드: 결과 · 사건 기록 · 난수 호출 수 같음', sameOld === SEEDS, bad.filter(x => /^old/.test(x)));
  check('HS-3b 켠 사본 · 고르지 않음 = 꺼짐(결과 · 사건 기록 · 난수 같음) — 기본 꺼진 확인란으로 켜도 기준선이 바뀌지 않음', sameOnNo === SEEDS && rngOnNo === SEEDS);
  check('HS-3c 켠 사본 · 고름: 목록 사건 0(모든 생애)', onHit === 0, bad.filter(x => /^onYes/.test(x)));
  check('HS-3d 꺼짐에서 목록 사건을 겪은 생애가 있음(시험이 비어 있지 않음, 3종 이상)', offHit >= 5 && hitIds.size >= 3, [...hitIds]);
  check('HS-3e 고름으로 결과가 바뀐 생애 ≥ 목록 사건을 겪었던 생애의 절반(실제로 빠짐)', diff >= Math.ceil(offHit / 2), { diff, offHit });
  check('HS-3f 뺀 사건 기록(S 밖)은 목록 안의 id 만, 꺼짐에서 겪은 생애는 기록 1개 이상', seenOk === SEEDS, bad.filter(x => /^seen/.test(x)));
});

R.finish('hs15_skip_test');
