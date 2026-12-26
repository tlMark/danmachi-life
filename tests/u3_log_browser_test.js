// U3 기록 · 결정 확인(실제 Chromium, Mock DOM 아님) — 화면 개편안 r1 §4.1 · §5(루카 결정 카드 2026-12-12 "U1~U4 차례로 진행", 2026-12-13 "U3·U4 끝나고 병합").
// 표시 전용: style.css U3 묶음(해 묶음 · 결과 줄 → · 레벨업 띠 · 결정 영역 · 효과 꼬리표) + script.js 파일 끝 u3RenderBar(초점 칩 · 지금 있는 곳).
// 표기: [정적] 소스 검사 · [실제 진행] 시작 화면 → 환생하기 → 첫 선택지를 눌러 진행 · [동치] 같은 시드 두 화면에서 칩 / 선택 상자로 같은 초점을 골라 결과 비교.
// 사용: node tests/u3_log_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { execFileSync } = require('child_process');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const LIFE_SEED = process.env.U_LIFE_SEED || '9';   // 2026-12-18 W15 활성화(루카 카드) 의도적 시험 변경: 시드 7 은 켠 뒤 20세에 이레귤러(w15_irregular)로 사망 → 22세까지 진행하는 화면 시험이 성립하지 않음. 시드 9(22세 생존 · 팔나 있음)로 바꿈. 판정 기준은 그대로. 이전 값 '7'
function inlineHtml() {
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(root, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, s) => '<script>' + fs.readFileSync(path.join(root, s), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };
const fnText = (src, name) => { const i = src.indexOf('function ' + name + '('); if (i < 0) return null; let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } } return null; };

async function openLife(browser, w, h, seed = LIFE_SEED) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html');
  await page.evaluate(() => { const r = document.getElementById('reflect-show'); if (r.checked) r.click(); });
  await page.fill('#player-name', '벨'); await page.fill('#life-seed', seed);
  await page.click('#btn-start');
  await page.waitForFunction(() => !document.getElementById('screen-play').classList.contains('hidden'), null, { timeout: 10000 });
  return { ctx, page, errors };
}
async function playTo(page, target, onTurn) {
  let age = parseInt(await page.textContent('#timebar-age'), 10) || 0;
  for (let i = 0; i < 600 && age < target; i++) {
    const n = await page.locator('#choices button').count();
    if (!n) { await page.waitForTimeout(50); continue; }
    if (onTurn) await onTurn(age, n);
    await page.locator('#choices button').first().click();
    age = parseInt(await page.textContent('#timebar-age'), 10) || 0;
  }
  return age;
}

