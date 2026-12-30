// PT3-E 시험 — 학구 진로(설계 docs/f1d4a/D-PT3E_ACADEMY_r1.md 권장안, 외부 플레이 피드백 4). 관문 PT3E_GATES { academy, practice } 꺼짐으로 제출 → 2026-12-25 활성화(루카 결정 카드 '권장값 그대로 켜기', ChatGPT PT3-E 1차 통과 뒤)로 디스크 = 둘 다 켬.
// 꺼짐 · 한쪽만 켠 동작은 격리 사본(patch)에서 본다. 디스크 게임 파일은 바꾸지 않는다.
// 표기: [정적] 소스 · 표 검사. [합성] startLife() 뒤 나이 · 재능 등을 맞추고 실제 사건을 띄워 버튼을 누른다(Mock DOM). [흐름] 시작부터 끝까지 버튼만 누른다(상태 주입 없음).
// 사용: node tests/pt3e_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const { pt3eOff } = require('./lib_pt3e_approved.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const LINE = (JS.match(/const PT3E_GATES = \{[^}]*\};/g) || [])[0];
const gate = (a, p) => { const to = `const PT3E_GATES = { academy: ${a}, practice: ${p} };`; return LINE === to ? [] : [['script.js', LINE, to]]; };
const opt = (from, to) => ['script.js', from, to];
const EV = id => `EVENTS.find(e => e.id === '${id}')`;
// 12세 아이(오라리오, 무소속 · 팔나 없음)
const CHILD = (o = {}) => `startLife(); for (const k of ['age','phase','physicalAge','chronologicalAge']) S[k] = 12; S.job = 'child'; S.familia = null; S.familiaHistory = []; S.parentFamilia = null; S.falnaState = 'none'; S.hp = 90;
  S.talent = gachaData.talents.find(t => t.id === '${o.talent || 'none'}'); S.lineageSeed = ${o.seed || 1};
  S.residence = { regionId: '${o.home || 'orario'}', since: 0 }; S.residenceHistory = [{ seq: 1, regionId: '${o.home || 'orario'}', from: 0, to: null, reason: 'birth', eventId: null }];
  S.location = { regionId: '${o.home || 'orario'}', since: 0 }; S.locationHistory = [{ seq: 1, regionId: '${o.home || 'orario'}', from: 0, to: null, reason: 'birth', eventId: null }];`;
const press = (T, id, label) => {   // 실제 표시 · 실제 버튼
  T.G(`document.getElementById('choices').innerHTML = ''; showEvent(${EV(id)})`);
  const b = T.buttons().find(x => x.textContent.includes(label)); if (!b) throw new Error(id + ' 버튼 없음: ' + label + ' / ' + T.buttons().map(x => x.textContent).join(' | '));
  b.onclick();
};
const enroll = (T, o) => { T.G(CHILD(o)); press(T, 'b2_school', '학구에 간다'); };
const toAge = (T, a) => T.G(`for (const k of ['age','phase','physicalAge','chronologicalAge']) S[k] = ${a};`);
const ON = () => gate(true, false);
// 확률 판정을 고정한 졸업(성공 = 0, 실패 = 0.999)
const graduate = (T, label, roll) => { toAge(T, 18); if (roll !== undefined) T.G(`Math.random = () => ${roll}`); press(T, 'pt3e_graduate', label); };
const depts = ['combat', 'commerce', 'craft', 'alchemy'];
const seedFor = (T, dept, teach) => { for (let s = 1; s < 4000; s++) { enroll(T, { seed: s }); const S = T.S(); if (S.academy.dept === dept && S.flags.includes('pt3e_teach') === !!teach) return s; } throw new Error('시드 없음'); };

