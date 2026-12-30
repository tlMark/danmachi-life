// LT-R2 실제 플레이 기록(익명) — 게임 쪽 기록기 · 동의 화면 · 보내기(설계 D-LT_REAL_PLAY_LIFE_TABLE r6 §3.2 · §4 · §5.3d~g · §8.3a).
// 켜지는 조건(모두 만족할 때만): https 이고, 주소가 LT_CONFIG.hosts 에 있고, LT_CONFIG.siteKey(Turnstile 사이트 키)가 비어 있지 않을 때.
//   그 밖(file:// · inline · GitHub Pages · 시뮬레이터 · 시험 하네스, 그리고 사이트 키를 넣기 전의 배포판)에서는 아무것도 하지 않는다 — 함수 감싸기 · 화면 · 요청 모두 0.
// 결과 불변: S 를 쓰지 않는다. 게임 난수는 호출 수만 센다(값 · 순서 그대로). 전송 번호 · 삭제 코드는 crypto.getRandomValues.
// 동의: 기본 '끔'. 상태 셋(끔 · 매번 묻기 · 자동). '자동'은 따로 확인을 한 번 더 눌러야 저장. GPC 신호가 있으면 자동을 적용하지 않음.
//   동의하지 않은 생애는 요청을 하나도 하지 않는다(Turnstile 스크립트도 불러오지 않음). 보내기 실패는 게임에 영향 없음, 자동 재시도 없음.
// 이 파일은 게임 고유 운영 규칙이다(원작 무관).
(function () {
  'use strict';
  const LT_CONFIG = Object.freeze({
    hosts: Object.freeze(['lifeindunmanchu.augusti.workers.dev']),
    siteKey: '0x4AAAAAAG9asPu63V8Y6pRO',   // Turnstile 사이트 키(공개값, 위젯 lifeinorario). 2026-12-23 루카 카드 "지금 켜기". 빈 값으로 되돌리면 기능 전체가 꺼진다.
    ruleset: 'd19ba99',   // 수집 규칙판 id. 플레이어가 겪는 규칙이 바뀌면 바꾼다(기준선이 그대로여도). 현재 기준선은 logs/baseline_main_d19ba99. 2026-12-30 PT3-E 학구 병합 때 3b83840 → d19ba99(루카 결정 카드). 2026-12-28 FX2(초점 휴식 · 일) 병합 때 64af570 → 3b83840(루카 결정 카드, FX2 를 합친 커밋 id). 2026-12-28 PT5 · PT6 병합 때 036e9d7 → 64af570(루카 결정 카드). 2026-12-26 RN-1 병합 때 dfdf72b → 036e9d7(루카 결정 카드). 2026-12-25 PT4 병합 때 0949957 → dfdf72b(루카 결정 카드). 2026-12-25 PT3 · PT3-H 병합 때 602675e → 0949957(루카 결정 카드)
    api: '/api/lt/v1',
    files: Object.freeze(['index.html', 'style.css', 'data.js', 'events.js', 'core/aging.js', 'core/growth.js', 'core/relations.js', 'core/items.js', 'core/recruit.js', 'core/lineage.js', 'script.js', 'core/hall.js', 'lt_collect.js']),
    turnstileJs: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',
  });
  const CONSENT_KEY = 'danmachi.ltConsent', INTRO_KEY = 'danmachi.ltIntroSeen', SENT_KEY = 'danmachi.ltSent';   // SENT_KEY: 이 브라우저에 남긴 삭제 코드 목록(§8.3a, 보내지 않음)
  let active = false;
  try { active = typeof location !== 'undefined' && location.protocol === 'https:' && LT_CONFIG.hosts.includes(location.hostname) && !!LT_CONFIG.siteKey && typeof document !== 'undefined' && typeof b1bPrepareSeed === 'function' && typeof scheduleAuto === 'function' && typeof endLife === 'function' && !(window.HALL && window.HALL.replayFrame); } catch (_) { active = false; }
  // 순수 도구(끝 지문 · 게임판 지문): 명예의 전당 다시 보기(core/hall.js)와 함께 쓴다. 꺼져 있어도 부르기 전에는 아무 일도 하지 않는다.
  const fnv = (h, s) => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  const stable = v => JSON.stringify(v, function (k, x) {
    if (typeof x === 'function') return undefined;
    if (x instanceof Map) return { __map: [...x.entries()] };
    if (x instanceof Set) return { __set: [...x.values()] };
    if (x && typeof x === 'object' && !Array.isArray(x)) { const o = {}; for (const kk of Object.keys(x).sort()) o[kk] = x[kk]; return o; }
    return x;
  });
  function digestOf(rng) {
    const s = S, w = typeof w15LastRecord === 'function' ? w15LastRecord() : null;
    const end = [s.age, s.chronologicalAge, Number.isFinite(s.physicalAge) ? +s.physicalAge.toFixed(3) : null, s.phase, s.race, s.gender == null ? null : s.gender, s.level, s.maxLevel, s.job, s.familia ? s.familia.id : null,
      Math.round((s.hp || 0) * 1000), s.valis, s.bond, s.power, s.feat, s.cause, s.deepestFloor == null ? null : s.deepestFloor, s.eventCounts, w, Array.isArray(s.logHistory) ? s.logHistory.length : null, rng];
    const full = JSON.parse(stable(s)); if (Array.isArray(full.reflections)) full.reflections = full.reflections.map(r => ({ ...r, text: null }));
    return { end: fnv(2166136261, stable(end)).toString(16), full: fnv(2166136261, stable(full)).toString(16) };
  }
  async function buildId() {
    const parts = [];
    for (const f of LT_CONFIG.files) { const r = await fetch(f, { cache: 'no-cache', credentials: 'same-origin' }); if (!r.ok) throw new Error('build'); parts.push(f + '\n' + await r.text()); }
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(parts.join('\n\u0000\n')));
    return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12);
  }
  if (typeof window !== 'undefined') window.LT_COLLECT = Object.freeze({ active, ruleset: LT_CONFIG.ruleset, digest: digestOf, buildId, token: async box => { if (!active) throw new Error('off'); await loadTurnstile(); return tokenFrom(box); } });
  if (!active) return;

  // ── 동의 상태 ──
  const store = { get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }, set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) {} } };
  const consent = () => { const v = store.get(CONSENT_KEY); return v === 'ask' || v === 'auto' ? v : 'off'; };
  const gpc = () => { try { return navigator.globalPrivacyControl === true; } catch (_) { return false; } };
  const effective = () => { const c = consent(); return c === 'auto' && gpc() ? 'ask' : c; };

  // ── 기록기(재연 계약 v4, tests/lt_r1e 와 같은 형식) ──
  const L = { rng: 0, log: [], start: null, recording: false, inAuto: false, sid: 0, cbR0: 0, curTid: null, curTk: null, lastFk: null, hBefore: null, viaKey: null, viaChip: null, seed: null, seedMode: 'random', againFlag: false };
  const autoOn = () => { const a = document.getElementById('auto'); return !!(a && a.checked); };
  const h = () => { try { const p = S && S.pendingFollowup; return fnv(2166136261, stable([S ? S.age : null, S ? Math.round((S.hp || 0) * 1000) : null, S ? S.valis : null, L.rng, S ? S.currentEventId : null,
    p ? p.kind + ':' + p.phase : null, typeof b2FocusUi !== 'undefined' ? b2FocusUi : null, autoOn(), S && Array.isArray(S.logHistory) ? S.logHistory.length : null])).toString(16); } catch (e) { return 'err'; } };
  const kindOf = fn => { const t = String(fn);
    if (t.includes('gen === lifeGen')) return 'resume'; if (t.includes('relocateButtons')) return 'relocate'; if (t.includes('stayButton')) return 'stay';
    if (t.includes('ptTimeFlow')) return 'flow'; if (t.includes("querySelectorAll('button')")) return 'event'; if (t.includes('isConnected && b.click')) return 'nextyear'; return 'other'; };
  const settings = () => { const val = id => { const e = document.getElementById(id); return !e ? null : e.type === 'checkbox' ? !!e.checked : e.value; };
    return { reflect: typeof reflectionOff === 'function' ? !reflectionOff() : val('reflect-show'), heavySoft: val('heavy-soft'), heavySkip: val('heavy-skip'), w14: typeof w14StoredPref === 'function' ? w14StoredPref() : val('w14-partner'), origin: val('birth-origin'), auto: val('auto'), hint: val('hint-show'), speed: val('auto-speed'), flow: typeof ptTimeFlow === 'function' ? !!ptTimeFlow() : null }; };

  const prep0 = b1bPrepareSeed;
  b1bPrepareSeed = function () {
    let mode = 'random';
    try { const inp = document.getElementById('life-seed'); if (inp && /^\d{1,10}$/.test(String(inp.value).trim())) mode = L.againFlag ? 'again' : 'typed'; } catch (_) {}
    L.againFlag = false;
    const r = prep0.apply(this, arguments);
    try { const base = Math.random; L.rng = 0; Math.random = function () { L.rng++; return base(); }; L.seed = r; L.seedMode = mode; } catch (_) {}
    return r;
  };
  const sa0 = scheduleAuto;
  scheduleAuto = function (fn, ms) {
    const kind = kindOf(fn);
    const id = kind === 'resume' ? null : L.sid++;
    const asAuto = autoOn();
    return sa0.call(this, function () {
      const prev = [L.curTid, L.curTk, L.inAuto, L.cbR0];
      const r0 = L.rng, n0 = L.log.length; L.inAuto = true;
      if (id != null) { L.curTid = id; L.curTk = kind; L.cbR0 = r0; }
      try { return fn.apply(this, arguments); }
      finally {
        try { if (id != null && L.recording && L.rng > r0 && L.log.length === n0) L.log.push({ t: 'd', k: L.rng - r0, r: r0, as: asAuto, ac: autoOn(), fk: L.lastFk || null, tid: id, tk: kind }); } catch (_) {}
        [L.curTid, L.curTk, L.inAuto, L.cbR0] = prev;
      }
    }, ms);
  };
  if (typeof renderFollowup === 'function') { const rf0 = renderFollowup; renderFollowup = function () { try { L.lastFk = S && S.pendingFollowup ? S.pendingFollowup.kind : null; } catch (_) {} return rf0.apply(this, arguments); }; }

  document.addEventListener('click', ev => {
    try {
      const t = ev.target, b = t && t.closest ? t.closest('button') : null;
      if (!b) return;
      if (b.classList && b.classList.contains('b1b-again')) { L.againFlag = true; return; }
      if (b.id === 'btn-start') { L.log = []; L.sid = 0; L.start = settings(); L.recording = true; clearCard(); return; }
      if (!L.recording) return;
      if (b.id === 'time-flow' && autoOn()) { L.log.push({ t: 'z', v: !autoPaused, r: L.rng, h: h(), via: ev.isTrusted ? (ev.detail === 0 ? 'keyboard' : 'mouse') : 'direct', sc: L.sid }); return; }   // UI-1: 자동 결정 중에는 이 단추가 일시정지 경로
      if (b.id === 'time-flow') { L.log.push({ t: 'p', v: !ptTimeFlow(), r: L.rng, h: h(), via: ev.isTrusted ? (ev.detail === 0 ? 'keyboard' : 'mouse') : 'direct', sc: L.sid }); return; }
      if (b.id === 'auto-pause') { L.log.push({ t: 'z', v: !autoPaused, r: L.rng, h: h(), via: ev.isTrusted ? (ev.detail === 0 ? 'keyboard' : 'mouse') : 'direct', sc: L.sid }); return; }
      if (b.classList && b.classList.contains('u3-chip')) { L.hBefore = h(); L.viaChip = ev.isTrusted ? (ev.detail === 0 ? 'keyboard' : 'mouse') : 'direct'; return; }
      if (!b.closest('#choices')) return;
      // UI-1 성찰 카드: 고른 답 · 쓴 말은 보내지 않는다(안내 문구 약속). '직접 적기'는 칸만 여는 단추라 기록하지 않고, 답은 결과가 같은 '마음에 담기'로 적는다(재연 결과 같음 — 답 글은 digest 에서도 뺀다).
      const rk = b.dataset ? b.dataset.reflection : null; if (rk === 'open') return;
      const bs = [...document.querySelectorAll('#choices button')].filter(x => !(x.dataset && x.dataset.reflection === 'write'));
      const rb = rk === 'answer' || rk === 'write' ? bs.find(x => x.dataset.reflection === 'keep') : b; if (!rb) return;
      L.log.push({ t: 'c', i: bs.indexOf(rb), n: bs.length, l: String(rb.textContent).slice(0, 120), r: L.rng, a: L.inAuto ? 1 : 0, ad: L.inAuto ? L.rng - L.cbR0 : 0, ac: autoOn(), h: h(), kb: ev.detail === 0 && !L.inAuto ? 1 : 0, tid: L.inAuto ? L.curTid : null, tk: L.inAuto ? L.curTk : null, sc: L.sid });
    } catch (_) {}
  }, true);
  document.addEventListener('change', ev => {
    try {
      if (!L.recording) return;
      const id = ev.target && ev.target.id;
      if (id === 'auto') L.log.push({ t: 'a', v: !!ev.target.checked, r: L.rng, h: L.hBefore || h(), via: ev.isTrusted ? (L.viaKey || 'mouse') : 'direct', sc: L.sid });
      else if (id === 'b2-focus') L.log.push({ t: 'f', v: ev.target.value, r: L.rng, h: L.hBefore || h(), via: L.viaChip || (ev.isTrusted ? 'select' : 'direct'), sc: L.sid });
      else if (id === 'auto-speed') L.log.push({ t: 's', v: ev.target.value, r: L.rng, h: h(), via: ev.isTrusted ? 'ui' : 'direct', sc: L.sid });
      L.hBefore = null; L.viaChip = null; L.viaKey = null;
    } catch (_) {}
  }, true);
  // 누르기 직전 상태 지문. 체크 상자뿐 아니라 그 이름표 글자('자동 결정')를 눌러도 바뀌므로 label 이면 연결된 칸으로 본다(UI-1 QA1, 2026-12-24)
  const pre = ev => { try { const t = ev.target, lb = t && t.closest ? t.closest('label') : null, id = lb && lb.control ? lb.control.id : t && t.id; if (L.recording && (id === 'auto' || id === 'b2-focus')) { L.hBefore = h(); L.viaKey = ev.type === 'keydown' ? 'keyboard' : 'mouse'; } } catch (_) {} };
  document.addEventListener('pointerdown', pre, true); document.addEventListener('keydown', pre, true);

  const hex = n => { const a = new Uint8Array(n / 2); crypto.getRandomValues(a); return [...a].map(x => x.toString(16).padStart(2, '0')).join(''); };
  // ── 생애 끝: 보낼 기록을 만들고(메모리에만) 카드를 그린다 ──
  let pending = null;   // { payload(토큰 빼고), sent, codes }
  const ee0 = endLife;
  endLife = function () {
    const r = ee0.apply(this, arguments);
    try {
      if (L.recording && S && S.cause && L.seed != null) {
        L.recording = false;
        const d = digestOf(L.rng), w = typeof w15LastRecord === 'function' ? w15LastRecord() : null;
        if (w) pending = { payload: { v: 1, id: hex(32), del: hex(32), build: null, ruleset: LT_CONFIG.ruleset, seed: L.seed >>> 0, seedMode: L.seedMode, settings: L.start || {}, inputs: L.log.slice(), endDigest: d.end, fullDigest: d.full, rng: L.rng,
          death: { kind: w.kind, cat: w.cat, place: w.place, age: w.age, phase: w.phase, maxLevel: w.maxLevel, career: w.career, group: w.group, deep: w.deep, evId: w.evId }, race: String(S.race), sex: S.gender == null ? null : String(S.gender) }, sent: false };
        else pending = null;
        renderCard();
        // 명예의 전당 다시 보기 자료: 이 브라우저에만 남긴다(전송 번호 · 삭제 코드는 넘기지 않음). 실패해도 통계 · 게임에 영향 없음
        if (window.HALL && window.HALL.keepReplay) window.HALL.keepReplay({ ruleset: LT_CONFIG.ruleset, seed: L.seed >>> 0, seedMode: L.seedMode, settings: L.start || {}, inputs: L.log.slice(), endDigest: d.end, fullDigest: d.full, rng: L.rng }).catch(() => {});
      }
    } catch (_) {}
    return r;
  };

  // ── 화면 ──
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, on) => { const b = el('button', 'lt-btn', text); b.type = 'button'; b.addEventListener('click', on); return b; };
  function cardBox() { let box = document.getElementById('lt-card'); if (!box) { box = el('div', 'lt-card'); box.id = 'lt-card'; const fb = document.getElementById('pt-feedback'); if (fb && fb.parentNode) fb.parentNode.insertBefore(box, fb); } return box; }
  function clearCard() { const b = document.getElementById('lt-card'); if (b) b.innerHTML = ''; }
  // 칸마다 보내는지 · 서버에 어떻게 남는지(§3.1 원칙 4 · §8.3a). 보낼 내용은 줄이거나 가리지 않고 원문 그대로 보여 준다.
  const FIELD_NOTES = [
    ['id', '보냄 · 저장(원문). 무작위 전송 번호, 삭제 코드의 앞부분'],
    ['del', '보냄 · 서버는 SHA-256 만 저장(원문 저장 안 함). 삭제 코드의 뒷부분이니 남에게 보여 주지 마세요'],
    ['build', '보낼 때 이 주소의 게임 파일 지문(12자리)으로 채워 보냄 · 저장. 지금은 null'],
    ['ts', '보낼 때 Turnstile 확인 토큰을 덧붙여 보냄 · 확인에만 쓰고 저장 안 함'],
    ['그 밖의 칸', '보냄 · 저장(판 · 규칙 · 시드 · 시작 설정 · 선택 기록 · 결과 지문 · 사망 기록 · 종족 · 게임 속 성별)'],
  ];
  function preview(p) {
    const d = el('details', 'lt-preview'); d.appendChild(el('summary', null, '보낼 내용 보기(원문)'));
    const pre = el('pre', 'lt-pre lt-pre-payload', JSON.stringify(p, null, 1)); d.appendChild(pre);
    const ul = el('ul', 'lt-fields'); FIELD_NOTES.forEach(([k, t]) => { const li = el('li'); li.appendChild(el('code', null, k)); li.appendChild(document.createTextNode(' — ' + t)); ul.appendChild(li); }); d.appendChild(ul);
    d.appendChild(el('div', 'lt-note', '보내지 않는 것: 이름 · 성찰 카드에 쓴 말 · 설문 · 접속 주소 · 브라우저 정보 · 시각.'));
    return d;
  }
  // 이 브라우저에 남긴 삭제 코드 목록(localStorage 에만, 서버로 보내지 않음)
  const MAX_SAVED = 50;   // 남긴 삭제 코드 최대 건수. 넘으면 오래된 것부터 빠진다(안내함)
  const sentList = () => { try { const a = JSON.parse(store.get(SENT_KEY) || '[]'); return Array.isArray(a) ? a.filter(x => x && typeof x.code === 'string') : []; } catch (_) { return []; } };
  const setSentList = a => { store.set(SENT_KEY, a.length ? JSON.stringify(a.slice(-MAX_SAVED)) : null); try { renderSaved(); } catch (_) {} };
  const keepCode = (receipt, code) => setSentList(sentList().filter(x => x.code !== code).concat([{ receipt, code }]));
  const forgetCode = code => setSentList(sentList().filter(x => x.code !== code));
  let renderSaved = () => {};
  async function copyText(text, msg) {
    let ok = false;
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); ok = true; } } catch (_) {}
    msg.textContent = ok ? '복사했습니다.' : '복사하지 못했습니다. 위 코드를 직접 골라 적어 두세요.';
  }
  // G-4 긴 판(루카 2026-12-23 확정, 게임 고유 운영 문구 · 법률 검토 미실행) — 안내 카드 · 설정 줄의 '자세히 보기'
  const NOTICE_LONG = [
    ['무엇을 위해', '실제로 플레이된 생애들의 사망 나이와 사인을 모아 생명표를 만들어 공개합니다. 공개되는 것은 나이별 건수 같은 집계뿐입니다.'],
    ['보내는 것', '사망 나이, 사인 분류와 장소, 최고 레벨, 모험 경력, 도달한 층, 종족, 게임 속 성별, 시드와 선택 순서(다시 재생해 확인하는 데 씀), 시작 설정, 결과 지문, 게임 판 번호, 무작위 전송 번호. 그 밖에 기록 형식 번호, 게임 안 무작위 값을 쓴 횟수, 삭제 확인용 값도 함께 보냅니다(삭제 확인용 값은 서버에 원문 없이 해시로만 남습니다).'],
    ['보내지 않는 것', '이름, 성찰 카드에 쓴 말, 설문, 접속 주소, 브라우저 정보, 시각. 서버에는 받은 날짜(하루 단위)만 남습니다. 전송 과정에서 Cloudflare가 접속 주소를 처리하지만 저장하지 않습니다.'],
    ['지우기', '보낸 뒤 나오는 삭제 코드로 언제든 지울 수 있고, 지운 기록은 다음 통계 갱신 때 빠집니다. 이미 공개된 이전 집계에는 남지만, 거기서 한 생애를 가려낼 수는 없습니다. 접수 번호만으로는 아무것도 할 수 없습니다.'],
    ['삭제 코드를 잃어버리면 그 기록은 지울 수 없습니다', '운영자도 지울 수 없습니다. 삭제 코드는 기본으로 이 브라우저에 남지 않습니다. 보낸 화면에서 복사해 두거나 \'이 브라우저에 남기기\'를 직접 고르세요. 남긴 코드는 이 브라우저를 함께 쓰는 사람도 볼 수 있습니다. 최대 50건까지 남고, 넘으면 오래된 것부터 빠집니다. 이 개수 제한은 저장 공간 제한일 뿐, 삭제 코드를 지켜 주는 장치가 아닙니다.'],
    ['언제든 끄기', '시작 화면의 \'익명 통계 보내기\'에서 끄면 바로 적용됩니다.'],
  ];
  function noticeLong() {
    const d = el('details', 'lt-notice'); d.appendChild(el('summary', null, '자세히 보기'));
    NOTICE_LONG.forEach(([h, t]) => { const p = el('div', 'lt-note'); p.appendChild(el('b', null, h + ': ')); p.appendChild(document.createTextNode(t)); d.appendChild(p); });
    return d;
  }
  function renderCard() {
    const box = cardBox(); if (!box) return; box.innerHTML = '';
    if (!pending) return;
    const eff = effective();
    if (consent() === 'off') {
      if (store.get(INTRO_KEY)) return;   // 안내는 처음 한 번만. 끔이면 카드도 없음
      store.set(INTRO_KEY, '1');
      box.appendChild(el('div', 'lt-head', '익명 통계 참여 안내'));
      box.appendChild(el('div', 'lt-note', '원하시면 끝난 생애의 결과를 이름 없이 모아 \'실제 플레이 생명표\'를 만드는 데 보탤 수 있습니다.\n기본으로 설정된 것은 \'보내지 않음\'이고, 참여해도 매 생애마다 물어봅니다.'));   // G-4 짧은 판(루카 2026-12-23 확정)
      box.appendChild(noticeLong());
      box.appendChild(btn('매번 묻기로 참여', () => { store.set(CONSENT_KEY, 'ask'); syncSettings(); renderCard(); }));
      box.appendChild(btn('참여하지 않음', () => { store.set(CONSENT_KEY, null); syncSettings(); box.innerHTML = ''; }));
      box.appendChild(preview(pending.payload));
      return;
    }
    if (pending.sent) return renderSent(box);
    if (eff === 'auto') { box.appendChild(el('div', 'lt-head', '익명 통계: 자동으로 보내는 중…')); send(box); return; }
    box.appendChild(el('div', 'lt-head', '이 생애 결과를 익명 통계에 보낼까요?'));
    if (consent() === 'auto' && gpc()) box.appendChild(el('div', 'lt-note', '브라우저 개인정보 신호(GPC) 때문에 자동 보내기를 쓰지 않고 물어봅니다.'));
    box.appendChild(btn('보내기', () => send(box)));
    box.appendChild(btn('보내지 않기', () => { box.innerHTML = ''; box.appendChild(el('div', 'lt-note', '보내지 않았습니다.')); }));
    box.appendChild(preview(pending.payload));
  }
  function renderSent(box) {
    box.innerHTML = '';
    const p = pending.payload;
    box.appendChild(el('div', 'lt-head', '익명 통계에 보냈습니다.'));
    box.appendChild(el('div', 'lt-note', `접수 번호: ${pending.receipt}`));
    const code = `${p.id}.${p.del}`;
    const codeLine = el('div', 'lt-note lt-code'); codeLine.appendChild(document.createTextNode('삭제 코드: ')); codeLine.appendChild(el('code', 'lt-code-text', code)); box.appendChild(codeLine);
    const copyMsg = el('span', 'lt-note');
    box.appendChild(btn('삭제 코드 복사', () => copyText(code, copyMsg))); box.appendChild(copyMsg);
    // 보존 선택(§8.3a): 기본 남김. 끄면 목록에서 빼고 잃어버리면 지울 수 없다고 알린다
    const keepLab = el('label', 'lt-keep'); const keep = el('input'); keep.type = 'checkbox'; keep.id = 'lt-keep'; keep.checked = pending.keep === true;   // ChatGPT QA1 재검수 수정 1 · 안 A: 기본 남기지 않음, 직접 체크할 때만 저장
    keepLab.appendChild(keep); keepLab.appendChild(document.createTextNode(' 이 브라우저에 삭제 코드 남기기(시작 화면 \'삭제 코드로 지우기\'에서 한 번에 지울 수 있음)')); box.appendChild(keepLab);
    const warn = el('div', 'lt-note lt-warn', '남기지 않으면 이 화면을 떠난 뒤 코드를 다시 볼 수 없습니다. 코드를 잃어버리면 이 기록은 지울 수 없습니다. 지금 복사해 두세요.');
    const keepNote = el('div', 'lt-note lt-keep-note', `삭제 코드는 이 기록을 지울 수 있는 비밀값입니다. 남기면 이 브라우저를 함께 쓰는 사람도 지울 수 있으니 공용 · 남의 기기에서는 남기지 마세요. 이 브라우저에는 최대 ${MAX_SAVED}건까지 남고, 넘으면 오래된 것부터 빠집니다(빠진 코드는 따로 적어 둔 것으로만 지울 수 있음).`);
    const syncKeep = () => { pending.keep = keep.checked; if (keep.checked) keepCode(pending.receipt, code); else forgetCode(code); warn.hidden = keep.checked; keepNote.hidden = !keep.checked; };
    keep.addEventListener('change', syncKeep); box.appendChild(warn); box.appendChild(keepNote); syncKeep();
    box.appendChild(btn('이 기록 지우기', async () => { const ok = await removeByCode(code); if (ok) forgetCode(code); box.appendChild(el('div', 'lt-note', ok ? '지웠습니다(다음 통계 갱신 때 반영).' : '지우지 못했습니다. 잠시 뒤 다시 눌러 주세요.')); }));
    if (pending.body) { const d = el('details', 'lt-preview'); d.appendChild(el('summary', null, '보낸 내용 그대로 보기')); d.appendChild(el('pre', 'lt-pre lt-pre-sent', pending.body)); box.appendChild(d); }
  }
  let tsLoading = null;
  function loadTurnstile() {
    if (typeof turnstile !== 'undefined') return Promise.resolve();
    if (tsLoading) return tsLoading;
    tsLoading = new Promise((res, rej) => { const s = document.createElement('script'); s.src = LT_CONFIG.turnstileJs; s.async = true; s.onload = () => res(); s.onerror = () => { tsLoading = null; rej(new Error('ts')); }; document.head.appendChild(s); });
    return tsLoading;
  }
  function tokenFrom(box) {
    return new Promise((res, rej) => {
      const holder = el('div', 'lt-ts'); box.appendChild(holder);
      try { turnstile.render(holder, { sitekey: LT_CONFIG.siteKey, callback: t => res(t), 'error-callback': () => rej(new Error('ts')), 'expired-callback': () => rej(new Error('ts')) }); } catch (e) { rej(e); }
    });
  }
  let sending = false;
  async function send(box) {
    if (sending || !pending || pending.sent) return;
    if (consent() === 'off') { box.innerHTML = ''; return; }   // 규칙 4: 보내기 직전 다시 읽음
    sending = true;
    box.querySelectorAll('button').forEach(b => { b.disabled = true; });
    try {
      await loadTurnstile();
      if (consent() === 'off') { box.innerHTML = ''; return; }
      const ts = await tokenFrom(box);
      if (consent() === 'off') { box.innerHTML = ''; return; }
      const p = pending.payload; if (!p.build) p.build = await buildId();
      if (consent() === 'off') { box.innerHTML = ''; return; }   // 규칙 4: 지문 계산 중 철회도 실제 POST 바로 앞에서 다시 읽어 막는다
      const body = JSON.stringify(Object.assign({}, p, { ts }));
      const r = await fetch(LT_CONFIG.api + '/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !j.ok) throw new Error('send');
      pending.sent = true; pending.receipt = j.receipt; pending.body = body; renderSent(box);
    } catch (_) {
      box.innerHTML = ''; box.appendChild(el('div', 'lt-note', '보내지 못했습니다. 게임에는 영향이 없습니다.'));
      box.appendChild(btn('다시 보내기', () => send(box)));
    } finally { sending = false; }
  }
  async function removeByCode(code) {
    const m = /^([0-9a-f]{32})\.([0-9a-f]{32})$/.exec(String(code || '').trim()); if (!m) return false;
    try { const r = await fetch(LT_CONFIG.api + '/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ id: m[1], del: m[2] }) }); const j = await r.json().catch(() => null); return !!(r.ok && j && j.ok); } catch (_) { return false; }
  }

  // ── 시작 화면 설정 줄: 익명 통계 끔 / 매번 묻기 / 자동(확인 한 번 더) · 삭제 코드로 지우기 ──
  let syncSettings = () => {};
  try {
    const anchor = document.getElementById('heavy-soft'); const row0 = anchor && anchor.closest ? anchor.closest('.opt-row') : null;
    if (row0 && row0.parentNode) {
      const row = el('div', 'opt-row lt-settings'); row.id = 'lt-settings';
      const lab = el('label', 'auto', '익명 통계 보내기 '); const sel = el('select'); sel.id = 'lt-consent';
      [['off', '끔'], ['ask', '매번 묻기'], ['auto', '자동']].forEach(([v, t]) => { const o = el('option', null, t); o.value = v; sel.appendChild(o); });
      lab.appendChild(sel); row.appendChild(lab);
      const confirmBox = el('div', 'lt-confirm'); confirmBox.hidden = true;
      confirmBox.appendChild(el('div', 'lt-note', '앞으로 끝나는 모든 생애를 묻지 않고 보냅니다.'));
      confirmBox.appendChild(btn('자동으로 보내기', () => { store.set(CONSENT_KEY, 'auto'); confirmBox.hidden = true; syncSettings(); }));
      confirmBox.appendChild(btn('취소', () => { confirmBox.hidden = true; syncSettings(); }));
      row.appendChild(confirmBox);
      const gpcNote = el('div', 'lt-note', '브라우저 개인정보 신호(GPC) 때문에 자동 보내기를 쓰지 않습니다.'); gpcNote.hidden = true; row.appendChild(gpcNote);
      row.appendChild(noticeLong());
      const del = el('details', 'lt-del'); del.appendChild(el('summary', null, '삭제 코드로 지우기'));
      const inp = el('input'); inp.id = 'lt-del-code'; inp.type = 'text'; inp.autocomplete = 'off'; inp.placeholder = '삭제 코드'; del.appendChild(inp);
      const msg = el('div', 'lt-note');
      del.appendChild(btn('지우기', async () => { const ok = await removeByCode(inp.value); if (ok) forgetCode(String(inp.value).trim()); msg.textContent = ok ? '요청했습니다(맞는 코드면 지워지고, 다음 통계 갱신 때 반영).' : '코드 형식이 맞지 않거나 연결에 실패했습니다.'; }));
      del.appendChild(msg);
      const saved = el('div', 'lt-saved'); saved.id = 'lt-saved'; del.appendChild(saved);
      renderSaved = () => {
        saved.innerHTML = ''; const a = sentList(); if (!a.length) return;
        saved.appendChild(el('div', 'lt-note', `이 브라우저에 남긴 기록(최대 ${MAX_SAVED}건, 넘으면 오래된 것부터 빠짐 · 이 브라우저를 함께 쓰는 사람도 볼 수 있음):`));
        a.forEach(x => { const line = el('div', 'lt-saved-row'); line.appendChild(el('span', 'lt-note', `접수 번호 ${x.receipt || '-'} `));
          line.appendChild(btn('지우기', async () => { const ok = await removeByCode(x.code); if (ok) forgetCode(x.code); msg.textContent = ok ? '요청했습니다(다음 통계 갱신 때 반영).' : '연결에 실패했습니다.'; }));
          line.appendChild(btn('목록에서만 빼기', () => forgetCode(x.code))); saved.appendChild(line); });
      };
      renderSaved();
      row.appendChild(del);
      row0.parentNode.insertBefore(row, row0.nextSibling);
      syncSettings = () => { sel.value = consent(); gpcNote.hidden = !(consent() === 'auto' && gpc()); };
      sel.addEventListener('change', () => {
        if (sel.value === 'auto') { if (consent() !== 'auto') { confirmBox.hidden = false; sel.value = consent(); } return; }   // 규칙 2: 확인을 눌러야 저장
        store.set(CONSENT_KEY, sel.value === 'ask' ? 'ask' : null); confirmBox.hidden = true; syncSettings();
      });
      syncSettings();
    }
  } catch (_) {}
})();
