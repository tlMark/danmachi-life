// hall-verify 워크플로 · 결정 적용 시험(2026-12-28). 정적: YAML 의 트리거 · 비밀값 범위 · 끼워 넣기 0. 동적: applyAll 을 흉내 낸 서버(fetch 바꿔 끼움)로 확인. 실제 GitHub Actions · Cloudflare 는 쓰지 않는다.
// 사용: node tests/hall_verify_wf_test.js (실패 1건 이상이면 종료 코드 1)
'use strict';
const path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), WF = path.join(ROOT, '.github', 'workflows', 'hall-verify.yml');
let pass = 0, fail = 0;
const check = (name, ok, info) => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && info !== undefined ? '  | ' + JSON.stringify(info) : ''}`); };
const y = JSON.parse(cp.execFileSync('python3', ['-c', 'import sys,json,yaml; print(json.dumps(yaml.safe_load(open(sys.argv[1], encoding="utf-8"))))', WF]).toString());
const on = y.on || y.true, steps = y.jobs.verify.steps, named = r => steps.find(s => r.test(s.name || ''));
check('W1 트리거는 수동 실행만', Object.keys(on).join() === 'workflow_dispatch' && on.workflow_dispatch.inputs.apply.default === 'false', on);
check('W2 권한은 contents 읽기만', JSON.stringify(y.permissions) === '{"contents":"read"}', y.permissions);
check('W3 run 본문에 ${{ }} 끼워 넣기 0', steps.every(s => !s.run || !s.run.includes('${{')));
const secret = steps.filter(s => JSON.stringify(s).includes('secrets.')).map(s => s.name);
check('W4 비밀값은 토큰 확인 · 내보내기 · 적용에만(게임을 재생하는 단계에는 없음)', secret.length === 3 && /^token/.test(secret[0]) && /^export/.test(secret[1]) && secret[2] === 'apply' && !JSON.stringify(y.jobs.verify.env).includes('secrets.'), secret);
check('W5 적용 단계는 apply 가 true 일 때만', named(/^apply$/).if === "github.event.inputs.apply == 'true'");
check('W6 checkout 은 main · 자격 증명 보존 안 함 · 아티팩트 올리기 없음', steps.some(s => /checkout/.test(s.uses || '') && s.with['persist-credentials'] === false && s.with.ref === 'main') && !steps.some(s => /upload-artifact/.test(s.uses || '')));
(async () => {
  const { applyAll } = require('../lt_r2/hall_verify'), sent = [];
  globalThis.fetch = async (u, i) => { const b = JSON.parse(i.body); sent.push([String(u), i.headers.authorization, b.pid, b.action]); return { ok: b.pid !== 'bad', status: 500 }; };
  const failed = await applyAll([{ pid: 'a', actions: ['verify_ok', 'name_ok'] }, { pid: 'bad', actions: ['verify_ok', 'name_ok'] }, { pid: 'e', actions: [] }, { pid: 'r', actions: ['remove'] }], 'https://h.example', 'tok');
  check('W7 결정 순서대로 적용 · 실패하면 그 기록의 다음 결정은 보내지 않음 · 결정 없는 기록은 요청 0', failed === 1 && sent.map(x => x[2] + ':' + x[3]).join() === 'a:verify_ok,a:name_ok,bad:verify_ok,r:remove' && sent.every(x => x[0] === 'https://h.example/api/admin/hf/decide' && x[1] === 'Bearer tok'), sent);
  console.log(`결과: ${pass}/${pass + fail} 통과`); process.exit(fail ? 1 : 0);
})();
