'use strict';
// event 사망 원인 분해 집계(외부 도구). n3b_death_copy.js 사본으로 run48k.js 를 돌린 산출물만 읽는다.
// 사인 분류는 test_runner.js 1169~1171 과 같은 규칙: '긴 생을 마치고' → natural, '버티지'·'견디지'·'상처를 이겨' → hp, 그 밖 → event.
// event 사망의 출처 = 생애 끝 직전 chooseBody 관측 [사건 id, fx.die] 이 fx.die 면 'die:<사건>', 아니면 'other:<currentEventId>'.
// 사용: node n3b_death_tally.js <A 출력> <B 출력> <A 원본 tr 폴더> <B 원본 tr 폴더> <출력 md>
const fs = require('fs'), path = require('path');
const [A, B, AREF, BREF, OUT] = process.argv.slice(2);
const SEEDS = ['20261104', '777', '314159', '8675309'], MODES = ['physical', 'calendar', 'off', 'newborn_parent_familia'];
const line = (o, k) => { const m = o.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return m ? m[1].trim() : null; };
const kind = c => (c || '').indexOf('긴 생을 마치고') >= 0 ? 'natural' : ((c || '').indexOf('버티지') >= 0 || (c || '').indexOf('견디지') >= 0 || (c || '').indexOf('상처를 이겨') >= 0) ? 'hp' : 'event';
const R = {};
const ni = { A: [], B: [] };
for (const [tag, dir, ref] of [['A', A, AREF], ['B', B, BREF]]) {
  const r = R[tag] = { kinds: {}, eventSrc: {}, hpSrc: {}, runnerDeaths: {}, lives: 0, noDc: 0, evOcc: {} };
  for (const mode of MODES) for (const seed of SEEDS) {
    const k = `${mode}_${seed}`; const o = fs.readFileSync(path.join(dir, `tr_${k}.log`), 'utf8');
    const rf = path.join(ref, `tr_${k}.log`); const ro = fs.existsSync(rf) ? fs.readFileSync(rf, 'utf8') : null;
    ni[tag].push([k, line(o, 'lifeDigest'), ro ? line(ro, 'lifeDigest') : null, ro ? line(o, 'lifeDigest') === line(ro, 'lifeDigest') : null]);
    const dc = JSON.parse(line(o, 'deathCauses') || '{}'); for (const [c, n] of Object.entries(dc)) r.runnerDeaths[c] = (r.runnerDeaths[c] || 0) + n;
    for (const l of JSON.parse(fs.readFileSync(path.join(dir, `life_${k}.json`), 'utf8'))) {
      r.lives++; for (const e of l.ev) r.evOcc[e] = (r.evOcc[e] || 0) + 1;
      if (!l.dc) { r.noDc++; continue; }
      const [cause, cur, last] = l.dc; const kd = kind(cause); r.kinds[kd] = (r.kinds[kd] || 0) + 1;
      if (kd === 'event') { const key = last && last[1] ? 'die:' + last[0] : 'other:' + (cur ?? 'null'); r.eventSrc[key] = (r.eventSrc[key] || 0) + 1; }
      if (kd === 'hp') { const key = last ? String(last[0]) : 'null'; r.hpSrc[key] = (r.hpSrc[key] || 0) + 1; }
    }
  }
}
const md = ['# event 사망 원인 분해 — A = e6f8a51(N3-a), B = 2a11d7f(N3-b), 48k(16구성 × 3,000)', '',
  '- 관측: 분석 사본(`n3b_death_copy.js`)의 생애별 기록 필드 dc. 사인 분류 규칙은 test_runner 와 같다', ''];
md.push('## 0. 분석 사본 비간섭(사본 lifeDigest = 원본)', '', `- A: ${ni.A.filter(x => x[3]).length}/${ni.A.filter(x => x[3] !== null).length} 일치(원본 = logs/v178_g1/48k/tr_after)`, `- B: ${ni.B.filter(x => x[3]).length}/${ni.B.filter(x => x[3] !== null).length} 일치(원본 = 깨끗한 2a11d7f 사본 48k, 새 기준선 생성 실행)`, '');
md.push('## 1. 사인 분류: 관측 재분류 vs test_runner 집계', '', '분류 | A 관측 | A 러너 | B 관측 | B 러너', '---|---|---|---|---');
for (const k of ['event', 'hp', 'natural']) md.push(`${k} | ${R.A.kinds[k] || 0} | ${R.A.runnerDeaths[k] || 0} | ${R.B.kinds[k] || 0} | ${R.B.runnerDeaths[k] || 0}`);
md.push(`dc 없음(사망 기록 없는 생애) | ${R.A.noDc} | — | ${R.B.noDc} | —`, '');
md.push('## 2. event 사망의 출처(사건별)', '', '출처 | A | B | B−A | A 사건 발생 | B 사건 발생 | A 발생당 사망 | B 발생당 사망', '---|---|---|---|---|---|---|---');
const keys = [...new Set([...Object.keys(R.A.eventSrc), ...Object.keys(R.B.eventSrc)])].sort((x, y) => ((R.B.eventSrc[y] || 0) + (R.A.eventSrc[y] || 0)) - ((R.B.eventSrc[x] || 0) + (R.A.eventSrc[x] || 0)));
for (const k of keys) { const id = k.split(':')[1]; const a = R.A.eventSrc[k] || 0, b = R.B.eventSrc[k] || 0, ao = R.A.evOcc[id] || 0, bo = R.B.evOcc[id] || 0;
  md.push(`${k} | ${a} | ${b} | ${b - a} | ${ao} | ${bo} | ${ao ? (a / ao).toFixed(4) : '-'} | ${bo ? (b / bo).toFixed(4) : '-'}`); }
md.push('', '## 3. hp 사망의 직전 사건(상위 15)', '', '직전 사건 | A | B | B−A', '---|---|---|---');
const hk = [...new Set([...Object.keys(R.A.hpSrc), ...Object.keys(R.B.hpSrc)])].sort((x, y) => ((R.B.hpSrc[y] || 0) + (R.A.hpSrc[y] || 0)) - ((R.B.hpSrc[x] || 0) + (R.A.hpSrc[x] || 0))).slice(0, 15);
for (const k of hk) md.push(`${k} | ${R.A.hpSrc[k] || 0} | ${R.B.hpSrc[k] || 0} | ${(R.B.hpSrc[k] || 0) - (R.A.hpSrc[k] || 0)}`);
md.push('', '## 4. 구성별 lifeDigest 대조', '', '구성 | A 사본 | A 원본 | B 사본 | B 원본', '---|---|---|---|---');
for (let i = 0; i < ni.A.length; i++) md.push(`${ni.A[i][0]} | ${ni.A[i][1]} | ${ni.A[i][2]} | ${ni.B[i][1]} | ${ni.B[i][2]}`);
fs.writeFileSync(OUT, md.join('\n') + '\n');
console.log(JSON.stringify({ niA: ni.A.filter(x => x[3]).length + '/' + ni.A.length, niB: ni.B.filter(x => x[3]).length + '/' + ni.B.length, kindsA: R.A.kinds, runnerA: R.A.runnerDeaths, kindsB: R.B.kinds, runnerB: R.B.runnerDeaths }));
