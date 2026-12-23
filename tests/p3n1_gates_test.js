// P3/N1 묶음 2 ~ 4 시험 — 사용자 승인 2026-12-03(DECISION_LOG v51, 요청서 P3N1_DECISION_REQUEST_r3 §2 · §3).
// 대상: C1-K 가(notFamiliaIn) · C9 가(지원 후보 본거지 필터, 관문 regionFilter) · C3 가 · C3-K 가(tavern 시설 조건 · local_tavern, 관문 localTavern)
//       · C4(lost_child 길드 시설 조건 · 라키아 경비대 선택지, 관문 lostChildLocal) · C1 가′ · C2 가(conscript 아레스 제외 · ares_mobilization, 관문 rakia)
//       · C6 가(고용 종료 효과, 관문 employEnd).
// 표기: [정적] 데이터 · 함수 검사. [합성] prep() 로 만든 상태(위치 · 소속 · 고용처를 시험이 정함)와 심사 결과 고정. 실제 생애 결과는 p1_verify · lifeDigest · 48k 에서 따로 본다.
// 관문은 격리 사본 소스의 P3N1_GATES 한 줄만 치환해서 켜고 끈다(2026-12-04 활성화 뒤 디스크 기본값은 모두 켬, 끈 상태는 gatePatch([]) 사본).
// 사용: node tests/p3n1_gates_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const { prep, forceOutcome } = require('./lib_f1_fixture');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);

// 관문 활성화(사용자 승인 2026-12-04 결정 카드 "2 · 3 · 4 모두 켜기", ChatGPT 1차 QA1b 확인 뒤): 디스크의 기본값은 5개 모두 true.
// 시험은 디스크(또는 F1_GAME_ROOT 변이 사본)의 관문 줄을 그대로 읽어 치환 대상으로 삼는다. 끈 상태 대조는 gatePatch([]) 로 만든다.
const GATE_RE = /const P3N1_GATES = \{[^}]*\};/g;
const GATE_SRC = require('fs').readFileSync(require('path').join(require('path').resolve(process.env.F1_GAME_ROOT || require('path').join(__dirname, '..')), 'script.js'), 'utf8');
const GATE_HITS = GATE_SRC.match(GATE_RE) || [];
if (GATE_HITS.length !== 1) throw new Error('관문 줄 1회 일치 아님: ' + GATE_HITS.length);
const GATE_LINE = GATE_HITS[0];
const ALL = ['regionFilter', 'localTavern', 'lostChildLocal', 'rakia', 'employEnd'];
const gatePatch = on => [['script.js', GATE_LINE, 'const P3N1_GATES = { ' + ALL.map(k => `${k}: ${on.includes(k)}`).join(', ') + ' };']];
const ctxOn = (on, extra = {}) => ({ ...extra, patch: gatePatch(on).concat(extra.patch || []) });
const prepOn = (on, opts = {}) => prep({ ...opts, ctx: ctxOn(on, opts.ctx || {}) });
const prepOff = (opts = {}) => prepOn([], opts);   // 관문 끈 대조(활성화 전 동작)
const setFamilia = (T, id) => T.G(id ? `S.familia = gachaData.familias.find(f => f.id === ${J(id)})` : 'S.familia = null');
const place = (T, { loc, res }) => { if (loc) T.G(`S.location = { regionId: ${J(loc)}, since: S.age }`); if (res) T.G(`S.residence = { regionId: ${J(res)}, since: S.age }`); };
const ev = (T, id) => T.G(`EVENTS.find(e => e.id === ${J(id)})`);
const visLabels = (T, id) => T.G(`visibleChoices(EVENTS.find(e => e.id === ${J(id)})).map(c => c.label)`);

// ── GON: 활성화 뒤 디스크 기본값 = 5개 모두 켬 · 반영됨 ──
test('GON [정적] 관문 기본값 켜짐(활성화 2026-12-04): 디스크의 관문 줄 · 반영 1회 · 새 사건 2개', () => {
  const T = makeCtx();
  check('GON-a 디스크의 P3N1_GATES 가 모두 true', J(T.G('P3N1_GATES')) === J({ regionFilter: true, localTavern: true, lostChildLocal: true, rakia: true, employEnd: true }), T.G('P3N1_GATES'));
  check('GON-b applyP3N1Gates 반영됨(p3n1Applied true)', T.G('p3n1Applied') === true);
  check('GON-c local_tavern · ares_mobilization 각 1개 · EVENT_AREA 등록', T.G("EVENTS.filter(e => e.id === 'local_tavern').length") === 1 && T.G("EVENTS.filter(e => e.id === 'ares_mobilization').length") === 1 && T.G("'local_tavern' in EVENT_AREA") && T.G("'ares_mobilization' in EVENT_AREA"));
  const T2 = makeCtx({ patch: gatePatch(ALL) });
  check('GON-d 디스크 기본값과 gatePatch(ALL) 사본의 EVENTS · EVENT_AREA 직렬화가 같음', T.G('JSON.stringify(EVENTS)') === T2.G('JSON.stringify(EVENTS)') && T.G('JSON.stringify(EVENT_AREA)') === T2.G('JSON.stringify(EVENT_AREA)'));
});

