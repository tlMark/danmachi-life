// C8 분리 제출 C — 한국어판 번역 표기(문구만, 결과 불변). 사용자 지시 2026-12-04 · 루카 제공 한국어판 스크린샷으로 확정한 표기만 바꾼다.
// 확정: 멜렌 · 살라만더 울 · 골라이아스(은퇴 사유 문구). 그대로 둔 표기(이미 한국어판과 같음): 골라이아스(사건) · 저거노트 · 텔스큐라 · 리빌라 마을 · 아마조네스 · 그리므와르.
// 이 제출은 게임 문구(data.js · events.js · script.js 화면 문구 1줄)만 바꾼다. 코드 주석 · 다른 시험(P6 · 지역 시험 제목)은 바꾸지 않는다(ChatGPT 1차 2026-12-04 분리 요청).
// 사용: node tests/ko_terms_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, GAME_ROOT } = require('./lib_f1_ctx.js');
const { koEvOk, koGOk } = require('./lib_ko_terms_approved.js');
const R = makeReporter(); const { check, test } = R;

test('KO-1 [정적] 승인 표기 7값 · 게임 화면 문자열에 옛 표기 0', () => {
  const T = makeCtx();
  check('KO-1a EVENTS 승인 표기 3값', koEvOk(T.G('EVENTS')));
  check('KO-1b gachaData 승인 표기 4값', koGOk(T.G('gachaData')));
  const data = T.G('JSON.stringify(EVENTS)') + T.G('JSON.stringify(gachaData)');
  check('KO-1c EVENTS · gachaData 에 메렌 · 살라만다 · 골리앗 0', !/메렌|살라만다|골리앗/.test(data));
  check('KO-1d 그대로 둘 표기 유지(골라이아스 사건 · 저거노트 · 텔스큐라 · 리빌라 마을 · 아마조네스 · 그리므와르)', ['골라이아스', '저거노트', '텔스큐라', '리빌라 마을', '아마조네스', '그리므와르'].every(w => data.includes(w)));
  const scr = fs.readFileSync(path.join(GAME_ROOT, 'script.js'), 'utf8');
  check('KO-1e script.js 화면 문구: 결말 노트 "말년을 멜렌의 바닷가에서 보냈다." · 문자열 안 메렌 0', scr.includes("notes.push('말년을 멜렌의 바닷가에서 보냈다.');") && !/'[^'\n]*메렌[^'\n]*'/.test(scr));
});
test('KO-2 [정적] 결과 불변 조건: id · 수치 · 효과 그대로(문자열만 바뀜)', () => {
  const T = makeCtx();
  check('KO-2a origin melen · item salamander_wool · ending goliath/melen_fisher 의 id · 가중치 · 효과 그대로', JSON.stringify(T.G("[gachaData.origins.find(o => o.id === 'melen').weight, gachaData.items.find(i => i.id === 'salamander_wool').fx, gachaData.endings.find(e => e.id === 'goliath').weight, gachaData.endings.find(e => e.id === 'melen_fisher').weight]")) === JSON.stringify([150, { hpMax: 10, power: 5 }, 150, 100]));
  check('KO-2b retire[1](P3/N1 C6 고용 종료 효과 포함) · buy_elemental_cloth[0] 효과 그대로', JSON.stringify(T.G("[EVENTS.find(e => e.id === 'retire').choices[1].fx, EVENTS.find(e => e.id === 'buy_elemental_cloth').choices[0].fx]")) === JSON.stringify([{ hp: 12, flags: ['fisher'], job: 'retired', residence: 'melen', residenceReason: 'retirement', location: 'melen', locationReason: 'retirement', leaveEmployer: true }, { valis: -8000, getItem: 'salamander_wool' }]));
});
R.finish('ko_terms_test');