test('PT3E-0 [정적]', () => {
  const blk = pt3eOff(ROOT)[0][1], code = blk.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
  check('PT3E-0a 디스크 관문은 둘 다 켬(2026-12-25 활성화)', LINE === 'const PT3E_GATES = { academy: true, practice: true };', LINE);
  check('PT3E-0b 블록에 Math.random · rnd( · getRandomItemByWeight 없음(게임 난수 0)', !/Math\.random|\brnd\(|getRandomItemByWeight/.test(code));
  check('PT3E-0c 능력치 · 레벨 · 위업 · 사망을 직접 바꾸지 않음', !/S\.(level|abil|feat|hp|cause|excelia|hidden)\b\s*[-+]?=(?!=)/.test(code) && !/\b(feat|die|reachFloor|strength|endurance|dexterity|agility|magic)\s*:/.test(code));
  check('PT3E-0d 원작 인물 · 신을 등장시키지 않음(에이나 · 레온 · 레피야 이름 0, 발두르 · 이둔 · 브라기는 클래스 이름으로만)', !/에이나|레온|레피야/.test(blk) && !/(발두르|이둔|브라기)(?! 클래스| ·)/.test(blk.replace(/발두르 · 이둔 · 브라기 이름 확인/, '')), (blk.match(/(발두르|이둔|브라기)(?! 클래스).{0,12}/g) || []).slice(0, 5));
});

test('PT3E-1 [합성] 꺼짐: 아무것도 달라지지 않음', () => {
  const same = `JSON.stringify([EVENTS, EVENT_AREA, JOB_LABELS, JOB_ROLE_CLASS, ANNUAL_ACTIVITY, gachaData.familias]) + [applyEffects, pt3gKeep, ptEventText, b4SummaryLines, sourceGradeOf].map(String).join('')`;
  const A = makeCtx({ patch: gate(false, false) }), B = makeCtx({ patch: pt3eOff(ROOT) }), C = makeCtx({ patch: gate(false, true) });
  check('PT3E-1a 사건 · 표 · 감싸는 함수가 PT3-E 블록이 없는 판과 같음', A.G(same) === B.G(same));
  check('PT3E-1b practice 만 켜면 아무 일도 없음(사건 0)', C.G(same) === B.G(same));
  A.G(CHILD()); press(A, 'b2_school', '학구에 간다');
  check('PT3E-1c 꺼진 진학 카드는 표지만 남김(소속 · 팔나 · 직업 그대로)', A.G("S.flags.includes('b2_academy') && !S.familia && S.falnaState === 'none' && S.job === 'child' && S.academy === undefined"));
});

test('PT3E-2 [합성 · 켠 사본] 입학', () => {
  const T = makeCtx({ patch: ON() }); T.G(CHILD()); const calls = T.calls();
  press(T, 'b2_school', '학구에 간다'); const S = T.S(), m = S.familiaHistory[0];
  check('PT3E-2a 클래스 소속 · 팔나 active · 직업 학생 · 직업 표시 이름', S.familia.kind === 'academy' && S.falnaState === 'active' && S.falnaHolder === S.familia.id && S.job === 'student' && T.G('JOB_LABELS[S.job]') === '학구 학생', [S.familia, S.falnaState, S.job]);
  check('PT3E-2b 소속 이력 1건 · member · 표지 academy · 팔나 나이 12', S.familiaHistory.length === 1 && m.role === 'member' && m.kind === 'academy' && m.falnaAt === 12 && m.leftAt === null, m);
  check('PT3E-2c 전이 기록은 none → active 수여 1건 · 범위 기준값 정리 · 불변식 기록 0', S.falnaTransitions.length === 1 && S.falnaTransitions[0].from === 'none' && S.falnaTransitions[0].cause === 'grant' && S.syncBaseline === null && T.G('syncInvariantLog.length') === 0, S.falnaTransitions);
  check('PT3E-2d 레벨 1 · 능력치는 첫 수여 규칙 그대로(I0) · 위업 0', S.level === 1 && S.feat === 0 && Object.values(S.abil).every(v => v === 0), S.abil);
  check('PT3E-2e 거주지 오라리오 그대로 · 현재 위치는 배가 머무는 멜렌', S.residence.regionId === 'orario' && S.location.regionId === 'melen');
  check('PT3E-2f 입학 처리에 게임 난수 0', T.calls() === calls, T.calls() - calls);
  check('PT3E-2g 클래스는 입단 후보 목록(gachaData.familias)에 없음', T.G("!gachaData.familias.some(f => f.kind === 'academy')"));
  const E = EV('b2_school');
  T.G(CHILD({ home: 'melen' })); check('PT3E-2h D-1 멜렌 아이도 진학 카드 대상', T.G(`match(${E}.cond, ${E})`) === true);
  T.G(CHILD({ home: 'rakia' })); check('PT3E-2i 라키아 아이는 대상 아님', T.G(`match(${E}.cond, ${E})`) === false);
  T.G(CHILD()); T.G("S.familia = gachaData.familias.find(f => f.id === 'loki')"); check('PT3E-2j 이미 파밀리아가 있으면 대상 아님', T.G(`match(${E}.cond, ${E})`) === false);
  T.G(CHILD()); press(T, 'b2_school', '집에서 일을 돕는다'); check('PT3E-2k 거절하면 지금처럼 아이로 남음', T.G("S.job === 'child' && !S.familia && S.academy === undefined"));
});

test('PT3E-3 [합성 · 켠 사본] 졸업 갈래', () => {
  const T = makeCtx({ patch: ON() });
  const seeds = Object.fromEntries(depts.map(d => [d, seedFor(T, d, false)])), teach = seedFor(T, 'commerce', true);
  const labels = {};
  for (const d of depts) { enroll(T, { seed: seeds[d] }); toAge(T, 18); T.G(`document.getElementById('choices').innerHTML = ''; showEvent(${EV('pt3e_graduate')})`); labels[d] = T.buttons().map(b => b.textContent); }
  check('PT3E-3a 학과별 보이는 갈래: 전투기술 2개 · 나머지 3개(학과 직업 포함)', labels.combat.length === 2 && ['상인', '대장장이', '치유사'].every((w, i) => labels[depts[i + 1]].length === 3 && labels[depts[i + 1]][2].includes(w)), labels);
  enroll(T, { seed: seeds.combat }); graduate(T, '길드의 직원'); let S = T.S();
  check('PT3E-3b 길드 직원: 고용처 길드 · 직업 guild_staff · 무소속 · 팔나 unbound(컨버전 대기) · 오라리오', S.employer.id === 'guild' && S.job === 'guild_staff' && !S.familia && S.falnaState === 'unbound' && S.flags.includes('falna') && S.conversionPending.reason === 'left' && S.location.regionId === 'orario', [S.job, S.falnaState, S.conversionPending]);
  enroll(T, { home: 'melen', seed: seeds.combat }); graduate(T, '길드의 직원'); { const h = T.S().residenceHistory; check('PT3E-3b2 멜렌 출신이 길드에 취직하면 오라리오로 이주(승인된 이동 이유 relocation)', h.length === 2 && h[1].regionId === 'orario' && h[1].reason === 'relocation', h); } enroll(T, { seed: seeds.combat }); graduate(T, '길드의 직원'); S = T.S();
  check('PT3E-3c 전이는 active → unbound 1건(cause leave) · 소속 이력 닫힘', S.falnaTransitions.length === 2 && S.falnaTransitions[1].cause === 'leave' && S.familiaHistory[0].leftAt === 18);
  enroll(T, { seed: seeds.combat }); const want = T.S().academy.scout; graduate(T, '제안을 받아들인다', 0); S = T.S();
  check('PT3E-3d 스카우트 성공: 예고한 파밀리아 입단 · 모험자 · active · 위치 오라리오', S.familia.id === want && S.job === 'adventurer' && S.flags.includes('adventurer') && S.falnaState === 'active' && S.falnaHolder === want && S.location.regionId === 'orario', [want, S.familia && S.familia.id, S.job]);
  check('PT3E-3e 전이 grant → leave → convert, 이력 2건(viaConversion) · 레벨 그대로', S.falnaTransitions.map(t => t.cause).join() === 'grant,leave,convert' && S.familiaHistory.length === 2 && S.familiaHistory[1].viaConversion === true && S.level === 1, S.falnaTransitions.map(t => t.cause));
  check('PT3E-3f 입단한 해에는 다시 개종 못 함(1년 규칙), 다음 해에는 풀림', T.G('conversionBlocked()') === true && (toAge(T, 19), T.G('conversionBlocked()') === false));
  check('PT3E-3g 스카우트 파밀리아는 오라리오 본거지 모험 파밀리아뿐(시드 1~300)', (() => { for (let s = 1; s <= 300; s++) { enroll(T, { seed: s }); const id = T.S().academy.scout; if (!['ganesha', 'loki', 'freya', 'hermes', 'takemikazuchi', 'soma', 'hestia'].includes(id)) return false; } return true; })());
  enroll(T, { seed: seeds.combat }); graduate(T, '제안을 받아들인다', 0.999); S = T.S();
  check('PT3E-3h 스카우트 실패: 서포터 · 무소속 · unbound', S.job === 'supporter' && !S.familia && S.falnaState === 'unbound');
  for (const [d, word, job] of [['commerce', '상인', 'merchant'], ['craft', '대장장이', 'blacksmith'], ['alchemy', '치유사', 'healer']]) { enroll(T, { seed: seeds[d] }); graduate(T, word); S = T.S(); check(`PT3E-3i ${d}: ${job} · 무소속 · unbound`, S.job === job && !S.familia && S.falnaState === 'unbound', [S.job, S.falnaState]); }
  enroll(T, { seed: teach }); graduate(T, '교사가 된다'); S = T.S();
  check('PT3E-3j 교사: 클래스에 그대로 · 직업 academy_teacher · 팔나 active · 역할 member · 사는 곳은 그대로, 일하는 곳은 배(멜렌)', S.job === 'academy_teacher' && S.familia.kind === 'academy' && S.falnaState === 'active' && S.familiaHistory.length === 1 && S.familiaHistory[0].role === 'member' && S.residenceHistory.length === 1 && S.location.regionId === 'melen');
  T.G("apply({ dropFamilia: true, clearFlags: ['adventurer'] })"); S = T.S();
  check('PT3E-3k 교사가 다른 사건으로 소속을 떠나면 직업도 은퇴로 정리', S.job === 'retired' && !S.familia && S.academy.leftAt === 18 && S.falnaState === 'unbound');
  enroll(T, { home: 'melen', seed: seeds.combat }); graduate(T, '제안을 받아들인다', 0); S = T.S();
  check('PT3E-3l 멜렌 출신 스카우트: 기존 이주 선택(relocate)이 뜸', S.pendingFollowup && S.pendingFollowup.kind === 'relocate' && S.location.regionId === 'melen', S.pendingFollowup);
  check('PT3E-3m 불변식 기록 0', T.G('syncInvariantLog.length') === 0, T.G('JSON.stringify(syncInvariantLog)'));
});

test('PT3E-4 [합성 · 켠 사본] 표시 문구 · 요약 · 출처 등급', () => {
  const T = makeCtx({ patch: ON() }); enroll(T, { seed: 3 }); const lab = T.G('pt3eScoutLabel()');
  check('PT3E-4a 졸업 · 설명 자리 문구에 스카우트 파밀리아 이름', [T.G(`(S.age = 18, ptEventText(${EV('pt3e_graduate')}))`), T.G(`ptEventText(${EV('pt3e_recruit')})`)].every(t => t.includes(lab)));
  graduate(T, '길드의 직원');
  check('PT3E-4b 생애 요약에 학구 줄', T.G('b4SummaryLines(S)').some(l => /^학구: .+ 클래스 · .+학과\(12세 입학, 18세 졸업\)$/.test(l)), T.G('b4SummaryLines(S)'));
  check('PT3E-4c 클래스 출처 = 원작 확정(19권), 다른 파밀리아 등급은 그대로', T.G("sourceGradeOf('familias', 'academy_idun').grade") === 'canon' && T.G("sourceGradeOf('familias', 'soma').grade") === 'unverified');
});

const play = (T, seed, max, onShow) => {   // [흐름] 버튼만 누른다(고르는 순서는 시드로 정한 별도 난수)
  let r = seed * 7919; const pick = n => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 16) % n; };
  T.G('startLife()');
  for (let i = 0; i < max && !T.S().cause; i++) { const b = T.buttons().filter(x => typeof x.onclick === 'function'); if (!b.length) break; const S = T.S(); if (S.currentEventId) onShow(S, T); b[pick(b.length)].onclick(); }
};
test('PT3E-5 [흐름 · 켠 사본] 실제 생애 240번', () => {
  let guild = 0; let students = 0, bad = [], late = 0, grads = 0, lives = 0, shown = 0;
  for (let s = 1; s <= 240; s++) {
    const T = makeCtx({ seed: s, patch: ON() }); lives++;
    play(T, s, 700, (S) => {
      const id = S.currentEventId, area = (T.G('EVENT_AREA')[id] || [])[0];
      if (S.job === 'student') { shown++; if (area === 'dungeon' || ['sea', 'travel_offer', 'theology', 'join', 'wargame', 'w3_denatus_news'].includes(id)) bad.push([s, S.age, id]); if (S.age > 18) late++; if (!S.familia || S.familia.kind !== 'academy' || S.falnaState !== 'active') bad.push([s, S.age, 'state']); }
      if (id === 'pt3e_graduate') grads++;
      if (S.academy && S.job === 'guild_staff') { guild++; if (S.location.regionId !== 'orario') bad.push([s, S.age, '길드 직원이 오라리오 밖']); }
    });
    const S = T.S(); if (S.academy) students++;
    if (T.G('syncInvariantLog.length')) bad.push([s, T.G('JSON.stringify(syncInvariantLog)')]);
    if (S.academy && S.cause && S.age >= 19 && S.academy.path === null) bad.push([s, '졸업 없음', S.age]);
  }
  check('PT3E-5a 학생에게 던전 사건 · 어울리지 않는 사건 0, 학생 상태(클래스 소속 · 팔나) 어긋남 0, 학구 출신 길드 직원은 늘 오라리오, 불변식 기록 0', guild > 0 && bad.length === 0, bad.slice(0, 6));
  check('PT3E-5b 18세에 반드시 졸업(19세 이상 학생 0) · 표본 있음', late === 0 && students >= 5 && grads >= 5, { students, grads, late });
  console.log('INFO PT3E-5 ' + JSON.stringify({ lives, students, grads, shown, guildSteps: guild }));
});