// ── G0: 관문을 모두 끈 사본 = 반영 전과 같다(활성화 전 동작 보존 · 되돌리기 가능) ──
test('G0 [정적] 관문 꺼짐(gatePatch([]) 사본): 관문 줄 · 반영 0 · EVENTS/EVENT_AREA 가 반영 호출을 지운 사본과 같음', () => {
  const T = makeCtx({ patch: gatePatch([]) });
  check('G0a 끈 사본의 P3N1_GATES 가 모두 false', J(T.G('P3N1_GATES')) === J({ regionFilter: false, localTavern: false, lostChildLocal: false, rakia: false, employEnd: false }), T.G('P3N1_GATES'));
  check('G0b applyP3N1Gates 미반영(p3n1Applied false)', T.G('p3n1Applied') === false);
  check('G0c local_tavern · ares_mobilization 없음', !ev(T, 'local_tavern') && !ev(T, 'ares_mobilization') && !T.G("'local_tavern' in EVENT_AREA") && !T.G("'ares_mobilization' in EVENT_AREA"));
  check('G0d tavern.cond 는 age 뿐 · conscript 에 notFamiliaIn 없음 · lost_child 선택지 2개 · 고용 종료 효과 0',
    J(Object.keys(ev(T, 'tavern').cond)) === J(['age']) && !('notFamiliaIn' in ev(T, 'conscript').cond) && ev(T, 'lost_child').choices.length === 2 && !ev(T, 'lost_child').choices[0].cond
    && T.G("EVENTS.every(e => e.choices.every(c => !(c.fx && 'leaveEmployer' in c.fx)))"));
  check('G0e recruitHomeExcluded() = [](어느 위치에서도)', ['orario', 'rakia', 'telskyura', 'unknown'].every(r => { T.G(`S = S || {}; globalThis.__keep = S.location; S.location = { regionId: ${J(r)}, since: 0 }`); const x = T.G('recruitHomeExcluded()'); return Array.isArray(x) && x.length === 0; }));
  const T2 = makeCtx({ patch: gatePatch([]).concat([['script.js', 'if (Object.values(P3N1_GATES).some(Boolean)) applyP3N1Gates();', '']]) });
  check('G0f EVENTS · EVENT_AREA 직렬화가 반영 호출을 지운 사본과 바이트 같음', T.G('JSON.stringify(EVENTS)') === T2.G('JSON.stringify(EVENTS)') && T.G('JSON.stringify(EVENT_AREA)') === T2.G('JSON.stringify(EVENT_AREA)'));
  check('G0g P3N1_DATA 는 동결(Object.isFrozen)', T.G('Object.isFrozen(P3N1_DATA)'));
});

// ── K: notFamiliaIn(C1-K 가) — 관문과 무관한 판정 키 ──
test('K [합성] notFamiliaIn: 무소속 참 · 목록 소속 거짓 · 다른 소속 참 · 탈퇴 뒤 참 · 선택지 조건 · 형식', () => {
  const { T } = prep();
  const m = c => T.G(`match(${J(c)})`), cm = c => T.G(`choiceMatch(${J(c)}, EVENTS[0])`);
  setFamilia(T, null); check('K1 무소속 → 참', m({ notFamiliaIn: ['ares'] }) === true);
  setFamilia(T, 'ares'); check('K2 ares 소속 → 거짓', m({ notFamiliaIn: ['ares'] }) === false);
  check('K2b 여러 id 중 하나라도 같으면 거짓', m({ notFamiliaIn: ['loki', 'ares'] }) === false);
  setFamilia(T, 'loki'); check('K3 다른 소속(loki) → 참', m({ notFamiliaIn: ['ares'] }) === true);
  setFamilia(T, 'ares'); setFamilia(T, null); check('K4 탈퇴(소속 null) 뒤 → 참', m({ notFamiliaIn: ['ares'] }) === true);
  setFamilia(T, 'ares');
  check('K5 familiaIn 과 반대(같은 상태에서 familiaIn 참 ↔ notFamiliaIn 거짓)', m({ familiaIn: ['ares'] }) === true && m({ notFamiliaIn: ['ares'] }) === false);
  check('K6 선택지 조건(choiceMatch)에서도 같은 판정', cm({ notFamiliaIn: ['ares'] }) === false && cm({ notFamiliaIn: ['loki'] }) === true);
  check('K7 MATCH_KEYS · CHOICE_COND_KEYS 에 1회씩', T.G("MATCH_KEYS.filter(k => k === 'notFamiliaIn').length") === 1 && T.G("CHOICE_COND_KEYS.filter(k => k === 'notFamiliaIn').length") === 1);
  check('K8 판정은 S 를 바꾸지 않음', (() => { const a = T.G('JSON.stringify(S)'); m({ notFamiliaIn: ['ares'] }); cm({ notFamiliaIn: ['ares'] }); return a === T.G('JSON.stringify(S)'); })());
});

