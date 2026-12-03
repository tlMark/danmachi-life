// F1D4A P6 D-ALIAS 이명 화면 확인(설계 D-ALIAS r1 §6 AL-B). 실제 Chromium 에서 index.html 을 연다(Mock DOM 아님).
// 표기: [합성] 팔나 · 레벨 · 능력치 상태를 시험이 만든다(게임 함수 tryLevelUp · endLife 를 그대로 호출, 게임 코드 불변). 실제 생애 결과가 아니다.
//       [실제 시작] AL-B5 는 시작 화면에서 실제로 생애를 시작한 뒤 바로 결과 화면을 연다(이명 없는 생애 표시).
// 사용: node tests/p6_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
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
const OLD_LABELS = ['미완의 일격 (루키)', '절대악 (이그니스/저거노트)', '검희 / 용자', '맹자 / 패왕', '미부여 (Lv.1)'];
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note) : ''}`); };
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} load=${LOAD}`);
  const errors = []; let page;
  // 새 페이지(새 JS 실행 환경)로 연다. inline 은 같은 페이지에 setContent 를 두 번 하면 전역 선언이 겹치므로 매번 새 페이지를 쓴다
  const open = async () => { if (page) await page.close(); page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    if (LOAD === 'inline') await page.setContent(inlineHtml(), { waitUntil: 'load' }); else await page.goto('file://' + root + '/index.html'); };
  await open();
  // [합성] 20세 loki 단원 Lv.1, 힘 600, 위업 30
  const r = await page.evaluate(() => {
    document.getElementById('auto').checked = false; startLife();
    const a = 20; S.age = a; S.chronologicalAge = a; S.phase = a; S.physicalAge = a; S.hp = 100;
    S.familia = gachaData.familias.find(f => f.id === 'loki'); if (!S.flags.includes('falna')) S.flags.push('falna'); setJob('adventurer');
    S.familiaHistory = [{ id: 1, familiaId: 'loki', label: S.familia.label, joinedAt: 15, leftAt: null, leftReason: null, role: 'member', falnaAt: 15 }]; S.nextMembershipId = 2;
    S.falnaHistory = [{ familiaId: 'loki', at: 15, membershipIndex: 0 }]; S.levelHistory = [{ age: 15, kind: 'falna', from: 0, to: 1 }];
    S.falnaTransitions = [{ age: 15, from: 'none', to: 'active', holderFrom: null, holderTo: 'loki', cause: 'grant' }];
    S.falnaState = deriveFalnaState(); S.falnaHolder = deriveFalnaHolder(); S.level = 1; S.maxLevel = 1; S.feat = 30; S.alias = null;
    S.abil = { str: 600, vit: 0, dex: 0, agi: 0, mag: 0 }; S.pendingFollowup = null; S.currentEventId = null; S.syncBaseline = null;
    document.getElementById('log').innerHTML = '';
    const out = [];
    tryLevelUp(); out.push({ alias: S.alias, log: document.getElementById('log').innerText });
    S.abil = { str: 700, vit: 0, dex: 0, agi: 0, mag: 0 }; tryLevelUp(); out.push({ alias: S.alias, log: document.getElementById('log').innerText });
    S.abil = { str: 0, vit: 0, dex: 0, agi: 0, mag: 800 }; tryLevelUp(); out.push({ alias: S.alias, log: document.getElementById('log').innerText });
    S.cause = '시험(합성)'; endLife();
    out.push({ result: document.getElementById('result-content').innerText, visible: !!document.getElementById('result-content').offsetParent });
    return out;
  });
  const [g, k, c, res] = r;
  const pa = (t, a, b) => { const ch = t.charCodeAt(t.length - 1); return (ch >= 0xAC00 && ch <= 0xD7A3 && (ch - 0xAC00) % 28 !== 0) ? a : b; };
  check('AL-B1 [합성] 첫 부여 문구가 연표에 표시', g.alias && g.log.includes(`신회에서 이명 『${g.alias.text}』${pa(g.alias.text, '을', '를')} 받았다.`), g);
  check('AL-B2 [합성] 재료 같음 → 유지 문구 표시 · 이명 그대로', k.alias.id === g.alias.id && k.log.includes(`신회에서 기존 이명 『${g.alias.text}』${pa(g.alias.text, '이', '가')} 그대로 불리게 되었다.`), k);
  check('AL-B3 [합성] 재료 바뀜 → 변경 문구(이전 이명 포함) 표시', c.alias.key === 'stat:mag' && c.log.includes(`신회에서 새 이명 『${c.alias.text}』${pa(c.alias.text, '이', '가')} 정해졌다. (이전: 『${g.alias.text}』)`), c);
  check('AL-B4 [합성] 결과 화면 "이명: 『…』" · 설명 줄 · 옛 라벨 0 · 화면 보임', res.visible && res.result.includes(`이명: 『${c.alias.text}』`) && res.result.includes('- 다루는 마력의 빛깔이') && OLD_LABELS.every(l => !res.result.includes(l)), res.result.slice(0, 200));
  // [실제 시작] 새로 연 페이지에서 생애 시작 직후 결과 화면(이명 없는 생애)
  await open();
  const n = await page.evaluate(() => { document.getElementById('auto').checked = false; startLife(); S.cause = '시험(이명 없음 표시)'; endLife(); return { alias: S.alias, result: document.getElementById('result-content').innerText }; });
  check('AL-B5 [실제 시작] 이명 없는 생애 결과 화면: "이명 없음 — 신회에서 정해진 이명이 없다."', n.alias === null && n.result.startsWith('이명 없음 — 신회에서 정해진 이명이 없다.') && !n.result.includes('미부여'), n.result.slice(0, 120));
  check('AL-B6 페이지 오류 · console.error 0', errors.length === 0, errors);
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (p6_browser_test, load=${LOAD})`);
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('FAIL  실행 오류 ' + e.message); console.log('RESULT: FAIL (p6_browser_test, load=' + LOAD + ')'); process.exitCode = 1; });
