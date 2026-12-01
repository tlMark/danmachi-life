// F1D4A CANON D-2 가(사용자 결정 2026-12-01, DECISION_LOG v37) 승인 값 확인 · 되돌림 도구. 시험 하네스 전용.
// id 'unknown' 출신지의 이름 · 설명 2값만 다룬다. 두 값이 승인 값과 정확히 같을 때만 이전 문구로 되돌린다(아니면 그대로 → 비교가 실패한다).
const D2_NEW = { label: '용의 계곡 부근', desc: '세 비경 가운데 하나인 용의 계곡에 가까운, 대륙 북쪽 끝의 변경. 사람이 드물게 사는 땅이다.' };
const D2_OLD = { label: '비경', desc: '용이나 정령들이 숨어 산다고 전해지는, 세계 지도의 공백 지대.' };
function d2Ok(G) { const o = (G.origins || []).find(x => x.id === 'unknown'); return !!o && o.label === D2_NEW.label && o.desc === D2_NEW.desc; }
function stripD2(G) { const g = JSON.parse(JSON.stringify(G)); const o = g.origins.find(x => x.id === 'unknown'); if (o && o.label === D2_NEW.label && o.desc === D2_NEW.desc) { o.label = D2_OLD.label; o.desc = D2_OLD.desc; } return g; }
module.exports = { d2Ok, stripD2, D2_NEW, D2_OLD };
