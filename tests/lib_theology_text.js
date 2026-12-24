// 2026-12-23 theology(학구 종합신학 강의) 문구 정정 — 루카 결정 카드 "문구만 공개 강의로"(학구에 안 간 사람에게도 나오는 사건이라 '외부인에게도 여는 공개 강의 청강생 선발'로, 장소는 적지 않음).
// 조건 · 확률 · 효과는 그대로, 문구 3값만 바뀐다(결과 불변: tr 2시드가 기준선 0949957 과 바이트 동일, logs/pt3_feedback/pt3h/theology_text.txt).
// 옛 판(events.js)과 사건 데이터를 바이트 대조하는 시험은 이 승인 값을 확인한 뒤 옛 문구로 되돌려 비교한다(의도적 시험 변경). 표기 등급: 게임 고유(원작 근거 아님).
'use strict';
const TH_NEW = { text: '학구가 외부인에게도 여는 종합신학 공개 강의의 청강생을 뽑는다는 소식을 들었다. 신성문자를 가르치는 강의라 뽑히는 사람은 열에 하나도 되지 않는다.', ok: '높은 벽을 넘어 청강생으로 뽑혔고 신성문자를 읽을 수 있게 되었다.', fail: '선발 시험의 벽은 높았다.' };
const TH_OLD = { text: '학구에서 신성문자를 가르치는 종합신학 강의를 들어 볼 기회가 생겼다. 합격하는 사람은 열에 하나도 되지 않는다.', ok: '높은 벽을 넘어 합격했고 신성문자를 읽을 수 있게 되었다.', fail: '시험의 벽은 높았다.' };
const pick = list => { const e = (list || []).find(x => x && x.id === 'theology'); const ch = e && e.choices && e.choices[0] && e.choices[0].chance; return { e, ch }; };
function thOk(list) { const { e, ch } = pick(list); return !!ch && e.text === TH_NEW.text && ch.ok.text === TH_NEW.ok && ch.fail.text === TH_NEW.fail; }
function stripTh(list) { const c = JSON.parse(JSON.stringify(list)); const { e, ch } = pick(c); if (ch && thOk(c)) { e.text = TH_OLD.text; ch.ok.text = TH_OLD.ok; ch.fail.text = TH_OLD.fail; } return c; }
// 2026-12-24 추가: 옛 판과 게임 전체를 대조하는 시험(w15_hazard_qa1 · sc18_off_evidence)용 makeCtx({ patch }) 목록. 문구 3값 + 출처 표 한 줄만 되돌린다(각 1회 일치해야 적용).
const TH_GRADE_NEW = '합격률 문구 G-25 게임 고유 · 외부인 공개 강의 청강 선발 설정도 게임 고유(루카 2026-12-23, 학구 원작 근거 아님)', TH_GRADE_OLD = '합격률 문구 G-25 게임 고유, 학구는 미조사';
const thOff = () => [...['text', 'ok', 'fail'].map(k => ['events.js', "'" + TH_NEW[k] + "'", "'" + TH_OLD[k] + "'"]), ['script.js', TH_GRADE_NEW, TH_GRADE_OLD]];
module.exports = { TH_NEW, TH_OLD, thOk, stripTh, thOff };
