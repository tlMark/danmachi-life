// PT3-C · PT3-D 시험 — 외부 플레이 피드백 3(적성 · 출생지별 종족) · 5(파밀리아 역할 선택지) · 6(생산계 파밀리아 쏠림). 관문 PT3C_GATES · PT3D_GATES 꺼짐으로 제출, 2026-12-21 활성화(디스크 켬, 꺼짐 동작은 끈 사본).
// 표기: [정적] 소스 검사. [합성] startLife() 뒤 상태를 맞추고 함수를 직접 부른다(Mock DOM). 켠 동작은 격리 사본(patch)에서만 본다.
// 사용: node tests/pt3cd_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const JS = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const CL = (JS.match(/const PT3C_GATES = \{[^}]*\};/g) || [])[0], DL = (JS.match(/const PT3D_GATES = \{[^}]*\};/g) || [])[0];
const C_OFF = 'const PT3C_GATES = { weights: false, talentFit: false, roles: false };', D_OFF = 'const PT3D_GATES = { originRace: false };';
const cOn = (w, t, r) => `const PT3C_GATES = { weights: ${w}, talentFit: ${t}, roles: ${r} };`;
const patchC = (w, t, r) => (CL && CL !== cOn(w, t, r)) ? [['script.js', CL, cOn(w, t, r)]] : [];
const patchD = on => (DL && DL !== `const PT3D_GATES = { originRace: ${on} };`) ? [['script.js', DL, `const PT3D_GATES = { originRace: ${on} };`]] : [];
const MC = '// PT3-C(2026-12-20', MD = '// PT3-D(2026-12-20';
const blk = m => { const a = JS.indexOf(m); return a < 0 ? '' : JS.slice(a); };
const code = b => b.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n');

test('PT3CD-0 [정적] 관문 · 블록 · 연결 줄', () => {
  // 2026-12-21 활성화(루카 카드 '넷 다 켜고 기준선 갱신') 의도적 시험 변경: 디스크 관문 줄은 이제 모두 켬. 꺼진 동작은 끈 사본(patchC(false…) · patchD(false))에서 본다.
  check('PT3CD-0a 디스크 관문 줄 모두 켬(각 1회, 활성화)', CL === cOn(true, true, true) && DL === 'const PT3D_GATES = { originRace: true };' && (JS.match(/const PT3C_GATES = /g) || []).length === 1 && (JS.match(/const PT3D_GATES = /g) || []).length === 1, [CL, DL]);
  check('PT3CD-0b 두 블록 Math.random 낱말 없음 · "// ── " 머리 없음', !/Math\.random/.test(blk(MC)) && !/\n\/\/ ── /.test(blk(MC)) && blk(MC).length > 1000 && blk(MD).length > 500);
  check('PT3CD-0c 두 블록 S 대입 없음', [blk(MC), blk(MD)].every(b => { const c = code(b); return !/\bS\.[A-Za-z_$][\w$.]*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(c) && !/\bS\s*=(?!=)/.test(c); }));
  check('PT3CD-0d 기존 코드 연결 2줄만: 후보 가중치 줄 · 종족 추첨 줄(줄 수 불변 — rng_sites 줄 번호 유지)', (JS.slice(0, JS.indexOf('// PT3-B(2026-12-20')).match(/pt3cTalentMul|pt3dRaceKey/g) || []).length === 2
    && /w: f\.weight \* bias \* parentBias \* pt3cTalentMul\(f\.id\) \};/.test(JS) && /const race = getRandomItemByWeight\(gachaData\.races, pt3dRaceKey\(origin\)\);/.test(JS));
});

test('PT3CD-1 [합성 · 끈 사본] 관문 꺼짐 = 데이터 · 판정 그대로', () => {
  const T = makeCtx({ patch: patchC(false, false, false).concat(patchD(false)) }); T.G('startLife()');
  check('PT3CD-1a 생산계 가중치 90 · 50 · 25 그대로', T.G("['hephaestus','demeter','miach'].map(id => gachaData.familias.find(f => f.id === id).weight).join()") === '90,50,25');
  check('PT3CD-1b 재능 배수 1 · 종족 키 weight', T.G("pt3cTalentMul('loki')") === 1 && T.G("pt3dRaceKey({ id: 'elven_forest' })") === 'weight');
  check('PT3CD-1c 항쟁 사건 선택지 수 그대로(clash 2 · city_disaster 4)', T.G("EVENTS.find(e => e.id === 'clash').choices.length") === 2 && T.G("EVENTS.find(e => e.id === 'city_disaster').choices.length") === 4);
  check('PT3CD-1d 종족 객체에 덧붙은 속성 없음', T.G("gachaData.races.every(r => Object.getOwnPropertyNames(r).every(k => !k.startsWith('pt3w_')))") === true);
});

test('PT3CD-2 [합성 · 켠 사본] weights · talentFit', () => {
  const T = makeCtx({ patch: patchC(true, true, false) }); T.G('startLife()');
  check('PT3CD-2a 생산계 가중치 45 · 25 · 12', T.G("['hephaestus','demeter','miach'].map(id => gachaData.familias.find(f => f.id === id).weight).join()") === '45,25,12');
  T.G("S.talent = gachaData.talents.find(t => t.id === 'dev_ability_hunter')");
  check('PT3CD-2b 수렵자/내성: 로키 ×1.5 · 헤파이스토스(대장장이 직업) ×1 · 아레스(병사) ×1', T.G("pt3cTalentMul('loki')") === 1.5 && T.G("pt3cTalentMul('hephaestus')") === 1 && T.G("pt3cTalentMul('ares')") === 1);
  T.G("S.talent = gachaData.talents.find(t => t.id === 'dev_ability_craft')");
  check('PT3CD-2c 단야/조합: 헤파이스토스 · 미아흐 ×2 · 로키 ×1', T.G("pt3cTalentMul('hephaestus')") === 2 && T.G("pt3cTalentMul('miach')") === 2 && T.G("pt3cTalentMul('loki')") === 1);
  T.G("S.talent = gachaData.talents.find(t => t.id === 'none')");
  check('PT3CD-2d 무재능 ×1', T.G("pt3cTalentMul('loki')") === 1);
});

