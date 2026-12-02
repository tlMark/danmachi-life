'use strict';
// D-9 개종 1년 규칙 48k 관측 집계(외부 도구). 계획: docs/f1d4a/D-CONVERSION_1Y_OBS_PLAN_r2.md §7(r2.1)
// 2회차(run2): 시도 = 가장 바깥 동기화 범위(conv1y_obs_copy.js run2). 1회차 집계 도구는 conv1y_obs_tally_run1.js
// 입력: conv1y_obs_copy.js 분석 사본으로 run48k.js 를 돌린 출력 폴더, 기준선 48k SHA 목록(tr_*.log SHA 와 lifeDigest 절).
// 사용: node conv1y_obs_tally.js <출력 폴더> <기준선 48k_SHA256SUMS.txt> <보고 md> [집계 json]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [DIR, SUMS, OUT, OUTJSON] = process.argv.slice(2);
const SEEDS = ['20261104', '777', '314159', '8675309'], MODES = ['physical', 'calendar', 'off', 'newborn_parent_familia'];
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const line = (o, k) => { const m = o.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return m ? m[1].trim() : null; };
const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
const baseSha = {}; for (const l of fs.readFileSync(SUMS, 'utf8').split('\n')) { const m = l.match(/^([0-9a-f]{64})\s+(tr_\S+\.log)$/); if (m) baseSha[m[2]] = m[1]; }

// ── 경로 대응표(Q-2): 전이 기록의 from · to · holder 변화로 정한다. 원인(cause) 이름만으로 정하지 않는다. ──
const CONV = new Set(['P-1', 'P-2', 'P-3', 'P-4']);
function pathOf(x) {
  if (x.cause === 'rejected') return 'REJ';                                   // 거부 기록(상태 변화 없음)
  if (/^recovered_|_recovered$|unclassified/.test(x.cause || '')) return 'RECOVERED';
  if (x.from === 'none' && x.to === 'active') return 'G';                     // 최초 수여(개종 아님)
  if (x.from === 'sealed' && x.to === 'active') return x.cause === 'regrant' ? 'P-1' : 'P-3';
  if (x.from === 'unbound' && x.to === 'active') return 'P-2';
  if (x.from === 'active' && x.to === 'active') return x.hf !== x.ht ? 'P-4' : 'SAME';
  if (x.to === 'sealed') return 'SEAL';
  if (x.from === 'active' && x.to === 'unbound') return 'LEAVE';
  return 'OTHER';
}

const R = { cfg: {}, Q: {}, M: {}, keyMap: {} };
const M = { lives: 0, convLives: 0, convCount: {}, convAgeDec: {}, convPaDec: {}, byPath: {}, M5: 0, M5by: {}, M6: 0, M6list: [], M7: 0, M7gap: {},
  M8: { godReturnSeal: 0, sealModeCalls: 0, regrantAttempts: 0, regrantOk: 0, regrantFail: 0 }, M9: { p1: 0, convBefore1y: 0, convAfter1y: 0 },
  M10: { race: {}, ageDec: {}, stBefore: {}, mode: {} }, M11: { M5: 0, M6: 0 }, M12: { M6lt2: 0, M5lt2: 0 }, attempts: 0, attByEntry: {}, attResult: {},
  activeRollRejected: 0, multiConvPerAttempt: 0, gaps: [] };
const Q = { q1: [], q2: [], q3: { consecDup: 0, tagIdxDup: 0 }, q4: { conv: 0, mapped: 0, unmapped: 0, tagLenMismatch: 0, livesWithRestore: 0 }, q5: [], q6: [], q7: { badAge: 0, badPa: 0, checked: 0 }, q8: [],
  obsErr: 0, obsFailed: 0, rb: { take: 0, restore: 0, restoreShrink: 0 }, depthEnd: 0, curEnd: 0, pre: [] };
const dec = a => (Math.floor(a / 10) * 10) + '대';

