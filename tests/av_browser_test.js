// 소재 연결(av.js) 확인 — 실제 Chromium(Mock DOM 아님). 2026-12-23 Claude.
// 표시 전용 · 결과 불변: av.js 가 있을 때와 없을 때(불러오기 줄 제거) 같은 시드 생애의 결과 화면 글 · 상태 요약이 같아야 한다. 소리 켬 · 소재 파일 막힘에서도.
// 사용: node tests/av_browser_test.js — BROWSER_LOAD=file(기본) | inline. AV_LIFE_SEED(기본 7). 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = ['inline', 'http'].includes(process.env.BROWSER_LOAD) ? process.env.BROWSER_LOAD : 'file';   // http = 배포와 같은 방식(Web Audio 버퍼 경로)
const SEED = process.env.AV_LIFE_SEED || '7';
const { stripAvIndex } = require('./lib_av_approved.js');
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note).slice(0, 600) : ''}`); };
const LOADER = "<script>(function(){try{var s=document.createElement('script');s.src='av.js';s.async=true;document.body.appendChild(s);}catch(e){}})();</script>";
function inlineHtml(withAv) {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  if (!withAv) html = stripAvIndex(html);
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, s) => '<script>' + fs.readFileSync(path.join(root, s), 'utf8') + '\n</script>');
  if (withAv) html = html.replace(LOADER, () => '<script>' + fs.readFileSync(path.join(root, 'av.js'), 'utf8') + '\n</script>');
  return html;
}
function fileNoAv() { const p = path.join(root, '.av_test_noav.html'); fs.writeFileSync(p, stripAvIndex(fs.readFileSync(path.join(root, 'index.html'), 'utf8'))); return p; }

(async () => {
  const av = fs.readFileSync(path.join(root, 'av.js'), 'utf8'), src = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
  check('AV-1 [정적] av.js 코드(주석 제외)에 Math.random 없음', !/Math\.random/.test(av.replace(/\/\/.*$/gm, '')));
  check('AV-2 [정적] av.js 는 S 에 대입하지 않음', !/\bS\.[A-Za-z_$][\w$.]*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(av) && !/delete\s+S\./.test(av) && !/\bS\s*=(?!=)/.test(av));
  check('AV-3 [정적] 합성 효과음 코드는 닫힌 범위 안(전역 mulberry32 를 덮지 않음)', /const SYNTH = \(function \(\) \{/.test(av) && av.indexOf('function mulberry32') > av.indexOf('const SYNTH = (function'));
  check('AV-4 [정적] index.html 은 av.js 불러오기 2줄만 더함(<script src> 추가 없음)', stripAvIndex(fs.readFileSync(path.join(root, 'index.html'), 'utf8')).indexOf('av.js') < 0 && !/<script src="av\.js"/.test(fs.readFileSync(path.join(root, 'index.html'), 'utf8')));
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} os=${process.platform} load=${LOAD} seed=${SEED}`);
  const noAvFile = LOAD !== 'inline' ? fileNoAv() : null;
  let server = null, base0 = '';
  if (LOAD === 'http') { const http = require('http'); server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!path.resolve(f).startsWith(path.resolve(root)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); } const ext = path.extname(f); r.setHeader('Content-Type', { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.mp3': 'audio/mpeg', '.webp': 'image/webp' }[ext] || 'application/octet-stream'); fs.createReadStream(f).pipe(r); }); await new Promise(res => server.listen(0, '127.0.0.1', res)); base0 = 'http://127.0.0.1:' + server.address().port + '/'; }

  async function runLife(opts) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) errors.push('console.error: ' + m.text()); });
    if (opts.blockAssets) await page.route('**/assets/**', r => r.abort());
    if (opts.sound) await ctx.addInitScript(() => { try { localStorage.setItem('danmachi.av', JSON.stringify({ sound: true, bgm: 0.5, sfx: 0.7, bg: true })); } catch (_) {} });
    if (LOAD === 'inline') await page.setContent(inlineHtml(opts.av), { waitUntil: 'load' });
    else if (LOAD === 'http') await page.goto(base0 + (opts.av ? 'index.html' : path.basename(noAvFile)));
    else await page.goto(require('url').pathToFileURL(opts.av ? path.join(root, 'index.html') : noAvFile).href);   // pathToFileURL: Windows 경로도 올바른 file:// 주소로
    if (opts.av) await page.waitForFunction(() => !!window.__AV, null, { timeout: 10000 });
    if (opts.av && opts.sound && !(await page.evaluate(() => window.__AV.cfg.sound))) await page.click('#av-sound');   // inline(about:blank)은 localStorage 를 못 써 단추로 켠다
    // 2026-12-25 시험 보강(게임 무변경): 배경 이름은 av.js 가 불러온 뒤 다음 화면 프레임(requestAnimationFrame)에 정해진다. 바로 읽으면 느린 실행 환경에서 빈 값을 읽을 수 있어 정해질 때까지 기다린다(10초 안에 안 정해지면 그대로 AV-5 가 판정)
    if (opts.av) await page.waitForFunction(() => !!window.__AV.state().bg, null, { timeout: 10000 }).catch(() => {});
    const globals = await page.evaluate(() => Object.keys(window).sort());
    const startInfo = opts.av ? await page.evaluate(() => ({ ctl: !!document.getElementById('av-ctl'), label: (document.getElementById('av-sound') || {}).textContent, bg: window.__AV.state().bg, mul: typeof mulberry32 === 'function' ? mulberry32.toString() : null, credits: (document.getElementById('av-credits') || {}).textContent || '' })) : null;
    await page.evaluate(() => { const r = document.getElementById('reflect-show'); if (r.checked) r.click(); });
    await page.fill('#player-name', '벨'); await page.fill('#life-seed', SEED);
    await page.click('#btn-start');
    await page.waitForFunction(() => !document.getElementById('screen-play').classList.contains('hidden'), null, { timeout: 10000 });
    const bgs = new Set(), bgms = new Set(), choicePath = [];
    for (let i = 0; i < 4000; i++) {
      if (!(await page.evaluate(() => document.getElementById('screen-result').classList.contains('hidden')))) break;
      const n = await page.locator('#choices button').count();
      if (!n) { await page.waitForTimeout(20); continue; }
      if (opts.av) { const s = await page.evaluate(() => window.__AV.state()); bgs.add(s.bg); bgms.add(s.bgm); }
      choicePath.push(await page.evaluate(() => S.age + ':' + (document.querySelector('#choices button') || {}).textContent));
      await page.locator('#choices button').first().click();
    }
    await page.waitForTimeout(300);
    // 2026-12-24 ChatGPT 1차 수정 1: S 전체 비교. 직렬화 = 키를 정렬한 JSON(함수 → '[fn]', undefined → '[undef]', Map · Set → 배열, NaN · ±Infinity → 문자열), 순환 참조는 '[cycle]'.
    const full = await page.evaluate(() => {
      const seen = new WeakSet();
      const norm = v => {
        if (v === undefined) return '[undef]';
        if (typeof v === 'function') return '[fn]';
        if (typeof v === 'number' && !Number.isFinite(v)) return String(v);
        if (v === null || typeof v !== 'object') return v;
        if (seen.has(v)) return '[cycle]'; seen.add(v);
        let out;
        if (v instanceof Map) out = { '[Map]': [...v.entries()].map(norm) };
        else if (v instanceof Set) out = { '[Set]': [...v].map(norm) };
        else if (Array.isArray(v)) out = v.map(norm);
        else { out = {}; for (const k of Object.keys(v).sort()) out[k] = norm(v[k]); }
        seen.delete(v); return out;
      };
      const txt = JSON.stringify(norm(S));
      return { txt, keys: Object.keys(S).length };
    });
    const crypto = require('crypto');
    const fullS = { sha: crypto.createHash('sha256').update(full.txt).digest('hex'), len: full.txt.length, keys: full.keys, txt: full.txt };
    const pathSha = crypto.createHash('sha256').update(choicePath.join('\n')).digest('hex');
    const end = await page.evaluate(() => ({ result: document.getElementById('result-content').innerText, digest: JSON.stringify({ age: S.age, hp: S.hp, level: S.level, maxLevel: S.maxLevel, abil: S.abil, valis: S.valis, bond: S.bond, job: S.job, items: S.items, cause: S.cause, loc: S.location, milestones: S.milestones, flags: S.flags, rel: (S.relations || []).length }), av: window.__AV ? window.__AV.state() : null }));
    await ctx.close();
    console.log(`INFO  생애 av=${!!opts.av} 소리=${!!opts.sound} 소재막힘=${!!opts.blockAssets} 씨앗=${SEED} 선택 ${choicePath.length}회 경로 sha256=${pathSha.slice(0, 16)} S 전체 sha256=${fullS.sha.slice(0, 16)} 길이=${fullS.len} 최상위 키 ${fullS.keys}개`);
    return { startInfo, globals, end, errors, bgs: [...bgs], bgms: [...bgms], fullS, pathSha, steps: choicePath.length };
  }

  const base = await runLife({ av: false });
  const withAv = await runLife({ av: true });
  const withSound = await runLife({ av: true, sound: true });
  const blocked = await runLife({ av: true, sound: true, blockAssets: true });
  check('AV-5 시작 화면: 조절 단추 있음 · 소리 기본 꺼짐 · 배경 bg_title', withAv.startInfo.ctl && withAv.startInfo.label === '소리 꺼짐' && withAv.startInfo.bg === 'bg_title', withAv.startInfo);
  { const added = withAv.globals.filter(k => !base.globals.includes(k)), gone = base.globals.filter(k => !withAv.globals.includes(k));
    check('AV-6 av.js 가 더한 전역 이름은 __AV_LOADED · __AV 뿐(합성 코드 함수 · 게임 함수 덮어쓰기 없음)', JSON.stringify(added.sort()) === JSON.stringify(['__AV', '__AV_LOADED']) && gone.length === 0, { added, gone }); }
  check('AV-7 출처 문구(ChatGPT · Gemini · Kenney CC0 · AI 고지) 들어 있음', ['ChatGPT', 'Gemini', 'Kenney', 'CC0', '생성형 AI'].every(k => withAv.startInfo.credits.includes(k)));
  check('AV-8 결과 불변: av.js 있음 = 없음(결과 화면 글 · 상태 요약)', base.end.result === withAv.end.result && base.end.digest === withAv.end.digest, { base: base.end.digest.slice(0, 200), av: withAv.end.digest.slice(0, 200) });
  check('AV-9 결과 불변: 소리 켬 = 없음', base.end.result === withSound.end.result && base.end.digest === withSound.end.digest);
  check('AV-10 결과 불변: 소재 파일 전부 막힘(소리 켬) = 없음 · 오류 없음', base.end.result === blocked.end.result && base.end.digest === blocked.end.digest && blocked.errors.length === 0, blocked.errors);
  const firstDiff = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i >= a.length && a.length === b.length ? null : { at: i, a: a.slice(Math.max(0, i - 80), i + 80), b: b.slice(Math.max(0, i - 80), i + 80) }; };
  check('AV-15 같은 씨앗 · 같은 선택 경로: 네 실행(av 없음 · 있음 · 소리 켬 · 소재 막힘)의 선택 순서(나이:선택지 글) 같음', [withAv, withSound, blocked].every(r => r.pathSha === base.pathSha && r.steps === base.steps), [base, withAv, withSound, blocked].map(r => [r.steps, r.pathSha.slice(0, 16)]));
  check('AV-16 결과 불변(S 전체): av.js 있음 = 없음', withAv.fullS.txt === base.fullS.txt, firstDiff(base.fullS.txt, withAv.fullS.txt));
  check('AV-17 결과 불변(S 전체): 소리 켬 = 없음', withSound.fullS.txt === base.fullS.txt, firstDiff(base.fullS.txt, withSound.fullS.txt));
  check('AV-18 결과 불변(S 전체): 소재 파일 전부 막힘(소리 켬) = 없음', blocked.fullS.txt === base.fullS.txt, firstDiff(base.fullS.txt, blocked.fullS.txt));
  check('AV-11 페이지 오류 없음(av 있음 · 소리 켬)', withAv.errors.length === 0 && withSound.errors.length === 0, [withAv.errors, withSound.errors]);
  check('AV-12 생애 중 배경이 bg_title 이 아닌 그림으로 바뀜', withAv.bgs.some(b => b && b !== 'bg_title'), withAv.bgs);
  check('AV-13 결과 화면 배경 = 결말 그림(bg_end_*)', /^bg_end_/.test(withAv.end.av.bg || ''), withAv.end.av);
  check('AV-14 소리 꺼짐에서는 배경음 이름 없음 · 소리 켬에서는 생애 중 배경음 선택됨', withAv.bgms.every(n => !n) && withSound.bgms.some(n => !!n), { off: withAv.bgms, on: withSound.bgms });
  console.log('INFO  bg 목록(av):', JSON.stringify(withAv.bgs), ' bgm 목록(소리 켬):', JSON.stringify(withSound.bgms));
  await browser.close();
  if (server) server.close();
  if (noAvFile) try { fs.unlinkSync(noAvFile); } catch (_) {}
  console.log(`SUMMARY ${total - fail}/${total} PASS`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