(async () => {
  const src = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
  const i0 = src.indexOf('// ── U3 기록 · 결정(2026-12-13');
  // W-4(2026-12-15) 묶음은 관문 켜짐에서 S.w4Known 을 쓰므로 자기 정적 검사(w4_magic_test W4-0f)로 따로 본다 — 이 검사는 W-4 표지 앞까지(의도적 시험 변경).
  const iW4 = src.indexOf('// ── W-4 마법 · 스킬 개별 목록');
  const block = i0 >= 0 ? src.slice(i0, iW4 > i0 ? iW4 : undefined) : '';
  check('U3-1 [정적] U3 묶음이 파일 끝(U2 묶음 뒤)에 있음 · 난수 낱말 없음', i0 > src.indexOf('// ── U2 상태 패널(2026-12-12') && !/Math\.random/.test(block) && !/\brng\w*\(/.test(block), i0);
  check('U3-2 [정적] U3 묶음은 S 에 대입하지 않음', !/\bS\.[A-Za-z_$][\w$.]*\s*(=(?!=)|\+=|-=|\+\+|--)/.test(block) && !/delete\s+S\./.test(block) && !/\bS\s*=(?!=)/.test(block));
  const hooks = src.split('\n').filter(l => l.includes('u3RenderBar()') && !l.includes('function u3RenderBar') && !l.includes('if (typeof u3RenderBar === \'function\') u3RenderBar(); }'));
  check('U3-3 [정적] 호출은 u2RenderPanel 끝 1곳 + 칩 클릭 · 선택 상자 change 뿐(renderStats 등 기존 줄 무변경)', hooks.length === 2 && fnText(src, 'u2RenderPanel').includes("if (typeof u3RenderBar === 'function') u3RenderBar();"), hooks);
  let base = null; try { base = execFileSync('git', ['-C', path.join(__dirname, '..'), 'show', 'ca006ab:script.js'], { encoding: 'utf8', maxBuffer: 64 << 20 }); } catch (_) {}
  if (base) {
    const srcR = require('./lib_rn_auto_approved.js').stripRnAutoScript(src);   // 2026-12-24 RN-AUTO(자동 예약을 자기 사건 단추에 묶음) 승인 변경만 되돌려 비교(의도적 시험 변경)
    const same = ['say', 'sayDomOnly', 'applyChoiceHint', 'choiceHint', 'b2FocusRefresh', 'showEvent'].map(n => [n, fnText(srcR, n) === fnText(base, n) && fnText(srcR, n) !== null]);
    check('U3-4 [정적] 기록 · 선택지 · 초점 함수(say · sayDomOnly · applyChoiceHint · choiceHint · b2FocusRefresh · showEvent)가 main ca006ab 와 같음', same.every(x => x[1]), same);
  } else check('U3-4 [정적] main ca006ab 를 읽지 못함(얕은 복제면 git fetch --unshallow)', false, 'git show 실패');
  const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
  check('U3-5 [정적] style.css U3 묶음 · hints-off 일 때 꼬리표 규칙이 끼어들지 않음(:not(.hints-off))', /U3 기록 · 결정/.test(css) && !/#choices button\.choice\[data-hint\*=/.test(css.replace(/#choices:not\(\.hints-off\) button\.choice/g, '')));

  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD} seed=${LIFE_SEED}`);
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    const tag = `${w}px`;
    const { ctx, page, errors } = await openLife(browser, w, h);
    let tagSeen = { up: 0, down: 0, judge: 0, plain: 0 }, tagBad = [];
    const age = await playTo(page, 22, async () => {
      const r = await page.evaluate(() => [...document.querySelectorAll('#choices button.choice[data-hint]')].map(b => ({ h: b.dataset.hint, bg: getComputedStyle(b, '::after').backgroundColor, c: getComputedStyle(b, '::after').content, av: document.body.classList.contains('av-bg-on') })));
      for (const x of r) {
        const k = x.h.startsWith('판정') ? (/죽음/.test(x.h) ? 'death' : 'judge') : /죽음/.test(x.h) ? 'death' : /↓/.test(x.h) ? 'down' : /↑/.test(x.h) ? 'up' : 'plain';
        const want = { up: 'rgb(31, 58, 44)', down: 'rgb(58, 42, 26)', judge: 'rgb(46, 37, 64)', death: 'rgb(67, 29, 29)', plain: x.av ? 'rgb(217, 201, 163)' : 'rgb(36, 48, 74)' }[k];   // 2026-12-23 소재 연결 색 맞춤(루카): 배경 그림 켜짐(av-bg-on)이면 '기타' 꼬리표만 양피지색(의도적 시험 변경, 나머지 4색 유지)
        tagSeen[k] = (tagSeen[k] || 0) + 1; if (x.bg !== want || x.c !== `"${x.h}"`) tagBad.push({ ...x, k, want });
      }
    });
    check(`U3-6 ${tag} [실제 진행] 22세까지 실제 클릭 진행`, age >= 22, age);
    const v = await page.evaluate(() => {
      const log = document.getElementById('log'), kids = [...log.children];
      const withAge = kids.filter(e => e.querySelector(':scope > .age')), plain = kids.filter(e => !e.querySelector(':scope > .age'));
      const r = e => e.getBoundingClientRect();
      const res = kids.filter(e => e.classList.contains('result')), lv = kids.filter(e => e.classList.contains('levelup'));
      return {
        allEntry: kids.every(e => e.classList.contains('entry')), n: kids.length, nHist: (S.logHistory || []).length,
        ageGutter: withAge.length > 0 && withAge.every(e => { const a = e.querySelector('.age'); return r(a).right <= r(e).left + 1; }),
        alignLeft: (() => { const ls = kids.map(e => Math.round(r(e).left)), as = kids.map(e => e.querySelector(':scope > .age')).filter(Boolean).map(a => Math.round(r(a).left)); return new Set(ls).size === 1 && new Set(as).size <= 1; })(),
        resIndent: res.length > 0 && res.every(e => parseFloat(getComputedStyle(e).paddingLeft) > parseFloat(getComputedStyle(withAge.find(x => !x.classList.contains('result'))).paddingLeft) + 8 && getComputedStyle(e, '::before').content === '"→"'),
        resText: res.every(e => !e.textContent.includes('→') || false),
        sep: withAge.slice(1).filter(e => !e.classList.contains('u3-same')).every(e => getComputedStyle(e).marginTop === '14px'),
        same: (() => { let prev = null, bad = 0, n = 0; for (const e of withAge) { const t = e.querySelector(':scope > .age').textContent, s = e.classList.contains('u3-same'); if (s) n++; if (s !== (t === prev)) bad++; if (s && getComputedStyle(e.querySelector(':scope > .age')).visibility !== 'hidden') bad++; prev = t; } return { n, bad }; })(),
        lv: lv.length, lvBand: lv.every(e => /gradient/.test(getComputedStyle(e).backgroundImage)),
        text: log.innerText.includes('세'),
      };
    });
    check(`U3-7 ${tag} #log 자식은 모두 기존 .entry(줄 · 구분용 요소를 끼우지 않음, ${v.n}개)`, v.allEntry && v.n > 20, v);
    check(`U3-8 ${tag} 해 묶음: 나이(.age)는 본문 왼쪽 칸에, 둘째 해부터 위 간격 14px · 본문 왼쪽 끝 정렬`, v.ageGutter && v.sep && v.alignLeft, v);
    check(`U3-8b ${tag} 같은 나이가 이어지는 기록은 한 묶음(u3-same: 바로 앞 나이 기록과 같을 때만 · 나이 글자 숨김, ${v.same.n}개)`, v.same.n > 0 && v.same.bad === 0, v.same);
    check(`U3-9 ${tag} 결과 줄은 한 단계 더 들여 쓰고 '→' 는 ::before(글에 안 들어감)`, v.resIndent && v.resText, v);
    check(`U3-10 ${tag} 레벨업 줄은 금색 띠(팔나 생애, ${v.lv}개)`, v.lv > 0 && v.lvBand, v);
    check(`U3-11 ${tag} 효과 꼬리표: 글 = data-hint 그대로, 색 = 방향(이득 · 손실 · 판정 · 죽음 · 기타) ${JSON.stringify(tagSeen)}`, tagBad.length === 0 && tagSeen.up > 0, tagBad.slice(0, 3));
    // 결정 영역
    const d = await page.evaluate(() => { const c = document.getElementById('choices'), cs = getComputedStyle(c), bs = [...c.children]; return { has: bs.length, allBtn: bs.every(b => b.tagName === 'BUTTON'), pos: cs.position, border: cs.borderTopStyle, bg: cs.backgroundColor, noHintText: bs.every(b => !b.dataset.hint || !b.textContent.includes(b.dataset.hint)) }; });
    check(`U3-12 ${tag} 결정 영역: 선택지 있을 때 판(테두리 · 배경), 버튼만 자식 · 버튼 글에 꼬리표 글 없음 · 휴대폰은 화면 아래 고정(sticky)`, d.has > 0 && d.allBtn && d.border === 'solid' && d.bg !== 'rgba(0, 0, 0, 0)' && d.noHintText && (w < 900 ? d.pos === 'sticky' : d.pos === 'static'), d);
    // QA1 참고 1: 죽음 꼬리표는 실제 진행에서 안 나왔으므로 [합성 주입]으로 확인 — 기존 applyChoiceHint 로 임시 버튼을 만들어 #choices 끝에 붙였다가 지운다(실제 생애 아님)
    const syn = await page.evaluate(() => {
      const mk = ch => { const b = document.createElement('button'); b.className = 'choice'; b.textContent = '합성'; applyChoiceHint(b, ch); document.getElementById('choices').appendChild(b); const st = getComputedStyle(b, '::after'); const o = { h: b.dataset.hint, bg: st.backgroundColor, c: st.content }; b.remove(); return o; };
      return { die: mk({ fx: { die: true } }), judgeDie: mk({ chance: { stat: 'power', ok: { fx: { valis: 10 } }, fail: { fx: { die: true } } } }), mixed: mk({ fx: { valis: 10, hp: -5 } }) };
    });
    check(`U3-11b ${tag} [합성 주입] 죽음 꼬리표 빨강 · 죽음이 걸린 판정은 빨강 · 이득+손실 섞이면 주황(규칙 순서 확인)`, syn.die.h === '죽음' && syn.die.bg === 'rgb(67, 29, 29)' && syn.judgeDie.h.startsWith('판정') && syn.judgeDie.bg === 'rgb(67, 29, 29)' && syn.mixed.bg === 'rgb(58, 42, 26)', syn);
    if (w < 900) {   // QA1 참고 2: 휴대폰 sticky 결정 영역 — 스크롤 위치 5곳에서 가림 확인(실제 진행 화면)
      const sc = await page.evaluate(() => {
        const H = document.documentElement.scrollHeight, out = [];
        const r = e => e.getBoundingClientRect(), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        for (const f of [0, 0.25, 0.5, 0.75, 1]) {
          window.scrollTo(0, H * f);
          const ch = document.getElementById('choices'), cr = r(ch), btns = [...ch.querySelectorAll('button')].map(r);
          const opts = r(document.querySelector('.play-opts')), copy = r(document.querySelector('.copyright-notice')), tb = r(document.getElementById('timebar'));
          const entries = [...document.querySelectorAll('#log .entry')], last = r(entries[entries.length - 1]);
          out.push({ f, opts: hit(cr, opts), copy: hit(cr, copy), timebar: hit(cr, tb), inView: btns.every(b => b.top >= 0 && b.bottom <= window.innerHeight) || cr.top >= window.innerHeight || cr.bottom <= 0, lastHidden: f === 1 && hit(cr, last) });
        }
        window.scrollTo(0, document.documentElement.scrollHeight);
        return out;
      });
      check(`U3-21 ${tag} 휴대폰 결정 영역: 스크롤 5곳에서 설정 줄 · 저작권 문구 · 시간 막대와 겹치지 않음 · 맨 아래에서 마지막 기록을 가리지 않음`, sc.every(x => !x.opts && !x.copy && !x.timebar && !x.lastHidden), sc);
    }
    // 힌트 끄기 → 꼬리표 사라짐
    await page.evaluate(() => setHintsOff(true));
    const off = await page.evaluate(() => [...document.querySelectorAll('#choices button.choice')].map(b => getComputedStyle(b, '::after').content));
    await page.evaluate(() => setHintsOff(false));
    check(`U3-13 ${tag} 육성 힌트 끄면 꼬리표 없음`, off.length > 0 && off.every(c => c === 'none'), off);
    // 초점 칩 · 지금 있는 곳
    const f = await page.evaluate(() => { const sel = document.getElementById('b2-focus'), bar = document.getElementById('u3-bar'); const chips = [...document.querySelectorAll('#u3-bar .u3-chip')]; return { opts: sel ? [...sel.options].map(o => o.value + ':' + o.textContent) : null, chips: chips.map(c => c.dataset.focus + ':' + c.textContent), on: chips.filter(c => c.classList.contains('on')).map(c => c.dataset.focus), val: sel && sel.value, dis: chips.map(c => c.disabled), selDis: sel && sel.disabled, where: (document.querySelector('#u3-bar .u3-where b') || {}).textContent, wantWhere: S.location && S.location.regionId ? regionName(S.location.regionId) : null, barBeforeLog: !!bar && bar.parentNode === document.getElementById('log').parentNode && !!(bar.compareDocumentPosition(document.getElementById('log')) & 4) }; });
    check(`U3-14 ${tag} 초점 칩 = 선택 상자 선택지(값 · 글 · 순서) · 켜진 칩 = 상자 값 · 잠김 같음`, !!f.opts && JSON.stringify(f.opts) === JSON.stringify(f.chips) && f.on.length === 1 && f.on[0] === f.val && f.dis.every(x => x === f.selDis) && f.barBeforeLog, f);
    check(`U3-15 ${tag} 지금 있는 곳 = regionName(S.location.regionId)`, !!f.where && f.where === f.wantWhere, f);
    const pick = f.chips.map(x => x.split(':')[0]).find(x => x !== 'auto' && x !== f.val);
    await page.click(`#u3-bar .u3-chip[data-focus="${pick}"]`);
    const after = await page.evaluate(() => ({ ui: b2FocusUi, sel: document.getElementById('b2-focus').value, on: [...document.querySelectorAll('#u3-bar .u3-chip.on')].map(c => c.dataset.focus) }));
    check(`U3-16 ${tag} 칩 누르면 선택 상자 · b2FocusUi 가 같은 값으로 바뀌고 칩 표시도 따라감(${pick})`, after.ui === pick && after.sel === pick && after.on.length === 1 && after.on[0] === pick, after);
    await page.selectOption('#b2-focus', 'auto');
    const back = await page.evaluate(() => [...document.querySelectorAll('#u3-bar .u3-chip.on')].map(c => c.dataset.focus));
    check(`U3-17 ${tag} 선택 상자로 바꿔도 칩이 따라감`, back.length === 1 && back[0] === 'auto', back);
    if (w < 900) {
      await page.click('.u2-tab[data-tab="status"]');
      const hid = await page.evaluate(() => getComputedStyle(document.getElementById('u3-bar')).display);
      check(`U3-18 ${tag} 휴대폰 스테이터스 탭에서는 칩 줄 숨김`, hid === 'none', hid);
      await page.click('.u2-tab[data-tab="log"]');
    }
    check(`U3-19 ${tag} 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors);
    await ctx.close();
  }
  // [동치] 같은 시드 두 화면: A 는 칩으로, B 는 선택 상자로 12 · 15 · 18세에 같은 초점을 고른 뒤 30세까지 → 기록 · S 같음
  // QA1(ChatGPT 1차 2026-12-13 수정 1): 처음 계획(12 수련 · 15 일 · 18 휴식)에서 15세가 빠진 원인 — 시드 7 은 15세에 사건이 없어 선택 화면 없이 해가 넘어간다
  //   (실측 선택 화면 나이: 2 · 3 · 5 · 7~14 · 16~21, 사건 없는 4 · 6 · 15세는 자동 진행). 초점은 선택 화면에서만 바꿀 수 있으므로 15세에는 고를 기회 자체가 없었다.
  //   그래서 목표 나이 12 · 15 · 18 의 '그 나이 또는 그 뒤 첫 선택 화면'에서 고르고(이 시드는 12 · 16 · 18세), 값은 그해 상자에 실제로 있는 선택지 중
  //   자동이 아니고 지금 값과 다르며 앞에서 아직 고르지 않은 첫째 칸(PREF 순서)으로 한다. 세 번 모두 실제로 골라져야 통과한다(U3-20).
  // 2026-12-15 팔나 I0 활성화(루카 요청) 의도적 시험 변경: 시드 7 은 켠 뒤 생애 흐름이 바뀌어, 세 초점(가중치 배율만 바꿈)이 그해 뽑힌 사건을 우연히 하나도 바꾸지 않았다
  //   → U3-20c 대조가 '같음'이 되어 동치 비교가 빈 비교가 됨. 판정 기준은 그대로 두고 이 동치 · 대조 묶음만 대조가 성립하는 시드(EQ_SEED = 11)로 돌린다. 후보 11 · 17 · 25 · 31 중 11 · 25 성립, 17 · 31 은 같은 이유로 대조 불성립(logs/v178_fi0/u3_seed_probe.txt). 다른 항목은 시드 7 유지.
  const EQ_SEED = process.env.U3_EQ_SEED || '11';
  const PLAN_AGES = [12, 15, 18], PREF = ['training', 'work', 'rest', 'family', 'dungeon'];
  const run = async (how) => {
    const { ctx, page, errors } = await openLife(browser, 1280, 900, EQ_SEED);
    const done = {}, offered = {};
    await playTo(page, 30, async (age) => {
      const k = Object.keys(done).length;
      if (k < PLAN_AGES.length && age >= PLAN_AGES[k] && !(age in done)) {
        const st = await page.evaluate(() => { const s = document.getElementById('b2-focus'); return s ? { dis: s.disabled, val: s.value, opts: [...s.options].map(o => o.value) } : null; });
        offered[age] = st;
        const used = Object.values(done), cand = PREF.filter(v => v !== st.val && st && st.opts.includes(v));   // 앞에서 고르지 않은 값을 먼저(FK-1 뒤로 초점은 바꿀 때까지 유지된다)
        const pick = st && !st.dis ? (cand.find(v => !used.includes(v)) || cand[0] || null) : null;
        done[age] = pick;
        if (pick && how !== 'none') { if (how === 'chip') await page.click(`#u3-bar .u3-chip[data-focus="${pick}"]`); else await page.selectOption('#b2-focus', pick); }
        const now = await page.evaluate(() => b2FocusUi);
        if (pick && how !== 'none' && now !== pick) done[age] = 'NOT_APPLIED:' + pick;
      }
    });
    const r = await page.evaluate(() => ({ s: JSON.stringify(S), log: document.getElementById('log').innerText, ui: b2FocusUi }));
    await ctx.close(); return { ...r, errors, done, offered };
  };
  const A = await run('chip'), B = await run('select');
  console.log(`INFO U3-20 시드 ${EQ_SEED} · 실제로 고른 초점: 칩 ${JSON.stringify(A.done)} · 상자 ${JSON.stringify(B.done)} · 그해 상자 선택지 ${JSON.stringify(A.offered)}`);
  const allThree = d => Object.keys(d).length === PLAN_AGES.length && Object.keys(d).every((a, i) => Number(a) >= PLAN_AGES[i] && typeof d[a] === 'string' && PREF.includes(d[a]));
  check(`U3-20 [동치] 12 · 15 · 18세(또는 그 뒤 첫 선택 화면) 세 번 모두 실제로 초점을 고름(칩 ${JSON.stringify(A.done)}) · 칩 생애 = 선택 상자 생애(S JSON · 기록 글 같음)`, allThree(A.done) && allThree(B.done) && JSON.stringify(A.done) === JSON.stringify(B.done) && A.s === B.s && A.log === B.log && A.errors.length === 0 && B.errors.length === 0, { sameS: A.s === B.s, sameLog: A.log === B.log, chip: A.done, select: B.done, offered: A.offered });
  const C = await run('none');
  check('U3-20c [대조] 초점을 고르지 않은 같은 시드 생애와는 S 가 다름(세 선택이 실제로 생애를 바꿈 → U3-20 의 동치 비교가 빈 비교가 아님)', C.s !== A.s && C.errors.length === 0, { sameAsChip: C.s === A.s });
  check('U3-20b [동치] 세 선택이 서로 다른 값을 포함(같은 값만 반복한 시험이 아님)', new Set(Object.values(A.done)).size >= 2, A.done);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (u3_log_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ERROR', e && e.stack || e); console.log('RESULT: FAIL (exception)'); process.exit(1); });
