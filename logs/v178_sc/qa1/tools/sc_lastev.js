// 켠 표본에서 #18 사건이 생애의 마지막 사건(= 그 사건 결과로 끝났을 가능성)인 생애 수와 종료 사유를 센다.
const fs=require('fs'), path=require('path'); const dir=process.argv[2];
const out={lives:0, sc_any:0, sc_events:{}, last_sc:{}, last_sc_cause:{}, end:{}};
for (const f of fs.readdirSync(dir).filter(f=>/^life_.*\.json$/.test(f))) for (const L of JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))) {
  out.lives++; const ev=L.ev||[]; const sc=ev.filter(e=>/^b4_sc_/.test(e)); if (sc.length) out.sc_any++; for (const e of sc) out.sc_events[e]=(out.sc_events[e]||0)+1;
  const last=ev[ev.length-1]; if (/^b4_sc_/.test(last||'')) { out.last_sc[last]=(out.last_sc[last]||0)+1; const k=last+':'+(L.end||L.cause||L.reason||'?'); out.last_sc_cause[k]=(out.last_sc_cause[k]||0)+1; }
}
console.log(JSON.stringify(out,null,1));
