// FX2 48k 전후 비교. 사용: node analyze.js <이름=폴더> ... (폴더 = life_<모드>_<시드>.json 16개, SIM_LIFE_DUMP_EXTRA=1 SIM_LIFE_DUMP_W15=1). 첫 폴더가 비교 기준.
// 2026-12-26: 마지막 칸은 시드 넷(20261104 · 777 · 314159 · 8675309, 네 모드 합)의 차이 — 우연 비교군(b1 · b2)과 견주어 읽는다. fxm:* 는 측정 사본 계측(mk_copy.sh)의 합.
'use strict';
const fs = require('fs'), path = require('path');
const FX = { calm: ['tavern', 'local_tavern', 'festival', 'b4_monster_festival', 'seasonal_fair', 'street_performance', 'old_friend', 'family_gathering', 'retired_days', 'b2_treatment'], work: ['market', 'neighborhood_help', 'street_performance', 'seasonal_fair', 'career_choice'],
  risk: (process.env.FX2_RISK || '').split(',').filter(Boolean) };
const SEEDS = ['20261104', '777', '314159', '8675309'];
const stat = (dir, seed) => {
  const o = { lives: 0, digest: [] }, add = (k, v = 1) => { o[k] = (o[k] || 0) + v; }, ages = [];
  for (const f of fs.readdirSync(dir).filter(x => /^life_.*\.json$/.test(x) && (!seed || x.endsWith('_' + seed + '.json'))).sort()) for (const l of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) {
    const w = l.w15; o.lives++; ages.push(w.age); add('events', l.ev.length); add('calm', l.ev.filter(e => FX.calm.includes(e)).length); add('childWorkEv', l.ev.filter(e => FX.work.includes(e)).length); add('risk', l.ev.filter(e => FX.risk.includes(e)).length);
    add(/긴 생을 마치고/.test(w.cause) ? '사망:자연' : '사망:그 밖(부상 · 사건 · 은퇴 결말 포함)'); if (w.everAdv) add('모험자였던 생애'); if (l.falna) add('팔나 받은 생애'); if (l.fam) add('파밀리아 소속 경험'); if (l.ev.includes('career_choice')) add('career_choice 겪음');
    add('최고레벨합', w.maxLevel); if (w.maxLevel >= 2) add('Lv.2 이상'); if (w.maxLevel >= 5) add('Lv.5 이상'); add('끝 직업:' + w.job); if (w.age < 30) add('30세 전 사망'); if (w.maxLevel >= 6) add('Lv.6 이상');
    if (l.fxm) { for (const k of Object.keys(l.fxm)) if (typeof l.fxm[k] === 'number') add('fxm:' + k, l.fxm[k]); for (const j in l.fxm.job) { add('fxm:job:' + j + ':초점 추첨', l.fxm.job[j][0]); add('fxm:job:' + j + ':배율 걸린 추첨', l.fxm.job[j][1]); } if (l.fxm.eff) add('fxm:배율이 한 번이라도 걸린 생애'); }
  }
  ages.sort((a, b) => a - b); o['나이 중앙값'] = ages[ages.length >> 1]; o['나이 평균'] = +(ages.reduce((a, b) => a + b, 0) / ages.length).toFixed(2); delete o.digest; return o;
};
const cols = process.argv.slice(2).map(a => { const i = a.indexOf('='); const d = a.slice(i + 1); return [a.slice(0, i), stat(d), SEEDS.map(s => stat(d, s))]; });
const keys = [...new Set(cols.flatMap(c => Object.keys(c[1])))].sort();
console.log('항목 | ' + cols.map(c => c[0]).join(' | ') + ' | ' + cols.slice(1).map(c => c[0] + '−' + cols[0][0]).join(' | ') + ' | 시드별 차이');
for (const k of keys) console.log(k + ' | ' + cols.map(c => c[1][k] || 0).join(' | ') + ' | ' + cols.slice(1).map(c => { const d = (c[1][k] || 0) - (cols[0][1][k] || 0); return (d > 0 ? '+' : '') + +d.toFixed(2); }).join(' | ') + ' | ' + cols.slice(1).map(c => c[0] + '[' + SEEDS.map((_, i) => +((c[2][i][k] || 0) - (cols[0][2][i][k] || 0)).toFixed(1)).join(' ') + ']').join(' '));
