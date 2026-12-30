// 소재 연결(av.js) 규칙 확인 — 실제 Chromium(Mock DOM 아님). 2026-12-24 Claude, ChatGPT 1차(차단 1 · 수정 2 · 참고 2) 대응.
// 구성(합성 상태 주입과 실제 생애를 나눠 기록한다):
//   R-0x [정적]  승인 변경 되돌림 도구 3종(PT-2 · LT-R2 · 소재)이 승인 문자열 정확히 1회일 때만 되돌리고, 없음 · 2회면 그대로 둠(→ U4-4 비교 실패)
//   R-1x [합성]  실제 생애에서 꺼낸 S 를 복제해 5가지 조합(비모험자+팔나 없음 / 비모험자+팔나 / 모험자+팔나 없음 / 입장 불가 / 입장 가능)으로 바꾼 뒤
//                av 의 순수 고르기(__AV.pick)에 그해 사건 없음 · 지상 사건 · 던전 사건을 넣어 최종 그림 · 곡을 본다. 게임 사건 규칙은 건드리지 않는다.
//   R-2x [실제]  같은 씨앗 실제 생애들을 소리 켬으로 끝까지 고르며, 해마다 상태 · 보인 사건 · 고른 그림 · 곡과 재생 요청 직전 최종 기록(__AV.trace)을 모은다.
//   R-3x [합성]  #15 무거운 장면 빼기 켬 · 끔에서 최종 효과음 · 곡 함수(__AV.finalSfx · finalBgm)
//   R-4x [실제]  #15 켬 · 끔 실제 생애의 재생 요청 직전 최종 효과음 · 곡(__AV.trace)
// 사용: node tests/av_rules_browser_test.js — BROWSER_LOAD=file(기본) | inline. AVR_SEEDS(기본 '7,11,23,41'), AVR_HEAVY_SEEDS(기본 '7,11,23'). 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const SEEDS = (process.env.AVR_SEEDS || '7,11,23,41').split(',').map(s => s.trim()).filter(Boolean);
const HSEEDS = (process.env.AVR_HEAVY_SEEDS || '7,11,23').split(',').map(s => s.trim()).filter(Boolean);
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note).slice(0, 800) : ''}`); };
const info = (k, v) => console.log(`INFO  ${k} ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const LOADER = "<script>(function(){try{var s=document.createElement('script');s.src='av.js';s.async=true;document.body.appendChild(s);}catch(e){}})();</script>";
function inlineHtml() {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, s) => '<script>' + fs.readFileSync(path.join(root, s), 'utf8') + '\n</script>');
  return html.replace(LOADER, () => '<script>' + fs.readFileSync(path.join(root, 'av.js'), 'utf8') + '\n</script>');
}
const DUNGEON_BG = /^bg_dungeon_/;

