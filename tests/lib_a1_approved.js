// A1 · A1-연령 · A2(사용자 결정 2026-11-30, DECISION_LOG v29, D-A1 r1): city_disaster 에 승인된 선택지 [2]·[3].
// 이전 커밋과 EVENTS 를 통째로 비교하는 시험(n3a RF-17a · n3b RF-9b · a34 A34-T2)이 이 두 선택지만 제외하고 비교하도록 쓰는 공용 정의(의도적 시험 변경).
// 제외는 "승인 값과 바이트가 정확히 같을 때만" 한다. 값이 하나라도 다르면 제외하지 않으므로 비교가 실패한다.
const A1_CHOICES = [
  { label: '불길 속에 남은 주민을 구하러 들어간다', cond: { flags: ['falna'], age: [16, 80], min: { hp: 19 } }, chance: { p: 0.6, stat: 'power', per: 0.002, ok: { text: '연기를 뚫고 남은 주민을 끌어냈다. 그 일은 곧 이웃들 사이에 알려졌다.', fx: { bond: 5, feat: 1 } }, fail: { text: '무너지는 기둥을 피하다 화상을 입고 겨우 빠져나왔다.', fx: { hp: -18 } } } },
  { label: '불길 속에 남은 주민을 구하러 들어간다', cond: { noFlags: ['falna'], age: [16, 80], min: { hp: 19 } }, chance: { p: 0.6, stat: 'power', per: 0.002, ok: { text: '연기를 뚫고 남은 주민을 끌어냈다. 그 일은 곧 이웃들 사이에 알려졌다.', fx: { bond: 5 } }, fail: { text: '무너지는 기둥을 피하다 화상을 입고 겨우 빠져나왔다.', fx: { hp: -18 } } } }];
const J = v => JSON.stringify(v);
// 현재 EVENTS 에 A1 두 선택지가 정확히 [2]·[3] 에 승인 값 그대로 있는지
function a1Ok(list) { const e = list.find(x => x.id === 'city_disaster'); return !!e && e.choices.length === 4 && J(e.choices.slice(2)) === J(A1_CHOICES); }
// 깊은 복사본에서 승인 값과 정확히 같은 A1 두 선택지만 뺀다(다르면 그대로 둔다)
function stripA1(list) { const c = JSON.parse(J(list)); const e = c.find(x => x.id === 'city_disaster'); if (e && e.choices.length === 4 && J(e.choices.slice(2)) === J(A1_CHOICES)) e.choices = e.choices.slice(0, 2); return c; }
module.exports = { A1_CHOICES, a1Ok, stripA1 };
