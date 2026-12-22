// 48k(4시드 × 4모드) 를 여러 CI 작업으로 나눠 돌리기 위한 도우미(2026-12-21, p1-fast). 게임 코드 · 기준 파일을 바꾸지 않는다.
// logs/v178_f1/tools/run48k.js(고정 기록 도구, 손대지 않음) 와 같은 환경 변수 · 같은 출력 형식(tr_<모드>_<시드>.log = 출력 + "\nexit=N\n",
// life_<모드>_<시드>.json = SIM_LIFE_DUMP)으로 고른 구성만 실행한다. 형식이 같다는 것은 기준선 48k_SHA256SUMS 와의 바이트 대조로 확인된다.
// 사용: node tests/ci/run48k_part.js <게임 폴더> <출력 폴더> <모드/시드,...>
//
// 2026-12-21 ChatGPT 1차 수정 2: 실패를 세 가지로 나눠 기록한다(표준 출력 "<모드/시드> 실패=<종류> ..." 줄 + 종료 코드).
//   spawn_error  = 프로세스를 만들지 못함(spawn 'error' 이벤트, 예: node 를 찾지 못함)         → 종료 코드 3
//   abnormal_exit = 끝났지만 종료 코드 ≠ 0 이거나 신호로 끝남                                 → 종료 코드 4
//   missing_output = 종료 코드 0 인데 tr_*.log 또는 life_*.json 이 없거나 비어 있음             → 종료 코드 5
//   여러 종류가 섞이면 가장 앞(3 → 4 → 5) 코드. 모두 정상이면 0. 인자 오류는 2.
//   정상 구성의 표준 출력 줄 "<모드/시드> exit=0" 과 tr_*.log 내용은 기존 도구와 같다(실패 구성은 exit=<코드|null|spawn_error>).
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const root = path.resolve(process.argv[2] || ''), out = path.resolve(process.argv[3] || '');
const SEEDS = ['20261104', '777', '314159', '8675309'], MODES = ['physical', 'calendar', 'off', 'newborn_parent_familia'];
if (!process.argv[2] || !process.argv[3]) { console.error('usage: node tests/ci/run48k_part.js <게임 폴더> <출력 폴더> <모드/시드,...>'); process.exit(2); }
const jobs = (process.argv[4] || '').split(',').filter(Boolean).map(s => s.split('/'));
for (const [m, s] of jobs) if (!MODES.includes(m) || !SEEDS.includes(s)) { console.error('모르는 구성 ' + m + '/' + s); process.exit(2); }
if (!jobs.length) { console.error('구성 없음'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
const PAR = Number(process.env.MAX_PARALLEL || 3);
const nonEmpty = f => { try { return fs.statSync(f).size > 0; } catch (e) { return false; } };
const run = ([mode, seed]) => new Promise(res => {
  const lifeF = path.join(out, `life_${mode}_${seed}.json`), trF = path.join(out, `tr_${mode}_${seed}.log`);
  const env = { ...process.env, SIM_RUNS: '3000', SIM_SEED: seed, SIM_HP_REGEN_MODE: mode === 'newborn_parent_familia' ? 'physical' : mode, SIM_LIFE_DUMP: lifeF, FORCE_COLOR: '0' };
  if (mode === 'newborn_parent_familia') env.SIM_NEWBORN_MEMBERSHIP = '1';
  let so = '', done = false, spawnErr = null;
  const finish = (code, signal) => {
    if (done) return; done = true;
    if (spawnErr) { fs.writeFileSync(trF, so + `\nexit=spawn_error\n`); return res({ key: mode + '/' + seed, exit: 'spawn_error', fail: 'spawn_error', detail: spawnErr }); }
    fs.writeFileSync(trF, so + `\nexit=${code}\n`);
    if (code !== 0) return res({ key: mode + '/' + seed, exit: code, fail: 'abnormal_exit', detail: signal ? 'signal ' + signal : 'code ' + code });
    const miss = [trF, lifeF].filter(f => !nonEmpty(f)).map(f => path.basename(f));
    if (miss.length) return res({ key: mode + '/' + seed, exit: code, fail: 'missing_output', detail: miss.join(' ') });
    res({ key: mode + '/' + seed, exit: code, fail: null });
  };
  let p;
  try { p = spawn('node', [path.join(root, 'test_runner.js')], { env }); }
  catch (e) { spawnErr = String(e && e.message || e); return finish(null, null); }
  p.on('error', e => { spawnErr = String(e && e.message || e); finish(null, null); });   // 생성 실패면 'close' 가 오지 않을 수 있다
  if (p.stdout) p.stdout.on('data', d => so += d);
  if (p.stderr) p.stderr.on('data', d => so += d);
  p.on('close', (code, signal) => finish(code, signal));
});
(async () => { const q = jobs.slice(); const rs = [];
  await Promise.all(Array.from({ length: PAR }, async () => { while (q.length) { const j = q.shift(); rs.push(await run(j)); } }));
  console.log(rs.map(r => `${r.key} exit=${r.exit}`).join('\n'));
  for (const r of rs) if (r.fail) console.log(`${r.key} 실패=${r.fail} ${r.detail}`);
  const kinds = new Set(rs.filter(r => r.fail).map(r => r.fail));
  process.exitCode = kinds.has('spawn_error') ? 3 : kinds.has('abnormal_exit') ? 4 : kinds.has('missing_output') ? 5 : 0; })();
