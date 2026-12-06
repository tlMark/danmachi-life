// W-1 신비 0.5% 실제 생애 측정(ChatGPT 1차 QA 2026-12-06 B1): 보유자 수와 전체 승급 횟수를 함께 낸다.
// 사용: node w1_level_stats.js <48k 출력 폴더(life_*.json, SIM_LIFE_DUMP_EXTRA=1)>
// 필드(test_runner 덧붙인 기록): lvUps = levelHistory 의 'levelup' 수, scholar = 생애 끝 학자 표지, daAcq = 습득 이력 'id:레벨'.
// 주의: 학자 표지를 얻은 시점은 기록에 없어서, '학자 생애의 승급'은 신비 판정 기회의 상한이다(표지 전 승급도 포함).
'use strict';
const fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2]);
const files = fs.readdirSync(dir).filter(f => /^life_.*\.json$/.test(f)).sort();
const t = { lives: 0, lv2: 0, ups: 0, scholarLives: 0, scholarLv2: 0, scholarUps: 0, holders: {}, acqAt: {}, mysteryHolders: 0, mysteryNonScholar: 0 };
let missing = 0;
for (const f of files) for (const x of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) {
  if (!Number.isInteger(x.lvUps) || !Array.isArray(x.daAcq)) { missing++; continue; }
  t.lives++; t.ups += x.lvUps; if ((x.maxLevel || 0) >= 2) t.lv2++;
  if (x.scholar) { t.scholarLives++; t.scholarUps += x.lvUps; if ((x.maxLevel || 0) >= 2) t.scholarLv2++; }
  for (const a of x.daAcq) { const [id, lv] = a.split(':'); t.holders[id] = (t.holders[id] || 0) + 1; ((t.acqAt[id] ||= {})[lv] = (t.acqAt[id][lv] || 0) + 1); }
  if (x.daAcq.some(a => a.startsWith('mystery:'))) { t.mysteryHolders++; if (!x.scholar) t.mysteryNonScholar++; }
}
console.log(`파일 ${files.length} · 생애 ${t.lives} · Lv.2 이상 생애 ${t.lv2} · 전체 승급 횟수 ${t.ups}`);
console.log(`학자 표지(생애 끝) 생애 ${t.scholarLives} · 그중 Lv.2 이상 ${t.scholarLv2} · 그 생애들의 승급 횟수 ${t.scholarUps}(신비 판정 기회의 상한)`);
console.log(`종류별 습득 생애: ${JSON.stringify(t.holders)}`);
for (const id of Object.keys(t.acqAt).sort()) console.log(`습득 레벨 분포 ${id}: ${JSON.stringify(t.acqAt[id])}`);
const m = t.mysteryHolders;
console.log(`신비 보유 ${m} · 학자 표지 없는 신비 보유 ${t.mysteryNonScholar}`);
console.log(`신비 / 전체 승급 = ${t.ups ? (100 * m / t.ups).toFixed(3) : '-'}% · 신비 / 학자 생애 승급(상한 분모) = ${t.scholarUps ? (100 * m / t.scholarUps).toFixed(3) : '-'}% · 신비 / 학자 Lv.2 이상 생애 = ${t.scholarLv2 ? (100 * m / t.scholarLv2).toFixed(3) : '-'}%`);
if (missing || !files.length) { console.log(`덧붙인 기록(lvUps · daAcq) 없는 생애 ${missing} · 파일 ${files.length} → 실패`); process.exitCode = 1; }
if (t.mysteryNonScholar) { console.log('학자 표지 없는 신비 보유 → 실패'); process.exitCode = 1; }
