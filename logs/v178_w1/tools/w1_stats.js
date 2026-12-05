// W-1 발전 어빌리티 측정 통계(외부 도구). 사용: node w1_stats.js <48k 출력 폴더(life_*.json, SIM_LIFE_DUMP_EXTRA=1 로 만든 것)>
// 출력: 구성별 · 전체 Lv.2 이상 생애 · 보유 생애 · 종류별 보유 · 랭크 분포 · 1인 보유 수. 덧붙인 기록(da)이 없으면 실패(exit 1).
'use strict';
const fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2]);
const files = fs.readdirSync(dir).filter(f => /^life_.*\.json$/.test(f)).sort();
const RANKS = ['I', 'H', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'S'];
const tot = { lives: 0, lv2: 0, holders: 0, byId: {}, rank: {}, count: {} };
let missing = 0;
const rows = [];
for (const f of files) {
  const L = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const t = { lives: 0, lv2: 0, holders: 0 };
  for (const x of L) {
    if (!Array.isArray(x.da)) { missing++; continue; }
    t.lives++; tot.lives++;
    if ((x.maxLevel || 0) >= 2) { t.lv2++; tot.lv2++; }
    if (x.da.length) { t.holders++; tot.holders++; }
    tot.count[x.da.length] = (tot.count[x.da.length] || 0) + 1;
    for (const s of x.da) { const [id, rank] = s.split(':'); tot.byId[id] = (tot.byId[id] || 0) + 1; (tot.rank[id] ||= {})[rank] = (tot.rank[id][rank] || 0) + 1; }
  }
  rows.push(`${f.replace(/^life_|\.json$/g, '')} | ${t.lives} | ${t.lv2} | ${t.holders} | ${t.lv2 ? (100 * t.holders / t.lv2).toFixed(1) : '-'}%`);
}
console.log('구성 | 생애 | Lv.2 이상 | 보유 | 보유/Lv.2 이상');
rows.forEach(r => console.log(r));
console.log(`전체 | ${tot.lives} | ${tot.lv2} | ${tot.holders} | ${tot.lv2 ? (100 * tot.holders / tot.lv2).toFixed(1) : '-'}%`);
console.log('\n1인 보유 수 분포: ' + JSON.stringify(tot.count));
console.log('종류별 보유 생애: ' + JSON.stringify(tot.byId));
for (const id of Object.keys(tot.rank).sort()) console.log(`랭크 분포 ${id}: ` + RANKS.filter(r => tot.rank[id][r]).map(r => `${r} ${tot.rank[id][r]}`).join(' · '));
if (missing || !files.length) { console.log(`덧붙인 기록(da) 없는 생애 ${missing} · 파일 ${files.length} → 실패`); process.exitCode = 1; }