test('PT3E-5D [흐름 · 디스크 그대로(둘 다 켬)] 실제 생애 64번', () => {   // 2026-12-25 활성화 구성. 301~360 과 실습이 실제로 나오는 고정 시드 4개(461~1360 탐색: 530 · 985 · 1098 · 1287)
  let students = 0, practice = 0, bad = [];
  for (const s of [...Array(60).keys()].map(i => 301 + i).concat(530, 985, 1098, 1287)) {
    const T = makeCtx({ seed: s });
    play(T, s, 700, (S) => { const id = S.currentEventId; if (S.job !== 'student') { if (id === 'pt3e_practice') bad.push([s, S.age, S.job]); return; }
      const dungeon = (T.G('EVENT_AREA')[id] || [])[0] === 'dungeon'; if (id === 'pt3e_practice') { practice++; if (S.academy.dept !== 'combat') bad.push([s, S.academy.dept]); } if (dungeon && id !== 'pt3e_practice') bad.push([s, S.age, id]); if (S.age > 18 || !S.familia || S.familia.kind !== 'academy' || S.falnaState !== 'active') bad.push([s, S.age, 'state']); });
    if (T.S().academy) students++; if (T.G('syncInvariantLog.length')) bad.push([s, 'sync']);
  }
  console.log('INFO PT3E-5D ' + JSON.stringify({ students, practice }));
  check('PT3E-5D 학생이 겪는 던전 사건은 실습뿐이고 전투기술학과만, 학생 상태 어긋남 0 · 불변식 기록 0(표본 있음)', students >= 3 && practice >= 4 && bad.length === 0, { students, practice, bad: bad.slice(0, 5) });
});

