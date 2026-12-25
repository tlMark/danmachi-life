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
// 2026-12-21 PT3 활성화(루카 카드 '넷 다 켜고 기준선 갱신') 의도적 시험 변경: PT3 켠 뒤 시드 63(어드바이저) · 53(대장장이 음성) · 48(치료사 부분 음성)은 해당 직업 자격 단계가 없는 생애가 됨(CI 50778929974 SBR-1~4 · 6 · 6b) → 같은 탐색 도구(search.js · neg.js · neg2.js)로 다시 찾은 115 · 95 · 694 로 바꿈(logs/pt3_feedback/act/local/sc18_branch_seed_search/). 판정 식 무변경.
// 2026-12-24 PT4 활성화(루카 카드 '둘 다 켜기') 의도적 시험 변경: 승진이 빨라져 시드 35(주점 주인)는 진입하지 않고 95(대장장이 음성)는 갈래에 들어가는 생애가 됨(CI 51511555925 SBR-1~4 · 6) → 다시 찾은 106 · 3167 로 바꿈(logs/pt4/act/sc18_branch_seed_search/). 판정 식 무변경.
const POS = [   // [갈래 id, 직업, 시드, 선택 규칙]
  ['babel_exhibitor', 'blacksmith', 25, 'first'], ['clinic_head', 'healer', 45, 'first'], ['advisor', 'guild_staff', 115, 'first'],
  ['trading_house', 'merchant', 352, 'first'], ['tavern_owner', 'waitstaff', 106, 'hostess'],
];
const NEG = [   // [직업, 시드, 선택 규칙, 막는 조건] — 최상위 직급 · 근속 10년을 채운 해마다 scBranchOk 가 false 였던 실제 생애(Chromium 158 탐색, logs/v178_sc/act/branch/seed_search.txt)
  ['blacksmith', 3167, 'first', '헤파이스토스 파밀리아 아님'], ['merchant', 5, 'first', '발리스 10000 미만'], ['waitstaff', 63, 'hostess', '오라리오 밖 또는 발리스 5000 미만'],
];
// 치료사 · 길드 직원은 시드 1 ~ 4830(첫 버튼 규칙)에서 '자격 해에 조건 미충족'인 실제 생애가 나오지 않았다(치료사는 그 무렵 인연 50 이상, 길드 직원은 오라리오에 머묾).
// r6 QA1 재검수(2026-12-15): 치료사는 선택 규칙 'mix'(시드 · 클릭 횟수로 버튼을 고름, 재현됨)로 실제 음성을 찾았다 → NEG_PART(SBR-6b).
//   길드 직원은 실제 플레이에서 음성이 도달 불가: 입사 사건은 오라리오에서만 · 오라리오를 떠나는 유일한 사건은 직업을 '은퇴'로 바꾼다 → SBR-9 [정적 · 도달성 근거](실제 플레이 음성 아님).
//   SBR-7 [합성 주입]은 조건 경계 보조 증거로만 남긴다(실제 플레이 음성의 대체 아님).
const NEG_PART = [   // [직업, 시드, 선택 규칙, 막는 조건] — 자격 해 일부에서 scBranchOk false(그동안 제안 · 진입 없음), 조건이 채워진 뒤에야 제안 · 진입(logs/v178_sc/act/branch/neg2_search.txt)
  ['healer', 694, 'mix', '인연 50 미만 · 조합 발전 어빌리티 없음'], ['healer', 152, 'mix', '인연 50 미만 · 조합 발전 어빌리티 없음'],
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
      trace.push({ age: S.age, job: S.job, loc: S.location ? S.location.regionId : null, pick: pick.textContent.slice(0, 24), since: S.jobSince, top, years: S.age - S.jobSince, ok: SC_DATA.branches[S.job] ? scBranchOk(S.job) : null, offer: st.brOffer ? st.brOffer.id : null, branch: st.branch ? st.branch.id : null });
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
    // r6 QA2(2026-12-16): 검사 범위 = index.html 이 싣는 게임 파일 전부(data.js · events.js · core/*.js · script.js). 닫힌 목록 방식: 위치 · 직업을 쓰는 모양의 줄을 모두 찾아,
    //   아래 허용 모양이 아닌 줄이 하나라도 있으면 실패(새 경로가 생기면 이 시험이 깨진다). 실행 중 데이터도 모든 최상위 이름에서 깊이 훑는다(SBR-9e).
    const files = [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
    const lines = files.flatMap(f => { const s = fs.readFileSync(path.join(root, f), 'utf8'); return (f === 'script.js' ? require('./lib_pt3e_approved.js').pt3eBlank(root, s) : s).split('\n').map((l, i) => ({ f, i: i + 1, l })); });   // 2026-12-24 PT3-E 학구 진로(관문 꺼짐): SHA 확인한 블록은 빈 줄로 바꿔 세고, 블록 안의 호출은 pt3e_test PT3E-8 이 본다(의도적 시험 변경)
    const at = xs => xs.map(x => x.f + ':' + x.i);
    // 9a 위치 쓰기 모양: location 키 · .location 대입 · 'location' 문자열 · regionId 대입 · moveLocation 호출
    const locW = lines.filter(x => /\blocation\s*:|\.location\s*=(?!=)|['"]location['"]|\bregionId\s*=(?!=)|moveLocation\(/.test(x.l));
    const locKind = x => /\blocation:\s*'orario'/.test(x.l) ? 'event_to_orario'
      : /\blocation:\s*'[a-z_]+'/.test(x.l) ? (/\bjob:\s*'retired'/.test(x.l) ? 'event_away_with_retired' : null)
      : /^\s*location: \{ regionId: origin\.id, since: 0 \}/.test(x.l) ? 'birth'
      : /^\s*S\.location = \{ regionId: toRegionId, since: S\.age \};/.test(x.l) ? 'moveLocation_body'
      : /^function moveLocation\(toRegionId, reason\)/.test(x.l) ? 'moveLocation_def'
      : /^ROLLBACK_VALUE_FIELDS\.push\('location'\);/.test(x.l) ? 'rollback_field'
      : /moveLocation\('orario', 'relocation'\)/.test(x.l) ? 'call_to_orario'
      : /if \(fx\.location\) moveLocation\(fx\.location, /.test(x.l) ? 'call_fx_location'
      : /haltedEntry\('moveLocation'\)/.test(x.l) ? 'guard' : null;
    const locUnknown = locW.filter(x => !locKind(x));
    const awayEv = locW.filter(x => locKind(x) === 'event_away_with_retired');
    check(`SBR-9a [정적 · 닫힌 목록 · ${LOAD}] 위치를 바꾸는 줄(${files.length}개 파일 ${locW.length}줄)이 모두 허용 모양: 오라리오로 옮김 · 오라리오 밖으로 옮기는 사건은 같은 효과에 job 'retired' · 출생 · moveLocation 본문 · 호출은 'orario' 또는 fx.location · 되돌리기 필드`,
      locUnknown.length === 0 && awayEv.length >= 1, { unknown: locUnknown.map(x => x.f + ':' + x.i + ' ' + x.l.trim().slice(0, 100)), away: at(awayEv) });
    // 9b 되돌리기: location 과 job 이 같은 스냅숏 값 필드라 함께 되돌아간다(예전에 실제로 있던 상태로만 복원). RBX(입단 되돌리기)에는 location 이 없다.
    const rbJob = lines.some(x => /^const ROLLBACK_VALUE_FIELDS = \['job',/.test(x.l)), rbxLoc = lines.some(x => /RBX_VALUE_FIELDS.*['"]location['"]/.test(x.l));
    check(`SBR-9b [정적 · ${LOAD}] 되돌리기는 job · location 을 같은 스냅숏에서 함께 복원(ROLLBACK_VALUE_FIELDS 에 둘 다) · RBX_VALUE_FIELDS 에 location 없음`, rbJob && !rbxLoc, { rbJob, rbxLoc });
    // 9c 직업 쓰기: S.job 대입은 setJob 하나, setJob 호출 인자는 닫힌 목록
    const jobAssign = lines.filter(x => /\bS\.job\s*=(?!=)|\[['"]job['"]\]\s*=(?!=)/.test(x.l));
    const setJobCalls = lines.filter(x => /setJob\(/.test(x.l) && !/^function setJob\(/.test(x.l) && !/^\s*\/\//.test(x.l));
    const sjArgs = setJobCalls.flatMap(x => [...x.l.matchAll(/setJob\(([^)]*)\)/g)].map(m => m[1].trim()));
    const sjAllowed = new Set(["'supporter'", "'soldier'", "'retired'", 'fx.job', 'JOB_ORG[org.id]', 'chosenJob']);
    const joinCalls = lines.filter(x => /joinOrganization\(/.test(x.l) && !/^function joinOrganization\(/.test(x.l));
    check(`SBR-9c [정적 · 닫힌 목록 · ${LOAD}] S.job 대입은 setJob 본문 1곳 · setJob 인자는 'supporter' · 'soldier' · 'retired' · fx.job · JOB_ORG[org.id] · chosenJob 뿐 · joinOrganization 호출은 fx.organization 1곳`,
      jobAssign.length === 1 && /S\.job = job;/.test(jobAssign[0].l) && sjArgs.length > 0 && sjArgs.every(a => sjAllowed.has(a)) && joinCalls.length === 1 && /if \(fx\.organization\) joinOrganization\(fx\.organization\)/.test(joinCalls[0].l),
      { jobAssign: at(jobAssign), sjArgs, joinCalls: at(joinCalls) });
    // 9d apply() 호출 출처: 선택지 결과 · MODS 표 · 퇴직금(valis) — 모두 SBR-9e 깊이 훑기 대상 데이터
    const applyCalls = lines.filter(x => /(?<![\w.])apply\(/.test(x.l) && !/^function apply\(/.test(x.l));
    const apArgs = applyCalls.map(x => (x.l.match(/(?<![\w.])apply\(([^;]*)\);/) || [])[1]);
    const apAllowed = [/^r\.fx$/, /^m\.fx$/, /^\(MODS\.(organizations|origins|races|talents)\[[a-z]+\.id\] \|\| \{\}\)\.fx$/, /^\{ valis: sev\.amount \}$/];
    check(`SBR-9d [정적 · 닫힌 목록 · ${LOAD}] apply() 호출 ${applyCalls.length}곳의 효과 출처가 선택지 결과(r.fx) · MODS 표 · 퇴직금 { valis } 뿐`, applyCalls.length > 0 && apArgs.every(a => a && apAllowed.some(re => re.test(a))), { applyCalls: applyCalls.map((x, k) => x.f + ':' + x.i + ' ' + apArgs[k]) });
    // 9e 실행 중 데이터 깊이 훑기: 게임 파일의 모든 최상위 이름(const · let · var · function)에서 닿는 객체 중 location 키 · job 'guild_staff' · organization 'guild' 를 가진 것
    const names = [...new Set(files.flatMap(f => [...fs.readFileSync(path.join(root, f), 'utf8').matchAll(/^(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1])))].filter(n => n !== 'S');
    const { page } = await open(browser);
    const scan = await page.evaluate((names) => {
      const seen = new Set(), loc = [], gjob = [], gorg = [], missing = []; let objs = 0;
      const isNode = v => typeof Node !== 'undefined' && v instanceof Node;
      const walk = (v, p, d) => { if (!v || typeof v !== 'object' || seen.has(v) || isNode(v) || v === window || d > 40) return; if (v === S) return; seen.add(v); objs++;
        let keys; try { keys = Object.keys(v); } catch (_) { return; }
        if (keys.includes('location')) loc.push({ p, location: v.location, job: v.job ?? null });
        if (v.job === 'guild_staff') gjob.push({ p, org: v.organization ?? null });
        if (v.organization === 'guild') gorg.push({ p, job: v.job ?? null });
        for (const k of keys) { let c; try { c = v[k]; } catch (_) { continue; } walk(c, p + '.' + k, d + 1); }
        if (v instanceof Map) for (const [k, c] of v) walk(c, p + '<' + String(k) + '>', d + 1);
        if (v instanceof Set) for (const c of v) walk(c, p + '<set>', d + 1); };
      for (const n of names) { let v; try { v = (0, eval)(n); } catch (_) { missing.push(n); continue; } if (typeof v === 'function') { try { for (const k of Object.keys(v)) walk(v[k], n + '.' + k, 1); } catch (_) {} continue; } walk(v, n, 0); }
      // 선택지를 담은 사건 객체가 리터럴 중복으로 여러 경로에서 보일 수 있어 경로는 정보용
      const owner = q => { const m = q.p.match(/choices\.(\d+)/); return q.p; };
      return { objs, names: names.length, missing, loc, gjob, gorg, recruit: (gachaData.organizations || []).find(o => o.id === 'guild').recruitArea, jobOrg: JOB_ORG, jobFam: JOB_FAMILIA };
    }, names);
    await page.context().close();
    const locVals = [...new Set(scan.loc.map(q => JSON.stringify([q.location, q.job])))];
    const locBad = scan.loc.filter(q => q.location !== 'orario' && q.job !== 'retired');
    const gjobBad = scan.gjob.filter(q => q.org !== 'guild'), famGuild = Object.values(scan.jobFam).includes('guild_staff'), orgGuild = Object.entries(scan.jobOrg).filter(([, j]) => j === 'guild_staff').map(([o]) => o);
    console.log(`INFO 도달성 9e 최상위 이름 ${scan.names}(평가 실패 ${scan.missing.length}: ${scan.missing.slice(0, 8).join(',')}) · 훑은 객체 ${scan.objs} · location 키 객체 ${scan.loc.length}(값·직업 ${locVals.join(' ')}) · job guild_staff ${scan.gjob.length} · organization guild ${scan.gorg.length} · 길드 모집 지역 ${JSON.stringify(scan.recruit)}`);
    check(`SBR-9e [실행 중 데이터 · 깊이 훑기 · ${LOAD}] location 키를 가진 데이터는 'orario' 이거나 같은 객체에 job 'retired' · job 'guild_staff' 를 주는 데이터는 모두 organization 'guild' · 길드 모집 지역 ['orario'] · JOB_FAMILIA 에 guild_staff 없음 · JOB_ORG 는 guild 만`,
      scan.objs > 1000 && scan.loc.length >= 2 && locBad.length === 0 && scan.gjob.length >= 1 && gjobBad.length === 0 && JSON.stringify(scan.recruit) === '["orario"]' && !famGuild && JSON.stringify(orgGuild) === '["guild"]',
      { locBad, gjobBad, recruit: scan.recruit, famGuild, orgGuild, loc: scan.loc.slice(0, 6), gjob: scan.gjob.slice(0, 4) });
    // 9f 길드 입사 조건: organization 'guild' 를 주는 선택지는 cond inRecruitAreaOf 'guild'(정적 줄) — 실행 중 데이터에서는 위 9e 가 같은 객체를 찾는다
    const gOrgLines = lines.filter(x => /\borganization:\s*['"]guild['"]|\bjob:\s*['"]guild_staff['"]/.test(x.l));
    check(`SBR-9f [정적 · ${LOAD}] job 'guild_staff' · organization 'guild' 를 쓰는 줄은 모두 cond inRecruitAreaOf 'guild' 와 같은 선택지`, gOrgLines.length >= 1 && gOrgLines.every(x => /cond: \{ inRecruitAreaOf: 'guild' \}/.test(x.l)), at(gOrgLines));
    console.log(`INFO 도달성 범위 파일 ${files.join(',')} · 위치 쓰기 줄 ${at(locW).join(',')} · 오라리오 밖 사건 ${at(awayEv).join(',')} · setJob 인자 ${[...new Set(sjArgs)].join(' | ')} · apply 호출 ${at(applyCalls).join(',')}`);
    console.log('INFO 도달성 한계: 문자열 조합으로 만든 키 · eval 로 만든 코드 · 함수 안에서 그때그때 만드는 효과 객체는 깊이 훑기(9e)가 보지 못한다. 그런 경로는 정적 줄 검사(9a · 9c · 9d)의 닫힌 목록으로만 막는다(키 이름 location · job 을 글자 그대로 쓰지 않는 코드는 놓칠 수 있음). eval · new Function 은 게임 파일에 없음(9g).');
    const evalLines = lines.filter(x => /(?<![\w.])eval\(|new Function\(/.test(x.l));
    check(`SBR-9g [정적 · ${LOAD}] 게임 파일에 eval · new Function 없음`, evalLines.length === 0, at(evalLines));
  }
  for (const seed of [2, 3, 4]) {   // [실제 플레이] r6 QA3: 멜렌 이주가 실제로 일어나는 생애 — 위치가 바뀐 그 단계의 직업 · 그 뒤 길드 직원 여부(logs/v178_sc/act/branch/melen_search.js)
    const { page, errors } = await open(browser);
    const r = await playLife(page, seed, 'mix');
    const mv = r.trace.map((t, i) => [t, i]).filter(([t, i]) => i > 0 && t.loc !== r.trace[i - 1].loc);
    const toMelen = mv.filter(([t]) => t.loc === 'melen');
    const bad = r.trace.filter(t => t.job === 'guild_staff' && t.loc !== 'orario');
    console.log(`INFO 멜렌 이주 seed=${seed}(mix) 위치 변화 ${mv.map(([t, i]) => r.trace[i - 1].loc + '→' + t.loc + '@' + t.age + '세(직업 ' + r.trace[i - 1].job + '→' + t.job + ', 선택 "' + t.pick + '")').join(' ; ')} · 오라리오 밖 길드 직원 단계 ${bad.length} · 클릭 ${r.n}`);
    check(`SBR-9h [실제 플레이 · ${LOAD}] 시드 ${seed}(mix): 멜렌 이주가 '멜렌으로 이주해 낚시로 지낸다' 선택에서 일어나고, 위치가 바뀐 바로 그 단계에서 직업이 이미 'retired'(같은 효과 안에서 직업 → 위치 순서) · 생애 전체에 오라리오 밖 길드 직원 단계 0`,
      toMelen.length >= 1 && toMelen.every(([t]) => t.job === 'retired' && /멜렌으로 이주해 낚시로/.test(t.pick)) && bad.length === 0 && errors.length === 0, { moves: mv.map(([t]) => t), bad: bad.slice(0, 3), errors });
    await page.context().close();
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
