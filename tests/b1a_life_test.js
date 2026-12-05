// B1a-3 시험 — #25 이름 짓기 · #13 삶의 결 · #31 인생 지도(결과 불변 화면 기능, DECISION_LOG v52 · v54).
// 표기: [정적] 함수 검사. [합성] prep()/startLife() 상태에 값을 넣고 endLife 를 부른다(Mock DOM). 실제 Chromium 은 b1a_browser_test, 결과 불변은 tr · lifeDigest · 48k 에서 따로 본다.
// 사용: node tests/b1a_life_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const fresh = () => { const T = makeCtx(); T.G('startLife()'); return T; };

test('B1L-1 [정적] 이름 정리: 앞뒤 공백 · 제어문자 · 꺾쇠 제거 · 12자', () => {
  const T = makeCtx();
  const c = v => T.G(`cleanPlayerName(${J(v)})`);
  check('B1L-1a 공백 정리', c('  벨  크라넬 ') === '벨 크라넬');
  check('B1L-1b 꺾쇠 · 제어문자 제거', c('<b>아이즈</b>\u0007') === 'b아이즈/b');
  check('B1L-1c 12자 자름', c('가나다라마바사아자차카타파하') === '가나다라마바사아자차카타');
  check('B1L-1d null · undefined → 빈 문자열', c(null) === '' && c(undefined) === '');
});

test('B1L-2 [합성] 삶의 결 분류: 갈래별 · 고요한 삶 · S 불변 · 난수 0', () => {
  const T = fresh(); const r0 = T.rng().calls;
  const lt = setup => { T.G('startLife()'); T.G(setup); const b = T.G('JSON.stringify(S)'); const v = T.G('lifeTexture(S)'); return { v, same: b === T.G('JSON.stringify(S)') }; };
  const base = "S.maxLevel = 0; S.feat = 0; S.deepestFloor = 0; S.job = 'retired'; S.logHistory = []; S.relations = []; S.partnerId = null; S.bond = 10; S.valis = 100; S.residenceHistory = [{}]; S.locationHistory = [{}];";
  const q = lt(base); check('B1L-2a 모두 낮음 → 고요한 삶', q.v && q.v.id === 'quiet' && q.v.label === '고요한 삶', q.v);
  const a = lt(base + 'S.maxLevel = 3; S.feat = 2; S.deepestFloor = 12;'); check('B1L-2b 모험(Lv.3 · 위업 2 · 12층) → 모험으로 새긴 삶 · 이유에 레벨 · 층', a.v.id === 'adventure' && /Lv\.3/.test(a.v.reason) && /12층/.test(a.v.reason), a.v);
  const w = lt(base + 'S.valis = 120000;'); check('B1L-2c 재물(12만) → 재물을 모은 삶', w.v.id === 'wealth' && /120000/.test(w.v.reason), w.v);
  const p = lt(base + 'S.bond = 80;'); check('B1L-2d 인연 80 → 사람으로 이어진 삶', p.v.id === 'people', p.v);
  const r = lt(base + 'S.residenceHistory = [{}, {}, {}]; S.locationHistory = [{}, {}];'); check('B1L-2e 이동 3번 → 길 위의 삶', r.v.id === 'road' && /3번/.test(r.v.reason), r.v);
  const c = lt(base + "S.job = 'blacksmith'; S.jobSince = 20; S.age = 50;"); check('B1L-2f 대장장이 30년 → 손으로 일군 삶', c.v.id === 'craft', c.v);
  const tie = lt(base + 'S.maxLevel = 2; S.valis = 80000;'); check('B1L-2g 같은 점수 → 앞 순서(모험)', tie.v.id === 'adventure', tie.v);
  check('B1L-2h 분류는 S 를 바꾸지 않음', [q, a, w, p, r, c, tie].every(x => x.same));
  check('B1L-2i 잘못된 입력 → null(예외 없음)', T.G('lifeTexture(null)') === null && T.G('lifeTexture(3)') === null);
  check('B1L-2j 분류 · 판정 중 주 난수 호출 0(startLife 제외 비교)', (() => { T.G('startLife()'); const c0 = T.rng().calls; T.G('lifeTexture(S); lifeMapCells(S)'); return T.rng().calls === c0; })());
});