test('PT3E-6H [정적] 하네스의 던전 예외는 실습 1건 · 학생으로 좁음', () => {
  const H = fs.readFileSync(path.join(ROOT, 'test_runner.js'), 'utf8');
  check('PT3E-6H 예외 2곳(사건 조건 · 실행) 모두 pt3e_practice + student 를 함께 요구, 그 밖의 예외 없음', H.split("'pt3e_practice'").length === 3 && H.includes("(id === 'pt3e_practice' && jobs.length === 1 && jobs[0] === 'student')") && H.includes("(event.id === 'pt3e_practice' && S.job === 'student' && !!S.familia && S.familia.kind === 'academy')") && H.split("'student'").length === 3);
});

test('PT3E-6 [합성] 던전 실습은 별도 관문', () => {
  const A = makeCtx({ patch: ON() }), B = makeCtx({ patch: gate(true, true) }), E = EV('pt3e_practice');
  check('PT3E-6a practice 꺼짐: 실습 사건 없음 · 학생이 될 수 있는 던전 사건 0', A.G("!EVENTS.some(e => e.id === 'pt3e_practice') && !EVENTS.some(e => (EVENT_AREA[e.id] || [])[0] === 'dungeon' && e.cond && e.cond.job && e.cond.job.includes('student'))"));
  check('PT3E-6b practice 켬: 학생 대상 던전 사건은 실습 1개뿐 · 영역 dungeon', B.G("EVENTS.filter(e => (EVENT_AREA[e.id] || [])[0] === 'dungeon' && e.cond && e.cond.job && e.cond.job.includes('student')).map(e => e.id).join()") === 'pt3e_practice');
  const ok = (seed) => { enroll(B, { seed }); toAge(B, 15); return B.G(`match(${E}.cond, ${E})`); };
  check('PT3E-6c 전투기술학과 학생만 대상', ok(seedFor(B, 'combat')) === true && ok(seedFor(B, 'commerce')) === false);
  enroll(B, { seed: seedFor(B, 'combat') }); toAge(B, 15); B.G("S.job = 'merchant'"); check('PT3E-6d 학생이 아니면 대상 아님', B.G(`match(${E}.cond, ${E})`) === false);
  check('PT3E-6e 도달 층 기록 · 위업 효과 없음', B.G(`!JSON.stringify(${E}).includes('reachFloor') && !JSON.stringify(${E}).includes('feat')`));
});

