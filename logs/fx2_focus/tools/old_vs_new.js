// FX2 1차 수정 전(49ceb5c 사본) · 후(이 저장소) 비교. 두 관문을 켠 격리 사본에서 해마다 같은 초점을 고른 생애(Mock DOM · 버튼은 시드로 고름)의 끝 S 전체 · 난수 호출 수 · 추첨 가중치 열을 대조한다.
// 사용: node old_vs_new.js <49ceb5c 사본 폴더> [생애 수]
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { makeCtx } = require('../../../tests/lib_f1_ctx.js');
const NEW = path.join(__dirname, '../../..'), OLD = process.argv[2], N = +process.argv[3] || 60;
const ON = 'const FX2_GATES = { rest: true, work: true };';
function life(root, seed, focus) {
  const l = fs.readFileSync(path.join(root, 'script.js'), 'utf8').match(/const FX2_GATES = \{[^}]*\};/)[0], T = makeCtx({ root, seed, patch: [['script.js', l, ON]] }), h = crypto.createHash('sha256'); let draws = 0;
  T.ctx.__note = w => { draws++; h.update(w); };
  const FOCUS = focus; T.G("(function () { const g0 = getRandomItemByWeight; getRandomItemByWeight = function (items) { if (Array.isArray(items) && items.length && items[items.length - 1].none === true) { if (b2FocusNow() === '" + FOCUS + "') __applied++; __note(JSON.stringify(items.map(x => [x.id, x.w]))); } return g0.apply(this, arguments); }; })()");
  let r = seed >>> 0; const rnd = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; };
  T.G('startLife()');
  // 고를 수 있을 때마다 누르기 직전에 초점을 고른다('다음 해로'도 버튼이므로 버튼이 있을 때도 골라야 한다). applied = 실제로 그 초점으로 뽑은 추첨 수
  T.ctx.__applied = 0; const pick = `if (b2FocusUi === 'auto' && S.age >= 11 && b2FocusAllowed().includes('${focus}')) { b2FocusUi = '${focus}'; b2FocusAge = S.age; }`;
  for (let i = 0; i < 1500 && !T.G('S.cause'); i++) { T.G(pick); const bs = T.buttons().filter(b => typeof b.onclick === 'function'); if (bs.length) bs[Math.floor(rnd() * bs.length)].click(); else T.G('nextYear()'); }
  return { applied: T.ctx.__applied, k: [T.G('JSON.stringify(S)'), T.calls(), h.digest('hex')], draws };
}
let bad = 0;
for (const f of ['rest', 'work']) { let same = 0, d = 0, ap = 0; for (let s = 1; s <= N; s++) { const a = life(OLD, s, f), b = life(NEW, s, f); d += b.draws; ap += b.applied; if (JSON.stringify(a.k) === JSON.stringify(b.k)) same++; else bad++; } console.log(`${f}: 생애 ${N} 중 같음 ${same} (끝 S 전체 · 난수 호출 수 · 추첨 후보와 가중치 열 SHA-256), 추첨 ${d}회 중 고른 초점으로 뽑음 ${ap}회`); }
process.exitCode = bad ? 1 : 0;
