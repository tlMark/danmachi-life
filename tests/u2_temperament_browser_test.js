// U2 QA1(ChatGPT 1차 2026-12-13 수정 1): 상태 패널의 '기질' 표시 조건이 기존 표시 경로와 같은지 확인(실제 Chromium, Mock DOM 아님).
// 기존 경로: renderStats 의 #familia 줄 ' · 기질: …'(F1D4A N4-4c, 사용자 결정 2026-11-30 N4C-1~5 가: 2~4세 기질 결정 사건 1회 · 4종 · 표시 · 기록만).
// 기질은 플레이어(또는 자동 진행)가 그 사건에서 직접 고른 값이라 따로 숨기는 공개 조건이 없다 — 고른 해부터 #familia 에 바로 붙는다. U2 도 같은 조건이어야 한다.
// 표기: [정적] 소스 검사 · [실제 진행] 시작 화면 → 환생하기 → 첫 선택지를 눌러 진행 · [합성 주입] page.evaluate 로 S.temperament 를 바꾼 뒤 renderStats() (실제 생애 아님).
// 사용: node tests/u2_temperament_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const LIFE_SEED = process.env.U_LIFE_SEED || '9';   // 2026-12-18 W15 활성화(루카 카드) 의도적 시험 변경: 시드 7 은 켠 뒤 20세에 이레귤러(w15_irregular)로 사망 → 시드 9(끈 사본에서는 시드 7 그대로 27/27 확인). 판정 기준은 그대로. 이전 값 '7'
function inlineHtml() {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, s) => '<script>' + fs.readFileSync(path.join(root, s), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };
// 화면에서 읽는 두 값: 기존 #familia 의 ' · 기질: X' 와 U2 패널 '기질' 줄
const READ = () => {
  const fam = document.getElementById('familia').textContent;
  const m = fam.match(/ · 기질: (.+)$/);
  const rows = [...document.querySelectorAll('#u2-panel .u2-kv')].filter(r => (r.querySelector('.k') || {}).textContent === '기질');
  return { age: S.age, t: S.temperament ? { id: S.temperament.id, at: S.temperament.at } : null, old: m ? m[1] : null, u2: rows.length ? rows[0].querySelector('.v').textContent : null, n: rows.length };
};

