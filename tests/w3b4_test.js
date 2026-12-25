// W-3 · B4 · W13(전쟁유희 · 길드 · 신회 · 동기 동료 · 승진 · 오라리오의 큰 사건) 시험(설계 D-B4_W13_DESIGN_r1, 루카 카드 2026-12-11 "권장안 전부(W-3도 함께)").
// 표기: [정적] 소스 검사. [합성] startLife() 뒤 상태를 맞추고 함수를 부른다(Mock DOM). [실제 경로] startLife → 버튼 click · nextYear 로 생애 끝까지(Mock DOM, 시드 고정, 켠 사본).
// 켠 동작은 격리 사본 패치로만 본다(디스크 기본값 = 모두 꺼짐). 비율 · 직급 · 이름은 게임 고유 규칙.
// 사용: node tests/w3b4_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter, setAge, snap } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const W3L = (JS.match(/const W3_GATES = \{[^}]*\};/g) || [])[0], B4L = (JS.match(/const B4_GATES = \{[^}]*\};/g) || [])[0];
const W3OFF = 'const W3_GATES = { wargame: false, guild: false, denatus: false };', B4OFF = 'const B4_GATES = { companion: false, promotion: false, canonEvents: false };';
const gate = (w = {}, b = {}) => {
  const tw = `const W3_GATES = { wargame: ${!!w.wargame}, guild: ${!!w.guild}, denatus: ${!!w.denatus} };`, tb = `const B4_GATES = { companion: ${!!b.companion}, promotion: ${!!b.promotion}, canonEvents: ${!!b.canonEvents} };`;
  return [...(W3L && W3L !== tw ? [['script.js', W3L, tw]] : []), ...(B4L && B4L !== tb ? [['script.js', B4L, tb]] : [])];
};
const ALL = gate({ wargame: 1, guild: 1, denatus: 1 }, { companion: 1, promotion: 1, canonEvents: 1 }).concat(require('./lib_sc18_gates.js').SC18_OFF);   // 2026-12-14 #18 활성화(루카 카드 "켜고 기준선 갱신") 의도적 시험 변경: W3/B4 단독 동작을 보려고 SC 관문은 끈 사본(#18 은 sc18_test 가 본다)
const BLK = (() => { const a = JS.indexOf('// ── W-3 · B4 · W13'); const b = JS.indexOf('\n// ── ', a + 10); return JS.slice(a, b > a ? b : undefined); })();
const CODE = BLK.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
const IDS = ['w3_wargame_watch', 'w3_wargame_support', 'w3_guild_register', 'w3_magic_stone', 'w3_guild_quest', 'w3_denatus_news', 'b4_companion_dive', 'b4_companion_work', 'b4_companion_news', 'b4_promotion', 'b4_monster_festival', 'b4_city_rumor', 'b4_city_upheaval'];   // b4_city_upheaval = N5(루카 카드 2026-12-11 "권장안 전부")
// 원작 인물 이름(일부, 문구에 쓰지 않음 검사용 — 루카 원칙 2026-12-11)
const CANON = ['벨', '아이즈', '헤스티아', '로키', '프레이야', '릴리', '벨프', '미코토', '하루히메', '베이트', '핀', '리베리아', '가레스', '오타르', '에이나', '류', '시르', '헤르메스', '아폴론', '이슈타르', '가네샤', '헤파이스토스', '미아흐', '나자', '크로조', '레피야', '티오나', '티오네'];
const logs = T => T.G('S.logHistory.map(x => x.text)');
const life = (T, max = 600) => { for (let i = 0; i < max && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) bs[0].click(); else T.G('nextYear()'); } };

