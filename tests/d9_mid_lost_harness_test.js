// F1D4A D-9 ChatGPT 1차 QA(D-9 QA1 · P6) 수정 F-1 — conversion_1y_mid_lost 가 실제 하네스(test_runner.js) 실패(exit 1)로 이어지는지 실행 시험.
// CY-L2(conversion_1y_late)와 같은 방식: 저장소를 임시 사본으로 복사하고, 사본에서만 치환한 뒤 test_runner.js 로 실제 생애를 진행한다.
// 표기: [실제 진행 · 무변이 사본] 게임 코드 그대로 · [실제 진행 · 변이 사본] 아래 치환 1곳(시험용, 게임 코드 아님). 결과는 판정용이며 통계로 쓰지 않는다.
// 변이(합성 경로): 신의 송환 재수여(applyGodReturn 'regrant')를 completeConversion(스스로 기록 · 기준 재설정) 대신
//   팔나 표지 복구 → rollFamilia(후보, 'legacy_rebind')(안쪽 범위 — 개종이 중간 관찰에만 남음) → apply({ dropFamilia: true })(같은 바깥 범위에서 탈퇴)로 바꾼다.
//   → 바깥 범위 시작 · 끝(sealed → unbound, holder null)만 기록되고 중간 개종(→ 후보 신)이 기록에서 빠진다 = 보고서 §2 의 한계 상황을 실제 생애에서 만든다.
//   기록 모델 · 게임 코드 변경 없음(치환은 임시 사본에만).
// 사용: node tests/d9_mid_lost_harness_test.js [--log 파일] — 실패 1건 이상이면 종료 코드 1. SIM_RUNS(기본 400) · SIM_SEED(기본 20261104).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const { makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check, test } = R;
const ROOT = path.resolve(__dirname, '..');
const RUNS = process.env.MID_LOST_RUNS || '400', SEED = process.env.MID_LOST_SEED || '20261104';
const MUT_FROM = "    if (!cand || !completeConversion(cand.id, 'god_returned')) { syncInvariantLog.push({ kind: 'god_return_regrant_failed', at: S.age, candidate: cand ? cand.id : null }); return false; }\n";
const MUT_TO = "    if (!cand) return false; S.flags.push('falna'); rollFamilia(cand.id, 'legacy_rebind'); apply({ dropFamilia: true }); S.pendingRelocationOffer = null; return true;   // [변이 사본 전용] mid_lost 유발(이주 제안은 탈퇴와 함께 지워 P4 검사와 섞이지 않게)\n";
// 대조 변이: 같은 경로 + 범위 끝 누락 진단 1줄만 끔 → exit 0 이면 변이 사본의 exit 1 이 mid_lost 때문임을 보인다.
const CTRL_FROM = "if (post.lastAge !== midPre.lastAge || post.lastHolder !== midPre.lastHolder) syncInvariantLog.push(";
const CTRL_TO = "if (false && (post.lastAge !== midPre.lastAge || post.lastHolder !== midPre.lastHolder)) syncInvariantLog.push(";
const lines = [];
const log = s => { lines.push(s); console.log('LOG  ' + s); };

function run(mutate, control) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'd9midlost-'));
  for (const rel of ['data.js', 'events.js', 'script.js', 'core', 'test_runner.js', 'index.html', 'style.css', 'tests/lib']) {
    if (fs.existsSync(path.join(ROOT, rel))) { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.cpSync(path.join(ROOT, rel), path.join(d, rel), { recursive: true }); }
  }
  if (mutate) {
    const f = path.join(d, 'script.js'); const src = fs.readFileSync(f, 'utf8');
    if (src.split(MUT_FROM).length !== 2) throw new Error('변이 대상 1회 아님');
    let out2 = src.replace(MUT_FROM, () => MUT_TO);
    if (control) { if (out2.split(CTRL_FROM).length !== 2) throw new Error('대조 변이 대상 1회 아님'); out2 = out2.replace(CTRL_FROM, () => CTRL_TO); }
    fs.writeFileSync(f, out2);
  }
  const cmd = `SIM_RUNS=${RUNS} SIM_SEED=${SEED} node ${path.join(d, 'test_runner.js')} (cwd=${d})`;
  const t0 = Date.now();
  const r = spawnSync('node', [path.join(d, 'test_runner.js')], { cwd: d, encoding: 'utf8', env: { ...process.env, SIM_RUNS: RUNS, SIM_SEED: SEED }, maxBuffer: 256 << 20 });
  fs.rmSync(d, { recursive: true, force: true });
  const out = r.stdout || '';
  const inv = (out.match(/invariantFailures: (.*)/) || [])[1] || '';
  const completed = (out.match(/completed[^0-9]*(\d+)/) || [])[1] || null;
  const res = { kind: control ? 'control' : mutate ? 'mutant' : 'clean', cmd, status: r.status, signal: r.signal, seconds: ((Date.now() - t0) / 1000).toFixed(1), completed,
    midLost: (inv.match(/sync:conversion_1y_mid_lost/g) || []).length, late: (inv.match(/sync:conversion_1y_late/g) || []).length,
    invKinds: [...new Set((inv.match(/[a-z0-9_]+:[a-z0-9_]+/gi) || []))].slice(0, 12), invHead: inv.slice(0, 300) };
  log(`${res.kind}: ${cmd}`);
  log(`${res.kind}: exit=${res.status} signal=${res.signal} completed=${completed} seconds=${res.seconds} midLost=${res.midLost} late=${res.late} invKinds=${JSON.stringify(res.invKinds)}`);
  return res;
}

log(`ENV node=${process.version} platform=${process.platform} ${os.release()} lives=${RUNS} seed=${SEED} start=${new Date().toISOString()}`);
log(`MUTATION script.js applyGodReturn: ${JSON.stringify(MUT_FROM.trim())} → ${JSON.stringify(MUT_TO.trim())}`);
log(`CONTROL  mutant + script.js syncAtScopeEnd: ${JSON.stringify(CTRL_FROM)} → ${JSON.stringify(CTRL_TO)}`);
test('CY-L3 [실제 진행] conversion_1y_mid_lost → test_runner exit 1 · invariantFailures 에 sync:conversion_1y_mid_lost', () => {
  const base = run(false), mut = run(true), ctl = run(true, true);
  check(`CY-L3a 무변이 사본 ${RUNS}생애: exit 0 · completed ${RUNS} · mid_lost 0 · late 0`, base.status === 0 && base.completed === RUNS && base.midLost === 0 && base.late === 0, base);
  check(`CY-L3b 변이 사본 ${RUNS}생애: exit 1 · invariantFailures 에 sync:conversion_1y_mid_lost ≥ 1`, mut.status === 1 && mut.midLost > 0, mut);
  check('CY-L3c 변이 사본의 불변식 실패는 sync:conversion_1y_mid_lost 뿐(late · P4 등 다른 실패와 섞이지 않음)', mut.late === 0 && mut.invKinds.length === 1 && mut.invKinds[0] === 'sync:conversion_1y_mid_lost', mut);
  check(`CY-L3d 대조 변이(같은 경로 · 누락 진단만 끔) ${RUNS}생애: exit 0 · invariantFailures 없음 → CY-L3b 의 exit 1 은 mid_lost 때문`, ctl.status === 0 && ctl.completed === RUNS && ctl.invKinds.length === 0, ctl);
});
log(`end=${new Date().toISOString()}`);
R.finish('d9_mid_lost_harness_test');
const li = process.argv.indexOf('--log');
if (li > 0 && process.argv[li + 1]) fs.writeFileSync(process.argv[li + 1], lines.join('\n') + '\n');
