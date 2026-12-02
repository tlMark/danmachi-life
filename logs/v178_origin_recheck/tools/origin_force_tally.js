'use strict';
// 5번 출신지 재확인 [합성 상태 분석] 집계(외부 도구). origin_force_copy.js 의 A(편향 제거) · B(현행 내구 1.3) 사본으로 run48k.js 를 돌린 결과를 읽는다.
// 사용: node origin_force_tally.js <A 출력> <B 출력> <md> <json>
const fs = require('fs'), path = require('path');
const [A, B, OUT, OUTJ] = process.argv.slice(2);
const SEEDS = ['20261104', '777', '314159', '8675309'], MODES = ['physical', 'calendar', 'off', 'newborn_parent_familia'];
const KEYS = ['str', 'vit', 'dex', 'agi', 'mag'];
const line = (o, k) => { const m = o.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return m ? m[1].trim() : null; };
const R = {};
for (const [tag, dir] of [['A', A], ['B', B]]) {
  const r = R[tag] = { lives: 0, falna: 0, lv2: 0, lv: {}, l2n: 0, l2sum: 0, ab: [0, 0, 0, 0, 0], abN: 0, exits: 0, notUnknown: 0, noFalnaWithAbil: 0, inv: 0, bySeed: {} };
  for (const mode of MODES) for (const seed of SEEDS) {
    const k = `${mode}_${seed}`, o = fs.readFileSync(path.join(dir, `tr_${k}.log`), 'utf8');
    if (/^exit=0$/m.test(o)) r.exits++;
    if (line(o, 'invariantFailures') !== '[]') r.inv++;
    const sd = r.bySeed[k] = { falna: 0, lv2: 0 };
    for (const l of JSON.parse(fs.readFileSync(path.join(dir, `life_${k}.json`), 'utf8'))) {
      r.lives++; if (l.og !== 'unknown') r.notUnknown++;
      const mx = l.lv || 0; r.lv[mx] = (r.lv[mx] || 0) + 1;
      const hadFalna = (l.fn || 0) > 0 || !!l.ff;
      if (hadFalna) { r.falna++; sd.falna++; if (mx >= 2) { r.lv2++; sd.lv2++; } if (l.ab) { l.ab.forEach((v, i) => { r.ab[i] += v || 0; }); r.abN++; } }
      else if (l.ab && l.ab.some(v => v > 0)) r.noFalnaWithAbil++;
      if (l.l2 != null) { r.l2n++; r.l2sum += l.l2; }
    }
  }
}
const p = (a, b) => b ? a / b : 0, f2 = x => x.toFixed(2);
const se = (x, n) => Math.sqrt(x * (1 - x) / n);
const a = R.A, b = R.B, pa = p(a.lv2, a.falna), pb = p(b.lv2, b.falna), d = pb - pa, sed = Math.sqrt(se(pa, a.falna) ** 2 + se(pb, b.falna) ** 2);
const seedDiffs = Object.keys(a.bySeed).map(k => 100 * (p(b.bySeed[k].lv2, b.bySeed[k].falna) - p(a.bySeed[k].lv2, a.bySeed[k].falna)));
const md = ['# 5번 출신지 재확인 — [합성 상태 분석] 용의 계곡 부근 고정 · 내구 1.3 편향 유무 A/B', '',
  '- **합성 상태 분석이다.** 모든 생애의 출생지를 용의 계곡 부근(unknown)으로 고정했다(출생지 추첨 난수는 그대로 소비). 실제 생애 통계(자연 출생지 분포)가 아니다.',
  '- A = 기준선 40a7c7a 게임 파일 + unknown 성장 편향 제거(bias {}) · B = 같은 파일 + 현행 편향(내구 1.3). 두 쪽 모두 16구성 × 3,000생애.',
  '- 판정 기준(설계 D-6 §6, 게임 고유): 출신지별 "팔나 중 Lv.2+" 변화 ±3%p.', '',
  '## 0. 유효성', '', `- 종료 코드 0: A ${a.exits}/16 · B ${b.exits}/16`, `- invariantFailures 비어 있지 않은 구성: A ${a.inv} · B ${b.inv}`,
  `- 출생지 고정 확인(unknown 이 아닌 생애): A ${a.notUnknown} · B ${b.notUnknown}`, `- 팔나 없는데 능력치 > 0(비모험자 영향, 0 이어야 함): A ${a.noFalnaWithAbil} · B ${b.noFalnaWithAbil}`, '',
  '## 1. 결과', '', '항목 | A(편향 없음) | B(내구 1.3) | 차이', '---|---|---|---',
  `생애 | ${a.lives} | ${b.lives} | `,
  `팔나를 받은 생애 | ${a.falna} (${f2(100 * p(a.falna, a.lives))}%) | ${b.falna} (${f2(100 * p(b.falna, b.lives))}%) | ${f2(100 * (p(b.falna, b.lives) - p(a.falna, a.lives)))}%p`,
  `**팔나 중 Lv.2+** | ${f2(100 * pa)}% (${a.lv2}/${a.falna}) | ${f2(100 * pb)}% (${b.lv2}/${b.falna}) | **${d >= 0 ? '+' : ''}${f2(100 * d)}%p** (차이의 표준오차 ±${f2(100 * sed)}%p, 95% 구간 ${f2(100 * (d - 1.96 * sed))} ~ ${f2(100 * (d + 1.96 * sed))}%p)`,
  `첫 Lv.2 평균 나이 | ${f2(a.l2sum / a.l2n)} | ${f2(b.l2sum / b.l2n)} | ${f2(b.l2sum / b.l2n - a.l2sum / a.l2n)}`,
  ...KEYS.map((k, i) => `팔나 생애 ${k} 평균(생애 끝) | ${f2(a.ab[i] / a.abN)} | ${f2(b.ab[i] / b.abN)} | ${f2(b.ab[i] / b.abN - a.ab[i] / a.abN)}`), '',
  '## 2. 구성별 "팔나 중 Lv.2+" 차이(B − A, %p)', '', Object.keys(a.bySeed).map((k, i) => `- ${k}: ${f2(seedDiffs[i])}`).join('\n'), '',
  `- 16구성 중 B < A: ${seedDiffs.filter(x => x < 0).length} · B > A: ${seedDiffs.filter(x => x > 0).length} · 같음: ${seedDiffs.filter(x => x === 0).length}`, '',
  '## 3. 판정(작성자 해석, 게임 고유 기준)', '',
  Math.abs(100 * d) <= 3 ? `- 합성 표본에서 차이 ${f2(100 * d)}%p 는 ±3%p 안이다. D-6 실측의 −5.56%p(자연 분포, 팔나 약 36건)는 소표본 변동으로 설명된다.` : `- 합성 표본에서도 차이 ${f2(100 * d)}%p 가 ±3%p 를 넘는다. 내구 1.3 편향 자체의 효과로 본다 → 사용자 판단 필요.`, ''];
fs.writeFileSync(OUT, md.join('\n') + '\n');
fs.writeFileSync(OUTJ, JSON.stringify({ A: a, B: b, diffPctPoint: 100 * d, sePctPoint: 100 * sed, seedDiffs }, null, 1));
console.log(`ok d=${f2(100 * d)}%p se=${f2(100 * sed)} exits ${a.exits}/${b.exits}`);