test('W-0 [정적] 관문 줄 · 블록 · 연결 · 원작 인물 없음', () => {
  // 2026-12-11 W3 · B4 · A2 활성화(루카 카드 "둘 다 켜고 기준선 한 번 갱신") 의도적 시험 변경: 디스크 기본값은 켬. 꺼짐 동작은 끈 사본(패치)으로 본다.
  check('W-0a 디스크 관문 줄 = 모두 켬(각 1회)', W3L === 'const W3_GATES = { wargame: true, guild: true, denatus: true };' && B4L === 'const B4_GATES = { companion: true, promotion: true, canonEvents: true };' && JS.split('const W3_GATES = ').length === 2 && JS.split('const B4_GATES = ').length === 2, { W3L, B4L });
  check('W-0b 블록 안에 Math.random 없음(난수 0)', CODE.length > 3000 && !/Math\.random/.test(CODE));
  check('W-0c 해마다 연결 1회 · 사건 본문 연결 1회 · 요약 연결 1회', JS.split('b2mYearly(); w3b4Yearly();').length === 2 && JS.split("typeof b4EventText === 'function' ? b4EventText(e)").length === 2 && JS.split('b4SummaryLines(S)').length === 2);
  const texts = BLK.match(/'[^']*[가-힣][^']*'/g) || [];
  const hit = CANON.filter(n => texts.some(t => new RegExp('(^|[^가-힣])' + n + '(은|는|이|가|을|를|과|와|의|에게|[^가-힣]|$)').test(t.slice(1, -1))));
  check('W-0d 문구에 원작 인물 이름 없음(낱말 단위)', hit.length === 0, hit);
  check('W-0e 동료 이름 목록이 원작 인물 이름과 겹치지 않음', !CANON.some(n => /cmpNames: Object\.freeze\(\[([^\]]*)\]/.exec(BLK)[1].includes(`'${n}'`)));
  check('W-0f S.relations · S.talent · S.level · S.abil 쓰기 없음', !/S\.relations\s*[=.]|S\.talent\s*=[^=]|S\.level\s*=[^=]|S\.abil\b/.test(CODE));
});

test('W-1 [합성 · 꺼짐 = 끈 사본] 사건 없음 · 상태 없음 · 연결 전후 같음', () => {
  const OFF = gate({}, {}).concat(require('./lib_sc18_gates.js').SC18_OFF);   /* 2026-12-14 #18 활성화 의도적 시험 변경: SC 관문도 끔 */   // 2026-12-11 W3 · B4 · A2 활성화(루카 카드 "둘 다 켜고 기준선 한 번 갱신") 의도적 시험 변경: 디스크 기본값은 켬. 꺼짐 동작은 끈 사본(패치)으로 본다.
  const T = makeCtx({ patch: OFF }); T.G('startLife()');
  check('W-1a EVENTS 에 새 사건 없음', IDS.every(id => !T.G(`EVENTS.some(e => e.id === ${JSON.stringify(id)})`)));
  let same = 0;
  for (let seed = 1; seed <= 16; seed++) {
    const A = makeCtx({ seed, patch: OFF }), B = makeCtx({ seed, patch: [...OFF, ...(JS.includes('b2mYearly(); w3b4Yearly();') ? [['script.js', 'b2mYearly(); w3b4Yearly();', 'b2mYearly();']] : [])] });   // 연결이 없는 사본(변이)에서는 같은 사본끼리(연결 여부는 W-0c)
    for (const X of [A, B]) { X.G('startLife()'); life(X, 80); }
    if (A.calls() === B.calls() && snap(A.S()) === snap(B.S())) same++;
  }
  check('W-1b 16시드 80단계: 꺼짐 = 연결 없음(난수 호출 수 · S 전체)', same === 16, same);
  const T2 = makeCtx({ seed: 3, patch: OFF }); T2.G('startLife()'); life(T2, 200);
  check('W-1c 꺼짐: b4Companions · b4JobRank 없음 · b4_ 표지 없음', T2.S().b4Companions === undefined && T2.S().b4JobRank === undefined && !T2.S().flags.some(f => /^b4_/.test(f)));
});

