// 가족 측정 집계(기록 도구). 사용: node fam_agg.js <폴더>
const fs = require('fs'), O = process.argv[2];
const seeds = ['20261104', '777'], vs = ['off', 'all', 'hh', 'inh', 'orph'];
const tr = (v, s) => fs.readFileSync(`${O}/tr_${v}_${s}.log`, 'utf8');
const pick = (t, k) => { const m = t.match(new RegExp('^' + k + '[: ]+(.*)$', 'm')); return m ? m[1].trim() : null; };
const rows = [];
for (const v of vs) {
  const a = { v, lives: 0, causes: {}, jobs: {}, hh: 0, tier: {}, tierByOrig: {}, orph: {}, orphAge: [], inhLives: 0, inhN: 0, inhAmt: 0, inhCut: 0, borrowLives: 0, borrow: 0, repaid: 0, pen: 0, debtLeft: 0, pending: 0, dig: [] };
  for (const s of seeds) {
    const d = JSON.parse(fs.readFileSync(`${O}/dump_${v}_${s}.json`, 'utf8'));
    a.dig.push(pick(tr(v, s), 'lifeDigest'));
    for (const L of d) {
      a.lives++; const c = L.cause == null ? '(없음)' : (/hp|부상|상처|쓰러/.test(L.cause) ? 'hp계' : 'other'); a.causes[L.cause ? 'cause있음' : 'cause없음'] = (a.causes[L.cause ? 'cause있음' : 'cause없음'] || 0) + 1;
      const h = L.hh; if (!h) continue; a.hh++;
      a.tier[h.tier] = (a.tier[h.tier] || 0) + 1;
      if (h.entrustTier) { a.ent = (a.ent || 0) + 1; a.entBy = a.entBy || {}; a.entBy[h.entrustBy] = (a.entBy[h.entrustBy] || 0) + 1; if (!(h.pendingInherit > 0)) a.entPaid = (a.entPaid || 0) + 1; }
      if (h.lostTier) { a.lost = (a.lost || 0) + 1; if (h.legacy) { a.leg = a.leg || {}; a.leg[h.legacy] = (a.leg[h.legacy] || 0) + 1; } }
      if (h.__orph) { a.orph[h.__orph] = (a.orph[h.__orph] || 0) + 1; a.orphAge.push(h.__orphAge); }
      if (h.__inhN) { a.inhLives++; a.inhN += h.__inhN; a.inhAmt += h.__inhAmt || 0; a.inhCut += h.__inhCut || 0; }
      if (h.__borrow) { a.borrowLives++; a.borrow += h.__borrow; }
      a.repaid += h.__repaid || 0; a.pen += h.__pen || 0; if (h.debt > 0) a.debtLeft++; if (h.pendingInherit > 0) a.pending++;
    }
  }
  rows.push(a);
}
for (const a of rows) {
  const oa = a.orphAge.length ? `평균 ${(a.orphAge.reduce((x, y) => x + y, 0) / a.orphAge.length).toFixed(1)}세` : '-';
  console.log(`[${a.v}] 생애 ${a.lives} · lifeDigest ${a.dig.join(' / ')} · S.household 있음 ${a.hh}`);
  console.log(`  형편 ${JSON.stringify(a.tier)}`);
  console.log(`  고아(12세 전 부모 0명 → 보호자) ${JSON.stringify(a.orph)} · 합 ${a.orphAge.length} · 보호 시작 나이 ${oa}`);
  console.log(`  유산 위탁(보호자가 맡아 둠) 생애 ${a.ent || 0} · 맡은 이 ${JSON.stringify(a.entBy || {})} · 생애 끝 지급 끝남 ${a.entPaid || 0}`);
  console.log(`  숨겨진 유산 대상(위탁 없이 형편 잃음) ${a.lost || 0} · 사건 결과 ${JSON.stringify(a.leg || {})}`);
  console.log(`  유산 받은 생애 ${a.inhLives} · 건수 ${a.inhN} · 받은 발리스 ${a.inhAmt} · 빚 상계 ${a.inhCut} · 생애 끝 미수령(성인 전 사망) ${a.pending}`);
  console.log(`  빌린 돈 생애 ${a.borrowLives} · 건수 ${a.borrow} · 상환 ${a.repaid} · 5년 미상환 인연 −5 ${a.pen} · 생애 끝 빚 남음 ${a.debtLeft}`);
}