// ── C9 가: 지원 후보 본거지 필터 ──
test('C9 [합성] regionFilter: 현재 위치 기준 제외 · astraea(본거지 null) 불제외 · 거주지 무관', () => {
  const { T } = prepOn(['regionFilter']);
  const ex = () => T.G('recruitHomeExcluded()').slice().sort();
  place(T, { loc: 'orario', res: 'orario' }); check('C9-1 위치 orario → ares · kali 제외', J(ex()) === J(['ares', 'kali']), ex());
  place(T, { loc: 'rakia', res: 'orario' }); check('C9-2 위치 rakia(거주 orario) → kali 만 제외(위치 기준)', J(ex()) === J(['kali']), ex());
  place(T, { loc: 'orario', res: 'rakia' }); check('C9-3 위치 orario(거주 rakia) → ares · kali 제외(거주지는 보지 않음)', J(ex()) === J(['ares', 'kali']), ex());
  place(T, { loc: 'telskyura', res: 'telskyura' }); check('C9-4 위치 telskyura → ares 만 제외', J(ex()) === J(['ares']), ex());
  check('C9-5 astraea 는 어느 위치에서도 제외되지 않음', ['orario', 'rakia', 'unknown'].every(r => { place(T, { loc: r }); return !ex().includes('astraea'); }));
  check('C9-6 FAMILIA_HOME 이 orario 인 파밀리아는 제외되지 않음', ['rakia', 'melen', 'unknown'].every(r => { place(T, { loc: r }); return ex().every(id => T.G(`FAMILIA_HOME[${J(id)}]`) !== 'orario'); }));
  const before = T.G('JSON.stringify([S.residence, S.location, S.residenceHistory, S.locationHistory])'); ex();
  check('C9-7 판정은 거주지 · 위치 · 이력을 바꾸지 않음', before === T.G('JSON.stringify([S.residence, S.location, S.residenceHistory, S.locationHistory])'));
});

test('C9 [합성] regionFilter: 실제 지원 경로(career_choice 모험자 지원)에서 오라리오 위치면 ares · kali 가 뽑히지 않음 · 거주지 불변', () => {
  const picked = { on: {}, off: {} };
  let resChanged = 0, joinedOn = 0;
  for (let seed = 1; seed <= 120; seed++) {
    for (const mode of ['on', 'off']) {
      const { T } = mode === 'on' ? prepOn(['regionFilter'], { age: 14, ctx: { seed } }) : prepOff({ age: 14, ctx: { seed } });
      place(T, { loc: 'orario', res: 'orario' });
      forceOutcome(T, 'accepted');
      const res0 = T.G('JSON.stringify(S.residence)');
      T.G("globalThis.__ch = EVENTS.find(e => e.id === 'career_choice').choices.find(c => c.label === '모험자 파밀리아에 들어간다'); apply(globalThis.__ch.fx);");
      const fid = T.G('S.familia && S.familia.id');
      if (fid) picked[mode][fid] = (picked[mode][fid] || 0) + 1;
      if (mode === 'on') { if (fid) joinedOn++; if (res0 !== T.G('JSON.stringify(S.residence)')) resChanged++; }
    }
  }
  check('C9-8 관문 켬: 120 시드 모두 입단 · ares · kali 0회', joinedOn === 120 && !picked.on.ares && !picked.on.kali, picked.on);
  check('C9-9 관문 끔(대조): 같은 경로에서 ares 또는 kali 가 1회 이상 뽑힘(필터가 실제로 후보를 바꿈)', (picked.off.ares || 0) + (picked.off.kali || 0) > 0, picked.off);
  check('C9-10 관문 켬: 입단 직후 거주지 불변(이주 제안은 기존 noteFamiliaJoined 규칙 그대로)', resChanged === 0, resChanged);
});