test('W-2 [합성 · 켬] 관문별 사건 · 지역 · 던전 조건', () => {
  const T = makeCtx({ patch: ALL }); T.G('startLife()');
  check('W-2a 13개 사건 모두 1회씩 있음', IDS.every(id => T.G(`EVENTS.filter(e => e.id === ${JSON.stringify(id)}).length`) === 1));
  const dun = T.G(`EVENTS.filter(e => /^(w3_|b4_)/.test(e.id) && (EVENT_AREA[e.id] || []).includes('dungeon')).map(e => ({ id: e.id, job: e.cond.job, ce: e.cond.canEnterDungeon, dr: e.cond.dungeonReach }))`);
  check('W-2b 던전 사건은 모험자 · 던전 진입 조건만(비모험자 노출 없음)', dun.length === 2 && dun.every(d => JSON.stringify(d.job) === '["adventurer"]' && d.ce === true && d.dr === true), dun);
  // 2026-12-11 활성화 때 발견(p4 FA-T2d · engine_p2 EN-12c): w3_magic_stone 이 지상 지역인데 dungeonReach 를 갖고 있었다 → locationIn ['orario'] 로 바꿈. P4 계약(dungeonReach 는 던전 지역 사건에만)을 여기서도 본다.
  const surfDR = T.G(`EVENTS.filter(e => /^(w3_|b4_)/.test(e.id) && !(EVENT_AREA[e.id] || []).includes('dungeon') && e.cond && 'dungeonReach' in e.cond).map(e => e.id)`);
  check('W-2i 지상 W3/B4 사건에 dungeonReach 없음(P4 계약) · 마석 환전은 오라리오 · 모험자 · 던전 진입 가능', surfDR.length === 0 && T.G("JSON.stringify(EVENTS.find(e => e.id === 'w3_magic_stone').cond.locationIn)") === '["orario"]' && T.G("EVENTS.find(e => e.id === 'w3_magic_stone').cond.canEnterDungeon") === true, surfDR);
  const only = (w, b, want) => { const X = makeCtx({ patch: gate(w, b) }); X.G('startLife()'); const got = IDS.filter(id => X.G(`EVENTS.some(e => e.id === ${JSON.stringify(id)})`)); return JSON.stringify(got) === JSON.stringify(want) ? true : got; };
  check('W-2c wargame 만 → 2개', only({ wargame: 1 }, {}, ['w3_wargame_watch', 'w3_wargame_support']) === true);
  check('W-2d guild 만 → 3개', only({ guild: 1 }, {}, ['w3_guild_register', 'w3_magic_stone', 'w3_guild_quest']) === true);
  check('W-2e denatus 만 → 1개', only({ denatus: 1 }, {}, ['w3_denatus_news']) === true);
  check('W-2f companion 만 → 3개', only({}, { companion: 1 }, ['b4_companion_dive', 'b4_companion_work', 'b4_companion_news']) === true);
  check('W-2g promotion 만 → 1개', only({}, { promotion: 1 }, ['b4_promotion']) === true);
  check('W-2h canonEvents 만 → 3개(N5 도시 사건 포함)', only({}, { canonEvents: 1 }, ['b4_monster_festival', 'b4_city_rumor', 'b4_city_upheaval']) === true);
});

