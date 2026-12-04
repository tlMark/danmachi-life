// P3/N1 묶음 1(문구) 시험 — 사용자 승인 2026-12-03(DECISION_LOG v49, 요청서 P3N1_DECISION_REQUEST_r3 §3).
// 대상: C5 가(join_hard[1] 서포터 문구) · C7 가(buy_pyonkichi 지문) · C9-문구(career_choice '모험자 파밀리아에 들어간다' 합격 문구) · F1(출생 문구 조사, 공통 조사 함수 josa) · F4(parent_wellbeing 지문).
// 표기: [정적] 데이터 · 함수 검사. [합성] 심사 결과 · 후보 파밀리아를 시험이 고정한다(격리 사본 소스 치환, 디스크의 게임 파일 불변). [실제 진행] startLife 를 실제로 돌린 출생 문구(Mock DOM).
// 실제 생애 결과의 불변은 p1_verify · lifeDigest · 48k 에서 따로 보고한다.
// 사용: node tests/b1_text_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const { prep, forceOutcome } = require('./lib_f1_fixture');
const { B1, b1Ok } = require('./lib_b1_approved.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);

// F1: 종족 라벨 9개 전체의 기대 조사(로/으로). 받침 ㄹ 예외: 르나르 → 로. 괄호 덧붙임은 떼고 본다(파룸(소인족) → 파룸 → 으로).
const RACE_EXPECT = { '휴먼': '으로', '수인': '으로', '파룸(소인족)': '으로', '드워프': '로', '엘프': '로', '하프 엘프': '로', '아마조네스': '로', '르나르': '로', '이단아(제노스)': '로' };

test('B1-T1 [정적] 종족 라벨 9개 전체 · josa(…, 으로로) 기대 조사', () => {
  const T = makeCtx(); const labels = T.G('gachaData.races.map(r => r.label)');
  check('B1-T1a 데이터의 종족 라벨이 기대 표의 9개와 정확히 같음(라벨이 바뀌면 이 시험을 갱신)', J([...labels].sort()) === J(Object.keys(RACE_EXPECT).sort()), labels);
  for (const l of labels) check(`B1-T1b ${l} → ${RACE_EXPECT[l]}`, T.G(`josa(${J(l)}, '으로로')`) === RACE_EXPECT[l], T.G(`josa(${J(l)}, '으로로')`));
});

test('B1-T2 [정적] josa 의 다른 kind · 경계값 · aliasParticle 불변', () => {
  const T = makeCtx(); const j = (w, k) => T.G(`josa(${J(w)}, ${J(k)})`);
  check('B1-T2a 을를: 칼(받침) → 을 · 검사(없음) → 를', j('칼', '을를') === '을' && j('검사', '을를') === '를');
  check('B1-T2b 이가: 길(ㄹ 받침) → 이 · 나무 → 가', j('길', '이가') === '이' && j('나무', '이가') === '가');
  check('B1-T2c 은는 · 과와', j('곰', '은는') === '은' && j('소', '은는') === '는' && j('곰', '과와') === '과' && j('소', '과와') === '와');
  check('B1-T2d 으로로: 서울(ㄹ) → 로 · 부산(ㄴ) → 으로 · 바다(없음) → 로', j('서울', '으로로') === '로' && j('부산', '으로로') === '으로' && j('바다', '으로로') === '로');
  check('B1-T2e 한글 아님(ABC · 숫자 · 빈 문자열 · null) → 받침 없음 쪽', j('ABC', '으로로') === '로' && j('7', '을를') === '를' && j('', '이가') === '가' && T.G("josa(null, '을를')") === '를');
  let threw = false; try { T.G("josa('칼', '에게')"); } catch (e) { threw = /unknown kind/.test(String(e.message)); }
  check('B1-T2f 알 수 없는 kind → 예외', threw);
  // aliasParticle 은 받침 유무만 본다(P6 문구용, 그대로 둔다): ㄹ 받침 → withBatchim
  check('B1-T2g aliasParticle 동작 불변(받침 유무만, ㄹ 예외 없음)', T.G("aliasParticle('검을 든 별', '을', '를')") === '을' && T.G("aliasParticle('무너뜨리는 자', '을', '를')") === '를' && T.G("aliasParticle('Star', '이', '가')") === '가');
});

test('B1-T3 [실제 진행] 출생 문구 조사 — 여러 시드에서 나온 종족 모두 josa 와 일치 · "으로" 고정 흔적 0', () => {
  const seen = {}; let bad = [];
  for (let seed = 1; seed <= 400 && Object.keys(seen).length < 9; seed++) {
    const T = makeCtx({ seed }); T.G('startLife()');
    const s = T.S(); const html = T.el('log').kids.map(k => k.html).join('\n');
    const label = s.race.label, m = html.match(/<b>([^<]+)<\/b>(으로|로) 태어났다/);
    if (!m || m[1] !== label || m[2] !== RACE_EXPECT[label]) bad.push({ seed, label, got: m && m.slice(1) });
    seen[label] = (seen[label] || 0) + 1;
  }
  check('B1-T3a 모든 표본에서 조사 일치', bad.length === 0, bad.slice(0, 5));
  check('B1-T3b 표본에 받침 없음 · 받침 있음 종족이 모두 나옴(으로 · 로 둘 다 확인)', Object.keys(seen).some(l => RACE_EXPECT[l] === '로') && Object.keys(seen).some(l => RACE_EXPECT[l] === '으로'), seen);
  console.log('INFO B1-T3 표본 종족 분포 ' + J(seen));
});

test('B1-T4 [정적] C5 · C7 · F4 · C9 승인 문구 값', () => {
  const T = makeCtx(); const EV = JSON.parse(J(T.G('EVENTS')));
  check('B1-T4a 승인 4값이 정확히 승인 문구(lib_b1_approved)', b1Ok(EV));
  check('B1-T4b 이전 문구 흔적 0(EVENTS 전체)', ![B1.joinHardLabel.OLD, B1.pyonkichiText.OLD, B1.parentText.OLD].some(s => J(EV).includes(s)));
  const join = EV.find(e => e.id === 'join');
  check('B1-T4c join[1] 서포터 문구도 C5 와 같음(사용자 확인 2026-12-03, v50) · fx · text 불변', join.choices[1].label === B1.joinHardLabel.NEW && J(join.choices[1].fx) === J({ flags: ['supporter'], valis: 600 }) && join.choices[1].text === '짐꾼 일로 하루하루를 벌기 시작했다.');
  const jh = EV.find(e => e.id === 'join_hard'), py = EV.find(e => e.id === 'buy_pyonkichi');
  check('B1-T4d C5: 선택지 수 · fx · text 불변(문구만)', jh.choices.length === 2 && J(jh.choices[1].fx) === J({ flags: ['supporter'], valis: 600 }) && jh.choices[1].text === '짐꾼 일로 하루하루를 벌기 시작했다.' && !('cond' in jh.choices[1]));
  check('B1-T4e C7: 아이템 · 가격 · 선택지 불변', py.choices.length === 2 && J(py.choices[0].fx) === J({ valis: -9900, getItem: 'pyonkichi' }));
});

// C9-문구: 합격한 파밀리아별 문구. 후보는 시험이 고정한다(격리 사본에서 pickFamiliaCandidate 첫 인자만 치환 — forcedId 경로는 추가 난수 없음).
// P3/N1 묶음 2(v51) 의도적 시험 변경: applyRecruit 후보 줄에 C9 필터(recruitHomeExcluded, 관문 꺼지면 빈 목록)가 붙어 치환 원문만 맞춤. 강제 후보 · 제외 동작은 그대로
const FORCE = [['script.js', 'const cand = pickFamiliaCandidate(undefined, { exclude: recruitExcludedFamilias().concat(recruitHomeExcluded()) });', 'const cand = pickFamiliaCandidate(globalThis.__forceFam, { exclude: recruitExcludedFamilias().concat(recruitHomeExcluded()) });']];
// P3/N1 묶음 2 활성화(사용자 승인 2026-12-04) 의도적 시험 변경: 관문 regionFilter(C9 가)는 현재 위치와 본거지가 다른 ares · kali 를 일반 지원 후보에서 뺀다.
//   강제 후보(ares)가 빠져 후보가 비지 않도록 [합성] 현재 위치를 rakia(ares 본거지)로 둔다. rakia 에서는 kali 만 빠지므로 loki · ares 모두 지원 후보다(p3n1_gates_test C9-2).
const AT_RAKIA = "S.location = { regionId: 'rakia', since: S.age };";
function joinAs(famId) {
  const { T, s } = prep({ age: 15, ctx: { patch: FORCE } }); forceOutcome(T, 'accepted'); T.G(AT_RAKIA);
  T.G(`globalThis.__forceFam = ${J(famId)}; globalThis.__cc = EVENTS.find(e => e.id === 'career_choice'); globalThis.__ch = globalThis.__cc.choices.find(c => c.label === '모험자 파밀리아에 들어간다');`);
  T.G('document.getElementById("log").innerHTML = ""; apply(globalThis.__ch.fx);');
  return { s, log: T.el('log').kids.map(k => k.html).join('\n') };
}
test('B1-T5 [합성] C9-문구: 던전 문구는 오라리오 본거지 모험 파밀리아에만', () => {
  const T = makeCtx();
  const fams = T.G("gachaData.familias.filter(f => f.id !== 'civilian').map(f => [f.id, FAMILIA_HOME[f.id] === undefined ? '(없음)' : FAMILIA_HOME[f.id], !!(MODS.familias[f.id] || {}).adv])");
  for (const [id, home, adv] of fams) {
    const want = (home === 'orario' && adv) ? '팔나를 받고 던전에 도전할 기회를 얻었다.' : B1.okTextNoDungeon;
    check(`B1-T5a recruitOkText(${id}: 본거지 ${home} · adv ${adv}) → ${want === B1.okTextNoDungeon ? 'NoDungeon' : '던전'}`, T.G(`recruitOkText(EVENTS.find(e => e.id === 'career_choice').choices.find(c => c.label === '모험자 파밀리아에 들어간다').fx.recruit, ${J(id)})`) === want);
  }
  check('B1-T5b okTextNoDungeon 없는 경로(join · join_hard)는 okText 그대로', T.G("recruitOkText({ okText: 'A' }, 'ares')") === 'A' && T.G("recruitOkText({}, 'loki')") === null && T.G('recruitOkText(null, "loki")') === null);
  const a = joinAs('ares'), l = joinAs('loki');
  check('B1-T5c [합성] ares 합격: "신의 권속으로 받아들여졌다." · 던전 문구 0 · 소속 ares', a.log.includes(B1.okTextNoDungeon) && !a.log.includes('던전에 도전할') && a.s.familia && a.s.familia.id === 'ares', a.log.slice(0, 200));
  check('B1-T5d [합성] loki 합격: 던전 문구 · NoDungeon 문구 0 · 소속 loki', l.log.includes('팔나를 받고 던전에 도전할 기회를 얻었다.') && !l.log.includes(B1.okTextNoDungeon) && l.s.familia && l.s.familia.id === 'loki', l.log.slice(0, 200));
});

test('B1-T6 [합성] C9-문구는 상태 · 난수에 영향 없음(문구만 다른 두 사본의 상태 동일)', () => {
  // 같은 시드 · 같은 강제 후보(ares)로, okTextNoDungeon 키를 지운 사본과 비교한다. 다른 점은 화면 문구뿐이어야 한다.
  const run = noKey => { const { T, s } = prep({ age: 15, ctx: { patch: noKey ? FORCE.concat([['events.js', " okTextNoDungeon: '신의 권속으로 받아들여졌다.',", '']]) : FORCE } }); forceOutcome(T, 'accepted'); T.G(AT_RAKIA);
    T.G("globalThis.__forceFam = 'ares'; globalThis.__ch = EVENTS.find(e => e.id === 'career_choice').choices.find(c => c.label === '모험자 파밀리아에 들어간다'); apply(globalThis.__ch.fx);");
    return { st: J({ fam: s.familia && s.familia.id, job: s.job, falnaAt: s.falnaAt, flags: s.flags, app: s.application, hist: s.familiaHistory }), calls: T.calls() }; };
  const x = run(false), y = run(true);
  check('B1-T6a 상태 동일', x.st === y.st);
  check('B1-T6b 주 난수 호출 수 동일', x.calls === y.calls, [x.calls, y.calls]);
});

R.finish('b1_text_test');
