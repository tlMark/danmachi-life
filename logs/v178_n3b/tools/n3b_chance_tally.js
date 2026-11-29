'use strict';
// expedition 사망 증가 원인 집계 + dive1 순서 관측(외부 도구). n3b_chance_copy.js 사본으로 run48k.js 를 돌린 산출물만 읽는다.
// 분해: 사망 = 발생 × 참가율 × 실패율. 실패율은 판정 확률 p 의 분포로 설명되는지 본다(기대 실패 = Σ(1−p)).
// dive1: 생애별 사건 순서(ev)에서 dive1 이전에 다른 던전 사건이 있었는지, 처리 시점 deepestFloor(occ 에는 없음 → cx 대신 ev 순서만 사용).
// 사용: node n3b_chance_tally.js <A 출력> <B 출력> <A 비교 tr 폴더> <B 비교 tr 폴더> <출력 md>
const fs = require('fs'), path = require('path');
const [A, B, AREF, BREF, OUT] = process.argv.slice(2);
const SEEDS = ['20261104', '777', '314159', '8675309'], MODES = ['physical', 'calendar', 'off', 'newborn_parent_familia'];
const DUN = ['dive1','routine','minotaur','expedition','xenos','purple_moth','high_excelia','guild_advisor','encounter_goliath','find_grimoire','daedalus_orb','floor_boss_upper','mid_floor_expedition','deep_floor_survey','floor_lord_hunt','legend_clash','supporter_route'];
const line = (o, k) => { const m = o.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return m ? m[1].trim() : null; };
const R = {}, ni = {};
for (const [tag, dir, ref] of [['A', A, AREF], ['B', B, BREF]]) {
  const r = R[tag] = { ev: {}, pow: {}, d1: { n: 0, afterDun: 0, afterAdv: 0, afterGob: 0, firstDun: {} } }; ni[tag] = [];
  for (const mode of MODES) for (const seed of SEEDS) {
    const k = `${mode}_${seed}`, o = fs.readFileSync(path.join(dir, `tr_${k}.log`), 'utf8'), ro = fs.readFileSync(path.join(ref, `tr_${k}.log`), 'utf8');
    ni[tag].push(line(o, 'lifeDigest') === line(ro, 'lifeDigest'));
    for (const l of JSON.parse(fs.readFileSync(path.join(dir, `life_${k}.json`), 'utf8'))) {
      for (const x of l.cx || []) {
        const [id, label, isCh, pb, pf, ok, pw] = x; const e = r.ev[id] || (r.ev[id] = {}); const c = e[label] || (e[label] = { n: 0, ok: 0, fail: 0, expFail: 0, sumP: 0, sumPb: 0, sumPow: 0, boost: 0 });
        c.n++; c.sumPow += pw; if (isCh) { c.ok += ok; c.fail += 1 - ok; c.expFail += 1 - pf; c.sumP += pf; c.sumPb += pb; if (pf !== pb) c.boost++; }
        if (id === 'expedition') { const b = Math.min(200, Math.floor(pw / 20) * 20); r.pow[b] = (r.pow[b] || 0) + 1; }
      }
      const ev = l.ev || [], i = ev.indexOf('dive1');
      if (i >= 0) { r.d1.n++; const before = ev.slice(0, i).filter(e => DUN.includes(e));
        if (before.length) { r.d1.afterDun++; r.d1.firstDun[before[0]] = (r.d1.firstDun[before[0]] || 0) + 1; }
        if (before.includes('guild_advisor')) r.d1.afterAdv++; if (before.includes('encounter_goliath')) r.d1.afterGob++; }
    }
  }
}
const f = (a, b) => b ? (a / b).toFixed(4) : '-';
const md = ['# expedition 사망 증가 원인 관측 + dive1 순서 관측 — A = e6f8a51, B = 2a11d7f, 48k(16구성 × 3,000)', '',
  '- 관측: 분석 사본(`n3b_chance_copy.js`)의 생애별 기록 필드 cx(선택 처리 시점), ev(사건 순서)', '',
  '## 0. 분석 사본 비간섭(사본 lifeDigest = 비교 대상)', '', `- A: ${ni.A.filter(Boolean).length}/16 · B: ${ni.B.filter(Boolean).length}/16`, ''];
for (const id of ['expedition', 'ritual', 'hero_sacrifice']) {
  md.push(`## ${id}`, '', '선택 | A 수 | B 수 | A 성공·실패 | B 성공·실패 | A 실패율 | B 실패율 | A 기대 실패(Σ1−p) | B 기대 실패 | A 평균 p | B 평균 p | A 평균 power | B 평균 power | A 아이템 보정 | B 아이템 보정', '---|---|---|---|---|---|---|---|---|---|---|---|---|---|---');
  const labels = [...new Set([...Object.keys(R.A.ev[id] || {}), ...Object.keys(R.B.ev[id] || {})])];
  for (const lb of labels) { const a = (R.A.ev[id] || {})[lb] || { n: 0, ok: 0, fail: 0, expFail: 0, sumP: 0, sumPow: 0, boost: 0 }, b = (R.B.ev[id] || {})[lb] || { n: 0, ok: 0, fail: 0, expFail: 0, sumP: 0, sumPow: 0, boost: 0 };
    const ch = a.ok + a.fail, chb = b.ok + b.fail;
    md.push(`${lb} | ${a.n} | ${b.n} | ${ch ? a.ok + '·' + a.fail : '-'} | ${chb ? b.ok + '·' + b.fail : '-'} | ${f(a.fail, ch)} | ${f(b.fail, chb)} | ${ch ? a.expFail.toFixed(1) : '-'} | ${chb ? b.expFail.toFixed(1) : '-'} | ${f(a.sumP, ch)} | ${f(b.sumP, chb)} | ${a.n ? (a.sumPow / a.n).toFixed(1) : '-'} | ${b.n ? (b.sumPow / b.n).toFixed(1) : '-'} | ${a.boost || 0} | ${b.boost || 0}`); }
  md.push('');
}
md.push('## expedition 시점 power 분포(20 단위, 200 이상은 200)', '', '구간 | A | B', '---|---|---');
for (const b of [...new Set([...Object.keys(R.A.pow), ...Object.keys(R.B.pow)])].map(Number).sort((x, y) => x - y)) md.push(`${b}~ | ${R.A.pow[b] || 0} | ${R.B.pow[b] || 0}`);
md.push('', '## dive1 순서 관측(N3-11 설계 자료)', '', '항목 | A | B', '---|---|---');
for (const [k, n] of [['dive1 발생 생애', 'n'], ['그 이전에 다른 던전 사건이 있었던 생애', 'afterDun'], ['그 이전에 guild_advisor 가 있었던 생애', 'afterAdv'], ['그 이전에 encounter_goliath 가 있었던 생애', 'afterGob']]) md.push(`${k} | ${R.A.d1[n]} | ${R.B.d1[n]}`);
md.push('', '이전 첫 던전 사건 | A | B', '---|---|---');
for (const k of [...new Set([...Object.keys(R.A.d1.firstDun), ...Object.keys(R.B.d1.firstDun)])].sort((x, y) => (R.B.d1.firstDun[y] || 0) - (R.B.d1.firstDun[x] || 0))) md.push(`${k} | ${R.A.d1.firstDun[k] || 0} | ${R.B.d1.firstDun[k] || 0}`);
fs.writeFileSync(OUT, md.join('\n') + '\n'); console.log('wrote', OUT, 'NI', ni.A.filter(Boolean).length, ni.B.filter(Boolean).length);
