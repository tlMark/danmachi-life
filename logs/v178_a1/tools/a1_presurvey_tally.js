'use strict';
// A1 사전 조사 집계(외부 도구). a1_presurvey_copy.js 사본으로 run48k.js 를 돌린 산출물만 읽는다.
// 사용: node a1_presurvey_tally.js <출력 폴더> <비교 tr 폴더(원본 48k)> <출력 md>
const fs = require('fs'), path = require('path');
const [DIR, REF, OUT] = process.argv.slice(2);
const SEEDS = ['20261104', '777', '314159', '8675309'], MODES = ['physical', 'calendar', 'off', 'newborn_parent_familia'];
const line = (o, k) => { const m = o.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return m ? m[1].trim() : null; };
const ni = []; let lives = 0, shown = 0, lifeWithCd = 0;
const by = { falna: 0, nofalna: 0 }, ageB = {}, hpVis = { 19: 0, 26: 0, 31: 0 }; let hpN = 0, hpInf = 0;
const lv = {}, featLt = {}, jobs = {};
let gate1 = 0, gate1Falna = 0, endBlocked = 0, endBlockedL1 = 0, endFalna = 0, endFalnaL1 = 0;
const stat = { power: [], agi: [] };
const clamp = x => Math.min(0.95, Math.max(0.05, x));   // getChoiceProbability 와 같은 상하한(script.js)
const P = { ga: 0, na: 0, da: 0 }; let pN = 0;
for (const mode of MODES) for (const seed of SEEDS) {
  const k = `${mode}_${seed}`, o = fs.readFileSync(path.join(DIR, `tr_${k}.log`), 'utf8'), ro = fs.readFileSync(path.join(REF, `tr_${k}.log`), 'utf8');
  ni.push(line(o, 'lifeDigest') === line(ro, 'lifeDigest'));
  for (const l of JSON.parse(fs.readFileSync(path.join(DIR, `life_${k}.json`), 'utf8'))) {
    lives++; if (l.cd && l.cd.length) lifeWithCd++;
    for (const [ph, age, hp, falna, level, feat, maxAb, power, agi, job] of l.cd || []) {
      shown++; falna ? by.falna++ : by.nofalna++;
      const b = ph < 16 ? '10~15' : ph < 20 ? '16~19' : ph < 40 ? '20~39' : ph < 60 ? '40~59' : '60~80'; ageB[b] = (ageB[b] || 0) + 1;
      if (Number.isFinite(hp)) { hpN++; for (const t of [19, 26, 31]) if (hp >= t) hpVis[t]++; } else hpInf++;
      jobs[job] = (jobs[job] || 0) + 1;
      pN++; P.ga += clamp(.6 + (Number(power) || 0) * .002); P.na += clamp(.5 + (Number(agi) || 0) * .003); P.da += clamp(.4);
      if (falna) { lv[level] = (lv[level] || 0) + 1; if (feat < level) featLt[level] = (featLt[level] || 0) + 1;
        if (level === 1 && feat < 1) { gate1Falna++; if (maxAb >= 500) gate1++; } stat.power.push(power); stat.agi.push(agi); }
    }
    const [L, F, M, Fa] = l.le || [];
    if (Fa) { endFalna++; if (L === 1) endFalnaL1++; if (L < 7 && M >= 500 && F < L) { endBlocked++; if (L === 1) endBlockedL1++; } }
  }
}
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-';
const q = (a, p) => { if (!a.length) return '-'; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(0); };
const md = ['# A1 사전 조사 — city_disaster 표시 시점 관측, 48k(16구성 × 3,000), 게임 코드 8f09a79(= e8b996d · 결과는 2a11d7f 와 같음)', '',
  '- 도구: `logs/v178_a1/tools/a1_presurvey_copy.js`(관측 push 만) · 이 집계 `a1_presurvey_tally.js`', '- 성격: **현행(조건·선택지 추가 없음) 흐름의 관측**이다. A1 을 넣으면 선택이 바뀌면서 이후 흐름이 달라지므로, 아래 비율은 1차 추정치이며 구현 후 48k 비교를 대신하지 않는다', '',
  '## 0. 분석 사본 비간섭', '', `- lifeDigest ${ni.filter(Boolean).length}/16 일치(비교 대상: e8b996d 깨끗한 사본 48k, 기준선 2a11d7f SHA 32/32 와 같은 산출물)`, '',
  '## 1. 발생', '', `- 생애 ${lives} 중 city_disaster 가 나온 생애 ${lifeWithCd}(${pct(lifeWithCd, lives)}), 표시 ${shown}회(once)`,
  `- 표시 시점 팔나 플래그 보유 ${by.falna}(${pct(by.falna, shown)}) · 미보유 ${by.nofalna}(${pct(by.nofalna, shown)})`, '',
  '## 2. 표시 시점 육체 나이(A1-연령 자료)', '', '육체 나이 | 표시 | 비율', '---|---|---'];