test('B1L-3 [합성] 인생 지도: 칸 수 · 칸 종류 우선순위 · 화면 요소', () => {
  const T = fresh();
  T.G("S.age = 5; S.milestones = [{ age: 3, label: '첫 업적' }]; S.levelHistory = [{ age: 3, kind: 'falna' }, { age: 4, kind: 'up' }]; S.logHistory = [{ age: 1, type: 'event', text: '사건 하나' }, { age: 3, type: 'event', text: '같은 해 사건' }, { age: 2, type: 'job', text: '일 시작' }];");
  const cells = T.G('lifeMapCells(S)');
  check('B1L-3a 0~5세 6칸', cells.length === 6 && cells[0].age === 0 && cells[5].age === 5);
  check('B1L-3b 종류: 0 없음 · 1 사건 · 2 일 · 3 업적(레벨 · 사건보다 먼저) · 4 레벨 · 5 없음', J(cells.map(c => c.kind)) === J(['none', 'event', 'job', 'milestone', 'level', 'none']), cells.map(c => c.kind));
  check('B1L-3c 칸 제목: 업적 이름 · 사건 문구', cells[3].title === '3세 · 첫 업적' && cells[1].title === '1세 · 사건 하나');
  const before = T.G('JSON.stringify(S)'); T.G('renderLifeMap(S)');
  const box = T.el('life-map');
  check('B1L-3d 화면: 머리 · 격자(6칸) · 범례', box.kids.length === 3 && box.kids[1].kids.length === 6 && box.kids[1].kids[3].className === 'lm-cell lm-milestone');
  check('B1L-3e 그리기는 S 를 바꾸지 않음', before === T.G('JSON.stringify(S)'));
  T.G('S.age = 999'); check('B1L-3f 나이 상한 200(칸 201개)', T.G('lifeMapCells(S).length') === 201);
  check('B1L-3g 잘못된 기록(나이 없음 · null)은 건너뜀', (() => { T.G("S.age = 2; S.logHistory = [null, { type: 'event' }, { age: 'x', type: 'event', text: 'a' }]; S.milestones = null; S.levelHistory = undefined;"); return J(T.G('lifeMapCells(S).map(c => c.kind)')) === J(['none', 'none', 'none']); })());
});

test('B1L-4 [합성] 결과 화면: 이름 줄 · 삶의 결 · 이름 없으면 이전과 같은 첫 줄', () => {
  const T = fresh(); T.G("S.cause = '시험'; setPlayerName('  벨 ')"); T.G('endLife()');
  const out = T.el('result-content').innerText;
  check('B1L-4a 이름 있으면 첫 줄 "벨의 일생"', out.split('\n')[0] === '벨의 일생', out.split('\n')[0]);
  check('B1L-4b "삶의 결:" 줄 1개', (out.match(/^삶의 결: /mg) || []).length === 1);
  check('B1L-4c 이름은 S 밖(S 에 playerName · name 키 없음)', !('playerName' in T.S()) && !('name' in T.S()));
  const U = fresh(); U.G("S.cause = '시험'; setPlayerName('')"); U.G('endLife()');
  const V = makeCtx({ patch: [['script.js', "        ...(playerName ? [`${playerName}의 일생`] : []),   // B1a #25: 이름(표시 전용, S 밖)\n", '']] }); V.G('startLife()'); V.G("S.cause = '시험'"); V.G('endLife()');
  const u = U.el('result-content').innerText, v = V.el('result-content').innerText;
  check('B1L-4d 이름 비우면 이름 줄 없음(이름 줄을 지운 사본과 같은 결과 문구)', u === v, [u.slice(0, 60), v.slice(0, 60)]);
  check('B1L-4e 인생 지도 그려짐', U.el('life-map').kids.length === 3);
  const W = makeCtx(); W.el('player-name').value = ' 헤스티아 '; W.el('btn-start').click();
  check('B1L-4f 환생하기 버튼(기존 처리기)이 이름 칸을 읽음 · 시작 처리(로딩 화면 전환)도 그대로', W.G('playerName') === '헤스티아' && W.G('reflectionUiNext') === true);
});

