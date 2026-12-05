// CANON_REGISTRY r8 §11.7 충돌 3건 문구 수정(사용자 결정 2026-12-04) 시험 — G-04 실패 문구는 lifeDigest 입력(사망 사유)이라 보류, 2건 적용 + 되돌림 도구(lib_canon_r8_text_approved) 경로 시험.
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
  check('R8-1a 승인 2값(gachaData) · 사건 지문 1값(festival) · 선택지 1값(G-04)이 정확히 새 값', L.r8GOk(G) && L.R8_EV.length === 1 && L.r8EvOk(EV));   // 2026-12-05 G-04 적용 뒤 의도적 시험 변경(이전: 선택지 승인값 0)
  check('R8-1f festival 지문은 괴물 축제 · 선택지 불변', EV.find(e => e.id === 'festival').text.includes('괴물 축제') && J(EV.find(e => e.id === 'festival').choices.map(c => c.fx)) === J([{ valis: -200, bond: 4 }, { valis: 400 }]));
  check('R8-1b 운디네 클로스 설명에 "추위" 없음', !und.desc.includes('추위'));
  check('R8-1b2 G-04 적용(2026-12-05 기준선 갱신): 방호포 미구매 실패 문구 = 새 값 · "추위" 없음', cloth.choices[2].chance.fail.text === L.R8_EV_DEFERRED[0][2] && !cloth.choices[2].chance.fail.text.includes('추위'));
  check('R8-1c 영웅 결말은 대종루를 그랜드 벨(음향)로 적음 · "새로운 시대의 시작을 알리는" 삭제', hero.label.includes('대종루(그랜드 벨)의 음향') && !hero.label.includes('시작을 알리는'));
  check('R8-1d 수치 불변: 운디네 fx · 실패 fx · 결말 가중치', J(und.fx) === J({ hpMax: 10, power: 5 }) && J(cloth.choices[2].chance.fail.fx) === J({ hp: -35 }) && hero.weight === 1);
  check('R8-1e 운디네 라벨 · 구매 선택지 문구(물의 미로도시)는 그대로', und.label === '운디네 클로스' && cloth.choices[1].text === '물의 미로도시(25~27계층) 공략에 필수적인 운디네 클로스를 장비했다.');
});

test('R8-2 되돌림 도구 경로', () => {
  const ev0 = J(EV), g0 = J(G);
  const e1 = L.stripR8Ev(EV), dIds = e1.map((e, i) => J(e) !== J(EV[i]) ? e.id : null).filter(Boolean);
  check('R8-2a 정상: 바뀐 사건 = buy_elemental_cloth(G-04) · festival · festival 은 지문만 이전 값', J(dIds.slice().sort()) === J(['buy_elemental_cloth', 'festival']) && e1.find(e => e.id === 'buy_elemental_cloth').choices[2].chance.fail.text === L.R8_EV_DEFERRED[0][3] && e1.find(e => e.id === 'festival').text === L.R8_EV_TEXT[0][2] && J({ ...e1.find(e => e.id === 'festival'), text: 0 }) === J({ ...EV.find(e => e.id === 'festival'), text: 0 }));
  const badT = clone(EV); badT.find(e => e.id === 'festival').text += ' ';
  check('R8-2a2 불일치: festival 지문이 다르면 EVENTS 를 되돌리지 않음', J(L.stripR8Ev(badT)) === J(badT) && !L.r8EvOk(badT));
  const g1 = L.stripR8G(G);
  const changed = ['items', 'endings'].flatMap(l => g1[l].filter((x, k) => J(x) !== J(G[l][k])).map(x => l + ':' + x.id));
  check('R8-2b 정상: gachaData 바뀐 항목 = undine_cloth · hero 뿐 · 이전 값', J(changed.sort()) === J(['endings:hero', 'items:undine_cloth']) && J({ ...g1, items: 0, endings: 0 }) === J({ ...G, items: 0, endings: 0 })
    && L.R8_G.every(([l, id, f, , old]) => g1[l].find(x => x.id === id)[f] === old));
  const badG = clone(G); badG.endings.find(e => e.id === 'hero').label += ' ';
  check('R8-2c 불일치: gachaData 2값 중 하나라도 다르면 전혀 되돌리지 않음', J(L.stripR8G(badG)) === J(badG) && !L.r8GOk(badG));
  // G-04 경로(2026-12-05 적용 뒤 의도적 시험 변경): 현재 EVENTS 에 새 값이 있으므로 되돌리면 fail.text 만 이전 값이 된다.
  const syn = clone(EV), old = clone(EV); old.find(e => e.id === 'buy_elemental_cloth').choices[2].chance.fail.text = L.R8_EV_DEFERRED[0][3];
  const s1 = L.stripEvRows(syn, L.R8_EV_DEFERRED);
  check('R8-2d 정상: 사건 경로 되돌림은 fail.text 만', s1.find(e => e.id === 'buy_elemental_cloth').choices[2].chance.fail.text === L.R8_EV_DEFERRED[0][3] && J(s1) === J(old));
  const multi = clone(syn); multi.find(e => e.id === 'buy_elemental_cloth').choices[2].chance.ok.text = L.R8_EV_DEFERRED[0][2];
  check('R8-2e [합성] 다중 일치: 같은 문구가 ok 쪽에 있어도 그쪽은 그대로', L.stripEvRows(multi, L.R8_EV_DEFERRED).find(e => e.id === 'buy_elemental_cloth').choices[2].chance.ok.text === L.R8_EV_DEFERRED[0][2]);
  check('R8-2f 불일치: 이전 값 EVENTS 에는 행을 적용하지 않음', !L.evRowsOk(old, L.R8_EV_DEFERRED) && J(L.stripEvRows(old, L.R8_EV_DEFERRED)) === J(old) && L.evRowsOk(EV, L.R8_EV_DEFERRED));
  const noPath = clone(EV); delete noPath.find(e => e.id === 'buy_elemental_cloth').choices[2].chance;
  check('R8-2g 경로 없음: 예외 없이 불일치로 처리', !L.evRowsOk(noPath, L.R8_EV_DEFERRED) && J(L.stripEvRows(noPath, L.R8_EV_DEFERRED)) === J(noPath));
  check('R8-2h 입력 불변', J(EV) === ev0 && J(G) === g0);
});

R.finish('canon_r8_text_test');
