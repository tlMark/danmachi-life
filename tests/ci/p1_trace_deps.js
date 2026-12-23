// 선택 실행 누락 검출 시험(2026-12-21 ChatGPT 1차 참고 1). 정적 대응표(p1_ci.js stepDeps)가 놓친 파일이 있는지, 항목을 실제로 돌리며 읽은 파일을 기록해 대조한다.
// 사용: node tests/ci/p1_trace_deps.js [--max-sec=N] [항목 이름 ...]
//   항목을 주지 않으면 p1_step_times.json 기준 N초(기본 60) 이하로 끝나는 node 항목 전부.
// 방법: NODE_OPTIONS=--require <훅> 으로 fs 읽기(readFileSync · readFile · openSync · createReadStream · copyFileSync · readdirSync)를 가로채 경로를 적는다.
//   자식 node 프로세스도 NODE_OPTIONS 를 물려받아 함께 기록된다. 저장소 밖(임시 사본 등) 경로와 git 이 추적하지 않는 파일은 뺀다.
//   대조 기준 = 그 항목의 정적 의존 ∪ 바뀌면 전체를 고르는 파일(게임 파일 · 검증 틀) ∪ 화면 파일(브라우저 항목만).
// 한계: Chromium 이 file:// 로 읽는 파일은 기록되지 않는다(게임 · 화면 파일이라 규칙상 이미 전체 · 브라우저 전부를 고름). git show 로 옛 커밋을 읽는 것은 대상 아님.
// 종료 코드: 0 = 놓친 파일 없음, 1 = 놓친 파일 있음(목록 출력), 2 = 사용 오류.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync, execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const ci = require('./p1_ci.js');
const args = process.argv.slice(2);
const maxSec = Number((args.find(a => a.startsWith('--max-sec=')) || '--max-sec=60').split('=')[1]);
const want = args.filter(a => !a.startsWith('--'));
const { texts } = ci.stepTexts();
const { steps, deps } = ci.stepDeps();
const times = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'p1_step_times.json'), 'utf8')); } catch (e) { return {}; } })();
const tracked = new Set(execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(Boolean));
const ALWAYS = [...tracked].filter(f => /^(script|data|events|test_runner)\.js$/.test(f) || /^core\//.test(f) || f === 'tests/p1_verify.sh' || f === 'tests/lib/verify_run.sh');
const SCREEN = ['index.html', 'style.css'];

// 항목 명령을 node 실행 인자로 바꾼다(env A=B ... node <파일> <인자> 형식만). 셸 함수 항목 · 브라우저 항목은 건너뛴다.
function nodeCmd(n) {
    const t = (texts[n] || '').split('\n').map(s => s.trim()).filter(Boolean)[0] || '';
    const m = t.match(/^(?:env\s+((?:[A-Z_]+=\S+\s+)+))?node\s+(\S+\.js)((?:\s+[^\s"$]+)*)\s*(?:#.*)?$/);
    if (!m) return null;
    const env = {}; for (const kv of (m[1] || '').trim().split(/\s+/).filter(Boolean)) { const i = kv.indexOf('='); env[kv.slice(0, i)] = kv.slice(i + 1); }
    return { file: m[2], args: (m[3] || '').trim().split(/\s+/).filter(Boolean), env };
}
let pick = want.length ? want : steps.filter(n => /^1[0-9]/.test(n) && !/browser/.test(n) && (times[n] != null && times[n] <= maxSec));
pick = pick.filter(n => { const c = nodeCmd(n); if (!c) console.log(`SKIP ${n}: node 단일 명령이 아님`); return !!c; });

const hookDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p1trace-'));
const HOOK = path.join(hookDir, 'hook.js');
fs.writeFileSync(HOOK, `
const fs=require('fs');const out=process.env.P1_TRACE_OUT;const seen=new Set();
const rec=p=>{try{if(typeof p!=='string'&&!(p instanceof URL)&&!Buffer.isBuffer(p))return;const s=require('path').resolve(String(p instanceof URL?require('url').fileURLToPath(p):p));if(seen.has(s))return;seen.add(s);fs.appendFileSync(out,s+'\\n');}catch(e){}};
for(const k of ['readFileSync','readFile','openSync','createReadStream','readdirSync','copyFileSync','statSync','existsSync']){const o=fs[k];if(typeof o!=='function')continue;fs[k]=function(p,...r){rec(p);return o.call(this,p,...r);};}
const fp=fs.promises;for(const k of ['readFile','open','readdir']){const o=fp[k];fp[k]=function(p,...r){rec(p);return o.call(this,p,...r);};}
const M=require('module');const ol=M._load;M._load=function(req,parent,...r){try{rec(M._resolveFilename(req,parent));}catch(e){}return ol.call(this,req,parent,...r);};
`);
let missTotal = 0;
for (const n of pick) {
    const c = nodeCmd(n);
    const outF = path.join(hookDir, n + '.txt'); fs.writeFileSync(outF, '');
    const t0 = Date.now();
    const r = spawnSync(process.execPath, [c.file, ...c.args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28,
        env: { ...process.env, ...c.env, NODE_OPTIONS: `--require ${HOOK}`, P1_TRACE_OUT: outF }, timeout: Math.max(120, maxSec * 4) * 1000 });
    const read = new Set();
    for (const l of fs.readFileSync(outF, 'utf8').split('\n').filter(Boolean)) {
        const rel = path.relative(ROOT, l).split(path.sep).join('/');
        if (rel.startsWith('..') || path.isAbsolute(rel)) continue;
        if (tracked.has(rel)) read.add(rel);
        else for (const x of tracked) if (x.startsWith(rel + '/')) { /* 폴더 읽기: 폴더 자체는 대상 아님 */ break; }
    }
    // P1_TRACE_SELFTEST=1: 정적 의존을 비워 이 도구가 놓친 파일을 실제로 잡아내는지 확인(대조 변이). 이때는 MISS 가 나와야 정상
    const allow = new Set([...(process.env.P1_TRACE_SELFTEST === '1' ? [] : (deps[n] || [])), ...ALWAYS, ...(/browser/.test(n) ? SCREEN : [])]);
    const miss = [...read].filter(f => !allow.has(f));
    missTotal += miss.length;
    console.log(`${miss.length ? 'MISS' : 'OK  '} ${n} (종료 ${r.status}, ${((Date.now() - t0) / 1000).toFixed(1)}초, 읽은 저장소 파일 ${read.size}개)${miss.length ? ': ' + miss.join(' ') : ''}`);
}
fs.rmSync(hookDir, { recursive: true, force: true });
console.log(missTotal ? `RESULT: 놓친 파일 ${missTotal}건` : `RESULT: 놓친 파일 없음(${pick.length}개 항목)`);
process.exit(missTotal ? 1 : 0);