test('PT3E-8 [정적] 블록 안의 닫힌 목록(d9 CY-S · sc18_qa1 Q2s · sc18_branch SBR-9 · p4 · 2-i 시험이 이 블록을 빼고 세므로 여기서 본다)', () => {
  const code = pt3eOff(ROOT)[0][1].split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
  const args = n => [...code.matchAll(new RegExp('(?<![\\w.])' + n + '\\(([^;]*?)\\);', 'g'))].map(m => m[1]);
  const eq = (n, want) => check(`PT3E-8 ${n} 호출 = ${want.join(' / ') || '없음'}`, JSON.stringify(args(n)) === JSON.stringify(want), args(n));
  eq('moveLocation', ['PT3E_DATA.port, \'academy\'', 'S.residence.regionId, \'academy_graduate\'']);
  eq('moveResidence', []); eq('joinOrganization', []); eq('checkFalna', ['']);
  eq('setJob', ["'student'", "'adventurer'", "'academy_teacher'", "S.job === 'student' ? 'child' : 'retired'"]);
  eq('apply', ['(MODS.familias[id] || {}).fx']);
  const n = f => (code.match(new RegExp('\\b' + f + '\\(', 'g')) || []).length;
  check('PT3E-8 completeConversion 1곳 · leaveFamilia 1곳 · sealByGodReturn · rollFamilia 0', n('completeConversion') === 1 && n('leaveFamilia') === 1 && n('sealByGodReturn') === 0 && n('rollFamilia') === 0);
  const g = code.split('\n').filter(l => /guild_staff|organization: 'guild'/.test(l) && /fx:/.test(l));
  check("PT3E-8 길드 직원을 주는 줄은 1곳이고 같은 효과로 사는 곳 · 위치를 오라리오로 옮기고 길드에 고용", g.length === 1 && /job: 'guild_staff'/.test(g[0]) && /residence: 'orario'/.test(g[0]) && /location: 'orario'/.test(g[0]) && /organization: 'guild'/.test(g[0]), g);
});

