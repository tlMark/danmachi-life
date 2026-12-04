// C8 분리 제출 B(문구 변경, 게임 고유 문구 · 원작 확정 아님): 사용자 결정 2026-12-04(결정 카드 "이름 없는 마검으로 바꾸기") 승인 문구 확인 · 되돌림 도구. 시험 하네스 전용.
// 근거 등급: 추론(4권 — 벨프는 크로조 마검을 만들 수 있지만 팔지 않음, 루카 제공 한국어판 스크린샷 · 쪽 미기재). 새 문구 자체는 게임 고유 문구다.
// 이전 커밋과 EVENTS · gachaData 를 통째로 비교하는 시험(a34 A34-T2 · n3a RF-17a · n3b RF-9b)이 이 2값만 되돌려 비교하도록 쓰는 공용 정의(의도적 시험 변경).
// 되돌림은 "승인 값과 정확히 같을 때만" 한다. 하나라도 다르면 되돌리지 않으므로 비교가 실패한다.
const J = v => JSON.stringify(v);
const C8T = {
  swordText: { NEW: '단야 어빌리티를 지닌 상급 대장장이가 만든 마검이 매물로 나왔다. 무영창으로 마법을 발동하는 강력한 소모품이다.', OLD: '무영창으로 마법 발동이 가능한 강력한 소모품, 크로조의 마검을 구매할 기회가 생겼다.' },
  swordLabel: { NEW: '마검', OLD: '크로조의 마검' },
};
const ev = list => list.find(e => e.id === 'magic_sword_crozzo');
const item = g => ((g && g.items) || []).find(i => i.id === 'magic_sword');
const c8tEvOk = list => { const e = ev(list); return !!e && e.text === C8T.swordText.NEW; };
const c8tGOk = g => { const i = item(g); return !!i && i.label === C8T.swordLabel.NEW; };
function stripC8T(list) { const c = JSON.parse(J(list)); if (c8tEvOk(c)) ev(c).text = C8T.swordText.OLD; return c; }
function stripC8TG(g) { const c = JSON.parse(J(g)); if (c8tGOk(c)) item(c).label = C8T.swordLabel.OLD; return c; }
module.exports = { C8T, c8tEvOk, c8tGOk, stripC8T, stripC8TG };
