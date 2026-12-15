// 켬/끔 사본의 생애별 기록(SIM_LIFE_DUMP + SIM_LIFE_DUMP_EXTRA=1)에서 사인을 세고, #18 사건 결과 문구가 사인이 된 생애를 센다.
// 게임 코드를 실행하지 않는다(문구 목록은 script.js 의 SC_DATA 에서 읽기만). 사용: node sc_causes.js <덤프 폴더> <script.js>
const fs = require('fs'), path = require('path');
const [dir, js] = process.argv.slice(2);
const src = fs.readFileSync(js, 'utf8'); const a = src.indexOf('// ── #18 특별 진로'), b = src.indexOf('\n// ── ', a + 10); const blk = src.slice(a, b);
const scTexts = [...new Set((blk.match(/text: '([^']+)'/g) || []).map(t => t.slice(7, -1)))];
const cls = c => !c ? '?' : c.indexOf('긴 생을 마치고') >= 0 ? 'natural' : (c.indexOf('버티지') >= 0 || c.indexOf('견디지') >= 0 || c.indexOf('상처를 이겨') >= 0) ? 'hp' : 'event';
for (const side of ['off', 'on']) {
  const tot = { lives: 0, natural: 0, hp: 0, event: 0, '?': 0 }, scCause = {}, leadLives = { n: 0, hp: 0, event: 0, natural: 0 };
  for (const f of fs.readdirSync(dir).filter(f => f.startsWith(side + '_') && f.endsWith('.json'))) for (const L of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) {
    tot.lives++; const k = cls(L.cause); tot[k]++;
    if (scTexts.includes(L.cause)) scCause[L.cause] = (scCause[L.cause] || 0) + 1;
    if ((L.ev || []).includes('b4_sc_expedition_lead')) { leadLives.n++; leadLives[k] = (leadLives[k] || 0) + 1; }
  }
  console.log(side, JSON.stringify(tot), '| #18 문구가 사인:', JSON.stringify(scCause), '| 원정 지휘 겪은 생애:', JSON.stringify(leadLives));
}
