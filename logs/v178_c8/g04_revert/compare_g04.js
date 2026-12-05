// G-04 되돌림 비교(ChatGPT 1차 보강 요청 2026-12-05). 사용: node compare_g04.js <run_g04_revert.sh 출력 폴더> <저장소 루트>
// 출력: 구성별 lifeDigest(A=3a502b8, B=G-04 되돌림) · 기준선 값 · CI measure(c8) B 열 값 · A_default 해시 대 기준선 · 다른 생애 번호 · 마지막 사건 · 사망 사유.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [OUT, ROOT] = process.argv.slice(2).map(p => path.resolve(p));
// run48k.js 는 출력 뒤에 "\nexit=N\n" 을 붙이고 run_g04_revert.sh 는 "exit=N\n" 을 붙인다 → tr 해시는 run48k 형식으로 맞춰 계산(본문은 그대로).
const shaTr = f => { const t = fs.readFileSync(f, 'utf8').replace(/exit=(\S+)\n$/, '\nexit=$1\n'); return crypto.createHash('sha256').update(t).digest('hex'); };
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const sums = {}, blDig = {};
for (const l of fs.readFileSync(path.join(ROOT, 'logs/baseline_main_3a502b8/48k_SHA256SUMS.txt'), 'utf8').split('\n')) {
  let m = /^([0-9a-f]{64}) (\S+)$/.exec(l); if (m) sums[m[2]] = m[1];
  m = /^(\w+\/\d+) (\d+)\s*$/.exec(l); if (m) blDig[m[1]] = m[2];
}
const ciDig = {};   // CI run 47477282623 @ 7a40093 measure c8 (C8 만 켬 · G-04 이전 문구) compare48k B 열
for (const l of fs.readFileSync(path.join(ROOT, 'logs/v178_c8/ci_measure_c8_summary.txt'), 'utf8').split('\n')) { const m = /^(\w+\/\d+) \| (\d+) \| (\d+) \|/.exec(l); if (m && !ciDig[m[1]]) ciDig[m[1]] = m[3]; }
const dig = f => { const m = /lifeDigest: (\d+)/.exec(fs.readFileSync(f, 'utf8')); return m ? m[1] : null; };
const ex = f => { const m = /\nexit=(\S+)\n?$/.exec(fs.readFileSync(f, 'utf8')); return m ? m[1] : null; };
let ok = true;
for (const c of ['calendar/314159', 'off/314159', 'off/777', 'off/8675309']) {
  const [mode, seed] = c.split('/'), tr = s => path.join(OUT, s, `tr_${mode}_${seed}.log`), lf = s => path.join(OUT, s, `life_${mode}_${seed}.json`);
  const dA = dig(tr('A_default')), dAx = dig(tr('A_extra')), dB = dig(tr('B_extra'));
  const hTr = shaTr(tr('A_default')) === sums[`tr_${mode}_${seed}.log`], hLf = sha(lf('A_default')) === sums[`life_${mode}_${seed}.json`];
  const LA = JSON.parse(fs.readFileSync(lf('A_extra'))), LB = JSON.parse(fs.readFileSync(lf('B_extra'))), L0 = JSON.parse(fs.readFileSync(lf('A_default')));
  const sameD = L0.every((x, i) => x.d === LA[i].d);
  const diff = []; for (let i = 0; i < LA.length; i++) if (LA[i].d !== LB[i].d) diff.push(i);
  console.log(`## ${c}`);
  console.log(`exit: A_default=${ex(tr('A_default'))} A_extra=${ex(tr('A_extra'))} B_extra=${ex(tr('B_extra'))}`);
  console.log(`lifeDigest: A(3a502b8)=${dA} A_extra=${dAx} | 기준선 3a502b8=${blDig[c]} | B(G-04 되돌림)=${dB} | CI measure c8(7a40093, G-04 이전)=${ciDig[c]}`);
  console.log(`A = 기준선: ${dA === blDig[c]} · A_default tr/life 해시 = 기준선 48k_SHA256SUMS: ${hTr}/${hLf} · A_extra 생애별 d = A_default: ${sameD} · B = CI measure: ${dB === ciDig[c]}`);
  console.log(`다른 생애(0부터 번호 i): ${diff.length}개 [${diff.join(', ')}]`);
  for (const i of diff) {
    const a = LA[i], b = LB[i];
    console.log(`  i=${i}: 사건 목록 같음=${JSON.stringify(a.ev) === JSON.stringify(b.ev)} · 사건 ${a.ev.length}개 · 마지막 사건 A=${a.ev[a.ev.length - 1]} B=${b.ev[b.ev.length - 1]} · 나이 ${a.age}/${b.age} · 직업 ${a.job}/${b.job}`);
    console.log(`        사망 사유 A: ${JSON.stringify(a.cause)}`);
    console.log(`        사망 사유 B: ${JSON.stringify(b.cause)}`);
    const keys = Object.keys(a).filter(k => !['d', 'cause'].includes(k) && JSON.stringify(a[k]) !== JSON.stringify(b[k]));
    console.log(`        d · cause 외에 다른 항목: ${keys.length ? keys.join(',') : '없음'}`);
  }
  const pass = dA === blDig[c] && hTr && hLf && sameD && dB === ciDig[c] && diff.length === 1 && diff.every(i => JSON.stringify(LA[i].ev) === JSON.stringify(LB[i].ev));
  console.log(`판정: ${pass ? 'PASS' : 'FAIL'}\n`); if (!pass) ok = false;
}
console.log(`RESULT: ${ok ? 'PASS' : 'FAIL'} (compare_g04)`); process.exitCode = ok ? 0 : 1;
