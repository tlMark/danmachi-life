// #18 특별 진로 시험(설계 D-SPECIAL_CAREER_REQUEST_r1, 루카 카드 2026-12-13 "권장안 전부(A+B)": SC-1 A+B · SC-2 familiaRole 값 추가 · SC-3 대형 파밀리아 단장 막음 · SC-4 갈래 5개 · 관문 끈 채).
// 표기: [정적] 소스 검사. [합성] startLife() 뒤 상태를 맞추고 함수를 부른다(Mock DOM). [실제 경로] startLife → 버튼 click · nextYear 로 생애 끝까지(Mock DOM, 시드 고정, 켠 사본, 상태 주입 없음).
// 켠 동작은 격리 사본 패치로만 본다(디스크 기본값 = 모두 꺼짐). 조건 수치 · 갈래 이름은 게임 고유 규칙.
// 사용: node tests/sc18_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const GL = (JS.match(/const SC_GATES = \{[^}]*\};/g) || [])[0];
const gate = (o = {}) => { const t = `const SC_GATES = { officer: ${!!o.officer}, branch: ${!!o.branch} };`; return GL && GL !== t ? [['script.js', GL, t]] : []; };
const ON = gate({ officer: 1, branch: 1 }), OFF = gate({});
const BLK = (() => { const a = JS.indexOf('// ── #18 특별 진로'); const b = JS.indexOf('\n// ── ', a + 10); return a < 0 ? '' : JS.slice(a, b > a ? b : undefined); })();
const CODE = BLK.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
// 블록을 통째로 없앤 사본(최소 대체: 관문 꺼짐 · 출처 표 빈 객체) — 꺼짐 = 기능이 없는 것과 같음을 본다.
const NOBLK = BLK ? [['script.js', BLK, 'const SC_GATES = { officer: false, branch: false };\nconst SC_DATA = { memberRoles: [] };\nfunction scGradeEntries() { return {}; }\n']] : [];
const IDS = ['b4_sc_officer_offer', 'b4_sc_captain_offer', 'b4_sc_officer_duty', 'b4_sc_expedition_lead', 'b4_sc_branch_offer', 'b4_sc_branch_work'];
const CANON = ['벨', '아이즈', '헤스티아', '로키', '프레이야', '프레야', '릴리', '벨프', '미코토', '하루히메', '베이트', '핀', '리베리아', '가레스', '오타르', '에이나', '류', '시르', '헤르메스', '아폴론', '가네샤', '헤파이스토스', '츠바키', '미아흐', '나자', '소마', '자니스', '아스트레아', '아레스', '칼리', '아르가나', '바체'];
const life = (T, max = 600) => { for (let i = 0; i < max && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) bs[0].click(); else T.G('nextYear()'); } };
const fam = (T, id) => T.G('gachaData').familias.find(f => f.id === id);
function member(T, familiaId = 'ganesha', { job = 'adventurer', age = 25, joined = 15, level = 2, bond = 40 } = {}) {
  T.G('startLife()'); const s = T.S();
  s.age = age; s.chronologicalAge = age; s.phase = age; s.physicalAge = age;
  s.familia = fam(T, familiaId); s.familiaAt = joined;
  s.familiaHistory = [{ id: 1, familiaId, label: s.familia.label, joinedAt: joined, leftAt: null, leftReason: null, role: 'member', falnaAt: joined }];
  s.nextMembershipId = 2;
  s.flags = s.flags.filter(f => !['falna', 'adventurer', 'supporter'].includes(f)).concat(['falna']);
  T.G(`setJob(${JSON.stringify(job)})`);
  s.falnaHistory = [{ familiaId, at: joined, membershipIndex: 0 }]; s.level = level; s.levelHistory = [{ age: joined, kind: 'falna', from: 0, to: 1 }];
  s.falnaTransitions = []; s.conversionPending = null; s.currentEventId = null; s.bond = bond;
  s.falnaState = T.G('deriveFalnaState()'); s.falnaHolder = T.G('deriveFalnaHolder()');
  return s;
}
const answer = (T, flag) => { T.S().flags.push(flag); T.G('scYearly()'); };

