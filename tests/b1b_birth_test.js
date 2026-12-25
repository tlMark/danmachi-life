// B1b-3 시험 — #20 태어날 곳 고르기(루카 결정 카드 2026-12-06 "넣기(기본은 운에 맡김)").
// 표기: [정적] 파일 검사. [합성 · Mock DOM] 환생하기 버튼 경로로 시작한다. 실제 Chromium 은 b1b_browser_test. 시뮬레이터 결과 불변은 tr · lifeDigest · 48k 로 따로 본다.
// 사용: node tests/b1b_birth_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const startBy = (pick, seed = '9001', ctxSeed = 3, patch = []) => { const T = makeCtx({ seed: ctxSeed, timers: 'sync', patch }); T.el('birth-origin').value = pick; T.el('life-seed').value = seed; T.el('btn-start').click(); return T; };

test('B1B3-1 [정적 · 합성] 선택 칸: "운에 맡김" + 출신지 7곳', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  check('B1B3-1a 시작 화면 birth-origin 칸 1개 · 첫 항목 "운에 맡김"(값 빈칸)', (html.match(/id="birth-origin"/g) || []).length === 1 && /<select id="birth-origin"><option value="">운에 맡김<\/option><\/select>/.test(html));
  const T = makeCtx(); const kids = T.el('birth-origin').kids;
  check('B1B3-1b 불러올 때 출신지 7곳을 덧붙임(데이터 순서 · 이름)', kids.length === 7 && kids.map(k => k.value).join() === T.G('gachaData.origins.map(o => o.id).join()') && kids[2].textContent === '항구도시 멜렌', kids.map(k => k.value));
});

test('B1B3-2 [합성] 고르면 그 생애 출신지 = 고른 곳, 출신지 추첨 난수는 그대로 소비(뒤 순서 유지)', () => {
  // 2026-12-21 PT3 활성화 의도적 시험 변경: PT3-D(엘프의 숲 · 텔스큐라 → 종족 90%)가 켜지면 추첨된 출신지에 따라 종족 추첨 가중치가 달라진다.
  //   '출신지 추첨 난수 1회 그대로 · 뒤 순서 유지'는 PT3-D 만 끈 사본에서 본다(PT3-D 동작은 pt3cd_test · pt3_on_browser_test).
  const OFFD = require('./lib_pt3_gates.js').pt3OffPatch(['PT3D_GATES']);
  const a = startBy('', '9001', 3, OFFD), b = startBy('melen', '9001', 3, OFFD);
  const sa = a.S(), sb = b.S();
  check('B1B3-2a 고른 생애 출신지 멜렌', sb.origin.id === 'melen');
  check('B1B3-2b 같은 시드 · 고르지 않은 생애와 종족 · 재능 같음(출신지 뒤 추첨 순서 유지)', sa.race.id === sb.race.id && sa.talent.id === sb.talent.id, [sa.race.id, sb.race.id, sa.talent.id, sb.talent.id]);
  const T = makeCtx({ seed: 3, timers: 'sync', patch: OFFD }); T.el('life-seed').value = '9001'; T.el('btn-start').click();   // 같은 끈 사본끼리 비교
  check('B1B3-2c "운에 맡김" = 선택 칸 없던 이전 경로와 같은 출신지', T.S().origin.id === sa.origin.id && JSON.stringify(T.S()) === JSON.stringify(sa));
  check('B1B3-2d 고른 값은 S 밖(S 에 birth 키 없음)', !/b1bBirth/.test(JSON.stringify(sb)));
});

test('B1B3-3 [합성] 적용 범위: 잘못된 값 무시 · startLife 직접(시뮬레이터 경로) 미적용 · 다음 환생은 다시 고른 값을 읽음', () => {
  const bad = startBy('atlantis'), base = startBy('');
  check('B1B3-3a 목록에 없는 값 → 운에 맡김과 같음 · "직접 고름" 아님', bad.S().origin.id === base.S().origin.id && bad.G('b1bBirthChosen()') === false && bad.G('b1bBirthPick') === null);
  const T = startBy('far_east'); T.G('startLife()');
  check('B1B3-3b 환생하기 뒤 startLife 를 직접 다시 부른 생애(세대 다름)는 고른 값 미적용', T.G('b1bBirthChosen()') === false && T.G("b1bBirthOrigin({ id: 'drawn' }).id") === 'drawn');
  const D = makeCtx(); D.G('startLife()');
  check('B1B3-3c 시뮬레이터 경로(startLife 직접)는 고르기 함수가 원래 값을 돌려줌', D.G('b1bBirthChosen()') === false && D.G('b1bBirthOrigin(gachaData.origins[0]).id') === 'orario');
});

test('B1B3-4 [합성] 공유 카드에 "(출신지 직접 고름)" 표시', () => {
  const T = startBy('telskyura'); T.G("S.cause = 'x'"); T.G('endLife()');
  const card = T.el('b1b-result').kids[1].textContent;
  check('B1B3-4a 고른 생애: 첫 줄 끝 "(출신지 직접 고름)" · 텔스큐라', /투국 텔스큐라 출신 .* \(출신지 직접 고름\)\n/.test(card), card.split('\n')[0]);
  const U = startBy(''); U.G("S.cause = 'x'"); U.G('endLife()');
  check('B1B3-4b 운에 맡긴 생애: 표시 없음', !/직접 고름/.test(U.el('b1b-result').kids[1].textContent));
});

test('B1B3-5 [합성] PT3-A(외부 플레이 피드백 2): 고른 출생지 = 출생 문구 = 거주지 = 현재 위치 = 출신지 보정(7곳 모두)', () => {
  const ids = makeCtx().G('gachaData.origins.map(o => o.id)');
  for (const id of ids) {
    const T = makeCtx({ seed: 3, timers: 'sync' }); T.el('birth-origin').value = id; T.el('life-seed').value = '9001';
    T.G('var __pt3fx = []; { const a0 = apply; apply = function (fx) { __pt3fx.push(fx); return a0.apply(this, arguments); }; }');
    T.el('btn-start').click();
    const s = T.S(), label = T.G(`gachaData.origins.find(o => o.id === '${id}').label`);
    const first = (s.logHistory || []).find(h => h && h.type === 'event' && h.age === 0);
    check(`B1B3-5a ${id}: S.origin · 거주지 · 거주 이력 · 현재 위치 · 위치 이력 모두 고른 곳`, s.origin.id === id && s.residence.regionId === id && s.residenceHistory[0].regionId === id && s.location.regionId === id && s.locationHistory[0].regionId === id,
      [s.origin.id, s.residence.regionId, s.location.regionId]);
    check(`B1B3-5b ${id}: 출생 문구가 고른 곳 이름으로 시작`, !!first && String(first.text).replace(/<[^>]+>/g, '').indexOf(label + '에서') === 0, first && String(first.text).slice(0, 40));
    check(`B1B3-5c ${id}: 첫 보정 = 고른 출신지의 MODS 보정(같은 객체)`, T.G(`__pt3fx[0] === (MODS.origins['${id}'] || {}).fx`));
  }
  const U = makeCtx({ seed: 3, timers: 'sync' }); U.el('life-seed').value = '9001'; U.el('btn-start').click();
  const su = U.S();
  check('B1B3-5d 운에 맡긴 생애: 출신지 · 거주지 · 위치 모두 추첨값으로 일치', su.origin.id === su.residence.regionId && su.origin.id === su.location.regionId);
});

R.finish('b1b_birth_test');
