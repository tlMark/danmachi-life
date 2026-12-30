'use strict';
// 유년기 '일' 초점(FX2)과 JB1 이 겹치는 효과. 사용: node jb1_focus.js <폴더> — jb1_measure.js 를 JB1_FOCUS=none|work 로 돌린 j<관문>_f<초점>_s<시드>.json 을 읽는다. 합성 정책(늘 같은 초점 · 무작위 선택)이며 실제 플레이 통계가 아니다.
const fs = require('fs'), path = require('path'), D = process.argv[2];
const at = (L, a) => { let j = 'child'; for (const [n, s] of L.jobs) if (s <= a) j = n; return j; };
console.log('| JB1 | 초점 | 생애 | 다시 고르기를 만난 생애 | 만난 횟수 합 | 20세까지 산 생애의 20세 무직 | 25세까지 산 생애의 25세 무직 | 일한 적 없이 끝남(20세 이상) | 불변식 기록 |\n|---|---|---|---|---|---|---|---|---|');
for (const j of [0, 1]) for (const f of ['none', 'work']) {
  let L = [], sync = 0; for (const x of fs.readdirSync(D).filter(n => n.startsWith(`j${j}_f${f}_`)).sort()) { const o = JSON.parse(fs.readFileSync(path.join(D, x))); L.push(...o.lives); sync += o.sync; }
  const p = a => { const o = L.filter(l => l.age >= a), n = o.filter(l => at(l, a) === 'child').length; return `${n} / ${o.length} (${(100 * n / o.length).toFixed(2)}%)`; }, m = L.filter(l => l.ev.jb1_work_again);
  console.log(`| ${j ? '켬' : '끔'} | ${f === 'work' ? '일' : '자동'} | ${L.length} | ${m.length} | ${m.reduce((s, l) => s + l.ev.jb1_work_again.length, 0)} | ${p(20)} | ${p(25)} | ${L.filter(l => l.age >= 20 && l.jobs.every(x => x[0] === 'child' || x[0] === 'retired')).length} | ${sync} |`);
}
