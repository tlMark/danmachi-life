// F1D4A D-6 출신지 성장 편향 시험(설계 D-ORIGIN_BIAS r1 §5 OB-1~OB-7, 사용자 결정 2026-12-01 D6-1~D6-6 모두 가, DECISION_LOG v39).
// 표기: [정적] 소스 · 데이터 검사. [합성] 시험이 상태를 직접 만든다(실제 생애 결과 아님). [실제 진행] startLife → 실제 nextYear · 버튼 반복.
// 사용: node tests/origin_bias_test.js — 실패 1건 이상이면 종료 코드 1.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const APPROVED = { orario: undefined, rakia: { str: 1.3, vit: 1.2 }, melen: { dex: 1.2, agi: 1.1 }, far_east: { dex: 1.3 }, telskyura: { str: 1.3, agi: 1.2 }, elven_forest: { mag: 1.3 }, unknown: { vit: 1.3 } };
const OLD_FX = { orario: { valis: 600, bond: 2 }, rakia: { power: 3, hp: 3 }, melen: { valis: 400 }, far_east: { power: 2 }, telskyura: { power: 6, hp: -5 }, elven_forest: { power: 3, bond: -2 }, unknown: { power: 5 } };
const KEYS = ['str', 'vit', 'dex', 'agi', 'mag'];
const DRIVER = fs.readFileSync(path.join(__dirname, 'lib', 'driver_core.js'), 'utf8');

// 합성: 인간 · 재능 없음 · 팔나 보유, 능력치 0, 엑세리아 e 에서 convertExcelia 한 번. mods 는 문자열 식(게임 컨텍스트 안에서 평가).
function convert(T, origin, { e = 10, falna = true, race = 'human', talent = 'none', mods = 'MODS' } = {}) {
  T.ctx.__in = { origin, e, falna, race, talent };
  return T.G(`(() => { const s = { flags: __in.falna ? ['falna'] : [], excelia: __in.e, abil: { str: 0, vit: 0, dex: 0, agi: 0, mag: 0 }, race: { id: __in.race }, talent: { id: __in.talent }, origin: { id: __in.origin } };
    const r = GameCore.Growth.convertExcelia(s, ${mods}); return { r, abil: { ...s.abil }, excelia: s.excelia }; })()`);
}
const NO_ORIGIN_BIAS = `(() => { const m = { ...MODS, origins: {} }; for (const k of Object.keys(MODS.origins)) { const { bias, ...rest } = MODS.origins[k]; m.origins[k] = rest; } return m; })()`;

test('OB-1 [정적] 출신지 7개 편향 = 승인 값 · 기존 fx 그대로', () => {
  const T = makeCtx(); const O = T.G('MODS.origins');
  check('OB-1a 출신지 키 7개', J(Object.keys(O)) === J(Object.keys(APPROVED)));
  for (const k of Object.keys(APPROVED)) check(`OB-1b ${k} 편향 = 승인 값`, J(O[k].bias) === J(APPROVED[k]), J(O[k].bias));
  for (const k of Object.keys(OLD_FX)) check(`OB-1c ${k} fx 그대로(D6-4 가)`, J(O[k].fx) === J(OLD_FX[k]), J(O[k].fx));
  check('OB-1d 모든 편향 값은 1 초과 1.3 이하(D6-2 가 작게)', Object.values(APPROVED).filter(Boolean).every(b => Object.values(b).every(v => v > 1 && v <= 1.3)));
});

test('OB-2 [합성] 편향 없는 출신지(오라리오)는 변경 전 공식과 같다', () => {
  const T = makeCtx();
  for (const race of ['human', 'elf', 'dwarf']) for (const talent of ['none', 'basic_magic', 'dev_ability_hunter']) {
    const a = convert(T, 'orario', { race, talent }), b = convert(T, 'orario', { race, talent, mods: NO_ORIGIN_BIAS });
    check(`OB-2 orario · ${race} · ${talent}: 편향 제거판과 같음`, J(a) === J(b), J([a.abil, b.abil]));
  }
  const c = convert(T, 'rakia'), d = convert(T, 'rakia', { mods: NO_ORIGIN_BIAS });
  check('OB-2x 대조: 라키아는 편향 제거판과 다름(편향이 실제로 들어감)', J(c.abil) !== J(d.abil), J([c.abil, d.abil]));
});

test('OB-3 [합성] 라키아 · 인간 · 재능 없음: 몫 = 1.3 : 1.2 : 1 : 1 : 1', () => {
  const T = makeCtx(); const a = convert(T, 'rakia', { e: 10 }).abil;   // 10 × EXP_TO_ABILITY 50 = 500, 상한 999 에 닿지 않는다
  const base = convert(T, 'orario', { e: 10 }).abil;   // 다섯 칸 같은 몫(각 1/5)
  const total = base.str * 5;   // 체감 1(능력치 0), 반올림 오차 범위
  const expect = { str: total * 1.3 / 5.5, vit: total * 1.2 / 5.5, dex: total / 5.5, agi: total / 5.5, mag: total / 5.5 };
  check('OB-3a 칸별 증가량이 예상 몫과 ±1 안', KEYS.every(k => Math.abs(a[k] - expect[k]) <= 1), J([a, expect]));
  check('OB-3b 힘 > 내구 > 나머지(같음)', a.str > a.vit && a.vit > a.dex && a.dex === a.agi && a.agi === a.mag, J(a));
  check('OB-3c 오라리오는 다섯 칸 같음(각 100)', KEYS.every(k => base[k] === 100), J(base));
});

