// LT-R4 집계: 재연 검증을 통과한 기록만으로 '실제 플레이 생명표' 자료(나이별 사망 건수만)를 만든다(설계 r7 §5.4 · §8).
// 규칙(게임 고유 운영 규칙):
//   - 판정 'ok' · 'ok_reflect'(verify.js 의 알려진 기록기 결함 보정, 지문 일치) 만. 현재 규칙판(ruleset) 기록만(다른 판은 섞지 않음 §6.3).
//   - 같은 (ruleset, seed) 는 1건만 — 받은 날 · 번호 순으로 처음 것(§5.4).
//   - 시드 방식 'random' 만 본표. 'typed' · 'again' 은 건수만 따로 센다(LT-5).
//   - 하루 받은 건수가 다른 날 중앙값의 10배를 넘으면 그날 기록은 보류(본표 제외)하고 요약에 '보류한 날 수'를 적는다(§5.4, 날짜 · 건수 원값은 공개 자료에 넣지 않음).
//   - 지운 기록은 내보내기에 없다(D1 에서 즉시 삭제, §8.3a).
// 공개 자료(LT_REAL_TABLE_DATA)에는 무리별 · 나이별 건수만 넣는다: 전송 번호 · 시드 · 지문 · 입력 기록 · 종족 · 성별 · 받은 날은 넣지 않는다(LT-R4 필수 시험).
// 사용(명령): node lt_r3/aggregate.js --export export.json --verdicts verdicts.json --ruleset 036e9d7 --as-of 2027-01-01 [--line out.js] [--summary out.json]
'use strict';
const fs = require('fs');

const ORDER = ['adventurer', 'falna', 'none'];
const ageKey = a => (a <= 120 ? String(a) : 'b' + Math.floor(a / 10) * 10);   // W15_TABLE_DATA 와 같은 열쇠(make_life_table.js)
const sortKeys = o => Object.fromEntries(Object.keys(o).sort((a, b) => (a[0] === 'b' ? +a.slice(1) : +a) - (b[0] === 'b' ? +b.slice(1) : +b)).map(k => [k, o[k]]));
const median = xs => { const s = xs.slice().sort((a, b) => a - b); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };

function aggregate(exportJson, verdictsJson, { ruleset, asOf, spikeFactor = 10, minDaysForSpike = 3 } = {}) {
  if (!ruleset) throw new Error('ruleset 필요');
  const lives = Array.isArray(exportJson && exportJson.lives) ? exportJson.lives : [];
  const verdict = new Map(((verdictsJson && verdictsJson.verdicts) || []).map(v => [v.id, v.verdict]));
  const S = { received: lives.length, otherRuleset: 0, notVerified: 0, verified: 0, duplicateSeed: 0, typed: 0, again: 0, heldDays: 0, heldLives: 0, badGroup: 0, used: 0 };
  // 하루 건수(같은 규칙판 · 받은 그대로 — 검증 전 건수로 몰림을 본다)
  const perDay = new Map();
  for (const r of lives) if (r.ruleset === ruleset) perDay.set(r.day, (perDay.get(r.day) || 0) + 1);
  const held = new Set();
  if (perDay.size >= minDaysForSpike) for (const [d, n] of perDay) {
    const others = [...perDay].filter(([dd]) => dd !== d).map(([, x]) => x);
    if (n > spikeFactor * Math.max(1, median(others))) held.add(d);
  }
  S.heldDays = held.size;
  const sorted = lives.slice().sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const seen = new Set(), groups = {};
  for (const r of sorted) {
    if (r.ruleset !== ruleset) { S.otherRuleset++; continue; }
    if (!/^ok(_reflect)?$/.test(verdict.get(r.id) || '')) { S.notVerified++; continue; }
    S.verified++;
    if (held.has(r.day)) { S.heldLives++; continue; }
    const key = r.ruleset + ':' + r.seed;
    if (seen.has(key)) { S.duplicateSeed++; continue; }
    seen.add(key);
    if (r.seed_mode === 'typed') { S.typed++; continue; }
    if (r.seed_mode === 'again') { S.again++; continue; }
    if (r.seed_mode !== 'random' || !ORDER.includes(r.grp) || !Number.isInteger(r.age) || r.age < 0) { S.badGroup++; continue; }
    const g = groups[r.grp] = groups[r.grp] || { n: 0, d: {}, e: {} };
    g.n++; const k = ageKey(r.age);
    g.d[k] = (g.d[k] || 0) + 1;
    if (r.kind === 'event') g.e[k] = (g.e[k] || 0) + 1;
    S.used++;
  }
  const data = { base: `실제 플레이 — 재연 검증 통과 · 무작위 시드 · 같은 시드 1건, 규칙판 ${ruleset}`, ruleset, asOf: asOf || null, lives: S.used,
    groups: Object.fromEntries(ORDER.filter(k => groups[k]).map(k => [k, { n: groups[k].n, d: sortKeys(groups[k].d), e: sortKeys(groups[k].e) }])),
    side: { typed: S.typed, again: S.again } };
  return { data, summary: S };
}
const LINE_HEAD = 'const LT_REAL_TABLE_DATA = Object.freeze(';
function dataLine(data) { return LINE_HEAD + JSON.stringify(data) + ');'; }
// script.js 안의 LT_REAL_TABLE_DATA 한 줄만 바꾼다(다른 줄 · 줄 수 그대로).
function replaceLine(src, data) {
  const lines = src.split('\n'); const i = lines.findIndex(l => l.startsWith(LINE_HEAD));
  if (i < 0 || lines.findIndex((l, j) => j > i && l.startsWith(LINE_HEAD)) >= 0) throw new Error('LT_REAL_TABLE_DATA 줄이 정확히 하나가 아님');
  lines[i] = dataLine(data); return lines.join('\n');
}
module.exports = { aggregate, dataLine, replaceLine, LINE_HEAD, ageKey };

if (require.main === module) {
  const args = process.argv.slice(2), get = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const exp = get('--export'), ver = get('--verdicts'), rs = get('--ruleset');
  if (!exp || !ver || !rs) { console.error('사용: node lt_r3/aggregate.js --export export.json --verdicts verdicts.json --ruleset ID --as-of YYYY-MM-DD [--script script.js] [--summary out.json]'); process.exit(2); }
  const { data, summary } = aggregate(JSON.parse(fs.readFileSync(exp, 'utf8')), JSON.parse(fs.readFileSync(ver, 'utf8')), { ruleset: rs, asOf: get('--as-of') });
  const sc = get('--script'); if (sc) fs.writeFileSync(sc, replaceLine(fs.readFileSync(sc, 'utf8'), data));
  const so = get('--summary'); if (so) fs.writeFileSync(so, JSON.stringify(summary, null, 1) + '\n');
  console.log('집계 요약(건수만): ' + JSON.stringify(summary));
  console.log('무리별 n: ' + JSON.stringify(Object.fromEntries(Object.entries(data.groups).map(([k, g]) => [k, g.n]))));
}
