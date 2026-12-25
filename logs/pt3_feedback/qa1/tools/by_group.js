const fs=require('fs');const a=process.argv.slice(2);const key=a.shift();const k=a.indexOf('--');
const load=f=>[].concat(...f.map(x=>JSON.parse(fs.readFileSync(x,'utf8'))));
const A=load(a.slice(0,k)),B=load(a.slice(k+1));
const g=l=>key==='race'?l.fb.race:key==='fam'?((l.fb.fams||[]).filter(Boolean)[0]||'(무소속)'):key==='origin'?l.fb.origin:'';
function st(L){const r={};for(const l of L){const x=g(l),w=l.w15,rec=w.rec||{};const t=r[x]=r[x]||{n:0,adv:0,nn:0,advYears:0,nat:0,ageSum:0};t.n++;if(w.everAdv){t.adv++;if(w.fa!=null)t.advYears+=Math.max(0,w.age-w.fa);}if(rec.kind!=='natural')t.nn++;else t.nat++;t.ageSum+=w.age;}return r;}
const sa=st(A),sb=st(B);const ks=[...new Set([...Object.keys(sa),...Object.keys(sb)])].sort((x,y)=>((sb[y]||{}).nn||0)-((sa[y]||{}).nn||0)-(((sb[x]||{}).nn||0)-((sa[x]||{}).nn||0)));
console.log(key.padEnd(12),'생애 A→B | 모험자 A→B | 천수아닌사망 A→B | 모험자 햇수 A→B | 평균 수명 A→B');
for(const x of ks){const p=sa[x]||{n:0,adv:0,nn:0,advYears:0,ageSum:0},q=sb[x]||{n:0,adv:0,nn:0,advYears:0,ageSum:0};console.log(x.padEnd(12),p.n+'→'+q.n,'|',p.adv+'→'+q.adv,'|',p.nn+'→'+q.nn,'|',p.advYears+'→'+q.advYears,'|',(p.ageSum/(p.n||1)).toFixed(0)+'→'+(q.ageSum/(q.n||1)).toFixed(0));}