test('B1L-5 [정적] 화면 파일: 이름 칸 · 인생 지도 칸', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  check('B1L-5a 시작 화면 이름 칸(최대 12자)', /<input type="text" id="player-name" maxlength="12"/.test(html));
  check('B1L-5b 결과 화면 life-map 칸 1개', (html.match(/id="life-map"/g) || []).length === 1);
});

// ChatGPT 1차 수정(2026-12-05): 은퇴 뒤 jobSince 는 은퇴 시점이므로 은퇴 기간이 근속이 되면 안 된다.
// [합성] 실제 setJob 으로 직업을 바꾸고 나이만 옮긴다(사건 진행 없음). 실제 생애 확인은 B1L-7.
const careerOf = (steps, endAge) => {
  const T = fresh(); T.G('S.maxLevel = 0; S.feat = 0; S.deepestFloor = 0; S.valis = 0; S.bond = 0; S.relations = []; S.residenceHistory = []; S.locationHistory = []; S.logHistory = [];');
  for (const [age, job] of steps) T.G(`S.age = ${age}; setJob(${J(job)})`);
  T.G(`S.age = ${endAge}`);
  const b = T.G('JSON.stringify(S)'), c0 = T.rng().calls;
  const v = T.G('lifeTexture(S)'), cc = T.G('craftCareer(S)');
  return { v, cc, same: b === T.G('JSON.stringify(S)'), rng0: T.rng().calls === c0, T };
};
test('B1L-6 [합성 · 실제 setJob] 삶의 결 은퇴자: 은퇴 기간은 근속이 아님', () => {
  const adv = careerOf([[15, 'adventurer'], [40, 'retired']], 90);
  check('B1L-6a 모험자 25년 → 은퇴 50년: 손 경력 없음(점수 0)', adv.cc.has === false && adv.cc.years === 0 && adv.v.id !== 'craft', [adv.cc, adv.v]);
  const sup = careerOf([[15, 'supporter'], [30, 'retired']], 95);
  check('B1L-6b 서포터 → 은퇴 65년: 손 경력 없음', sup.cc.has === false && sup.v.id !== 'craft', [sup.cc, sup.v]);
  const bs = careerOf([[16, 'blacksmith'], [56, 'retired']], 80);
  check('B1L-6c 대장장이 40년 → 은퇴: 손으로 일군 삶 · 대장장이 40년(은퇴 24년 제외)', bs.v.id === 'craft' && bs.cc.years === 40 && bs.cc.main === 'blacksmith' && /대장장이의 길을 걸었다 · 40년/.test(bs.v.reason), [bs.cc, bs.v]);
  const s1 = careerOf([[16, 'blacksmith'], [17, 'retired']], 18), s2 = careerOf([[16, 'blacksmith'], [17, 'retired']], 99);
  check('B1L-6d 대장장이 1년 → 은퇴: 은퇴 뒤 1년과 82년의 손 경력 · 점수가 같음', s1.cc.years === 1 && s2.cc.years === 1 && J(s1.cc) === J(s2.cc), [s1.cc, s2.cc]);
  const mix = careerOf([[15, 'farmer'], [25, 'adventurer'], [45, 'merchant'], [60, 'retired']], 99);
  check('B1L-6e 농부 10 · 모험자 20 · 상인 15 → 은퇴: 손 25년 · 대표 상인(모험자 · 은퇴 구간 제외)', mix.cc.years === 25 && mix.cc.main === 'merchant', mix.cc);
  const cur = careerOf([[20, 'healer']], 50);
  check('B1L-6f 지금 치유사 30년(은퇴 아님): 이전과 같이 근속 = 나이 − jobSince', cur.cc.years === 30 && cur.cc.main === 'healer' && cur.v.id === 'craft', cur.cc);
  const back = careerOf([[15, 'adventurer'], [40, 'retired'], [41, 'supporter'], [50, 'retired']], 90);
  check('B1L-6g 모험자 → 은퇴 → 서포터 → 은퇴: 손 경력 없음', back.cc.has === false, back.cc);
  check('B1L-6h 분류 중 S 변경 0 · 주 난수 호출 0(모든 경우)', [adv, sup, bs, s1, s2, mix, cur, back].every(x => x.same && x.rng0));
  const odd = fresh(); odd.G("S.job = 'retired'; S.jobSince = 40; S.age = 90; S.logHistory = [{ age: 10, type: 'job', text: '알 수 없는 기록' }, { age: 'x', type: 'job', text: '직업이 대장장이(으)로 바뀌었다.' }, { age: 20, type: 'job', kind: 'employer_quit', text: '직업이 대장장이(으)로 바뀌었다.' }]");
  const gap = fresh(); gap.G("S.job = 'retired'; S.jobSince = 30; S.age = 90; S.logHistory = [{ age: 20, type: 'job', text: '직업이 대장장이(으)로 바뀌었다.' }]");
  check('B1L-6j 마지막 기록이 지금 직업이 아니면(은퇴 기록 누락) 은퇴 시점(jobSince)까지만 셈: 10년', gap.G('craftCareer(S).years') === 10, gap.G('craftCareer(S)'));
  check('B1L-6i 근거 없는 기록(문구 불명 · 나이 이상 · 고용 종료 기록)은 근속으로 세지 않음', odd.G('craftCareer(S).has') === false && odd.G('craftCareer(S).years') === 0);
});
// [실제 생애] 시험 주행기로 끝까지 진행한 생애에서 은퇴자의 손 경력이 은퇴 기간을 포함하지 않는지 본다.
test('B1L-7 [실제 생애] 시드 40개 완주: 손 경력 ≤ 은퇴 전 손 직업 기간 · 분류 S 변경 0 · 난수 0', () => {
  const DRIVER = fs.readFileSync(path.join(__dirname, 'lib', 'driver_core.js'), 'utf8');
  let done = 0, retired = 0, bad = [], dirty = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const T = makeCtx({ seed, timers: 'sync' }); require('vm').runInContext(DRIVER, T.ctx);
    T.G('startLife()'); let g = 0;
    while (!T.S().cause && g++ < 6000) { const u = T.buttons().filter(b => typeof b.onclick === 'function'); if (!u.length) break; T.ctx.__usable = u; const p = T.G('driverChoose(__usable, S.pendingFollowup)'); if (!p || !p.button) break; p.button.onclick(); }
    if (!T.S().cause) continue; done++;
    const b = T.G('JSON.stringify(S)'), c0 = T.rng().calls; const cc = T.G('craftCareer(S)'); T.G('lifeTexture(S)');
    if (b !== T.G('JSON.stringify(S)') || T.rng().calls !== c0) dirty++;
    if (T.S().job === 'retired') { retired++; const lim = T.G("(() => { const e = S.logHistory.filter(x => x && x.type === 'job' && x.kind == null); let y = 0; for (let i = 0; i + 1 < e.length; i++) if (CRAFT_JOBS.some(j => e[i].text === `직업이 ${JOB_LABELS[j]}(으)로 바뀌었다.`)) y += e[i + 1].age - e[i].age; return y; })()"); if (cc.years > lim || cc.years > T.S().jobSince) bad.push([seed, cc.years, lim, T.S().jobSince]); }
  }
  check('B1L-7a 40생애 완주', done === 40, done);
  check('B1L-7b 은퇴자 손 경력 ≤ 은퇴 전 손 직업 기간 · ≤ 은퇴 나이', bad.length === 0, bad.slice(0, 5));
  check('B1L-7c 분류 S 변경 0 · 난수 0', dirty === 0, dirty);
  console.log(`  (참고) 은퇴자로 끝난 생애 ${retired}/${done}`);
});
test('B1L-8 [합성] 인생 지도 200세 초과: 머리말에 생략 사실', () => {
  const T = fresh(); T.G('S.age = 260'); T.G('renderLifeMap(S)');
  check('B1L-8a 머리말 "200세까지 · 이후 60년 생략"', T.el('life-map').kids[0].textContent === '인생 지도 (200세까지 · 이후 60년 생략)', T.el('life-map').kids[0].textContent);
  const U = fresh(); U.G('S.age = 200'); U.G('renderLifeMap(S)');
  check('B1L-8b 200세 이하면 "인생 지도" 그대로', U.el('life-map').kids[0].textContent === '인생 지도');
});

