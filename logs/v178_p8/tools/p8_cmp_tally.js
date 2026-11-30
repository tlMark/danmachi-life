'use strict';
// P-8 48k 전후 비교 집계(외부 도구). p8_cmp_copy.js 사본으로 run48k.js 를 돌린 A(571ff95)·B(P-8)와 비간섭 확인용 깨끗한 사본 산출물을 읽는다.
// 사용: node p8_cmp_tally.js <A 분석> <B 분석> <A 깨끗한(=기준선 산출물)> <B 깨끗한> <출력 md>
const fs = require('fs'), path = require('path');
const [A, B, AREF, BREF, OUT] = process.argv.slice(2);
const SEEDS = ['20261104', '777', '314159', '8675309'], MODES = ['physical', 'calendar', 'off', 'newborn_parent_familia'];
const line = (o, k) => { const m = o.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return m ? m[1].trim() : null; };
const kind = c => (c || '').indexOf('긴 생을 마치고') >= 0 ? 'natural' : ((c || '').indexOf('버티지') >= 0 || (c || '').indexOf('견디지') >= 0 || (c || '').indexOf('상처를 이겨') >= 0) ? 'hp' : 'event';
const R = {}, ni = {}, dA = {}; let same = 0, diff = 0;
for (const [tag, dir, ref] of [['A', A, AREF], ['B', B, BREF]]) {
  const r = R[tag] = { lives: 0, exits: 0, famLives: 0, falnaLives: 0, lvMax: {}, lv2: 0, kinds: {}, runner: {}, evSrc: {}, byFam: {}, protectedEnd: 0, offers: 0, offerLives: 0, req: 0, declined: 0, dungeonByJob: {} };
  ni[tag] = [];
  for (const mode of MODES) for (const seed of SEEDS) {
    const k = `${mode}_${seed}`, o = fs.readFileSync(path.join(dir, `tr_${k}.log`), 'utf8'), ro = fs.readFileSync(path.join(ref, `tr_${k}.log`), 'utf8');
    ni[tag].push(line(o, 'lifeDigest') === line(ro, 'lifeDigest'));
    if (tag === 'A') dA[k] = line(o, 'lifeDigest'); else (dA[k] === line(o, 'lifeDigest') ? same++ : diff++);
    if (/^exit=0$/m.test(o)) r.exits++;
    const dc = JSON.parse(line(o, 'deathCauses') || '{}'); for (const [c, n] of Object.entries(dc)) r.runner[c] = (r.runner[c] || 0) + n;
    for (const l of JSON.parse(fs.readFileSync(path.join(dir, `life_${k}.json`), 'utf8'))) {
      r.lives++; const mx = l.lv || 0; r.lvMax[mx] = (r.lvMax[mx] || 0) + 1; if (mx >= 2) r.lv2++;
      if ((l.pf || []).length) r.famLives++; if (l.fn > 0) r.falnaLives++;
      for (const [fid, role, fat] of l.pf || []) { const b = r.byFam[fid] || (r.byFam[fid] = { m: 0, withFalna: 0, prot: 0 }); b.m++; if (fat != null) b.withFalna++; if (role === 'protected') b.prot++; }
      const last = (l.pf || []).slice(-1)[0]; if (last && last[1] === 'protected') r.protectedEnd++;
      r.offers += l.fo || 0; if (l.fo) r.offerLives++; r.req += l.fr || 0; if (l.dl) r.declined++;
      for (const [id, job] of l.occ || []) { const key = (job === 'adventurer' || job === 'supporter') ? job : 'other'; r.dungeonByJob[key] = (r.dungeonByJob[key] || 0) + 1; }
      if (l.dc) { const [cause, cur, lastc] = l.dc, kd = kind(cause); r.kinds[kd] = (r.kinds[kd] || 0) + 1; if (kd === 'event') { const key = lastc && lastc[1] ? 'die:' + lastc[0] : 'other:' + (cur ?? 'null'); r.evSrc[key] = (r.evSrc[key] || 0) + 1; } }
    }
  }
}
const d = (a, b) => (b - a >= 0 ? '+' : '') + (b - a), pc = (a, b) => a ? ((b - a) / a * 100).toFixed(1) + '%' : '-', pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-';
const md = ['# P-8 48k 전후 비교 — A = 571ff95(기준선), B = abb0de2(P-8), 16구성 × 3,000', '', '- 관측: 분석 사본 `p8_cmp_copy.js`(생애 끝 소속·팔나 이력·결정 카드 수 + n3b_death_copy 사망 관측)', '',
  '## 0. 유효성', '', `- 분석 사본 비간섭(lifeDigest = 같은 커밋 깨끗한 사본): A ${ni.A.filter(Boolean).length}/16 · B ${ni.B.filter(Boolean).length}/16`, `- 종료 코드 0: A ${R.A.exits}/16 · B ${R.B.exits}/16`, `- A→B lifeDigest 같음 ${same} · 다름 ${diff}(결과 변경이므로 다름이 예상됨)`, '',
  '## 1. 팔나·소속', '', '항목 | A | B | B−A', '---|---|---|---',
  `소속 이력이 있는 생애 | ${R.A.famLives} | ${R.B.famLives} | ${d(R.A.famLives, R.B.famLives)}`,
  `팔나를 한 번이라도 받은 생애 | ${R.A.falnaLives} | ${R.B.falnaLives} | ${d(R.A.falnaLives, R.B.falnaLives)} (${pc(R.A.falnaLives, R.B.falnaLives)})`,
  `생애 끝 마지막 소속이 protected | ${R.A.protectedEnd} | ${R.B.protectedEnd} | ${d(R.A.protectedEnd, R.B.protectedEnd)}`,
  `falna_offer 표시(횟수 · 생애) | — | ${R.B.offers} · ${R.B.offerLives} | `, `falna_request 표시 | — | ${R.B.req} | `, `거절 표지(falna_declined)로 끝난 생애 | — | ${R.B.declined} | 자동 진행은 항상 받는다(P8-D)`, '',
  '### 파밀리아별 소속 건수 · 그 소속에서 팔나 받음 · protected', '', '파밀리아 | A 소속 | A 팔나 | A protected | B 소속 | B 팔나 | B protected', '---|---|---|---|---|---|---'];
