// P3/N1 묶음 3 · 4 — ChatGPT 1차 QA(2026-12-04, 1차 반려) 반영 시험. 실제 시뮬레이터 하네스(test_runner.js)를 관문 켠 임시 사본으로 돌린다.
// H1(차단 1): ares_mobilization 선봉의 부상으로 사망하지 않고 생애가 계속되는지. H2(수정 1): C6 고용 종료가 실제 생애에서 일어나는 건수 · 전후 · 직업 등과의 독립.
// 표기: [실제 진행 · 시뮬레이터 하네스] 생애는 실제로 진행한다. 다만 H1 은 발생을 늘리고 피해를 확정하려고 **사본의 사건 데이터를 바꾼다(합성 데이터)**:
//       선봉 인연도 조건 50 → 0, 선봉 성공 효과도 실패와 같은 hp −25. hp 하한(26)은 그대로 둔다. 대조 변이(하한 제거 · 피해 −100)로 검출력도 확인한다.
//       H2 는 게임 데이터를 바꾸지 않는다(관문 employEnd 만 켬). 같은 시드의 관문 끔/켬 두 실행을 생애별로 대조한다(고용 종료는 난수를 쓰지 않음).
// 생애별 기록의 사인 · 고용처 · 고용 종료 건수는 test_runner 의 SIM_LIFE_DUMP_EXTRA=1(시험 전용, 기본 출력 불변)로 얻는다.
// 사용: node tests/p3n1_harness_test.js — 실패 1건 이상이면 종료 코드 1.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const { makeReporter } = require('./lib_f1_ctx.js');
const R = makeReporter(); const { check } = R;
const J = v => JSON.stringify(v);
const repo = path.join(__dirname, '..');
const root = path.resolve(process.env.F1_GAME_ROOT || repo);
// 관문 줄은 게임 폴더의 현재 줄을 읽는다(2026-12-04 활성화 뒤 기본값 모두 켬). 끈 대조는 gateLine([]) 로 치환한다.
const GATE_LINE = (() => { const m = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(/const P3N1_GATES = \{[^}]*\};/g) || []; if (m.length !== 1) throw new Error('관문 줄 1회 일치 아님: ' + m.length); return m[0]; })();
const gateLine = on => 'const P3N1_GATES = { ' + ['regionFilter', 'localTavern', 'lostChildLocal', 'rakia', 'employEnd'].map(k => `${k}: ${on.includes(k)}`).join(', ') + ' };';
const OK_F = "ok: { text: '맨 앞에서 적진을 무너뜨리고 돌아왔다.', fx: { power: 5, feat: 1 } }", OK_N = "ok: { text: '맨 앞에서 버텨 내고 살아 돌아왔다.', fx: { power: 5 } }";
const H1_OK_F = "ok: { text: '[합성] 선봉 피해(팔나판).', fx: { hp: -25 } }", H1_OK_N = "ok: { text: '[합성] 선봉 피해(비팔나판).', fx: { hp: -25 } }";
const FAIL_TXT = '격전 속에서 크게 다쳤다.';

