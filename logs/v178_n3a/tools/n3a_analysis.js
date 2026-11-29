'use strict';
// N3-a 분석 사본 도구(게임 코드·시험 코드 아님). RF-14b·RF-18a: 실제 생애에서 층 기록을 관측한다.
// 저장소를 임시 폴더에 복사하고, 그 사본의 script.js·test_runner.js 에만 관측 코드를 넣는다(디스크의 원본은 바꾸지 않는다).
// 관측 코드는 S 를 바꾸지 않고 난수를 쓰지 않는다(배열 push 만). 그래서 사본 출력의 lifeDigest 는 원본과 같아야 한다(같지 않으면 도구 무효).
// 사용: node n3a_analysis.js <저장소> <작업 폴더> <시드> [생애 수=3000]
const fs = require('fs'), path = require('path'), { execFileSync, spawnSync } = require('child_process');
const [REPO, WORK, SEED, RUNS = '3000'] = process.argv.slice(2);
const copy = path.join(WORK, 'copy_' + SEED); fs.rmSync(copy, { recursive: true, force: true }); fs.mkdirSync(copy, { recursive: true });
for (const f of execFileSync('git', ['ls-files', '-z'], { cwd: REPO }).toString().split('\0').filter(Boolean).concat(['tests/n3a_test.js'])) {
  const src = path.join(REPO, f); if (!fs.existsSync(src)) continue; const dst = path.join(copy, f); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst);
}
const patch = (file, from, to) => { const p = path.join(copy, file); const s = fs.readFileSync(p, 'utf8'); if (s.split(from).length !== 2) throw new Error('patch 일치 실패 ' + file + ': ' + from.slice(0, 50)); fs.writeFileSync(p, s.replace(from, () => to)); };
const OBS = "(globalThis.__n3 || (globalThis.__n3 = { rec: [], start: [], end: [] }))";
patch('script.js', '        if (n > d) S.deepestFloor = n;', `        ${OBS}.rec.push({ id: S.currentEventId, n, d, job: S.job, falnaState: S.falnaState, falnaFlag: (S.flags || []).includes('falna'), age: S.age });\n        if (n > d) S.deepestFloor = n;`);
patch('script.js', '    S.deepestFloor = 0;   // F1D4A N3-a', `    S.deepestFloor = 0; ${OBS}.start.push(Object.prototype.hasOwnProperty.call(S, 'deepestFloor') ? S.deepestFloor : 'missing');   // F1D4A N3-a`);
patch('script.js', "function endLife() {\n    if (haltedEntry('endLife')) return;   // H1 정지 가드", `function endLife() {\n    if (haltedEntry('endLife')) return;   // H1 정지 가드\n    ${OBS}.end.push({ d: S.deepestFloor, job: S.job });`);
patch('test_runner.js', '    let chronologicalTotal = 0;\n    let physicalTotal = 0;\n    for (let run = 0;', '    globalThis.__n3 = { rec: [], start: [], end: [] };   // N3-a 분석: 본 실행 직전에 비운다(단위 시험 단계 관측 제외)\n    let chronologicalTotal = 0;\n    let physicalTotal = 0;\n    for (let run = 0;');
fs.appendFileSync(path.join(copy, 'test_runner.js'), "\nif (process.env.N3_DUMP) fs.writeFileSync(process.env.N3_DUMP, JSON.stringify(context.__n3 || null));\n");
const dump = path.join(WORK, `n3_${SEED}.json`);
const run = (root, extra) => spawnSync(process.execPath, [path.join(root, 'test_runner.js')], { cwd: root, env: { ...process.env, SIM_SEED: SEED, SIM_RUNS: RUNS, ...extra }, encoding: 'utf8', maxBuffer: 1 << 28 });
const a = run(copy, { N3_DUMP: dump }), b = run(REPO, {});
const dig = o => (/^lifeDigest:\s*(\d+)/m.exec(o.stdout) || [])[1] || null;
const n3 = JSON.parse(fs.readFileSync(dump, 'utf8'));
const tally = (arr, key) => arr.reduce((m, x) => { const k = typeof key === 'function' ? key(x) : x[key]; m[k] = (m[k] || 0) + 1; return m; }, {});
const out = {
  seed: SEED, runs: Number(RUNS),
  exit: { analysisCopy: a.status, original: b.status },
  lifeDigest: { analysisCopy: dig(a), original: dig(b), same: dig(a) !== null && dig(a) === dig(b) },
  stdoutSameAsOriginal: a.stdout === b.stdout,
  RF14b_lifeStart: { lives: n3.start.length, nonZero: n3.start.filter(v => v !== 0).length, values: tally(n3.start.map(String), x => x) },
  RF18a_records: {
    calls: n3.rec.length, written: n3.rec.filter(r => r.n > r.d).length,
    byEvent: tally(n3.rec, 'id'), byValue: tally(n3.rec, 'n'),
    jobAtRecord: tally(n3.rec, 'job'), falnaStateAtRecord: tally(n3.rec, 'falnaState'), falnaFlagAtRecord: tally(n3.rec, r => String(r.falnaFlag)),
    nonAdventurerRecords: n3.rec.filter(r => r.job !== 'adventurer').length, noFalnaRecords: n3.rec.filter(r => !r.falnaFlag).length,
  },
  lifeEnd: { lives: n3.end.length, deepestFloor: tally(n3.end, x => String(x.d)), byJobWithRecord: tally(n3.end.filter(x => x.d > 0), 'job') },
};
console.log(JSON.stringify(out, null, 1));
process.exitCode = (a.status === 0 && b.status === 0 && out.lifeDigest.same && out.stdoutSameAsOriginal && out.RF14b_lifeStart.nonZero === 0 && out.RF18a_records.nonAdventurerRecords === 0 && out.RF18a_records.noFalnaRecords === 0) ? 0 : 1;
