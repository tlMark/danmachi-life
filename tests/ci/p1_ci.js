#!/usr/bin/env node
// p1_verify 분할 · 선택 실행 도우미(CI 전용, 2026-12-21 루카 요청 "1시간 안 · 바뀐 것과 관련된 시험만"). 게임 코드 · 기준 파일을 바꾸지 않는다.
//
// 사용:
//   node tests/ci/p1_ci.js steps                         p1_verify.sh 의 등록 항목 목록
//   node tests/ci/p1_ci.js deps [항목]                   항목별 의존 파일(디버그용)
//   node tests/ci/p1_ci.js select <파일 목록 파일>        바뀐 파일 → 고를 항목. 출력(JSON): { mode: all|some|none, steps, reasons, run48k }
//   node tests/ci/p1_ci.js plan <select JSON> [최대 작업 수]   고른 항목 → 분할 작업 matrix(JSON)
//   node tests/ci/p1_ci.js merge <작업 출력 폴더들의 부모> <select JSON> <기준선 failed_steps.txt>
//                                                         분할 작업 결과를 합쳐 판정(종료 코드 0 = 기준선 실패 목록과 같음 · 빠진 항목 없음)
//
// 선택 규칙(보수적): 게임 파일(script.js · data.js · events.js · core/ · test_runner.js) · 검증 틀(p1_verify.sh · tests/lib/verify_run.sh)이 바뀌면 전체.
// 그 밖의 파일은 그 파일을 (직접 또는 다른 시험 파일을 거쳐) 읽는 항목만 고른다. 어느 항목도 읽지 않는 파일(문서 등)만 바뀌면 고를 항목이 없다.
// 판단할 수 없는 경우(목록 읽기 실패 등)는 전체로 간다.
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const P1 = path.join(ROOT, 'tests', 'p1_verify.sh');
const TIMES = path.join(__dirname, 'p1_step_times.json');

