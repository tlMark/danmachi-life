'use strict';
// P6 D-ALIAS 48k 관측 집계(읽기 전용). 입력: p6_alias_obs_copy.js 사본을 run48k.js 로 돌린 출력 폴더.
// 판정 항목(전부 실제 생애 · 분석 사본):
//   O-0 tr_*.log 16개가 기준 SHA 목록(<기준 SHA 파일>)과 같다(분석 사본 패치가 결과를 바꾸지 않음)
//   O-1 Lv.2 이상 랭크업이 있는 생애 ⇔ 이명(key 있음) 보유. 없는 생애의 alias = null
//   O-2 이명 연표 줄 수 = Lv.2 이상 랭크업 수, 각 줄 나이 = 랭크업 나이
//   O-3 첫 줄만 부여 문구, 이후는 유지 · 변경 문구뿐
//   O-4 변경 문구의 (이전: 『x』) = 바로 앞 이명, 최종 alias.text = 마지막 부여 · 변경 이름
//   O-5 이명 · 연표에 원작 이명 제외 목록 · 옛 라벨 문자열 0 (제외 목록은 tests/p6_alias_test.js 와 같은 파일에서 읽는다)
//   O-6 milestone hero 가 있고 그 뒤 랭크업이 있으면 key = milestone:hero (참고: 도달 수만 센다)
// 사용: node p6_alias_obs_tally.js <출력 폴더> <기준 48k_SHA256SUMS.txt> <저장소 루트> <md 출력> <json 출력>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [DIR, BASE, ROOT, MD, JS] = process.argv.slice(2);
const testSrc = fs.readFileSync(path.join(ROOT, 'tests/p6_alias_test.js'), 'utf8');
const arr = name => { const m = testSrc.match(new RegExp('const ' + name + ' = \\[([\\s\\S]*?)\\];')); return Function('return [' + m[1] + ']')(); };
const EXCLUDE = arr('EXCLUDE').concat(arr('MONSTERS')), OLD = arr('OLD_LABELS');
const base = Object.fromEntries(fs.readFileSync(BASE, 'utf8').split('\n').filter(l => /^[0-9a-f]{64} /.test(l)).map(l => { const [h, f] = l.trim().split(/\s+/); return [f, h]; }));
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const SEEDS = ['20261104', '777', '314159', '8675309'], MODES = ['physical', 'calendar', 'off', 'newborn_parent_familia'];
const out = { tr: { same: 0, diff: [] }, lives: 0, withAlias: 0, noAlias: 0, rankups: 0, lines: 0, kinds: { grant: 0, keep: 0, change: 0, other: 0 }, bySource: {}, byKey: {}, byText: {}, heroKey: 0, heroLives: 0,
  maxChangesPerLife: 0, fail: { O1: [], O2: [], O3: [], O4: [], O5: [], O6: [] }, perRun: {} };
