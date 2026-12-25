// EL 시험 — 사는 곳과 맞지 않는 사건 글 · 쓴 돈 표시 · 소식 속 동기(루카 플레이 피드백 2026-12-24, 표시 전용).
// 표기: [정적] 소스 · 데이터 검사. [합성] startLife() 뒤 상태를 맞추고 화면 함수를 직접 부른다(Mock DOM). [실제 생애] 버튼 click · nextYear 로 끝까지(Mock DOM, 시드 고정, 주입 없음).
// 사용: node tests/el_text_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const { makeCtx, makeReporter, snap } = require('./lib_f1_ctx.js');
const { elBlock, elOff } = require('./lib_el_approved.js');
const R = makeReporter(); const { check, test } = R;
const at = (origin, here, extra = '') => `startLife(); S.origin = gachaData.origins.find(o => o.id === '${origin}'); S.location = { ...S.location, regionId: '${here}' }; S.familia = null; S.age = 30; S.phase = 30; S.valis = 5000; S.hp = 80; S.flags = []; ${extra}`;
// 사건을 띄우고 n 번째 버튼을 눌러 화면에 보인 글을 모은다
function show(T, id, n = 0) {
  T.G(`S.pendingFollowup = null; document.getElementById('choices').innerHTML = ''; document.getElementById('log').innerHTML = ''; showEvent(EVENTS.find(e => e.id === '${id}'))`);
  const labels = T.buttons().map(b => b.textContent), hints = T.buttons().map(b => b.dataset.hint || ''), log = () => T.el('log').kids;
  const text = log()[0].html.replace(/<[^>]*>/g, '');
  const valis = T.G('S.valis'); T.buttons()[n].click();
  const res = log()[1]; return { text, labels, hints, result: res ? res.html : '', pay: res ? res.dataset.pay : undefined, spent: valis - T.G('S.valis') };
}
const cityWord = /도시|배수로|시장|거리마다|광장|상인/;

