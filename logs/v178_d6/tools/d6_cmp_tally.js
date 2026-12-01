'use strict';
// D-6 48k 전후 비교 집계(외부 도구). d6_cmp_copy.js 분석 사본으로 run48k.js 를 돌린 A(변경 전)·B(D-6)와 깨끗한 사본 산출물을 읽는다.
// 사용: node d6_cmp_tally.js <A 분석> <B 분석> <A 깨끗한> <B 깨끗한> <출력 md> [A 이름] [B 이름]
const fs = require('fs'), path = require('path');
const [A, B, AREF, BREF, OUT, AN = 'A', BN = 'B'] = process.argv.slice(2);
const SEEDS = ['20261104', '777', '314159', '8675309'], MODES = ['physical', 'calendar', 'off', 'newborn_parent_familia'];
const ORIGINS = ['orario', 'rakia', 'melen', 'far_east', 'telskyura', 'elven_forest', 'unknown'];
const KEYS = ['str', 'vit', 'dex', 'agi', 'mag'], KL = { str: '힘', vit: '내구', dex: '기교', agi: '민첩', mag: '마력' };
const line = (o, k) => { const m = o.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return m ? m[1].trim() : null; };
const kind = c => (c || '').indexOf('긴 생을 마치고') >= 0 ? 'natural' : ((c || '').indexOf('버티지') >= 0 || (c || '').indexOf('견디지') >= 0 || (c || '').indexOf('상처를 이겨') >= 0) ? 'hp' : 'event';
const blank = () => ({ lives: 0, falna: 0, lv: {}, lv2: 0, l2n: 0, l2sum: 0, ab: [0, 0, 0, 0, 0], abN: 0, maxStatSum: 0, ca: 0, pa: 0, kinds: {}, jobs: {}, noFalnaWithAbil: 0 });
const R = {}, valid = {}, runner = {};
for (const [tag, dir, ref] of [['A', A, AREF], ['B', B, BREF]]) {
  const r = R[tag] = { all: blank(), by: Object.fromEntries(ORIGINS.map(o => [o, blank()])), exits: 0 };
  valid[tag] = []; runner[tag] = {};
  for (const mode of MODES) for (const seed of SEEDS) {
    const k = `${mode}_${seed}`, o = fs.readFileSync(path.join(dir, `tr_${k}.log`), 'utf8'), ro = fs.readFileSync(path.join(ref, `tr_${k}.log`), 'utf8');
    valid[tag].push([k, line(o, 'lifeDigest'), line(ro, 'lifeDigest')]);
    if (/^exit=0$/m.test(o)) r.exits++;
    const dc = JSON.parse(line(o, 'deathCauses') || '{}'); for (const [c, n] of Object.entries(dc)) runner[tag][c] = (runner[tag][c] || 0) + n;
    for (const l of JSON.parse(fs.readFileSync(path.join(dir, `life_${k}.json`), 'utf8'))) {
      for (const b of [r.all, r.by[l.og]]) {
        if (!b) continue;
        b.lives++; const mx = l.lv || 0; b.lv[mx] = (b.lv[mx] || 0) + 1; if (mx >= 2) b.lv2++;
        const hadFalna = (l.fn || 0) > 0 || !!l.ff;
        if (hadFalna) { b.falna++; if (l.ab) { l.ab.forEach((v, i) => { b.ab[i] += v || 0; }); b.abN++; b.maxStatSum += Math.max(...l.ab.map(v => v || 0)); } }
        else if (l.ab && l.ab.some(v => v > 0)) b.noFalnaWithAbil++;
        if (l.l2 != null) { b.l2n++; b.l2sum += l.l2; }
        b.ca += l.ca || 0; b.pa += l.pa || 0;
        const kd = l.dc ? kind(l.dc[0]) : 'none'; b.kinds[kd] = (b.kinds[kd] || 0) + 1;
        b.jobs[l.job] = (b.jobs[l.job] || 0) + 1;
      }
    }
  }
}
const f1 = x => x.toFixed(1), f2 = x => x.toFixed(2), pct = (a, b) => b ? (100 * a / b) : 0, sg = x => (x >= 0 ? '+' : '') + x;
const pp = (a, b) => sg(f2(b - a)) + '%p';
const okA = valid.A.filter(([, a, b]) => a === b).length, okB = valid.B.filter(([, a, b]) => a === b).length;
const sameDigest = valid.A.filter(([k, a], i) => a === valid.B[i][1]).length;
const md = [`# D-6 48k 전후 비교 — A = ${AN}(변경 전), B = ${BN}(D-6), 16구성 × 3,000생애`, '',
  '- 관측: 분석 사본 `d6_cmp_copy.js`(생애 끝 출생지 · 능력치 · 실제/육체 나이 · 첫 Lv.2 나이 + 앞선 사본의 소속 · 팔나 · 사망 관측). S 쓰기 0 · 난수 0',
  '- 사망 아님: 은퇴 · 도피 · 부상 · 흑룡 격퇴 · 영웅은 사망 원인에 넣지 않는다(생애 끝 원인 문구로만 분류: 자연사 natural · 체력 hp · 사건 event)',
  '- 모든 비율 · 수치 기준은 게임 고유다(원작 수치 아님)', '',
  '## 0. 유효성', '',
  `- 분석 사본 비간섭(분석 사본 lifeDigest = 같은 커밋 깨끗한 사본): A ${okA}/16 · B ${okB}/16`,
  `- 종료 코드 0: A ${R.A.exits}/16 · B ${R.B.exits}/16`,
  `- A 와 B 의 lifeDigest 가 같은 구성: ${sameDigest}/16 (결과가 바뀌는 변경이라 0 에 가까울 것으로 예상)`, '',
  '## 1. 전체', '', `항목 | ${AN} | ${BN} | 차이`, '---|---|---|---'];