const kindOf = t => /^신회에서 이명 『.*』[을를] 받았다\.$/.test(t) ? 'grant' : /^신회에서 기존 이명 『.*』[이가] 그대로 불리게 되었다\.$/.test(t) ? 'keep' : /^신회에서 새 이명 『.*』[이가] 정해졌다\. \(이전: 『.*』\)$/.test(t) ? 'change' : 'other';
const nameIn = t => (t.match(/『([^』]*)』/) || [])[1];
const prevIn = t => (t.match(/\(이전: 『([^』]*)』\)$/) || [])[1];
for (const m of MODES) for (const s of SEEDS) {
  const trf = `tr_${m}_${s}.log`, h = sha(path.join(DIR, trf));
  if (base[trf] === h) out.tr.same++; else out.tr.diff.push(trf);
  const lives = JSON.parse(fs.readFileSync(path.join(DIR, `life_${m}_${s}.json`), 'utf8')); let n = 0, wa = 0;
  for (const L of lives) {
    const p = L.p6, id = `${m}/${s}#${L.i}`; out.lives++; n++;
    const has = !!(p.al && p.al.key && p.al.key !== '__undef__');
    if (has) { out.withAlias++; wa++; } else out.noAlias++;
    out.rankups += p.ups.length; out.lines += p.ln.length;
    if ((p.ups.length > 0) !== has || (!has && p.al !== null)) out.fail.O1.push({ id, ups: p.ups, al: p.al });
    if (p.ln.length !== p.ups.length || p.ln.some((x, i) => x[0] !== p.ups[i])) out.fail.O2.push({ id, ups: p.ups, ln: p.ln });
    const ks = p.ln.map(x => kindOf(x[1])); ks.forEach(k => out.kinds[k]++);
    if (ks.length && (ks[0] !== 'grant' || ks.slice(1).some(k => k !== 'keep' && k !== 'change'))) out.fail.O3.push({ id, ks });
    let cur = null, changes = 0;
    for (const [, t] of p.ln) { const k = kindOf(t), nm = nameIn(t);
      if (k === 'grant') cur = nm; else if (k === 'keep') { if (nm !== cur) out.fail.O4.push({ id, t, cur }); } else if (k === 'change') { changes++; if (prevIn(t) !== cur) out.fail.O4.push({ id, t, cur }); cur = nm; } }
    out.maxChangesPerLife = Math.max(out.maxChangesPerLife, changes);
    if (has && p.al.text !== cur) out.fail.O4.push({ id, final: p.al.text, cur });
    const txt = p.ln.map(x => x[1]).join('\n') + '\n' + (p.al ? String(p.al.text) : '');
    const hit = EXCLUDE.concat(OLD).filter(x => txt.includes(x)); if (hit.length) out.fail.O5.push({ id, hit });
    if (has) { out.bySource[p.al.source] = (out.bySource[p.al.source] || 0) + 1; out.byKey[p.al.key] = (out.byKey[p.al.key] || 0) + 1; out.byText[p.al.text] = (out.byText[p.al.text] || 0) + 1; }
    if (p.ms.includes('hero')) { out.heroLives++; if (has && p.al.key === 'milestone:hero') out.heroKey++; }
  }
  out.perRun[`${m}/${s}`] = { lives: n, withAlias: wa };
}
const okAll = out.tr.same === 16 && Object.values(out.fail).every(a => a.length === 0);
out.verdict = okAll ? 'PASS' : 'FAIL';
fs.writeFileSync(JS, JSON.stringify(out, null, 1));
const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · ');
const md = [`# P6 이명 48k 관측 집계(분석 사본 · 실제 생애)`, '', `- 판정: **${out.verdict}**`, `- O-0 tr_*.log 기준 SHA 같음: ${out.tr.same}/16${out.tr.diff.length ? ' (다름: ' + out.tr.diff.join(', ') + ')' : ''}`,
  `- 생애 ${out.lives} · 이명 보유 ${out.withAlias} · 이명 없음 ${out.noAlias} · Lv.2 이상 랭크업 ${out.rankups} · 이명 연표 ${out.lines}`,
  `- 문구 종류: 부여 ${out.kinds.grant} · 유지 ${out.kinds.keep} · 변경 ${out.kinds.change} · 기타 ${out.kinds.other} · 한 생애 최대 변경 ${out.maxChangesPerLife}`,
  ...['O1', 'O2', 'O3', 'O4', 'O5', 'O6'].map(k => `- ${k} 실패: ${out.fail[k].length}${out.fail[k].length ? ' — ' + JSON.stringify(out.fail[k].slice(0, 3)) : ''}`),
  `- milestone hero 생애 ${out.heroLives} · 그중 최종 key milestone:hero ${out.heroKey}(참고)`, '', `## 최종 이명 재료(source)`, top(out.bySource), '', `## 최종 이명 key`, top(out.byKey), '', `## 최종 이명 이름`, top(out.byText), '',
  `## 실행별`, ...Object.entries(out.perRun).map(([k, v]) => `- ${k}: 생애 ${v.lives} · 이명 보유 ${v.withAlias}`)].join('\n');
fs.writeFileSync(MD, md + '\n'); console.log(md); process.exitCode = okAll ? 0 : 1;
