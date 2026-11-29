'use strict';
// N3-b 48,000생애 전후 비교(외부 도구, 게임 코드 아님). run48k.js 산출물(tr_*.log, life_*.json — n3b_copy.js 분석 사본)만 읽는다.
// 사용: node n3b_compare48k.js <A 출력> <B 출력> <A 원본 대조 폴더(tr_*.log)> <B 원본 digest10.json> <출력 md>
const fs = require('fs'), path = require('path');
const [A, B, AREF, BREF, OUT] = process.argv.slice(2);
const SEEDS = ['20261104', '777', '314159', '8675309'], MODES = ['physical', 'calendar', 'off', 'newborn_parent_familia'];
const DUN = ['dive1', 'routine', 'minotaur', 'expedition', 'xenos', 'purple_moth', 'high_excelia', 'guild_advisor', 'encounter_goliath', 'find_grimoire', 'daedalus_orb', 'floor_boss_upper', 'mid_floor_expedition', 'deep_floor_survey', 'floor_lord_hunt', 'legend_clash', 'supporter_route'];
const T1 = ['mid_floor_expedition', 'deep_floor_survey'];
const WATCH = ['retire', 'hero_sacrifice', 'god_gone', 'join', 'join_hard', 'latejoin', 'conscript', 'healer_shift', 'free_supporter_route'];
const line = (o, k) => { const m = o.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return m ? m[1].trim() : null; };
const pct = (a, b) => b ? (a / b * 100).toFixed(2) + '%' : '-';
const agg = () => ({ cfg: 0, exit0: 0, inv: 0, lives: 0, completed: 0, exc: 0, falna: 0, deaths: {}, ev: {}, evLives: {}, dunLives: 0, dunTotal: 0, digests: {}, lv: {}, df: {}, featSum: 0, featPos: 0, jobEnd: {},
  occ: 0, badGeneral: 0, badSupporter: 0, srOcc: 0, occByJob: {}, recEvLives: 0 });
