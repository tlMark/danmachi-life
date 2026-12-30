// lt-snapshot 워크플로 보안 시험(2026-12-24 ChatGPT LT-R3/R4 1차 차단 1 — 셸 명령 주입 · 비밀값 범위 · 자격 증명 보존).
// 정적: YAML 을 읽어(python3 PyYAML → JSON) run 본문에 ${{ }} 가 하나도 없는지, LT_ADMIN_TOKEN 이 job 전체 env 가 아니라 토큰 확인 · 내보내기 단계에만 있는지,
//       checkout 이 persist-credentials: false 인지, 규칙판 검사 단계가 내보내기보다 앞인지, 예약(schedule) · push 트리거가 없는지 본다.
// 동적: 워크플로의 '규칙판 검사' 단계 run 본문을 그대로 bash 로 돌린다(입력은 env 로만). 따옴표 · 명령 치환 · 백틱 · 세미콜론 · 개행 · 파이프 · 경로 등
//       악성 입력마다 ① exit≠0 ② 표식 파일이 생기지 않음(명령 미실행) ③ GITHUB_OUTPUT 에 아무것도 안 씀 ④ 로그에 입력 원문이 안 찍힘을 확인한다.
//       정상 입력(빈 값 · 허용 규칙판)은 통과하고 rs=<값> 한 줄만 쓴다. 형식은 맞지만 허용 목록 밖이면 거부.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const WF = path.join(ROOT, '.github', 'workflows', 'lt-snapshot.yml');
let pass = 0, fail = 0;
const check = (name, ok, info) => { if (ok) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + (info !== undefined ? ' — ' + JSON.stringify(info) : '')); } };
console.log('ENV ' + JSON.stringify({ node: process.version, os: process.platform, bash: cp.execSync('bash --version').toString().split('\n')[0] }));

