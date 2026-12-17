// W15 2단계 전후 비교(측정 전용). 사용: node hazard_compare.js <before dir prefix> <after dir prefix>  (각 접두사 + 시드 + .json)
'use strict';
const fs = require('fs');
const [A, B] = process.argv.slice(2);
const seeds = [20261104, 777, 314159, 8675309];
const load = (p) => { const L = []; for (const s of seeds) for (const x of JSON.parse(fs.readFileSync(p + s + '.json', 'utf8'))) L.push(x.w15); return L; };
const stat = (L) => {
    const adv = L.filter((w) => w.rec && w.rec.group === 'adventurer');
    const dung = L.filter((w) => w.rec && w.rec.cat === 'dungeon');
    const rookie = dung.filter((w) => w.rec.career != null && w.rec.career <= 4);
    const nonAdvDungeon = dung.filter((w) => w.rec.group !== 'adventurer').length;
    const advNonNat = adv.filter((w) => w.rec.kind !== 'natural').length;
    const lv2 = L.filter((w) => (w.maxLevel || 0) >= 2).length;
    const falna = L.filter((w) => w.fa != null).length;
    const irr = dung.filter((w) => ['w15_irregular', 'minotaur', 'high_excelia'].includes(w.rec.evId)).length;
    const med = (a) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; };
    return { lives: L.length, adventurer: adv.length, advNonNatural: advNonNat, advNonNaturalPct: +(100 * advNonNat / adv.length).toFixed(2), dungeonDeaths: dung.length, rookieDungeon: rookie.length, rookiePct: +(100 * rookie.length / Math.max(1, dung.length)).toFixed(1), irregularDeaths: irr, nonAdvDungeon, lv2plus: lv2, falna, medianAgeAdv: med(adv.map((w) => w.age)) };
};
const a = stat(load(A)), b = stat(load(B));
console.log('지표\t전\t후\t차이');
for (const k of Object.keys(a)) console.log(`${k}\t${a[k]}\t${b[k]}\t${typeof a[k] === 'number' && typeof b[k] === 'number' ? +(b[k] - a[k]).toFixed(2) : ''}`);
