// C8 분리 제출 B — 시설 범위 밖 문구 변경 시험(ChatGPT 1차 2026-12-04 차단 반영으로 시설 표 제출 A 와 분리).
// 대상: buy_pyonkichi 지문(사용자 승인 2026-12-04 "특정 이름은 빼도 좋을 것 같아요") · magic_sword_crozzo 지문 · 아이템 magic_sword 이름(사용자 결정 카드 "이름 없는 마검으로 바꾸기").
// 근거 등급: 깡총이 지문 = 원작 장면을 바탕으로 한 게임 문구(2권 바벨 매장 염가 상자, 루카 제공 한국어판 스크린샷 · 쪽 미기재) · 마검 문구 = 추론 + 게임 고유 문구(4권: 크로조 마검은 팔지 않음).
//   어느 쪽도 '원작 확정' 문구로 표기하지 않는다. 사건 id(magic_sword_crozzo) · 아이템 id(magic_sword) · 가격 · 효과는 그대로다(결과 불변: 문구만 바뀜).
// 사용: node tests/c8_text_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const { C8T, c8tEvOk, c8tGOk } = require('./lib_c8_text_approved.js');
const { B1, b1Ok } = require('./lib_b1_approved.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);

test('C8T-1 [정적] 깡총이 지문 · 마검 문구 · 아이템 이름이 승인 값 · 크로조 · 깡총이 이름 없음', () => {
  const T = makeCtx();
  const py = T.G("EVENTS.find(e => e.id === 'buy_pyonkichi')"), ms = T.G("EVENTS.find(e => e.id === 'magic_sword_crozzo')");
  check('C8T-1a 깡총이 지문 = 승인 값(묶음 1 승인 표 B1.pyonkichiText.NEW 갱신) · 바벨 매장 염가 상자 · 아이템 고유 이름 없음', py.text === B1.pyonkichiText.NEW && b1Ok(T.G('EVENTS')) && py.text.includes('염가 상자') && !py.text.includes('깡총이'), py.text);
  check('C8T-1b 마검 사건 지문 = 승인 값 · 사건 전체에 "크로조" 없음', c8tEvOk(T.G('EVENTS')) && !J(ms).includes('크로조'), ms.text);
  check('C8T-1c 아이템 magic_sword 이름 = "마검"', c8tGOk(T.G('gachaData')) && T.G("gachaData.items.find(i => i.id === 'magic_sword').label") === C8T.swordLabel.NEW);
  check('C8T-1d 게임 데이터 어디에도 "크로조의 마검" 없음(EVENTS · gachaData)', !(T.G('JSON.stringify(EVENTS)') + T.G('JSON.stringify(gachaData)')).includes('크로조의 마검'));
});

test('C8T-2 [정적] 결과 불변 조건: id · 가격 · 효과 · 조건 · 가중치 그대로', () => {
  const T = makeCtx();
  const py = T.G("EVENTS.find(e => e.id === 'buy_pyonkichi')"), ms = T.G("EVENTS.find(e => e.id === 'magic_sword_crozzo')");
  check('C8T-2a 마검 사건: w 10 · once · 조건 · 선택지 효과 그대로', ms.w === 10 && ms.once === true && J(ms.cond) === J({ job: ['adventurer'], min: { valis: 15000 } }) && J(ms.choices.map(c => c.fx)) === J([{ valis: -15000, getItem: 'magic_sword' }, { valis: 0 }]));
  // 2026-12-05 C8 2단계 활성화(사용자 결정) 의도적 시험 변경: 조건에 atFamiliaSiteOf: 'hephaestus' 가 더해졌다(그 밖의 조건 · 효과 그대로)
  check('C8T-2b 깡총이 사건: w 15 · once · 조건(+ C8 시설 조건) · 선택지 효과 그대로', py.w === 15 && py.once === true && J(py.cond) === J({ job: ['adventurer'], min: { valis: 10000 }, atFamiliaSiteOf: 'hephaestus' }) && J(py.choices.map(c => c.fx)) === J([{ valis: -9900, getItem: 'pyonkichi' }, { valis: 0 }]));
  check('C8T-2c 아이템 magic_sword: 이름 외 정의 그대로', J(T.G("(({ label, ...rest }) => rest)(gachaData.items.find(i => i.id === 'magic_sword'))")) === J({ id: 'magic_sword', type: 'consumable', desc: '무영창 마법 발동이 가능한 강력한 결전 병기.', fx: { power: 30 }, maxUses: 3 }));
  check('C8T-2d 소지품 라벨 깡총이 Mk-2 는 그대로(사용자 확인 대기 항목, 이 제출에서 바꾸지 않음)', T.G("gachaData.items.find(i => i.id === 'pyonkichi').label") === '깡총이 Mk-2');
});

R.finish('c8_text_test');
