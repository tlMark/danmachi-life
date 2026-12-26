// RN-1 시험 — 극동 출생의 르나르 비율(루카 요청 2026-12-24 "극동에서 르나르가 더 자주 태어나게"). 관문 RN_GATES 꺼짐으로 제출 → 2026-12-25 활성화(루카 결정 카드 "5%로 켜기")로 디스크 = 켬(의도적 시험 변경: RN-0a).
// 표기: [정적] 소스 검사. [합성] 함수 · 가중치를 직접 읽는다(Mock DOM). [출생] 실제 '환생하기' 경로로 생애를 시작해 출생 결과만 본다.
// 꺼진 동작은 격리 사본(patch)에서 본다. 디스크 게임 파일은 바꾸지 않는다.
// 사용: node tests/rn_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const LINE = (JS.match(/const RN_GATES = \{[^}]*\};/g) || [])[0], OFFL = 'const RN_GATES = { farEast: false };', ONL = 'const RN_GATES = { farEast: true };';
const gate = on => { const to = on ? ONL : OFFL; return LINE && LINE !== to ? [['script.js', LINE, to]] : []; };
const D_LINE = (JS.match(/const PT3D_GATES = \{[^}]*\};/g) || [])[0], D_OFF = 'const PT3D_GATES = { originRace: false };';
const MARK = '\n\n// RN-1(2026-12-24';
const BLK = (() => { const a = JS.indexOf(MARK); return a < 0 ? '' : JS.slice(a); })();
const CODE = BLK.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
const ORIGINS = ['orario', 'rakia', 'melen', 'far_east', 'telskyura', 'elven_forest', 'unknown'];
const born = (on, origin, seed) => { const T = makeCtx({ patch: gate(on), seed: 7, timers: 'sync' }); T.el('birth-origin').value = origin; T.el('life-seed').value = String(seed); T.el('btn-start').click(); return T.S(); };

test('RN-0 [정적] 관문 · 블록', () => {
  check('RN-0a 디스크 관문 줄 = 켬(1회, 2026-12-25 활성화)', LINE === ONL && (JS.match(/const RN_GATES = /g) || []).length === 1, LINE);
  check('RN-0b 블록이 파일 끝 · Math.random 없음 · "// ── " 머리 없음 · S 대입 없음', BLK.length > 500 && !/Math\.random/.test(BLK) && !/\n\/\/ ── /.test(BLK) && !/\bS\.[A-Za-z_$][\w$.]*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(CODE) && !/\bS\s*=(?!=)/.test(CODE));
  check('RN-0c 등급 표기: 비율은 게임 고유 규칙 · 종족 전체 서술은 미확인', /게임 고유 규칙/.test(BLK) && /미확인/.test(BLK));
});

test('RN-1 [합성] 관문 꺼짐 = 지금 규칙 그대로', () => {
  const T = makeCtx({ patch: gate(false) });
  check('RN-1a 극동 키 = weight · 엘프의 숲 · 텔스큐라 키 그대로', T.G("pt3dRaceKey({ id: 'far_east' })") === 'weight' && T.G("pt3dRaceKey({ id: 'elven_forest' })") === 'pt3w_elven_forest' && T.G("pt3dRaceKey({ id: 'telskyura' })") === 'pt3w_telskyura');
  check('RN-1b 종족 객체에 덧붙은 rnw_ 속성 없음', T.G("gachaData.races.every(r => !Object.getOwnPropertyNames(r).some(k => k.startsWith('rnw_')))") === true);
  check('RN-1c 르나르 원래 가중치 4 · 합 1000', T.G("gachaData.races.find(r => r.id === 'renard').weight") === 4 && T.G('gachaData.races.reduce((a, r) => a + r.weight, 0)') === 1000);
});

