// #18 QA1 시험(ChatGPT SC18 1차 보류 2 · 3 · 4항, 2026-12-14): 역할 상태 모델 · roleErrors 판정 · 던전 노출.
// 표기: [정적] 소스 검사 · [합성] startLife() 뒤 상태를 맞추고 함수를 부름(Mock DOM) · [실제 경로] 상태 주입 없이 버튼 click · nextYear 로 생애 끝까지(켠 사본, 시드 고정).
// 켠 동작은 격리 사본 패치로만 본다(디스크 관문은 꺼짐). 사용: node tests/sc18_qa1_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const JS = read('script.js');
const GL = (JS.match(/const SC_GATES = \{[^}]*\};/g) || [])[0];
const ON = GL && GL !== 'const SC_GATES = { officer: true, branch: true };' ? [['script.js', GL, 'const SC_GATES = { officer: true, branch: true };']] : [];
const fam = (T, id) => T.G('gachaData').familias.find(f => f.id === id);
const setAge = (s, a) => { s.age = a; s.chronologicalAge = a; s.phase = a; s.physicalAge = a; };
const life = (T, max = 900) => { for (let i = 0; i < max && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) bs[0].click(); else T.G('nextYear()'); } };
// 열린 소속 하나(필요하면 앞에 닫힌 소속)를 가진 모험자 · 팔나 active 상태
function setup(T, { familiaId = 'hermes', job = 'adventurer', age = 25, joined = 15, level = 3, bond = 40, closed = null, falna = true } = {}) {
  T.G('startLife()'); const s = T.S(); setAge(s, age);
  s.familiaHistory = []; let id = 1;
  if (closed) s.familiaHistory.push(Object.assign({ id: id++, label: 'c', leftReason: 'left', falnaAt: closed.joinedAt }, closed));
  s.familia = fam(T, familiaId); s.familiaAt = joined;
  s.familiaHistory.push({ id: id++, familiaId, label: s.familia.label, joinedAt: joined, leftAt: null, leftReason: null, role: falna ? 'member' : 'protected', falnaAt: falna ? joined : null });
  s.nextMembershipId = id;
  s.flags = s.flags.filter(f => !['falna', 'adventurer', 'supporter'].includes(f)).concat(falna ? ['falna'] : []);
  T.G(`setJob(${JSON.stringify(job)})`);
  s.falnaHistory = falna ? [{ familiaId, at: joined, membershipIndex: s.familiaHistory.length - 1 }] : []; s.level = falna ? level : 0; s.bond = bond;
  s.falnaTransitions = []; s.conversionPending = null; s.currentEventId = null;
  s.falnaState = T.G('deriveFalnaState()'); s.falnaHolder = T.G('deriveFalnaHolder()');
  return s;
}
const promote = (T, kind) => { const s = T.S(); T.G('scYearly()'); if (!s.flags.includes(kind === 'officer' ? 'sc_off_ready' : 'sc_cap_ready')) return false; s.flags.push(kind === 'officer' ? 'sc_off_yes' : 'sc_cap_yes'); T.G('scYearly()'); return true; };