test('PT3E-7 [합성] 활성화 전에 바꿀 수 있는 값', () => {
  const P = l => makeCtx({ patch: ON().concat(l) });
  const M = P([opt('    melen: true, ', '    melen: false,')]); M.G(CHILD({ home: 'melen' })); check('PT3E-7a melen 끄면 멜렌 아이는 대상 아님', M.G(`match(${EV('b2_school')}.cond, ${EV('b2_school')})`) === false);
  const H = P([opt('    teacher: true, ', '    teacher: false,')]); let t = 0; for (let s = 1; s <= 60; s++) { enroll(H, { seed: s }); if (H.S().flags.includes('pt3e_teach')) t++; } check('PT3E-7b teacher 끄면 교사 제안 0 · 교사 사건 없음', t === 0 && H.G("!EVENTS.some(e => e.id === 'pt3e_teaching')"));
  const p = T => T.G(`${EV('pt3e_graduate')}.choices.filter(c => c.chance).map(c => +c.chance.p.toFixed(2)).join()`);
  check('PT3E-7c 스카우트 확률 = 기본 + 가산(0.8 · 0.45), 가산 0 이면 0.7 · 0.35', p(P([])) === '0.8,0.45' && p(P([opt('    alumniBonus: 0.10 ', '    alumniBonus: 0 ')])) === '0.7,0.35', p(P([])));
});

// 2026-12-24 ChatGPT 1차 검수 반영(차단 1 · 수정 1)
const teacherSeed = T => seedFor(T, 'commerce', true);
const asRole = (T, role, age) => { if (role === 'student') { enroll(T, { seed: 7 }); toAge(T, age || 15); } else { enroll(T, { seed: teacherSeed(T) }); graduate(T, '교사가 된다', 0.5); toAge(T, age || 30); } T.G('S.valis = 1000; S.bond = 20; S.hp = 90;'); };
const KEEP = `JSON.stringify([S.level, S.abil, S.hidden, S.feat, S.residence, S.location, S.relations, S.employer, S.items, S.milestones, S.falnaHistory, S.parentFamilia, S.lineageSeed])`;
const END = { student: 'child', teacher: 'retired' };
const noAcademyEvents = T => { T.G("S.location = { regionId: 'melen', since: 0 }"); for (const age of [15, 18, 30]) { toAge(T, age); if (T.G("EVENTS.filter(e => /^pt3e_/.test(e.id) && match(e.cond, e)).length") !== 0) return false; } return true; };

