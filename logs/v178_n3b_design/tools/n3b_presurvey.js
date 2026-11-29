'use strict';
// N3-b 설계 사전 관측 도구(게임·시험 코드 아님, 조건 적용 없음). 현행 게임(N3-a)에서 던전 사건이 일어난 순간의 S.deepestFloor 를 관측한다.
// 저장소를 임시 폴더에 복사하고 그 사본의 script.js·test_runner.js 에만 관측 코드(배열 push)를 넣는다. S 쓰기·난수 0 → 사본 lifeDigest = 원본이어야 유효.
// 사용: node n3b_presurvey.js <저장소> <작업 폴더> <시드> [생애 수=3000]
const fs = require('fs'), path = require('path'), { execFileSync, spawnSync } = require('child_process');
const [REPO, WORK, SEED, RUNS = '3000'] = process.argv.slice(2);
const copy = path.join(WORK, 'copy_' + SEED); fs.rmSync(copy, { recursive: true, force: true }); fs.mkdirSync(copy, { recursive: true });
for (const f of execFileSync('git', ['ls-files', '-z'], { cwd: REPO }).toString().split('\0').filter(Boolean)) {
  const dst = path.join(copy, f); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(path.join(REPO, f), dst);
}
const patch = (file, from, to) => { const p = path.join(copy, file); const s = fs.readFileSync(p, 'utf8'); if (s.split(from).length !== 2) throw new Error('patch 일치 실패 ' + file + ': ' + from.slice(0, 50)); fs.writeFileSync(p, s.replace(from, () => to)); };
patch('script.js', "    $('choices').innerHTML = '';\n    let r = ch;", "    (globalThis.__n3b || (globalThis.__n3b = [])).push([S.currentEventId, S.deepestFloor, S.level]);\n    $('choices').innerHTML = '';\n    let r = ch;");
patch('test_runner.js', '    let chronologicalTotal = 0;\n    let physicalTotal = 0;\n    for (let run = 0;', '    globalThis.__n3b = [];\n    let chronologicalTotal = 0;\n    let physicalTotal = 0;\n    for (let run = 0;');
fs.appendFileSync(path.join(copy, 'test_runner.js'), "\nif (process.env.N3B_DUMP) fs.writeFileSync(process.env.N3B_DUMP, JSON.stringify(context.__n3b || null));\n");
const dump = path.join(WORK, `n3b_${SEED}.json`);
const run = (root, extra) => spawnSync(process.execPath, [path.join(root, 'test_runner.js')], { cwd: root, env: { ...process.env, SIM_SEED: SEED, SIM_RUNS: RUNS, ...extra }, encoding: 'utf8', maxBuffer: 1 << 28 });
const a = run(copy, { N3B_DUMP: dump }), b = run(REPO, {});
const dig = o => (/^lifeDigest:\s*(\d+)/m.exec(o.stdout) || [])[1] || null;
const rows = JSON.parse(fs.readFileSync(dump, 'utf8'));
const DUN = ['dive1', 'routine', 'minotaur', 'expedition', 'xenos', 'purple_moth', 'high_excelia', 'guild_advisor', 'encounter_goliath', 'find_grimoire', 'daedalus_orb', 'floor_boss_upper', 'mid_floor_expedition', 'deep_floor_survey', 'floor_lord_hunt', 'legend_clash', 'supporter_route'];
const TH = [1, 13, 17, 18];
const byEvent = {};
for (const [id, d] of rows) { if (!DUN.includes(id)) continue; const o = byEvent[id] ||= { n: 0, d0: 0 }; o.n++; if (!(d > 0)) o.d0++; for (const t of TH) { o['ge' + t] = (o['ge' + t] || 0) + (d >= t ? 1 : 0); } }
const out = { seed: SEED, runs: Number(RUNS), exit: { copy: a.status, original: b.status }, lifeDigest: { copy: dig(a), original: dig(b), same: dig(a) !== null && dig(a) === dig(b) }, stdoutSame: a.stdout === b.stdout,
  note: '사건 발생(선택 처리) 시점의 deepestFloor. geN = deepestFloor ≥ N 인 발생 수. 조건 적용 없는 현행 흐름의 관측값이며, 조건을 넣으면 이후 흐름이 바뀌므로 1차 추정값일 뿐이다', byEvent };
console.log(JSON.stringify(out, null, 1));
process.exitCode = (a.status === 0 && b.status === 0 && out.lifeDigest.same && out.stdoutSame) ? 0 : 1;
