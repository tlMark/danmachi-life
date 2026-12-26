// UI-1(2026-12-23, 루카 화면 의견: 시간 단추 하나로 · 성찰 답을 선택지로 · 올해의 초점 안내 · 끝 화면 목록 줄 정리) 승인 변경 되돌림 도구. 시험 하네스 전용(표시 전용 · 결과 불변 변경).
// 이전 판과 전역 함수를 통째로 비교하는 시험(w15_hazard_qa1 QA-1c · QA-1d)이 UI-1 변경만 되돌려 비교하도록 쓰는 공용 정의(의도적 시험 변경).
// 각 항목 = [지금 script.js 의 줄들, main a0f892f 의 줄들]. 전부 되돌리면 main a0f892f 의 script.js 와 바이트까지 같다(tests/w15_hazard_qa1_test.js QA-0d 가 SHA-256 으로 확인).
// 되돌림은 "승인 값과 정확히 같을 때만" 한다(lib_f1_ctx patch 는 정확히 1회 일치해야 적용 · 아니면 예외). UI-1 을 고치면 이 표도 함께 고친다.
const L = lines => lines.map(l => l + '\n').join('');
const UI1_SCRIPT = [
  [L([
    "    const question = line(p.q, 'reflect-question');",
    "    const noteLine = line('어떤 답을 골라도 생애 결과는 바뀌지 않습니다. 고른 말은 끝 화면의 \\'남긴 말\\'에 모입니다.', 'reflect-note');",
    "    ptDecorateReflection(box, question);   // PT-1: 이 아이에 대해 더 보기(읽기 전용, 파일 끝)",
    "    $('log').appendChild(box);",
    "    if (box.scrollIntoView) { box.scrollIntoView({ block: 'nearest' }); if (noteLine.scrollIntoView) noteLine.scrollIntoView({ block: 'nearest' }); }   // 카드가 길어도 질문이 보이게",
    "    const button = (label, kind, fn, host) => { const b = document.createElement('button'); b.className = 'choice'; b.textContent = label; (b.dataset || (b.dataset = {})).reflection = kind; b.onclick = fn; (host || $('choices')).appendChild(b); return b; };",
    "    // UI-1(루카 2026-12-23): 답은 선택지로 고른다. '직접 적기'도 선택지 하나 — 누르면 바로 아래에 글 칸과 '적어 두기'가 열린다(해는 넘어가지 않음).",
    "    const leave = raw => { const t = reflectionText(raw); if (t && reflectionResume === token) line(`남긴 말: ${t}`, 'reflect-answer'); return closeReflection(token, p, raw); };",
    "    ptReflectionAnswers(p, button, leave);   // 답 단추들 · 직접 적기(파일 끝 쪽) — 난수 지점의 줄 번호를 옮기지 않으려고 따로 둔다"
  ]), L([
    "    line(p.q, 'reflect-question');",
    "    const input = document.createElement('input');",
    "    input.type = 'text'; input.maxLength = REFLECTION_TEXT_MAX; input.className = 'reflect-input'; input.placeholder = '한 줄 남기기(최대 120자)';",
    "    box.appendChild(input);",
    "    ptDecorateReflection(box, input, p);   // PT-1: 이 아이에 대해 더 보기 · 예시 답(읽기 전용, 파일 끝)",
    "    $('log').appendChild(box);",
    "    if (box.scrollIntoView) box.scrollIntoView({ block: 'nearest' });",
    "    const button = (label, kind, fn) => { const b = document.createElement('button'); b.className = 'choice'; b.textContent = label; (b.dataset || (b.dataset = {})).reflection = kind; b.onclick = fn; $('choices').appendChild(b); };",
    "    button('적어 두기', 'write', () => closeReflection(token, p, input.value));"
  ])],
  [L([
    "// UI-1 줄 정리(루카 2026-12-23): 끝 화면 목록(추모관 · 도감 · 출처)을 줄마다 이름표 · 내용 · 등급 · 근거로 나눠 그린다. 글(textContent)은 한 글자도 바꾸지 않는다 — 이음표(· — 괄호)는 화면에서만 숨긴다.",
    "//   브라우저 밖(시험 하네스의 Mock DOM)에서는 예전처럼 글만 넣는다. 표시 전용 · S 쓰기 0 · 난수 0.",
    "function b1bRowParts(t) {",
    "    let m = /^(.+?)( · )(.+)( — )(원작 확정|추론|미확인|게임 고유)(?:(\\()(.*)(\\)))?$/.exec(t);",
    "    if (m) return ['src', [['k', m[1]], ['sep', m[2]], ['v', m[3]], ['sep', m[4]], ['g', m[5]], ...(m[6] ? [['sep', m[6]], ['why', m[7]], ['sep', m[8]]] : [])]];",
    "    m = /^(\\d+\\. .+?)( · )(.+?)( — )(.+)$/.exec(t);",
    "    if (m) return ['past', [['name', m[1]], ['sep', m[2]], ['v', m[3]], ['sep', m[4]], ['why', m[5]]]];",
    "    m = /^([^:·]+ \\d+\\/\\d+)(: )(.+)$/.exec(t);",
    "    if (m) return ['kv', [['k', m[1]], ['sep', m[2]], ['v', m[3]]]];",
    "    return ['plain', [['v', t]]];",
    "}",
    "function b1bListEl(cls, text) {",
    "    const pre = b1bEl('pre', cls, text);",
    "    try {",
    "        if (typeof Node === 'undefined' || !(pre instanceof Node)) return pre;",
    "        const f = document.createDocumentFragment();",
    "        String(text).split('\\n').forEach((t, i) => {",
    "            if (i) f.appendChild(document.createTextNode('\\n'));",
    "            const [kind, parts] = b1bRowParts(t), row = b1bEl('span', 'b1b-row b1b-row-' + kind);",
    "            for (const [c, x] of parts) { const e = b1bEl('span', 'b1b-c-' + c, x); if (c === 'g') e.dataset.g = x; row.appendChild(e); }",
    "            f.appendChild(row);",
    "        });",
    "        pre.textContent = ''; pre.appendChild(f); pre.classList.add('b1b-rows');",
    "    } catch (_) { pre.textContent = text; }",
    "    return pre;",
    "}"
  ]), L([

  ])],
  [L([
    "        box.appendChild(b1bListEl('b1b-list', bonds.length ? bonds.join('\\n') : '가까운 인연 없이 살았다.'));",
    "        const stored = !!(saved && saved.col);   // QA1 수정 1: 저장소 객체가 있는지가 아니라 이번 쓰기가 성공했는지",
    "        box.appendChild(b1bEl('div', 'b1b-head', `도감 · 업적 수집 (환생 ${col.lives}번)`));",
    "        box.appendChild(b1bListEl('b1b-list', collectionLines(col, fresh).join('\\n') + (stored ? '' : '\\n(이 브라우저에 저장할 수 없어 이번 생애만 셉니다)')));",
    "        box.appendChild(b1bEl('div', 'b1b-head', `전생 기록 · 추모관 (최근 ${Math.min(10, past.length)} / ${past.length})`));",
    "        box.appendChild(b1bListEl('b1b-list', (past.slice(0, 10).map(pastLifeLine).join('\\n') || '기록 없음') + (saved && saved.past ? '' : '\\n(이 브라우저에 전생 기록을 저장할 수 없어 이번 생애만 보여 줍니다)')));"
  ]), L([
    "        box.appendChild(b1bEl('pre', 'b1b-list', bonds.length ? bonds.join('\\n') : '가까운 인연 없이 살았다.'));",
    "        const stored = !!(saved && saved.col);   // QA1 수정 1: 저장소 객체가 있는지가 아니라 이번 쓰기가 성공했는지",
    "        box.appendChild(b1bEl('div', 'b1b-head', `도감 · 업적 수집 (환생 ${col.lives}번)`));",
    "        box.appendChild(b1bEl('pre', 'b1b-list', collectionLines(col, fresh).join('\\n') + (stored ? '' : '\\n(이 브라우저에 저장할 수 없어 이번 생애만 셉니다)')));",
    "        box.appendChild(b1bEl('div', 'b1b-head', `전생 기록 · 추모관 (최근 ${Math.min(10, past.length)} / ${past.length})`));",
    "        box.appendChild(b1bEl('pre', 'b1b-list', (past.slice(0, 10).map(pastLifeLine).join('\\n') || '기록 없음') + (saved && saved.past ? '' : '\\n(이 브라우저에 전생 기록을 저장할 수 없어 이번 생애만 보여 줍니다)')));"
  ])],
  [L([
    "        box.appendChild(b1bListEl('b1b-list', past.slice(0, 10).map(pastLifeLine).join('\\n')));"
  ]), L([
    "        box.appendChild(b1bEl('pre', 'b1b-list', past.slice(0, 10).map(pastLifeLine).join('\\n')));"
  ])],
  [L([
    "        box.appendChild(b1bListEl('b1b-list', lines.join('\\n')));"
  ]), L([
    "        box.appendChild(b1bEl('pre', 'b1b-list', lines.join('\\n')));"
  ])],
  [L([
    "    if (!ptAutoOn()) clearAutoTimers();   // UI-1 QA1: 켜든 끄든 먼저 걸린 예약은 취소한다(멈춘 뒤 해가 넘어가거나 예약이 겹치지 않게). 자동 결정 중에는 그 예약을 건드리지 않는다",
    "    if (on) ptKickFlow(); else if (!($('auto') && $('auto').checked)) ptProgress(0);   // PT-2: 멈추면 막대 숨김",
    "    return ptFlowMemory;",
    "}",
    "// UI-1(루카 2026-12-23): 시간 단추 하나로 — 자동 결정이 켜져 있으면 그것까지 함께 멈추고(기존 일시정지 경로), 꺼져 있으면 저절로 넘기기를 켜고 끈다.",
    "//   따로 있던 '일시정지' 단추는 화면에서 숨긴다(요소 · setAutoPaused 는 그대로: 재연 입력 z 와 시험이 쓴다). 난수 · S 쓰기 0.",
    "function ptAutoOn() { const a = $('auto'); return !!(a && a.checked); }",
    "function ptRunning() { return ptAutoOn() ? !autoPaused : ptTimeFlow(); }",
    "function ptToggleRun() {",
    "    if (ptAutoOn()) { setAutoPaused(!autoPaused); if (autoPaused) ptProgress(0); ptRenderFlowButton(); return; }",
    "    ptSetTimeFlow(!ptTimeFlow());",
    "}",
    "function ptOnAutoChange() {   // 멈춘 채 자동 결정을 끄면: 아직 울리지 않은 예약과 미뤄 둔 자동 고르기를 모두 버리고, 멈춘 상태를 그대로 지킨다",
    "    if (!ptAutoOn() && autoPaused) {",
    "        clearAutoTimers(); setAutoPaused(false);",
    "        if (ptTimeFlow()) { const b = $('time-flow'); if (b && b.click) b.click(); }   // 단추를 거쳐 끈다(재연 기록 p 가 남도록)",
    "    } else if (ptAutoOn()) ptKickAuto();",
    "    ptRenderFlowButton();",
    "}",
    "// UI-1 QA1: '다음 해로'가 떠 있을 때 자동 결정을 켜면 남은 예약을 버리고 하나만 새로 건다(난수 0). 사건 선택지에서는 예전처럼 사람이 고른 다음부터 자동으로 고른다.",
    "function ptKickAuto() {",
    "    try {",
    "        const c = $('choices'); if (!c || !c.querySelectorAll) return;",
    "        const bs = [...c.querySelectorAll('button')]; if (bs.length !== 1 || bs[0].textContent !== '다음 해로') return;",
    "        const b = bs[0]; clearAutoTimers();",
    "        scheduleAuto(() => b.isConnected && b.click(), 600); ptProgress(autoDelay(600));",
    "    } catch (_) {}",
    "}",
    "// 저절로 넘기기의 기다리는 시간: 방금 나온 글(마지막 기록 2줄)이 길수록 더 기다린다(기본 1.5초 + 글자당 0.05초, 최대 7초). 속도 배율은 scheduleAuto 가 곱한다.",
    "function ptReadMs() {",
    "    try {",
    "        const kids = [...$('log').querySelectorAll('.entry')].slice(-2);",
    "        const n = kids.reduce((a, e) => a + (e.classList.contains('reflection') ? 0 : e.textContent.length), 0);",
    "        return Math.min(7000, PT_FLOW_BASE_MS + 50 * n);",
    "    } catch (_) { return PT_FLOW_BASE_MS; }",
    "}",
    "function ptRenderFlowButton() {",
    "    try { const b = $('time-flow'); if (!b) return; const on = ptRunning(); b.textContent = on ? '⏸ 멈추기' : '▶ 저절로 넘기기'; if (b.setAttribute) b.setAttribute('aria-pressed', on ? 'true' : 'false');",
    "        const bar = $('timebar'); if (bar && bar.classList) bar.classList.toggle('pt-on', ptAutoOn() || ptTimeFlow()); } catch (_) {}   // 속도 칸은 저절로 넘기기 · 자동 결정을 켰을 때만 보인다(style.css)"
  ]), L([
    "    if (on) ptKickFlow(); else if (!($('auto') && $('auto').checked)) ptProgress(0);   // PT-2: 멈추면 막대 숨김",
    "    return ptFlowMemory;",
    "}",
    "function ptRenderFlowButton() {",
    "    try { const b = $('time-flow'); if (!b) return; const on = ptTimeFlow(); b.textContent = on ? '⏸ 시간 멈추기' : '▶ 시간 흐르게'; if (b.setAttribute) b.setAttribute('aria-pressed', on ? 'true' : 'false'); } catch (_) {}"
  ])],
  [L([
    "        const readMs = ptReadMs();",
    "        ptProgress(autoDelay(readMs));",
    "        scheduleAuto(() => { if (b.isConnected && !$('auto').checked && ptTimeFlow()) b.click(); }, readMs);"
  ]), L([
    "        ptProgress(autoDelay(PT_FLOW_BASE_MS));",
    "        scheduleAuto(() => { if (b.isConnected && !$('auto').checked && ptTimeFlow()) b.click(); }, PT_FLOW_BASE_MS);"
  ])],
  [L([
    "    if (fb && fb.addEventListener) { ptRenderFlowButton(); fb.addEventListener('click', ptToggleRun); }",
    "    const au = $('auto'); if (au && au.addEventListener) au.addEventListener('change', ptOnAutoChange);",
    "    try {",
    "        const h = document.querySelector('#timebar .help'), tip = '켜면 \\'다음 해로\\'를 누르지 않아도 해가 저절로 넘어갑니다. 선택이 필요한 사건과 성찰 카드에서는 멈춰 기다립니다. \\'자동 결정\\'을 켰을 때는 그것도 이 단추로 함께 멈춥니다. 켜면 옆에 빠르기를 고르는 칸이 나옵니다.';",
    "        if (h && h.setAttribute) { h.setAttribute('data-tip', tip); h.setAttribute('aria-label', tip); }",
    "    } catch (_) {}"
  ]), L([
    "    if (fb && fb.addEventListener) { ptRenderFlowButton(); fb.addEventListener('click', () => ptSetTimeFlow(!ptTimeFlow())); }"
  ])],
  [L([
    "// 질문마다 고를 수 있는 답(UI-1, 2026-12-23: 예시 칩 → 선택지). 읽기 전용 · 난수 0, 글은 게임 고유.",
    "function ptReflectionExamples(p) {",
    "    try {",
    "        const id = p && p.id;",
    "        if (id === 'r5') return ['친구', '반짝이는 돌멩이', '모험자 이야기책', '따뜻한 저녁밥'];",
    "        if (id === 'r15') return ['모험자가 되어 던전에 가고 싶다', '가족 곁에서 조용히 살고 싶다', '기술을 배워 내 가게를 열고 싶다', '아직 모르겠다'];",
    "        if (id === 'r30') {",
    "            const names = bondListLines({ relations: (S.relations || []).filter(r => r && r.alive !== false) }).map(t => String(t).replace(/\\(.*$/, '').trim()).filter(Boolean);",
    "            return [...new Set(names)].slice(0, 3).concat([ '아직 떠오르는 사람이 없다']);",
    "        }",
    "        if (id === 'r50') {",
    "            const ms = (S.milestones || []).slice(0, 2).map(m => `${m.age}세, ${m.label}`);",
    "            return [...ms, '평범했던 어느 오후', '소중한 사람을 처음 만난 날'];",
    "        }",
    "        return ['함께한 사람들의 기억', '손에 익힌 기술', '아이들에게 들려준 이야기'];",
    "    } catch (_) { return []; }",
    "}",
    "// 성찰 카드의 답 단추: 고를 수 있는 답 + '직접 적기'(누르면 글 칸과 '적어 두기'가 열림). showReflection 에서만 부른다.",
    "function ptReflectionAnswers(p, button, leave) {",
    "    ptReflectionExamples(p).forEach(t => button(t, 'answer', () => leave(t)));",
    "    const row = document.createElement('div'); row.className = 'reflect-write';",
    "    let input = null;",
    "    button('직접 적기', 'open', () => {",
    "        if (!input) {",
    "            input = document.createElement('input');",
    "            input.type = 'text'; input.maxLength = REFLECTION_TEXT_MAX; input.className = 'reflect-input'; input.placeholder = '한 줄 남기기(최대 120자)';",
    "            row.appendChild(input);",
    "            const save = button('적어 두기', 'write', () => leave(input.value), row);",
    "            input.onkeydown = ev => { if (ev && ev.key === 'Enter' && !ev.isComposing) save.click(); };",
    "        }",
    "        if (input.focus) input.focus();",
    "    });",
    "    $('choices').appendChild(row);",
    "}",
    "function ptDecorateReflection(box, before) {",
    "    try {",
    "        const det = document.createElement('details'); det.className = 'reflect-more'; det.open = !(typeof matchMedia === 'function' && matchMedia('(max-width: 899px)').matches);   // 좁은 화면은 접어 두어 질문이 바로 보이게",
    "        const sum = document.createElement('summary'); sum.textContent = '이 아이에 대해 더 보기'; det.appendChild(sum);",
    "        ptReflectionDetails().forEach(t => { const d = document.createElement('div'); d.className = 'reflect-detail'; d.textContent = t; det.appendChild(d); });",
    "        box.insertBefore(det, before);   // 질문 줄 앞"
  ]), L([
    "// 질문마다 예시 답(누르면 입력 칸에 넣기만 한다 — 저장은 '적어 두기'를 눌러야).",
    "function ptReflectionExamples(p) {",
    "    try {",
    "        const id = p && p.id;",
    "        if (id === 'r5') return ['친구', '반짝이는 돌멩이', '모험자 이야기책', '따뜻한 저녁밥'];",
    "        if (id === 'r15') return ['모험자가 되어 던전에 가고 싶다', '가족 곁에서 조용히 살고 싶다', '기술을 배워 내 가게를 열고 싶다', '아직 모르겠다'];",
    "        if (id === 'r30') {",
    "            const names = (S.relations || []).filter(r => r && r.alive !== false && r.name).slice(0, 3).map(r => r.name);",
    "            return [...names, '아직 떠오르는 사람이 없다'];",
    "        }",
    "        if (id === 'r50') {",
    "            const ms = (S.milestones || []).slice(0, 2).map(m => `${m.age}세, ${m.label}`);",
    "            return [...ms, '평범했던 어느 오후', '처음 오라리오에 닿은 날'];",
    "        }",
    "        return ['함께한 사람들의 기억', '손에 익힌 기술', '아이들에게 들려준 이야기'];",
    "    } catch (_) { return []; }",
    "}",
    "function ptDecorateReflection(box, input, p) {",
    "    try {",
    "        const det = document.createElement('details'); det.className = 'reflect-more'; det.open = true;",
    "        const sum = document.createElement('summary'); sum.textContent = '이 아이에 대해 더 보기'; det.appendChild(sum);",
    "        ptReflectionDetails().forEach(t => { const d = document.createElement('div'); d.className = 'reflect-detail'; d.textContent = t; det.appendChild(d); });",
    "        box.insertBefore(det, input.previousSibling);   // 질문 줄 앞",
    "        const ex = ptReflectionExamples(p);",
    "        if (ex.length) {",
    "            const row = document.createElement('div'); row.className = 'reflect-examples';",
    "            const lab = document.createElement('span'); lab.textContent = '예시: '; row.appendChild(lab);",
    "            ex.forEach(t => { const c = document.createElement('button'); c.type = 'button'; c.className = 'reflect-chip'; c.textContent = t; c.onclick = () => { input.value = t; if (input.focus) input.focus(); }; row.appendChild(c); });",
    "            box.appendChild(row);",
    "        }"
  ])],
  [L([
    "// UI-1(루카 2026-12-23 \"이런 걸 알려주는 뭔가가 필요해 보이네요\"): 고른 초점이 무엇을 하는지 한 줄로. 배율은 B2_DATA 값을 그대로 읽는다(표시 전용).",
    "function u3FocusNote(sel) {",
    "    const D = B2_DATA, once = ' 다음에 나올 사건을 한 번 고를 때만 쓰이고, 그 뒤 자동으로 돌아갑니다.';",
    "    if (sel.disabled) return `올해의 초점은 ${D.focusFrom}세부터 쓸 수 있습니다. 고른 쪽의 사건이 더 잘 나오게 합니다.`;",
    "    const more = t => `${t} 나올 비중이 ${D.focusMul}배가 됩니다.${once}`;",
    "    switch (sel.value) {",
    "        case 'training': return more('능력치가 오를 수 있는 사건이');",
    "        case 'work': return S && S.job === 'child' ? '아직 직업이 없어, 지금은 골라도 달라지는 것이 없습니다.' : more('지금 직업의 일과 관련된 사건이');",
    "        case 'family': return more('가족 · 연인과 관련된 사건이');",
    "        case 'dungeon': return more('던전 사건이');",
    "        case 'rest': return S && ['adventurer', 'supporter'].includes(S.job) ? `던전 사건이 나올 비중이 ${D.focusRestDungeon}배로 줄어듭니다.${once}` : '던전 사건을 줄이는 초점이라, 던전에 가지 않는 지금은 달라지는 것이 없습니다.';",
    "        default: return '자동은 아무 쪽도 밀어 주지 않습니다. 하나를 고르면 그쪽 사건이 더 잘 나옵니다.';",
    "    }",
    "}"
  ]), L([

  ])],
  [L([
    "        bar.innerHTML = ''; let focusNote = '';"
  ]), L([
    "        bar.innerHTML = '';"
  ])],
  [L([
    "            box.appendChild(seg); bar.appendChild(box); focusNote = u3FocusNote(sel);",
    "        }",
    "        const here = S.location && S.location.regionId;",
    "        if (here) { const w = u3El('div', 'u3-where'); w.appendChild(u3El('span', 'u3-lab', '지금 있는 곳')); w.appendChild(u3El('b', '', regionName(here))); bar.appendChild(w); }",
    "        if (focusNote) bar.appendChild(u3El('div', 'u3-note', focusNote));"
  ]), L([
    "            box.appendChild(seg); bar.appendChild(box);",
    "        }",
    "        const here = S.location && S.location.regionId;",
    "        if (here) { const w = u3El('div', 'u3-where'); w.appendChild(u3El('span', 'u3-lab', '지금 있는 곳')); w.appendChild(u3El('b', '', regionName(here))); bar.appendChild(w); }"
  ])],
  [L([
    "            if (box && lines.length) { box.appendChild(b1bEl('div', 'b1b-head', '문구별 출처 — 업적 · 소지품 · 겪은 사건')); box.appendChild(b1bListEl('b1b-list s14-list', lines.join('\\n'))); }"
  ]), L([
    "            if (box && lines.length) { box.appendChild(b1bEl('div', 'b1b-head', '문구별 출처 — 업적 · 소지품 · 겪은 사건')); box.appendChild(b1bEl('pre', 'b1b-list s14-list', lines.join('\\n'))); }"
  ])],
];
const UI1_BASE_SHA256 = '1ee0e7d9b4deec8398eecb080f24af6d3ef9dc6fa18f646f786ab6350aa48ab3';   // main a0f892f script.js
const UI1_OFF = UI1_SCRIPT.map(([a, b]) => ['script.js', a, b]);
function stripUi1Script(src) { let s = src; for (const [a, b] of UI1_SCRIPT) { if (s.split(a).length !== 2) throw new Error('UI-1 되돌림 불일치: ' + a.slice(0, 60)); s = s.replace(a, () => b); } return s; }
module.exports = { UI1_SCRIPT, UI1_BASE_SHA256, UI1_OFF, stripUi1Script };
