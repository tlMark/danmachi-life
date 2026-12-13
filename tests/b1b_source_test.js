// B1b-4 시험 — #14 출처 표기(목표 ◐, 결과 불변 화면 기능 2).
// 표기: [정적] 등급 표가 데이터 · 원작 고증 등록부(CANON_REGISTRY_r8)와 맞는지. [합성 · Mock DOM] 결과 화면 칸. 실제 Chromium 은 b1b_browser_test.
// 사용: node tests/b1b_source_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const __blk = (src, mark) => { const a = src.indexOf(mark), b = src.indexOf('\n// ── ', a + 1); return a < 0 ? '' : src.slice(a, b < 0 ? undefined : b); };   // 2026-12-07 B2(루카 결정) 의도적 시험 변경: 묶음 범위를 '다음 묶음 머리줄(// ── )'까지로 자른다(그 뒤에 붙은 B2 가족 묶음은 S.household 등을 쓰므로 파일 끝까지 보면 이 묶음 검사가 잘못 걸린다).
const fs = require('fs'), path = require('path');
const { makeCtx, makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const J = v => JSON.stringify(v);
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));

test('B1B4-1 [정적] 등급 표가 데이터 id 를 빠짐없이 덮고, 등급 값은 네 가지뿐', () => {
  const T = makeCtx();
  for (const [kind, data] of [['origins', 'origins'], ['familias', 'familias'], ['talents', 'talents'], ['devAbilities', 'devAbilities']]) {
    const ids = T.G(`gachaData.${data}.map(x => x.id)`), keys = T.G(`Object.keys(SOURCE_GRADES.${kind})`);
    check(`B1B4-1 ${kind}: 표 키 = 데이터 id`, J([...ids].sort()) === J([...keys].sort()), { ids, keys });
  }
  check('B1B4-1e 등급 값은 canon · inferred · unverified · original 만', T.G("Object.values(SOURCE_GRADES).every(t => Object.values(t).every(g => ['canon','inferred','unverified','original'].includes(g[0]) && typeof g[1] === 'string' && g[1]))"));
});

test('B1B4-2 [정적] 등록부(r8) 감사 등급과 일치(일치 → 원작 확정 · 게임 고유 · 미확인), 새 판정 없음', () => {
  const T = makeCtx(); const g = (k, id) => T.G(`SOURCE_GRADES.${k}.${id}[0]`);
  // r2 §2 · §3 + r3 D-1(far_east 충돌 → 일치) + r4 D-2(unknown → 게임 고유). 등록부 문서 자체에도 그 판정 문구가 있는지 확인.
  const reg2 = fs.readFileSync(path.join(ROOT, 'docs/canon/CANON_REGISTRY_r2.md'), 'utf8'), reg8 = fs.readFileSync(path.join(ROOT, 'docs/canon/CANON_REGISTRY_r8.md'), 'utf8');
  const row = id => (reg2.match(new RegExp('^\\| ' + id + '(\\(비경\\))? \\| ([^|]+) \\|', 'm')) || [])[2];
  const expectFromReg = id => { const r = (row(id) || '').trim(); return r === '일치' ? 'canon' : r === '게임 고유' ? 'original' : r === '미확인' ? 'unverified' : r; };
  const origins = ['orario', 'rakia', 'melen', 'telskyura', 'elven_forest'], fams = ['civilian', 'ares', 'ganesha', 'hephaestus', 'loki', 'freya', 'kali', 'hermes', 'demeter', 'miach', 'takemikazuchi', 'soma', 'astraea', 'hestia'];
  const bad = [...origins.map(id => ['origins', id]), ...fams.map(id => ['familias', id])].filter(([k, id]) => g(k, id) !== expectFromReg(id)).map(([k, id]) => [id, g(k, id), row(id)]);
  check('B1B4-2a 출신지 5곳 · 파밀리아 14곳 = r2 표 등급', bad.length === 0, bad);
  check('B1B4-2b far_east = 원작 확정(r3 D-1 충돌 → 일치) · unknown = 게임 고유(r4 D-2)', g('origins', 'far_east') === 'canon' && g('origins', 'unknown') === 'original' && /far_east 는 \*\*충돌 → 일치\*\*/.test(reg8) && /충돌 → \*\*게임 고유\*\*/.test(reg8));
  check('B1B4-2c 재능: liaris 원작 확정(G-16) · 묶음 · 요약 재능 게임 고유(G-27 · G-28)', g('talents', 'liaris') === 'canon' && ['dev_ability_hunter', 'dev_ability_craft', 'basic_magic', 'curse', 'chantless', 'rare_skill'].every(id => g('talents', id) === 'original') && /G-16 \| talents liaris .*\| 일치 \|/.test(reg8));
  check('B1B4-2d 발전 어빌리티: 데이터 source 가 "검증 대기"면 미확인, 원작 권 · 쪽이 있으면 원작 확정', T.G("gachaData.devAbilities.every(d => (SOURCE_GRADES.devAbilities[d.id][0] === 'unverified') === /검증 대기/.test(d.source.name))"));
  check('B1B4-2e 추론 등급은 쓰지 않음(등록부에 C-1 · C-3 추론 판정 없음)', T.G("Object.values(SOURCE_GRADES).every(t => Object.values(t).every(g => g[0] !== 'inferred'))"));
});

