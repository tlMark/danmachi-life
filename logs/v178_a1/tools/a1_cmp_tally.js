'use strict';
// A1 48k 전후 비교 집계(외부 도구). a1_cmp_copy.js 사본으로 run48k.js 를 돌린 A(e8b996d)·B(571ff95) 산출물과, 비간섭 확인용 깨끗한 사본 산출물을 읽는다.
// 사용: node a1_cmp_tally.js <A 분석> <B 분석> <A 깨끗한(=기준선 산출물)> <B 깨끗한> <출력 md>
const fs = require('fs'), path = require('path');
const [A, B, AREF, BREF, OUT] = process.argv.slice(2);
const SEEDS = ['20261104', '777', '314159', '8675309'], MODES = ['physical', 'calendar', 'off', 'newborn_parent_familia'];
const line = (o, k) => { const m = o.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return m ? m[1].trim() : null; };
const kind = c => (c || '').indexOf('긴 생을 마치고') >= 0 ? 'natural' : ((c || '').indexOf('버티지') >= 0 || (c || '').indexOf('견디지') >= 0 || (c || '').indexOf('상처를 이겨') >= 0) ? 'hp' : 'event';
const R = {}, ni = {}, dg = { same: 0, diff: 0 };
const dA = {};
for (const [tag, dir, ref] of [['A', A, AREF], ['B', B, BREF]]) {
  const r = R[tag] = { lives: 0, lvMax: {}, lv2: 0, featSum: 0, kinds: {}, evSrc: {}, hpSrc: {}, cs: {}, csAge: {}, csFalna: {}, cdShown: 0, blocked: 0, exits: 0, runnerDeath: {}, nonDeath: {} };
  ni[tag] = [];
  for (const mode of MODES) for (const seed of SEEDS) {
    const k = `${mode}_${seed}`, o = fs.readFileSync(path.join(dir, `tr_${k}.log`), 'utf8'), ro = fs.readFileSync(path.join(ref, `tr_${k}.log`), 'utf8');
    ni[tag].push(line(o, 'lifeDigest') === line(ro, 'lifeDigest'));
    if (tag === 'A') dA[k] = line(o, 'lifeDigest'); else (dA[k] === line(o, 'lifeDigest') ? dg.same++ : dg.diff++);
    if (/^exit=0$/m.test(o)) r.exits++;
    const dc = JSON.parse(line(o, 'deathCauses') || '{}'); for (const [c, n] of Object.entries(dc)) r.runnerDeath[c] = (r.runnerDeath[c] || 0) + n;
    for (const l of JSON.parse(fs.readFileSync(path.join(dir, `life_${k}.json`), 'utf8'))) {
      r.lives++; const mx = l.lv || 0; r.lvMax[mx] = (r.lvMax[mx] || 0) + 1; if (mx >= 2) r.lv2++;
      const [L, F, M, Fa] = l.le || []; if (Fa && L < 7 && M >= 500 && F < L) r.blocked++;
      if (l.dc) { const [cause, cur, last] = l.dc, kd = kind(cause); r.kinds[kd] = (r.kinds[kd] || 0) + 1;
        if (kd === 'event') { const key = last && last[1] ? 'die:' + last[0] : 'other:' + (cur ?? 'null'); r.evSrc[key] = (r.evSrc[key] || 0) + 1; }
        if (kd === 'hp') { const key = last ? String(last[0]) : 'null'; r.hpSrc[key] = (r.hpSrc[key] || 0) + 1; } }
      const cd = l.cd || [], cs = l.cs || [];
      cd.forEach((c, i) => { r.cdShown++; const s = cs[i]; if (!s) return; const key = s[0] + ':' + s[1]; r.cs[key] = (r.cs[key] || 0) + 1;
        const band = c[0] < 16 ? '10~15' : '16~80'; const bk = band + ' ' + (s[0] >= 2 ? '[2·3]' : '[' + s[0] + ']'); r.csAge[bk] = (r.csAge[bk] || 0) + 1;
        if (s[0] >= 2) { const fk = (c[3] ? '팔나' : '비팔나') + ' ' + s[1]; r.csFalna[fk] = (r.csFalna[fk] || 0) + 1; } });
    }
  }
}
const d = (a, b) => (b - a >= 0 ? '+' : '') + (b - a);
const pc = (a, b) => a ? ((b - a) / a * 100).toFixed(1) + '%' : '-';
const md = ['# A1 48k 전후 비교 — A = e8b996d(기준선 2a11d7f 와 결과 같음), B = 571ff95(A1·A1-연령·A2), 16구성 × 3,000', '',
  '- 관측: 분석 사본 `a1_cmp_copy.js`(cd · cs · le · dc). 사인 분류 규칙은 test_runner 와 같다', '',
  '## 0. 유효성', '', `- 분석 사본 비간섭(사본 lifeDigest = 같은 커밋 깨끗한 사본): A ${ni.A.filter(Boolean).length}/16 · B ${ni.B.filter(Boolean).length}/16`,
  `- 실행 종료 코드 0: A ${R.A.exits}/16 · B ${R.B.exits}/16`, `- A→B lifeDigest: 같음 ${dg.same} · 다름 ${dg.diff}(결과 변경이므로 다름이 예상됨)`, '',
  '## 1. city_disaster 선택 분포(선택지 데이터 인덱스:갈래)', '', '선택 | A | B | B−A', '---|---|---|---'];