const famPrep = (T, job = 'adventurer', fid) => { T.G(`S.familia = gachaData.familias.find(f => f.id === ${JSON.stringify(fid || 'ganesha')}) || gachaData.familias[1]; S.familiaAt = S.age; S.job = ${JSON.stringify(job)};`); };
test('W-3 [합성 · 켬] 동기 동료: 생성 · 분포 · 진행 · 소식 · 소속 변경', () => {
  const cnt = { 1: 0, 2: 0, 3: 0 }; let uniq = true, det = true;
  for (let s = 1; s <= 400; s++) {
    const T = makeCtx({ seed: s, patch: gate({}, { companion: 1 }) }); T.G('startLife()'); setAge(T.S(), 16); famPrep(T);
    const c0 = T.calls(); T.G('b4CompanionsInit()'); if (T.calls() !== c0) det = false;
    const L = T.S().b4Companions.list; cnt[L.length]++; if (new Set(L.map(c => c.name)).size !== L.length) uniq = false;
  }
  check(`W-3a 동료 수 분포 1:2:3 ≈ 50:35:15(${JSON.stringify(cnt)})`, cnt[1] > 160 && cnt[1] < 240 && cnt[2] > 105 && cnt[2] < 175 && cnt[3] > 35 && cnt[3] < 95, cnt);
  { const CC = (JS.match(/cmpCount: Object\.freeze\(\[[^\n]*?\]\]\)/) || [])[0]; let dup = 0; for (let s = 1; s <= 300; s++) { const X = makeCtx({ seed: s, patch: [...gate({}, { companion: 1 }), ...(CC ? [['script.js', CC, 'cmpCount: Object.freeze([[3, 100]])']] : [])] }); X.G('startLife()'); setAge(X.S(), 16); famPrep(X); X.G('b4CompanionsInit()'); const L = X.S().b4Companions.list; if (new Set(L.map(c => c.name)).size !== L.length) dup++; } if (dup) uniq = false; }
  check('W-3b 이름 겹침 없음(3명 사본 300시드 포함) · 생성에 난수 0', uniq && det);
  const T = makeCtx({ seed: 7, patch: gate({}, { companion: 1 }) }); T.G('startLife()'); setAge(T.S(), 16); famPrep(T); T.G('b4CompanionsInit()');
  T.G("S.b4Companions.list.forEach(c => { c.since = 10; })");
  let news = 0, dead = 0, lv = 0, flagOk = true;
  for (let a = 17; a <= 60; a++) { setAge(T.S(), a); T.G('b4CompanionsYearly()'); const n = T.S().b4Companions.news; if (n && n.age === a) { news++; if (!T.S().flags.includes('b4_cmp_news')) flagOk = false; } else if (T.S().flags.includes('b4_cmp_news')) flagOk = false; }
  T.S().b4Companions.list.forEach(c => { if (c.status === 'dead') dead++; lv = Math.max(lv, c.level); });
  check('W-3c 해마다 진행: 소식 있는 해만 b4_cmp_news 표지(한 해만)', flagOk && news > 0, { news });
  check('W-3d 상태 값 정해진 것만', T.S().b4Companions.list.every(c => ['active', 'dead', 'retired', 'apart', 'moved'].includes(c.status)));
  { const PM = (JS.match(/cmpPermille: Object\.freeze\(\{[^}]*\}\)/) || [])[0]; const X = makeCtx({ seed: 7, patch: [...gate({}, { companion: 1 }), ...(PM ? [['script.js', PM, 'cmpPermille: Object.freeze({ levelUp: 900, retire: 0, death: 0, workMove: 0 })']] : [])] }); X.G('startLife()'); setAge(X.S(), 16); famPrep(X); X.G('b4CompanionsInit()'); X.G('S.b4Companions.list.forEach(c => { c.since = 10; })');
    for (let a = 17; a <= 40; a++) { setAge(X.S(), a); X.G('b4CompanionsYearly()'); }
    const mx = Math.max(...X.S().b4Companions.list.map(c => c.level)); check('W-3d2 [합성 · 레벨업 90% 사본] 동료 레벨 상한 5', mx === 5, mx); }
  const T2 = makeCtx({ seed: 9, patch: gate({}, { companion: 1 }) }); T2.G('startLife()'); setAge(T2.S(), 16); famPrep(T2, 'blacksmith', 'hephaestus'); T2.G('b4CompanionsInit()'); T2.G("S.b4Companions.list.forEach(c => { c.since = 10; })");
  for (let a = 17; a <= 70; a++) { setAge(T2.S(), a); T2.G('b4CompanionsYearly()'); }
  const T4 = makeCtx({ seed: 9, patch: gate({}, { companion: 1 }) }); T4.G('startLife()'); setAge(T4.S(), 16); famPrep(T4, 'blacksmith', 'hephaestus'); T4.G('b4CompanionsInit()'); setAge(T4.S(), 17); famPrep(T4, 'blacksmith', 'ganesha'); T4.G('b4CompanionsYearly()');
  check('W-3f 소속이 바뀌면 이전 동료는 헤어짐(active 아님) · 새 동료 생성', T4.S().b4Companions.list.filter(c => c.familia === 'hephaestus').length > 0 && T4.S().b4Companions.list.filter(c => c.familia === 'hephaestus').every(c => c.status === 'apart') && T4.S().b4Companions.list.some(c => c.familia === 'ganesha' && c.status === 'active'), T4.S().b4Companions.list);
  check('W-3e 비모험자 동료는 죽음 · 은퇴 · 레벨 없음(이직만)', T2.S().b4Companions.list.every(c => !c.adventurer && c.level === 1 && ['active', 'moved'].includes(c.status)), T2.S().b4Companions.list);
  T2.G('S.familia = null'); T2.G('b4CompanionsYearly()');
  // 2026-12-11 N1(루카 카드 "권장안 전부") 의도적 시험 변경: 소속이 없어져도 동기 대상 직업이면 '같은 해에 같은 직업을 시작한 동기'가 새로 생긴다. 파밀리아 동료는 모두 헤어짐.
  check('W-3g 소속이 없어지면 파밀리아 동료는 모두 헤어짐 · 직업 동기(familia null)가 새로 생김', T2.S().b4Companions.list.filter(c => c.familia === 'hephaestus').every(c => c.status !== 'active') && T2.S().b4Companions.list.some(c => c.familia === null && c.status === 'active') && /^job:blacksmith@/.test(T2.S().b4Companions.key), T2.S().b4Companions);
  T2.G("S.job = 'retired'"); T2.G('b4CompanionsYearly()');
  check('W-3g2 소속도 동기 대상 직업도 없으면 모두 헤어짐 · b4_cmp_active 표지 없음', T2.S().b4Companions.list.every(c => c.status !== 'active') && !T2.S().flags.includes('b4_cmp_active'));
  const T3 = makeCtx({ seed: 11, patch: gate({}, { companion: 1 }) }); T3.G('startLife()'); setAge(T3.S(), 16); famPrep(T3); T3.G('b4CompanionsInit()');
  const name = T3.S().b4Companions.list[0].name; T3.G('S.b4Companions.list.length = 1');
  const tx = T3.G("b4EventText(EVENTS.find(e => e.id === 'b4_companion_dive'))");
  check('W-3h 동료 사건 본문에 동료 이름 · 성격', tx.includes(name) && tx.includes('함께 던전에 들어갔다'), tx);
  T3.G("S.b4Companions.news = { i: 0, kind: 'dead', age: S.age }");
  check('W-3i 소식 본문(죽음)', T3.G("b4EventText(EVENTS.find(e => e.id === 'b4_companion_news'))").includes(name + (/[가-힣]/.test(name) ? '' : '')) && T3.G("b4EventText(EVENTS.find(e => e.id === 'b4_companion_news'))").includes('돌아오지 못했다'));
});