// 바뀌면 전체를 돌리는 파일(모든 시험이 게임 코드를 불러오거나 검증 틀 자체)
const FULL_TRIGGERS = [/^script\.js$/, /^data\.js$/, /^events\.js$/, /^core\//, /^test_runner\.js$/, /^tests\/p1_verify\.sh$/, /^tests\/lib\/verify_run\.sh$/];
// 화면 파일: 브라우저 시험 · Chromium 비교(40~42) 전부 + 이 파일을 읽는 항목
const SCREEN_FILES = [/^index\.html$/, /^style\.css$/, /^av\.js$/, /^assets\//];   // av.js · assets/ 는 index.html 의 불러오기 줄로 모든 브라우저 시험에 실린다(2026-12-23 소재 연결, 파일 이름으로는 따라갈 수 없음)
// 48k(깨끗한 사본) 를 다시 돌려야 하는 파일
const RUN48K_TRIGGERS = [/^script\.js$/, /^data\.js$/, /^events\.js$/, /^core\//, /^test_runner\.js$/, /^logs\/v178_f1\/tools\//, /^tests\/ci\/run48k_part\.js$/];

// 의존을 따라가지 않는 파일: 등록부(p1_verify.sh 는 모든 시험 이름을 적고 있어 따라가면 전부가 됨) · 이 도구 자신
const NO_FOLLOW = /^tests\/(p1_verify\.sh|ci\/)/;

const CMP_CONFIGS = {
    '40_cmp_physical': ['physical/20261104', 'physical/777', 'physical/314159', 'physical/8675309'],
    '41_cmp_off': ['off/20261104', 'off/777', 'off/314159', 'off/8675309'],
    '42_cmp_cal_newborn': ['calendar/20261104', 'newborn_parent_familia/20261104'],
};

const readP1 = () => fs.readFileSync(P1, 'utf8');

function allSteps(src = readP1()) {
    const m = src.match(/^P1_ALL_STEPS=\(([\s\S]*?)\)\s*$/m);
    if (!m) throw new Error('P1_ALL_STEPS 를 찾지 못함');
    return m[1].replace(/\\\n/g, ' ').split(/\s+/).filter(Boolean);
}

// 항목별 명령 텍스트(함수 본문 포함)
function stepTexts(src = readP1()) {
    const steps = allSteps(src);
    const funcs = {};
    const lines = src.split('\n');
    for (let i = 0; i < lines.length; i++) {
        const fm = lines[i].match(/^([a-z0-9_]+)\(\) \{(.*)$/);
        if (!fm) continue;
        let body = fm[2];
        if (!/\}\s*(#.*)?$/.test(fm[2]) || /^\s*(#.*)?$/.test(fm[2])) { for (let j = i + 1; j < lines.length && !/^\}/.test(lines[j]); j++) body += '\n' + lines[j]; }
        funcs[fm[1]] = body;
    }
    const vars = {};
    for (const l of lines) { const vm = l.match(/^([A-Z0-9_]+)=(logs\/[^\s#]+)/); if (vm) vars[vm[1]] = vm[2]; }
    const texts = {};
    const add = (n, t) => { texts[n] = (texts[n] || '') + '\n' + t; };
    // run <이름> <명령> (줄 안의 ; 로 나뉜 여러 run 포함)
    for (const l of lines) {
        if (/^\s*#/.test(l)) continue;
        const re = /(?:^|[;\s])run ([0-9A-Za-z_]+) ([^;\n]*)/g; let m;
        while ((m = re.exec(l))) add(m[1], m[2]);
    }
    // regress9: run 10_$t node tests/$t.js
    if (funcs.regress9) { const lm = funcs.regress9.match(/for t in ([^;]*);/); if (lm) for (const t of lm[1].trim().split(/\s+/)) add('10_' + t, `node tests/${t}.js`); }
    for (const n of steps) {
        let t = texts[n] || '';
        const first = t.trim().split(/\s+/)[0];
        if (funcs[first]) t += '\n' + funcs[first];
        t = t.replace(/\$\{?([A-Z0-9_]+)\}?/g, (a, v) => vars[v] || a);
        texts[n] = t;
    }
    return { steps, texts };
}

let gitFilesMemo = null, stepDepsMemo = null;
function gitFiles() {
    if (gitFilesMemo) return gitFilesMemo;
    return gitFilesMemo = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(Boolean);
}

// 파일 f 의 텍스트가 참조하는 저장소 파일(경로 문자열 또는 tests/ · tests/lib/ 파일 이름). 과하게 잡는 쪽(안전)으로.
function makeRefFinder(files) {
    const testsJs = files.filter(f => /^tests\/(lib\/)?[^/]+\.(js|sh|json)$/.test(f));
    const byBase = new Map();
    for (const f of testsJs) { const b = path.basename(f).replace(/\.(js|sh|json)$/, ''); if (!byBase.has(b)) byBase.set(b, []); byBase.get(b).push(f); }
    const byFileName = new Map();
    for (const f of files) { const b = path.basename(f); if (!/\.[A-Za-z0-9]+$/.test(b) || b.length < 6) continue; if (!byFileName.has(b)) byFileName.set(b, []); byFileName.get(b).push(f); }
    const dirs = new Set(); for (const f of files) { const p = f.split('/'); for (let i = 1; i < p.length; i++) dirs.add(p.slice(0, i).join('/')); }
    const cache = new Map();
    return function refs(f) {
        if (cache.has(f)) return cache.get(f);
        let text = '';
        try { text = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { cache.set(f, []); return []; }
        const out = new Set();
        for (const [b, fs2] of byBase) if (text.includes(b)) for (const x of fs2) if (x !== f) out.add(x);
        // 2026-12-21 ChatGPT 1차 참고 1: path.join(here, 'logs', 'x.json') 처럼 조각으로 조립한 경로도 잡도록, 저장소 파일의 파일 이름(확장자 포함)이
        // 문자열로 나오면 그 이름의 파일 전부를 의존으로 본다(넓게 잡음).
        for (const [b, fs2] of byFileName) if (text.includes(b)) for (const x of fs2) if (x !== f) out.add(x);
        // 경로 문자열: logs/..., measure/..., docs/... 등(디렉터리 참조면 그 아래 파일 전부)
        const re = /(?:^|[^A-Za-z0-9_.\/-])((?:logs|measure|docs|archive|tests|core)\/[A-Za-z0-9_.\/-]+)/g; let m;
        while ((m = re.exec(text))) {
            const p = m[1].replace(/\/+$/, '');
            if (files.includes(p)) out.add(p);
            else if (dirs.has(p)) for (const x of files) if (x.startsWith(p + '/')) out.add(x);
        }
        for (const g of ['data.js', 'events.js', 'script.js', 'index.html', 'style.css', 'test_runner.js', 'sim_test.js']) if (new RegExp('(^|[^A-Za-z0-9_])' + g.replace('.', '\\.')).test(text)) out.add(g);
        const arr = [...out]; cache.set(f, arr); return arr;
    };
}

function stepDeps() {
    if (stepDepsMemo) return stepDepsMemo;
    const files = gitFiles();
    const refs = makeRefFinder(files);
    const { steps, texts } = stepTexts();
    const deps = {};
    for (const n of steps) {
        const t = texts[n] || '';
        const direct = new Set();
        const re = /((?:tests|logs|measure)\/[A-Za-z0-9_.\/-]+|test_runner\.js|sim_test\.js)/g; let m;
        while ((m = re.exec(t))) {
            const p = m[1].replace(/\/+$/, '');
            let hit = files.includes(p) ? [p] : files.filter(x => x.startsWith(p + '/'));
            if (!hit.length) { const up = p.replace(/\/[^/]*$/, ''); hit = files.filter(x => x.startsWith(up + '/')); }   // "$W15B/tr_$s.log" 처럼 변수가 섞인 경로는 그 폴더 전체
            for (const x of hit) direct.add(x);
        }
        if (n === '01_syntax') for (const f of files) if (/^(?:[^/]+|core\/[^/]+|tests\/[^/]+|tests\/lib\/[^/]+)\.js$/.test(f)) direct.add(f);
        if (n === '07_verify_run_selftest') { direct.add('tests/verify_run_selftest.sh'); direct.add('tests/lib/verify_run.sh'); direct.add('tests/p1_verify.sh'); }
        // 시험 파일이 읽는 파일을 따라간다(tests/ 아래 파일만 계속 따라감)
        const all = new Set(direct); const q = [...direct];
        while (q.length) { const f = q.pop(); if (NO_FOLLOW.test(f)) continue; if (!/^tests\//.test(f) && !/^logs\/v178_f1\/tools\//.test(f) && !/^measure\/.*\.js$/.test(f)) continue; for (const r of refs(f)) if (!all.has(r)) { all.add(r); q.push(r); } }
        deps[n] = [...all].sort();
    }
    return stepDepsMemo = { steps, deps };
}

function select(changed) {
    const { steps, deps } = stepDeps();
    const reasons = [];
    const run48k = changed.some(f => RUN48K_TRIGGERS.some(r => r.test(f)));
    const full = changed.filter(f => FULL_TRIGGERS.some(r => r.test(f)));
    if (full.length) return { mode: 'all', steps, reasons: full.map(f => `${f}: 게임 · 검증 틀 파일 → 전체`), run48k };
    const sel = new Set();
    for (const f of changed) {
        const hit = [];
        if (SCREEN_FILES.some(r => r.test(f))) for (const n of steps) if (/browser|^4[012]_cmp_/.test(n)) hit.push(n);
        for (const n of steps) if (deps[n].includes(f) && !hit.includes(n)) hit.push(n);
        for (const n of hit) sel.add(n);
        reasons.push(hit.length ? `${f}: ${hit.length}개 항목(${hit.slice(0, 6).join(' ')}${hit.length > 6 ? ' …' : ''})` : `${f}: 읽는 항목 없음`);
    }
    const chosen = steps.filter(n => sel.has(n));
    return { mode: chosen.length === steps.length ? 'all' : chosen.length ? 'some' : 'none', steps: chosen, reasons, run48k };
}

// 뒤 항목 → 앞 항목(앞 항목의 출력 파일을 읽음). 뒤 항목만 골라도 앞 항목을 함께 돌린다.
const PAIRS = { '104_pt3_on_browser_inline': '103_pt3_on_browser_file' };

// 소요 시간(초) 표. 없거나 모르는 항목은 기본값.
function loadTimes() { try { return JSON.parse(fs.readFileSync(TIMES, 'utf8')); } catch (e) { return {}; } }
function est(times, n) {
    if (times[n] != null) return times[n];
    if (/browser|_inline|_file$/.test(n)) return 90;
    if (/mutation/.test(n)) return 120;
    return 30;
}

// 분할: 비교(40~42)는 구성 하나 = 한 작업 단위. 04 · 06 은 한 작업(core06), 02 · 03 · 05 는 한 덩어리로 다른 작업에 담는다. 나머지는 소요 시간 큰 것부터 가장 가벼운 작업에 넣는다.
function plan(selJson, maxJobs = 16) {
    const times = loadTimes();
    const steps = selJson.steps;
    if (!steps.length) return { include: [] };
    const units = [];
    // 생애 결과 비교: 05(02·03 tr 로그 대조) 와 06(04 digest10 대조) 을 따로 나눈다. 같은 작업에 두면 test_runner 5개가 4 vCPU 를 다퉈
    // 04 가 42분 걸렸다(첫 전체 실행). 02·03 만 따로 돌면 각 275초.
    const n05 = steps.filter(n => /^0[235]/.test(n)), n06 = steps.filter(n => /^0[46]/.test(n));
    if (n05.length) {
        const need = new Set(n05); if (n05.some(n => /^05/.test(n))) { need.add('02_tr_20261104'); need.add('03_tr_777'); }
        units.push({ steps: [...need], cmp: '', t: times.__core05 || 330, tag: 'core05' });
    }
    if (n06.length) {
        const need = new Set(n06); need.add('04_digest10_vs_F1');
        units.push({ steps: [...need], cmp: '', t: times.__core06 || 1500, tag: 'core06' });
    }
    for (const n of steps) {
        if (/^0[2-6]/.test(n)) continue;
        if (CMP_CONFIGS[n]) { for (const c of CMP_CONFIGS[n]) units.push({ steps: [n], cmp: c, t: times['cmp:' + c] || 1500, tag: 'cmp' }); continue; }
        // 앞 항목이 $OUT 에 쓴 파일을 읽는 항목은 앞 항목과 같은 작업에 둔다(작업마다 폴더가 따로라 갈라지면 파일이 없다 — 2026-12-24 run 51511555925 의 104 실패 원인)
        const first = PAIRS[n];
        if (first) { const u = units.find(x => x.steps.includes(first)); if (u) { u.steps.push(n); u.t += est(times, n); } else units.push({ steps: [first, n], cmp: '', t: est(times, first) + est(times, n), tag: 'step' }); continue; }
        units.push({ steps: [n], cmp: '', t: est(times, n), tag: 'step' });
    }
    // 비교 · core 는 혼자 한 작업(오래 걸림). 남은 작업 수만큼 나머지를 나눠 담는다.
    const solo = units.filter(u => u.tag !== 'step' && u.tag !== 'core05');
    for (const u of units) if (u.tag === 'core05') { u.tag = 'step'; }   // 05 묶음은 짧아(약 5분) 다른 항목과 같은 작업에 담는다
    const rest = units.filter(u => u.tag === 'step').sort((a, b) => b.t - a.t);
    const restTotal = rest.reduce((s, u) => s + u.t, 0);
    const target = 1500;   // 나머지 작업 하나의 목표 25분(설치 약 3분 별도). 가장 긴 작업은 비교 구성 하나(최대 약 27분) · core06
    let nb = Math.max(1, Math.min(Math.max(1, maxJobs - solo.length), Math.ceil(restTotal / target)));
    if (!rest.length) nb = 0;
    const bins = Array.from({ length: nb }, () => ({ steps: [], t: 0 }));
    for (const u of rest) { bins.sort((a, b) => a.t - b.t); bins[0].steps.push(...u.steps); bins[0].t += u.t; }
    const jobs = [];
    for (const u of solo) jobs.push({ name: u.tag !== 'cmp' ? u.tag : 'cmp-' + u.cmp.replace(/[^a-z0-9]+/gi, '_'), steps: u.steps.join(' '), cmp: u.cmp, est: Math.round(u.t) });
    bins.filter(b => b.steps.length).forEach((b, i) => jobs.push({ name: 'part' + (i + 1), steps: b.steps.join(' '), cmp: '', est: Math.round(b.t) }));
    return { include: jobs };
}

// 합치기: 각 작업 폴더(<parent>/<작업 이름>/p1/…) 의 step_status · failed_steps 를 모은다.
function merge(parent, selJson, baselineFailed) {
    const want = new Set(selJson.steps);
    const status = {};        // 항목 → [종료 코드 ...]
    const bgFails = [], problems = [], timing = [];
    const cmpSeen = {};
    for (const job of fs.readdirSync(parent).sort()) {
        const d = path.join(parent, job, 'p1');
        const meta = path.join(parent, job, 'job.json');
        let jm = {}; try { jm = JSON.parse(fs.readFileSync(meta, 'utf8')); } catch (e) { problems.push(`${job}: job.json 없음`); }
        const ss = path.join(d, 'step_status.txt');
        if (!fs.existsSync(ss)) { problems.push(`${job}: step_status.txt 없음(p1_verify 미완료)`); continue; }
        const exp = fs.existsSync(path.join(d, 'expected_steps.txt')) ? fs.readFileSync(path.join(d, 'expected_steps.txt'), 'utf8').split('\n').filter(Boolean) : [];
        for (const l of fs.readFileSync(ss, 'utf8').split('\n').filter(Boolean)) {
            const [n, c] = l.split(' ');
            (status[n] = status[n] || []).push(c);
            if (CMP_CONFIGS[n] && jm.cmp) { (cmpSeen[n] = cmpSeen[n] || new Set()).add(jm.cmp); }
        }
        for (const n of exp) if (!fs.readFileSync(ss, 'utf8').split('\n').some(l => l.split(' ')[0] === n)) problems.push(`${job}: ${n} 상태 없음`);
        const ff = path.join(d, 'failed_steps.txt');
        if (fs.existsSync(ff)) for (const l of fs.readFileSync(ff, 'utf8').split('\n').filter(Boolean)) if (/^bg:/.test(l) || !/ exit=/.test(l)) bgFails.push(`${job}: ${l}`);
        const pe = path.join(parent, job, 'p1_exit.txt');
        if (fs.existsSync(pe)) { const code = fs.readFileSync(pe, 'utf8').trim(); if (!/^[01]$/.test(code)) problems.push(`${job}: p1_verify 종료 코드 ${code}(준비 · 기록 실패)`); } else problems.push(`${job}: p1_exit.txt 없음`);
        const tf = path.join(parent, job, 'timing.txt');
        if (fs.existsSync(tf)) for (const l of fs.readFileSync(tf, 'utf8').split('\n').filter(Boolean)) timing.push(job + ' ' + l + (jm.cmp ? ' cmp=' + jm.cmp : ''));
    }
    for (const n of want) if (!status[n]) problems.push(`${n}: 어느 작업에도 결과 없음`);
    for (const n of Object.keys(CMP_CONFIGS)) if (want.has(n)) for (const c of CMP_CONFIGS[n]) if (!(cmpSeen[n] && cmpSeen[n].has(c))) problems.push(`${n}: 구성 ${c} 결과 없음`);
    for (const n of ['02_tr_20261104', '03_tr_777', '04_digest10_vs_F1']) if (status[n] && [...want].some(w => /^0[56]/.test(w))) want.add(n);   // 05 · 06 때문에 함께 돈 앞 단계도 판정에 넣는다
    for (const n of Object.keys(PAIRS)) if (want.has(n)) want.add(PAIRS[n]);   // 짝 때문에 함께 돈 앞 항목도 판정에 넣는다
    for (const n of Object.keys(status)) if (!want.has(n)) problems.push(`${n}: 고르지 않은 항목이 실행됨`);
    // 실패 목록: 한 작업이라도 0 이 아니면 실패(비교 항목은 구성별 작업 중 하나라도 실패면 실패)
    const failed = Object.keys(status).filter(n => want.has(n) && status[n].some(c => c !== '0')).map(n => `${n} exit=${status[n].find(c => c !== '0')}`).sort();
    const base = fs.readFileSync(baselineFailed, 'utf8').split('\n').filter(Boolean).filter(l => want.has(l.split(' ')[0])).sort();
    const extra = failed.filter(l => !base.includes(l)), missing = base.filter(l => !failed.includes(l));
    return { selected: want.size, ran: Object.keys(status).length, failed, base, extra, missing, bgFails, problems, timing,
        ok: !extra.length && !missing.length && !bgFails.length && !problems.length };
}

function main() {
    const [cmd, a, b, c] = process.argv.slice(2);
    if (cmd === 'steps') { console.log(allSteps().join('\n')); return 0; }
    if (cmd === 'deps') { const { deps } = stepDeps(); for (const n of Object.keys(deps)) if (!a || a === n) console.log(n + ': ' + deps[n].join(' ')); return 0; }
    if (cmd === 'select') {
        let changed;
        try { changed = fs.readFileSync(a, 'utf8').split('\n').map(s => s.trim()).filter(Boolean); }
        catch (e) { console.log(JSON.stringify({ mode: 'all', steps: allSteps(), reasons: ['바뀐 파일 목록을 읽지 못함 → 전체'], run48k: true })); return 0; }
        console.log(JSON.stringify(select(changed))); return 0;
    }
    if (cmd === 'plan') { console.log(JSON.stringify(plan(JSON.parse(fs.readFileSync(a, 'utf8')), Number(b) || 16))); return 0; }
    if (cmd === 'merge') {
        const r = merge(a, JSON.parse(fs.readFileSync(b, 'utf8')), c);
        console.log(`고른 항목 ${r.selected} · 실행된 항목 ${r.ran}`);
        console.log('===== 실패 항목(이번) ====='); r.failed.forEach(l => console.log(l));
        console.log('===== 기준선 실패 목록 중 고른 항목 ====='); r.base.forEach(l => console.log(l));
        console.log('===== 기준선에 없는 새 실패 ====='); r.extra.forEach(l => console.log(l));
        console.log('===== 기준선에는 실패인데 이번엔 통과 ====='); r.missing.forEach(l => console.log(l));
        console.log('===== bg · 기타 실패 줄 ====='); r.bgFails.forEach(l => console.log(l));
        console.log('===== 문제(빠진 결과 · 준비 실패) ====='); r.problems.forEach(l => console.log(l));
        console.log('===== 항목별 소요 시간(작업 이름 · 항목 · 시작 · 끝 · 초 · 종료 코드) ====='); r.timing.forEach(l => console.log(l));
        console.log(r.ok ? '판정: 기준선 실패 목록과 같음(고른 항목 안에서 역사적 비교만 실패)' : '판정: 다름 또는 결과 빠짐');
        return r.ok ? 0 : 1;
    }
    console.error('usage: steps | deps [항목] | select <files> | plan <select.json> [max] | merge <dir> <select.json> <baseline failed_steps>');
    return 2;
}
if (require.main === module) process.exit(main());
module.exports = { allSteps, stepTexts, stepDeps, select, plan, merge, makeRefFinder, gitFiles };
