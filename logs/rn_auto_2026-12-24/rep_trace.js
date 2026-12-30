const { chromium } = require('playwright'); const path=require('path');
(async()=>{const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1100,height:800}}); const p=await ctx.newPage();
 await p.goto('file:///tmp/rep/index.html');
 await p.evaluate(()=>{ window.__L=[]; const sa=scheduleAuto; let k=0;
   scheduleAuto=function(fn,ms){ const id=++k, s=String(fn).replace(/\s+/g,' ').slice(0,70), t0=performance.now(); __L.push(['set',id,S&&S.age,ms,s]);
     return sa.call(this,function(){ __L.push(['fire',id,S&&S.age,Math.round(performance.now()-t0),s, document.querySelectorAll('#choices button').length]); return fn.apply(this,arguments);},ms); }; });
 const run=async(first)=>{
  if(first){await p.evaluate(()=>{const r=document.getElementById('reflect-show'); if(r.checked) r.click();}); await p.fill('#player-name','벨'); await p.fill('#life-seed','424242'); await p.click('#btn-start');}
  else { await p.evaluate(()=>{__L.push(['--second--'])}); await p.click('#b1b-seed .b1b-again'); }
  await p.waitForFunction(()=>!document.getElementById('screen-play').classList.contains('hidden'));
  if(first) await p.evaluate(()=>{const a=document.getElementById('auto'); if(!a.checked) a.click(); const s=document.getElementById('auto-speed'); s.value='0.25'; s.dispatchEvent(new Event('change'));});
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#choices button')][0]; if(b) b.click();});
  await p.waitForFunction(()=>!document.getElementById('screen-result').classList.contains('hidden'),null,{timeout:240000,polling:500});
 };
 await run(true); await run(false);
 const L=await p.evaluate(()=>__L); require('fs').writeFileSync('/tmp/rep/trace.json',JSON.stringify(L)); await b.close();})();
