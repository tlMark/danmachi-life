'use strict';
// 사용: node jb1_analyze.js <라벨=출력.json,출력2.json> ... → 표(마크다운)
const fs = require('fs');
const V = process.argv.slice(2).map(a => { const [l, f] = a.split('='); return [l, f.split(',').flatMap(x => { const j = JSON.parse(fs.readFileSync(x)); if (j.sync || j.malformed) console.log('경고', x, j.sync, j.malformed); return j.lives; })]; });
const med = a => { a = a.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : '-'; };
const firstJob = L => L.jobs[1] || null, jobless = (L, at) => L.age >= at && (!firstJob(L) || firstJob(L)[1] > at);
const everAdv = L => L.jobs.some(j => j[0] === 'adventurer');
const rows = {
  '생애 수': A => A.length,
  '20세를 넘긴 생애': A => A.filter(L => L.age >= 20).length,
  '20세에 직업 없음': A => { const b = A.filter(L => L.age >= 20), k = b.filter(L => jobless(L, 20)).length; return `${k} (${(100 * k / b.length).toFixed(1)}%)`; },
  '30세에 직업 없음': A => { const b = A.filter(L => L.age >= 30), k = b.filter(L => jobless(L, 30)).length; return `${k} (${(100 * k / b.length).toFixed(1)}%)`; },
  '40세에 직업 없음': A => { const b = A.filter(L => L.age >= 40), k = b.filter(L => jobless(L, 40)).length; return `${k} (${(100 * k / b.length).toFixed(1)}%)`; },
  '20세 이후, 일한 적 없이 은퇴자가 됨': A => A.filter(L => firstJob(L) && firstJob(L)[0] === 'retired').length,
  '20세를 넘기고 끝까지 직업 없음': A => A.filter(L => L.age >= 20 && !firstJob(L)).length,
  '20세 넘어 첫 직업을 얻은 나이(중앙값)': A => med(A.filter(L => jobless(L, 20) && firstJob(L)).map(L => firstJob(L)[1])),
  '직업 없는 채 career_pivot 이 나옴': A => A.filter(L => (L.ev.career_pivot || []).some(a => !firstJob(L) || firstJob(L)[1] >= a)).length,
  '입단 사건이 쉬는 기간으로 헛되이 끝남': A => A.reduce((s, L) => s + L.blk.filter(b => b[2] === 'cooldown').length, 0),
  '다시 고르기 사건이 나온 생애 / 횟수': A => `${A.filter(L => L.ev.jb1_work_again).length} / ${A.reduce((s, L) => s + (L.ev.jb1_work_again || []).length, 0)}`,
  '모험자였던 생애': A => A.filter(everAdv).length,
  '파밀리아에 든 적 있음': A => A.filter(L => L.fam).length,
  '팔나를 받은 적 있음': A => A.filter(L => L.falna).length,
  'Lv.2 이상': A => A.filter(L => L.lv >= 2).length,
  'Lv.5 이상': A => A.filter(L => L.lv >= 5).length,
  '40세 전에 죽음': A => A.filter(L => L.age < 40).length,
  '평균 수명(달력 나이)': A => (A.reduce((s, L) => s + L.age, 0) / A.length).toFixed(1),
};
console.log('| 항목 | ' + V.map(v => v[0]).join(' | ') + ' |\n|---|' + V.map(() => '---').join('|') + '|');
for (const k in rows) console.log(`| ${k} | ` + V.map(v => rows[k](v[1])).join(' | ') + ' |');
for (const [l, A] of V) {
  const J = {}; for (const L of A) { const s = new Set(L.jobs.slice(1).map(j => j[0])); for (const j of s) J[j] = (J[j] || 0) + 1; } console.log(l, '직업 경험', JSON.stringify(J));
  const c = {}; for (const L of A) for (const b of L.jb || []) c[b] = (c[b] || 0) + 1; if (Object.keys(c).length) console.log(l, '고른 선택', JSON.stringify(c));
  const w = {}; for (const L of A) if (jobless(L, 20)) { const k = !L.cc ? 'career_choice 가 안 나옴' : L.cc === '모험자 파밀리아에 들어간다' ? '모험자 입단에 떨어지거나 막힘' : L.cc; w[k] = (w[k] || 0) + 1; } console.log(l, '20세 무직 원인', JSON.stringify(w));
}
