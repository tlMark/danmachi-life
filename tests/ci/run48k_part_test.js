// tests/ci/run48k_part.js 실패 구분 시험(2026-12-21 ChatGPT 1차 수정 2). 가짜 게임 폴더(test_runner.js 만 둔 임시 폴더)로 돌린다. 게임 코드는 쓰지 않는다.
//   R1 정상: 출력 두 파일 · 종료 0 · 표준 출력 "<구성> exit=0" · tr 로그 끝 "exit=0"
//   R2 생성 실패(node 를 찾지 못하게 PATH 비움): 종료 3 · "실패=spawn_error"
//   R3 비정상 종료(코드 7): 종료 4 · "실패=abnormal_exit" · "exit=7"
//   R4 신호 종료(SIGKILL): 종료 4 · "실패=abnormal_exit" · "signal SIGKILL" · "exit=null"
//   R5 출력 누락(종료 0, life JSON 안 씀): 종료 5 · "실패=missing_output" · 누락 파일 이름
//   R6 섞임(R3 + R5 구성 함께): 종료 4(앞 순서 코드) · 두 실패 줄 모두
//   R7 인자 오류(모르는 구성): 종료 2
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const TOOL = path.join(__dirname, 'run48k_part.js');
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
function game(body) { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'r48p-')); fs.writeFileSync(path.join(d, 'test_runner.js'), body); return d; }
function run(g, cfg, env) {
  const o = fs.mkdtempSync(path.join(os.tmpdir(), 'r48o-'));
  const r = spawnSync(process.execPath, [TOOL, g, o, cfg], { encoding: 'utf8', env: env || process.env });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || ''), dir: o };
}
const GOOD = `const fs=require('fs');fs.writeFileSync(process.env.SIM_LIFE_DUMP,'[]');console.log('seed='+process.env.SIM_SEED+' mode='+process.env.SIM_HP_REGEN_MODE);`;
// R1
{ const r = run(game(GOOD), 'physical/777');
  ok(r.code === 0 && /^physical\/777 exit=0$/m.test(r.out) && !/실패=/.test(r.out), 'R1 정상: 종료 0 · exit=0 줄 · 실패 줄 없음');
  const tr = fs.readFileSync(path.join(r.dir, 'tr_physical_777.log'), 'utf8');
  ok(tr === 'seed=777 mode=physical\n\nexit=0\n' && fs.existsSync(path.join(r.dir, 'life_physical_777.json')), 'R1 tr 로그 형식(출력 + "\\nexit=0\\n") · life JSON'); }
// R2
{ const env = { ...process.env, PATH: '' };
  const r = run(game(GOOD), 'off/777', env);
  ok(r.code === 3 && /off\/777 실패=spawn_error/.test(r.out) && /off\/777 exit=spawn_error/.test(r.out), 'R2 생성 실패: 종료 3 · spawn_error'); }
// R3
{ const r = run(game(`process.exit(7)`), 'calendar/777');
  ok(r.code === 4 && /calendar\/777 실패=abnormal_exit code 7/.test(r.out) && /calendar\/777 exit=7/.test(r.out), 'R3 비정상 종료 코드: 종료 4 · abnormal_exit'); }
// R4
{ const r = run(game(`process.kill(process.pid,'SIGKILL')`), 'calendar/314159');
  ok(r.code === 4 && /실패=abnormal_exit signal SIGKILL/.test(r.out) && /calendar\/314159 exit=null/.test(r.out), 'R4 신호 종료: 종료 4 · signal SIGKILL · exit=null'); }
// R5
{ const r = run(game(`console.log('no dump')`), 'off/314159');
  ok(r.code === 5 && /off\/314159 실패=missing_output life_off_314159\.json/.test(r.out) && /off\/314159 exit=0/.test(r.out), 'R5 출력 누락: 종료 5 · missing_output · 파일 이름'); }
// R6
{ const g = game(`if(process.env.SIM_SEED==='777')process.exit(7);console.log('x')`);
  const r = run(g, 'physical/777,physical/314159');
  ok(r.code === 4 && /physical\/777 실패=abnormal_exit/.test(r.out) && /physical\/314159 실패=missing_output/.test(r.out), 'R6 섞임: 종료 4 · 두 실패 줄'); }
// R7
{ const r = run(game(GOOD), 'physical/1');
  ok(r.code === 2, 'R7 모르는 구성: 종료 2'); }
console.log(fail ? `RESULT: ${fail} FAIL` : 'RESULT: ALL PASS');
process.exit(fail ? 1 : 0);
