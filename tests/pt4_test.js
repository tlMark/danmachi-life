// PT4 시험 — 상단 동행(travel_offer) 주신 허락(루카 플레이 피드백 2026-12-23). 관문 PT4_GATES 꺼짐 제출 → 2026-12-24 활성화(루카 결정 카드 '둘 다 켜기')로 디스크 = 켬. 꺼짐 · 한쪽만 켬은 격리 사본(patch)에서 본다(의도적 시험 변경: PT4-0a).
// 표기: [정적] 소스 · 데이터 검사. [합성] startLife() 뒤 소속 · 레벨을 맞추고 match · showEvent · choose 를 직접 부른다(Mock DOM). 실제 생애 결과가 아니다.
// 사용: node tests/pt4_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const LINE = (JS.match(/const PT4_GATES = \{[^}]*\};/g) || [])[0];
const gate = (on, promo = false) => { const to = `const PT4_GATES = { travelPermit: ${on}, promoTiming: ${promo} };`; return LINE === to ? [] : [['script.js', LINE, to]]; };
const BLK = JS.slice(JS.indexOf('\n\n// PT4(2026-12-23'), JS.indexOf('\n\n// PT3-B(2026-12-20'));
const CODE = BLK.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');
const EV = "EVENTS.find(e => e.id === 'travel_offer')";
const ORIG = '[{"label":"상단에 합류해 여행한다","text":"여행길에서 새로운 사람과 문화를 접하고 견문을 넓혔다.","fx":{"bond":3,"valis":800,"power":3}},{"label":"지금의 생활을 지킨다","text":"익숙한 일상에 남아 주변 사람들과 시간을 보냈다.","fx":{"bond":2}}]';
const base = "startLife(); S.age = 25; S.phase = 25; S.physicalAge = 25; S.chronologicalAge = 25; S.familia = null; S.employer = null; S.valis = 1000; S.bond = 10; S.power = 10; S.level = 0; S.hp = 50;";
const join = (id, lv) => `S.familia = gachaData.familias.find(f => f.id === '${id}'); S.level = ${lv};`;
const vis = T => T.G(`visibleChoices(${EV}).map(c => c.label)`);
const PERMIT = T => T.G(`visibleChoices(${EV}).filter(c => c.chance).map(c => getChoiceProbability(c.chance))`);
const near = (a, b) => Math.abs(a - b) < 1e-9;
const EXPECT = { hermes: 0.9, soma: 0.9, demeter: 0.7, miach: 0.7, takemikazuchi: 0.7, astraea: 0.7, hestia: 0.7, loki: 0.5, hephaestus: 0.5, ganesha: 0.5, freya: 0.25, ares: 0.25, kali: 0.25 };