test('RN-2 [합성 · 켠 사본] 가중치', () => {
  const T = makeCtx({ patch: gate(true) }); const share = T.G('RN_DATA.share');
  const w = T.G("JSON.stringify(gachaData.races.map(r => [r.id, r.weight, r.rnw_far_east]))"), rows = JSON.parse(w), tot = rows.reduce((a, r) => a + r[2], 0);
  check('RN-2a 극동 르나르 비율 = RN_DATA.share', Math.abs(rows.find(r => r[0] === 'renard')[2] / tot - share) < 1e-12, share);
  check('RN-2b 다른 종족끼리의 비율은 원래 가중치 그대로', rows.filter(r => r[0] !== 'renard').every(r => r[2] === r[1]));
  check('RN-2c 키가 바뀌는 곳은 극동뿐', ORIGINS.map(o => T.G(`pt3dRaceKey({ id: '${o}' })`)).join() === 'weight,weight,weight,rnw_far_east,pt3w_telskyura,pt3w_elven_forest,weight');
  check('RN-2d 덧붙인 속성은 열거되지 않음(S.race JSON · 화면 불변)', T.G("gachaData.races.every(r => !JSON.stringify(r).includes('rnw_') && !Object.keys(r).some(k => k.startsWith('rnw_')))") === true);
  check('RN-2e 출신지 없음(null · undefined)이어도 예외 없이 weight', T.G('pt3dRaceKey(null)') === 'weight' && T.G('pt3dRaceKey(undefined)') === 'weight');
  check('RN-2f 두 번 적용해도 한 번만(두 번째는 false)', T.G('applyRNGates()') === false);
  const U = makeCtx({ patch: gate(true).concat(D_LINE !== D_OFF ? [['script.js', D_LINE, D_OFF]] : []) });
  check('RN-2h RN_DATA.share = 0.05(루카 결정 5%)', share === 0.05);
  check('RN-2g PT3-D 관문과 독립(PT3-D 끔 + RN 켬: 극동만 바뀜)', ORIGINS.map(o => U.G(`pt3dRaceKey({ id: '${o}' })`)).join() === 'weight,weight,weight,rnw_far_east,weight,weight,weight');
  // 2026-12-25 ChatGPT 1차 "PT3-D ON/OFF × RN ON/OFF 조합 계속 시험": 네 조합의 키 표
  const D_ONL = 'const PT3D_GATES = { originRace: true };', combo = (d, r) => { const V = makeCtx({ patch: gate(r).concat(D_LINE !== (d ? D_ONL : D_OFF) ? [['script.js', D_LINE, d ? D_ONL : D_OFF]] : []) }); return ORIGINS.map(o => V.G(`pt3dRaceKey({ id: '${o}' })`)).join(); };
  const want = (d, r) => ['weight', 'weight', 'weight', r ? 'rnw_far_east' : 'weight', d ? 'pt3w_telskyura' : 'weight', d ? 'pt3w_elven_forest' : 'weight', 'weight'].join();
  for (const d of [true, false]) for (const r of [true, false]) check(`RN-2i 조합 PT3-D ${d ? '켬' : '끔'} × RN ${r ? '켬' : '끔'}: 출생지 7곳의 가중치 키`, combo(d, r) === want(d, r), combo(d, r));
});

test('RN-3 [출생 · 켠 사본 / 끈 사본] 실제 환생하기 경로, 같은 생애 시드 짝 비교', () => {
  let on = 0, off = 0, diffNotRenard = 0; const N = 400;
  for (let i = 0; i < N; i++) { const a = born(true, 'far_east', 5000 + i), b = born(false, 'far_east', 5000 + i); if (a.race.id === 'renard') on++; if (b.race.id === 'renard') off++; if (a.origin.id !== 'far_east' || a.talent.id !== b.talent.id) diffNotRenard++; }
  check('RN-3a 극동 400생애: 켠 사본 르나르 2 ~ 9% · 끈 사본보다 많음', on / N >= 0.02 && on / N <= 0.09 && on > off, { on, off, N });
  check('RN-3b 극동 400생애: 출신지 · 재능은 켜고 꺼도 같음(난수 소비 같음)', diffNotRenard === 0, diffNotRenard);
  const same = ORIGINS.filter(o => o !== 'far_east').every(o => { for (let i = 0; i < 25; i++) { const a = born(true, o, 9000 + i), b = born(false, o, 9000 + i); if (JSON.stringify([a.race, a.talent, a.origin, a.gender, a.abil, a.hp]) !== JSON.stringify([b.race, b.talent, b.origin, b.gender, b.abil, b.hp])) return false; } return true; });
  check('RN-3c 다른 출신지 6곳 × 25생애: 종족 · 재능 · 성별 · 능력치 · 체력 같음', same);
});

R.finish('rn_test');