for (const b of ['10~15', '16~19', '20~39', '40~59', '60~80']) md.push(`${b} | ${ageB[b] || 0} | ${pct(ageB[b] || 0, shown)}`);
md.push('', '## 3. 표시 시점 hp(선택지 조건 min.hp = D+1 의 노출 영향)', '', `- 유한 hp ${hpN} · 비유한 ${hpInf}`, '', 'min.hp | 조건을 만족(보임) | 비율', '---|---|---');
for (const t of [19, 26, 31]) md.push(`${t}(가안 D18 / 나안 D25 / 다안 D30 순) | ${hpVis[t]} | ${pct(hpVis[t], hpN)}`);
md.push('', '## 4. 팔나 보유자의 레벨·위업(위업 F=1 의 영향 자료)', '', '레벨 | 표시 | 그중 feat < level(위업 부족)', '---|---|---');
for (const k of Object.keys(lv).sort((a, b) => a - b)) md.push(`${k} | ${lv[k]} | ${featLt[k] || 0}`);
md.push('', `- 표시 시점 Lv1 · feat 0 인 팔나 보유자 ${gate1Falna}. 그중 최대 능력치 ≥ 500(레벨업 조건 중 능력치는 이미 충족) ${gate1}`,
  `- 생애 끝 팔나 보유 ${endFalna} 중 Lv1 ${endFalnaL1}. "능력치 ≥500 인데 feat < level 로 막힌 채 끝난" 생애 ${endBlocked}(그중 Lv1 ${endBlockedL1})`,
  '- 레벨업 공식(feat ≥ level · 최대 능력치 ≥ 500)은 바꾸지 않는다. 위 수치는 위업 공급 1이 레벨 분포에 닿을 수 있는 범위를 보여 주는 관측이다', '',
  '## 5. 팔나 보유자의 판정 능력치(가안 power · 나안 agi)', '', `- power 25/50/75 백분위: ${q(stat.power, .25)} / ${q(stat.power, .5)} / ${q(stat.power, .75)}`,
  `- agi 25/50/75 백분위: ${q(stat.agi, .25)} / ${q(stat.agi, .5)} / ${q(stat.agi, .75)}`, '', '## 5b. 선택안별 판정 성공 확률 평균(표시 시점 능력치로 계산, 실제 판정 아님)', '', `- 가(p .6 · power .002): ${(P.ga / pN).toFixed(3)} · 나(p .5 · agi .003): ${(P.na / pN).toFixed(3)} · 다(p .4, 능력치 없음): ${(P.da / pN).toFixed(3)}`, '- 상하한 0.05~0.95 는 getChoiceProbability 와 같다. 아이템 보정(power 만)은 넣지 않았다', '', '## 6. 표시 시점 직업', '', '직업 | 표시', '---|---');
for (const [j, n] of Object.entries(jobs).sort((a, b) => b[1] - a[1])) md.push(`${j} | ${n}`);
fs.writeFileSync(OUT, md.join('\n') + '\n'); console.log('wrote', OUT, 'NI', ni.filter(Boolean).length);
