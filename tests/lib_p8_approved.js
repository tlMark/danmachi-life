// F1D4A P-8(사용자 결정 2026-11-30, DECISION_LOG v32, D-P8 r1): 승인된 새 사건 2개(falna_offer · falna_request)와 그 EVENT_AREA 항목.
// 이전 커밋과 EVENTS · EVENT_AREA 를 통째로 비교하는 시험(n3a RF-17a · n3b RF-9b · a34 A34-T2)이 이 2건만 빼고 비교하도록 쓰는 공용 정의(의도적 시험 변경).
// 빼는 것은 "승인 값과 바이트가 정확히 같고 EVENTS 맨 끝 2건일 때만"이다. 하나라도 다르면 빼지 않으므로 비교가 실패한다.
const P8_EVENTS = [
  { id: 'falna_offer', system: true, autoChoice: 0, w: 0, text: '주신이 등에 팔나를 새겨 주겠다고 했다. 받으면 정식 권속이 되어 스테이터스가 새겨진다.', choices: [
    { label: '신에게 팔나를 받는다', text: '주신 앞에 무릎을 꿇고 등을 내밀었다.', fx: { falnaAccept: true } },
    { label: '아직 받지 않는다', text: '지금은 은혜를 받지 않고 지내기로 했다.', fx: { falnaDecline: true } }] },
  { id: 'falna_request', w: 15, cool: 3, maxTimes: 3, cond: { cage: [12, 80], hasFamilia: true, flags: ['falna_declined'], noFlags: ['falna'] }, text: '한때 미뤄 두었던 팔나 이야기가 다시 마음에 걸렸다.', choices: [
    { label: '주신에게 팔나를 청한다', text: '주신은 기다렸다는 듯 웃으며 등을 보이라고 했다.', fx: { falnaRequest: true } },
    { label: '지금처럼 지낸다', text: '은혜 없이도 지금의 삶이 나쁘지 않다고 생각했다.' }] }];
const P8_AREA = { falna_offer: ['surface'], falna_request: ['surface'] };
const J = v => JSON.stringify(v);
function p8Ok(list, area) { const tail = list.slice(-2); return tail.length === 2 && J(tail) === J(P8_EVENTS) && (!area || (J(area.falna_offer) === J(P8_AREA.falna_offer) && J(area.falna_request) === J(P8_AREA.falna_request))); }
function stripP8(list) { const c = JSON.parse(J(list)); return J(c.slice(-2)) === J(P8_EVENTS) ? c.slice(0, -2) : c; }
function stripP8Area(area) { const c = JSON.parse(J(area)); if (J(c.falna_offer) === J(P8_AREA.falna_offer) && J(c.falna_request) === J(P8_AREA.falna_request)) { delete c.falna_offer; delete c.falna_request; } return c; }
module.exports = { P8_EVENTS, P8_AREA, p8Ok, stripP8, stripP8Area };