test('SC-0 [정적] 관문 줄 · 블록 · 연결 · 금지 쓰기 · 원작 인물 없음', () => {
  // 2026-12-14 #18 활성화(루카 카드 "켜고 기준선 갱신(병합은 따로)", ChatGPT SC18 QA1 1차 통과 뒤) 의도적 시험 변경: 디스크 관문 = 모두 켬. 꺼짐 동작은 끈 사본(lib_sc18_gates.js SC18_OFF)으로 본다.
  check('SC-0a 디스크 관문 줄 = 모두 켬(1회)', GL === 'const SC_GATES = { officer: true, branch: true };' && JS.split('const SC_GATES =').length === 2, GL);
  check('SC-0b 블록 있음 · 블록 안에 Math 난수 없음(난수 0)', CODE.length > 3000 && !/Math\.random/.test(CODE));
  check('SC-0c 기존 함수 감싸기는 관문 켜짐일 때만(w3b4Yearly · b4EventText · b4SummaryLines)', /if \(SC_GATES\.officer \|\| SC_GATES\.branch\) \{\s*const y0 = w3b4Yearly, t0 = b4EventText, s0 = b4SummaryLines;/.test(BLK));
  check('SC-0d S.level · S.abil · S.talent · S.relations · S.job · S.familia · S.partner 쓰기 없음(팔나 · 능력치 · 레벨 · 직업 · 소속 · 연애 불변)', !/S\.(level|abil|talent|relations|job|familia|partner|family)\s*=[^=]/.test(CODE) && !/S\.(abil|relations)\b\s*\./.test(CODE.replace(/S\.abil &&/g, '')));
  const texts = BLK.match(/'[^']*[가-힣][^']*'|`[^`]*[가-힣][^`]*`/g) || [];
  const hit = CANON.filter(n => texts.some(t => new RegExp('(^|[^가-힣])' + n + '(은|는|이|가|을|를|과|와|의|에게|[^가-힣]|$)').test(t.slice(1, -1).replace(/헤파이스토스 (파밀리아|단원)/g, ''))));
  check('SC-0e 문구에 원작 인물 이름 없음(파밀리아 이름 표기 제외)', hit.length === 0, hit);
  check('SC-0f 던전 진입 판정: 꺼지면 앞 조건(role === member) 그대로, 켜면 memberRoles', /const canEnterDungeon2ii = .*\(\(\(openMembershipOf\(s\) \|\| \{\}\)\.role === 'member'\) \|\| \(SC_GATES\.officer && SC_DATA\.memberRoles\.includes/.test(JS));
  check('SC-0g 출처 표(#14)에 사건 6개를 더함(S14-3: 소스의 사건 id 전부)', /\.\.\.scGradeEntries\(\),/.test(JS));
});

test('SC-1 [꺼짐] 사건 없음 · 상태 없음 · 블록 없는 사본과 같음', () => {
  const T = makeCtx({ patch: OFF }); T.G('startLife()');
  check('SC-1a EVENTS 에 새 사건 없음(출처 표에는 게임 고유로 있음 — 소스 기준 표)', IDS.every(id => !T.G(`EVENTS.some(e => e.id === ${JSON.stringify(id)})`) && T.G(`TEXT_SOURCE_GRADES.events[${JSON.stringify(id)}][0]`) === 'original'));
  check('SC-1b member 조건 사건(전쟁유희 · 방임 · 서포터 원정)의 역할 목록 그대로 ["member"]', ['wargame', 'neglect', 'supporter_route'].every(id => T.G(`JSON.stringify(EVENTS.find(e => e.id === '${id}').cond.familiaRole)`) === '["member"]'));
  let same = 0;
  for (let seed = 1; seed <= 16; seed++) {
    const A = makeCtx({ seed, patch: OFF }), B = makeCtx({ seed, patch: NOBLK });
    for (const X of [A, B]) { X.G('startLife()'); life(X, 120); }
    if (A.calls() === B.calls() && snap(A.S()) === snap(B.S()) && A.dom() === B.dom()) same++;
  }
  check('SC-1c 16시드 120단계: 꺼짐 = 블록 없는 사본(난수 호출 수 · S 전체 · 화면)', same === 16, same);
  const T2 = makeCtx({ seed: 5, patch: OFF }); T2.G('startLife()'); life(T2, 600);
  check('SC-1d 꺼짐 한 생애 끝까지: scCareer 없음 · sc_ 표지 없음 · 역할은 member/protected 만', T2.S().scCareer === undefined && !T2.S().flags.some(f => /^sc_/.test(f)) && (T2.S().familiaHistory || []).every(m => ['member', 'protected'].includes(m.role)));
});

test('SC-2 [합성 · 켬] 사건 · 지역 · 던전 조건 · member 조건 확장', () => {
  const T = makeCtx({ patch: ON }); T.G('startLife()');
  check('SC-2a 6개 사건 모두 1회씩 · 출처 표에 게임 고유로 있음', IDS.every(id => T.G(`EVENTS.filter(e => e.id === ${JSON.stringify(id)}).length`) === 1 && T.G(`TEXT_SOURCE_GRADES.events[${JSON.stringify(id)}][0]`) === 'original'));
  const dun = T.G(`EVENTS.filter(e => /^b4_sc_/.test(e.id) && (EVENT_AREA[e.id] || []).includes('dungeon')).map(e => ({ id: e.id, job: e.cond.job, ce: e.cond.canEnterDungeon, dr: e.cond.dungeonReach }))`);
  check('SC-2b 던전 사건은 원정 지휘 1개 · 모험자 · 던전 진입 · dungeonReach 조건(비모험자 노출 없음)', dun.length === 1 && dun[0].id === 'b4_sc_expedition_lead' && JSON.stringify(dun[0].job) === '["adventurer"]' && dun[0].ce === true && dun[0].dr === true, dun);
  check('SC-2c 지상 사건에 dungeonReach 없음(P4 계약)', T.G(`EVENTS.filter(e => /^b4_sc_/.test(e.id) && !(EVENT_AREA[e.id] || []).includes('dungeon') && 'dungeonReach' in e.cond).length`) === 0);
  check('SC-2d member 조건 사건은 간부 · 단장도 포함', ['wargame', 'neglect', 'supporter_route'].every(id => T.G(`JSON.stringify(EVENTS.find(e => e.id === '${id}').cond.familiaRole)`) === '["member","officer","captain"]'));
  check('SC-2e 간부 · 단장 사건은 모험자 직업 조건', ['b4_sc_officer_offer', 'b4_sc_captain_offer', 'b4_sc_officer_duty'].every(id => T.G(`JSON.stringify(EVENTS.find(e => e.id === '${id}').cond.job)`) === '["adventurer"]'));
});

test('SC-3 [합성 · 켬] 간부 제안 · 수락 · 던전 진입 · 상태 독립', () => {
  const T = makeCtx({ patch: ON }); const s = member(T, 'ganesha');
  const before = JSON.stringify({ job: s.job, lv: s.level, abil: s.abil, falna: s.falnaState, fh: s.falnaHistory, rel: s.relations, partner: s.partner || null, talent: s.talent, fam: s.familia.id });
  T.G('scYearly()');
  check('SC-3a 조건 충족(Lv.2 · 근속 10년 · 인연 40) → 간부 제안 표지', s.flags.includes('sc_off_ready') && s.scCareer.offer && s.scCareer.offer.kind === 'officer');
  answer(T, 'sc_off_yes');
  const m = s.familiaHistory[0];
  check('SC-3b 수락 → 열린 소속 역할 officer · roleAt · 기록 · 제안 표지 지움', m.role === 'officer' && m.roleAt === 25 && s.scCareer.history.length === 1 && !s.flags.some(f => /^sc_(off|cap)_/.test(f)) && s.scCareer.offer === null);
  check('SC-3c currentFamiliaRole = officer · 던전 진입 판정 유지 · 간부 사건 표지', T.G('currentFamiliaRole()') === 'officer' && T.G('canEnterDungeon2ii()') === true && s.flags.includes('sc_officer'));
  const after = JSON.stringify({ job: s.job, lv: s.level, abil: s.abil, falna: s.falnaState, fh: s.falnaHistory, rel: s.relations, partner: s.partner || null, talent: s.talent, fam: s.familia.id });
  check('SC-3d 직업 · 레벨 · 능력치 · 팔나 · 가족 · 연애 · 재능 · 소속 불변', before === after);
  T.G('scYearly()');
  check('SC-3e 같은 소속에서 간부 제안은 다시 오지 않음', !s.flags.includes('sc_off_ready'));
  const T2 = makeCtx({ patch: ON }); const s2 = member(T2, 'ganesha', { level: 1 }); T2.G('scYearly()');
  const T3 = makeCtx({ patch: ON }); const s3 = member(T3, 'ganesha', { joined: 23 }); T3.G('scYearly()');
  const T4 = makeCtx({ patch: ON }); const s4 = member(T4, 'ganesha', { bond: 10 }); T4.G('scYearly()');
  const T5 = makeCtx({ patch: ON }); const s5 = member(T5, 'ganesha', { job: 'blacksmith' }); T5.G('scYearly()');
  check('SC-3f 레벨 1 · 근속 2년 · 인연 10 · 비모험자는 제안 없음', [s2, s3, s4, s5].every(x => !x.flags.includes('sc_off_ready')));
  const T6 = makeCtx({ patch: ON }); const s6 = member(T6, 'ganesha'); T6.G('scYearly()'); answer(T6, 'sc_off_no');
  check('SC-3g 사양 → 역할 member 유지 · 다시 묻지 않음', s6.familiaHistory[0].role === 'member' && s6.scCareer.offAsked.includes(1) && (T6.G('scYearly()'), !s6.flags.includes('sc_off_ready')));
});

test('SC-4 [합성 · 켬] 단장 · 대형 파밀리아 막음 · 소속 바뀌면 역할 초기화', () => {
  const T = makeCtx({ patch: ON }); const s = member(T, 'hermes', { level: 3 }); T.G('scYearly()'); answer(T, 'sc_off_yes');
  s.age = 30; s.chronologicalAge = 30; s.phase = 30; s.physicalAge = 30; T.G('scYearly()');
  check('SC-4a 간부 5년 · Lv.3 · 중소 파밀리아 → 단장 제안', s.flags.includes('sc_cap_ready') && s.scCareer.offer.kind === 'captain');
  answer(T, 'sc_cap_yes');
  check('SC-4b 수락 → captain · 단장 표지 유지(sc_officer)', s.familiaHistory[0].role === 'captain' && T.G('currentFamiliaRole()') === 'captain' && s.flags.includes('sc_officer') && T.G('canEnterDungeon2ii()') === true);
  check('SC-4b0 단장 사건 본문 조사(단장으로서)', T.G("b4EventText(EVENTS.find(e => e.id === 'b4_sc_officer_duty'))") === '단장으로서 신참 단원들의 훈련을 맡았다.');
  const big = T.G('SC_DATA.noCaptain.slice()');
  const blocked = big.map(fid => { const X = makeCtx({ patch: ON }); const x = member(X, fid, { level: 5 }); X.G('scYearly()'); answer(X, 'sc_off_yes'); x.age = 40; x.chronologicalAge = 40; x.phase = 40; x.physicalAge = 40; X.G('scYearly()'); return [fid, x.familiaHistory[0].role, x.flags.includes('sc_cap_ready')]; });
  check('SC-4c 대형 파밀리아 5곳(로키 · 프레야 · 가네샤 · 헤파이스토스 · 아레스)은 간부까지만(SC-3)', big.length === 5 && blocked.every(b => b[1] === 'officer' && !b[2]), blocked);
  const T2 = makeCtx({ patch: ON }); const s2 = member(T2, 'hermes'); T2.G('scYearly()'); answer(T2, 'sc_off_yes');
  T2.G('leaveFamilia()');
  check('SC-4d 탈퇴 → 소속 닫힘 · 역할은 닫힌 소속 기록에만 남음 · 표지 지움', s2.familia === null && s2.familiaHistory[0].role === 'officer' && s2.familiaHistory[0].leftAt === 25 && (T2.G('scYearly()'), !s2.flags.includes('sc_officer')));
  const T3 = makeCtx({ patch: ON }); const s3 = member(T3, 'hermes'); T3.G('scYearly()');
  s3.familiaHistory[0].leftAt = 25; s3.familiaHistory.push({ id: 2, familiaId: 'astraea', label: 'a', joinedAt: 25, leftAt: null, role: 'member', falnaAt: 25 }); s3.familia = fam(T3, 'astraea');
  T3.G('scYearly()');
  check('SC-4e 제안 대기 중 소속이 바뀌면 제안 사라짐(새 소속은 근속 0)', s3.scCareer.offer === null && !s3.flags.includes('sc_off_ready'));
});

test('SC-5 [합성 · 켬] 직업 특별 갈래 5개 · 조건 · 전직하면 끝', () => {
  const setup = (job, { years = 12, rank = 2, fam: f = null, loc = 'orario', valis = 0, bond = 0, dev = [] } = {}) => {
    const T = makeCtx({ patch: ON }); T.G('startLife()'); const s = T.S();
    s.age = 40; s.chronologicalAge = 40; s.phase = 40; s.physicalAge = 40; T.G(`setJob(${JSON.stringify(job)})`); s.jobSince = 40 - years;
    s.b4JobRank = { job, since: s.jobSince, rank, asked: rank, offer: null }; s.valis = valis; s.bond = bond; s.devAbilities = dev.map(id => ({ id, rank: 'I' }));
    s.location = Object.assign({}, s.location || {}, { regionId: loc }); if (f) s.familia = fam(T, f);
    T.G('scYearly()'); return [T, s];
  };
  const cases = [['blacksmith', { fam: 'hephaestus' }, true], ['blacksmith', {}, false], ['healer', { bond: 60 }, true], ['healer', { dev: ['mixing'] }, true], ['healer', { bond: 10 }, false],
    ['guild_staff', {}, true], ['guild_staff', { loc: 'rakia' }, false], ['merchant', { valis: 12000 }, true], ['merchant', { valis: 5000 }, false], ['waitstaff', { valis: 6000 }, true], ['waitstaff', { valis: 6000, loc: 'melen' }, false],
    ['merchant', { valis: 12000, rank: 1 }, false], ['merchant', { valis: 12000, years: 9 }, false], ['farmer', { valis: 99999 }, false], ['soldier', { valis: 99999 }, false]];
  const bad = cases.map(([job, o, want]) => { const [, s] = setup(job, o); return [job, o, want, s.flags.includes('sc_br_ready')]; }).filter(x => x[2] !== x[3]);
  check('SC-5a 갈래 조건 15사례(직업 5개 · 직급 마지막 · 근속 10년 · 소속/위치/발리스/인연/조합)', bad.length === 0, bad);
  const [T, s] = setup('merchant', { valis: 12000 }); answer(T, 'sc_br_yes');
  check('SC-5b 수락 → 갈래 기록(상회 주인) · 갈래 사건 표지', s.scCareer.branch && s.scCareer.branch.id === 'trading_house' && s.flags.includes('sc_branch') && !s.flags.includes('sc_br_ready'));
  check('SC-5c 요약 줄에 특별 진로', T.G('b4SummaryLines(S)').some(l => /^특별 진로: 상회 주인\(40세~\)$/.test(l)));
  T.G('setJob("farmer")'); s.jobSince = 41; s.age = 41; T.G('scYearly()');
  check('SC-5d 전직 → 갈래 끝(endedAt) · 표지 지움 · 같은 직업 경력 아니면 다시 묻지 않음', s.scCareer.branch === null && s.scCareer.history[0].endedAt === 41 && !s.flags.includes('sc_branch') && !s.flags.includes('sc_br_ready'));
  const [T2, s2] = setup('guild_staff'); answer(T2, 'sc_br_no'); T2.G('scYearly()');
  check('SC-5e 사양 → 갈래 없음 · 같은 경력에서 다시 묻지 않음', s2.scCareer.branch === null && !s2.flags.includes('sc_br_ready'));
  const [T3, s3] = setup('blacksmith', { fam: 'hephaestus' });
  const before = JSON.stringify({ fam: s3.familia.id, fh: s3.familiaHistory, falna: s3.falnaState, lv: s3.level, abil: s3.abil, rel: s3.relations });
  answer(T3, 'sc_br_yes');
  check('SC-5f 갈래는 직업 · 소속 · 팔나 · 레벨 · 능력치 · 가족과 독립', JSON.stringify({ fam: s3.familia.id, fh: s3.familiaHistory, falna: s3.falnaState, lv: s3.level, abil: s3.abil, rel: s3.relations }) === before && s3.job === 'blacksmith');
  check('SC-5g 갈래 사건 본문(받침에 맞는 조사: 장인으로서)', T3.G("b4EventText(EVENTS.find(e => e.id === 'b4_sc_branch_work'))") === '바벨 매장 출품 장인으로서 바벨 매장에 낼 작품을 벼렸다.', T3.G("b4EventText(EVENTS.find(e => e.id === 'b4_sc_branch_work'))"));
  const [T4] = setup('guild_staff'); T4.G("S.scCareer.branch = { id: 'advisor', job: 'guild_staff', since: S.jobSince, at: 40 }");
  check('SC-5h 갈래 사건 본문(받침 없음: 어드바이저로서) · 간부 사건 본문(간부로서 / 단장으로서)', T4.G("b4EventText(EVENTS.find(e => e.id === 'b4_sc_branch_work'))") === '모험자 어드바이저로서 담당 모험자의 던전 계획을 함께 점검했다.', T4.G("b4EventText(EVENTS.find(e => e.id === 'b4_sc_branch_work'))"));
});

test('SC-6 [실제 경로 · 켬] 상태 주입 없이 생애 끝까지 — 간부 · 갈래가 실제로 생기고 불변식이 지켜짐', () => {
  let officer = 0, captain = 0, branch = 0, lives = 0; const bad = [];
  for (let seed = 1; seed <= 160 && (officer < 1 || branch < 1 || lives < 60); seed++) {
    const T = makeCtx({ seed, patch: ON }); T.G('startLife()'); life(T, 900); const s = T.S(); lives++;
    for (const m of s.familiaHistory || []) {
      if (m.role === 'officer') officer++; if (m.role === 'captain') captain++;
      if ((m.role === 'officer' || m.role === 'captain') && m.falnaAt == null && !m.falnaAlreadyHeld) bad.push([seed, 'role_without_falna']);
      if (m.role === 'captain' && T.G('SC_DATA.noCaptain').includes(m.familiaId)) bad.push([seed, 'captain_in_big', m.familiaId]);
    }
    const st = s.scCareer; if (st) branch += st.history.filter(h => h.kind === 'branch').length;
    const lg = (s.logHistory || []).map(x => x.text || '');
    if (!s.familia && s.flags.includes('sc_officer')) bad.push([seed, 'officer_flag_without_familia']);
    if (s.job !== 'adventurer' && lg.some(t => /원정의 한 부대를 이끌게/.test(t)) && !(s.jobHistory || []).some(j => j && j.job === 'adventurer') && !lg.some(t => /모험자/.test(t))) bad.push([seed, 'non_adventurer_lead']);
  }
  check(`SC-6a 실제 생애 ${lives}개: 간부 ${officer} · 단장 ${captain} · 갈래 ${branch} — 간부 ≥ 1 · 갈래 ≥ 1`, officer >= 1 && branch >= 1, { officer, captain, branch, lives });
  check('SC-6b 간부 · 단장은 팔나 받은 소속만 · 대형 파밀리아 단장 없음 · 무소속에 간부 표지 없음', bad.length === 0, bad);
});

R.finish('sc18_test');
