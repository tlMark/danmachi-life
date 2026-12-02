'use strict';
// QA F-2 보조: O-6 판정 코드가 위반을 실제로 잡는지 확인하는 변이 시험(분석 출력 사본에 합성 변이 1건씩 주입 → tally r2 exit 1 · O6 실패 기대).
// 표기: [합성 변이] 실제 생애 기록 1건을 시험이 고친다(실제 결과 아님). 무변이는 exit 0 기대.
// 사용: node p6_o6_mutation.js <관측 출력 폴더(obs48_r2)> <기준 SHA 파일> <저장소 루트> <작업 폴더>
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const [SRC, BASE, ROOT, WORK] = process.argv.slice(2);
const TALLY = path.join(ROOT, 'logs/v178_p6/tools/p6_alias_obs_tally_r2.js');
const files = fs.readdirSync(SRC).filter(f => /^(tr_.*\.log|life_.*\.json)$/.test(f));
const TARGET = files.find(f => f.startsWith('life_')) && null;
const lifeFiles = files.filter(f => f.startsWith('life_'));
function findLife(pred) { for (const f of lifeFiles) { const L = JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8')); const i = L.findIndex(pred); if (i >= 0) return { f, L, i }; } return null; }
const heroLabel = (() => { const vm = require('vm'), c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8') + ';globalThis.G=gachaData', c); return c.G.endings.find(e => e.id === 'hero').label; })();
const heroIdx = p => p.seq.findIndex(x => x[2] === '일생의 업적을 달성했다: ' + heroLabel);
const heroAfter = x => { const p = x.p6, h = heroIdx(p); return h >= 0 && p.seq.slice(h + 1).some(s => s[2].indexOf('신회에서') === 0); };
const cases = [
  ['M0 무변이', null, null, 0],
  ['M1 hero 뒤 랭크업 생애의 최종 key 를 stat:str 로', heroAfter, x => { x.p6.al.key = 'stat:str'; }, 1],
  ['M2 hero 없는 이명 생애의 최종 key 를 milestone:hero 로', x => x.p6.al && !x.p6.ms.includes('hero'), x => { x.p6.al.key = 'milestone:hero'; }, 1],
  ['M3 hero 뒤 랭크업 생애에서 hero 업적 줄을 맨 끝으로(순서 뒤바꿈)', heroAfter, x => { const h = heroIdx(x.p6); const [ln] = x.p6.seq.splice(h, 1); x.p6.seq.push(ln); }, 1],
  ['M4 hero 업적 나이를 1 늘림(msAge 불일치)', heroAfter, x => { x.p6.msAge = x.p6.msAge.map(m => m[0] === 'hero' ? [m[0], m[1] + 1] : m); }, 1],
  ['M5 seq 필드 삭제(r1 형식)', x => true, x => { delete x.p6.seq; }, 1]];
const out = []; let bad = 0;
for (const [name, pred, mut, want] of cases) {
  const dir = path.join(WORK, name.split(' ')[0]); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  for (const f of files) fs.symlinkSync(path.join(path.resolve(SRC), f), path.join(dir, f));
  let note = '';
  if (pred) { const hit = findLife(pred); if (!hit) { out.push(`FAIL ${name} — 대상 생애 없음`); bad++; continue; }
    mut(hit.L[hit.i]); fs.unlinkSync(path.join(dir, hit.f)); fs.writeFileSync(path.join(dir, hit.f), JSON.stringify(hit.L)); note = ` 대상 ${hit.f}#${hit.L[hit.i].i}`; }
  const r = spawnSync('node', [TALLY, dir, BASE, ROOT, path.join(dir, 'o.md'), path.join(dir, 'o.json')], { encoding: 'utf8' });
  const j = JSON.parse(fs.readFileSync(path.join(dir, 'o.json'), 'utf8'));
  const ok = r.status === want && (want === 0 ? j.fail.O6.length === 0 : j.fail.O6.length >= 1);
  if (!ok) bad++;
  out.push(`${ok ? 'PASS' : 'FAIL'} ${name}${note} — exit=${r.status}(기대 ${want}) · O6 실패 ${j.fail.O6.length} · 다른 실패 ${['O1','O2','O3','O4','O5'].map(k => j.fail[k].length).join('/')}`);
}
console.log(out.join('\n')); console.log(`RESULT: ${bad ? 'FAIL' : 'PASS'} ${cases.length - bad}/${cases.length} (p6_o6_mutation)`); process.exitCode = bad ? 1 : 0;
