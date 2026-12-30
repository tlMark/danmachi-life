// tests/ci/p1_ci.js 시험(2026-12-21 ChatGPT 1차 반영 r2). 게임을 돌리지 않는 빠른 시험이라 p1-fast plan 작업에서 매번 돈다.
//   S1 등록 271항목(2026-12-30 JB1 5항목(10_jb1 · 130 · 131 · 05y · 06y) 추가, 2026-12-29 PT3-E 5항목(10_pt3e · 109 · 110 · 05x · 06x) 추가, 2026-12-28 FX2 3항목(10_fx2 · 115 · 116) 추가, PT5 · PT6 6항목(10_pt5 · 10_pt6 · 113 · 114 · 05w · 06w) 추가, 2026-12-25 main 244항목 + RN-1 5항목(10_rn · 111 · 112 · 05v · 06v) + EL 3항목 합침, 의도적 시험 변경) · 이름 중복 없음
//   S2 게임 · 검증 틀 파일 → 전체 · 48k, 화면 파일 → 브라우저 · 비교 항목 전부, 문서 → 없음
//   S3 항목마다 자기 시험 파일(node tests/X.js)이 바뀌면 그 항목이 골라진다(직접 대응 누락 없음)
//   S4 조각 경로(path.join(root, 'logs', 'baseline_lifeDigest_v174.json')) 를 의존으로 잡는다(참고 1)
//   S5 plan: 고른 항목이 빠짐없이 한 번씩, 40~42 는 구성마다 한 작업, 05 → 02·03 · 06 → 04 동반
//   S6 merge: 정상 · 새 실패 · 기준선 실패가 통과 · 결과 누락 · 비교 구성 누락 · 준비 실패(종료 3) 를 구분
//   S7 run48k 다시 돌릴 파일: 게임 파일 · 48k 도구(고정 도구 · 분할 도우미)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const ci = require('./p1_ci.js');
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const steps = ci.allSteps();
ok(steps.length === 271 && new Set(steps).size === 271, `S1 등록 ${steps.length}항목 · 중복 없음`);
const sel = files => ci.select(files);
{ const a = sel(['script.js']); ok(a.mode === 'all' && a.steps.length === 271 && a.run48k, 'S2 script.js → 전체 · 48k');
  const b = sel(['core/aging.js']); ok(b.mode === 'all', 'S2 core/ → 전체');
  const v = sel(['tests/lib/verify_run.sh']); ok(v.mode === 'all' && !v.run48k, 'S2 검증 틀 → 전체(48k 는 안 함)');
  const c = sel(['style.css']); const br = steps.filter(n => /browser|^4[012]_cmp_/.test(n)); ok(br.every(n => c.steps.includes(n)) && !c.run48k, `S2 style.css → 브라우저 · 비교 ${br.length}개 전부 포함`);
  for (const f of ['av.js', 'assets/bg/bg_title.webp']) { const e = sel([f]); ok(br.every(n => e.steps.includes(n)) && !e.run48k, `S2 ${f} → 브라우저 · 비교 ${br.length}개 전부 포함(2026-12-23 소재 연결)`); }
  const d = sel(['docs/f1d4a/COMBINED_RATE_r5.md']); ok(d.mode === 'none' && d.steps.length === 0, 'S2 문서 → 없음'); }
{ const { texts } = ci.stepTexts(); const miss = [];
  for (const n of steps) { const m = (texts[n] || '').match(/node (tests\/[A-Za-z0-9_]+\.js)/); if (!m) continue; if (!sel([m[1]]).steps.includes(n)) miss.push(n + '←' + m[1]); }
  ok(miss.length === 0, 'S3 자기 시험 파일 → 그 항목' + (miss.length ? ': ' + miss.join(' ') : '')); }
{ const refs = ci.makeRefFinder(ci.gitFiles());   // tests/regression_digest.js 는 path.join(root, 'logs', 'baseline_lifeDigest_v174.json') 로 읽는다
  ok(refs('tests/regression_digest.js').includes('logs/baseline_lifeDigest_v174.json'), 'S4 조각 경로(path.join 의 문자열 조각) → 그 파일을 의존으로 잡음'); }
{ const all = ci.plan({ steps }, 16).include; const seen = {}; for (const j of all) for (const n of j.steps.split(' ')) seen[n] = (seen[n] || 0) + 1;
  const cmpJobs = all.filter(j => j.cmp); const nonCmpDup = Object.keys(seen).filter(n => !/^4[012]_cmp_/.test(n) && seen[n] !== 1);
  ok(steps.every(n => seen[n]) && nonCmpDup.length === 0 && cmpJobs.length === 10, `S5 전체 계획: 271항목 모두 · 비교 외 중복 0 · 비교 구성 작업 ${cmpJobs.length}개`);
  const p5 = ci.plan({ steps: ['05r_w15_byte_compare'] }).include; const s5 = p5.flatMap(j => j.steps.split(' '));
  ok(['02_tr_20261104', '03_tr_777', '05r_w15_byte_compare'].every(n => s5.includes(n)) && !s5.includes('04_digest10_vs_F1'), 'S5 05 → 02 · 03 동반(04 없음)');
  const p6 = ci.plan({ steps: ['06r_digest10_strict_w15'] }).include; const s6 = p6.flatMap(j => j.steps.split(' '));
  ok(s6.includes('04_digest10_vs_F1') && !s6.includes('02_tr_20261104'), 'S5 06 → 04 동반(02 없음)');
  const F = '103_pt3_on_browser_file', I = '104_pt3_on_browser_inline';   // 2026-12-24: 104 는 103 이 쓴 파일을 읽음 → 같은 작업 · 앞뒤 순서
  const same = inc => inc.some(j => { const a = j.steps.split(' '); return a.includes(F) && a.includes(I) && a.indexOf(F) < a.indexOf(I); });
  ok(same(all) && same(ci.plan({ steps: [I] }).include), 'S5 짝 항목(103 → 104)은 전체 · 104만 고른 계획 모두에서 같은 작업'); }
{ const base = fs.mkdtempSync(path.join(os.tmpdir(), 'p1m-')); const bl = path.join(base, 'bl.txt'); fs.writeFileSync(bl, '05_f1_byte_compare exit=1\n');
  const mk = (root, job, rows, exp, exitc, cmp) => { const d = path.join(root, job, 'p1'); fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(root, job, 'job.json'), JSON.stringify({ name: job, cmp: cmp || '' })); fs.writeFileSync(path.join(root, job, 'p1_exit.txt'), String(exitc));
    fs.writeFileSync(path.join(d, 'step_status.txt'), rows.map(([n, c]) => `${n} ${c}\n`).join('')); fs.writeFileSync(path.join(d, 'expected_steps.txt'), (exp || rows.map(r => r[0])).join('\n') + '\n');
    fs.writeFileSync(path.join(d, 'failed_steps.txt'), rows.filter(r => r[1] !== 0).map(([n, c]) => `${n} exit=${c}\n`).join('')); };
  const S = { steps: ['01_syntax', '05_f1_byte_compare'] };
  const run = setup => { const r = fs.mkdtempSync(path.join(base, 'r')); setup(r); return ci.merge(r, JSON.parse(JSON.stringify(S)), bl); };
  let m = run(r => { mk(r, 'a', [['01_syntax', 0]], null, 0); mk(r, 'b', [['02_tr_20261104', 0], ['03_tr_777', 0], ['05_f1_byte_compare', 1]], null, 1); });
  ok(m.ok, 'S6 정상(기준선 실패만) → 통과');
  m = run(r => { mk(r, 'a', [['01_syntax', 1]], null, 1); mk(r, 'b', [['02_tr_20261104', 0], ['03_tr_777', 0], ['05_f1_byte_compare', 1]], null, 1); });
  ok(!m.ok && m.extra.includes('01_syntax exit=1'), 'S6 새 실패 → 실패');
  m = run(r => { mk(r, 'a', [['01_syntax', 0]], null, 0); mk(r, 'b', [['02_tr_20261104', 0], ['03_tr_777', 0], ['05_f1_byte_compare', 0]], null, 0); });
  ok(!m.ok && m.missing.length === 1, 'S6 기준선 실패가 통과 → 실패(기준선과 다름)');
  m = run(r => { mk(r, 'b', [['02_tr_20261104', 0], ['03_tr_777', 0], ['05_f1_byte_compare', 1]], null, 1); });
  ok(!m.ok && m.problems.some(p => /01_syntax/.test(p)), 'S6 결과 누락 → 실패');
  m = run(r => { mk(r, 'a', [['01_syntax', 0]], null, 3); mk(r, 'b', [['02_tr_20261104', 0], ['03_tr_777', 0], ['05_f1_byte_compare', 1]], null, 1); });
  ok(!m.ok && m.problems.some(p => /종료 코드 3/.test(p)), 'S6 준비 · 기록 실패(종료 3) → 실패');
  const S2 = { steps: ['42_cmp_cal_newborn'] };
  const r2 = fs.mkdtempSync(path.join(base, 'c')); mk(r2, 'c1', [['42_cmp_cal_newborn', 0]], null, 0, 'calendar/20261104');
  m = ci.merge(r2, S2, bl); ok(!m.ok && m.problems.some(p => /newborn_parent_familia\/20261104 결과 없음/.test(p)), 'S6 비교 구성 누락 → 실패');
  mk(r2, 'c2', [['42_cmp_cal_newborn', 0]], null, 0, 'newborn_parent_familia/20261104'); m = ci.merge(r2, S2, bl); ok(m.ok, 'S6 비교 구성 모두 → 통과');
  fs.rmSync(base, { recursive: true, force: true }); }
{ ok(sel(['tests/ci/run48k_part.js']).run48k && sel(['logs/v178_f1/tools/run48k.js']).run48k && !sel(['tests/ci/p1_ci.js']).run48k, 'S7 48k 도구 변경 → 48k 다시(p1_ci.js 는 아님)'); }
console.log(fail ? `RESULT: ${fail} FAIL` : 'RESULT: ALL PASS');
process.exit(fail ? 1 : 0);
