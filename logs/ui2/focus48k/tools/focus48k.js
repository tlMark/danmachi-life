// FK-1 초점별 48k 측정(2026-12-25, ChatGPT 1차 수정 1). 측정 사본에서만 돈다. 저장소의 게임 파일 · 기준선을 바꾸지 않는다.
// 사용: node logs/ui2/focus48k/tools/focus48k.js <변형> <출력 폴더> [구성(모드/시드,...)]   (환경: MAX_PARALLEL, SIM_RUNS 시험용)
// 변형
//   auto · old_auto            : 초점을 고르지 않음(FK-1 판 / 옛 판 main b474cd3). 표준 출력과 생애 해시가 기준선 0949957 과 같아야 한다
//   burn1 · burn2              : FK-1 판 자동. 12세 뒤 첫 추첨 직전에 난수만 1 · 2회 버린다(가중치 그대로 = 우연만 바뀐 비교군)
//   new_<초점>                 : FK-1 판. 12세부터 고를 수 있을 때마다 그 초점을 고르고 바꾸지 않음(실제 b2FocusValid · 초기화 코드를 그대로 지남, 가장 많이 쓰는 경우)
//   old_<초점>                 : 옛 판. 12세 뒤 처음 고를 수 있을 때 한 번 고르고 다시 고르지 않음(옛 규칙: 추첨 1번에만 쓰임).
//                                모험자는 길드 등록 뒤로 미룬다(등록이 남은 해의 추첨은 등록 사건으로 고정돼 초점이 아무 일도 하지 않음)
// 계측(난수 0): 추첨마다 최종 후보표에서 "초점 배율을 뺀 확률"과 "초점 배율을 넣은 확률"을 같은 상태에서 계산해 더한다
//   → 난수 흐름과 무관한 직접 효과. 실제로 뽑힌 사건 수 · 던전 사건 수(직업별)도 센다.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync, spawnSync, spawn } = require('child_process'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '../../../..'), OLD = 'b474cd3', BASE = 'logs/baseline_main_0949957/48k_SHA256SUMS.txt';
const FOCI = ['training', 'work', 'family', 'rest', 'dungeon'];
const [V, OUT, CFG] = process.argv.slice(2);
const ALL = ['auto', 'old_auto', 'burn1', 'burn2', ...FOCI.map(f => 'new_' + f), ...FOCI.map(f => 'old_' + f)];
if (!ALL.includes(V) || !OUT) { console.error('사용: focus48k.js <' + ALL.join('|') + '> <출력> [구성]'); process.exit(2); }
const MODES = ['physical', 'calendar', 'off', 'newborn_parent_familia'], SEEDS = ['20261104', '777', '314159', '8675309'];
const cfgs = CFG ? CFG.split(',') : MODES.flatMap(m => SEEDS.map(s => m + '/' + s));
const old = V.startsWith('old_'), focus = FOCI.find(f => V.endsWith('_' + f)) || null, burn = V === 'burn1' ? 1 : V === 'burn2' ? 2 : 0;
const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'fk48-')); fs.mkdirSync(OUT, { recursive: true });
execFileSync('bash', ['-c', `git -C "${ROOT}" archive ${old ? OLD : 'HEAD'} -- . ':!logs' ':!docs' ':!assets' | tar -x -C "${copy}"`], { stdio: 'inherit' });
const patch = (f, a, b) => { const p = path.join(copy, f), s = fs.readFileSync(p, 'utf8'); if (s.split(a).length !== 2) throw new Error(f + ' 1회 일치 아님: ' + a.slice(0, 60)); fs.writeFileSync(p, s.replace(a, () => b)); };
const srcSha = crypto.createHash('sha256').update(fs.readFileSync(path.join(copy, 'script.js'))).digest('hex');
patch('script.js', '        const yearCondSnaps = new Map();', '        fkSel(); const yearCondSnaps = new Map();');
const DRAW = "        const e = getRandomItemByWeight([...pool, { w: 5, none: true }], 'w'); b2FocusAfterDraw();";
patch('script.js', DRAW, "        const fkF = fkPre(pool); const e = getRandomItemByWeight([...pool, { w: 5, none: true }], 'w'); fkPost(e, fkF); b2FocusAfterDraw();");
fs.appendFileSync(path.join(copy, 'script.js'), `
// [측정 사본 전용] FK-1 초점 측정
var FK_CFG = ${JSON.stringify({ focus, once: old, burn })}, FK_LIST = ${JSON.stringify(FOCI)}, fkGen = null, fkM = null;
function fkLife() { if (fkGen !== lifeGen || !fkM) { fkGen = lifeGen; fkM = { draws: 0, act: 0, sel: 0, burned: false, ev: 0, tag: {}, dJob: {}, badD: 0, p0: {}, p1: {}, d0: 0, dF: {} }; for (const k of FK_LIST) { fkM.tag[k] = 0; fkM.p0[k] = 0; fkM.p1[k] = 0; fkM.dF[k] = 0; } } return fkM; }
function fkSel() {
    const M = fkLife(); if (S.age < B2_DATA.focusFrom) return;
    if (FK_CFG.burn && !M.burned) { M.burned = true; for (let i = 0; i < FK_CFG.burn; i++) Math.random(); }
    const F = FK_CFG.focus; if (!F || b2FocusUi === F || !b2FocusAllowed().includes(F) || (FK_CFG.once && (M.sel || (S.job === 'adventurer' && !S.done.includes(PT3G_DATA.id))))) return;
    b2FocusUi = F; b2FocusAge = S.age; M.sel++;   // 화면 선택 상자의 change 처리와 같은 두 값
}
function fkMul(tags, f) { return !f || !tags ? 1 : f === 'rest' ? (tags.has('dungeon') ? B2_DATA.focusRestDungeon : 1) : tags.has(f) ? B2_DATA.focusMul : 1; }
function fkPre(pool) {
    const M = fkLife(); if (S.age < B2_DATA.focusFrom) return null;
    const f = b2FocusNow(); M.draws++; if (f) M.act++;
    // 한 번 훑어 합을 만든다: T 전체, W[k] 초점 k 꼬리표, A 던전 사건(EVENT_AREA), X[k] 던전 사건 가운데 k 꼬리표
    let T = 5, A = 0; const W = {}, X = {}; for (const k of FK_LIST) W[k] = X[k] = 0;
    for (const r of pool) { const t = b2FocusCat.get(r.id), w = r.w / fkMul(t, f), d = (EVENT_AREA[r.id] || [])[0] === 'dungeon'; T += w; if (d) A += w; if (t) for (const k of t) { if (!(k in W)) continue; W[k] += w; if (d) X[k] += w; } }
    M.d0 += A / T;
    for (const k of FK_LIST) {
        const on = b2FocusAllowed().includes(k), key = k === 'rest' ? 'dungeon' : k, m = !on ? 0 : k === 'rest' ? B2_DATA.focusRestDungeon - 1 : B2_DATA.focusMul - 1, T1 = T + m * W[key];
        M.p0[k] += W[k] / T; M.p1[k] += W[k] * (1 + (k === 'rest' ? 0 : m)) / T1; M.dF[k] += (A + m * X[key]) / T1;
    }
    return f;
}
function fkPost(e, f) {
    const M = fkLife(); if (e.none) return;
    if (S.age >= B2_DATA.focusFrom) { M.ev++; const t = b2FocusCat.get(e.id); if (t) for (const k of FK_LIST) if (t.has(k)) M.tag[k]++; }
    if ((EVENT_AREA[e.id] || [])[0] === 'dungeon') { M.dJob[S.job] = (M.dJob[S.job] || 0) + 1; if (!(S.flags.includes('falna') && (S.job === 'adventurer' || (S.job === 'supporter' && S.familia)))) M.badD++; }
}
function fkTake() { const M = fkLife(); fkM = null; return Object.assign({ age: S.age, lv: S.level, mlv: S.maxLevel || S.level || 0, cause: S.cause }, M); }
`);
patch('test_runner.js', 'ev: currentLifeEvents.slice() });', 'ev: currentLifeEvents.slice(), fk: fkTake() });');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const base = new Map(fs.readFileSync(path.join(ROOT, BASE), 'utf8').trim().split('\n').map(l => { const [h, f] = l.trim().split(/\s+/); return [path.basename(f), h]; }));
function runOne(c) { return new Promise(res => {
    const [mode, seed] = c.split('/'), life = path.join(OUT, `life_${mode}_${seed}.json`);
    const env = { ...process.env, SIM_RUNS: process.env.SIM_RUNS || '3000', SIM_SEED: seed, SIM_HP_REGEN_MODE: mode === 'newborn_parent_familia' ? 'physical' : mode, SIM_LIFE_DUMP: life, FORCE_COLOR: '0' };
    if (mode === 'newborn_parent_familia') env.SIM_NEWBORN_MEMBERSHIP = '1';
    let so = ''; const p = spawn('node', [path.join(copy, 'test_runner.js')], { env }); p.stdout.on('data', d => so += d); p.stderr.on('data', d => so += d);
    p.on('close', code => {
        const tr = so + `\nexit=${code}\n`; fs.writeFileSync(path.join(OUT, `tr_${mode}_${seed}.log`), tr);
        const g = k => { const m = new RegExp('^' + k + ': (.*?) *$', 'm').exec(so); try { return JSON.parse(m[1]); } catch (_) { return m ? m[1] : null; } };
        const o = { v: V, c, exit: code };
        if (code === 0 && fs.existsSync(life)) {
            const L = JSON.parse(fs.readFileSync(life, 'utf8')); fs.unlinkSync(life);
            const plain = JSON.stringify(L.map(x => { const { fk, ...r } = x; return r; }));
            o.sameTr = sha(tr) === base.get(`tr_${mode}_${seed}.log`); o.sameLife = sha(plain) === base.get(`life_${mode}_${seed}.json`);
            o.n = L.length; o.inv = g('allInvariantsPassed'); o.invF = g('invariantFailures'); o.done = g('completed'); o.rt = g('runtimeExceptions'); o.guard = g('guardTrips'); o.death = g('deathCauses'); o.hpInv = g('hpInvariants');
            const sum = (f) => { let a = 0, b = 0; for (const x of L) { const y = +f(x) || 0; a += y; b += y * y; } return [+a.toFixed(4), +b.toFixed(4)]; };
            const M = o.m = { age: sum(x => x.fk.age), falna: sum(x => x.falna), adv: sum(x => x.ev && Object.keys(x.fk.dJob).length > 0), draws: sum(x => x.fk.draws), act: sum(x => x.fk.act), sel: sum(x => x.fk.sel), ev: sum(x => x.fk.ev), badD: sum(x => x.fk.badD), dun: sum(x => Object.values(x.fk.dJob).reduce((a, b) => a + b, 0)), d0: sum(x => x.fk.d0) };
            for (let l = 1; l <= 9; l++) M['lv' + l] = sum(x => x.fk.mlv >= l);
            for (const k of FOCI) { M['tag_' + k] = sum(x => x.fk.tag[k]); M['p0_' + k] = sum(x => x.fk.p0[k]); M['p1_' + k] = sum(x => x.fk.p1[k]); M['dF_' + k] = sum(x => x.fk.dF[k]); }
            o.lv = {}; o.dJob = {}; o.cause = {}; for (const x of L) { o.lv[x.fk.lv] = (o.lv[x.fk.lv] || 0) + 1; for (const j in x.fk.dJob) o.dJob[j] = (o.dJob[j] || 0) + x.fk.dJob[j]; o.cause[x.fk.cause] = (o.cause[x.fk.cause] || 0) + 1; }
            o.cause = Object.fromEntries(Object.entries(o.cause).sort((a, b) => b[1] - a[1]).slice(0, 25));
        } else o.tail = so.slice(-600);
        console.log('FK48 ' + JSON.stringify(o)); res(o);
    });
}); }
(async () => {
    console.log(`변형 ${V} · 게임 ${old ? OLD : execFileSync('git', ['-C', ROOT, 'rev-parse', '--short', 'HEAD']).toString().trim()} · 원본 script.js SHA-256 ${srcSha} · node ${process.version} · ${new Date().toISOString()}`);
    const q = cfgs.slice(), rs = []; await Promise.all(Array.from({ length: +process.env.MAX_PARALLEL || 4 }, async () => { while (q.length) rs.push(await runOne(q.shift())); }));
    let bad = rs.filter(r => r.exit !== 0 || r.inv !== true || (r.m && r.m.badD[0] !== 0)); if (V.endsWith('auto') && !process.env.SIM_RUNS) bad = bad.concat(rs.filter(r => !r.sameTr || !r.sameLife));
    fs.rmSync(copy, { recursive: true, force: true });
    console.log(`판정 ${V}: ${rs.length}구성 · 문제 ${bad.length}`); process.exit(bad.length ? 1 : 0);
})();