const R = { A: agg(), B: agg() };
for (const mode of MODES) for (const seed of SEEDS) for (const [tag, dir] of [['A', A], ['B', B]]) {
  const k = mode + '_' + seed, r = R[tag];
  const o = fs.readFileSync(path.join(dir, `tr_${k}.log`), 'utf8'), lives = JSON.parse(fs.readFileSync(path.join(dir, `life_${k}.json`), 'utf8'));
  r.cfg++; if (/\nexit=0\s*$/.test(o)) r.exit0++; if (line(o, 'allInvariantsPassed') === 'true') r.inv++;
  r.lives += lives.length; r.completed += +line(o, 'completed'); r.exc += +(line(o, 'runtimeExceptions') || 0);
  r.digests[mode + '/' + seed] = line(o, 'lifeDigest');
  const dc = JSON.parse(line(o, 'deathCauses') || '{}'); for (const [c, n] of Object.entries(dc)) r.deaths[c] = (r.deaths[c] || 0) + n;
  for (const l of lives) {
    let d = 0; for (const e of l.ev) { if (DUN.includes(e) || WATCH.includes(e)) r.ev[e] = (r.ev[e] || 0) + 1; if (DUN.includes(e)) d++; }
    for (const e of new Set(l.ev)) if (DUN.includes(e) || WATCH.includes(e)) r.evLives[e] = (r.evLives[e] || 0) + 1;
    if (d) r.dunLives++; r.dunTotal += d;
    if (l.falna) r.falna++;
    r.lv[l.lv] = (r.lv[l.lv] || 0) + 1; r.df[l.df] = (r.df[l.df] || 0) + 1; r.featSum += +l.ft || 0; if (l.ft > 0) r.featPos++;
    r.jobEnd[l.job] = (r.jobEnd[l.job] || 0) + 1;
    for (const [id, job, fs_, role] of l.occ || []) {
      r.occ++; r.occByJob[job] = (r.occByJob[job] || 0) + 1;
      if (id === 'supporter_route') { r.srOcc++; if (!(job === 'supporter' && fs_ === 'active' && role === 'member')) r.badSupporter++; }
      else if (!(job === 'adventurer' && (fs_ === 'active' || fs_ === 'unbound'))) r.badGeneral++;
    }
  }
}
// 분석 사본 비간섭: A 사본 lifeDigest = A 원본(16구성), B 사본 = B 원본 digest10(10구성)
const aRef = {}; for (const mode of MODES) for (const seed of SEEDS) { const f = path.join(AREF, `tr_${mode}_${seed}.log`); if (fs.existsSync(f)) aRef[mode + '/' + seed] = line(fs.readFileSync(f, 'utf8'), 'lifeDigest'); }
const bRefArr = JSON.parse(fs.readFileSync(BREF, 'utf8')); const bRef = {}; for (const x of bRefArr) bRef[x.key] = x.lifeDigest;
const keyMap = k => k.replace('newborn_parent_familia', 'newborn_parent_familia');
const aCmp = Object.keys(R.A.digests).map(k => [k, R.A.digests[k], aRef[k], R.A.digests[k] === aRef[k]]);
const bCmp = Object.keys(R.B.digests).filter(k => bRef[keyMap(k)] !== undefined).map(k => [k, R.B.digests[k], bRef[keyMap(k)], R.B.digests[k] === bRef[keyMap(k)]]);
const md = [];
md.push('# N3-b 48,000생애 전후 비교 — A = e6f8a51(N3-a), B = 2a11d7f(N3-b)', '', '- 분석 사본(관측 push 만, `logs/v178_n3b/tools/n3b_copy.js`)을 `logs/v178_f1/tools/run48k.js` 로 16구성 × 3,000생애 실행', '');
md.push('## 0. 분석 사본 비간섭(사본 lifeDigest = 원본)', '', `- A: ${aCmp.filter(x => x[3]).length}/${aCmp.length} 일치(원본 = G1 48k 출력 logs/v178_g1/48k/tr_after, N3-a 와 같은 결과)`, `- B: ${bCmp.filter(x => x[3]).length}/${bCmp.length} 일치(원본 = N3-b p1_verify digest10)`, '');
md.push('구성 | A 사본 | A 원본 | B 사본 | B 원본', '---|---|---|---|---');
for (const k of Object.keys(R.A.digests)) md.push(`${k} | ${R.A.digests[k]} | ${aRef[k] || '-'} | ${R.B.digests[k]} | ${bRef[keyMap(k)] || '-'}`);
md.push('', '## 1. 통합 지표', '', '지표 | A | B | B−A', '---|---|---|---');
const row = (n, a, b, d = true) => md.push(`${n} | ${a} | ${b} | ${d && typeof a === 'number' ? (b - a) : ''}`);
row('구성 / exit 0 / 불변식 통과', `${R.A.cfg} / ${R.A.exit0} / ${R.A.inv}`, `${R.B.cfg} / ${R.B.exit0} / ${R.B.inv}`, false);
row('완료 생애 / 런타임 예외', `${R.A.completed} / ${R.A.exc}`, `${R.B.completed} / ${R.B.exc}`, false);
row('팔나 이력 생애', R.A.falna, R.B.falna);
row('던전 사건 1건 이상 생애', R.A.dunLives, R.B.dunLives);
row('던전 사건 총 발생', R.A.dunTotal, R.B.dunTotal);
row('던전 사건 처리(관측) 총수', R.A.occ, R.B.occ);
row('**일반 16건 노출 위반**(모험자·팔나 active/unbound 아님)', R.A.badGeneral, R.B.badGeneral);
row('**supporter_route 노출 위반**(서포터·active·member 아님)', R.A.badSupporter, R.B.badSupporter);
row('supporter_route 처리 수', R.A.srOcc, R.B.srOcc);
row('생애 끝 위업 합계 / 위업 > 0 생애', `${R.A.featSum} / ${R.A.featPos}`, `${R.B.featSum} / ${R.B.featPos}`, false);
md.push('', '## 2. 사망 원인(48k 합계)', '', '원인 | A | B | B−A', '---|---|---|---');
for (const c of [...new Set([...Object.keys(R.A.deaths), ...Object.keys(R.B.deaths)])].sort()) row(c, R.A.deaths[c] || 0, R.B.deaths[c] || 0);
md.push('', '## 3. 던전 사건 17건: 발생 수 · 발생 생애 수 · 생애당 발생 횟수', '', '사건 | A 발생 | A 생애 | A 생애당 | B 발생 | B 생애 | B 생애당 | 발생 B/A', '---|---|---|---|---|---|---|---');
const per = (n, l) => l ? (n / l).toFixed(3) : '-';
for (const e of DUN) { const a = R.A.ev[e] || 0, al = R.A.evLives[e] || 0, b = R.B.ev[e] || 0, bl = R.B.evLives[e] || 0;
  md.push(`${T1.includes(e) ? '**' + e + '**(대상)' : e} | ${a} | ${al} | ${per(a, al)} | ${b} | ${bl} | ${per(b, bl)} | ${a ? (b / a * 100).toFixed(1) + '%' : '-'}`); }
md.push('', '## 4. 그 밖 관찰 사건', '', '사건 | A 발생 | A 생애 | B 발생 | B 생애', '---|---|---|---|---');
for (const e of WATCH) md.push(`${e} | ${R.A.ev[e] || 0} | ${R.A.evLives[e] || 0} | ${R.B.ev[e] || 0} | ${R.B.evLives[e] || 0}`);
const dist = (o, label) => { md.push('', `## ${label}`, '', '값 | A | B', '---|---|---'); for (const k of [...new Set([...Object.keys(R.A[o]), ...Object.keys(R.B[o])])].sort((x, y) => (+x) - (+y) || String(x).localeCompare(String(y)))) md.push(`${k} | ${R.A[o][k] || 0} | ${R.B[o][k] || 0}`); };
dist('lv', '5. 생애 최대 레벨 분포(maxLevel)'); dist('df', '6. 생애 끝 deepestFloor 분포'); dist('jobEnd', '7. 생애 끝 직업 분포');
md.push('', '## 8. 던전 사건 처리 시점 직업(관측)', '', '직업 | A | B', '---|---|---'); for (const k of [...new Set([...Object.keys(R.A.occByJob), ...Object.keys(R.B.occByJob)])].sort()) md.push(`${k} | ${R.A.occByJob[k] || 0} | ${R.B.occByJob[k] || 0}`);
fs.writeFileSync(OUT, md.join('\n') + '\n');
console.log(JSON.stringify({ aMatch: aCmp.filter(x => x[3]).length + '/' + aCmp.length, bMatch: bCmp.filter(x => x[3]).length + '/' + bCmp.length, badGeneral: [R.A.badGeneral, R.B.badGeneral], badSupporter: [R.A.badSupporter, R.B.badSupporter], exit0: [R.A.exit0, R.B.exit0], inv: [R.A.inv, R.B.inv] }));