test('W-4 [합성 · 켬] 승진: 문턱 · 수락 · 거절 · 전직', () => {
  const T = makeCtx({ seed: 5, patch: gate({}, { promotion: 1 }) }); T.G('startLife()'); setAge(T.S(), 18);
  T.G("setJob('blacksmith')"); const since = T.G('S.jobSince');
  const at = y => { setAge(T.S(), since + y); T.G('b4PromotionYearly()'); return { ready: T.S().flags.includes('b4_promo_ready'), R: JSON.parse(JSON.stringify(T.S().b4JobRank)) }; };
  let r = at(0); check('W-4a 0년: 제안 없음 · 직급 0', !r.ready && r.R.rank === 0, r);
  r = at(2); check('W-4b 2년: 제안 없음', !r.ready, r);
  r = at(3); check('W-4c 3년: 제안(숙련) 표지', r.ready && r.R.offer === 1, r);
  check('W-4d 제안 본문에 연수 · 직급 이름', T.G("b4EventText(EVENTS.find(e => e.id === 'b4_promotion'))").includes("3년, 공방 주인이 '숙련 대장장이' 자리를"));
  T.G("S.flags.push('b4_promo_no')"); r = at(4); check('W-4e 거절: 직급 그대로 · 표지 정리 · 같은 직급 다시 묻지 않음', r.R.rank === 0 && r.R.asked === 1 && !r.ready && !T.S().flags.some(f => /^b4_promo/.test(f)), r);
  r = at(8); check('W-4f 8년: 다음 직급(공방 장인) 제안', r.ready && r.R.offer === 2, r);
  T.G("S.flags.push('b4_promo_yes')"); r = at(9); check('W-4g 수락: 직급 2 기록', r.R.rank === 2 && !r.ready, r);
  check('W-4h 요약 줄: 직급', T.G('b4SummaryLines(S)').includes('직급: 공방 장인'));
  T.G("setJob('merchant')"); r = at(0); const r2 = (setAge(T.S(), T.G('S.jobSince')), T.G('b4PromotionYearly()'), JSON.parse(JSON.stringify(T.S().b4JobRank)));
  check('W-4i 전직: 새 직업 직급 0부터', r2.job === 'merchant' && r2.rank === 0, r2);
  T.G("setJob('adventurer')"); setAge(T.S(), T.G('S.jobSince') + 9); T.G('b4PromotionYearly()');
  check('W-4j 모험자는 승진 없음(레벨이 그 역할)', !T.S().flags.includes('b4_promo_ready'));
});

