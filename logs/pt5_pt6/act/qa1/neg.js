// PT5-3 보강(ChatGPT 활성화 QA1 수정 1) 음성 확인. 임시 사본에서만 바꾸고 디스크의 게임 · 시험 파일은 그대로 둔다.
// 사용: node logs/pt5_pt6/act/qa1/neg.js — 다섯 가지가 모두 기대대로면 종료 코드 0. git 이력에 b63f542 가 있어야 한다(옛 시험과의 비교).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawn, execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..', '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pt5neg-'));
const NEW = fs.readFileSync(path.join(ROOT, 'tests/pt5_test.js'), 'utf8'), OLD = execFileSync('git', ['show', 'b63f542:tests/pt5_test.js'], { cwd: ROOT, encoding: 'utf8' });
const once = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('1회 일치 아님: ' + a); return s.replace(a, () => b); };
// 후보 2787 과 위업을 얻지 않는 시드 5 의 자리를 맞바꾸는 잘못된 목록: 달라진 생애 수는 그대로 11개
const SW_NEW = once(once(NEW, '2570, 2787]', '2570, 5]'), 'CTRL = [1, 2, 3, 4]', 'CTRL = [1, 2, 3, 2787]'), SW_OLD = once(OLD, '2570, 2787, 1, 2, 3, 4]', '2570, 5, 1, 2, 3, 2787]');
const CASES = [
  ['옛 시험: 후보와 대조가 뒤바뀐 목록을 못 잡음(지적 재현)', SW_OLD, s => s, 0, []],
  ['새 시험: 후보와 대조가 뒤바뀐 목록', SW_NEW, s => s, 1, ['PT5-3c', 'PT5-3d 후보 시드 5:', 'PT5-3e 대조 시드 2787:']],
  ['규칙이 중층만 막음', NEW, s => once(s, "places: Object.freeze(['upper', 'middle'])", "places: Object.freeze(['middle'])"), 1, ['PT5-3d 후보 시드 54:']],
  ['규칙이 Lv.5 부터 막음', NEW, s => once(s, 'minLevel: 4,', 'minLevel: 5,'), 1, ['PT5-3d 후보 시드 218:']],
  ['켠 판이 난수를 한 번 더 씀', NEW, s => once(s, 'if (PT5_GATES.easyFeat) {', 'if (PT5_GATES.easyFeat) { Math.random();'), 1, ['PT5-3c', 'PT5-3e 대조 시드 1:', 'PT5-3e 대조 시드 4:']],
];
Promise.all(CASES.map(([name, test, mut, code, want], i) => new Promise(res => {
  const d = path.join(TMP, String(i)); fs.mkdirSync(path.join(d, 'tests'), { recursive: true });
  for (const f of ['data.js', 'events.js', 'core']) fs.cpSync(path.join(ROOT, f), path.join(d, f), { recursive: true });
  for (const f of ['lib_f1_ctx.js', 'lib_pt56_gates.js']) fs.copyFileSync(path.join(ROOT, 'tests', f), path.join(d, 'tests', f));
  fs.writeFileSync(path.join(d, 'script.js'), mut(fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8'))); fs.writeFileSync(path.join(d, 'tests/pt5_test.js'), test);
  let o = ''; const p = spawn(process.execPath, [path.join(d, 'tests/pt5_test.js')], { env: { ...process.env, F1_GAME_ROOT: d } }); p.stdout.on('data', x => { o += x; }); p.stderr.on('data', x => { o += x; });
  p.on('close', c => { const fails = o.split('\n').filter(l => l.startsWith('FAIL')); const ok = c === code && want.every(w => fails.some(l => l.includes(w)));
    res({ ok, text: `${ok ? 'PASS' : 'FAIL'} ${name} — exit=${c}(기대 ${code}), 실패 줄 ${fails.length}\n` + fails.map(l => '    ' + l.slice(0, 190)).join('\n') }); });
}))).then(r => { console.log(`Node ${process.version}`); r.forEach(x => console.log(x.text)); const n = r.filter(x => x.ok).length; console.log(`RESULT: ${n === r.length ? 'PASS' : 'FAIL'} ${n}/${r.length} (pt5 QA1 neg)`); fs.rmSync(TMP, { recursive: true, force: true }); process.exitCode = n === r.length ? 0 : 1; });
