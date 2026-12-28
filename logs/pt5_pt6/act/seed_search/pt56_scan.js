// pt56_on_browser 시드 후보(첫 버튼 규칙, Mock DOM): 켠 판 · 끈 사본에서 Lv.4 이상 상층 · 중층 위업 사건 수, 숨긴/모자란 돈 선택지 수. 사용: node pt56_scan.js FROM TO. 판정은 실제 Chromium 시험이 한다.
const path = require('path'); const { makeCtx } = require(path.resolve('tests/lib_f1_ctx.js')), { PT56_OFF } = require(path.resolve('tests/lib_pt56_gates.js'));
const [f, t] = process.argv.slice(2).map(Number), C = [makeCtx({ seed: 1 }), makeCtx({ seed: 1, patch: PT56_OFF })];
const LOOK = `(() => { const e = EVENTS.find(x => x.id === S.currentEventId); if (!e) return [0, 0, 0]; const cost = c => { const d = PT6_DATA.deals.includes(e.id) && c.chance && c.chance.ok.fx; const v = Number((d || c.fx || {}).valis) || 0; return v < 0 ? Math.abs(b2fChildShare('valis', v)) : 0; }; return [S.level >= 4 && ['upper', 'middle'].includes(W15_PLACE[e.id]) && JSON.stringify(e).includes('"feat":') ? 1 : 0, e.choices.some(c => choiceVerdict(c, e).reason === 'money_short') ? 1 : 0, !PT6_DATA.exempt.includes(e.id) && !pt6HomePays(S) && visibleChoices(e).some(c => cost(c) > Math.max(0, S.valis)) ? 1 : 0]; })()`;
for (let seed = f; seed <= t; seed++) {
  const r = C.map(T => { T.G(`document.getElementById('auto').checked = false; document.getElementById('life-seed').value = '${seed}'; reflectionUiNext = true; setReflectionOff(true); ptApplyNameInput(); b1bPrepareSeed(); ptSeedName(); b1bPrepareBirth(); startLife();`); const n = [0, 0, 0];
    for (let i = 0; i < 1500 && !T.G('S.cause'); i++) { const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) { T.G(LOOK).forEach((x, k) => n[k] += x); bs[0].click(); } else T.G('nextYear()'); } return { easy: n[0], hid: n[1], poor: n[2], lv: T.G('S.maxLevel || 0') }; });
  if (r[0].easy || r[1].easy) console.log(JSON.stringify({ seed, on: r[0], off: r[1] }));
}
console.log('done', f, t);