for (const f of [...new Set([...Object.keys(R.A.byFam), ...Object.keys(R.B.byFam)])].sort()) { const a = R.A.byFam[f] || { m: 0, withFalna: 0, prot: 0 }, b = R.B.byFam[f] || { m: 0, withFalna: 0, prot: 0 };
  md.push(`${f} | ${a.m} | ${a.withFalna} (${pct(a.withFalna, a.m)}) | ${a.prot} | ${b.m} | ${b.withFalna} (${pct(b.withFalna, b.m)}) | ${b.prot}`); }
md.push('', '## 2. 레벨(생애 최고)', '', '최고 레벨 | A | B | B−A | 변화율', '---|---|---|---|---');
for (const k of [...new Set([...Object.keys(R.A.lvMax), ...Object.keys(R.B.lvMax)])].map(Number).sort((a, b) => a - b)) md.push(`${k} | ${R.A.lvMax[k] || 0} | ${R.B.lvMax[k] || 0} | ${d(R.A.lvMax[k] || 0, R.B.lvMax[k] || 0)} | ${pc(R.A.lvMax[k] || 0, R.B.lvMax[k] || 0)}`);
md.push(`Lv2 이상 | ${R.A.lv2} | ${R.B.lv2} | ${d(R.A.lv2, R.B.lv2)} | ${pc(R.A.lv2, R.B.lv2)}`, '',
  '## 3. 던전 사건 노출(처리 시점 직업별, 비모험자 노출 확인)', '', '직업 | A | B', '---|---|---');
for (const k of ['adventurer', 'supporter', 'other']) md.push(`${k} | ${R.A.dungeonByJob[k] || 0} | ${R.B.dungeonByJob[k] || 0}`);
md.push('', '## 4. 사망(사망 아닌 종료는 포함하지 않는다)', '', '분류 | A 관측 | A 러너 | B 관측 | B 러너 | B−A(러너)', '---|---|---|---|---|---');
for (const k of ['event', 'hp', 'natural']) md.push(`${k} | ${R.A.kinds[k] || 0} | ${R.A.runner[k] || 0} | ${R.B.kinds[k] || 0} | ${R.B.runner[k] || 0} | ${d(R.A.runner[k] || 0, R.B.runner[k] || 0)}`);
md.push('', '### event 사망 출처', '', '출처 | A | B | B−A', '---|---|---|---');
for (const k of [...new Set([...Object.keys(R.A.evSrc), ...Object.keys(R.B.evSrc)])].sort()) md.push(`${k} | ${R.A.evSrc[k] || 0} | ${R.B.evSrc[k] || 0} | ${d(R.A.evSrc[k] || 0, R.B.evSrc[k] || 0)}`);
fs.writeFileSync(OUT, md.join('\n') + '\n'); console.log('wrote', OUT, 'NI', ni.A.filter(Boolean).length, ni.B.filter(Boolean).length);