test('PT4-0 [정적] 관문 · 블록', () => {
  check('PT4-0a 디스크 관문 줄 = 켬(1회, 2026-12-24 활성화)', LINE === 'const PT4_GATES = { travelPermit: true, promoTiming: true };' && JS.split('const PT4_GATES = ').length === 2, LINE);
  check('PT4-0b 블록에 Math.random · S 대입 없음', BLK.length > 500 && !/Math\.random/.test(BLK) && !/\bS(\.[\w$]+)*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(CODE));
  const texts = JSON.stringify(makeCtx().G('JSON.parse(JSON.stringify(PT4_DATA.tiers.map(t => [t.label, t.fail])))'));
  check('PT4-0c 문구에 파밀리아 주신 이름 없음', !/로키|프레[이]?야|헤스티아|가네샤|헤파이스토스|헤르메스|소마|데메테르|미아흐|타케미카즈치|아스트레아|아레스|칼리/.test(texts), texts);
});
test('PT4-1 [합성 · 끈 구성] 사건 그대로', () => {
  const T = makeCtx({ patch: gate(false) }); T.G(base);
  check('PT4-1a 선택지 데이터가 원래와 같음', T.G(`JSON.stringify(${EV}.choices)`) === ORIG);
  T.G(join('freya', 1)); check('PT4-1b 소속이 있어도 판정 없이 합류 가능(지금 동작)', vis(T)[0] === '상단에 합류해 여행한다' && PERMIT(T).length === 0);
});
test('PT4-2 [합성 · 켠 사본] 무소속', () => {
  const T = makeCtx({ patch: gate(true) }); T.G(base);
  check('PT4-2a 원래 선택지 2개 · 순서 그대로 · 판정 없음', JSON.stringify(vis(T)) === JSON.stringify(['상단에 합류해 여행한다', '지금의 생활을 지킨다']) && PERMIT(T).length === 0, vis(T));
  check('PT4-2b 합류 효과 그대로', T.G(`JSON.stringify(${EV}.choices[0].fx)`) === '{"bond":3,"valis":800,"power":3}');
  check('PT4-2c 다시 불러도 한 번만 적용', T.G('applyPT4Gates()') === false && T.G(`${EV}.choices.length`) === 6);
});
test('PT4-3 [합성 · 켠 사본] 주신별 확률', () => {
  const T = makeCtx({ patch: gate(true) }); T.G(base);
  const ids = T.G("gachaData.familias.map(f => f.id).filter(i => i !== 'civilian')");
  check('PT4-3a 기대표가 게임의 파밀리아 전부를 덮음', JSON.stringify([...ids].sort()) === JSON.stringify(Object.keys(EXPECT).sort()), ids);
  for (const id of ids) {
    T.G(join(id, 1)); const v = vis(T), p = PERMIT(T);
    check(`PT4-3b ${id}: 보이는 선택지 2 · 허락 1 · Lv.1 확률 ${EXPECT[id]}`, v.length === 2 && v[1] === '지금의 생활을 지킨다' && !v.includes('상단에 합류해 여행한다') && p.length === 1 && near(p[0], EXPECT[id]), { v, p });
  }
  T.G(join('loki', 1)); const a = PERMIT(T)[0]; T.G('S.level = 5'); const b = PERMIT(T)[0];
  check('PT4-3c 레벨이 높을수록 낮아짐(Lv.5 = Lv.1 − 16%p)', near(a - b, 0.16), { a, b });
  T.G(join('kali', 9)); check('PT4-3d 하한 5%', near(PERMIT(T)[0], 0.05));
  T.G("S.familia = { id: 'new_familia', label: '새 파밀리아' }; S.level = 1;");
  check('PT4-3e 목록에 없는 파밀리아도 허락 선택지 1개(신중함)', PERMIT(T).length === 1 && near(PERMIT(T)[0], 0.5));
});
test('PT4-4 [합성 · 켠 사본] 실제 showEvent · choose 로 허락 · 거절', () => {
  const go = (on, rnd) => { const T = makeCtx({ patch: gate(on) }); return T.G(base + join('hephaestus', 1) + `(() => { const e = ${EV}, v0 = S.valis, b0 = S.bond, h0 = S.hp, m = Math.random; let n = 0; const shown = showEvent(e); Math.random = () => { n++; return ${rnd}; };
      try { choose(visibleChoices(e)[0]); } finally { Math.random = m; } return { shown, dv: S.valis - v0, db: S.bond - b0, dh: S.hp - h0, power: S.power, n, fam: S.familia && S.familia.id, cause: S.cause || null }; })()`); };
  const old = go(false, 0), ok = go(true, 0), no = go(true, 0.999);
  check('PT4-4a 허락 = 켜기 전 합류와 상태 변화가 같음(판정 난수 1회만 더)', JSON.stringify({ ...ok, n: 0 }) === JSON.stringify({ ...old, n: 0 }) && ok.n === old.n + 1 && ok.dv === 800 && ok.db === 3, { old, ok });
  check('PT4-4b 거절 = 돈 · 인연 · 체력 변화 없음 · 소속 유지 · 생존', no.shown === true && no.dv === 0 && no.db === 0 && no.dh === 0 && no.fam === 'hephaestus' && !no.cause, no);
});
const PT = "ptEventText(EVENTS.find(e => e.id === 'mentor'))", BT = "b4EventText(EVENTS.find(e => e.id === 'b4_promotion'))";
test('PT4-5 [합성 · 디스크] 연장자가 누구인지(화면 문구만)', () => {
  const T = makeCtx(); T.G(base);
  const jobs = T.G('Object.keys(JOB_LABELS)'), seen = {};
  for (const j of jobs) { T.G(`S.job = '${j}'; S.phase = 30`); seen[j] = T.G(PT); }
  check('PT4-5a 모든 직업에서 "연장자" 없이 누구인지 나옴 · 빈 값 없음', jobs.every(j => !/연장자|undefined|null/.test(seen[j])), seen);
  T.G("S.job = 'supporter'"); const free = T.G(PT); T.G(join('loki', 1)); const mem = T.G(PT);
  check('PT4-5b 소속이 있을 때만 "같은 파밀리아의"', !free.includes('파밀리아') && mem.includes('같은 파밀리아의 평생 짐을 져 온 고참 서포터가'), { free, mem });
  T.G('S.phase = 46'); check('PT4-5c 45세 이상은 늦은 나이에 맞는 문구', T.G(PT).startsWith('배움에는 늦은 때가 없다며'), T.G(PT));
  // 2026-12-25 EL(사는 곳에 맞는 사건 글, 표시 전용)과 합친 판 의도적 시험 변경: '다른 사건 문구 그대로'는 EL 블록만 뺀 사본에서 본다(EL 글은 el_text_test 가 본다)
  check('PT4-5d 사건 데이터 문구 · 조건 그대로 · 다른 사건 문구 그대로', T.G("EVENTS.find(e => e.id === 'mentor').text").includes('연장자') && T.G("JSON.stringify(EVENTS.find(e => e.id === 'mentor').cond)") === '{"age":[25,65],"min":{"bond":5}}' && makeCtx({ seed: 5, patch: require('./lib_el_approved.js').elOff() }).G("EVENTS.filter(e => e.id !== 'mentor' && e.id !== 'blacksmith_forge' && e.id !== 'b2_parent_past').every(e => ptEventText(e) === e.text)"));
});
test('PT4-6 [합성 · 디스크] 승진을 권하는 사람(화면 문구만)', () => {
  const T = makeCtx(); T.G(base);
  const say = (job, y, offer, fam) => { T.G(`S.job = '${job}'; S.familia = ${fam ? `gachaData.familias.find(f => f.id === '${fam}')` : 'null'}; S.b4JobRank = { job: '${job}', since: S.age - ${y}, rank: 0, asked: ${offer - 1}, offer: ${offer} }`); return T.G(BT); };
  const all = T.G('Object.keys(W3B4_DATA.rankNames)').map(j => say(j, 3, 1));
  check('PT4-6a 모든 직업에서 "윗사람" 없이 누구인지 나옴', all.every(t => /년, .+[이가] '/.test(t) && !/윗사람|undefined/.test(t)), all);
  check('PT4-6b 서포터: 소속 있으면 파밀리아 간부, 없으면 파티의 대장', say('supporter', 3, 1, 'loki').includes('파밀리아 간부가') && say('supporter', 3, 1).includes('파티의 대장이'));
  check('PT4-6c 늦은 제안만 "이제야"(자격 뒤 5년 초과)', say('supporter', 25, 1).includes("이제야 '숙련 서포터'") && !say('supporter', 8, 1).includes('이제야'), say('supporter', 25, 1));
});
test('PT4-7 [합성] promoTiming 후보 가중치', () => {
  const w = (on, y, extra) => { const T = makeCtx({ patch: gate(false, on) }); return T.G(base + `S.job = 'supporter'; S.b4JobRank = { job: 'supporter', since: S.age - ${y}, rank: 0, asked: 0, offer: 1 }; (() => { const a = [{ id: 'b4_promotion', w: 20 }, { id: 'mentor', w: 14 }].concat(${extra || '[]'}); return a.filter(pt3gKeep).map(r => [r.id, r.w]); })()`); };
  check('PT4-7a 꺼짐: 몇 년을 기다려도 20', JSON.stringify(w(false, 25)) === '[["b4_promotion",20],["mentor",14]]');
  check('PT4-7b 켬: 자격 첫해 20 · 1년 뒤 100 · 5년치에서 멈춤(420) · 다른 후보 그대로', JSON.stringify([w(true, 3), w(true, 4), w(true, 25)]) === '[[["b4_promotion",20],["mentor",14]],[["b4_promotion",100],["mentor",14]],[["b4_promotion",420],["mentor",14]]]', [w(true, 3), w(true, 4), w(true, 25)]);
  const T = makeCtx({ patch: gate(false, true) });
  const reg = T.G(base + "S.job = 'adventurer'; [{ id: 'b4_promotion', w: 20 }, { id: 'w3_guild_register', w: 30 }].filter(pt3gKeep).map(r => r.id)");
  check('PT4-7c 켬: 길드 등록이 후보인 해는 등록만 남음(PT3-G 그대로)', JSON.stringify(reg) === '["w3_guild_register"]', reg);
});
R.finish('pt4_test');
