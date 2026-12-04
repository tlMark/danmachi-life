// P3/N1 묶음 1(문구, 사용자 승인 2026-12-03 DECISION_LOG v49, 요청서 r3 §3) 승인 문구 확인 · 되돌림 도구. 시험 하네스 전용.
// 이전 커밋과 EVENTS 를 통째로 비교하는 시험(a34 A34-T2 · n3a RF-17a · n3b RF-9b)이 이 5값만 되돌려 비교하도록 쓰는 공용 정의(의도적 시험 변경).
// 되돌림은 "승인 값과 정확히 같을 때만" 한다. 하나라도 다르면 되돌리지 않으므로 비교가 실패한다.
const J = v => JSON.stringify(v);
const B1 = {
  joinHardLabel: { NEW: '모험자들 곁에서 서포터 일을 구한다', OLD: '길드 주변에서 서포터 일을 구한다' },   // C5 가 · join[1] 도 같은 문구(사용자 확인 2026-12-03, v50)
  pyonkichiText: { NEW: '바벨의 헤파이스토스 파밀리아 매장에서 신참 대장장이들의 작품을 모아 둔 염가 상자를 뒤지다가, 메탈 래빗의 모피로 만든 경갑을 발견했다.', OLD: '상점을 둘러보던 중 메탈 래빗의 모피로 만들어진 깡총이 Mk-2 경갑을 발견했다.' },   // C7 가
  parentText: { NEW: '부모님에게서 소식이 전해졌다. 요즘 몸이 예전 같지 않다고 한다.', OLD: '고향에서 부모님의 소식이 전해졌다. 요즘 몸이 예전 같지 않다고 한다.' },   // F4
  okTextNoDungeon: '신의 권속으로 받아들여졌다.',   // C9-문구(adv_path 의 '모험자 파밀리아에 들어간다' recruit 에 추가된 키)
};
const at = list => {
  const jn = list.find(e => e.id === 'join');
  const jh = list.find(e => e.id === 'join_hard'), py = list.find(e => e.id === 'buy_pyonkichi'), pw = list.find(e => e.id === 'parent_wellbeing');
  const rc = [];
  for (const e of list) for (const c of (e.choices || [])) if (c.fx && c.fx.recruit && 'okTextNoDungeon' in c.fx.recruit) rc.push(c.fx.recruit);
  return { jn, jh, py, pw, rc };
};
function b1Ok(list) {
  const { jn, jh, py, pw, rc } = at(list);
  return !!(jn && jh && py && pw) && jn.choices[1].label === B1.joinHardLabel.NEW && jh.choices[1].label === B1.joinHardLabel.NEW && py.text === B1.pyonkichiText.NEW && pw.text === B1.parentText.NEW
    && rc.length === 1 && rc[0].okTextNoDungeon === B1.okTextNoDungeon && rc[0].okText === '팔나를 받고 던전에 도전할 기회를 얻었다.';
}
function stripB1(list) {
  const c = JSON.parse(J(list));
  if (!b1Ok(c)) return c;
  const { jn, jh, py, pw, rc } = at(c);
  jn.choices[1].label = B1.joinHardLabel.OLD; jh.choices[1].label = B1.joinHardLabel.OLD; py.text = B1.pyonkichiText.OLD; pw.text = B1.parentText.OLD; delete rc[0].okTextNoDungeon;
  return c;
}
module.exports = { B1, b1Ok, stripB1 };