test('C9 [정적] 직접 스카웃 · 부모 소속 경로 불변: recruitHomeExcluded 는 applyRecruit 의 일반 지원 후보 한 곳에서만 쓰임', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'script.js'), 'utf8');
  const calls = src.split('recruitHomeExcluded()').length - 2;   // 정의 1곳을 뺀 호출 수
  const body = src.slice(src.indexOf('function applyRecruit(spec)'), src.indexOf('function recruitOkText('));
  const direct = body.slice(0, body.indexOf('if (!rollModeAllowed(mode))'));
  check('C9-11 호출 1곳(정의 제외) · applyRecruit 의 pickFamiliaCandidate exclude 안', calls === 1 && /pickFamiliaCandidate\(undefined, \{ exclude: recruitExcludedFamilias\(\)\.concat\(recruitHomeExcluded\(\)\) \}\)/.test(body), calls);
  check('C9-12 직접 경로(DIRECT_ROUTES) 블록에는 필터 없음', !direct.includes('recruitHomeExcluded') && direct.includes('rollFamilia(undefined, mode)'));
  const rf = src.slice(src.indexOf('function rollFamiliaBody('), src.indexOf('function rollFamiliaBody(') + 4000);
  check('C9-13 rollFamiliaBody(스카웃 · 부모 소속 경로)에는 필터 없음', !rf.includes('recruitHomeExcluded'));
});

// ── C3 가 · C3-K 가: tavern · local_tavern ──
test('C3 [합성] localTavern: tavern 은 오라리오(풍요의 여주인 시설)만 · local_tavern 은 나머지 위치 · 지역마다 정확히 하나', () => {
  const { T } = prepOn(['localTavern'], { age: 30 });
  const t = ev(T, 'tavern'), l = ev(T, 'local_tavern'), regions = T.G('REGION_IDS');
  check('C3-1 tavern.cond.atSiteOf = hostess · 나이 조건 그대로', t.cond.atSiteOf === 'hostess' && J(t.cond.age) === J([16, 70]));
  check('C3-2 local_tavern 이 tavern 바로 뒤', T.G("EVENTS.findIndex(e => e.id === 'local_tavern')") === T.G("EVENTS.findIndex(e => e.id === 'tavern')") + 1);
  check('C3-3 locationIn = 전체 지역 − orario(지역 목록이 바뀌면 실패해 갱신을 강제)', J([...l.cond.locationIn].sort()) === J(regions.filter(r => r !== 'orario').sort()), l.cond.locationIn);
  check('C3-4 선택지 · 가중치 · 나이 · EVENT_AREA 를 tavern 에서 복사(새 수치 없음) · 지문은 고유명 없음', J(l.choices) === J(t.choices) && l.w === t.w && J(l.cond.age) === J(t.cond.age)
    && J(T.G('EVENT_AREA.local_tavern')) === J(T.G('EVENT_AREA.tavern')) && !/풍요의 여주인/.test(l.text), l.text);
  check('C3-5 복사본은 원본과 다른 객체(한쪽을 바꿔도 다른 쪽 불변)', T.G("(() => { const a = EVENTS.find(e => e.id === 'tavern'), b = EVENTS.find(e => e.id === 'local_tavern'); return a.choices !== b.choices && a.choices[0] !== b.choices[0] && b.cond.locationIn !== P3N1_DATA.localTavernRegions; })()"));
  const rows = regions.map(r => { place(T, { loc: r }); return [r, T.G('match(EVENTS.find(e => e.id === "tavern").cond)'), T.G('match(EVENTS.find(e => e.id === "local_tavern").cond)')]; });
  check('C3-6 orario: tavern 만 · 그 밖: local_tavern 만(지역마다 정확히 하나)', rows.every(([r, a, b]) => r === 'orario' ? (a && !b) : (!a && b)), rows);
  place(T, { loc: 'rakia', res: 'orario' });
  check('C3-7 현재 위치 기준(거주 orario · 위치 rakia → local_tavern)', T.G('match(EVENTS.find(e => e.id === "local_tavern").cond)') === true && T.G('match(EVENTS.find(e => e.id === "tavern").cond)') === false);
  check('C3-8 두 번 반영해도 사건이 늘지 않음', T.G('applyP3N1Gates()') === false && T.G("EVENTS.filter(e => e.id === 'local_tavern').length") === 1);
});

// ── C4: lost_child ──
test('C4 [합성] lostChildLocal: 길드 선택지는 길드 시설 위치만 · 라키아 경비대 선택지 · 모든 지역에서 선택지 ≥ 1', () => {
  const { T } = prepOn(['lostChildLocal'], { age: 30 });
  const lc = ev(T, 'lost_child');
  check('C4-1 [0] 길드 선택지 cond = { atSiteOf: guild } · [2] 경비대 선택지(locationIn rakia) 추가', J(lc.choices[0].cond) === J({ atSiteOf: 'guild' }) && lc.choices.length === 3 && J(lc.choices[2].cond) === J({ locationIn: ['rakia'] }));
  const guild = '길드에 도움을 요청해 보호자를 찾는다', guard = '현지 경비대에 도움을 요청해 보호자를 찾는다', merch = '주변 상인들과 함께 아이를 찾는다';
  place(T, { loc: 'orario' }); const o = visLabels(T, 'lost_child');
  place(T, { loc: 'rakia' }); const r = visLabels(T, 'lost_child');
  place(T, { loc: 'melen' }); const m = visLabels(T, 'lost_child');
  check('C4-2 orario: 길드 · 상인(경비대 없음)', J(o) === J([guild, merch]), o);
  check('C4-3 rakia: 상인 · 경비대(길드 없음)', J(r) === J([merch, guard]), r);
  check('C4-4 melen: 상인만', J(m) === J([merch]), m);
  check('C4-5 모든 지역에서 보이는 선택지 ≥ 1(사건이 후보에서 빠지지 않음)', T.G('REGION_IDS').every(x => { place(T, { loc: x }); return visLabels(T, 'lost_child').length >= 1; }));
});

