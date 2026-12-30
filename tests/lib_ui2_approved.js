// UI-2(2026-12-24, 루카 요청: 연인 성별은 언제나 이성 — 시작 화면의 고르는 칸을 없앰 · 장면 안내 문구 두 줄) 승인 변경 되돌림 도구. 시험 하네스 전용(결과 불변 변경).
// 이전 판과 전역 함수를 통째로 비교하는 시험(w15_hazard_qa1 QA-1c · QA-1d)이 UI-2 변경만 되돌려 비교하도록 쓰는 공용 정의(의도적 시험 변경).
// 각 항목 = [지금 script.js 의 줄들, main 2c5aae8 의 줄들]. 전부 되돌리면 main 2c5aae8 의 script.js 와 바이트까지 같다(tests/w15_hazard_qa1_test.js QA-0e 가 SHA-256 으로 확인).
// 되돌림은 "승인 값과 정확히 같을 때만" 한다(lib_f1_ctx patch 는 정확히 1회 일치해야 적용 · 아니면 예외). UI-2 을 고치면 이 표도 함께 고친다.
const L = lines => lines.map(l => l + '\n').join('');
const UI2_SCRIPT = [
  [L([
    "        const e = getRandomItemByWeight([...pool, { w: 5, none: true }], 'w'); b2FocusAfterDraw();   // FK-1: 초점은 플레이어가 바꿀 때까지 유지, 여기서는 화면 칸만 맞춘다(S · 난수 0)"
  ]), L([
    "        const e = getRandomItemByWeight([...pool, { w: 5, none: true }], 'w'); b2FocusAfterDraw();   // B2 QA1b: 초점은 그해 추첨 1번에만 쓰고 자동으로 돌린다(S · 난수 0)"
  ])],
  [L([
    "// FK-1(루카 2026-12-24 \"플레이어가 바꾸기 전까지 내비두는 게 맞는 것 같아요\"): 고른 초점은 플레이어가 바꿀 때까지 해마다 쓴다(예전: 추첨 1번 뒤 자동으로 돌림). 직업이 바뀌어 고를 수 없게 되면 자동으로."
  ]), L([
    "// 화면에서 고른 초점은 '다음 추첨 1번(= 다가오는 그해)'에만 쓰고, 추첨 직후 자동으로 돌린다. 나이가 고른 때 + 1 을 넘으면(사건 없이 해가 지난 경우 포함) 쓰지 않는다."
  ])],
  [L([
    "    return b2FocusAllowed().includes(b2FocusUi);   // FK-1: 나이 제한 없음(바꿀 때까지 유지)",
    "}",
    "function b2FocusReset() { b2FocusUi = 'auto'; b2FocusAge = null; if (b2FocusSelect) { try { b2FocusSelect.value = 'auto'; } catch (_) {} } }",
    "function b2FocusAfterDraw() { b2FocusRefresh(); }   // FK-1: 추첨 뒤에도 초점을 지우지 않는다"
  ]), L([
    "    return S.age <= b2FocusAge + 1 && b2FocusAllowed().includes(b2FocusUi);",
    "}",
    "function b2FocusReset() { b2FocusUi = 'auto'; b2FocusAge = null; if (b2FocusSelect) { try { b2FocusSelect.value = 'auto'; } catch (_) {} } }",
    "function b2FocusAfterDraw() { if (b2FocusUi !== 'auto' || b2FocusAge !== null) b2FocusReset(); b2FocusRefresh(); }"
  ])],
  [L([
    "        const note = document.createElement('div'); note.className = 'b1b-note'; note.textContent = '게임 화면 안에서 설문을 작성합니다(구글 설문지).\\n게임은 이번 생애의 시드 · 요약 · 화면 설정 · 브라우저 종류만 미리 채우며, 플레이어 이름과 성찰 글은 넣지 않습니다.'; box.appendChild(note);"
  ]), L([
    "        const note = document.createElement('div'); note.className = 'b1b-note'; note.textContent = '게임 화면 안에서 설문을 작성합니다(구글 설문지). 게임은 이번 생애의 시드 · 요약 · 화면 설정 · 브라우저 종류만 미리 채우며, 플레이어 이름과 성찰 글은 넣지 않습니다.'; box.appendChild(note);"
  ])],
  [L([
    "    const D = B2_DATA, once = ' 바꾸기 전까지 해마다 계속 적용됩니다.';"
  ]), L([
    "    const D = B2_DATA, once = ' 다음에 나올 사건을 한 번 고를 때만 쓰이고, 그 뒤 자동으로 돌아갑니다.';"
  ])],
  [L([
    "//   연인 성별: 언제나 이성(2026-12-24 루카 요청 — 시작 화면의 고르는 칸을 없앰). 주인공에게 성별이 없는 제노스만 파생 시드 50 : 50. 자녀 성별: 파생 시드 50 : 50.",
    "//     '상관없음 · 동성'은 그 전에 모은 플레이 기록을 원래 값대로 재연할 때만 쓴다(w14SetPref, 화면에서는 부르지 않음)."
  ]), L([
    "//   연인 성별: 시작 화면 '연인 성별'(상관없음 = 파생 시드 50 : 50 · 이성 · 동성, S 밖 설정, 환생하기 때 그 생애에 적용). 자녀 성별: 파생 시드 50 : 50."
  ])],
  [L([
    "const W14_PARTNER = 'opposite';",
    "let w14PrefMemory = null, w14LifePref = { gen: -1, pref: W14_PARTNER };",
    "function w14CleanPref(v) { return W14_DATA.prefs.some(p => p[0] === v) ? v : W14_PARTNER; }",
    "function w14StoredPref() { return w14PrefMemory !== null ? w14PrefMemory : W14_PARTNER; }",
    "function w14SetPref(v) { w14PrefMemory = w14CleanPref(v); return w14PrefMemory; }   // 옛 기록 재연 전용(저장하지 않음)",
    "function w14Prepare() { w14LifePref = { gen: lifeGen + 1, pref: W14_GATES.gender ? w14StoredPref() : W14_PARTNER }; return w14LifePref.pref; }   // 환생하기 처리기에서만(startLife 가 lifeGen 을 1 올리기 전)",
    "function w14PrefNow() { return w14LifePref.gen === lifeGen ? w14LifePref.pref : W14_PARTNER; }   // 시뮬레이터 · 시험 하네스(startLife 직접)도 이성"
  ]), L([
    "let w14PrefMemory = null, w14LifePref = { gen: -1, pref: 'any' };",
    "function w14CleanPref(v) { return W14_DATA.prefs.some(p => p[0] === v) ? v : 'any'; }",
    "function w14StoredPref() { if (w14PrefMemory !== null) return w14PrefMemory; try { return typeof localStorage !== 'undefined' ? w14CleanPref(localStorage.getItem(W14_PREF_KEY)) : 'any'; } catch (_) { return 'any'; } }",
    "function w14SetPref(v) { w14PrefMemory = w14CleanPref(v); try { if (typeof localStorage !== 'undefined') { if (w14PrefMemory !== 'any') localStorage.setItem(W14_PREF_KEY, w14PrefMemory); else localStorage.removeItem(W14_PREF_KEY); } } catch (_) {} return w14PrefMemory; }",
    "function w14Prepare() { w14LifePref = { gen: lifeGen + 1, pref: W14_GATES.gender ? w14StoredPref() : 'any' }; return w14LifePref.pref; }   // 환생하기 처리기에서만(startLife 가 lifeGen 을 1 올리기 전)",
    "function w14PrefNow() { return w14LifePref.gen === lifeGen ? w14LifePref.pref : 'any'; }   // 시뮬레이터 · 시험 하네스(startLife 직접)는 언제나 '상관없음'"
  ])],
  [L([
    "{   // 관문이 꺼지면 감싸기를 만들지 않는다 → 화면 · 호출 그대로.",
    "    if (W14_GATES.gender) {",
    "        try { if (typeof localStorage !== 'undefined') localStorage.removeItem(W14_PREF_KEY); } catch (_) {}   // 예전에 고른 값은 쓰지 않으므로 지운다"
  ]), L([
    "{   // 관문이 꺼지면 설정 칸 · 감싸기 모두 만들지 않는다 → 화면 · 호출 그대로.",
    "    if (W14_GATES.gender) {",
    "        try {",
    "            const anchor = typeof document !== 'undefined' ? ($('heavy-skip') || $('heavy-soft')) : null, row = anchor && anchor.closest ? anchor.closest('.opt-row') : null;",
    "            if (row && row.parentNode && typeof document.createElement === 'function') {",
    "                const tip = '연인이 생길 때 상대의 성별입니다. 상관없음이면 반반으로 정해집니다. 주인공의 성별은 태어날 때 정해지며 고를 수 없습니다(아마조네스는 언제나 여성). 성별은 표시와 기록에만 쓰이고 삶의 결과는 바뀌지 않습니다.';",
    "                const r = document.createElement('div'); r.className = 'opt-row w14-row';",
    "                const lab = document.createElement('label'); lab.className = 'auto'; lab.appendChild(document.createTextNode('연인 성별 '));",
    "                const sel = document.createElement('select'); sel.id = 'w14-partner';",
    "                for (const [v, t] of W14_DATA.prefs) { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); }",
    "                sel.value = w14StoredPref();",
    "                lab.appendChild(sel);",
    "                const h = document.createElement('span'); h.className = 'help'; h.tabIndex = 0; h.setAttribute('role', 'note'); h.setAttribute('aria-label', tip); h.setAttribute('data-tip', tip); h.textContent = '?';",
    "                r.appendChild(lab); r.appendChild(h);",
    "                row.parentNode.insertBefore(r, row.nextSibling);",
    "                sel.addEventListener('change', () => { sel.value = w14SetPref(sel.value); });",
    "            }",
    "        } catch (_) {}"
  ])],
];
const UI2_BASE_SHA256 = '9a9328d5da77500fbe79124997bcec8181845fadfbd967ea8fbd0cf149a3c0d8';   // main 2c5aae8 script.js
const UI2_OFF = UI2_SCRIPT.map(([a, b]) => ['script.js', a, b]);
function stripUi2Script(src) { let s = src; for (const [a, b] of UI2_SCRIPT) { if (s.split(a).length !== 2) throw new Error('UI-2 되돌림 불일치: ' + a.slice(0, 60)); s = s.replace(a, () => b); } return s; }
// index.html(u4_screens U4-4): 안내 문구의 줄바꿈 하나만 되돌린다(정확히 1회 있을 때만).
const UI2_INDEX = ['전쟁 묘사가 나옵니다. <br>위 확인란을', '전쟁 묘사가 나옵니다. 위 확인란을'];
function stripUi2Index(html) { const [a, b] = UI2_INDEX; return html.split(a).length === 2 ? html.replace(a, () => b) : html; }
module.exports = { UI2_INDEX, stripUi2Index, UI2_SCRIPT, UI2_BASE_SHA256, UI2_OFF, stripUi2Script };
