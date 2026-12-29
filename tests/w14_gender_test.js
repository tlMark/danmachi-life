// W14 성별 시험(설계 docs/f1d4a/D-W14_GENDER_REQUEST_r1.md 권장안 전부 — 2026-12-16 루카 결정 카드, 관문 W14_GATES.gender 꺼짐으로 제출).
// 표기: [정적] 소스 검사. [합성] startLife() 뒤 상태를 맞추고 함수를 직접 부른다(Mock DOM). [실제 경로] startLife → 첫 버튼 click · nextYear 로 생애 끝까지(Mock DOM, 시드 고정).
//   [변이] 격리 사본에 일부러 결함을 넣어 시험이 잡는지 본다(정상 코드 판정 아님).
// 연인 성별 설정은 실제로는 환생하기 처리기(b1bPrepareBirth 감싸기)가 정한다. 실제 화면 경로는 w14_browser_test(Chromium)가 본다.
// 사용: node tests/w14_gender_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const LINE = (JS.match(/const W14_GATES = \{[^}]*\};/g) || [])[0];
const OFF = 'const W14_GATES = { gender: false };', ON = 'const W14_GATES = { gender: true };';   // 2026-12-17 활성화: 디스크 = 켜짐. 아래 '디스크' 대조는 끈 사본(gate(false))으로
const gate = on => (LINE && LINE !== (on ? ON : OFF)) ? [['script.js', LINE, on ? ON : OFF]] : [];
const BLK = (() => { const a = JS.indexOf('// ── W14 성별'), b = JS.indexOf('// ── W15 던전 사망 양상'); return a < 0 ? '' : JS.slice(a, b > a ? b : undefined); })();   // 2026-12-17 의도적 시험 변경: 뒤에 W15 블록이 붙어 범위를 W15 표지 앞까지로
const CODE = BLK.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
const STEPS = Number(process.env.W14_STEPS || 1500), SEEDS = Number(process.env.W14_SEEDS || 120);
const F = ['리나', '에르나', '세라', '미라', '아냐', '엘리', '니나', '유나', '클로에', '릴라', '에마', '시엘', '로제', '마야', '실비아'];
const M = ['알렌', '카일', '노아', '루크', '테오', '레온', '단테', '오린', '하이스', '바르트', '로이', '펠릭스', '도란', '케이', '에반'];
const KEY = T => T.G('JSON.stringify([S.age, +S.physicalAge.toFixed(3), S.level, S.job, S.familia ? S.familia.id : null, Math.round(S.hp * 1000), S.valis, S.bond, S.power, S.cause, S.done, S.eventCounts, S.flags])');
function play(T) { T.G('startLife()'); for (let i = 0; i < STEPS && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) bs[0].click(); else T.G('nextYear()'); } }
const partnerAt = (T, pref) => { T.G('startLife()'); T.G(`w14LifePref = { gen: lifeGen, pref: ${JSON.stringify(pref)} }; S.age = 25; S.chronologicalAge = 25`); return JSON.parse(T.G("JSON.stringify((r => r ? { g: r.gender, own: S.gender } : null)(GameCore.Relations.createRomanticPartner(S, 'event', relationCtx())))")); };

