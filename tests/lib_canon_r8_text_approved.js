// CANON_REGISTRY r8 §11.7 충돌 3건 문구 수정(사용자 결정 2026-12-04, 결정 카드 "수정안대로 고치기"). 문구만 · 결과 불변 기대. 시험 하네스 전용.
// 근거: 운디네 클로스 = 물 저항 · 수압 경감(한국어판 143 ~ 144쪽, 권 미상, 루카 제공 스크린샷) · 대종루 = 【아르고노트】 차지 때 그랜드 벨의 음향(5권 376 ~ 378 · 398쪽).
//   새 문구 자체는 게임 문구(원작 문장 인용 아님)다.
// 이전 커밋과 EVENTS · gachaData 를 통째로 비교하는 시험(a34 A34-T2 · n3a RF-17a · n3b RF-9b)이 아래 승인값(현재 gachaData 2값, 사건 0값)만 되돌려 비교하도록 쓰는 공용 정의(의도적 시험 변경).
// 되돌림은 "모든 항목이 승인 값과 정확히 같을 때만" 한다. 하나라도 다르면 되돌리지 않으므로 비교가 실패한다.
const J = v => JSON.stringify(v);
// G-04(방호포 미구매 실패 문구)는 보류: 이 문구가 사망 사유(S.cause)로 lifeDigest 입력에 들어가 기준선을 바꾼다(777 시드 확인).
//   다음 기준선 갱신 때 함께 고친다(사용자 결정 2026-12-04, 결정 카드 "실패 문구만 다음 기준선 때"). 그때 아래 목록에 다시 넣는다.
const R8_EV_DEFERRED = [   // [사건 id, 경로(choices 기준), 새 값, 이전 값]
  ['buy_elemental_cloth', [2, 'chance', 'fail', 'text'], '화염과 거센 물살에 노출되어 심각한 피해를 입었다.', '화염과 극도의 추위에 노출되어 심각한 피해를 입었다.'],
];
// 2026-12-05 적용(사용자 결정 카드 "ChatGPT 통과 뒤 켜기(G-04 함께)": C8 활성화와 같은 기준선 갱신에서 고침). 보류 목록 이름(R8_EV_DEFERRED)은 기록으로 남기고, 승인값 목록 R8_EV 에 같은 행을 넣는다.
const R8_EV = R8_EV_DEFERRED.slice();
// r8a §12 S-1(사용자 판단 2026-12-04 "괴물 축제가 맞고"): 사건 지문(최상위 text). 지문은 사망 사유 · lifeDigest 입력이 아니다(사건 id 만 들어감).
const R8_EV_TEXT = [   // [사건 id, 새 지문, 이전 지문]
  ['festival', '도시 전체가 들뜨는 괴물 축제, 몬스터 필리아가 열렸다.', '도시 전체가 들뜨는 모험자 축제, 몬스터 필리아가 열렸다.'],
];
const R8_G = [   // [gachaData 목록, id, 필드, 새 값, 이전 값]
  ['items', 'undine_cloth', 'desc', '물의 저항과 수압을 덜어 주는 수속성 내성의 정령의 방호포.', '수속성 내성과 극도의 추위를 막아주는 정령의 방호포.'],
  ['endings', 'hero', 'label', "대종루(그랜드 벨)의 음향을 울리며 일격을 날려, 세계를 구한 '최후의 영웅'이 됩니다.", "신대가 끝나고 새로운 시대의 시작을 알리는 대종루를 울리며, 세계를 구한 '최후의 영웅'이 됩니다."],
];
function evAt(list, [id, path]) {
  const e = list.find(x => x.id === id); let o = e && e.choices;
  for (let i = 0; i < path.length - 1; i++) { if (!o) return null; o = o[path[i]]; }
  return o && typeof o === 'object' ? { o, f: path[path.length - 1] } : null;
}
const gAt = (g, [l, id, f]) => { const o = ((g && g[l]) || []).find(x => x.id === id); return o ? { o, f } : null; };
const evRowsOk = (list, rows) => rows.every(r => { const a = evAt(list, r); return !!a && a.o[a.f] === r[2]; });
function stripEvRows(list, rows) { const c = JSON.parse(J(list)); if (evRowsOk(c, rows)) for (const r of rows) { const a = evAt(c, r); a.o[a.f] = r[3]; } return c; }
const evTextOk = list => R8_EV_TEXT.every(([id, nw]) => { const e = list.find(x => x.id === id); return !!e && e.text === nw; });
const r8EvOk = list => evRowsOk(list, R8_EV) && evTextOk(list);
const r8GOk = g => R8_G.every(r => { const a = gAt(g, r); return !!a && a.o[a.f] === r[3]; });
function stripR8Ev(list) { const c = JSON.parse(J(list)); if (!r8EvOk(c)) return c; for (const [id, , old] of R8_EV_TEXT) c.find(x => x.id === id).text = old; return stripEvRows(c, R8_EV); }
function stripR8G(g) { const c = JSON.parse(J(g)); if (r8GOk(c)) for (const r of R8_G) { const a = gAt(c, r); a.o[a.f] = r[4]; } return c; }
module.exports = { R8_EV, R8_EV_TEXT, R8_EV_DEFERRED, R8_G, evRowsOk, stripEvRows, r8EvOk, r8GOk, stripR8Ev, stripR8G };