// ── C1 가′ · C2 가: 라키아 ──
test('C1/C2 [합성] rakia: 아레스 소속은 징집 제외 · ares_mobilization 조건 · 팔나판/비팔나판 선봉', () => {
  const { T } = prepOn(['rakia'], { age: 20 });
  const c = ev(T, 'conscript'), a = ev(T, 'ares_mobilization');
  check('C1-1 conscript.cond.notFamiliaIn = [ares] · 기존 조건 유지', J(c.cond.notFamiliaIn) === J(['ares']) && J(c.cond.residenceIn) === J(['rakia']) && J(c.cond.origin) === J(['rakia']));
  check('C2-1 ares_mobilization 이 soldier_patrol 바로 뒤 · EVENT_AREA 는 soldier_patrol 과 같음', T.G("EVENTS.findIndex(e => e.id === 'ares_mobilization')") === T.G("EVENTS.findIndex(e => e.id === 'soldier_patrol')") + 1 && J(T.G('EVENT_AREA.ares_mobilization')) === J(T.G('EVENT_AREA.soldier_patrol')));
  check('C2-2 승인 수치(w 18 · cool 3 · maxTimes 2 · p .55 · ok power 5 + feat 1(팔나판) · fail hp −25 · 보급 valis 300 · bond 1)',
    a.w === 18 && a.cool === 3 && a.maxTimes === 2 && a.choices[0].chance.p === 0.55 && J(a.choices[0].chance.ok.fx) === J({ power: 5, feat: 1 }) && J(a.choices[0].chance.fail.fx) === J({ hp: -25 })
    && J(a.choices[1].chance.ok.fx) === J({ power: 5 }) && J(a.choices[2].fx) === J({ valis: 300, bond: 1 }));
  // conscript 판정: 출신 · 거주 rakia, 달력 나이 20
  T.G("S.origin = gachaData.origins.find(o => o.id === 'rakia')"); place(T, { loc: 'rakia', res: 'rakia' });
  const mc = () => T.G('match(EVENTS.find(e => e.id === "conscript").cond)');
  const originOk = (() => { setFamilia(T, null); return mc(); })();
  check('C1-2 무소속 rakia 출신 · 거주 → conscript 참(대조)', originOk === true, T.G('S.origin'));
  setFamilia(T, 'ares'); check('C1-3 아레스 소속 → conscript 거짓', mc() === false);
  setFamilia(T, 'loki'); check('C1-4 다른 소속(loki) → conscript 참(기존과 같음)', mc() === true);
  // ares_mobilization 판정
  const ma = () => T.G('match(EVENTS.find(e => e.id === "ares_mobilization").cond)');
  setFamilia(T, 'ares'); T.G("setJob('soldier')"); place(T, { res: 'rakia' });
  check('C2-3 거주 rakia · 아레스 · 병사 → 참', ma() === true);
  setFamilia(T, 'loki'); check('C2-4 다른 소속 → 거짓', ma() === false);
  setFamilia(T, 'ares'); place(T, { res: 'orario' }); check('C2-5 거주 orario → 거짓(위치가 아니라 거주지 조건)', ma() === false);
  place(T, { res: 'rakia' }); T.G("setJob('merchant')"); check('C2-6 직업 병사 아님 → 거짓', ma() === false);
  T.G("setJob('soldier')"); T.G('S.bond = 50; S.hp = 26');   // 선봉 조건(사용자 결정 2026-12-04): bond ≥ 50 · hp ≥ 26 의 경계값
  T.G("S.flags = S.flags.filter(f => f !== 'falna').concat(['falna'])");
  const vf = T.G('visibleChoices(EVENTS.find(e => e.id === "ares_mobilization")).map(c => J2(c))'.replace('J2(c)', 'JSON.stringify(c.chance ? c.chance.ok.fx : c.fx)'));
  T.G("S.flags = S.flags.filter(f => f !== 'falna')");
  const vn = T.G('visibleChoices(EVENTS.find(e => e.id === "ares_mobilization")).map(c => JSON.stringify(c.chance ? c.chance.ok.fx : c.fx))');
  check('C2-7 팔나 있음: 선봉(feat 있음) · 보급만 보임', J(vf) === J([J({ power: 5, feat: 1 }), J({ valis: 300, bond: 1 })]), vf);
  check('C2-8 팔나 없음: 선봉(feat 없음) · 보급만 보임(P5 DF-6b)', J(vn) === J([J({ power: 5 }), J({ valis: 300, bond: 1 })]), vn);
  const visN = () => T.G('visibleChoices(EVENTS.find(e => e.id === "ares_mobilization")).length');
  T.G('S.bond = 49; S.hp = 90'); check('C2-9 비팔나판 인연도 49(기준 미만) · hp 충분: 선봉 숨김 · 보급만', visN() === 1);
  T.G("S.flags = S.flags.concat(['falna'])"); T.G('S.bond = 49; S.hp = 90'); check('C2-9b 팔나판 인연도 49 · hp 충분: 선봉 숨김 · 보급만(QA1 수정본 검수 수정 1)', visN() === 1);
  T.G('S.bond = 80; S.hp = 25'); check('C2-10b 팔나판 인연도 충분 · hp 25: 선봉 숨김', visN() === 1);
  T.G("S.flags = S.flags.filter(f => f !== 'falna')");
  T.G('S.bond = 80; S.hp = 25'); check('C2-10 인연도 충분 · hp 25: 선봉 숨김(실패 hp −25 로 이 사건에서 사망하지 않게)', visN() === 1);
  T.G('S.bond = 80; S.hp = 90'); check('C2-11 인연도 · hp 충분: 선봉(동료들의 부탁) · 보급', visN() === 2 && T.G('visibleChoices(EVENTS.find(e => e.id === "ares_mobilization"))[0].label') === '동료들의 부탁으로 선봉에 선다');
  check('C2-12 선봉 두 판 모두 min { bond: 50, hp: 26 }', J(T.G('EVENTS.find(e => e.id === "ares_mobilization").choices.slice(0, 2).map(c => c.cond.min)')) === J([{ bond: 50, hp: 26 }, { bond: 50, hp: 26 }]));
});

