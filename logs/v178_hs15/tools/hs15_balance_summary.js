// #15 무거운 장면 빼기 균형 요약(2026-12-16): 켬 · 모두 고름 표본(작업 브랜치 + HS15 켬 + hs15Active 치환 + 난수 0~3칸 밀기) 4개와 꺼짐 표본(현재 기준선 3d82f63 구성 + 같은 0~3칸 밀기 = logs/v178_fi0/balance 의 on0~on3, W-4 는 결과 불변) 4개를 나란히 적는다.
// 게임 코드를 읽거나 실행하지 않는다. 입력 = p3n1_stats.js · sc48_levels.js 출력의 B 열(절대값). 사용: node fi0_balance_summary.js
const fs = require('fs'), path = require('path');
const V = path.join(__dirname, '..', '..');   // logs
const OFF = [0, 1, 2, 3].map(k => [`off${k}(3d82f63 구성, 밀기 ${k})`, `v178_fi0/balance/p3n1_stats_on${k}.txt`, `v178_fi0/balance/levels_on${k}.txt`]); const OFF_OLD = [
  ['off0(645796b, 밀기 0)', 'v178_sc/48k/p3n1_stats.txt', 'v178_sc/48k/levels.txt'],
  ['off1(645796b, 밀기 1)', 'v178_sc/qa1/48k_noise/p3n1_stats_sc1.txt', 'v178_sc/qa1/48k_noise/levels_sc1.txt'],
  ['off2(645796b, 밀기 2)', 'v178_sc/act/balance/p3n1_stats_on2.txt', 'v178_sc/act/balance/levels_on2.txt'],
  ['off3(645796b, 밀기 3)', 'v178_sc/act/balance/p3n1_stats_on3.txt', 'v178_sc/act/balance/levels_on3.txt'],
];
const ON = [0, 1, 2, 3].map(k => [`on${k}(#15 켬 · 모두 고름, 밀기 ${k})`, `v178_hs15/balance/p3n1_stats_on${k}.txt`, `v178_hs15/balance/levels_on${k}.txt`]);
const KEYS = ['falnaLives', '종료 사유 event', '종료 사유 hp', '종료 사유 natural', 'invOk'];
function row([name, st, lv]) {
  const o = { name }, t = fs.readFileSync(path.join(V, st), 'utf8').split('\n');
  for (const k of KEYS) { const l = t.find(x => x.startsWith(k + ' ')); o[k] = +l.trim().split(/\s+/).slice(-3)[1]; }
  const L = fs.readFileSync(path.join(V, lv), 'utf8').split('\n');
  const g = p => +L.find(x => x.startsWith(p)).split('|').map(s => s.trim())[2];
  o['Lv.1'] = g('Lv.1 '); o['Lv.2+'] = g('Lv.2 이상');
  return o;
}
const off = OFF.filter(r => fs.existsSync(path.join(V, r[1]))).map(row), on = ON.filter(r => fs.existsSync(path.join(V, r[1]))).map(row);
const COLS = ['falnaLives', 'Lv.1', 'Lv.2+', '종료 사유 event', '종료 사유 hp', '종료 사유 natural', 'invOk'];
console.log('표본 | ' + COLS.join(' | '));
for (const r of off.concat(on)) console.log(r.name + ' | ' + COLS.map(c => r[c]).join(' | '));
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, sd = a => Math.sqrt(a.reduce((x, y) => x + (y - mean(a)) ** 2, 0) / (a.length - 1));
console.log('\n같은 난수 밀기끼리 짝 비교(켬 − 꺼짐)');
for (let k = 0; k < Math.min(off.length, on.length); k++) console.log(`밀기 ${k} | ` + COLS.slice(0, 6).map(c => `${c} ${on[k][c] - off[k][c] >= 0 ? '+' : ''}${on[k][c] - off[k][c]}`).join(' · '));
console.log(`\n켬 ${on.length}표본 평균 − 꺼짐 ${off.length}표본 평균(괄호: 차이 / 표준오차, 표준오차 = √(sd켬²/n + sd꺼짐²/n))`);
for (const c of COLS.slice(0, 6)) { const a = on.map(r => r[c]), b = off.map(r => r[c]); const se = Math.sqrt(sd(a) ** 2 / a.length + sd(b) ** 2 / b.length);
  console.log(`${c} | 켬 ${mean(a).toFixed(1)} ± ${sd(a).toFixed(1)} · 꺼짐 ${mean(b).toFixed(1)} ± ${sd(b).toFixed(1)} | 차이 ${(mean(a) - mean(b) >= 0 ? '+' : '') + (mean(a) - mean(b)).toFixed(1)} (${((mean(a) - mean(b)) / se).toFixed(2)})`); }
