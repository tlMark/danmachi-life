const { chromium } = require('playwright'); const path=require('path');
const root=process.env.REPROOT||'/tmp/rep', page0=process.argv[2]||'index.html', N=+(process.argv[3]||3), bgOff=process.argv[4]==='bgoff';
(async()=>{const b=await chromium.launch(); let same=0, diff=0;
for(let i=0;i<N;i++){const ctx=await b.newContext({viewport:{width:1100,height:800}}); const p=await ctx.newPage();
 if(bgOff) await ctx.addInitScript(()=>{try{localStorage.setItem('danmachi.av',JSON.stringify({sound:false,bgm:.5,sfx:.7,bg:false}))}catch(_){}});
 await p.goto('file://'+path.join(root,page0));
 const trace=[];
 await p.exposeFunction('__rec',x=>trace.push(x));
 const run=async(first)=>{
  if(first){await p.evaluate(()=>{const r=document.getElementById('reflect-show'); if(r.checked) r.click();}); await p.fill('#player-name','벨'); await p.fill('#life-seed','424242'); await p.click('#btn-start');}
  else { await p.click('#b1b-seed .b1b-again'); }
  await p.waitForFunction(()=>!document.getElementById('screen-play').classList.contains('hidden'));
  if(first) await p.evaluate(()=>{const a=document.getElementById('auto'); if(!a.checked) a.click(); const s=document.getElementById('auto-speed'); s.value='0.25'; s.dispatchEvent(new Event('change'));});
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#choices button')][0]; if(b) b.click();});
  await p.waitForFunction(()=>!document.getElementById('screen-result').classList.contains('hidden'),null,{timeout:240000,polling:500});
  return p.evaluate(()=>({out:document.getElementById('result-content').innerText, log:[...document.querySelectorAll('#log .entry')].map(e=>e.textContent).slice(0,400)}));
 };
 const a=await run(true), c=await run(false);
 if(a.out===c.out) same++; else { diff++; let k=0; while(k<a.log.length && a.log[k]===c.log[k]) k++; console.log('DIFF at log',k, JSON.stringify(a.log[k]).slice(0,150),'|',JSON.stringify(c.log[k]).slice(0,150)); }
 await ctx.close();}
console.log(`${page0}${bgOff?' bgoff':''}: same ${same} diff ${diff}`); await b.close();})();
