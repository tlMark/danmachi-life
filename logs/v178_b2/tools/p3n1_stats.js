// 외부 도구(P3/N1 묶음 2 ~ 4 측정): 깨끗한 사본(A)과 관문 켠 측정 사본(B)의 48k 출력(tr_*.log · life_*.json)을 읽어 묶음별 관측 항목을 나란히 센다.
// 게임 코드를 읽거나 실행하지 않는다. 사용: node p3n1_stats.js <A 폴더> <B 폴더> [출력 JSON]
const fs = require('fs'), path = require('path');
const [A, B, OUTJ] = process.argv.slice(2);
const SEEDS = ['20261104', '777', '314159', '8675309'], MODES = ['physical', 'calendar', 'off', 'newborn_parent_familia'];
const EVS = ['tavern', 'local_tavern', 'lost_child', 'conscript', 'soldier_patrol', 'ares_mobilization', 'retire', 'career_pivot', 'join', 'join_hard', 'career_choice'].concat((process.env.STATS_EVS_EXTRA || '').split(',').filter(Boolean));   // STATS_EVS_EXTRA: 더 셀 사건 id(쉼표, C8 2단계 측정 2026-12-05). 없으면 이전과 같음
const line = (o, k) => { const m = o.match(new RegExp('^' + k.replace(/[()/]/g, '\\$&') + ':\\s*(.*)$', 'm')); return m ? m[1].trim() : null; };
const jsonOf = s => { if (s == null) return null; const i = s.indexOf('{'), j = s.indexOf('['); const k = i < 0 ? j : j < 0 ? i : Math.min(i, j); try { return JSON.parse(s.slice(k).replace(/\s+\S*$/, m => /[}\]]$/.test(s.trim()) ? '' : m)); } catch (e) { try { return JSON.parse(s.slice(k)); } catch (e2) { return null; } } };
const add = (o, k, n) => { o[k] = (o[k] || 0) + n; };
function agg(dir) {
  const r = { lives: 0, completed: 0, exc: 0, invOk: 0, gateViol: 0, falnaLives: 0, famLives: 0, evLives: {}, famJoins: {}, famJoinsByFam: {}, jobs: {}, death: {}, orgJoins: {}, never: {} };
  for (const m of MODES) for (const s of SEEDS) {
    const k = m + '_' + s, o = fs.readFileSync(path.join(dir, `tr_${k}.log`), 'utf8'), L = JSON.parse(fs.readFileSync(path.join(dir, `life_${k}.json`), 'utf8'));
    r.lives += L.length; r.completed += +line(o, 'completed'); r.exc += +line(o, 'runtimeExceptions'); r.invOk += line(o, 'allInvariantsPassed') === 'true' ? 1 : 0;
    r.gateViol += parseInt(line(o, 'eventGateViolations'), 10) || 0;
    for (const l of L) { if (l.falna) r.falnaLives++; if (l.fam) r.famLives++; for (const e of new Set(l.ev)) if (EVS.includes(e)) add(r.evLives, e, 1); }
    for (const [x, n] of Object.entries(jsonOf(line(o, 'familiaJoins(adventurer/soldier families)')) || {})) { add(r.famJoins, x, n); add(r.famJoinsByFam, x.split(':')[0], n); }
    for (const [x, n] of Object.entries(jsonOf(line(o, 'finalJobDistribution')) || {})) add(r.jobs, x, n);
    for (const [x, n] of Object.entries(jsonOf(line(o, 'deathCauses')) || {})) add(r.death, x, n);
    for (const [x, n] of Object.entries(jsonOf(line(o, 'organizationJoins')) || {})) add(r.orgJoins, x, n);
    for (const e of (line(o, 'neverFiredEvents') || '').split(/[,\s]+/).filter(Boolean)) add(r.never, e, 1);
  }
  return r;
}
const a = agg(path.resolve(A)), b = agg(path.resolve(B));
const keys = o => [...new Set(Object.keys(o))];
const rows = [];
const row = (name, x, y) => rows.push(`${name.padEnd(42)} ${String(x).padStart(8)} ${String(y).padStart(8)} ${String((typeof x === 'number' && typeof y === 'number') ? (y - x > 0 ? '+' : '') + (y - x) : '').padStart(8)}`);
row('항목', 'A 깨끗', 'B 측정'); rows[rows.length - 1] = rows[rows.length - 1].replace(/\s+\S*$/, '     차이');
for (const k of ['lives', 'completed', 'exc', 'invOk', 'gateViol', 'falnaLives', 'famLives']) row(k, a[k], b[k]);
for (const e of EVS) row('ev 생애수 ' + e, a.evLives[e] || 0, b.evLives[e] || 0);
for (const f of keys({ ...a.famJoinsByFam, ...b.famJoinsByFam }).sort()) row('입단(familiaJoins) ' + f, a.famJoinsByFam[f] || 0, b.famJoinsByFam[f] || 0);
for (const j of keys({ ...a.jobs, ...b.jobs }).sort()) row('최종 직업 ' + j, a.jobs[j] || 0, b.jobs[j] || 0);
for (const d of keys({ ...a.death, ...b.death }).sort()) row('종료 사유 ' + d, a.death[d] || 0, b.death[d] || 0);
for (const g of keys({ ...a.orgJoins, ...b.orgJoins }).sort()) row('조직 합류 ' + g, a.orgJoins[g] || 0, b.orgJoins[g] || 0);
for (const n of keys({ ...a.never, ...b.never }).sort()) row('미발생(파일 수) ' + n, a.never[n] || 0, b.never[n] || 0);
console.log(rows.join('\n'));
if (OUTJ) fs.writeFileSync(OUTJ, JSON.stringify({ A: a, B: b }, null, 1));