test('Q2 [합성] 역할은 열린 소속 기록에만 · 탈퇴 · 이적 · 근속 계산', () => {
  const T = makeCtx({ patch: ON }); const s = setup(T, { closed: { familiaId: 'astraea', joinedAt: 10, leftAt: 14, role: 'member' } });
  const before = JSON.stringify(s.familiaHistory[0]);
  check('Q2-1 간부 승급은 열린 소속(id 2)에만 반영 · 닫힌 소속(id 1) 기록 불변', promote(T, 'officer') && s.familiaHistory[1].role === 'officer' && s.familiaHistory[1].roleAt === 25 && JSON.stringify(s.familiaHistory[0]) === before);
  T.G('leaveFamilia()');
  check('Q2-2 탈퇴 → 소속 닫힘 · 닫힌 기록의 역할 officer 보존 · 현재 역할 없음 · 간부 표지 지움', s.familia === null && s.familiaHistory[1].leftAt === 25 && s.familiaHistory[1].role === 'officer' && T.G('currentFamiliaRole()') === null && (T.G('scYearly()'), !s.flags.includes('sc_officer')));
  // 새 소속(실제 함수 openMembership 으로 엶)
  setAge(s, 27); s.familia = fam(T, 'takemikazuchi'); T.G('openMembership()');
  const m3 = s.familiaHistory[2];
  check('Q2-3 이적: 새 소속 기록은 역할 값 없이 열림(입단 경로가 member/protected 를 정함) → member 로 맞춘 뒤 currentFamiliaRole = member · 이전 officer 가 전파되지 않음', m3 && m3.familiaId === 'takemikazuchi' && m3.role === undefined && (m3.role = 'member', T.G('currentFamiliaRole()') === 'member') && s.familiaHistory[1].role === 'officer');
  T.G('scYearly()');
  check('Q2-4 이적 직후: 간부 표지 없음 · 간부 제안 없음(새 소속 근속 0년 — joinedAt 27 기준)', !s.flags.includes('sc_officer') && !s.flags.includes('sc_off_ready'));
  setAge(s, 31); T.G('scYearly()');
  check('Q2-5 새 소속 근속 4년(31세) → 간부 제안 다시 가능(닫힌 소속의 사양 · 수락 기록과 별개)', s.flags.includes('sc_off_ready') && s.scCareer.offer.mid === m3.id);
  // roleAt 과 근속: 단장은 roleAt 기준 5년
  const T2 = makeCtx({ patch: ON }); const s2 = setup(T2, { joined: 15, age: 25 }); promote(T2, 'officer');
  setAge(s2, 29); T2.G('scYearly()'); const at29 = s2.flags.includes('sc_cap_ready');
  setAge(s2, 30); T2.G('scYearly()'); const at30 = s2.flags.includes('sc_cap_ready');
  check('Q2-6 단장 제안은 간부 roleAt(25) 기준 5년: 29세 없음 · 30세 있음(입단 기준 15년과 무관)', !at29 && at30, { at29, at30 });
  const T3 = makeCtx({ patch: ON }); const s3 = setup(T3, { joined: 22, age: 25 }); T3.G('scYearly()'); const a25 = s3.flags.includes('sc_off_ready'); setAge(s3, 26); T3.G('scYearly()');
  check('Q2-7 간부 제안은 열린 소속 joinedAt 기준 4년: 입단 22 → 25세 없음 · 26세 있음', !a25 && s3.flags.includes('sc_off_ready'));
  check('Q2-8 summary 는 닫힌 소속의 역할도 이력으로 표시(판정과 구분: 판정은 열린 소속만)', T.G('b4SummaryLines(S)').some(l => /^파밀리아 역할: .*간부\(25세~\)/.test(l)));
});

