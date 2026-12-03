// P3/N1 묶음 1 F1 확인(보조, p1_verify 미등록): 실제 Chromium 에서 시작 화면 '환생하기'를 눌러 출생 문구의 로/으로를 본다(file:// 30생애 · inline 30생애, 시드 미고정).
// 사용: node tests/b1_birth_browser_check.js — 출력의 bad=0 · pageerror=0 을 본다(종료 코드 판정 없음).
const { chromium } = require('playwright'); const path=require('path'), fs=require('fs'); const root=path.resolve(__dirname,'..');
function inlineHtml(){let h=fs.readFileSync(root+'/index.html','utf8');h=h.replace(/<link rel="stylesheet" href="([^"]+)">/g,(m,x)=>'<style>'+fs.readFileSync(path.join(root,x),'utf8')+'</style>');h=h.replace(/<script src="([^"]+)"><\/script>/g,(m,x)=>'<script>'+fs.readFileSync(path.join(root,x),'utf8')+'\n</script>');return h;}
(async()=>{const b=await chromium.launch();console.log('ENV chromium='+b.version()+' node='+process.version);
for (const load of ['file','inline']){const seen={};let bad=0,err=0;for(let i=0;i<30;i++){const p=await b.newPage();p.on('pageerror',()=>err++);
 if(load==='inline')await p.setContent(inlineHtml(),{waitUntil:'load'});else await p.goto('file://'+root+'/index.html');
 await p.click('#btn-start');await p.waitForFunction(()=>document.getElementById('log').innerText.includes('태어났다'),null,{timeout:10000});const t=await p.$eval('#log',e=>e.innerText);const m=t.match(/에서 (.+?)(으로|로) 태어났다/);
 if(!m)bad++;else{seen[m[1]+m[2]]=(seen[m[1]+m[2]]||0)+1; if(/(프|스|르|아)으로$/.test(m[1]+m[2]))bad++;}await p.close();}
 console.log(load, JSON.stringify(seen), 'bad='+bad, 'pageerror='+err);}
await b.close();})();
