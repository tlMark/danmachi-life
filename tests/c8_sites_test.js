// C8 선행 작업 1단계 시험 — 파밀리아 시설 표 FAMILIA_SITES · 조건 키 atFamiliaSiteOf(사용자 결정 2026-12-04 안 A, 설계 C8_FACILITY_DESIGN_r1 §5-1).
// 표기: [정적] 데이터 · 함수 검사. [합성] prep() 로 위치를 시험이 정한다. 사건에 키를 아직 붙이지 않으므로 실제 생애 결과는 바뀌지 않는다(p1_verify · 48k 로 따로 확인).
// 사용: node tests/c8_sites_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const { prep } = require('./lib_f1_fixture');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);

test('C8S-1 [정적] 시설 표: 근거가 있는 미아흐 푸른 약포 · 헤파이스토스 바벨 매장 · 동결 · 등급 기록', () => {
  const T = makeCtx();
  check('C8S-1a 등록 파밀리아 = [miach, hephaestus]', J(T.G('Object.keys(FAMILIA_SITES)')) === J(['miach', 'hephaestus']));
  check('C8S-1b 푸른 약포 · 오라리오 · shop', J(T.G('FAMILIA_SITES.miach.map(s => [s.siteId, s.region, s.kind, s.label])')) === J([['blue_pharmacy', 'orario', 'shop', '푸른 약포']]));
  check('C8S-1c 미아흐 등급 = 원작 장면 · 1권(가게 겸 홈) · 4권(신상품) · 8권(간판 이름 · 판매) 근거 기록', ['원작 장면', '1권', '4권', '8권 코이네 공통어 간판 「푸른 약포」'].every(k => T.G('FAMILIA_SITES.miach[0].grade').includes(k)) && T.G('FAMILIA_SITES.miach[0].grade').startsWith('원작 장면'));
  check('C8S-1b2 헤파이스토스 바벨 매장(shop) · 북동쪽 공방(workshop) · 모두 오라리오', J(T.G('FAMILIA_SITES.hephaestus.map(s => [s.siteId, s.region, s.kind])')) === J([['babel_shop', 'orario', 'shop'], ['northeast_workshops', 'orario', 'workshop']]));
  check('C8S-1c2 헤파이스토스 등급 = 원작 장면 · 권 기재(2권 · 4권) · 쪽 미기재 명시', T.G('FAMILIA_SITES.hephaestus.every(x => x.grade.startsWith("원작 장면") && x.grade.includes("쪽 미기재"))') && T.G('FAMILIA_SITES.hephaestus[0].grade').includes('2권') && T.G('FAMILIA_SITES.hephaestus[1].grade').includes('4권'));
  // ChatGPT 1차(2026-12-04) 요청: 바벨 매장은 헤파이스토스 소유를 직접 보여 주는 장면, 북동쪽 공방은 위치 근거를 등급에 남긴다
  check('C8S-1c3 바벨 매장 등급에 소유 근거(【헤파이스토스 파밀리아】 매장 · 4권 「…가게를 찾아갔던 날」)', ['바벨 상층의 【헤파이스토스 파밀리아】 매장', '【헤파이스토스 파밀리아】의 가게를 찾아갔던 날'].every(k => T.G('FAMILIA_SITES.hephaestus[0].grade').includes(k)));
  check('C8S-1c4 북동쪽 공방 등급에 위치 근거(북동쪽 메인 스트리트 · 북동쪽 거리 · 공업지대 공방)', ['북동쪽 메인 스트리트', '이곳 북동쪽 거리', '공업지대를 이용해 단원을 위한 공방'].every(k => T.G('FAMILIA_SITES.hephaestus[1].grade').includes(k)));
  check('C8S-1d 표 · 목록 · 항목 동결', T.G('Object.isFrozen(FAMILIA_SITES) && Object.values(FAMILIA_SITES).every(l => Object.isFrozen(l) && l.every(x => Object.isFrozen(x)))'));
  check('C8S-1e 지역 id 는 REGION_IDS 안 · 파밀리아 id 는 gachaData.familias 안', T.G('Object.entries(FAMILIA_SITES).every(([f, l]) => gachaData.familias.some(x => x.id === f) && l.every(s => REGION_IDS.includes(s.region)))'));
  check('C8S-1f 조직 목록(고용처)에 섞이지 않음', T.G("!(gachaData.organizations || []).some(o => ['miach', 'blue_pharmacy', 'hephaestus', 'babel_shop'].includes(o.id))"));
});