// ── QA1 차단 1(2026-12-04): 선봉 실패(hp −25)로 사망하지 않음 · 경계 hp 25/26 · 팔나/비팔나 · 실패 뒤 생애 계속 ──
test('C2F [합성] 선봉 실패 경계: hp 25 이하 숨김 · hp 26 실패 → hp 1 · 사망 없음 · 다음 해 진행', () => {
  for (const falna of [true, false]) {
    const tag = falna ? '팔나판' : '비팔나판';
    const { T } = prepOn(['rakia'], { age: 30 });
    setFamilia(T, 'ares'); T.G("setJob('soldier')"); place(T, { loc: 'rakia', res: 'rakia' });
    T.G(falna ? "S.flags = S.flags.filter(f => f !== 'falna').concat(['falna'])" : "S.flags = S.flags.filter(f => f !== 'falna')");
    const vis = () => T.G('visibleChoices(EVENTS.find(e => e.id === "ares_mobilization")).map(c => c.label)');
    for (const hp of [1, 10, 25]) { T.G(`S.bond = 90; S.hp = ${hp}`); check(`C2F-1 ${tag} hp ${hp}: 선봉 숨김(보급만)`, J(vis()) === J(['후방 보급을 맡는다']), vis()); }
    T.G('S.bond = 90; S.hp = 26');
    T.G("globalThis.__am = EVENTS.find(e => e.id === 'ares_mobilization'); showEvent(globalThis.__am);");
    const btn = T.buttons().find(b => b.textContent === '동료들의 부탁으로 선봉에 선다');
    check(`C2F-2 ${tag} hp 26: 화면에 선봉 버튼 있음`, !!btn, T.buttons().map(b => b.textContent));
    T.G('globalThis.__mr = Math.random; Math.random = () => 0.999');   // [합성] 성공 확률 상한 0.95 를 넘는 값 → 실패 확정
    btn.onclick();
    T.G('Math.random = globalThis.__mr');
    const st = T.G('({ hp: S.hp, cause: S.cause, log: S.logHistory.slice(-3).map(h => h.text) })');
    check(`C2F-3 ${tag} hp 26 실패: hp = 1 · 사인 없음 · 실패 문구 기록`, st.hp === 1 && !st.cause && st.log.some(t => t.includes('격전 속에서 크게 다쳤다.')), st);
    const age0 = T.G('S.age'); let g = 0;
    while (T.G('S.age') < age0 + 2 && !T.G('S.cause') && g++ < 50) { const u = T.buttons().filter(b => typeof b.onclick === 'function'); if (!u.length) break; u[u.length - 1].onclick(); }
    check(`C2F-4 ${tag}: 실패 뒤 생애가 이어져 2년 이상 진행(사망 아님)`, T.G('S.age') >= age0 + 2 || (T.G('S.cause') && !/격전 속에서/.test(T.G('S.cause'))), [age0, T.G('S.age'), T.G('S.cause')]);
  }
});