const a = R.A.all, b = R.B.all;
const row = (name, x, y, fmt = v => v, diff) => md.push(`${name} | ${fmt(x)} | ${fmt(y)} | ${diff || sg(typeof x === 'number' && typeof y === 'number' ? +(y - x).toFixed(3) : '')}`);
row('생애', a.lives, b.lives);
row('팔나를 받은 생애', a.falna, b.falna, v => `${v} (${f2(pct(v, a.lives))}%)`, pp(pct(a.falna, a.lives), pct(b.falna, b.lives)));
row('최고 Lv.2 이상 생애', a.lv2, b.lv2, v => `${v} (${f2(pct(v, a.lives))}%)`, pp(pct(a.lv2, a.lives), pct(b.lv2, b.lives)));
md.push(`팔나 생애 중 Lv.2 이상 | ${f2(pct(a.lv2, a.falna))}% | ${f2(pct(b.lv2, b.falna))}% | ${pp(pct(a.lv2, a.falna), pct(b.lv2, b.falna))}`);
md.push(`첫 Lv.2 평균 나이 | ${f2(a.l2sum / a.l2n)} (n=${a.l2n}) | ${f2(b.l2sum / b.l2n)} (n=${b.l2n}) | ${sg(f2(b.l2sum / b.l2n - a.l2sum / a.l2n))}`);
md.push(`평균 실제 나이(생애 끝) | ${f2(a.ca / a.lives)} | ${f2(b.ca / b.lives)} | ${sg(f2(b.ca / b.lives - a.ca / a.lives))}`);
md.push(`평균 육체 나이(생애 끝) | ${f2(a.pa / a.lives)} | ${f2(b.pa / b.lives)} | ${sg(f2(b.pa / b.lives - a.pa / a.lives))}`);
md.push(`팔나 생애 능력치 합 평균 | ${f1(a.ab.reduce((s, v) => s + v, 0) / a.abN)} | ${f1(b.ab.reduce((s, v) => s + v, 0) / b.abN)} | ${sg(f1(b.ab.reduce((s, v) => s + v, 0) / b.abN - a.ab.reduce((s, v) => s + v, 0) / a.abN))}`);
md.push(`팔나 없는데 능력치 > 0 인 생애(비모험자 영향 확인, 0 이어야 함) | ${a.noFalnaWithAbil} | ${b.noFalnaWithAbil} | `);
md.push('', '### 최고 레벨 분포', '', `레벨 | ${AN} | ${BN} | 차이`, '---|---|---|---');
for (const lv of [...new Set([...Object.keys(a.lv), ...Object.keys(b.lv)])].sort((x, y) => x - y)) md.push(`${lv} | ${a.lv[lv] || 0} | ${b.lv[lv] || 0} | ${sg((b.lv[lv] || 0) - (a.lv[lv] || 0))}`);
md.push('', '### 생애 끝 원인(분석 사본 관측) · 러너 deathCauses', '', `분류 | ${AN} | ${BN} | 차이`, '---|---|---|---');
for (const k of [...new Set([...Object.keys(a.kinds), ...Object.keys(b.kinds)])].sort()) md.push(`관측 ${k} | ${a.kinds[k] || 0} | ${b.kinds[k] || 0} | ${sg((b.kinds[k] || 0) - (a.kinds[k] || 0))}`);
for (const k of [...new Set([...Object.keys(runner.A), ...Object.keys(runner.B)])].sort()) md.push(`러너 ${k} | ${runner.A[k] || 0} | ${runner.B[k] || 0} | ${sg((runner.B[k] || 0) - (runner.A[k] || 0))}`);
md.push('', '### 생애 끝 직업', '', `직업 | ${AN} | ${BN} | 차이`, '---|---|---|---');
for (const k of [...new Set([...Object.keys(a.jobs), ...Object.keys(b.jobs)])].sort()) md.push(`${k} | ${a.jobs[k] || 0} | ${b.jobs[k] || 0} | ${sg((b.jobs[k] || 0) - (a.jobs[k] || 0))}`);
md.push('', '## 2. 출신지별', '', `출신지 | 생애 ${AN}/${BN} | 팔나 비율 ${AN} → ${BN} | 팔나 중 Lv.2+ ${AN} → ${BN} (차이) | 첫 Lv.2 나이 ${AN} → ${BN} | 사건 · 체력 사망 ${AN} → ${BN}`, '---|---|---|---|---|---');
const flags = [];
for (const o of ORIGINS) {
  const x = R.A.by[o], y = R.B.by[o];
  const lvA = pct(x.lv2, x.falna), lvB = pct(y.lv2, y.falna), dd = lvB - lvA;
  if (Math.abs(dd) > 3) flags.push(`${o}: 팔나 중 Lv.2+ ${f2(lvA)}% → ${f2(lvB)}% (${pp(lvA, lvB)})`);
  const dA = (x.kinds.event || 0) + (x.kinds.hp || 0), dB = (y.kinds.event || 0) + (y.kinds.hp || 0);
  md.push(`${o} | ${x.lives}/${y.lives} | ${f2(pct(x.falna, x.lives))}% → ${f2(pct(y.falna, y.lives))}% | ${f2(lvA)}% → ${f2(lvB)}% (${pp(lvA, lvB)}) | ${x.l2n ? f2(x.l2sum / x.l2n) : '-'} → ${y.l2n ? f2(y.l2sum / y.l2n) : '-'} | ${dA} → ${dB}`);
}
md.push('', '### 출신지별 팔나 생애 능력치 평균(생애 끝) — 칸별 A → B', '', `출신지 | ${KEYS.map(k => KL[k]).join(' | ')} | 최고 칸 평균`, '---|---|---|---|---|---|---');
for (const o of ORIGINS) {
  const x = R.A.by[o], y = R.B.by[o];
  md.push(`${o} | ${KEYS.map((k, i) => `${f1(x.ab[i] / x.abN)} → ${f1(y.ab[i] / y.abN)}`).join(' | ')} | ${f1(x.maxStatSum / x.abN)} → ${f1(y.maxStatSum / y.abN)}`);
}
md.push('', '## 3. 설계 §6 판정 기준(제안, 게임 고유) — 출신지별 "팔나 중 Lv.2+" 변화가 ±3%p 를 넘는가', '', flags.length ? flags.map(s => '- 넘음: ' + s).join('\n') : '- 넘는 출신지 없음', '');
fs.writeFileSync(OUT, md.join('\n') + '\n');
console.log(`ok ${OUT} validA=${okA} validB=${okB} sameDigest=${sameDigest} flags=${flags.length}`);
