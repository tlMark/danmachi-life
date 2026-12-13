// #18 켠 사본 집계(측정용 외부 도구). 사용: node sc_tally.js <SIM_LIFE_DUMP json> — 덤프는 test_runner 사본에 scx 필드를 덧붙여 만든 것(저장소 test_runner 는 바꾸지 않음).
const d = require(require('path').resolve(process.argv[2])); let br = {}, evc = {}, off = 0, cap = 0;
for (const l of d) { const x = l.scx; for (const [, r] of x.roles) { if (r === 'officer') off++; if (r === 'captain') cap++; } if (x.sc) for (const h of x.sc.history) if (h.kind === 'branch') br[h.id] = (br[h.id] || 0) + 1; for (const e of x.ev) if (/^b4_sc_/.test(e)) evc[e] = (evc[e] || 0) + 1; }
console.log(JSON.stringify({ lives: d.length, officerEnd: off, captainEnd: cap, branch: br, events: evc }));
