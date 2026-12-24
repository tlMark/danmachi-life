const {makeCtx}=require(process.argv[2]+'/tests/lib_f1_ctx.js');const w=[],lv=[];let never=0;
for(let s=1;s<=250;s++){const T=makeCtx({seed:s,root:process.argv[2]});T.G(`startLife()`);let r=s*7919,el=null,done=false;
for(let i=0;i<2500&&!T.G('S.cause');i++){const q=T.G("[S.age,S.job==='adventurer'&&S.flags.includes('falna')&&S.location.regionId==='orario',S.done.includes('w3_guild_register'),S.level]");if(q[1]&&el===null)el=q[0];if(q[2]&&!done){done=true;w.push(q[0]-el);lv.push(q[3])}
const bs=T.buttons().filter(b=>typeof b.onclick==='function');if(bs.length){r=(r*1103515245+12345)&0x7fffffff;bs[Math.floor(r/0x7fffffff*bs.length)].click()}else T.G('nextYear()');}
if(el!==null&&!done)never++}
const d={};w.forEach(x=>d[x]=(d[x]||0)+1);console.log(process.argv[2],'자격 뒤 등록까지 햇수',JSON.stringify(d),'등록 때 레벨 2 이상',lv.filter(x=>x>1).length,'/',lv.length,'등록 없음',never);
