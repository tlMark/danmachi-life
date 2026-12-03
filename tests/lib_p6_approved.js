// F1D4A P6 D-ALIAS(사용자 승인 2026-12-02 AL-1 ~ AL-6, DECISION_LOG v45 · v46) 승인 데이터 확인 · 되돌림 도구. 시험 하네스 전용.
// 다루는 것: gachaData.aliases 5개의 label · desc(AL-3 가 · AL-5 문안)와 새 키 gachaData.aliasPools(AL-2 가 목록) 두 가지뿐.
// 승인 값과 정확히 같을 때만 P6 이전 상태로 되돌린다(aliases 문안 복원 · aliasPools 키 삭제). 아니면 그대로 → 기준과의 비교가 실패한다.
// aliasPools 의 승인 값은 docs/f1d4a/W-ALIAS_LIST_r1.md 와 같은 내용이며, 아래 SHA256(JSON 직렬화)로 고정한다.
const crypto = require('crypto');
const P6_ALIASES_NEW = [
  { id: 'none', label: '이명 없음', weight: 500, desc: '신회에서 정해진 이명이 없다.' },
  { id: 'rookie', label: '(옛 단계 id · 사용 안 함) Lv.2', weight: 250, desc: 'P6 이전 레벨 단계 이명의 자리. 플레이어 이명으로 쓰지 않는다.' },
  { id: 'chuuni', label: '(옛 단계 id · 사용 안 함) Lv.3', weight: 150, desc: 'P6 이전 레벨 단계 이명의 자리. 플레이어 이명으로 쓰지 않는다.' },
  { id: 'braver', label: '(옛 단계 id · 사용 안 함) Lv.5', weight: 30, desc: 'P6 이전 레벨 단계 이명의 자리. 플레이어 이명으로 쓰지 않는다.' },
  { id: 'king', label: '(옛 단계 id · 사용 안 함) Lv.7', weight: 5, desc: 'P6 이전 레벨 단계 이명의 자리. 플레이어 이명으로 쓰지 않는다.' }];
const P6_ALIASES_OLD = [
  { id: 'none', label: '미부여 (Lv.1)', weight: 500, desc: '아직 신회(데나투스)에서 이명을 받을 만큼의 업적을 쌓지 못했습니다.' },
  { id: 'rookie', label: '미완의 일격 (루키)', weight: 250, desc: '신회에서 신들의 장난스러운 작명 센스로 붙여진 흔한 초심자용 이명입니다.' },
  { id: 'chuuni', label: '절대악 (이그니스/저거노트)', weight: 150, desc: '신들의 중2병 감성이 폭발하여 붙여진, 부를 때마다 얼굴이 붉어지는 부끄러운 이명입니다.' },
  { id: 'braver', label: '검희 / 용자', weight: 30, desc: '오라리오의 모든 이가 존경과 경외를 담아 부르는 제 1급 모험자의 이명입니다.' },
  { id: 'king', label: '맹자 / 패왕', weight: 5, desc: '단혈전에서 최강을 증명한 자에게만 허락되는, 정점에 선 자의 이명입니다.' }];
const P6_POOLS_SHA256 = '95fbc302f25d743088d2d111f85433964abaeb14a3ee98d85f9532fa7dbee91a';
const J = v => JSON.stringify(v);
const poolsSha = G => crypto.createHash('sha256').update(J(G.aliasPools === undefined ? null : G.aliasPools)).digest('hex');
function p6Ok(G) { return !!G && J(G.aliases) === J(P6_ALIASES_NEW) && poolsSha(G) === P6_POOLS_SHA256; }
function stripP6(G) {
  const g = JSON.parse(J(G));
  if (!p6Ok(g)) return g;
  const out = {}; for (const k of Object.keys(g)) { if (k === 'aliasPools') continue; out[k] = k === 'aliases' ? JSON.parse(J(P6_ALIASES_OLD)) : g[k]; }
  return out;
}
module.exports = { p6Ok, stripP6, poolsSha, P6_ALIASES_NEW, P6_ALIASES_OLD, P6_POOLS_SHA256 };
