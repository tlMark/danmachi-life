const fs=require('fs');
const L=[].concat(...(process.argv.slice(2).length ? process.argv.slice(2) : ['/tmp/fb_s1.json','/tmp/fb_s2.json']).map(f=>JSON.parse(fs.readFileSync(f,'utf8')))).map(x=>x.fb);
const N=L.length; const pct=(a,b)=>(100*a/b).toFixed(1)+'%';
console.log('lives',N);
// item 2 n/a. item 7 deepest floor
const adv=L.filter(l=>l.everAdv&&l.flags.includes('falna')||l.maxLevel>=1);
const byLv={};for(const l of L.filter(l=>l.maxLevel>=1)){const k=Math.min(l.maxLevel,7);(byLv[k]=byLv[k]||{n:0,d:{}}).n++;byLv[k].d[l.deep]=(byLv[k].d[l.deep]||0)+1;}
console.log('deep by maxLevel',JSON.stringify(byLv));
console.log('expedition lives',L.filter(l=>l.ev.includes('expedition')).length,'max deep overall',Math.max(...L.map(l=>l.deep)));
// item 1 ordering
const idx=(l,id)=>l.ev.indexOf(id);
let gol=L.filter(l=>l.ev.includes('encounter_goliath'));
console.log('goliath lives',gol.length);
// level at goliath: need level by age; approximate from lv history: ev order lacks age. use lv entries
let xb=L.filter(l=>l.ev.includes('xenos')); console.log('xenos lives',xb.length,'xenos before any mid floor/goliath event',xb.filter(l=>{const i=idx(l,'xenos');const g=['encounter_goliath','mid_floor_expedition','deep_floor_survey'].map(e=>idx(l,e)).filter(x=>x>=0);return !g.length||Math.min(...g)>i;}).length,'xenos with deep<13 at end',xb.filter(l=>l.deep<13).length);
const reg=L.filter(l=>l.ev.includes('w3_guild_register'));
console.log('guild_register lives',reg.length);
// register after levelup: compare register index vs lv entries? use events: count dive events before register
const dungeonEv=new Set(['dive1','routine','minotaur','expedition','xenos','purple_moth','high_excelia','encounter_goliath','floor_boss_upper','mid_floor_expedition','deep_floor_survey','floor_lord_hunt','legend_clash','guild_advisor','w3_guild_quest','b4_companion_dive','find_grimoire','daedalus_orb','w15_irregular']);
console.log('register after >=1 dungeon event',reg.filter(l=>l.ev.slice(0,idx(l,'w3_guild_register')).some(e=>dungeonEv.has(e))).length);
// item 3: join by race/talent
const tab={};for(const l of L){if(l.age<23)continue;const k=l.race+'/'+(l.talent==='dev_ability_hunter'?'hunter':'other');const t=tab[k]=tab[k]||{n:0,j:0,adv:0,nonadv:0};t.n++;const f=l.fams.filter(Boolean)[0];if(f){t.j++;if(['demeter','miach'].includes(f))t.nonadv++;}}
for(const[k,t]of Object.entries(tab).sort())console.log(k,t.n,'joined',pct(t.j,t.n),'firstNonAdv',pct(t.nonadv,t.j));
// item 6 familia distribution of first familia
const fd={};let tot=0;for(const l of L){const f=l.fams.filter(Boolean)[0];if(f){fd[f]=(fd[f]||0)+1;tot++;}}
console.log('first familia dist',Object.entries(fd).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+pct(v,tot)).join(', '));
// accepted vs applied
const ap={};for(const l of L)for(const [f,o] of l.apps){const a=ap[f]=ap[f]||{n:0,ok:0};a.n++;if(o==='accepted')a.ok++;}
console.log('apps',Object.entries(ap).map(([k,v])=>k+' '+v.ok+'/'+v.n).join(', '));
// origin x race
const or={};for(const l of L){const o=or[l.origin]=or[l.origin]||{};o[l.race]=(o[l.race]||0)+1;}
console.log('elven_forest races',JSON.stringify(or.elven_forest));console.log('telskyura races',JSON.stringify(or.telskyura));
// job at end per first familia
const jf={};for(const l of L){const f=l.fams.filter(Boolean)[0];if(!f)continue;const k=f;(jf[k]=jf[k]||{n:0,adv:0});jf[k].n++;if(l.everAdv)jf[k].adv++;}
console.log('everAdv by first familia',Object.entries(jf).map(([k,v])=>k+' '+pct(v.adv,v.n)).join(', '));
const hunterTal=L.filter(l=>l.talent==='dev_ability_hunter'&&l.age>=23);const ht=hunterTal.filter(l=>l.fams.filter(Boolean).length);
console.log('hunter talent joined',pct(ht.length,hunterTal.length),'first producer',pct(ht.filter(l=>['hephaestus','demeter','miach'].includes(l.fams.filter(Boolean)[0])).length,ht.length));
const nonHP=L.filter(l=>!['human','pallum'].includes(l.race)&&l.age>=23);console.log('non human/pallum >=23 never joined',pct(nonHP.filter(l=>!l.fams.filter(Boolean).length).length,nonHP.length),'blocked any',nonHP.filter(l=>l.blocked).length,'no app at all',pct(nonHP.filter(l=>!l.apps.length&&!l.fams.filter(Boolean).length).length,nonHP.length));
const nj=nonHP.filter(l=>!l.apps.length&&!l.fams.filter(Boolean).length);
console.log('of no-app: had join event',pct(nj.filter(l=>l.ev.includes('join')).length,nj.length),'supporter flag',pct(nj.filter(l=>l.flags.includes('supporter')).length,nj.length),'origin',JSON.stringify(nj.reduce((a,l)=>(a[l.origin]=(a[l.origin]||0)+1,a),{})));