test('C8S-2 [합성] atFamiliaSiteOf 판정: 위치 기준 · 거주지 무관 · fail-closed · S 불변', () => {
  const { T } = prep();
  const m = c => T.G(`match(${J(c)})`), cm = c => T.G(`choiceMatch(${J(c)}, EVENTS[0])`);
  const at = (loc, res) => T.G(`S.location = { regionId: ${J(loc)}, since: S.age }; S.residence = { regionId: ${J(res || loc)}, since: S.age }`);
  at('orario'); check('C8S-2a 오라리오 위치 → 참', m({ atFamiliaSiteOf: 'miach' }) === true);
  at('rakia', 'orario'); check('C8S-2b 라키아 위치(거주 오라리오) → 거짓(현재 위치만 봄)', m({ atFamiliaSiteOf: 'miach' }) === false);
  at('orario', 'rakia'); check('C8S-2c 오라리오 위치(거주 라키아) → 참', m({ atFamiliaSiteOf: 'miach' }) === true);
  check('C8S-2d 시설 없는 파밀리아(loki) → 거짓 · 헤파이스토스(오라리오) → 참', m({ atFamiliaSiteOf: 'loki' }) === false && m({ atFamiliaSiteOf: 'hephaestus' }) === true);
  check('C8S-2e 알 수 없는 id · 빈 문자열 · 상속 속성 이름 → 거짓', m({ atFamiliaSiteOf: 'nope' }) === false && m({ atFamiliaSiteOf: '' }) === false && m({ atFamiliaSiteOf: 'toString' }) === false && m({ atFamiliaSiteOf: '__proto__' }) === false);
  T.G('globalThis.__loc = S.location; S.location = null'); check('C8S-2f 위치 없음 → 거짓', m({ atFamiliaSiteOf: 'miach' }) === false); T.G('S.location = globalThis.__loc');
  check('C8S-2g 선택지 조건(choiceMatch)도 같은 판정', cm({ atFamiliaSiteOf: 'miach' }) === true && cm({ atFamiliaSiteOf: 'loki' }) === false);
  check('C8S-2h 소속 · 직업과 무관(어느 파밀리아 소속이든 같은 결과)', ['miach', 'loki', null].every(f => { T.G(f ? `S.familia = gachaData.familias.find(x => x.id === ${J(f)})` : 'S.familia = null'); return m({ atFamiliaSiteOf: 'miach' }) === true; }));
  const before = T.G('JSON.stringify(S)'); m({ atFamiliaSiteOf: 'miach' }); cm({ atFamiliaSiteOf: 'loki' });
  check('C8S-2i 판정은 S 를 바꾸지 않음', before === T.G('JSON.stringify(S)'));
  check('C8S-2j MATCH_KEYS · CHOICE_COND_KEYS 에 1회씩', T.G("MATCH_KEYS.filter(k => k === 'atFamiliaSiteOf').length") === 1 && T.G("CHOICE_COND_KEYS.filter(k => k === 'atFamiliaSiteOf').length") === 1);
});

// C8S-4(깡총이 지문 · 마검 문구 · 아이템 이름)는 ChatGPT 1차(2026-12-04) 차단에 따라 시설 범위 밖 문구 변경으로 분리했다(별도 제출 c8b: tests/c8_text_test.js).

// 2026-12-05 C8 2단계 활성화(사용자 결정) 의도적 시험 변경: 1단계 데이터 자체는 키를 쓰지 않는다는 점은 C8 관문을 끈 사본으로 확인하고,
// 디스크 기본값(켬)에서는 2단계 대상 3사건에만 키가 있다.
test('C8S-3 [정적] 1단계 데이터는 사건에 키를 쓰지 않음 · 2단계(활성화) 대상에만 키', () => {
  const { C8_OFF } = require('./lib_c8_approved.js');
  const T0 = makeCtx({ patch: C8_OFF }), T = makeCtx();
  check('C8S-3a C8 관문을 끈 사본: EVENTS 어디에도 atFamiliaSiteOf 없음', !T0.G('JSON.stringify(EVENTS)').includes('atFamiliaSiteOf'));
  check('C8S-3b 디스크 기본값: 키를 가진 사건 = 듀얼 포션 · 깡총이 · 드롭 무기', J(T.G("EVENTS.filter(e => e.cond && 'atFamiliaSiteOf' in e.cond).map(e => e.id).sort()")) === J(['buy_dual_potion', 'buy_pyonkichi', 'craft_drop_weapon']));
});

R.finish('c8_sites_test');
