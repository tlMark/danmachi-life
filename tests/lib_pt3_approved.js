// PT3(2026-12-20, 루카 카드 "권장 순서대로 진행") 승인 변경 되돌림 도구. 시험 하네스 전용.
// 이전 판과 전역 함수를 통째로 비교하는 시험(w15_hazard_qa1 QA-1c · QA-1d 등)이 PT3 변경만 되돌려 비교하도록 쓰는 공용 정의(의도적 시험 변경).
// PT3-A(출생지 버그 수정): startLife 첫 추첨 줄. 시뮬레이터 경로에서는 b1bBirthOrigin 이 추첨값을 그대로 돌려주므로 결과 불변.
// PT3-B · C · D(관문 모두 꺼짐): 연결 2줄(후보 가중치 · 종족 추첨 키) + 파일 끝 블록. PT3-G(관문 꺼짐): nextYear 후보 줄 연결 1줄 + 같은 파일 끝 블록.
// 되돌림은 "승인 값과 정확히 같을 때만" 한다: 줄은 문자열이 정확히 1회 일치해야 하고(lib_f1_ctx patch 규칙), 파일 끝 블록은 SHA-256 이 승인 값과 같아야 한다. 다르면 예외 → 비교 실패.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const PT3_LINES = [
  ["    const origin = b1bBirthOrigin(getRandomItemByWeight(gachaData.origins));   // PT3-A: 고른 출생지를 출생 문구 · 거주지 · 위치 · 보정 모두에 쓴다(추첨 난수 1회는 그대로, 시뮬레이터 경로는 추첨값)\n", "    const origin = getRandomItemByWeight(gachaData.origins);\n"],
  ["    const race = getRandomItemByWeight(gachaData.races, pt3dRaceKey(origin));   // PT3-D: 관문 꺼짐 = 'weight'(같은 목록 · 같은 호출 1회)\n", "    const race = getRandomItemByWeight(gachaData.races);\n"],
  ["        return { ...f, w: f.weight * bias * parentBias * pt3cTalentMul(f.id) };   // PT3-C talentFit: 관문 꺼짐 = 1\n", "        return { ...f, w: f.weight * bias * parentBias };\n"],
  // PT3-G(관문 꺼짐, 길드 등록 시점): nextYear 후보 배열 줄 끝에 같은 줄로 덧붙인 .filter(pt3gKeep)
  ["        }).map(e => { const rec = { ...e, w: e.w * (S.recentEvents.slice(-4).includes(e.id) ? 0.12 : 1) * b2FocusWeight(e) }; eventCondSnapByCand.set(rec, yearCondSnaps.get(e)); return rec; }).filter(pt3gKeep);   // PT3-G: 관문 꺼짐 = 모두 남김(후보 · 가중치 그대로)\n", "        }).map(e => { const rec = { ...e, w: e.w * (S.recentEvents.slice(-4).includes(e.id) ? 0.12 : 1) * b2FocusWeight(e) }; eventCondSnapByCand.set(rec, yearCondSnaps.get(e)); return rec; });\n"],
  // PT3 활성화 표시 전용 수정(2026-12-21, Windows S14-9): 사건 밖 랭크업 줄 출처 꼬리표 — 같은 줄 끝에 덧붙인 분기
  ["            else if (/\\bevent\\b/.test(c) && S && S.currentEventId) s14Tag(s14LastEntry(), textSourceOf('events', S.currentEventId)); else if (/\\blevelup\\b/.test(c) && typeof text === 'string' && /승화/.test(text)) s14Tag(s14LastEntry(), { grade: 'unverified', label: SOURCE_GRADE_LABELS.unverified, basis: '사건 밖 랭크업 줄(위업 → 승화, 팔나 규칙 · 항목별 등급은 고증 등록부)' });   // PT3 활성화 때 사건 밖 랭크업 줄이 꼬리표 없이 남던 것(S14-9) — 표시 전용\n", "            else if (/\\bevent\\b/.test(c) && S && S.currentEventId) s14Tag(s14LastEntry(), textSourceOf('events', S.currentEventId));\n"],
  // PT3-H(2026-12-22, 루카 카드 '9로 낮춤(게임 고유 상한)', 관문 꺼짐): tryLevelUp 상한 줄
  ["    if (level >= pt3hLevelCap() || feat < level) return false;   // PT3-H levelCap: 관문 꺼짐 = MAX_LEVEL(12) 그대로\n", "    if (level >= MAX_LEVEL || feat < level) return false;\n"],
  // PT3-H r2(2026-12-23, 루카 요청 '상층 이레귤러 의뢰'): 출처 등급 표 · W15 장소 표에 새 사건 id(같은 줄 끝에 덧붙임, 관문과 무관 — S14-3 은 소스의 사건 id 전부를 요구)
  ["        w15_irregular: ['original', '이레귤러 · 신참 대처 미숙(W15 2단계 게임 고유 규칙 — 루카 2026-12-17, 원작 근거 없음)'], pt3h_upper_irregular: ['original', '상층 이레귤러 해결 의뢰(PT3-H, 루카 2026-12-23 요청 · 게임 고유 규칙, 원작 근거 없음)'],   // 2026-12-17 W15 2단계: S14-3 은 소스의 사건 id 전부를 요구(관문과 무관)\n", "        w15_irregular: ['original', '이레귤러 · 신참 대처 미숙(W15 2단계 게임 고유 규칙 — 루카 2026-12-17, 원작 근거 없음)'],   // 2026-12-17 W15 2단계: S14-3 은 소스의 사건 id 전부를 요구(관문과 무관)\n"],
  ["    dive1: 'upper', minotaur: 'upper', purple_moth: 'upper', floor_boss_upper: 'upper', guild_advisor: 'upper', pt3h_upper_irregular: 'upper',\n", "    dive1: 'upper', minotaur: 'upper', purple_moth: 'upper', floor_boss_upper: 'upper', guild_advisor: 'upper',\n"],
];
const BLOCK_MARK = '\n\n// PT3-B(2026-12-20', BLOCK_SHA256 = '5ff1c3a936aa05ce064d203175020cd0b87e4aa95821cf3c35b4daf67aa86e47'   // 2026-12-25 RN-1 활성화(관문 줄 켬) 값. 이전: 786031d3…(2026-12-24 RN-1(극동 르나르, 관문 꺼짐) 블록 덧붙임 · pt3dRaceKey 첫 줄) · ae9ac060…(2026-12-24 PT3-H 블록 주석 정정(ChatGPT 활성화 참고 1, 주석만)) · 635f2941…(2026-12-23 PT3-H 활성화, 관문 줄 켬) · 2f012323…(PT3-H r2(상층 터주급 Lv.2 유지 · Lv.3 이상 상층 이레귤러 의뢰, 관문 꺼짐)) · 1ca134c4…(2026-12-22 PT3-H r1) · 05e57110…(2026-12-21 활성화, 관문 줄 켬) · aac1a5a0…(PT3-G r2, 꺼짐) · ea2b0c8a…(PT3-B·C·D 꺼짐)
function pt3Block(root) {
  const src = fs.readFileSync(path.join(root || path.join(__dirname, '..'), 'script.js'), 'utf8'), i = src.indexOf(BLOCK_MARK);
  if (i < 0 || src.indexOf(BLOCK_MARK, i + 1) >= 0) throw new Error('lib_pt3_approved: PT3 블록 표지가 정확히 1회가 아님');
  // 2026-12-25 main(PR 29 LT-R4 블록, 파일 끝) 과 합침: PT3 블록 뒤에 LT-R4 블록이 오면 그 표지 앞까지 + 줄바꿈 1개가 PT3 블록(SHA 값 그대로, 의도적 시험 변경)
  const LT4 = '\n\n// [LT-R4 실제 플레이 생명표 열]', j = src.indexOf(LT4, i);
  const blk = j >= 0 ? src.slice(i, j) + '\n' : src.slice(i), h = crypto.createHash('sha256').update(blk, 'utf8').digest('hex');
  if (h !== BLOCK_SHA256) throw new Error('lib_pt3_approved: PT3 블록이 승인 값과 다름 ' + h);
  return blk;
}
// lib_f1_ctx makeCtx({ patch }) 용 [파일, 찾을 글, 바꿀 글] 목록(블록은 파일 끝까지를 빈 글로)
function pt3Off(root) { return PT3_LINES.map(([a, b]) => ['script.js', a, b]).concat([['script.js', pt3Block(root), '\n']]); }
module.exports = { PT3_LINES, BLOCK_SHA256, pt3Block, pt3Off };