test('W-6 [합성 · 켬] 권장안 반영(루카 카드 2026-12-11): N1 무소속 동기 · N2 종족 · N3 부상 · N5 도시 사건 · B1 승진 가중치', () => {
  // N1
  const A = makeCtx({ seed: 21, patch: gate({}, { companion: 1 }) }); A.G('startLife()'); setAge(A.S(), 18); A.G("S.familia = null; setJob('merchant')");
  const c0 = A.calls(); A.G('b4CompanionsYearly()');
  const AC = A.S().b4Companions;
  check('W-6a N1 무소속 직장인: 같은 해 같은 직업 동기 생성(키 job:merchant@시작 나이, familia null) · 난수 0', !!AC && AC.key === 'job:merchant@' + A.G('S.jobSince') && AC.list.length >= 1 && AC.list.every(c => c.familia === null && c.job === 'merchant' && !c.adventurer) && A.calls() === c0 && A.S().flags.includes('b4_cmp_active'), AC);
  const B = makeCtx({ seed: 22, patch: gate({}, { companion: 1 }) }); B.G('startLife()'); setAge(B.S(), 18); B.G("S.familia = null; S.job = 'adventurer'; S.jobSince = 18;"); B.G('b4CompanionsYearly()');
  const hasB = !!B.S().b4Companions; if (hasB) { B.G('S.b4Companions.list.length = 1'); B.G("S.b4Companions.news = { i: 0, kind: 'dead', age: S.age }"); }   // 변이(동기 없음)에서도 예외 없이 실패로 끝나게
  check('W-6b N1 무소속 모험자 동기 · 죽음 소식은 "같은 해에 모험을 시작한"', hasB && B.S().b4Companions.list[0].adventurer === true && B.G("b4EventText(EVENTS.find(e => e.id === 'b4_companion_news'))").includes('같은 해에 모험을 시작한'));
  const Cc = makeCtx({ seed: 23, patch: gate({}, { companion: 1 }) }); Cc.G('startLife()'); setAge(Cc.S(), 12); Cc.G("S.familia = null; S.job = 'child';"); Cc.G('b4CompanionsYearly()');
  check('W-6c N1 동기 대상 직업이 아니면(child) 동료 없음', Cc.S().b4Companions === undefined);
  // N2
  const races = {}; let det = true;
  for (let s = 1; s <= 400; s++) { const T = makeCtx({ seed: s, patch: gate({}, { companion: 1 }) }); T.G('startLife()'); setAge(T.S(), 16); famPrep(T); T.G('b4CompanionsInit()'); const L1 = T.G('S.b4Companions.list.map(c => c.race)'); T.G('S.b4Companions = undefined'); T.G('b4CompanionsInit()'); if (JSON.stringify(L1) !== JSON.stringify(T.G('S.b4Companions.list.map(c => c.race)'))) det = false; L1.forEach(r => { races[r] = (races[r] || 0) + 1; }); }
  console.log('INFO W-6d 동료 종족 분포(400시드) ' + JSON.stringify(races));
  check('W-6d N2 종족: 모든 동료에 종족 · 아마조네스 · 제노스 없음 · 5종 이상 · 같은 시드 같은 종족', !races.null && !races.undefined && !races.amazon && !races.xenos && Object.keys(races).length >= 5 && races.human > races.elf && det, races);
  const D = makeCtx({ seed: 11, patch: gate({}, { companion: 1 }) }); D.G('startLife()'); setAge(D.S(), 16); famPrep(D); D.G('b4CompanionsInit()'); D.G('S.b4Companions.list.length = 1'); const lab = D.G('b4RaceLabel(S.b4Companions.list[0].race)');
  check('W-6e N2 종족 이름이 사건 본문 · 요약 줄에 나옴(표시만)', lab.length > 0 && D.G("b4EventText(EVENTS.find(e => e.id === 'b4_companion_dive'))").includes(lab + ' 동료') && D.G('b4SummaryLines(S)').some(t => t.startsWith('동기: ') && t.includes(lab)), lab);
  // N3
  let inj = 0, rec = 0, ret = 0, follow = true, hpSame = true, pickOk = true;
  for (let s = 1; s <= 40; s++) {
    const T = makeCtx({ seed: s, patch: gate({}, { companion: 1 }) }); T.G('startLife()'); setAge(T.S(), 16); famPrep(T); T.G('b4CompanionsInit()'); T.G('S.b4Companions.list.forEach(c => { c.since = 10; })');
    const hp0 = T.S().hp;
    for (let a = 17; a <= 45; a++) {
      setAge(T.S(), a); const before = T.G('S.b4Companions.list.map(c => c.injured)'); T.G('b4CompanionsYearly()');
      const n = T.S().b4Companions.news; if (n && n.age === a) { if (n.kind === 'injured') inj++; if (n.kind === 'recovered') rec++; }
      before.forEach((v, i) => { if (v != null) { const c = T.S().b4Companions.list[i]; if (c.injured != null) follow = false; if (c.status === 'retired') ret++; } });
      if (T.G('S.b4Companions.list.some(c => c.injured != null && c.status === "active")')) { const p = T.G("(function(){ const c = b4CompanionPick(true); return c ? c.injured : 'none'; })()"); if (p !== 'none' && p != null) pickOk = false; }
    }
    if (T.S().hp !== hp0 || T.S().cause) hpSame = false;
  }
  check(`W-6f N3 동료 부상 발생 · 다음 해 회복 또는 은퇴(부상 ${inj} · 회복 소식 ${rec} · 부상 뒤 은퇴 ${ret})`, inj > 0 && rec > 0 && ret > 0 && follow, { inj, rec, ret, follow });
  check('W-6g N3 동료 부상은 플레이어 hp · 사망과 무관 · 다친 동료는 던전 동행에서 빠짐', hpSame && pickOk);
  const E = makeCtx({ seed: 11, patch: gate({}, { companion: 1 }) }); E.G('startLife()'); setAge(E.S(), 16); famPrep(E); E.G('b4CompanionsInit()'); E.G('S.b4Companions.list.length = 1'); E.G("S.b4Companions.list[0].injured = S.age; S.b4Companions.news = { i: 0, kind: 'injured', age: S.age }");
  check('W-6h N3 부상 소식 본문 · 요약 줄 "부상"', E.G("b4EventText(EVENTS.find(e => e.id === 'b4_companion_news'))").includes('크게 다쳐') && E.G('b4SummaryLines(S)').some(t => t.includes(', 부상')));
  // r3(ChatGPT r2 1차 수정 1): 던전 동행 적격 = 활동 · 모험자 · 부상 아님. 사건 후보(b4_cmp_dive 표지)와 실제 선택(b4CompanionPick(true))이 같아야 한다.
  const diveCtx = (seed, list) => {   // [합성] 플레이어 = 오라리오 · 팔나 · 모험자. 동료 목록을 정해 넣고(since 99 = 그해 진행 없음) 해마다 갱신 1번
    const T = makeCtx({ seed, patch: gate({}, { companion: 1 }) }); T.G('startLife()'); setAge(T.S(), 16); famPrep(T, 'adventurer');
    T.G("if (!S.flags.includes('falna')) S.flags.push('falna'); S.location = { regionId: 'orario', since: 0 }; S.residence = { regionId: 'orario', since: 0 }; S.falnaState = 'active';");
    T.G('b4CompanionsInit()'); T.G(`S.b4Companions.list = ${JSON.stringify(list)}.map((c, i) => ({ name: 'N' + i, trait: '말수가 적지만 믿음직한', race: 'human', familia: 'ganesha', job: 'adventurer', since: 99, level: 1, news: null, injured: null, ...c }))`);
    setAge(T.S(), 17); T.G('b4CompanionsYearly()'); return T;
  };
  const cand = T => T.G("(function () { const e = EVENTS.find(x => x.id === 'b4_companion_dive'); const cs = eventCondSnapshot(e.cond); return cs.ok && match(cs.snap, e); })()");
  const picks = T => { const out = []; for (let a = 17; a <= 60; a++) { setAge(T.S(), a); const c = T.G('b4CompanionPick(true)'); out.push(c ? c.name : null); } setAge(T.S(), 17); return out; };
  const diveTx = T => T.G("b4EventText(EVENTS.find(e => e.id === 'b4_companion_dive'))");
  { const T = diveCtx(31, [{ status: 'active', adventurer: true, injured: 16 }, { status: 'active', adventurer: true, injured: 16 }]);
    check('W-6k1 활동 동료가 모두 부상: 던전 동행 사건 후보 0 · 선택 0 · 본문이 동행을 말하지 않음', cand(T) === false && picks(T).every(x => x === null) && !/함께 던전에 들어갔다/.test(diveTx(T)), diveTx(T)); }
  { const T = diveCtx(32, [{ status: 'active', adventurer: false }, { status: 'active', adventurer: false }]);
    check('W-6k2 활동 동료가 모두 비모험자: 후보 0 · 선택 0', cand(T) === false && picks(T).every(x => x === null) && T.S().flags.includes('b4_cmp_active')); }
  { const T = diveCtx(33, [{ status: 'active', adventurer: false }, { status: 'active', adventurer: true }, { status: 'active', adventurer: false }]);
    const P = picks(T); check('W-6k3 모험자 · 비모험자 섞임: 후보 있음 · 44해 선택이 모두 모험자(N1)', cand(T) === true && P.every(x => x === 'N1'), P); }
  { const T = diveCtx(34, [{ status: 'active', adventurer: true, injured: 16 }, { status: 'active', adventurer: false }]);
    check('W-6k4 모험자 동료는 부상 · 비모험자만 활동: 후보 0 · 선택 0', cand(T) === false && picks(T).every(x => x === null)); }
  { const T = diveCtx(35, [{ status: 'active', adventurer: true, injured: 16 }, { status: 'apart', adventurer: true }, { status: 'dead', adventurer: true }, { status: 'active', adventurer: false }, { status: 'active', adventurer: true }]);
    const P = picks(T); check('W-6k5 적격 1명(N4)일 때만 후보 · 선택은 적격 동료로만', cand(T) === true && P.every(x => x === 'N4') && /N4/.test(diveTx(T)), P); }
  { let bad = [], years = 0, yes = 0, no = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const T = diveCtx(seed, [{ adventurer: true }, { adventurer: false }, { adventurer: true }].map(c => ({ ...c, status: 'active', since: 10 })));
      for (let a = 18; a <= 60; a++) {
        setAge(T.S(), a); T.G('b4CompanionsYearly()'); years++;
        const elig = T.G("S.b4Companions.list.filter(b4DiveEligible).map(c => c.name)"), c = T.G('b4CompanionPick(true)'), k = cand(T);
        if (k) yes++; else no++;
        if (k !== (elig.length > 0) || (k ? !(c && elig.includes(c.name)) : c !== null)) { bad.push({ seed, a, k, elig, c: c && c.name }); break; }
      }
    }
    check(`W-6k6 해마다 갱신(실제 해시 진행 · 부상 · 회복 · 은퇴 · 죽음) 뒤에도 후보 = 적격 동료 있음, 선택 ⊂ 적격(40시드 ${years}해, 후보 ${yes} · 아님 ${no})`, bad.length === 0 && yes > 0 && no > 0, bad.slice(0, 3)); }
  // N5 · B1
  const F = makeCtx({ patch: gate({}, { canonEvents: 1, promotion: 1 }) }); F.G('startLife()');
  const up = F.G("EVENTS.find(e => e.id === 'b4_city_upheaval')");
  check('W-6i N5 도시 사건: 오라리오 · 지상 · hp 감소 없음(사망 불가)', up && JSON.stringify(up.cond.locationIn) === '["orario"]' && F.G("JSON.stringify(EVENT_AREA['b4_city_upheaval'])") === '["surface"]' && up.choices.every(c => !c.fx || !('hp' in c.fx)), up && up.cond);
  check('W-6j B1 승진 사건 가중치 20', F.G("EVENTS.find(e => e.id === 'b4_promotion').w") === 20);
});