for (const k of [...new Set([...Object.keys(R.A.cs), ...Object.keys(R.B.cs)])].sort()) md.push(`${k} | ${R.A.cs[k] || 0} | ${R.B.cs[k] || 0} | ${d(R.A.cs[k] || 0, R.B.cs[k] || 0)}`);
md.push(`표시 합계 | ${R.A.cdShown} | ${R.B.cdShown} | ${d(R.A.cdShown, R.B.cdShown)}`, '', '### 육체 나이대별 선택(A1-연령)', '', '나이대 · 선택 | A | B', '---|---|---');
for (const k of [...new Set([...Object.keys(R.A.csAge), ...Object.keys(R.B.csAge)])].sort()) md.push(`${k} | ${R.A.csAge[k] || 0} | ${R.B.csAge[k] || 0}`);
md.push('', '### [2]·[3] 팔나 여부 × 갈래(B)', '', '구분 | B', '---|---');
for (const [k, n] of Object.entries(R.B.csFalna).sort()) md.push(`${k} | ${n}`);
md.push('', '## 2. 레벨(생애 최고 레벨)', '', '최고 레벨 | A | B | B−A | 변화율', '---|---|---|---|---');
for (const k of [...new Set([...Object.keys(R.A.lvMax), ...Object.keys(R.B.lvMax)])].map(Number).sort((a, b) => a - b)) md.push(`${k} | ${R.A.lvMax[k] || 0} | ${R.B.lvMax[k] || 0} | ${d(R.A.lvMax[k] || 0, R.B.lvMax[k] || 0)} | ${pc(R.A.lvMax[k] || 0, R.B.lvMax[k] || 0)}`);
md.push(`Lv2 이상 생애 | ${R.A.lv2} | ${R.B.lv2} | ${d(R.A.lv2, R.B.lv2)} | ${pc(R.A.lv2, R.B.lv2)}`,
  `생애 끝 "능력치 ≥500 · feat < level" 막힘 | ${R.A.blocked} | ${R.B.blocked} | ${d(R.A.blocked, R.B.blocked)} | ${pc(R.A.blocked, R.B.blocked)}`, '',
  '## 3. 사망 원인', '', '분류 | A 관측 | A 러너 | B 관측 | B 러너 | B−A(러너)', '---|---|---|---|---|---');
for (const k of ['event', 'hp', 'natural']) md.push(`${k} | ${R.A.kinds[k] || 0} | ${R.A.runnerDeath[k] || 0} | ${R.B.kinds[k] || 0} | ${R.B.runnerDeath[k] || 0} | ${d(R.A.runnerDeath[k] || 0, R.B.runnerDeath[k] || 0)}`);
md.push('', '### event 사망 출처(상위)', '', '출처 | A | B | B−A', '---|---|---|---');
for (const k of [...new Set([...Object.keys(R.A.evSrc), ...Object.keys(R.B.evSrc)])].sort((x, y) => ((R.B.evSrc[y] || 0) + (R.A.evSrc[y] || 0)) - ((R.B.evSrc[x] || 0) + (R.A.evSrc[x] || 0))).slice(0, 12)) md.push(`${k} | ${R.A.evSrc[k] || 0} | ${R.B.evSrc[k] || 0} | ${d(R.A.evSrc[k] || 0, R.B.evSrc[k] || 0)}`);
md.push('', '### hp 사망 직전 사건(상위, city_disaster 포함 여부 확인)', '', '직전 사건 | A | B | B−A', '---|---|---|---');
const hk = [...new Set([...Object.keys(R.A.hpSrc), ...Object.keys(R.B.hpSrc)])].sort((x, y) => ((R.B.hpSrc[y] || 0) + (R.A.hpSrc[y] || 0)) - ((R.B.hpSrc[x] || 0) + (R.A.hpSrc[x] || 0)));
for (const k of hk.slice(0, 10).concat(hk.slice(10).includes('city_disaster') ? ['city_disaster'] : [])) md.push(`${k} | ${R.A.hpSrc[k] || 0} | ${R.B.hpSrc[k] || 0} | ${d(R.A.hpSrc[k] || 0, R.B.hpSrc[k] || 0)}`);
fs.writeFileSync(OUT, md.join('\n') + '\n'); console.log('wrote', OUT, 'NI', ni.A.filter(Boolean).length, ni.B.filter(Boolean).length);
