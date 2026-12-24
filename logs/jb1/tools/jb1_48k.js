'use strict';
// 48k 전후 비교(끔 → 켬). 사용: node jb1_48k.js <끔 폴더> <켬 폴더> — run48k_part 의 life_*.json(SIM_LIFE_DUMP_EXTRA=1)을 읽는다.
const fs = require('fs'), path = require('path');
const rd = d => { const o = {}; for (const f of fs.readdirSync(d).filter(f => /^life_.*\.json$/.test(f))) { const m = f.replace(/^life_|_\d+\.json$/g, ''); (o[m] ||= []).push(...JSON.parse(fs.readFileSync(path.join(d, f)))); } return o; };
const A = rd(process.argv[2]), B = rd(process.argv[3]);
const C = { '생애': () => true, '파밀리아 경험': L => L.fam, '팔나': L => L.falna, 'Lv.2 이상': L => L.maxLevel >= 2, 'Lv.5 이상': L => L.maxLevel >= 5, '자연사': L => /조용히 눈을 감았다/.test(L.cause || ''), '40세 전 끝': L => L.age < 40, '끝 직업 없음(유년기)': L => L.job === 'child', '끝 직업 없음 · 20세 이상': L => L.job === 'child' && L.age >= 20, 'dive1(첫 던전)': L => L.ev.includes('dive1'), 'career_pivot': L => L.ev.includes('career_pivot'), '다시 고르기': L => L.ev.includes('jb1_work_again') };
const all = o => Object.values(o).flat(), avg = a => (a.reduce((s, L) => s + L.age, 0) / a.length).toFixed(2);
for (const [m, a, b] of [['전체', all(A), all(B)], ...Object.keys(A).map(m => [m, A[m], B[m]])]) {
  console.log(`\n## ${m}\n| 항목 | 끔 | 켬 | 차이 |\n|---|---|---|---|`);
  for (const k in C) { const x = a.filter(C[k]).length, y = b.filter(C[k]).length; console.log(`| ${k} | ${x} | ${y} | ${y - x >= 0 ? '+' : ''}${y - x} |`); }
  console.log(`| 평균 수명 | ${avg(a)} | ${avg(b)} | ${(avg(b) - avg(a)).toFixed(2)} |`);
}
