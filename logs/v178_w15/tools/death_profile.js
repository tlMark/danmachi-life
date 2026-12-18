// W15 사망 분포 집계(측정 전용, 게임 코드 아님). 입력: SIM_LIFE_DUMP_W15=1 로 만든 생애별 기록 JSON 여러 개.
// 사용: node death_profile.js ld_a.json ld_b.json ... > profile.txt
'use strict';
const fs = require('fs');
const L = [];
for (const f of process.argv.slice(2)) for (const x of JSON.parse(fs.readFileSync(f, 'utf8'))) L.push(x.w15);
const kindOf = (w) => {
    const c = w.cause || '';
    if (/긴 생을 마치고/.test(c)) return 'natural';
    if (c === '몸이 더는 버티지 못했다.') return 'aging_hp';
    if (/쌓인 피로와 세월/.test(c)) return 'fatigue_hp';
    return 'event';
};
const n = L.length;
const pct = (a, b) => b ? (100 * a / b).toFixed(2) + '%' : '-';
const out = [];
out.push(`생애 수 ${n}`);
const kinds = {}; for (const w of L) { const k = kindOf(w); kinds[k] = (kinds[k] || 0) + 1; }
out.push('사망 경로: ' + Object.entries(kinds).map(([k, v]) => `${k} ${v}(${pct(v, n)})`).join(' · '));
const groups = { all: () => true, falna: (w) => w.fa != null, noFalna: (w) => w.fa == null, adventurer: (w) => w.everAdv };
for (const [g, f] of Object.entries(groups)) {
    const G = L.filter(f), ev = G.filter((w) => kindOf(w) !== 'natural');
    out.push(`[${g}] ${G.length}명 · 천수 아닌 사망 ${ev.length}(${pct(ev.length, G.length)})`);
}
// 생명표(나이 구간, 실제 나이 기준)
const bands = [[0, 9], [10, 14], [15, 19], [20, 24], [25, 29], [30, 39], [40, 49], [50, 59], [60, 69], [70, 79], [80, 89], [90, 99], [100, 199], [200, 999]];
for (const [g, f] of Object.entries(groups)) {
    const G = L.filter(f);
    out.push('', `생명표 [${g}] ${G.length}명 (lx = 구간 시작까지 살아남은 수, dx = 구간 사망, qx = dx/lx, 사건 = 천수 아닌 사망)`);
    out.push('나이 | lx | dx | qx | 사건 dx');
    for (const [a, b] of bands) {
        const lx = G.filter((w) => w.age >= a).length, D = G.filter((w) => w.age >= a && w.age <= b);
        out.push(`${a}-${b} | ${lx} | ${D.length} | ${lx ? (D.length / lx).toFixed(4) : '-'} | ${D.filter((w) => kindOf(w) !== 'natural').length}`);
    }
}
// 사건 사망: 마지막 사건 · 사인
const evs = {}; for (const w of L) if (kindOf(w) === 'event') { const k = w.lastEv + ' :: ' + w.cause; evs[k] = (evs[k] || 0) + 1; }
out.push('', '사건 사망(마지막 사건 :: 사인)');
for (const [k, v] of Object.entries(evs).sort((a, b) => b[1] - a[1])) out.push(`${v}\t${k}`);
// 모험자 경험자 중 사건 사망: 팔나 뒤 경력, 최고 레벨, 최고 도달 층
const A = L.filter((w) => w.fa != null && kindOf(w) === 'event');
const hist = (arr, key) => { const h = {}; for (const w of arr) { const k = key(w); h[k] = (h[k] || 0) + 1; } return Object.entries(h).sort((a, b) => (+a[0] - +b[0]) || (a[0] < b[0] ? -1 : 1)).map(([k, v]) => `${k}:${v}`).join(' '); };
out.push('', `팔나 받은 사람의 사건 사망 ${A.length}명`);
out.push('팔나 뒤 경력(년, 5년 단위): ' + hist(A, (w) => Math.floor((w.age - w.fa) / 5) * 5));
out.push('최고 레벨: ' + hist(A, (w) => w.maxLevel));
out.push('최고 도달 층(0 = 기록 없음): ' + hist(A, (w) => w.deep >= 37 ? '37+' : w.deep >= 25 ? '25-36' : w.deep >= 13 ? '13-24' : w.deep >= 1 ? '1-12' : '0'));
out.push('종족(사건 사망 / 전체): ' + Object.entries(L.reduce((h, w) => { const r = w.race; h[r] = h[r] || [0, 0]; h[r][1]++; if (kindOf(w) === 'event') h[r][0]++; return h; }, {})).map(([r, [a, b]]) => `${r} ${a}/${b}`).join(' · '));
out.push('성별(사건 사망 / 전체): ' + Object.entries(L.reduce((h, w) => { const r = String(w.gender); h[r] = h[r] || [0, 0]; h[r][1]++; if (kindOf(w) === 'event') h[r][0]++; return h; }, {})).map(([r, [a, b]]) => `${r} ${a}/${b}`).join(' · '));
const nat = L.filter((w) => kindOf(w) === 'natural').map((w) => w.age).sort((a, b) => a - b);
out.push('', `천수 사망 나이: 최소 ${nat[0]} · 중앙 ${nat[nat.length >> 1]} · 최대 ${nat[nat.length - 1]}`);
const ph = L.filter((w) => kindOf(w) === 'natural').map((w) => w.phase).sort((a, b) => a - b);
out.push(`천수 사망 육체 나이: 최소 ${ph[0]} · 중앙 ${ph[ph.length >> 1]} · 최대 ${ph[ph.length - 1]}`);
console.log(out.join('\n'));