test('B1B4-3 [합성] 결과 화면 출처 칸', () => {
  const T = makeCtx(); T.G('startLife()');
  T.G("S.origin = gachaData.origins.find(o => o.id === 'rakia'); S.talent = gachaData.talents.find(t => t.id === 'liaris')");
  T.G("S.familiaHistory = [{ familiaId: 'ares', label: '아레스 파밀리아' }, { familiaId: 'miach', label: '미아흐 파밀리아' }]; S.familia = null");
  T.G("S.devAbilities = Object.freeze([{ id: 'hunter', rank: 0 }])");
  const before = T.G('JSON.stringify(S)'), c0 = T.rng().calls;
  T.G('renderB1bSources(S)');
  check('B1B4-3a 그리기만으로 S · 난수 불변', T.G('JSON.stringify(S)') === before && T.rng().calls === c0);
  const box = T.el('b1b-source').kids, text = (box[1] || {}).textContent || '';
  check('B1B4-3b 머리 1 · 목록 1', (box.length === 2 || (box.length === 4 && box[2].textContent === '문구별 출처 — 업적 · 소지품 · 겪은 사건')) && box[0].textContent === '출처 표기 — 원작 확정 / 추론 / 미확인 / 게임 고유');   // 2026-12-13 #14 ●: 파일 끝 문구별 묶음(머리 + 목록)이 뒤에 붙을 수 있음 — 앞 두 칸은 그대로
  check('B1B4-3c 줄: 출신지 라키아 원작 확정 · 종족 미확인 · 지난 파밀리아 2곳 · 재능 · 발전 어빌리티 · 수치 게임 고유 안내', /^출신지 · 군사국가 라키아 — 원작 확정\(/m.test(text) && /^종족 · .* — 미확인\(등급 미조사/m.test(text) && /^파밀리아 · 아레스 파밀리아 — 원작 확정/m.test(text) && /^파밀리아 · 미아흐 파밀리아 — 미확인/m.test(text) && /^재능 · .* — 원작 확정/m.test(text) && /^발전 어빌리티 · 수렵자 — 원작 확정\(원작 2권 26~27쪽\)/m.test(text) && /수치는 모두 게임 고유 규칙/.test(text), text);
  T.G("S.familiaHistory = []; S.familia = null; S.devAbilities = Object.freeze([])"); T.G('renderB1bSources(S)');
  check('B1B4-3d 소속 이력 없음 → 무소속 게임 고유 1줄 · 발전 어빌리티 줄 없음', /^파밀리아 · 무소속 \(일반 시민\) — 게임 고유/m.test(T.el('b1b-source').kids[1].textContent) && !/발전 어빌리티/.test(T.el('b1b-source').kids[1].textContent));
  check('B1B4-3e 표에 없는 id → 미확인(등급 미조사)', T.G("sourceGradeOf('origins', 'atlantis').basis") === '등급 미조사' && T.G("sourceGradeOf('origins', '__proto__').label") === '미확인');
  T.el('b1b-source').innerHTML = ''; T.G("S.cause = 'x'"); T.G('endLife()');
  check('B1B4-3f endLife 가 출처 칸을 그림', [2, 4].includes(T.el('b1b-source').kids.length) && T.el('b1b-source').kids[0].textContent === '출처 표기 — 원작 확정 / 추론 / 미확인 / 게임 고유');   // 2026-12-13 #14 ●: 문구별 묶음 2칸이 더해질 수 있음
  T.G('renderB1bSources(null)');
  check('B1B4-3g S 없음 → 빈 칸, 오류 없음', T.el('b1b-source').kids.length === 0);
});

test('B1B4-4 [정적] 화면 칸 · 코드 위치', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), js = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
  check('B1B4-4a 결과 화면 b1b-source 칸 1개', (html.match(/id="b1b-source"/g) || []).length === 1);
  const blk = __blk(js, '// ── B1b-4: #14');
  check('B1B4-4b #14 코드는 파일 끝 · Math.random 없음 · S 대입 없음', js.indexOf('// ── B1b-4: #14') > js.indexOf('// ── B1b-3: #15') && !/Math\.random/.test(blk) && !/\bS\.[a-zA-Z]+\s*=[^=]/.test(blk));
});

R.finish('b1b_source_test');
