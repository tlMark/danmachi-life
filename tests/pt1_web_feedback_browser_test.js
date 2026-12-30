// PT-1(2026-12-11 루카 웹 플레이 피드백) 결과 불변 화면 기능 확인. 실제 Chromium 에서 index.html 을 연다(Mock DOM 아님).
// 항목: 무작위 이름 · 도움말 툴팁 · 시간 흐름(속도 반영) · 성찰 카드 보조 정보 · 대장장이 사건 화면 문구.
// 표기: [실제 진행] = 시작 화면에서 환생하기를 실제로 눌러 게임 흐름으로 진행. [합성 주입] = page.evaluate 로 S 를 직접 바꾼 상태(실제 생애 결과 아님).
// 사용: node tests/pt1_web_feedback_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..');
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
function inlineHtml() {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(root, src), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note).slice(0, 600) : ''}`); };
async function open(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 1100, height: 800 } });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
  return page;
}
// 다음 해로 / 사건 첫 선택지를 눌러 age 까지 간다(성찰 카드는 '마음에 담기'). flow=true 면 '다음 해로'는 누르지 않고 기다린다.
async function playTo(page, age, flow) {
  for (let i = 0; i < 4000; i++) {
    const st = await page.evaluate(() => ({ age: S.age, end: document.getElementById('screen-result').classList.contains('active'), bs: [...document.querySelectorAll('#choices button')].map(b => b.textContent) }));
    if (st.end || st.age >= age) return st;
    if (!st.bs.length) { await page.waitForTimeout(20); continue; }
    if (st.bs.includes('마음에 담기')) { await page.locator('#choices button', { hasText: '마음에 담기' }).click(); continue; }
    if (st.bs.length === 1 && st.bs[0] === '다음 해로') { if (flow) { await page.waitForTimeout(20); continue; } await page.locator('#choices button').first().click(); continue; }
    await page.locator('#choices button').first().click();
  }
  return null;
}
const stateKey = () => JSON.stringify({ ...S, logHistory: S.logHistory.map(h => [h.age, h.type]) });   // 화면 문구 차이(대장장이 사건)는 logHistory 글에만 → 글은 뺀다
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD}`);
  const errors = [];
  // ① 도움말 툴팁 · 이름 자리표시
  let page = await open(browser, errors);
  const tips = await page.evaluate(() => [...document.querySelectorAll('.help')].map(h => [h.closest('.help-row, .opt-row, .timebar-row') ? 'ok' : 'loose', (h.getAttribute('data-tip') || '').length, h.tabIndex]));
  check('PT1-1 도움말 6개(시드 · 성찰 · 무거운 장면 요약 · 무거운 장면 빼기 · 시간 흐름 · 자동 결정) 모두 글 · 키보드 초점', tips.length === 6 &&   // 2026-12-24 UI-2 연인 성별 칸 삭제로 7 → 6(의도적 시험 변경)   // 2026-12-17 W14 활성화로 '연인 성별' 도움말 1개 추가(의도적 시험 변경)   // 2026-12-16 #15 활성화로 '무거운 장면 빼기' 도움말 1개 추가(의도적 시험 변경)
    tips.every(t => t[0] === 'ok' && t[1] > 20 && t[2] === 0), tips);
  await page.focus('.help-row .help');
  const tipShown = await page.evaluate(() => getComputedStyle(document.querySelector('.help-row .help'), '::after').display);
  check('PT1-2 초점을 받으면 툴팁 표시(모바일 탭 포함)', tipShown === 'block', tipShown);
  check('PT1-3 이름 칸 자리표시 "비워 두면 무작위"', (await page.getAttribute('#player-name', 'placeholder')).includes('무작위'));
  // ② 무작위 이름: 빈 칸 + 시드 → 이름 있음 · 저장 안 함 · 같은 시드면 같은 이름 · S 는 이름을 친 생애와 같음
  await page.fill('#player-name', ''); await page.fill('#life-seed', '2026');
  await page.click('#btn-start'); await page.waitForSelector('#screen-play.active');
  const r1 = await page.evaluate(() => ({ name: playerName, inList: PT_NAMES.includes(playerName), stored: (() => { try { return localStorage.getItem('danmachi.playerName'); } catch (_) { return 'denied'; } })() }));   // inline(about:blank)은 저장소 접근 거부
  await playTo(page, 12, false); const s1 = await page.evaluate(stateKey);
  check('PT1-4 [실제 진행] 빈 이름 → 목록의 무작위 이름 · 저장소에 남기지 않음(inline 은 저장소 없음)', r1.inList && (r1.stored === null || (LOAD === 'inline' && r1.stored === 'denied')), r1);
  await page.evaluate(() => { switchScreen('screen-start'); }); await page.fill('#player-name', ''); await page.fill('#life-seed', '2026');
  await page.click('#btn-start'); await page.waitForSelector('#screen-play.active');
  const r2 = await page.evaluate(() => playerName); await playTo(page, 12, false); const s2 = await page.evaluate(stateKey);
  check('PT1-5 [실제 진행] 같은 시드 → 같은 이름 · 같은 생애', r2 === r1.name && s1 === s2, { r1: r1.name, r2, same: s1 === s2 });
  await page.evaluate(() => { switchScreen('screen-start'); }); await page.fill('#player-name', '테스트'); await page.fill('#life-seed', '2026');
  await page.click('#btn-start'); await page.waitForSelector('#screen-play.active');
  const r3 = await page.evaluate(() => playerName); await playTo(page, 12, false); const s3 = await page.evaluate(stateKey);
  check('PT1-6 [실제 진행] 이름을 친 생애와 S 같음(이름은 S 밖) · 친 이름 유지', r3 === '테스트' && s3 === s1, { r3, same: s3 === s1 });
  await page.evaluate(() => { try { localStorage.removeItem('danmachi.playerName'); } catch (_) {} });
  await page.context().close();
  // ③ 시간 흐름: 꺼짐 = 기다려도 그대로 · 켜짐 = 저절로 넘어감 · 아주 빠르게가 느리게보다 빠름 · 결과는 손으로 누른 생애와 같음
  page = await open(browser, errors);
  await page.fill('#life-seed', '31337'); await page.evaluate(() => { const t = document.getElementById('reflect-show'); if (t.checked) t.click(); });
  await page.click('#btn-start'); await page.waitForSelector('#screen-play.active');
  const flow0 = await page.evaluate(() => ({ flow: ptTimeFlow(), text: document.getElementById('time-flow').textContent }));
  check('PT1-7 시간 흐름 기본 꺼짐(이전 동작과 같음) · 단추 글 "▶ 저절로 넘기기"', flow0.flow === false && flow0.text === '▶ 저절로 넘기기', flow0);
  await page.waitForFunction(() => [...document.querySelectorAll('#choices button')].length > 0);
  await page.locator('#choices button').first().click();   // 첫 사건 선택 → 다음 해로
  await page.waitForFunction(() => [...document.querySelectorAll('#choices button')].some(b => b.textContent === '다음 해로'));
  const a0 = await page.evaluate(() => S.age); await page.waitForTimeout(2500); const a1 = await page.evaluate(() => S.age);
  check('PT1-8 꺼짐: 2.5초 기다려도 해가 넘어가지 않음', a0 === a1, { a0, a1 });
  // UI-1(루카 2026-12-23, 의도적 시험 변경): 단추 하나 — 일시정지 숨김, 속도 칸은 켰을 때만
  const ui0 = await page.evaluate(() => ({ pause: getComputedStyle(document.getElementById('auto-pause')).display, speed: !!document.getElementById('auto-speed').offsetParent }));
  await page.click('#time-flow'); await page.selectOption('#auto-speed', '0.25');
  const ui1 = await page.evaluate(() => ({ speed: !!document.getElementById('auto-speed').offsetParent, text: document.getElementById('time-flow').textContent }));
  check('UI1-1 일시정지 단추 숨김 · 속도 칸은 꺼짐=숨김 / 켜짐=보임 · 단추 글 "⏸ 멈추기"', ui0.pause === 'none' && !ui0.speed && ui1.speed && ui1.text === '⏸ 멈추기', { ui0, ui1 });
  await page.click('#time-flow'); await page.click('#time-flow');   // 바꾼 속도로 다시 예약
  const t0 = Date.now(); await page.waitForFunction(a => S.age > a || ![...document.querySelectorAll('#choices button')].some(b => b.textContent === '다음 해로'), a1, { timeout: 5000 }); const fast = Date.now() - t0;
  check('PT1-9 켜면 이미 떠 있는 "다음 해로"도 저절로 넘어감(아주 빠르게 ≈ 375ms)', fast < 1500, fast);
  const prog = await page.evaluate(() => document.getElementById('timebar-age').textContent);
  check('PT1-10 위 시간 막대에 나이 표시', /^\d+세/.test(prog), prog);
  await page.context().close();
  // 속도 비교: 느리게(2) 대 아주 빠르게(0.25) — 다음 해로 하나가 저절로 눌리기까지 걸린 시간
  async function flowDelay(speed) {
    const p = await open(browser, errors);
    await p.evaluate(() => ptSetTimeFlow(true));
    await p.fill('#life-seed', '31337'); await p.evaluate(() => { const t = document.getElementById('reflect-show'); if (t.checked) t.click(); });
    await p.click('#btn-start'); await p.waitForSelector('#screen-play.active');
    await p.selectOption('#auto-speed', String(speed));
    await p.waitForFunction(() => [...document.querySelectorAll('#choices button')].length > 0);
    await p.locator('#choices button').first().click();
    const t = Date.now(); const age = await p.evaluate(() => S.age);
    await p.waitForFunction(a => S.age > a || document.getElementById('screen-result').classList.contains('active'), age, { timeout: 20000 });
    const d = Date.now() - t; await p.evaluate(() => ptSetTimeFlow(false)); await p.context().close(); return d;
  }
  const slow = await flowDelay(2), quick = await flowDelay(0.25);
  check('PT1-11 속도 반영: 느리게 > 아주 빠르게(글 길이만큼 더 기다림: 1.5~7초 × 배율)', slow > 2500 && slow < 15500 && quick < 2600 && slow > quick * 3, { slow, quick });
  // 같은 시드에서 시간 흐름으로 간 생애 = 손으로 '다음 해로'를 누른 생애
  async function lifeKey(flow) {
    const p = await open(browser, errors);
    if (flow) await p.evaluate(() => ptSetTimeFlow(true));
    await p.fill('#life-seed', '424242'); await p.evaluate(() => { const t = document.getElementById('reflect-show'); if (t.checked) t.click(); });
    await p.click('#btn-start'); await p.waitForSelector('#screen-play.active');
    await p.evaluate(() => setAutoSpeed(0.25));   // 속도 칸은 저절로 넘기기를 켰을 때만 보인다(UI-1)
    await playTo(p, 30, flow); const k = await p.evaluate(stateKey);
    await p.evaluate(() => { ptSetTimeFlow(false); setAutoSpeed(1); }); await p.context().close(); return k;
  }
  const kManual = await lifeKey(false), kFlow = await lifeKey(true);
  check('PT1-12 [실제 진행] 시드 424242 30세까지: 시간 흐름 생애 = 손으로 누른 생애(S 전체)', kManual === kFlow, { len: [kManual.length, kFlow.length] });
  // ④ 성찰 카드 보조 정보 · 예시 답
  page = await open(browser, errors);
  await page.fill('#life-seed', '4'); await page.evaluate(() => { const t = document.getElementById('reflect-show'); if (!t.checked) t.click(); });
  await page.click('#btn-start'); await page.waitForSelector('#screen-play.active');
  for (let i = 0; i < 200; i++) { if (await page.evaluate(() => !!document.querySelector('#choices button[data-reflection]'))) break; const bs = await page.locator('#choices button').count(); if (bs) await page.locator('#choices button').first().click(); else await page.waitForTimeout(20); }
  const card = await page.evaluate(() => { const box = [...document.querySelectorAll('#log .entry.reflection')].pop(); return { age: S.age, det: [...box.querySelectorAll('.reflect-detail')].map(x => x.textContent), chips: [...document.querySelectorAll('#choices button[data-reflection="answer"]')].map(x => x.textContent), input: !!document.querySelector('.reflect-input'), choiceBtns: [...document.querySelectorAll('#choices button')].map(b => b.textContent), refl: (S.reflections || []).length, bold: box.querySelectorAll('b').length }; });
  check('PT1-13 [실제 진행] 5세 카드: 재능 · 인연 · 곁에 있는 사람 · 최근 있었던 일 줄', card.age === 5 && card.det[0].startsWith('타고난 재능:') && card.det.some(t => t.startsWith('곁에 있는 사람:')) && card.det.some(t => t === '최근 있었던 일:'), card);
  check('PT1-14 답 선택지 4개 · 직접 적기 · 마음에 담기 · 끄기, 글 칸은 아직 없음 · <b> 0', card.chips.length === 4 && !card.input && card.choiceBtns.join('|') === '친구|반짝이는 돌멩이|모험자 이야기책|따뜻한 저녁밥|직접 적기|마음에 담기|다음부터 띄우지 않기' && card.bold === 0, card);
  // UI-1(루카 2026-12-23, 의도적 시험 변경): 성찰 답은 선택지, 직접 적기도 선택지
  await page.locator('#choices button', { hasText: '직접 적기' }).click();
  const chip = await page.evaluate(() => ({ vis: !!document.querySelector('#choices .reflect-input').offsetParent, save: !!document.querySelector('#choices button[data-reflection="write"]'), focus: document.activeElement === document.querySelector('#choices .reflect-input'), age: S.age, n: (S.reflections || []).length }));
  check('PT1-15 직접 적기 → 글 칸 · 적어 두기가 열리고 초점이 감, 해와 기록은 그대로', chip.vis && chip.save && chip.focus && chip.age === card.age && chip.n === card.refl, chip);
  await page.locator('#choices button[data-reflection="answer"]').first().click();
  const saved = await page.evaluate(() => S.reflections.map(r => r.text));
  check('PT1-16 답 선택지를 고르면 그 글이 남긴 말로 저장', saved[saved.length - 1] === card.chips[0], saved);
  { const line = await page.evaluate(() => { const b = [...document.querySelectorAll('#log .entry.reflection')].pop(); return (b.querySelector('.reflect-answer') || {}).textContent; });
    check('UI1-2 고른 답이 카드에도 한 줄로 남음', line === '남긴 말: ' + card.chips[0], line); }
  // UI-1 자동 결정 + 시간 단추: 멈추면 자동 고르기도 멈추고, 다시 누르면 이어 간다. 멈춘 채 자동을 끄면 멈춘 상태를 지킨다
  { const q = await open(browser, errors);
    await q.fill('#life-seed', '31337'); await q.evaluate(() => { const t = document.getElementById('reflect-show'); if (t.checked) t.click(); });
    await q.click('#btn-start'); await q.waitForSelector('#choices button');
    await q.check('#auto'); await q.selectOption('#auto-speed', '0.25'); await q.locator('#choices button').first().click();
    await q.waitForFunction(() => S.age >= 6, null, { timeout: 30000 });
    await q.click('#time-flow'); const a = await q.evaluate(() => ({ age: S.age, n: S.logHistory.length, text: document.getElementById('time-flow').textContent }));
    await q.waitForTimeout(1500); const b = await q.evaluate(() => ({ age: S.age, n: S.logHistory.length }));
    check('UI1-3 [실제 진행] 자동 결정 중 "⏸ 멈추기" → 자동 고르기 · 해 넘김 모두 멈춤', a.text === '▶ 저절로 넘기기' && a.age === b.age && a.n === b.n, { a, b });
    await q.click('#time-flow'); await q.waitForFunction(x => S.age > x || S.cause, b.age, { timeout: 20000 });
    check('UI1-4 다시 누르면 이어 감', true);
    if (!(await q.evaluate(() => !!S.cause))) {
      await q.click('#time-flow'); await q.waitForTimeout(600); await q.uncheck('#auto');
      const c = await q.evaluate(() => ({ age: S.age, n: S.logHistory.length, q: autoPausedQueue.length, p: autoPaused, f: ptTimeFlow() })); await q.waitForTimeout(1500);
      const d = await q.evaluate(() => ({ age: S.age, n: S.logHistory.length, text: document.getElementById('time-flow').textContent }));
      check('UI1-5 멈춘 채 자동 결정을 끄면 그대로 멈춰 있음(미뤄 둔 고르기 버림)', c.age === d.age && c.n === d.n && c.q === 0 && !c.p && !c.f && d.text === '▶ 저절로 넘기기', { c, d });
    }
    // 2026-12-28 FX2 활성화(의도적 시험 변경): 농부의 휴식 · 유년기의 일은 '달라지는 것이 없음' → 실제 배율 안내
    // 초점 안내 줄: 상태별 문구(합성: S.job · 선택값만 바꿔 읽고 되돌림)
    const notes = await q.evaluate(() => { const sel = document.getElementById('b2-focus'), j = S.job, out = {}; const f = (job, v, dis) => { S.job = job; return u3FocusNote({ value: v, disabled: !!dis }); };
      out.off = f(j, 'auto', true); out.auto = f(j, 'auto'); out.train = f(j, 'training'); out.dun = f('adventurer', 'dungeon'); out.restA = f('adventurer', 'rest'); out.restN = f('farmer', 'rest'); out.workC = f('child', 'work'); S.job = j; u3RenderBar(); out.shown = (document.querySelector('#u3-bar .u3-note') || {}).textContent; return out; });
    check('UI1-6 [합성] 올해의 초점 안내: 배율은 B2_DATA 값 · 직업별 실제 효과(FX2)와 맞음 · 화면에 표시', notes.off.includes('12세') && notes.train.includes('1.5배') && notes.train.includes('바꾸기 전까지') && notes.dun.includes('던전 사건') && notes.restA.includes('0.7배') && notes.restN.includes('1.5배') && notes.restN.includes('0.7배') && !notes.restN.includes('던전') && notes.workC.includes('직업을 고르는 사건') && notes.workC.includes('1.5배') && !!notes.shown, notes);
    const rows = await q.evaluate(() => { const t = ['사건 · 축제가 열렸다 — 미확인(괴물제(2차 자료 N-F1 · 판단 S-1))', '종족 · 휴먼 — 게임 고유', '겪은 사건 43종 — 원작 확정 0 · 추론 0', '1. 벨 · 오라리오 휴먼 · 향년 20세 — <b>끝</b>', '업적 0/8: ??? · ???', '그냥 줄'].join('\n'); const e = b1bListEl('b1b-list', t); return { same: e.textContent === t, kinds: [...e.querySelectorAll('.b1b-row')].map(r => r.className.split('-').pop()), g: [...e.querySelectorAll('.b1b-c-g')].map(x => x.textContent), b: e.querySelectorAll('b').length }; });
    check('UI1-7 [합성] 끝 화면 목록: 줄을 나눠 그려도 글(textContent)은 그대로 · 등급 꼬리표 · <b> 0', rows.same && rows.kinds.join() === 'src,src,plain,past,kv,plain' && rows.g.join() === '미확인,게임 고유' && rows.b === 0, rows);
    await q.evaluate(() => { ptSetTimeFlow(false); setAutoSpeed(1); }); await q.context().close(); }
  // ⑤ 대장장이 사건 화면 문구 [합성 주입]
  const forge = await page.evaluate(() => {
    const e = EVENTS.find(x => x.id === 'blacksmith_forge'), orig = e.text;
    const prev = S.devAbilities; S.devAbilities = undefined; const plain = ptEventText(e);
    S.devAbilities = Object.freeze([{ id: 'blacksmith', rank: 0, exp: 0 }]); const held = ptEventText(e);
    S.devAbilities = prev; const other = ptEventText(EVENTS.find(x => x.id === 'magic_sword_crozzo'));
    return { orig, plain, held, dataSame: e.text === orig, other };
  });
  check('PT1-17 [합성 주입] 단야 없음 → 일반 솜씨 문구 · 단야 있음 → 원래 문구 · 사건 데이터 불변', forge.plain === '대장간에서 갈고닦은 솜씨로 직접 무기를 벼려냈다.' && forge.held === forge.orig && forge.dataSame && forge.orig.includes('단야'), forge);
  // ⑥ D-FALNA_I0 안 B 관문 [합성 주입]: 꺼짐 = 이전 동작(능력치로 이월) · 켬 = 능력치 I0 + 숨은 기반(잠재력 × 2.5). 2026-12-15 활성화 뒤 디스크 기본값은 켬
  const falna = await page.evaluate(() => {
    const real = S, out = { gateDefault: FALNA_I0_GATES.atGrant };
    const run = on => {
      S = JSON.parse(JSON.stringify(real)); S.flags = (S.flags || []).filter(f => f !== 'falna'); S.level = 0; S.hidden = 0; S.excelia = 0; S.potential = 20;
      S.abil = { str: 0, vit: 0, dex: 0, agi: 0, mag: 0 }; S.familia = gachaData.familias.find(f => f.id === 'loki'); S.falnaAt = S.age; S.age = Math.max(S.age, 12);
      const g0 = FALNA_I0_GATES.atGrant; FALNA_I0_GATES.atGrant = on; checkFalna(); FALNA_I0_GATES.atGrant = g0;   // 2026-12-15 활성화 뒤: 원래 값(켬)으로 되돌림
      return { falna: S.flags.includes('falna'), level: S.level, abil: GameCore.Growth.getAbilityTotal(S), hidden: S.hidden, potential: S.potential, power: S.power };
    };
    try { out.off = run(false); out.on = run(true); } finally { S = real; }
    return out;
  });
  // 2026-12-15 팔나 I0 활성화(루카 요청 "켜 주시고") 의도적 시험 변경: 디스크 관문 기본값 = 켬. 꺼짐 동작(이전 현행)은 합성 주입 run(false) 로 계속 확인한다.
  check('PT1-19 [합성 주입] 팔나 I0 관문 기본 켬(2026-12-15 활성화) · 꺼짐 = 능력치로 이월(이전 동작)', falna.gateDefault === true && falna.off.falna && falna.off.abil > 0 && falna.off.potential === 0, falna);
  check('PT1-20 [합성 주입] 관문 켬 = 능력치 합 0(I0) · 숨은 기반 50(잠재력 20 × 2.5) · 잠재력 0 · Lv.1 · 전투력 > 0', falna.on.falna && falna.on.level === 1 && falna.on.abil === 0 && falna.on.hidden === 50 && falna.on.potential === 0 && falna.on.power > 0, falna);
  // ⑦ 의견 · 오류 남기기 [합성 주입]: 설문지 주소가 없으면 그리지 않음 · 있으면 사이트 안 iframe(누를 때만) · 이름은 보내지 않음
  const fb = await page.evaluate(() => {
    const out = {};
    const saved = { url: PT_FEEDBACK.url, entryInfo: PT_FEEDBACK.entryInfo };   // 2026-12-12 실제 설문지 연결 뒤: 빈 주소 경우를 합성으로 만든 뒤 끝에서 되돌린다
    PT_FEEDBACK.url = ''; PT_FEEDBACK.entryInfo = '';
    renderPtFeedback(S); out.emptyHtml = document.getElementById('pt-feedback').innerHTML;
    playerName = '비밀이름';
    PT_FEEDBACK.url = 'https://docs.google.com/forms/d/e/TEST/viewform'; PT_FEEDBACK.entryInfo = 'entry.222';
    renderPtFeedback(S);
    const box = document.getElementById('pt-feedback'), btn = box.querySelector('button.pt-feedback-open'), a = box.querySelector('a.pt-feedback-link');
    out.note = (box.querySelector('.b1b-note') || {}).textContent || ''; out.noteBreak = out.note.includes('(구글 설문지).\n게임은') && getComputedStyle(box.querySelector('.b1b-note')).whiteSpace.includes('pre-line'); out.btn = !!btn; out.frameBefore = box.querySelectorAll('iframe').length; out.href = a && a.href; out.target = a && a.target;
    btn.click(); const f = box.querySelector('iframe.pt-feedback-frame'); out.frameSrc = f && f.getAttribute('src'); out.frames = box.querySelectorAll('iframe').length;
    btn.click(); out.framesAfterClose = box.querySelectorAll('iframe').length;
    out.info = decodeURIComponent((out.href.split('entry.222=')[1] || ''));
    PT_FEEDBACK.url = 'http://evil.example/'; renderPtFeedback(S); out.badHtml = box.innerHTML;
    PT_FEEDBACK.url = saved.url; PT_FEEDBACK.entryInfo = saved.entryInfo;
    return out;
  });
  check('PT1-21 [합성 주입] 설문지 주소 없음 → 아무것도 그리지 않음 · 구글 설문지 주소가 아니면 거부', fb.emptyHtml === '' && fb.badHtml === '', fb);
  check('PT1-22 [합성 주입] 단추를 누를 때만 사이트 안 설문(iframe, embedded=true) · 다시 누르면 닫힘 · 새 창 링크 · 안내는 게임이 넣는 정보 범위만(이메일 언급 없음) · 첫 문장 뒤 줄바꿈', fb.noteBreak && !fb.note.includes('이메일') && fb.note.includes('넣지 않습니다') && fb.btn && fb.frameBefore === 0 && fb.frames === 1 && /embedded=true/.test(fb.frameSrc) && /usp=pp_url&entry\.222=/.test(fb.frameSrc) && fb.framesAfterClose === 0 && fb.target === '_blank', fb);
  check('PT1-23 [합성 주입] 미리 채운 정보: 시드 · 생애 요약 포함, 플레이어 이름 미포함 · 브라우저는 종류 이름만(판 번호 · 운영체제 · 기기 문자열 없음)', fb.info.startsWith('시드: ') && fb.info.includes('생애: ') && !fb.info.includes('비밀이름') && /\n브라우저: (Chrome|Edge|Firefox|Safari|기타)$/.test(fb.info) && !/Mozilla|Windows|Macintosh|Mac OS|Linux|X11|Android|iPhone|HeadlessChrome\/\d/.test(fb.info), fb.info);
  await page.context().close();
  check('PT1-18 페이지 오류 · console.error 0', errors.length === 0, errors);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (pt1_web_feedback_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