test('OB-4 [합성] 팔나 없으면 능력치 불변(비모험자 영향 없음)', () => {
  const T = makeCtx();
  for (const o of Object.keys(APPROVED)) { const r = convert(T, o, { falna: false });
    check(`OB-4 ${o}: 변환 거짓 · 능력치 0 그대로 · 엑세리아 그대로`, r.r === false && KEYS.every(k => r.abil[k] === 0) && r.excelia === 10, J(r)); }
});

test('OB-5 [합성] 출생 문구 안내 줄(D6-5 가)', () => {
  const T = makeCtx();
  const want = { orario: '', rakia: '<br>자란 땅의 영향: 힘 · 내구가 잘 오른다.', melen: '<br>자란 땅의 영향: 기교 · 민첩이 잘 오른다.', far_east: '<br>자란 땅의 영향: 기교가 잘 오른다.',
    telskyura: '<br>자란 땅의 영향: 힘 · 민첩이 잘 오른다.', elven_forest: '<br>자란 땅의 영향: 마력이 잘 오른다.', unknown: '<br>자란 땅의 영향: 내구가 잘 오른다.' };
  for (const [o, w] of Object.entries(want)) check(`OB-5a ${o} 안내 = ${w || '(없음)'}`, T.G(`originBiasHint(${J(o)})`) === w, T.G(`originBiasHint(${J(o)})`));
  check('OB-5b 없는 id 는 빈 문자열', T.G("originBiasHint('nowhere')") === '');
  const before = T.calls(); T.G('Object.keys(MODS.origins).forEach(originBiasHint)');
  check('OB-5c 안내 함수는 난수를 쓰지 않음', T.calls() === before);
  // 실제 출생 문구에 들어가는지: 출생지를 고정하는 패치 없이 여러 시드에서 확인
  let seen = 0, bad = [];
  for (let seed = 1; seed <= 40; seed++) { const U = makeCtx({ seed }); U.G('startLife()'); const o = U.S().origin.id, log = U.el('log').kids.map(k => k.html).join('\n');
    const hint = U.G(`originBiasHint(${J(o)})`); if (hint) { seen++; if (!log.includes(hint.replace('<br>', ''))) bad.push([seed, o]); } else if (log.includes('자란 땅의 영향')) bad.push([seed, o, 'orario-extra']); }
  check('OB-5d [실제 진행] 출생 문구에 해당 출신지 안내가 그대로 들어감(오라리오는 없음)', bad.length === 0 && seen > 0, J({ seen, bad }));
});

test('OB-6 [합성] 이상한 편향 값은 getBias 가 처리', () => {
  const T = makeCtx();
  const cases = [['0', 1], ['-1', 1], ['NaN', 1], ["'abc'", 1], ['100', 10], ['0.01', 0.1], ["'1.3'", 1.3]];
  for (const [v, eff] of cases) {
    const m = `(() => { const m = { ...MODS, origins: { ...MODS.origins, orario: { fx: {}, bias: { str: ${v} } } } }; return m; })()`;
    const a = convert(T, 'orario', { mods: m }).abil;
    const ref = `(() => { const m = { ...MODS, origins: { ...MODS.origins, orario: { fx: {}, bias: { str: ${eff} } } } }; return m; })()`;
    const b = convert(T, 'orario', { mods: ref }).abil;
    check(`OB-6 편향 ${v} → 실효 ${eff}`, J(a) === J(b), J([a, b]));
  }
});

test('OB-7 [실제 진행] 출신지 편향은 출생지 기준으로 평생 고정(D6-6 가)', () => {
  let lives = 0, bad = [], moved = 0;
  for (let seed = 1; seed <= 25; seed++) {
    const T = makeCtx({ seed, timers: 'sync' }); vm.runInContext(DRIVER, T.ctx);
    T.G('startLife()'); const birth = J(T.S().origin);
    let guard = 0;
    while (!T.S().cause && guard++ < 6000) { const usable = T.buttons().filter(b => typeof b.onclick === 'function'); if (!usable.length) break; T.ctx.__usable = usable; const p = T.G('driverChoose(__usable, S.pendingFollowup)'); if (!p || !p.button) break; p.button.onclick(); }
    lives++; if (J(T.S().origin) !== birth) bad.push(seed);
    if (T.S().residence && T.S().residence.regionId !== T.S().origin.id) moved++;
  }
  check('OB-7a 생애 끝까지 S.origin 이 출생 때와 같음', bad.length === 0 && lives === 25, J({ lives, bad }));
  check('OB-7b 소스: convertExcelia 는 S.origin 만 읽고 거주지(residence)를 읽지 않음', (() => { const s = fs.readFileSync(path.join(__dirname, '..', 'core', 'growth.js'), 'utf8'); const i = s.indexOf('function convertExcelia('); const body = s.slice(i, s.indexOf('\n    }\n', i)); return body.includes('S.origin') && !body.includes('residence'); })());
  console.log(`  (참고) 25생애 가운데 생애 끝 거주지가 출생지와 다른 생애: ${moved}`);
});
R.finish('origin_bias_test');
