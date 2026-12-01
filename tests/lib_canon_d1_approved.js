// F1D4A CANON D-1(사용자 결정 2026-12-01, DECISION_LOG v36) 승인 값 확인 · 되돌림 도구. 시험 하네스 전용.
// 승인된 극동 출신지 설명 1값만 다룬다. 값이 승인 값과 정확히 같을 때만 이전 문구로 되돌린다(아니면 그대로 → 비교가 실패한다).
const D1_NEW = '오라리오에서 바다 건너 아득히 먼 동쪽의 섬나라. 조정 아래 독자적인 문화와 기술이 발달했다.';
const D1_OLD = '오라리오에서 아득히 먼 동쪽, 독자적인 문화와 기술이 발달한 미지의 땅.';
function d1Ok(G) { const o = (G.origins || []).find(x => x.id === 'far_east'); return !!o && o.desc === D1_NEW; }
function stripD1(G) { const g = JSON.parse(JSON.stringify(G)); const o = g.origins.find(x => x.id === 'far_east'); if (o && o.desc === D1_NEW) o.desc = D1_OLD; return g; }
module.exports = { d1Ok, stripD1, D1_NEW, D1_OLD };
