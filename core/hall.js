// 명예의 전당 · '지난 생애' 화면(설계 docs/f1d4a/D-HALL_OF_FAME_r1.md r2, 루카 2026-12-23 "네, 그렇게 해주세요!" · 2026-12-24 "전부 구현해 주세요").
// 무엇: 추모관(내 기록)과 명예의 전당(모두의 기록)을 화면 하나 · 탭 둘로 보여 주고, 내 기록에서 골라 올린다.
//   - 내 기록: danmachi.pastLives(형식 무변경)를 읽는다. 기록 카드 보기 · 그림 저장 · 글 복사 · 다시 보기 · 같은 시드로 태어나기.
//   - 다시 보기 자료: 생애가 끝날 때 lt_collect.js 기록기가 넘겨주는 재연 묶음(계약 v4)을 이 브라우저의 별도 키에만 남긴다. 올리기를 누르기 전에는 보내지 않는다.
//   - 모두의 기록: HALL_CONFIG.upload 가 켜져 있고 배포 주소일 때만. 꺼져 있으면 탭 · 올리기 버튼 · /api/hf 요청이 모두 없다.
// 결과 불변: S 를 읽기만 하고 게임 난수를 쓰지 않는다. 이 파일은 script.js 를 고치지 않고 화면 함수(renderB1bStart · renderB1bResult)를 감싸기만 한다.
// 다시 보기는 같은 게임을 저장소를 못 쓰는 작은 창(iframe sandbox)에서 재연한다 — 지금 하던 생애 · 저장된 기록을 건드리지 않는다.
// 문구 · 분야 · 상한은 모두 게임 고유 운영 규칙이다(원작 무관).
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body || typeof document.createElement !== 'function') return;
  if (typeof renderB1bStart !== 'function' || typeof renderB1bResult !== 'function' || typeof switchScreen !== 'function') return;

  const HALL_CONFIG = Object.freeze({
    upload: true,         // 관문 G-H3 · G-H4: 올리기 · 모두의 기록. 2026-12-28 루카 카드 "위업·돈 규칙 배포 뒤에" 켬(끄려면 false)
    api: '/api/hf/v1',
    archive: Object.freeze({}),   // HF-4(G-H5): 이전 판 다시 보기 — { 규칙 id: '그 판의 index.html 이 있는 폴더/' }. 비어 있으면 이전 판은 카드만 보인다
  });
  const REPLAY_KEY = 'danmachi.hallReplay', KEEP_KEY = 'danmachi.hallKeep', SENT_KEY = 'danmachi.hallSent';
  const FRAME_HASH = '#hall-replay';
  let replayFrame = false;
  try { replayFrame = location.hash === FRAME_HASH && window.parent !== window; } catch (_) { replayFrame = false; }

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, on, cls) => { const b = el('button', cls || 'hall-btn', text); b.type = 'button'; b.addEventListener('click', on); return b; };
  const lt = () => window.LT_COLLECT || {};
  const online = () => HALL_CONFIG.upload && lt().active === true;
  const num = x => Number.isFinite(Number(x)) ? Number(x) : 0;

  // ── 기록 카드(공개되는 것, 설계 §2) ── S 읽기만. 검증기도 재연이 끝난 화면에서 이 함수를 불러 올린 카드와 같은지 본다.
  function cardOf(s) {
    const rec = lifeRecord(s); if (!rec) return null;
    const magic = typeof w4Entries === 'function' ? w4Entries(s) : { magic: [], skill: [] };
    const levels = (Array.isArray(s.levelHistory) ? s.levelHistory : []).slice(0, 24).map(h => [num(h.age), String(h.kind), h.from == null ? null : num(h.from), h.to == null ? null : num(h.to)]);
    const strs = (a, n) => a.map(x => b1bText(x, 80)).slice(0, n);
    return {
      v: 1, origin: rec.origin, originId: rec.originId, bornChosen: !!rec.bornChosen, race: rec.race, raceId: rec.raceId,
      gender: typeof w14Tag === 'function' ? b1bText(w14Tag(s), 8) || null : null,
      talent: rec.talent, talentId: rec.talentId, temperament: s.temperament && TEMPERAMENTS[s.temperament.id] ? TEMPERAMENTS[s.temperament.id] : null,
      familia: rec.familia, job: rec.job, extra: strs(typeof scSummaryLines === 'function' ? scSummaryLines(s) : [], 4),
      maxLevel: rec.maxLevel, levels, abil: num(s.level) >= 1 ? ABIL.map(([k]) => Math.floor(num(s.abil && s.abil[k]))) : null,
      dev: strs((Array.isArray(s.devAbilities) ? s.devAbilities : []).filter(r => r && r.id).map(r => `${devAbilityName(r.id)} ${r.rank}`), 12),
      magic: strs(magic.magic.map(x => x.name), 3), skill: strs(magic.skill.map(x => x.name), 3),
      age: rec.age, phase: Math.floor(num(s.phase)), cause: rec.cause, texture: rec.texture, alias: rec.alias, milestones: rec.milestones.slice(0, 20),
      feats: Math.floor(num(s.feat)) + levels.reduce((a, [, k, from]) => a + (k === 'levelup' ? num(from) : 0), 0),   // 지금 남은 위업 + 승화 때마다 쓴 위업(레벨 수만큼)
      deep: Math.floor(num(s.deepestFloor)),
    };
  }
  // 다시 보기 자료가 없는 옛 기록(pastLives 한 줄)은 있는 값만으로 카드를 만든다
  const cardOfRecord = r => ({ v: 1, origin: r.origin, originId: r.originId, bornChosen: !!r.bornChosen, race: r.race, raceId: r.raceId, gender: null, talent: r.talent, talentId: r.talentId, temperament: null, familia: r.familia, job: r.job, extra: [],
    maxLevel: num(r.maxLevel), levels: [], abil: null, dev: [], magic: [], skill: [], age: num(r.age), phase: num(r.age), cause: r.cause, texture: r.texture, alias: r.alias, milestones: Array.isArray(r.milestones) ? r.milestones : [], feats: null, deep: null });
  const NO_NAME = '이름 없는 모험자';
  // HF-0 다른 플레이어의 기록 3건(G-H1 루카 승인 2026-12-24 "3건 모두 공개", 같은 날 정정: 개발자가 아니라 다른 유저가 플레이한 생애). 선택 기록이 없어 재연 검증을 못 한다 → 순위 · 모두의 기록 목록에 섞지 않고 따로 표시한다.
  // 받은 기록에 있는 것만 적는다(없는 칸은 비움). 시드는 ruleset 판에서만 같은 출생이 된다
  const houseCard = o => ({ ...cardOfRecord({ race: '', cause: null, texture: null, alias: null, ...o }), familia: o.familia, phase: NaN });
  const HOUSE = Object.freeze([
    { name: '고죠노 에니시', seed: null, ruleset: null, card: houseCard({ origin: '극동', originId: 'far_east', race: '파룸(소인족)', raceId: 'pallum', maxLevel: 11, age: 490, milestones: ['hero'] }) },
    { name: '아킬레우스', seed: 2783914091, ruleset: '602675e', card: houseCard({ origin: '미궁도시 오라리오', originId: 'orario', race: '하프 엘프', raceId: 'half_elf', maxLevel: 10, age: 439 }) },
    { name: '가츠', seed: 467642956, ruleset: '602675e', card: houseCard({ origin: '군사국가 라키아', originId: 'rakia', bornChosen: true, race: '수인', raceId: 'beastman', maxLevel: 8, age: 97, familia: '아스트레아 파밀리아', alias: '바위를 쪼개는 팔', cause: '흑룡의 브레스에 흔적도 없이 사라졌다.' }) },
  ]);
  const HOUSE_NOTE = '검증 안 됨 · 다른 플레이어의 생애';
  const levelText = n => num(n) >= 1 ? 'Lv.' + num(n) : '팔나 없음';
  const endingLabel = id => { const e = (gachaData.endings || []).find(x => x.id === id); return e ? e.label : String(id); };
  function levelLine(levels) {
    return levels.map(([age, k, from, to]) => k === 'falna' ? `${age}세 팔나(Lv.1)` : k === 'falna_again' ? `${age}세 팔나 재취득(Lv.${to})` : `${age}세 Lv.${to}`).join(' · ');
  }
  function cardRows(c) {
    const rows = [], add = (k, v) => { if (v != null && v !== '' && !(Array.isArray(v) && !v.length)) rows.push([k, Array.isArray(v) ? v.join(' · ') : String(v)]); };
    add('최고 레벨', levelText(c.maxLevel));
    add('소속', c.familia === undefined ? null : c.familia || '없음'); add('직업', c.job); add('경력', c.extra);
    add('레벨 이력', c.levels.length ? levelLine(c.levels) : null);
    add('능력치', Array.isArray(c.abil) ? ABIL.map(([, label], i) => `${label} ${c.abil[i]}`).join(' · ') : null);
    add('발전 어빌리티', c.dev); add('마법', c.magic); add('스킬', c.skill);
    add('재능', c.talent); add('기질', c.temperament); add('삶의 결', c.texture);
    add('위업', c.feats || null); add('가장 깊은 층', c.deep == null ? null : c.deep > 0 ? `${c.deep}계층` : null);
    add('업적', c.milestones.map(endingLabel));
    return rows;
  }
  const cardSub = c => `${c.gender ? c.gender + ' · ' : ''}${c.origin} 출신 ${c.race}${c.bornChosen ? '(출신지 직접 고름)' : ''} · 향년 ${c.age}세${c.phase + 2 <= c.age ? `(몸의 나이 ${c.phase}세)` : ''}`;
  function cardText(c, name, seed) {
    return ['[던만추 환생 시뮬레이터] ' + (name || NO_NAME), ...(c.alias ? [`이명 『${c.alias}』`] : []), cardSub(c), ...(c.cause ? [`사인: ${heavyCause(c.cause)}`] : []), ...cardRows(c).map(([k, v]) => `${k}: ${v}`), ...(seed != null ? [`시드: ${seed}`] : [])].join('\n');
  }
  function cardView(c, name) {
    const box = el('section', 'hall-card');
    box.appendChild(el('div', 'hall-card-name', name || NO_NAME));
    if (c.alias) box.appendChild(el('div', 'hall-card-alias', `『${c.alias}』`));
    box.appendChild(el('div', 'hall-card-sub', cardSub(c)));
    if (c.cause) box.appendChild(el('div', 'hall-card-cause', heavyCause(c.cause)));
    const dl = el('dl', 'hall-card-rows'); cardRows(c).forEach(([k, v]) => { dl.appendChild(el('dt', null, k)); dl.appendChild(el('dd', null, v)); }); box.appendChild(dl);
    return box;
  }
  // HF-1 카드 그림(PNG). 이 브라우저 안에서만 그린다
  function cardCanvas(c, name, seed) {
    const W = 1080, pad = 72, inner = W - pad * 2, font = (px, w) => `${w || 400} ${px}px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    const wrap = (text, px, w, width) => { g.font = font(px, w); const out = []; let line = '';
      for (const word of String(text).split(/(?<= )/)) {
        if (g.measureText((line + word).trimEnd()).width <= width) { line += word; continue; }
        if (line.trim()) out.push(line.trimEnd()); line = '';
        for (const ch of word) { if (line && g.measureText(line + ch).width > width) { out.push(line); line = ''; } line += ch; }
      }
      if (line.trim()) out.push(line.trimEnd()); return out.length ? out : ['']; };
    const items = []; let y = 84;
    const center = (text, px, color, w, gap) => { for (const t of wrap(text, px, w, inner)) { y += px; items.push([t, W / 2, y, font(px, w), color, 'center']); y += px * 0.4; } y += gap || 0; };
    center(name || NO_NAME, 62, '#f0ead8', 800, 0);
    if (c.alias) center(`『${c.alias}』`, 36, '#e5a822', 600, 4);
    center(cardSub(c), 31, '#aab1c2', 400, 6); if (c.cause) center(heavyCause(c.cause), 31, '#d6d0bf', 400, 0);
    y += 30; const ruleY = y; y += 26;
    for (const [k, v] of cardRows(c)) { const top = y; for (const t of wrap(v, 30, 400, inner - 230)) { y += 30; items.push([t, pad + 230, y, font(30), '#eef0f5', 'left']); y += 14; } items.push([k, pad, top + 30, font(28), '#8d96ab', 'left']); y += 12; }
    y += 34; items.push([`던만추 환생 시뮬레이터 · 비공식 팬 게임${seed != null ? ' · 시드 ' + seed : ''}`, W / 2, y, font(24), '#8d96ab', 'center']); y += 56;
    cv.width = W; cv.height = Math.ceil(y);
    const bg = g.createLinearGradient(0, 0, 0, cv.height); bg.addColorStop(0, '#2a2f3d'); bg.addColorStop(1, '#171a22'); g.fillStyle = bg; g.fillRect(0, 0, W, cv.height);
    g.strokeStyle = '#6b5426'; g.lineWidth = 3; g.strokeRect(24, 24, W - 48, cv.height - 48);
    g.strokeStyle = '#3a4568'; g.beginPath(); g.moveTo(pad, ruleY); g.lineTo(W - pad, ruleY); g.stroke();
    for (const [t, x, yy, f, color, align] of items) { g.font = f; g.fillStyle = color; g.textAlign = align; g.fillText(t, x, yy); }
    return cv;
  }
  function saveImage(c, name, seed, msg) {
    try {
      cardCanvas(c, name, seed).toBlob(b => {
        if (!b) { msg.textContent = '그림을 만들지 못했습니다.'; return; }
        const a = el('a'), url = URL.createObjectURL(b); a.href = url; a.download = `danmachi_life_${seed != null ? seed : 'card'}.png`;
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000); msg.textContent = '그림을 저장했습니다.';
      }, 'image/png');
    } catch (_) { msg.textContent = '그림을 만들지 못했습니다.'; }
  }
  async function copyText(text, msg) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (_) {}
    msg.textContent = ok ? '복사했습니다.' : '복사하지 못했습니다. 글을 직접 골라 주세요.';
  }

  // ── 다시 보기 자료(이 브라우저에만) ──
  const lifeKey = r => GameCore.Lineage.fnv(2166136261, JSON.stringify([r.seed, r.age, r.cause, r.maxLevel, r.milestones, r.name, r.originId, r.raceId])).toString(16);
  const keepOn = () => { const st = b1bStore(); try { return !st || st.getItem(KEEP_KEY) !== '0'; } catch (_) { return true; } };
  const replayItems = () => { const a = b1bRead(REPLAY_KEY, []); return Array.isArray(a) ? a.filter(x => x && typeof x.k === 'string' && typeof x.d === 'string') : []; };
  async function pack(obj) {
    const text = JSON.stringify(obj);
    if (typeof CompressionStream !== 'function') return { z: 0, d: text };
    const buf = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
    return { z: 1, d: btoa(s) };
  }
  async function unpack(item) {
    if (!item) return null;
    try {
      if (!item.z) return JSON.parse(item.d);
      const bytes = Uint8Array.from(atob(item.d), c => c.charCodeAt(0));
      return JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
    } catch (_) { return null; }
  }
  function writeItems(items) {   // 지난 생애 목록에 있는 것만 · 최대 PAST_LIVES_MAX 개. 공간이 모자라면 오래된 것부터 뺀다
    const st = b1bStore(); if (!st) return false;
    const live = new Set(pastLives().map(lifeKey));
    let a = items.filter(x => live.has(x.k)).slice(0, PAST_LIVES_MAX);
    for (;;) {
      if (!a.length) { try { st.removeItem(REPLAY_KEY); } catch (_) {} return items.length === 0; }
      if (b1bWrite(REPLAY_KEY, a)) return true;
      a = a.slice(0, -1);
    }
  }
  const pastLives = () => { const a = b1bRead(PAST_LIVES_KEY, []); return Array.isArray(a) ? a.filter(x => x && typeof x === 'object') : []; };
  // lt_collect.js 가 생애 끝에 부른다(배포 주소에서 기록기가 켜져 있을 때만). 통계 전송 번호 · 삭제 코드는 받지 않는다 — 통계 기록과 이어지지 않게
  async function keepReplay(bundle) {
    if (replayFrame || !keepOn() || !b1bLastRecord || b1bLastRecord.gen !== lifeGen) return false;
    const { rec, saved } = b1bLastRecord.out; if (!rec || !saved || !saved.past) return false;
    const card = cardOf(S), nameTyped = !ptNameRandom, k = lifeKey(rec);
    const p = await pack({ ...bundle, card, nameTyped });
    const ok = writeItems([{ k, r: bundle.ruleset, ...p }].concat(replayItems().filter(x => x.k !== k)));
    if (ok) resultUploadButton(rec, k);
    return ok;
  }

  // ── 화면 ──
  let past = null, backTo = 'screen-start', tab = 'mine';
  function dialog(title) {   // 새 dialog 하나. 닫히면 지운다
    const d = el('dialog', 'hall-dialog'), h = el('h1', 'hall-dialog-title', title); h.id = 'hall-dialog-title-' + (dialog.n = (dialog.n || 0) + 1);
    d.setAttribute('aria-labelledby', h.id); d.setAttribute('closedby', 'any');
    const head = el('div', 'hall-dialog-head'); head.appendChild(h); head.appendChild(btn('닫기', () => d.close(), 'hall-close')); d.appendChild(head);
    const body = el('div', 'hall-dialog-body'); d.appendChild(body);
    d.addEventListener('close', () => d.remove());
    document.body.appendChild(d); d.showModal();
    return { d, body };
  }
  function bornSame(seed, card) {
    const inp = $('life-seed'), sel = $('birth-origin'); if (inp) inp.value = String(seed);
    if (sel) sel.value = card.bornChosen && card.originId ? card.originId : '';
    document.querySelectorAll('dialog.hall-dialog').forEach(d => d.close());
    switchScreen('screen-start'); renderB1bStart(); const s = $('btn-start'); if (s) s.focus();
  }
  // 카드 창: 내 기록 · 모두의 기록이 함께 쓴다. src = { card, name, seed, ruleset, load(): 재연 묶음, pid }
  function openCard(src) {
    const { body } = dialog('기록 카드');
    body.appendChild(cardView(src.card, src.name)); if (src.note) body.appendChild(el('p', 'hall-note', src.note));
    const row = el('div', 'hall-actions'), msg = el('p', 'hall-note'); msg.setAttribute('role', 'status');
    if (src.load && canReplay(src.ruleset)) row.appendChild(btn('이 생애 다시 보기', () => openReplay(src)));
    if (src.seed != null && src.ruleset === lt().ruleset) row.appendChild(btn('같은 시드로 태어나기', () => bornSame(src.seed, src.card)));
    row.appendChild(btn('그림으로 저장', () => saveImage(src.card, src.name, src.seed, msg)));
    row.appendChild(btn('글로 복사', () => copyText(cardText(src.card, src.name, src.seed), msg)));
    if (src.pid) row.appendChild(btn('신고', () => openReport(src.pid)));
    body.appendChild(row); body.appendChild(msg);
    if (src.ruleset !== lt().ruleset && src.ruleset) body.appendChild(el('p', 'hall-note', '이전 판에서 끝난 생애입니다. 지금 판은 규칙이 달라 같은 시드로도 같은 생애가 되지 않습니다.'));
    else if (src.seed != null) body.appendChild(el('p', 'hall-note', '같은 시드로 태어나 같은 화면 설정에서 같은 선택을 하면 같은 생애가 됩니다.'));
  }

  // ── 다시 보기(재연 창) ──
  const canReplay = ruleset => !!ruleset && /^https?:$/.test(location.protocol) && (ruleset === lt().ruleset || !!HALL_CONFIG.archive[ruleset]);
  async function openReplay(src) {
    const { d, body } = dialog('이 생애 다시 보기');
    d.classList.add('hall-replay');
    const status = el('p', 'hall-note', '불러오는 중…'); status.setAttribute('role', 'status');
    const bar = el('div', 'hall-actions'); body.appendChild(bar); body.appendChild(status);
    const r = await Promise.resolve(src.load()).catch(() => null);
    if (!d.open) return;
    if (!r || !Array.isArray(r.inputs)) { status.textContent = '다시 보기 자료를 불러오지 못했습니다.'; return; }
    const f = el('iframe', 'hall-frame'); f.title = '다시 보기 화면'; f.setAttribute('sandbox', 'allow-scripts');
    f.src = (HALL_CONFIG.archive[src.ruleset] && src.ruleset !== lt().ruleset ? HALL_CONFIG.archive[src.ruleset] : '') + 'index.html' + FRAME_HASH;
    const tell = m => { try { f.contentWindow.postMessage(m, '*'); } catch (_) {} };   // sandbox 창은 출처가 없어(opaque) 대상 출처를 적을 수 없다. 보내는 것은 이 기록뿐이다
    let paused = false;
    const pause = btn('멈춤', () => { paused = !paused; pause.textContent = paused ? '이어 보기' : '멈춤'; tell({ hall: 'ctl', paused }); });
    const lab = el('label', 'hall-speed', '빠르기 '), sp = el('select'); [['1', '보통'], ['0.25', '빠르게'], ['0.05', '아주 빠르게']].forEach(([v, t]) => { const o = el('option', null, t); o.value = v; sp.appendChild(o); }); lab.appendChild(sp);
    sp.addEventListener('change', () => tell({ hall: 'ctl', speed: Number(sp.value) }));
    const skip = btn('끝으로', () => { tell({ hall: 'ctl', paused: false, speed: 0 }); });
    [pause, lab, skip].forEach(x => bar.appendChild(x));
    const onMsg = ev => {
      if (ev.source !== f.contentWindow || !ev.data) return;
      if (ev.data.hall === 'ready') tell({ hall: 'play', name: src.name || NO_NAME, record: { seed: r.seed, settings: r.settings, inputs: r.inputs, endDigest: r.endDigest, fullDigest: r.fullDigest } });
      else if (ev.data.hall === 'at') status.textContent = `${num(ev.data.age)}세 · ${num(ev.data.i)} / ${num(ev.data.n)}`;
      else if (ev.data.hall === 'done') { bar.hidden = true; status.textContent = ev.data.ok ? '끝까지 다시 보았습니다. 기록과 같은 생애입니다.' : '지금 게임에서는 이 생애를 똑같이 다시 볼 수 없습니다.'; }
    };
    window.addEventListener('message', onMsg); d.addEventListener('close', () => window.removeEventListener('message', onMsg));
    body.appendChild(f);
  }
  // 재연 창 안쪽. 자동 예약은 실행하지 않고 기록된 입력만 차례로 넣는다(tests/lib/lt_replay_lib.js 와 같은 순서). 결과는 끝 지문으로 확인한다
  function startFrame() {
    document.documentElement.classList.add('hall-in-frame');
    const root = document.querySelector('.game-container'); root.inert = true;   // 보는 사람이 눌러 생애가 갈라지지 않게. 끝나면 푼다
    let rng = 0, ctl = { paused: false, speed: 1 }, started = false;
    const prep0 = b1bPrepareSeed; b1bPrepareSeed = function () { const r = prep0.apply(this, arguments), base = Math.random; rng = 0; Math.random = function () { rng++; return base(); }; return r; };
    scheduleAuto = function () { return null; };
    const say = m => window.parent.postMessage(m, '*'), sleep = ms => new Promise(r => setTimeout(r, ms)), byId = id => document.getElementById(id);
    const fire = e => e.dispatchEvent(new Event('change', { bubbles: true }));
    const setBox = (id, v) => { const e = byId(id); if (e && v != null && !!e.checked !== !!v) { e.checked = !!v; fire(e); } };
    const setSel = (id, v) => { const e = byId(id); if (e && v != null && e.value !== v) { e.value = v; fire(e); } };
    const buttons = () => [...document.querySelectorAll('#choices button')].filter(b => !(b.dataset && b.dataset.reflection === 'write' && b.closest('.reflect-write')));
    async function wait(ms) { let left = ms * ctl.speed; do { if (ctl.speed === 0 && !ctl.paused) return; await sleep(Math.min(50, Math.max(0, left))); if (!ctl.paused) left -= 50; } while (left > 0 || ctl.paused); }
    const ended = () => !!(S && S.cause) && byId('screen-result').classList.contains('active');
    async function play(rec, name) {
      const st = rec.settings || {};
      setBox('reflect-show', st.reflect); setBox('heavy-soft', st.heavySoft); setBox('heavy-skip', st.heavySkip); if (st.w14 != null) w14SetPref(st.w14); setSel('birth-origin', st.origin); setBox('hint-show', st.hint); setSel('auto-speed', st.speed);
      const auto = byId('auto'); if (auto) auto.checked = !!st.auto;
      if (st.flow != null && !!ptTimeFlow() !== !!st.flow) ptSetTimeFlow(!!st.flow);
      byId('player-name').value = name; byId('life-seed').value = String(rec.seed); byId('btn-start').click();
      for (let q = 0; q < 1000 && !(S && (S.cause || buttons().length)); q++) await sleep(20);
      let last = 0;
      for (let i = 0; i < rec.inputs.length; i++) {
        const e = rec.inputs[i];
        if (e.t === 'c') for (let q = 0; q < 100 && buttons().length !== e.n; q++) await sleep(10);
        if (rng > e.r) return false;
        if (e.t === 'c') {
          const b = buttons()[e.i]; if (!b || buttons().length !== e.n || b.textContent.slice(0, 120) !== e.l) return false;
          if (ctl.speed > 0 || ctl.paused) { b.classList.add('hall-pick'); await wait(e.n === 1 ? 350 : 1100); }
          while (rng < e.r) Math.random();
          b.click();
        } else {
          while (rng < e.r) Math.random();
          if (e.t === 'd') for (let q = 0; q < e.k; q++) Math.random();
          else if (e.t === 'a') { if (auto) { auto.checked = !!e.v; fire(auto); } }
          else if (e.t === 'f') { const s = byId('b2-focus'); if (!s) return false; s.value = e.v; s.dispatchEvent(new Event('change')); }
          else if (e.t === 's') setSel('auto-speed', e.v);
          else if (e.t === 'p') { if (!!ptTimeFlow() !== !!e.v) ptSetTimeFlow(!!e.v); }
          else if (e.t === 'z') { if (!!autoPaused !== !!e.v) setAutoPaused(!!e.v); }
          else return false;
        }
        const now = performance.now(); if (now - last > 100) { last = now; say({ hall: 'at', i: i + 1, n: rec.inputs.length, age: S ? S.age : 0 }); await sleep(0); }
      }
      for (let q = 0; q < 250 && !ended(); q++) await sleep(20);
      if (!ended()) return false;
      const d = lt().digest(rng); return d.end === rec.endDigest && d.full === rec.fullDigest;
    }
    window.addEventListener('message', async ev => {
      if (ev.source !== window.parent || (ev.origin !== location.origin && location.protocol !== 'file:') || !ev.data) return;
      if (ev.data.hall === 'ctl') { if (typeof ev.data.paused === 'boolean') ctl.paused = ev.data.paused; if (typeof ev.data.speed === 'number') ctl.speed = ev.data.speed; return; }
      if (ev.data.hall !== 'play' || started || !ev.data.record || !Array.isArray(ev.data.record.inputs)) return;
      started = true; let ok = false; try { ok = await play(ev.data.record, String(ev.data.name || '').slice(0, 12)); } catch (_) { ok = false; }
      root.inert = false; say({ hall: 'done', ok });
    });
    window.addEventListener('load', () => say({ hall: 'ready' }));
  }

  // ── 올리기(관문 켜짐에서만) ──
  const hex = n => { const a = new Uint8Array(n / 2); crypto.getRandomValues(a); return [...a].map(x => x.toString(16).padStart(2, '0')).join(''); };
  const sentMap = () => { const o = b1bRead(SENT_KEY, {}); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; };
  const setSent = (k, v) => { const o = sentMap(); if (v) o[k] = v; else delete o[k]; b1bWrite(SENT_KEY, o); };
  async function post(path, body) {
    try { const r = await fetch(HALL_CONFIG.api + path, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body) }); const j = await r.json().catch(() => null); return j || { ok: false, error: 'server' }; } catch (_) { return { ok: false, error: 'network' }; }
  }
  const ERRORS = { duplicate: '이미 올라와 있는 생애입니다.', name: '이 이름은 공개할 수 없습니다. 이름 공개를 끄고 올려 주세요.', ruleset: '게임이 새 판으로 바뀌어 이 기록은 올릴 수 없습니다.', busy: '오늘 받을 수 있는 수를 넘었습니다. 내일 다시 올려 주세요.', disabled: '지금은 올릴 수 없습니다.', challenge: '사람인지 확인하지 못했습니다. 다시 눌러 주세요.' };
  const removeByCode = async code => { const m = /^([0-9a-f]{32})\.([0-9a-f]{32})$/.exec(String(code || '').trim()); return !!m && (await post('/delete', { id: m[1], del: m[2] })).ok === true; };
  async function openUpload(rec, k) {
    if (!online()) return;
    const { d, body } = dialog('명예의 전당에 올리기');
    const r = await unpack(replayItems().find(x => x.k === k));
    if (!r) { body.appendChild(el('p', 'hall-note', '다시 보기 자료가 없어 올릴 수 없습니다.')); return; }
    const view = el('div'); const show = el('input'); show.type = 'checkbox'; show.id = 'hall-name-show';
    const draw = () => { view.innerHTML = ''; view.appendChild(cardView(r.card, show.checked ? rec.name : null)); };
    body.appendChild(el('p', 'hall-note', '다른 플레이어에게 아래 카드가 그대로 보이고, 이 생애를 처음부터 끝까지 다시 볼 수 있게 됩니다.'));
    body.appendChild(view); draw(); show.addEventListener('change', draw);
    const lab = el('label', 'hall-check'); lab.appendChild(show); lab.appendChild(document.createTextNode(` 이름 '${rec.name || ''}' 공개하기`)); if (rec.name) body.appendChild(lab);
    if (rec.name) body.appendChild(el('p', 'hall-note', r.nameTyped ? '직접 쓴 이름은 운영자가 확인한 뒤에 보입니다. 그 전에는 이름 없이 보입니다. 실명이나 연락처는 쓰지 마세요.' : '게임이 지어 준 이름입니다. 끄면 이름 없이 보입니다.'));
    const det = el('details', 'hall-more'); det.appendChild(el('summary', null, '함께 보내는 것 · 지우는 법'));
    ['함께 공개되는 것: 시드, 선택 순서, 시작 설정. 다시 보기에 쓰입니다.',
      '보내지 않는 것: 성찰 카드에 쓴 말, 설문, 시각. 서버에는 받은 날짜만 남습니다. 전송 과정에서 Cloudflare가 접속 주소를 처리하지만 저장하지 않습니다.',
      '운영자가 다시 재생해 같은 결과가 나온 기록만 목록에 오르므로, 올린 뒤 보일 때까지 시간이 걸립니다.',
      '올린 뒤 나오는 삭제 코드로 언제든 내릴 수 있습니다. 코드를 잃어버리면 직접 내릴 수 없습니다.',
      '익명 통계 보내기와는 따로입니다. 다만 같은 생애를 두 곳에 모두 보내면 시드가 같아 운영자는 같은 생애임을 알 수 있습니다.'].forEach(t => det.appendChild(el('p', 'hall-note', t)));
    body.appendChild(det);
    const row = el('div', 'hall-actions'), msg = el('p', 'hall-note'); msg.setAttribute('role', 'status'); const ts = el('div');
    const go = btn('올리기', async () => {
      go.disabled = true; msg.textContent = '올리는 중…'; ts.innerHTML = '';
      const id = hex(32), del = hex(32); let res;
      try {
        const build = await lt().buildId(), token = await lt().token(ts); if (!d.open) return;
        res = await post('/submit', { v: 1, id, del, build, ruleset: r.ruleset, seed: r.seed, seedMode: r.seedMode, settings: r.settings, inputs: r.inputs, endDigest: r.endDigest, fullDigest: r.fullDigest, rng: r.rng, card: r.card, name: show.checked && rec.name ? rec.name : null, ts: token });
      } catch (_) { res = { ok: false }; }
      ts.innerHTML = '';
      if (!res.ok) { go.disabled = false; msg.textContent = ERRORS[res.error] || '올리지 못했습니다. 잠시 뒤 다시 눌러 주세요.'; return; }
      setSent(k, { receipt: res.receipt }); renderPast(); sentView(body, k, res.receipt, `${id}.${del}`);
    });
    row.appendChild(go); row.appendChild(btn('취소', () => d.close())); body.appendChild(ts); body.appendChild(row); body.appendChild(msg);
  }
  function sentView(body, k, receipt, code) {
    body.innerHTML = '';
    body.appendChild(el('p', null, `올렸습니다. 확인이 끝나면 목록에 보입니다. 접수 번호 ${receipt}`));
    const line = el('p', 'hall-note', '삭제 코드 '); line.appendChild(el('code', 'hall-code', code)); body.appendChild(line);
    const msg = el('p', 'hall-note'); msg.setAttribute('role', 'status');
    body.appendChild(el('p', 'hall-note', '이 코드가 있어야 기록을 내릴 수 있습니다. 지금 복사해 두세요.'));
    const keep = el('input'); keep.type = 'checkbox'; keep.id = 'hall-code-keep'; const lab = el('label', 'hall-check'); lab.appendChild(keep); lab.appendChild(document.createTextNode(' 이 브라우저에도 삭제 코드 남기기(공용 기기에서는 켜지 마세요)'));
    keep.addEventListener('change', () => setSent(k, keep.checked ? { receipt, code } : { receipt }));
    const row = el('div', 'hall-actions'); row.appendChild(btn('삭제 코드 복사', () => copyText(code, msg)));
    row.appendChild(btn('바로 내리기', async () => { const ok = await removeByCode(code); if (ok) { setSent(k, null); renderPast(); } msg.textContent = ok ? '내렸습니다.' : '내리지 못했습니다. 잠시 뒤 다시 눌러 주세요.'; }));
    body.appendChild(lab); body.appendChild(row); body.appendChild(msg);
  }
  function openReport(pid) {
    const { body } = dialog('기록 신고');
    const sel = el('select'); sel.id = 'hall-reason'; [['name', '부적절한 이름'], ['privacy', '실명 · 연락처 같은 개인 정보'], ['other', '그 밖의 문제']].forEach(([v, t]) => { const o = el('option', null, t); o.value = v; sel.appendChild(o); });
    const lab = el('label', 'hall-check', '이유 '); lab.appendChild(sel); body.appendChild(lab);
    const ts = el('div'), msg = el('p', 'hall-note'); msg.setAttribute('role', 'status');
    const go = btn('신고하기', async () => { go.disabled = true; msg.textContent = '보내는 중…'; let res; try { res = await post('/report', { pid, reason: sel.value, ts: await lt().token(ts) }); } catch (_) { res = { ok: false }; } ts.innerHTML = ''; if (!res.ok) go.disabled = false; msg.textContent = res.ok ? '신고를 받았습니다. 운영자가 확인합니다.' : ERRORS[res.error] || '보내지 못했습니다. 잠시 뒤 다시 눌러 주세요.'; });
    const row = el('div', 'hall-actions'); row.appendChild(go); body.appendChild(ts); body.appendChild(row); body.appendChild(msg);
  }

  // ── '지난 생애' 화면 ──
  function openPast(which) {
    const cur = document.querySelector('.screen.active'); if (cur && cur.id !== 'screen-past') backTo = cur.id;
    tab = which === 'all' && online() ? 'all' : 'mine';
    if (!past) { past = el('div', 'screen hidden'); past.id = 'screen-past'; document.querySelector('.game-container').appendChild(past); }
    renderPast(); switchScreen('screen-past'); window.scrollTo(0, 0);
  }
  function renderPast() {
    if (!past) return;
    past.innerHTML = ''; past.appendChild(el('h2', null, '지난 생애'));
    if (online()) {
      const tl = el('div', 'hall-tabs'); tl.setAttribute('role', 'tablist'); tl.setAttribute('aria-label', '지난 생애');
      const go = k => { tab = k; renderPast(); past.querySelector('.hall-tab[aria-selected="true"]').focus(); };
      [['mine', '내 기록'], ['all', '모두의 기록']].forEach(([k, t]) => { const b = btn(t, () => go(k), 'hall-tab'); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(tab === k)); b.tabIndex = tab === k ? 0 : -1; tl.appendChild(b); });
      tl.addEventListener('keydown', ev => { if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); go(tab === 'mine' ? 'all' : 'mine'); } });
      past.appendChild(tl);
    }
    const p = el('div', 'hall-panel'); if (online()) { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-label', tab === 'mine' ? '내 기록' : '모두의 기록'); }
    past.appendChild(p); if (tab === 'all' && online()) renderAll(p); else renderMine(p);
    past.appendChild(btn('돌아가기', () => { switchScreen(backTo); if (backTo === 'screen-start') renderB1bStart(); }, 'hall-back'));
  }
  function lifeRow(title, card, seedNote) {
    const li = el('li', 'hall-item'), t = el('div', 'hall-item-text');
    t.appendChild(el('div', 'hall-item-name', title)); t.appendChild(el('div', 'hall-item-sub', `${card.origin} ${card.race} · 향년 ${card.age}세 · ${levelText(card.maxLevel)}${card.texture ? ' · ' + card.texture : ''}`));
    if (card.cause) t.appendChild(el('div', 'hall-item-cause', heavyCause(card.cause))); if (seedNote) t.appendChild(el('div', 'hall-item-note', seedNote));
    const a = el('div', 'hall-item-actions'); li.appendChild(t); li.appendChild(a); return { li, a };
  }
  function renderMine(box) {
    const lives = pastLives(), items = new Map(replayItems().map(x => [x.k, x])), sent = sentMap();
    if (!lives.length) box.appendChild(el('p', 'hall-note', '아직 끝난 생애가 없습니다. 생애가 끝나면 이 브라우저에 최근 30개까지 남습니다.'));
    const ol = el('ol', 'hall-list');
    lives.forEach((r, i) => {
      const k = lifeKey(r), it = items.get(k), base = cardOfRecord(r), s = sent[k];
      const { li, a } = lifeRow(`${i + 1}. ${r.name || '이름 없음'}`, base, s ? `올림 · 접수 번호 ${s.receipt}` : null);
      a.appendChild(btn('카드 보기', async () => { const full = await unpack(it); openCard({ card: full && full.card ? full.card : base, name: r.name, seed: r.seed, ruleset: it ? it.r : null, load: it ? () => unpack(it) : null }); }));
      if (it && canReplay(it.r)) a.appendChild(btn('다시 보기', () => openReplay({ name: r.name, ruleset: it.r, load: () => unpack(it) })));
      if (online()) {
        if (s && s.code) a.appendChild(btn('내리기', async ev => { ev.currentTarget.disabled = true; if (await removeByCode(s.code)) setSent(k, null); renderPast(); }));
        else if (!s && it && it.r === lt().ruleset) a.appendChild(btn('올리기', () => openUpload(r, k)));
        else if (!s) a.appendChild(el('span', 'hall-item-note', it ? '이전 판 기록이라 올릴 수 없음' : '다시 보기 자료가 없어 올릴 수 없음'));
      }
      ol.appendChild(li);
    });
    if (lives.length) box.appendChild(ol);
    if (lt().active) {   // 기록기가 켜진 배포 주소에서만 뜻이 있다
      const lab = el('label', 'hall-check'), c = el('input'); c.type = 'checkbox'; c.id = 'hall-keep'; c.checked = keepOn(); lab.appendChild(c); lab.appendChild(document.createTextNode(' 다시 보기 자료를 이 브라우저에 남기기'));
      c.addEventListener('change', () => { b1bWrite(KEEP_KEY, c.checked ? 1 : 0); if (!c.checked) writeItems([]); renderPast(); });
      box.appendChild(lab); box.appendChild(el('p', 'hall-note', '선택 순서를 저장해 두었다가 그 생애를 다시 보여 줍니다. 이 브라우저에만 남고, 끄면 저장된 자료도 지웁니다.'));
    }
    if (lives.length) {
      const col = mergeCollection(b1bRead(COLLECTION_KEY, {}), null).col, d = el('details', 'hall-more'); d.appendChild(el('summary', null, `도감 · 업적 수집(환생 ${col.lives}번)`)); d.appendChild(el('pre', 'b1b-list', collectionLines(col, {}).join('\n'))); box.appendChild(d);
      let armed = false; const del = btn('전생 기록 지우기', () => {
        if (!armed) { armed = true; del.textContent = '한 번 더 누르면 전생 기록 · 도감을 지웁니다'; return; }
        const st = b1bStore(); try { if (st) [PAST_LIVES_KEY, COLLECTION_KEY, REPLAY_KEY].forEach(x => st.removeItem(x)); } catch (_) {} renderPast();
      }, 'hall-btn'); box.appendChild(del);
    }
    if (online()) box.appendChild(deleteBox()); else box.appendChild(houseBox());
  }
  function houseBox() {   // 펼칠 때 채운다
    const d = el('details', 'hall-more hall-house'); d.appendChild(el('summary', null, `다른 플레이어의 기록 ${HOUSE.length}건`));
    d.addEventListener('toggle', () => {
      if (!d.open || d.querySelector('ul')) return;
      d.appendChild(el('p', 'hall-note', '다른 플레이어가 살아 낸 생애입니다. 선택 순서가 남아 있지 않아 다시 재생해 확인하지 못했고, 순위에 넣지 않습니다.'));
      const ul = el('ul', 'hall-list');
      HOUSE.forEach(h => { const { li, a } = lifeRow(h.name, h.card, HOUSE_NOTE); a.appendChild(btn('카드 보기', () => openCard({ ...h, note: HOUSE_NOTE + '. 남아 있는 항목만 적었습니다.' }))); ul.appendChild(li); });
      d.appendChild(ul);
    });
    return d;
  }
  function deleteBox() {
    const d = el('details', 'hall-more'); d.appendChild(el('summary', null, '삭제 코드로 올린 기록 내리기'));
    const inp = el('input'); inp.type = 'text'; inp.id = 'hall-del-code'; inp.autocomplete = 'off'; inp.setAttribute('aria-label', '삭제 코드'); const msg = el('p', 'hall-note'); msg.setAttribute('role', 'status');
    d.appendChild(inp); d.appendChild(btn('내리기', async () => { msg.textContent = await removeByCode(inp.value) ? '요청했습니다. 맞는 코드면 바로 내려갑니다.' : '코드 형식이 맞지 않거나 연결에 실패했습니다.'; })); d.appendChild(msg); return d;
  }
  const BOARDS = [['recent', '최근 올린 순'], ['age', '가장 오래 산 생애'], ['level', '가장 높은 레벨'], ['deep', '가장 깊은 층'], ['hero', '흑룡을 물리친 영웅'], ['feats', '위업이 많은 생애'], ['fast2', '가장 어린 나이에 Lv.2'], ['notalent', '무재능으로 높은 레벨']];
  let board = 'recent', era = 'now';
  function renderAll(box) {
    const pick = (label, opts, cur, on) => { const l = el('label', 'hall-check', label + ' '), s = el('select'); opts.forEach(([v, t]) => { const o = el('option', null, t); o.value = v; s.appendChild(o); }); s.value = cur; s.addEventListener('change', () => on(s.value)); l.appendChild(s); return l; };
    const top = el('div', 'hall-filter'); top.appendChild(pick('분야', BOARDS, board, v => { board = v; renderPast(); })); top.appendChild(pick('게임판', [['now', '지금 판'], ['old', '이전 판']], era, v => { era = v; renderPast(); })); box.appendChild(top);
    const ol = el('ol', 'hall-list'), msg = el('p', 'hall-note', '불러오는 중…'), more = btn('더 보기', () => load()); msg.setAttribute('role', 'status'); more.hidden = true;
    box.appendChild(ol); box.appendChild(msg); box.appendChild(more); box.appendChild(el('p', 'hall-note', '다시 재생해 같은 결과가 나온 기록만 보입니다.')); box.appendChild(houseBox()); box.appendChild(deleteBox());
    let at = 0; const q = `board=${board}&era=${era}`;
    async function load() {
      more.hidden = true; let j = null; try { const r = await fetch(`${HALL_CONFIG.api}/list?${q}&at=${at}`, { credentials: 'same-origin' }); j = await r.json(); } catch (_) {}
      if (!ol.isConnected) return;
      if (!j || !j.ok || !Array.isArray(j.items)) { msg.textContent = '불러오지 못했습니다.'; more.textContent = '다시 불러오기'; more.hidden = false; return; }
      j.items.forEach(x => { at++; const { li, a } = lifeRow(`${board === 'recent' ? '' : at + '. '}${x.name || NO_NAME}`, x.card, boardNote(x.card));
        const src = { card: x.card, name: x.name, seed: x.seed, ruleset: x.ruleset, pid: x.pid, load: async () => { const r = await (await fetch(`${HALL_CONFIG.api}/replay?pid=${encodeURIComponent(x.pid)}`, { credentials: 'same-origin' })).json(); return r && r.ok ? r.record : null; } };
        a.appendChild(btn('카드 보기', () => openCard(src))); if (canReplay(x.ruleset)) a.appendChild(btn('다시 보기', () => openReplay(src))); ol.appendChild(li); });
      msg.textContent = at ? '' : era === 'old' ? '이전 판 기록이 없습니다.' : '아직 올라온 기록이 없습니다.'; more.textContent = '더 보기'; more.hidden = !j.more;
    }
    load();
  }
  function boardNote(c) {
    const two = c.levels.find(l => l[3] === 2 && l[1] === 'levelup');
    return board === 'deep' ? `${c.deep}계층까지 내려감` : board === 'feats' ? `위업 ${c.feats}` : board === 'fast2' && two ? `${two[0]}세에 Lv.2` : null;
  }

  // ── 연결: 시작 · 끝 화면의 추모관 자리 ──
  function resultUploadButton(rec, k) {
    if (!online()) return; const box = $('b1b-result'); if (!box || box.querySelector('.hall-up')) return;
    box.appendChild(btn('명예의 전당에 올리기', () => openUpload(rec, k), 'hall-btn hall-up'));
  }
  if (replayFrame) startFrame();
  else {
    const start0 = renderB1bStart, result0 = renderB1bResult;
    renderB1bStart = function () {
      const r = start0.apply(this, arguments);
      try {
        const box = $('b1b-start'), has = pastLives().length > 0; if (!box) return r;
        if (!has) { const st = b1bStore(); if (st) st.removeItem(REPLAY_KEY); }   // 전생 기록을 지우면 다시 보기 자료도 함께 지운다
        const head = box.querySelector('.b1b-head'); if (head) head.textContent = head.textContent.replace('추모관 — 지난 생애', '지난 생애');
        if (has || online()) box.appendChild(btn(has ? '지난 생애 모두 보기' : '모두의 기록 보기', () => openPast(has ? 'mine' : 'all'), 'hall-btn hall-open'));
      } catch (_) {}
      return r;
    };
    renderB1bResult = function () {
      const r = result0.apply(this, arguments);
      try {
        const box = $('b1b-result'); if (!box) return r;
        box.querySelectorAll('.b1b-head').forEach(h => { h.textContent = h.textContent.replace('전생 기록 · 추모관', '지난 생애'); });
        box.appendChild(btn('지난 생애 모두 보기', () => openPast('mine'), 'hall-btn hall-open'));
      } catch (_) {}
      return r;
    };
    // lt_collect.js 까지 읽힌 뒤(모두의 기록 켜짐 판정) 시작 화면을 다시 그린다
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => renderB1bStart()); else renderB1bStart();
  }
  window.HALL = Object.freeze({ upload: HALL_CONFIG.upload, replayFrame, cardOf, keepReplay, open: openPast });
})();
