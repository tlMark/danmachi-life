// A2(B2M) 늦게 발현하는 재능 측정 요약. 사용: node b2m_stats.js <변형 48k 폴더> [깨끗한 사본 48k 폴더(참고, 읽지 않음)]
// life_*.json 의 덧붙인 기록(SIM_LIFE_DUMP_EXTRA=1: tal · b2m · fa · abil · maxLevel)을 센다. 실행 결과 요약일 뿐 판정은 compare48k 가 한다.
'use strict';
const fs = require('fs'), path = require('path');
const dir = process.argv[2]; if (!dir) { console.error('사용: node b2m_stats.js <48k 폴더>'); process.exit(2); }
const files = fs.readdirSync(dir).filter(f => /^life_.*\.json$/.test(f)).sort();
let lives = 0, none = 0, noneFalna = 0, aw = 0, missing = 0; const yrs = {}, lvAt = {}, ageAt = {}, byFile = {};
const mag = { aw: [], noAwFalna: [] }, maxLv = { aw: [], noAwFalna: [] };
for (const f of files) {
  const arr = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); let a = 0;
  for (const r of arr) {
    lives++; if (!('tal' in r)) { missing++; continue; }
    if (r.tal !== 'none') continue; none++; if (r.fa == null) continue; noneFalna++;
    if (r.b2m) { const [id, age, lv] = r.b2m.split(':'); aw++; a++; yrs[age - r.fa] = (yrs[age - r.fa] || 0) + 1; lvAt[lv] = (lvAt[lv] || 0) + 1; const b = Math.floor(age / 10) * 10; ageAt[b] = (ageAt[b] || 0) + 1; if (r.abil) mag.aw.push(r.abil.mag || 0); maxLv.aw.push(r.maxLevel || 0); }
    else { if (r.abil) mag.noAwFalna.push(r.abil.mag || 0); maxLv.noAwFalna.push(r.maxLevel || 0); }
  }
  byFile[f] = a;
}
const avg = xs => xs.length ? (xs.reduce((x, y) => x + y, 0) / xs.length).toFixed(2) : '-';
console.log(`생애 ${lives} · 덧붙인 기록 없음 ${missing}`);
console.log(`무재능 생애 ${none} · 그중 팔나 받은 생애 ${noneFalna} · 늦게 발현 ${aw} (${noneFalna ? (aw / noneFalna * 100).toFixed(2) : '-'}% / 전체 생애 ${(aw / lives * 100).toFixed(3)}%)`);
console.log('발현 = 팔나 뒤 몇 년째: ' + JSON.stringify(yrs));
console.log('발현 때 레벨: ' + JSON.stringify(lvAt) + ' · 발현 나이대: ' + JSON.stringify(ageAt));
console.log(`생애 말 마력(평균) 발현 ${avg(mag.aw)} (n=${mag.aw.length}) / 무재능 · 팔나 · 미발현 ${avg(mag.noAwFalna)} (n=${mag.noAwFalna.length})`);
console.log(`최고 레벨(평균) 발현 ${avg(maxLv.aw)} / 무재능 · 팔나 · 미발현 ${avg(maxLv.noAwFalna)}`);
console.log('구성별 발현: ' + JSON.stringify(byFile));
if (missing === lives) { console.error('덧붙인 기록이 없음(SIM_LIFE_DUMP_EXTRA 확인)'); process.exit(1); }