test('W14-0 [정적] 관문 · 블록 · 연결', () => {
  check('W14-0a 디스크 관문 줄 = 켜짐(1회, 루카 카드 2026-12-17 "지금 켜기")', LINE === ON && (JS.match(/const W14_GATES = /g) || []).length === 1, LINE);
  check('W14-0b 블록이 파일 끝(마지막 블록 — 2026-12-17 W15 블록 표지 앞까지) · Math.random 낱말 없음', BLK.length > 3000 && !/Math\.random/.test(BLK) && !/\n\/\/ ── /.test(BLK.slice(5)));
  check('W14-0c 블록 밖 기존 코드에 W14 낱말 없음(중간 줄 수정 0)', !JS.slice(0, JS.indexOf('// ── W14 성별')).includes('w14') && !JS.slice(0, JS.indexOf('// ── W14 성별')).includes('W14_'));
  const asg = [...CODE.matchAll(/\bS\.([A-Za-z_$][\w$.]*)\s*(=(?!=)|\+=|-=|\+\+|--)/g)].map(m => m[1]);
  check('W14-0d 블록의 S 대입은 S.gender 하나뿐(delete S. · S = 없음)', asg.length === 1 && asg[0] === 'gender' && !/delete\s+S\./.test(CODE) && !/\bS\s*=(?!=)/.test(CODE), asg);
  check('W14-0e 꺼지면 설정 칸 · 감싸기를 만들지 않음(if (W14_GATES.gender) 안에서만 대입)', /if \(W14_GATES\.gender\) \{[\s\S]*b2hInit = function/.test(BLK) && (CODE.match(/^\s*(b1bPrepareBirth|b2hInit|bondListLines|u2RenderPanel|u4RenderResult|GameCore\.Relations\.\w+) = function/gm) || []).length === 7);
  check('W14-0f w14Init 첫 줄 = 관문 꺼지면 false', /function w14Init\(\) \{[^\n]*\n\s*if \(!W14_GATES\.gender\) return false;/.test(BLK));
  check('W14-0g 비율 · 이름 · 연인 설정 · 제노스는 게임 고유 규칙, 아마조네스 여성 고정은 게임 기존 규칙 표기(원작 확정이라 적지 않음 — ChatGPT 설계 확인 조건 3 · 4)', /게임 고유 규칙/.test(BLK) && /아마조네스는 항상 여성 = 게임 기존 규칙/.test(BLK) && /제노스는 성별을 두지 않는다\(게임 고유 규칙\)/.test(BLK) && !/원작 확정/.test(BLK));
  check('W14-0h 성별이 사건 조건으로 쓰이지 않음(events.js · 조건 함수에 gender 없음)', !fs.readFileSync(path.join(ROOT, 'events.js'), 'utf8').includes('gender') && !JS.slice(0, JS.indexOf('// ── W14 성별')).includes('gender'));
});

test('W14-1 [합성] 출생 성별 · 종족 제약 · 난수 0', () => {
  const Toff = makeCtx({ patch: gate(false) }); Toff.G('startLife()');
  check('W14-1a 끈 사본: S.gender 필드 없음 · w14Init = false', Toff.G("'gender' in S") === false && Toff.G('w14Init()') === false);
  const T = makeCtx({ patch: gate(true) }), Tn = makeCtx({ patch: gate(false) });
  T.G('startLife()'); Tn.G('startLife()');
  check('W14-1b 켠 사본: S.gender ∈ {female, male, null(제노스)}', ['female', 'male', null].includes(JSON.parse(T.G('JSON.stringify(S.gender)'))));
  check('W14-1c 켠 사본 = 끈 사본: 출생 직후 상태(gender 제외) · 난수 호출 수 같음', T.calls() === Tn.calls() && T.G("JSON.stringify(Object.assign({}, S, { gender: undefined, logHistory: undefined }))") === Tn.G("JSON.stringify(Object.assign({}, S, { logHistory: undefined }))"));
  const dist = JSON.parse(T.G(`JSON.stringify((() => { const keep = S.lineageSeed, race = S.race, o = { f: 0, m: 0, amazonF: 0, amazonN: 0, xenos: 0 }; const am = gachaData.races.find(r => r.id === 'amazon'), xe = gachaData.races.find(r => r.id === 'xenos'), hu = gachaData.races.find(r => r.id === 'human');
    for (let i = 1; i <= 4000; i++) { S.lineageSeed = (i * 2654435761) >>> 0; S.race = hu; const g = w14GenderFor(S); g === 'female' ? o.f++ : o.m++; S.race = am; o.amazonN++; if (w14GenderFor(S) === 'female') o.amazonF++; S.race = xe; if (w14GenderFor(S) === null) o.xenos++; }
    S.lineageSeed = keep; S.race = race; return o; })())`));
  console.log('INFO W14-1 4000 파생 시드: ' + JSON.stringify(dist));
  check('W14-1d 인간 4000 시드 여성 비율 47~53%(파생 시드 50 : 50, 게임 고유)', dist.f / 4000 >= 0.47 && dist.f / 4000 <= 0.53, dist);
  check('W14-1e 아마조네스 4000/4000 여성 · 제노스 4000/4000 성별 없음', dist.amazonF === 4000 && dist.xenos === 4000, dist);
  const c0 = T.calls(), s0 = snap(T.S()); T.G("w14GenderFor(S); w14Pick('x'); w14PartnerGender({ id: 9 })");
  check('W14-1f 성별 함수는 난수 0 · S 불변', T.calls() === c0 && snap(T.S()) === s0);
  T.G('startLife()');
  check('W14-1g 다음 생애에서 새로 정함(이전 생애 값 승계 없음 — startLife 가 새 S)', ['female', 'male', null].includes(JSON.parse(T.G('JSON.stringify(S.gender)'))) && T.G("S.gender === w14GenderFor(S)"));
});

test('W14-2 [합성] 연인 · 자녀 · 설정 · 이름 · 표시', () => {
  const T = makeCtx({ patch: gate(true) });
  let same = 0, opp = 0, n = 0, anyF = 0, anyN = 0;
  for (let k = 0; k < 40; k++) {
    T.G(`S = null`);
    const a = partnerAt(T, 'same'), b = partnerAt(T, 'opposite'), c = partnerAt(T, 'any');
    if (a && a.own) { n++; if (a.g === a.own) same++; }
    if (b && b.own) { if (b.g && b.g !== b.own) opp++; }
    if (c && c.g) { anyN++; if (c.g === 'female') anyF++; }
  }
  check('W14-2a 동성 설정: 연인 성별 = 주인공 성별(성별 있는 주인공 전부)', n > 10 && same === n, { n, same });
  check('W14-2b 이성 설정: 연인 성별 ≠ 주인공 성별', opp === n, { n, opp });
  check('W14-2c 상관없음: 연인 성별 기록 있음 · 두 성별 모두 나옴', anyN > 10 && anyF > 0 && anyF < anyN, { anyN, anyF });
  T.G('startLife()'); T.G('S.age = 25; S.chronologicalAge = 25');
  const ch = JSON.parse(T.G("JSON.stringify((r => ({ g: r.gender, name: r.name }))(GameCore.Relations.createChild(S, relationCtx())))"));
  check('W14-2d 자녀: 성별 기록 · 이름 = 딸/아들', (ch.g === 'female' && ch.name === '딸') || (ch.g === 'male' && ch.name === '아들'), ch);
  // 2026-12-24 의도적 시험 변경(루카 "연인 성별은 무조건 이성"): 기본 · 시뮬레이터 경로 · 이상한 값 모두 이성. 상관없음 · 동성은 옛 기록 재연(w14SetPref)에서만
  T.G('b1bPrepareBirth()'); T.G('startLife()');
  check('W14-2e 환생하기(b1bPrepareBirth 감싸기) → 그 생애 설정 = 이성(고르는 칸 없음)', T.G('w14PrefNow()') === 'opposite');
  T.G("w14SetPref('same')"); T.G('b1bPrepareBirth()'); T.G('startLife()');
  check('W14-2e2 옛 기록 재연용 w14SetPref(동성) → 그 생애만 동성', T.G('w14PrefNow()') === 'same');
  T.G('startLife()');
  check('W14-2f 처리기를 거치지 않은 다음 생애(시뮬레이터 경로) = 이성', T.G('w14PrefNow()') === 'opposite');
  check('W14-2g 이상한 값은 이성으로', T.G("w14SetPref('zzz')") === 'opposite' && T.G("w14CleanPref(null)") === 'opposite');
  T.G('ptNameRandom = true; playerName = "알렌"; startLife()');
  const nm = JSON.parse(T.G('JSON.stringify([S.gender, playerName])'));
  check('W14-2h 무작위 이름이면 성별 목록에서 다시 고름(제노스는 그대로)', nm[0] === 'female' ? F.includes(nm[1]) : nm[0] === 'male' ? M.includes(nm[1]) : nm[1] === '알렌', nm);
  T.G('ptNameRandom = false; playerName = "직접"; startLife()');
  check('W14-2i 직접 쓴 이름은 그대로', T.G('playerName') === '직접');
  const line = JSON.parse(T.G("JSON.stringify(bondListLines({ relations: [{ subType: 'romance_candidate', name: '연인', race: 'human', age: 25, gender: 'male' }, { subType: 'romance_candidate', name: '연인', race: 'human', age: 25 }] }))"));
  check('W14-2j 관계 목록: 성별 기록 있는 연인 = "연인 · 남성", 옛 기록(성별 없음)은 그대로', line[0].startsWith('연인 · 남성(') && line[1].startsWith('연인('), line);
  check('W14-2l 옛 기록 호환: 성별 없는 상태 · 관계는 표시 생략(w14Tag = 빈 문자열), 이상한 성별 값도 빈 문자열', T.G("w14Tag({}) === '' && w14Tag(null) === '' && w14Tag({ gender: 'x' }) === '' && w14Tag({ gender: null }) === ''"));
  { const A = makeCtx({ seed: 5, patch: gate(false) }), B = makeCtx({ seed: 5, patch: gate(true) }); play(A); play(B);
    const ra = A.G('JSON.stringify(lifeRecord(S))'), rb = B.G('JSON.stringify(lifeRecord(S))');
    check('W14-2m 저장 형식 불변: 지난 생애 기록(lifeRecord, localStorage 저장 대상)이 꺼짐 = 켬(성별 필드를 저장 기록에 넣지 않음 → 구버전 저장 데이터와 같은 형식)', ra === rb && !/gender/.test(rb), [ra.slice(0, 120), rb.slice(0, 120)]); }
  const Toff = makeCtx({ patch: gate(false) }); Toff.G('startLife(); S.age = 25; S.chronologicalAge = 25');
  check('W14-2k 끈 사본: 연인 · 자녀에 gender 없음 · 자녀 이름 "자녀"', Toff.G("(r => r && !('gender' in r))(GameCore.Relations.createRomanticPartner(S, 'event', relationCtx()))") === true && Toff.G("GameCore.Relations.createChild(S, relationCtx()).name") === '자녀');
});

test(`W14-3 [실제 경로] ${SEEDS}시드 — 디스크(꺼짐) = 켠 사본(결과 · 사건 · 난수), 켠 사본의 성별 기록`, () => {
  let same = 0, rng = 0, female = 0, male = 0, none = 0, amazonBad = 0, partners = 0, partnersG = 0, partnersOpp = 0, partnersOwn = 0, kids = 0, kidsOk = 0, offLeak = 0; const bad = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    const D = makeCtx({ seed, patch: gate(false) }), N = makeCtx({ seed, patch: gate(true) });
    play(D); play(N);
    if (KEY(D) === KEY(N)) same++; else bad.push('key@' + seed);
    if (D.calls() === N.calls()) rng++; else bad.push('rng@' + seed);
    const g = JSON.parse(N.G('JSON.stringify([S.gender, S.race.id])'));
    if (g[0] === 'female') female++; else if (g[0] === 'male') male++; else none++;
    if (g[1] === 'amazon' && g[0] !== 'female') amazonBad++;
    const rel = JSON.parse(N.G("JSON.stringify(S.relations.filter(r => r.subType === 'romance_candidate' || r.subType === 'child').map(r => [r.subType, r.gender || null, r.name]))"));
    rel.forEach(([t, gg, nm]) => { if (t === 'romance_candidate') { partners++; if (gg) partnersG++; if (g[0]) { partnersOwn++; if (gg && gg !== g[0]) partnersOpp++; } } else { kids++; if ((gg === 'female' && nm === '딸') || (gg === 'male' && nm === '아들')) kidsOk++; } });
    if (D.G("'gender' in S || S.relations.some(r => 'gender' in r)")) offLeak++;
  }
  console.log(`INFO W14-3 시드 ${SEEDS} · 결과 같음 ${same} · 난수 같음 ${rng} · 여 ${female} · 남 ${male} · 없음 ${none} · 연인 ${partners}(성별 ${partnersG}) · 자녀 ${kids}(딸/아들 ${kidsOk})`);
  check('W14-3a 켠 사본(= 디스크) = 끈 사본: 생애 결과 · 사건 기록 · 표지 같음(모든 시드)', same === SEEDS, bad.filter(x => /^key/.test(x)));
  check('W14-3b 켠 사본 = 끈 사본: 난수 호출 수 같음(모든 시드)', rng === SEEDS, bad.filter(x => /^rng/.test(x)));
  check('W14-3c 아마조네스 주인공은 모두 여성 · 두 성별 모두 나옴', amazonBad === 0 && female > 0 && male > 0, { female, male, none, amazonBad });
  check('W14-3d 실제 생애의 연인 모두 성별 기록 · 자녀는 딸/아들(시험이 비어 있지 않음: 연인 ≥ 10)', partners >= 10 && partnersG === partners && kidsOk === kids, { partners, partnersG, kids, kidsOk });
  check('W14-3f 실제 생애: 성별 있는 주인공의 연인은 모두 이성', partnersOwn >= 10 && partnersOpp === partnersOwn, { partnersOwn, partnersOpp });
  check('W14-3e 끈 사본 생애에는 gender 필드가 없음', offLeak === 0, offLeak);
});

test('W14-4 [변이] 시험이 결함을 잡는가(변이 사본 — 정상 코드 판정 아님)', () => {
  const m1 = makeCtx({ patch: gate(true).concat([['script.js', "if (race === 'amazon') return 'female';", '']]) });
  m1.G('startLife()');
  const am = Number(m1.G("(() => { const keep = S.lineageSeed, race = S.race, am = gachaData.races.find(r => r.id === 'amazon'); let f = 0; for (let i = 1; i <= 400; i++) { S.lineageSeed = (i * 2654435761) >>> 0; S.race = am; if (w14GenderFor(S) === 'female') f++; } S.lineageSeed = keep; S.race = race; return f; })()"));
  check('W14-4a 변이 M1(아마조네스 여성 고정 지움) → W14-1e 조건이 깨짐', am < 400, am);
  const m2 = makeCtx({ seed: 3, patch: gate(true).concat([['script.js', "function w14Pick(tag) { return w14Hash(tag) % 2 === 0 ? 'female' : 'male'; }", "function w14Pick(tag) { return Math.random() < 0.5 ? 'female' : 'male'; }"]]) });
  const d2 = makeCtx({ seed: 3, patch: gate(false) }); play(m2); play(d2);
  check('W14-4b 변이 M2(성별에 게임 난수 사용) → W14-3b 조건(난수 호출 수)이 깨짐', m2.calls() !== d2.calls(), [m2.calls(), d2.calls()]);
  const m3 = makeCtx({ patch: gate(true).concat([['script.js', "if (own && pref === 'same') return own;", '']]) });
  const r3 = []; for (let k = 0; k < 20; k++) { const a = partnerAt(m3, 'same'); if (a && a.own) r3.push(a.g === a.own); }
  check('W14-4c 변이 M3(동성 설정 무시) → W14-2a 조건이 깨짐', r3.includes(false), r3.length);
});

R.finish('w14_gender_test');