for (const mode of MODES) for (const seed of SEEDS) {
  const k = `${mode}_${seed}`, trp = path.join(DIR, `tr_${k}.log`), o = fs.readFileSync(trp, 'utf8');
  const lives = JSON.parse(fs.readFileSync(path.join(DIR, `life_${k}.json`), 'utf8'));
  const trSha = sha(trp), bs = baseSha[`tr_${k}.log`];
  Q.q6.push({ k, same: trSha === bs, lifeDigest: line(o, 'lifeDigest'), rng: (o.match(/"rngCallDigest":(\d+)/) || [])[1] || null });
  Q.q8.push({ k, exit0: /^exit=0$/m.test(o), completed: line(o, 'completed'), inv: line(o, 'invariantFailures') });
  const ids = new Set(lives.map(l => l.i)); Q.q1.push({ k, n: lives.length, uniq: ids.size });
  const v178 = JSON.parse(line(o, 'v178') || '{}'); const runnerPaths = v178.transitionsByPath || {};
  const dumpPaths = {};
  let lastQ5 = null;
  for (const l of lives) {
    const c = l.co; M.lives++;
    if (!c || c.obsFailed) { Q.obsFailed++; continue; }
    Q.obsErr += c.err; if (c.depthEnd) Q.depthEnd++; if (c.curEnd) Q.curEnd++; lastQ5 = c.q5; if (l.i === 0) Q.pre.push({ k, pre: c.pre });
    for (const r of c.rb) { if (r.k === 'take') Q.rb.take++; else { Q.rb.restore++; if (r.after < r.before) Q.rb.restoreShrink++; } }
    const restored = c.rb.some(r => r.k === 'restore');
    if (restored) Q.q4.livesWithRestore++;
    if (!restored && c.t.length !== c.ft.length) Q.q4.tagLenMismatch++;
    const tagByIdx = {}; for (const t of c.t) { if (tagByIdx[t.i]) Q.q3.tagIdxDup++; tagByIdx[t.i] = t; }
    const attById = {}; for (const a of c.a) attById[a.id] = a;
    // 전이 · 경로
    const conv = [], grants = [];
    c.ft.forEach((x, i) => {
      const key = x.from + '->' + x.to + ':' + x.cause; inc(dumpPaths, key); const p = pathOf(x); R.keyMap[key] = p;
      if (i > 0 && JSON.stringify(c.ft[i - 1]) === JSON.stringify(x)) Q.q3.consecDup++;
      Q.q7.checked++; if (!Number.isInteger(x.age) || x.age > c.ca) Q.q7.badAge++;
      const tg = tagByIdx[i]; if (tg && tg.pa > c.pa + 1e-9) Q.q7.badPa++;
      if (CONV.has(p)) { conv.push({ i, age: x.age, pa: tg ? tg.pa : null, p, att: tg ? tg.att : null });
        Q.q4.conv++; if (tg && tg.att != null && attById[tg.att]) Q.q4.mapped++; else Q.q4.unmapped++; }
      if (p === 'G') grants.push({ i, age: x.age });
      if (p === 'SEAL' && x.cause === 'god_returned') M.M8.godReturnSeal++;
    });
    M.M8.sealModeCalls += c.seal;
    // M-1 ~ M-4
    inc(M.convCount, conv.length >= 3 ? '3+' : String(conv.length));
    if (conv.length) { M.convLives++; inc(M.M10.race, l.co.rc + ':conv'); inc(M.M10.mode, mode + ':conv'); }
    inc(M.M10.race, l.co.rc + ':lives'); inc(M.M10.mode, mode + ':lives');
    for (const v of conv) { inc(M.byPath, v.p); inc(M.convAgeDec, dec(v.age)); if (v.pa != null) inc(M.convPaDec, dec(v.pa)); inc(M.M10.ageDec, dec(v.age) + ':conv'); }
    // M-7 · 재개종 간격(전이 기준)
    for (let j = 1; j < conv.length; j++) { const g = conv[j].age - conv[j - 1].age; M.gaps.push(g); if (g >= 1) { M.M7++; inc(M.M7gap, String(g)); } }
    // 시도(M-5 · M-6 · M-11 · M-12)
    const attConv = {};
    for (const v of conv) if (v.att != null) (attConv[v.att] ||= []).push(v);
    for (const a of c.a) {
      M.attempts++; inc(M.attByEntry, a.kind + ' [' + a.why + ']' + (a.entries ? ' ' + a.entries : ''));
      const ok = attConv[a.id] || [];
      const tr = []; for (let i = a.len0; i < Math.min(a.len1 ?? a.len0, c.ft.length); i++) tr.push(c.ft[i]);
      const res = ok.length ? 'success' : tr.some(x => x.cause === 'rejected') ? 'rejected' : a.threw ? 'threw' : 'no_transition';
      inc(M.attResult, a.kind + ':' + res); if (ok.length > 1) M.multiConvPerAttempt++;
      if (/rollFamiliaBody:initial_join\*/.test(a.entries || '') && a.st === 'active') M.activeRollRejected += res === 'rejected' ? 1 : 0;
      if (/applyGodReturn:regrant/.test(a.entries || '')) { M.M8.regrantAttempts++; if (ok.length) M.M8.regrantOk++; else M.M8.regrantFail++; }
      const prior = conv.filter(v => v.i < a.len0), priorG = prior.concat(grants.filter(g => g.i < a.len0));
      const L = prior.length ? prior[prior.length - 1].age : null, LG = priorG.length ? Math.max(...priorG.map(x => x.age)) : null;
      if (L != null && a.age - L < 1) { M.M5++; inc(M.M5by, a.kind + ':' + res); inc(M.M10.stBefore, String(a.st) + ':M5'); inc(M.M10.ageDec, dec(a.age) + ':M5'); inc(M.M10.race, c.rc + ':M5'); inc(M.M10.mode, mode + ':M5');
        if (ok.length) { M.M6++; M.M6list.push({ k, i: l.i, age: a.age, L, entry: a.kind + ' ' + (a.entries || ''), path: ok.map(v => v.p).join(',') }); inc(M.M10.ageDec, dec(a.age) + ':M6'); inc(M.M10.race, c.rc + ':M6'); } }
      if (L != null && a.age - L < 2) { M.M12.M5lt2++; if (ok.length) M.M12.M6lt2++; }
      if (LG != null && a.age - LG < 1) { M.M11.M5++; if (ok.length) M.M11.M6++; }
    }
    // M-9: P-1 앞뒤 1년
    for (const v of conv.filter(x => x.p === 'P-1')) { M.M9.p1++; if (conv.some(w => w !== v && w.i < v.i && v.age - w.age < 1)) M.M9.convBefore1y++; if (conv.some(w => w !== v && w.i > v.i && w.age - v.age < 1)) M.M9.convAfter1y++; }
  }
  Q.q5.push({ k, lives: lastQ5 && lastQ5.lives, dirty: lastQ5 && lastQ5.dirty });
  const keys = new Set([...Object.keys(runnerPaths), ...Object.keys(dumpPaths)]); const diff = [...keys].filter(x => (runnerPaths[x] || 0) !== (dumpPaths[x] || 0));
  Q.q2.push({ k, keys: keys.size, diff }); R.cfg[k] = { dumpPaths };
}