test('PT3E-9 [합성 · 켠 사본] 다른 사건으로 클래스 소속이 끝날 때(송환 · 탈퇴) — 실제 apply 경로', () => {
  const T = makeCtx({ patch: ON() });
  for (const role of ['student', 'teacher']) {
    // A. 송환 · 봉인
    asRole(T, role); let S = T.S(), before = T.G(KEEP), path0 = S.academy.path, age = S.age, cls = S.familia.id, hist = JSON.stringify(S.falnaHistory);
    T.G("apply({ godReturn: 'seal' })"); S = T.S();
    check(`PT3E-9A1 ${role} 송환(seal): 직업 ${END[role]} · 무소속 · sealed · 떠난 나이 기록 · 진로 값 그대로(졸업 처리 아님)`, S.job === END[role] && !S.familia && S.falnaState === 'sealed' && S.falnaHolder === null && S.academy.leftAt === age && S.academy.path === path0, [S.job, S.falnaState, S.academy]);
    check(`PT3E-9A2 ${role} 송환: 전이 grant → god_returned, 소속 이력 1건 닫힘(god_returned), 팔나 이력 · 레벨 · 능력치 · 거주 · 위치 · 가족 · 고용처 그대로`, S.falnaTransitions.map(t => t.cause).join() === 'grant,god_returned' && S.falnaTransitions[1].from === 'active' && S.falnaTransitions[1].to === 'sealed' && S.familiaHistory.length === 1 && S.familiaHistory[0].familiaId === cls && S.familiaHistory[0].kind === 'academy' && S.familiaHistory[0].leftAt === age && S.familiaHistory[0].leftReason === 'god_returned' && JSON.stringify(S.falnaHistory) === hist && T.G(KEEP) === before, [S.falnaTransitions, S.familiaHistory]);
    check(`PT3E-9A3 ${role} 송환: 컨버전 대기 이유 god_returned · 학구 표지(pt3e_) 0 · 불변식 기록 0`, S.conversionPending.reason === 'god_returned' && !S.flags.some(f => /^pt3e_/.test(f)) && T.G('syncInvariantLog.length') === 0);
    // C. 다시 불러도 그대로
    const snap = T.G('JSON.stringify(S)'); T.G('pt3eReconcile(); pt3eReconcile();'); check(`PT3E-9C1 ${role} 정리를 다시 불러도 S 전체가 그대로`, T.G('JSON.stringify(S)') === snap);
    T.G("setJob('merchant'); apply({ bond: 1 })"); check(`PT3E-9C2 ${role} 뒤에 얻은 다른 직업(상인)을 덮어쓰지 않음`, T.S().job === 'merchant' && T.S().academy.leftAt === age);
    check(`PT3E-9C3 ${role} 떠난 뒤 학구 사건 대상 아님(15 · 18 · 30세)`, noAcademyEvents(T));
    // A. 송환 · 재수여
    asRole(T, role); age = T.S().age; T.G("apply({ godReturn: 'regrant' })"); S = T.S();
    check(`PT3E-9A4 ${role} 송환(regrant): 새 파밀리아(클래스 아님) · active · 직업 ${END[role]} · 전이 grant → god_returned → regrant · 이력 2건`, S.familia && S.familia.kind !== 'academy' && S.falnaState === 'active' && S.job === END[role] && S.academy.leftAt === age && S.academy.path === path0 && S.falnaTransitions.map(t => t.cause).join() === 'grant,god_returned,regrant' && S.familiaHistory.length === 2 && S.familiaHistory[1].leftAt === null && T.G('syncInvariantLog.length') === 0, [S.job, S.familia && S.familia.id, S.falnaTransitions.map(t => t.cause)]);
    // B. 탈퇴
    asRole(T, role); before = T.G(KEEP); age = T.S().age; T.G('apply({ dropFamilia: true })'); S = T.S();
    check(`PT3E-9B1 ${role} dropFamilia: 직업 ${END[role]} · 무소속 · unbound · 떠난 나이 기록 · 진로 값 그대로`, S.job === END[role] && !S.familia && S.falnaState === 'unbound' && S.flags.includes('falna') && S.academy.leftAt === age && S.academy.path === path0 && S.conversionPending.reason === 'left', [S.job, S.falnaState, S.academy, S.conversionPending]);
    check(`PT3E-9B2 ${role} dropFamilia: 소속 이력 1건 닫힘(left) · 마지막 전이 active → unbound · 나머지 상태 그대로 · 불변식 기록 0`, S.familiaHistory.length === 1 && S.familiaHistory[0].leftReason === 'left' && S.familiaHistory[0].leftAt === age && S.falnaTransitions.length === 2 && S.falnaTransitions[1].from === 'active' && S.falnaTransitions[1].to === 'unbound' && T.G(KEEP) === before && T.G('syncInvariantLog.length') === 0, S.falnaTransitions);
    // C. 직업이 먼저 바뀐 뒤 소속이 끝나는 경우 · 같은 효과가 직업도 정하는 경우
    asRole(T, role); T.G("setJob('merchant')"); age = T.S().age; T.G('apply({ dropFamilia: true })'); S = T.S();
    check(`PT3E-9C4 ${role} 직업이 이미 상인이면 직업은 그대로, 떠난 나이는 기록(수정 전에는 빠짐)`, S.job === 'merchant' && S.academy.leftAt === age && !S.flags.some(f => /^pt3e_/.test(f)), [S.job, S.academy]);
    asRole(T, role); T.G("apply({ godReturn: 'seal', job: 'farmer' })"); S = T.S(); check(`PT3E-9C5 ${role} 같은 효과가 직업을 정하면 그 직업이 남음`, S.job === 'farmer' && S.academy.leftAt === S.age);
    asRole(T, role); const j0 = T.S().job; T.G('apply({ bond: 1, valis: 5 })'); S = T.S(); check(`PT3E-9C6 ${role} 소속이 그대로면 아무것도 정리하지 않음`, S.job === j0 && S.academy.leftAt === null && S.familia.kind === 'academy');
  }
  asRole(T, 'teacher'); T.G('apply({ dropFamilia: true })'); check('PT3E-9C7 요약: 교사로 지내다 떠남 · 졸업으로 적지 않음', T.G('b4SummaryLines(S)').some(l => /교사로 지내다 30세에 떠남/.test(l)));
  asRole(T, 'student'); T.G('apply({ dropFamilia: true })'); check('PT3E-9C8 요약: 학생이 떠나면 "15세에 떠남"(졸업 아님)', T.G('b4SummaryLines(S)').some(l => /15세에 떠남/.test(l) && !/졸업/.test(l)));
});

test('PT3E-9R [합성 · 켠 사본] 실제 사건 버튼(송환 · 은퇴 육아)으로 끝나는 경우', () => {
  const T = makeCtx({ patch: ON() });
  const ids = T.G("EVENTS.filter(e => b2EventFx(e).some(fx => fx.godReturn || fx.dropFamilia)).map(e => e.id)"); console.log('INFO PT3E-9R 클래스 소속을 끝낼 수 있는 사건 ' + ids.join(', '));
  let n = 0, bad = [];
  for (const role of ['student', 'teacher']) for (const id of ids) for (const roll of [0, 0.999]) {
    const len = T.G(`${EV(id)}.choices.length`);
    for (let c = 0; c < len; c++) { asRole(T, role); T.G(`Math.random = () => ${roll === 0 ? 0.0001 : roll}`); T.G(`document.getElementById('choices').innerHTML = ''; showEvent(${EV(id)})`); const b = T.buttons()[c]; if (!b) continue; b.onclick(); const S = T.S(); if (S.familia && S.familia.kind === 'academy') continue; n++; if (S.job === 'student' || S.job === 'academy_teacher' || S.academy.leftAt === null || S.falnaState === 'none' || T.G('syncInvariantLog.length')) bad.push([role, id, c, S.job, S.academy.leftAt]); }
  }
  check('PT3E-9R 소속이 끝난 모든 결과에서 학생 · 교사 직업이 남지 않고 떠난 나이가 있음', n >= 6 && bad.length === 0, { n, bad: bad.slice(0, 5) });
  const src = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8').split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
  check('PT3E-9S [정적] 소속을 끝내는 자리(closeMembership 뒤 S.familia = null)는 leaveFamilia · sealByGodReturn · applyEffects(dropFamilia) 3곳뿐', (src.match(/closeMembership\('[a-z_]+'\); S\.familia = null/g) || []).length === 3 && (src.match(/S\.familia = null/g) || []).length === 3, src.match(/S\.familia = null/g));
});

