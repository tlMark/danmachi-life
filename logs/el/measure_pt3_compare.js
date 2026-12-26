const {makeCtx}=require(process.argv[2]+'/tests/lib_f1_ctx.js');const N=+process.argv[3],from=+process.argv[4]||1;
const ups={},low={},ev={},floors={},reg=[];let adv=0,g=0;
for(let s=from;s<from+N;s++){const T=makeCtx({seed:s,root:process.argv[2]});
T.G(`globalThis.__m={up:[],ev:[]}; {const t0=tryLevelUp; tryLevelUp=function(){const l=S.level,f=S.feat,r=t0.apply(this,arguments); if(S.level>l)__m.up.push([l,S.currentEventId,f,__m.last]); return r;}; const s0=showEvent; showEvent=function(e){__m.ev.push([e.id,S.level,S.age,S.job==='adventurer'?S.age-S.jobSince:null]);return s0.apply(this,arguments)}; const a0=applyEffects; applyEffects=function(fx){if(fx&&fx.feat>0){(__m.f||(__m.f=[])).push([S.level,S.currentEventId,fx.feat]);} return a0.apply(this,arguments)};} startLife()`);
let r=s*7919;const rnd=()=>{r=(r*1103515245+12345)&0x7fffffff;return r/0x7fffffff};
for(let i=0;i<2500&&!T.G('S.cause');i++){const bs=T.buttons().filter(b=>typeof b.onclick==='function');if(bs.length)bs[Math.floor(rnd()*bs.length)].click();else T.G('nextYear()');}
const m=JSON.parse(T.G('JSON.stringify({up:__m.up,ev:__m.ev,f:__m.f||[],floor:S.deepestFloor,lv:S.maxLevel})'));
{const ids=new Set(m.ev.map(e=>e[0]));for(const id of ['expedition','deep_floor_survey','floor_lord_hunt'])if(m.f.some(f=>f[1]===id)){const k=id+' 성공 뒤 최고 층 '+m.floor;floors[k]=(floors[k]||0)+1}}
for(const u of m.up){const k='Lv'+u[0]+'→';(ups[k]||(ups[k]={}))[u[1]]=(ups[k][u[1]]||0)+1}
for(const f of m.f)if(f[0]>=4){low[f[1]]=low[f[1]]||{n:0,feat:0,max:0};low[f[1]].n++;low[f[1]].feat+=f[2];low[f[1]].max=Math.max(low[f[1]].max,f[0])}
for(const e of m.ev){if(['encounter_goliath','floor_boss_upper'].includes(e[0])){const k=e[0]+' Lv'+e[1];ev[k]=(ev[k]||0)+1} if(e[0]==='w3_guild_register')reg.push(e[3])}
}
const o=globalThis.__fl;reg.sort((a,b)=>a-b);console.log(JSON.stringify({N,floors,ups,low,ev,reg:{n:reg.length,med:reg[reg.length>>1],max:reg[reg.length-1],over1:reg.filter(x=>x>1).length}},null,1));