test('W-5 [실제 경로 · 켠 사본(모두 켬)] 생애 끝까지: 사건 표시 · 던전 노출 · 예외', () => {
  const shown = {}, bad = [], dunNonAdv = []; let lives = 0, promoLines = 0, cmpLines = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const T = makeCtx({ seed, patch: ALL });
    T.G(`globalThis.__ev = []; (function () { const s0 = showEvent; showEvent = function (e) { __ev.push({ id: e && e.id, job: S.job, adv: S.job === 'adventurer' }); return s0.apply(this, arguments); }; })();`);
    T.G('startLife()'); life(T); lives++;
    for (const x of T.G('__ev')) { if (/^(w3_|b4_)/.test(x.id)) { shown[x.id] = (shown[x.id] || 0) + 1; if (T.G(`(EVENT_AREA[${JSON.stringify(x.id)}] || []).includes('dungeon')`) && !x.adv) dunNonAdv.push({ seed, x }); } }
    const L = logs(T); if (L.some(t => /^(동료|일이 끝난 뒤|함께 입단했던|같은 해에)/.test(t) || /동료 .+ 함께 던전/.test(t))) cmpLines++;
    if (L.some(t => /일을 한 지 \d+년, .+[이가] (이제야 )?'/.test(t))) promoLines++;
    if (!T.G('S.cause')) bad.push({ seed, t: 'not ended' });
  }
  console.log('INFO W-5 표시 횟수 ' + JSON.stringify(shown) + ` · 동료 문구 생애 ${cmpLines} · 승진 문구 생애 ${promoLines} / ${lives}`);
  check('W-5a 13개 중 10개 이상 실제로 표시됨', Object.keys(shown).length >= 10, Object.keys(shown));
  check('W-5b 비모험자에게 던전 사건 0', dunNonAdv.length === 0, dunNonAdv.slice(0, 3));
  check('W-5c 동료 · 승진 본문이 실제 화면 기록에 나옴', cmpLines > 0 && promoLines > 0, { cmpLines, promoLines });
  check('W-5d 60생애 모두 끝까지 진행', bad.length === 0, bad.slice(0, 3));
});
R.finish('w3b4_test');
