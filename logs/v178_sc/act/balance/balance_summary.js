// #18 활성화 뒤 균형 요약(2026-12-14): QA1 잡음 요약에 켠 표본 on2 · on3(645796b + 난수 2 · 3칸 밀기)을 더한다.
// 48k 측정 표본 요약: 관문 꺼진 표본(깨끗 + 난수 k칸 밀기 nul1~4)의 평균 · 표준편차와 켠 표본(sc · sc1 · of · br)을 나란히 적는다.
// 게임 코드를 읽거나 실행하지 않는다. 입력 = p3n1_stats.js · sc48_levels.js 출력(A = 깨끗 사본 기준). 사용: node noise_summary.js
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..');   // logs/v178_sc (이 파일이 act/balance 에 있어도 같은 깊이)           // logs/v178_sc
const S = [
  ['clean(꺼짐, 밀기 0)', 'off', null, null],
  ['nul1(꺼짐, 밀기 1)', 'off', '48k/p3n1_stats_nul.txt', '48k/levels_nul.txt'],
  ['nul2(꺼짐, 밀기 2)', 'off', 'qa1/48k_noise/p3n1_stats_nul2.txt', 'qa1/48k_noise/levels_nul2.txt'],
  ['nul3(꺼짐, 밀기 3)', 'off', 'qa1/48k_noise/p3n1_stats_nul3.txt', 'qa1/48k_noise/levels_nul3.txt'],
  ['nul4(꺼짐, 밀기 4)', 'off', 'qa1/48k_noise/p3n1_stats_nul4.txt', 'qa1/48k_noise/levels_nul4.txt'],
  ['sc(둘 다 켬, 밀기 0)', 'on', '48k/p3n1_stats.txt', '48k/levels.txt'],
  ['sc1(둘 다 켬, 밀기 1)', 'on', 'qa1/48k_noise/p3n1_stats_sc1.txt', 'qa1/48k_noise/levels_sc1.txt'],
  ['on2(645796b 켬, 밀기 2)', 'on', 'act/balance/p3n1_stats_on2.txt', 'act/balance/levels_on2.txt'],
  ['on3(645796b 켬, 밀기 3)', 'on', 'act/balance/p3n1_stats_on3.txt', 'act/balance/levels_on3.txt'],
  ['of(간부 · 단장만, 밀기 0)', 'part', '48k/p3n1_stats_of.txt', '48k/levels_of.txt'],
  ['br(직업 갈래만, 밀기 0)', 'part', '48k/p3n1_stats_br.txt', '48k/levels_br.txt'],
];
const KEYS = ['falnaLives', 'famLives', '종료 사유 event', '종료 사유 hp', '종료 사유 natural', 'invOk'];
function row(stats, lv, col) {
  const o = {}, t = fs.readFileSync(path.join(R, stats), 'utf8').split('\n');
  for (const k of KEYS) { const l = t.find(x => x.startsWith(k + ' ')); const n = l.trim().split(/\s+/).slice(-3); o[k] = +n[col]; }
  const L = fs.readFileSync(path.join(R, lv), 'utf8').split('\n').find(x => x.startsWith('Lv.2 이상')).split('|').map(s => s.trim());
  o['Lv.2+'] = +L[col + 1];
  return o;
}
const rows = [];
for (const [name, kind, st, lv] of S) {
  if (!st) { rows.push({ name, kind, ...row('48k/p3n1_stats_nul.txt', '48k/levels_nul.txt', 0) }); continue; }
  if (!fs.existsSync(path.join(R, st))) { console.log('미실행: ' + name); continue; }
  rows.push({ name, kind, ...row(st, lv, 1) });
}
const cols = ['falnaLives', 'Lv.2+', '종료 사유 event', '종료 사유 hp', '종료 사유 natural', 'invOk'];
const off = rows.filter(r => r.kind === 'off');
const mean = k => off.reduce((s, r) => s + r[k], 0) / off.length;
const sd = k => { const m = mean(k); return Math.sqrt(off.reduce((s, r) => s + (r[k] - m) ** 2, 0) / (off.length - 1)); };
console.log('표본 | ' + cols.join(' | '));
for (const r of rows) console.log(r.name + ' | ' + cols.map(k => r[k]).join(' | '));
console.log('꺼짐 표본 ' + off.length + '개 평균 | ' + cols.map(k => mean(k).toFixed(1)).join(' | '));
console.log('꺼짐 표본 표준편차 | ' + cols.map(k => sd(k).toFixed(1)).join(' | '));
console.log('꺼짐 범위(최소~최대) | ' + cols.map(k => Math.min(...off.map(r => r[k])) + '~' + Math.max(...off.map(r => r[k]))).join(' | '));
console.log('');
console.log('켠 표본 − 꺼짐 평균(괄호: 꺼짐 표준편차 배수)');
for (const r of rows.filter(r => r.kind !== 'off')) console.log(r.name + ' | ' + cols.slice(0, 5).map(k => { const d = r[k] - mean(k); return (d >= 0 ? '+' : '') + d.toFixed(0) + ' (' + (d / sd(k)).toFixed(2) + 'σ)'; }).join(' | '));
const p = (a, b) => rows.find(r => r.name.startsWith(a)) && rows.find(r => r.name.startsWith(b));
console.log('');
console.log('같은 난수 밀기끼리 짝 비교(켬 − 꺼짐)');
for (const [a, b] of [['sc(', 'clean('], ['sc1(', 'nul1('], ['on2(', 'nul2('], ['on3(', 'nul3('], ['of(', 'clean('], ['br(', 'clean(']]) { if (!p(a, b)) continue; const A = rows.find(r => r.name.startsWith(a)), B = rows.find(r => r.name.startsWith(b)); console.log(A.name + ' − ' + B.name + ' | ' + cols.slice(0, 5).map(k => k + ' ' + (A[k] - B[k] >= 0 ? '+' : '') + (A[k] - B[k])).join(' · ')); }

const on = rows.filter(r => r.kind === 'on'), m2 = (A, k) => A.reduce((s, r) => s + r[k], 0) / A.length, sd2 = (A, k) => { const m = m2(A, k); return Math.sqrt(A.reduce((s, r) => s + (r[k] - m) ** 2, 0) / (A.length - 1)); };
console.log('');
console.log('켬 ' + on.length + '표본 평균 − 꺼짐 ' + off.length + '표본 평균(괄호: 차이 / 표준오차)');
for (const k of cols.slice(0, 5)) { const d = m2(on, k) - m2(off, k), se = Math.sqrt(sd2(on, k) ** 2 / on.length + sd2(off, k) ** 2 / off.length); console.log(k + ' | 켬 ' + m2(on, k).toFixed(1) + ' ± ' + sd2(on, k).toFixed(1) + ' · 꺼짐 ' + m2(off, k).toFixed(1) + ' ± ' + sd2(off, k).toFixed(1) + ' | 차이 ' + (d >= 0 ? '+' : '') + d.toFixed(1) + ' (' + (d / se).toFixed(2) + ')'); }
