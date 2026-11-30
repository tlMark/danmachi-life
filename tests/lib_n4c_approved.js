// F1D4A N4-4c(사용자 결정 2026-11-30, DECISION_LOG v32, D-N4 r1): 승인된 새 사건 temperament 와 그 EVENT_AREA 항목.
// 이전 커밋과 EVENTS · EVENT_AREA 를 통째로 비교하는 시험(n3a RF-17a · n3b RF-9b · a34 A34-T2)이 이 1건만 빼고 비교하도록 쓰는 공용 정의(의도적 시험 변경).
// 빼는 것은 "승인 값과 바이트가 정확히 같을 때만"이다. 다르면 빼지 않으므로 비교가 실패한다.
const N4C_EVENT = { id: 'temperament', w: 1000, once: true, cond: { age: [2, 4] }, text: '아이가 집 밖 세상에 눈을 뜨기 시작했다. 무엇에 가장 먼저 마음을 빼앗길까.', choices: [
  { label: '처음 보는 것마다 손을 뻗어 만져 본다', text: '무엇이든 만져 보고 들여다보며 하루를 보냈다.', fx: { temperament: 'curious' } },
  { label: '골목을 쉬지 않고 뛰어다닌다', text: '해가 질 때까지 골목을 뛰어다니다 곯아떨어졌다.', fx: { temperament: 'active' } },
  { label: '혼자 있는 아이에게 장난감을 내민다', text: '처음 본 아이와 장난감을 나누며 금세 친해졌다.', fx: { temperament: 'gentle' } },
  { label: '안 되는 일도 될 때까지 붙잡고 있는다', text: '쌓다 무너진 돌탑을 몇 번이고 다시 쌓았다.', fx: { temperament: 'tenacious' } }] };
const J = v => JSON.stringify(v);
function n4cOk(list, area) { const e = list.find(x => x.id === 'temperament'); return !!e && J(e) === J(N4C_EVENT) && (!area || J(area.temperament) === '["surface"]'); }
function stripN4C(list) { const c = JSON.parse(J(list)); const i = c.findIndex(x => x.id === 'temperament'); if (i >= 0 && J(c[i]) === J(N4C_EVENT)) c.splice(i, 1); return c; }
function stripN4CArea(area) { const c = JSON.parse(J(area)); if (J(c.temperament) === '["surface"]') delete c.temperament; return c; }
module.exports = { N4C_EVENT, n4cOk, stripN4C, stripN4CArea };
