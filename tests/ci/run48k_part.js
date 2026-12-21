// 48k(4시드 × 4모드) 를 여러 CI 작업으로 나눠 돌리기 위한 도우미(2026-12-21, p1-fast). 게임 코드 · 기준 파일을 바꾸지 않는다.
// logs/v178_f1/tools/run48k.js(고정 기록 도구, 손대지 않음) 와 같은 환경 변수 · 같은 출력 형식(tr_<모드>_<시드>.log = 출력 + "\nexit=N\n",
// life_<모드>_<시드>.json = SIM_LIFE_DUMP)으로 고른 구성만 실행한다. 형식이 같다는 것은 기준선 48k_SHA256SUMS 와의 바이트 대조로 확인된다.
// 사용: node tests/ci/run48k_part.js <게임 폴더> <출력 폴더> <모드/시드,...>
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const root = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]); fs.mkdirSync(out, { recursive: true });
const SEEDS = ['20261104', '777', '314159', '8675309'], MODES = ['physical', 'calendar', 'off', 'newborn_parent_familia'];
const jobs = (process.argv[4] || '').split(',').filter(Boolean).map(s => s.split('/'));
for (const [m, s] of jobs) if (!MODES.includes(m) || !SEEDS.includes(s)) { console.error('모르는 구성 ' + m + '/' + s); process.exit(2); }
if (!jobs.length) { console.error('구성 없음'); process.exit(2); }
const PAR = Number(process.env.MAX_PARALLEL || 3);
const run = ([mode, seed]) => new Promise(res => {
  const env = { ...process.env, SIM_RUNS: '3000', SIM_SEED: seed, SIM_HP_REGEN_MODE: mode === 'newborn_parent_familia' ? 'physical' : mode, SIM_LIFE_DUMP: path.join(out, `life_${mode}_${seed}.json`), FORCE_COLOR: '0' };
  if (mode === 'newborn_parent_familia') env.SIM_NEWBORN_MEMBERSHIP = '1';
  const p = spawn('node', [path.join(root, 'test_runner.js')], { env }); let so = '';
  p.stdout.on('data', d => so += d); p.stderr.on('data', d => so += d);
  p.on('close', code => { fs.writeFileSync(path.join(out, `tr_${mode}_${seed}.log`), so + `\nexit=${code}\n`); res(code); });
});
(async () => { const q = jobs.slice(); const codes = [];
  await Promise.all(Array.from({ length: PAR }, async () => { while (q.length) { const j = q.shift(); codes.push([j.join('/'), await run(j)]); } }));
  console.log(codes.map(c => c.join(' exit=')).join('\n')); })();