function makeCopy(patches) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p3n1h-'));
  for (const f of ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => fs.existsSync(path.join(root, x)))]) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  for (const f of ['tests', 'test_runner.js']) fs.cpSync(path.join(repo, f), path.join(dir, f), { recursive: true });
  for (const [file, from, to, n = 1] of patches) {
    const p = path.join(dir, file), s = fs.readFileSync(p, 'utf8'), c = s.split(from).length - 1;
    if (c !== n) throw new Error(`patch ${file} 일치 ${c}회(기대 ${n}): ${from.slice(0, 60)}`);
    fs.writeFileSync(p, s.split(from).join(to));
  }
  return dir;
}
const runLives = (dir, seed, runs) => new Promise((res, rej) => {
  const dump = path.join(dir, `dump_${seed}.json`);
  const p = spawn(process.execPath, [path.join(dir, 'test_runner.js')], { env: { ...process.env, SIM_RUNS: String(runs), SIM_SEED: String(seed), SIM_LIFE_DUMP: dump, SIM_LIFE_DUMP_EXTRA: '1', FORCE_COLOR: '0' } });
  let o = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d);
  p.on('close', code => { try { const line = k => ((o.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')) || [])[1] || '').trim(); res({ code, inv: line('allInvariantsPassed'), exc: line('runtimeExceptions'), invFail: line('invariantFailures'), never: line('neverFiredEvents'), lives: JSON.parse(fs.readFileSync(dump, 'utf8')) }); } catch (e) { rej(e); } });
});

(async () => {
  const dirs = [];
  try {
    // ── H1: 선봉 부상으로 사망하지 않음(하한 유지) · 대조 변이 ──
    const h1Patches = [['script.js', GATE_LINE, gateLine(['rakia'])], ['events.js', 'min: { bond: 50, hp: 26 }', 'min: { bond: 0, hp: 26 }', 2], ['events.js', OK_F, H1_OK_F], ['events.js', OK_N, H1_OK_N]];
    const ctlPatches = [['script.js', GATE_LINE, gateLine(['rakia'])], ['events.js', 'min: { bond: 50, hp: 26 }', 'min: { bond: 0 }', 2], ['events.js', OK_F, H1_OK_F.replace('-25', '-100')], ['events.js', OK_N, H1_OK_N.replace('-25', '-100')],
      ['events.js', "fail: { text: '격전 속에서 크게 다쳤다.', fx: { hp: -25 } }", "fail: { text: '격전 속에서 크게 다쳤다.', fx: { hp: -100 } }", 2]];
    const h1 = makeCopy(h1Patches), ctl = makeCopy(ctlPatches); dirs.push(h1, ctl);
    const seeds = [777, 20261104], N = 1500;
    const [a1, a2, c1, c2] = await Promise.all([runLives(h1, seeds[0], N), runLives(h1, seeds[1], N), runLives(ctl, seeds[0], N), runLives(ctl, seeds[1], N)]);
    const isVanguardDeath = l => typeof l.cause === 'string' && (l.cause.startsWith('[합성] 선봉 피해') || l.cause.startsWith(FAIL_TXT));
    for (const [seed, r] of [[seeds[0], a1], [seeds[1], a2]]) {
      const withEv = r.lives.filter(l => l.ev.includes('ares_mobilization'));
      check(`H1-1 seed ${seed}: 종료 0 · 예외 0 · 불변식 통과`, r.code === 0 && r.exc === '0' && r.inv === 'true', [r.code, r.exc, r.invFail]);
      check(`H1-2 seed ${seed}: ares_mobilization 발생 생애 ≥ 20(실제 진행 표본)`, withEv.length >= 20, withEv.length);
      check(`H1-3 seed ${seed}: 선봉 피해(hp −25)로 끝난 생애 0(하한 hp 26 · 팔나/비팔나 모두)`, r.lives.filter(isVanguardDeath).length === 0, r.lives.filter(isVanguardDeath).map(l => [l.i, l.cause]).slice(0, 3));
      check(`H1-4 seed ${seed}: 동원을 겪은 생애가 그 뒤에도 이어짐(마지막 사건이 동원인 생애의 사인이 선봉 피해가 아님 · 동원 뒤 사건이 이어진 생애 다수)`,
        withEv.filter(l => l.ev.lastIndexOf('ares_mobilization') < l.ev.length - 1).length >= Math.floor(withEv.length * 0.8), [withEv.length, withEv.filter(l => l.ev.lastIndexOf('ares_mobilization') < l.ev.length - 1).length]);
    }
    const ctlDeaths = c1.lives.concat(c2.lives).filter(isVanguardDeath).length;
    check('H1-5 대조 변이(하한 제거 · 피해 −100): 선봉 피해로 끝난 생애 > 0(이 시험이 사망을 잡아낼 수 있음)', ctlDeaths > 0, ctlDeaths);
    console.log('INFO H1 ' + J({ events: [a1, a2].map(r => r.lives.filter(l => l.ev.includes('ares_mobilization')).length), controlDeaths: ctlDeaths }));

    // ── H2: C6 고용 종료 — 같은 시드 관문 끔(A) / employEnd 켬(B) 생애별 대조 ──
    const off = makeCopy([['script.js', GATE_LINE, gateLine([])]]), on = makeCopy([['script.js', GATE_LINE, gateLine(['employEnd'])]]); dirs.push(off, on);
    let quits = 0, changed = 0, mism = [], noEmpAfter = 0, stillEmp = [], quitWithoutEmp = 0;
    for (const seed of seeds) {
      const [A, B] = await Promise.all([runLives(off, seed, N), runLives(on, seed, N)]);
      check(`H2-1 seed ${seed}: 두 실행 모두 종료 0 · 예외 0 · 불변식 통과`, A.code === 0 && B.code === 0 && A.inv === 'true' && B.inv === 'true' && A.exc === '0' && B.exc === '0', [A.invFail, B.invFail]);
      for (let i = 0; i < A.lives.length; i++) {
        const a = A.lives[i], b = B.lives[i];
        const same = ['d', 'job', 'fam', 'falna', 'familia', 'falnaState', 'partner', 'cause', 'age', 'pf', 'sup'].every(k => J(a[k]) === J(b[k])) && J(a.ev) === J(b.ev);
        if (!same) mism.push(i);
        if (a.quitC6 !== 0) quitWithoutEmp++;
        quits += b.quitC6;
        if (b.quitC6 > 0) { if (b.employer === null) noEmpAfter++; else stillEmp.push([seed, i, b.employer]); }
        if (a.employer !== b.employer) changed++;
        if (b.quitAll - a.quitAll !== b.quitC6) mism.push('quitAll:' + i);
      }
    }
    check('H2-2 관문 끔: C6 문구("…의 일을 그만두었다.") 0건', quitWithoutEmp === 0, quitWithoutEmp);
    check('H2-3 관문 켬: 실제 생애에서 고용 종료 ≥ 1건(발생 건수)', quits >= 1, quits);
    check('H2-4 관문 켬: 고용 종료가 있었던 생애의 최종 고용처 모두 null(종료 뒤 다시 고용되는 경로가 생기면 이 단언을 다시 본다)', stillEmp.length === 0, stillEmp.slice(0, 5));
    check('H2-5 직업 · 소속 · 팔나 · 연애 · 사인 · 사건 순서 · lifeDigest 입력이 생애별로 모두 같음(고용처만 다름, 난수 흐름 불변)', mism.length === 0, mism.slice(0, 5));
    check('H2-6 최종 고용처가 달라진 생애 수 ≥ 1 이고 고용 종료 생애 수 이하', changed >= 1 && changed <= quits, [changed, quits]);
    console.log('INFO H2 ' + J({ lives: seeds.length * N, quits, employerChangedLives: changed, endedUnemployed: noEmpAfter, reEmployed: stillEmp.length }));
  } catch (e) { check('실행 오류', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  finally { for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); }
  R.finish('p3n1_harness_test');
})();