test('EL-0 [정적] 표시 전용 · 글 열쇠', () => {
  const code = elBlock().split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
  check('EL-0a 블록에 난수 · S 대입 없음', !/Math\.random/.test(code) && !/\bS(\.[\w$]+)+\s*(=(?!=)|\+=|-=|\+\+|--)/.test(code) && !/S\.\w+\.(push|splice|pop)/.test(code));
  const bad = makeCtx().G(`JSON.stringify((() => { const out = []; for (const [k, P] of Object.entries(EL_PLACE)) for (const [id, m] of Object.entries(P)) { const e = EVENTS.find(x => x.id === id); const all = e ? [e.text, ...e.choices.flatMap(c => [c.label, c.text, c.chance && c.chance.ok.text, c.chance && c.chance.fail.text])] : []; for (const t of Object.keys(m)) if (!all.includes(t)) out.push([k, id, t]); } return out; })())`);
  check('EL-0b 모든 열쇠가 실제 사건 글과 글자까지 같음', bad === '[]', bad);
});
test('EL-1 [합성] 숲 · 마을 · 도시', () => {
  const T = makeCtx();
  for (const id of ['market', 'seasonal_fair', 'street_performance', 'unexpected_rain', 'city_disaster', 'charity_work', 'lost_child']) {
    T.G(at('elven_forest', 'elven_forest')); const r = show(T, id);
    check(`EL-1a 엘프의 숲 ${id}: 본문 · 선택지에 도시 문구 없음`, !cityWord.test([r.text, ...r.labels].join()), r);
  }
  T.G(at('elven_forest', 'elven_forest')); let r = show(T, 'unexpected_rain');
  check('EL-1b 숲 폭우: 결과 줄도 숲 글 · 효과 그대로', r.result === '집들이 물에 잠기는 것을 막는 데 보탬이 되었다.' && T.G('S.bond') >= 3, r);
  T.G(at('far_east', 'far_east')); r = show(T, 'unexpected_rain'); check('EL-1c 극동 폭우: 마을 글', /마을을 덮쳤다/.test(r.text) && /도랑/.test(r.labels[0]), r);
  for (const c of ['orario', 'rakia', 'melen', 'telskyura']) { T.G(at(c, c)); r = show(T, 'unexpected_rain'); check(`EL-1d ${c}: 원래 글`, /도시를 덮쳤다/.test(r.text) && /배수로/.test(r.labels[0]), r); }
  // 2026-12-25 ChatGPT 1차 수정 1: 용의 계곡 부근(unknown)은 마을로 분류하지 않는다. 숲 · 마을 글이 있는 사건 전부에서 본문 · 보이는 선택지 · 결과를 data 원문과 글자까지 대조한다.
  const keys = p => JSON.parse(T.G(`JSON.stringify(Object.keys(EL_PLACE.${p}))`)), F = keys('forest'), V = keys('village');
  const RAW = id => JSON.parse(T.G(`JSON.stringify((() => { const e = EVENTS.find(x => x.id === '${id}'); return { text: e.text, labels: e.choices.map(c => c.label), res: e.choices.flatMap(c => [c.text, c.chance && c.chance.ok.text, c.chance && c.chance.fail.text]).filter(Boolean) }; })())`));
  check('EL-1f 지역 표는 엘프의 숲 · 극동뿐(unknown 없음) · 숲 글 사건 7 · 마을 글 사건 5', T.G('JSON.stringify(EL_PLACE_OF)') === '{"elven_forest":"forest","far_east":"village"}' && F.length === 7 && V.length === 5, { F, V });
  for (const [region, own] of [['unknown', []], ['orario', []], ['rakia', []], ['melen', []], ['telskyura', []], ['far_east', V], ['elven_forest', F]]) for (const id of F) {
    T.G(at(region, region)); const s = show(T, id), w = RAW(id), text = s.text.replace(/^\d+세/, ''), same = text === w.text && s.labels.length > 0 && s.labels.every(l => w.labels.includes(l)) && w.res.includes(s.result);
    if (own.includes(id)) check(`EL-1g ${region} ${id}: 지역 글`, text !== w.text && !/도시|배수로|시장|거리마다|광장/.test([text, ...s.labels].join()), s);
    else check(`EL-1g ${region} ${id}: 원래 글 그대로`, same, { s, w });
  }
  T.G(at('elven_forest', 'orario')); r = show(T, 'unexpected_rain'); check('EL-1e 숲 출신이라도 오라리오에 살면 원래 글', /도시를 덮쳤다/.test(r.text), r);
});
test('EL-2 [합성] 오라리오 밖 입단', () => {
  const T = makeCtx();
  for (const id of ['join', 'join_hard']) {
    T.G(at('elven_forest', 'elven_forest')); let r = show(T, id);
    check(`EL-2a 숲 ${id}: 오라리오까지 찾아간다고 적음(본문 · 선택지 · 결과)`, [r.text, r.labels[0], r.result].every(t => /오라리오/.test(t)), r);
    T.G(at('orario', 'orario')); r = show(T, id);
    check(`EL-2b 오라리오 ${id}: 원래 글`, !/오라리오/.test([r.text, ...r.labels, r.result].join()), r);
  }
});
test('EL-3 [합성] 부모님 찾아뵙기', () => {
  const T = makeCtx(), fam = "S.familia = gachaData.familias.find(f => f.id === 'freya');";
  T.G(at('elven_forest', 'orario', fam)); let r = show(T, 'parent_wellbeing');
  check('EL-3a 고향을 떠난 단원: 주신 허락', /주신에게 허락/.test(r.labels[0]) && /주신의 허락을 얻어/.test(r.result) && r.spent === 300, r);
  T.G(at('elven_forest', 'orario')); r = show(T, 'parent_wellbeing'); check('EL-3b 고향을 떠난 무소속: 허락 문구 없음', /고향에 다녀오며/.test(r.labels[0]) && !/주신/.test(r.labels[0] + r.result), r);
  T.G(at('orario', 'orario', fam)); r = show(T, 'parent_wellbeing'); check('EL-3c 고향에 그대로 사는 사람: 소식 · 편지 · 찾아뵙기 글 없음', !/소식|편지|찾아뵙/.test([r.text, ...r.labels, r.result].join()) && r.spent === 300, r);
});
test('EL-4 [합성] 쓴 돈 표시 = 실제로 줄어든 돈', () => {
  // 2026-12-25 PT6 활성화 의도적 시험 변경: 돈이 모자란 성인에게는 이제 돈 드는 선택지가 보이지 않으므로, 모자랄 때의 표시는 PT6 을 끈 사본에서 본다
  const T = makeCtx({ patch: require('./lib_pt56_gates.js').PT6_OFF }), kid = (tier, v) => at('orario', 'orario', `S.age = 10; S.phase = 10; S.valis = ${v}; S.household = { ...S.household, tier: '${tier}' };`);
  const cases = [['성인', at('orario', 'orario'), '−200 발리스', 200], ['성인 돈 모자람', at('orario', 'orario', 'S.valis = 50;'), '−50 발리스 (가진 돈이 모자람 · 원래 200)', 50], ['성인 돈 없음', at('orario', 'orario', 'S.valis = 0;'), '발리스 그대로 (가진 돈 없음 · 원래 200)', 0],
    ['아이 넉넉', kid('rich', 500), '발리스 그대로 (200은 집에서 냄)', 0], ['아이 보통', kid('normal', 500), '−100 발리스 (100은 집에서 냄)', 100], ['아이 어려움', kid('poor', 500), '−200 발리스', 200]];
  for (const [name, set, pay, spent] of cases) { T.G(set); const r = show(T, 'seasonal_fair'); check(`EL-4a ${name}: 표시 · 실제 차감`, r.pay === pay && r.spent === spent, r); if (name === '아이 넉넉') check('EL-4b 넉넉한 집 아이: 선택지에 "돈은 집에서"', /돈은 집에서/.test(r.hints[0]) && !/돈↓/.test(r.hints[0]), r.hints); }
  T.G(at('orario', 'orario')); const r = show(T, 'seasonal_fair', 1); check('EL-4c 버는 결과에는 표시 없음', r.pay === undefined && r.spent < 0, r);
});
test('EL-5 [합성] 소식 속 동기', () => {
  const T = makeCtx();
  const news = (familia, adventurer, kind) => { T.G(at('orario', 'orario', `S.b4Companions = { key: 'x', list: [{ name: '펠라', race: 'elf', familia: ${familia}, adventurer: ${adventurer}, status: 'active', level: 2 }], news: { i: 0, kind: '${kind}', age: 30 } };`)); return T.G("b4EventText(EVENTS.find(e => e.id === 'b4_companion_news'))"); };
  const t = news("'freya'", true, 'injured'); check('EL-5a 다친 소식에 관계 · 종족', t === '함께 입단한 엘프 동기 펠라가 던전에서 크게 다쳐 한동안 쉬게 되었다는 소식을 들었다.', t);
  check('EL-5b 무소속 모험자 · 일꾼', /^같은 해에 모험을 시작한 엘프 동기 펠라/.test(news('null', true, 'level')) && /^같은 해에 일을 시작한 엘프 동기 펠라/.test(news('null', false, 'moved')));
  check('EL-5c 사망 소식은 원래 글', /^함께 입단했던 펠라가/.test(news("'freya'", true, 'dead')));
});
test('EL-8 [합성] 처지에 맞는 글(클로에 생애 의견)', () => {
  const T = makeCtx(), par = "S.relations = [{ id: 1, isFamily: true, subType: 'parent', alive: true }];", kid = (v, tier = 'normal', x = par) => at('elven_forest', 'elven_forest', `S.age = 3; S.phase = 3; S.valis = ${v}; S.household = { ...S.household, tier: '${tier}', guardian: null }; ${x}`);
  T.G(kid(0)); let r = show(T, 'sick'); check('EL-8a 3세 · 돈 0: 부모님이 구해 온 약 · 전부 집에서 냄 · 힌트', r.labels[0] === '부모님이 구해 온 약을 먹는다' && /부모님/.test(r.result) && r.pay === '발리스 그대로 (400은 집에서 냄)' && /돈은 집에서/.test(r.hints[0]) && r.spent === 0, r);
  T.G(kid(50)); r = show(T, 'sick'); check('EL-8b 아이 · 돈이 모자람: 나머지는 집에서', r.pay === '−50 발리스 (350은 집에서 냄)' && r.spent === 50, r);
  T.G(kid(0, 'poor', "S.relations = []; S.household.guardian = 'facility';")); r = show(T, 'sick'); check('EL-8c 부모 없는 아이: 돌봐 주는 어른', /돌봐 주는 어른/.test(r.labels[0]) && !/부모/.test(r.labels[0] + r.result), r);
  T.G(at('orario', 'orario', 'S.valis = 0; ' + par)); r = show(T, 'sick'); check('EL-8d 어른 · 돈 0: 얻어 먹음 · "사 먹는다" 없음', /얻어 먹는다/.test(r.labels[0]) && !/사 먹|돈은 들었/.test(r.labels[0] + r.result) && r.pay === '발리스 그대로' && r.spent === 0, r);
  T.G(at('orario', 'orario', 'S.valis = 150;')); r = show(T, 'sick'); check('EL-8e 어른 · 돈 모자람', /다 털어/.test(r.labels[0]) && r.spent === 150, r);
  T.G(at('orario', 'orario')); r = show(T, 'sick'); check('EL-8f 어른 · 돈 넉넉: 원래 글', r.labels[0] === '약을 사 먹는다' && r.pay === '−400 발리스', r);
  const jobs = j => `S.logHistory = ${JSON.stringify(j.map(x => ({ age: 20, type: 'job', text: `직업이 ${x}(으)로 바뀌었다.` })))}; S.job = 'retired'; S.age = 53; S.phase = 53;`;
  T.G(at('elven_forest', 'melen', jobs(['은퇴자']))); r = show(T, 'retired_days'); check('EL-8g 위험한 일을 한 적 없는 은퇴자', !/위험한 현장|후배|가족/.test([r.text, ...r.labels, r.result].join()), r);
  const said = new Set(); for (const j of ['농부', '대장장이', '상인', '치유사', '길드 직원', '종업원']) { T.G(at('orario', 'orario', jobs([j, '은퇴자']))); r = show(T, 'retired_days'); said.add(r.text); check(`EL-8h ${j}였던 은퇴자: 하던 일에 맞는 글`, !/위험한 현장|나이가 드니/.test(r.text) && /후배/.test(r.labels[0]), r); }
  check('EL-8h2 직업마다 다른 글 6가지', said.size === 6, [...said]);
  T.G(at('orario', 'orario', jobs(['상인', '모험자', '상인', '은퇴자']))); r = show(T, 'retired_days'); check('EL-8h3 모험자였다가 상인으로 은퇴: 원래 글', /위험한 현장/.test(r.text), r);
  for (const j of ['모험자', '서포터', '병사']) { T.G(at('orario', 'orario', jobs([j, '은퇴자']))); r = show(T, 'retired_days'); check(`EL-8i ${j}였던 은퇴자: 원래 글`, /위험한 현장/.test(r.text) && /후배/.test(r.labels[0]), r); }
  T.G(at('orario', 'orario', "S.logHistory = []; S.job = 'child'; S.age = 46;")); r = show(T, 'retire'); check('EL-8j 직업이 없던 사람의 은퇴: 후배 없음 · 결과 그대로', !/후배/.test(r.labels.join() + r.result) && T.G('S.job') === 'retired', r);
  T.G(at('orario', 'orario', "S.logHistory = []; S.job = 'child'; S.age = 43;")); r = show(T, 'career_pivot', 2); check('EL-8k 직업이 없던 사람의 진로 고민', !/후배|직업|해 온 일|현역/.test([r.text, ...r.labels, r.result].join()), r);
  T.G(at('orario', 'orario', "S.job = 'farmer'; S.age = 46;")); r = show(T, 'retire'); check('EL-8l 농부의 은퇴: 원래 글', /후배/.test(r.labels[0]), r);
  T.G(at('orario', 'orario', "S.job = 'merchant';")); r = show(T, 'have_child', 1); check('EL-8m 모험자가 아닌 부모: 모험 · 위험한 일 없음', !/모험|위험한/.test([r.text, ...r.labels, r.result].join()), r);
  T.G(kid(0) + 'S.age = 12;'); r = show(T, 'sibling_visit'); check('EL-8n 함께 사는 아이의 형제자매: 들르지 않음', !/들렀다/.test(r.text), r);
  T.G(at('orario', 'orario', "S.job = 'adventurer';")); r = show(T, 'parent_worry', 1); check('EL-8o 고향에 사는 모험자: 편지 없음', !/편지|답장/.test([r.text, ...r.labels, r.result].join()), r);
});
test('EL-7 [합성] 동기를 처음 알게 된 줄', () => {
  const T = makeCtx(); T.G(at('orario', 'orario', "S.familia = gachaData.familias.find(f => f.id === 'freya'); S.familiaAt = 30; S.job = 'adventurer'; S.b4Companions = undefined; S.logHistory = []; S.currentEventId = null;"));
  const c0 = T.calls(); T.G('b4CompanionsYearly()'); const h = T.G("JSON.parse(JSON.stringify(S.logHistory))"), names = T.G('S.b4Companions.list.map(c => c.name)');
  check('EL-7a 연표에 한 줄 · 이름 모두 · 난수 0', h.length === 1 && h[0].type === 'event' && /^함께 파밀리아에 들어온 동기를 알게 되었다/.test(h[0].text) && names.every(n => h[0].text.includes(n)) && T.calls() === c0, h);
  T.G('b4CompanionsYearly()'); check('EL-7b 같은 소속이면 다시 나오지 않음', T.G("S.logHistory.filter(x => /알게 되었다/.test(x.text)).length") === 1);
  check('EL-7c 칸에 보일 줄: 곁에 있는 · 은퇴 · 부상만(죽음 · 헤어짐 제외)', T.G("elCompanionLines({ b4Companions: { list: [{ name: '가', race: 'elf', adventurer: true, level: 2, status: 'active', injured: 3 }, { name: '나', race: 'human', status: 'retired', level: 1, adventurer: true, injured: null }, { name: '다', status: 'dead' }, { name: '라', status: 'apart' }] } }).join('|')") === '동기 가(엘프, Lv.2) · 부상|동기 나(휴먼, Lv.1) · 은퇴');
});
test('EL-6 [실제 생애] 블록을 뺀 사본과 결과 · 난수가 같음', () => {
  let same = 0, pays = 0, forest = 0; const N = 24, wrong = [];
  for (let seed = 1; seed <= N; seed++) {
    const run = (patch, watch) => { const T = makeCtx({ seed, patch }); T.G('startLife()');
      for (let i = 0; i < 1500 && !T.G('S.cause'); i++) {
        const bs = T.buttons().filter(b => typeof b.onclick === 'function');
        if (watch && T.G("S.currentEventId && EL_PLACE_OF[S.location.regionId] === 'forest'")) { forest++; const t = T.G("S.logHistory.filter(h => h.type === 'event').pop().text"); if (/폭우가 도시를|도시 외곽에서|도시 빈민가|시장 골목|시장 한복판|거리마다/.test(t)) wrong.push([seed, t]); }
        if (bs.length) bs[i % bs.length].click(); else T.G('nextYear()'); }
      return { key: snap(T.S(), ['logHistory']) + T.calls(), pay: T.el('log').kids.filter(k => k.dataset && k.dataset.pay).length }; };
    const a = run([], true), b = run(elOff(), false); if (a.key === b.key) same++; pays += a.pay;
  }
  check(`EL-6a ${N}시드 상태(연표 글 제외) · 난수 호출 수 같음`, same === N, same); check('EL-6b 실제 생애에서 쓴 돈 표시가 나옴', pays > 0, pays); check(`EL-6c 엘프의 숲에 있을 때 뜬 사건 ${forest}건에 도시 글 없음`, forest > 0 && wrong.length === 0, wrong);
});
R.finish('el_text_test');