// ── C6 가: 고용 종료 ──
test('C6 [합성] employEnd: 고용처만 지우고 직업은 선택지 효과대로 · 연표 1줄 · 다른 상태 독립', () => {
  const targets = [['retire', 0], ['retire', 1], ['career_pivot', 1], ['career_pivot', 2]];
  { const { T } = prepOn(['employEnd']);
    check('C6-1 대상 4개 선택지에만 leaveEmployer: true', T.G("EVENTS.flatMap(e => e.choices.map((c, i) => [e.id, i, !!(c.fx && c.fx.leaveEmployer)])).filter(x => x[2]).map(x => x[0] + ':' + x[1]).join()") === targets.map(x => x.join(':')).join()); }
  for (const [id, k] of targets) {
    const { T } = prepOn(['employEnd'], { age: 50, job: 'merchant', employer: 'guild' });
    setFamilia(T, 'loki');
    const keep = () => T.G('JSON.stringify([S.familia && S.familia.id, S.falnaState, S.flags.includes("falna"), S.partner || null, S.relatives || null, S.application])');
    const k0 = keep(), n0 = T.G('S.logHistory.length');
    const fx = T.G(`JSON.stringify(EVENTS.find(e => e.id === ${J(id)}).choices[${k}].fx)`);
    T.G(`apply(EVENTS.find(e => e.id === ${J(id)}).choices[${k}].fx)`);
    const quit = T.G('S.logHistory.slice(' + n0 + ').filter(h => h.kind === "employer_quit")');
    const wantJob = JSON.parse(fx).job;
    check(`C6-2 ${id}[${k}]: 고용처 null · 직업 = 선택지 job(${wantJob}) · employer_quit 1줄 "길드의 일을 그만두었다."`,
      T.G('S.employer') === null && T.G('S.job') === wantJob && quit.length === 1 && quit[0].text === '길드의 일을 그만두었다.', [T.G('S.employer'), T.G('S.job'), quit]);
    check(`C6-3 ${id}[${k}]: 소속 · 팔나 · 연애 · 가족 · 지원 상태 불변`, k0 === keep());
  }
  { const { T } = prepOn(['employEnd'], { age: 50, job: 'merchant' });
    const n0 = T.G('S.logHistory.length'); T.G("apply(EVENTS.find(e => e.id === 'retire').choices[0].fx)");
    check('C6-4 고용처 없음: 연표 employer_quit 0 · 직업만 바뀜', T.G('S.logHistory.slice(' + n0 + ').filter(h => h.kind === "employer_quit").length') === 0 && T.G('S.job') === 'retired'); }
  { const { T } = prepOn(['employEnd'], { age: 50, job: 'merchant', employer: 'guild' });
    T.G("apply(EVENTS.find(e => e.id === 'career_pivot').choices[0].fx)");
    check('C6-5 대상 아닌 선택지(career_pivot[0] 직업 유지)는 고용처 유지', T.G('S.employer && S.employer.id') === 'guild'); }
  { const { T } = prepOff({ age: 50, job: 'merchant', employer: 'guild' });
    T.G("apply(EVENTS.find(e => e.id === 'retire').choices[0].fx)");
    check('C6-6 관문 끔(대조): retire[0] 뒤에도 고용처 유지(기존 동작)', T.G('S.employer && S.employer.id') === 'guild' && T.G('S.job') === 'retired'); }
  { const { T } = prep({ age: 50, job: 'merchant', employer: 'guild' });
    check('C6-7 setJob 은 고용처를 지우지 않음(직업 · 고용 독립, DI-3)', (T.G("setJob('retired')"), T.G('S.employer && S.employer.id') === 'guild')); }
});

