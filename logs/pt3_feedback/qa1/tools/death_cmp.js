// usage: node death_cmp.js <cleanDump...> -- <variantDump...>
const fs=require('fs');const a=process.argv.slice(2);const k=a.indexOf('--');
const load=fs=>[].concat(...fs.map(f=>JSON.parse(require('fs').readFileSync(f,'utf8'))));
const A=load(a.slice(0,k)),B=load(a.slice(k+1));
function stat(L){const r={n:L.length,adv:0,nonNat:0,advNonNat:0,nonAdvNonNat:0,byEv:{},byCat:{},advByEv:{},advYears:0,famFirst:{},hpCause:0,ages:{}};
 for(const l of L){const w=l.w15,rec=w.rec||{};const adv=w.everAdv;if(adv)r.adv++;
  if(adv&&w.fa!=null)r.advYears+=Math.max(0,w.age-w.fa);
  const nat=rec.kind==='natural';if(!nat){r.nonNat++;if(adv)r.advNonNat++;else r.nonAdvNonNat++;
   const e=rec.evId||('(연간 '+rec.kind+')');r.byEv[e]=(r.byEv[e]||0)+1;r.byCat[rec.cat]=(r.byCat[rec.cat]||0)+1;
   const g=Math.floor(w.age/10)*10;r.ages[g]=(r.ages[g]||0)+1;}}
 return r;}
const sa=stat(A),sb=stat(B);const p=(x,n)=>(100*x/n).toFixed(2)+'%';
console.log('생애',sa.n,sb.n);
console.log('모험자 경험 생애',sa.adv,sb.adv,'차',sb.adv-sa.adv);
console.log('천수 아닌 사망 전체',sa.nonNat,sb.nonNat,'차',sb.nonNat-sa.nonNat);
console.log(' 그중 모험자 경험',sa.advNonNat,sb.advNonNat,'차',sb.advNonNat-sa.advNonNat,' / 비모험자',sa.nonAdvNonNat,sb.nonAdvNonNat,'차',sb.nonAdvNonNat-sa.nonAdvNonNat);
console.log('모험자 경험 생애당 천수 아닌 사망률',p(sa.advNonNat,sa.adv),p(sb.advNonNat,sb.adv));
console.log('모험자 1,000 년당(팔나 뒤 햇수) 천수 아닌 사망',(1000*sa.advNonNat/sa.advYears).toFixed(2),(1000*sb.advNonNat/sb.advYears).toFixed(2),' 햇수',sa.advYears,sb.advYears);
const exp=sb.adv*(sa.advNonNat/sa.adv);console.log('노출 효과(모험자 수만 늘고 비율 그대로일 때 예상 모험자 사망)',exp.toFixed(0),'실제',sb.advNonNat,'→ 노출로 설명',(exp-sa.advNonNat).toFixed(0),'/ 나머지(비율 변화)',(sb.advNonNat-exp).toFixed(0));
const cats=new Set([...Object.keys(sa.byCat),...Object.keys(sb.byCat)]);console.log('분류별',[...cats].map(c=>c+' '+(sa.byCat[c]||0)+'→'+(sb.byCat[c]||0)).join(' · '));
const evs=new Set([...Object.keys(sa.byEv),...Object.keys(sb.byEv)]);const rows=[...evs].map(e=>[e,sa.byEv[e]||0,sb.byEv[e]||0]).sort((x,y)=>Math.abs(y[2]-y[1])-Math.abs(x[2]-x[1])).slice(0,12);
console.log('사인 사건별 차이 상위:');for(const[e,x,y]of rows)console.log('  '+e.padEnd(26),x,y,(y-x>=0?'+':'')+(y-x));
console.log('사망 나이대',JSON.stringify(sa.ages),JSON.stringify(sb.ages));