const y = JSON.parse(cp.execFileSync('python3', ['-c', 'import sys,json,yaml; print(json.dumps(yaml.safe_load(open(sys.argv[1], encoding="utf-8"))))', WF]).toString());
const on = y.on || y[true];   // PyYAML 은 on 을 true 로 읽는다
const job = y.jobs.snapshot, steps = job.steps;
check('S1 트리거는 workflow_dispatch 만(예약 · push · pull_request 없음)', on && Object.keys(on).length === 1 && on.workflow_dispatch, Object.keys(on || {}));
const runs = steps.filter(s => s.run);
const inj = runs.filter(s => /\$\{\{/.test(s.run)).map(s => s.name);
check('S2 run 본문에 ${{ }} 끼워 넣기 0(입력 · 단계 출력 · 저장소 이름 모두 env 로만)', inj.length === 0, inj);
check('S3 job 전체 env 에 LT_ADMIN_TOKEN 없음', !(job.env && 'LT_ADMIN_TOKEN' in job.env), job.env);
const tokSteps = steps.filter(s => s.env && Object.values(s.env).some(v => /secrets\.LT_ADMIN_TOKEN/.test(String(v)))).map(s => s.name);
check('S4 LT_ADMIN_TOKEN 은 토큰 확인 · 내보내기 두 단계에만', tokSteps.length === 2 && /token check/.test(tokSteps[0]) && /^export/.test(tokSteps[1]), tokSteps);
const co = steps.find(s => /actions\/checkout/.test(s.uses || ''));
check('S5 checkout persist-credentials: false', co && co.with && co.with['persist-credentials'] === false, co && co.with);
const idx = n => steps.findIndex(s => n.test(s.name || ''));
check('S6 규칙판 검사 단계가 내보내기 · 검증 · 집계보다 앞', idx(/^ruleset check/) >= 0 && idx(/^ruleset check/) < idx(/^export/) && idx(/^export/) < idx(/^verify/) && idx(/^verify/) < idx(/^aggregate/));
const rsStep = steps[idx(/^ruleset check/)];
check('S7 규칙판 입력은 env LT_RULESET_IN 으로만 전달', rsStep && rsStep.env && /github\.event\.inputs\.ruleset/.test(rsStep.env.LT_RULESET_IN) && !/inputs/.test(rsStep.run), rsStep);
const prStep = steps[idx(/^open PR/)];
check('S8 PR 단계 push 는 그 단계 env 의 GH_TOKEN 으로만(체크아웃 자격 증명 재사용 없음) · 업로드(upload-artifact) 단계 0', prStep && prStep.env && /github\.token/.test(prStep.env.GH_TOKEN) && /extraheader/.test(prStep.run) && !steps.some(s => /upload-artifact/.test(s.uses || '')));
check('S9 permissions 는 contents · pull-requests 쓰기만', JSON.stringify(y.permissions) === JSON.stringify({ contents: 'write', 'pull-requests': 'write' }), y.permissions);

// 동적: 규칙판 검사 단계 run 본문을 GitHub 와 같은 방식(bash -e 스크립트 파일)으로 실행
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ltwf-'));
const script = path.join(TMP, 'step.sh'); fs.writeFileSync(script, rsStep.run);
const CANARY = path.join(TMP, 'PWNED');
const runStep = (val) => { const out = path.join(TMP, 'gh_output'); fs.writeFileSync(out, ''); if (fs.existsSync(CANARY)) fs.unlinkSync(CANARY);
  const r = cp.spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', script], { cwd: ROOT, env: { PATH: process.env.PATH, HOME: process.env.HOME, GITHUB_OUTPUT: out, LT_RULESET_IN: val }, encoding: 'utf8' });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, output: fs.readFileSync(out, 'utf8'), pwned: fs.existsSync(CANARY) }; };
const cur = (/ruleset: '([0-9a-f]+)'/.exec(fs.readFileSync(path.join(ROOT, 'lt_collect.js'), 'utf8')) || [])[1];
{ const r = runStep(''); check('D1 빈 입력 → lt_collect.js 규칙판으로 통과 · rs= 한 줄', r.code === 0 && r.output === 'rs=' + cur + '\n', r); }
{ const r = runStep(cur); check('D2 허용 규칙판(' + cur + ') → 통과', r.code === 0 && r.output === 'rs=' + cur + '\n', r); }
{ const r = runStep('9a39927'); check('D3 형식은 맞지만 허용 목록 밖(9a39927) → 거부 · 출력 없음', r.code !== 0 && r.output === '', { code: r.code, out: r.output }); }   // 2026-12-25 규칙판이 0949957 로 바뀌어 예시를 9a39927(쓰지 않는 옛 기준선)로(의도적 시험 변경)
const C = CANARY;
const evil = [
  ['큰따옴표 닫고 명령', `602675e"; touch ${C}; echo "`],
  ['작은따옴표', `602675e'; touch ${C}; '`],
  ['명령 치환 $()', `$(touch ${C})`],
  ['백틱', '`touch ' + C + '`'],
  ['세미콜론', `602675e; touch ${C}`],
  ['개행', `602675e\ntouch ${C}`],
  ['개행 + GITHUB_OUTPUT 주입', `602675e\nrs=evil`],
  ['파이프', `602675e | touch ${C}`],
  ['&&', `602675e && touch ${C}`],
  ['변수 확장', '${HOME}'],
  ['경로 탈출', '../../etc/passwd'],
  ['워크플로 명령 주입', '::set-output name=rs::evil'],
  ['대문자 16진', '602675E'],
  ['너무 김(41자)', 'a'.repeat(41)],
  ['앞뒤 공백', ' 602675e '],
];
for (const [name, v] of evil) {
  const r = runStep(v);
  check(`E ${name} → 거부 · 명령 미실행 · 출력 없음 · 로그에 원문 없음`, r.code !== 0 && !r.pwned && r.output === '' && !(r.stdout + r.stderr).includes(v), { code: r.code, pwned: r.pwned, out: r.output, log: (r.stdout + r.stderr).slice(0, 120) });
}
// 모듈 단위
const { checkRuleset } = require(path.join(ROOT, 'lt_r3', 'ruleset_check.js'));
check('M checkRuleset: 비문자 · null 은 기본값, 배열 · 객체는 형식 거부', checkRuleset(null, ROOT).ok && !checkRuleset(['602675e', 'x'], ROOT).ok && !checkRuleset({}, ROOT).ok);
fs.rmSync(TMP, { recursive: true, force: true });
console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${pass}/${pass + fail} (lt_snapshot_wf_test)`);
process.exit(fail ? 1 : 0);
