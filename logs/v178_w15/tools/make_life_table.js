// W15 생명표 자료 생성(측정 전용). 입력: 관문(W15_GATES.record)을 켠 사본에서 SIM_LIFE_DUMP_W15=1 로 만든 생애별 기록 JSON.
// 사용: node make_life_table.js <기준 설명> ld_a.json ... > table.js   (출력 = script.js 의 W15_TABLE_DATA 한 줄)
'use strict';
const fs = require('fs');
const [base, ...files] = process.argv.slice(2);
const groups = {};
let lives = 0;
for (const f of files) for (const x of JSON.parse(fs.readFileSync(f, 'utf8'))) {
    const r = x.w15 && x.w15.rec;
    if (!r) throw new Error('w15.rec 없음 — 관문을 켠 사본에서 만든 기록이 아니다: ' + f);
    lives += 1;
    const g = groups[r.group] = groups[r.group] || { n: 0, d: {}, e: {} };
    g.n += 1;
    const k = r.age <= 120 ? String(r.age) : 'b' + Math.floor(r.age / 10) * 10;
    g.d[k] = (g.d[k] || 0) + 1;
    if (r.kind === 'event') g.e[k] = (g.e[k] || 0) + 1;
}
const order = ['adventurer', 'falna', 'none'];
const sortKeys = (o) => Object.fromEntries(Object.keys(o).sort((a, b) => (a[0] === 'b' ? +a.slice(1) : +a) - (b[0] === 'b' ? +b.slice(1) : +b)).map((k) => [k, o[k]]));
const out = { base, lives, groups: Object.fromEntries(order.filter((k) => groups[k]).map((k) => [k, { n: groups[k].n, d: sortKeys(groups[k].d), e: sortKeys(groups[k].e) }])) };
process.stdout.write('const W15_TABLE_DATA = Object.freeze(' + JSON.stringify(out) + ');');
