'use strict';
// N4-4c 전용 집계(외부 도구). n4c_cmp_copy.js 사본 48k 산출물(B)만 읽는다. 일반 비교(레벨·사망·노출)는 p8_cmp_tally.js 를 A=P-8, B=N4-4c 로 돌린다.
// 사용: node n4c_extra_tally.js <B 분석> <출력 md>
const fs = require('fs'), path = require('path');
const [B, OUT] = process.argv.slice(2);
let lives = 0, past4 = 0; const tm = {}, sign = { yes: 0, no: 0 }, byTal = {}, signAge = {};
for (const f of fs.readdirSync(B).filter(x => x.startsWith('life_'))) for (const l of JSON.parse(fs.readFileSync(path.join(B, f), 'utf8'))) {
  lives++; const t = l.tm || 'none'; tm[t] = (tm[t] || 0) + 1;
  const tal = l.tal || '?'; const bt = byTal[tal] || (byTal[tal] = { n: 0, sign: 0 }); bt.n++;
  if (l.tsa != null) { sign.yes++; bt.sign++; signAge[l.tsa] = (signAge[l.tsa] || 0) + 1; } else sign.no++;
}
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-';
const md = ['# N4-4c 전용 집계 — B = f316550, 48k(16구성 × 3,000)', '', '## 기질', '', '기질 | 생애 | 비율', '---|---|---'];
for (const k of ['curious', 'active', 'gentle', 'tenacious', 'none']) md.push(`${k === 'none' ? '(정해지지 않음)' : k} | ${tm[k] || 0} | ${pct(tm[k] || 0, lives)}`);
md.push('', `- 생애 ${lives}. 기질이 정해지지 않은 생애는 2~4세 전에 끝났거나 그 구간에 사건이 뽑히지 않은 생애다(w 1000 대 "사건 없음" 5).`, '', '## 재능의 징후', '',
  `- 기록된 생애 ${sign.yes} · 기록 없음 ${sign.no}(징후 나이 전에 생애가 끝난 경우)`, '', '재능 | 생애 | 징후 기록 | 비율', '---|---|---|---');
for (const [k, v] of Object.entries(byTal).sort((a, b) => b[1].n - a[1].n)) md.push(`${k} | ${v.n} | ${v.sign} | ${pct(v.sign, v.n)}`);
md.push('', '징후 나이 | 생애', '---|---'); for (const a of Object.keys(signAge).map(Number).sort((x, y) => x - y)) md.push(`${a} | ${signAge[a]}`);
fs.writeFileSync(OUT, md.join('\n') + '\n'); console.log('wrote', OUT);
