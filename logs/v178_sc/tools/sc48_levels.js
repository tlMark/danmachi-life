// 48k 두 폴더의 tr_*.log 에서 raceStats(종족별 최종 레벨 분포)를 합쳐 비교한다. 사용: node sc48_levels.js <A 폴더> <B 폴더>
const fs = require('fs'), path = require('path');
function sum(dir) { const lv = {}; let heroF = 0, heroW = 0, roles = {};
  for (const f of fs.readdirSync(dir).filter(f => /^tr_.*\.log$/.test(f))) { const t = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = t.match(/^raceStats: (.*)$/m); if (m) for (const r of Object.values(JSON.parse(m[1]))) { for (const [k, v] of Object.entries(r.lv)) lv[k] = (lv[k] || 0) + v; heroF += r.heroFired; heroW += r.heroWon; }
    const v = t.match(/"roleCounts":(\{[^}]*\})/); if (v) for (const [k, c] of Object.entries(JSON.parse(v[1]))) roles[k] = (roles[k] || 0) + c; }
  return { lv, heroF, heroW, roles }; }
const A = sum(process.argv[2]), B = sum(process.argv[3]);
const ks = [...new Set([...Object.keys(A.lv), ...Object.keys(B.lv)])].sort((a, b) => a - b);
console.log('최종 레벨 | A | B | 차이'); for (const k of ks) console.log(`Lv.${k} | ${A.lv[k] || 0} | ${B.lv[k] || 0} | ${(B.lv[k] || 0) - (A.lv[k] || 0)}`);
const ge = (o, n) => Object.entries(o).filter(([k]) => +k >= n).reduce((a, [, v]) => a + v, 0);
console.log(`Lv.2 이상 | ${ge(A.lv, 2)} | ${ge(B.lv, 2)} | ${ge(B.lv, 2) - ge(A.lv, 2)}`);
console.log(`영웅 희생 발생/승리 | ${A.heroF}/${A.heroW} | ${B.heroF}/${B.heroW}`);
console.log(`소속 역할(생애 끝 소속 기록 합) | ${JSON.stringify(A.roles)} | ${JSON.stringify(B.roles)}`);
