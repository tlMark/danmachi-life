// C8 r2 되돌림 도구 경로 시험(ChatGPT 1차 2026-12-04 참고 1): lib_c8_text_approved · lib_ko_terms_approved 가
//   ① 정상 경로: 승인 값과 정확히 같으면 그 필드만 이전 값으로 되돌리고 다른 필드는 그대로 둠
//   ② 불일치 경로: 승인 값 중 하나라도 다르면 아무것도 되돌리지 않음(비교 시험이 실패하게)
//   ③ 다중 일치 경로: 같은 문자열이 승인 목록 밖 필드 · 다른 사건에도 있으면 그쪽은 건드리지 않음
//   ④ 입력 불변: 되돌림은 복사본에만 함
// 표기: [정적] 실제 게임 데이터(EVENTS · gachaData)를 읽은 뒤 시험 안에서 복사본을 고쳐 경로를 만든다. 게임 파일 · 결과는 바꾸지 않는다.
// 사용: node tests/c8_revert_lib_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const T8 = require('./lib_c8_text_approved.js'), KO = require('./lib_ko_terms_approved.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v), clone = v => JSON.parse(J(v));
const T = makeCtx(); const EV = clone(T.G('EVENTS')), G = clone(T.G('gachaData'));
const diffIds = (a, b) => a.map((e, i) => J(e) !== J(b[i]) ? e.id : null).filter(Boolean);

test('RV-1 lib_c8_text_approved', () => {
  const ev0 = J(EV), g0 = J(G);
  const e1 = T8.stripC8T(EV), g1 = T8.stripC8TG(G);
  check('RV-1a 정상: 바뀐 사건 = magic_sword_crozzo 하나 · 지문만 이전 값', J(diffIds(e1, EV)) === J(['magic_sword_crozzo']) && e1.find(e => e.id === 'magic_sword_crozzo').text === T8.C8T.swordText.OLD
    && J({ ...e1.find(e => e.id === 'magic_sword_crozzo'), text: 0 }) === J({ ...EV.find(e => e.id === 'magic_sword_crozzo'), text: 0 }));
  check('RV-1b 정상: gachaData 는 magic_sword.label 만 이전 값', g1.items.find(i => i.id === 'magic_sword').label === T8.C8T.swordLabel.OLD && J({ ...g1, items: 0 }) === J({ ...G, items: 0 })
    && g1.items.filter((it, k) => J(it) !== J(G.items[k])).length === 1);
  const bad = clone(EV); bad.find(e => e.id === 'magic_sword_crozzo').text += ' ';
  check('RV-1c 불일치: 지문이 승인 값과 다르면 되돌리지 않음(EVENTS 그대로)', J(T8.stripC8T(bad)) === J(bad) && !T8.c8tEvOk(bad));
  const badG = clone(G); badG.items.find(i => i.id === 'magic_sword').label = '마검 ';
  check('RV-1d 불일치: 아이템 이름이 다르면 되돌리지 않음', J(T8.stripC8TG(badG)) === J(badG) && !T8.c8tGOk(badG));
  const multi = clone(EV); multi.find(e => e.id === 'buy_pyonkichi').choices[1].text = T8.C8T.swordText.NEW;
  const m1 = T8.stripC8T(multi);
  check('RV-1e 다중 일치: 같은 문구가 다른 사건에 있어도 그쪽은 그대로', m1.find(e => e.id === 'buy_pyonkichi').choices[1].text === T8.C8T.swordText.NEW && J(diffIds(m1, multi)) === J(['magic_sword_crozzo']));
  const multiG = clone(G); multiG.items.find(i => i.id === 'magic_sword').desc = '마검';
  check('RV-1f 다중 일치: 같은 값이 다른 필드(desc)에 있어도 label 만 되돌림', (g => g.label === '크로조의 마검' && g.desc === '마검')(T8.stripC8TG(multiG).items.find(i => i.id === 'magic_sword')));
  check('RV-1g 입력 불변', J(EV) === ev0 && J(G) === g0);
});

test('RV-2 lib_ko_terms_approved', () => {
  const ev0 = J(EV), g0 = J(G);
  const e1 = KO.stripKoEv(EV), g1 = KO.stripKoG(G);
  check('RV-2a 정상: 바뀐 사건 = retire · buy_elemental_cloth 둘 · 승인 필드만', J(diffIds(e1, EV)) === J(['retire', 'buy_elemental_cloth']) && KO.KO_EV.every(([id, k, f, , old]) => e1.find(e => e.id === id).choices[k][f] === old)
    && J(e1.find(e => e.id === 'retire').choices[1].fx) === J(EV.find(e => e.id === 'retire').choices[1].fx) && J(e1.find(e => e.id === 'retire').choices[0]) === J(EV.find(e => e.id === 'retire').choices[0]));
  const changed = ['origins', 'items', 'endings'].flatMap(l => g1[l].filter((x, k) => J(x) !== J(G[l][k])).map(x => l + ':' + x.id));
  check('RV-2b 정상: gachaData 바뀐 항목 = 승인 4개뿐 · 다른 목록 그대로', J(changed.sort()) === J(['endings:goliath', 'endings:melen_fisher', 'items:salamander_wool', 'origins:melen']) && J({ ...g1, origins: 0, items: 0, endings: 0 }) === J({ ...G, origins: 0, items: 0, endings: 0 }));
  const bad = clone(EV); bad.find(e => e.id === 'buy_elemental_cloth').choices[0].text = '헬 하운드의 화염과 중층의 열기를 견딜 수 있는 살라만다 울을 장비했다.';
  check('RV-2c 불일치: 승인 3값 중 하나라도 다르면 EVENTS 를 전혀 되돌리지 않음', J(KO.stripKoEv(bad)) === J(bad) && !KO.koEvOk(bad));
  const badG = clone(G); badG.origins.find(o => o.id === 'melen').label = '항구도시 메렌';
  check('RV-2d 불일치: gachaData 4값 중 하나라도 다르면 전혀 되돌리지 않음', J(KO.stripKoG(badG)) === J(badG) && !KO.koGOk(badG));
  const multi = clone(EV); multi.find(e => e.id === 'retire').text = '멜렌으로 이주해 낚시로 지낸다';
  const m1 = KO.stripKoEv(multi);
  check('RV-2e 다중 일치: 같은 문자열이 사건 지문(승인 목록 밖)에 있어도 그대로', m1.find(e => e.id === 'retire').text === '멜렌으로 이주해 낚시로 지낸다' && m1.find(e => e.id === 'retire').choices[1].label === '메렌으로 이주해 낚시로 지낸다');
  const multiG = clone(G); multiG.origins.find(o => o.id === 'melen').desc = '항구도시 멜렌';
  check('RV-2f 다중 일치: 같은 값이 desc 에 있어도 label 만 되돌림', (o => o.label === '항구도시 메렌' && o.desc === '항구도시 멜렌')(KO.stripKoG(multiG).origins.find(o => o.id === 'melen')));
  check('RV-2g 입력 불변', J(EV) === ev0 && J(G) === g0);
});

R.finish('c8_revert_lib_test');
