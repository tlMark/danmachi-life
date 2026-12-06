// r5b: 수렵자 명시 전투 8종(picksAtLeast) 고른 횟수의 Lv.2 승급 시점 분포(실제 진행 시드 1~400, 관문 꺼짐 — 기록은 관문과 무관)
const { makeCtx } = require('/home/claude/danmachi-life/tests/lib_f1_ctx.js');
const fs=require('fs'),vm=require('vm');
const DRIVER = fs.readFileSync('/home/claude/danmachi-life/tests/lib/driver_core.js','utf8');
const hist={}, rows=[]; let n=0, adv=0;
for (let seed=1; seed<=400; seed++){
  const T = makeCtx({ seed, timers:'sync', patch:[['script.js','function statusUpdateAfterRankUp(fromLevel, toLevel) {','function statusUpdateAfterRankUp(fromLevel, toLevel) { if (toLevel === 2) { globalThis.__h = globalThis.__h || []; globalThis.__h.push([S.job, gachaData.devAbilities.find(d => d.id === \'hunter\').eligibility.picksAtLeast.picks.reduce((a, k) => a + devAbilityPickCount(k), 0)]); }']] });
  vm.runInContext(DRIVER, T.ctx); T.G('startLife()'); let g=0;
  while (!T.S().cause && g++<6000){ const u=T.buttons().filter(b=>typeof b.onclick==='function'); if(!u.length)break; T.ctx.__usable=u; const p=T.G('driverChoose(__usable, S.pendingFollowup)'); if(!p||!p.button)break; p.button.onclick(); }
  for (const [job,c] of (T.G('globalThis.__h')||[])) { rows.push([seed, job, c]); n++; if (job==='adventurer'){adv++; hist[c]=(hist[c]||0)+1;} }
}
if (process.argv[2]) require('fs').writeFileSync(process.argv[2], JSON.stringify(rows));   // 원자료: [seed, job, picks합] (r5c, ChatGPT 참고 2)
console.log('Lv2 rankups',n,'adventurer',adv); let cum=0; for (const k of Object.keys(hist).map(Number).sort((a,b)=>b-a)){cum+=hist[k]; console.log(`>=${k}: ${cum} (${(100*cum/adv).toFixed(1)}%)`);}