// ── 판정 ──
const pass = {
  'Q-1': Q.q1.every(x => x.n === 3000 && x.uniq === 3000),
  'Q-2': Q.q2.every(x => x.diff.length === 0),
  'Q-3': Q.q3.consecDup === 0 && Q.q3.tagIdxDup === 0,
  'Q-4': Q.q4.unmapped === 0 && Q.q4.tagLenMismatch === 0 && M.multiConvPerAttempt === 0,
  'Q-5': Q.q5.every(x => x.lives === 3000 && x.dirty === 0) && Q.depthEnd === 0 && Q.curEnd === 0,
  'Q-6': Q.q6.every(x => x.same),
  'Q-7': Q.q7.badAge === 0 && Q.q7.badPa === 0,
  'Q-8': Q.q8.every(x => x.exit0 && x.completed === '3000' && x.inv === '[]'),
  'OBS': Q.obsErr === 0 && Q.obsFailed === 0,
  'E-3': Q.rb.restore === 0 };
const P = b => b ? '통과' : '**실패**';
const tbl = (o, h) => ['| ' + h.join(' | ') + ' |', '|' + h.map(() => '---').join('|') + '|', ...Object.entries(o).sort((a, b) => String(a[0]).localeCompare(String(b[0]), 'ko', { numeric: true })).map(([a, b]) => `| ${a} | ${b} |`)].join('\n');
const md = [
  '# D-9 개종 1년 규칙 — 48,000생애 관측 집계(현행 규칙, 결과 불변 분석 사본)', '',
  `- 입력: \`${path.basename(DIR)}\`(분석 사본 run48k 출력), 기준선 SHA 목록 \`${SUMS}\``,
  '- 모든 수는 게임 고유 관측값이다(원작 수치 아님). 실제 생애만 센다. 반복 전 하네스 자체 시험(합성 상태)이 남긴 관측은 `__CO_preLoop` 에서 지우고 따로 적는다(§4).', '',
  '## 1. 유효성', '',
  '| 검사 | 결과 | 값 |', '|---|---|---|',
  `| Q-1 생애 수 | ${P(pass['Q-1'])} | ${Q.q1.map(x => x.n).reduce((a, b) => a + b, 0)} 생애, 구성별 3000 · 번호 중복 0: ${Q.q1.filter(x => x.n === 3000 && x.uniq === 3000).length}/16 |`,
  `| Q-2 전이 합 = 러너 transitionsByPath | ${P(pass['Q-2'])} | 구성 16 중 일치 ${Q.q2.filter(x => !x.diff.length).length} |`,
  `| Q-3 중복 | ${P(pass['Q-3'])} | 연속 같은 기록 ${Q.q3.consecDup} · 같은 순번 표지 중복 ${Q.q3.tagIdxDup} |`,
  `| Q-4 성공 ↔ 시도 대응 | ${P(pass['Q-4'])} | 개종 성공 ${Q.q4.conv} 중 시도 id 대응 ${Q.q4.mapped} · 미대응 ${Q.q4.unmapped} · 표지 수 ≠ 전이 수(롤백 없는 생애) ${Q.q4.tagLenMismatch} · 한 시도에 개종 2건 이상 ${M.multiConvPerAttempt} |`,
  `| Q-5 생애 격리 | ${P(pass['Q-5'])} | 생애 시작 때 비어 있지 않음 ${Q.q5.reduce((a, x) => a + (x.dirty || 0), 0)}/${Q.q5.reduce((a, x) => a + (x.lives || 0), 0)} · 생애 끝 깊이 ≠ 0 ${Q.depthEnd} · 열린 시도 ${Q.curEnd} |`,
  `| Q-6 비간섭(tr 로그 바이트 동일) | ${P(pass['Q-6'])} | 기준선 40a7c7a 와 SHA 같음 ${Q.q6.filter(x => x.same).length}/16 |`,
  `| Q-7 나이 구분 | ${P(pass['Q-7'])} | 전이 ${Q.q7.checked} 건 중 age 비정수 · 생애 끝 실제 나이 초과 ${Q.q7.badAge} · 육체 나이 초과 ${Q.q7.badPa} |`,
  `| Q-8 불변식 | ${P(pass['Q-8'])} | exit 0 · completed 3000 · invariantFailures [] : ${Q.q8.filter(x => x.exit0 && x.completed === '3000' && x.inv === '[]').length}/16 |`,
  `| 관측 코드 오류 | ${P(pass.OBS)} | 감싸개 예외 ${Q.obsErr} · 생애 기록 실패 ${Q.obsFailed} |`,
  `| E-3 롤백 | ${pass['E-3'] ? '관측 0' : '**발생**'} | 확장 스냅숏 ${Q.rb.take} 회 · 복원 ${Q.rb.restore} 회 · 복원으로 전이 기록이 줄어든 경우 ${Q.rb.restoreShrink} |`, '',
  '### 1.1 구성별 tr 로그 · lifeDigest · rngCallDigest', '', '| 구성 | tr SHA = 기준선 | lifeDigest | rngCallDigest |', '|---|---|---|---|',
  ...Q.q6.map(x => `| ${x.k} | ${x.same ? '같음' : '**다름**'} | ${x.lifeDigest} | ${x.rng} |`), '',
  '## 2. 경로 대응표(Q-2, 전이 기록의 from → to · holder 변화 기준)', '',
  '| 러너 키(from->to:cause) | 분류 | 48k 건수 |', '|---|---|---|',
  ...Object.keys(R.keyMap).sort().map(key => `| ${key} | ${R.keyMap[key]} | ${Object.values(R.cfg).reduce((a, c) => a + (c.dumpPaths[key] || 0), 0)} |`), '',
  '- 분류: G 최초 수여(개종 아님) · P-1 봉인 → 재수여(cause regrant) · P-2 unbound → active · P-3 sealed → active(regrant 아닌 원인, 예: grant) · P-4 active → active 이면서 holder 바뀜 · SEAL · LEAVE · REJ 거부 기록 · RECOVERED 복구 기록 · SAME holder 같은 active 유지', '',
  '## 3. 지표', '',
  `| 번호 | 지표 | 값 |`, '|---|---|---|',
  `| M-1 | 개종(P-1 ~ P-4)이 일어난 생애 | ${M.convLives} / ${M.lives} (${(100 * M.convLives / M.lives).toFixed(2)}%) |`,
  `| M-2 | 생애당 개종 횟수 | ${['0', '1', '2', '3+'].map(x => x + '회 ' + (M.convCount[x] || 0)).join(' · ')} |`,
  `| M-3 | 개종 시 실제 나이(10세 단위) | ${Object.entries(M.convAgeDec).map(([a, b]) => a + ' ' + b).join(' · ') || '0'} |`,
  `| M-3b | 개종 시 육체 나이(10세 단위) | ${Object.entries(M.convPaDec).map(([a, b]) => a + ' ' + b).join(' · ') || '0'} |`,
  `| M-4 | 경로별 개종 | ${['P-1', 'P-2', 'P-3', 'P-4'].map(x => x + ' ' + (M.byPath[x] || 0)).join(' · ')} |`,
  `| M-5 | 1년 안 재개종 시도(바깥 시도 1회 = 1건) | ${M.M5} ${Object.keys(M.M5by).length ? '(' + Object.entries(M.M5by).map(([a, b]) => a + ' ' + b).join(' · ') + ')' : ''} |`,
  `| M-6 | 1년 안 재개종 성공 = 규칙을 넣으면 막힐 사례 | ${M.M6} |`,
  `| M-7 | 1년 이상 간격 재개종 | ${M.M7} ${Object.keys(M.M7gap).length ? '(간격 년: ' + Object.entries(M.M7gap).map(([a, b]) => a + '년 ' + b).join(' · ') + ')' : ''} |`,
  `| M-8 | 신의 귀환 봉인 · 재수여 | active → sealed:god_returned ${M.M8.godReturnSeal} · seal 모드 호출 ${M.M8.sealModeCalls} · regrant 시도 ${M.M8.regrantAttempts}(성공 ${M.M8.regrantOk} · 실패 ${M.M8.regrantFail}) |`,
  `| M-9 | P-1 앞 · 뒤 1년 안 다른 개종 | P-1 ${M.M9.p1} 건 중 앞 ${M.M9.convBefore1y} · 뒤 ${M.M9.convAfter1y} |`,
  `| M-11 | 기준점에 최초 수여 포함(C1Y-2 나) | 시도 ${M.M11.M5} · 성공 ${M.M11.M6} |`,
  `| M-12 | 경계 \`< 2\`(C1Y-3 나) | 시도 ${M.M12.M5lt2} · 성공 ${M.M12.M6lt2} |`, '',
  '### 3.1 M-10 분포', '', tbl(M.M10.mode, ['모드:항목', '수']), '', tbl(M.M10.race, ['종족:항목', '수']), '', tbl(M.M10.ageDec, ['나이대:항목', '수']), '', tbl(M.M10.stBefore, ['시도 직전 상태:항목', '수']), '',
  '### 3.2 개종 시도(가장 바깥 동기화 범위 1개 = 1건, 그 안의 입구는 같은 시도)', '', '- [사유] entry = 관련 입구 호출 · state = unbound/sealed 상태에서 입단 · 팔나 효과 범위 · conv = 범위 안에서 개종 전이 발생. 입구 끝의 * = 관련 입구', '', tbl(M.attByEntry, ['범위 [사유] 입구', '시도']), '', tbl(M.attResult, ['범위:결과', '건수']), '',
  `- active 상태에서 다른 파밀리아 입단 시도(initial_join) 가 현행 가드로 거부된 수: ${M.activeRollRejected}`, '',
  '### 3.3 M-6 사례 목록', '', M.M6list.length ? ['| 구성 | 생애 | 시도 나이 | 직전 개종 | 입구 | 경로 |', '|---|---|---|---|---|---|', ...M.M6list.map(x => `| ${x.k} | ${x.i} | ${x.age} | ${x.L} | ${x.entry} | ${x.path} |`)].join('\n') : '- 없음(0건)', '',
  '## 4. 반복 전 하네스 자체 시험 관측(합성 상태, 집계 제외)', '', ...Q.pre.map(x => `- ${x.k}: ${JSON.stringify(x.pre)}`), ''
].join('\n');
fs.writeFileSync(OUT, md);
if (OUTJSON) fs.writeFileSync(OUTJSON, JSON.stringify({ pass, Q, M: { ...M, gaps: undefined } }, null, 1));
console.log(JSON.stringify(pass));