(async () => {
  // ── R-0x [정적] 되돌림 도구 4종 ──(명예의 전당 script 한 줄은 LT-R2 문자열 사이에 들어가므로 먼저 따로 확인하고 뺀 뒤 나머지를 본다, 2026-12-26)
  {
    const { HALL_INDEX, stripHallIndex } = require('./lib_lt_r2_approved.js');
    const raw = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), noHall = stripHallIndex(raw);
    const tools = [['명예의 전당', [HALL_INDEX, ''], stripHallIndex, raw],
      ['PT-2', require('./lib_pt2_approved.js').PT2_INDEX, require('./lib_pt2_approved.js').stripPt2Index],
      ['LT-R2', require('./lib_lt_r2_approved.js').LT_INDEX, require('./lib_lt_r2_approved.js').stripLtIndex],
      ['소재', require('./lib_av_approved.js').AV_INDEX, require('./lib_av_approved.js').stripAvIndex]];
    for (const [name, [a, b], strip, html = noHall] of tools) {
      const once = html.split(a).length - 1;
      const stripped = strip(html), missing = html.split(a).join(''), dup = html.replace(a, () => a + a);
      check(`R-01 [정적] ${name}: 현재 index.html 에 승인 문자열 정확히 1회 · 되돌리면 그 부분만 바뀜`, once === 1 && stripped !== html && stripped === html.replace(a, () => b), { once });
      check(`R-02 [정적] ${name}: 승인 문자열이 없으면 되돌리지 않음(그대로 → U4-4 비교 실패)`, strip(missing) === missing);
      check(`R-03 [정적] ${name}: 승인 문자열이 2회면 되돌리지 않음(그대로 → U4-4 비교 실패)`, strip(dup) === dup);
    }
  }

  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} os=${process.platform} load=${LOAD} seeds=${SEEDS.join('/')} heavySeeds=${HSEEDS.join('/')}`);

  async function open(heavyOn) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' });
    else await page.goto(require('url').pathToFileURL(path.join(root, 'index.html')).href);
    await page.waitForFunction(() => !!window.__AV, null, { timeout: 10000 });
    await page.evaluate(on => setHeavySoft(on), !!heavyOn);   // 2026-12-25 순서 변경(의도적 시험 변경): 소리를 켜는 클릭보다 먼저 정한다. 뒤에 하면 부하가 클 때 제목 곡 기록 1건이 설정 전에 찍혀 R-40 이 간헐 실패(RN 관문을 끈 판에서도 재현, logs/rn1/act/local/av_race). 검사 조건은 그대로
    if (!(await page.evaluate(() => window.__AV.cfg.sound))) await page.click('#av-sound');   // 소리 켬(클릭이 재생 잠금도 푼다)
    return { ctx, page, errors };
  }

  // 실제 생애 하나를 첫 선택지로 끝까지. 해마다(선택 화면마다) 상태 · 고른 소재를 모으고, 재생 요청 직전 기록(trace)을 번호로 이어 붙인다.
  async function realLife(page, seed) {
    await page.evaluate(() => { const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); });
    await page.fill('#player-name', '시험'); await page.fill('#life-seed', String(seed));
    await page.click('#btn-start');
    await page.waitForFunction(() => !document.getElementById('screen-play').classList.contains('hidden'), null, { timeout: 10000 });
    const samples = [], traces = new Map();
    const grabTrace = async () => { for (const e of await page.evaluate(() => window.__AV.trace())) traces.set(e.n, e); };
    for (let i = 0; i < 4000; i++) {
      if (!(await page.evaluate(() => document.getElementById('screen-result').classList.contains('hidden')))) break;
      const n = await page.locator('#choices button').count();
      if (!n) { await page.waitForTimeout(20); continue; }
      await page.waitForTimeout(30);   // av 는 requestAnimationFrame 뒤에 고른다
      samples.push(await page.evaluate(() => {
        const st = window.__AV.state(), evs = st.yearEvents;
        const areaOf = id => (typeof EVENT_AREA !== 'undefined' && EVENT_AREA[id]) ? EVENT_AREA[id][0] : null;
        return { age: S.age, job: S.job, falna: S.falnaState, enter: !!canEnterDungeon(S), ev: S.currentEventId || null, evArea: areaOf(S.currentEventId),
          dungeonEvs: evs.filter(id => areaOf(id) === 'dungeon'), warHero: evs.some(id => id === 'hero_sacrifice'), bg: st.bg, bgm: st.bgm };
      }));
      if (i % 40 === 0) await grabTrace();
      await page.locator('#choices button').first().click();
    }
    await page.waitForTimeout(300); await grabTrace();
    const endBg = await page.evaluate(() => window.__AV.state().bg);
    await page.click('#btn-restart').catch(() => {});   // 다음 생애(없으면 새 문맥에서)
    return { samples, trace: [...traces.values()].sort((a, b) => a.n - b.n), endBg };
  }

  // ── R-1x [합성] 5가지 조합 × 사건 3가지 ──
  {
    const { ctx, page, errors } = await open(false);
    const life = await realLife(page, SEEDS[0]);   // S 를 실제 생애 끝 상태로 둔 뒤 복제해 쓴다
    const res = await page.evaluate(() => {
      const base = structuredClone(S);
      const ids = Object.keys(EVENT_AREA);
      const dId = ids.find(id => EVENT_AREA[id][0] === 'dungeon'), sId = ids.find(id => EVENT_AREA[id][0] === 'surface' && !['conscript', 'ares_mobilization', 'wargame', 'w3_wargame_support', 'w3_wargame_watch', 'war', 'hero_sacrifice'].includes(id));
      const fam = base.familia || { id: 'hestia' };
      const mk = (job, falna) => {
        const s = structuredClone(base);
        s.location = { regionId: 'orario' }; s.age = 20; s.job = job; s.deepestFloor = 5; s.hp = 80;
        const fl = (s.flags || []).filter(f => f !== 'falna');
        if (falna === 'none') { s.flags = fl; s.falnaState = 'none'; s.falnaHistory = []; s.familia = null; }
        else if (falna === 'sealed') { s.flags = fl; s.falnaState = 'sealed'; s.falnaHistory = [{ age: 15 }]; s.familia = null; }
        else { s.flags = fl.concat('falna'); s.falnaState = 'active'; s.familia = fam; }
        return s;
      };
      const combos = { '비모험자+팔나 없음': mk('merchant', 'none'), '비모험자+팔나': mk('merchant', 'active'), '모험자+팔나 없음': mk('adventurer', 'none'), '입장 불가(봉인)': mk('adventurer', 'sealed'), '입장 가능': mk('adventurer', 'active') };
      const out = { dId, sId, rows: [] };
      for (const [name, s] of Object.entries(combos)) {
        const pv = window.__AV.snap(s); pv.hp = s.hp + 30;   // 앞 해보다 hp 30 감소(전투 곡 조건)
        for (const [evName, evs] of [['사건 없음', []], ['지상 사건', [sId]], ['던전 사건', [dId]], ['던전 사건+hp 감소', [dId]]]) {
          const r = window.__AV.pick(s, 'screen-play', evs, evName.includes('hp') ? pv : null);
          out.rows.push({ combo: name, ev: evName, enter: !!canEnterDungeon(s), avEnter: window.__AV.canDungeon(s), bg: r.bg, bgm: r.bgm });
        }
      }
      return out;
    });
    info('R-1 합성 사건 id', { dungeon: res.dId, surface: res.sId });
    for (const r of res.rows) console.log(`INFO  R-1 [합성] ${r.combo.padEnd(10)} | ${r.ev.padEnd(12)} | 게임 입장 판정=${r.enter} av=${r.avEnter} | 그림=${r.bg} 곡=${r.bgm}`);
    check('R-10 [합성] av 의 던전 입장 판정 = 게임 canEnterDungeon(5조합)', res.rows.every(r => r.enter === r.avEnter));
    check('R-11 [합성] 그해 던전 사건이 없으면(사건 없음 · 지상 사건) 5조합 모두 던전 그림 · 던전 곡 · 전투 곡 아님', res.rows.filter(r => !r.ev.startsWith('던전')).every(r => !DUNGEON_BG.test(r.bg) && r.bgm !== 'dungeon' && r.bgm !== 'battle'), res.rows.filter(r => !r.ev.startsWith('던전')));
    check('R-12 [합성] 던전 사건이 있어도 입장 불가 조합(비모험자+팔나 없음 · 모험자+팔나 없음 · 봉인)은 던전 소재 아님', res.rows.filter(r => r.ev.startsWith('던전') && !r.enter).every(r => !DUNGEON_BG.test(r.bg) && r.bgm !== 'dungeon' && r.bgm !== 'battle') && res.rows.filter(r => r.ev.startsWith('던전') && !r.enter).length === 6);
    check('R-13 [합성] 입장 가능 + 던전 사건이면 던전 그림 · 곡(hp 30 감소면 전투 곡)', res.rows.filter(r => r.combo === '입장 가능' && r.ev.startsWith('던전')).every(r => DUNGEON_BG.test(r.bg) && r.bgm === (r.ev.includes('hp') ? 'battle' : 'dungeon')));
    check('R-14 [합성] 비모험자+팔나: 게임 판정(canEnterDungeon = 팔나 사용 가능)을 그대로 따름 — 던전 사건이 보인 해에만 던전 소재', res.rows.filter(r => r.combo === '비모험자+팔나').every(r => r.ev.startsWith('던전') ? (r.enter && DUNGEON_BG.test(r.bg)) : !DUNGEON_BG.test(r.bg)));
    check('R-15 페이지 오류 · console.error 없음(합성 실행)', errors.length === 0, errors);
    await ctx.close();
  }

  // ── R-2x [실제] 생애들 ──
  const offTraces = [];
  {
    const all = [];
    for (const seed of SEEDS) {
      const { ctx, page, errors } = await open(false);
      const life = await realLife(page, seed);
      all.push(...life.samples.map(x => Object.assign({ seed }, x))); offTraces.push(...life.trace);
      check(`R-20 [실제] 씨앗 ${seed}: 페이지 오류 · console.error 없음 · 선택 ${life.samples.length}회 · 결말 그림 ${life.endBg}`, errors.length === 0 && life.samples.length > 10 && /^bg_end_/.test(life.endBg || ''), errors);
      await ctx.close();
    }
    const cat = x => `${x.job === 'adventurer' ? '모험자' : '비모험자'}+${['active', 'unbound'].includes(x.falna) ? '팔나' : x.falna === 'sealed' ? '봉인' : '팔나 없음'}+${x.enter ? '입장 가능' : '입장 불가'}`;
    const table = {};
    for (const x of all) { const k = cat(x); const t = table[k] || (table[k] = { 표본: 0, 던전사건해: 0, 던전그림: 0, 던전곡: 0 }); t.표본++; if (x.dungeonEvs.length) t.던전사건해++; if (DUNGEON_BG.test(x.bg)) t.던전그림++; if (x.bgm === 'dungeon') t.던전곡++; }
    for (const [k, v] of Object.entries(table)) info(`R-2 [실제] 조합 ${k}`, v);
    const noEv = all.filter(x => !x.dungeonEvs.length);
    check(`R-21 [실제] 던전 사건이 보이지 않은 해(${noEv.length}표본)에는 던전 그림 · 던전 곡 없음`, noEv.every(x => !DUNGEON_BG.test(x.bg) && x.bgm !== 'dungeon'), noEv.filter(x => DUNGEON_BG.test(x.bg) || x.bgm === 'dungeon').slice(0, 5));
    const noEnter = all.filter(x => !x.enter);
    check(`R-22 [실제] 게임 판정 입장 불가 표본(${noEnter.length})에는 던전 그림 · 던전 곡 없음`, noEnter.every(x => !DUNGEON_BG.test(x.bg) && x.bgm !== 'dungeon'), noEnter.filter(x => DUNGEON_BG.test(x.bg)).slice(0, 5));
    const battleOut = all.filter(x => x.bgm === 'battle' && !x.dungeonEvs.length && !x.warHero);
    check('R-23 [실제] 전투 곡은 던전 사건(입장 가능) 또는 흑룡 사건이 보인 해에만', battleOut.length === 0, battleOut.slice(0, 5));
    const dungeonShown = all.filter(x => x.ev && x.evArea === 'dungeon');
    const shownNonAdv = dungeonShown.filter(x => x.job !== 'adventurer' && x.job !== 'supporter'), shownNoEnter = dungeonShown.filter(x => !x.enter);
    info('R-2 [실제] 게임이 보인 던전 영역 사건 표본', { 전체: dungeonShown.length, '모험자 · 서포터 아님': shownNonAdv.length, '입장 불가': shownNoEnter.length, 예: shownNonAdv.concat(shownNoEnter).slice(0, 3) });
    check('R-24 [실제] 게임이 보인 던전 영역 사건 중 입장 불가 상태 0(게임 쪽 불변식 관찰 — 소재와 무관한 게임 규칙 확인)', shownNoEnter.length === 0, shownNoEnter.slice(0, 5));
    check('R-25 [실제] 표본에 던전 그림이 실제로 나온 해가 있음(양성 대조)', all.some(x => DUNGEON_BG.test(x.bg)));
  }

  // ── R-3x [합성] #15 최종 선택 함수 ──
  {
    const { ctx, page, errors } = await open(false);
    const r = await page.evaluate(() => {
      const A = window.__AV, out = {};
      setHeavySoft(true);
      out.onSfx = A.finalSfx(['hurt', 'danger', 'monster', 'loss', 'year']); out.onSfx2 = A.finalSfx(['hurt', 'heal', 'loss', 'levelup']);
      out.onBgm = ['battle', 'war', 'sorrow', 'dungeon', 'town', 'hometown'].map(n => [n, A.finalBgm(n)]);
      setHeavySoft(false);
      out.offSfx = A.finalSfx(['hurt', 'danger', 'monster', 'loss', 'year']); out.offSfx2 = A.finalSfx(['hurt', 'heal', 'loss', 'levelup']);
      out.offBgm = ['battle', 'war', 'sorrow', 'dungeon', 'town', 'hometown'].map(n => [n, A.finalBgm(n)]);
      out.region = A.finalBgm.toString();
      return out;
    });
    info('R-3 [합성] #15 켬', { sfx: [r.onSfx, r.onSfx2], bgm: r.onBgm });
    info('R-3 [합성] #15 끔', { sfx: [r.offSfx, r.offSfx2], bgm: r.offBgm });
    const H = ['hurt', 'danger', 'monster', 'loss'];
    check('R-30 [합성] #15 켬: 부상 · 위험 · 몬스터 · 상실 효과음 빠짐', !r.onSfx.concat(r.onSfx2).some(n => H.includes(n)) && JSON.stringify(r.onSfx) === '["year"]' && JSON.stringify(r.onSfx2) === '["heal","levelup"]');
    check('R-31 [합성] #15 켬: 전투 · 전쟁 · 슬픔 곡 → 지역 곡, 그 밖 곡 그대로', r.onBgm.every(([n, f]) => ['battle', 'war', 'sorrow'].includes(n) ? (f !== n && ['town', 'hometown', 'far_east', 'forest'].includes(f)) : f === n));
    check('R-32 [합성] #15 끔: 효과음 그대로(뒤 2개) · 곡 그대로', JSON.stringify(r.offSfx) === '["loss","year"]' && JSON.stringify(r.offSfx2) === '["loss","levelup"]' && r.offBgm.every(([n, f]) => f === n));
    check('R-33 페이지 오류 · console.error 없음(#15 합성)', errors.length === 0, errors);
    await ctx.close();
  }

  // ── R-4x [실제] #15 켬 · 끔 실제 생애의 재생 요청 직전 최종 기록 ──
  {
    const onTraces = [];
    for (const seed of HSEEDS) {
      const { ctx, page, errors } = await open(true);
      const life = await realLife(page, seed);
      onTraces.push(...life.trace);
      check(`R-40 [실제] #15 켬 씨앗 ${seed}: 오류 없음 · 기록 ${life.trace.length}건 · 모두 heavy=true`, errors.length === 0 && life.trace.length > 0 && life.trace.every(e => e.heavy === true), errors);
      await ctx.close();
    }
    const H = ['hurt', 'danger', 'monster', 'loss'], HB = ['battle', 'war', 'sorrow'];
    const cnt = (tr, k, field, names) => { const o = {}; for (const e of tr.filter(e => e.k === k)) for (const n of [].concat(e[field])) if (names.includes(n)) o[n] = (o[n] || 0) + 1; return o; };
    const onS = onTraces.filter(e => e.k === 'sfx'), onB = onTraces.filter(e => e.k === 'bgm');
    info('R-4 [실제] #15 켬 요청된 무거운 효과음(빼기 전)', cnt(onTraces, 'sfx', 'req', H));
    info('R-4 [실제] #15 켬 요청된 무거운 곡(바꾸기 전)', cnt(onTraces, 'bgm', 'req', HB));
    info('R-4 [실제] #15 켬 최종 곡 목록', [...new Set(onB.map(e => e.fin))]);
    check(`R-41 [실제] #15 켬: 최종 효과음(${onS.length}건)에 부상 · 위험 · 몬스터 · 상실 없음`, onS.every(e => !e.fin.some(n => H.includes(n))), onS.filter(e => e.fin.some(n => H.includes(n))).slice(0, 5));
    check(`R-42 [실제] #15 켬: 최종 곡(${onB.length}건)에 전투 · 전쟁 · 슬픔 없음, 요청이 그 곡이면 지역 곡으로`, onB.every(e => !HB.includes(e.fin) && (HB.includes(e.req) ? e.fin === e.region : e.fin === e.req)), onB.filter(e => HB.includes(e.fin) || (HB.includes(e.req) && e.fin !== e.region)).slice(0, 5));
    const offS = offTraces.filter(e => e.k === 'sfx'), offB = offTraces.filter(e => e.k === 'bgm');
    info('R-4 [실제] #15 끔 최종 무거운 효과음', cnt(offTraces, 'sfx', 'fin', H));
    info('R-4 [실제] #15 끔 최종 무거운 곡', cnt(offTraces, 'bgm', 'fin', HB));
    check(`R-43 [실제] #15 끔: 최종 효과음(${offS.length}건) = 요청 중복 없앤 뒤 마지막 2개(빼는 것 없음)`, offS.every(e => { const u = []; for (const n of e.req) if (!u.includes(n)) u.push(n); return JSON.stringify(u.slice(-2)) === JSON.stringify(e.fin); }) && offS.every(e => e.heavy === false));
    check(`R-44 [실제] #15 끔: 최종 곡(${offB.length}건) = 요청 곡(바꾸지 않음)`, offB.every(e => e.fin === e.req && e.heavy === false));
    check('R-45 [실제] #15 끔 생애들에 무거운 효과음이 실제로 재생 요청됨(양성 대조)', Object.keys(cnt(offTraces, 'sfx', 'fin', H)).length > 0);
    check('R-46 [실제] #15 켬 생애들에 무거운 효과음 요청이 있었고 모두 빠짐(양성 대조)', Object.keys(cnt(onTraces, 'sfx', 'req', H)).length > 0);
  }

  await browser.close();
  console.log(`SUMMARY ${total - fail}/${total} PASS`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