test('PT3E-10 [합성 · 켠 사본] 학생 사건 차단: 중첩 효과 · 나중에 더한 사건 · 허용 사건', () => {
  const T = makeCtx({ patch: ON() }); asRole(T, 'student'); const D = e => T.G(`pt3eDeniedForStudent(${e})`);
  const bads = { job: "'merchant'", organization: "'guild'", dropFamilia: 'true', godReturn: "'seal'", clearFlags: "['x']", familia: "'roll'", recruit: '{}', residence: "'orario'", location: "'orario'", service: '{}', leaveEmployer: 'true' };
  const shapes = { 'choice.fx': f => `{ id: 'x', choices: [{ fx: {} }, { fx: ${f} }] }`, 'chance.ok': f => `{ id: 'x', choices: [{ chance: { p: 1, ok: { fx: ${f} }, fail: { fx: {} } } }] }`, 'chance.fail': f => `{ id: 'x', choices: [{ chance: { p: 1, ok: { fx: {} }, fail: { fx: ${f} } } }] }`, '더 깊은 구조': f => `{ id: 'x', choices: [{ chance: { p: 1, ok: { fx: {}, next: { chance: { fail: { fx: ${f} } } } } } }] }` };
  const miss = []; for (const [n, mk] of Object.entries(shapes)) { for (const [k, v] of Object.entries(bads)) if (D(mk(`{ ${k}: ${v} }`)) !== true) miss.push(n + ':' + k); for (const f of ['supporter', 'soldier']) if (D(mk(`{ flags: ['y', '${f}'] }`)) !== true) miss.push(n + ':flags ' + f); if (D(mk("{ bond: 1, hp: -2, flags: ['y'] }")) !== false) miss.push(n + ':허용인데 막음'); }
  check('PT3E-10a 막는 효과 11종 · 표지 2종 × 자리 4곳(선택지 · 성공 · 실패 · 더 깊은 구조) 모두 차단, 해 없는 효과는 허용', miss.length === 0, miss);
  check('PT3E-10b 조건부 선택지 여럿: 하나라도 막는 효과면 사건 전체 차단, 모두 해 없으면 허용', D("{ id: 'x', choices: [{ cond: { flags: ['a'] }, fx: { bond: 1 } }, { cond: { noFlags: ['a'] }, fx: { job: 'merchant' } }, { fx: {} }] }") === true && D("{ id: 'x', choices: [{ cond: { flags: ['a'] }, fx: { bond: 1 } }, { cond: { job: ['merchant'] }, fx: { hp: 1 } }] }") === false);
  T.G("pt3eDeniedForStudent(EVENTS[0]); EVENTS.push({ id: 'pt3e_t_late', w: 1, cond: {}, text: 't', choices: [{ chance: { p: 1, ok: { fx: {} }, fail: { fx: { job: 'merchant' } } } }] })");
  check('PT3E-10c 한 번 판단한 뒤에 더한 사건도 차단(수정 전에는 빠짐)', D("EVENTS.find(e => e.id === 'pt3e_t_late')") === true); T.G('EVENTS.pop()');
  check('PT3E-10d 학생 전용 사건 4종(강의 · 외출 · 설명회 · 졸업)은 차단되지 않음, 실습을 켠 사본에서는 실습도', ['pt3e_lecture', 'pt3e_port', 'pt3e_recruit', 'pt3e_graduate'].every(id => D(EV(id)) === false) && (() => { const P = makeCtx({ patch: gate(true, true) }); return P.G(`pt3eDeniedForStudent(${EV('pt3e_practice')})`) === false; })());
  const cover = T.G(`(() => { const extra = []; for (const e of EVENTS) { const a = new Set(b2EventFx(e)); for (const f of pt3eAllFx(e)) if (!a.has(f)) extra.push(e.id); } return extra; })()`);
  check('PT3E-10e 실제 사건 전체: b2EventFx 가 모은 효과 = 깊이 훑은 효과(놓친 자리 0) → 수정 전후 차단 목록 같음', cover.length === 0, cover);
  const list = T.G("EVENTS.filter(e => pt3eDeniedForStudent(e)).map(e => e.id)"); console.log('INFO PT3E-10 차단 ' + list.length + '종: ' + list.join(' '));
  const keep = T.G(`(() => { const r = EVENTS.map(e => ({ ...e })); return r.filter(pt3gKeep).filter(e => pt3eDeniedForStudent(e)).length; })()`); check('PT3E-10f 실제 후보 거르기(pt3gKeep)를 지나면 차단 사건 0', keep === 0, keep);
});

R.finish('pt3e_test');
