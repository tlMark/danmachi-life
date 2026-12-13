const fs=require('fs');
const AX=['b4_monster_festival','b4_city_rumor','b4_city_upheaval','w3_wargame_watch','w3_wargame_support','wargame','w3_denatus_news'];
for (const s of ['20261104','777']) {
  const L=JSON.parse(fs.readFileSync(`/tmp/r5q/d_${s}.json`));
  const cnt={}; AX.forEach(a=>cnt[a]=0);
  let any=0, ge2=0, ge3=0, tot=0, orario=0, orarioAny=0, adv=0, advAny=0, perLife=[];
  for (const l of L){ const n=l.ev.filter(e=>AX.includes(e)).length; tot+=n; perLife.push(n);
    const seen=new Set(l.ev.filter(e=>AX.includes(e))); seen.forEach(e=>cnt[e]++);
    if(n>0)any++; if(n>=2)ge2++; if(n>=3)ge3++;
    if(l.ev.some(e=>/^b4_|^w3_/.test(e))) {}
  }
  const withAny=perLife.filter(x=>x>0); withAny.sort((a,b)=>a-b);
  console.log(s,'lives',L.length,'anyAxis',any,'≥2',ge2,'≥3',ge3,'mean(of any)',(tot/any).toFixed(2),'median(of any)',withAny[withAny.length>>1],'lifesWith:',JSON.stringify(cnt));
}