(async () => {
  const src = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
  const COND = 'if (S.temperament && TEMPERAMENTS[S.temperament.id])';
  const lines = src.split('\n');
  const oldLine = lines.find(l => l.includes(COND) && l.includes("$('familia').textContent +="));
  const u2Line = lines.find(l => l.includes(COND) && l.includes("u2Row(pb, '기질'"));
  check('UT-1 [정적] 기존 #familia 기질 조건과 U2 기질 조건이 같은 식(공개 조건 추가 · 누락 없음)', !!oldLine && !!u2Line && src.split(COND).length - 1 >= 2, [oldLine, u2Line]);
  check('UT-2 [정적] 기질은 결정 사건(fx.temperament → applyTemperament)에서만 정해지고 새 생애에서 null 로 초기화', /if \(fx\.temperament\) applyTemperament\(fx\.temperament\);/.test(src) && /S\.temperament = null;/.test(src));

  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD} seed=${LIFE_SEED}`);
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    const tag = `${w}px`;
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage(); page.setDefaultTimeout(30000);
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
    await page.evaluate(() => { const r = document.getElementById('reflect-show'); if (r.checked) r.click(); });
    const startLife = async () => {
      await page.fill('#player-name', '벨'); await page.fill('#life-seed', LIFE_SEED);
      await page.click('#btn-start');
      await page.waitForFunction(() => !document.getElementById('screen-play').classList.contains('hidden'), null, { timeout: 10000 });
    };
    await startLife();
    // [실제 진행] 출생 직후
    const b = await page.evaluate(READ);
    check(`UT-3 ${tag} [실제 진행] 출생 직후: 기질 없음 · 기존 · U2 모두 표시 없음`, b.t === null && b.old === null && b.u2 === null, b);
    // [실제 진행] 22세까지 해마다 비교 + 기질 결정 사건이 화면에 떠 있는(아직 고르지 않은) 순간도 비교
    const seen = []; let mism = [], pending = null, first = null, age = 0;
    for (let i = 0; i < 400 && age < 22; i++) {
      const n = await page.locator('#choices button').count();
      if (!n) { await page.waitForTimeout(50); continue; }
      const v = await page.evaluate(READ);
      seen.push(v);
      if (v.old !== v.u2 || v.n > 1) mism.push(v);
      if (!pending && !v.t) {
        const labels = await page.$$eval('#choices button', bs => bs.map(x => x.textContent));
        if (labels.some(l => l.includes('처음 보는 것마다'))) pending = { ...v, labels: labels.length };
      }
      if (v.t && !first) first = v;
      await page.locator('#choices button').first().click();
      age = parseInt(await page.textContent('#timebar-age'), 10) || 0;
    }
    const last = await page.evaluate(READ); seen.push(last); if (last.old !== last.u2) mism.push(last);
    check(`UT-4 ${tag} [실제 진행] 0~22세 매 결정마다 U2 기질 = 기존 #familia 기질(없음 포함, ${seen.length}회 비교)`, mism.length === 0 && seen.length > 10, mism.slice(0, 3));
    check(`UT-5 ${tag} [실제 진행] 기질 결정 사건이 떠 있고 아직 고르지 않았을 때: 기존 · U2 모두 표시 없음`, !!pending && pending.old === null && pending.u2 === null, pending);
    check(`UT-6 ${tag} [실제 진행] 성장 중: 고른 해(2~4세)부터 기존 · U2 에 같은 글로 바로 표시`, !!first && first.t.at >= 2 && first.t.at <= 4 && first.u2 === first.old && first.u2 !== null, first);
    check(`UT-7 ${tag} [실제 진행] 성인(22세): 기질 유지 · 기존 · U2 같음`, last.age >= 22 && last.t && last.u2 !== null && last.u2 === last.old, last);
    if (w < 900) {
      await page.click('.u2-tab[data-tab="status"]');
      const vis = await page.evaluate(() => { const r = [...document.querySelectorAll('#u2-panel .u2-kv')].find(x => (x.querySelector('.k') || {}).textContent === '기질'); return !!r && r.getBoundingClientRect().height > 0; });
      check(`UT-8 ${tag} 휴대폰 스테이터스 탭에서 기질 줄이 보임`, vis, vis);
      await page.click('.u2-tab[data-tab="log"]');
    }
    // [합성 주입] 예외 상태(실제 생애 아님): 4종 각각 · 잘못된 id · null · id 없는 객체. 끝나면 원래 값으로 되돌림
    const syn = await page.evaluate(() => {
      const keep = S.temperament, out = [];
      const tryT = (label, t) => { S.temperament = t; renderStats(); const fam = document.getElementById('familia').textContent; const m = fam.match(/ · 기질: (.+)$/); const r = [...document.querySelectorAll('#u2-panel .u2-kv')].find(x => (x.querySelector('.k') || {}).textContent === '기질'); out.push({ label, old: m ? m[1] : null, u2: r ? r.querySelector('.v').textContent : null }); };
      for (const id of Object.keys(TEMPERAMENTS)) tryT(id, Object.freeze({ id, at: 2 }));
      tryT('bogus', { id: 'bogus', at: 2 }); tryT('null', null); tryT('noid', {}); tryT('proto', { id: 'toString', at: 2 });
      S.temperament = keep; renderStats();
      return { out, names: TEMPERAMENTS };
    });
    const four = syn.out.slice(0, 4), bad = syn.out.slice(4, 7), proto = syn.out[7];
    check(`UT-9 ${tag} [합성 주입] 4종 각각: 기존 · U2 같은 글(TEMPERAMENTS 표기)`, four.every(o => o.old === syn.names[o.label] && o.u2 === o.old), four);
    check(`UT-10 ${tag} [합성 주입] 예외(잘못된 id · null · id 없음): 기존 · U2 모두 표시 없음`, bad.every(o => o.old === null && o.u2 === null), bad);
    // 'toString' 같은 상속 속성 이름은 두 경로 모두 같은 식이라 똑같이 글을 낸다(기존 경로의 약점까지 같음). 실제 생애에서는 applyTemperament 가
    // hasOwnProperty 로 막아 S.temperament 에 들어갈 수 없다(UT-14). U2 는 기존과 같은 조건을 쓰라는 검수 요청에 따라 따로 엄격하게 만들지 않았다.
    check(`UT-10b ${tag} [합성 주입] 상속 속성 이름('toString'): 기존 · U2 같은 결과(조건 동일성 확인)`, proto.old === proto.u2, proto);
    const back = await page.evaluate(READ);
    check(`UT-11 ${tag} [합성 주입 뒤] 원래 기질로 되돌아감 · 기존 · U2 같음`, back.u2 === last.u2 && back.old === last.old, back);
    // [실제 진행] 같은 페이지에서 새 생애 시작: 이전 생애 기질을 승계하지 않음
    await page.evaluate(() => switchScreen('screen-start'));
    await startLife();
    const nb = await page.evaluate(READ);
    check(`UT-12 ${tag} [실제 진행] 같은 화면에서 새 생애 시작: 기질 없음 · 기존 · U2 모두 표시 없음(승계 안 함)`, nb.t === null && nb.old === null && nb.u2 === null, nb);
    // [실제 경로] applyTemperament 는 상속 속성 · 잘못된 id · 두 번째 결정을 거부한다 → 실제 생애의 S.temperament 는 4종 중 하나 또는 null 뿐
    const guard = await page.evaluate(() => { const keep = S.temperament; S.temperament = null; const r = ['toString', 'bogus'].map(id => applyTemperament(id)); const after = S.temperament; const ok = applyTemperament('gentle'); const second = applyTemperament('active'); const got = S.temperament && S.temperament.id; S.temperament = keep; renderStats(); return { r, after, ok, second, got }; });
    check(`UT-14 ${tag} [합성 주입] applyTemperament: 'toString' · 'bogus' 거부, 4종은 받음, 두 번째 결정 거부`, guard.r.every(x => x === false) && guard.after === null && guard.ok !== false && guard.second === false && guard.got === 'gentle', guard);
    check(`UT-13 ${tag} 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors);
    await ctx.close();
  }
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (u2_temperament_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ERROR', e && e.stack || e); console.log('RESULT: FAIL (exception)'); process.exit(1); });