test('PT3CD-3 [합성 · 켠 사본] roles: 가네샤 · 아스트레아 선택지는 소속 · 팔나가 있을 때만', () => {
  const T = makeCtx({ patch: patchC(false, false, true) });
  check('PT3CD-3a clash 2 → 4 · city_disaster 4 → 6', T.G("EVENTS.find(e => e.id === 'clash').choices.length") === 4 && T.G("EVENTS.find(e => e.id === 'city_disaster').choices.length") === 6);
  check('PT3CD-3b 선택지 객체가 사건마다 따로(공유 참조 없음)', T.G("EVENTS.find(e => e.id === 'clash').choices[2] !== EVENTS.find(e => e.id === 'city_disaster').choices[4] && EVENTS.find(e => e.id === 'clash').choices[2].cond !== EVENTS.find(e => e.id === 'city_disaster').choices[4].cond"));
  check('PT3CD-3c 실패해도 사망 없음(hp −12, 조건 최소 hp 13)', T.G("['clash','city_disaster'].every(id => EVENTS.find(e => e.id === id).choices.slice(-2).every(c => c.chance.fail.fx.hp === -12 && c.cond.min.hp === 13 && !c.chance.fail.fx.die))"));
  T.G("startLife(); S.age = 15; rollFamilia('ganesha', rollModeFor('roll')); S.age = Math.max(15, S.falnaAt); checkFalna(); S.age = 25; S.phase = 25; S.hp = 60;");
  const labels = () => T.G("EVENTS.find(e => e.id === 'clash').choices.filter(c => !c.cond || matchChoice(c.cond)).map(c => c.label)");
  const has = typeof T.G("typeof matchChoice") === 'string' && T.G("typeof matchChoice") === 'function';
  if (has) {
    const l = labels();
    check('PT3CD-3d 가네샤 단원: 가네샤 선택지 보임 · 아스트레아 선택지 안 보임', l.some(x => /가네샤/.test(x)) && !l.some(x => /정의의 파벌/.test(x)), l);
  } else {
    const ok = id => T.G(`(() => { const c = EVENTS.find(e => e.id === 'clash').choices.find(c => /${id}/.test(c.label)); return match(c.cond); })()`);
    check('PT3CD-3d 가네샤 단원: 가네샤 선택지 조건 참 · 아스트레아 선택지 조건 거짓(match)', ok('가네샤') === true && ok('정의의 파벌') === false);
  }
});

test('PT3CD-4 [합성 · 켠 사본] originRace: 엘프의 숲 · 텔스큐라 90%, 다른 출신지 그대로', () => {
  const T = makeCtx({ patch: patchD(true) });
  check('PT3CD-4a 키: 엘프의 숲 pt3w_elven_forest · 텔스큐라 pt3w_telskyura · 오라리오 weight', T.G("pt3dRaceKey({ id: 'elven_forest' })") === 'pt3w_elven_forest' && T.G("pt3dRaceKey({ id: 'telskyura' })") === 'pt3w_telskyura' && T.G("pt3dRaceKey({ id: 'orario' })") === 'weight');
  const share = (oid, rid) => T.G(`(() => { const k = 'pt3w_${oid}', t = gachaData.races.reduce((a, r) => a + r[k], 0); return gachaData.races.find(r => r.id === '${rid}')[k] / t; })()`);
  check('PT3CD-4b 엘프 비율 0.9 · 아마조네스 비율 0.9', Math.abs(share('elven_forest', 'elf') - 0.9) < 1e-9 && Math.abs(share('telskyura', 'amazon') - 0.9) < 1e-9, [share('elven_forest', 'elf'), share('telskyura', 'amazon')]);
  check('PT3CD-4c 덧붙인 속성은 열거되지 않음(S.race JSON 불변)', T.G("gachaData.races.every(r => !Object.keys(r).some(k => k.startsWith('pt3w_')))") === true);
  let elf = 0, n = 0;
  for (let i = 0; i < 200; i++) { const U = makeCtx({ patch: patchD(true), seed: 1000 + i, timers: 'sync' }); U.el('birth-origin').value = 'elven_forest'; U.el('btn-start').click(); n++; if (U.S().race.id === 'elf') elf++; }
  check('PT3CD-4d 엘프의 숲을 고른 200생애(실제 환생하기 경로) 중 엘프 80% 이상', elf / n >= 0.8, [elf, n]);
  const P = makeCtx({ patch: patchD(true), seed: 7, timers: 'sync' }); P.el('birth-origin').value = 'orario'; P.el('life-seed').value = '9001'; P.el('btn-start').click();
  const Q = makeCtx({ patch: patchD(false), seed: 7, timers: 'sync' }); Q.el('birth-origin').value = 'orario'; Q.el('life-seed').value = '9001'; Q.el('btn-start').click();
  check('PT3CD-4e 켠 사본도 대상 아닌 출신지(오라리오)는 꺼진 사본과 같은 종족 · 재능', P.S().race.id === Q.S().race.id && P.S().talent.id === Q.S().talent.id, [P.S().race.id, Q.S().race.id]);
});

R.finish('pt3cd_test');
