// C8 분리 제출 C(한국어판 표기, 문구만): 사용자 지시 2026-12-04("일본식 발음 표현 … 한국어 발음 표현으로", 이후 루카 제공 한국어판 스크린샷으로 확정)
// 확정 표기: 멜렌(메렌 아님) · 살라만더 울 · 골라이아스(골리앗 아님). 원칙: 게임 표기는 한국어판 번역 표기를 따른다. 승인 표기 확인 · 되돌림 도구. 시험 하네스 전용.
// 이전 커밋과 EVENTS · gachaData 를 통째로 비교하는 시험(a34 A34-T2 · n3a RF-17a · n3b RF-9b)이 아래 문자열만 되돌려 비교하도록 쓰는 공용 정의(의도적 시험 변경).
// 되돌림은 "모든 항목이 승인 값과 정확히 같을 때만" 한다. 하나라도 다르면 되돌리지 않으므로 비교가 실패한다.
const J = v => JSON.stringify(v);
const KO_EV = [   // [사건 id, 선택지 번호, 필드, 새 값, 이전 값]
  ['retire', 1, 'label', '멜렌으로 이주해 낚시로 지낸다', '메렌으로 이주해 낚시로 지낸다'],
  ['buy_elemental_cloth', 0, 'label', '살라만더 울 구매 (화염 내성)', '살라만다 울 구매 (화염 내성)'],
  ['buy_elemental_cloth', 0, 'text', '헬 하운드의 화염과 중층의 열기를 견딜 수 있는 살라만더 울을 장비했다.', '헬 하운드의 화염과 중층의 열기를 견딜 수 있는 살라만다 울을 장비했다.'],
];
const KO_G = [   // [gachaData 목록, id, 필드, 새 값, 이전 값]
  ['origins', 'melen', 'label', '항구도시 멜렌', '항구도시 메렌'],
  ['items', 'salamander_wool', 'label', '살라만더 울', '살라만다 울'],
  ['endings', 'goliath', 'label', '17계층의 계층 터주(골라이아스)에게 도전했다가 파티가 반파당하며 겨우 지상으로 도망칩니다.', '17계층의 계층 터주(골리앗)에게 도전했다가 파티가 반파당하며 겨우 지상으로 도망칩니다.'],
  ['endings', 'melen_fisher', 'label', '모험자의 험난한 삶을 포기하고 멜렌으로 이주하여 낚시와 그물질로 평온한 생을 마감합니다.', '모험자의 험난한 삶을 포기하고 메렌으로 이주하여 낚시와 그물질로 평온한 생을 마감합니다.'],
];
const evAt = (list, [id, k, f]) => { const e = list.find(x => x.id === id), c = e && e.choices && e.choices[k]; return c ? { o: c, f } : null; };
const gAt = (g, [l, id, f]) => { const o = ((g && g[l]) || []).find(x => x.id === id); return o ? { o, f } : null; };
const koEvOk = list => KO_EV.every(r => { const a = evAt(list, r); return a && a.o[a.f] === r[3]; });
const koGOk = g => KO_G.every(r => { const a = gAt(g, r); return a && a.o[a.f] === r[3]; });
function stripKoEv(list) { const c = JSON.parse(J(list)); if (koEvOk(c)) for (const r of KO_EV) { const a = evAt(c, r); a.o[a.f] = r[4]; } return c; }
function stripKoG(g) { const c = JSON.parse(J(g)); if (koGOk(c)) for (const r of KO_G) { const a = gAt(c, r); a.o[a.f] = r[4]; } return c; }
module.exports = { KO_EV, KO_G, koEvOk, koGOk, stripKoEv, stripKoG };
