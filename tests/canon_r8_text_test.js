// CANON_REGISTRY r8 §11.7 충돌 3건 문구 수정(사용자 결정 2026-12-04) 시험 + 되돌림 도구(lib_canon_r8_text_approved) 경로 시험.
// 표기: [정적] 실제 게임 데이터(EVENTS · gachaData)를 읽는다. 되돌림 경로는 시험 안 복사본으로 만든다. 게임 파일 · 결과는 바꾸지 않는다.
// 사용: node tests/canon_r8_text_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const L = require('./lib_canon_r8_text_approved.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v), clone = v => JSON.parse(J(v));
const T = makeCtx(); const EV = clone(T.G('EVENTS')), G = clone(T.G('gachaData'));
const cloth = EV.find(e => e.id === 'buy_elemental_cloth'), und = G.items.find(i => i.id === 'undine_cloth'), hero = G.endings.find(e => e.id === 'hero');

test('R8-1 새 문구', () => {
  check('R8-1a 승인 3값이 정확히 새 값', L.r8EvOk(EV) && L.r8GOk(G));
  check('R8-1b 운디네 클로스 설명 · 방호포 미구매 실패 문구에 "추위" 없음', !und.desc.includes('추위') && !cloth.choices[2].chance.fail.text.includes('추위'));
  check('R8-1c 영웅 결말은 대종루를 그랜드 벨(음향)로 적음 · "새로운 시대의 시작을 알리는" 삭제', hero.label.includes('대종루(그랜드 벨)의 음향') && !hero.label.includes('시작을 알리는'));
  check('R8-1d 수치 불변: 운디네 fx · 실패 fx · 결말 가중치', J(und.fx) === J({ hpMax: 10, power: 5 }) && J(cloth.choices[2].chance.fail.fx) === J({ hp: -35 }) && hero.weight === 1);
  check('R8-1e 운디네 라벨 · 구매 선택지 문구(물의 미로도시)는 그대로', und.label === '운디네 클로스' && cloth.choices[1].text === '물의 미로도시(25~27계층) 공략에 필수적인 운디네 클로스를 장비했다.');
});

test('R8-2 되돌림 도구 경로', () => {
  const ev0 = J(EV), g0 = J(G);
  const e1 = L.stripR8Ev(EV), g1 = L.stripR8G(G);
  const dIds = e1.map((e, i) => J(e) !== J(EV[i]) ? e.id : null).filter(Boolean);
  const c1 = e1.find(e => e.id === 'buy_elemental_cloth');
  check('R8-2a 정상: 바뀐 사건 = buy_elemental_cloth 하나 · 실패 문구만 이전 값', J(dIds) === J(['buy_elemental_cloth']) && c1.choices[2].chance.fail.text === L.R8_EV[0][3]
    && J(c1.choices.slice(0, 2)) === J(cloth.choices.slice(0, 2)) && J(c1.choices[2].chance.ok) === J(cloth.choices[2].chance.ok));
  const changed = ['items', 'endings'].flatMap(l => g1[l].filter((x, k) => J(x) !== J(G[l][k])).map(x => l + ':' + x.id));
  check('R8-2b 정상: gachaData 바뀐 항목 = undine_cloth · hero 뿐', J(changed.sort()) === J(['endings:hero', 'items:undine_cloth']) && J({ ...g1, items: 0, endings: 0 }) === J({ ...G, items: 0, endings: 0 }));
  const bad = clone(EV); bad.find(e => e.id === 'buy_elemental_cloth').choices[2].chance.fail.text += ' ';
  check('R8-2c 불일치: 사건 문구가 다르면 되돌리지 않음', J(L.stripR8Ev(bad)) === J(bad) && !L.r8EvOk(bad));
  const badG = clone(G); badG.endings.find(e => e.id === 'hero').label += ' ';
  check('R8-2d 불일치: gachaData 2값 중 하나라도 다르면 전혀 되돌리지 않음', J(L.stripR8G(badG)) === J(badG) && !L.r8GOk(badG));
  const multi = clone(EV); multi.find(e => e.id === 'buy_elemental_cloth').choices[2].chance.ok.text = L.R8_EV[0][2];
  check('R8-2e 다중 일치: 같은 문구가 ok 쪽에 있어도 그쪽은 그대로', L.stripR8Ev(multi).find(e => e.id === 'buy_elemental_cloth').choices[2].chance.ok.text === L.R8_EV[0][2]);
  const noPath = clone(EV); delete noPath.find(e => e.id === 'buy_elemental_cloth').choices[2].chance;
  check('R8-2f 경로 없음: 예외 없이 불일치로 처리', !L.r8EvOk(noPath) && J(L.stripR8Ev(noPath)) === J(noPath));
  check('R8-2g 입력 불변', J(EV) === ev0 && J(G) === g0);
});

R.finish('canon_r8_text_test');