// ── 관문 전부 켬: 생애 완주 · 불변식 표본([실제 진행]: startLife 부터 nextYear · 버튼 클릭 반복, 선택은 공용 드라이버) ──
const DRIVER = require('fs').readFileSync(require('path').join(__dirname, 'lib', 'driver_core.js'), 'utf8');
function runLife(T, guardMax = 6000) {
  T.G('startLife()'); let guard = 0;
  while (!T.S().cause && guard++ < guardMax) {
    const usable = T.buttons().filter(b => typeof b.onclick === 'function');
    if (!usable.length) break;
    T.ctx.__usable = usable;
    const pick = T.G('driverChoose(__usable, S.pendingFollowup)');
    if (!pick || !pick.button) break;
    pick.button.onclick();
  }
  return guard;
}
test('ALL [실제 진행] 관문 5개 모두 켬 · 시드 60개 생애 완주 · 사건 조건 형식 오류 0 · 오라리오 밖 tavern 0', () => {
  let done = 0, malformed = 0; const seen = {}, errs = [], badTavern = [];
  for (let seed = 1; seed <= 60; seed++) {
    const T = makeCtx(ctxOn(ALL, { seed, timers: 'sync' })); require('vm').runInContext(DRIVER, T.ctx);
    try { runLife(T); } catch (e) { errs.push(seed + ':' + String(e.message).slice(0, 100)); continue; }
    if (!T.S().cause) { errs.push(seed + ':미완주'); continue; }
    done++;
    malformed += T.G("followupDiagLog.filter(x => x.event === 'event_cond_malformed').length");
    for (const id of ['local_tavern', 'ares_mobilization', 'tavern', 'lost_child', 'conscript']) if (T.G(`S.done.includes(${J(id)}) || (S.eventCounts[${J(id)}] || 0) > 0`)) seen[id] = (seen[id] || 0) + 1;
    if (T.G("S.logHistory.some(h => /풍요의 여주인/.test(h.text || ''))") && !T.G("(S.locationHistory || []).some(h => h.regionId === 'orario')")) badTavern.push(seed);
  }
  check('ALL-1 60생애 예외 없이 끝까지 진행(cause 설정)', done === 60 && errs.length === 0, errs.slice(0, 3));
  check('ALL-2 사건 조건 형식 오류 진단 0', malformed === 0, malformed);
  check('ALL-3 오라리오에 한 번도 있지 않은 생애에 풍요의 여주인 문구 0', badTavern.length === 0, badTavern);
  console.log('INFO ALL 관측(사건을 1회 이상 본 생애 수): ' + J(seen));
});

// ── 실제 시뮬레이터 하네스(test_runner.js)에서 관문 켬: 48k 측정 1차(2026-12-03)에서 JSON.parse 복사본이 하네스의 다른 영역 프로토타입을 가져 사건 조건 형식 오류(event_cond_malformed)로
//    새 사건이 한 번도 나오지 않은 결함을 잡는 회귀 시험. 임시 사본의 관문 줄만 치환해 SIM_RUNS 소량으로 돌린다. ──
test('RUN [실제 진행 · 시뮬레이터 하네스] 관문 5개 켬 · test_runner 300생애 × 2시드: 불변식 통과 · 새 사건 발생 · 형식 오류 0', () => {
  const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
  const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p3n1run-'));
  try {
    const repo = path.join(__dirname, '..');   // 게임 파일은 root(변이 사본일 수 있음), 하네스(tests · test_runner.js)는 이 저장소에서 가져온다
    for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
    for (const f of ['tests', 'test_runner.js']) fs.cpSync(path.join(repo, f), path.join(dir, f), { recursive: true });
    const sp = path.join(dir, 'script.js'), src = fs.readFileSync(sp, 'utf8');
    check('RUN-0 임시 사본의 관문 줄 1회 일치', src.split(GATE_LINE).length - 1 === 1);
    fs.writeFileSync(sp, src.replace(GATE_LINE, gatePatch(ALL)[0][2]));
    for (const seed of ['777', '20261104']) {
      const r = spawnSync(process.execPath, [path.join(dir, 'test_runner.js')], { env: { ...process.env, SIM_RUNS: '300', SIM_SEED: seed, FORCE_COLOR: '0' }, encoding: 'utf8', maxBuffer: 64 << 20 });
      const o = r.stdout + r.stderr, line = k => (o.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')) || [])[1] || '';
      const never = line('neverFiredEvents').split(/[,\s]+/);
      check(`RUN-1 seed ${seed}: 종료 0 · 예외 0 · allInvariantsPassed true`, r.status === 0 && line('runtimeExceptions').trim() === '0' && line('allInvariantsPassed').trim() === 'true', [r.status, line('invariantFailures')]);
      check(`RUN-2 seed ${seed}: local_tavern · ares_mobilization 이 미발생 목록에 없음`, !never.includes('local_tavern') && !never.includes('ares_mobilization'), never);
      check(`RUN-3 seed ${seed}: event_cond_malformed 진단 0`, !/event_cond_malformed/.test(line('invariantFailures')), line('invariantFailures'));
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test('RUN-S [정적] applyP3N1Gates 는 JSON.parse 로 복사하지 않음(영역 안전 복사 p3n1Copy)', () => {
  const src = require('fs').readFileSync(require('path').join(process.env.F1_GAME_ROOT || require('path').join(__dirname, '..'), 'script.js'), 'utf8');
  const body = src.slice(src.indexOf('function applyP3N1Gates('), src.indexOf('if (Object.values(P3N1_GATES).some(Boolean)) applyP3N1Gates();'));
  check('RUN-S1 반영 함수 안에 JSON.parse 0 · copy = p3n1Copy', !/JSON\.parse/.test(body) && /copy = p3n1Copy/.test(body));
});

R.finish('p3n1_gates_test');
