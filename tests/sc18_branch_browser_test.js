// #18 특별 진로 — 직업 갈래 5개 각각의 실제 진입 · 저장 · 유지 · 끝 화면 표시 · 조건 미충족 음성 시험(실제 Chromium, Mock DOM 아님).
// 요청: ChatGPT 구현률 r6 1차 '통과 보류' 수정 1(2026-12-15) — "5개 갈래 각각 조건 충족 시 실제 진입 · S.scCareer 갈래 ID · 생애 끝까지 유지 · 끝 화면 진로명 · 음성 시험 · file/inline".
// 디스크 파일 그대로 연다(SC_GATES 는 2026-12-14 활성화로 켬, 사본 · 패치 없음).
// 표기:
//   [실제 플레이] #life-seed 에 시드를 넣고 환생하기 버튼 → 페이지 안에서 선택지 버튼 element.click() 으로 생애 끝까지(상태 주입 없음). 선택 규칙 'first' = 언제나 첫 버튼,
//     'hostess' = '풍요의 여주인' 이 들어간 버튼이 있으면 그것, 없으면 첫 버튼(주점 종업원 생애를 만들기 위한 선택 규칙 — 게임 상태를 바꾸지 않음).
//     시드는 Chromium 158 에서 이 선택 규칙으로 미리 찾아 둔 것(logs/v178_sc/act/branch/seed_search.txt).
//   [합성 주입] 페이지 안에서 S 를 갈래 조건 경계 상태로 맞춘 뒤 scBranchYearly 를 직접 부른다(실제 플레이와 구분, 음성 · 양성 경계 확인용).
// 단계마다(클릭마다) 기록: 직업 · 직업 시작 나이 · 최상위 직급 근속 · scBranchOk · 제안 상태 · 현재 갈래 → '들어간 뒤 같은 직업인 동안 갈래 유지'와 '조건 미충족이면 제안 0'을 실제 흐름에서 본다.
// 사용: node tests/sc18_branch_browser_test.js — BROWSER_LOAD=file(기본) | inline. 실패 1건 이상이면 종료 코드 1.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const root = path.resolve(process.env.F1_GAME_ROOT || path.join(__dirname, '..'));
const LOAD = process.env.BROWSER_LOAD === 'inline' ? 'inline' : 'file';
const POS = [   // [갈래 id, 직업, 시드, 선택 규칙]
  ['babel_exhibitor', 'blacksmith', 25, 'first'], ['clinic_head', 'healer', 45, 'first'], ['advisor', 'guild_staff', 63, 'first'],
  ['trading_house', 'merchant', 352, 'first'], ['tavern_owner', 'waitstaff', 35, 'hostess'],
];
const NEG = [   // [직업, 시드, 선택 규칙, 막는 조건] — 최상위 직급 · 근속 10년을 채운 해마다 scBranchOk 가 false 였던 실제 생애(Chromium 158 탐색, logs/v178_sc/act/branch/seed_search.txt)
  ['blacksmith', 53, 'first', '헤파이스토스 파밀리아 아님'], ['merchant', 5, 'first', '발리스 10000 미만'], ['waitstaff', 63, 'hostess', '오라리오 밖 또는 발리스 5000 미만'],
];
// 치료사 · 길드 직원은 시드 1 ~ 4830(첫 버튼 규칙)에서 '자격 해에 조건 미충족'인 실제 생애가 나오지 않았다(치료사는 그 무렵 인연 50 이상, 길드 직원은 오라리오에 머묾).
// r6 QA1 재검수(2026-12-15): 치료사는 선택 규칙 'mix'(시드 · 클릭 횟수로 버튼을 고름, 재현됨)로 실제 음성을 찾았다 → NEG_PART(SBR-6b).
//   길드 직원은 실제 플레이에서 음성이 도달 불가: 입사 사건은 오라리오에서만 · 오라리오를 떠나는 유일한 사건은 직업을 '은퇴'로 바꾼다 → SBR-9 [정적 · 도달성 근거](실제 플레이 음성 아님).
//   SBR-7 [합성 주입]은 조건 경계 보조 증거로만 남긴다(실제 플레이 음성의 대체 아님).
const NEG_PART = [   // [직업, 시드, 선택 규칙, 막는 조건] — 자격 해 일부에서 scBranchOk false(그동안 제안 · 진입 없음), 조건이 채워진 뒤에야 제안 · 진입(logs/v178_sc/act/branch/neg2_search.txt)
  ['healer', 48, 'mix', '인연 50 미만 · 조합 발전 어빌리티 없음'], ['healer', 152, 'mix', '인연 50 미만 · 조합 발전 어빌리티 없음'],
];
function inlineHtml(dir) {
  let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => '<style>' + fs.readFileSync(path.join(dir, href), 'utf8') + '</style>');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => '<script>' + fs.readFileSync(path.join(dir, src), 'utf8') + '\n</script>');
  return html;
}
let fail = 0, total = 0;
const check = (name, ok, note) => { total++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${note !== undefined && !ok ? '  | ' + JSON.stringify(note).slice(0, 600) : ''}`); };
async function open(browser) {
  const page = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  if (LOAD === 'inline') await page.setContent(inlineHtml(root), { waitUntil: 'load' }); else await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
  return { page, errors };
}
async function playLife(page, seed, policy) {   // [실제 플레이]
  await page.evaluate(() => { document.getElementById('auto').checked = false; const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); });
  await page.fill('#life-seed', String(seed)); await page.click('#btn-start');
  await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
  return page.evaluate(async ([policy, seed]) => {
    const trace = []; let n = 0, k = 0, offerShown = 0, offerText = [];
    const s0 = showEvent; showEvent = function (e) { if (e && e.id === 'b4_sc_branch_offer') offerShown++; return s0.apply(this, arguments); };
    while (!S.cause && n < 3000) {
      const bs = [...document.querySelectorAll('#choices button')];
      if (!bs.length) { await new Promise(r => setTimeout(r, 5)); n++; continue; }
      if (/다시 환생|환생하기/.test(bs[0].textContent)) break;
      const pick = (policy === 'hostess' && bs.find(b => /풍요의 여주인/.test(b.textContent))) || (policy === 'mix' ? bs[(seed * 7 + k * 13) % bs.length] : bs[0]);
      pick.click(); n++; k++;
      const st = S.scCareer || {}, R = S.b4JobRank, N = (W3B4_DATA.rankNames || {})[S.job];
      const top = !!(R && N && R.job === S.job && R.since === S.jobSince && R.rank === N.length - 1);
      trace.push({ age: S.age, job: S.job, since: S.jobSince, top, years: S.age - S.jobSince, ok: SC_DATA.branches[S.job] ? scBranchOk(S.job) : null, offer: st.brOffer ? st.brOffer.id : null, branch: st.branch ? st.branch.id : null });
    }
    const st = S.scCareer || {};
    for (const t of [...document.querySelectorAll('#log .entry')].map(e => e.textContent)) if (/의 길을 걸어 보지 않겠느냐/.test(t)) offerText.push(t.slice(0, 80));
    return { dead: !!S.cause, n, trace, history: (st.history || []).filter(h => h.kind === 'branch'), branchNow: st.branch, asked: st.brAsked || [], offerShown, offerText, page: document.body.innerText, job: S.job, age: S.age };
  }, [policy, seed]);
}
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log(`ENV  chromium=${browser.version()} node=${process.version} os=${os.type()} ${os.release()} load=${LOAD} root=${root}`);
  {   // [디스크] 관문 · 갈래 표
    const { page } = await open(browser);
    const g = await page.evaluate(() => ({ on: SC_GATES.branch === true, ids: Object.values(SC_DATA.branches).map(b => b.id).sort().join(','), jobs: Object.keys(SC_DATA.branches).sort().join(',') }));
    check(`SBR-0 [디스크 · ${LOAD}] SC_GATES.branch 켬 · 갈래 5개(babel_exhibitor · clinic_head · advisor · trading_house · tavern_owner)`, g.on && g.ids === 'advisor,babel_exhibitor,clinic_head,tavern_owner,trading_house' && g.jobs === 'blacksmith,guild_staff,healer,merchant,waitstaff', g);
    await page.context().close();
  }
  for (const [id, job, seed, policy] of POS) {   // 양성: 실제 진입 · 저장 · 유지 · 끝 화면
    const { page, errors } = await open(browser);
    const r = await playLife(page, seed, policy);
    const name = await page.evaluate(id => Object.values(SC_DATA.branches).find(b => b.id === id).name, id);
    const h = r.history.find(x => x.id === id);
    const enter = h ? r.trace.findIndex(t => t.branch === id) : -1;
    // 유지: 들어간 단계부터, 같은 직업 · 같은 직업 시작 나이인 동안 갈래가 계속 id
    const span = enter >= 0 ? r.trace.slice(enter).filter(t => t.job === job && t.since === r.trace[enter].since) : [];
    const kept = span.length > 0 && span.every(t => t.branch === id);
    const after = enter >= 0 ? r.trace.slice(enter).find(t => !(t.job === job && t.since === r.trace[enter].since)) : null;   // 직업이 바뀐 첫 단계(없으면 사망까지 같은 직업)
    // 직업이 바뀌면 그해 끝(해마다 처리)에서 갈래가 닫힌다 → 바뀐 뒤 처음 갈래가 비는 단계의 나이 = 끝 기록 나이
    const cleared = after ? r.trace.slice(r.trace.indexOf(after)).find(t => t.branch === null) : null;
    const endOk = h && (after ? (!!cleared && cleared.job !== job && h.endedAt === cleared.age && r.trace.slice(r.trace.indexOf(after), r.trace.indexOf(cleared)).every(t => t.branch === id)) : (h.endedAt == null && r.branchNow && r.branchNow.id === id));
    const pre = enter > 0 ? r.trace[enter - 1] : null;
    console.log(`INFO ${id} seed=${seed}(${policy}) 진입 ${h ? h.at : '-'}세 · 끝 ${h && h.endedAt != null ? h.endedAt + '세(직업 변경 ' + (after && after.job) + ')' : '사망까지'} · 유지 단계 ${span.length} · 제안 표시 ${r.offerShown} · 사망 ${r.dead} ${r.age}세 · 클릭 ${r.n}`);
    check(`SBR-1 [실제 플레이 · ${LOAD}] ${id}: 시드 ${seed} 에서 갈래 제안이 화면 기록에 나오고(문구 '${name}'의 길) 받아들여 진입`, r.offerShown >= 1 && r.offerText.some(t => t.includes(`'${name}'의 길`)) && !!h, { offerShown: r.offerShown, offerText: r.offerText, history: r.history });
    check(`SBR-2 [실제 플레이 · ${LOAD}] ${id}: 진입 직전 조건 충족(같은 직업 최상위 직급 · 근속 10년 이상 · scBranchOk true) · S.scCareer 에 정확한 갈래 id · 직업 ${job}`, !!pre && pre.job === job && pre.top && pre.years >= 10 && pre.ok === true && h && h.job === job, { pre, h });
    check(`SBR-3 [실제 플레이 · ${LOAD}] ${id}: 같은 직업인 동안 매 단계 갈래 유지(${span.length}단계), 직업이 바뀌면 그 나이에 끝 기록 · 바뀌지 않으면 사망까지 현재 갈래`, kept && endOk, { span: span.length, after, h, branchNow: r.branchNow });
    check(`SBR-4 [실제 플레이 · ${LOAD}] ${id}: 생애 끝 화면에 '특별 진로: ${name}(${h ? h.at : '?'}세~' 표시`, r.dead && h && r.page.includes(`특별 진로: ${name}(${h.at}세~`), r.page.split('\n').filter(l => /특별 진로/.test(l)));
    check(`SBR-5 [실제 플레이 · ${LOAD}] ${id}: 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors.slice(0, 3));
    await page.context().close();
  }
  for (const [job, seed, policy, why] of NEG) {   // 음성: 최상위 직급 · 근속 10년을 채웠지만 조건 미충족 → 제안 · 진입 0
    const { page, errors } = await open(browser);
    const r = await playLife(page, seed, policy);
    const elig = r.trace.filter(t => t.job === job && t.top && t.years >= 10);
    console.log(`INFO 음성 ${job} seed=${seed}(${policy}) 자격 단계 ${elig.length} · 그 단계 scBranchOk=${JSON.stringify([...new Set(elig.map(t => t.ok))])} · 제안 ${r.offerShown} · 갈래 ${JSON.stringify(r.history)}`);
    check(`SBR-6 [실제 플레이 · ${LOAD}] 음성 ${job} 시드 ${seed}(${why}): 최상위 직급 근속 10년 이상 단계가 있고 그때마다 scBranchOk false → 제안 표시 0 · 갈래 기록 0 · 끝 화면 '특별 진로' 없음`,
      elig.length > 0 && elig.every(t => t.ok === false && t.offer === null) && r.offerShown === 0 && r.history.length === 0 && !/특별 진로: /.test(r.page) && errors.length === 0, { elig: elig.length, oks: [...new Set(elig.map(t => t.ok))], offerShown: r.offerShown, history: r.history, errors });
    await page.context().close();
  }
  for (const [job, seed, policy, why] of NEG_PART) {   // 부분 음성(실제 플레이): 자격 해인데 조건 미충족인 동안은 제안 · 진입 0, 조건이 채워진 뒤에만 진입
    const { page, errors } = await open(browser);
    const r = await playLife(page, seed, policy);
    const elig = r.trace.filter(t => t.job === job && t.top && t.years >= 10), neg = elig.filter(t => t.ok === false);
    const firstOffer = r.trace.findIndex(t => t.offer !== null || t.branch !== null), firstOk = r.trace.findIndex(t => t.job === job && t.top && t.years >= 10 && t.ok === true);
    const negIdx = r.trace.map((t, i) => [t, i]).filter(([t]) => t.job === job && t.top && t.years >= 10 && t.ok === false).map(([, i]) => i);
    const negBeforeOffer = negIdx.filter(i => firstOffer < 0 || i < firstOffer);
    const info = await page.evaluate(() => ({ bond: S.bond }));
    console.log(`INFO 부분 음성 ${job} seed=${seed}(${policy}) 자격 단계 ${elig.length} · 그중 scBranchOk false ${neg.length}(${neg.map(t => t.age + '세').join(',')}) · 첫 제안/갈래 단계 나이 ${firstOffer >= 0 ? r.trace[firstOffer].age : '-'} · 첫 ok 단계 나이 ${firstOk >= 0 ? r.trace[firstOk].age : '-'} · 갈래 ${JSON.stringify(r.history.map(h => h.id + '@' + h.at))} · 클릭 ${r.n}`);
    check(`SBR-6b [실제 플레이 · ${LOAD}] 부분 음성 ${job} 시드 ${seed}(${policy}, ${why}): 최상위 직급 근속 10년 이상인데 scBranchOk false 인 단계가 있고, 그 단계들에서는 제안 · 갈래 0 · 첫 제안은 scBranchOk true 단계 뒤에만`,
      neg.length > 0 && negIdx.every(i => r.trace[i].offer === null && r.trace[i].branch === null) && negBeforeOffer.length > 0 && (firstOffer < 0 || (firstOk >= 0 && firstOk <= firstOffer)) && errors.length === 0,
      { neg: neg.length, negBeforeOffer: negBeforeOffer.length, firstOffer, firstOk, history: r.history, errors, bond: info.bond });
    await page.context().close();
  }
  {   // [정적 · 도달성 근거] 길드 직원 음성(오라리오 밖 길드 직원)이 실제 플레이에서 생길 수 없음 — 실제 플레이 음성 아님
    const src = ['events.js', 'script.js'].map(f => [f, fs.readFileSync(path.join(root, f), 'utf8')]);
    const lines = src.flatMap(([f, t]) => t.split('\n').map((l, i) => ({ f, i: i + 1, l })));
    const locAway = lines.filter(x => /\blocation:\s*['"](?!orario['"])[a-z_]+['"]/.test(x.l));
    const gJob = lines.filter(x => /\bjob:\s*['"]guild_staff['"]|\borganization:\s*['"]guild['"]/.test(x.l));
    const locAssign = lines.filter(x => /\bS\.location\s*=(?!=)/.test(x.l));
    const moveCalls = lines.filter(x => /moveLocation\(/.test(x.l) && !/function moveLocation/.test(x.l));
    const { page } = await open(browser);
    const ra = await page.evaluate(() => { const g = (gachaData.organizations || []).find(o => o.id === 'guild'); return { area: g && g.recruitArea, jobOrg: JOB_ORG.guild }; });
    await page.context().close();
    const ok = locAway.length > 0 && locAway.every(x => /\bjob:\s*['"]retired['"]/.test(x.l))
      && gJob.length > 0 && gJob.every(x => /inRecruitAreaOf:\s*['"]guild['"]/.test(x.l))
      && JSON.stringify(ra.area) === '["orario"]' && ra.jobOrg === 'guild_staff'
      && locAssign.length > 0 && locAssign.every(x => x.f === 'script.js' && /regionId: toRegionId/.test(x.l))
      && moveCalls.every(x => /moveLocation\('orario'/.test(x.l) || /moveLocation\(fx\.location/.test(x.l));
    console.log(`INFO 도달성 오라리오 밖으로 옮기는 사건 ${locAway.map(x => x.f + ':' + x.i).join(',')} · 길드 직원이 되는 곳 ${gJob.map(x => x.f + ':' + x.i).join(',')} · 길드 모집 지역 ${JSON.stringify(ra.area)} · S.location 대입 ${locAssign.map(x => x.f + ':' + x.i).join(',')} · moveLocation 호출 ${moveCalls.map(x => x.f + ':' + x.i).join(',')}`);
    check(`SBR-9 [정적 · 도달성 근거 · ${LOAD}] 길드 직원 음성은 실제 플레이에서 도달 불가: 길드 직원이 되는 길은 모두 inRecruitAreaOf 'guild'(모집 지역 오라리오뿐), 오라리오 밖으로 옮기는 사건은 모두 직업을 'retired' 로 바꿈, S.location 대입은 moveLocation 하나 · 호출은 'orario' 또는 fx.location 뿐`, ok,
      { locAway: locAway.map(x => x.f + ':' + x.i), gJob: gJob.map(x => x.f + ':' + x.i), ra, locAssign: locAssign.map(x => x.f + ':' + x.i), moveCalls: moveCalls.map(x => x.f + ':' + x.i + ' ' + x.l.trim().slice(0, 60)) });
  }
  {   // [합성 주입] 갈래 5개 조건 경계: 조건만 다르게 한 두 상태에서 scBranchYearly 가 제안을 만들지
    const { page, errors } = await open(browser);
    await page.fill('#life-seed', '1'); await page.click('#btn-start');
    await page.waitForFunction(() => document.querySelectorAll('#choices button').length > 0, null, { timeout: 60000 });
    const res = await page.evaluate(() => {
      const real = S, out = {};
      const base = (job) => { S = JSON.parse(JSON.stringify(real)); S.job = job; S.jobSince = 20; S.age = 31; S.flags = (S.flags || []).filter(f => !/^sc_/.test(f)); S.scCareer = undefined;
        S.b4JobRank = { job, since: 20, rank: W3B4_DATA.rankNames[job].length - 1 }; S.location = { regionId: 'orario', since: 0 }; S.valis = 0; S.bond = 0; S.devAbilities = []; S.familia = null; };
      const set = { blacksmith: [s => { S.familia = gachaData.familias.find(f => f.id === 'loki'); }, s => { S.familia = gachaData.familias.find(f => f.id === 'hephaestus'); }],
        healer: [s => { S.bond = 49; }, s => { S.bond = 50; }], guild_staff: [s => { S.location = { regionId: 'rakia', since: 0 }; }, s => {}],
        merchant: [s => { S.valis = 9999; }, s => { S.valis = 10000; }], waitstaff: [s => { S.valis = 4999; }, s => { S.valis = 5000; }] };
      try {
        for (const job of Object.keys(set)) {
          const r = {};
          for (const [k, fn] of [['no', set[job][0]], ['yes', set[job][1]]]) { base(job); fn(); const st = scState(); scBranchYearly(st); r[k] = st.brOffer ? st.brOffer.id : null; }
          base(job); set[job][1](); S.age = 29; { const st = scState(); scBranchYearly(st); r.young = st.brOffer ? st.brOffer.id : null; }   // 근속 9년
          base(job); set[job][1](); S.b4JobRank.rank = 0; { const st = scState(); scBranchYearly(st); r.lowRank = st.brOffer ? st.brOffer.id : null; }   // 최상위 직급 아님
          out[job] = r;
        }
      } finally { S = real; }
      return out;
    });
    const want = { blacksmith: 'babel_exhibitor', healer: 'clinic_head', guild_staff: 'advisor', merchant: 'trading_house', waitstaff: 'tavern_owner' };
    for (const job of Object.keys(want))
      check(`SBR-7 [합성 주입 · ${LOAD}] ${job}: 조건 충족 → 제안 ${want[job]} · 조건 한 칸 미달 · 근속 9년 · 최상위 직급 아님 → 제안 없음`, res[job].yes === want[job] && res[job].no === null && res[job].young === null && res[job].lowRank === null, res[job]);
    check(`SBR-8 [합성 주입 · ${LOAD}] 페이지 오류 · 콘솔 오류 0`, errors.length === 0, errors.slice(0, 3));
    await page.context().close();
  }
  await browser.close();
  console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (sc18_branch_browser_test ${LOAD})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('RESULT: FAIL (예외)'); process.exit(1); });