// ChatGPT 1차 재검수(2026-12-05) 수정 2: craftCareer 경계 사례. [합성] 기록을 직접 넣는다(setJob 이 만드는 문구 꼴 그대로). 목표: 근거 없는 기록으로 손 경력이 늘지 않음.
const JL = (age, label) => ({ age, type: 'job', text: `직업이 ${label}(으)로 바뀌었다.` });
const cc9 = (job, since, age, logs) => { const T = fresh(); T.G(`S.job = ${J(job)}; S.jobSince = ${J(since)}; S.age = ${age}; S.logHistory = ${J(logs)}`); const b = T.G('JSON.stringify(S)'), c0 = T.rng().calls; const v = T.G('craftCareer(S)'); T.G('lifeTexture(S)'); return { v, same: b === T.G('JSON.stringify(S)'), rng0: T.rng().calls === c0 }; };
test('B1L-9 [합성] craftCareer 경계: 불명 기록 · 나이 역전 · 같은 나이 · 누락 · 은퇴 뒤 재취업', () => {
  const r = [];
  const a = cc9('retired', 50, 90, [JL(20, '대장장이'), { age: 30, type: 'job', text: '직업이 마법사(으)로 바뀌었다.' }, JL(40, '상인'), JL(50, '은퇴자')]); r.push(a);
  check('B1L-9a 대장장이 → 불명 직업(나이 정상) → 상인 → 은퇴: 대장장이는 불명 기록 나이에서 끝(10년) · 불명 구간 0 · 상인 10 = 20', a.v.years === 20 && a.v.main === 'blacksmith', a.v);
  const b = cc9('retired', 50, 90, [JL(20, '대장장이'), { age: 'x', type: 'job', text: '직업이 마법사(으)로 바뀌었다.' }, JL(40, '상인'), JL(50, '은퇴자')]); r.push(b);
  check('B1L-9b 불명 기록의 나이가 비정상이면 앞 대장장이 구간은 끝을 알 수 없어 0(보수적) · 상인 10', b.v.years === 10 && b.v.main === 'merchant', b.v);
  const c = cc9('retired', 20, 90, [JL(30, '대장장이'), JL(20, '은퇴자')]); r.push(c);
  check('B1L-9c 나이 역전(대장장이 30 → 은퇴 20): 0년', c.v.years === 0 && c.v.has === false, c.v);
  const d = cc9('retired', 40, 90, [JL(30, '대장장이'), JL(30, '상인'), JL(40, '은퇴자')]); r.push(d);
  check('B1L-9d 같은 나이 변경(대장장이 30 · 상인 30): 대장장이 0 · 상인 10', d.v.years === 10 && d.v.main === 'merchant', d.v);
  const e = cc9('retired', 60, 90, [JL(20, '대장장이'), JL(60, '은퇴자')]); r.push(e);
  check('B1L-9e 중간 기록 누락(모험자 30 이 빠짐): 다음 기록(60)까지로 묶임 · 은퇴 뒤 30년은 더하지 않음(40)', e.v.years === 40, e.v);
  const f = cc9('retired', 40, 90, [JL(20, '대장장이')]); r.push(f);
  check('B1L-9f 은퇴 기록 누락: jobSince(40)까지만 · 20년', f.v.years === 20, f.v);
  const g = cc9('blacksmith', 50, 70, [JL(20, '대장장이'), JL(40, '은퇴자'), JL(50, '대장장이')]); r.push(g);
  check('B1L-9g 은퇴 뒤 손 직업 재취업: 20 + 지금 20 = 40(은퇴 10년 제외)', g.v.years === 40 && g.v.main === 'blacksmith', g.v);
  const h = cc9('retired', 40, 90, [{ age: 20, type: 'job', text: '직업이 마법사(으)로 바뀌었다.' }, { age: 30, type: 'job', text: '알 수 없는 문구' }]); r.push(h);
  check('B1L-9h 근거 없는 기록만: 손 경력 없음', h.v.has === false && h.v.years === 0, h.v);
  const i = cc9('retired', 40, 90, [JL(20, '대장장이'), JL(-5, '상인'), JL(40, '은퇴자')]); r.push(i);
  check('B1L-9i 음수 나이 기록(상인 −5): 근거 없음 → 앞 대장장이 구간 0 · 상인 구간도 0(첫 판에서는 상인 45년으로 과대 계산 — 재검수 시험으로 발견해 고침)', i.v.years === 0 && i.v.has === false, i.v);
  const k = cc9('retired', 40, 50, [JL(20, '대장장이'), JL(70, '상인'), JL(40, '은퇴자')]); r.push(k);
  check('B1L-9l 지금 나이(50)보다 큰 나이 기록(상인 70): 근거 없음 → 앞 대장장이 0 · 상인 0', k.v.years === 0, k.v);
  check('B1L-9j 모든 경우 S 직렬화 불변 · 주 난수 0', r.every(x => x.same && x.rng0));
  // [실제 생애] setJob 은 직업이 바뀔 때마다 기록을 남긴다 → 실제 생애 끝에서 마지막 해석 가능 기록 = 지금 직업(기록 누락 없음)
  const DRIVER = fs.readFileSync(path.join(__dirname, 'lib', 'driver_core.js'), 'utf8'); let bad = [], n = 0;
  for (let seed = 101; seed <= 120; seed++) {
    const T = makeCtx({ seed, timers: 'sync' }); require('vm').runInContext(DRIVER, T.ctx); T.G('startLife()'); let gg = 0;
    while (!T.S().cause && gg++ < 6000) { const u = T.buttons().filter(b => typeof b.onclick === 'function'); if (!u.length) break; T.ctx.__usable = u; const p = T.G('driverChoose(__usable, S.pendingFollowup)'); if (!p || !p.button) break; p.button.onclick(); }
    if (!T.S().cause) continue; n++;
    const last = T.G("(() => { const by = new Map(Object.entries(JOB_LABELS).map(([k, v]) => [v, k])); const e = S.logHistory.filter(x => x && x.type === 'job' && x.kind == null).map(x => { const m = /^직업이 (.+)\\(으\\)로 바뀌었다\\.$/.exec(x.text); return m && by.has(m[1]) ? [x.age, by.get(m[1])] : null; }); return { all: e.every(Boolean), last: e.length ? e[e.length - 1] : null, mono: e.every((x, k) => !k || !x || !e[k - 1] || x[0] >= e[k - 1][0]) }; })()");
    const s = T.S(); if (!last.all || !last.mono || (last.last ? last.last[1] !== s.job || last.last[0] !== s.jobSince : s.job !== 'child')) bad.push([seed, last, s.job, s.jobSince]);
  }
  check('B1L-9k [실제 생애 20개] 직업 기록 모두 해석 가능 · 나이 단조 · 마지막 기록 = 지금 직업 · jobSince', n === 20 && bad.length === 0, bad.slice(0, 3));
});

R.finish('b1a_life_test');