test('Q2s [정적] member 판정 지점 전수 검색(script · events · data · core · index.html)', () => {
  const files = ['script.js', 'events.js', 'data.js', 'index.html', ...fs.readdirSync(path.join(ROOT, 'core')).map(f => 'core/' + f)];
  const hits = [];
  for (const f of files) (f === 'script.js' ? require('./lib_pt3e_approved.js').pt3eBlank(ROOT, read(f)) : read(f)).split('\n').forEach((l, i) => { const code = l.replace(/\/\/.*$/, ''); if (/['"]member['"]|familiaRole\s*:|\.role\s*(===|!==|==|!=)|currentFamiliaRole\(|canEnterDungeon2ii\(/.test(code)) hits.push(`${f}:${i + 1}`); });
  console.log('INFO member 판정 지점 ' + hits.length + '곳: ' + hits.join(' '));
  // 2026-12-24 PT3-E 학구 진로(관문 꺼짐): SHA 확인한 블록은 빈 줄로 바꿔 세고, 블록 안의 호출은 pt3e_test PT3E-8 이 본다(의도적 시험 변경)
  // 분류: 대입(입단 · 팔나 수락/거절) · 판정(조건 키 · 던전) · #18 블록. 판정 지점은 아래 다섯 종류뿐이어야 한다.
  const judge = hits.filter(h => /^events\.js/.test(h) || /^script\.js:(461|690)$/.test(h));
  check('Q2s-1 events.js 의 familiaRole 조건은 wargame · neglect · supporter_route 3곳뿐(모두 [\'member\'] — 켜면 확장)', read('events.js').split('\n').filter(l => /familiaRole\s*:/.test(l)).map(l => (l.match(/id: '([a-z_]+)'/) || [])[1]).join() === 'wargame,neglect,supporter_route');
  check('Q2s-2 script.js 의 역할 판정은 조건 키(currentFamiliaRole, 461) · canEnterDungeon2ii(690) · 그 위임(691) · currentFamiliaRole 정의(675) · 대입 4곳 · #18 블록 안뿐', hits.filter(h => /^script\.js/.test(h)).every(h => { const n = +h.split(':')[1]; return [461, 675, 690, 691, 1209, 1613, 1680, 1687].includes(n) || (JS.slice(0, JS.indexOf('// ── #18')).split('\n').length < n && n < JS.slice(0, JS.indexOf('// ── U2 상태 패널')).split('\n').length); }), hits.filter(h => /^script\.js/.test(h)));
  check('Q2s-3 core/ · data.js · index.html 에 역할 판정 없음', hits.every(h => /^(script|events)\.js/.test(h)), hits);
  check('Q2s-4 대입 지점(1209 · 1613 · 1680 · 1687)은 새 소속 열기 · 팔나 거절/요청 때뿐 — 간부/단장을 member 로 되돌리는 경로 없음', [1209, 1613].every(n => /role: 'member'|mem\.role = \(S\.falnaAt/.test(JS.split('\n')[n - 1])) && /falna_declined|protected/.test(JS.split('\n')[1679]) && /mem\.role = 'member'/.test(JS.split('\n')[1686]) && JS.split('\n').slice(1675, 1688).join('\n').includes("kind === 'request'"), judge);
});

test('Q3 [합성] roleErrors 판정(scRoleProblems): 정상 승급만 허용 · 잘못된 상태는 모두 검출', () => {
  const T = makeCtx({ patch: ON }); const s = setup(T); promote(T, 'officer'); setAge(s, 30); promote(T, 'captain');
  const m = s.familiaHistory[0];
  check('Q3-1 실제 함수로 승급한 단장(간부 25 → 단장 30) = 문제 없음', m.role === 'captain' && T.G('scRoleProblems(S, S.familiaHistory[0])').length === 0, T.G('scRoleProblems(S, S.familiaHistory[0])'));
  const cases = [
    ['팔나 없는 간부', x => { x.role = 'officer'; x.roleAt = 20; x.falnaAt = null; x.falnaAlreadyHeld = false; }, 'no_falna'],
    ['roleAt 없는 간부', x => { x.role = 'officer'; delete x.roleAt; }, 'no_roleAt'],
    ['입단 전 roleAt', x => { x.role = 'officer'; x.roleAt = 10; }, 'roleAt_before_join'],
    ['탈퇴 뒤 roleAt', x => { x.role = 'officer'; x.roleAt = 25; x.leftAt = 20; }, 'roleAt_after_leave'],
    ['승급 기록 없는 간부(직접 대입)', x => { x.role = 'officer'; x.roleAt = 26; }, 'no_history'],
    ['대형 파밀리아 단장', x => { x.role = 'captain'; x.roleAt = 30; x.familiaId = 'loki'; }, 'captain_in_big'],
    ['간부 이력 없는 단장', x => { x.role = 'captain'; x.roleAt = 31; x.familiaId = 'astraea'; }, 'captain_without_officer'],
    ['알 수 없는 역할', x => { x.role = 'boss'; }, 'unknown_role:boss']];
  const miss = [];
  for (const [name, mut, want] of cases) { const X = makeCtx({ patch: ON }); const xs = setup(X); promote(X, 'officer'); const mm = xs.familiaHistory[0]; mut(mm); const got = X.G('scRoleProblems(S, S.familiaHistory[0])'); if (!got.includes(want)) miss.push([name, want, got]); }
  check(`Q3-2 잘못된 상태 ${cases.length}종 모두 해당 문제로 검출`, miss.length === 0, miss);
  check('Q3-3 member · protected 는 문제 없음(기존 규칙 그대로)', ['member', 'protected'].every(r => { const X = makeCtx({ patch: ON }); setup(X); X.S().familiaHistory[0].role = r; return X.G('scRoleProblems(S, S.familiaHistory[0])').length === 0; }));
  const tr = read('test_runner.js'), mr = read('measure/measure_runner.js');
  const line = "if (m.role !== 'member' && m.role !== 'protected' && !(typeof scRoleProblems === 'function' && scRoleProblems(S, m).length === 0)) V.roleErrors += 1;";
  check('Q3-4 test_runner · measure_runner roleErrors 가 scRoleProblems 로 판정(각 1회) · roleErrors 는 allInvariantsPassed 에 포함', tr.split(line).length === 2 && mr.split(line).length === 2 && /results\.v177\.roleErrors === 0/.test(tr));
});

test('Q4 [합성] 던전 노출 4경로 × 상태', () => {
  const rows = [];
  const states = [
    ['모험자 · 팔나 active · 간부', { job: 'adventurer' }, true, x => promote(x, 'officer')],
    ['비모험자(대장장이) · 팔나 active · 간부 역할 직접 부여', { job: 'blacksmith' }, false, x => { const m = x.S().familiaHistory[0]; m.role = 'officer'; m.roleAt = 25; x.S().flags.push('sc_officer'); }],
    ['모험자 · 팔나 없음(protected) · 간부 표지 직접 부여', { job: 'adventurer', falna: false }, false, x => { x.S().flags.push('sc_officer'); }],
    ['모험자 · 팔나 unbound(탈퇴) · 표지 남김', { job: 'adventurer' }, false, x => { promote(x, 'officer'); x.G('leaveFamilia()'); x.S().flags.push('sc_officer'); }],
    ['모험자 · 팔나 active · member', { job: 'adventurer' }, false, x => { x.S().flags.push('sc_officer'); }]];
  for (const [name, o, want, prep] of states) {
    const T = makeCtx({ patch: ON }); setup(T, o); prep(T); const s = T.S(); s.location = Object.assign({}, s.location || {}, { regionId: 'orario' });
    const ev = T.G("EVENTS.find(e => e.id === 'b4_sc_expedition_lead')");
    const r = { name, ce: T.G('canEnterDungeon(S)'), ce2: T.G('canEnterDungeon2ii(S)'), reach: T.G('dungeonReach(EVENTS.find(e => e.id === "b4_sc_expedition_lead"))'), lead: T.G('match(EVENTS.find(e => e.id === "b4_sc_expedition_lead").cond, EVENTS.find(e => e.id === "b4_sc_expedition_lead"))'), duty: T.G('match(EVENTS.find(e => e.id === "b4_sc_officer_duty").cond, EVENTS.find(e => e.id === "b4_sc_officer_duty"))'), job: s.job, fs: s.falnaState, role: T.G('currentFamiliaRole()') };
    rows.push(r); check(`Q4 ${name}: 원정 지휘 사건 후보 = ${want}`, r.lead === want, r);
  }
  console.log('INFO 던전 경로 표 ' + JSON.stringify(rows));
  check('Q4-x 원정 지휘 조건에 job · canEnterDungeon · dungeonReach · falna · familiaRole(officer/captain) · hasFamilia 모두 있음', (() => { const T = makeCtx({ patch: ON }); T.G('startLife()'); const c = T.G("EVENTS.find(e => e.id === 'b4_sc_expedition_lead').cond"); return JSON.stringify(c.job) === '["adventurer"]' && c.canEnterDungeon === true && c.dungeonReach === true && c.flags.includes('falna') && JSON.stringify(c.familiaRole) === '["officer","captain"]' && c.hasFamilia === true; })());
});

test('Q4r [실제 경로 · 켬] 상태 주입 없이 생애 끝까지 — 던전 사건 · 간부 사건이 나온 순간의 상태 감사', () => {
  const bad = []; let lead = 0, duty = 0, dun = 0, lives = 0, roleProb = 0;
  for (let seed = 1; seed <= Number(process.env.SC18_QA1_LIVES || 200); seed++) {
    const T = makeCtx({ seed, patch: ON }); T.G('startLife()'); lives++;
    T.G(`globalThis.__aud = []; { const s0 = showEvent; showEvent = function (e) { __aud.push({ id: e && e.id, job: S.job, fs: deriveFalnaState(S), fam: !!S.familia, role: currentFamiliaRole(), dun: (EVENT_AREA[e && e.id] || []).includes('dungeon') }); return s0.apply(this, arguments); }; }`);
    life(T);
    for (const a of T.G('__aud')) {
      if (a.dun) { dun++; if (a.job !== 'adventurer' && a.job !== 'supporter') bad.push([seed, 'dungeon_non_adv', a]); }
      if (a.id === 'b4_sc_expedition_lead') { lead++; if (!(a.job === 'adventurer' && a.fs === 'active' && a.fam && (a.role === 'officer' || a.role === 'captain'))) bad.push([seed, 'lead_bad_state', a]); }
      if (a.id === 'b4_sc_officer_duty') { duty++; if (!(a.job === 'adventurer' && a.fam && (a.role === 'officer' || a.role === 'captain'))) bad.push([seed, 'duty_bad_state', a]); }
    }
    for (const m of T.S().familiaHistory || []) if ((m.role === 'officer' || m.role === 'captain') && T.G(`scRoleProblems(S, S.familiaHistory.find(x => x.id === ${m.id}))`).length) roleProb++;
  }
  check(`Q4r-1 실제 생애 ${lives}개: 원정 지휘 ${lead} · 훈련 ${duty} · 던전 사건 ${dun}회 — 원정 지휘 ≥ 1, 나쁜 상태 0`, lead >= 1 && bad.length === 0, bad.slice(0, 5));
  check('Q4r-2 실제 승급한 간부 · 단장 소속 기록 모두 scRoleProblems 빈 목록', roleProb === 0, roleProb);
});

R.finish('sc18_qa1_test');
