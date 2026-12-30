// 명예의 전당 · '지난 생애' 화면 끝-끝 시험(실제 Chromium): core/hall.js ↔ lt_collect.js 기록기 ↔ Worker(lt_r2/worker) ↔ Mock D1 ↔ 재연 검증기(lt_r2/hall_verify.js).
// 배포 주소는 Playwright route 로 흉내 낸다(tests/lt_r2_collect_browser_test.js 와 같은 방식). Turnstile · siteverify 는 시험용 흉내(합성), 실제 Cloudflare 는 쓰지 않는다(미실행).
// 2026-12-28 올리기를 켠 뒤: 저장소 값은 true(H1) 이고, 꺼진 상태 시험은 응답에서 HALL_CONFIG.upload 만 false 로 바꾼 '끈 사본'(합성)을 쓴다. 생애는 실제로 끝까지 플레이한 것(버튼 고르기는 시험 코드).
// 사용: node tests/hall_browser_test.js — HALL_PART=off(꺼진 상태) | on(켠 사본) | env(환경별) 로 나눠 동시에 돌릴 수 있다(없으면 전부). (HALL_SHOTS=<폴더> 면 화면 그림도 저장). 실패 1건 이상이면 종료 코드 1
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const { fakeD1 } = require('./lib/fake_d1');
const { buildIdOf, verifyRecord, verifyAll } = require('../lt_r2/hall_verify');
const ROOT = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..')), HOST = 'https://lifeindunmanchu.augusti.workers.dev', SHOTS = process.env.HALL_SHOTS || null;
const RULESET = fs.readFileSync(path.join(ROOT, 'lt_collect.js'), 'utf8').match(/ruleset: '([0-9a-z_]+)'/)[1];   // 지금 기준선 id
const part = p => !process.env.HALL_PART || process.env.HALL_PART === p;
let total = 0, fail = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && note !== undefined ? '  | ' + JSON.stringify(note) : ''}`); };
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url) === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') return new Response(JSON.stringify({ success: JSON.parse(init.body).response === 'XXXX.DUMMY.TOKEN.XXXX', hostname: 'lifeindunmanchu.augusti.workers.dev' }));
  return realFetch(url, init);
};
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
async function open(browser, W, env, { upload = false, viewport = { width: 1200, height: 900 }, scale = 1, noGzip = false, archive = false } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale, permissions: ['clipboard-read', 'clipboard-write'], acceptDownloads: true }), net = { api: [], posts: [] };
  if (noGzip) await ctx.addInitScript(() => { delete window.CompressionStream; });
  await ctx.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.hostname === 'challenges.cloudflare.com') return route.fulfill({ contentType: 'application/javascript', body: "window.turnstile = { render(el, o) { setTimeout(() => o.callback('XXXX.DUMMY.TOKEN.XXXX'), 10); return 'w'; } };" });
    if (url.origin !== HOST) return route.abort();
    if (url.pathname.startsWith('/api/')) {
      net.api.push(url.pathname); if (req.method() === 'POST') net.posts.push(req.postData());
      const r = await W.default.fetch(new Request(req.url(), { method: req.method(), headers: { ...req.headers(), ...(req.method() === 'POST' ? { origin: HOST } : {}) }, body: req.method() === 'POST' ? req.postData() : undefined }), env);
      return route.fulfill({ status: r.status, contentType: 'application/json', body: await r.text() });
    }
    const rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1).replace(/^old\/oldrule\//, ''), file = path.join(ROOT, rel);
    if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(file);
    if (rel === 'core/hall.js' && !upload && req.resourceType() !== 'fetch') { const s = body.toString('utf8'); body = s.replace('upload: true,', 'upload: false,'); if (body === s) throw new Error('관문 줄을 못 찾음'); }   // build 지문(fetch)은 저장소 파일 그대로 — 검증기와 같은 판으로 본다
    if (archive && rel === 'core/hall.js') body = body.toString('utf8').replace('archive: Object.freeze({})', "archive: Object.freeze({ oldrule: 'old/oldrule/' })");   // 이전 판 폴더 흉내(내용은 지금 판)
    if (url.pathname.startsWith('/old/')) net.old = (net.old || 0) + 1;
    return route.fulfill({ contentType: MIME[path.extname(rel)] || 'application/octet-stream', body });
  });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(HOST + '/index.html'); await page.waitForTimeout(50);
  return { ctx, page, errors, net };
}
async function live(page, { seed, name = '', auto = false, origin = '' }) {   // 한 생애. 난수를 쓰지 않는 고르기(번갈아) — 게임 난수는 그대로
  await page.fill('#life-seed', String(seed)); await page.fill('#player-name', name); await page.selectOption('#birth-origin', origin);
  await page.evaluate(a => { const e = document.getElementById('auto'); if (e.checked !== a) e.click(); const s = document.getElementById('auto-speed'); s.value = '0.25'; s.dispatchEvent(new Event('change')); }, auto);
  await page.click('#btn-start');
  if (!auto) await page.evaluate(() => new Promise(res => { let n = 0; const t = setInterval(() => { if (S && S.cause && document.getElementById('screen-result').classList.contains('active')) { clearInterval(t); res(); return; } const b = document.querySelectorAll('#screen-play.active #choices button'); if (b.length) b[n++ % b.length].click(); }, 2); }));
  await page.waitForFunction(() => S && S.cause && document.getElementById('screen-result').classList.contains('active'), null, { timeout: 240000 });
  await page.waitForTimeout(400);
}
const inSync = page => page.evaluate(() => ({ age: S.age, cause: S.cause }));
const store = (page, k) => page.evaluate(k => localStorage.getItem(k), k);
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
const text = (page, sel) => page.locator(sel).innerText();
async function replayDone(page, { fast = true } = {}) {
  await page.waitForSelector('dialog.hall-replay iframe'); if (fast) await page.click('dialog.hall-replay button:text-is("끝으로")');
  await page.waitForFunction(() => /다시 보았습니다|다시 볼 수 없습니다/.test(document.querySelector('dialog.hall-replay .hall-dialog-body > .hall-note').textContent), null, { timeout: 90000 });
  return text(page, 'dialog.hall-replay .hall-dialog-body > .hall-note');
}
const closeAll = page => page.evaluate(() => document.querySelectorAll('dialog.hall-dialog').forEach(d => d.close()));

(async () => {
  const browser = await chromium.launch();
  console.log(`환경: node=${process.version} chromium=${browser.version()} os=${os.type()} ${os.release()} — 배포 주소 흉내(route) · Mock D1(node:sqlite) · Turnstile 흉내(합성)`);
  const W = await import(pathToFileURL(path.join(ROOT, 'lt_r2/worker/index.js')).href), dir = path.join(ROOT, 'lt_r2/worker');
  const env = { DB: fakeD1(path.join(dir, 'schema.sql')), TURNSTILE_SECRET: 'x', ADMIN_TOKEN: 'adm', ACCEPT_RULESETS: RULESET, ALLOWED_HOSTS: 'lifeindunmanchu.augusti.workers.dev' };
  env.DB._raw.exec(fs.readFileSync(path.join(dir, 'hall_schema_console.sql'), 'utf8'));
  const admin = async (p, body) => (await W.default.fetch(new Request(HOST + '/api/admin/hf/' + p, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer adm' }, body: body && JSON.stringify(body) }), env)).json();

  // H1 저장소 값(올리기 켬, 루카 카드 2026-12-28) · 배포 설정
  check('H1c 배포 설정 wrangler.jsonc: HALL_ENABLED "1" · 비밀값 이름(HF_BANNED)은 넣지 않음', /"HALL_ENABLED": "1"/.test(fs.readFileSync(path.join(ROOT, 'wrangler.jsonc'), 'utf8')) && !/HF_BANNED/.test(fs.readFileSync(path.join(ROOT, 'wrangler.jsonc'), 'utf8')));
  check('H1 저장소의 관문: upload true · 이전 판 목록 빈 값', /upload: true,/.test(fs.readFileSync(path.join(ROOT, 'core/hall.js'), 'utf8')) && /archive: Object\.freeze\(\{\}\)/.test(fs.readFileSync(path.join(ROOT, 'core/hall.js'), 'utf8')));
  if (part('off')) {
    const { ctx, page, errors, net } = await open(browser, W, env);
    check('H1a 기록이 없으면 시작 화면에 아무것도 더하지 않음', await page.evaluate(() => document.getElementById('b1b-start').children.length) === 0);
    await live(page, { seed: 777, name: '단테' });
    const dig = await inSync(page), items = JSON.parse(await store(page, 'danmachi.hallReplay')), past = JSON.parse(await store(page, 'danmachi.pastLives'));
    check('H2 생애가 끝나면 다시 보기 자료 1건(이 브라우저) · pastLives 형식 무변경', items.length === 1 && past.length === 1 && !('k' in past[0]) && !('inputs' in past[0]), items.map(x => [x.k, x.r, x.d.length]));
    console.log(`     자료 크기: ${items[0].d.length}자(gzip+base64) · ${dig.age}세`);
    check('H2a 자료에 통계 전송 번호 · 삭제 코드 없음', await page.evaluate(async () => { const it = JSON.parse(localStorage.getItem('danmachi.hallReplay'))[0]; const b = Uint8Array.from(atob(it.d), c => c.charCodeAt(0)); const o = JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); return !('id' in o) && !('del' in o) && Array.isArray(o.inputs) && o.nameTyped === true; }));
    check('H3 끝 화면: 이름이 "지난 생애"로 바뀌고 모두 보기 단추 · 올리기 단추 없음', await page.evaluate(() => { const b = document.getElementById('b1b-result'), h = [...b.querySelectorAll('.b1b-head')].map(x => x.textContent); return h.length === 4 && h[3] === '지난 생애 (최근 1 / 1)' && !!b.querySelector('.hall-open') && !b.querySelector('.hall-up'); }));
    await page.click('#b1b-result .hall-open');
    check('H4 지난 생애 화면: 내 기록 1건 · 탭 없음(모두의 기록 숨김) · 올리기 없음', await page.evaluate(() => { const p = document.getElementById('screen-past'); return p.classList.contains('active') && p.querySelectorAll('.hall-item').length === 1 && !p.querySelector('.hall-tab') && !/올리기|모두의 기록|올릴 수 없음/.test(p.textContent); }));
    await shot(page, 'mine_off_pc');
    await page.click('.hall-item button:text-is("카드 보기")');
    const card = await text(page, 'dialog .hall-card');
    check('H5 카드: 이름 · 향년 · 사인 · 업적까지 생애와 같음', card.includes('단테') && card.includes(`향년 ${dig.age}세`) && card.includes('최고 레벨'), card);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('dialog button:text-is("그림으로 저장")')]); const png = fs.readFileSync(await dl.path());
    check('H5a 그림 저장: PNG 1080 폭', dl.suggestedFilename() === 'danmachi_life_777.png' && png.readUInt32BE(16) === 1080 && png.readUInt32BE(20) > 500, [dl.suggestedFilename(), png.readUInt32BE(16), png.readUInt32BE(20)]);
    if (SHOTS) fs.writeFileSync(path.join(SHOTS, 'card_saved.png'), png);
    await page.click('dialog button:text-is("글로 복사")'); await page.waitForTimeout(50);
    check('H5b 글 복사: 이름 · 시드', /단테[\s\S]*시드: 777/.test(await page.evaluate(() => navigator.clipboard.readText())));
    const before = { past: await store(page, 'danmachi.pastLives'), col: await store(page, 'danmachi.collection'), rep: await store(page, 'danmachi.hallReplay'), s: await page.evaluate(() => JSON.stringify(S)) };
    await page.click('dialog button:text-is("이 생애 다시 보기")');
    await page.waitForFunction(() => /\d+세 · \d+ \//.test((document.querySelector('dialog.hall-replay .hall-dialog-body > .hall-note') || {}).textContent || ''), null, { timeout: 20000 });
    await page.waitForTimeout(1500); await shot(page, 'replay_pc');
    const done = await replayDone(page);
    check('H6 다시 보기(재연 창): 끝까지 가고 끝 지문이 같음', /기록과 같은 생애/.test(done), done);
    check('H6a 다시 보기가 바깥 생애 · 저장 기록을 바꾸지 않음', before.past === await store(page, 'danmachi.pastLives') && before.col === await store(page, 'danmachi.collection') && before.rep === await store(page, 'danmachi.hallReplay') && before.s === await page.evaluate(() => JSON.stringify(S)));
    const fr = page.frames().find(f => f.url().includes('#hall-replay'));
    check('H6b 재연 창: 통계 수집 꺼짐 · 새로 시작 단추 감춤 · 사망 결과 화면', await fr.evaluate(() => window.LT_COLLECT.active === false && !document.getElementById('lt-settings') && getComputedStyle(document.getElementById('btn-retry')).display === 'none' && document.getElementById('screen-result').classList.contains('active')));
    await page.keyboard.press('Escape'); await page.waitForTimeout(50);
    check('H6c Esc 로 다시 보기만 닫힘(카드 창은 남음) · iframe 지움', await page.evaluate(() => document.querySelectorAll('dialog.hall-dialog').length === 1 && !document.querySelector('iframe.hall-frame')));
    await page.click('dialog button:text-is("같은 시드로 태어나기")');
    check('H7 같은 시드로 태어나기: 시작 화면 · 시드 칸 채움 · 바로 시작하지 않음', await page.evaluate(() => document.getElementById('screen-start').classList.contains('active') && document.getElementById('life-seed').value === '777' && document.activeElement.id === 'btn-start'));
    await page.fill('#life-seed', '');
    // 자동 결정 생애(예약 · 난수로 고르기 포함)
    await live(page, { seed: 20261104, auto: true, origin: 'rakia' });
    await page.click('#b1b-result .hall-open'); await page.locator('.hall-item').first().locator('button:text-is("다시 보기")').click();
    const done2 = await replayDone(page);
    check('H8 자동 결정 · 출신지 고른 생애도 다시 보기 끝 지문 같음', /기록과 같은 생애/.test(done2), done2); await closeAll(page);
    await page.locator('.hall-item').first().locator('button:text-is("카드 보기")').click(); await page.click('dialog button:text-is("같은 시드로 태어나기")'); check('H8a 같은 시드: 직접 고른 출신지도 함께 채움', await page.evaluate(() => document.getElementById('life-seed').value + '/' + document.getElementById('birth-origin').value) === '20261104/rakia');
    await page.fill('#life-seed', ''); await page.selectOption('#birth-origin', ''); await page.evaluate(() => HALL.open('mine'));
    // 변조된 자료 → 다른 생애로 속이지 않음
    await page.evaluate(async () => { const a = JSON.parse(localStorage.getItem('danmachi.hallReplay')); const b = Uint8Array.from(atob(a[0].d), c => c.charCodeAt(0)); const o = JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); o.endDigest = 'deadbeef'; a[0] = { k: a[0].k, r: a[0].r, z: 0, d: JSON.stringify(o) }; localStorage.setItem('danmachi.hallReplay', JSON.stringify(a)); HALL.open('mine'); });
    await page.locator('.hall-item').first().locator('button:text-is("다시 보기")').click(); check('H9 끝 지문이 다르면 "똑같이 다시 볼 수 없음"으로 알림(압축 안 된 자료도 읽음)', /볼 수 없습니다/.test(await replayDone(page))); await closeAll(page);
    // 저장 끄기 · 지우기
    await page.click('#hall-keep'); check('H10 자료 남기기를 끄면 저장된 자료도 지움', await store(page, 'danmachi.hallReplay') === null && await store(page, 'danmachi.hallKeep') === '0' && await page.locator('.hall-item').count() === 2);
    // HF-0 다른 플레이어의 기록(G-H1 승인 2026-12-24): 따로 표시 · 카드만 · 시드는 그 기준선(602675e)에서만 같은 시드로 태어나기
    await page.click('.hall-house summary'); await page.waitForSelector('.hall-house .hall-item'); await shot(page, 'house_pc');
    check('H5a 다른 플레이어 기록 3건: 이름 · "검증 안 됨 · 다른 플레이어의 생애" · 다시 보기 없음', await page.evaluate(() => { const r = [...document.querySelectorAll('.hall-house .hall-item')]; return r.map(x => x.querySelector('.hall-item-name').textContent).join() === '고죠노 에니시,아킬레우스,가츠' && r.every(x => /검증 안 됨 · 다른 플레이어의 생애/.test(x.textContent) && !/null|undefined|NaN|다시 보기/.test(x.textContent)); }));
    const house = []; for (let i = 0; i < 3; i++) { await page.locator('.hall-house .hall-item button').nth(i).click(); house.push(await text(page, 'dialog.hall-dialog')); if (i < 2) await closeAll(page); else await shot(page, 'house_card'); }
    check('H5b 그 카드: 모르는 칸은 비움(사인 · 소속 지어내지 않음) · 기준선이 바뀐 지금 판에서는 같은 시드 단추 대신 이전 판 안내', house.every(t => !/null|undefined|NaN|다시 보기/.test(t)) && !/소속|사인/.test(house[0] + house[1]) && /아스트레아 파밀리아/.test(house[2]) && house.every(t => !/같은 시드로 태어나기/.test(t)) && house.map(t => /이전 판에서 끝난 생애/.test(t)).join() === 'false,true,true', house);
    await page.reload(); await live(page, { seed: 5 });
    check('H10a 꺼 둔 동안 끝난 생애는 자료를 남기지 않음', await store(page, 'danmachi.hallReplay') === null);
    await page.click('#b1b-result .hall-open'); await page.click('#hall-keep'); check('H10b 자료 없는 생애: 다시 보기 단추 없음, 카드는 보임', await page.locator('.hall-item button:text-is("다시 보기")').count() === 0 && await page.locator('.hall-item button:text-is("카드 보기")').count() === 3);
    await page.click('text=돌아가기'); await page.click('#btn-retry'); await live(page, { seed: 6 });
    check('H11 시작 화면 요약: 이름 "지난 생애" · 모두 보기', await page.evaluate(() => { switchScreen('screen-start'); renderB1bStart(); const b = document.getElementById('b1b-start'); return /^지난 생애 4개/.test(b.querySelector('.b1b-head').textContent) && !!b.querySelector('.hall-open'); }));
    await page.click('#b1b-start .b1b-clear'); await page.click('#b1b-start .b1b-clear');
    check('H11a 시작 화면에서 전생 기록을 지우면 다시 보기 자료도 지움', await store(page, 'danmachi.pastLives') === null && await store(page, 'danmachi.hallReplay') === null);
    check('H12 꺼진 상태: /api 요청 0 · 페이지 오류 0', net.api.length === 0 && errors.length === 0, { api: net.api, errors }); await ctx.close();
  }
  // H13 HALL_ENABLED 가 없으면 서버도 닫힘
  check('H13 HALL_ENABLED 없는 Worker: 모든 전당 경로 404', (await Promise.all(['list', 'replay', 'submit', 'report', 'delete'].map(p => W.default.fetch(new Request(`${HOST}/api/hf/v1/${p}`), env)))).every(r => r.status === 404));

  // ── 켠 상태(저장소 값 그대로) ──
  env.HALL_ENABLED = '1'; env.HF_BANNED = '나쁜말';
  if (part('on')) {
  const { ctx, page, errors, net } = await open(browser, W, env, { upload: true, scale: SHOTS ? 2 : 1 });
  check('H14 켠 사본: 기록이 없어도 "모두의 기록 보기"', await text(page, '#b1b-start') === '모두의 기록 보기');
  await page.click('.hall-open'); await page.waitForFunction(() => /아직 올라온 기록이 없습니다/.test(document.getElementById('screen-past').textContent)); check('H14a 빈 목록 안내', true); await page.click('.hall-house summary'); check('H14b 모두의 기록에서도 다른 플레이어 기록은 순위 목록 밖에 따로', await page.waitForSelector('.hall-house .hall-item') && await page.locator('.hall-panel > ol .hall-item').count() === 0 && await page.locator('.hall-house .hall-item').count() === 3);
  await page.click('text=돌아가기');
  await live(page, { seed: 777, name: '단테' }); check('H15 끝 화면에 올리기 단추', await page.locator('#b1b-result .hall-up').count() === 1); const posts0 = net.posts.length;
  await page.click('.hall-up'); await page.waitForSelector('dialog .hall-card');
  check('H15a 미리보기: 이름 공개 기본 해제 → 이름 없는 카드 · 아직 보낸 것 없음', !(await page.isChecked('#hall-name-show')) && (await text(page, 'dialog .hall-card-name')) === '이름 없는 모험자' && posts0 === 0 && net.posts.length === 0);
  await page.check('#hall-name-show'); check('H15b 이름 공개를 켜면 미리보기에 그대로', (await text(page, 'dialog .hall-card-name')) === '단테'); await shot(page, 'upload_pc');
  await page.click('dialog button:text-is("올리기")'); await page.waitForSelector('.hall-code');
  const code = await text(page, '.hall-code'), row = env.DB._raw.prepare('SELECT * FROM hall').get();
  check('H16 접수: 검증 대기 · 직접 쓴 이름은 확인 대기 · 삭제 코드 원문은 서버에 없음', row.verify === 'pending' && row.name_state === 'pending' && row.name === '단테' && !JSON.stringify(row).includes(code.split('.')[1]), row && [row.verify, row.name_state]);
  check('H16a 삭제 코드는 직접 고르기 전에 이 브라우저에 남지 않음 · 접수 번호만', !(await store(page, 'danmachi.hallSent')).includes(code.slice(33)) && /receipt/.test(await store(page, 'danmachi.hallSent')));
  await closeAll(page); await page.click('#b1b-result .hall-open'); check('H16b 내 기록에 "올림 · 접수 번호" · 다시 올리기 없음', /올림 · 접수 번호 [0-9a-f]{12}/.test(await text(page, '#screen-past')) && await page.locator('.hall-item button:text-is("올리기")').count() === 0);
  const listAll = async () => (await (await W.default.fetch(new Request(`${HOST}/api/hf/v1/list`), env)).json()).items;
  check('H17 검증 전에는 공개 목록에 없음', (await listAll()).length === 0);
  // 재연 검증기
  const lib = require('./lib/lt_replay_lib').make(ROOT, 'file'); let ex = (await admin('export')).records;
  check('H18 내보내기: 전송 번호 · 삭제 해시 없음 · build 지문이 게임 폴더와 같음', ex.length === 1 && !('id' in ex[0]) && !('del_hash' in ex[0]) && ex[0].build === buildIdOf(ROOT), [ex[0] && ex[0].build, buildIdOf(ROOT)]);
  const v = await verifyRecord(browser, lib, ex[0]); check('H18a 검증기: 재연 · 지문 · 카드 일치 → verify_ok 만(직접 쓴 이름은 승인하지 않음)', v.result === 'ok' && v.actions.join() === 'verify_ok', v);
  { const all = await verifyAll([ex[0], { ...ex[0], pid: 'f'.repeat(16), build: '000000000000' }, { ...ex[0], pid: 'e'.repeat(16), verify: 'ok' }], { root: ROOT, browser });
    check('H18e 여러 건 확인: 모르는 게임판은 건너뛰고 결정 없음 · 이미 확인한 기록은 다시 보지 않음', all.map(x => x.result + '/' + x.actions.join()).join(' ') === 'ok/verify_ok skip:build/', all); }
  { // 배포가 바뀐 뒤(다른 폴더가 지금 판)에도 git 기록에서 그 기록의 게임판을 찾아 확인한다. HEAD 가 작업 트리와 같은 판일 때만 볼 수 있다
    const bm = require('../lt_r3/build_map'); let has = false; try { has = bm.scanBuilds(ROOT, 'HEAD', 3).has(ex[0].build); } catch (_) {}
    if (!has) console.log('SKIP  H18f 커밋 전이라 git 기록에 이 게임판이 없음');
    else { const other = fs.mkdtempSync(path.join(os.tmpdir(), 'hall-other-')); bm.materialize(ROOT, 'HEAD', other); fs.appendFileSync(path.join(other, 'style.css'), '\n/* 다른 판 */\n');
      const r = await verifyAll([ex[0]], { root: other, ref: 'HEAD', browser }); check('H18f 게임판이 바뀐 뒤의 확인: git 기록에서 그 판을 꺼내 verify_ok', buildIdOf(other) !== ex[0].build && r[0].result === 'ok', r); fs.rmSync(other, { recursive: true, force: true }); } }
  const forged = async f => { const r = { ...ex[0] }; f(r); return (await verifyRecord(browser, lib, r)).result; };
  check('H18b 레벨을 부풀린 카드 → card', await forged(r => { const c = JSON.parse(r.card); c.maxLevel = 9; r.card = JSON.stringify(c); }) === 'card');
  check('H18c 선택 하나를 바꾼 기록 → 거부', (x => x !== 'ok')(await forged(r => { const a = JSON.parse(r.inputs), i = a.findIndex(e => e.t === 'c' && e.n > 1); a[i].i = (a[i].i + 1) % a[i].n; r.inputs = JSON.stringify(a); })));
  check('H18d 끝 지문만 바꾼 기록 → digest', await forged(r => { r.end_digest = '0'; }) === 'digest');
  await admin('decide', { pid: ex[0].pid, action: 'verify_ok' }); let pub = await listAll();
  check('H19 검증 뒤 공개 · 이름은 확인 전이라 숨김', pub.length === 1 && pub[0].name === null && pub[0].card.age > 0); await admin('decide', { pid: ex[0].pid, action: 'name_ok' }); pub = await listAll(); check('H19a 이름 승인 뒤 공개', pub[0].name === '단테');
  // 게임이 지은 이름
  await page.click('text=돌아가기'); await page.click('#btn-retry'); await live(page, { seed: 42, auto: true }); await page.click('.hall-up'); await page.waitForSelector('dialog .hall-card'); await page.check('#hall-name-show'); await page.click('dialog button:text-is("올리기")'); await page.waitForSelector('.hall-code'); await page.check('#hall-code-keep');
  ex = (await admin('export')).records; const v2 = await verifyRecord(browser, lib, ex[0]); check('H20 게임이 지은 이름은 검증기가 함께 승인', v2.result === 'ok' && v2.actions.join() === 'verify_ok,name_ok', v2); for (const a of v2.actions) await admin('decide', { pid: ex[0].pid, action: a });
  await closeAll(page); await page.click('#b1b-result .hall-open'); await page.click('.hall-tab:text-is("모두의 기록")'); await page.waitForSelector('.hall-item');
  check('H21 모두의 기록 2건 · 탭 접근성(선택 · 방향키)', await page.locator('.hall-item').count() === 2 && await page.getAttribute('.hall-tab:text-is("모두의 기록")', 'aria-selected') === 'true'); await shot(page, 'all_pc');
  await page.keyboard.press('ArrowLeft'); check('H21a 왼쪽 방향키로 내 기록', await page.evaluate(() => document.activeElement.textContent === '내 기록' && !document.querySelector('.hall-filter'))); await shot(page, 'mine_on_pc'); await page.keyboard.press('ArrowRight');
  await page.waitForSelector('.hall-item'); await page.locator('.hall-item', { hasText: '단테' }).locator('button:text-is("다시 보기")').click(); const d3 = await replayDone(page); check('H22 서버에서 받은 기록 다시 보기: 끝 지문 같음', /기록과 같은 생애/.test(d3), d3); await closeAll(page);
  await page.locator('.hall-filter select').first().selectOption('age'); await page.waitForSelector('.hall-item'); check('H23 분야: 오래 산 순', await page.evaluate(() => { const a = [...document.querySelectorAll('.hall-item-sub')].map(x => +x.textContent.match(/향년 (\d+)/)[1]); return a.length === 2 && a[0] >= a[1]; }));
  await page.locator('.hall-item', { hasText: '단테' }).locator('button:text-is("카드 보기")').click(); await page.click('dialog button:text-is("신고")'); await page.click('dialog button:text-is("신고하기")'); await page.waitForFunction(() => /신고를 받았습니다/.test(document.body.textContent)); check('H24 신고 1건: 기록됨 · 아직 보임', env.DB._raw.prepare('SELECT COUNT(*) n FROM hall_reports').get().n === 1 && (await listAll()).length === 2); await closeAll(page);
  await page.click('.hall-more:not(.hall-house) summary'); await page.fill('#hall-del-code', code); await page.click('.hall-more button:text-is("내리기")'); await page.waitForFunction(() => /요청했습니다/.test(document.getElementById('screen-past').textContent)); check('H25 삭제 코드로 내리면 카드 · 신고 모두 지움', env.DB._raw.prepare('SELECT COUNT(*) n FROM hall').get().n === 1 && env.DB._raw.prepare('SELECT COUNT(*) n FROM hall_reports').get().n === 0);
  await page.click('.hall-tab:text-is("내 기록")'); await page.click('.hall-item button:text-is("내리기")'); await page.waitForFunction(() => document.querySelectorAll('.hall-item').length === 2 && /올리기/.test(document.querySelector('.hall-item').textContent)); check('H25a 이 브라우저에 남긴 코드로 내리기 → 다시 올릴 수 있음', env.DB._raw.prepare('SELECT COUNT(*) n FROM hall').get().n === 0);
  check('H26 켠 사본 전체에서 페이지 오류 0', errors.length === 0, errors); check('H26a 보낸 글에 성찰 글 · 통계 번호 칸 없음', net.posts.every(b => !/reflections|"death"/.test(b))); await ctx.close();
  }
  if (part('env')) {
  // H27 오래된 자료 밀어내기 · 압축 없는 브라우저
  { const { ctx, page, errors } = await open(browser, W, env, { noGzip: true }); await live(page, { seed: 9 });
    const it = JSON.parse(await store(page, 'danmachi.hallReplay')); check('H27 압축 기능이 없는 브라우저: 그대로 저장', it[0].z === 0 && JSON.parse(it[0].d).seed === 9);
    await page.evaluate(() => { const set0 = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'danmachi.hallReplay' && JSON.parse(v).length > 1) throw new Error('quota'); return set0.call(this, k, v); }; });
    await page.click('#btn-retry'); await live(page, { seed: 10 }); const a = JSON.parse(await store(page, 'danmachi.hallReplay')); check('H27a 저장 공간이 모자라면 오래된 자료부터 뺌', a.length === 1 && JSON.parse(a[0].d).seed === 10, a.map(x => x.k)); check('H27b 오류 0', errors.length === 0, errors); await ctx.close(); }
  // H30 이전 판(HF-4)
  for (const archive of [false, true]) { const { ctx, page, net, errors } = await open(browser, W, env, { archive }); await live(page, { seed: 9 });
    await page.evaluate(() => { const a = JSON.parse(localStorage.getItem('danmachi.hallReplay')); a[0].r = 'oldrule'; localStorage.setItem('danmachi.hallReplay', JSON.stringify(a)); HALL.open('mine'); });
    if (!archive) { await page.click('.hall-item button:text-is("카드 보기")'); await page.waitForSelector('dialog .hall-card'); check('H30 이전 판 기록 · 사본 없음: 카드만 · 다시 보기 · 같은 시드 단추 없음 · 이전 판 안내', await page.locator('button:text-is("다시 보기"), button:text-is("이 생애 다시 보기"), button:text-is("같은 시드로 태어나기")').count() === 0 && /이전 판에서 끝난/.test(await text(page, 'dialog'))); }
    else { await page.click('.hall-item button:text-is("다시 보기")'); const d = await replayDone(page); check('H30a 이전 판 사본이 있으면 그 폴더의 게임으로 다시 보기', /기록과 같은 생애/.test(d) && net.old >= 13 && errors.length === 0, { d, old: net.old, errors }); } await ctx.close(); }
  // H28 휴대폰 폭
  { const { ctx, page } = await open(browser, W, env, { upload: true, viewport: { width: 390, height: 844 }, scale: SHOTS ? 2 : 1 }); await live(page, { seed: 777, name: '단테' }); await page.click('#b1b-result .hall-open');
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth); check('H28 390px: 가로 넘침 없음', await over() <= 0, await over()); await shot(page, 'mine_phone');
    await page.click('.hall-item button:text-is("카드 보기")'); await page.waitForSelector('dialog .hall-card'); check('H28a 390px 카드 창 넘침 없음', await page.evaluate(() => { const d = document.querySelector('dialog'); return d.scrollWidth <= d.clientWidth; })); await shot(page, 'card_phone'); await ctx.close(); }
  // H31 연인 성별 칸이 있던 판의 기록(동성): 칸이 없어진 지금도 기록된 설정으로 다시 본다. 재연 창은 따로 열리므로 바깥 설정은 그대로
  { const { ctx, page, errors } = await open(browser, W, env); let found = null;
    for (const seed of [20261104, 31337, 7, 2026]) { await page.evaluate(() => w14SetPref('same')); await live(page, { seed, auto: true }); if (await page.evaluate(() => (S.relations || []).some(r => r.relationshipStatus != null && r.gender && r.gender === S.gender && !r.parentId))) { found = seed; break; } await page.click('#btn-retry'); }
    await page.evaluate(() => w14SetPref('opposite')); await page.click('#b1b-result .hall-open'); await page.locator('.hall-item').first().locator('button:text-is("다시 보기")').click(); const d = await replayDone(page);
    check(`H31 예전 '동성' 설정 생애(시드 ${found}) 다시 보기 끝 지문 같음 · 바깥 설정 그대로`, !!found && /기록과 같은 생애/.test(d) && await page.evaluate(() => w14StoredPref()) === 'opposite' && errors.length === 0, { found, d, errors }); await ctx.close(); }
  // H29 file:// · inline: 화면은 되고 다시 보기 · 올리기는 없음
  for (const mode of ['file', 'inline']) { const ctx = await browser.newContext(), page = await ctx.newPage(), errs = []; page.on('pageerror', e => errs.push(e.message));
    if (mode === 'file') await page.goto(pathToFileURL(path.join(ROOT, 'index.html')).href); else await page.setContent(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, h) => '<style>' + fs.readFileSync(path.join(ROOT, h), 'utf8') + '</style>').replace(/<script src="([^"]+)"><\/script>/g, (m, s) => '<script>' + fs.readFileSync(path.join(ROOT, s), 'utf8') + '\n</script>'), { waitUntil: 'load' });
    await live(page, { seed: 777, name: '단테' }); await page.click('#b1b-result .hall-open'); const n = await page.locator('.hall-item').count();
    check(`H29 ${mode}: 지난 생애 화면 열림(${mode === 'file' ? '1건' : '저장소 없음 안내'}) · 다시 보기 · 올리기 없음 · 오류 0`, (mode === 'file' ? n === 1 : n === 0) && !/다시 보기|올리기/.test(await text(page, '#screen-past')) && errs.length === 0, { n, errs }); await ctx.close(); }
  }
  await browser.close(); console.log(`\n결과: ${total - fail}/${total} 통과`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
