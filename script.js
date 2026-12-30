// 의존: data.js (gachaData), events.js (MODS, FAMILIA_BIAS, DEFAULT_FALNA, MAX_LEVEL, EVENTS)
const $ = id => document.getElementById(id);
const ABIL = [['str', '힘'], ['vit', '내구'], ['dex', '기교'], ['agi', '민첩'], ['mag', '마력']];
const RANKS = ['I', 'H', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'S'];   // 100 단위
const rankOf = v => v >= 1200 ? 'SSS' : v >= 1000 ? 'SS' : RANKS[Math.min(9, Math.floor(v / 100))];   // 1000~1199 SS, 1200~ SSS
const rnd = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));
const LEVELUP_ABIL = 500;    // 레벨업 조건: 능력치 하나가 D(500) 이상
let S;
// ── T1-F/F-1 공통 후속 선택 수명주기(결정 r9 C26·C27, 설계 r7 §N-1) ─────────────────────────────
// 보류 상태 = S.pendingFollowup(데이터만, 함수 저장 없음). 사건별 선택지·효과는 FOLLOWUP_KINDS[kind] 에 둔다.
const followupDiagLog = [];        // 진단 전용(S 밖). lifeDigest·RNG 에 관여하지 않는다.
function followupDiag(event, data) {
    const p = S && S.pendingFollowup ? S.pendingFollowup : null;
    followupDiagLog.push({ event, at: S ? S.age : null, seq: p ? p.seq : null, phase: p ? p.phase : null, ...(data || {}) });
}
const FOLLOWUP_KINDS = {};
// ── 예외 후 진행 정지(N1-6b)·생애 세대 토큰(N1-6c G1+G1+). 모두 S 밖의 모듈 변수 — lifeDigest·RNG 에 관여하지 않는다. ──
let progressHalted = false;        // 후속 선택 처리 중 예외가 나면 true. 해제는 startLife(새 게임)에서만 한다.
let lifeGen = 0;                   // startLife 마다 +1. 이전 생애에 예약된 자동 진행 타이머를 무효로 만든다.
const autoTimers = [];             // 예약된 자동 진행 타이머 id(취소용 보조 수단, G1+)
function haltedEntry(name) {       // 함수 진입 가드. 정지 중이면 진단만 남기고 true(호출자는 즉시 반환).
    if (!progressHalted) return false;
    followupDiag('halted_entry', { fn: name });
    return true;
}
// 자동 진행 타이머는 이 래퍼로만 예약한다. 콜백 첫 줄에서 정지·세대를 검사한 뒤에만 본문(난수·클릭)을 실행한다.
function scheduleAuto(fn, ms) {
    const gen = lifeGen; let id = null, fired = false;
    id = setTimeout(() => {
        fired = true;
        const i = autoTimers.indexOf(id); if (i >= 0) autoTimers.splice(i, 1);
        if (progressHalted || gen !== lifeGen) { followupDiag('stale_timer', { gen, lifeGen, halted: progressHalted }); return; }
        if (autoPaused) { autoPausedQueue.push([gen, fn]); return; } fn();   // B1a #7: 일시정지 중이면 본문을 미뤄 둔다(난수 · 클릭은 재개 뒤에만)
    }, autoDelay(ms));   // B1a #7: 속도 배율(기본 1 = 이전과 같음)
    if (!fired) autoTimers.push(id);
    return id;
}
function clearAutoTimers() { while (autoTimers.length) clearTimeout(autoTimers.pop()); if (autoPausedQueue) autoPausedQueue.length = 0; }   // B1a #7: 미뤄 둔 본문도 버린다
// R1 롤백(N1-6): 후속 선택 효과가 바꿀 수 있는 필드만 저장한다. 복사본은 원본 참조와 독립이다.
// 2-i 기록(falnaState·falnaHolder·falnaTransitions·conversionPending·syncBaseline)과 application·소속·관계 내용은 복원 대상이 아니다(효과가 건드리지 않으며 테스트로 직접 확인).
const ROLLBACK_VALUE_FIELDS = ['job', 'jobSince', 'valis', 'hp', 'bond', 'feat', 'potential', 'excelia', 'level', 'hidden', 'maxLevel', 'power', 'alias', 'nextRelationId'];
ROLLBACK_VALUE_FIELDS.push('location');   // F1D4A P2: E-3 현재 위치(값 필드). 이력(locationHistory) 복원은 P4 범위
const ROLLBACK_CONTAINER_FIELDS = ['items', 'itemUses', 'itemsConsumed', 'relations'];   // 존재 여부·교체 여부만 되돌린다(내용은 효과가 바꾸지 않음)
function takeRollbackSnapshot() {
    const has = k => Object.prototype.hasOwnProperty.call(S, k);
    const copy = v => Array.isArray(v) ? v.slice() : (v && typeof v === 'object') ? { ...v } : v;
    const rb = { values: {}, copies: {}, containers: {}, logLen: Array.isArray(S.logHistory) ? S.logHistory.length : null,
        levelHistory: { has: has('levelHistory'), ref: S.levelHistory, len: Array.isArray(S.levelHistory) ? S.levelHistory.length : null },
        // F1D4A D-DEVABIL(DEV-2·8·9): 배열 copy-on-write → 참조만, append-only 이력 → 참조·길이. 레벨·레벨 이력과 같은 복원 호출에서 함께 되돌린다.
        devAbilities: { has: has('devAbilities'), ref: S.devAbilities },
        devAbilityHistory: { has: has('devAbilityHistory'), ref: S.devAbilityHistory, len: Array.isArray(S.devAbilityHistory) ? S.devAbilityHistory.length : null } };
    ROLLBACK_VALUE_FIELDS.forEach(k => { rb.values[k] = { has: has(k), value: S[k] }; });
    ['flags', 'employer', 'abil'].forEach(k => { rb.copies[k] = { has: has(k), value: copy(S[k]) }; });
    ROLLBACK_CONTAINER_FIELDS.forEach(k => { rb.containers[k] = { has: has(k), ref: S[k] }; });
    try { rb.ext = takeRollbackSnapshotExt(); } catch (e) { rb.ext = null; }   // F1D4A N2-1: 확장 스냅숏(실패하면 복원 결과가 unverified 로 보고된다)
    return rb;
}
function restoreRollbackSnapshot(rb) {
    const put = (k, r) => { if (r.has) S[k] = r.value; else delete S[k]; };
    Object.keys(rb.values).forEach(k => put(k, rb.values[k]));
    Object.keys(rb.copies).forEach(k => put(k, rb.copies[k]));
    // 컨테이너: 원래 없던 필드는 지우고, 다른 객체로 교체된 필드(예: null → [])는 원래 값으로 되돌린다.
    Object.keys(rb.containers).forEach(k => { const r = rb.containers[k]; if (!r.has) delete S[k]; else if (S[k] !== r.ref) S[k] = r.ref; });
    if (rb.logLen != null && Array.isArray(S.logHistory) && S.logHistory.length > rb.logLen) S.logHistory.length = rb.logLen;
    const lh = rb.levelHistory;
    if (!lh.has) delete S.levelHistory;
    else if (S.levelHistory !== lh.ref) S.levelHistory = lh.ref;
    if (lh.has && lh.len != null && Array.isArray(S.levelHistory) && S.levelHistory.length > lh.len) S.levelHistory.length = lh.len;
    const da = rb.devAbilities, dh = rb.devAbilityHistory;
    if (da) { if (!da.has) delete S.devAbilities; else S.devAbilities = da.ref; }
    if (dh) { if (!dh.has) delete S.devAbilityHistory; else { S.devAbilityHistory = dh.ref; if (dh.len != null && Array.isArray(S.devAbilityHistory) && S.devAbilityHistory.length > dh.len) S.devAbilityHistory.length = dh.len; } }
}
// ── F1D4A N2-1: RB-1 (가) 원자 롤백 확장(REVIEW v27 §4.2k·§4.2m~§4.2u, 사용자 결정 RB-1a~RB-1g 2026-11-23) ──
// 후속 선택 resolve 안의 소속·팔나 전이와 컨테이너 변경을 스냅숏 시점으로 되돌린다. 정상 생애에서는 실행되지 않는다(예외 경로 전용).
// 스냅숏은 S 를 바꾸지 않고 난수를 쓰지 않는다. 결과 보고는 S 밖(lastRollbackReport·followupDiagLog)에만 남긴다.
const RBX_VALUE_FIELDS = ['familia', 'familiaAt', 'falnaAt', 'statusResumeAge', 'nextMembershipId', 'falnaState', 'falnaHolder',
    'conversionPending', 'residence', 'partnerId', 'patronAbsence', 'deepestFloor'];
RBX_VALUE_FIELDS.push('pendingRelocationOffer', 'dungeonAccess');
RBX_VALUE_FIELDS.push('falnaOfferPending');
RBX_VALUE_FIELDS.push('temperament'); RBX_VALUE_FIELDS.push('reflections');   // F1D4A N4B: 성찰 기록(불변 교체 계약, 값·참조 복원)
//   // F1D4A N4-4c: 기질(값 · 참조 복원)   // F1D4A P-8(D-P8 r1 P8-B): 팔나 수여 대기 표지(값·참조 복원)   // F1D4A P4: 새 최상위 필드(값·참조 복원)   // 값·참조(불변 교체 계약) 복원
// falnaHistory·falnaTransitions 는 push 만 하지만(RBT-1 계약) 원소 속성까지 되돌린다(QA RB-2C: 10종을 같은 L2·L3 계약으로 맞춤)
const RBX_ARRAYS = { familiaHistory: 'own', falnaHistory: 'own', falnaTransitions: 'own', aspirationHistory: 'own',
    residenceHistory: 'own', locationHistory: 'own', items: 'prim', itemsConsumed: 'prim', relations: 'own+', levelHistory: 'own' };
let lastRollbackReport = null;       // 최근 롤백 결과(S 밖, lifeDigest 비입력). startLife 에서 null
let lastRollbackFailure = null;      // 부분 복원 기록(S 밖). { gen, at, bundles }. startLife 에서 null(RB-1f)
let rollbackFailureUnrecorded = false;   // 위 기록 자체가 실패했는지(단순 불리언 대입 경로). startLife 에서 false
const rbxHas = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
// 존재·참조(L1)는 기존 restoreRollbackSnapshot 이 맡는 필드. 확장은 이 필드들의 L1 을 고치지 않고 확인만 한다(복원 책임 단일화).
const RBX_BASE_L1 = new Set(['items', 'itemsConsumed', 'relations', 'itemUses', 'levelHistory']);
// L3 대상 원소 스키마 판정(REVIEW §4.2s R4·§4.2t R3): 문자열 키, 기본 데이터 descriptor, 원생 Object.prototype. 접근자는 호출하지 않는다.
function rbxOwnSnapshot(o, depth) {
    if (!choiceIsPlainObj(o)) return null;   // 어느 realm 이든 원생 Object.prototype 또는 null 프로토타입(기존 판정 재사용)
    const keys = Reflect.ownKeys(o), props = [];
    for (const k of keys) {
        if (typeof k !== 'string') return null;
        const d = Object.getOwnPropertyDescriptor(o, k);
        if (!d || !('value' in d) || !d.writable || !d.enumerable || !d.configurable) return null;
        let nested = null;
        if (d.value && typeof d.value === 'object') {
            if (depth === 0 && k === 'familia') { nested = rbxOwnSnapshot(d.value, 1); if (!nested) return null; }   // L3+ (relations[*].familia)
            else if (depth > 0) return null;      // L3+ 아래의 객체 값은 지원하지 않는다
        }
        props.push({ k, v: d.value, nested });
    }
    return { proto: Object.getPrototypeOf(o), props };
}
function rbxDefine(o, k, v) { Object.defineProperty(o, k, { value: v, writable: true, enumerable: true, configurable: true }); }
// 원소 하나의 own 속성을 저장본으로 되돌린다. 반환: 'ok' | 'failed'
function rbxOwnRestore(o, snap) {
    if (!o || typeof o !== 'object' || Object.getPrototypeOf(o) !== snap.proto) return 'failed';
    const want = new Map(snap.props.map(p => [p.k, p]));
    for (const k of Reflect.ownKeys(o)) {
        if (typeof k === 'string' && want.has(k)) continue;
        const d = Object.getOwnPropertyDescriptor(o, k);
        if (!d || !d.configurable || !Reflect.deleteProperty(o, k)) return 'failed';
    }
    for (const p of snap.props) {
        const d = Object.getOwnPropertyDescriptor(o, p.k);
        if (d && !('value' in d && d.writable && d.enumerable && d.configurable)) {
            if (!d.configurable || !Reflect.deleteProperty(o, p.k)) return 'failed';
        }
        if (p.nested) {
            const cur = Object.getOwnPropertyDescriptor(o, p.k);
            if (!cur || !Object.is(cur.value, p.v)) rbxDefine(o, p.k, p.v);
            if (rbxOwnRestore(p.v, p.nested) !== 'ok') return 'failed';
        } else rbxDefine(o, p.k, p.v);
    }
    const keys = Reflect.ownKeys(o);
    if (keys.length !== snap.props.length) return 'failed';
    for (const p of snap.props) { const d = Object.getOwnPropertyDescriptor(o, p.k); if (!d || !Object.is(d.value, p.v) || !d.writable || !d.enumerable || !d.configurable) return 'failed'; }   // NaN 등 비정상 값도 그대로 비교
    return 'ok';
}
// 배열 스냅숏(F1D4A N2 QA RB-1B): 원생 Array.prototype(어느 realm 이든)의 일반 배열만 지원한다. 원소는 descriptor 의 value 로만 읽는다(getter 호출 0).
// 지원 조건: own 키가 정수 인덱스(0..length-1, 빈 칸 없음)와 length 뿐, 인덱스는 기본 데이터 descriptor, length 는 writable. 아니면 null(지원하지 않는 스키마).
const RBX_NATIVE_ARRAY_SRC = /^function Array\(\) \{\s*\[native code\]\s*\}$/;
function rbxArrayList(arr) {
    if (!Array.isArray(arr)) return null;
    const p = Object.getPrototypeOf(arr); if (!p) return null;   // 프로토타입의 constructor 가 원생 Array 이고 그 prototype 이 p 일 때만(하위 클래스·바꾼 프로토타입 거부)
    const dc = Object.getOwnPropertyDescriptor(p, 'constructor'), C = dc && dc.value;
    if (typeof C !== 'function' || C.prototype !== p) return null;
    let src; try { src = Function.prototype.toString.call(C); } catch (e) { return null; }
    if (!RBX_NATIVE_ARRAY_SRC.test(src)) return null;
    const dl = Object.getOwnPropertyDescriptor(arr, 'length'); if (!dl || !('value' in dl) || !dl.writable) return null;
    const n = dl.value, keys = Reflect.ownKeys(arr); if (keys.length !== n + 1) return null;
    const list = new Array(n);
    for (let i = 0; i < n; i++) { const d = Object.getOwnPropertyDescriptor(arr, String(i)); if (!d || !('value' in d) || !d.writable || !d.enumerable || !d.configurable) return null; list[i] = d.value; }
    return list;
}
// 배열 내용을 저장본으로 되돌리고 descriptor 로 확인한다. 반환 'ok' | 'failed'
function rbxArrayRefill(arr, list) {
    try { arr.length = 0; for (const el of list) arr.push(el); } catch (e) { return 'failed'; }
    const now = rbxArrayList(arr);
    return now && now.length === list.length && list.every((el, i) => Object.is(now[i], el)) ? 'ok' : 'failed';
}
function rbxSnapArray(k, mode) {
    const has = rbxHas(S, k), ref = S[k];
    const out = { has, ref, isArray: Array.isArray(ref), list: null, own: null, unsupported: [] };
    if (out.isArray) {
        out.list = rbxArrayList(ref);
        if (!out.list) { out.arrayUnsupported = true; out.list = []; return out; }   // 배열 자체가 지원하지 않는 스키마: 내용 복원 근거 없음
        if (mode === 'own' || mode === 'own+') out.own = out.list.map((el, i) => { const sn = rbxOwnSnapshot(el, 0); if (!sn) out.unsupported.push(i); return sn; });
    }
    return out;
}
function rbxRestoreArray(k, r, mode) {
    const res = { V1: 'ok', V2: 'ok', V3: 'ok', V0: r.unsupported.length ? 'input_damaged(schema)' : 'input_ok' };
    if (!r.has) { if (!RBX_BASE_L1.has(k)) delete S[k]; res.V1 = rbxHas(S, k) ? 'failed' : 'ok'; res.V2 = res.V3 = res.V1; return res; }
    if (S[k] !== r.ref && !RBX_BASE_L1.has(k)) S[k] = r.ref;
    if (S[k] !== r.ref) { res.V1 = 'failed'; res.V2 = res.V3 = 'unverified'; return res; }
    if (!r.isArray) return res;                              // 원래 배열이 아니면 참조만 되돌린다(내용 계약 대상 아님)
    if (r.arrayUnsupported) { res.V0 = 'input_damaged(schema)'; res.V2 = res.V3 = 'unverified'; return res; }   // 저장 근거 없음 → 성공으로 보지 않는다
    res.V2 = rbxArrayRefill(r.ref, r.list);
    if (mode !== 'own' && mode !== 'own+') return res;
    if (res.V2 !== 'ok') { res.V3 = 'unverified'; return res; }
    for (let i = 0; i < r.list.length; i++) {
        const sn = r.own[i];
        if (!sn) { res.V3 = res.V3 === 'failed' ? 'failed' : 'unverified'; continue; }   // 스냅숏 근거 없음(경우 2) — 복원 성공으로 보지 않는다
        let st; try { st = rbxOwnRestore(r.list[i], sn); } catch (e) { st = 'failed'; }
        if (st !== 'ok') res.V3 = 'failed';
    }
    return res;
}
function takeRollbackSnapshotExt() {
    const x = { values: {}, arrays: {}, itemUses: null, application: null, syncBaseline: null, aspiration: null, logEl: null, logLast: null, syncDepth };
    RBX_VALUE_FIELDS.forEach(k => { x.values[k] = { has: rbxHas(S, k), value: S[k] }; });
    Object.keys(RBX_ARRAYS).forEach(k => { x.arrays[k] = rbxSnapArray(k, RBX_ARRAYS[k]); });
    { const has = rbxHas(S, 'itemUses'), ref = S.itemUses; x.itemUses = { has, ref, own: ref && typeof ref === 'object' ? rbxOwnSnapshot(ref, 1) : null }; }
    { // F1D4A N2 QA RB-1A·1B: application 은 최상위 own 데이터 속성(descriptor 기준, getter 호출 0)과 history·blocked 배열을 따로 스냅숏한다
      const a = S.application, has = rbxHas(S, 'application');
      const own = a && typeof a === 'object' ? rbxOwnSnapshot(a, 0) : null;
      const arr = k => { const p = own && own.props.find(q => q.k === k); if (!p) return { has: false }; const list = rbxArrayList(p.v); return { has: true, ref: p.v, isArray: Array.isArray(p.v), list, unsupported: Array.isArray(p.v) && !list }; };
      x.application = { has, ref: a, isObj: !!(a && typeof a === 'object'), own, history: arr('history'), blocked: arr('blocked') }; }
    { const b = S.syncBaseline; x.syncBaseline = { has: rbxHas(S, 'syncBaseline'), value: b && typeof b === 'object' ? { ...b } : b }; }
    { const a = S.aspiration; x.aspiration = { has: rbxHas(S, 'aspiration'), ref: a, own: a && typeof a === 'object' ? rbxOwnSnapshot(a, 1) : null }; }
    try { const log = typeof document !== 'undefined' && $('log'); x.logEl = log || null; x.logLast = log ? log.lastChild : null; } catch (e) { x.logEl = null; }   // DEV-18 과 같은 기준점 방식
    return x;
}
// QA RB-2A: 예외 처리 진입 직후(어떤 복원보다 먼저) application.history·blocked 를 관찰한다. descriptor 만 읽고 getter 를 부르지 않는다.
// 결과는 x.obs 에 두며 복원 단계는 이 값을 바꾸지 않는다. 관찰할 수 없으면(접근자·지원하지 않는 배열) null 로 둔다.
function observeRollbackState(x) {
    if (!x || !x.application) return;
    const r = x.application, obs = { application: null, history: null, blocked: null };
    let curA, appObservable = false;
    // QA r3 필수 1: S.application 자체가 접근자이거나 descriptor 를 얻지 못하면 자식 배열을 관찰하지 않는다(replaced·changed 는 null 로 둔다).
    try {
        const dA = Object.getOwnPropertyDescriptor(S, 'application');
        if (dA && !('value' in dA)) obs.application = { replaced: null, observable: false };
        else { curA = dA ? dA.value : undefined; appObservable = true; obs.application = { replaced: r.has ? curA !== r.ref : !!dA, observable: true }; }
    } catch (e) { obs.application = { replaced: null, observable: false }; }
    for (const k of ['history', 'blocked']) {
        if (!appObservable) { obs[k] = { replaced: null, changed: null }; continue; }
        const h = r[k] || { has: false }; let o = { replaced: null, changed: null };
        try {
            const d = curA && typeof curA === 'object' ? Object.getOwnPropertyDescriptor(curA, k) : undefined;
            if (!d || 'value' in d) {
                const cur = d ? d.value : undefined;
                o.replaced = h.has ? cur !== h.ref : !!d;
                if (h.has && h.isArray && h.list) {
                    if (Array.isArray(cur)) { const l = rbxArrayList(cur); o.changed = l ? (l.length !== h.list.length || h.list.some((e, i) => !Object.is(l[i], e))) : null; }
                    else o.changed = true;                        // 배열이 사라졌거나 배열이 아닌 값으로 바뀜
                } else if (!h.has) o.changed = !!d;               // 원래 없던 배열이 생김
            }
        } catch (e) { o = { replaced: null, changed: null }; }
        obs[k] = o;
    }
    x.obs = obs;
}
// 롤백 실패 기록(S 밖). chooseFollowup 의 'recordFailure' 단계에서만 부른다.
function writeRollbackFailureRecord(report) { lastRollbackFailure = { gen: lifeGen, at: S ? S.age : null, report }; }
// 묶음별로 격리해 되돌린다(FI-1). 결과: { rollback: 'ok'|'partial(failed)'|'partial(unverified)', input: 'normal'|'damaged(...)', bundles }
function restoreRollbackSnapshotExt(x) {
    const bundles = {}, damaged = [];
    const run = (name, fn) => { try { bundles[name] = fn(); } catch (e) { bundles[name] = { status: 'failed', error: String(e && e.message) }; } };
    if (!x) { lastRollbackReport = { rollback: 'partial(unverified)', input: 'normal', bundles: { snapshot: { status: 'unverified' } } }; return lastRollbackReport; }
    run('values', () => {
        RBX_VALUE_FIELDS.forEach(k => { const r = x.values[k]; if (r.has) S[k] = r.value; else delete S[k]; });
        const bad = RBX_VALUE_FIELDS.filter(k => { const r = x.values[k]; return r.has ? (!rbxHas(S, k) || S[k] !== r.value) : rbxHas(S, k); });
        return { status: bad.length ? 'failed' : 'ok', bad };
    });
    Object.keys(RBX_ARRAYS).forEach(k => run('array:' + k, () => {
        const res = rbxRestoreArray(k, x.arrays[k], RBX_ARRAYS[k]);
        if (res.V0 !== 'input_ok') damaged.push(res.V0 + ':' + k);
        const st = [res.V1, res.V2, res.V3];
        return { status: st.includes('failed') ? 'failed' : st.includes('unverified') ? 'unverified' : 'ok', ...res };
    }));
    run('itemUses', () => {
        const r = x.itemUses;
        if (!r.has) return { status: rbxHas(S, 'itemUses') ? 'failed' : 'ok' };   // L1 은 기존 복원이 맡는다(확인만)
        if (S.itemUses !== r.ref || !r.ref || typeof r.ref !== 'object') return { status: S.itemUses === r.ref ? 'ok' : 'failed' };
        if (!r.own) { damaged.push('input_damaged(schema):itemUses'); return { status: 'unverified' }; }
        return { status: rbxOwnRestore(r.ref, r.own) };
    });
    // application(RB-1b 정체성 유지): 최상위 속성(L1·L3) → history·blocked 각각(L2). 선행이 ok 가 아니면 뒤는 unverified(V 의존 규칙)
    run('application', () => {
        const r = x.application;
        if (!r.has) { delete S.application; return { status: rbxHas(S, 'application') ? 'failed' : 'ok' }; }
        // descriptor 로만 읽고 쓴다: 예외 시점에 S.application 이 접근자가 됐어도 getter·setter 를 부르지 않는다
        { const d = Object.getOwnPropertyDescriptor(S, 'application');
          if (!(d && 'value' in d && d.value === r.ref && d.writable && d.enumerable && d.configurable)) {
              if (d && !d.configurable) return { status: 'failed' };
              if (d) delete S.application;
              rbxDefine(S, 'application', r.ref);
          }
          const d2 = Object.getOwnPropertyDescriptor(S, 'application');
          if (!(d2 && 'value' in d2 && d2.value === r.ref)) return { status: 'failed' }; }
        if (!r.isObj) return { status: 'ok' };
        if (!r.own) { damaged.push('input_damaged(schema):application'); return { status: 'unverified' }; }   // 접근자·비표준 descriptor: 복원 근거 없음
        let st; try { st = rbxOwnRestore(r.ref, r.own); } catch (e) { st = 'failed'; }
        return { status: st };
    });
    for (const k of ['history', 'blocked']) run('application.' + k, () => {
        const top = bundles.application, r = x.application, h = r && r[k];
        const ob0 = (x.obs && x.obs[k]) || { replaced: null, changed: null };
        if (!r || !r.has || !r.isObj || !h || !h.has) {                    // 원래 없던 배열은 최상위 복원이 지운다
            let gone = null; try { gone = !(r && r.isObj && Object.getOwnPropertyDescriptor(r.ref, k)); } catch (e) { gone = null; }
            return { status: top && top.status === 'ok' ? 'ok' : 'unverified', replaced: ob0.replaced, changed: ob0.changed, refRestored: gone };
        }
        if (!top || top.status !== 'ok') return { status: top && top.status === 'failed' ? 'unverified' : 'unverified' };
        const d = Object.getOwnPropertyDescriptor(r.ref, k), cur = d && d.value;
        // 보고값 세 가지는 뜻이 다르다(QA RB-2A). replaced·changed 는 '예외 시점' 관찰값(복원 전, observeRollbackState)이고 복원 작업이 바꾸지 않는다.
        //   replaced    : 예외 시점에 application[k] 가 스냅숏 때와 다른 배열(또는 없음)이었는지. 관찰 못 하면 null
        //   changed     : 예외 시점 application[k] 의 내용이 스냅숏 내용과 달랐는지. 어느 쪽이든 지원하지 않는 배열이면 null
        //   refRestored : 복원 뒤 application[k] 가 스냅숏 때의 배열 참조인지
        const ob = (x.obs && x.obs[k]) || { replaced: null, changed: null };
        const replaced = ob.replaced, changed = ob.changed, refRestored = cur === h.ref;
        if (!refRestored) return { status: 'failed', replaced, changed, refRestored };
        if (!h.isArray) return { status: 'ok', replaced, changed, refRestored };
        if (h.unsupported) { damaged.push('input_damaged(schema):application.' + k); return { status: 'unverified', replaced, changed, refRestored }; }
        return { status: rbxArrayRefill(cur, h.list), replaced, changed, refRestored };
    });
    run('syncBaseline', () => {                               // RB-1a: 최상위 얕은 복사본으로 교체
        const r = x.syncBaseline;
        if (!r.has) delete S.syncBaseline; else S.syncBaseline = r.value && typeof r.value === 'object' ? { ...r.value } : r.value;
        return { status: 'ok' };
    });
    run('aspiration', () => {
        const r = x.aspiration;
        if (!r.has) { delete S.aspiration; return { status: rbxHas(S, 'aspiration') ? 'failed' : 'ok' }; }
        if (S.aspiration !== r.ref) S.aspiration = r.ref;
        if (r.ref && typeof r.ref === 'object') { if (!r.own) { damaged.push('input_damaged(schema):aspiration'); return { status: 'unverified' }; } return { status: rbxOwnRestore(r.ref, r.own) }; }
        return { status: S.aspiration === r.ref ? 'ok' : 'failed' };
    });
    // 판정(RB-1g (ㄱ)): relations_integrity 는 관계 배열 전체, partner_link 는 partnerId 와 같은 id 원소에 한정해 의존한다.
    run('relations_integrity', () => ({ status: (bundles['array:relations'] || {}).status || 'unverified' }));
    run('partner_link', () => {
        const pv = bundles.values, rel = bundles['array:relations'] || {};
        const pid = x.values.partnerId.value;
        if (!pv || pv.bad.includes('partnerId')) return { status: 'failed' };
        if (pid == null) return { status: 'ok' };
        if (rel.V1 !== 'ok' || rel.V2 !== 'ok') return { status: rel.V1 === 'failed' || rel.V2 === 'failed' ? 'failed' : 'unverified' };
        const ra = x.arrays.relations, list = ra.list || [];
        const firstIdx = list.findIndex(e => e && String(e.id) === String(pid));
        const same = list.map((e, i) => i).filter(i => list[i] && String(list[i].id) === String(pid));
        if (same.length > 1) damaged.push('damaged(dup):partnerId');
        const deps = new Set(same); for (let i = 0; i < (firstIdx < 0 ? list.length : firstIdx); i++) deps.add(i);
        for (const i of deps) { if (!ra.own[i]) return { status: 'unverified' }; }
        return { status: rel.V3 === 'ok' ? 'ok' : (rel.V3 === 'failed' ? 'failed' : 'unverified') };
    });
    const all = Object.values(bundles).map(b => b.status);
    const rollback = all.includes('failed') ? 'partial(failed)' : all.includes('unverified') ? 'partial(unverified)' : 'ok';
    lastRollbackReport = { rollback, input: damaged.length ? 'damaged(' + damaged.join(',') + ')' : 'normal', bundles };
    return lastRollbackReport;
}
// RB-1e X2b: 스냅숏 뒤에 추가된 연표 노드만 지운다(기존 노드는 바꾸지 않는다). 정지 안내(X5b)보다 먼저 실행한다.
function trimLogNodesAfterSnapshot(x) {
    if (!x || !x.logEl) return;
    const el = x.logEl;
    while (el.lastChild && el.lastChild !== x.logLast) el.removeChild(el.lastChild);
    // 스냅숏 뒤에 붙은 정지 안내(중첩 정지, DEV-19)도 함께 지워졌으므로 X5b 가 한 번 다시 붙이게 한다(안내는 정확히 1건).
    if (haltNoticeShownGen === lifeGen) haltNoticeShownGen = -1;
}
// R-E: 예외 경로 전용 렌더. renderStats 가 조회 중 만들 수 있는 컨테이너(관계·아이템)가 실제 S 에 생기지 않도록 복제본으로 그린다.
function cloneStateForRender(v) {
    if (Array.isArray(v)) return v.map(cloneStateForRender);
    if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(k => { o[k] = cloneStateForRender(v[k]); }); return o; }
    return v;
}
function renderStatsFromClone() {
    const real = S;
    try { S = cloneStateForRender(real); renderStats(); }
    finally { S = real; }
}
let haltNoticeShownGen = -1;       // F1D4A DEV-19: 같은 생애에서 정지 안내 중복 방지(발전 어빌리티 커밋 실패가 후속 선택 안에서 나면 두 경로가 모두 안내를 부른다)
function showHaltNotice() {        // 화면 전용(logHistory 미기록)
    if (haltNoticeShownGen === lifeGen) return;
    const d = document.createElement('div');
    d.className = 'entry result bad';
    d.innerHTML = '선택을 처리하는 중 오류가 발생해 진행을 멈췄다. 처음부터 다시 시작해 주세요.';
    $('log').appendChild(d);
    haltNoticeShownGen = lifeGen;
    d.scrollIntoView({ block: 'nearest' });
}         // kind → { prompt, options(S, pending) → [{ id, label, stay }], resolve(S, optionId, pending) }
// v1.7.8-2i: 팔나 상태 기록(설계 r2k-4 §2.8). 기록 전용 — 난수·판정·성장 경로를 바꾸지 않는다.
let syncDepth = 0;                 // 동기화 범위 깊이. 모듈 로드 시 1회만 0 으로 둔다(startLife 는 대입하지 않음, U3).
const syncInvariantLog = [];       // 기록 전용 불변식 위반(테스트 러너가 읽어 간다). 값 자동 보정 없음.
let syncOuterToken = null;         // D-9 F-1: 열린 가장 바깥 범위의 토큰(S 밖). 범위 안 중간 상태 관찰(obs)을 담는다. 범위가 끝나면(예외 포함) null.
// 직업 전투 분류(설계 §2.1, [게임 고유 규칙]). 2-i 는 정의·테스트만 한다.
const JOB_ROLE_CLASS = { adventurer:'combat', soldier:'combat', supporter:'support', blacksmith:'noncombat', healer:'noncombat', merchant:'noncombat', farmer:'noncombat', guild_staff:'noncombat', waitstaff:'noncombat', child:'none', retired:'none' };
const FALNA_STATES = ['none', 'active', 'unbound', 'sealed'];
// 금지 전이(설계 §2.3). 2-i 의 전이 함수는 정의만 하고 게임 흐름에서 호출하지 않는다.
const FALNA_FORBIDDEN = { none: ['unbound', 'sealed'], sealed: ['unbound'], unbound: ['sealed'] };
GameCore.Items.setCatalog(gachaData.items);
const relationCtx = () => ({ races: gachaData.races, mods: MODS });
const JOB_LABELS = { child:'유년기', adventurer:'모험자', supporter:'서포터', guild_staff:'길드 직원', blacksmith:'대장장이', merchant:'상인', farmer:'농부', healer:'치유사', soldier:'병사', waitstaff:'종업원', retired:'은퇴자' };
// 조직·고용처(파밀리아가 아님, 팔나 없음)의 기본 직업. child 일 때만 적용된다.
const JOB_ORG = { guild: 'guild_staff', hostess: 'waitstaff' };
const JOB_FAMILIA = { hephaestus:'blacksmith', demeter:'farmer', miach:'healer', ares:'soldier', kali:'soldier' };
function setAspiration(kind, source) {
    if (haltedEntry('setAspiration')) return;   // H3 정지 가드
    S.aspirationHistory ||= [];
    if (S.aspiration && S.aspiration.kind === kind) return;
    S.aspiration = { kind, since: S.age, source, fulfilledAt: null };
    S.aspirationHistory.push({ ...S.aspiration });
}

function setJob(job) {
    if (haltedEntry('setJob')) return;   // H3 정지 가드
    const previous = S.job;
    S.job = job; b2FocusOnJobChange();   // B2 QA1c: 직업이 바뀌면 초점 허용 여부를 바로 검사(S 밖 변수만, 난수 0)
    // T1-F F1-d4b J-3(승인 2026-11-09): 실제 직업 변경 시에만 근속 시작 달력 나이 갱신. 같은 직업 재설정은 유지.
    // S.employer.since(고용처 근무 시작)와 별개 의미. lifeDigest·RNG 에 관여하지 않음(기록 전용).
    if (previous !== job) S.jobSince = S.age;
    S.flags = S.flags.filter(f => !['adventurer','supporter','crafter','soldier'].includes(f));
    if (job === 'adventurer') { S.flags.push('adventurer'); setAspiration('adventurer', 'job_assigned'); }
    if (job === 'supporter') S.flags.push('supporter');
    if (job === 'blacksmith') S.flags.push('crafter');
    if (job === 'soldier') S.flags.push('soldier');
    if (previous !== job && S.logHistory) S.logHistory.push({ age:S.age, type:'job', text:`직업이 ${JOB_LABELS[job] || job}(으)로 바뀌었다.` });
}

function getRandomItemByWeight(items, key = 'weight') {
    const total = items.reduce((s, i) => s + i[key], 0);
    let r = Math.random() * total;
    for (const i of items) { if (r < i[key]) return i; r -= i[key]; }
    return items[items.length - 1];
}

function switchScreen(id) {
    document.querySelectorAll('.screen').forEach(s => { s.classList.remove('active'); s.classList.add('hidden'); });
    $(id).classList.remove('hidden'); $(id).classList.add('active');
}

function getChoiceProbability(chance = {}, extraPower = 0) {
    let rawStat = chance.stat
        ? (ABIL.find(([key]) => key === chance.stat) ? S.abil[chance.stat] : S[chance.stat])
        : 0;
    if (chance.stat === 'power' && Number.isFinite(Number(extraPower))) rawStat = Number(rawStat) + Number(extraPower);
    const statValue = Number.isFinite(Number(rawStat)) ? Number(rawStat) : 0;
    const baseChance = Number.isFinite(Number(chance.p)) ? Number(chance.p) : 0.5;
    const perStat = Number.isFinite(Number(chance.per)) ? Number(chance.per) : 0.005;
    const computed = baseChance + statValue * perStat + devAbilityChanceBonus(chance) + w2LuckChanceBonus(chance) + b2ChanceBonus(chance);   // W-1d: 발전 어빌리티 효과(관문 W1_GATES.effect 꺼지면 0, 파일 끝)
    return Math.min(0.95, Math.max(0.05, Number.isFinite(computed) ? computed : baseChance));
}

// F1D4A P2(E-1.1·E-2): match(c, event) — 두 번째 인자는 판정 중인 사건 객체. 지금은 어떤 키도 쓰지 않는다(dungeonReach 는 P4).
// P3 DI-1/DI-4: 조직 시설·모집 지역 판정. 값은 조직 id 문자열. 알 수 없는 조직·문자열이 아닌 값·위치 없음은 false(fail-closed).
//   둘 다 현재 위치 S.location.regionId 만 본다(거주지·출생지 무관). 상태 변경·난수 0.
function orgForCond(id) {
    if (typeof id !== 'string' || id.length === 0) return null;   // 비어 있지 않은 문자열만
    return (gachaData.organizations || []).find(o => o && o.id === id) || null;
}
function atSiteOfOrg(id) {
    const o = orgForCond(id), r = S.location && S.location.regionId;
    return !!(o && r && Array.isArray(o.sites) && o.sites.some(st => st && st.region === r));
}
function atFamiliaSiteOfFam(id) { const r = S.location && S.location.regionId, list = (typeof id === 'string' && id && Object.prototype.hasOwnProperty.call(FAMILIA_SITES, id)) ? FAMILIA_SITES[id] : null; return !!(r && Array.isArray(list) && list.some(st => st && st.region === r)); }   // C8 안 A: 판정 전용(S 쓰기 0 · 난수 0)
function inRecruitAreaOfOrg(id) {
    const o = orgForCond(id), r = S.location && S.location.regionId;
    return !!(o && r && Array.isArray(o.recruitArea) && o.recruitArea.includes(r));
}
function match(c = {}, event) {
    if (c.job && !(Array.isArray(c.job) ? c.job : [c.job]).includes(S.job)) return false;
    if (c.age && (S.phase < c.age[0] || S.phase > c.age[1])) return false;      // 육체 나이
    if (c.cage && (S.age < c.cage[0] || S.age > c.cage[1])) return false;       // 달력 나이
    if (c.notRace && c.notRace.includes(S.race.id)) return false;
    if (c.familia && (!S.familia || !c.familia.includes(S.familia.id))) return false;
    if (c.familiaIn && (!S.familia || !c.familiaIn.includes(S.familia.id))) return false;              // E-2: familia 와 같은 뜻의 정식 키
    if (c.notFamiliaIn && S.familia && c.notFamiliaIn.includes(S.familia.id)) return false;             // P3/N1 C1-K 가: 현재 소속이 목록에 있으면 거짓, 무소속이면 참
    if (c.residenceIn && !(S.residence && c.residenceIn.includes(S.residence.regionId))) return false; // E-2: 거주지
    if (c.locationIn && !(S.location && c.locationIn.includes(S.location.regionId))) return false;     // E-2: 현재 위치만(거주지·출생지 무관)
    if (c.employerIn && !(S.employer && c.employerIn.includes(S.employer.id))) return false;           // E-2: 고용처
    // P3 DI-4: 값의 참·거짓이 아니라 키의 존재로 검사한다(P3 보완: '' · null · false · 0 · undefined 우회 차단 → 거짓).
    if (Object.prototype.hasOwnProperty.call(c, 'atSiteOf') && !atSiteOfOrg(c.atSiteOf)) return false;                  // 현재 위치에 그 조직의 시설·지점이 있음(D-INSTITUTION §2)
    if (Object.prototype.hasOwnProperty.call(c, 'atFamiliaSiteOf') && !atFamiliaSiteOfFam(c.atFamiliaSiteOf)) return false;   // C8 안 A: 현재 위치에 그 파밀리아의 시설이 있음
    if (Object.prototype.hasOwnProperty.call(c, 'inRecruitAreaOf') && !inRecruitAreaOfOrg(c.inRecruitAreaOf)) return false;   // 현재 위치가 그 조직의 모집 지역
    if (c.hasEmployer === true && !S.employer) return false;
    if (c.hasEmployer === false && S.employer) return false;
    if (c.origin && !c.origin.includes(S.origin.id)) return false;
    if (c.race && !c.race.includes(S.race.id)) return false;
    if (c.hasFamilia === true && !S.familia) return false;
    if (c.hasFamilia === false && S.familia) return false;
    if (c.hasPartner === true && !GameCore.Relations.hasPartner(S)) return false;
    if (c.hasPartner === false && GameCore.Relations.hasPartner(S)) return false;
    if (c.noItem && c.noItem.some(id => (S.items || []).includes(id))) return false;     // 이미 가진 물건을 또 사지 않는다
    if (c.relative && !GameCore.Relations.hasLivingRelative(S, c.relative)) return false;
    if (c.noRelative && GameCore.Relations.hasLivingRelative(S, c.noRelative)) return false;
    if (c.flags && !c.flags.every(f => S.flags.includes(f))) return false;
    if (c.noFlags && c.noFlags.some(f => S.flags.includes(f))) return false;
    if (c.falnaState && !c.falnaState.includes(S.falnaState)) return false;          // 2-i: 기록 상태(설계 §2.3.2)
    if (c.familiaRole && !c.familiaRole.includes(currentFamiliaRole())) return false;  // 2-i: 열린 소속 역할
    if (c.canEnterDungeon === true && !canEnterDungeon(S)) return false;             // 2-i 정의 = canUseFalna
    // F1D4A P4(F-A, D-WORLD §3.5): 키 존재로 검사하고 값은 정확히 true 만 인정한다('true'·1·false·null 등은 거짓). event 가 없으면 비밀 분기만 거짓.
    if (Object.prototype.hasOwnProperty.call(c, 'dungeonReach')) { if (c.dungeonReach !== true) return false; if (!dungeonReach(event)) return false; }
    if (Object.prototype.hasOwnProperty.call(c, 'floorReach')) { if (!floorReachOk(c.floorReach, event)) return false; }   // F1D4A N3-b(J1): 키 존재로 검사. 사건·선택지 두 경로 공통 분기
    if (c.min) for (const k in c.min) if (S[k] < c.min[k]) return false;
    if (c.max) for (const k in c.max) if (S[k] > c.max[k]) return false;
    return true;
}
// match() 가 실제로 판정하는 키(EN-12 대조용). atSiteOf·inRecruitAreaOf 는 P3 에서 추가(아래 push), dungeonReach 는 P4 에서 추가한다.
const MATCH_KEYS = ['job', 'age', 'cage', 'notRace', 'familia', 'familiaIn', 'residenceIn', 'locationIn', 'employerIn', 'hasEmployer', 'origin', 'race', 'hasFamilia',
    'hasPartner', 'noItem', 'relative', 'noRelative', 'flags', 'noFlags', 'falnaState', 'familiaRole', 'canEnterDungeon', 'min', 'max'];
MATCH_KEYS.push('atSiteOf', 'inRecruitAreaOf');   // P3: 조직 시설·모집 지역 키(D-INSTITUTION §2). dungeonReach 는 P4
MATCH_KEYS.push('notFamiliaIn');                  // P3/N1 C1-K 가(사용자 승인 2026-12-03 v51): 특정 파밀리아 제외 키
MATCH_KEYS.push('atFamiliaSiteOf');               // C8 안 A(사용자 결정 2026-12-04): 파밀리아 시설 위치 키
MATCH_KEYS.push('dungeonReach');                   // P4(F-A): 사건 조건 전용. 선택지 조건 허용 목록(CHOICE_COND_KEYS)에는 넣지 않는다
MATCH_KEYS.push('floorReach');                     // F1D4A N3-b(J2): 층 자격 조건(D-N3B r3 §2·§2a)
// ── F1D4A P4(F-A): 던전 접근 묶음 조건(D-WORLD §3.5, D-REGION §8.0.1 — 사용자 결정 게임 규칙). 판정 전용: S 쓰기 0·난수 0. ──
// dungeonReach(e) = reachO1() || reachSecret(e). O1 = 현재 위치(S.location)만 본다(거주지·출생지 무관, 비밀 경로 상태를 읽지 않음).
// 비밀 분기는 유효한 접근 객체(S.dungeonAccess)가 있을 때만 참이다. 접근 객체를 만드는 경로(메렌 비밀 통로 행동)는 미구현이므로 실제 생애에서는 항상 거짓.
const IMPLEMENTED_ROUTES = Object.freeze(['melen_lake']);
const SECRET_ACCESS_SCOPE = Object.freeze({ dive1: 61, routine: 21, purple_moth: 31 });   // 허용 사건 → 고정 최소 hp(SR-3, 사용자 승인)
const DUNGEON_ACCESS_KEYS = Object.freeze(['via', 'routeId', 'grantedAge', 'cyclesLeft', 'scope', 'inUse']);
const dungeonAccessDiagLog = [];   // S 밖 진단(lifeDigest 비입력). 오염 접근 객체를 고치거나 지우지 않고 판정만 거짓으로 한다
function reachO1() { return !!(S.location && typeof S.location === 'object' && S.location.regionId === 'orario'); }
function isPlainRecordForAccess(o) {
    if (o === null || typeof o !== 'object' || Array.isArray(o)) return false;
    const p = Object.getPrototypeOf(o);
    return p === Object.prototype || p === null;
}
// own 데이터 속성 값 읽기(getter 를 부르지 않는다). 없거나 접근자면 { ok: false }.
function ownDataValue(o, k) {
    const d = Object.getOwnPropertyDescriptor(o, k);
    if (!d || !Object.prototype.hasOwnProperty.call(d, 'value')) return { ok: false };
    return { ok: true, value: d.value };
}
function ownKeysExactly(o, keys) {
    const own = Reflect.ownKeys(o);
    return own.length === keys.length && keys.every(k => own.includes(k));
}
// 실패 이유 문자열 또는 null(유효). 판정 중 예외는 'exception'.
function dungeonAccessInvalidReason(a, e) {
    try {
        if (!isPlainRecordForAccess(a)) return 'not_plain_object';
        if (!ownKeysExactly(a, DUNGEON_ACCESS_KEYS)) return 'outer_keys';
        const v = {};
        for (const k of DUNGEON_ACCESS_KEYS) { const r = ownDataValue(a, k); if (!r.ok) return 'outer_accessor'; v[k] = r.value; }
        if (v.via !== 'secret_route') return 'via';
        if (typeof v.routeId !== 'string' || !IMPLEMENTED_ROUTES.includes(v.routeId)) return 'route';
        if (!Number.isInteger(v.cyclesLeft) || v.cyclesLeft < 1 || v.cyclesLeft > 2) return 'cycles';
        if (!Number.isInteger(v.grantedAge) || v.grantedAge < 0 || !Number.isFinite(S.age) || v.grantedAge > S.age) return 'granted_age';
        const sc = v.scope;
        if (!Array.isArray(sc) || Object.getPrototypeOf(sc) !== Array.prototype) return 'scope_type';
        const lenR = ownDataValue(sc, 'length');
        if (!lenR.ok || !Number.isInteger(lenR.value) || lenR.value < 1 || lenR.value > 3) return 'scope_length';
        const seen = [];
        for (let i = 0; i < lenR.value; i++) {
            const ir = ownDataValue(sc, String(i)); if (!ir.ok) return 'scope_item_accessor';
            const it = ir.value;
            if (!isPlainRecordForAccess(it) || !ownKeysExactly(it, ['eventId', 'minHp'])) return 'scope_item_shape';
            const er = ownDataValue(it, 'eventId'), mr = ownDataValue(it, 'minHp');
            if (!er.ok || !mr.ok) return 'scope_item_accessor';
            if (typeof er.value !== 'string' || !Object.prototype.hasOwnProperty.call(SECRET_ACCESS_SCOPE, er.value)) return 'scope_event';
            if (typeof mr.value !== 'number' || !Number.isFinite(mr.value) || mr.value !== SECRET_ACCESS_SCOPE[er.value]) return 'scope_min_hp';
            if (seen.includes(er.value)) return 'scope_duplicate';
            seen.push(er.value);
        }
        if (v.inUse !== null) {
            if (typeof v.inUse !== 'string' || !seen.includes(v.inUse)) return 'in_use';
            if (!e || v.inUse !== e.id) return 'in_use_other_event';
        }
        // 통로 물리 상태: S.world.routes[routeId].condition === 'open'. 세계 상태 모델(S.world)은 미구현(B3 (가))이므로 지금은 항상 여기서 거짓이 된다.
        const w = S.world;
        if (!isPlainRecordForAccess(w)) return 'world_missing';
        const rr = ownDataValue(w, 'routes'); if (!rr.ok || !isPlainRecordForAccess(rr.value)) return 'world_routes';
        const rt = ownDataValue(rr.value, v.routeId); if (!rt.ok || !isPlainRecordForAccess(rt.value)) return 'world_route';
        const cd = ownDataValue(rt.value, 'condition'); if (!cd.ok || cd.value !== 'open') return 'route_not_open';
        return null;
    } catch (err) { return 'exception'; }
}
function validAccess(a, e) { return dungeonAccessInvalidReason(a, e) === null; }
function reachSecret(e) {
    try {
        const a = S.dungeonAccess;
        if (a === null || a === undefined) return false;   // 접근 상태 없음(정상): 진단 없음
        if (!e || typeof e !== 'object' || typeof e.id !== 'string') return false;
        const why = dungeonAccessInvalidReason(a, e);
        if (why !== null) { dungeonAccessDiagLog.push({ kind: 'dungeon_access_invalid', reason: why, eventId: e.id, at: S.age }); return false; }
        if (!Object.prototype.hasOwnProperty.call(SECRET_ACCESS_SCOPE, e.id)) return false;
        const hits = a.scope.filter(it => it.eventId === e.id).length;
        if (hits !== 1) return false;
        return Number.isFinite(S.hp) && S.hp >= SECRET_ACCESS_SCOPE[e.id];   // 저장된 minHp 가 아니라 상수 사용
    } catch (err) { return false; }
}
function dungeonReach(e) { return reachO1() || reachSecret(e); }
// E-1.1 선택지 조건 허용 키(설계 목록 그대로). 관계 키(hasPartner·relative·noRelative)는 보조 함수가 S 를 정규화(쓰기)할 수 있어 제외.
const CHOICE_COND_KEYS = ['job', 'age', 'cage', 'origin', 'race', 'notRace', 'flags', 'noFlags', 'falnaState', 'hasFamilia', 'familiaIn', 'familia', 'familiaRole',
    'canEnterDungeon', 'noItem', 'min', 'max', 'residenceIn', 'locationIn', 'employerIn', 'hasEmployer', 'atSiteOf', 'inRecruitAreaOf'];
CHOICE_COND_KEYS.push('floorReach');   // F1D4A N3-b(J2, N3-12 (가)): 선택지 조건 입장. N3-b 데이터는 사건 조건에만 쓴다
CHOICE_COND_KEYS.push('notFamiliaIn'); // P3/N1 C1-K 가: 선택지 조건에서도 같은 뜻
CHOICE_COND_KEYS.push('atFamiliaSiteOf'); // C8 안 A: 선택지 조건에서도 같은 뜻
// choiceMatch(c, e): 선택지 조건에만 쓰는 판정. match() 에 ① 형식 검사 ② 허용 키 ③ min/max 유한값 요구를 더한다. 상태 변경·난수·연표 0(EN-8).
//   허용 목록 안이지만 아직 match() 가 판정하지 않는 키는 판정할 수 없으므로 숨김(fail-closed). P3 부터 atSiteOf·inRecruitAreaOf 는 판정 키.
//   P2 보완(ChatGPT 1차 재검수): 조건은 배열이 아닌 일반 객체여야 한다. min/max 가 있으면 비어 있지 않은 일반 객체이고,
//   각 조건값과 비교 대상 S[k] 가 모두 유한수여야 한다. 형식이 틀리면 숨김.
//   P2 보완 2(44178ca 재검수): toString 태그만으로는 일반 객체가 아니다(사용자 프로토타입·클래스 인스턴스·toStringTag 위조 통과).
//   ① 일반 객체 = 프로토타입이 null 이거나, 어느 실행 영역(realm)의 기본 Object.prototype 인 객체.
//      Object.prototype 판정: 그 프로토타입의 프로토타입이 null 이고, 자체 constructor 가 이름 'Object' 인 기본(native) 함수이며
//      그 함수의 prototype 이 바로 그 객체(다른 realm 의 Object 도 성립, 위조 프로토타입은 성립하지 않음).
//   ② 자체 속성만 본다: 모든 자체 속성은 열거 가능한 데이터 속성이어야 하고(접근자·비열거·심볼 키 거부),
//      검증한 값을 프로토타입이 null 인 새 객체에 복사(스냅숏)한다. match() 에는 이 스냅숏만 넘기므로
//      match() 가 읽는 속성(c.min · for…in 포함) = 검증한 자체 속성이다(상속 속성은 스냅숏에 없음). match() 자체는 변경하지 않는다.
//   ③ cond · min · max 에 같은 규칙(①·②)을 쓴다.
const choiceHasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const CHOICE_NATIVE_OBJECT_SRC = /^function Object\(\) \{\s*\[native code\]\s*\}$/;
function choiceIsPlainObj(v) {
    if (v === null || typeof v !== 'object' || Array.isArray(v)) return false;
    const p = Object.getPrototypeOf(v);
    if (p === null) return true;
    if (Object.getPrototypeOf(p) !== null) return false;
    const d = Object.getOwnPropertyDescriptor(p, 'constructor'), C = d && d.value;
    if (typeof C !== 'function' || C.prototype !== p) return false;
    let src; try { src = Function.prototype.toString.call(C); } catch (err) { return false; }
    return CHOICE_NATIVE_OBJECT_SRC.test(src);
}
// 일반 객체의 자체 속성 스냅숏(프로토타입 null). 형식이 틀리면 null.
function choiceSnapshot(v) {
    if (!choiceIsPlainObj(v) || Object.getOwnPropertySymbols(v).length) return null;
    const out = Object.create(null);
    for (const k of Object.getOwnPropertyNames(v)) {
        const d = Object.getOwnPropertyDescriptor(v, k);
        if (!d || !d.enumerable || !('value' in d)) return null;
        out[k] = d.value;
    }
    return out;
}
// 선택지 조건을 검증해 match() 에 넘길 스냅숏을 만든다. 형식이 틀리면 null(숨김).
function choiceCondNormalize(c) {
    const n = choiceSnapshot(c);
    if (!n) return null;
    for (const k of Object.keys(n)) if (!CHOICE_COND_KEYS.includes(k) || !MATCH_KEYS.includes(k)) return null;
    for (const k of ['atSiteOf', 'inRecruitAreaOf']) if (k in n && !(typeof n[k] === 'string' && n[k].length > 0)) return null;   // P3 보완: 조직 id 는 비어 있지 않은 문자열(아니면 형식 오류)
    if ('floorReach' in n) { const f = choiceSnapshot(n.floorReach); if (!f) return null; n.floorReach = f; }   // F1D4A N3-b(J3): 원본 참조 대신 자체 속성 스냅숏을 match 에 넘긴다
    for (const lim of ['min', 'max']) {
        if (!(lim in n)) continue;
        const m = choiceSnapshot(n[lim]), ks = m ? Object.keys(m) : [];
        if (!ks.length) return null;   // null·false·0·scalar·배열·빈 객체·비일반 객체
        for (const k of ks) if (!Number.isFinite(m[k]) || !Number.isFinite(S[k])) return null;
        n[lim] = m;
    }
    return n;
}
function choiceCondValid(c) { return choiceCondNormalize(c) !== null; }
function choiceMatch(c, e) {   // P2 보완 3: 검증·판정 중 예외는 전파하지 않고 false(fail-closed)
    try { const n = choiceCondNormalize(c); return n !== null && match(n, e); } catch (err) { return false; }
}
// 선택지 표시 여부의 단일 규칙(visibleChoices·chooseBody 공용): cond 속성이 완전히 없을 때(자체·상속 모두)만 무조건 표시.
//   자체 cond 가 있으면(undefined·null·false·0·''·배열 포함) 형식 검사·match 로 판정한다(아래 choiceVerdict).
//   P2 보완 3(ed6e824 재검수): 선택지 객체 자체도 검증한다. choiceVerdict 가 표시(visibleChoices)·직접 호출(chooseBody)의 단일 판정이다.
//   ① 객체가 아님 → choice_not_object.
//   ② cond 는 자체 속성 서술자(descriptor)로만 읽는다(getter 를 실행하지 않음). 자체 cond 가 없는데 'cond' in ch(상속)이면,
//      또는 자체 cond 가 열거 불가·접근자(getter/setter)면 → cond_malformed.
//   ③ 선택지가 일반 객체(기본 Object.prototype 또는 null 프로토타입)가 아님(배열·Date·클래스 인스턴스·사용자 프로토타입) → choice_not_object.
//   ④ cond 가 없으면 표시. 있으면 서술자의 value 하나로 형식 검사(스냅숏)·match 판정 → cond_malformed / cond_unmet.
//   ⑤ 검증·판정 중 예외(Proxy trap·폐기된 Proxy 등)는 전파하지 않고 거부(cond_malformed). 투명 Proxy 자체를 식별하지 못하는 한계는 유지.
function choiceInspect(ch) {
    if (ch === null || typeof ch !== 'object') return { ok: false, reason: 'choice_not_object' };   // 원시값·함수 포함
    const d = Object.getOwnPropertyDescriptor(ch, 'cond');
    if (!d) { if ('cond' in ch) return { ok: false, reason: 'cond_malformed' }; }
    else if (!d.enumerable || !('value' in d)) return { ok: false, reason: 'cond_malformed' };
    if (!choiceIsPlainObj(ch)) return { ok: false, reason: 'choice_not_object' };
    return d ? { ok: true, hasCond: true, cond: d.value } : { ok: true, hasCond: false };
}
function choiceVerdict(ch, e) {
    try {
        const ins = choiceInspect(ch);
        if (!ins.ok || !ins.hasCond) return ins.ok ? { ok: true } : { ok: false, reason: ins.reason };
        const n = choiceCondNormalize(ins.cond);
        if (!n) return { ok: false, reason: 'cond_malformed' };
        return match(n, e) ? { ok: true } : { ok: false, reason: 'cond_unmet' };
    } catch (err) {
        return { ok: false, reason: 'cond_malformed' };
    }
}
function choiceVisible(ch, e) { return choiceVerdict(ch, e).ok; }
// 참조 대조: ch 가 사건 e 의 choices 배열에 실제로 들어 있는 같은 객체인가(값·id 비교 아님). 예외는 거부.
function choiceInEvent(ch, e) {
    try {
        if (!e || !Array.isArray(e.choices)) return false;
        for (let i = 0; i < e.choices.length; i++) if (e.choices[i] === ch) return true;
        return false;
    } catch (err) { return false; }
}
function visibleChoices(e) { return e.choices.filter(ch => choiceVisible(ch, e)); }

function say(text, cls = '', age) {
    const d = document.createElement('div');
    d.className = 'entry ' + cls;
    d.innerHTML = (age != null ? `<span class="age">${age}세</span>` : '') + (typeof heavySoften === 'function' ? heavySoften(text) : text);   // B1b-3 #15: 화면 글만 요약(연표 기록 · S 는 원문 그대로)
    $('log').appendChild(d);
    if (S && S.logHistory) S.logHistory.push({ age: age == null ? S.age : age, type: cls.includes('event') ? 'event' : (cls.includes('growth') ? 'growth' : 'note'), text: String(text).replace(/<[^>]*>/g, '') });
    d.scrollIntoView({ block: 'nearest' });
}

const hasFalna = () => S.flags.includes('falna');

// ── v1.7.8-2i 팔나 상태 판정 함수(설계 §2.2). 성장 경로에는 연결하지 않는다(2-ii). ──
function deriveFalnaState(s = S) {
    const flag = (s.flags || []).includes('falna');
    if (flag) return s.familia ? 'active' : 'unbound';
    return (s.falnaHistory || []).length ? 'sealed' : 'none';
}
function deriveFalnaHolder(s = S) { return (s.flags || []).includes('falna') && s.familia ? s.familia.id : null; }
function openMembershipOf(s = S) { return (s.familiaHistory || []).find(m => m.leftAt == null) || null; }
function currentFamiliaRole(s = S) { const open = s.familia ? openMembershipOf(s) : null; return open ? (open.role || null) : null; }
const falnaEmbedded = (s = S) => ['active', 'unbound', 'sealed'].includes(s.falnaState);
const canUseFalna = (s = S) => s.falnaState === 'active' || s.falnaState === 'unbound';
const canUpdateStatus = (s = S) => s.falnaState === 'active' && !!s.familia && s.falnaHolder === s.familia.id && s.age >= (s.statusResumeAge ?? 0);
const accumulatesExcelia = (s = S) => canUseFalna(s);
const accumulatesPotential = (s = S) => s.falnaState === 'none';
// ── F1D4A N2(2-ii, 사용자 결정 2026-11-23, REVIEW v27 §4.2v): 결과가 바뀌는 두 관문은 활성화 승인 전까지 끈다. 시험·48k 비교에서만 켠다. ──
const N2_GATES = { growth: false, dungeon: false };   // growth: N2-1 (나) 변환·레벨업 관문, dungeon: N2-2 (나) 던전 관문
// ── P3/N1 묶음 2 ~ 4(사용자 승인 2026-12-03 DECISION_LOG v51): 결과가 바뀌는 관문. 활성화 승인 전까지 모두 끈다. 시험 · 48k 측정 사본에서만 켠다. → 2026-12-04 사용자 승인(결정 카드 "2 · 3 · 4 모두 켜기", ChatGPT 1차 QA1b 확인 뒤)으로 5개 모두 켬(되돌리려면 이 줄만 false 로). ──
//   regionFilter(C9 가): 일반 지원 후보에서 본거지가 오라리오가 아닌 파밀리아는 현재 위치가 그 본거지일 때만 남긴다(거주지 · 위치 불변, 직접 스카웃 · 부모 소속 경로 불변).
//   localTavern(C3 가 · C3-K 가): tavern 에 atSiteOf:'hostess', 오라리오 밖 위치용 local_tavern 추가.   lostChildLocal(C4): lost_child 길드 선택지 atSiteOf:'guild' · 라키아 경비대 선택지.
//   rakia(C1 가′ · C2 가): conscript 에 notFamiliaIn:['ares'], ares_mobilization 추가.   employEnd(C6 가): retire[0][1] · career_pivot[1][2] 에 고용 종료 효과.
const P3N1_GATES = { regionFilter: true, localTavern: true, lostChildLocal: true, rakia: true, employEnd: true };
const PATRON_ABSENCE_REASONS = Object.freeze([]);     // N2-6 A6 허용 사유. 값은 미결정(부재 사건 설계 때 사용자 결정) — 비어 있으면 부재가 시작되지 않는다
// N2-2 (나): 개인 기준 active + 현재 소속의 member(연합 원정 해석 N2-2a: 같은 파밀리아일 필요 없음, 원정 상태는 만들지 않는다)
const canEnterDungeon2ii = (s = S) => deriveFalnaState(s) === 'active' && !!s.familia && (((openMembershipOf(s) || {}).role === 'member') || (SC_GATES.officer && SC_DATA.memberRoles.includes((openMembershipOf(s) || {}).role)));   // #18: 간부 · 단장도 단원(관문 꺼지면 앞 조건 그대로)
const canEnterDungeon = (s = S) => N2_GATES.dungeon ? canEnterDungeon2ii(s) : canUseFalna(s);   // 2-i 정의(= canUseFalna)는 관문을 켜기 전까지 그대로
// N2-6 A6 정상 객체 판정(own 데이터 속성 since·reason·familiaId 셋, 접근자 호출 없음)
function patronAbsenceValid(pa, s = S) {
    if (!choiceIsPlainObj(pa)) return false;
    const keys = Reflect.ownKeys(pa); if (keys.length !== 3) return false;
    const v = {};
    for (const k of ['since', 'reason', 'familiaId']) { const d = Object.getOwnPropertyDescriptor(pa, k); if (!d || !('value' in d)) return false; v[k] = d.value; }
    if (!Number.isSafeInteger(v.since) || v.since < 0 || !(Number.isSafeInteger(s.age) && v.since <= s.age)) return false;
    if (typeof v.reason !== 'string' || !v.reason || !PATRON_ABSENCE_REASONS.includes(v.reason)) return false;
    return typeof v.familiaId === 'string' && !!v.familiaId && gachaData.familias.some(f => f.id === v.familiaId);
}
// §4.2e ③ absenceOK(N2-6 (가)): null 이면 참. 정상 부재·holder 불일치·스키마 위반(undefined 포함)은 거짓(fail-closed), 진단은 S 밖
function absenceOK(s = S) {
    let pa; try { const d = Object.getOwnPropertyDescriptor(s, 'patronAbsence'); pa = d && 'value' in d ? d.value : undefined; } catch (e) { syncInvariantLog.push({ kind: 'absence_read_error' }); return false; }
    if (pa === null) return true;
    let valid; try { valid = patronAbsenceValid(pa, s); } catch (e) { valid = false; }
    if (!valid) { syncInvariantLog.push({ kind: 'absence_malformed', at: s.age }); return false; }
    if (pa.familiaId !== deriveFalnaHolder(s)) { syncInvariantLog.push({ kind: 'absence_holder_mismatch', at: s.age }); return false; }
    return false;   // 부재 중: 갱신하지 않는다(정상 동작)
}
// N2-1 (나) + N2-1b (가): 세 변환 경로가 같은 유도 상태 판정을 쓴다(§4.2c ②). resumeOK 는 넣지 않는다(유예 없음). canUpdateStatus 는 정의만 보존(N2-4)
const canConvertExcelia = (s = S) => (s.flags || []).includes('falna') && deriveFalnaState(s) === 'active' && !!s.familia && deriveFalnaHolder(s) === s.familia.id && absenceOK(s);
// N2-6 A3: 가드를 통과한 소속 전이에서 첫 소속 대입 직전에 부재를 끝낸다(S1~S5). 부재가 없으면 아무것도 하지 않는다(필드도 만들지 않음)
function endPatronAbsenceForTransition(site) {
    if (S.patronAbsence == null) return;
    const pa = S.patronAbsence, prev = S.familia ? S.familia.id : null;
    const fid = pa && typeof pa === 'object' ? pa.familiaId : undefined;
    if (fid !== prev) syncInvariantLog.push({ kind: 'absence_end_mismatch', site, at: S.age });   // A3-2 손상 상태: 종료하고 진단 1건(S 밖)
    S.patronAbsence = null;
}
// N2-6 A1(시작)·A4(귀환)·A5(중복 종료). 불변 객체로 교체한다(A2). 조건이 맞지 않으면 상태 불변 + 진단 1건(S 밖)
function applyPatronAbsence(mode, reason) {
    if (mode === 'begin') {
        const ok = deriveFalnaState() === 'active' && !!S.familia && deriveFalnaHolder() === S.familia.id && S.falnaHolder === S.familia.id && S.patronAbsence === null;
        const next = ok ? Object.freeze({ since: S.age, reason, familiaId: S.familia.id }) : null;
        if (!ok || !patronAbsenceValid(next)) { syncInvariantLog.push({ kind: 'absence_begin_rejected', at: S.age }); return false; }
        S.patronAbsence = next; return true;
    }
    if (mode === 'end') {
        if (S.patronAbsence === null) return false;   // A5: 아무것도 하지 않는다
        const pa = S.patronAbsence;
        if (patronAbsenceValid(pa) && S.familia && pa.familiaId === S.familia.id && deriveFalnaHolder() === S.familia.id) { S.patronAbsence = null; return true; }
        syncInvariantLog.push({ kind: 'absence_end_rejected', at: S.age }); return false;
    }
    syncInvariantLog.push({ kind: 'absence_unknown_mode', at: S.age }); return false;
}
const combatClassOf = (s = S) => JOB_ROLE_CLASS[s.job] || null;

// ── 동기화 범위(설계 §2.8 d-1). apply·checkFalna·rollFamilia 만 범위를 연다. ──
function pushFalnaTransition(rec) { S.falnaTransitions ||= []; S.falnaTransitions.push({ age: S.age, ...rec }); }
function updateConversionPending(from, to, dropped, eventId, fromFamiliaId) {
    if (to === 'active') S.conversionPending = null;
    else if (from === 'active' && to === 'unbound') S.conversionPending = { since: S.age, fromFamiliaId, reason: 'left' };
    else if (to === 'sealed' && from !== 'sealed' && dropped) S.conversionPending = { since: S.age, fromFamiliaId, reason: eventId === 'god_gone' ? 'god_returned' : 'sealed_other' };
}
function lastClosedFamiliaId() { const h = (S.familiaHistory || []).filter(m => m.leftAt != null); return h.length ? h[h.length - 1].familiaId : null; }
// 예외로 남은 기준값(또는 비정상 normal 기준값)과 지금 상태를 비교해 복구 전이를 남긴다.
function recoverFromBaseline(b, token, cause) {
    const to = deriveFalnaState(), holderTo = deriveFalnaHolder();
    if (to !== b.state || holderTo !== b.holder) {
        pushFalnaTransition({ from: b.state, to, holderFrom: b.holder, holderTo, cause, eventId: b.eventId, fromFamiliaId: b.openFamiliaId,
            originalEventId: b.eventId, originalScopeKind: b.scopeKind, originalFxKeys: b.fxKeys, originalAt: b.at, recoveredAt: S.age,
            recoveredAtScopeKind: token ? token.kind : 'endLife', recoveredAtEventId: S.currentEventId ?? null });
        updateConversionPending(b.state, to, (b.fxKeys || []).includes('dropFamilia'), b.eventId, b.openFamiliaId);
    }
    S.falnaState = to; S.falnaHolder = holderTo;
}
function openScopeBaseline(token, fx) {
    const b = S.syncBaseline;
    if (b && b.status === 'normal') { syncInvariantLog.push({ kind: 'stale_normal_baseline', at: S.age, scopeKind: token.kind }); recoverFromBaseline(b, token, 'recovered_after_exception'); }
    else if (b && b.status === 'pending_after_exception') recoverFromBaseline(b, token, 'recovered_after_exception');
    else if (S.falnaState !== deriveFalnaState() || (S.falnaHolder ?? null) !== deriveFalnaHolder()) syncInvariantLog.push({ kind: 'stored_state_mismatch', at: S.age, scopeKind: token.kind });
    S.syncBaseline = { status: 'normal', state: deriveFalnaState(), holder: deriveFalnaHolder(), openFamiliaId: S.familia ? S.familia.id : null,
        flag: S.flags.includes('falna'), scopeKind: token.kind, eventId: S.currentEventId ?? null, fxKeys: fx && typeof fx === 'object' ? Object.keys(fx) : [], at: S.age };
}
function classifyFalnaCause(b, to, kind, fx) {
    if (kind === 'checkFalna') return to === 'active' ? 'grant' : 'unclassified';
    if (fx && typeof fx === 'object' && (fx.falnaAccept || fx.falnaRequest) && to === 'active') return 'grant';   // F1D4A P-8: 결정 카드로 받은 팔나도 수여(grant)로 분류(기록 전용)
    if (b.state === 'none' && to === 'active') return 'grant';
    const f = fx && typeof fx === 'object' ? fx : {};
    const dropped = !!f.dropFamilia, clearsFalna = Array.isArray(f.clearFlags) && f.clearFlags.includes('falna');
    if (b.state === 'active' && to === 'unbound' && dropped && !clearsFalna) return 'drop_familia';
    if (to === 'sealed' && dropped && clearsFalna) return 'leave_and_seal';
    if (to === 'sealed' && !dropped && clearsFalna) return 'clear_falna_only';
    if (b.state === 'active' && to === 'active' && f.familia === 'rebind') return 'legacy_auto_convert';
    const joins = f.familia === 'roll' || f.familia === 'rebind' || !!f.recruit;   // 2b-b: fx.recruit 는 기존 fx.familia:'roll' 입단 경로를 대체(분류 동일)
    if (b.state === 'unbound' && to === 'active' && joins) return 'legacy_rejoin';
    if (b.state === 'sealed' && to === 'active' && joins) return 'legacy_sealed_join';
    return 'unclassified';
}
// 가장 바깥 범위의 정상 종료 지점(설계 §2.8 d-1 ③). 안쪽 범위·이미 동기화된 범위는 아무것도 하지 않는다.
function syncAtScopeEnd(token, fx) {
    if (!token.outermost || token.synced) return;
    token.synced = true;
    const b = S.syncBaseline;
    if (!b) { syncInvariantLog.push({ kind: 'missing_baseline_at_sync', at: S.age, scopeKind: token.kind }); return; }
    const to = deriveFalnaState(), holderTo = deriveFalnaHolder();
    const midPre = token.obs && token.obs.length ? conversionClock() : null;   // D-9 F-1: 중간 관찰을 넣은 시계(범위 닫기 전)
    if (to !== b.state || holderTo !== b.holder) {
        let cause = classifyFalnaCause(b, to, token.kind, fx);
        let fromFamiliaId = b.openFamiliaId;
        if (b.state === 'active' && fromFamiliaId == null) { fromFamiliaId = lastClosedFamiliaId(); cause += '_recovered'; }
        pushFalnaTransition({ from: b.state, to, holderFrom: b.holder, holderTo, cause, eventId: b.eventId, scopeKind: token.kind, fromFamiliaId });
        const f = fx && typeof fx === 'object' ? fx : {};
        updateConversionPending(b.state, to, !!f.dropFamilia, b.eventId, fromFamiliaId);
    }
    S.falnaState = to; S.falnaHolder = holderTo; S.syncBaseline = null;
    // D-9 F-1: 범위 끝 기록은 시작 · 끝 상태 차이 1건뿐이다. 중간 개종이 기록에서 사라지면(시계 · 마지막 보유 신이 달라지면) 하네스 불변식 실패로 드러낸다.
    //          상태 · 기록은 바꾸지 않는다(기록 모델 변경 없음). 현재 사건 데이터에서는 도달하지 않는다(시험 CY-F1 · 48k).
    if (midPre) { const post = conversionClock();
        if (post.lastAge !== midPre.lastAge || post.lastHolder !== midPre.lastHolder) syncInvariantLog.push({ kind: 'conversion_1y_mid_lost', at: S.age, scopeKind: token.kind, eventId: b.eventId, pre: { ...midPre }, post: { ...post } }); }
}
function endScope(token) {
    syncDepth--;
    if (syncDepth < 0) syncInvariantLog.push({ kind: 'sync_depth_negative', value: syncDepth });
    if (token.outermost && !token.synced && S && S.syncBaseline) S.syncBaseline.status = 'pending_after_exception';
}
function withScope(kind, fx, body) {
    const token = { kind, outermost: syncDepth === 0, synced: false };
    syncDepth++;
    if (token.outermost) { token.obs = []; syncOuterToken = token; }
    try {
        if (token.outermost) openScopeBaseline(token, fx);
        else syncObserveMid();   // D-9 F-1: 안쪽 범위 시작 시점 관찰(읽기만)
        const r = body(token);
        if (token.outermost && !token.synced) syncAtScopeEnd(token, fx);
        else if (!token.outermost) syncObserveMid();   // D-9 F-1: 안쪽 범위 정상 종료 시점 관찰(읽기만)
        return r;
    } finally { endScope(token); if (token.outermost && syncOuterToken === token) syncOuterToken = null; }
}
// D-9 F-1(ChatGPT 1차 QA D-9 F-1): 열린 범위 안의 중간 상태를 토큰(S 밖)에 남긴다. 상태 · holder 가 직전 관찰(없으면 범위 기준값)과 다를 때만 1건.
// trIndex = 관찰 시점의 전이 기록 길이(범위 안에서 스스로 기록하는 전이 — completeConversion 등 — 와의 순서를 맞추는 데 쓴다). S 변경 0 · 난수 0.
function syncObserveMid() {
    const t = syncOuterToken, b = S && S.syncBaseline;
    if (!t || !b || b.status !== 'normal') return;
    const st = deriveFalnaState(), h = deriveFalnaHolder(), prev = t.obs.length ? t.obs[t.obs.length - 1] : { state: b.state, holder: b.holder };
    if (st !== prev.state || h !== prev.holder) t.obs.push({ age: S.age, state: st, holder: h, trIndex: (S.falnaTransitions || []).length });
}

// ── F1D4A D-9 개종 1년 규칙(설계 D-CONVERSION_1Y r3 §7 · §8, 사용자 결정 C1Y-1·2·3·5·6 가, R3-1 ~ R3-6 가, 2026-12-02). ──
// 근거 등급: 개종 뒤 최소 1년 재개종 불가 = 원작(사용자 제시 U-2r, 본편 6권). 같은 나이 해 판정 · 카드 보류 · 문구 = 게임 고유.
// godReturn: 신의 송환 뒤 재수여(P-1) 처리(C1Y-4). 사용자 결정 C1Y-4 나(2026-12-02, DECISION_LOG v45) = 'exempt_clock'(P-1 자체는 1년 제한의 예외 · 시계는 갱신 → P-1 뒤 1년 안 다른 개종은 막힌다).
//   이전 구현값 'exempt_no_clock'(C1Y-4 가, R3-4 가 임시값) · 'same'(C1Y-4 다)은 시험에서만 바꾼다. 근거 등급: 게임 고유 규칙(원작 미확인).
const CONVERSION_1Y = { godReturn: 'exempt_clock' };
// 전이 기록에서 마지막 개종 성공의 실제 나이(S.age)와 마지막 보유 신을 계산한다(S 읽기만, 난수 0, 새 필드 없음 — C1Y-6 가).
function conversionClock(s = S) {
    let prevHolder = null, last = null;
    // D-9 F-1: 열린 범위 안 중간 관찰(토큰, S 밖). 관찰 시점의 전이 기록 위치(trIndex) 순서대로 끼워 넣는다. 현재 S 의 열린 정상 범위에서만 쓴다.
    const b = s.syncBaseline, open = b && b.status === 'normal';
    const obs = open && s === S && syncOuterToken && syncOuterToken.obs ? syncOuterToken.obs : [];
    let oi = 0;
    const takeObs = upTo => { for (; oi < obs.length && obs[oi].trIndex <= upTo; oi++) { const o = obs[oi];
        if (o.state !== 'active' || o.holder == null) continue;
        if (prevHolder != null && o.holder !== prevHolder) last = o.age;   // 범위 안 holder 변경 = 개종(P-1 은 completeConversion 이 스스로 기록하므로 여기 오지 않는다)
        prevHolder = o.holder; } };
    const trs = s.falnaTransitions || [];
    for (let i = 0; i < trs.length; i++) {
        takeObs(i);
        const r = trs[i];
        if (!r || r.cause === 'rejected' || r.to !== 'active') continue;
        const isConv = ['unbound', 'sealed', 'active'].includes(r.from) && prevHolder != null && r.holderTo != null && r.holderTo !== prevHolder;   // 최초 수여 · 같은 신 복귀(R3-3)는 개종 아님
        const p1 = r.cause === 'regrant' && r.reason === 'god_returned';
        if (isConv && !(p1 && CONVERSION_1Y.godReturn === 'exempt_no_clock')) last = r.age;
        if (r.holderTo != null) prevHolder = r.holderTo;
    }
    takeObs(Infinity);
    // 열린 동기화 범위 안의 변화는 범위가 닫힐 때 기록된다(syncAtScopeEnd). 같은 범위 안에서 이미 일어난 개종도 시계에 넣는다(읽기만).
    if (open) {
        const to = deriveFalnaState(s), h = deriveFalnaHolder(s);
        if (to === 'active' && h != null && (to !== b.state || h !== b.holder)) {
            if (b.state !== 'none' && prevHolder != null && h !== prevHolder) last = s.age;
            prevHolder = h;
        }
    }
    return { lastAge: last, lastHolder: prevHolder };
}
const lastConversionAge = (s = S) => conversionClock(s).lastAge;
function conversionBlocked(s = S) { const L = lastConversionAge(s); return L != null && Number.isFinite(s.age) && s.age - L < 1; }   // C1Y-3 가: 실제 나이만
// P-3: 지금 소속 신에게 팔나를 받으면 개종이 되는가(sealed 이고 소속 신 ≠ 마지막 보유 신). none(최초 수여)은 대상 아님.
function grantWouldConvert(s = S) { if (deriveFalnaState(s) !== 'sealed' || !s.familia) return false; const h = conversionClock(s).lastHolder; return h != null && h !== s.familia.id; }
const falnaGrantBlocked = (s = S) => grantWouldConvert(s) && conversionBlocked(s);
// 1년 규칙 거부 기록 + 연표 1줄. 같은 나이 · 같은 via 는 한 번만(QA r3 참고 1: 같은 해 중복 기록 없음).
const CONVERSION_1Y_TEXT = {
    rejoin: '개종한 지 아직 1년이 지나지 않아, 다른 신의 권속이 될 수 없었다.',
    falna_offer: '새 주신은 개종 뒤 1년이 지나야 팔나를 새길 수 있다며 때를 기다리자고 했다.',
    god_return: '개종한 지 1년이 지나지 않아 새 주신의 팔나를 받지 못하고 봉인된 채 남았다.'
};
function noteConversion1yRejected(via, extra) {
    const dup = (S.falnaTransitions || []).some(r => r && r.cause === 'rejected' && r.reason === 'conversion_1y' && r.via === via && r.age === S.age);
    if (dup) return false;
    pushFalnaTransition({ from: deriveFalnaState(), to: 'active', holderFrom: deriveFalnaHolder(), holderTo: deriveFalnaHolder(), cause: 'rejected', reason: 'conversion_1y', via, eventId: S.currentEventId ?? null, ...(extra || {}) });
    say(CONVERSION_1Y_TEXT[via === 'rebind' ? 'rejoin' : via], 'result');
    return true;
}
// 수여 카드를 지금 띄울 수 있는가: falnaOfferValid() 이고 1년 규칙에 막히지 않음. 막히면 표지를 지우지 않고(R3-2 가 카드 보류) 거부 기록 1건.
function falnaOfferReady() {
    if (!falnaOfferValid()) return false;
    if (falnaGrantBlocked()) { noteConversion1yRejected('falna_offer'); return false; }
    return true;
}
// 모드 판정의 1년 규칙 거부 사유(읽기만). 기본 가드를 통과한 경우에만 'conversion_1y' 를 돌려준다.
function rollModeBlockReason(mode) {
    if ((mode === 'legacy_rejoin' || mode === 'legacy_rebind') && rollModeBaseAllowed(mode) && conversionBlocked()) return 'conversion_1y';
    return null;
}

// ── 입단 호출 모드(설계 §2.3.2). 모드는 인자로만 쓰고 S·게임 데이터에 저장하지 않는다(Q18). ──
function rollModeAllowed(mode) { return rollModeBaseAllowed(mode) && rollModeBlockReason(mode) === null; }   // D-9 §8.1 · §8.3: P-2 · P-4 는 난수 전 1년 검사
function rollModeBaseAllowed(mode) {
    const st = deriveFalnaState(), cp = S.conversionPending ?? null;
    const noOpen = !S.familia && !openMembershipOf();   // legacy_rejoin 전용: 열린 소속 이력이 남은 오염 unbound 거부(M4)
    if (mode === 'initial_join') return st === 'none' && cp === null && !S.familia;   // 설계 §2.3.2 그대로(열린 이력 검사 없음 — r1 단위 테스트의 오염 상태 입단 보존)
    if (mode === 'legacy_rejoin') return st === 'unbound' && S.flags.includes('falna') && noOpen && !!cp && cp.reason === 'left';
    if (mode === 'legacy_rebind') return true;      // 2-i: 가드 없음(현행 'roll' 과 같은 동작). active-only 가드는 2-ii
    // 2-i 결과 보존(Q20 승인 D-2): 입단 3종의 sealed 차단(D-1)은 2-ii 로 이동했고, sealed 의 'roll' 은 현행처럼 가드 없이 처리한다. 2-ii 에서 거부로 전환.
    if (mode === 'legacy_sealed_join') return true;
    if (mode === 'newborn_control') return S.age === 0 && st === 'none' && !!NEWBORN_MEMBERSHIP;
    return false;
}
const rollModeFor = fxFamilia => {
    if (fxFamilia === 'rebind') return 'legacy_rebind';
    const st = deriveFalnaState();
    return st === 'unbound' ? 'legacy_rejoin' : st === 'sealed' ? 'legacy_sealed_join' : 'initial_join';
};

// ── 전이 함수(설계 §2.3·§2.3.1). 2-i 에서는 정의·단위 테스트만 하고 게임 흐름에서 호출하지 않는다. ──
function rejectFalnaTransition(to, why) { pushFalnaTransition({ from: S.falnaState, to, holderFrom: S.falnaHolder ?? null, holderTo: S.falnaHolder ?? null, cause: 'rejected', reason: why, eventId: S.currentEventId ?? null }); return false; }
function falnaTransitionAllowed(from, to) { return !(FALNA_FORBIDDEN[from] || []).includes(to); }
function leaveFamilia() {
    if (haltedEntry('leaveFamilia')) return;   // H3 정지 가드
     // 명시적 탈퇴: active → unbound (2-ii 에서 연결)
    if (!S.familia) return false;   // 무소속이면 무변화(T3b)
    const from = S.falnaState, fromFamiliaId = S.familia.id;
    if (from === 'active' && !falnaTransitionAllowed(from, 'unbound')) return rejectFalnaTransition('unbound', 'forbidden');
    endPatronAbsenceForTransition('leaveFamilia');   // A3 S5(게임 흐름 미연결, Q5)
    closeMembership('left'); S.familia = null; S.falnaAt = null; S.familiaAt = null; S.falnaOfferPending = null;   // F1D4A P-8 QA r1 실행 시험 4: 소속이 끝나면 수여 대기 표지도 바로 지운다(오래된 표지 방지)
    if (from === 'active') S.statusResumeAge = null;   // RA-3
    const to = deriveFalnaState();
    if (to !== from || S.falnaHolder != null) {
        pushFalnaTransition({ from, to, holderFrom: S.falnaHolder ?? null, holderTo: null, cause: 'leave', eventId: S.currentEventId ?? null, fromFamiliaId });
        if (to === 'unbound') S.conversionPending = { since: S.age, fromFamiliaId, reason: 'left' };
    }
    S.falnaState = to; S.falnaHolder = null;
    return true;
}
function sealByGodReturn() {
    if (haltedEntry('sealByGodReturn')) return;   // H3 정지 가드
     // 신의 송환: active → sealed, 레벨·능력치 보존, 직업 불변 (2-ii 에서 연결)
    if (S.falnaState !== 'active' || !S.familia) return rejectFalnaTransition('sealed', 'not_active_member');
    const fromFamiliaId = S.familia.id, holderFrom = S.falnaHolder;
    endPatronAbsenceForTransition('sealByGodReturn');   // A3 S2
    closeMembership('god_returned'); S.familia = null; S.falnaAt = null; S.familiaAt = null; S.falnaOfferPending = null;   // F1D4A P-8 QA r1 실행 시험 4: 소속이 끝나면 수여 대기 표지도 바로 지운다(오래된 표지 방지)
    S.flags = S.flags.filter(f => f !== 'falna');
    pushFalnaTransition({ from: 'active', to: 'sealed', holderFrom, holderTo: null, cause: 'god_returned', eventId: S.currentEventId ?? null, fromFamiliaId });
    S.falnaState = 'sealed'; S.falnaHolder = null; S.conversionPending = { since: S.age, fromFamiliaId, reason: 'god_returned' };
    S.statusResumeAge = null;   // RA-3: active 에서 나가는 전이
    return true;
}
// 후보 파밀리아 선택만(입단 기록·직업·falnaAt·checkFalna 없음). rollFamilia 와 같은 가중치·같은 난수 소비.
// 2b-a: opts.exclude(파밀리아 id 목록)는 후보에서 뺀다(송환된 주신의 파밀리아, 사용자 결정 2026-11-07). 기존 호출(인자 없음)은 동작 불변.
function pickFamiliaCandidate(forcedId, opts) {
    const exclude = (opts && Array.isArray(opts.exclude)) ? opts.exclude : [];
    const pool = gachaData.familias.filter(f => f.id !== 'civilian' && !exclude.includes(f.id)).map(f => {
        const bias = (FAMILIA_BIAS[S.origin.id] || {})[f.id] || 1;
        const parentBias = (S.parentFamilia && S.parentFamilia.id === f.id) ? PARENT_FAMILIA_BIAS : 1;   // 부모 소속 파밀리아 추천(임의 가중치)
        return { ...f, w: f.weight * bias * parentBias * pt3cTalentMul(f.id) };   // PT3-C talentFit: 관문 꺼짐 = 1
    });
    return forcedId ? pool.find(f => f.id === forcedId) : getRandomItemByWeight(pool, 'w');
}
// ── 2b-b(v1.7.8-2bb): 일반 지원 → 심사 → 결과(accepted/rejected)·재지원 쿨다운·직접 스카웃 ─────────────────
// 난수: 후보 선택(pickFamiliaCandidate)·falnaAt 은 기존 주 RNG 그대로(U-2b-2 a). 심사는 파생 RNG(주 RNG 비소비).
// 합격 경로의 주 RNG 소비 = 기존 rollFamilia 와 같음(후보 1회 + falnaAt). 거절 시 falnaAt 소비만 빠진다.
function recruitRng(attempt) {
    return GameCore.Recruit.createDerivedRng(GameCore.Lineage.fnv(S.lineageSeed >>> 0, 'recruit:' + S.age + ':' + attempt));
}
function recruitExcludedFamilias() {   // 거절한 파밀리아는 sameFamiliaRetryYears 동안 후보에서 뺀다
    const T = GameCore.Recruit.RECRUIT_TUNING;
    return (S.application.history || []).filter(h => !h.direct && h.outcome === 'rejected' && S.age - h.at < T.sameFamiliaRetryYears).map(h => h.familiaId);
}
// P3/N1 C9 가(관문 regionFilter): 본거지(FAMILIA_HOME)가 오라리오가 아닌 지역으로 정해진 파밀리아는 현재 위치(S.location.regionId)가 그 본거지일 때만 일반 지원 후보에 남긴다.
// 본거지 null(astraea) · FAMILIA_HOME 에 없는 id 는 제한하지 않는다. 읽기만 한다(거주지 · 위치 불변). 관문이 꺼져 있으면 빈 목록.
function recruitHomeExcluded() {
    if (!P3N1_GATES.regionFilter) return [];
    const here = S.location ? S.location.regionId : null;
    return gachaData.familias.filter(f => Object.prototype.hasOwnProperty.call(FAMILIA_HOME, f.id) && FAMILIA_HOME[f.id] && FAMILIA_HOME[f.id] !== 'orario' && FAMILIA_HOME[f.id] !== here).map(f => f.id);
}
function recruitBlockReason() {
    const T = GameCore.Recruit.RECRUIT_TUNING, gen = (S.application.history || []).filter(h => !h.direct);
    if (gen.length >= T.lifetimeApplicationCap) return 'lifetime_cap';
    const lastRej = gen.filter(h => h.outcome === 'rejected').pop();
    if (lastRej && S.age - lastRej.at < T.rejectCooldownYears) return 'cooldown';
    return null;
}
function applyRecruit(spec) {
    if (haltedEntry('applyRecruit')) return;   // H3 정지 가드
    const R = GameCore.Recruit, route = spec && spec.route;
    if (!R.ROUTES.includes(route)) { syncInvariantLog.push({ kind: 'recruit_unknown_route', value: route, eventId: S.currentEventId ?? null }); return false; }
    S.application ||= R.newApplicationState();
    const mode = rollModeFor('roll');
    // 직접 경로(scout): 신청 상태를 만들지 않는다. 기존 rollFamilia 와 같은 동작·난수.
    if (R.DIRECT_ROUTES.includes(route)) {
        const before = (S.familiaHistory || []).length;
        rollFamilia(undefined, mode);
        if ((S.familiaHistory || []).length > before && S.familia) S.application.history.push({ route, at: S.age, attempt: null, familiaId: S.familia.id, outcome: 'accepted', direct: true });
        return true;
    }
    // 2-i 가드에 걸리는 상태면 기존 거부 기록 경로를 그대로 탄다(난수 0, 지원 기록 없음).
    if (!rollModeAllowed(mode)) return rollFamilia(undefined, mode);
    const blocked = recruitBlockReason();
    if (blocked) {
        (S.application.blocked ||= []).push({ route, at: S.age, reason: blocked });
        say(blocked === 'cooldown' ? '얼마 전 거절당한 기억 때문에 이번에는 지원하지 못했다.' : '더는 파밀리아의 문을 두드릴 기력이 남지 않았다.', 'result');
        if (spec.followup) createFollowup(spec.followup, { route, reason: blocked });   // F-1(C23·C27): 자동 대체 효과 없음. 생존 확인 뒤 후속 선택으로 이어진다
        return false;
    }
    const attempt = (S.application.attemptSeq || 0) + 1; S.application.attemptSeq = attempt;
    const cand = pickFamiliaCandidate(undefined, { exclude: recruitExcludedFamilias().concat(recruitHomeExcluded()) });   // 주 RNG 1회(기존 후보 선택). P3/N1 C9: 관문이 꺼져 있으면 추가 제외 0
    if (!cand) throw new Error('recruit: empty candidate pool');
    S.application.current = { route, at: S.age, attempt, familiaId: cand.id };
    const ev = R.evaluateApplication({ route, raceId: S.race && S.race.id, talentId: S.talent && S.talent.id, power: S.power,
        familiaAdv: !!(MODS.familias[cand.id] || {}).adv, familiaWeight: cand.weight }, recruitRng(attempt));
    S.application.history.push({ route, at: S.age, attempt, familiaId: cand.id, outcome: ev.outcome, p: ev.p });
    S.application.current = null;
    if (ev.outcome === 'accepted') {
        { const okText = recruitOkText(spec, cand.id); if (okText) say(okText, 'result'); }   // P3/N1 묶음 1 C9-문구: 던전 문구는 오라리오 본거지 모험 파밀리아에만
        rollFamilia(cand.id, mode);   // forcedId: 추가 후보 난수 없음 → falnaAt 주 RNG 는 기존과 같음
        return true;
    }
    // T-1: 거절 문구에 {familia} 치환자가 있으면 파밀리아 이름으로 바꾸고 접미사를 붙이지 않는다(이름 1회). 치환자가 없으면 기존 접미사를 유지한다.
    { const failText = spec.failText || '받아 주는 신을 찾지 못했다.';
      say(failText.includes('{familia}') ? failText.split('{familia}').join(cand.label) : failText + ` (${cand.label} 심사 탈락)`, 'result'); }
    if (spec.followup) createFollowup(spec.followup, { route, reason: 'rejected' });      // F-1(C23·C27)
    return false;
}
// P3/N1 묶음 1 C9-문구(사용자 승인 2026-12-03, DECISION_LOG v49). 표시 문구만 고른다(상태 · 난수 불변).
// okTextNoDungeon 이 있는 지원 경로에서, 합격한 파밀리아가 오라리오 본거지(FAMILIA_HOME)이면서 모험 파밀리아(MODS adv)일 때만 던전 문구(okText)를 쓴다.
function recruitOkText(spec, famId) {
    if (!spec) return null;
    if (!spec.okTextNoDungeon) return spec.okText || null;
    const home = Object.prototype.hasOwnProperty.call(FAMILIA_HOME, famId) ? FAMILIA_HOME[famId] : null;
    return (home === 'orario' && (MODS.familias[famId] || {}).adv) ? spec.okText : spec.okTextNoDungeon;
}
// P3/N1 C6 가: 선택지의 고용 종료 효과. 고용처가 있을 때만 연표 1줄을 남기고 고용처를 지운다(직업 · 팔나 · 소속 · 가족 · 연애 불변, setJob 일괄 해제 아님).
function leaveEmployerByChoice() {
    if (!S.employer) return false;
    const text = `${S.employer.label}의 일을 그만두었다.`;
    S.logHistory.push({ age: S.age, type: 'job', kind: 'employer_quit', text });
    S.employer = null;
    sayDomOnly(text, 'result');   // 연표는 위 1줄만(say 는 logHistory 에 한 번 더 남기므로 쓰지 않는다 — 기존 고용처 퇴직 경로와 같은 방식)
    return true;
}
// P3/N1 묶음 2 ~ 4 데이터 반영(관문을 켤 때만). 같은 실행에서 두 번 반영하지 않는다. 데이터는 events.js P3N1_DATA(깊은 복사해서 넣는다).
let p3n1Applied = false;
// 깊은 복사: 배열 · 일반 객체 · 원시값만. 이 스크립트 영역의 [] · {} 로 새로 만든다(JSON.parse 는 하네스가 다른 영역의 JSON 을 넘기면 프로토타입이 달라져 사건 조건 형식 검사(LUCK-15)에 걸린다).
function p3n1Copy(v) { if (Array.isArray(v)) { const a = []; for (const x of v) a.push(p3n1Copy(x)); return a; } if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = p3n1Copy(v[k]); return o; } return v; }
function applyP3N1Gates(G = P3N1_GATES) {
    if (p3n1Applied) return false;
    p3n1Applied = true;
    const D = P3N1_DATA, copy = p3n1Copy, ev = id => { const e = EVENTS.find(x => x.id === id); if (!e) throw new Error('P3N1: 사건 없음 ' + id); return e; };
    if (G.localTavern) {
        const t = ev('tavern');
        t.cond.atSiteOf = 'hostess';
        const i = EVENTS.indexOf(t);
        EVENTS.splice(i + 1, 0, { id: 'local_tavern', w: t.w, cond: { age: copy(t.cond.age), locationIn: copy(D.localTavernRegions) }, text: D.localTavernText, choices: copy(t.choices) });
        EVENT_AREA.local_tavern = copy(EVENT_AREA.tavern);
    }
    if (G.lostChildLocal) {
        const l = ev('lost_child');
        l.choices[0].cond = { atSiteOf: 'guild' };
        l.choices.push(copy(D.lostChildGuard));
    }
    if (G.rakia) {
        const c = ev('conscript');
        c.cond.notFamiliaIn = ['ares'];
        const i = EVENTS.indexOf(ev('soldier_patrol'));
        EVENTS.splice(i + 1, 0, copy(D.aresMobilization));
        EVENT_AREA.ares_mobilization = copy(EVENT_AREA.soldier_patrol);
    }
    if (G.employEnd) for (const [id, k] of D.employEndTargets) ev(id).choices[k].fx.leaveEmployer = true;
    return true;
}
if (Object.values(P3N1_GATES).some(Boolean)) applyP3N1Gates();
// ── C8 2단계(설계 C8_FACILITY_DESIGN_r1 §5-2): 결과가 바뀌는 관문. 활성화 승인 전까지 끈다. 시험 · 48k 측정 사본에서만 켠다. ──
//   familiaSites: events.js C8_DATA.familiaSiteTargets 의 사건(듀얼 포션 · 깡총이 · 드롭 무기)에 atFamiliaSiteOf 를 붙인다(현재 위치에 그 파밀리아 시설이 있을 때만).
const C8_GATES = { familiaSites: true };   // 2026-12-05 사용자 승인(결정 카드 "ChatGPT 통과 뒤 켜기(G-04 함께)", ChatGPT 1차 통과 2026-12-05)으로 켬. 되돌리려면 false
let c8Applied = false;
function applyC8Gates(G = C8_GATES) {
    if (c8Applied) return false;
    c8Applied = true;
    if (G.familiaSites) for (const [id, fam] of C8_DATA.familiaSiteTargets) {
        const e = EVENTS.find(x => x.id === id);
        if (!e) throw new Error('C8: 사건 없음 ' + id);
        if (!Object.prototype.hasOwnProperty.call(FAMILIA_SITES, fam)) throw new Error('C8: 시설 없는 파밀리아 ' + fam);
        e.cond.atFamiliaSiteOf = fam;
    }
    return true;
}
if (Object.values(C8_GATES).some(Boolean)) applyC8Gates();
// F1-d4a 퇴직금 고정액(C31). **액수는 사용자 미결** — 숫자가 정해지기 전에는 null 로 두고 지급하지 않는다(임의 금액 금지).
const SEVERANCE_AMOUNT = null;
// ── F1D4A P4(F-A2, D-REGION §8.5.2~§8.5.4): 오라리오 소재 파밀리아 입단 성공 직후의 이주 선택. ──
// 입단 성공 끝(rollFamiliaBody·completeConversion)에서 표시만 남기고(상태 효과 없음), chooseBody 의 후속 선택 단계에서 'relocate' 후속 선택으로 바꾼다.
// 신생아 대조군(newborn_control)은 선택 문맥이 없으므로 표시를 만들지 않는다.
function noteFamiliaJoined(famId, path) {
    if (haltedEntry('noteFamiliaJoined')) return;   // 정지 가드
    if (path === 'newborn_control') return false;
    if (!Object.prototype.hasOwnProperty.call(FAMILIA_HOME, famId) || FAMILIA_HOME[famId] !== 'orario') return false;
    const locO = !!(S.location && S.location.regionId === 'orario'), resO = !!(S.residence && S.residence.regionId === 'orario');
    if (locO && resO) return false;   // 위치·거주지 둘 다 오라리오면 생략
    S.pendingRelocationOffer = { familiaId: famId, path: String(path), at: S.age };
    return true;
}
// 선택지 문구·프롬프트(B2 (가) 사용자 결정). 자동 진행은 이 종류만 무작위 1:1(B1 (가), R2-relocate). 수동 선택은 난수 0.
FOLLOWUP_KINDS.relocate = {
    prompt(S, p) {
        const id = p && p.context ? p.context.familiaId : null;
        const fam = gachaData.familias.find(f => f.id === id);
        return `${fam ? fam.label : '파밀리아'}의 본거지는 오라리오에 있다. 거처를 옮길까?`;
    },
    options() { return [{ id: 'relocate', label: '오라리오로 이주한다' }, { id: 'stay', label: '지금 지역에 머문다', stay: true }]; },
    resolve(S, optionId) {
        if (optionId === 'relocate') {
            // 필요한 쪽만 바꾼다(이미 오라리오인 쪽은 moveResidence·moveLocation 이 이력 무변화로 false). origin·직업·소속·팔나·고용처·가족·연애 불변.
            const movedR = moveResidence('orario', 'relocation');
            const movedL = moveLocation('orario', 'relocation');
            if (movedR || movedL) say('오라리오로 거처를 옮겼다.', 'result');
            return;
        }
        if (optionId !== 'stay') throw new Error('relocate: 알 수 없는 선택 ' + optionId);   // stay: 상태 불변
    }
};
// ── F-1 후속 선택(일반 지원 거절·차단 뒤): 선택지 C25 + S-1. 자동 진행은 항상 stay(C21·C24). 선택지 노출은 C20(이미 서포터면 숨김). ──
FOLLOWUP_KINDS.recruit_after_fail = {
    prompt: '앞으로 어떻게 지낼까?',
    options(S) {
        const list = [];
        if (S.job !== 'supporter') {
            const label = S.employer ? '현재 고용처를 그만두고 서포터로 전직한다'
                : S.job === 'retired' ? '은퇴 생활을 접고 서포터 일을 시작한다'
                : S.job === 'child' ? '서포터 일을 시작한다'
                : '현재 직업을 그만두고 서포터로 전직한다';
            list.push({ id: 'supporter', label });
        }
        list.push({ id: 'stay', label: '지금 생활을 이어간다', stay: true });
        return list;
    },
    resolve(S, optionId) {
        if (optionId === 'stay') return;                 // C29: 아무 상태도 바꾸지 않는다
        if (optionId !== 'supporter') throw new Error('recruit_after_fail: 알 수 없는 선택 ' + optionId);
        // ① J-4 판정 스냅숏: 전직 전의 직업·근속으로 고정한다. 이후 단계에서 다시 계산하지 않는다(setJob 뒤에는 근속이 0 이 된다).
        const tenureYears = S.age - S.jobSince;
        const sev = Object.freeze({ job: S.job, jobSince: S.jobSince, age: S.age, tenureYears,
            eligible: S.job !== 'child' && S.job !== 'supporter' && S.job !== 'retired' && Number.isFinite(tenureYears) && tenureYears >= 5,
            employerId: S.employer ? S.employer.id : null, amount: SEVERANCE_AMOUNT });
        followupDiag('severance_snapshot', { sev });
        // ② 고용처 퇴직(C22 E-1): 연표 기록 1건 후 해제. setJob 은 고용처를 건드리지 않으므로 여기서만 처리한다.
        if (S.employer) {
            const text = `${S.employer.label}을(를) 그만두었다.`;
            S.logHistory.push({ age: S.age, type: 'job', kind: 'employer_quit', text });
            S.employer = null;
            sayDomOnly(text, 'result');
        }
        // ③ 주 직업 전환(C28) 후 성공 확인. 팔나·소속·application 은 건드리지 않는다(C30).
        setJob('supporter');
        if (!(S.job === 'supporter' && S.jobSince === S.age && S.flags.includes('supporter'))) throw new Error('recruit_after_fail: 서포터 전직 확인 실패');
        // ④ 퇴직금(C11·C13, 지급 방법 P2): 전직이 끝난 뒤, ①의 스냅숏으로만 판정한다. 자격이 없거나 액수가 0·미결이면 apply 를 부르지 않는다.
        if (sev.eligible) {
            if (Number.isFinite(sev.amount) && sev.amount > 0) {
                apply({ valis: sev.amount });
                const text = `${JOB_LABELS[sev.job] || sev.job}(으)로 ${sev.tenureYears}년 일한 끝에 퇴직금 ${sev.amount}발리스를 받았다.`;
                S.logHistory.push({ age: S.age, type: 'job', kind: 'severance', text });
                sayDomOnly(text, 'result');
            } else {
                followupDiag('severance_amount_undecided', { tenureYears: sev.tenureYears, job: sev.job });
            }
        }
    }
};
// 2b-a: 전이 함수가 범위 안에서 스스로 전이를 기록한 뒤, 범위 끝 동기화가 같은 변화를 다시 기록하지 않도록 기준값을 현재 상태로 맞춘다.
function rebaseSyncAfterTransition() {
    const b = S.syncBaseline;
    if (!b || b.status !== 'normal') return;
    b.state = deriveFalnaState(); b.holder = deriveFalnaHolder(); b.openFamiliaId = S.familia ? S.familia.id : null; b.flag = S.flags.includes('falna');
}
// 2b-a: god_gone 전용. mode = 'seal'(봉인만) | 'regrant'(봉인 후 재수여). 직업은 바꾸지 않는다(Q7). 난수: regrant 의 후보 선택 1회만.
function applyGodReturn(mode) {
    if (haltedEntry('applyGodReturn')) return;   // H3 정지 가드
    if (mode !== 'seal' && mode !== 'regrant') { syncInvariantLog.push({ kind: 'god_return_unknown_mode', value: mode, at: S.age }); return false; }
    if (!sealByGodReturn()) { syncInvariantLog.push({ kind: 'god_return_seal_rejected', at: S.age, eventId: S.currentEventId ?? null }); return false; }
    rebaseSyncAfterTransition();
    if (mode === 'seal') return true;
    // D-9 §8.4: C1Y-4 처리값이 'same' 일 때만 후보 선택(주 난수) 전에 검사한다. 막히면 봉인만 한 것과 같은 상태로 남는다.
    if (CONVERSION_1Y.godReturn === 'same' && conversionBlocked()) { noteConversion1yRejected('god_return'); return true; }
    const returned = (S.familiaHistory || []).filter(m => m.leftReason === 'god_returned').map(m => m.familiaId);
    const cand = pickFamiliaCandidate(undefined, { exclude: returned });
    if (!cand || !completeConversion(cand.id, 'god_returned')) { syncInvariantLog.push({ kind: 'god_return_regrant_failed', at: S.age, candidate: cand ? cand.id : null }); return false; }
    rebaseSyncAfterTransition();
    // 재수여 = 팔나 재취득: 기존 재취득 경로(checkFalna)와 같은 레벨 이력·로그를 남긴다(레벨·능력치 불변, 난수 0).
    recordLevel('falna_again', S.level, S.level);
    say(`소속이 정해졌다: ${S.familia.label} — ${S.familia.desc}`, 'result');
    say(`<b class="lv">팔나 재취득 · Lv.${S.level}</b>`, 'levelup', S.age);
    return true;
}
function completeConversion(familiaId, reason) {
    if (haltedEntry('completeConversion')) return;   // H3 정지 가드
     // 유일한 unbound/sealed → active 경로(2-ii 에서 연결)
    const from = S.falnaState;
    if (!(S.conversionPending != null && !S.familia && (from === 'unbound' || from === 'sealed'))) return rejectFalnaTransition('active', 'precondition');
    const fam = gachaData.familias.find(f => f.id === familiaId);
    if (!fam || fam.id === 'civilian') return rejectFalnaTransition('active', 'unknown_familia');
    // D-9 §8.5(R3-6 가): 늦은 지점 방어 검사. 정상 흐름에서는 도달하지 않는다 → 하네스 불변식 실패로 드러낸다. 상태 변경 0.
    { const p1Exempt = reason === 'god_returned' && CONVERSION_1Y.godReturn !== 'same', h = conversionClock().lastHolder;
      if (!p1Exempt && conversionBlocked() && h != null && h !== fam.id) { syncInvariantLog.push({ kind: 'conversion_1y_late', at: S.age, familiaId: fam.id, reason: reason || null }); return rejectFalnaTransition('active', 'conversion_1y_late'); } }
    endPatronAbsenceForTransition('completeConversion');   // A3 S3(사전 조건·목적지 검증 뒤)
    S.familia = fam; S.familiaAt = S.age;
    ensureHistory(); closeMembership('changed');
    S.nextMembershipId = (S.nextMembershipId || 1);
    S.familiaHistory.push({ id: S.nextMembershipId++, familiaId: fam.id, label: fam.label, joinedAt: S.age, leftAt: null, leftReason: null,
        falnaAt: S.age, falnaAlreadyHeld: true, viaParent: false, viaConversion: true, role: 'member' });
    if (from === 'sealed') { S.flags.push('falna'); S.falnaHistory.push({ familiaId: fam.id, at: S.age, membershipIndex: S.familiaHistory.length - 1, kind: 'regrant' }); }
    pushFalnaTransition({ from, to: 'active', holderFrom: null, holderTo: fam.id, cause: from === 'sealed' ? 'regrant' : 'convert', reason: reason || null, eventId: S.currentEventId ?? null });
    S.falnaState = 'active'; S.falnaHolder = fam.id; S.conversionPending = null; S.statusResumeAge = null;   // N2-1b (가)·변경 이력 #2: 유예 없음(이전 S.age + 1)
    if (from === 'sealed') GameCore.Growth.carryPotential(S);   // N2-3c (나): 즉시 재수여에도 이월(봉인 기간 잠재력)
    noteFamiliaJoined(fam.id, reason === 'god_returned' ? 'god_return_regrant' : String(reason || 'conversion'));   // F1D4A P4(F-A2): 입단 성공 끝(P3)
    return true;
}

// S.power는 이벤트 판정용 종합 전투력입니다. 성장 계산은 core/growth.js가 담당합니다.
function recompute() {
    if (haltedEntry('recompute')) return;   // H3 정지 가드
    // 장착 중인 무기·방어구만 전투력에 반영한다. 소모품은 사용될 때만 효과가 난다(core/items.js).
    const itemPower = GameCore.Items.equipmentPower(S);

    if (hasFalna()) {
        const abilityTotal = GameCore.Growth.getAbilityTotal(S);
        const hidden = Number.isFinite(S.hidden) ? Math.max(0, S.hidden) : 0;
        const level = Number.isFinite(S.level) ? Math.max(1, S.level) : 1;
        S.power = Math.round((abilityTotal / 5 + hidden) / 8 + (level - 1) * 20) + itemPower;
    } else {
        const potential = Number.isFinite(S.potential) ? Math.max(0, S.potential) : 0;
        S.power = Math.round(potential * 0.6) + itemPower;
    }
    if (!Number.isFinite(S.power)) S.power = 0;
}

// 레벨 표시: 팔나 전 '팔나 없음', 팔나 보유 'Lv.N', 팔나가 봉인된 뒤에는 봉인 전 레벨을 함께 표시한다.
function levelLabel() {
    if (hasFalna()) return `Lv.${S.level}`;
    if ((S.levelHistory || []).length) return `봉인(Lv.${S.level})`;
    return '팔나 없음';
}

function recordLevel(kind, from, to) {
    if (haltedEntry('recordLevel')) return;   // H3 정지 가드
    S.levelHistory ||= [];
    S.levelHistory.push({ age: S.age, kind, from, to });
    S.maxLevel = Math.max(S.maxLevel || 0, to);
}

function recordChildhood(age) {
    const rec = GameCore.Lineage.childhoodRecord(S, age);
    if (!rec) return;
    say(`<b>${rec.stage}</b> · ${rec.text}`, 'growth', age);
}
// ── F1D4A N4-4c(D-N4 r1, 사용자 결정 2026-11-30): 기질 · 재능의 징후. 모두 표시·기록만 한다(능력치·성장·판정·레벨업 공식 불변). 문구는 게임 고유 ──
const TEMPERAMENTS = Object.freeze({ curious: '호기심 많은', active: '활발한', gentle: '다정한', tenacious: '끈기 있는' });
function applyTemperament(id) {
    if (!Object.prototype.hasOwnProperty.call(TEMPERAMENTS, id) || S.temperament) { followupDiag('temperament_invalid', { id: String(id), has: !!S.temperament }); return false; }
    S.temperament = Object.freeze({ id, at: S.age });
    say(`이 무렵부터 어른들은 아이를 <b>${TEMPERAMENTS[id]}</b> 아이라고 불렀다.`, 'trait', S.age);   // 0~2세 성장 기록(growth)과 구분되는 종류
    return true;
}
// 재능의 징후(N4C-4): 선택지 없는 기록 한 줄. 나이(달력 3~11)와 문구 변형은 lineageSeed 파생 값으로 고른다(주 난수 소비 0).
const TALENT_SIGNS = Object.freeze({
    none: ['남들과 다를 것 없이 뛰놀고 넘어지며 자랐다.', '특별한 재주는 없었지만, 맡은 일은 끝까지 해내는 아이였다.'],
    dev_ability_hunter: ['동네 개들이 이상하리만치 잘 따랐다.', '숲에 들어가면 짐승이 지나간 길을 금세 알아보았다.'],
    dev_ability_craft: ['망가진 장난감을 붙들고 하루 종일 만지작거렸다.', '대장간 앞을 지날 때마다 걸음을 멈추고 불꽃을 구경했다.'],
    basic_magic: ['옛이야기 속 주문을 따라 외우는 것을 좋아했다.', '한 번 들은 긴 노랫말을 틀리지 않고 외웠다.'],
    curse: ['밤마다 알 수 없는 꿈에 시달려 자주 울었다.', '아이가 화를 내면 주변이 이상하게 조용해진다는 말을 들었다.'],
    chantless: ['말보다 손이 먼저 나가는 아이였다.', '두 가지 일을 한꺼번에 하면서도 실수가 없었다.'],
    rare_skill: ['어른들도 놀랄 만큼 위험을 먼저 알아챘다.', '한 번 본 상대의 버릇을 금방 따라 했다.'],
    liaris: ['한 번 마음먹은 것은 절대로 포기하지 않았다.', '이야기 속 영웅의 흉내를 매일같이 냈다.'] });
function talentSignAge() { return 3 + (GameCore.Lineage.fnv(S.lineageSeed >>> 0, 'talentSign:age') % 9); }   // 3~11, 주 난수 0
function recordTalentSign(age) {
    const id = S.talent && S.talent.id, list = TALENT_SIGNS[id];
    if (!list || age !== talentSignAge()) return false;
    if (S.talentSignAt != null) return false;   // QA r1 수정 2: 같은 생애에서 두 번 남기지 않는다(같은 나이 재호출 방어)
    const text = list[age < 6 ? 0 : 1];
    say(`<b>재능의 징후</b> · ${text}`, 'trait', age);   // 0~2세 성장 기록(growth)과 구분되는 종류
    S.talentSignAt = age;
    return true;
}

function renderStats() {
    b2FocusRefresh(); const ageLabel = S.phase + 2 <= S.age ? `${S.age}<small> (체감 ${S.phase})</small>` : S.age;
    $('stats').innerHTML = [['나이', ageLabel], ['체력', Math.round(S.hp)], ['레벨', levelLabel()], ['인연', S.bond], ['발리스', S.valis]]
        .map(([n, v]) => `<div>${n}<b>${v}</b></div>`).join('');
    $('abil').innerHTML = hasFalna() ? ABIL.map(([k, n]) => `<div>${n}<b>${S.abil[k]} ${rankOf(S.abil[k])}</b></div>`).join('') : '';
    $('familia').textContent = `종족: ${GameCore.Lineage.raceLabel(S)} · 직업: ${JOB_LABELS[S.job] || S.job}${(S.aspiration && S.aspiration.kind === 'adventurer' && !hasFalna()) ? '(모험자 지망 · 팔나 전)' : ''} · 소속: ${S.familia ? S.familia.label : '없음'}${S.employer ? ' · 고용처: ' + S.employer.label : ''}`;
    if (S.temperament && TEMPERAMENTS[S.temperament.id]) $('familia').textContent += ` · 기질: ${TEMPERAMENTS[S.temperament.id]}`;   // F1D4A N4-4c: 표시만
    const invStr = (S.items || []).map(id => GameCore.Items.label(S, id)).join(', ');
    if($('inventory')) $('inventory').textContent = invStr ? `소지품: ${invStr}` : '소지품: 없음';
    if ($('relations')) $('relations').textContent = describeRelations();
    ptRenderTimebar(); if (typeof u2RenderPanel === 'function') u2RenderPanel();   // PT-1: 위 시간 막대 나이(표시 전용) · U2: 상태 패널(표시 전용, 파일 끝)
}

function describeRelations() {
    const living = GameCore.Relations.getLiving(S);
    const count = sub => living.filter(r => r.subType === sub).length;
    const parts = [];
    if (count('parent')) parts.push(`부모 ${count('parent')}${S.parentFamilia ? '(' + S.parentFamilia.label + ')' : ''}`);
    if (count('sibling')) parts.push(`형제 ${count('sibling')}`);
    if (count('child')) parts.push(`자녀 ${count('child')}`);
    const partner = GameCore.Relations.getCurrentPartner(S);
    parts.push(partner ? `연인 ${partner.age}세` : '연인 없음');
    const gone = S.relations.filter(r => r && r.alive === false).length;
    if (gone) parts.push(`떠난 이 ${gone}`);
    return `가족·관계: ${parts.join(' · ')}`;
}

function convertExp() {
    if (haltedEntry('convertExp')) return;   // H3 정지 가드
    if (!hasFalna()) return false;
    if (N2_GATES.growth && !canConvertExcelia(S)) return false;   // N2-1 (나): 적립은 그대로, 변환·레벨업만 관문(활성화 승인 전 꺼짐)
    const converted = GameCore.Growth.convertExcelia(S, MODS);
    // A level-up can become available from a feat-only event after the D-rank
    // threshold was already reached. Re-check even when no new Excelia converted.
    const leveled = tryLevelUp();
    return converted || leveled;
}

// ── F1D4A D-DEVABIL 1단계(설계 r3) ────────────────────────────────────────────────────────────
// 발전 어빌리티 보유 상태는 S.devAbilities(배열 copy-on-write, 동결)·S.devAbilityHistory(append-only)에 둔다. 기본 능력치 S.abil 과 분리.
// 습득은 tryLevelUp 이 Lv.2 이상으로 올린 직후(statusUpdateAfterRankUp)에만. 최초 팔나·재취득·재수여·기록 전용 전이에서는 없음.
// 선택은 S.lineageSeed 기반 결정적 해시(메인 RNG 미사용). 진단은 전용 배열 devAbilityDiagLog(S 밖).
// U-D2(후보 자격·가중치) 미정 → 습득 비활성(devAbilityAcquisitionEnabled = false). 구조·계약만 준비하며 수치를 임의로 정하지 않는다.
// W-D1·W-D2(문안) 미승인 → DEVABIL_TEXT 는 null 이고, null 이면 연표·화면 문구를 남기지 않는다.
const devAbilityDiagLog = [];        // 발전 어빌리티 전용 진단(S 밖). lifeDigest·RNG 에 관여하지 않으며 복원 대상이 아니다.
let devAbilityAcquisitionEnabled = false;
const DEVABIL_TEXT = { acquire: name => `발전 어빌리티 【${name}】${josa(name, '이가')} 발현했다.`, rankUp: (name, from, to) => `발전 어빌리티 【${name}】의 랭크가 ${from}에서 ${to}${josa(to, '으로로')} 올랐다.` };   // W-1a DA-6(루카 승인 2026-12-05, 게임 고유 문구)
const DEVABIL_RANKS = ['I', 'H', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'S'];
const DEVABIL_HASH_TAG = 'devability-select-v1';
function devAbilityDiag(kind, data) { devAbilityDiagLog.push({ kind, at: S ? S.age : null, level: S ? S.level : null, ...(data || {}) }); }
// 정의 데이터 동결(로드 시 1회). 실행 중 정의 수정 금지 계약.
(function freezeDevAbilityDefs() {
    const defs = gachaData.devAbilities;
    if (!Array.isArray(defs)) return;
    defs.forEach(d => { if (d && typeof d === 'object') { if (d.source && typeof d.source === 'object') Object.freeze(d.source); if (d.eligibility && typeof d.eligibility === 'object') { if (Array.isArray(d.eligibility.jobs)) Object.freeze(d.eligibility.jobs); if (Array.isArray(d.eligibility.events)) Object.freeze(d.eligibility.events); if (Array.isArray(d.eligibility.flags)) Object.freeze(d.eligibility.flags); if (Array.isArray(d.eligibility.picks)) Object.freeze(d.eligibility.picks); if (d.eligibility.picksAtLeast && typeof d.eligibility.picksAtLeast === 'object') { if (Array.isArray(d.eligibility.picksAtLeast.picks)) Object.freeze(d.eligibility.picksAtLeast.picks); Object.freeze(d.eligibility.picksAtLeast); } if (d.eligibility.eventsAtLeast && typeof d.eligibility.eventsAtLeast === 'object') { if (Array.isArray(d.eligibility.eventsAtLeast.ids)) Object.freeze(d.eligibility.eventsAtLeast.ids); Object.freeze(d.eligibility.eventsAtLeast); } Object.freeze(d.eligibility); } Object.freeze(d); } });
    Object.freeze(defs);
})();
// DEV-15: 정의 데이터 검증. 정의 배열 참조 단위로 1회 검증하고 결과를 캐시한다(배열은 동결되어 있어 같은 참조면 내용이 같다).
let devAbilityDefsCache = { ref: undefined, result: null };
function validateDevAbilityDefs(defs) {
    if (devAbilityDefsCache.ref === defs && devAbilityDefsCache.result) return devAbilityDefsCache.result;
    const errors = [];
    try {
        if (!Array.isArray(defs)) errors.push('defs_not_array');
        else {
            const ids = new Set();
            defs.forEach((d, i) => {
                if (!choiceIsPlainObj(d)) { errors.push('def_not_plain:' + i); return; }
                if (typeof d.id !== 'string' || !d.id) errors.push('id:' + i);
                else if (ids.has(d.id)) errors.push('dup_id:' + d.id); else ids.add(d.id);
                if (typeof d.deferred === 'string' && d.deferred) { if (d.weight !== null || d.eligibility !== null) errors.push('deferred_not_null:' + d.id); return; } if (!Number.isInteger(d.weight) || d.weight < 1) errors.push('weight:' + d.id);   // W-1a: 뒤 단계(W-2 행운)로 미룬 정의는 수치 null 이어야 하고 후보에서 빠진다
                const e = d.eligibility;
                if (!devAbilityEligibilityValid(e)) errors.push('eligibility:' + d.id);   // W-1a DA-3 나: minLevel(필수) · onlyAtLevel · jobs(선택) 만 허용 — 검사 함수는 파일 끝
            });
            const W = defs.reduce((a, d) => a + (d && Number.isInteger(d.weight) ? d.weight : 0), 0);
            if (!(W < 2 ** 31)) errors.push('weight_total');
        }
    } catch (err) { errors.push('exception:' + String(err && err.message)); }
    const result = Object.freeze({ ok: errors.length === 0, errors: Object.freeze(errors) });
    devAbilityDefsCache = { ref: defs, result };
    return result;
}
// CT-13: S.lineageSeed 유효성. 대체값·강제 변환·재생성 없음.
function devAbilitySeedValid() {
    const d = Object.getOwnPropertyDescriptor(S, 'lineageSeed');
    return !!d && ('value' in d) && typeof d.value === 'number' && Number.isInteger(d.value) && d.value >= 0 && d.value <= 0xFFFFFFFF;
}
// ① 후보 생성(순수): 자격(eligibility.minLevel ≤ toLevel), 보유 id 제외. 결과는 id 정렬된 [{ id, weight }].
function devAbilityCandidates(defs, toLevel) {
    const held = new Set((Array.isArray(S.devAbilities) ? S.devAbilities : []).map(r => r && r.id));
    return defs.filter(d => !d.deferred && !held.has(d.id) && devAbilityEligible(d.eligibility, toLevel) && devAbilityChanceOk(d, toLevel)).map(d => ({ id: d.id, weight: d.weight }))   // W-1a: 미룬 정의 제외 · 자격(레벨 + 그 생애 직업 경력, 파일 끝)
        .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
// ② 선택(순수, 결정적): fnv(입력) % W 누적 버킷. Math.random·S 쓰기·진단·연표 없음.
function selectDevAbility(sortedCands, seed, toLevel) {
    const W = sortedCands.reduce((a, c) => a + c.weight, 0);
    if (!sortedCands.length || W <= 0) return null;
    const h = GameCore.Lineage.fnv(2166136261, JSON.stringify([DEVABIL_HASH_TAG, seed, toLevel, sortedCands.map(c => [c.id, c.weight])])) >>> 0;
    const r = h % W; let cum = 0;
    for (const c of sortedCands) { cum += c.weight; if (r < cum) return c.id; }
    return null;
}
// ③ 커밋: 습득 하위 트랜잭션(devAbilities·devAbilityHistory·연표 한 줄과 그 화면 요소).
//    실패하면 이 항목들만 복원 → 정지(U-D10: 타이머 취소·정지 안내) → 진단 → 예외 재던짐. 레벨업은 되돌리지 않는다.
// DEV-17 복원 계약(보장 범위):
//  - devAbilities: 동결 배열 copy-on-write 이므로 이전 배열 참조로 되돌리면 내용까지 원래대로다.
//  - devAbilityHistory: **append-only** 계약(기존 항목 수정·삭제 금지, 항목은 동결). 복원은 배열 참조와 길이로 "이번 커밋이 덧붙인 항목"만 제거한다.
//    기존 항목의 값 변경·삭제까지 되돌리는 깊은 복원이 아니다(계약상 그런 변경은 일어나지 않으며 시험 DA-17·DEV-17 로 확인).
//  - logHistory: 길이로 이번 커밋이 덧붙인 항목만 제거(같은 append-only 전제).
//  - 화면(#log): say 가 덧붙인 요소를 커밋 전 마지막 자식 뒤로 모두 제거(DEV-18). 그 밖의 화면은 건드리지 않는다.
function commitDevAbilityChange(change) {
    const entry = Object.freeze({ kind: change.kind, id: change.id ?? null, from: change.from ?? null, to: change.to ?? null, level: S.level, age: S.age });
    let nextArr = null;
    if (change.kind === 'acquire') {
        const rec = Object.freeze({ id: change.id, rank: 'I', exp: 0, acquiredAtLevel: S.level, age: S.age });
        nextArr = Object.freeze((Array.isArray(S.devAbilities) ? S.devAbilities : []).slice().concat([rec]));
    } else if (change.kind === 'rank_up' && Array.isArray(change.nextArr)) nextArr = Object.freeze(change.nextArr.slice());   // W-1d 랭크 성장: 다음 배열(동결 레코드)을 copy-on-write 로
    const has = k => Object.prototype.hasOwnProperty.call(S, k);
    const text = devAbilityChangeText(change);       // W-1a DA-6: 습득 · 랭크 상승 문구(파일 끝). 그 밖의 변경은 null(연표·화면 문구 없음)
    const willSay = typeof text === 'string' && !!text;
    const snap = { abHas: has('devAbilities'), abRef: S.devAbilities, hHas: has('devAbilityHistory'), hRef: S.devAbilityHistory,
        hLen: Array.isArray(S.devAbilityHistory) ? S.devAbilityHistory.length : null, logLen: Array.isArray(S.logHistory) ? S.logHistory.length : null,
        logEl: null, domLast: null };
    try {
        if (willSay) { snap.logEl = $('log'); snap.domLast = snap.logEl.lastChild; }   // DEV-18: 문구를 낼 때만 화면 복원 기준점(커밋 전 마지막 자식)
        if (nextArr) { S.devAbilities = nextArr; if (S.devAbilities !== nextArr) throw new Error('devAbilities assignment failed'); }   // 배열 교체(copy-on-write). 비엄격 모드의 조용한 대입 실패도 예외로
        if (!Array.isArray(S.devAbilityHistory)) S.devAbilityHistory = [];
        S.devAbilityHistory.push(entry);                                        // append-only(기존 항목 수정·삭제 금지)
        if (willSay) say(text, 'growth');                                       // 상태·이력 기록 뒤 마지막 단계. 실패하면 화면 요소까지 복원
    } catch (err) {
        progressHalted = true;                                                  // U-D10 첫 문장: 이후 정리 단계가 실패해도 정지는 유지(레벨업은 유지, 정상 진행 재개 금지)
        const errs = [];
        const step = (name, fn) => { try { fn(); } catch (e) { errs.push(name); } };
        step('clearTimers', clearAutoTimers);                                   // DEV-19: 예약된 자동 진행 취소
        step('devAbilities', () => { if (!snap.abHas) delete S.devAbilities; else S.devAbilities = snap.abRef; });
        step('devAbilityHistory', () => { if (!snap.hHas) delete S.devAbilityHistory; else { S.devAbilityHistory = snap.hRef; if (snap.hLen != null) S.devAbilityHistory.length = snap.hLen; } });
        step('logHistory', () => { if (snap.logLen != null && Array.isArray(S.logHistory) && S.logHistory.length > snap.logLen) S.logHistory.length = snap.logLen; });
        step('dom', () => {                                                     // DEV-18: say 가 덧붙인 화면 요소 제거(DOM 삽입 뒤 logHistory·스크롤 단계 실패 포함)
            const el = snap.logEl; if (!el) return;
            while (el.lastChild && el.lastChild !== snap.domLast) el.removeChild(el.lastChild);
        });
        step('notice', showHaltNotice);                                         // DEV-19: 정지 안내(화면 전용, 기존 문구 재사용). 화면 복원 뒤에 붙인다
        step('diag', () => devAbilityDiag('devability_commit_failed', { change: change.kind, id: change.id ?? null, message: String(err && err.message), restoreErrors: errs }));
        throw err;
    }
    return true;
}
// Lv.2 이상 실제 레벨업 직후의 스테이터스 갱신(습득). tryLevelUp 에서만 부른다.
function statusUpdateAfterRankUp(fromLevel, toLevel) {
    if (!(toLevel >= 2) || !devAbilityAcquisitionEnabled) return false;      // U-D2 미정 동안 비활성
    // DEV-21: 습득 단계의 모든 쓰기보다 먼저 팔나 상태를 확인한다. 기록 상태(S.falnaState, canUseFalna)와 판정 원천(deriveFalnaState: flag·소속·이력)이
    // **둘 다** active·unbound 여야 한다(U-D8). sealed·none 이거나 둘 중 하나라도 어긋나면 습득 0 + 진단만(fail-closed). 레벨업·팔나 상태는 바꾸지 않는다.
    // 범위 안에서 소속만 바뀐 경우(기록 active / 원천 unbound)는 둘 다 허용 상태이므로 통과한다.
    { const stored = S.falnaState, derived = deriveFalnaState();
      if (!canUseFalna() || (derived !== 'active' && derived !== 'unbound')) { devAbilityDiag('devability_falna_blocked', { stored: stored ?? null, derived }); return false; } }
    const defs = gachaData.devAbilities, v = validateDevAbilityDefs(defs);
    if (!v.ok) { devAbilityDiag('devability_definition_invalid', { errors: v.errors.slice() }); commitDevAbilityChange({ kind: 'definition_invalid' }); return false; }
    if (!devAbilitySeedValid()) { devAbilityDiag('devability_seed_invalid', {}); return false; }   // 습득 0 + 진단만
    const cands = devAbilityCandidates(defs, toLevel);
    const id = selectDevAbility(cands, S.lineageSeed, toLevel);
    if (!id) { commitDevAbilityChange({ kind: 'no_candidate' }); return false; }
    if ((S.devAbilities || []).some(r => r && r.id === id)) { devAbilityDiag('devability_duplicate_acquire', { id }); return false; }
    return commitDevAbilityChange({ kind: 'acquire', id, to: 'I' });
}

function tryLevelUp() {
    if (haltedEntry('tryLevelUp')) return;   // H3 정지 가드
    const level = Number.isFinite(S.level) ? Math.max(1, S.level) : 1;
    const feat = Number.isFinite(S.feat) ? Math.max(0, S.feat) : 0;
    const validStats = ABIL.map(([k]) => Number.isFinite(S.abil[k]) ? Math.max(0, S.abil[k]) : 0);
    if (level >= pt3hLevelCap() || feat < level) return false;   // PT3-H levelCap: 관문 꺼짐 = MAX_LEVEL(12) 그대로
    if (Math.max(...validStats) < LEVELUP_ABIL) return false;
    const sum = validStats.reduce((total, value) => total + value, 0);
    S.feat = Math.max(0, feat - level);
    S.level = level + 1;
    S.hidden = Math.max(0, Number.isFinite(S.hidden) ? S.hidden : 0) + sum / 5 * 0.5;
    ABIL.forEach(([k]) => { S.abil[k] = 0; });
    recordLevel('levelup', level, S.level);
    say(`위업을 인정받아 위계가 승화되었다. <b class="lv">Lv.${level} → Lv.${S.level}</b>`, 'event levelup');
    { const r = reviewAliasAtRankUp(S.alias, S.level, validStats); S.alias = r.alias; if (r.line) say(r.line, 'result'); }   // P6 D-ALIAS(AL-1 라 · AL-5): 랭크업 신회 재심사(결정적, 난수 0)
    // (P6 이전) S.alias = pickAlias(); — 레벨 단계 자동 이명(원작 인물 이명 라벨)은 AL-3 가로 쓰지 않는다. 표시 전용(AL-4 가): 다른 판정에 alias 를 쓰지 않는다
    statusUpdateAfterRankUp(level, S.level);   // F1D4A D-DEVABIL: 레벨업 공식 뒤에만 덧붙임(레벨업은 되돌리지 않음)
    return true;
}

function apply(fx = {}) {
    if (haltedEntry('apply')) return;   // H3 정지 가드
    if (!fx || typeof fx !== 'object') fx = {};
    return withScope('apply', fx, token => applyEffects(fx, token));   // v1.7.8-2i: 동기화 범위(기록 전용)
}
function applyEffects(fx, token) {
    for (const k of ['hp', 'bond', 'valis', 'feat']) {
        const delta = b2fChildShare(k, Number(fx[k]));   // B2 가족 #3: 아이 시기 발리스 지출 집안 분담(관문 꺼지면 값 그대로)
        if (Number.isFinite(delta)) S[k] = (Number.isFinite(S[k]) ? S[k] : 0) + delta;
    }
    if (Number.isFinite(Number(fx.power))) GameCore.Growth.addExperience(S, Number(fx.power));
    S.hp = Math.min(GameCore.Items.hpCap(S), Number.isFinite(S.hp) ? S.hp : 0);
    for (const k of ['bond', 'valis', 'feat', 'potential', 'excelia']) {
        S[k] = Math.max(0, Number.isFinite(S[k]) ? S[k] : 0);
    }
    (Array.isArray(fx.flags) ? fx.flags : []).forEach(f => { if (typeof f === 'string' && !S.flags.includes(f)) S.flags.push(f); });

    if (fx.relationship === 'romance') {
        const partner = GameCore.Relations.createRomanticPartner(S, 'event', relationCtx());
        if (partner) say('새로운 인연과 연인 관계가 되었다.', 'result');
    }
    if (fx.relationship === 'child') {
        const child = GameCore.Relations.createChild(S, relationCtx());
        if (child) say('새로운 가족이 생겼다.', 'result');
    }
    if (fx.relationshipEnd === 'breakup' && S.partnerId != null) {
        GameCore.Relations.endRelationship(S, S.partnerId, 'breakup');
        say('서로 다른 길을 걷기로 했다.', 'result');
    }
    if (fx.partnerDeath === true && S.partnerId != null) {
        GameCore.Relations.endRelationship(S, S.partnerId, 'deceased');
        say('소중한 사람이 세상을 떠났다.', 'result');
    }
    
    if (fx.leaveEmployer === true) leaveEmployerByChoice();   // P3/N1 C6 가(관문 employEnd 를 켤 때만 데이터에 붙는다): 고용처만 지운다. 직업은 아래 job 효과가 따로 바꾼다
    if (fx.job) setJob(fx.job);
    else if ((fx.flags || []).includes('supporter') && S.job === 'child') setJob('supporter');
    else if ((fx.flags || []).includes('soldier') && S.job !== 'soldier') setJob('soldier');
    
    if (fx.getItem) {
        const got = GameCore.Items.acquire(S, fx.getItem);
        if (got.consumedOnAcquire && got.def) say(`[${got.def.label}]을(를) 사용해 효과를 얻었다. 물건은 사라졌다.`, 'result');
        else if (got.added && got.def) say(`아이템 획득: [${GameCore.Items.label(S, fx.getItem)}]`, 'result');
    }
    if (fx.loseItem) {
        GameCore.Items.remove(S, fx.loseItem);
        say(`아이템 상실: [${fx.loseItem}]`, 'result bad');
    }
    
    if (fx.milestone) {
        const id = fx.milestone;
        if (!S.milestones.some(m => m.id === id)) {
            const ending = gachaData.endings.find(e => e.id === id);
            S.milestones.push({ id, label: ending ? ending.label : id, age: S.age });
            say(`일생의 업적을 달성했다: ${ending ? ending.label : id}`, 'result', S.age);
        }
    }
    
    // ⑥a 2b-a(Q2 승인분): 신의 송환 = 봉인(sealByGodReturn), 'regrant' 면 송환된 파밀리아를 뺀 후보로 재수여(completeConversion).
    //     clearFlags·dropFamilia 보다 먼저 처리한다. 전이 함수가 스스로 전이를 기록하므로 범위 기준값을 갱신해 이중 기록을 막는다.
    if (fx.godReturn) applyGodReturn(fx.godReturn);
    if (Array.isArray(fx.clearFlags)) S.flags = S.flags.filter(f => !fx.clearFlags.includes(f));
    if (Array.isArray(fx.clearFlags) && fx.clearFlags.includes('adventurer') && S.job === 'adventurer') setJob('retired');
    if (fx.dropFamilia) { if (S.familia) { endPatronAbsenceForTransition('dropFamilia'); if (hasFalna()) S.statusResumeAge = null; }   // A3 S4·RA-3
        closeMembership('left'); S.familia = null; S.falnaAt = null; S.familiaAt = null; S.falnaOfferPending = null; if (S.job === 'adventurer' || S.job === 'supporter') setJob('retired'); }
    // 신의 파밀리아 전용 추첨(조직 고용은 fx.organization). 2-i: 'roll' 은 호출 시점 상태로 모드 결정, 'rebind' 는 legacy_rebind(Q16).
    if (fx.familia === 'roll' || fx.familia === 'rebind') rollFamilia(undefined, rollModeFor(fx.familia));
    if (fx.recruit) applyRecruit(fx.recruit);   // 2b-b: 지원→심사→결과(일반) / 직접 스카웃
    if (fx.patronAbsence) applyPatronAbsence(fx.patronAbsence, fx.patronAbsenceReason);   // N2-6 A1·A4: 소속 전이 효과 뒤, convertExp 앞(A3-4)
    if (fx.organization) joinOrganization(fx.organization);
    // ⑩ R-i: 거주·복무 기록(난수 0, 팔나·직업·소속·가족·플래그·로그 불변 — I-R1~I-R4)
    if (fx.residence) moveResidence(fx.residence, fx.residenceReason || 'event');
    if (fx.location) moveLocation(fx.location, fx.locationReason || 'event');   // F1D4A P2(E-3): 현재 위치(거주지와 자동 동기화하지 않음)
    if (fx.service) recordService(fx.service);
    if (fx.temperament) applyTemperament(fx.temperament);   // F1D4A N4-4c: 표시·기록만(능력치·성장·판정 불변)
    if (fx.falnaAccept) applyFalnaChoice('accept');    // F1D4A P-8(P8-B): 결정 카드 "받는다"
    if (fx.falnaDecline) applyFalnaChoice('decline');  // F1D4A P-8(P8-B): 결정 카드 "아직 받지 않는다"
    if (fx.falnaRequest) applyFalnaChoice('request');  // F1D4A P-8(P8-C): "팔나를 청한다"
    syncAtScopeEnd(token, fx);   // v1.7.8-2i 동기화 지점: ⑨ 직후·convertExp 직전(가장 바깥 범위만 기록)
    convertExp(); recompute(); renderStats();
}

// 파밀리아 소속 이력. 입단·탈퇴·변경을 항목별로 남기고, 팔나 취득은 falnaHistory 에 따로 기록한다.
function ensureHistory() {
    if (haltedEntry('ensureHistory')) return;   // H3 정지 가드
    S.familiaHistory ||= []; S.falnaHistory ||= []; }
function closeMembership(reason) {
    if (haltedEntry('closeMembership')) return;   // H3 정지 가드
    ensureHistory();
    const open = S.familiaHistory.find(m => m.leftAt == null);
    if (open) { open.leftAt = S.age; open.leftReason = reason; }
}
function openMembership() {
    if (haltedEntry('openMembership')) return;   // H3 정지 가드
    ensureHistory();
    closeMembership('changed');
    S.nextMembershipId = (S.nextMembershipId || 1);
    S.familiaHistory.push({ id: S.nextMembershipId++, familiaId: S.familia.id, label: S.familia.label, joinedAt: S.age, leftAt: null, leftReason: null,
        falnaAt: null, falnaAlreadyHeld: hasFalna(), viaParent: !!(S.parentFamilia && S.parentFamilia.id === S.familia.id) });
}

// 조직·고용처에 고용된다(팔나 없음). 파밀리아 추첨과 섞지 않으며, fx.organization 으로 명시된 이벤트 선택에서만 호출된다.
function joinOrganization(orgId) {
    if (haltedEntry('joinOrganization')) return;   // H3 정지 가드
    const org = (gachaData.organizations || []).find(o => o.id === orgId);
    if (!org) throw new Error('unknown organization: ' + orgId);
    S.employer = { id: org.id, label: org.label, kind: org.kind, since: S.age };
    if (S.job === 'child' && JOB_ORG[org.id]) setJob(JOB_ORG[org.id]);
    say(`${org.label}에 고용되었다 — ${org.desc} (신의 파밀리아가 아니므로 팔나는 받지 않는다)`, 'result');
    apply((MODS.organizations[org.id] || {}).fx);
}

// mode: v1.7.8-2i 입단 호출 모드(설계 §2.3.2). 가드는 난수 사용 전에 검사한다. mode 없이 부르면 기존 동작(가드 없음).
function rollFamilia(forcedId, mode) {
    if (haltedEntry('rollFamilia')) return;   // H3 정지 가드
    return withScope('rollFamilia', null, () => rollFamiliaBody(forcedId, mode));
}
function rollFamiliaBody(forcedId, mode) {
    if (mode !== undefined && !rollModeAllowed(mode)) {
        const why = rollModeBlockReason(mode);   // D-9: 1년 규칙으로 막힌 경우에만 reason 을 더한다(다른 거부 기록 모양은 그대로)
        if (why) { noteConversion1yRejected(mode === 'legacy_rebind' ? 'rebind' : 'rejoin', { mode }); return false; }
        pushFalnaTransition({ from: deriveFalnaState(), to: deriveFalnaState(), holderFrom: deriveFalnaHolder(), holderTo: deriveFalnaHolder(), cause: 'rejected', mode, eventId: S.currentEventId ?? null });
        return false;
    }
    const cand = pickFamiliaCandidate(forcedId);   // 난수 소비는 이전과 같다
    if (!cand) { S.familia = cand; throw new Error('unknown familia: ' + forcedId); }   // 무효 후보: 이전과 같은 상태로 예외
    endPatronAbsenceForTransition('rollFamiliaBody');   // A3 S1(모드 가드·목적지 검증 뒤, 첫 대입 직전)
    S.familia = cand;
    if (hasFalna()) S.statusResumeAge = null;   // active 진입(H2 holder 변경·unbound 재입단): 이전 값을 물려받지 않는다
    S.familiaAt = S.age;   // 파밀리아 입단(소속 결정) 달력 나이 — 팔나 취득(falnaAt)과 별개로 기록
    openMembership();
    // Explicit occupational Familia mappings take precedence over the broad
    // 'adv' capability flag (e.g. Hephaestus -> blacksmith, Ares -> soldier).
    const chosenJob = JOB_FAMILIA[S.familia.id] || ((MODS.familias[S.familia.id] || {}).adv ? 'adventurer' : 'merchant');
    // Familia and occupation are independent. Choose a default only for a child
    // who has not selected an occupation; joining/rejoining must not overwrite it.
    if (S.job === 'child') setJob(chosenJob);
    const m = MODS.familias[S.familia.id] || {};
    if (m.adv && !hasFalna()) setAspiration('adventurer', 'familia_join');
    say(`소속이 정해졌다: ${S.familia.label} — ${S.familia.desc}`, 'result');
    // F1D4A P-8(P8-A 가, 사용자 결정 2026-11-30): 모든 파밀리아 입단에서 팔나 예정 나이를 정한다(이전: adv 가 아니면 30% 추첨). 실제 수여는 P8-B 결정 카드에서 사용자가 고른다
    S.falnaAt = Math.max(S.age, rnd(m.falna || DEFAULT_FALNA));   // 팔나 수령 예정은 달력 나이 기준
    // 2a-role(기록만): 팔나를 받을 예정이거나 이미 보유한 소속 = member(정식 팔나 단원), 팔나가 없는 소속 = protected(보호·거주 대상).
    // 판정 로직은 바꾸지 않았다. 조직 고용은 S.employer 로만 기록되며 소속 이력에 들어가지 않는다.
    { const mem = S.familiaHistory[S.familiaHistory.length - 1]; if (mem) mem.role = (S.falnaAt != null || hasFalna()) ? 'member' : 'protected'; }
    apply(m.fx);
    if (S.falnaOfferPending && S.falnaOfferPending.familiaId !== S.familia.id) S.falnaOfferPending = null;   // QA r1: 새 소속과 다른 옛 표지는 지운다
    markFalnaDue();   // F1D4A P-8(P8-B): 이전 checkFalna()(즉시 수여) → 수여 대기 표지
    noteFamiliaJoined(S.familia.id, mode === undefined ? 'roll' : mode);   // F1D4A P4(F-A2): 입단 성공 끝(P1·P2). newborn_control 은 함수 안에서 제외
}

function checkFalna() {
    if (haltedEntry('checkFalna')) return;   // H3 정지 가드
    return withScope('checkFalna', null, checkFalnaBody); }   // v1.7.8-2i: 동기화 범위(기록 전용)
// F1D4A P-8(P8-B 가): 자동 경로(입단 직후 · 해마다)는 바로 수여하지 않고 수여 대기 표지만 남긴다. 결정 카드(falna_offer)는 nextYear 의 사건 표시 단계에서 보인다.
//   checkFalna() 자체(수여 본문)는 바꾸지 않았다. 사용자가 "받는다"·"청한다"를 고른 경우에만 checkFalna() 가 불린다.
//   기존 checkFalna() 와 같은 동기화 범위 이름('checkFalna')으로 감싼다. 그래서 2-i 예외 복구 시점·범위 종류(N8j-2·N8m)가 그대로다(기록 전용).
function markFalnaDue() {
    if (haltedEntry('markFalnaDue')) return;   // H3 정지 가드
    return withScope('checkFalna', null, markFalnaDueBody);
}
function markFalnaDueBody() {
    if (!S.familia || S.falnaAt == null || hasFalna() || S.age < S.falnaAt) return false;
    if (!S.falnaOfferPending) S.falnaOfferPending = { familiaId: S.familia.id, at: S.age };
    return true;
}
// 수여 대기 표지가 지금 유효한가(소속·팔나 상태를 따로 확인한다). 무효면 표지를 지운다(난수 0).
function falnaOfferValid() {
    const p = S.falnaOfferPending;
    if (!p) return false;
    if (!S.familia || S.familia.id !== p.familiaId || hasFalna()) { S.falnaOfferPending = null; return false; }
    return true;
}
function checkFalnaBody() {
    if (!S.familia || S.falnaAt == null || hasFalna() || S.age < S.falnaAt) return;
    const m = MODS.familias[S.familia.id] || {};
    if (!S.flags.includes('falna')) S.flags.push('falna');
    S.statusResumeAge = null;   // RA-2a: 최초 취득·봉인 뒤 재취득은 값을 명시적으로 쓴다(유예 없음)
    ensureHistory();
    S.falnaHistory.push({ familiaId: S.familia.id, at: S.age, membershipIndex: S.familiaHistory.length - 1 });
    if (S.aspiration && S.aspiration.kind === 'adventurer' && S.aspiration.fulfilledAt == null) { S.aspiration.fulfilledAt = S.age; const h = (S.aspirationHistory || []).filter(x => x.kind === 'adventurer').pop(); if (h) h.fulfilledAt = S.age; }
    const mem = S.familiaHistory[S.familiaHistory.length - 1]; if (mem && mem.leftAt == null) mem.falnaAt = S.age;
    // Familia membership/Falna does not itself define the member's occupation.
    // setJob() remains the only authority for the adventurer role flag.
    if (S.level < 1) { S.level = 1; recordLevel('falna', 0, 1); say(`<b class="lv">팔나 없음 → Lv.1</b>`, 'levelup', S.age); }
    else { recordLevel('falna_again', S.level, S.level); say(`<b class="lv">팔나 재취득 · Lv.${S.level}</b>`, 'levelup', S.age); }
    say(`${S.familia.label}의 신에게 팔나를 받았다. 등에 스테이터스가 새겨졌다.`, 'event', S.age);
    if (FALNA_I0_GATES.atGrant) falnaI0CarryToHidden(); else GameCore.Growth.carryPotential(S);     // 팔나 전 잠재력의 일부가 엑세리아로 이월된다 · D-FALNA_I0 안 B(관문, 파일 끝): 켜면 능력치는 I0, 이월분은 숨은 기반으로
    convertExp(); recompute(); renderStats();
}
// F1D4A P-8: 결정 카드 사건(정적 EVENTS 의 system 사건). 없으면 null(데이터 손상 — 대기 표지는 그대로 두고 진단).
function falnaOfferEvent() {
    const e = EVENTS.find(x => x && x.id === 'falna_offer' && x.system === true);
    if (!e) { followupDiag('falna_offer_event_missing', {}); }
    return e || null;
}
// F1D4A P-8(P8-B · P8-C): 사용자 선택 반영. 소속과 팔나 상태를 따로 확인하고, 조건이 맞지 않으면 아무것도 바꾸지 않는다(진단만).
function applyFalnaChoice(kind) {
    const mem = S.familiaHistory && S.familiaHistory[S.familiaHistory.length - 1];
    // D-9 §8.5: 방어 검사(표지 · flags 를 바꾸기 전). 카드 보류 · 후보 제외가 있어 정상 흐름에서는 도달하지 않는다.
    if ((kind === 'accept' || kind === 'request') && falnaGrantBlocked()) { followupDiag('falna_choice_conversion_1y', { kind }); return false; }
    if (kind === 'accept') {
        if (!falnaOfferValid()) { followupDiag('falna_choice_invalid', { kind }); return false; }
        S.falnaOfferPending = null;
        S.flags = S.flags.filter(f => f !== 'falna_declined');
        checkFalna(); return hasFalna();
    }
    if (kind === 'decline') {
        if (!falnaOfferValid()) { followupDiag('falna_choice_invalid', { kind }); return false; }
        S.falnaOfferPending = null; S.falnaAt = null;
        if (!S.flags.includes('falna_declined')) S.flags.push('falna_declined');
        if (mem && mem.leftAt == null) mem.role = 'protected';   // 팔나 없는 소속 = 보호·거주 대상(2a-role 정의 그대로)
        say('지금은 팔나를 받지 않기로 했다. 주신은 언제든 다시 찾아오라고 했다.', 'result');
        return true;
    }
    if (kind === 'request') {
        if (!S.familia || hasFalna() || !S.flags.includes('falna_declined')) { followupDiag('falna_choice_invalid', { kind }); return false; }
        S.flags = S.flags.filter(f => f !== 'falna_declined');
        if (mem && mem.leftAt == null) mem.role = 'member';
        S.falnaAt = S.age; checkFalna(); return hasFalna();
    }
    return false;
}

// ── R-i(v1.7.8-ri): 거주지 기록 전용 ─────────────────────────────────────────────
// 거주 필드·이력만 바꾼다. S.origin·직업·파밀리아·팔나·가족·연애·아이템·발리스·플래그·로그를 건드리지 않고 난수를 쓰지 않는다.
function moveResidence(toRegionId, reason) {
    if (haltedEntry('moveResidence')) return;   // H3 정지 가드
    if (!REGION_IDS.includes(toRegionId)) { syncInvariantLog.push({ kind: 'residence_unknown_region', value: toRegionId, eventId: S.currentEventId ?? null }); return false; }
    if (!S.residence || !Array.isArray(S.residenceHistory) || S.residenceHistory.length === 0) { syncInvariantLog.push({ kind: 'residence_missing_state', eventId: S.currentEventId ?? null }); return false; }
    if (S.residence.regionId === toRegionId) return false;   // 같은 지역 = 이력 무변화
    const cur = S.residenceHistory[S.residenceHistory.length - 1];
    cur.to = S.age;
    S.residenceHistory.push({ seq: cur.seq + 1, regionId: toRegionId, from: S.age, to: null, reason: reason || 'event', eventId: S.currentEventId ?? null });
    S.residence = { regionId: toRegionId, since: S.age };
    return true;
}
// ── F1D4A P2(E-3): 현재 위치 기록. moveResidence 와 같은 규칙. 거주지·출생지는 건드리지 않는다(자동 동기화 금지). 난수 0. ──
function moveLocation(toRegionId, reason) {
    if (haltedEntry('moveLocation')) return;   // 정지 가드
    if (!REGION_IDS.includes(toRegionId)) { syncInvariantLog.push({ kind: 'location_unknown_region', value: toRegionId, eventId: S.currentEventId ?? null }); return false; }
    if (!S.location || !Array.isArray(S.locationHistory) || S.locationHistory.length === 0) { syncInvariantLog.push({ kind: 'location_missing_state', eventId: S.currentEventId ?? null }); return false; }
    if (S.location.regionId === toRegionId) return false;   // 같은 지역 = 이력 무변화
    const cur = S.locationHistory[S.locationHistory.length - 1];
    cur.to = S.age;
    S.locationHistory.push({ seq: cur.seq + 1, regionId: toRegionId, from: S.age, to: null, reason: reason || 'event', eventId: S.currentEventId ?? null });
    S.location = { regionId: toRegionId, since: S.age };
    return true;
}
// 복무 기록(RES-2 §3.4). S.flags 와 분리. R-i 에서는 생성만 하고 해제·조건 판정에 쓰지 않는다.
function recordService(kind) {
    if (haltedEntry('recordService')) return;   // H3 정지 가드
    if (kind !== 'conscripted' && kind !== 'deserter') { syncInvariantLog.push({ kind: 'service_unknown_kind', value: kind, eventId: S.currentEventId ?? null }); return false; }
    if (!S.service) S.service = {};
    if (S.service[kind]) return false;
    S.service[kind] = kind === 'conscripted'
        ? { since: S.age, regionId: 'rakia', eventId: S.currentEventId ?? null }
        : { since: S.age, fromRegionId: 'rakia', eventId: S.currentEventId ?? null };
    return true;
}

function startLife() {
    b2FocusReset(); progressHalted = false; lifeGen += 1; reflectionUiLifeGen = reflectionUiNext ? lifeGen : 0; reflectionUiNext = false; reflectionResume = null;   // F1D4A N4B: 시작 화면 버튼으로 연 생애만 성찰 카드 대상(D-N4B r2 §1)
    lastRollbackFailure = null; rollbackFailureUnrecorded = false; lastRollbackReport = null; clearAutoTimers();   // 새 게임: 정지 해제는 여기서만. 이전 생애의 자동 진행 타이머는 세대 불일치로 무효
    // v1.7.8-2i(U3): 깊이는 검사만 하고 바꾸지 않는다(모듈 로드 시 1회 0).
    if (syncDepth !== 0) syncInvariantLog.push({ kind: 'sync_depth_nonzero_at_life_start', value: syncDepth });
    const origin = b1bBirthOrigin(getRandomItemByWeight(gachaData.origins));   // PT3-A: 고른 출생지를 출생 문구 · 거주지 · 위치 · 보정 모두에 쓴다(추첨 난수 1회는 그대로, 시뮬레이터 경로는 추첨값)
    const race = getRandomItemByWeight(gachaData.races, pt3dRaceKey(origin));   // PT3-D: 관문 꺼짐 = 'weight'(같은 목록 · 같은 호출 1회)
    const talent = getRandomItemByWeight(gachaData.talents);
    S = { age: 0, chronologicalAge: 0, physicalAge: 0, phase: 0, hp: 70, power: 0,
          potential: 0, excelia: 0, feat: 0, level: 0, hidden: 0, bond: 0, valis: 0,
          abil: { str: 0, vit: 0, dex: 0, agi: 0, mag: 0 }, flags: [], done: [], familia: null, falnaAt: null, familiaAt: null, familiaHistory: [], falnaHistory: [], aspiration: null, aspirationHistory: [], employer: null, parentFamilia: null,
          alias: null, origin: b1bBirthOrigin(origin), race, talent, cause: '', job: 'child', jobSince: 0,
          pendingFollowup: null, followupSeq: 0,   // T1-F: 후속 선택 보류 상태(생애 시작 시 초기화)·생애 내 일련번호
          eventCounts: {}, lastEventPhase: {}, recentEvents: [], milestones: [], logHistory: [],
          items: [], itemUses: {}, itemsConsumed: [], relations: [], partnerId: null, nextRelationId: 1,
          application: GameCore.Recruit.newApplicationState(), nextMembershipId: 1, minorFamilias: [],
          raceSubtype: null, lineageSeed: 0, levelHistory: [], maxLevel: 0,
          // v1.7.8-2i 기록 필드(설계 §2.8 a): 생성과 동시에 none. 초기 상태는 전이 이력에 넣지 않는다.
          falnaState: 'none', falnaHolder: null, conversionPending: null, falnaTransitions: [], currentEventId: null, syncBaseline: null,
          // R-i(기록 전용): 출생 시 거주지 = 출생지. 이력 구간은 달력 나이 기준 반열린 구간 [from, to).
          residence: { regionId: origin.id, since: 0 }, residenceHistory: [{ seq: 1, regionId: origin.id, from: 0, to: null, reason: 'birth', eventId: null }], service: {},
          // F1D4A P2(E-3): 출생 시 현재 위치 = 출생지. 거주지와 따로 만든다. 난수 0. lifeDigest 입력 아님.
          location: { regionId: origin.id, since: 0 }, locationHistory: [{ seq: 1, regionId: origin.id, from: 0, to: null, reason: 'birth', eventId: null }] };   // 2a: 비활성 데이터 모델(동작 연결 없음)
    S.statusResumeAge = null; S.patronAbsence = null;   // F1D4A N2: RA-1 형식(null 또는 안전한 정수), N2-6 (가) 부재 없음
    S.reflections = Object.freeze([]);   // F1D4A N4B: 성찰 기록 없음(이전 생애 값을 승계하지 않는다)
    S.talentSignAt = null;   // F1D4A N4-4c: 재능의 징후 기록 나이(기록 전용)
    S.temperament = null;   // F1D4A N4-4c: 기질 없음(유아기 결정 사건에서 정해진다). 이전 생애 값을 승계하지 않는다
    S.falnaOfferPending = null;   // F1D4A P-8(P8-B): 팔나 수여 대기 표지 없음. 이전 생애 값을 승계하지 않는다
    S.pendingRelocationOffer = null; S.dungeonAccess = null;   // F1D4A P4: 이주 제안 표시 없음·던전 비밀 접근 상태 없음(D-WORLD WD-1)
    S.devAbilities = Object.freeze([]); S.devAbilityHistory = [];   // F1D4A D-DEVABIL: 새 생애는 이전 생애의 습득 상태를 승계하지 않는다
    S.deepestFloor = 0;   // F1D4A N3-a(D-N3 r2 §2): 생애 최고 도달 층. 0 = 기록 없음. 이전 생애 값을 승계하지 않는다(RF-14)
    eventCondMalformedSeen.clear(); floorCondDiagSeen.clear();   // F1D4A D-LUCK 엔진 경계·N3-b(J5): 생애당 1회 진단 집합 초기화(S 밖)
    $('log').innerHTML = ''; $('choices').innerHTML = '';
    switchScreen('screen-play');
    apply((MODS.origins[origin.id] || {}).fx);
    apply((MODS.races[race.id] || {}).fx);
    apply((MODS.talents[talent.id] || {}).fx);
    say(`<b>${origin.label}</b>에서 <b>${race.label}</b>${josa(race.label, '으로로')} 태어났다.<br>${origin.desc}<br>${race.desc}${b2hBirthTalent(talent)}${originBiasHint(origin.id)}`, 'event', 0);   // D-6(D6-5 가): 출생지 성장 편향 안내 한 줄 · B2H reveal: 재능 부분은 b2hBirthTalent(관문 꺼짐 = 원래 문자열 그대로)
    const family = GameCore.Relations.generateFamily(S, relationCtx());
    const parents = family.filter(r => r.subType === 'parent').length, elder = family.filter(r => r.subType === 'sibling').length;
    say(parents || elder ? `곁에는 ${[parents ? `부모 ${parents}명` : '', elder ? `손위 형제 ${elder}명` : ''].filter(Boolean).join('과 ')}이(가) 있었다.` : '의지할 가족 없이 홀로 태어났다.', 'result', 0);
    // 가족 생성 후의 상태로 파생 시드를 확정하고, 수인이면 하위 유형을 정한다(게임 난수열 미사용).
    S.lineageSeed = GameCore.Lineage.lifeSeed(S); b2fInitHousehold(); b2hInit();   // B2 가족(#3 · #22): 관문 B2F_GATES 꺼지면 아무것도 안 함(난수 0) · B2H 재능 공개 · 부모의 과거(관문 B2H_GATES 꺼지면 아무것도 안 함, 난수 0)
    if (S.race.id === 'beastman') {
        S.raceSubtype = GameCore.Lineage.pickBeastmanSubtype(S.lineageSeed);
        say(`수인 중에서도 <b>${S.raceSubtype.label}</b>의 특징을 지니고 태어났다.${S.raceSubtype.canon === 'unverified' ? ' <small>(비공식 게임 설정)</small>' : ''}`, 'result', 0);
    }
    recordChildhood(0);
    // 부모의 파밀리아 소속(15%, 임의 값). 부모 NPC 레코드에 소속을 기록하고, 자녀의 공식 입단은 별개 사건으로 둔다.
    const parentRecords = family.filter(r => r.subType === 'parent');
    if (parentRecords.length && Math.random() < 0.15) {
        const pool = gachaData.familias.filter(f => f.id !== 'civilian').map(f => ({ ...f, w: f.weight * ((FAMILIA_BIAS[S.origin.id] || {})[f.id] || 1) }));
        const pf = getRandomItemByWeight(pool, 'w');
        S.parentFamilia = { id: pf.id, label: pf.label };
        parentRecords.forEach(r => { r.familia = { id: pf.id, label: pf.label }; });
        S.flags.push('parents_in_familia');
        if (NEWBORN_MEMBERSHIP) {
            say('부모가 파밀리아 소속 모험자여서, 태어나자마자 같은 파밀리아의 일원이 되었다.', 'result', 0);
            rollFamilia(pf.id, 'newborn_control');   // 대조군: 부모와 같은 파밀리아에 즉시 입단
            S.flags.push('born_in_familia');
        } else {
            say(`부모는 ${pf.label} 소속이었다. (자녀의 정식 입단은 성장한 뒤 따로 이루어진다)`, 'result', 0);
        }
    }
    nextYear();
}

// 직업별 연간 활동 엑세리아(팔나 전에는 잠재력). 수치는 events.js ANNUAL_ACTIVITY(임의 밸런스 값).
function yearlyActivity() {
    if (haltedEntry('yearlyActivity')) return;   // H3 정지 가드
    if (S.age < 6) return;
    const amount = GameCore.Growth.rollAnnualExcelia(S, ANNUAL_ACTIVITY);
    if (amount > 0) GameCore.Growth.addExperience(S, amount);
    if (hasFalna()) convertExp();
    recompute();
}

// 체력 회복 단위: 육체 나이 1년당 perYear. 달력 1년에 실제로 흐른 육체 나이(aging.rate)에 비례한다.
// (v1.7 은 달력 1년당 +1 이라 노화가 느린 엘프·고레벨이 과도하게 회복했다 — QA_AUDIT_v1.7 §3)
// HP_REGEN_MODE: 'physical'(기본) | 'calendar'(v1.7 방식, A/B 비교용) | 'off'
function recoverYearly(rate) {
    if (haltedEntry('recoverYearly')) return;   // H3 정지 가드
    if (HP_REGEN_MODE === 'off') return;
    const step = HP_REGEN.find(r => S.phase <= r.untilPhase);
    if (!step) return;
    const scale = HP_REGEN_MODE === 'calendar' ? 1 : Math.max(0, Number(rate) || 0);
    S.hp = Math.min(GameCore.Items.hpCap(S), S.hp + step.perYear * scale);
}

// 구조 소모품 사용. 체력이 RESCUE_HP 이하일 때 1회, 그래도 0 이하면 남은 포션을 이어서 사용한다.
function tryRescue() {
    if (haltedEntry('tryRescue')) return;   // H3 정지 가드
    let used = false;
    for (let guard = 0; guard < 8; guard++) {
        if (used && S.hp > 0) break;
        const rescue = GameCore.Items.takeRescue(S);
        if (!rescue) break;
        S.hp = Math.min(GameCore.Items.hpCap(S), Math.max(S.hp, 0) + rescue.heal);
        say(`[${rescue.label}]을(를) 사용해 간신히 버텨 냈다.`, 'result');
        used = true;
    }
    if (used) renderStats();
    return used;
}

const RELATION_LABEL = { parent: '부모', sibling: '형제자매', child: '자녀' };
function handleRelationEvents(events) {
    if (haltedEntry('handleRelationEvents')) return;   // H3 정지 가드
    (events || []).forEach(ev => {
        const r = ev.relation;
        if (ev.kind === 'birth') { say('어머니가 새 아이를 낳았다. 동생이 생겼다.', 'result', S.age); return; }
        if (ev.kind !== 'death') return;
        const isPartner = r.isPartner === true || r.type === 'partner' || r.subType === 'romance_candidate';
        const who = isPartner ? '연인' : (r.name || RELATION_LABEL[r.subType] || '가까운 이');
        const how = ev.cause === 'natural' ? '긴 생을 마치고 세상을 떠났다.' : '뜻밖의 사고와 병으로 세상을 떠났다.';
        say(`${who}이(가) ${how}`, 'result bad', S.age);
        S.flags.includes('bereaved') || S.flags.push('bereaved');
        S.bond = Math.max(0, S.bond - (isPartner ? 8 : r.subType === 'child' ? 10 : 4));
        S.hp = Math.max(1, S.hp - (isPartner || r.subType === 'child' ? 5 : 2));   // 상실감으로 체력이 줄지만 그 자체로 사망하지는 않는다
    });
}

// ── F1D4A D-LUCK 엔진 경계(설계 r5, LUCK-1·6~19) ────────────────────────────────────────────────
// 입력 범위: 정적 EVENTS 의 사건 조건만(같은 realm). 외부·실행 중 생성 조건 객체는 이 경계로 넘기지 않는다(LUCK-16).
// 형식 단계(구조·속성 종류)와 의미 단계(match 본문 그대로)를 분리한다. 형식 단계는 Math.random 을 부르지 않는다(메인 RNG 호출 수·지점 불변).
// 접근자 함수는 실행하지 않지만(서술자로만 읽음) 대상이 Proxy 면 trap 은 실행될 수 있다. trap 예외는 형식 위반으로 거부한다.
const eventCondSnapByCand = new WeakMap();   // ⑩ 후보 레코드 → 조건 스냅숏(S·사건 데이터 밖, 후보 레코드는 매년 새로 만든다)
const eventCondMalformedSeen = new Set();    // 생애당 사건 1회 진단용 키('EVENTS:' + id). startLife 에서 비운다(S 밖)
const ECOND_PRIM = v => v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean';
// 같은 realm 의 기본 프로토타입은 전역 Array/Object 가 아니라 **리터럴에서** 얻는다. 시험 하네스가 vm 샌드박스에 호스트의 Array·Object 를
// 넣으면(test_runner.js sandbox) 전역 Array.prototype 은 호스트 것이지만, 같은 스크립트의 리터럴(events.js 데이터 포함)은 이 컨텍스트의
// 기본 프로토타입을 쓴다. 리터럴 기준이면 게임 코드와 사건 데이터가 같은 기본 프로토타입을 비교한다(LUCK-10).
const ECOND_ARRAY_PROTO = Object.getPrototypeOf([]), ECOND_OBJECT_PROTO = Object.getPrototypeOf({});
// LUCK-20: 입력 객체는 이 realm 의 Object.prototype 을 직접 상속한 리터럴 객체만 허용한다. null 프로토타입 원본은 realm 을 구별할 수 없으므로
// (다른 realm 의 Object.create(null) 도 같아 보임) 거부한다. 정적 EVENTS 의 조건은 모두 리터럴이라 영향 없음(LK-11e). 스냅숏 **출력**만 null 프로토타입이다.
function ecPlainObjProto(v) { return Object.getPrototypeOf(v) === ECOND_OBJECT_PROTO; }
function ecOwnDataValues(v) {   // 자체 키가 모두 열거 가능한 데이터 속성이고 Symbol 키가 없으면 [키, 값] 목록, 아니면 null
    if (Object.getOwnPropertySymbols(v).length) return null;
    const out = [];
    for (const k of Object.getOwnPropertyNames(v)) {
        const d = Object.getOwnPropertyDescriptor(v, k);
        if (!d || !d.enumerable || !('value' in d)) return null;
        out.push([k, d.value]);
    }
    return out;
}
function ecSnapArray(v) {   // LUCK-15: length 는 유일하게 허용하는 비열거 자체 속성. 인덱스 0..n-1 연속 자체 데이터 속성, 원소는 원시값
    if (!Array.isArray(v) || Object.getPrototypeOf(v) !== ECOND_ARRAY_PROTO) return null;
    if (Object.getOwnPropertySymbols(v).length) return null;
    const ld = Object.getOwnPropertyDescriptor(v, 'length');
    if (!ld || !('value' in ld) || ld.enumerable || !Number.isInteger(ld.value) || ld.value < 0) return null;
    const n = ld.value, names = Object.getOwnPropertyNames(v);
    if (names.length !== n + 1) return null;   // 구멍·추가 키 거부
    const out = [];
    for (let i = 0; i < n; i++) {
        const d = Object.getOwnPropertyDescriptor(v, String(i));
        if (!d || !d.enumerable || !('value' in d) || !ECOND_PRIM(d.value)) return null;
        out.push(d.value);
    }
    return out;
}
function ecSnapObject(v) {   // min·max 등: 같은 realm 일반 객체, 값은 원시값
    if (v === null || typeof v !== 'object' || Array.isArray(v) || !ecPlainObjProto(v)) return null;
    const kv = ecOwnDataValues(v); if (!kv) return null;
    const out = Object.create(null);
    for (const [k, x] of kv) { if (!ECOND_PRIM(x)) return null; out[k] = x; }
    return out;
}
// 형식 단계: { ok:true, snap } | { ok:false, reason }. undefined → 빈 조건(Object.create(null)), null → 형식 위반(LUCK-11·18).
function eventCondSnapshot(c) {
    try {
        if (c === undefined) return { ok: true, snap: Object.create(null) };
        if (c === null || typeof c !== 'object' || Array.isArray(c) || !ecPlainObjProto(c)) return { ok: false, reason: 'cond_not_plain' };
        const kv = ecOwnDataValues(c); if (!kv) return { ok: false, reason: 'cond_props' };
        const snap = Object.create(null);
        for (const [k, v] of kv) {
            if (ECOND_PRIM(v)) snap[k] = v;
            else if (Array.isArray(v)) { const a = ecSnapArray(v); if (!a) return { ok: false, reason: 'array:' + k }; snap[k] = a; }
            else { const o = ecSnapObject(v); if (!o) return { ok: false, reason: 'value:' + k }; snap[k] = o; }
        }
        return { ok: true, snap };
    } catch (err) { return { ok: false, reason: 'exception' }; }
}
function noteEventCondMalformed(e, reason) {   // 진단은 S 밖(followupDiagLog), 생애·사건당 1회
    const key = 'EVENTS:' + (e && e.id);
    if (eventCondMalformedSeen.has(key)) return;
    eventCondMalformedSeen.add(key);
    followupDiag('event_cond_malformed', { eventId: e && e.id, reason });
}

// ── F1D4A N4B 성찰 지점(D-N4B r2, 사용자 결정 2026-12-01 N4B-1 다 · 2 가 · 3 · 4 가 · 5 가 · 6 가) ──
// 결과 불변: 하네스(startLife 직접 호출)에서는 카드가 나타나지 않고 S 를 쓰지 않는다. 카드는 난수를 쓰지 않는다.
// 카드가 바꾸는 S 는 reflections 하나뿐이다(불변 교체). 화면 출력은 DOM 전용이며 logHistory 에 남기지 않는다. 문자열은 textContent 로만 넣는다.
// 나이 · 질문 문안 · 장수 종족 정의(MODS.races rate > 1)는 게임 고유(원작 근거 아님).
let reflectionUiNext = false, reflectionUiLifeGen = 0, reflectionResume = null, reflectionOffMemory = null;   // 모두 S 밖
const REFLECTION_KEY = 'danmachi-life.reflection.off';
const REFLECTION_MAX = 8, REFLECTION_TEXT_MAX = 120;
const REFLECTION_POINTS = Object.freeze([
    { id: 'r5', age: 5, q: '이 아이가 처음으로 갖고 싶었던 것은 무엇이었을까?' },
    { id: 'r15', age: 15, q: '팔나를 받을 수 있는 나이가 가까워졌다. 이 아이는 어떤 삶을 그리고 있을까?' },
    { id: 'r30', age: 30, q: '지금 곁에 있는 사람들 가운데, 오래 함께하고 싶은 사람은 누구인가?' },
    { id: 'r50', age: 50, q: '지금까지의 길에서 가장 다시 걷고 싶은 하루는 언제였는가?' },
    { id: 'r70', age: 70, q: '이 삶이 다음 세대에 남길 한 가지는 무엇인가?' },
    { id: 'r100', age: 100, longLived: true, q: '같은 세대 사람들이 대부분 떠난 지금, 무엇이 이 삶을 이어 가게 하는가?' },
    { id: 'r150', age: 150, longLived: true, q: '같은 세대 사람들이 대부분 떠난 지금, 무엇이 이 삶을 이어 가게 하는가?' },
    { id: 'r200', age: 200, longLived: true, q: '같은 세대 사람들이 대부분 떠난 지금, 무엇이 이 삶을 이어 가게 하는가?' }].map(p => Object.freeze(p)));
function reflectionOff() {
    if (reflectionOffMemory !== null) return reflectionOffMemory;
    try { return typeof localStorage !== 'undefined' && localStorage.getItem(REFLECTION_KEY) === '1'; } catch (_) { return false; }   // 읽기 실패 = 켜짐(C6)
}
function setReflectionOff(off) {
    reflectionOffMemory = !!off;   // 저장 실패해도 이 페이지에서는 반영
    try { if (typeof localStorage !== 'undefined') { if (off) localStorage.setItem(REFLECTION_KEY, '1'); else localStorage.removeItem(REFLECTION_KEY); } } catch (_) {}
}
function isLongLivedRace() { const r = MODS.races[S && S.race && S.race.id]; return !!r && Number(r.rate) > 1; }
function reflectionPointAt(age) {
    const p = REFLECTION_POINTS.find(x => x.age === age);
    if (!p || (p.longLived && !isLongLivedRace())) return null;
    return p;
}
function reflectionDue() {   // 판정 전용: S 쓰기 0 · 난수 0. 예외는 null
    try {
        if (!S || reflectionUiLifeGen !== lifeGen || lifeGen === 0) return null;
        const auto = $('auto'); if (auto && auto.checked) return null;
        if (reflectionOff()) return null;
        const p = reflectionPointAt(S.age);
        if (!p) return null;
        const list = Array.isArray(S.reflections) ? S.reflections : [];
        if (list.length >= REFLECTION_MAX || list.some(r => r && r.point === p.id)) return null;
        return p;
    } catch (_) { return null; }
}
function reflectionText(v) {
    if (typeof v !== 'string') return null;
    const t = Array.from(v.trim()).slice(0, REFLECTION_TEXT_MAX).join('').trim();
    return t || null;
}
function addReflection(p, raw) {   // 불변 교체. 같은 지점 · 8개 초과는 거부
    const list = Array.isArray(S.reflections) ? S.reflections : [];
    if (!p || list.length >= REFLECTION_MAX || list.some(r => r && r.point === p.id)) return false;
    S.reflections = Object.freeze([...list, Object.freeze({ point: p.id, age: S.age, physicalAge: S.phase, text: reflectionText(raw) })]);
    return true;
}
function regionName(id) { const o = gachaData.origins.find(x => x.id === id); return o ? o.label : String(id); }
function reflectionSummary() {
    const ageText = S.phase + 2 <= S.age ? `${S.age}세 (체감 ${S.phase}세)` : `${S.age}세`;
    return [`나이: ${ageText}`, `사는 곳: ${regionName(S.residence && S.residence.regionId)}`, `직업: ${JOB_LABELS[S.job] || S.job}`,
        `소속: ${S.familia ? S.familia.label : '없음'}`, `레벨: ${levelLabel()}`, `가족: ${describeRelations()}`,
        ...(S.temperament && TEMPERAMENTS[S.temperament.id] ? [`기질: ${TEMPERAMENTS[S.temperament.id]}`] : [])];
}
function showReflection(p, skipped) {
    if (haltedEntry('showReflection')) return;
    const token = reflectionResume = { gen: lifeGen, skipped, point: p.id };
    const first = !(Array.isArray(S.reflections) && S.reflections.length);
    const box = document.createElement('div');
    box.className = 'entry reflection';
    const line = (text, cls) => { const d = document.createElement('div'); if (cls) d.className = cls; d.textContent = text; box.appendChild(d); return d; };
    line(`잠시 멈춤 — ${S.age}세`, 'reflect-title');
    reflectionSummary().forEach(t => line(t, 'reflect-summary'));
    const question = line(p.q, 'reflect-question');
    const noteLine = line('어떤 답을 골라도 생애 결과는 바뀌지 않습니다. 고른 말은 끝 화면의 \'남긴 말\'에 모입니다.', 'reflect-note');
    ptDecorateReflection(box, question);   // PT-1: 이 아이에 대해 더 보기(읽기 전용, 파일 끝)
    $('log').appendChild(box);
    if (box.scrollIntoView) { box.scrollIntoView({ block: 'nearest' }); if (noteLine.scrollIntoView) noteLine.scrollIntoView({ block: 'nearest' }); }   // 카드가 길어도 질문이 보이게
    const button = (label, kind, fn, host) => { const b = document.createElement('button'); b.className = 'choice'; b.textContent = label; (b.dataset || (b.dataset = {})).reflection = kind; b.onclick = fn; (host || $('choices')).appendChild(b); return b; };
    // UI-1(루카 2026-12-23): 답은 선택지로 고른다. '직접 적기'도 선택지 하나 — 누르면 바로 아래에 글 칸과 '적어 두기'가 열린다(해는 넘어가지 않음).
    const leave = raw => { const t = reflectionText(raw); if (t && reflectionResume === token) line(`남긴 말: ${t}`, 'reflect-answer'); return closeReflection(token, p, raw); };
    ptReflectionAnswers(p, button, leave);   // 답 단추들 · 직접 적기(파일 끝 쪽) — 난수 지점의 줄 번호를 옮기지 않으려고 따로 둔다
    button('마음에 담기', 'keep', () => closeReflection(token, p, null));
    if (first) button('다음부터 띄우지 않기', 'off', () => { setReflectionOff(true); try { const rs = $('reflect-show'); if (rs) rs.checked = false; } catch (_) {} closeReflection(token, p, null); });   // LT-R3(2026-12-24): 시작 화면 확인란도 함께 끈다(표시 전용, S · 난수 무관) — 전에는 확인란이 켜진 채로 남아 다음 생애의 기록 설정(reflect)이 실제와 달라 재연 검증에서 걸렀다
    return true;
}
function closeReflection(token, p, raw) {
    if (haltedEntry('closeReflection')) return;
    if (!token || reflectionResume !== token || token.gen !== lifeGen) { followupDiag('reflection_stale', { point: p && p.id }); return; }
    addReflection(p, raw);
    return nextYear();   // 같은 해의 수여 카드 확인 · 사건 추첨으로 이어 간다(reflectionResume 소비)
}

function nextYear() {
    if (haltedEntry('nextYear')) return;   // H1 정지 가드
    // T1-F: 후속 선택이 남아 있으면 다음 해로 넘어가지 않는다(DOM·RNG·상태 변경보다 먼저 검사).
    if (S && S.pendingFollowup) { followupDiag('nextyear_blocked'); return; }
    // F1D4A N4B(D-N4B r2 §3): 성찰 카드를 닫고 돌아온 경우 그해 나이 증가·사망 판정을 다시 하지 않고 수여 카드 확인·사건 추첨부터 이어 간다(난수 0)
    let resume = false, skipped = 0;
    if (reflectionResume) { if (reflectionResume.gen === lifeGen) { resume = true; skipped = reflectionResume.skipped; } reflectionResume = null; }
    $('choices').innerHTML = '';
    if (!resume && falnaOfferReady()) { renderStats(); return showEvent(falnaOfferEvent()); }   // D-9 R3-2: 1년 규칙에 막히면 카드 보류(표지 유지)   // F1D4A P-8(P8-B): 입단 직후 같은 해 수여 대기 → 해를 넘기기 전에 결정 카드
    while (true) {
      if (!resume) {
        const aging = GameCore.Aging.advanceYear(S, MODS);
        handleRelationEvents(GameCore.Relations.advanceYear(S, MODS)); b2fYearly(); b2hYearly(); b2mYearly(); w3b4Yearly();   // B2 가족(#21 · #22): 관문 꺼지면 아무것도 안 함(난수 0)
        if (S.age <= 2) recordChildhood(S.age);   // 0~2세는 사건이 없어도 성장 기록을 남긴다(난수 소비 없음)
        if (S.age >= 3 && S.age <= 11 && recordTalentSign(S.age)) b2hRevealAfterSign();   // F1D4A N4-4c: 재능의 징후(기록만, 난수 소비 없음) · B2H reveal: 숨긴 재능은 징후 직후 공개(관문 꺼짐 = 아무것도 안 함)
        markFalnaDue();   // F1D4A P-8(P8-B): 이전 checkFalna()(즉시 수여) → 수여 대기 표지
        yearlyActivity(); devAbilityYearlyGrowth();   // W-1d: 발전 어빌리티 랭크 성장(관문 W1_GATES.growth 꺼지면 아무것도 안 함, 난수 0)
        if (S.phase > 60) S.hp -= aging.rate;
        else recoverYearly(aging.rate);
        tryRescue();   // 연간 피해 직후, 사망 판정 전에 구조 포션 사용
        if (S.hp <= 0) { S.cause = '몸이 더는 버티지 못했다.'; return endLife(); }
        const naturalDeathChance = GameCore.Aging.naturalDeathChance(S.phase, aging.rate);
        if (S.phase > 65 && Math.random() < naturalDeathChance) { S.cause = '긴 생을 마치고 조용히 눈을 감았다.'; return endLife(); }
        const reflectPoint = reflectionDue();   // F1D4A N4B: 사람이 연 생애 · 자동 꺼짐 · 지점 나이에서만(하네스에서는 언제나 null, S 읽기만)
        if (reflectPoint) { renderStats(); return showReflection(reflectPoint, skipped); } else b2AutoReflectionMark();   // B2-1 #8(루카 결정 2026-12-07 B2-8 가): 자동 진행 중이면 멈추지 않고 표시 한 줄(DOM 전용, S · 난수 0)
      }
        resume = false;
        if (falnaOfferReady()) { renderStats(); if (skipped) say(`평온하게 ${skipped}년이 흘렀다.`, 'result'); return showEvent(falnaOfferEvent()); }   // F1D4A P-8(P8-B): 그해 사건 표시 단계에서 결정 카드(추첨 없음)
        const yearCondSnaps = new Map();   // 이번 추첨에서만 쓰는 사건 → 조건 스냅숏(후보 레코드 연결용, 매년 새로 만든다)
        const pool = EVENTS.filter(e => {
            const count = S.eventCounts[e.id] || 0;
            const last = S.lastEventPhase[e.id];
            if (e.system) return false;   // F1D4A P-8: 시스템 사건(falna_offer)은 추첨하지 않는다(대기 표지로만 표시)
            if (e.id === 'falna_request' && falnaGrantBlocked()) return false;   // D-9 R3-5 가: 1년 규칙에 막힌 동안 다시 청하기는 후보에서 뺀다
            if (e.once && S.done.includes(e.id)) return false;
            if (!e.once && count >= (e.maxTimes || 2)) return false;
            if (last != null && S.phase - last < (e.cool || 2)) return false;
            // F1D4A D-LUCK 엔진 경계(LUCK-1·6~8·12): 사건 조건은 형식 검사를 통과한 스냅숏으로만 판정한다. 위반이면 후보에서 제외(fail-closed).
            const cs = eventCondSnapshot(e.cond);
            if (!cs.ok) { noteEventCondMalformed(e, cs.reason); return false; }
            yearCondSnaps.set(e, cs.snap); if (hs15Skip(e, cs.snap)) return false;   // 후보가 되지 않은 사건의 스냅숏은 후보 레코드에 연결되지 않으므로 쓰이지 않는다 · #15 장면 빼기(파일 끝, 관문 HS15_GATES.skip 꺼지면 언제나 false = 이전과 같음)
            return match(cs.snap, e) && visibleChoices(e).length > 0;   // E-1.2 ⑩: 보이는 선택지 0개 사건은 추첨 전에 제외
        }).map(e => { const rec = { ...e, w: e.w * (S.recentEvents.slice(-4).includes(e.id) ? 0.12 : 1) * b2FocusWeight(e) }; eventCondSnapByCand.set(rec, yearCondSnaps.get(e)); return rec; }).filter(pt3gKeep);   // PT3-G: 관문 꺼짐 = 모두 남김(후보 · 가중치 그대로)
        const e = getRandomItemByWeight([...pool, { w: 5, none: true }], 'w'); b2FocusAfterDraw();   // FK-1: 초점은 플레이어가 바꿀 때까지 유지, 여기서는 화면 칸만 맞춘다(S · 난수 0)
        if (!e.none) {
            // E-1.2 ⑫: 표시 전 재검사(정상 흐름에서는 ⑩ 과 같은 결과). 실패하면 진단을 남기고 "사건 없음"과 똑같이 처리한다.
            const recSnap = eventCondSnapByCand.get(e);   // LUCK-12: ⑩ 에서 만든 같은 스냅숏을 다시 쓴다(원본 e.cond 를 다시 읽지 않음). 없으면 fail-closed
            const condOk = !!recSnap && match(recSnap, e), visOk = condOk && visibleChoices(e).length > 0;
            if (!condOk || !visOk) {
                followupDiag('event_recheck_failed', { where: 'nextYear', part: !condOk ? 'cond' : 'choices', eventId: e.id });
                if (S.age > 2) skipped++;
                continue;
            }
            renderStats();
            if (skipped) say(`평온하게 ${skipped}년이 흘렀다.`, 'result');
            return showEvent(e);
        }
        if (S.age > 2) skipped++;   // 0~2세는 성장 기록이 이미 남았으므로 '평온하게 N년' 집계에서 뺀다
    }
}

// ── P2 보완 4(신뢰 경계 A안): 사용자 입력 경계 = 사건 선택지 버튼의 클릭 경로 ─────────────────────────────
//   choose()·chooseBody() 는 UI 보안 경계가 아니라 엔진·시험 하네스 전용 내부 API다. 합성 선택지 직접 호출은 그대로 허용한다
//   (이 조치는 직접 호출의 임의 객체 입력을 막지 않는다). 실제 EVENTS 는 신뢰된 정적 사건 데이터로 취급하고(Node 시험에서 Proxy 0·
//   일반 객체 선택지를 강제), 콘솔·페이지 코드를 임의 실행할 수 있는 사용자는 위협 모델 밖이다.
//   showEvent 는 표시할 때마다 표시 기록 { seq, event } 를 만들고 버튼이 그 기록·사건·선택지 참조를 캡처한다.
//   클릭 시 ① 그 표시가 지금 활성 표시인가(stale_button) ② 캡처한 사건 객체의 원본이 실제 EVENTS 에 있는가(event_not_in_events, 아래 eventSourceInEvents)
//   ③ 활성 사건이 캡처한 사건과 같은 객체이고 아직 해결되지 않았는가(event_not_active) ④ 선택지가 그 사건 choices 의 실제 참조인가
//   (choice_not_in_event) 를 객체 참조로 확인한다. 실패하면 choose() 를 부르지 않는다(효과·확률 판정·난수 0). 표시 기록은 S 밖이다.
let eventShowSeq = 0, activeEventShow = null;
// 표시된 사건 e 의 원본을 실제 EVENTS 에서 객체 참조로 찾는다. nextYear 는 가중치를 조정한 얕은 복사본({ ...e, w })을 표시하므로
//   "원본 자체(src === e)" 또는 "같은 id 이고 choices 배열이 원본과 같은 참조(src.choices === e.choices)"인 경우만 인정한다(id 문자열만으로는 인정 안 함).
function eventSourceInEvents(e) {
    if (!e || typeof e !== 'object' || !Array.isArray(EVENTS)) return null;
    for (let i = 0; i < EVENTS.length; i++) {
        const src = EVENTS[i];
        if (src === e || (src && src.id === e.id && Array.isArray(src.choices) && src.choices === e.choices)) return src;
    }
    return null;
}
function eventChoiceClickCheck(show, e, ch) {
    try {
        if (!S) return 'no_state';
        if (!show || show !== activeEventShow) return 'stale_button';
        if (!eventSourceInEvents(e)) return 'event_not_in_events';
        if (show.event !== e || S.currentEventId !== e.id) return 'event_not_active';
        if (!choiceInEvent(ch, e)) return 'choice_not_in_event';
        return null;
    } catch (err) { return 'click_check_error'; }
}
function clickEventChoice(show, e, ch) {
    const why = eventChoiceClickCheck(show, e, ch);
    if (why) { followupDiag('choice_click_rejected', { eventId: S ? (S.currentEventId ?? null) : null, reason: why }); return; }
    return choose(ch);
}
function showEvent(e) {
    if (haltedEntry('showEvent')) return;   // H1 정지 가드(반환 undefined)
    // E-1.3: 보이는 선택지가 0개면 상태·연표·버튼·타이머·난수를 건드리기 전에 false. 사건 조건은 다시 보지 않는다(nextYear ⑫ 의 책임).
    const vis = visibleChoices(e);
    if (vis.length === 0) { followupDiag('event_no_visible_choice', { where: 'showEvent', eventId: e.id }); return false; }
    S.currentEventId = e.id;   // v1.7.8-2i: 기록 전용, choose() 의 finally 에서 null
    const show = activeEventShow = { seq: ++eventShowSeq, event: e };   // P2 보완 4: 이번 표시(버튼이 캡처)
    say(e && /^b4_/.test(e.id) && typeof b4EventText === 'function' ? b4EventText(e) : ptEventText(e), 'event', S.age);   // PT-1: 화면 문구(B2H 부모의 과거 · 단야 없는 대장장이 사건, 파일 끝). 사건 데이터는 그대로   // B2H 부모의 과거: 사건 데이터는 평범한 문자열 그대로, 화면 본문만 그 아이의 부모 · 옛 직업으로(2026-12-10 활성화 때 engine_p2 PF-14a 접근자 검출로 getter 대신)   // 2026-12-11 W3 · B4: 동료 · 승진 사건 본문은 b4EventText(파일 끝 W3/B4 블록) — main PT-1 병합 때 두 줄을 합침
    if (e.once) S.done.push(e.id);
    S.eventCounts[e.id] = (S.eventCounts[e.id] || 0) + 1;
    S.lastEventPhase[e.id] = S.phase;
    S.recentEvents.push(e.id);
    if (S.recentEvents.length > 8) S.recentEvents.shift();
    vis.forEach(ch => {   // E-1.4: 보이는 선택지만 버튼으로 만든다
        const b = document.createElement('button');
        b.className = 'choice'; b.textContent = ch.label; applyChoiceHint(b, ch);   // B1a #27 · #30: 효과 방향 · 자동 기본 표시(data 속성만, 글자 · 상태 · 난수 불변)
        if (Number.isInteger(e.autoChoice) && e.choices[e.autoChoice] === ch) (b.dataset || (b.dataset = {})).auto = 'default';   // F1D4A P-8(P8-D): 자동 진행 기본 선택 표식(난수 0)
        b.onclick = () => clickEventChoice(show, e, ch);   // P2 보완 4: 클릭 시 참조 재검증 후 choose()
        $('choices').appendChild(b);
    });
    if ($('auto').checked) { const own = [...$('choices').querySelectorAll('button')]; scheduleAuto(() => {   // 2026-12-24 RN-AUTO: 이 사건의 단추를 기억
        const bs = [...$('choices').querySelectorAll('button')].filter(x => own.includes(x)); if (!bs.length) return;   // 사람이 먼저 골라 화면이 바뀌었으면 남은 예약은 아무것도 누르지 않는다(난수 0) — 다음 화면을 대신 누르던 문제
        const def = [...bs].find(x => x.dataset && x.dataset.auto === 'default');   // F1D4A P-8(P8-D): 기본 선택이 있으면 그것(난수 0)
        if (def) def.click(); else if (bs.length) bs[Math.floor(Math.random() * bs.length)].click();
    }, 800); }
    return true;   // E-1.3: 정상 표시
}

function choose(ch) {
    if (haltedEntry('choose')) return;   // H1 정지 가드
    try { return chooseBody(ch); }
    finally { if (S) S.currentEventId = null; }   // v1.7.8-2i(d-2): 조기 반환·예외에서도 초기화
}
function chooseBody(ch) {
    if (haltedEntry('chooseBody')) return;   // H1 정지 가드
    // E-1.4: 숨긴 선택지 직접 호출 거부(choices 비우기·확률 판정 전). 상태·난수 불변.
    //   P2 보완: visibleChoices 와 같은 규칙(choiceVisible). cond 가 falsy 이거나 형식이 틀려도 거부한다. 진단에 이유(cond_malformed / cond_unmet)를 남긴다.
    //   P2 보완 2·3: 선택지·cond 검증은 표시와 같은 choiceVerdict 한 번으로 한다(choices 비우기 전). 이유: choice_not_object / cond_malformed / cond_unmet.
    const verdict = choiceVerdict(ch, EVENTS.find(x => x.id === S.currentEventId));
    if (!verdict.ok) {
        followupDiag('hidden_choice_rejected', { eventId: S.currentEventId ?? null, reason: verdict.reason });
        return;
    }
    $('choices').innerHTML = '';
    let r = ch;
    if (ch.chance) {
        const c = ch.chance;
        let p = getChoiceProbability(c);
        if (c.stat === 'power') {
            const boost = GameCore.Items.takePowerBoost(S, p);
            if (boost) {
                p = getChoiceProbability(c, boost.bonus);
                say(`[${boost.label}]을(를) 사용했다.` + (boost.remaining > 0 ? ` (남은 횟수 ${boost.remaining})` : ' 더는 쓸 수 없게 되었다.'), 'result');
            }
        }
        r = Math.random() < p ? c.ok : c.fail;
    }
    const bad = r.fx && (r.fx.die || r.fx.hp < -30); recordChoicePick(ch, r);   // W-1 r5: 고른 선택지 · 판정 결과 횟수(난수 0, 발전 어빌리티 자격 전용)
    say(r.text, 'result' + (bad ? ' bad' : ''));
    apply(r.fx);
    if (!(r.fx && r.fx.die)) tryRescue();
    
    if (r.fx && r.fx.die) {
        if (typeof r.fx.die === 'string') {
            const ending = gachaData.endings.find(e => e.id === r.fx.die);
            S.cause = ending ? ending.label : r.text;
        } else {
            S.cause = r.text;
        }
        return endLife();
    }
    
    if (S.hp <= 0) { 
        S.cause = (r.fx && r.fx.hp <= -20) ? r.text + ' 끝내 상처를 이겨 내지 못했다.' : '쌓인 피로와 세월 탓에 몸이 끝내 버티지 못했다.'; 
        return endLife(); 
    }
    recordReachFloor(r);   // F1D4A N3-a(N3-1 (가)·N3-2 (가)): 두 사망 판정을 통과한 생존 경로에서만 기록. 예외를 밖으로 던지지 않는다(C5·C6). 난수 0
    
    // F1D4A P4(F-A2, D-REGION §8.5.3): 입단 성공 표시를 'relocate' 후속 선택으로 바꾼다. 사망 경로는 위에서 이미 반환했으므로 여기 오지 않는다.
    //   다른 후속 선택이 이미 보류 중이면(중첩 금지) 진단 relocation_offer_conflict 를 남기고 제안을 버린다. 표시는 어느 쪽이든 지운다.
    if (S.pendingRelocationOffer) {
        const offer = S.pendingRelocationOffer; S.pendingRelocationOffer = null;
        if (S.pendingFollowup) followupDiag('relocation_offer_conflict', { familiaId: offer.familiaId, path: offer.path });
        else createFollowup('relocate', { familiaId: offer.familiaId, path: offer.path });
    }
    // T1-F(C27): 사망·HP 0 판정을 지난 생존 경로에서만 후속 선택 화면을 띄운다. '다음 해로' 는 선택 처리 후에 만든다.
    if (S.pendingFollowup) {
        S.pendingFollowup.phase = 'awaiting_choice';
        if (renderFollowup()) return;
        followupDiag('followup_render_failed'); S.pendingFollowup = null;
    }
    renderNextYearButton();
}
function renderNextYearButton() {
    const b = document.createElement('button');
    b.textContent = '다음 해로'; b.onclick = nextYear;
    $('choices').appendChild(b);
    if ($('auto').checked) scheduleAuto(() => b.isConnected && b.click(), 600);
    ptAfterNextYearButton(b);   // PT-1: 시간 흐름 · 막대(자동 결정 꺼져 있고 시간 흐름 켜졌을 때만 예약, 파일 끝)
}

// ── 후속 선택 공통부. 사건 id 를 하드코딩하지 않는다(문맥은 pending.sourceEventId 로 복원). ──
// 보류 상태 생성: 난수 0, pending·followupSeq 외 게임 상태 변경 0. 이미 보류가 있으면 만들지 않는다(중첩 금지).
function createFollowup(kind, context) {
    if (haltedEntry('createFollowup')) return;   // H3 정지 가드
    if (!FOLLOWUP_KINDS[kind]) { followupDiag('followup_unknown_kind', { kind }); return false; }
    if (S.pendingFollowup) { followupDiag('followup_already_pending', { kind }); return false; }
    S.followupSeq = (S.followupSeq || 0) + 1;
    S.pendingFollowup = { seq: S.followupSeq, kind, phase: 'resolving_event', sourceEventId: S.currentEventId ?? null, context: { ...(context || {}) }, createdAt: S.age };
    return true;
}
// 화면 전용 출력(logHistory 에 남기지 않는다 — 후속 화면 표시만으로 게임 상태가 바뀌지 않게 한다, C29).
function sayDomOnly(text, cls = '') {
    const d = document.createElement('div');
    d.className = 'entry ' + cls;
    d.innerHTML = text;
    $('log').appendChild(d);
    d.scrollIntoView({ block: 'nearest' });
}
function followupOptions(p) {
    const kind = p && FOLLOWUP_KINDS[p.kind];
    const list = kind ? kind.options(S, p) : [];
    return Array.isArray(list) ? list.filter(o => o && typeof o.id === 'string') : [];
}
function renderFollowup() {
    if (haltedEntry('renderFollowup')) return;   // H1 정지 가드
    const p = S.pendingFollowup, kind = p && FOLLOWUP_KINDS[p.kind];
    const options = followupOptions(p);
    if (!kind || !options.length) return false;
    $('choices').innerHTML = '';
    sayDomOnly(typeof kind.prompt === 'function' ? kind.prompt(S, p) : kind.prompt, 'event');
    let stayButton = null;
    const relocateButtons = [];
    options.forEach(o => {
        const b = document.createElement('button');
        b.className = 'choice'; b.textContent = o.label;
        (b.dataset || (b.dataset = {})).followup = o.id;      // 러너·자동 진행이 난수 없이 고를 수 있게 하는 표식
        b.onclick = () => chooseFollowup(o.id);
        $('choices').appendChild(b);
        if (o.stay && !stayButton) stayButton = b;
        relocateButtons.push(b);
    });
    // F1D4A P4(F-A2-b, B1 (가)): 'relocate' 는 머묾 고정 처리보다 먼저 분기한다. 자동 진행이면 R2-relocate 콜백 하나만 예약하고 끝낸다(머묾 타이머 0).
    //   콜백 안에서 버튼 수 기준 1:1 무작위 선택(Math.random 1회). 수동 진행은 난수 0.
    if (p.kind === 'relocate') {
        if ($('auto').checked) scheduleAuto(() => { const b = relocateButtons[Math.floor(Math.random() * relocateButtons.length)]; if (b && b.isConnected) b.click(); }, 800);   // R2-relocate
        return true;
    }
    // 자동 진행(C21·C24): 무작위 클릭 대신 '지금 생활을 이어간다' 를 고정 선택한다(난수 호출 없음).
    if ($('auto').checked && stayButton) scheduleAuto(() => stayButton.isConnected && stayButton.click(), 800);
    return true;
}
function chooseFollowup(optionId) {
    if (haltedEntry('chooseFollowup')) return;   // H1 정지 가드
    const p = S.pendingFollowup;
    // a. 검증: 실패하면 상태·보류·화면을 바꾸지 않는다(중복 클릭·무효 선택 포함).
    if (!p || p.phase !== 'awaiting_choice' || !followupOptions(p).some(o => o.id === optionId)) { followupDiag('followup_invalid', { optionId }); return; }
    p.phase = 'resolving_choice'; $('choices').innerHTML = '';     // b. 확정
    S.currentEventId = p.sourceEventId;                             // c. 원래 사건 문맥 복원
    const rb = takeRollbackSnapshot();                              // d. 롤백 스냅숏
    try {
        withScope('followup', null, () => FOLLOWUP_KINDS[p.kind].resolve(S, optionId, p));   // e. 사건별 효과
    } catch (err) {
        progressHalted = true;                                      // X0 첫 문장: 이후 어떤 정리 단계가 실패해도 정지는 유지된다
        const cleanupErrors = [];
        const step = (name, fn) => { try { fn(); } catch (e) { try { cleanupErrors.push({ step: name, message: String(e && e.message) }); } catch (_) {} } };
        step('clearTimers', clearAutoTimers);                       // X0b
        step('observe', () => observeRollbackState(rb.ext));        // X1 직전(QA RB-2A): 예외 시점 관찰(복원 전, getter 호출 없음)
        step('rollback', () => restoreRollbackSnapshot(rb));        // X1
        let rbx = null;
        step('rollbackExt', () => { rbx = restoreRollbackSnapshotExt(rb.ext); });   // X1(확장, F1D4A N2-1 RB-1 (가)): 묶음별 격리·결과 보고
        step('verify', () => {                                      // X1-v: 범위 깊이는 finally 가 정리한다(E-1). 다르면 실패로 보고
            if (rb.ext && syncDepth !== rb.ext.syncDepth) { if (rbx && rbx.bundles) { rbx.bundles.syncDepth = { status: 'failed', value: syncDepth }; rbx.rollback = 'partial(failed)'; } }
        });
        // RB-1f·QA RB-1C: 롤백 실패 기록은 별도 단계다. 기록 자체가 실패하면 rollbackFailureUnrecorded 가 true 로 남고(성공으로 오인하지 않음),
        // cleanupErrors 에 'recordFailure' 로 따로 남는다. 롤백 결과(rbx)와 기록 성공 여부는 서로 다른 값이다. 정지·예외 재전파는 영향받지 않는다.
        const rollbackOk = !!rbx && rbx.rollback === 'ok';
        if (!rollbackOk) step('recordFailure', () => { rollbackFailureUnrecorded = true; writeRollbackFailureRecord(rbx); rollbackFailureUnrecorded = false; });
        step('render', renderStatsFromClone);                       // X2 (R-E)
        step('trimLog', () => trimLogNodesAfterSnapshot(rb.ext));   // X2b (RB-1e): 정지 안내보다 먼저
        step('notice', showHaltNotice);                             // X5b
        step('diag', () => followupDiag('followup_resolve_exception', { optionId, message: String(err && err.message), cleanupErrors: cleanupErrors.slice(), rollback: rbx ? { rollback: rbx.rollback, input: rbx.input } : null, failureRecorded: rollbackOk ? null : !rollbackFailureUnrecorded }));   // X3
        try { if (cleanupErrors.length) err.followupCleanupErrors = cleanupErrors; } catch (_) {}
        throw err;                                                  // X6 원래 예외를 그대로 다시 던진다('다음 해로' 는 만들지 않는다)
    } finally {
        S.pendingFollowup = null; S.currentEventId = null;         // f. 정리(단순 대입만)
    }
    if (S.hp <= 0) { S.cause = '쌓인 피로와 세월 탓에 몸이 끝내 버티지 못했다.'; return endLife(); }   // g. 방어 판정(후속 효과는 HP 를 바꾸지 않는다)
    renderStats();                                                  // 상태창 갱신(직업·고용처 표시). 지급이 없으면 apply 가 불리지 않아 갱신되지 않던 결함 수정(브라우저 검증에서 발견)
    renderNextYearButton();                                         // h.
}

// ── P6 D-ALIAS 이명(설계 D-ALIAS r1 · 구현 r1, 사용자 결정 AL-1 라 · AL-2 가 · AL-3 가 · AL-4 가 · AL-5 §3.5 · AL-6 가, 2026-12-02) ──
// 근거 등급: 이명 = 신회(3개월마다)에서 신들이 상급 모험자(Lv.2 이상)에게 주는 칭호 — 미확인(2차 인용, 본편 4권). 랭크업 때 바뀔 수 있음(벨 사례) — 미확인(2차 인용).
//   재심사 규칙 · 재료 우선순위 · 목록 · 해시 선택 · 문구는 전부 게임 고유 규칙이다.
// 규칙: Lv.2 이상으로 랭크업한 해마다 재심사한다. 첫 부여는 항상(AL-1 라, DA-4 대체). 이후에는 재료(key)가 지난 부여 때와 같으면 유지, 다르면 새 이명.
// 기록: S.alias = { id, text, source, key } (AL-6 가, 새 필드 없음). 매번 새 객체를 대입하고 기존 객체를 고치지 않는다(R1 롤백 값 필드 그대로).
// 난수 · S 쓰기 없음(순수 함수). 호출부(tryLevelUp)가 S.alias 대입과 연표 한 줄을 맡는다.
const ALIAS_STAT_ORDER = ['str', 'vit', 'dex', 'agi', 'mag'];   // 동률이면 이 순서(설계 r1 §3.3, ABIL 순서와 같음)
function aliasMaterial(stats) {
    const pools = gachaData.aliasPools || {};
    const ms = (S.milestones || []).map(m => m && m.id).filter(id => id && pools.milestone && pools.milestone[id]);
    if (ms.length) return { source: 'milestone', value: ms[ms.length - 1] };          // 1. milestone(가장 최근)
    const vals = ALIAS_STAT_ORDER.map((k, i) => Number.isFinite(stats && stats[i]) ? stats[i] : 0);
    const top = Math.max(...vals);
    if (top > 0) return { source: 'stat', value: ALIAS_STAT_ORDER[vals.indexOf(top)] }; // 2. 최고 능력치(동률 → 앞 순서)
    const race = S.race && S.race.id;
    if (race && pools.race && pools.race[race]) return { source: 'race', value: race }; // 3. 종족
    if (pools.job && pools.job[S.job]) return { source: 'job', value: S.job };          // 4. 직업
    return { source: 'fallback', value: 'fallback' };
}
function aliasPool(m) { const p = gachaData.aliasPools || {}; return m.source === 'fallback' ? p.fallback : (p[m.source] || {})[m.value]; }
function aliasIndex(len, age) {   // 설계 r1 §3.3-2: fnv(종족 · 출신지 · 재능 · 랭크업 나이) mod 길이. 주 난수 · S 불변
    const h = GameCore.Lineage.fnv(2166136261, JSON.stringify(['alias', S.race && S.race.id, S.origin && S.origin.id, S.talent && S.talent.id, age]));
    return len > 0 ? h % len : 0;
}
function hasAliasValue(a) { return !!(a && a.id && a.id !== 'none'); }
function aliasText(a) { return a ? (a.text != null ? a.text : a.label) : null; }   // 옛 형식(label) 호환: 합성 상태 · 이전 판 상태
// P3/N1 묶음 1 F1(사용자 승인 2026-12-03, DECISION_LOG v49): 공통 조사 함수. 끝 글자 받침으로 고른다.
// kind: '을를' · '이가' · '은는' · '과와' · '으로로'. '으로로' 는 받침 없음 · 받침 ㄹ 이면 '로'. 끝의 괄호 덧붙임(예: 파룸(소인족))은 떼고 본다.
// 한글이 아닌 끝 글자는 받침 없음으로 본다(aliasParticle 과 같은 규칙). aliasParticle 은 P6 연표 문구용으로 그대로 둔다.
const JOSA_PAIRS = Object.freeze({ '을를': ['을', '를'], '이가': ['이', '가'], '은는': ['은', '는'], '과와': ['과', '와'], '으로로': ['으로', '로'] });
function josa(word, kind) {
    const pair = JOSA_PAIRS[kind];
    if (!pair) throw new Error('josa: unknown kind ' + kind);
    const base = String(word == null ? '' : word).replace(/\s*\([^()]*\)\s*$/, '');
    const c = base.charCodeAt(base.length - 1);
    const jong = (c >= 0xAC00 && c <= 0xD7A3) ? (c - 0xAC00) % 28 : 0;
    if (kind === '으로로') return (jong === 0 || jong === 8) ? pair[1] : pair[0];
    return jong ? pair[0] : pair[1];
}
function aliasParticle(text, withBatchim, without) {   // 『…』 뒤 조사(받침 유무). 한글이 아니면 받침 없음으로 본다
    const c = String(text || '').charCodeAt(String(text || '').length - 1);
    return (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0) ? withBatchim : without;
}
function reviewAliasAtRankUp(prev, level, stats) {
    if (!(level >= 2)) return { alias: prev, line: null, kind: 'skip' };
    const m = aliasMaterial(stats), key = m.source + ':' + m.value;
    if (hasAliasValue(prev) && prev.key === key) {
        const t = aliasText(prev);
        return { alias: prev, kind: 'keep', line: `신회에서 기존 이명 『${t}』${aliasParticle(t, '이', '가')} 그대로 불리게 되었다.` };
    }
    const pool = aliasPool(m) || (gachaData.aliasPools || {}).fallback, names = (pool && pool.names) || [];
    const idx = aliasIndex(names.length, S.age), text = names[idx];
    if (text == null) return { alias: prev, line: null, kind: 'empty' };   // 목록 비정상(정적 시험이 막음): 상태 · 연표를 바꾸지 않는다
    const next = { id: m.source + '.' + m.value + '.' + idx, text, source: m.source, key };
    if (!hasAliasValue(prev)) return { alias: next, kind: 'grant', line: `신회에서 이명 『${text}』${aliasParticle(text, '을', '를')} 받았다.` };
    return { alias: next, kind: 'change', line: `신회에서 새 이명 『${text}』${aliasParticle(text, '이', '가')} 정해졌다. (이전: 『${aliasText(prev)}』)` };
}
function aliasDesc(a) {
    if (!hasAliasValue(a) || !a.source) return a && a.desc ? a.desc : null;
    const p = gachaData.aliasPools || {}, v = String(a.key || '').split(':')[1];
    const pool = a.source === 'fallback' ? p.fallback : (p[a.source] || {})[v];
    return pool ? pool.desc : null;
}
// 결과 화면 첫 줄들(AL-5). 이명이 없으면 "이명 없음 — 신회에서 정해진 이명이 없다." 한 줄
function aliasResultLines(a) {
    if (!hasAliasValue(a)) return ['이명 없음 — 신회에서 정해진 이명이 없다.'];
    const d = aliasDesc(a);
    return [`이명: 『${aliasText(a)}』`, ...(d ? [`- ${d}`] : [])];
}
// (P6 이전) 레벨 단계 이명. AL-3 가로 게임 흐름에서 쓰지 않는다(옛 단계 id 확인용으로만 남김).
function pickAlias() {
    const get = id => gachaData.aliases.find(a => a.id === id);
    if (S.level >= 7) return get('king');
    if (S.level >= 5) return get('braver');
    if (S.level >= 3) return get('chuuni');
    if (S.level >= 2) return get('rookie');
    return get('none');
}

function endLife() {
    if (haltedEntry('endLife')) return;   // H1 정지 가드
    // T1-F: 후속 선택 화면 표시 전(resolving_event)의 사망은 정상 처리하고 보류를 정리한다(C27).
    //       화면 표시 후(awaiting_choice)·선택 처리 중(resolving_choice)에는 생애를 끝내지 않는다. 기존 정리 작업보다 먼저 검사한다.
    { const p = S ? S.pendingFollowup : null;
      if (p && p.phase !== 'resolving_event') { followupDiag('endlife_blocked'); return; }
      if (p) { followupDiag('followup_discarded_on_death'); S.pendingFollowup = null; } }
    // F1D4A P4(D-REGION §8.5.3 r3.13): 실제로 생애를 끝내는 경우에만 이주 제안 표시·던전 접근 상태를 정리한다(위 가드에 막히면 여기 오지 않음).
    S.pendingRelocationOffer = null; S.dungeonAccess = null;
    // v1.7.8-2i(⑤): 예외로 남은 기준값 정리. 정상 진행에서는 항상 null.
    if (S.syncBaseline) { recoverFromBaseline(S.syncBaseline, null, 'recovered_at_life_end'); S.syncBaseline = null; }
    S.currentEventId = null;
    $('choices').innerHTML = '';
    // 규칙: 사망 시 체력은 0 으로 고정한다(음수 체력 상태를 결과에 남기지 않는다).
    S.hp = Math.max(0, Number.isFinite(S.hp) ? S.hp : 0);
    const aliasLines = aliasResultLines(S.alias);   // P6 D-ALIAS(AL-5): 표시만. S.alias 를 바꾸지 않는다
    const notes = [];
    if (S.flags.includes('liaris')) notes.push('동경이 꺾이지 않는 한 성장을 멈추지 않았던 사람.');
    if (S.flags.includes('xenos_friend')) notes.push('몬스터와 비밀스러운 유대를 맺었던 사람.');
    if (S.flags.includes('scholar')) notes.push('신성문자를 읽어 낼 줄 알았던 학자.');
    if (S.flags.includes('fisher')) notes.push('말년을 멜렌의 바닷가에서 보냈다.');
    if (GameCore.Relations.hasPartner(S)) notes.push('성인인 연인과 서로의 삶을 함께했다.');
    const lost = S.relations.filter(r => r && r.alive === false);
    if (lost.length) notes.push(`살아오며 ${lost.length}명의 가까운 이를 떠나보냈다.`);
    const kids = S.relations.filter(r => r && r.subType === 'child').length;
    if (kids) notes.push(`자녀 ${kids}명을 두었다.`);
    const milestones = S.milestones.length ? S.milestones.map(m => `- ${m.age}세: ${m.label}`).join('\n') : '없음';
    const timeline = S.logHistory.filter(x => x.type === 'event' || x.type === 'job').slice(-18).map(x => `${x.age}세: ${x.text}`).join('\n');
    const abilitySummary = S.level >= 1
        ? ABIL.map(([k, label]) => `${label} ${S.abil[k]}(${rankOf(S.abil[k])})`).join(' · ')
        : '';
    const lines = [
        ...(playerName ? [`${playerName}의 일생`] : []),   // B1a #25: 이름(표시 전용, S 밖)
        ...aliasLines,
        '',
        `${S.origin.label} 출신 ${GameCore.Lineage.raceLabel(S)}`,
        `소속: ${S.familia ? S.familia.label : '없음'}${S.employer ? ' (고용처: ' + S.employer.label + ')' : ''}`,
        `직업: ${JOB_LABELS[S.job] || S.job}`,
        `재능: ${S.talent.label}${typeof b2mTalentLine === 'function' ? b2mTalentLine(S) : ''}`,   // A2 늦게 발현(B2M): 발현한 생애만 덧붙임
        ...(S.temperament && TEMPERAMENTS[S.temperament.id] ? [`기질: ${TEMPERAMENTS[S.temperament.id]} 아이였다`] : []), ...(typeof b4SummaryLines === 'function' ? b4SummaryLines(S) : []),   // F1D4A N4-4c: 표시만 · B4 동기 · 직급(관문 켜짐에서 상태가 있을 때만)
        ''
    ];
    lines.push(`최고 레벨: ${(S.maxLevel || 0) >= 1 ? 'Lv.' + S.maxLevel : '팔나 없음'}${(S.maxLevel || 0) >= 1 && !hasFalna() ? ' (생애 말 팔나 봉인)' : ''}`);
    if ((S.levelHistory || []).length) lines.push('레벨 이력: ' + S.levelHistory.map(h => h.kind === 'falna' ? `${h.age}세 팔나 취득(Lv.1)` : h.kind === 'falna_again' ? `${h.age}세 팔나 재취득(Lv.${h.to})` : `${h.age}세 Lv.${h.from}→Lv.${h.to}`).join(' · '));
    if (S.level >= 1) lines.push(abilitySummary); { const das = devAbilitySummary(S); if (das) lines.push(das); }   // W-1a DA-6: 보유 발전 어빌리티(없으면 줄 없음)
    lines.push('');
    lines.push(`향년 ${S.age}세${S.phase + 2 <= S.age ? ` (체감 ${S.phase}세)` : ''} — ${heavyCause(S.cause)}`, `인연 ${S.bond} · 발리스 ${S.valis}`, '');
    lines.push(`소지품: ${S.items && S.items.length ? S.items.map(id => GameCore.Items.label(S, id)).join(', ') : '없음'}`, '', '일생의 업적', milestones);
    if (timeline) lines.push('', '주요 연표', timeline);
    if (S.raceSubtype && S.raceSubtype.canon === 'unverified') notes.push(`※ 수인 하위 유형 '${S.raceSubtype.label}'은 원작 근거가 확인되지 않은 비공식 게임 설정입니다.`);
    if (notes.length) lines.push('', ...notes);
    { const lt = lifeTexture(S); if (lt) lines.push('', `삶의 결: ${lt.label}`, lt.reason); }   // B1a #13: 표시 전용(계산은 S 읽기만)
    if (Array.isArray(S.reflections) && S.reflections.length) lines.push('', '남긴 말', ...S.reflections.map(r => `- ${r.age}세: ${r.text == null ? '(마음에 담아 두었다)' : r.text}`));   // F1D4A N4B: 결과 화면 표시(innerText)
    $('result-content').innerText = lines.join('\n');
    renderLifeMap(S); renderB1bResult(S); renderB1bSeed(); renderHeavyNotice(); renderB1bSources(S); renderPtFeedback(S); if (typeof u4RenderResult === 'function') u4RenderResult(S);   // PT-1 의견 보내기(파일 끝, 설문지 주소 없으면 아무것도 안 그림) · B1a #31: 인생 지도(연도 칸). 표시 전용 · B1b-1 #12 · #23 · #24(파일 끝)
    switchScreen('screen-result');
    window.scrollTo(0, 0);
}

// ── F1D4A N3-a: 던전 도달 층 기록(D-N3 r2 §3.5 C1~C8, 사용자 결정 2026-11-29 N3-1·N3-2·N3-5·N3-7·N3-8·N3-R) ──
// chooseBody 의 두 사망 판정(fx.die → endLife, S.hp <= 0 → endLife)을 통과한 뒤에만 불린다(사망 결과는 구조적으로 오지 않음).
// 읽는 값: 결과 객체 r 의 own 데이터 속성 fx.reachFloor, S.deepestFloor 뿐(C1). 접근자는 호출하지 않는다(C8).
// 쓰기: n > d 일 때 S.deepestFloor = n 한 번(C4·C7). 그 밖의 S 쓰기·난수·화면/연표 출력 0(N3-8 (가)).
// 예외: 본문 전체를 막고 밖으로 던지지 않는다. 진단 실패도 삼킨다(C5). 그래서 이주 제안·후속 선택·'다음 해로'가 언제나 이어진다(C6).
// 롤백: deepestFloor 는 RBX_VALUE_FIELDS 한 곳에 등록돼 있다(N3-R). 후속 선택 효과는 reachFloor 를 쓰지 않는다(N3-7, 정적 검사 S5b·S7).
const floorDiagLog = [];   // 층 기록 전용 진단(S 밖). lifeDigest·RNG 에 관여하지 않으며 복원 대상이 아니다.
function floorDiag(kind, extra) { try { floorDiagLog.push({ kind, eventId: (S && S.currentEventId) ?? null, ...(extra || {}) }); } catch (_) {} }
function recordReachFloor(r) {
    try {
        if (!r || typeof r !== 'object') return;
        const fxd = Object.getOwnPropertyDescriptor(r, 'fx');
        if (!fxd) return;                                                                    // C2: 효과 없음
        if (!('value' in fxd)) { floorDiag('reach_floor_malformed', { reason: 'fx_accessor' }); return; }   // C8
        const fx = fxd.value;
        if (!fx || typeof fx !== 'object') return;                                           // C2
        const nd = Object.getOwnPropertyDescriptor(fx, 'reachFloor');
        if (!nd) return;                                                                     // C2: 기록 데이터 없음 → 진단 0
        if (!('value' in nd)) { floorDiag('reach_floor_malformed', { reason: 'reach_accessor' }); return; }   // C8
        const n = nd.value;
        if (!(Number.isSafeInteger(n) && n >= 1)) { floorDiag('reach_floor_malformed', { reason: 'reach_value' }); return; }   // C3
        const dd = Object.getOwnPropertyDescriptor(S, 'deepestFloor');
        const d = dd && ('value' in dd) ? dd.value : undefined;
        if (!(Number.isSafeInteger(d) && d >= 0)) { floorDiag('reach_floor_malformed', { reason: 'deepest_value' }); return; }   // C3
        if (n > d) S.deepestFloor = n;                                                       // C4·C7: 단조 증가, 대입 한 번
    } catch (e) {
        try { floorDiag('reach_floor_exception', { message: String(e && e.message) }); } catch (_) {}   // C5
    }
}

// ── F1D4A N3-b: 층 자격 조건 판정(D-N3B r3 §2 F1a~F1f·F2·F2a·F2b, §2a J1~J5, 사용자 결정 2026-11-29 N3-6·N3-12·N3-13) ──
// match() 의 floorReach 분기(J1)에서만 불린다. 사건 경로(eventCondSnapshot 의 null 프로토타입 스냅숏)와 선택지 경로(choiceCondNormalize 스냅숏)를 같은 규칙으로 다시 검사한다(J4).
// 판정 전용: S 쓰기 0·난수 0·화면/연표 0(F3). getter 를 호출하지 않는다(F1d). 예외는 밖으로 던지지 않고 거짓(F1f).
// deepestFloor 는 이 함수 안에서만 읽는다 — floorReach 가 없는 조건에서는 읽지도 진단하지도 않는다(F2a).
// 진단: S 밖 floorDiagLog, 생애당 (종류, 사건 id) 1회(F2b·J5). 중복 방지 집합은 S 밖이며 startLife 에서 비운다.
const floorCondDiagSeen = new Set();
function floorCondDiag(kind, event) {
    try { const key = kind + ':' + (event && event.id); if (floorCondDiagSeen.has(key)) return; floorCondDiagSeen.add(key); floorDiag(kind, { condEventId: (event && event.id) ?? null }); } catch (_) {}
}
function floorReachOk(v, event) {
    let need;
    try {
        if (!choiceIsPlainObj(v) || Object.getOwnPropertySymbols(v).length) { floorCondDiag('floor_reach_cond_malformed', event); return false; }   // F1a·F1b
        const names = Object.getOwnPropertyNames(v);
        if (names.length !== 1 || names[0] !== 'min') { floorCondDiag('floor_reach_cond_malformed', event); return false; }                 // F1b·F1c
        const d = Object.getOwnPropertyDescriptor(v, 'min');
        if (!d || !d.enumerable || !('value' in d) || !(Number.isSafeInteger(d.value) && d.value >= 1)) { floorCondDiag('floor_reach_cond_malformed', event); return false; }   // F1d·F1e
        need = d.value;
    } catch (e) { floorCondDiag('floor_reach_cond_malformed', event); return false; }                                                      // F1f
    try {
        const dd = Object.getOwnPropertyDescriptor(S, 'deepestFloor');
        const have = dd && ('value' in dd) ? dd.value : undefined;
        if (!(Number.isSafeInteger(have) && have >= 0)) { floorCondDiag('deepest_floor_invalid_at_cond', event); return false; }             // F2
        return have >= need;                                                                                                                   // FR-가
    } catch (e) { floorCondDiag('deepest_floor_invalid_at_cond', event); return false; }
}

$('btn-start').addEventListener('click', () => {
    reflectionUiNext = true;   // F1D4A N4B: 시작 화면에서 연 생애(D-N4B r2 §1)
    ptApplyNameInput(); b1bPrepareSeed(); ptSeedName(); b1bPrepareBirth();   // B1a #25 · PT-1: 이름 칸을 읽는다(비면 무작위 이름, 표시 전용, S 밖 · 게임 난수 미사용) · B1b-2 #26: 이 생애 시드(파일 끝)
    switchScreen('screen-loading');
    setTimeout(startLife, 1500);
});
$('btn-retry').addEventListener('click', () => { switchScreen('screen-start'); renderB1bStart(); });   // B1b-1: 추모관 다시 그림
{   // F1D4A N4B-6: 시작 화면 "성찰 지점 보기" 확인란(저장 값 반영, 저장 실패해도 동작)
    const t = $('reflect-show');
    if (t) { t.checked = !reflectionOff(); t.addEventListener('change', () => setReflectionOff(!t.checked)); }
}
// F1D4A D-6(D6-5 가): 출생지 성장 편향 안내. 편향(>1)이 있는 칸만 적는다. 편향이 없으면 빈 문자열(줄 없음). 표시 전용 — 상태 · 난수 미사용
function originBiasHint(originId) {
    const bias = ((MODS.origins[originId] || {}).bias) || {};
    const names = ABIL.filter(([k]) => Number(bias[k]) > 1).map(([, label]) => label);
    if (!names.length) return '';
    const last = names[names.length - 1], code = last.charCodeAt(last.length - 1) - 0xAC00;
    const josa = code >= 0 && code <= 11171 && code % 28 !== 0 ? '이' : '가';
    return `<br>자란 땅의 영향: ${names.join(' · ')}${josa} 잘 오른다.`;
}
// ── B1a-1(DECISION_LOG v52 · v54 순서 B+, 결과 불변 화면 기능): #27 선택지 효과 방향 표시 · #28 육성 힌트 켜기/끄기 · #30 자동 결정 기본 선택 미리 보기 ──
//   표시 전용: S 를 쓰지 않고 난수를 부르지 않는다. 버튼 글자(textContent)는 그대로 두고 data-hint 속성과 CSS(::after)로만 보인다.
//   숨은 값(플래그 · 기질 · 확률 수치)은 보이지 않는다. 판정 선택지는 성공 · 실패 방향만 적는다. 문구는 게임 고유.
const HINT_KEY = 'danmachi.hintsOff';
let hintsOffMemory = null;
function hintsOff() {
    if (hintsOffMemory !== null) return hintsOffMemory;
    try { return typeof localStorage !== 'undefined' && localStorage.getItem(HINT_KEY) === '1'; } catch (_) { return false; }   // 읽기 실패 = 켜짐
}
function setHintsOff(off) {
    hintsOffMemory = !!off;
    try { if (typeof localStorage !== 'undefined') { if (off) localStorage.setItem(HINT_KEY, '1'); else localStorage.removeItem(HINT_KEY); } } catch (_) {}
    const c = $('choices'); if (c && c.classList) { if (off) c.classList.add('hints-off'); else c.classList.remove('hints-off'); }
}
const HINT_NUM = [['valis', '돈'], ['hp', '체력'], ['power', '힘'], ['bond', '인연'], ['feat', '위업']];
function fxHintParts(fx) {
    const out = [];
    if (!fx || typeof fx !== 'object') return out;
    if (fx.die) return ['죽음'];
    for (const [k, label] of HINT_NUM) { const v = Number(fx[k]); if (Number.isFinite(v) && v !== 0) out.push(k === 'feat' ? (v > 0 ? '위업' : '위업↓') : label + (v > 0 ? '↑' : '↓')); }
    if (fx.getItem) out.push('아이템');
    if (fx.job !== undefined || fx.leaveEmployer || fx.organization) out.push('일');
    if (fx.residence || fx.location) out.push('이동');
    if (fx.relationship || fx.relationshipEnd) out.push('관계');
    if (fx.recruit || fx.dropFamilia || fx.godReturn) out.push('파밀리아');
    if (fx.falnaAccept) out.push('팔나 받음'); else if (fx.falnaRequest) out.push('팔나 청함'); else if (fx.falnaDecline) out.push('팔나 미룸');
    return out;
}
function choiceHint(ch) {
    if (!ch || typeof ch !== 'object') return '';
    if (ch.chance && typeof ch.chance === 'object') {
        const ok = fxHintParts(ch.chance.ok && ch.chance.ok.fx), fail = fxHintParts(ch.chance.fail && ch.chance.fail.fx);
        return '판정 · 성공 ' + (ok.length ? ok.join(' ') : '변화 적음') + ' / 실패 ' + (fail.length ? fail.join(' ') : '변화 적음');
    }
    return fxHintParts(ch.fx).join(' ');
}
function applyChoiceHint(b, ch) {
    try {
        const ds = b.dataset || (b.dataset = {}), h = choiceHint(ch);
        if (h) ds.hint = h;   // #30 자동 기본 선택 표시는 showEvent 가 붙이는 data-auto="default" 를 CSS 가 그대로 쓴다
    } catch (_) {}   // 표시 실패는 진행에 영향 없음
}
{   // B1a #28: 진행 화면 "육성 힌트" 확인란(저장 값 반영, 저장 실패해도 동작)
    const t = $('hint-show');
    if (t) { t.checked = !hintsOff(); setHintsOff(hintsOff()); t.addEventListener('change', () => setHintsOff(!t.checked)); }
}
// ── B1a-2(결과 불변 화면 기능 #7): 자동 진행 속도 조절 · 일시정지. 타이머 지연과 실행 시점만 바꾸고, 본문(난수 · 클릭)의 순서와 내용은 그대로다. ──
//   속도: 진행 화면 선택 상자(느리게 2배 · 보통 1배 · 빠르게 0.5배 · 아주 빠르게 0.25배). 브라우저 저장, 읽기 실패 · 잘못된 값 = 1배.
//   일시정지: 예약된 타이머가 울려도 본문을 미뤄 두고, 재개하면 세대 · 정지 검사를 다시 거쳐 같은 순서로 실행한다. 새 생애 시작(clearAutoTimers) 때 버린다.
var autoPaused = false;
var autoPausedQueue = [];
const AUTO_SPEED_KEY = 'danmachi.autoSpeed';
const AUTO_SPEEDS = Object.freeze([2, 1, 0.5, 0.25]);
let autoSpeedMemory = null;
function autoSpeed() {
    if (autoSpeedMemory !== null) return autoSpeedMemory;
    try { const v = typeof localStorage !== 'undefined' ? Number(localStorage.getItem(AUTO_SPEED_KEY)) : NaN; return AUTO_SPEEDS.includes(v) ? v : 1; } catch (_) { return 1; }
}
function setAutoSpeed(v) {
    const n = Number(v); autoSpeedMemory = AUTO_SPEEDS.includes(n) ? n : 1;
    try { if (typeof localStorage !== 'undefined') { if (autoSpeedMemory === 1) localStorage.removeItem(AUTO_SPEED_KEY); else localStorage.setItem(AUTO_SPEED_KEY, String(autoSpeedMemory)); } } catch (_) {}
    return autoSpeedMemory;
}
function autoDelay(ms) { const f = autoSpeed(); return f === 1 ? ms : Math.round(ms * f); }
function setAutoPaused(on) {
    autoPaused = !!on;
    const b = $('auto-pause'); if (b) b.textContent = autoPaused ? '계속' : '일시정지';
    if (autoPaused) return;
    const q = autoPausedQueue.splice(0);
    for (const [gen, fn] of q) scheduleAuto(() => { if (gen === lifeGen) fn(); }, 0);   // 재개: 원래 세대일 때만, 원래 순서대로(정지 검사는 scheduleAuto 가 다시 함)
}
{   // B1a #7: 진행 화면 속도 선택 · 일시정지 버튼(없으면 아무것도 하지 않음)
    const sel = $('auto-speed'), pb = $('auto-pause');
    if (sel && sel.addEventListener) { sel.value = String(autoSpeed()); sel.addEventListener('change', () => { sel.value = String(setAutoSpeed(sel.value)); }); }
    if (pb && pb.addEventListener) pb.addEventListener('click', () => setAutoPaused(!autoPaused));
}
// ── B1a-3(결과 불변 화면 기능): #25 이름 짓기 · #13 삶의 결 · #31 인생 지도. 표시 전용 — S 를 쓰지 않고 난수를 부르지 않는다. 분류 · 문구 · 색은 게임 고유. ──
//   이름은 S 밖(playerName)에 두어 생애 기록 · lifeDigest 입력과 섞지 않는다. 비워 두면 이름 줄이 없다(이전과 같음).
var playerName = '';
const PLAYER_NAME_KEY = 'danmachi.playerName';
function cleanPlayerName(v) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12); }
function setPlayerName(v) {
    playerName = cleanPlayerName(v);
    try { if (typeof localStorage !== 'undefined') { if (playerName) localStorage.setItem(PLAYER_NAME_KEY, playerName); else localStorage.removeItem(PLAYER_NAME_KEY); } } catch (_) {}
    return playerName;
}
{   // B1a #25: 시작 화면 이름 칸(저장 값 채움). 환생하기를 누를 때 btn-start 처리기가 읽는다
    const inp = $('player-name');   // 환생하기 버튼의 기존 처리기가 읽는다(처리기를 하나 더 달지 않음 — 모의 DOM 은 처리기를 하나만 둔다)
    if (inp) { try { if (typeof localStorage !== 'undefined') inp.value = cleanPlayerName(localStorage.getItem(PLAYER_NAME_KEY)); } catch (_) {} }
}
// #13 삶의 결: 다섯 갈래 점수 중 가장 큰 것(같으면 앞 순서). 모두 낮으면 "고요한 삶". 점수 기준은 게임 고유.
const LIFE_TEXTURES = Object.freeze([
    ['adventure', '모험으로 새긴 삶'], ['craft', '손으로 일군 삶'], ['people', '사람으로 이어진 삶'], ['wealth', '재물을 모은 삶'], ['road', '길 위의 삶']
]);
const CRAFT_JOBS = Object.freeze(['blacksmith', 'merchant', 'farmer', 'healer', 'guild_staff', 'waitstaff', 'soldier']);
// 손의 경력(ChatGPT 1차 수정 2026-12-05): 은퇴 뒤 jobSince 는 은퇴 시점이라 근속이 아니다. 지난 직업은 setJob 이 남긴
// 직업 변경 기록(type 'job', kind 없음, 문구 "직업이 {이름}(으)로 바뀌었다.")에서 구간을 되살려 손 직업 구간만 더한다.
// 문구를 알아볼 수 없거나 나이가 이상한 기록은 근거 없음으로 보고 더하지 않는다. 은퇴 구간은 어떤 경우에도 더하지 않는다. S 읽기만.
function craftCareer(s) {
    const num = v => (Number.isFinite(Number(v)) ? Number(v) : NaN);
    const byLabel = new Map(Object.entries(JOB_LABELS).map(([k, v]) => [v, k]));
    const ent = [];
    for (const x of (Array.isArray(s.logHistory) ? s.logHistory : [])) {
        if (!x || x.type !== 'job' || x.kind != null || typeof x.text !== 'string') continue;
        const m = /^직업이 (.+)\(으\)로 바뀌었다\.$/.exec(x.text); const a0 = num(x.age), a = Number.isFinite(a0) && a0 >= 0 && !(Number.isFinite(num(s.age)) && a0 > num(s.age)) ? a0 : NaN;   // 재검수 수정 2: 음수 · 지금 나이 초과 나이는 근거 없음(NaN 과 같게)
        ent.push({ job: m && byLabel.has(m[1]) ? byLabel.get(m[1]) : null, age: a });
    }
    const years = {};
    const add = (job, y) => { if (job && CRAFT_JOBS.includes(job) && Number.isFinite(y) && y > 0) years[job] = (years[job] || 0) + y; };
    const nowAge = num(s.age), since = num(s.jobSince);
    for (let i = 0; i < ent.length; i++) {
        const e = ent[i];
        if (!Number.isFinite(e.age)) continue;
        if (i + 1 < ent.length) { const nx = ent[i + 1].age; if (Number.isFinite(nx) && nx >= e.age) add(e.job, nx - e.age); continue; }
        if (e.job === s.job) continue;   // 마지막 기록 = 지금 직업 → 아래 jobSince 로 센다
        if (Number.isFinite(since) && since >= e.age) add(e.job, since - e.age);
    }
    const current = CRAFT_JOBS.includes(s.job);
    if (current && Number.isFinite(nowAge) && Number.isFinite(since) && nowAge >= since) years[s.job] = (years[s.job] || 0) + (nowAge - since);
    const total = Object.values(years).reduce((a, b) => a + b, 0);
    let main = current ? s.job : null;
    for (const [k, y] of Object.entries(years)) if (main === null || y > (years[main] || 0)) main = k;
    return { has: current || total > 0, years: total, main };
}
function lifeTexture(s) {
    try {
        if (!s || typeof s !== 'object') return null;
        const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
        const rel = Array.isArray(s.relations) ? s.relations : [];
        const kids = rel.filter(r => r && r.subType === 'child').length;
        const partner = (typeof GameCore !== 'undefined' && GameCore.Relations && GameCore.Relations.hasPartner(s)) ? 1 : 0;
        const cc = craftCareer(s);
        const moves = Math.max(0, (Array.isArray(s.residenceHistory) ? s.residenceHistory.length : 0) - 1) + Math.max(0, (Array.isArray(s.locationHistory) ? s.locationHistory.length : 0) - 1);
        const score = {
            adventure: num(s.maxLevel) * 2 + num(s.feat) + (num(s.deepestFloor) > 0 ? 1 : 0),
            craft: cc.has ? 2 + Math.min(3, Math.floor(cc.years / 10)) : 0,
            people: kids * 2 + partner * 2 + Math.floor(num(s.bond) / 25),
            wealth: Math.floor(num(s.valis) / 20000),
            road: moves
        };
        let best = null;
        for (const [k] of LIFE_TEXTURES) if (best === null || score[k] > score[best]) best = k;
        if (score[best] < 3) return { id: 'quiet', label: '고요한 삶', reason: '큰 굴곡 없이 하루하루를 살아 냈다.' };
        const label = LIFE_TEXTURES.find(([k]) => k === best)[1];
        const why = {
            adventure: () => `최고 레벨 ${num(s.maxLevel) >= 1 ? 'Lv.' + num(s.maxLevel) : '없음'} · 위업 ${num(s.feat)}${num(s.deepestFloor) > 0 ? ' · 던전 ' + num(s.deepestFloor) + '층' : ''}`,
            craft: () => `${JOB_LABELS[cc.main] || cc.main}의 길을 걸었다${cc.years >= 1 ? ' · ' + Math.floor(cc.years) + '년' : ''}`,
            people: () => `인연 ${num(s.bond)}${partner ? ' · 반려' : ''}${kids ? ' · 자녀 ' + kids + '명' : ''}`,
            wealth: () => `남긴 발리스 ${num(s.valis)}`,
            road: () => `거처 · 머문 곳을 ${moves}번 옮겼다`
        }[best]();
        return { id: best, label, reason: why };
    } catch (_) { return null; }
}
// #31 인생 지도: 0세부터 향년까지 한 해 한 칸. 그해에 있었던 일로 칸 종류를 정한다(우선순위: 업적 > 레벨 > 사건 > 일 > 없음). 칸 제목에 그해 첫 사건 문구.
function lifeMapCells(s) {
    const cells = [];
    try {
        const last = Math.max(0, Math.min(200, Math.floor(Number(s && s.age) || 0)));
        const at = (list, f) => { const m = new Map(); for (const x of (Array.isArray(list) ? list : [])) { if (!x || !Number.isFinite(Number(x.age))) continue; const a = Math.floor(Number(x.age)); if (!m.has(a)) m.set(a, f(x)); } return m; };
        const ms = at(s.milestones, x => x.label), lv = at(s.levelHistory, () => true);
        const ev = at((s.logHistory || []).filter(x => x && x.type === 'event'), x => x.text), jb = at((s.logHistory || []).filter(x => x && x.type === 'job'), x => x.text);
        for (let a = 0; a <= last; a++) {
            const kind = ms.has(a) ? 'milestone' : lv.has(a) ? 'level' : ev.has(a) ? 'event' : jb.has(a) ? 'job' : 'none';
            cells.push({ age: a, kind, title: `${a}세` + (ms.has(a) ? ' · ' + ms.get(a) : ev.has(a) ? ' · ' + String(ev.get(a)).slice(0, 40) : jb.has(a) ? ' · ' + String(jb.get(a)).slice(0, 40) : '') });
        }
    } catch (_) {}
    return cells;
}
function renderLifeMap(s) {
    try {
        const box = $('life-map'); if (!box) return;
        box.innerHTML = '';
        const cells = lifeMapCells(s);
        if (!cells.length) return;
        const over = Math.floor(Number(s && s.age) || 0) - 200;   // ChatGPT 참고 1: 200세 넘는 생애는 생략 사실을 알린다
        const head = document.createElement('div'); head.className = 'life-map-head'; head.textContent = over > 0 ? `인생 지도 (200세까지 · 이후 ${over}년 생략)` : '인생 지도'; box.appendChild(head);
        const grid = document.createElement('div'); grid.className = 'life-map-grid';
        for (const c of cells) { const d = document.createElement('span'); d.className = 'lm-cell lm-' + c.kind; d.title = c.title; (d.dataset || (d.dataset = {})).age = String(c.age); grid.appendChild(d); }
        box.appendChild(grid);
        const legend = document.createElement('div'); legend.className = 'life-map-legend';
        for (const [k, t] of [['milestone', '업적'], ['level', '레벨'], ['event', '사건'], ['job', '일'], ['none', '조용한 해']]) { const i = document.createElement('span'); i.className = 'lm-cell lm-' + k; legend.appendChild(i); const l = document.createElement('span'); l.className = 'lm-label'; l.textContent = t; legend.appendChild(l); }
        box.appendChild(legend);
    } catch (_) {}
}


// ── W-1 발전 어빌리티(루카 결정 2026-12-05, D-DEVABIL_W1_REQUEST_r1 · DA-1 ~ DA-6, 진행 방식: 관문 끈 채 구현 → 측정 사본 48k → 활성화 · 기준선 한 번에 결정) ──
// 관문 3개 모두 기본 꺼짐. 꺼진 상태에서는 습득 · 랭크 성장 · 효과가 모두 0 이라 결과 불변(관문 시험 w1_test).
//   acquire: Lv.2 이상 실제 레벨업 직후 습득(기존 devAbilityAcquisitionEnabled 를 이 관문 값으로 둔다)
//   growth : 매년 연습 조건을 채우면 exp +1, 누적 exp 로 랭크 I → S(레벨업 때 초기화 안 함). 원작 근거: 21권 691쪽 벨 Lv.5 "행운: F 내성: G 도주: G 연격: I"(랭크가 I 위로 오름). 연습 조건 · 문턱은 게임 고유
//   effect : 관련 사건의 성공 확률(chance.p)에 랭크 비례 보정 I +1%p ~ S +10%p(게임 고유). 같은 판정의 문턱만 옮기며 난수 호출을 더하지 않는다
const W1_GATES = { acquire: true, growth: true, effect: true };
let w1Applied = false;
function applyW1Gates(G) {
    if (w1Applied) return; w1Applied = true;
    for (const k of Object.keys(G)) if (!['acquire', 'growth', 'effect'].includes(k) || typeof G[k] !== 'boolean') throw new Error('W1: 관문 키 · 값 오류 ' + k);
    devAbilityAcquisitionEnabled = G.acquire === true;
}
applyW1Gates(W1_GATES);
const DEVABIL_JOB_KEYS = Object.freeze(Object.keys(JOB_LABELS).filter(k => k !== 'child' && k !== 'retired'));
function devAbilityEligibilityValid(e) {
    if (!choiceIsPlainObj(e)) return false;
    if (!Object.keys(e).every(k => ['minLevel', 'onlyAtLevel', 'jobs', 'events', 'eventsAtLeast', 'flags', 'chancePermille', 'picks', 'picksAtLeast'].includes(k))) return false;
    if ('picks' in e && !devAbilityPickListValid(e.picks)) return false;   // W-1 r5 내성: 고른 선택지(· 판정 결과) 경험
    if ('picksAtLeast' in e) { const q = e.picksAtLeast; if (!choiceIsPlainObj(q) || Object.keys(q).sort().join() !== 'count,picks' || !Number.isInteger(q.count) || q.count < 1 || !devAbilityPickListValid(q.picks)) return false; }   // W-1 r5 수렵자: 싸우는 선택지를 고른 횟수 합
    if ('chancePermille' in e && (!Number.isInteger(e.chancePermille) || e.chancePermille < 1 || e.chancePermille > 999)) return false;   // 발현 확률(천분율, 1~999) — 결정적 해시, 난수 호출 없음
    if ('flags' in e && (!Array.isArray(e.flags) || !e.flags.length || new Set(e.flags).size !== e.flags.length || !e.flags.every(f => typeof f === 'string' && /^[a-z_]+$/.test(f)))) return false;   // 신비: 그 생애에 얻은 표지(예: scholar = 신성문자를 읽음), 게임 고유 조건
    if ('eventsAtLeast' in e) { const q = e.eventsAtLeast; if (!choiceIsPlainObj(q) || Object.keys(q).sort().join() !== 'count,ids' || !Number.isInteger(q.count) || q.count < 1 || !Array.isArray(q.ids) || !q.ids.length || new Set(q.ids).size !== q.ids.length || !q.ids.every(id => typeof id === 'string' && EVENTS.some(x => x.id === id))) return false; }   // 수렵자 전투 경험(루카 결정 2026-12-05)
    if ('events' in e && (!Array.isArray(e.events) || !e.events.length || new Set(e.events).size !== e.events.length || !e.events.every(id => typeof id === 'string' && EVENTS.some(x => x.id === id)))) return false;   // 2권 26쪽 내성: 그 생애에 겪은 사건(사건 표에 있는 id 만)
    if (!Number.isInteger(e.minLevel) || e.minLevel < 2) return false;
    if ('onlyAtLevel' in e && (!Number.isInteger(e.onlyAtLevel) || e.onlyAtLevel < e.minLevel)) return false;
    if ('jobs' in e && (!Array.isArray(e.jobs) || !e.jobs.length || new Set(e.jobs).size !== e.jobs.length || !e.jobs.every(j => DEVABIL_JOB_KEYS.includes(j)))) return false;
    return true;
}
// 그 생애에 가졌던 직업(지금 직업 + setJob 직업 변경 기록). DA-3 나 = '그 직업을 가진 적이 있음'(근속 연수 기준 없음, 루카 답 "레벨 2 + 그 생애의 경험").
// 문구를 알아볼 수 없는 기록 · 나이가 비정상(숫자 아님 · 음수 · 지금 나이 초과)인 기록은 근거 없음으로 뺀다. S 읽기만.
function devAbilityJobsHeld(s) {
    const out = new Set(); if (!s) return out;
    if (typeof s.job === 'string') out.add(s.job);
    const byLabel = new Map(Object.entries(JOB_LABELS).map(([k, v]) => [v, k]));
    for (const x of (Array.isArray(s.logHistory) ? s.logHistory : [])) {
        if (!x || x.type !== 'job' || x.kind != null || typeof x.text !== 'string') continue;
        const a = Number(x.age); if (!Number.isFinite(a) || a < 0 || (Number.isFinite(Number(s.age)) && a > Number(s.age))) continue;   // 재검수 수정 3: 나이가 비정상인 기록은 근거 없음
        const m = /^직업이 (.+)\(으\)로 바뀌었다\.$/.exec(x.text); if (m && byLabel.has(m[1])) out.add(byLabel.get(m[1]));
    }
    return out;
}
function devAbilityEligible(e, toLevel) {
    if (!e || !(e.minLevel <= toLevel)) return false;
    if (e.onlyAtLevel != null && toLevel !== e.onlyAtLevel) return false;
    if (Array.isArray(e.jobs)) { const held = devAbilityJobsHeld(S); if (!e.jobs.some(j => held.has(j))) return false; }
    if (Array.isArray(e.picks) && !e.picks.some(k => devAbilityPickCount(k) > 0)) return false;   // 그 선택(· 결과)을 한 번이라도 겪었음
    if (e.picksAtLeast && e.picksAtLeast.picks.reduce((a, k) => a + devAbilityPickCount(k), 0) < e.picksAtLeast.count) return false;   // 그 선택들을 합쳐 count 번 이상
    if (Array.isArray(e.flags) && !e.flags.every(f => Array.isArray(S.flags) && S.flags.includes(f))) return false;   // 그 표지를 모두 지님(신비 = 신성문자를 읽는 학자, 게임 고유)
    if (Array.isArray(e.events) && !e.events.some(id => S.eventCounts && Number(S.eventCounts[id]) > 0)) return false;   // 그 생애에 그 사건을 겪었음(사건 횟수 기록)
    if (e.eventsAtLeast && e.eventsAtLeast.ids.reduce((a, id) => a + (S.eventCounts && Number.isFinite(Number(S.eventCounts[id])) ? Math.max(0, Number(S.eventCounts[id])) : 0), 0) < e.eventsAtLeast.count) return false;   // 그 사건들을 합쳐 count 번 이상 겪었음
    return true;
}
function devAbilityName(id) { const d = (gachaData.devAbilities || []).find(x => x && x.id === id); return d ? d.ko : String(id); }
function devAbilityChangeText(change) {
    try {
        if (change.kind === 'acquire' && typeof DEVABIL_TEXT.acquire === 'function') return DEVABIL_TEXT.acquire(devAbilityName(change.id));
        if (change.kind === 'acquire' && typeof DEVABIL_TEXT.acquire === 'string' && DEVABIL_TEXT.acquire) return DEVABIL_TEXT.acquire;   // 1단계 시험 호환(합성 고정 문구)
        if (change.kind === 'rank_up' && typeof DEVABIL_TEXT.rankUp === 'function') return DEVABIL_TEXT.rankUp(devAbilityName(change.id), change.from, change.to);
    } catch (_) {}
    return null;
}
// 랭크 문턱(누적 exp, 게임 고유): H 2 · G 4 · F 7 · E 10 · D 14 · C 18 · B 23 · A 28 · S 34
const DEVABIL_RANK_EXP = Object.freeze([0, 5, 10, 17, 25, 35, 45, 57, 70, 85]);   // 2026-12-05 재조정(게임 고유 수치): 성장이 매우 느리다는 2차 자료(나무위키, 미확인 — 아이즈 수렵자 Lv.2 I → Lv.6 G)를 참고해 이전 [0,2,4,7,10,14,18,23,28,34] 의 약 2.5배
function devAbilityRankForExp(exp) { let r = 0; for (let i = 0; i < DEVABIL_RANK_EXP.length; i++) if (exp >= DEVABIL_RANK_EXP[i]) r = i; return DEVABIL_RANKS[r]; }
// 연습 조건(그해, 게임 고유): 수렵자 = 지금 모험자 · 내성 = 지금 모험자 · 단야 = 지금 대장장이 · 조합 = 지금 치유사 · 신비 = 짝수 나이 해마다(느린 성장)
const DEVABIL_PRACTICE = Object.freeze({
    hunter: s => s.job === 'adventurer', resistance: s => s.job === 'adventurer', blacksmith: s => s.job === 'blacksmith', mixing: s => s.job === 'healer', mystery: s => Number.isInteger(s.age) && s.age % 4 === 0
});
function devAbilityYearlyGrowth() {
    if (!W1_GATES.growth || !S || !Array.isArray(S.devAbilities) || !S.devAbilities.length) return;
    if (!canUseFalna()) return;   // 팔나 봉인 · 없음이면 성장 없음(팔나 상태는 바꾸지 않음)
    for (const id of S.devAbilities.map(r => r && r.id)) {
        const arr = S.devAbilities, i = arr.findIndex(r => r && r.id === id); if (i < 0) continue;
        const rec = arr[i], prac = DEVABIL_PRACTICE[id] || (id === 'luck' && W2_GATES.luck ? W2_LUCK_PRACTICE : null);   // W-2: 행운 연습 조건(관문 W2_GATES.luck 꺼지면 없음)
        if (!prac || !prac(S)) continue;
        const exp = (Number.isInteger(rec.exp) ? rec.exp : 0) + 1, to = devAbilityRankForExp(exp);
        const next = arr.slice(); next[i] = Object.freeze({ ...rec, exp, rank: DEVABIL_RANKS.indexOf(to) > DEVABIL_RANKS.indexOf(rec.rank) ? to : rec.rank });
        if (next[i].rank !== rec.rank) commitDevAbilityChange({ kind: 'rank_up', id, from: rec.rank, to: next[i].rank, nextArr: next });
        else S.devAbilities = Object.freeze(next);   // exp 만 바뀜: 이력 · 문구 없음(copy-on-write)
    }
}
// 효과 대상 사건(게임 고유): 수렵자 = 던전 전투 · 내성 = 퍼플 모스(독) · 단야 = 단조 · 조합 = 질병 · 신비 = 신성문자 해독
const DEVABIL_EFFECT_EVENTS = Object.freeze({
    hunter: Object.freeze(['dive1', 'routine', 'minotaur', 'expedition', 'encounter_goliath', 'daedalus_orb', 'floor_boss_upper', 'mid_floor_expedition', 'deep_floor_survey', 'floor_lord_hunt', 'legend_clash']),
    resistance: Object.freeze(['purple_moth']), blacksmith: Object.freeze(['blacksmith_forge']), mixing: Object.freeze(['sick']), mystery: Object.freeze(['hieroglyph_unlock'])
});
function devAbilityChanceBonus(chance) {
    if (!W1_GATES.effect || !S || !Array.isArray(S.devAbilities) || !S.devAbilities.length) return 0;
    const ev = S.currentEventId; if (typeof ev !== 'string') return 0;
    let b = 0;
    for (const r of S.devAbilities) { const list = r && DEVABIL_EFFECT_EVENTS[r.id]; if (list && list.includes(ev)) b += (DEVABIL_RANKS.indexOf(r.rank) + 1) * 0.01; }
    return b;
}
function devAbilitySummary(s) {
    const a = s && Array.isArray(s.devAbilities) ? s.devAbilities.filter(r => r && r.id) : [];
    return a.length ? '발전 어빌리티: ' + a.map(r => `${devAbilityName(r.id)} ${r.rank}`).join(' · ') : null;
}

// 2026-12-05 루카: 신비는 조건·효과가 불명료하니 "진짜 엄청 낮은 확률"로만 발현. 자격 키 chancePermille(천분율)을
// 결정적 해시(가계 시드 · 승급 레벨 · id)로 판정한다 — Math.random 호출 없음, S 쓰기 없음. 수치는 게임 고유.
const DEVABIL_CHANCE_TAG = 'devability-chance-v1';
function devAbilityChanceOk(d, toLevel) {
    const p = d && d.eligibility && d.eligibility.chancePermille;
    if (p == null) return true;
    if (!S || !devAbilitySeedValid()) return false;
    const h = GameCore.Lineage.fnv(2166136261, JSON.stringify([DEVABIL_CHANCE_TAG, S.lineageSeed, toLevel, d.id])) >>> 0;
    return h % 1000 < p;
}

// W-1 r5(2026-12-06, ChatGPT 1차 수정 1 · 루카 내성 지적): 사건 발생 횟수가 아니라 '무엇을 골랐는지'를 센다.
// S.choicePicks['사건id:선택지번호'] = 고른 횟수, 판정이 있는 선택지는 'id:번호:ok' · 'id:번호:fail' 도 함께. 난수 0, 다른 상태 불변.
// 지금은 발전 어빌리티 자격(관문 W1_GATES.acquire)만 읽는다. 사건 표에 없는 선택지(후속 선택 등)는 세지 않는다.
const DEVABIL_PICK_RE = /^([a-z0-9_]+):(0|[1-9]\d*)(?::(ok|fail))?$/;   // r5b: 번호는 기록 키와 같은 정규 형식만(선행 0 거부)
function recordChoicePick(ch, r) {
    try {
        const ev = EVENTS.find(x => x.id === S.currentEventId); if (!ev || !Array.isArray(ev.choices)) return;
        const i = ev.choices.indexOf(ch); if (i < 0) return;
        const w = devAbilityPickWatch(), k = ev.id + ':' + i, k2 = (ch.chance && (r === ch.chance.ok || r === ch.chance.fail)) ? k + (r === ch.chance.ok ? ':ok' : ':fail') : null;
        if (!w.has(k) && !(k2 && w.has(k2))) return;   // r5b(ChatGPT 수정 1): 발전 어빌리티 자격이 쓰는 키만 기록 — 그 밖의 선택은 S 를 건드리지 않음
        const m = (S.choicePicks && typeof S.choicePicks === 'object' && !Array.isArray(S.choicePicks)) ? S.choicePicks : (S.choicePicks = {});
        if (w.has(k)) m[k] = (Number.isInteger(m[k]) && m[k] > 0 ? m[k] : 0) + 1;
        if (k2 && w.has(k2)) m[k2] = (Number.isInteger(m[k2]) && m[k2] > 0 ? m[k2] : 0) + 1;
    } catch (err) { devAbilityDiag('choice_pick_record_failed', { message: String(err && err.message) }); }   // 기록 실패가 사건 진행을 막지 않음
}
function devAbilityPickCount(k) {
    const m = S && S.choicePicks; if (!m || typeof m !== 'object' || Array.isArray(m)) return 0;
    const v = m[k]; return Number.isInteger(v) && v > 0 ? v : 0;   // 음수 · 문자 · 소수는 0
}
function devAbilityPickListValid(list) {
    if (!Array.isArray(list) || !list.length || new Set(list).size !== list.length) return false;
    return list.every(k => { if (typeof k !== 'string') return false; const m = DEVABIL_PICK_RE.exec(k); if (!m) return false;
        const ev = EVENTS.find(x => x.id === m[1]); const ch = ev && Array.isArray(ev.choices) ? ev.choices[Number(m[2])] : null;
        return !!ch && (!m[3] || !!ch.chance); });   // 사건 · 선택지가 있어야 하고, 결과(ok/fail)는 판정 있는 선택지만
}
// r5b: 기록 대상 = 실제 발전 어빌리티 정의(검증 통과한 것)의 picks · picksAtLeast 키 합집합. 처음 쓸 때 한 번 만든다(정의는 동결).
let devAbilityPickWatchCache = null;
function devAbilityPickWatch() {
    if (devAbilityPickWatchCache) return devAbilityPickWatchCache;
    const out = new Set(), defs = (typeof gachaData === 'object' && gachaData && Array.isArray(gachaData.devAbilities)) ? gachaData.devAbilities : [];
    for (const d of defs) { const e = d && d.eligibility; if (!e || d.deferred) continue;
        if (Array.isArray(e.picks) && devAbilityPickListValid(e.picks)) e.picks.forEach(k => out.add(k));
        if (e.picksAtLeast && devAbilityPickListValid(e.picksAtLeast.picks)) e.picksAtLeast.picks.forEach(k => out.add(k)); }
    return (devAbilityPickWatchCache = out);
}

// ── B1b-1(결과 불변 화면 기능 2, 루카 승인 2026-12-06 "순서는 괜찮을 거 같아요! 진행해주세요!"): #12 공유 카드 · 전생 기록 · 추모관 · #23 인연 목록 · 도감 · #24 업적 수집 ──
// 표시 전용: S 를 읽기만 하고 쓰지 않으며 난수를 부르지 않는다. 생애를 넘는 기록은 브라우저 저장(localStorage)에만 둔다 — 저장이 없거나 실패하면 이번 생애 표시만 한다.
// 기록 형식 · 개수 상한 · 문구는 게임 고유. 시뮬레이터(test_runner)에는 localStorage 가 없어 저장 쓰기가 일어나지 않는다.
const PAST_LIVES_KEY = 'danmachi.pastLives', COLLECTION_KEY = 'danmachi.collection', PAST_LIVES_MAX = 30;
let b1bRecordedGen = 0;   // 같은 생애를 두 번 기록하지 않는다(S 밖)
let b1bLastRecord = null;   // 마지막으로 기록한 생애의 화면 값(S 밖)
function b1bStore() { try { return typeof localStorage !== 'undefined' && localStorage ? localStorage : null; } catch (_) { return null; } }
function b1bRead(key, fallback) {
    const st = b1bStore(); if (!st) return fallback;
    try { const v = JSON.parse(st.getItem(key)); return v == null ? fallback : v; } catch (_) { return fallback; }
}
function b1bWrite(key, v) { const st = b1bStore(); if (!st) return false; try { st.setItem(key, JSON.stringify(v)); return true; } catch (_) { return false; } }
function b1bText(v, n = 60) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, n); }
function raceLabelOf(id) { const r = (gachaData.races || []).find(x => x && x.id === id); return r ? r.label : (id ? String(id) : '알 수 없음'); }
// 이번 생애 요약(저장 · 공유 카드 공통). S 읽기만.
function lifeRecord(s) {
    try {
        const lt = lifeTexture(s), al = hasAliasValue(s.alias) ? aliasText(s.alias) : null;
        return {
            name: b1bText(playerName, 12), origin: s.origin ? b1bText(s.origin.label) : '', originId: s.origin ? s.origin.id : null,
            race: b1bText(GameCore.Lineage.raceLabel(s)), raceId: s.race ? s.race.id : null,
            familia: s.familia ? b1bText(s.familia.label) : null, familiaId: s.familia ? s.familia.id : null,
            job: b1bText(JOB_LABELS[s.job] || s.job), talent: s.talent ? b1bText(s.talent.label) : '', talentId: s.talent ? s.talent.id : null,
            maxLevel: Number(s.maxLevel) || 0, age: Number(s.age) || 0, cause: b1bText(s.cause, 80), texture: lt ? lt.label : null, alias: al ? b1bText(al, 40) : null,
            milestones: (Array.isArray(s.milestones) ? s.milestones : []).map(m => m && m.id).filter(Boolean), bornChosen: typeof b1bBirthChosen === 'function' ? b1bBirthChosen() : false, seed: typeof b1bLifeSeed === 'function' ? b1bLifeSeed() : null
        };
    } catch (_) { return null; }
}
// #12 공유 카드: 몇 줄짜리 글. 복사 버튼으로 클립보드에 담는다(실패하면 글을 골라 둔다).
function shareCardText(rec) {
    if (!rec) return '';
    const head = (rec.name ? rec.name + ' · ' : '') + `${rec.origin} 출신 ${rec.race}`;
    const lines = [`[던만추 환생 시뮬레이터] ${head}${rec.bornChosen ? ' (출신지 직접 고름)' : ''}`, `향년 ${rec.age}세 · ${rec.maxLevel >= 1 ? '최고 Lv.' + rec.maxLevel : '팔나 없음'}${rec.familia ? ' · ' + rec.familia : ''} · ${rec.job}`];
    if (rec.alias) lines.push(`이명 『${rec.alias}』`);
    if (rec.texture) lines.push(`삶의 결: ${rec.texture}`);
    const ms = rec.milestones.map(id => { const e = gachaData.endings.find(x => x.id === id); return e ? e.label : id; });
    if (ms.length) lines.push(`업적: ${b1bText(ms[0], 70)}${ms.length > 1 ? ` 외 ${ms.length - 1}개` : ''}`);
    lines.push(`사인: ${heavyCause(rec.cause)}`);
    if (rec.seed != null) lines.push(`시드: ${rec.seed}`);   // B1b-2 #26: 같은 생애를 다시 해 볼 수 있게
    return lines.join('\n');
}
// #23 인연 목록(이번 생애): 가족 · 연인 · 자녀. 이름 · 종족 · 나이 · 떠남 여부.
function bondListLines(s) {
    const rel = Array.isArray(s && s.relations) ? s.relations : [];
    const order = { parent: 0, sibling: 1, romance_candidate: 2, partner: 2, child: 3 };
    return rel.filter(r => r && typeof r === 'object').slice().sort((a, b) => (order[a.subType] ?? 9) - (order[b.subType] ?? 9))
        .map(r => `${b1bText(r.name || '인연', 12)}(${raceLabelOf(r.race)}${Number.isFinite(Number(r.age)) ? ', ' + Math.floor(Number(r.age)) + '세' : ''})${r.alive === false ? ' · 먼저 떠남' : ''}${r.isPartner ? ' · 반려' : ''}`);
}
// 생애를 넘는 수집(도감 · 업적). 새로 연 것은 이번 생애 표시에 '새' 를 붙인다.
const COLLECTION_KINDS = Object.freeze([['races', '종족', () => gachaData.races], ['origins', '출신지', () => gachaData.origins], ['familias', '파밀리아', () => gachaData.familias], ['talents', '재능', () => gachaData.talents], ['endings', '업적', () => gachaData.endings]]);
function mergeCollection(col, rec) {
    const out = {}; const fresh = {};
    for (const [k] of COLLECTION_KINDS) out[k] = Array.isArray(col && col[k]) ? col[k].filter(x => typeof x === 'string').slice(0, 200) : [];
    const add = (k, id) => { if (id && !out[k].includes(id)) { out[k].push(id); (fresh[k] ||= []).push(id); } };
    if (rec) { add('races', rec.raceId); add('origins', rec.originId); add('familias', rec.familiaId); add('talents', rec.talentId); rec.milestones.forEach(id => add('endings', id)); }
    out.lives = (Number.isInteger(col && col.lives) && col.lives >= 0 ? col.lives : 0) + (rec ? 1 : 0);
    return { col: out, fresh };
}
function recordLifeOnce(s) {
    const rec = lifeRecord(s);
    if (rec && b1bRecordedGen === lifeGen && b1bLastRecord && b1bLastRecord.gen === lifeGen) return b1bLastRecord.out;   // 같은 생애 다시 그리기: 처음 결과(저장 성공 여부 포함) 그대로
    if (!rec || b1bRecordedGen === lifeGen) return { rec, past: b1bRead(PAST_LIVES_KEY, []), col: mergeCollection(b1bRead(COLLECTION_KEY, {}), null).col, fresh: {}, saved: { past: false, col: false } };
    b1bRecordedGen = lifeGen;
    const past0 = b1bRead(PAST_LIVES_KEY, []);
    let past = [rec].concat(Array.isArray(past0) ? past0.filter(x => x && typeof x === 'object') : []).slice(0, PAST_LIVES_MAX);
    let m = mergeCollection(b1bRead(COLLECTION_KEY, {}), rec);
    // QA1 수정 1(2026-12-06): 쓰기 결과(setItem 성공 여부)를 화면에 반영한다. 실패한 쪽은 이번 생애만 보여 준다(저장된 이전 값을 저장된 것처럼 보이지 않게). 키마다 따로(부분 실패).
    const saved = { past: b1bWrite(PAST_LIVES_KEY, past) === true, col: b1bWrite(COLLECTION_KEY, m.col) === true };
    if (!saved.past) past = [rec];
    if (!saved.col) m = mergeCollection({}, rec);
    const out = { rec, past, col: m.col, fresh: m.fresh, saved };
    b1bLastRecord = { gen: lifeGen, out };
    return out;
}
// UI-1 줄 정리(루카 2026-12-23): 끝 화면 목록(추모관 · 도감 · 출처)을 줄마다 이름표 · 내용 · 등급 · 근거로 나눠 그린다. 글(textContent)은 한 글자도 바꾸지 않는다 — 이음표(· — 괄호)는 화면에서만 숨긴다.
//   브라우저 밖(시험 하네스의 Mock DOM)에서는 예전처럼 글만 넣는다. 표시 전용 · S 쓰기 0 · 난수 0.
function b1bRowParts(t) {
    let m = /^(.+?)( · )(.+)( — )(원작 확정|추론|미확인|게임 고유)(?:(\()(.*)(\)))?$/.exec(t);
    if (m) return ['src', [['k', m[1]], ['sep', m[2]], ['v', m[3]], ['sep', m[4]], ['g', m[5]], ...(m[6] ? [['sep', m[6]], ['why', m[7]], ['sep', m[8]]] : [])]];
    m = /^(\d+\. .+?)( · )(.+?)( — )(.+)$/.exec(t);
    if (m) return ['past', [['name', m[1]], ['sep', m[2]], ['v', m[3]], ['sep', m[4]], ['why', m[5]]]];
    m = /^([^:·]+ \d+\/\d+)(: )(.+)$/.exec(t);
    if (m) return ['kv', [['k', m[1]], ['sep', m[2]], ['v', m[3]]]];
    return ['plain', [['v', t]]];
}
function b1bListEl(cls, text) {
    const pre = b1bEl('pre', cls, text);
    try {
        if (typeof Node === 'undefined' || !(pre instanceof Node)) return pre;
        const f = document.createDocumentFragment();
        String(text).split('\n').forEach((t, i) => {
            if (i) f.appendChild(document.createTextNode('\n'));
            const [kind, parts] = b1bRowParts(t), row = b1bEl('span', 'b1b-row b1b-row-' + kind);
            for (const [c, x] of parts) { const e = b1bEl('span', 'b1b-c-' + c, x); if (c === 'g') e.dataset.g = x; row.appendChild(e); }
            f.appendChild(row);
        });
        pre.textContent = ''; pre.appendChild(f); pre.classList.add('b1b-rows');
    } catch (_) { pre.textContent = text; }
    return pre;
}
function b1bEl(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function pastLifeLine(r, i) { return `${i + 1}. ${r.name ? b1bText(r.name, 12) + ' · ' : ''}${b1bText(r.origin)} ${b1bText(r.race)} · 향년 ${Number(r.age) || 0}세 · ${Number(r.maxLevel) >= 1 ? 'Lv.' + Number(r.maxLevel) : '팔나 없음'}${r.texture ? ' · ' + b1bText(r.texture) : ''} — ${b1bText(r.cause, 50)}`; }
function collectionLines(col, fresh) {
    return COLLECTION_KINDS.map(([k, label, all]) => {
        const list = all() || [], got = col[k] || [];
        const names = list.map(x => got.includes(x.id) ? ((fresh[k] || []).includes(x.id) ? '새 ' : '') + b1bText(x.label, k === 'endings' ? 24 : 20) : '???');
        return `${label} ${list.filter(x => got.includes(x.id)).length}/${list.length}: ${names.join(' · ')}`;
    });
}
function renderB1bResult(s) {
    try {
        const box = $('b1b-result'); if (!box) return;
        box.innerHTML = '';
        const { rec, past, col, fresh, saved } = recordLifeOnce(s);
        const card = shareCardText(rec);
        box.appendChild(b1bEl('div', 'b1b-head', '공유 카드'));
        const pre = b1bEl('pre', 'b1b-card', card); box.appendChild(pre);
        const btn = b1bEl('button', 'b1b-copy', '공유 카드 복사'); btn.type = 'button';
        btn.addEventListener('click', () => {
            try { if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(card).then(() => { btn.textContent = '복사했습니다'; }, () => { btn.textContent = '복사하지 못했습니다 — 글을 직접 골라 주세요'; }); return; } } catch (_) {}
            btn.textContent = '복사하지 못했습니다 — 글을 직접 골라 주세요';
        });
        box.appendChild(btn);
        const bonds = bondListLines(s);
        box.appendChild(b1bEl('div', 'b1b-head', `이번 삶의 인연 (${bonds.length}명)`));
        box.appendChild(b1bListEl('b1b-list', bonds.length ? bonds.join('\n') : '가까운 인연 없이 살았다.'));
        const stored = !!(saved && saved.col);   // QA1 수정 1: 저장소 객체가 있는지가 아니라 이번 쓰기가 성공했는지
        box.appendChild(b1bEl('div', 'b1b-head', `도감 · 업적 수집 (환생 ${col.lives}번)`));
        box.appendChild(b1bListEl('b1b-list', collectionLines(col, fresh).join('\n') + (stored ? '' : '\n(이 브라우저에 저장할 수 없어 이번 생애만 셉니다)')));
        box.appendChild(b1bEl('div', 'b1b-head', `전생 기록 · 추모관 (최근 ${Math.min(10, past.length)} / ${past.length})`));
        box.appendChild(b1bListEl('b1b-list', (past.slice(0, 10).map(pastLifeLine).join('\n') || '기록 없음') + (saved && saved.past ? '' : '\n(이 브라우저에 전생 기록을 저장할 수 없어 이번 생애만 보여 줍니다)')));
    } catch (_) {}
}
// 시작 화면: 지난 생애 목록(추모관)과 기록 지우기(두 번 눌러야 지움 — 확인 창을 띄우지 않는다).
function renderB1bStart() {
    try {
        const box = $('b1b-start'); if (!box) return;
        box.innerHTML = '';
        const past = b1bRead(PAST_LIVES_KEY, []), col = mergeCollection(b1bRead(COLLECTION_KEY, {}), null).col;
        if (!Array.isArray(past) || !past.length) return;
        box.appendChild(b1bEl('div', 'b1b-head', `추모관 — 지난 생애 ${past.length}개 · 업적 ${col.endings.length}/${gachaData.endings.length}`));
        box.appendChild(b1bListEl('b1b-list', past.slice(0, 10).map(pastLifeLine).join('\n')));
        const del = b1bEl('button', 'b1b-clear', '전생 기록 지우기'); del.type = 'button'; let armed = false;
        del.addEventListener('click', () => {
            if (!armed) { armed = true; del.textContent = '한 번 더 누르면 전생 기록 · 도감을 지웁니다'; return; }
            const st = b1bStore(); try { if (st) { st.removeItem(PAST_LIVES_KEY); st.removeItem(COLLECTION_KEY); } } catch (_) {}
            renderB1bStart();
        });
        box.appendChild(del);
    } catch (_) {}
}
renderB1bStart();

// ── B1b-2(결과 불변 화면 기능 2): #26 시드 재도전 · 다시 뽑기 ──
// 브라우저에서 "환생하기"를 누를 때만 그 생애의 난수원을 시드 고정 생성기(mulberry32, 32비트)로 바꾼다. 시드 칸이 비면 crypto 로 새 시드를 뽑는다(Math.random 을 부르지 않음).
// 같은 시드 + 같은 선택이면 같은 생애가 된다(자동 결정도 같은 난수원을 쓰므로 같다). 시뮬레이터(test_runner) · 시험 하네스는 환생하기 처리기를 거치지 않으므로 난수원이 바뀌지 않는다.
// 시드는 S 밖(b1bSeed)에 둔다 — lifeDigest 입력 · 생애 기록과 섞지 않는다. 생성기 · 시드 범위는 게임 고유.
var b1bSeed = null, b1bSeedGen = -1;   // b1bSeedGen: 이 시드로 시작한 생애 세대(startLife 가 lifeGen 을 1 올린다). 다르면 이 생애 시드가 아니다
function b1bLifeSeed() { return typeof b1bSeed === 'number' && b1bSeedGen === lifeGen ? b1bSeed : null; }
function b1bCleanSeed(v) { const t = String(v == null ? '' : v).trim(); if (!/^\d{1,10}$/.test(t)) return null; const n = Number(t); return n <= 0xFFFFFFFF ? n >>> 0 : null; }
function b1bNewSeed() {
    try { if (typeof crypto !== 'undefined' && crypto.getRandomValues) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] >>> 0; } } catch (_) {}
    return ((Date.now() >>> 0) ^ Math.floor((typeof performance !== 'undefined' && performance.now ? performance.now() : 0) * 1000)) >>> 0;
}
function b1bSeededRandom(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function b1bPrepareSeed() {
    try {
        const inp = $('life-seed'), typed = b1bCleanSeed(inp ? inp.value : '');
        b1bSeed = typed != null ? typed : b1bNewSeed();
        Math.random = b1bSeededRandom(b1bSeed); b1bSeedGen = lifeGen + 1;
        if (inp) inp.value = '';   // 다음 환생은 다시 무작위(같은 시드로 다시 버튼은 칸을 채우고 누른다)
    } catch (_) { b1bSeed = null; b1bSeedGen = -1; }
    return b1bSeed;
}
function renderB1bSeed() {
    try {
        const box = $('b1b-seed'); if (!box) return;
        box.innerHTML = '';
        const seed = b1bLifeSeed(); if (seed == null) return;
        box.appendChild(b1bEl('div', 'b1b-head', `이 생애의 시드: ${seed}`));
        box.appendChild(b1bEl('div', 'b1b-note', '같은 시드로 같은 선택을 하면 같은 생애가 됩니다(자동 결정 포함, 같은 화면 설정 — 성찰 지점 보기 등 — 일 때).'));
        const again = b1bEl('button', 'b1b-again', '같은 시드로 다시 태어나기'); again.type = 'button';
        again.addEventListener('click', () => { const inp = $('life-seed'); if (inp) inp.value = String(seed); switchScreen('screen-start'); renderB1bStart(); const s = $('btn-start'); if (s) s.click(); });
        box.appendChild(again);
    } catch (_) {}
}

// ── B1b-3(결과 불변 화면 기능 2): #20 태어날 곳 고르기(루카 결정 카드 2026-12-06 "넣기(기본은 운에 맡김)") ──
// 시작 화면 선택 칸. 기본 "운에 맡김"이면 이전과 같다. 고르면 그 생애만 출신지를 바꾼다 — 출신지 추첨(난수 1회)은 그대로 하고 결과만 고른 값으로 둔다(뒤 난수 순서 유지).
// 환생하기 처리기에서만 읽으므로 시뮬레이터 · 시험 하네스(startLife 직접)는 바뀌지 않는다. 선택 값은 S 밖(b1bBirthPick · b1bBirthGen).
var b1bBirthPick = null, b1bBirthGen = -1;
function b1bPrepareBirth() {
    try { const sel = $('birth-origin'), id = sel ? String(sel.value || '') : ''; const o = (gachaData.origins || []).find(x => x && x.id === id);
        b1bBirthPick = o ? o.id : null; b1bBirthGen = o ? lifeGen + 1 : -1; } catch (_) { b1bBirthPick = null; b1bBirthGen = -1; }
    return b1bBirthPick;
}
function b1bBirthChosen() { return b1bBirthPick != null && b1bBirthGen === lifeGen; }
function b1bBirthOrigin(drawn) {
    try { if (b1bBirthPick != null && b1bBirthGen === lifeGen) { const o = gachaData.origins.find(x => x && x.id === b1bBirthPick); if (o) return o; } } catch (_) {}
    return drawn;
}
{   // 시작 화면 출신지 선택 칸 채우기(없으면 아무것도 하지 않음)
    const sel = $('birth-origin');
    if (sel && typeof sel.appendChild === 'function' && typeof document.createElement === 'function') {
        try { for (const o of gachaData.origins) { const op = document.createElement('option'); op.value = o.id; op.textContent = o.label; sel.appendChild(op); } } catch (_) {}
    }
}

// ── B1b-3: #15 무거운 장면 요약(+ 안내). 사건을 빼지 않고 화면에 보이는 글만 짧은 요약으로 바꾼다 — 켜도 사건 · 판정 · 난수 · S(연표 기록 포함)는 그대로라 결과 불변.
// 대상(게임 고유 분류): 전쟁 · 의식 · 재앙 사건의 도입 글(HEAVY_EVENT_IDS)과 모든 사건의 사망 결과 글(fx.die 또는 hp ≤ −20). 기본 꺼짐, 시작 화면 확인란 · 브라우저 저장.
const HEAVY_KEY = 'danmachi.heavySoft', HEAVY_EVENT_IDS = Object.freeze(['conscript', 'ritual', 'hero_sacrifice']);
const HEAVY_INTRO = '(무거운 장면 요약) 위험하고 힘든 일이 닥쳤다.', HEAVY_DEATH = '(무거운 장면 요약) 큰 위험을 끝내 넘지 못했다.';
let heavySoftMemory = null, heavyTextsCache = null, heavyShownGen = -1;
function heavySoftOn() { if (heavySoftMemory !== null) return heavySoftMemory; try { return typeof localStorage !== 'undefined' && localStorage.getItem(HEAVY_KEY) === '1'; } catch (_) { return false; } }
function setHeavySoft(on) { heavySoftMemory = !!on; try { if (typeof localStorage !== 'undefined') { if (on) localStorage.setItem(HEAVY_KEY, '1'); else localStorage.removeItem(HEAVY_KEY); } } catch (_) {} return heavySoftMemory; }
function heavyTexts() {
    if (heavyTextsCache) return heavyTextsCache;
    const intro = new Set(), death = new Set();
    try {
        const outs = c => [c, c && c.chance && c.chance.ok, c && c.chance && c.chance.fail, c && c.ok, c && c.fail].filter(Boolean);
        for (const e of (typeof EVENTS !== 'undefined' ? EVENTS : [])) {
            if (!e) continue;
            if (HEAVY_EVENT_IDS.includes(e.id) && typeof e.text === 'string') intro.add(e.text);
            for (const c of (e.choices || [])) for (const r of outs(c)) if (r && typeof r.text === 'string' && r.fx && (r.fx.die || (typeof r.fx.hp === 'number' && r.fx.hp <= -20))) death.add(r.text);
        }
    } catch (_) {}
    return (heavyTextsCache = { intro, death });
}
function heavySoften(text) {
    try {
        if (!heavySoftOn() || typeof text !== 'string') return text;
        const h = heavyTexts();
        if (h.intro.has(text)) { heavyShownGen = lifeGen; return HEAVY_INTRO; }
        if (h.death.has(text)) { heavyShownGen = lifeGen; return HEAVY_DEATH; }
    } catch (_) {}
    return text;
}
function heavyCause(cause) {
    try {
        if (!heavySoftOn() || typeof cause !== 'string') return cause;
        for (const t of heavyTexts().death) if (cause === t || cause.startsWith(t + ' ')) { heavyShownGen = lifeGen; return HEAVY_DEATH; }
    } catch (_) {}
    return cause;
}
function renderHeavyNotice() {
    try {
        const box = $('b1b-heavy'); if (!box) return;
        box.innerHTML = '';
        if (!heavySoftOn() || heavyShownGen !== lifeGen) return;
        box.appendChild(b1bEl('div', 'b1b-note', '이번 생애의 무거운 장면은 요약으로 보여 드렸습니다(게임 결과는 같습니다). 마음이 힘들면 믿을 수 있는 사람이나 전문 상담 기관에 이야기해 보세요.'));
    } catch (_) {}
}
{   // 시작 화면 "무거운 장면 요약" 확인란(저장 값 반영, 저장 실패해도 동작)
    const t = $('heavy-soft');
    if (t && t.addEventListener) { t.checked = heavySoftOn(); t.addEventListener('change', () => { t.checked = setHeavySoft(!!t.checked); }); }
}

// ── B1b-4: #14 출처 표기(목표 ◐). 결과 화면에 이번 생애의 출신지 · 종족 · 파밀리아 · 재능 · 발전 어빌리티가 원작 확정 / 추론 / 미확인 / 게임 고유 중 무엇인지 적는다. 표시 전용(S · 난수 · 판정 불변).
// 등급 출처: docs/canon/CANON_REGISTRY_r8.md(C-1 · C-3 · §11 G-16 · G-27 · G-28) 의 감사 등급을 옮김 — 일치 → 원작 확정, 충돌 해소 뒤 일치 → 원작 확정. 등록부에 없는 항목(종족 등)은 '미확인(등급 미조사)'로 둔다. 새 판정은 하지 않는다.
const SOURCE_GRADE_LABELS = Object.freeze({ canon: '원작 확정', inferred: '추론', unverified: '미확인', original: '게임 고유' });
const SOURCE_GRADES = Object.freeze({
    origins: Object.freeze({ orario: ['canon', '작가 발언'], rakia: ['canon', '사용자 제시 원작 U-1'], far_east: ['canon', '사용자 제시 원작 U-4 · 문구 수정 D-1'], melen: ['unverified', '2차 자료'], telskyura: ['unverified', '2차 자료'], elven_forest: ['unverified', '2차 자료'], unknown: ['original', '용의 계곡은 사용자 제시 U-5 · U-6, "부근 출신"은 게임 고유'] }),
    familias: Object.freeze({ civilian: ['original', '분류용 항목'], ares: ['canon', '사용자 제시 원작 U-1'], hephaestus: ['canon', '사용자 제시 원작 U-1'], takemikazuchi: ['canon', '사용자 제시 원작 U-3'],
        ganesha: ['unverified', '2차 자료'], loki: ['unverified', '2차 자료'], freya: ['unverified', '2차 자료 · 대파벌전 이전 시점'], kali: ['unverified', '2차 인용'], hermes: ['unverified', '2차 자료'], demeter: ['unverified', '2차 자료'], miach: ['unverified', '2차 자료(가게 · 듀얼 포션 장면은 원작 확인, 시설 표)'], soma: ['unverified', '2차 자료'], astraea: ['unverified', '2차 자료'], hestia: ['unverified', '2차 인용'] }),
    talents: Object.freeze({ none: ['original', '분류용 항목'], liaris: ['canon', '이름 · 효과 지속(G-16 · G-17), 경험치 표현은 추론(G-18)'], dev_ability_hunter: ['original', '묶음 분류(G-27), 각 어빌리티 이름은 원작'], dev_ability_craft: ['original', '묶음 분류(G-27), 각 어빌리티 이름은 원작'],
        basic_magic: ['original', '설명 요약(G-28)'], curse: ['original', '설명 요약(G-28)'], chantless: ['original', '설명 요약(G-28)'], rare_skill: ['original', '설명 요약(G-28)'] }),
    devAbilities: Object.freeze({ hunter: ['canon', '원작 2권 26~27쪽'], resistance: ['canon', '원작 2권 26쪽'], mixing: ['canon', '원작 4권(쪽 미기재)'], blacksmith: ['unverified', '검증 대기'], mystery: ['unverified', '검증 대기'], luck: ['canon', '원작 4권 25~46쪽(Lv.2 랭크 업 때 습득) · 21권 691쪽(랭크), 효과 수치 미확인'] })
});
function sourceGradeOf(kind, id) {
    const t = SOURCE_GRADES[kind], g = t && id != null && Object.prototype.hasOwnProperty.call(t, id) ? t[id] : null;
    return g ? { grade: g[0], label: SOURCE_GRADE_LABELS[g[0]], basis: g[1] } : { grade: 'unverified', label: SOURCE_GRADE_LABELS.unverified, basis: '등급 미조사' };
}
function sourceLines(s) {
    try {
        if (!s) return [];
        const out = [], line = (what, name, kind, id) => { const g = sourceGradeOf(kind, id); out.push(`${what} · ${b1bText(name, 40)} — ${g.label}(${b1bText(g.basis, 60)})`); };
        if (s.origin) line('출신지', s.origin.label, 'origins', s.origin.id);
        if (s.race) out.push(`종족 · ${b1bText(GameCore.Lineage.raceLabel(s), 40)} — ${SOURCE_GRADE_LABELS.unverified}(등급 미조사 · 종족 편향 수치는 게임 고유)`);
        const fams = [], seen = new Set();
        for (const m of (Array.isArray(s.familiaHistory) ? s.familiaHistory : [])) if (m && typeof m.familiaId === 'string' && !seen.has(m.familiaId)) { seen.add(m.familiaId); fams.push([m.familiaId, m.label]); }
        if (s.familia && !seen.has(s.familia.id)) fams.push([s.familia.id, s.familia.label]);
        if (!fams.length) line('파밀리아', '무소속 (일반 시민)', 'familias', 'civilian');
        for (const [id, label] of fams) line('파밀리아', label, 'familias', id);
        if (s.talent) line('재능', s.talent.label, 'talents', s.talent.id);
        for (const d of (Array.isArray(s.devAbilities) ? s.devAbilities : [])) { if (!d || !d.id) continue; const def = (gachaData.devAbilities || []).find(x => x.id === d.id); line('발전 어빌리티', def ? def.ko : d.id, 'devAbilities', d.id); }
        out.push('확률 · 나이 · 가격 · 성장 수치는 모두 게임 고유 규칙입니다. 등급은 원작 고증 등록부(r8) 기준이며, 새로 확인되면 바뀝니다.');
        return out;
    } catch (_) { return []; }
}
function renderB1bSources(s) {
    try {
        const box = $('b1b-source'); if (!box) return;
        box.innerHTML = '';
        const lines = sourceLines(s); if (!lines.length) return;
        box.appendChild(b1bEl('div', 'b1b-head', '출처 표기 — 원작 확정 / 추론 / 미확인 / 게임 고유'));
        box.appendChild(b1bListEl('b1b-list', lines.join('\n')));
    } catch (_) {}
}

// ── W-2 발전 어빌리티 '행운'(루카 결정 카드 2026-12-07 "권장안으로 진행", 요청서 docs/f1d4a/D-LUCK_W2_REQUEST_r1.md LK-1 나 · LK-2 나 · LK-3 나 · LK-4) ──
// 관문 W2_GATES.luck 기본 꺼짐. 꺼지면 data.js 의 luck 정의(deferred 'W-2', 수치 null)를 그대로 두고 아래 효과 · 성장도 0 이라 결과 불변.
// 원작 근거(루카 제공 2026-12-07): 습득 장면 = 한국어판 4권 25~46쪽(3권은 Lv.1, 랭크 업 언급만) — 원작 확정. 효과 · 확률은 원작 미확인.
// 켜면(활성화는 별도 승인) 불러올 때 한 번 luck 정의를 아래 수치로 바꿔 후보에 넣는다. 수치는 모두 게임 고유(원작 미확인): 확률은 50‰ 측정(200/48k) 뒤 루카 결정으로 10‰.
//   LK-1 나 습득: Lv.2 이상 승급 때마다, 그 생애에 격이 높은 적을 이긴 경험(판정 성공) 1회 이상 + 결정적 해시 10‰(난수 호출 없음).
//   LK-2 나 효과: '우연'이 좌우하는 선택지 4개의 성공 확률에 랭크 비례 보정 I +1%p ~ S +10%p(다른 발전 어빌리티와 같은 폭, 난수 호출 없음). 전투 · 사망 판정 제외.
//   LK-3 나 성장: 팔나를 쓸 수 있는 짝수 나이 해마다 exp +1(2년에 1), 문턱은 W-1 표.
const W2_GATES = { luck: true };   // 2026-12-07 루카 승인(ChatGPT 재검수 1차 통과 fa5d46d: "행운 게이트 활성화와 기준선 갱신의 승인을 허가합니다")으로 켬. 되돌리려면 false
const W2_LUCK = Object.freeze({ weight: 5, eligibility: Object.freeze({ minLevel: 2, picks: Object.freeze(['minotaur:0:ok', 'minotaur:1:ok', 'high_excelia:0:ok', 'encounter_goliath:0:ok', 'floor_lord_hunt:0:ok', 'legend_clash:0:ok']), chancePermille: 10 }) });   // 2026-12-07 루카 결정 카드 "모든 승급, 확률 1%"(50‰ 측정 200/48k → 10‰)
const W2_LUCK_EFFECT = Object.freeze({ gods_whim: 0, craft_drop_weapon: 0, merchant_trade: 1, farm_season: 1 });   // 사건 id → 선택지 번호
const W2_LUCK_PRACTICE = s => !!s && Number.isInteger(s.age) && s.age % 2 === 0;
let w2Applied = false;
function applyW2Gates(G) {
    if (w2Applied) return false; w2Applied = true;
    for (const k of Object.keys(G)) if (k !== 'luck' || typeof G[k] !== 'boolean') throw new Error('W2: 관문 키 · 값 오류 ' + k);
    if (G.luck !== true) return false;
    const arr = Array.isArray(gachaData.devAbilities) ? gachaData.devAbilities : [], i = arr.findIndex(d => d && d.id === 'luck');
    if (i < 0) throw new Error('W2: luck 정의 없음');
    const next = { ...arr[i], weight: W2_LUCK.weight, eligibility: W2_LUCK.eligibility }; delete next.deferred;
    gachaData.devAbilities = Object.freeze(arr.slice(0, i).concat([Object.freeze(next)], arr.slice(i + 1)));
    devAbilityPickWatchCache = null;   // 기록 대상 선택 키를 새 정의로 다시 만든다
    return true;
}
applyW2Gates(W2_GATES);
function w2LuckChanceBonus(chance) {
    try {
        if (!W2_GATES.luck || !S || !Array.isArray(S.devAbilities) || !chance) return 0;
        const r = S.devAbilities.find(x => x && x.id === 'luck'); if (!r) return 0;
        const ev = S.currentEventId; if (typeof ev !== 'string' || !Object.prototype.hasOwnProperty.call(W2_LUCK_EFFECT, ev)) return 0;
        const e = EVENTS.find(x => x.id === ev), ch = e && Array.isArray(e.choices) ? e.choices[W2_LUCK_EFFECT[ev]] : null;
        if (!ch || ch.chance !== chance) return 0;   // 그 선택지의 판정만
        const k = DEVABIL_RANKS.indexOf(r.rank); return k < 0 ? 0 : (k + 1) * 0.01;
    } catch (_) { return 0; }
}

// ── B2-1 #8 자동 진행 중 성찰 표시(D-B2_REQUEST_r1 B2-8 가, 루카 결정 카드 2026-12-07 "권장안으로 진행") ──
// 사람이 '환생하기'로 연 생애에서 #auto 가 켜져 있을 때, 성찰 지점 나이(REFLECTION_POINTS)에 멈추지 않고 연표에 한 줄만 남긴다.
// 결과 불변: S 를 쓰지 않고(S.reflections 그대로) 난수를 쓰지 않는다. logHistory 에도 넣지 않는다(DOM 전용). 하네스(startLife 직접 호출)에서는 조건이 맞지 않아 아무것도 하지 않는다.
// '다음부터 띄우지 않기'(reflectionOff)를 고른 사람에게는 표시하지 않는다. 게임 고유 화면 규칙(원작 근거 아님).
let b2AutoReflectSeen = null;   // S 밖: { gen, ids: Set } — 같은 생애 같은 지점은 한 번만
function b2AutoReflectionDue() {   // 판정 전용: S 쓰기 0 · 난수 0. 예외는 null
    try {
        if (!S || reflectionUiLifeGen !== lifeGen || lifeGen === 0) return null;
        const auto = $('auto'); if (!auto || !auto.checked) return null;
        if (reflectionOff()) return null;
        const p = reflectionPointAt(S.age);
        if (!p) return null;
        if (b2AutoReflectSeen && b2AutoReflectSeen.gen === lifeGen && b2AutoReflectSeen.ids.has(p.id)) return null;
        return p;
    } catch (_) { return null; }
}
function b2AutoReflectionMark() {
    const p = b2AutoReflectionDue();
    if (!p) return false;
    try {
        if (!b2AutoReflectSeen || b2AutoReflectSeen.gen !== lifeGen) b2AutoReflectSeen = { gen: lifeGen, ids: new Set() };
        b2AutoReflectSeen.ids.add(p.id);
        const box = document.createElement('div');
        box.className = 'entry reflection reflection-auto';
        const line = (text, cls) => { const d = document.createElement('div'); d.className = cls; d.textContent = text; box.appendChild(d); };
        const sum = reflectionSummary();
        line(`성찰 — ${S.age}세 (자동 진행 중이라 멈추지 않음)`, 'reflect-title');
        line(sum.slice(1, 4).join(' · '), 'reflect-summary');
        line(p.q, 'reflect-question');
        $('log').appendChild(box);
        return true;
    } catch (_) { return false; }
}

// ── B2 결과가 바뀌는 화면 기능(D-B2_REQUEST_r1, 루카 결정 2026-12-07 "결정 요청 전부 권장으로") ──
// 관문을 모두 끈 채 둔다. 켜는 일(활성화)과 기준선 갱신은 켠 사본 48k 측정 · ChatGPT 1차 뒤 루카 승인으로 따로 한다.
// 관문이 꺼져 있으면 EVENTS · EVENT_AREA · 화면은 이전과 같고, 기존 줄 2곳(판정 확률 + b2ChanceBonus · 사건 가중치 × b2FocusWeight)은 0 · 1 을 돌려준다(난수 0).
// 수치 · 문구 · 확률은 모두 게임 고유 규칙(원작 근거 아님). 학구의 입학 나이 · 비용은 원작 미확인.
//   market    = B2-3 #32 시장 들르기(오라리오 거주 모험자, 기존 아이템만 · 판매처는 FAMILIA_SITES 근거가 있는 곳)
//   school    = B2-2 #5 진학 결정 카드(12세 오라리오 아이, 학구 → 신성문자 강의 합격 확률 +15%p)
//   treatment = B2-2 #5 치료 결정 카드(hp 40 이하 · 치료원 → hp +15. 판정 공식은 그대로지만 hp 사망 결과를 바꾸므로 부상 · 사망 판정 게이트 대상으로 다룬다 — ChatGPT 1차 2026-12-07 차단 1, 활성화는 루카 별도 승인. 회복량 +25 → +15 = 루카 2026-12-07)
//   focus     = B2-4 #4 올해의 초점(12세부터, 그해 사건 가중치만 바꾼다. 능력치 · 레벨업 공식 불변)
const B2_GATES = { market: true, school: true, treatment: true, focus: true };   // 2026-12-08 활성화(루카 결정 카드 "4개 활성화·기준선·병합 진행", ChatGPT QA1c 1차 통과 뒤). 가족 3개(B2F_GATES)는 꺼진 채 유지
const B2_DATA = Object.freeze({
    market: { id: 'b2_market', w: 12, cool: 3, cond: { cage: [15, 70], job: ['adventurer'], locationIn: ['orario'], min: { valis: 2000 } }, text: '오라리오 큰길의 상점가에 들렀다. 바벨의 매장과 뒷골목 약포가 손님을 부르고 있다.', choices: [
        { label: '『푸른 약포』에서 듀얼 포션을 산다', cond: { noItem: ['dual_potion'] }, text: '미아흐 파밀리아의 약포에서 비상용 듀얼 포션을 챙겼다.', fx: { valis: -2000, getItem: 'dual_potion' } },
        { label: '바벨 매장에서 장비를 손질 · 보강한다', text: '낡은 장비의 이음매를 손보고 보호구를 덧대어 몸이 한결 가벼워졌다.', fx: { valis: -1500, hp: 8 } },
        { label: '둘러보기만 하고 돌아간다', text: '진열대를 구경하며 다음 원정에 필요한 것을 머릿속에 적어 두었다.' }] },
    school: { id: 'b2_school', w: 40, once: true, cond: { cage: [12, 12], job: ['child'], locationIn: ['orario'] }, text: '열두 살이 되던 해, 집안 어른들이 학구에서 공부해 볼 생각이 없느냐고 물었다.', choices: [
        { label: '학구에 간다', text: '책과 강의에 둘러싸인 몇 해를 보내며 글과 셈을 익혔다.', fx: { flags: ['b2_academy'], bond: 1 } },
        { label: '집에서 일을 돕는다', text: '배움 대신 집안일과 가게 일을 거들며 손에 익은 기술을 쌓았다.', fx: { valis: 300 } }] },
    treatment: { id: 'b2_treatment', w: 30, cool: 2, cond: { cage: [15, 90], locationIn: ['orario'], max: { hp: 40 }, min: { valis: 1500 } }, text: '몸 여기저기가 성치 않다. 치료원에 가 볼지 고민이 된다.', choices: [
        { label: '치료원에서 치료를 받는다', text: '치유사의 손길과 약으로 몸이 한결 나아졌다.', fx: { valis: -1500, hp: 15 } },
        { label: '돈을 아끼고 참는다', text: '쉬면 낫겠지 하고 버티기로 했다.' }] },
    schoolBonus: Object.freeze({ event: 'theology', choice: 0, add: 0.15 }),
    focusFrom: 12, focusMul: 1.5, focusRestDungeon: 0.7,
    focusList: Object.freeze(['auto', 'training', 'work', 'family', 'rest', 'dungeon']),
    focusLabel: Object.freeze({ auto: '자동', training: '수련', work: '일', family: '가족', rest: '휴식', dungeon: '던전' }),
});
const B2_ABILITY_FX = Object.freeze(['power', 'strength', 'endurance', 'dexterity', 'agility', 'magic']);
let b2Applied = false, b2FocusCat = null, b2FocusUi = 'auto', b2FocusSelect = null, b2FocusAge = null;   // b2FocusAge = 고른 때의 나이(S 밖, QA1b 연도 범위)   // 모두 S 밖. b2FocusUi = 화면 선택(하네스는 언제나 auto)
function b2EventFx(e) { const out = []; for (const c of (e && e.choices) || []) { if (c.fx) out.push(c.fx); if (c.chance) { if (c.chance.ok && c.chance.ok.fx) out.push(c.chance.ok.fx); if (c.chance.fail && c.chance.fail.fx) out.push(c.chance.fail.fx); } } return out; }
function b2FocusCategories() {   // 사건 → 초점 분류(게임 고유). 관문을 켤 때 한 번 만든다
    const m = new Map();
    for (const e of EVENTS) {
        const c = e.cond || {}, area = EVENT_AREA[e.id] || [], tags = new Set();
        if (area.includes('dungeon') || c.dungeonReach || c.canEnterDungeon) tags.add('dungeon');
        if (Array.isArray(c.job) && !c.job.includes('child') && !tags.has('dungeon')) tags.add('work');
        if (c.relative || c.hasPartner || c.noRelative) tags.add('family');
        if (!tags.has('dungeon') && b2EventFx(e).some(fx => B2_ABILITY_FX.some(k => typeof fx[k] === 'number' && fx[k] > 0))) tags.add('training');
        m.set(e.id, tags);
    }
    return m;
}
function applyB2Gates(G) {
    if (b2Applied) return false; b2Applied = true;
    for (const k of Object.keys(G)) if (!['market', 'school', 'treatment', 'focus'].includes(k) || typeof G[k] !== 'boolean') throw new Error('B2: 관문 키 · 값 오류 ' + k);
    const add = (key, after) => { const D = p3n1Copy(B2_DATA[key]); if (EVENTS.some(x => x.id === D.id)) throw new Error('B2: 사건 중복 ' + D.id); const i = EVENTS.findIndex(x => x.id === after); EVENTS.splice(i < 0 ? EVENTS.length : i + 1, 0, D); EVENT_AREA[D.id] = ['surface']; };
    if (G.market) add('market', 'buy_dual_potion');
    if (G.school) add('school', 'theology');
    if (G.treatment) add('treatment', 'healer_shift');
    if (G.focus) b2FocusCat = b2FocusCategories();
    return !!(G.market || G.school || G.treatment || G.focus);
}
applyB2Gates(B2_GATES);
function b2ChanceBonus(chance) {   // B2-2 진학: 학구 표지가 있으면 신성문자 강의(theology) 합격 확률 +15%p. 관문 꺼짐 · 다른 판정은 0
    try {
        if (!B2_GATES.school || !S || !chance || !Array.isArray(S.flags) || !S.flags.includes('b2_academy')) return 0;
        const B = B2_DATA.schoolBonus; if (S.currentEventId !== B.event) return 0;
        const e = EVENTS.find(x => x.id === B.event), ch = e && e.choices ? e.choices[B.choice] : null;
        return ch && ch.chance === chance ? B.add : 0;
    } catch (_) { return 0; }
}
function b2FocusAuto() {   // 자동 초점 = 가중치 보정 없음(루카 2026-12-07 B2-C: 직접 고른 초점만 가중치 적용. 예전 '모험자 자동 던전' 규칙 제거)
    return null;
    // (줄 수 유지용 빈 줄: 예전 규칙 child→training · 모험자 50세 미만→dungeon · 은퇴/60세+→rest · 그 밖→work 는 쓰지 않는다)
    // 자동이면 b2FocusNow 가 null → b2FocusWeight 는 보호자 가중치(가족 관문)만 돌려준다
    // 비모험자의 던전 사건 자격은 기존 사건 조건 그대로(가중치는 자격을 만들지 않는다)
}
function b2FocusNow() {   // 올해 초점. 관문 꺼짐 · 12세 전 = null
    if (!B2_GATES.focus || !S || !Number.isInteger(S.age) || S.age < B2_DATA.focusFrom) return null;
    return b2FocusUi !== 'auto' && B2_DATA.focusList.includes(b2FocusUi) && b2FocusValid() ? b2FocusUi : b2FocusAuto();   // QA1b: 그해 · 직업별 허용만
}
function b2FocusWeight(e) {   // 사건 가중치 배율. 관문 꺼짐이면 언제나 1(곱해도 값 그대로)
    try {
        const g = b2fGuardianWeight(e), f = b2FocusNow(); if (!f || !b2FocusCat || !e) return g;   // B2 가족 #22 OR-3: 신이 거둔 아이의 입단 사건 가중치(꺼지면 1)
        const tags = b2FocusCat.get(e.id); if (!tags) return g;
        if (f === 'rest') return (tags.has('dungeon') ? B2_DATA.focusRestDungeon : 1) * g;
        return (tags.has(f) ? B2_DATA.focusMul : 1) * g;
    } catch (_) { return 1; }
}
if (B2_GATES.focus && typeof document !== 'undefined') {   // 초점 선택 칸(관문 켤 때만 만든다). 바꾸면 그다음 사건 추첨부터 반영
    try {
        const a = $('auto'), host = a && a.parentNode && a.parentNode.parentNode;   // 자동 결정 칸이 든 줄
        const lab = document.createElement('label'); lab.className = 'auto b2-focus'; lab.textContent = '올해의 초점 ';
        const sel = document.createElement('select'); sel.id = 'b2-focus';
        for (const k of B2_DATA.focusList) { const o = document.createElement('option'); o.value = k; o.textContent = B2_DATA.focusLabel[k]; sel.appendChild(o); }
        sel.addEventListener('change', () => { b2FocusUi = B2_DATA.focusList.includes(sel.value) ? sel.value : 'auto'; b2FocusAge = b2FocusUi !== 'auto' && S && Number.isInteger(S.age) ? S.age : null; b2FocusRefresh(); });
        lab.appendChild(sel); if (host) host.appendChild(lab); b2FocusSelect = sel;
    } catch (_) {}
}

// ── B2 가족 3항목(D-B2_FAMILY_r1, 루카 결정 카드 2026-12-07 "권장안 승인": 가족 상태 모델에 S.household 추가) ──
// 관문을 모두 끈 채 둔다(켜기 · 기준선 갱신은 켠 사본 48k · ChatGPT 1차 뒤 루카 승인). 꺼지면 S.household 를 만들지 않고, 기존 줄 4곳 연결은 값을 그대로 돌려준다.
// 난수: 형편 등급 · 보호자는 S.lineageSeed 결정적 해시(GameCore.Lineage.fnv)로 고른다 → 게임 난수 호출 0, 기존 난수열 불변.
// 상태 독립: S.household 만 쓴다. 파밀리아 · 직업 · 연애 · 팔나 상태는 읽지도 바꾸지도 않는다(신이 거둔 아이도 입단이 아니다, OR-3).
// 사망 · 부상 판정 불변: 형편 · 빚은 사망 · 부상 판정에 들어가지 않는다. 발리스는 0 미만이 되지 않는다(DB-2).
// 수치는 모두 게임 고유. OR-4 원작 확정(루카 2026-12-07, 한국어판 9권 191쪽): 오라리오 '다이달로스 거리'에 고아원이 있다 → 오라리오에서는 '다이달로스 거리의 고아원', 그 밖의 지역은 이름 없이 '보호 시설'(게임 고유). 운영 주체 · 규모 · 입소 조건은 미확인.
//   household   = #3 가계(HH-1 3단계 · HH-2 출신지 표 · HH-3 18세 전 지출 분담 · HH-5 표시)
//   inheritance = #21 유산(IN-1 · IN-2) · 빌린 돈(DB-1 부모에게 빌리는 사건 · DB-3 자동 상환 · DB-4 5년 미상환 인연 −5)
//   orphan      = #22 고아 · 보호 경로(OR-1 12세 전 부모 0명 · OR-2 보호자 · OR-3 입단 사건 ×1.5 · OR-5 형편 '어려움')
const B2F_GATES = { household: true, inheritance: true, orphan: true };   // 2026-12-09 활성화(루카 사전 승인 2026-12-09 "그 다음 활성화도 승인합니다" · ChatGPT B2F QA2 1차 통과). 끈 사본은 tests/lib_b2f_gates.js B2F_OFF
const B2F_DATA = Object.freeze({
    tiers: Object.freeze(['rich', 'normal', 'poor']),
    tierLabel: Object.freeze({ rich: '넉넉', normal: '보통', poor: '어려움' }),
    tierWeights: Object.freeze({ orario: [20, 55, 25], rakia: [10, 50, 40], melen: [15, 60, 25], far_east: [15, 55, 30], telskyura: [5, 45, 50], elven_forest: [25, 60, 15], unknown: [5, 35, 60] }),
    adultAge: 18, childShare: Object.freeze({ rich: 0, normal: 0.5, poor: 1 }),
    inherit: Object.freeze({ rich: 5000, normal: 1500, poor: 0 }),
    borrowAmount: 1500, borrowRepayMul: 2, debtPenaltyYears: 5, debtPenaltyBond: 5,
    orphanBefore: 12, guardianLabel: Object.freeze({ relative: '친척', facility: '보호 시설', god: '신' }), orphanageOrario: '다이달로스 거리의 고아원', recruitMul: 1.5, entrustPct: 25,
    borrow: { id: 'b2_borrow', w: 25, cool: 3, cond: { cage: [18, 45], flags: ['b2_can_borrow'], max: { valis: 999 } }, text: '돈이 바닥났다. 부모에게 사정을 이야기해 볼까 하는 생각이 든다.', choices: [
        { label: '부모에게 돈을 빌린다', text: '부모는 잔소리를 하면서도 돈주머니를 건네주었다.', fx: { valis: 1500, flags: ['b2_borrowed'] } },
        { label: '스스로 버텨 본다', text: '도움을 청하지 않고 허리띠를 졸라매기로 했다.' }] },
});
let b2fApplied = false, b2fRecruitIds = null;   // S 밖
const b2fOn = () => B2F_GATES.household || B2F_GATES.inheritance || B2F_GATES.orphan;
function b2fHash(tag, extra) { return GameCore.Lineage.fnv(2166136261, JSON.stringify(['b2f', tag, S.lineageSeed, extra == null ? null : extra])) >>> 0; }
function b2fPickTier(originId) {
    const w = B2F_DATA.tierWeights[originId] || B2F_DATA.tierWeights.orario, sum = w[0] + w[1] + w[2];
    let r = b2fHash('tier') % sum;
    for (let i = 0; i < 3; i++) { if (r < w[i]) return B2F_DATA.tiers[i]; r -= w[i]; }
    return 'normal';
}
function b2fLivingParents() { return (S.relations || []).filter(r => r && r.isFamily === true && r.subType === 'parent' && r.alive !== false); }
function applyB2FGates(G) {
    if (b2fApplied) return false; b2fApplied = true;
    for (const k of Object.keys(G)) if (!['household', 'inheritance', 'orphan'].includes(k) || typeof G[k] !== 'boolean') throw new Error('B2F: 관문 키 · 값 오류 ' + k);
    if (G.inheritance) { const D = p3n1Copy(B2F_DATA.borrow); if (EVENTS.some(x => x.id === D.id)) throw new Error('B2F: 사건 중복'); EVENTS.push(D); EVENT_AREA[D.id] = ['surface']; }
    if (G.orphan) b2fRecruitIds = new Set(EVENTS.filter(e => b2EventFx(e).some(fx => fx && fx.recruit)).map(e => e.id));
    return b2fOn();
}
applyB2FGates(B2F_GATES);
function b2fInitHousehold() {   // 출생 직후(lineageSeed 확정 뒤) 한 번
    try {
        if (!b2fOn() || !S) return false;
        const tier = b2fPickTier(S.origin && S.origin.id);
        S.household = { tier, debt: 0, debtSince: null, debtPenalized: false, inheritedFrom: [], pendingInherit: 0, guardian: null, entrustTier: null, entrustBy: null, lostTier: null, legacy: null };
        if (B2F_GATES.household) say(`집안 형편: <b>${B2F_DATA.tierLabel[tier]}</b>`, 'result');
        b2fOrphanCheck();
        return true;
    } catch (_) { return false; }
}
function b2fChildShare(k, d) {   // 18세 전 발리스 지출을 집안이 나눠 낸다. 관문 꺼짐 · 다른 값 · 성인 = 그대로
    try {
        if (!B2F_GATES.household || k !== 'valis' || !Number.isFinite(d) || d >= 0 || !S || !S.household || !(S.age < B2F_DATA.adultAge)) return d;
        const share = B2F_DATA.childShare[S.household.tier];
        return share == null ? d : Math.trunc(d * share);
    } catch (_) { return d; }
}
function b2fOrphanCheck() {   // OR-1 · OR-2 · OR-5
    if (!B2F_GATES.orphan || !S.household || S.household.guardian || !(S.age < B2F_DATA.orphanBefore) || b2fLivingParents().length) return false;
    const kin = (S.relations || []).some(r => r && r.isFamily === true && r.alive !== false && ['sibling', 'grandparent', 'relative'].includes(r.subType));
    const g = kin ? 'relative' : (b2fHash('guardian') % 2 === 0 ? 'facility' : 'god');
    S.household.guardian = g;
    if (g !== 'god') { if (B2F_GATES.inheritance && S.household.tier !== 'poor' && !(b2fHash('entrust') % 100 < B2F_DATA.entrustPct)) S.household.lostTier = S.household.tier; if (B2F_GATES.inheritance && S.household.tier !== 'poor' && b2fHash('entrust') % 100 < B2F_DATA.entrustPct) { S.household.entrustTier = S.household.tier; S.household.entrustBy = g === 'facility' && S.location && S.location.regionId === 'orario' ? B2F_DATA.orphanageOrario : B2F_DATA.guardianLabel[g]; } S.household.tier = 'poor'; }   // 유산 위탁(루카 2026-12-09): 부모가 죽기 전 아이를 맡긴 보호자가 유산(원래 형편 기준)도 맡아 두었다가 18세에 물려준다. 확률은 게임 고유(시드 해시 25%, 루카 결정 카드 2026-12-09 '드물게')
    say(g === 'god' ? '부모를 잃은 아이를 어느 신이 거두어 홈에서 키우게 되었다. (입단은 아니다)' : `부모를 잃은 아이는 ${g === 'facility' && S.location && S.location.regionId === 'orario' ? B2F_DATA.orphanageOrario : B2F_DATA.guardianLabel[g]}의 보호 아래 자라게 되었다.`, 'result', S.age);
    return true;
}
function b2fYearly() {   // 해마다 1번(가족 나이 진행 직후). 난수 0
    try {
        if (!b2fOn() || !S || !S.household) return;
        const H = S.household, adult = S.age >= B2F_DATA.adultAge;
        if (B2F_GATES.orphan) { b2fOrphanCheck(); if (adult && H.guardian) { H.guardian = null; say('보호를 받던 시절이 끝나고 스스로 서게 되었다.', 'result', S.age); } }
        if (!B2F_GATES.inheritance) return;
        if (S.flags.includes('b2_borrowed')) { H.debt += B2F_DATA.borrowAmount; if (H.debtSince == null) H.debtSince = S.age; S.flags.splice(S.flags.indexOf('b2_borrowed'), 1); }
        for (const r of (S.relations || [])) {   // IN-1: 별세한 부모 몫 1회
            if (!r || r.isFamily !== true || r.subType !== 'parent' || r.alive !== false || H.inheritedFrom.includes(r.id)) continue;
            H.inheritedFrom.push(r.id);
            let amt = B2F_DATA.inherit[H.entrustTier || H.tier] || 0; const cut = Math.min(amt, H.debt); amt -= cut; H.debt -= cut; if (!H.debt) { H.debtSince = null; H.debtPenalized = false; }
            if (adult) { S.valis += amt; if (amt || cut) say(`${r.name || '부모'}이(가) 남긴 것을 정리했다(${amt}발리스${cut ? `, 빌린 돈 ${cut}발리스를 갚음` : ''}).`, 'result', S.age); }
            else H.pendingInherit += amt;
        }
        if (adult && H.pendingInherit) { S.valis += H.pendingInherit; say(H.entrustTier ? `${H.entrustBy || '보호자'}이(가) 부모의 부탁으로 맡아 두었던 유산 ${H.pendingInherit}발리스를 어른이 된 당신에게 물려주었다.` : `어른이 되어 부모가 남긴 ${H.pendingInherit}발리스를 받았다.`, 'result', S.age); H.pendingInherit = 0; }
        if (H.debt > 0 && S.valis >= H.debt * B2F_DATA.borrowRepayMul) { S.valis -= H.debt; say(`부모에게 빌린 ${H.debt}발리스를 갚았다.`, 'result', S.age); H.debt = 0; H.debtSince = null; H.debtPenalized = false; }
        if (H.debt > 0 && !H.debtPenalized && H.debtSince != null && S.age - H.debtSince >= B2F_DATA.debtPenaltyYears) { H.debtPenalized = true; S.bond = Math.max(0, S.bond - B2F_DATA.debtPenaltyBond); say('빌린 돈을 오래 갚지 못해 부모와 서먹해졌다.', 'result bad', S.age); }
        const can = adult && H.tier !== 'poor' && !H.debt && b2fLivingParents().length > 0, has = S.flags.includes('b2_can_borrow');
        b2fLegacyYearly(); if (can && !has) S.flags.push('b2_can_borrow'); else if (!can && has) S.flags.splice(S.flags.indexOf('b2_can_borrow'), 1);
    } catch (_) {}
}
function b2fGuardianWeight(e) {   // OR-3: 신이 거둔 아이(성인 전) → 입단 사건 ×1.5. 꺼지면 1
    try {
        if (!B2F_GATES.orphan || !S || !S.household || S.household.guardian !== 'god' || !b2fRecruitIds || !e) return 1;
        return b2fRecruitIds.has(e.id) ? B2F_DATA.recruitMul : 1;
    } catch (_) { return 1; }
}

// ── B2 QA1b 올해의 초점 연도 · 생애 범위 · 직업별 선택지(ChatGPT B2 재검수 2026-12-07 수정 요청, D-B2_REQUEST_r1 B2-4) ──
// FK-1(루카 2026-12-24 "플레이어가 바꾸기 전까지 내비두는 게 맞는 것 같아요"): 고른 초점은 플레이어가 바꿀 때까지 해마다 쓴다(예전: 추첨 1번 뒤 자동으로 돌림). 직업이 바뀌어 고를 수 없게 되면 자동으로.
// 같은 해 안의 흐름(후속 선택 대기 · 재개, 성찰 카드, 팔나 수여 카드)은 추첨 전에 돌아오므로 초점을 지우지 않는다. 새 생애(startLife)는 자동으로 초기화한다.
// 선택 칸은 다가오는 해의 나이가 12세 이상일 때(지금 나이 11세 이상) 켜진다. 직업별 선택지: 비모험자 자동 · 수련 · 일 · 가족 · 휴식 / 모험자 자동 · 던전 · 수련 · 휴식 · 가족.
// 모두 S 밖 변수만 쓰고 난수를 부르지 않는다. 관문이 꺼지면 선택 칸이 없고 b2FocusUi 는 언제나 'auto' → 결과 불변.
const B2_FOCUS_ALLOWED = Object.freeze({ adventurer: Object.freeze(['auto', 'dungeon', 'training', 'rest', 'family']), other: Object.freeze(['auto', 'training', 'work', 'family', 'rest']) });
function b2FocusAllowed() { return S && S.job === 'adventurer' ? B2_FOCUS_ALLOWED.adventurer : B2_FOCUS_ALLOWED.other; }
function b2FocusValid() {   // 읽기만(S · 모듈 변수 불변)
    if (!S || b2FocusUi === 'auto' || !Number.isInteger(b2FocusAge) || !Number.isInteger(S.age)) return false;
    return b2FocusAllowed().includes(b2FocusUi);   // FK-1: 나이 제한 없음(바꿀 때까지 유지)
}
function b2FocusReset() { b2FocusUi = 'auto'; b2FocusAge = null; if (b2FocusSelect) { try { b2FocusSelect.value = 'auto'; } catch (_) {} } }
function b2FocusAfterDraw() { b2FocusRefresh(); }   // FK-1: 추첨 뒤에도 초점을 지우지 않는다
function b2FocusRefresh() {   // 화면 칸 맞추기: 직업별 선택지 · 켜짐 여부 · 허용되지 않거나 지난 선택은 자동으로
    const sel = b2FocusSelect; if (!sel || typeof document === 'undefined') return;
    try {
        const allowed = S ? b2FocusAllowed() : B2_FOCUS_ALLOWED.other, enabled = !!S && Number.isInteger(S.age) && S.age + 1 >= B2_DATA.focusFrom;
        if (b2FocusUi !== 'auto' && (!enabled || !allowed.includes(b2FocusUi) || !b2FocusValid())) { b2FocusUi = 'auto'; b2FocusAge = null; }
        const have = [...sel.options].map(o => o.value).join(',');
        if (have !== allowed.join(',')) { sel.innerHTML = ''; for (const k of allowed) { const o = document.createElement('option'); o.value = k; o.textContent = B2_DATA.focusLabel[k]; sel.appendChild(o); } }
        sel.value = b2FocusUi; sel.disabled = !enabled;
    } catch (_) {}
}
if (b2FocusSelect) b2FocusRefresh();

// ── B2 QA1c 직업 변경 즉시 초점 검사(ChatGPT B2 QA1b 재검수 2026-12-08 보완 2) ──
// setJob 이 S.job 을 바꾼 직후 부른다. 허용되지 않게 된 초점(모험자→비모험자의 던전, 비모험자→모험자의 일)은 바로 자동으로, 허용되는 초점은 그대로 둔다.
// 화면 칸도 함께 맞춘다(b2FocusRefresh). 가중치 계산 직전 방어: b2FocusNow → b2FocusValid 가 허용 목록 · 나이 범위를 다시 본다(읽기만).
// S 를 바꾸지 않고 난수를 부르지 않는다. 관문이 꺼지면 b2FocusUi 는 언제나 'auto' 라 아무것도 하지 않는다.
function b2FocusOnJobChange() {
    try {
        if (b2FocusUi !== 'auto' && !b2FocusAllowed().includes(b2FocusUi)) { b2FocusUi = 'auto'; b2FocusAge = null; }
        b2FocusRefresh();
    } catch (_) {}
}

// ── B2 가족 #21 보강: 숨겨진 유산 발견(루카 결정 카드 2026-12-09 "유산 구현 + 재능·혈통 설계서") ──
// 고아가 되어 형편이 '어려움'으로 바뀌고 유산 위탁(25%)도 없던 아이(H.lostTier = 원래 형편)에게, 18~30세 사이 부모의 옛 물건을 찾는 사건이 한 번 열린다.
// 팔면 원래 형편 기준 발리스(넉넉 1,000 · 보통 500), 간직하면 인연 +2. 금액 · 나이 · 가중치는 게임 고유 규칙(원작 근거 없음).
// 유산 · 고아 관문이 둘 다 켜질 때만 사건을 등록한다. 꺼지면 사건 · 상태 · 난수 모두 그대로(결과 불변). 사건 선택은 기존 추첨 그대로, 추가 난수 0.
const B2F_LEGACY = Object.freeze({ ageMin: 18, ageMax: 30, value: Object.freeze({ rich: 1000, normal: 500 }),
    event: { id: 'b2_hidden_legacy', w: 40, once: true, cond: { cage: [18, 30], flags: ['b2_legacy_ready'] }, text: '오래 묵혀 두었던 짐을 정리하다가, 부모가 남긴 낡은 상자를 발견했다. 안에는 어릴 적 기억 속의 물건들이 들어 있었다.', choices: [
        { label: '값나가는 물건을 팔아 생활에 보탠다', text: '부모가 남긴 물건이 마지막으로 힘이 되어 주었다.', fx: { flags: ['b2_legacy_sell'] } },
        { label: '팔지 않고 간직한다', text: '물건을 팔지 않고 곁에 두기로 했다. 부모를 떠올릴 때마다 마음이 조금 든든해졌다.', fx: { bond: 2, flags: ['b2_legacy_keep'] } }] } });
let b2fLegacyApplied = false;   // S 밖
(function applyB2FLegacy() {
    if (b2fLegacyApplied || !(B2F_GATES.inheritance && B2F_GATES.orphan)) return; b2fLegacyApplied = true;
    const D = p3n1Copy(B2F_LEGACY.event); if (EVENTS.some(x => x.id === D.id)) throw new Error('B2F: 사건 중복 ' + D.id);
    EVENTS.push(D); EVENT_AREA[D.id] = ['surface'];
})();
function b2fLegacyYearly() {   // b2fYearly 안에서(유산 관문 켜짐) 해마다 1번. 난수 0
    try {
        if (!B2F_GATES.orphan || !S || !S.household) return;
        const H = S.household, del = f => { const i = S.flags.indexOf(f); if (i >= 0) S.flags.splice(i, 1); };
        if (S.flags.includes('b2_legacy_sell') || S.flags.includes('b2_legacy_keep')) {
            const sold = S.flags.includes('b2_legacy_sell'); H.legacy = sold ? 'sold' : 'kept';
            if (sold) { const v = B2F_LEGACY.value[H.lostTier] || 0; S.valis += v; say(`부모가 남긴 물건을 판 값으로 ${v}발리스를 얻었다.`, 'result', S.age); }
            del('b2_legacy_sell'); del('b2_legacy_keep'); del('b2_legacy_ready'); return;
        }
        const open = !!H.lostTier && !H.legacy && S.age >= B2F_LEGACY.ageMin && S.age <= B2F_LEGACY.ageMax, has = S.flags.includes('b2_legacy_ready');
        if (open && !has) S.flags.push('b2_legacy_ready'); else if (!open && has) del('b2_legacy_ready');
    } catch (_) {}
}

// ── B2 숨겨진 재능 공개 시점 · 부모의 과거(설계 docs/f1d4a/D-B2_HIDDEN_r1.md §6 · §8, 루카 승인 2026-12-09 "재능·혈통 설계안 구현: 승인하고 실행") ──
// reveal(A1, 화면 문구만): 재능을 출생 때 바로 보여 줄지(40%), 재능의 징후 나이(3~11세)에 처음 보여 줄지(60%)를 lineageSeed 해시로 정한다. 무재능은 출생 때 숨기고 징후 때 작은 줄로 알린다.
//   S.talent · 성장 · 판정 · 난수는 그대로(S 에 새 필드 없음). 크로조 혈통(B2)은 넣지 않고(루카: 벨프는 선조 환생), 실제 재능 발현(A2)은 원작 근거(권 · 쪽) 뒤 r2.
// parentPast(HD-2, 가족 상태 모델 S.household.parentPast): 출생 때 부모 한 명의 옛 직업(게임 직업 9종, '마법사'는 모험자의 수식)을 해시로 정하고, 6~16세에 회상 · 유품 사건으로 한 번 드러낸다. 효과는 기록 + 인연 +2(듣기)뿐, 능력치 불변.
//   모험자 부모도 회상 문구만(던전 사건 노출 없음, 지역 surface). 비율 · 나이 · 인연 값은 모두 게임 고유 규칙(원작 근거 없음). 고대 영웅 사례(§9)는 분위기 참고(2차 자료 · 미확인)일 뿐 문구에 쓰지 않는다.
// 두 관문 모두 꺼짐(결과가 바뀌는 기능은 켠 사본에서 먼저 측정). 꺼지면 출생 문구 · 사건 · 상태 · 난수 모두 그대로.
const B2H_GATES = { reveal: true, parentPast: true };   // 2026-12-10 활성화(루카 승인 2026-12-10 "승인합니다" — 권장안: 두 관문 켜고 기준선 갱신, 재능 공개 40/60 · 부모 직업 가중치 · 마법 30% · 인연 +2 확정. ChatGPT B2H QA2 1차 통과 뒤). 끈 사본은 tests/lib_b2h_gates.js B2H_OFF
const B2H_DATA = Object.freeze({
    revealBirthPct: 40,
    ppJobs: Object.freeze([['farmer', 20], ['merchant', 16], ['waitstaff', 12], ['blacksmith', 10], ['soldier', 10], ['adventurer', 10], ['healer', 8], ['guild_staff', 8], ['supporter', 6]]),
    ppMagicPct: 30, ppAgeMin: 6, ppAgeMax: 16, ppBond: 2, ppTargetPct: 25,   // ppTargetPct: 부모가 있는 아이 중 부모의 과거를 알게 되는 비율(루카 2026-12-09 "한 25퍼로 해주세요" — 카드 '절반 정도'를 바로 정정, 시드 해시, 게임 고유)
    ppPast: Object.freeze({ farmer: '넓은 밭을 일구던 농부', merchant: '제법 이름이 알려진 상인', waitstaff: '북적이는 주점에서 일하던 종업원', blacksmith: '대장간에서 망치를 잡던 대장장이', soldier: '나라를 지키던 병사', adventurer: '용맹한 모험자', adventurer_magic: '마법을 쓰던 모험자', healer: '다친 사람을 돌보던 치유사', guild_staff: '길드 창구에서 모험자들을 맞던 길드 직원', supporter: '모험자들의 짐을 지고 다니던 서포터' }),
    event: { id: 'b2_parent_past', w: 30, once: true, cond: { cage: [6, 16], flags: ['b2_pp_ready'] }, text: '어린 시절, 부모의 옛이야기를 알게 되었다.', choices: [
        { label: '그 시절 이야기를 더 알아본다', text: '부모의 젊은 날을 알게 되자, 늘 보던 얼굴이 조금 다르게 보였다.', fx: { bond: 2, flags: ['b2_pp_heard'] } },
        { label: '마음속에만 담아 둔다', text: '들은 이야기를 마음 한구석에 조용히 넣어 두었다.', fx: { flags: ['b2_pp_passed'] } }] } });
let b2hApplied = false;   // S 밖
function b2hHash(tag) { return GameCore.Lineage.fnv(2166136261, JSON.stringify(['b2h', tag, S.lineageSeed])) >>> 0; }
function b2hRevealAtBirth() { return !!(S && S.talent && S.talent.id !== 'none' && b2hHash('reveal') % 100 < B2H_DATA.revealBirthPct); }
function b2hBirthTalent(talent) {   // 출생 줄의 재능 부분. 관문 꺼짐 = 원래 문자열 그대로
    if (!B2H_GATES.reveal) return `<br>타고난 재능: <b>${talent.label}</b> — ${talent.desc}`;
    return '';   // 켜짐: lineageSeed 확정 뒤 b2hInit 이 따로 한 줄
}
function b2hEventText(e) { try { return B2H_GATES.parentPast && S && S.household && S.household.parentPast ? b2hPPText() : e.text; } catch (_) { return e.text; } }   // showEvent 의 본문 줄에서만 부른다(2026-12-10: 사건 데이터 접근자(getter) 대신 — 사건 데이터는 평범한 값으로 둔다)
function b2hPPText() {   // 사건 본문(표시 때 계산). 상태를 바꾸지 않는다
    try {
        const P = S && S.household && S.household.parentPast; if (!P) return '어린 시절, 부모의 옛이야기를 알게 되었다.';
        const r = (S.relations || []).find(x => x && x.id === P.parentId), past = B2H_DATA.ppPast[P.magic ? 'adventurer_magic' : P.job];
        const lead = r && r.alive !== false ? `${P.parent}${josa(P.parent, '이가')} 문득 젊은 시절 이야기를 꺼냈다.` : `${P.parent}${josa(P.parent, '이가')} 남긴 물건 속에서 오래된 흔적을 발견했다.`;
        return `${lead} ${P.parent}${josa(P.parent, '은는')} 한때 ${past}였다고 한다.`;
    } catch (_) { return '어린 시절, 부모의 옛이야기를 알게 되었다.'; }
}
(function applyB2HGates() {
    if (b2hApplied) return; b2hApplied = true;
    for (const k of Object.keys(B2H_GATES)) if (!['reveal', 'parentPast'].includes(k) || typeof B2H_GATES[k] !== 'boolean') throw new Error('B2H: 관문 키 · 값 오류 ' + k);
    if (!B2H_GATES.parentPast) return;
    const D = p3n1Copy(B2H_DATA.event); if (EVENTS.some(x => x.id === D.id)) throw new Error('B2H: 사건 중복 ' + D.id);
    EVENTS.push(D); EVENT_AREA[D.id] = ['surface'];
})();
function b2hInit() {   // 출생 직후(lineageSeed · S.household 확정 뒤) 한 번. 난수 0
    try {
        if (!S) return false;
        if (B2H_GATES.reveal && S.talent) say(b2hRevealAtBirth() ? `타고난 재능: <b>${S.talent.label}</b> — ${S.talent.desc}` : '타고난 재능: <b>아직 드러나지 않았다</b>', 'result', 0);
        if (B2H_GATES.parentPast && S.household && !S.household.parentPast) {
            const ps = b2fLivingParents(); if (!ps.length || !(b2hHash('pp_target') % 100 < B2H_DATA.ppTargetPct)) return true;
            const p = ps[b2hHash('pp_parent') % ps.length], W = B2H_DATA.ppJobs, sum = W.reduce((a, x) => a + x[1], 0);
            let r = b2hHash('pp_job') % sum, job = W[0][0]; for (const [k, w] of W) { if (r < w) { job = k; break; } r -= w; }
            S.household.parentPast = { parentId: p.id, parent: p.name || '부모', job, magic: job === 'adventurer' && b2hHash('pp_magic') % 100 < B2H_DATA.ppMagicPct, revealedAt: null };
            if (!S.flags.includes('b2_pp_ready')) S.flags.push('b2_pp_ready');
        }
        return true;
    } catch (_) { return false; }
}
function b2hRevealAfterSign() {   // 재능의 징후 줄을 남긴 직후. 출생 때 숨긴 재능만 공개
    try {
        if (!B2H_GATES.reveal || !S || !S.talent || b2hRevealAtBirth()) return false;
        say(S.talent.id === 'none' ? '<small>(타고난 재능: 무재능)</small>' : `이 무렵 타고난 재능이 처음 드러났다: <b>${S.talent.label}</b> — ${S.talent.desc}`, 'trait', S.age);
        return true;
    } catch (_) { return false; }
}
function b2hYearly() {   // 해마다 1번(b2fYearly 직후, 나이 +1 진행 뒤). 표지 정리만, 난수 0. revealedAt = 사건이 화면에 표시된(선택한) 나이 = 처리하는 해의 나이 − 1(ChatGPT B2H 1차 보완 2026-12-09: 이전엔 처리 나이를 저장해 표시 나이보다 1 컸음)
    try {
        if (!B2H_GATES.parentPast || !S || !S.household || !S.household.parentPast) return;
        const P = S.household.parentPast, del = f => { const i = S.flags.indexOf(f); if (i >= 0) S.flags.splice(i, 1); };
        if (S.flags.includes('b2_pp_heard') || S.flags.includes('b2_pp_passed')) { if (P.revealedAt == null) P.revealedAt = S.age - 1; del('b2_pp_heard'); del('b2_pp_passed'); del('b2_pp_ready'); return; }
        if (S.age > B2H_DATA.ppAgeMax || P.revealedAt != null) del('b2_pp_ready');
    } catch (_) {}
}
// ── PT-1(2026-12-11 루카 웹 플레이 피드백, 결과 불변 화면 기능): 무작위 이름 · 시간 흐름 막대 · 성찰 카드 정보 · 대장장이 사건 화면 문구. ──
//   모두 표시 전용이다: S 를 쓰지 않고(성찰 칸 채우기는 입력창 값만) 게임 난수(페이지 난수 함수 · 시드 생성기)를 부르지 않는다. 문구 · 이름 목록 · 지연 시간은 게임 고유.
const PT_NAMES = Object.freeze(['알렌', '리나', '카일', '에르나', '노아', '세라', '루크', '미라', '테오', '아냐', '레온', '엘리', '단테', '니나', '오린', '유나', '하이스', '클로에', '바르트', '릴라', '로이', '에마', '펠릭스', '시엘', '도란', '로제', '케이', '마야', '에반', '실비아']);
function ptRandomIndex(n) {   // 게임 난수와 분리된 이름 전용 난수(crypto). 없으면 시각 기반 — 페이지 난수 함수는 쓰지 않는다(시드 생애의 난수열 보호)
    try { if (typeof crypto !== 'undefined' && crypto.getRandomValues) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; } } catch (_) {}
    return Math.abs(Date.now()) % n;
}
function ptRandomName() { return PT_NAMES[ptRandomIndex(PT_NAMES.length)]; }
// 이름 칸이 비었으면 무작위 이름(이 생애에만, 저장하지 않음 — 다음 시작에도 칸은 비어 있다).
//   시드가 정해지면(ptSeedName) 시드의 해시로 다시 고른다 → 같은 시드로 다시 태어나면 같은 이름(게임 난수는 소비하지 않음).
let ptNameRandom = false;   // S 밖
function ptApplyNameInput() {
    const i = $('player-name'); setPlayerName(i ? i.value : '');
    ptNameRandom = !playerName;
    if (ptNameRandom) playerName = ptRandomName();
    return playerName;
}
function ptSeedName() {
    try { if (ptNameRandom && b1bSeed != null) playerName = PT_NAMES[(GameCore.Lineage.fnv(2166136261, 'pt-name:' + String(b1bSeed)) >>> 0) % PT_NAMES.length]; } catch (_) {}
    return playerName;
}
// 대장장이 사건: 발전 어빌리티 '단야'(Lv.2 랭크 업 때 습득)가 없으면 화면 문구를 일반 솜씨로 바꾼다(사건 데이터 · 결과 · 기록 대상 id 불변).
const PT_FORGE_PLAIN = '대장간에서 갈고닦은 솜씨로 직접 무기를 벼려냈다.';
function ptHasDevAbility(id) { return Array.isArray(S && S.devAbilities) && S.devAbilities.some(r => r && r.id === id); }
function ptEventText(e) {
    try {
        if (e && e.id === 'blacksmith_forge' && !ptHasDevAbility('blacksmith')) return PT_FORGE_PLAIN;
        return e && e.id === 'b2_parent_past' && typeof b2hEventText === 'function' ? b2hEventText(e) : e.text;
    } catch (_) { return e && e.text; }
}
// 시간 흐름: 켜면 '다음 해로'를 속도에 맞춰 저절로 누른다(선택지 · 성찰 카드에서는 멈춰 기다린다). 누르는 동작은 사람이 누를 때와 같아 생애 결과가 같다.
const PT_FLOW_KEY = 'danmachi.timeFlow', PT_FLOW_BASE_MS = 1500;
let ptFlowMemory = null;
function ptTimeFlow() {
    if (ptFlowMemory !== null) return ptFlowMemory;
    try { return typeof localStorage !== 'undefined' && localStorage.getItem(PT_FLOW_KEY) === '1'; } catch (_) { return false; }
}
function ptSetTimeFlow(on) {
    ptFlowMemory = !!on;
    try { if (typeof localStorage !== 'undefined') { if (on) localStorage.setItem(PT_FLOW_KEY, '1'); else localStorage.removeItem(PT_FLOW_KEY); } } catch (_) {}
    ptRenderFlowButton();
    if (!ptAutoOn()) clearAutoTimers();   // UI-1 QA1: 켜든 끄든 먼저 걸린 예약은 취소한다(멈춘 뒤 해가 넘어가거나 예약이 겹치지 않게). 자동 결정 중에는 그 예약을 건드리지 않는다
    if (on) ptKickFlow(); else if (!($('auto') && $('auto').checked)) ptProgress(0);   // PT-2: 멈추면 막대 숨김
    return ptFlowMemory;
}
// UI-1(루카 2026-12-23): 시간 단추 하나로 — 자동 결정이 켜져 있으면 그것까지 함께 멈추고(기존 일시정지 경로), 꺼져 있으면 저절로 넘기기를 켜고 끈다.
//   따로 있던 '일시정지' 단추는 화면에서 숨긴다(요소 · setAutoPaused 는 그대로: 재연 입력 z 와 시험이 쓴다). 난수 · S 쓰기 0.
function ptAutoOn() { const a = $('auto'); return !!(a && a.checked); }
function ptRunning() { return ptAutoOn() ? !autoPaused : ptTimeFlow(); }
function ptToggleRun() {
    if (ptAutoOn()) { setAutoPaused(!autoPaused); if (autoPaused) ptProgress(0); ptRenderFlowButton(); return; }
    ptSetTimeFlow(!ptTimeFlow());
}
function ptOnAutoChange() {   // 멈춘 채 자동 결정을 끄면: 아직 울리지 않은 예약과 미뤄 둔 자동 고르기를 모두 버리고, 멈춘 상태를 그대로 지킨다
    if (!ptAutoOn() && autoPaused) {
        clearAutoTimers(); setAutoPaused(false);
        if (ptTimeFlow()) { const b = $('time-flow'); if (b && b.click) b.click(); }   // 단추를 거쳐 끈다(재연 기록 p 가 남도록)
    } else if (ptAutoOn()) ptKickAuto();
    ptRenderFlowButton();
}
// UI-1 QA1: '다음 해로'가 떠 있을 때 자동 결정을 켜면 남은 예약을 버리고 하나만 새로 건다(난수 0). 사건 선택지에서는 예전처럼 사람이 고른 다음부터 자동으로 고른다.
function ptKickAuto() {
    try {
        const c = $('choices'); if (!c || !c.querySelectorAll) return;
        const bs = [...c.querySelectorAll('button')]; if (bs.length !== 1 || bs[0].textContent !== '다음 해로') return;
        const b = bs[0]; clearAutoTimers();
        scheduleAuto(() => b.isConnected && b.click(), 600); ptProgress(autoDelay(600));
    } catch (_) {}
}
// 저절로 넘기기의 기다리는 시간: 방금 나온 글(마지막 기록 2줄)이 길수록 더 기다린다(기본 1.5초 + 글자당 0.05초, 최대 7초). 속도 배율은 scheduleAuto 가 곱한다.
function ptReadMs() {
    try {
        const kids = [...$('log').querySelectorAll('.entry')].slice(-2);
        const n = kids.reduce((a, e) => a + (e.classList.contains('reflection') ? 0 : e.textContent.length), 0);
        return Math.min(7000, PT_FLOW_BASE_MS + 50 * n);
    } catch (_) { return PT_FLOW_BASE_MS; }
}
function ptRenderFlowButton() {
    try { const b = $('time-flow'); if (!b) return; const on = ptRunning(); b.textContent = on ? '⏸ 멈추기' : '▶ 저절로 넘기기'; if (b.setAttribute) b.setAttribute('aria-pressed', on ? 'true' : 'false');
        const bar = $('timebar'); if (bar && bar.classList) bar.classList.toggle('pt-on', ptAutoOn() || ptTimeFlow()); } catch (_) {}   // 속도 칸은 저절로 넘기기 · 자동 결정을 켰을 때만 보인다(style.css)
}
// 막대 채우기(표시 전용). ms 동안 0 → 100%. 일시정지 · 멈춤이면 그대로 둔다.
function ptProgress(ms) {
    try {
        const p = $('timebar-progress'); if (!p || !p.style) return;
        p.style.transition = 'none'; p.style.width = '0%'; ptTrackShow(ms > 0);   // PT-2: 셀 때만 보이기(파일 끝)
        if (!(ms > 0)) return;
        void p.offsetWidth;   // 다시 그리기(transition 재시작)
        p.style.transition = `width ${Math.max(0, ms)}ms linear`; p.style.width = '100%';
    } catch (_) {}
}
// '다음 해로' 버튼을 만든 뒤 부른다. 자동 결정이 켜져 있으면 기존 예약(600ms)이 이미 있으므로 막대만 채운다.
function ptAfterNextYearButton(b) {
    try {
        if ($('auto').checked) { ptProgress(autoDelay(600)); return; }
        if (!ptTimeFlow()) { ptProgress(0); return; }
        const readMs = ptReadMs();
        ptProgress(autoDelay(readMs));
        scheduleAuto(() => { if (b.isConnected && !$('auto').checked && ptTimeFlow()) b.click(); }, readMs);
    } catch (_) {}
}
// 시간 흐름을 켰을 때 이미 '다음 해로'가 떠 있으면 바로 예약한다.
function ptKickFlow() {
    try {
        const c = $('choices'); if (!c || !c.querySelectorAll) return;
        const bs = [...c.querySelectorAll('button')].filter(x => x.textContent === '다음 해로');
        if (bs.length === 1) ptAfterNextYearButton(bs[0]);
    } catch (_) {}
}
function ptRenderTimebar() {
    try {
        const a = $('timebar-age'); if (!a || !S) return;
        const body = S.phase + 2 <= S.age ? ` (체감 ${S.phase}세)` : '';
        a.textContent = `${S.age}세${body}`;
    } catch (_) {}
}
{   // 진행 화면 위 시간 막대의 버튼(없으면 아무것도 하지 않음)
    const fb = $('time-flow');
    if (fb && fb.addEventListener) { ptRenderFlowButton(); fb.addEventListener('click', ptToggleRun); }
    const au = $('auto'); if (au && au.addEventListener) au.addEventListener('change', ptOnAutoChange);
    try {
        const h = document.querySelector('#timebar .help'), tip = '켜면 \'다음 해로\'를 누르지 않아도 해가 저절로 넘어갑니다. 선택이 필요한 사건과 성찰 카드에서는 멈춰 기다립니다. \'자동 결정\'을 켰을 때는 그것도 이 단추로 함께 멈춥니다. 켜면 옆에 빠르기를 고르는 칸이 나옵니다.';
        if (h && h.setAttribute) { h.setAttribute('data-tip', tip); h.setAttribute('aria-label', tip); }
    } catch (_) {}
}
// 성찰 카드 보조 정보: 이 아이에 대해 더 알 수 있게(읽기 전용).
const PT_ASPIRATION_LABELS = { adventurer: '모험자' };
function ptTalentKnown() {
    try {
        if (!S || !S.talent) return false;
        if (typeof B2H_GATES === 'undefined' || !B2H_GATES.reveal) return true;
        return b2hRevealAtBirth() || S.talentSignAt != null;
    } catch (_) { return false; }
}
function ptReflectionDetails() {
    const out = [];
    try {
        out.push(`타고난 재능: ${ptTalentKnown() ? (S.talent.id === 'none' ? '무재능(드러난 재능 없음)' : S.talent.label) : '아직 드러나지 않았다'}`);
        if (S.aspiration && S.aspiration.kind) out.push(`꿈: ${PT_ASPIRATION_LABELS[S.aspiration.kind] || JOB_LABELS[S.aspiration.kind] || S.aspiration.kind}${S.aspiration.fulfilledAt != null ? '(이루었다)' : ''}`);
        if (hasFalna()) out.push(`능력치: ${ABIL.map(([k, n]) => `${n} ${S.abil[k]}`).join(' · ')}`);
        out.push(`인연 ${S.bond} · 가진 돈 ${S.valis}발리스`);
        const living = (S.relations || []).filter(r => r && r.alive !== false);
        if (living.length) out.push(`곁에 있는 사람: ${bondListLines({ relations: living }).slice(0, 6).join(' · ')}`);
        const hist = Array.isArray(S.logHistory) ? S.logHistory : [];
        const recent = [];
        for (let i = hist.length - 1; i >= 0 && recent.length < 3; i--) {
            const h = hist[i]; if (!h || h.type !== 'event' || !(h.age > 0)) continue;   // 0세 출생 줄은 빼기
            const nx = hist[i + 1], res = nx && nx.type !== 'event' && nx.age === h.age ? ' → ' + nx.text : '';
            recent.unshift(`${h.age}세: ${h.text}${res}`);
        }
        if (recent.length) out.push('최근 있었던 일:', ...recent.map(t => '· ' + t));
    } catch (_) {}
    return out;
}
// 질문마다 고를 수 있는 답(UI-1, 2026-12-23: 예시 칩 → 선택지). 읽기 전용 · 난수 0, 글은 게임 고유.
function ptReflectionExamples(p) {
    try {
        const id = p && p.id;
        if (id === 'r5') return ['친구', '반짝이는 돌멩이', '모험자 이야기책', '따뜻한 저녁밥'];
        if (id === 'r15') return ['모험자가 되어 던전에 가고 싶다', '가족 곁에서 조용히 살고 싶다', '기술을 배워 내 가게를 열고 싶다', '아직 모르겠다'];
        if (id === 'r30') {
            const names = bondListLines({ relations: (S.relations || []).filter(r => r && r.alive !== false) }).map(t => String(t).replace(/\(.*$/, '').trim()).filter(Boolean);
            return [...new Set(names)].slice(0, 3).concat([ '아직 떠오르는 사람이 없다']);
        }
        if (id === 'r50') {
            const ms = (S.milestones || []).slice(0, 2).map(m => `${m.age}세, ${m.label}`);
            return [...ms, '평범했던 어느 오후', '소중한 사람을 처음 만난 날'];
        }
        return ['함께한 사람들의 기억', '손에 익힌 기술', '아이들에게 들려준 이야기'];
    } catch (_) { return []; }
}
// 성찰 카드의 답 단추: 고를 수 있는 답 + '직접 적기'(누르면 글 칸과 '적어 두기'가 열림). showReflection 에서만 부른다.
function ptReflectionAnswers(p, button, leave) {
    ptReflectionExamples(p).forEach(t => button(t, 'answer', () => leave(t)));
    const row = document.createElement('div'); row.className = 'reflect-write';
    let input = null;
    button('직접 적기', 'open', () => {
        if (!input) {
            input = document.createElement('input');
            input.type = 'text'; input.maxLength = REFLECTION_TEXT_MAX; input.className = 'reflect-input'; input.placeholder = '한 줄 남기기(최대 120자)';
            row.appendChild(input);
            const save = button('적어 두기', 'write', () => leave(input.value), row);
            input.onkeydown = ev => { if (ev && ev.key === 'Enter' && !ev.isComposing) save.click(); };
        }
        if (input.focus) input.focus();
    });
    $('choices').appendChild(row);
}
function ptDecorateReflection(box, before) {
    try {
        const det = document.createElement('details'); det.className = 'reflect-more'; det.open = !(typeof matchMedia === 'function' && matchMedia('(max-width: 899px)').matches);   // 좁은 화면은 접어 두어 질문이 바로 보이게
        const sum = document.createElement('summary'); sum.textContent = '이 아이에 대해 더 보기'; det.appendChild(sum);
        ptReflectionDetails().forEach(t => { const d = document.createElement('div'); d.className = 'reflect-detail'; d.textContent = t; det.appendChild(d); });
        box.insertBefore(det, before);   // 질문 줄 앞
    } catch (_) {}
}
// ── D-FALNA_I0 안 B(루카 결정 카드 2026-12-11 "B: I0 + 숨은 기반으로 이월"): 팔나 최초 수여 때 보이는 능력치는 I0 에서 시작하고, ──
//   팔나 전 잠재력의 이월분은 숨은 기반(S.hidden)으로 옮긴다. 랭크업 때 능력치가 숨은 기반이 되는 기존 규칙(tryLevelUp: 합/5 × 0.5, 레지스트리 C5-15 원작 확정)과
//   같은 환산을 쓴다: 이월 엑세리아(잠재력 × 0.5)가 능력치로 바뀌었다면 될 합(× 50)의 /5 × 0.5 → 잠재력 × 2.5. 비율은 게임 고유(C5-14 '팔나 전 기술이 랭크업을 돕는다' 작가 발언과 방향 일치).
//   'I0 에서 시작'은 루카 진술(권·쪽 근거 요청 중) — 원작 확정으로 표기하지 않는다. 봉인 뒤 재수여(N2-3c)는 이번 범위 밖(현행 carryPotential 유지).
//   관문 꺼짐 = 이전과 같음(기존 carryPotential 호출). 난수 0. 기존 공식(convertExcelia · tryLevelUp · recompute · carryPotential) 불변.
const FALNA_I0_GATES = { atGrant: true };
const FALNA_I0_DATA = Object.freeze({ hiddenPerPotential: 2.5 });
function falnaI0CarryToHidden() {
    if (!S || !Array.isArray(S.flags) || !S.flags.includes('falna')) return 0;
    const p = Number.isFinite(S.potential) ? Math.max(0, S.potential) : 0;
    S.potential = 0;
    if (p <= 0) return 0;
    const add = p * FALNA_I0_DATA.hiddenPerPotential;
    S.hidden = Math.max(0, Number.isFinite(S.hidden) ? S.hidden : 0) + add;
    return add;
}
// ── PT-1 의견 · 오류 보내기(루카 결정 카드 2026-12-11 "구글 설문지(비공개 응답)"). 표시 전용 — S 쓰기 0 · 난수 0. ──
//   설문지 주소(url)와 칸 번호(entry.숫자)는 루카가 만든 설문지의 '미리 채워진 링크'에서 옮긴다. 비어 있으면 끝 화면에 아무것도 그리지 않는다.
//   보내는 정보: 시드 · 생애 요약(종족 · 출신 · 소속 · 직업 · 최고 레벨 · 나이 · 사인) · 화면 설정 · 브라우저 종류 이름 하나(Chrome/Edge/Firefox/Safari/기타 — 판 번호 · 운영체제 · 기기는 넣지 않음).
//   플레이어 이름 · 성찰 글은 넣지 않는다(개인정보 최소화). 이메일 수집 여부는 설문지 자체 설정이므로 화면 안내는 게임이 넣는 정보 범위로만 말한다(ChatGPT 1차 2026-12-12).
const PT_FEEDBACK = { url: 'https://docs.google.com/forms/d/e/1FAIpQLSdvxXF0GhW6Lw2UA-72f8HIiHriyEQMHJ5SlMWhyAw0XX4Mlw/viewform', entryOpinion: 'entry.725428960', entryInfo: 'entry.776835921' };   // 2026-12-12 루카 설문지 연결(문항: 게임 정보(자동 입력) · 텍스트로 남기기)
function ptFeedbackInfo(s) {
    try {
        const lv = Number.isFinite(s.maxLevel) ? s.maxLevel : s.level;
        return [`시드: ${typeof b1bSeed !== 'undefined' && b1bSeed != null ? b1bSeed : '알 수 없음'}`,
            `생애: ${s.origin ? s.origin.label : ''} 출신 ${GameCore.Lineage.raceLabel(s)} · 소속 ${s.familia ? s.familia.label : '없음'} · 직업 ${JOB_LABELS[s.job] || s.job} · 최고 Lv.${lv} · 향년 ${s.age}세`,
            `사인: ${s.cause || ''}`,
            `설정: 자동 결정 ${$('auto') && $('auto').checked ? '켬' : '끔'} · 시간 흐름 ${ptTimeFlow() ? '켬' : '끔'} · 속도 ${autoSpeed()}`,
            `브라우저: ${ptBrowserFamily()}`].join('\n');
    } catch (_) { return ''; }
}
function ptBrowserFamily() {   // 브라우저 종류 이름만(판 번호 · 운영체제 · 기기 정보 제외)
    try {
        const ua = typeof navigator !== 'undefined' ? String(navigator.userAgent || '') : '';
        if (/Edg\//.test(ua)) return 'Edge';
        if (/Firefox\//.test(ua)) return 'Firefox';
        if (/Chrome\/|Chromium\//.test(ua)) return 'Chrome';
        if (/Safari\//.test(ua)) return 'Safari';
        return '기타';
    } catch (_) { return '기타'; }
}
function ptFeedbackUrl(info) {
    if (!PT_FEEDBACK.url || !/^https:\/\/docs\.google\.com\/forms\//.test(PT_FEEDBACK.url)) return null;
    const q = PT_FEEDBACK.entryInfo ? `${PT_FEEDBACK.url.includes('?') ? '&' : '?'}usp=pp_url&${PT_FEEDBACK.entryInfo}=${encodeURIComponent(info)}` : '';
    return PT_FEEDBACK.url + q;
}
function renderPtFeedback(s) {
    try {
        const box = $('pt-feedback'); if (!box) return;
        box.innerHTML = '';
        const info = ptFeedbackInfo(s), url = ptFeedbackUrl(info);
        if (!url) return;
        const head = document.createElement('div'); head.className = 'b1b-head'; head.textContent = '의견 · 오류 보내기'; box.appendChild(head);
        const note = document.createElement('div'); note.className = 'b1b-note'; note.textContent = '게임 화면 안에서 설문을 작성합니다(구글 설문지).\n게임은 이번 생애의 시드 · 요약 · 화면 설정 · 브라우저 종류만 미리 채우며, 플레이어 이름과 성찰 글은 넣지 않습니다.'; box.appendChild(note);
        const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pt-feedback-open'; btn.textContent = '의견 · 오류 남기기'; box.appendChild(btn);
        const frameUrl = url + (url.includes('?') ? '&' : '?') + 'embedded=true';
        btn.addEventListener('click', () => {   // 사이트 안 설문(iframe). 누를 때만 불러온다(끝 화면마다 구글에 접속하지 않음)
            const old = box.querySelector('iframe.pt-feedback-frame');
            if (old) { old.remove(); btn.textContent = '의견 · 오류 남기기'; return; }
            const f = document.createElement('iframe'); f.className = 'pt-feedback-frame'; f.src = frameUrl; f.title = '의견 · 오류 설문'; f.loading = 'lazy';
            box.appendChild(f); btn.textContent = '설문 닫기';
        });
        const a = document.createElement('a'); a.className = 'pt-feedback-link'; a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = '새 창에서 열기'; box.appendChild(a);
    } catch (_) {}
}

// ── B2 늦게 발현하는 재능(A2, 설계 docs/f1d4a/D-B2_HIDDEN_r1.md §2 A2 · §8 · §10, 루카 승인 2026-12-11 "A2 실제 재능 발현 구현") ──
// 무재능 아이가 팔나를 받은 뒤 어느 해의 스테이터스 갱신에서 처음으로 마법 슬롯이 채워진다(일반 마법). 팔나 전 두각은 A1(연출)만 — 실제 발현은 팔나 뒤 사례 기준(루카 2026-12-09 동의).
//   대상 · 시기는 lineageSeed 해시(주 난수 0): 무재능 생애 중 pct% 가 '늦게 피는 아이', 발현 해 = 팔나 취득 뒤 yearsMin~yearsMax 년째 갱신. 그 해 팔나를 쓸 수 있어야 하고(봉인 · 없음이면 그해 넘김, 다시 쓸 수 있게 되면 다음 갱신),
//   이미 마법을 얻었으면(그리므와르 magic_user) 발현하지 않는다. 효과: 성장 편향만 일반 마법 재능과 같게(core/growth.js convertExcelia 가 S.talentAwaken.id 를 먼저 본다) + magic_user 표지 + 기록.
//   S.talent 는 바꾸지 않는다(lineageSeed · 이명 · 수집 기록 · 입단 판정의 재능은 출생 재능 그대로). 레벨업 공식 · 능력치 5종 · 위업 구조 불변.
//   원작 인물과 직 · 간접으로 엮인 문구 없음(루카 원칙 2026-12-11). 비율 · 시기 값은 모두 게임 고유 규칙(원작 근거 아님). 원작의 '팔나 뒤 마법 발현' 일반 설정은 권 · 쪽 미기재 → 미확인.
// 관문은 꺼짐(결과가 바뀌는 기능은 켠 사본에서 먼저 측정). 꺼지면 상태 · 문구 · 난수 모두 그대로.
const B2M_GATES = { awaken: true };
const B2M_DATA = Object.freeze({ pct: 3, yearsMin: 1, yearsMax: 5, talent: 'basic_magic' });
function b2mHash(tag) { return GameCore.Lineage.fnv(2166136261, JSON.stringify(['b2m', tag, S.lineageSeed])) >>> 0; }
function b2mIsLateBloomer() { return !!(S && S.talent && S.talent.id === 'none' && b2mHash('target') % 100 < B2M_DATA.pct); }
function b2mAwakenYear() { return B2M_DATA.yearsMin + (b2mHash('year') % (B2M_DATA.yearsMax - B2M_DATA.yearsMin + 1)); }
function b2mFalnaAge() { const h = (S.levelHistory || []).find(r => r && r.kind === 'falna'); return h && Number.isFinite(h.age) ? h.age : null; }
function b2mYearly() {   // 해마다 1번(b2hYearly 직후). 난수 0. 발현하면 true
    try {
        if (!B2M_GATES.awaken || !S || S.talentAwaken || !b2mIsLateBloomer()) return false;
        if (!Array.isArray(S.flags) || S.flags.includes('magic_user') || !canUseFalna()) return false;
        const fa = b2mFalnaAge(); if (fa == null || S.age - fa < b2mAwakenYear()) return false;
        const T = gachaData.talents.find(t => t.id === B2M_DATA.talent); if (!T) return false;
        S.talentAwaken = { id: T.id, age: S.age, level: S.level };
        S.flags.push('magic_user');
        say(`스테이터스를 갱신하던 날, 비어 있던 마법 슬롯에 처음으로 마법이 새겨졌다. <b>늦게 발현한 재능: ${T.label}</b>`, 'trait', S.age);
        return true;
    } catch (_) { return false; }
}
function b2mTalentLine(s) { return s && s.talentAwaken ? ` → ${((gachaData.talents.find(t => t.id === s.talentAwaken.id) || {}).label) || s.talentAwaken.id}(${s.talentAwaken.age}세에 늦게 발현)` : ''; }

// ── W-3 · B4 · W13 전쟁유희 · 길드 · 신회 · 동기 동료 · 승진 · 오라리오의 큰 사건(설계 docs/f1d4a/D-B4_W13_DESIGN_r1.md, 루카 카드 2026-12-11 "권장안 전부(W-3도 함께)") ──
// 루카 원칙(2026-12-11): 원작 인물과는 스쳐 지나가는 정도만, 직 · 간접으로 엮인 사건 금지. 이 블록의 동료 · 상사 · 문구는 모두 게임 고유 인물이고 원작 인물 이름 · 이명을 쓰지 않는다.
// 수치 · 비율 · 직급 이름은 모두 게임 고유 규칙. 원작 사건(전쟁유희 중계 · 괴물제 · 신회)은 일반 설정 수준이며 권 · 쪽 미기재 → 미확인.
// 동료는 S.relations 가 아니라 S.b4Companions(관문 켜짐에서만 생김)에 둔다: 관계 모듈의 해마다 난수(사망 위험 등)와 엮지 않기 위해서다. 진행은 lineageSeed 해시(주 난수 0).
// 직급은 새 상태 없이 근속 연수(S.age − S.jobSince)로 계산하고, 승진 수락 기록만 S.b4JobRank 에 둔다(관문 켜짐에서만). 팔나 · 능력치 · 레벨업 · 사망 판정은 바꾸지 않는다.
// 비모험자에게 던전 사건을 내지 않는다: 던전 사건은 job adventurer · canEnterDungeon · dungeonReach 조건 + EVENT_AREA dungeon.
// 관문은 모두 꺼짐(결과가 바뀌는 기능은 켠 사본에서 먼저 측정). 꺼지면 사건 · 상태 · 문구 · 난수 모두 그대로.
const W3_GATES = { wargame: true, guild: true, denatus: true };
const B4_GATES = { companion: true, promotion: true, canonEvents: true };
const W3B4_DATA = Object.freeze({
    events: Object.freeze({
        w3_wargame_watch: { gate: ['W3', 'wargame'], area: ['surface'], ev: { id: 'w3_wargame_watch', w: 6, cool: 5, cond: { age: [8, 85], locationIn: ['orario'] }, text: '파밀리아 사이의 전쟁유희가 열려, 도시 곳곳에서 그 싸움이 중계되었다.', choices: [
            { label: '광장에서 끝까지 지켜본다', text: '함성과 탄식이 뒤섞인 광장에서 낯선 사람들과 함께 승부를 지켜보았다.', fx: { bond: 1 } },
            { label: '어느 쪽이 이길지 내기를 건다', chance: { p: 0.5, ok: { text: '건 쪽이 이겨 배당금을 받았다.', fx: { valis: 300 } }, fail: { text: '건 쪽이 져서 판돈을 잃었다.', fx: { valis: -300 } } } }] } },
        w3_wargame_support: { gate: ['W3', 'wargame'], area: ['surface'], ev: { id: 'w3_wargame_support', w: 6, cool: 6, cond: { age: [14, 70], hasFamilia: true, job: ['blacksmith', 'healer', 'farmer', 'merchant', 'soldier', 'supporter'] }, text: '우리 파밀리아가 전쟁유희에 나서게 되어, 뒤에서 물자와 장비를 챙기게 되었다.', choices: [
            { label: '밤을 새워 준비를 돕는다', text: '지친 몸으로도 끝까지 손을 보탰고, 동료들이 고맙다고 했다.', fx: { bond: 3, hp: -3 } },
            { label: '평소 맡은 일을 지킨다', text: '내 자리를 지키는 것도 싸움을 돕는 일이라 여겼다.', fx: { bond: 1 } }] } },
        w3_guild_register: { gate: ['W3', 'guild'], area: ['surface'], ev: { id: 'w3_guild_register', w: 30, once: true, cond: { age: [10, 45], job: ['adventurer'], flags: ['falna'], locationIn: ['orario'] }, text: '길드 창구에서 모험자 등록을 마쳤다. 담당 직원이 던전 규칙을 설명해 주었다.', choices: [
            { label: '규칙을 하나하나 받아 적는다', text: '귀찮을 만큼 꼼꼼히 들었지만, 그만큼 마음이 놓였다.', fx: { bond: 1, hp: 2 } },
            { label: '대충 듣고 서둘러 나선다', text: '설명은 반쯤 흘려들었다. 어떻게든 되겠지.', fx: {} }] } },
        w3_magic_stone: { gate: ['W3', 'guild'], area: ['surface'], ev: { id: 'w3_magic_stone', w: 10, cool: 2, cond: { canEnterDungeon: true, age: [12, 65], job: ['adventurer'], flags: ['falna'], locationIn: ['orario'] }, text: '던전에서 모은 마석과 드롭 아이템을 길드 환전소에 가져갔다.', choices: [
            { label: '그날 시세로 바로 바꾼다', text: '많지는 않아도 확실한 돈이 손에 들어왔다.', fx: { valis: 400 } },
            { label: '시세가 오를 때까지 기다린다', chance: { p: 0.5, ok: { text: '시세가 올라 제값보다 더 받았다.', fx: { valis: 700 } }, fail: { text: '시세가 떨어져 아쉬운 값에 넘겼다.', fx: { valis: 150 } } } }] } },
        w3_guild_quest: { gate: ['W3', 'guild'], area: ['dungeon'], ev: { id: 'w3_guild_quest', w: 8, cool: 3, cond: { dungeonReach: true, canEnterDungeon: true, age: [13, 60], job: ['adventurer'], flags: ['falna'] }, text: '길드 게시판에 붙은 의뢰 하나를 맡았다.', choices: [
            { label: '상층 채집 의뢰를 맡는다', text: '정해진 재료를 모아 무사히 납품했다.', fx: { valis: 300, bond: 1 } },
            { label: '몬스터 토벌 의뢰를 맡는다', chance: { p: 0.6, stat: 'power', per: 0.003, ok: { text: '목표를 처리하고 보수와 평판을 함께 얻었다.', fx: { valis: 900, feat: 1 } }, fail: { text: '토벌에는 성공했지만 상처를 입었다.', fx: { valis: 400, hp: -15 } } } }] } },
        w3_denatus_news: { gate: ['W3', 'denatus'], area: ['surface'], ev: { id: 'w3_denatus_news', w: 8, cool: 4, cond: { age: [10, 90], hasFamilia: true, locationIn: ['orario'] }, text: '주신이 신회에서 돌아와, 신들 사이에서 오간 이야기를 들려주었다.', choices: [
            { label: '귀 기울여 듣는다', text: '이름이 정해진 모험자들과 도시의 소문을 알게 되었다.', fx: { bond: 2 } },
            { label: '신들의 장난이라며 웃어넘긴다', text: '주신도 따라 웃었다.', fx: { bond: 1 } }] } },
        b4_companion_dive: { gate: ['B4', 'companion'], area: ['dungeon'], text: 'companion', ev: { id: 'b4_companion_dive', w: 14, cool: 2, cond: { dungeonReach: true, canEnterDungeon: true, age: [12, 65], job: ['adventurer'], flags: ['falna', 'b4_cmp_dive'] }, text: '던전에 들어갈 채비를 했다.', choices: [
            { label: '서로 등을 맡긴다', chance: { p: 0.7, stat: 'power', per: 0.002, ok: { text: '호흡이 맞아 무사히 사냥을 마쳤다.', fx: { valis: 400, bond: 2 } }, fail: { text: '빈틈을 찔려 함께 물러났다.', fx: { hp: -12, bond: 1 } } } },
            { label: '각자 사냥감을 쫓는다', text: '수확은 적당했지만 조금 허전했다.', fx: { valis: 250 } }] } },
        b4_companion_work: { gate: ['B4', 'companion'], area: ['surface'], text: 'companion', ev: { id: 'b4_companion_work', w: 10, cool: 2, cond: { age: [12, 70], job: ['blacksmith', 'healer', 'farmer', 'merchant', 'soldier', 'supporter', 'guild_staff', 'waitstaff', 'adventurer'], flags: ['b4_cmp_active'] }, text: '일이 끝난 뒤 동기와 한잔했다.', choices: [
            { label: '요즘 고민을 털어놓는다', text: '말하고 나니 한결 가벼워졌다.', fx: { bond: 2 } },
            { label: '시시한 이야기로 웃는다', text: '오랜만에 실컷 웃었다.', fx: { bond: 1, hp: 2 } }] } },
        b4_companion_news: { gate: ['B4', 'companion'], area: ['surface'], text: 'news', ev: { id: 'b4_companion_news', w: 60, cond: { age: [10, 90], flags: ['b4_cmp_news'] }, text: '동기의 소식을 들었다.', choices: [
            { label: '찾아가 이야기를 나눈다', text: '얼굴을 보고 나서야 마음이 놓였다.', fx: { bond: 2 } },
            { label: '마음속으로만 생각한다', text: '언젠가 다시 만날 날을 떠올렸다.', fx: { bond: 1 } }] } },
        b4_promotion: { gate: ['B4', 'promotion'], area: ['surface'], text: 'promotion', ev: { id: 'b4_promotion', w: 20, cond: { age: [14, 80], flags: ['b4_promo_ready'] }, text: '윗사람이 한 단계 높은 자리를 맡아 달라고 했다.', choices: [
            { label: '자리를 맡는다', text: '책임은 무거워졌지만 그만큼 인정받았다.', fx: { valis: 600, bond: 1, flags: ['b4_promo_yes'] } },
            { label: '지금 자리에 남는다', text: '아직은 손에 익은 일을 하고 싶다고 답했다.', fx: { bond: 1, flags: ['b4_promo_no'] } }] } },
        b4_monster_festival: { gate: ['B4', 'canonEvents'], area: ['surface'], ev: { id: 'b4_monster_festival', w: 6, cool: 4, cond: { age: [6, 85], locationIn: ['orario'] }, text: '몬스터를 길들여 보여 주는 괴물제가 열려, 원형 경기장 주변이 사람들로 가득 찼다.', choices: [
            { label: '조련 공연을 구경한다', text: '사나운 몬스터가 사람 말을 듣는 모습에 넋을 잃었다.', fx: { bond: 1 } },
            { label: '노점을 돌며 축제를 즐긴다', text: '군것질거리를 잔뜩 사 먹었다.', fx: { valis: -60, bond: 1, hp: 1 } }] } },
        b4_city_rumor: { gate: ['B4', 'canonEvents'], area: ['surface'], ev: { id: 'b4_city_rumor', w: 5, cool: 5, cond: { age: [10, 85], locationIn: ['orario'] }, text: '어느 작은 파밀리아의 신참이 믿기 힘든 속도로 강해지고 있다는 소문이 거리에 돌았다.', choices: [
            { label: '흥미롭게 듣는다', text: '세상에는 별일이 다 있다고 생각했다.', fx: { bond: 1 } },
            { label: '과장된 이야기라며 흘려듣는다', text: '소문은 금세 다른 이야기에 묻혔다.', fx: {} }] } },
        b4_city_upheaval: { gate: ['B4', 'canonEvents'], area: ['surface'], ev: { id: 'b4_city_upheaval', w: 5, cool: 6, cond: { age: [10, 85], locationIn: ['orario'] }, text: '도시 한복판에서 몬스터 소동이 벌어져, 모험자들이 출동하는 사이 주민들이 서둘러 대피했다. 며칠 동안 도시는 그 이야기로 떠들썩했다.', choices: [
            { label: '이웃의 피난을 돕는다', text: '겁에 질린 아이들의 손을 잡고 길드 쪽으로 이끌었다.', fx: { bond: 2 } },
            { label: '문을 걸어 잠그고 숨죽인다', text: '소동이 지나갈 때까지 숨을 죽였다.', fx: {} }] } }
    }),
    cmpNames: Object.freeze(['로웬', '미라', '테오도르', '실바', '카일', '엘라', '도린', '하넬', '브람', '세린', '오르토', '펠라', '닐스', '아네타', '루벤', '카샤']),
    cmpTraits: Object.freeze(['말수가 적지만 믿음직한', '늘 먼저 웃음을 터뜨리는', '고집이 세고 승부욕이 강한', '꼼꼼하고 걱정이 많은', '누구에게나 친절한', '허세가 있지만 의리 있는']),
    cmpCount: Object.freeze([[1, 50], [2, 35], [3, 15]]),
    cmpPermille: Object.freeze({ levelUp: 80, retire: 40, death: 20, workMove: 50, injury: 60 }), cmpMaxLevel: 5, cmpInjuryRetirePct: 30,
    cmpRaceExclude: Object.freeze(['amazon', 'xenos']),   // 동료 성별을 두지 않으므로 여성만 있는 아마조네스, 몬스터인 제노스는 고르지 않는다(게임 고유)
    cmpJobs: Object.freeze(['adventurer', 'blacksmith', 'merchant', 'farmer', 'healer', 'guild_staff', 'soldier', 'waitstaff', 'supporter']),   // 무소속 동기(N1): 이 직업을 같은 해에 시작한 동기
    rankYears: Object.freeze([0, 3, 8]),
    rankNames: Object.freeze({ blacksmith: ['견습 대장장이', '숙련 대장장이', '공방 장인'], merchant: ['점원', '숙련 상인', '점포 책임자'], farmer: ['일꾼', '숙련 농부', '농장 책임자'], healer: ['견습 치유사', '치유사', '치료소 책임자'],
        guild_staff: ['견습 직원', '창구 직원', '창구 책임자'], soldier: ['신병', '고참병', '분대장'], waitstaff: ['견습 종업원', '종업원', '홀 책임자'], supporter: ['짐꾼', '숙련 서포터', '서포터 반장'] })
});
let w3b4Applied = false;   // S 밖
(function applyW3B4Gates() {
    if (w3b4Applied) return; w3b4Applied = true;
    for (const k of Object.keys(W3_GATES)) if (!['wargame', 'guild', 'denatus'].includes(k) || typeof W3_GATES[k] !== 'boolean') throw new Error('W3: 관문 키 · 값 오류 ' + k);
    for (const k of Object.keys(B4_GATES)) if (!['companion', 'promotion', 'canonEvents'].includes(k) || typeof B4_GATES[k] !== 'boolean') throw new Error('B4: 관문 키 · 값 오류 ' + k);
    for (const id of Object.keys(W3B4_DATA.events)) {
        const d = W3B4_DATA.events[id], G = d.gate[0] === 'W3' ? W3_GATES : B4_GATES; if (!G[d.gate[1]]) continue;
        const D = p3n1Copy(d.ev); if (EVENTS.some(x => x.id === D.id)) throw new Error('W3B4: 사건 중복 ' + D.id);
        EVENTS.push(D); EVENT_AREA[D.id] = d.area.slice();
    }
})();
function w3b4Hash(tag) { return GameCore.Lineage.fnv(2166136261, JSON.stringify(['w3b4', tag, S.lineageSeed])) >>> 0; }
function w3b4DelFlag(f) { const i = S.flags.indexOf(f); if (i >= 0) S.flags.splice(i, 1); }
function w3b4AddFlag(f) { if (!S.flags.includes(f)) S.flags.push(f); }
// 동기 동료(B4-1 안 A): 파밀리아에 든 뒤 첫 해 한 번 1~3명을 만든다. 소속이 바뀌면 지난 동료는 '떨어짐'이 되고 새 소속에서 다시 만든다.
// N1(루카 카드 2026-12-11 "권장안 전부"): 파밀리아가 없으면 같은 해에 같은 직업을 시작한 동기(키 = job:직업@시작 나이)를 만든다. 파밀리아 동기가 먼저다.
function b4CompanionKey() {
    const fid = S.familia && S.familia.id;
    if (fid) return { key: fid + '@' + (S.familiaAt ?? ''), familia: fid };
    if (W3B4_DATA.cmpJobs.includes(S.job) && Number.isFinite(S.jobSince)) return { key: 'job:' + S.job + '@' + S.jobSince, familia: null };
    return null;
}
function b4CompanionRace(hi) {   // N2: 종족은 출생 가중치(gachaData.races)로 해시 선택, 표시만
    const R = (typeof gachaData !== 'undefined' && Array.isArray(gachaData.races) ? gachaData.races : []).filter(r => !W3B4_DATA.cmpRaceExclude.includes(r.id) && r.weight > 0);
    const tot = R.reduce((a, r) => a + r.weight, 0); if (!tot) return null;
    let x = hi % tot; for (const r of R) { if (x < r.weight) return r.id; x -= r.weight; } return null;
}
function b4RaceLabel(id) { const r = typeof gachaData !== 'undefined' && Array.isArray(gachaData.races) ? gachaData.races.find(x => x.id === id) : null; return r ? r.label.replace(/\(.*\)$/, '') : ''; }
function b4CompanionsInit() {
    const K = b4CompanionKey();
    if (!K) { if (S.b4Companions) S.b4Companions.list.forEach(c => { if (c.status === 'active') c.status = 'apart'; }); return false; }
    const key = K.key, fid = K.familia;
    if (S.b4Companions && S.b4Companions.key === key) return false;
    if (S.b4Companions) S.b4Companions.list.forEach(c => { if (c.status === 'active') c.status = 'apart'; });
    const prev = S.b4Companions ? S.b4Companions.list : [];
    const h = w3b4Hash('cmp:' + key), r = h % 100; let n = 1, acc = 0; for (const [k, w] of W3B4_DATA.cmpCount) { acc += w; if (r < acc) { n = k; break; } }
    const used = new Set(prev.map(c => c.name)), list = prev.slice();
    for (let i = 0; i < n; i++) {
        const hi = w3b4Hash('cmp:' + key + ':' + i); let nm = W3B4_DATA.cmpNames[(hi >>> 16) % W3B4_DATA.cmpNames.length], g = 0;   // 윗자리 비트로 고른다(아랫자리는 i 마다 항상 달라 겹침 처리가 의미 없어짐)
        while (used.has(nm) && g++ < W3B4_DATA.cmpNames.length) nm = W3B4_DATA.cmpNames[((hi >>> 16) + g) % W3B4_DATA.cmpNames.length];
        used.add(nm);
        list.push({ name: nm, trait: W3B4_DATA.cmpTraits[(hi >>> 8) % W3B4_DATA.cmpTraits.length], race: b4CompanionRace(w3b4Hash('cmprace:' + key + ':' + i)), familia: fid, job: S.job, since: S.age, level: 1, status: 'active', adventurer: S.job === 'adventurer', injured: null, news: null });
    }
    S.b4Companions = { key, list };
    return true;
}
function b4CompanionsYearly() {
    if (!B4_GATES.companion) return;
    w3b4DelFlag('b4_cmp_news');   // 지난해 소식 표지는 한 해만 유효
    b4CompanionsInit();
    const C = S.b4Companions; if (!C) return;
    let news = null;
    for (let i = 0; i < C.list.length; i++) {
        const c = C.list[i]; if (c.status !== 'active' || c.since >= S.age) continue;
        const p = w3b4Hash(`cmpy:${C.key}:${i}:${S.age}`) % 1000, P = W3B4_DATA.cmpPermille;
        if (c.adventurer) {
            if (c.injured != null) {   // N3: 다친 다음 해에 회복하거나(70%) 은퇴한다(30%). 그해 다른 진행은 없다
                c.injured = null;
                if (p % 100 < W3B4_DATA.cmpInjuryRetirePct) { c.status = 'retired'; news = news || { i, kind: 'retired' }; } else news = news || { i, kind: 'recovered' };
            }
            else if (p < P.death) { c.status = 'dead'; news = news || { i, kind: 'dead' }; }
            else if (p < P.death + P.retire) { c.status = 'retired'; news = news || { i, kind: 'retired' }; }
            else if (p < P.death + P.retire + P.levelUp && c.level < W3B4_DATA.cmpMaxLevel) { c.level++; news = news || { i, kind: 'level' }; }
            else if (p >= P.death + P.retire + P.levelUp && p < P.death + P.retire + P.levelUp + P.injury) { c.injured = S.age; news = news || { i, kind: 'injured' }; }   // N3: 동료 부상(동료 상태뿐, 플레이어 판정과 무관)
        } else if (p < P.workMove) { c.status = 'moved'; news = news || { i, kind: 'moved' }; }
    }
    if (news) { C.news = { ...news, age: S.age }; w3b4AddFlag('b4_cmp_news'); }
    if (C.list.some(c => c.status === 'active')) w3b4AddFlag('b4_cmp_active'); else w3b4DelFlag('b4_cmp_active');
    if (C.list.some(b4DiveEligible)) w3b4AddFlag('b4_cmp_dive'); else w3b4DelFlag('b4_cmp_dive');   // r3(ChatGPT r2 1차 수정 1): 던전 동행 사건 후보 = 적격 동료가 있을 때만
}
// 던전 동행 적격 동료 = 활동 중 · 모험자 · 부상 아님. 사건 후보(b4_cmp_dive 표지)와 실제 선택(b4CompanionPick(true))이 같은 조건을 쓴다.
function b4DiveEligible(c) { return !!c && c.status === 'active' && c.adventurer === true && c.injured == null; }
function b4CompanionPick(dive) { const C = S.b4Companions; if (!C) return null; const a = C.list.filter(c => dive ? b4DiveEligible(c) : c.status === 'active'); return a.length ? a[w3b4Hash('pick:' + S.age) % a.length] : null; }
// 승진(B4-2 안 A): 직급 = 근속 연수 문턱(0 · 3 · 8년). 오를 때마다 승진 사건 표지. 수락 기록만 S.b4JobRank.
function b4RankOf(job, years) { const N = W3B4_DATA.rankNames[job]; if (!N) return -1; let r = 0; W3B4_DATA.rankYears.forEach((y, i) => { if (years >= y) r = i; }); return r; }
function b4PromotionYearly() {
    if (!B4_GATES.promotion) return;
    if (S.flags.includes('b4_promo_yes') || S.flags.includes('b4_promo_no')) {
        const R = S.b4JobRank; if (R && R.offer != null) { if (S.flags.includes('b4_promo_yes')) R.rank = R.offer; R.asked = R.offer; R.offer = null; }
        w3b4DelFlag('b4_promo_yes'); w3b4DelFlag('b4_promo_no'); w3b4DelFlag('b4_promo_ready');
    }
    const job = S.job, N = W3B4_DATA.rankNames[job];
    if (!N || !Number.isFinite(S.jobSince)) { w3b4DelFlag('b4_promo_ready'); return; }
    if (!S.b4JobRank || S.b4JobRank.job !== job || S.b4JobRank.since !== S.jobSince) { S.b4JobRank = { job, since: S.jobSince, rank: 0, asked: 0, offer: null }; w3b4DelFlag('b4_promo_ready'); }
    const R = S.b4JobRank, can = b4RankOf(job, S.age - S.jobSince);
    if (R.offer == null && can > R.asked) { R.offer = R.asked + 1; w3b4AddFlag('b4_promo_ready'); }
}
function w3b4Yearly() {   // 해마다 1번(b2mYearly 직후). 난수 0
    try { if (!S || !Array.isArray(S.flags)) return; b4CompanionsYearly(); b4PromotionYearly(); } catch (_) {}
}
function b4EventText(e) {   // showEvent 본문 줄에서만 부른다(사건 데이터는 평범한 문자열)
    try {
        const d = W3B4_DATA.events[e.id]; if (!d || !d.text) return e.text;
        if (d.text === 'companion') { const dive = e.id === 'b4_companion_dive', c = b4CompanionPick(dive); if (!c) return dive ? '함께 들어갈 동료가 없어, 던전 입구에서 발길을 돌렸다.' : e.text; const who = `${c.trait} ${c.race ? b4RaceLabel(c.race) + ' ' : ''}${dive ? '동료' : '동기'} ${c.name}${josa(c.name, '과와')}`; return dive ? `${who} 함께 던전에 들어갔다.` : `일이 끝난 뒤 ${who} 한잔했다.`; }
        if (d.text === 'news') {
            const C = S.b4Companions, n = C && C.news, c = n && C.list[n.i]; if (!c) return e.text;
            const t = { dead: `${c.familia ? '함께 입단했던' : '같은 해에 모험을 시작한'} ${c.name}${josa(c.name, '이가')} 던전에서 돌아오지 못했다는 소식을 들었다.`, injured: `${c.name}${josa(c.name, '이가')} 던전에서 크게 다쳐 한동안 쉬게 되었다는 소식을 들었다.`, recovered: `${c.name}${josa(c.name, '이가')} 부상을 털고 다시 던전에 나섰다는 소식을 들었다.`, retired: `${c.name}${josa(c.name, '이가')} 부상 끝에 모험자를 그만두었다는 소식을 들었다.`, level: `${c.name}${josa(c.name, '이가')} Lv.${c.level}${josa('Lv.' + c.level, '으로로')} 올랐다는 소식을 들었다.`, moved: `${c.name}${josa(c.name, '이가')} 다른 곳으로 일자리를 옮긴다는 소식을 들었다.` }[n.kind];
            return t || e.text;
        }
        if (d.text === 'promotion') { const R = S.b4JobRank, N = R && W3B4_DATA.rankNames[R.job]; if (!N || R.offer == null) return e.text; const y = S.age - R.since; return `${JOB_LABELS[R.job] || R.job} 일을 한 지 ${y}년, 윗사람이 '${N[R.offer]}' 자리를 맡아 달라고 했다.`; }
        return e.text;
    } catch (_) { return e.text; }
}
function b4SummaryLines(s) {   // 생애 요약에 덧붙임(관문 켜짐에서 상태가 있을 때만)
    const out = [];
    try {
        if (s.b4JobRank && W3B4_DATA.rankNames[s.b4JobRank.job] && s.b4JobRank.rank > 0) out.push(`직급: ${W3B4_DATA.rankNames[s.b4JobRank.job][s.b4JobRank.rank]}`);
        if (s.b4Companions && s.b4Companions.list.length) out.push('동기: ' + s.b4Companions.list.map(c => `${c.name}(${c.race ? b4RaceLabel(c.race) + ', ' : ''}${{ active: '함께', apart: '헤어짐', dead: '죽음', retired: '은퇴', moved: '이직' }[c.status] || c.status}${c.status === 'active' && c.injured != null ? ', 부상' : ''}${c.adventurer ? ', Lv.' + c.level : ''})`).join(' · '));
    } catch (_) {}
    return out;
}

// ── #18 특별 진로(2026-12-13, 루카 결정 카드 "권장안 전부(A+B)" · D-SPECIAL_CAREER_REQUEST_r1 SC-1~5) ─────────────────────────
// A 파밀리아 간부 · 단장: 열린 소속의 역할(familiaHistory[].role)에 'officer' · 'captain' 값을 더한다(SC-2). 모험자 · 팔나 active · 레벨 · 근속 · 인연 조건을 채우면
//   그해 제안 사건(맡는다 / 사양한다). 소속이 닫히면 새 소속은 다시 'member' 로 시작한다(역할은 그 소속에만 붙음). 원작 대형 파밀리아는 간부까지만(SC-3, 원작 인물인 단장을 대신하지 않도록).
// B 직업별 특별 갈래(SC-4): 근속 직급(B4-2) 마지막 단계를 맡은 뒤 조건(발전 어빌리티 · 소속 · 위치 · 발리스)을 채우면 갈래 제안 사건. 갈래는 S.scCareer.branch(직업 · 시작 나이에 묶임, 전직하면 끝남).
// 팔나 · 능력치 5종 · 레벨업 공식 · 사망 판정은 바꾸지 않는다. 효과는 사건의 인연 · 발리스 · 체력뿐(기존 사건과 같은 fx 종류). 해마다 판정은 난수 0(상태만 읽음).
// 비모험자에게 던전 사건을 내지 않는다: 원정 지휘 사건은 job adventurer · canEnterDungeon · dungeonReach + EVENT_AREA dungeon.
// 수치(근속 4 · 5 · 10년, Lv.2 · 3, 인연 30 · 50, 발리스 10000 · 5000 — 켠 사본 3,000생애의 직급 3단계 직업인 발리스 분포로 정함)는 모두 게임 고유 규칙. 간부 · 단장이 있다는 것은 원작 일반 설정(권 · 쪽 미기재 → 미확인).
// 관문은 모두 꺼짐(결과가 바뀌는 기능은 켠 사본에서 먼저 측정). 꺼지면 사건 · 상태 · 문구 · 난수 모두 그대로.
const SC_GATES = { officer: true, branch: true };
const SC_DATA = Object.freeze({
    memberRoles: Object.freeze(['member', 'officer', 'captain']),   // 던전 · 'member' 조건 사건에서 단원으로 치는 역할
    noCaptain: Object.freeze(['loki', 'freya', 'ganesha', 'hephaestus', 'ares']),   // SC-3: 원작 대형 파밀리아(data.js 설명 '최강 · 최대 규모 · 최고' · 라키아 정규군) — 분류는 게임 고유
    officer: Object.freeze({ minLevel: 2, minYears: 4, minBond: 30, minAge: 16 }),
    captain: Object.freeze({ minLevel: 3, minOfficerYears: 5 }),
    branchMinYears: 10,
    roleNames: Object.freeze({ member: '단원', officer: '간부', captain: '단장' }),
    branches: Object.freeze({
        blacksmith: Object.freeze({ id: 'babel_exhibitor', name: '바벨 매장 출품 장인', need: '헤파이스토스 파밀리아', work: '바벨 매장에 낼 작품을 벼렸다.' }),
        healer: Object.freeze({ id: 'clinic_head', name: '치료원 원장', need: '조합 또는 인연 50 이상', work: '치료원을 맡아 환자와 견습생을 함께 돌보았다.' }),
        guild_staff: Object.freeze({ id: 'advisor', name: '모험자 어드바이저', need: '오라리오 길드', work: '담당 모험자의 던전 계획을 함께 점검했다.' }),
        merchant: Object.freeze({ id: 'trading_house', name: '상회 주인', need: '발리스 10000 이상', work: '상회의 거래처를 돌며 큰 계약을 매듭지었다.' }),
        waitstaff: Object.freeze({ id: 'tavern_owner', name: '주점 주인', need: '오라리오 · 발리스 5000 이상', work: '내 이름을 건 주점의 문을 열고 손님을 맞았다.' })
    }),
    events: Object.freeze({
        b4_sc_officer_offer: { gate: 'officer', area: ['surface'], text: 'officer_offer', ev: { id: 'b4_sc_officer_offer', w: 30, cond: { age: [16, 90], job: ['adventurer'], hasFamilia: true, flags: ['sc_off_ready'] }, text: '주신이 파밀리아의 간부를 맡아 달라고 했다.', choices: [
            { label: '간부를 맡는다', text: '단원들을 이끄는 자리에 섰다. 어깨가 무거워졌다.', fx: { bond: 2, flags: ['sc_off_yes'] } },
            { label: '사양한다', text: '아직은 한 사람의 단원으로 남고 싶다고 답했다.', fx: { flags: ['sc_off_no'] } }] } },
        b4_sc_captain_offer: { gate: 'officer', area: ['surface'], text: 'captain_offer', ev: { id: 'b4_sc_captain_offer', w: 30, cond: { age: [18, 90], job: ['adventurer'], hasFamilia: true, flags: ['sc_cap_ready'] }, text: '주신이 파밀리아의 단장을 맡아 달라고 했다.', choices: [
            { label: '단장을 맡는다', text: '파밀리아 전체를 짊어지기로 했다. 단원들이 박수로 맞아 주었다.', fx: { bond: 3, flags: ['sc_cap_yes'] } },
            { label: '간부로 남는다', text: '지금 자리에서 더 배울 것이 있다고 답했다.', fx: { flags: ['sc_cap_no'] } }] } },
        b4_sc_officer_duty: { gate: 'officer', area: ['surface'], text: 'duty', ev: { id: 'b4_sc_officer_duty', w: 10, cool: 3, cond: { age: [16, 90], job: ['adventurer'], hasFamilia: true, familiaRole: ['officer', 'captain'], flags: ['sc_officer'] }, text: '신참 단원들의 훈련을 맡았다.', choices: [
            { label: '엄하게 가르친다', text: '불평도 들었지만, 다들 눈에 띄게 단단해졌다.', fx: { bond: 1 } },
            { label: '하나하나 곁에서 봐 준다', text: '시간은 걸렸지만 신참들이 마음을 열었다.', fx: { bond: 3, hp: -2 } }] } },
        b4_sc_expedition_lead: { gate: 'officer', area: ['dungeon'], text: 'lead', ev: { id: 'b4_sc_expedition_lead', w: 8, cool: 4, cond: { dungeonReach: true, canEnterDungeon: true, age: [16, 70], job: ['adventurer'], flags: ['falna', 'sc_officer'], hasFamilia: true, familiaRole: ['officer', 'captain'] }, text: '파밀리아 원정에서 한 부대를 이끌게 되었다.', choices: [
            { label: '앞장서서 길을 연다', chance: { p: 0.65, stat: 'power', per: 0.002, ok: { text: '부대원 모두를 데리고 무사히 돌아왔다.', fx: { valis: 1200, bond: 3 } }, fail: { text: '부상자를 내고 물러날 수밖에 없었다.', fx: { hp: -14 } } } },
            { label: '무리하지 않고 본대를 받친다', text: '눈에 띄는 공은 없었지만 아무도 잃지 않았다.', fx: { valis: 500, bond: 1 } }] } },
        b4_sc_branch_offer: { gate: 'branch', area: ['surface'], text: 'branch_offer', ev: { id: 'b4_sc_branch_offer', w: 30, cond: { age: [20, 90], flags: ['sc_br_ready'] }, text: '지금까지와는 다른 길을 걸어 보지 않겠느냐는 제안을 받았다.', choices: [
            { label: '새 길에 나선다', text: '익숙한 자리를 떠나 한 걸음 더 나아가기로 했다.', fx: { valis: 800, bond: 1, flags: ['sc_br_yes'] } },
            { label: '지금 자리를 지킨다', text: '손에 익은 지금 일이 내 자리라고 답했다.', fx: { bond: 1, flags: ['sc_br_no'] } }] } },
        b4_sc_branch_work: { gate: 'branch', area: ['surface'], text: 'branch_work', ev: { id: 'b4_sc_branch_work', w: 10, cool: 3, cond: { age: [20, 90], flags: ['sc_branch'] }, text: '맡은 일에 몰두했다.', choices: [
            { label: '일에 매달린다', text: '쉴 틈은 없었지만 그만큼 벌이가 늘었다.', fx: { valis: 900, hp: -2 } },
            { label: '뒤를 이을 사람을 키운다', text: '가르치는 동안 나도 많이 배웠다.', fx: { bond: 3 } }] } }
    })
});
let scApplied = false;   // S 밖
(function applySCGates() {
    if (scApplied) return; scApplied = true;
    for (const k of Object.keys(SC_GATES)) if (!['officer', 'branch'].includes(k) || typeof SC_GATES[k] !== 'boolean') throw new Error('SC: 관문 키 · 값 오류 ' + k);
    for (const id of Object.keys(SC_DATA.events)) {
        const d = SC_DATA.events[id]; if (!SC_GATES[d.gate]) continue;
        const D = p3n1Copy(d.ev); if (EVENTS.some(x => x.id === D.id)) throw new Error('SC: 사건 중복 ' + D.id);
        EVENTS.push(D); EVENT_AREA[D.id] = d.area.slice();
    }
    // 'member' 조건 사건(전쟁유희 · 방임 · 서포터 원정 등)은 간부 · 단장도 단원으로 친다. 관문이 꺼지면 역할이 'member' 밖으로 바뀌지 않으므로 건드리지 않는다.
    if (SC_GATES.officer) for (const e of EVENTS) {
        const c = e && e.cond; if (c && Array.isArray(c.familiaRole) && c.familiaRole.includes('member')) for (const r of SC_DATA.memberRoles) if (!c.familiaRole.includes(r)) c.familiaRole.push(r);
        for (const ch of (e && Array.isArray(e.choices) ? e.choices : [])) { const cc = ch && ch.cond; if (cc && Array.isArray(cc.familiaRole) && cc.familiaRole.includes('member')) for (const r of SC_DATA.memberRoles) if (!cc.familiaRole.includes(r)) cc.familiaRole.push(r); }
    }
})();
function scGradeEntries() {   // #14 문구별 출처 표(TEXT_SOURCE_GRADES.events)에 6개 사건을 더한다 — S14-3 은 소스에 적힌 사건 id 전부(관문과 무관)를 요구한다. 표시는 사건이 나올 때만
    const o = {};
    for (const id of Object.keys(SC_DATA.events)) o[id] = ['original', id.includes('branch') ? '직업 특별 갈래(게임 구성)' : '파밀리아 간부 · 단장(게임 고유 규칙 — 역할 · 승급 조건 · 수치 모두 게임 구성, 원작 확정 표기 없음)'];
    return o;
}
// QA1(ChatGPT SC18 1차 3항): 간부 · 단장 소속 기록이 '정상 승급'으로만 생겼는지 보는 순수 검사(상태를 읽기만 함, 난수 0). 문제 목록을 돌려준다(빈 배열 = 정상).
//   조건: 팔나 받은 소속 · roleAt 이 입단 나이 이상 · 닫힌 소속이면 탈퇴 나이 이하 · scCareer 이력에 같은 파밀리아 · 같은 나이의 승급 기록 · 단장은 그 전 간부 기록 · 대형 파밀리아 단장 아님.
//   test_runner · measure_runner 의 roleErrors 가 이 함수로 판정한다(member · protected 는 기존 규칙 그대로).
function scRoleProblems(s, m) {
    const out = [], r = m && m.role;
    if (r !== 'officer' && r !== 'captain') return r === 'member' || r === 'protected' ? out : ['unknown_role:' + r];
    if (!(m.falnaAt != null || m.falnaAlreadyHeld)) out.push('no_falna');
    if (!Number.isFinite(m.roleAt)) out.push('no_roleAt'); else { if (m.roleAt < m.joinedAt) out.push('roleAt_before_join'); if (m.leftAt != null && m.roleAt > m.leftAt) out.push('roleAt_after_leave'); }
    const H = (s && s.scCareer && Array.isArray(s.scCareer.history)) ? s.scCareer.history : [];
    if (!H.some(h => h.kind === r && h.familiaId === m.familiaId && h.at === m.roleAt)) out.push('no_history');
    if (r === 'captain') { if (SC_DATA.noCaptain.includes(m.familiaId)) out.push('captain_in_big'); if (!H.some(h => h.kind === 'officer' && h.familiaId === m.familiaId && Number.isFinite(m.roleAt) && h.at <= m.roleAt)) out.push('captain_without_officer'); }
    return out;
}
function scState() { if (!S.scCareer) S.scCareer = { offer: null, offAsked: [], capAsked: [], branch: null, brAsked: [], history: [] }; return S.scCareer; }
function scFlag(f, on) { if (on) w3b4AddFlag(f); else w3b4DelFlag(f); }
function scHasDev(id) { return Array.isArray(S.devAbilities) && S.devAbilities.some(r => r && r.id === id); }
function scBranchOk(job) {
    const here = S.location && S.location.regionId, v = Number(S.valis) || 0;
    if (job === 'blacksmith') return !!(S.familia && S.familia.id === 'hephaestus');   // 바벨 매장에서 헤파이스토스 단원 작품을 판다(원작 2권, 시설 표 babel_shop) — 출품 장인이 되는 길은 게임 구성
    if (job === 'healer') return scHasDev('mixing') || (Number(S.bond) || 0) >= 50;
    if (job === 'guild_staff') return here === 'orario';
    if (job === 'merchant') return v >= 10000;
    if (job === 'waitstaff') return here === 'orario' && v >= 5000;
    return false;
}
function scOfficerYearly(st) {
    const m = S.familia ? openMembershipOf(S) : null;
    const yes = S.flags.includes('sc_off_yes') || S.flags.includes('sc_cap_yes'), no = S.flags.includes('sc_off_no') || S.flags.includes('sc_cap_no');
    if (yes || no) {
        const O = st.offer;
        if (O && m && m.id === O.mid) {
            if (yes && ((O.kind === 'officer' && m.role === 'member') || (O.kind === 'captain' && m.role === 'officer'))) { m.role = O.kind; m.roleAt = S.age; st.history.push({ kind: O.kind, familiaId: m.familiaId, at: S.age }); }
            (O.kind === 'officer' ? st.offAsked : st.capAsked).push(O.mid);
        }
        st.offer = null; for (const f of ['sc_off_yes', 'sc_off_no', 'sc_cap_yes', 'sc_cap_no', 'sc_off_ready', 'sc_cap_ready']) w3b4DelFlag(f);
    }
    if (st.offer && (!m || m.id !== st.offer.mid || S.job !== 'adventurer')) { st.offer = null; w3b4DelFlag('sc_off_ready'); w3b4DelFlag('sc_cap_ready'); }   // 소속이 닫혔거나 직업이 바뀌면 제안은 사라진다
    const role = m ? m.role : null, adv = S.job === 'adventurer';
    scFlag('sc_officer', !!m && adv && (role === 'officer' || role === 'captain'));
    if (st.offer || !m || !adv || deriveFalnaState(S) !== 'active') return;
    const lv = Number(S.level) || 0, A = SC_DATA.officer, B = SC_DATA.captain;
    if (role === 'member' && lv >= A.minLevel && S.age >= A.minAge && S.age - m.joinedAt >= A.minYears && (Number(S.bond) || 0) >= A.minBond && !st.offAsked.includes(m.id)) { st.offer = { kind: 'officer', mid: m.id, at: S.age }; w3b4AddFlag('sc_off_ready'); }
    else if (role === 'officer' && lv >= B.minLevel && S.age - (m.roleAt ?? S.age) >= B.minOfficerYears && !SC_DATA.noCaptain.includes(m.familiaId) && !st.capAsked.includes(m.id)) { st.offer = { kind: 'captain', mid: m.id, at: S.age }; w3b4AddFlag('sc_cap_ready'); }
}
function scBranchYearly(st) {
    const job = S.job, D = SC_DATA.branches[job], key = job + '@' + S.jobSince;
    if (S.flags.includes('sc_br_yes') || S.flags.includes('sc_br_no')) {
        const O = st.brOffer;
        if (O && O.key === key && S.flags.includes('sc_br_yes') && D) { st.branch = { id: D.id, job, since: S.jobSince, at: S.age }; st.history.push({ kind: 'branch', id: D.id, job, at: S.age }); }
        if (O) st.brAsked.push(O.key);
        st.brOffer = null; for (const f of ['sc_br_yes', 'sc_br_no', 'sc_br_ready']) w3b4DelFlag(f);
    }
    if (st.branch && (st.branch.job !== job || st.branch.since !== S.jobSince)) { const h = st.history.find(x => x.kind === 'branch' && x.id === st.branch.id && x.at === st.branch.at && x.endedAt == null); if (h) h.endedAt = S.age; st.branch = null; }   // 전직하면 갈래는 끝난다
    if (st.brOffer && st.brOffer.key !== key) { st.brOffer = null; w3b4DelFlag('sc_br_ready'); }
    scFlag('sc_branch', !!st.branch);
    if (st.branch || st.brOffer || !D || !Number.isFinite(S.jobSince) || st.brAsked.includes(key)) return;
    const R = S.b4JobRank, N = W3B4_DATA.rankNames[job];
    if (!R || !N || R.job !== job || R.since !== S.jobSince || R.rank !== N.length - 1 || S.age - S.jobSince < SC_DATA.branchMinYears || !scBranchOk(job)) return;
    st.brOffer = { key, id: D.id, at: S.age }; w3b4AddFlag('sc_br_ready');
}
function scYearly() {   // 해마다 1번(w3b4Yearly 직후 — 승진 기록을 먼저 갱신). 난수 0
    if (!SC_GATES.officer && !SC_GATES.branch) return;
    try { if (!S || !Array.isArray(S.flags)) return; const st = scState(); if (SC_GATES.officer) scOfficerYearly(st); if (SC_GATES.branch) scBranchYearly(st); } catch (_) {}
}
function scEventText(e) {
    const d = SC_DATA.events[e.id]; if (!d) return e.text;
    const fl = S.familia ? S.familia.label : '파밀리아', st = S.scCareer || {};
    if (d.text === 'officer_offer') return `${fl}에서 지낸 시간이 쌓이자, 주신이 간부를 맡아 달라고 했다.`;
    if (d.text === 'captain_offer') return `간부로 일해 온 모습을 지켜본 주신이 ${fl}의 단장을 맡아 달라고 했다.`;
    if (d.text === 'duty') { const r = SC_DATA.roleNames[currentFamiliaRole()] || '간부'; return `${r}${josa(r, '으로로')}서 신참 단원들의 훈련을 맡았다.`; }
    if (d.text === 'lead') { const r = SC_DATA.roleNames[currentFamiliaRole()] || '간부'; return `${r}${josa(r, '으로로')}서 파밀리아 원정의 한 부대를 이끌게 되었다.`; }
    const B = SC_DATA.branches[S.job];
    if (d.text === 'branch_offer' && B) return `${JOB_LABELS[S.job] || S.job} 일을 한 지 ${S.age - S.jobSince}년, '${B.name}'의 길을 걸어 보지 않겠느냐는 제안을 받았다.`;
    if (d.text === 'branch_work' && st.branch) { const b = Object.values(SC_DATA.branches).find(x => x.id === st.branch.id); return b ? `${b.name}${josa(b.name, '으로로')}서 ${b.work}` : e.text; }
    return e.text;
}
function scSummaryLines(s) {   // 생애 요약 · 끝 화면(관문 켜짐에서 상태가 있을 때만)
    const out = [];
    try {
        const roles = (s.familiaHistory || []).filter(m => m && (m.role === 'officer' || m.role === 'captain')).map(m => `${m.label || m.familiaId} ${SC_DATA.roleNames[m.role]}(${m.roleAt ?? '?'}세~)`);
        if (roles.length) out.push('파밀리아 역할: ' + roles.join(' · '));
        const br = (s.scCareer && s.scCareer.history || []).filter(h => h.kind === 'branch').map(h => { const b = Object.values(SC_DATA.branches).find(x => x.id === h.id); return `${b ? b.name : h.id}(${h.at}세~${h.endedAt != null ? h.endedAt + '세' : ''})`; });
        if (br.length) out.push('특별 진로: ' + br.join(' · '));
    } catch (_) {}
    return out;
}
{   // 기존 함수 감싸기(파일 중간 줄을 바꾸지 않기 위해). 관문이 모두 꺼지면 감싸지 않는다 → 호출 · 문구 그대로.
    if (SC_GATES.officer || SC_GATES.branch) {
        const y0 = w3b4Yearly, t0 = b4EventText, s0 = b4SummaryLines;
        w3b4Yearly = function () { const r = y0.apply(this, arguments); scYearly(); return r; };
        b4EventText = function (e) { return e && SC_DATA.events[e.id] ? scEventText(e) : t0.apply(this, arguments); };
        b4SummaryLines = function (s) { return s0.apply(this, arguments).concat(scSummaryLines(s)); };
    }
}

// ── U2 상태 패널(2026-12-12, 표시 전용 · 화면 개편안 r1 §4.1 · §5, 루카 결정 카드 "U1~U4 차례로 진행") ──────────────
// 진행 화면 왼쪽 열에 인물 기록 · 스테이터스 시트 · 상태 막대 · 가족 · 소지품을 그린다. S 를 읽기만 하고 쓰지 않으며 난수를 쓰지 않는다.
// 기존 #stats · #abil · #familia · #relations · #inventory 는 그대로 채워진다(시험 · 자동 진행이 읽는 글). 패널이 그려지면 CSS 가 #abil · #familia ·
// #relations · #inventory 를 화면에서만 숨긴다(.u2-on). 소지품 칩은 #inventory 글을 나눠 만든다(아이템 함수를 다시 부르지 않음).
// 휴대폰(< 900px): 상태 표 아래 탭 2개(기록 / 스테이터스 · 인물). 탭은 화면 표시만 바꾸고, 선택지(#choices)는 어느 탭에서도 보인다.
// 표기: 능력치 5종 · 랭크 I~S · 0~999 는 원작 확정, SS · SSS(1000 이상)는 게임 규칙(기존 rankOf). 양피지 시트 모양은 게임 고유 디자인.
let u2Tab = 'log';
function u2El(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; }
function u2Ensure() {
    const side = document.querySelector('#screen-play .play-side'), grid = document.querySelector('#screen-play .play-grid');
    if (!side || !grid) return null;
    let panel = document.getElementById('u2-panel');
    if (!panel) {
        const tabs = u2El('div', 'u2-tabs'); tabs.id = 'u2-tabs'; tabs.setAttribute('role', 'tablist');
        for (const [k, t] of [['log', '기록'], ['status', '스테이터스 · 인물']]) {
            const b = u2El('button', 'u2-tab', t); b.type = 'button'; b.setAttribute('role', 'tab'); (b.dataset || (b.dataset = {})).tab = k;
            b.addEventListener('click', () => { u2Tab = k; u2ApplyTab(); });
            tabs.appendChild(b);
        }
        const stats = document.getElementById('stats');
        if (stats && stats.parentNode === side) stats.insertAdjacentElement('afterend', tabs); else side.insertBefore(tabs, side.firstChild);
        panel = u2El('div', 'u2-panel'); panel.id = 'u2-panel';
        tabs.insertAdjacentElement('afterend', panel);
        side.classList.add('u2-on');
        u2ApplyTab();
    }
    return panel;
}
function u2ApplyTab() {
    const grid = document.querySelector('#screen-play .play-grid'); if (!grid) return;
    (grid.dataset || (grid.dataset = {})).tab = u2Tab;
    document.querySelectorAll('#u2-tabs .u2-tab').forEach(b => { const on = b.dataset.tab === u2Tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
}
function u2Card(title, sub) {
    const c = u2El('div', 'u2-card'); const h = u2El('div', 'u2-card-h', title);
    if (sub) h.appendChild(u2El('em', '', sub));
    c.appendChild(h); const bd = u2El('div', 'u2-card-b'); c.appendChild(bd); return [c, bd];
}
function u2Row(box, k, v, cls) { const r = u2El('div', 'u2-kv'); r.appendChild(u2El('span', 'k', k)); const vv = u2El('span', 'v' + (cls ? ' ' + cls : ''), v); r.appendChild(vv); box.appendChild(r); return vv; }
function u2Meter(box, label, value, max, cls) {
    const m = u2El('div', 'u2-meter ' + cls); const row = u2El('div', 'u2-meter-row'); row.appendChild(u2El('span', '', label));
    row.appendChild(u2El('b', '', max ? `${value} / ${max}` : value)); m.appendChild(row);
    const bar = u2El('div', 'u2-bar'); const fill = u2El('i'); const pct = max ? value / max * 100 : Math.max(0, Math.min(100, Number(value) || 0));
    fill.style.width = Math.max(0, Math.min(100, pct)).toFixed(1) + '%'; bar.appendChild(fill); m.appendChild(bar); box.appendChild(m);
}
function u2RenderPanel() {
    try {
        if (typeof document === 'undefined' || !S) return;
        const panel = u2Ensure(); if (!panel) return;
        panel.innerHTML = '';
        // 1) 인물 기록
        const physical = S.phase + 2 <= S.age ? `실제 ${S.age}세 · 체감 ${S.phase}세` : `${S.age}세`;
        const [pc, pb] = u2Card('인물 기록', physical);
        const head = u2El('div', 'u2-person');
        head.appendChild(u2El('div', 'u2-name', playerName || '이름 없음'));
        head.appendChild(u2El('div', 'u2-sub', `${GameCore.Lineage.raceLabel(S)} · ${S.origin && S.origin.label ? S.origin.label : regionName(S.origin && S.origin.id)} 출신`));
        pb.appendChild(head);
        u2Row(pb, '직업', `${JOB_LABELS[S.job] || S.job}${(S.aspiration && S.aspiration.kind === 'adventurer' && !hasFalna()) ? '(모험자 지망 · 팔나 전)' : ''}`);
        u2Row(pb, '소속', S.familia ? S.familia.label : '없음', S.familia ? 'u2-tag' : '');
        if (S.employer) u2Row(pb, '고용처', S.employer.label);
        u2Row(pb, '사는 곳', regionName(S.residence && S.residence.regionId));
        if (S.temperament && TEMPERAMENTS[S.temperament.id]) u2Row(pb, '기질', TEMPERAMENTS[S.temperament.id]);
        u2Row(pb, '재능', typeof ptTalentKnown === 'function' && ptTalentKnown() ? (S.talent.id === 'none' ? '무재능' : S.talent.label) : '아직 드러나지 않았다');
        panel.appendChild(pc);
        // 2) 스테이터스 시트(팔나) — 팔나 전에는 빈 시트
        const sheet = u2El('div', 'u2-sheet' + (hasFalna() ? '' : ' empty'));
        if (hasFalna()) {
            const hd = u2El('div', 'u2-sheet-h');
            const l = u2El('div'); l.appendChild(u2El('div', 'u2-sheet-t', '스테이터스')); l.appendChild(u2El('div', 'u2-lv', levelLabel())); hd.appendChild(l);
            hd.appendChild(u2El('div', 'u2-sheet-f', S.familia ? S.familia.label : '')); sheet.appendChild(hd);
            const tb = u2El('div', 'u2-abil');
            for (const [k, n] of ABIL) {
                const v = Number(S.abil && S.abil[k]) || 0, row = u2El('div', 'u2-abil-row');
                row.appendChild(u2El('span', 'n', n)); row.appendChild(u2El('span', 'r', rankOf(v))); row.appendChild(u2El('span', 'v', v));
                const bar = u2El('span', 'u2-abil-bar'); const fill = u2El('i'); fill.style.width = Math.max(0, Math.min(100, v / 10)).toFixed(1) + '%'; bar.appendChild(fill); row.appendChild(bar);   // 0~999 를 막대로(1000 이상은 가득)
                tb.appendChild(row);
            }
            sheet.appendChild(tb);
            const da = (Array.isArray(S.devAbilities) ? S.devAbilities : []).filter(r => r && r.id).map(r => `${devAbilityName(r.id)} ${r.rank || ''}`.trim());
            sheet.appendChild(u2El('div', 'u2-sheet-foot', `발전 어빌리티: ${da.length ? da.join(' · ') : '없음'}`));
        } else {
            sheet.appendChild(u2El('div', 'u2-sheet-t', '스테이터스'));
            sheet.appendChild(u2El('div', 'u2-empty-msg', (S.levelHistory || []).length ? `${levelLabel()} — 지금은 은혜가 봉인되어 있다.` : '아직 등에 은혜가 새겨지지 않았다.'));
        }
        panel.appendChild(sheet);
        // 3) 상태 막대
        const [mc, mb] = u2Card('상태');
        const cap = GameCore.Items && typeof GameCore.Items.hpCap === 'function' ? GameCore.Items.hpCap(S) : 100;
        u2Meter(mb, '체력', Math.round(S.hp), cap, 'hp');
        u2Meter(mb, '인연', S.bond, 0, 'bond');
        const vr = u2El('div', 'u2-valis'); vr.appendChild(u2El('span', '', '가진 돈')); vr.appendChild(u2El('b', '', `${S.valis} 발리스`)); mb.appendChild(vr);
        panel.appendChild(mc);
        // 4) 가족 · 관계
        const living = (S.relations || []).filter(r => r && r.alive !== false), gone = (S.relations || []).filter(r => r && r.alive === false).length;
        const [fc, fb] = u2Card('가족 · 관계', gone ? `떠난 이 ${gone}` : '');
        const lines = bondListLines({ relations: living }).slice(0, 8);
        if (lines.length) lines.forEach(t => fb.appendChild(u2El('div', 'u2-rel', t))); else fb.appendChild(u2El('div', 'u2-none', '곁에 있는 사람이 없다.'));
        if (living.length > 8) fb.appendChild(u2El('div', 'u2-none', `외 ${living.length - 8}명`));
        panel.appendChild(fc);
        // 5) 소지품(#inventory 글을 나눔)
        const [ic, ib] = u2Card('소지품');
        const inv = (document.getElementById('inventory') || {}).textContent || '';
        const items = inv.replace(/^소지품:\s*/, '').split(', ').filter(x => x && x !== '없음');
        if (items.length) items.forEach(t => ib.appendChild(u2El('span', 'u2-chip', t))); else ib.appendChild(u2El('span', 'u2-none', '없음'));
        panel.appendChild(ic);
    } catch (_) {}
    if (typeof u3RenderBar === 'function') u3RenderBar();   // U3: 기록 위 초점 칩 · 지금 있는 곳(표시 전용)
    if (typeof u4RenderBirth === 'function') u4RenderBirth();   // U4: 0세 탄생 기록 카드(표시 전용)
}

// ── U3 기록 · 결정(2026-12-13, 표시 전용 · 화면 개편안 r1 §4.1 · §5, 루카 결정 카드 "U1~U4 차례로 진행") ──────────────
// 해 묶음 · 결과 줄 들여쓰기 · 레벨업 띠 · 결정 영역 · 효과 꼬리표는 style.css(U3 묶음)만으로 그린다 — #log 의 자식(.entry)과 글, #choices 의 버튼 요소 · 순서 · 글은 그대로다.
// 여기서는 기록 위 '올해의 초점' 칩 줄과 '지금 있는 곳'만 만든다. 칩을 누르면 기존 #b2-focus 선택 상자의 값을 바꾸고 change 이벤트를 보낸다(사람이 상자에서 고른 것과 같은 경로).
// S 를 읽기만 하고 쓰지 않으며 난수를 쓰지 않는다. 선택 상자가 없으면(B2 초점 관문 꺼짐) 칩을 만들지 않는다.
function u3El(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; }
// UI-1(루카 2026-12-23 "이런 걸 알려주는 뭔가가 필요해 보이네요"): 고른 초점이 무엇을 하는지 한 줄로. 배율은 B2_DATA 값을 그대로 읽는다(표시 전용).
function u3FocusNote(sel) {
    const D = B2_DATA, once = ' 바꾸기 전까지 해마다 계속 적용됩니다.';
    if (sel.disabled) return `올해의 초점은 ${D.focusFrom}세부터 쓸 수 있습니다. 고른 쪽의 사건이 더 잘 나오게 합니다.`;
    const more = t => `${t} 나올 비중이 ${D.focusMul}배가 됩니다.${once}`;
    switch (sel.value) {
        case 'training': return more('능력치가 오를 수 있는 사건이');
        case 'work': return S && S.job === 'child' ? '아직 직업이 없어, 지금은 골라도 달라지는 것이 없습니다.' : more('지금 직업의 일과 관련된 사건이');
        case 'family': return more('가족 · 연인과 관련된 사건이');
        case 'dungeon': return more('던전 사건이');
        case 'rest': return S && ['adventurer', 'supporter'].includes(S.job) ? `던전 사건이 나올 비중이 ${D.focusRestDungeon}배로 줄어듭니다.${once}` : '던전 사건을 줄이는 초점이라, 던전에 가지 않는 지금은 달라지는 것이 없습니다.';
        default: return '자동은 아무 쪽도 밀어 주지 않습니다. 하나를 고르면 그쪽 사건이 더 잘 나옵니다.';
    }
}
function u3RenderBar() {
    try {
        if (typeof document === 'undefined' || !S) return;
        const main = document.querySelector('#screen-play .play-main'), log = document.getElementById('log');
        if (!main || !log) return;
        let bar = document.getElementById('u3-bar');
        if (!bar) { bar = u3El('div', 'u3-bar'); bar.id = 'u3-bar'; main.insertBefore(bar, log); }
        bar.innerHTML = ''; let focusNote = '';
        const sel = document.getElementById('b2-focus');
        if (sel && sel.options && sel.options.length) {
            const box = u3El('div', 'u3-focus'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', '올해의 초점');
            box.appendChild(u3El('span', 'u3-lab', '올해의 초점'));
            const seg = u3El('span', 'u3-seg');
            for (const o of [...sel.options]) {
                const c = u3El('button', 'u3-chip' + (o.value === sel.value ? ' on' : ''), o.textContent);
                c.type = 'button'; c.dataset.focus = o.value; c.disabled = !!sel.disabled; c.setAttribute('aria-pressed', o.value === sel.value ? 'true' : 'false');
                c.addEventListener('click', () => {
                    if (sel.disabled || sel.value === o.value) return;
                    sel.value = o.value; sel.dispatchEvent(new Event('change'));   // 기존 선택 상자 처리 그대로(b2FocusUi · b2FocusAge · b2FocusRefresh)
                    u3RenderBar();
                });
                seg.appendChild(c);
            }
            box.appendChild(seg); bar.appendChild(box); focusNote = u3FocusNote(sel);
        }
        const here = S.location && S.location.regionId;
        if (here) { const w = u3El('div', 'u3-where'); w.appendChild(u3El('span', 'u3-lab', '지금 있는 곳')); w.appendChild(u3El('b', '', regionName(here))); bar.appendChild(w); }
        if (focusNote) bar.appendChild(u3El('div', 'u3-note', focusNote));
        bar.style.display = bar.childNodes.length ? '' : 'none';
    } catch (_) {}
}
if (typeof document !== 'undefined') {   // 선택 상자에서 직접 바꿔도 칩이 따라가게(표시만)
    try { const sel0 = document.getElementById('b2-focus'); if (sel0) sel0.addEventListener('change', () => { if (typeof u3RenderBar === 'function') u3RenderBar(); }); } catch (_) {}
}

// U3 보강: 같은 나이가 이어지는 기록(.age 글이 바로 앞 나이 기록과 같음)에 u3-same 표시 → CSS 가 나이 글자 · 구분선을 숨겨 한 해 묶음으로 보이게 한다.
//   기록 요소 · 글 · 순서는 그대로(클래스만 더함). 기록이 바뀔 때(MutationObserver)만 새 줄을 본다. 브라우저 밖(시험 하네스)에서는 아무것도 하지 않는다.
let u3LastAge = null;
function u3MarkSameAge(nodes) {
    try {
        for (const e of nodes) {
            if (!e || e.nodeType !== 1 || !e.classList || !e.classList.contains('entry')) continue;
            const a = e.querySelector(':scope > .age');
            if (!a) continue;
            const t = a.textContent;
            if (t === u3LastAge) e.classList.add('u3-same');
            u3LastAge = t;
        }
    } catch (_) {}
}
if (typeof document !== 'undefined' && typeof MutationObserver === 'function') {
    try {
        const logBox = document.getElementById('log');
        if (logBox) new MutationObserver(list => { for (const m of list) { if (m.removedNodes && m.removedNodes.length) u3LastAge = null; u3MarkSameAge(m.addedNodes); } }).observe(logBox, { childList: true });
    } catch (_) {}
}
// ── U4 시작 · 탄생 · 끝 화면(2026-12-13, 표시 전용 · 화면 개편안 r1 §4.3~§4.5 · §5, 루카 결정 카드 "U1~U4 차례로 진행") ──────────────
// 탄생 기록 카드: 이번 생애 첫 선택 전까지 기록 위에 0세 기록에 이미 나오는 사실(이름 · 종족 · 태어난 곳 · 집안 형편 · 가족 · 자란 땅의 영향 · 재능 공개 상태)을 모아 보여 준다.
//   누르는 단계를 더하지 않는다(설계 r1 §5 의 "누르면 진행"은 자동 진행 · 같은 시드 재현을 건드리지 않으려 표시만으로 바꿈). 다시 뽑기 없음. 재능은 ptTalentKnown(B2H 공개 규칙) 그대로.
// 끝 화면: 위에 묘비 카드(이름 · 이명 · 출신 · 향년(체감) · 마지막 사유) · 핵심 4칸(최고 레벨 · 인연 · 발리스 · 삶의 결),
//   그 아래 탭(전체 · 요약 · 인생 지도 · 인연 · 기록 · 시드 · 출처 · 의견). 기본은 '전체'(지금처럼 모두 보임). 탭은 기존 칸(#result-content 등)을 숨기고 보이기만 한다 — 내용 · 순서 무변경.
// 시작 화면 2단은 style.css 만(넓은 화면에서 추모관 요약 #b1b-start 를 오른쪽 열로).
// S 를 읽기만 하고 쓰지 않으며 난수를 쓰지 않는다.
// U4 탄생 카드: 이번 생애에서 선택지를 한 번 누르기 전까지만 보인다(0~2세 기록은 선택지 없이 지나가므로 나이 대신 '첫 선택 전'으로 판단)
let u4BirthLife = null, u4BirthDone = false;
if (typeof document !== 'undefined') {
    try { const ch = document.getElementById('choices'); if (ch) ch.addEventListener('click', ev => { if (ev.target && ev.target.closest && ev.target.closest('button')) { u4BirthDone = true; const c = document.getElementById('u4-birth'); if (c) { c.style.display = 'none'; c.innerHTML = ''; } } }, true); } catch (_) {}
}
function u4El(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; }
function u4Row(box, k, v) { const r = u4El('div', 'u4-kv'); r.appendChild(u4El('span', 'k', k)); r.appendChild(u4El('span', 'v', v)); box.appendChild(r); }
function u4RenderBirth() {
    try {
        if (typeof document === 'undefined' || !S) return;
        const main = document.querySelector('#screen-play .play-main'), log = document.getElementById('log');
        if (!main || !log) return;
        let card = document.getElementById('u4-birth');
        if (!card) { card = u4El('section', 'u4-birth'); card.id = 'u4-birth'; card.setAttribute('aria-label', '탄생 기록'); main.insertBefore(card, log); }
        if (u4BirthLife !== lifeGen) { u4BirthLife = lifeGen; u4BirthDone = false; }   // 새 생애(startLife 가 lifeGen 을 올림)면 다시 보임. 화면 복제 렌더(renderStatsFromClone)는 lifeGen 을 바꾸지 않음
        if (u4BirthDone) { card.style.display = 'none'; card.innerHTML = ''; return; }
        card.style.display = ''; card.innerHTML = '';
        const h = u4El('div', 'u4-birth-h'); h.appendChild(u4El('span', 'u4-birth-t', '탄생 기록')); h.appendChild(u4El('span', 'u4-birth-n', playerName || '이름 없음')); card.appendChild(h);
        const b = u4El('div', 'u4-birth-b');
        u4Row(b, '종족', GameCore.Lineage.raceLabel(S));
        u4Row(b, '태어난 곳', S.origin && S.origin.label ? S.origin.label : regionName(S.origin && S.origin.id));
        if (typeof B2F_GATES !== 'undefined' && B2F_GATES.household && S.household && B2F_DATA.tierLabel[S.household.tier]) u4Row(b, '집안 형편', B2F_DATA.tierLabel[S.household.tier]);
        const fam = (S.relations || []).filter(r => r && r.alive !== false);
        u4Row(b, '가족', fam.length ? bondListLines({ relations: fam }).slice(0, 6).join(' · ') : '곁에 아무도 없다');
        const bias = typeof originBiasHint === 'function' ? String(originBiasHint(S.origin && S.origin.id) || '').replace(/<[^>]*>/g, '').replace(/^자란 땅의 영향:\s*/, '') : '';
        if (bias) u4Row(b, '자란 땅의 영향', bias);
        u4Row(b, '재능', typeof ptTalentKnown === 'function' && ptTalentKnown() ? (S.talent.id === 'none' ? '무재능' : S.talent.label) : '아직 드러나지 않았다');
        card.appendChild(b);
    } catch (_) {}
}
const U4_TABS = [['all', '전체', null], ['summary', '요약', ['result-content', 'b1b-heavy']], ['map', '인생 지도', ['life-map']], ['records', '인연 · 기록', ['b1b-result']], ['seed', '시드', ['b1b-seed']], ['source', '출처', ['b1b-source']], ['feedback', '의견', ['pt-feedback']]];
function u4SetTab(k) {
    try {
        const scr = document.getElementById('screen-result'); if (!scr) return;
        const t = U4_TABS.find(x => x[0] === k) || U4_TABS[0];
        scr.dataset.u4tab = t[0];
        for (const [key, , ids] of U4_TABS) if (ids) for (const id of ids) { const el = document.getElementById(id); if (el) el.classList.toggle('u4-off', t[0] !== 'all' && t[0] !== key); }
        document.querySelectorAll('#u4-tabs .u4-tab').forEach(x => { const on = x.dataset.tab === t[0]; x.classList.toggle('on', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
    } catch (_) {}
}
function u4RenderResult(s) {
    try {
        if (typeof document === 'undefined' || !s) return;
        const scr = document.getElementById('screen-result'), rc = document.getElementById('result-content');
        if (!scr || !rc) return;
        let top = document.getElementById('u4-tomb');
        if (!top) { top = u4El('section', 'u4-tomb'); top.id = 'u4-tomb'; scr.insertBefore(top, rc); }
        top.innerHTML = '';
        top.appendChild(u4El('div', 'u4-tomb-name', playerName || '이름 없음'));
        if (typeof hasAliasValue === 'function' && hasAliasValue(s.alias)) top.appendChild(u4El('div', 'u4-tomb-alias', `『${aliasText(s.alias)}』`));
        top.appendChild(u4El('div', 'u4-tomb-sub', `${s.origin && s.origin.label ? s.origin.label : ''} 출신 ${GameCore.Lineage.raceLabel(s)} · 향년 ${s.age}세${s.phase + 2 <= s.age ? ` (체감 ${s.phase}세)` : ''}`));
        top.appendChild(u4El('div', 'u4-tomb-cause', heavyCause(s.cause)));
        const keys = u4El('div', 'u4-keys');
        const lt = typeof lifeTexture === 'function' ? lifeTexture(s) : null;
        for (const [k, v] of [['최고 레벨', (s.maxLevel || 0) >= 1 ? 'Lv.' + s.maxLevel : '팔나 없음'], ['인연', s.bond], ['발리스', s.valis], ['삶의 결', lt ? lt.label : '—']]) { const c = u4El('div', 'u4-key'); c.appendChild(u4El('span', 'k', k)); c.appendChild(u4El('b', '', v)); keys.appendChild(c); }
        top.appendChild(keys);
        let tabs = document.getElementById('u4-tabs');
        if (!tabs) { tabs = u4El('div', 'u4-tabs'); tabs.id = 'u4-tabs'; tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', '일생의 끝 보기'); scr.insertBefore(tabs, rc); }
        tabs.innerHTML = '';
        for (const [key, label, ids] of U4_TABS) {
            if (ids && !ids.some(id => { const el = document.getElementById(id); return el && (el.textContent || '').trim(); })) continue;   // 내용 없는 칸은 탭을 만들지 않음
            const b = u4El('button', 'u4-tab', label); b.type = 'button'; b.dataset.tab = key; b.setAttribute('role', 'tab');
            b.addEventListener('click', () => u4SetTab(key)); tabs.appendChild(b);
        }
        u4SetTab('all');   // 새 끝 화면은 언제나 '전체'
    } catch (_) {}
}

// ── #14 ● 문구별 출처 표기(2026-12-13, 루카 카드 "둘 다(#14 먼저)", 구현률 r5 QA1 §7 가) ──
// 표시 전용: S · 난수 · 판정 · 연표 기록 불변. 사건 · 업적(결말) · 아이템 · 조직 문구마다 등급(원작 확정 / 추론 / 미확인 / 게임 고유)과 근거를 붙인다.
// 등급 규칙(새 원작 확정 없음): '원작 확정'은 고증 등록부 r8 §11 일치 항목 · C8 시설 표 · 사용자 제시 원작(U-1 · U-2 · 한국어판 스크린샷)만 옮긴다.
//   원작 일반 설정이지만 권 · 쪽이 기록되지 않은 것은 '미확인', 게임이 만든 상황 · 수치 · 일상 장면은 '게임 고유'(작성자 분류, 원작 주장 아님). 표에 없는 id 는 '미확인(등급 미조사)'.
// 화면: 기록(#log)의 사건 줄 · 업적 줄 옆에 작은 꼬리표(data-src-label 을 CSS ::after 로 그림 — 글자 내용(textContent) 불변), 끝 화면 출처 표기에 '문구별 출처' 묶음을 덧붙인다.
const TEXT_SOURCE_GRADES = Object.freeze({
    events: Object.freeze({
        market: ['original', '일상 장면'], sick: ['original', '일상 장면'], routine: ['original', '일상 장면'], love: ['original', '관계 장면'], relationship_crisis: ['original', '관계 장면'], retire: ['original', '은퇴 결정(게임 구성)'],
        join: ['unverified', '파밀리아 입단 · 신이 재능을 눈여겨봄(원작 일반 설정, 권 · 쪽 미기재)'], latejoin: ['original', '서포터 뒤 늦은 입단 경로(게임 구성)'], join_hard: ['original', '입단 문턱(확률은 게임 고유)'],
        dive1: ['unverified', '던전 상층 탐색(층 구간은 등록부 §11.6 미확인)'], expedition: ['unverified', '원정(원작 일반 설정, 권 · 쪽 미기재)'], tavern: ['unverified', '풍요의 여주인(G-20, 2차 자료 강한 지지)'], local_tavern: ['original', '오라리오 밖 동네 술집(P3/N1 C3, 게임 구성)'],
        conscript: ['unverified', '라키아 · 아레스는 사용자 제시 원작 U-1, 징집 사건은 게임 구성'], ares_mobilization: ['unverified', '아레스는 사용자 제시 원작 U-1, 동원 사건은 게임 구성'],
        minotaur: ['unverified', '상층의 미노타우로스(원작 근거 미기록)'], ritual: ['unverified', '텔스큐라(출신지 등급 2차 자료)'], xenos: ['unverified', '제노스(원작 일반 설정, 권 · 쪽 미기재)'],
        supporter_scorn: ['unverified', '서포터 멸시(원작 일반 설정, 권 · 쪽 미기재)'], wargame: ['unverified', '전쟁유희(원작 일반 설정, 권 · 쪽 미기재)'], clash: ['original', '파밀리아 항쟁(게임 구성)'],
        festival: ['unverified', '몬스터 필리아 = 괴물 축제(2차 자료 N-F1 · 사용자 판단 S-1)'], sea: ['unverified', '바다의 몬스터 · 멜렌(출신지 등급 2차 자료)'],
        elf_touch: ['unverified', '종족 성향(종족 등급 미조사)'], pallum_scorn: ['unverified', '종족 성향(종족 등급 미조사)'], amazon_duel: ['unverified', '종족 성향(종족 등급 미조사)'],
        neglect: ['original', '주신 방임(게임 구성)'], god_gone: ['unverified', '송환 → 팔나 봉인은 사용자 제시 원작 U-2, \'규칙을 어겨\'(송환 사유)는 근거 미기록'], purple_moth: ['unverified', '퍼플 모스(등록부 미조사)'],
        theology: ['original', '합격률 문구 G-25 게임 고유 · 외부인 공개 강의 청강 선발 설정도 게임 고유(루카 2026-12-23, 학구 원작 근거 아님)'], hieroglyph_unlock: ['original', '벌금 규칙 G-26 게임 고유'], gods_whim: ['unverified', '지루함에 하계로 내려온 신들(원작 일반 설정, 권 · 쪽 미기재)'],
        high_excelia: ['unverified', '위업 · 상위 엑세리아(C5-15 미확인, 3권 2차 인용)'], curse_awaken: ['original', '저주 설명 요약 G-28 게임 고유'], blacksmith_forge: ['unverified', '단야 어빌리티(발전 어빌리티 등급 검증 대기)'],
        have_child: ['original', '가족 장면'], hero_sacrifice: ['unverified', '흑룡(2차 자료 V-1 · V-2), 습격 사건은 게임 구성'], guild_advisor: ['unverified', '길드 어드바이저(2차 자료 N-G10 지지)'],
        buy_pyonkichi: ['unverified', '바벨 헤파이스토스 매장 · 말단 작품 · 염가 상자 구매는 원작 2권(사용자 제시 스크린샷, C8 시설 표), \'메탈 래빗의 모피로 만든 경갑\'은 근거 미기록'], magic_sword_crozzo: ['unverified', '마검(사용자 제시 4권: 만들 수 있으나 팔지 않음), 가격 G-24 게임 고유'],
        encounter_goliath: ['canon', '통곡의 대벽 · 골라이아스 7m(5권 154 · 158쪽, G-07 · G-08), 리빌라 위치는 미확인(G-09)'],
        buy_elemental_cloth: ['inferred', '정령의 방호포(G-01) · 13계층 살라만더 울 · 25 ~ 27계층 물의 미로도시(G-02 · G-05) · 바벨 전문점 구매(144쪽)는 일치, \'가혹한 환경을 버티기 위해\'는 용도 해석, 가격 G-06 게임 고유'], craft_drop_weapon: ['original', '보상 · 문구(S-2 사용자 판단)'],
        buy_dual_potion: ['unverified', '미아흐 파밀리아 · 푸른 약포 · 듀얼 포션 판매 · 신상품은 원작 1 · 4 · 8권(사용자 제시), \'체력과 마인드를 동시에 회복\'은 근거 미기록, 가격 G-24 게임 고유'], find_grimoire: ['unverified', '그리므와르(마도 · 신비 보유자만 작성 — 사용자 제시), 가격 G-23 게임 고유'],
        daedalus_orb: ['unverified', '다이달로스의 눈 · D 기호는 일치(G-10 · G-11), 붉은 눈알은 추론(G-12), 이블스 잔당 토벌 중 주움은 게임 고유(G-13) — 섞여 있어 보수적으로 미확인'],
        career_choice: ['original', '진로 결정(게임 구성)'], guild_counter: ['unverified', '길드 창구(G-21 · G-22, 2차 자료 지지)'], merchant_trade: ['original', '직업 장면'], farm_season: ['original', '직업 장면'], healer_shift: ['original', '직업 장면'],
        retired_days: ['original', '일상 장면'], career_pivot: ['original', '진로 장면'], jb1_work_again: ['original', '진로 장면(JB1, 게임 고유)'], family_gathering: ['original', '가족 장면'], city_disaster: ['original', '도시 화재(게임 구성)'], old_friend: ['original', '관계 장면'], mentor: ['original', '관계 장면'],
        supporter_route: ['unverified', '팔나를 받은 서포터(원작 일반 설정, 권 · 쪽 미기재)'], free_supporter_route: ['original', '직업 장면'], blacksmith_order: ['original', '직업 장면'], waitstaff_shift: ['unverified', '풍요의 여주인(G-20, 2차 자료 강한 지지)'],
        soldier_patrol: ['original', '직업 장면'], neighborhood_help: ['original', '일상 장면'], street_performance: ['original', '일상 장면'], seasonal_fair: ['original', '일상 장면'], unexpected_rain: ['original', '일상 장면'], lost_child: ['original', '일상 장면'],
        small_injury: ['original', '일상 장면'], book_discovery: ['original', '일상 장면'], charity_work: ['original', '일상 장면'], travel_offer: ['original', '일상 장면'], community_role: ['original', '일상 장면'],
        parent_wellbeing: ['original', '가족 장면'], parent_worry: ['original', '가족 장면'], sibling_visit: ['original', '가족 장면'], sibling_rivalry: ['original', '가족 장면'], child_growing: ['original', '가족 장면'], family_empty_home: ['original', '가족 장면'],
        floor_boss_upper: ['original', '의뢰 설정 G-30'], mid_floor_expedition: ['original', '의뢰 설정(G-30 과 같은 묶음)'], deep_floor_survey: ['original', '의뢰 설정 G-30'], floor_lord_hunt: ['original', '연합 토벌대 설정 G-30'], legend_clash: ['original', '규격 외 몬스터(게임 구성)'],
        temperament: ['original', '유년기 기질(게임 구성)'], falna_request: ['original', '팔나 다시 생각하기(게임 구성)'],
        b2_market: ['original', '시장 들르기(게임 구성), 판매처는 시설 표(원작 2 · 4권)'], b2_school: ['unverified', '학구(등록부 미조사)'], b2_treatment: ['original', '치료 결정(게임 구성)'], b2_borrow: ['original', '빌린 돈(게임 고유 수치)'],
        b2_hidden_legacy: ['original', '숨겨진 유산(게임 구성)'], b2_parent_past: ['original', '부모의 과거(게임 구성)'],
        w3_wargame_watch: ['unverified', '전쟁유희 중계(원작 일반 설정, 권 · 쪽 미기재)'], w3_wargame_support: ['unverified', '전쟁유희(원작 일반 설정, 권 · 쪽 미기재)'],
        w3_guild_register: ['unverified', '길드 등록(2차 자료 N-G6 지지)'], w3_magic_stone: ['unverified', '마석 환전(2차 자료 N-G5 지지)'], w3_guild_quest: ['unverified', '길드 게시판 의뢰(2차 자료 N-G11 지지)'],
        w3_denatus_news: ['unverified', '신회 · 이명(C5-16 미확인, 4권 2차 인용)'],
        b4_companion_dive: ['original', '동기 · 동료(원작 인물 아님)'], b4_companion_work: ['original', '동기 · 동료(원작 인물 아님)'], b4_companion_news: ['original', '동기 · 동료(원작 인물 아님)'], b4_promotion: ['original', '직급 · 승진(게임 고유)'],
        b4_monster_festival: ['unverified', '괴물제(2차 자료 N-F1 · 사용자 판단 S-1)'], b4_city_rumor: ['original', '이름 없는 소문(원작 인물 아님)'], b4_city_upheaval: ['original', '도시 몬스터 소동(게임 고유)'],
        ...scGradeEntries(), ...pt3eGradeEntries(),   // #18 특별 진로 사건 6개(모두 게임 고유) · PT3-E 학구 사건 6개
        w15_irregular: ['original', '이레귤러 · 신참 대처 미숙(W15 2단계 게임 고유 규칙 — 루카 2026-12-17, 원작 근거 없음)'], pt3h_upper_irregular: ['original', '상층 이레귤러 해결 의뢰(PT3-H, 루카 2026-12-23 요청 · 게임 고유 규칙, 원작 근거 없음)'],   // 2026-12-17 W15 2단계: S14-3 은 소스의 사건 id 전부를 요구(관문과 무관)
    }),
    endings: Object.freeze({
        minotaur: ['unverified', '상층의 미노타우로스(원작 근거 미기록)'], rakia_army: ['unverified', '라키아는 사용자 제시 원작 U-1, 징집군 결말은 게임 구성'], goliath: ['original', '골라이아스 · 17계층은 원작(G-07 · G-08), 도전 · 반파 · 도주 결말 줄거리는 게임 구성'],
        melen_fisher: ['original', '결말 줄거리 G-29'], deep_floor: ['unverified', '심층 이레귤러(등록부 §11.6 미확인)'], telskyura_ritual: ['original', '결말 줄거리 G-29'], xenos_friend: ['original', '결말 줄거리 G-29'],
        hero: ['unverified', '대종루 = 그랜드 벨의 음향(5권 376쪽, G-14 수정 뒤), \'최후의 영웅\'은 미확인(G-15)']
    }),
    items: Object.freeze({
        pyonkichi: ['unverified', '깡총이 Mk.II 는 원작 2권(사용자 제시), 메탈 래빗 모피 · 생존력 설명은 근거 미기록, 라벨 Mk-2 표기는 확인 대기'], magic_sword: ['unverified', '마검(사용자 제시 4권)'], salamander_wool: ['unverified', '바벨 구매(사용자 제시), 헬 하운드 화염은 미확인(§11.6)'],
        undine_cloth: ['canon', '정령의 방호포 · 수속성 내성(G-01 · G-02, 문구 G-03 수정 뒤)'], dual_potion: ['unverified', '미아흐 파밀리아의 신상품 듀얼 포션은 원작 4 · 8권(사용자 제시), 체력 · 마인드 동시 회복은 근거 미기록'], custom_weapon: ['original', '드롭 아이템 무장(게임 구성)'],
        grimoire: ['unverified', '그리므와르(마도 · 신비 보유자만 작성 — 사용자 제시)']
    }),
    organizations: Object.freeze({ hostess: ['unverified', 'G-20(2차 자료 강한 지지)'], guild: ['unverified', 'G-21 · G-22(2차 자료 강한 지지)'] })
});
function textSourceOf(kind, id) {
    const t = TEXT_SOURCE_GRADES[kind], g = t && id != null && Object.prototype.hasOwnProperty.call(t, id) ? t[id] : null;
    if (!g) return { grade: 'unverified', label: SOURCE_GRADE_LABELS.unverified, basis: '등급 미조사(문구 표에 없음)' };
    return { grade: g[0], label: SOURCE_GRADE_LABELS[g[0]], basis: g[1] };
}
function s14Tag(el, src) {
    try {
        if (!el || !src || typeof el.setAttribute !== 'function') return;
        el.setAttribute('data-src', src.grade); el.setAttribute('data-src-label', src.label); el.setAttribute('title', `출처: ${src.label} — ${src.basis}`);
        if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'nearest' });   // 꼬리표 자리(오른쪽 여백)로 줄이 늘 수 있어 say 와 같은 방식으로 다시 보이게 한다
    } catch (_) {}
}
function s14LastEntry() {
    try { const log = document.getElementById('log'); const kids = log && log.children; return kids && kids.length ? kids[kids.length - 1] : null; } catch (_) { return null; }
}
// say 를 감싼다(파일 끝에서 전역 이름만 바꿈 — 원래 say 가 먼저 그대로 실행되고, 그 뒤 방금 붙은 기록 줄에 속성만 단다).
if (typeof say === 'function' && !say.__s14) {
    const s14BaseSay = say;
    say = function (text, cls = '', age) {
        const r = s14BaseSay(text, cls, age);
        try {
            const c = String(cls || '');
            // 팔나 수여 줄(noteFamiliaJoined)은 입단 사건 안에서 나와 currentEventId 가 있으므로 일반 사건 분기보다 먼저 본다(S14 QA1 수정 1).
            if (/\bevent\b/.test(c) && typeof text === 'string' && /팔나를 받았다/.test(text)) s14Tag(s14LastEntry(), { grade: 'unverified', label: SOURCE_GRADE_LABELS.unverified, basis: '팔나 수여(팔나 규칙 C-5, 항목별 등급은 고증 등록부)' });
            else if (/\bevent\b/.test(c) && S && S.currentEventId) s14Tag(s14LastEntry(), textSourceOf('events', S.currentEventId)); else if (/\blevelup\b/.test(c) && typeof text === 'string' && /승화/.test(text)) s14Tag(s14LastEntry(), { grade: 'unverified', label: SOURCE_GRADE_LABELS.unverified, basis: '사건 밖 랭크업 줄(위업 → 승화, 팔나 규칙 · 항목별 등급은 고증 등록부)' });   // PT3 활성화 때 사건 밖 랭크업 줄이 꼬리표 없이 남던 것(S14-9) — 표시 전용
            else if (/\bevent\b/.test(c) && S && S.origin && typeof text === 'string' && text.indexOf('<b>' + S.origin.label + '</b>에서') === 0) {   // 출생 줄: 출신지 등급(B1b SOURCE_GRADES) + 종족은 미조사
                const g = sourceGradeOf('origins', S.origin.id); s14Tag(s14LastEntry(), { grade: g.grade, label: g.label, basis: `출신지 ${g.basis} · 종족은 등급 미조사` });
            }
            else if (/\bresult\b/.test(c) && typeof text === 'string' && text.indexOf('일생의 업적을 달성했다: ') === 0) {
                const label = text.slice('일생의 업적을 달성했다: '.length), e = (gachaData.endings || []).find(x => x.label === label);
                if (e) s14Tag(s14LastEntry(), textSourceOf('endings', e.id));
            }
        } catch (_) {}
        return r;
    };
    say.__s14 = true;
}
// 후속 화면(sayDomOnly, 연표에 남지 않는 화면 줄)도 원래 사건의 등급을 단다.
if (typeof sayDomOnly === 'function' && !sayDomOnly.__s14) {
    const s14BaseDom = sayDomOnly;
    sayDomOnly = function (text, cls = '') {
        const r = s14BaseDom(text, cls);
        try { const p = S && S.pendingFollowup; if (/\bevent\b/.test(String(cls || '')) && p && p.sourceEventId) s14Tag(s14LastEntry(), textSourceOf('events', p.sourceEventId)); } catch (_) {}
        return r;
    };
    sayDomOnly.__s14 = true;
}
function s14ResultLines(s) {
    try {
        if (!s) return [];
        const out = [], line = (what, name, src) => out.push(`${what} · ${b1bText(name, 40)} — ${src.label}(${b1bText(src.basis, 70)})`);
        for (const m of (Array.isArray(s.milestones) ? s.milestones : [])) { if (!m || !m.id) continue; line('업적', m.label || m.id, textSourceOf('endings', m.id)); }
        for (const id of (Array.isArray(s.items) ? s.items : [])) { const def = (gachaData.items || []).find(x => x.id === id); line('소지품', def ? def.label : id, textSourceOf('items', id)); }
        const ids = Object.keys(s.eventCounts || {}).filter(id => s.eventCounts[id] > 0);
        const by = { canon: [], inferred: [], unverified: [], original: [] };
        for (const id of ids) { const src = textSourceOf('events', id); (by[src.grade] || by.unverified).push([id, src]); }
        if (ids.length) out.push(`겪은 사건 ${ids.length}종 — 원작 확정 ${by.canon.length} · 추론 ${by.inferred.length} · 미확인 ${by.unverified.length} · 게임 고유 ${by.original.length}`);
        for (const g of ['canon', 'inferred', 'unverified']) for (const [id, src] of by[g]) {
            const ev = (typeof EVENTS !== 'undefined' && Array.isArray(EVENTS)) ? EVENTS.find(x => x && x.id === id) : null;
            line('사건', ev && typeof ev.text === 'string' ? ev.text.split(/[.!?。]/)[0] : id, src);
        }
        return out;
    } catch (_) { return []; }
}
if (typeof renderB1bSources === 'function' && !renderB1bSources.__s14) {
    const s14BaseSources = renderB1bSources;
    renderB1bSources = function (s) {
        const r = s14BaseSources(s);
        try {
            const box = document.getElementById('b1b-source'), lines = s14ResultLines(s);
            if (box && lines.length) { box.appendChild(b1bEl('div', 'b1b-head', '문구별 출처 — 업적 · 소지품 · 겪은 사건')); box.appendChild(b1bListEl('b1b-list s14-list', lines.join('\n'))); }
        } catch (_) {}
        return r;
    };
    renderB1bSources.__s14 = true;
}

// ── W-4 마법 · 스킬 개별 목록(세계관 W7 재능 ◐ → ● 후보, 설계 docs/f1d4a/D-W4_MAGIC_SKILL_REQUEST_r1.md 권장안 A, 2026-12-15) ──
// 무엇: 팔나를 받은 생애의 스테이터스에 마법(최대 3칸) · 스킬 이름을 적는다. 재능(S.talent) · 그리므와르(magic_user) · 저주 각성(cursed) · 늦은 발현(S.talentAwaken)에서
//   lineageSeed 해시로 정한다(주 난수 0). 효과는 새로 만들지 않는다 — 힘 · 성장 편향 · 입단 가산은 기존 재능 · 아이템 · 사건 효과 그대로(능력치 5종 · 레벨업 공식 · 위업 불변).
//   lifeDigest 입력(나이 · 레벨 · 직업 · 소속 · hp · 발리스 · 인연 · 전투력 · 사인 · 사건)에 닿지 않는다. S 에는 관문 켜짐에서만 S.w4Known(이미 기록한 항목 id)이 생긴다.
// 표기: 마법 · 스킬 이름과 설명은 모두 게임 고유(원작 인물의 마법 · 스킬 이름을 쓰지 않음 — 원작 인물 원칙 2026-12-11). 예외: 재능 '동경일도(리아리스 프레제)'는 기존 재능 이름 그대로.
//   '마법 슬롯은 최대 3개'는 원작 일반 설정으로 알려져 있으나 권 · 쪽 근거 미제출 → 미확인. '마법 · 스킬은 팔나(스테이터스)에 새겨진다'는 기존 재능 설명과 같은 추론.
const W4_GATES = { list: true };
const W4_DATA = Object.freeze({
    magicSlots: 3,
    magic: Object.freeze({
        basic: Object.freeze([
            { id: 'm_flame', name: '화염 포격', kind: '공격', desc: '긴 영창 끝에 불덩이를 날려 보내는 포격 마법' },
            { id: 'm_frost', name: '얼음 창', kind: '공격', desc: '공기 중의 물기를 얼려 창으로 던지는 마법' },
            { id: 'm_thunder', name: '뇌격', kind: '공격', desc: '하늘에서 번개를 끌어내리는 광역 마법' },
            { id: 'm_heal', name: '치유의 빛', kind: '회복', desc: '상처를 감싸 아물게 하는 회복 마법' },
            { id: 'm_wind', name: '바람 장벽', kind: '방어', desc: '몸 주위에 바람 벽을 둘러 화살과 파편을 흘려보내는 마법' },
            { id: 'm_bind', name: '대지 속박', kind: '속박', desc: '땅에서 돌덩굴을 솟게 해 적의 발을 묶는 마법' },
        ]),
        chantless: Object.freeze([
            { id: 'm_flash', name: '섬광 연사', kind: '공격 · 무영창', desc: '영창 없이 빛줄기를 잇달아 쏘는 속사 마법' },
            { id: 'm_ember', name: '불티 사격', kind: '공격 · 무영창', desc: '영창 없이 손끝에서 작은 불꽃을 튕겨 내는 마법' },
        ]),
        curse: Object.freeze([
            { id: 'c_wither', name: '쇠약의 낙인', kind: '저주', desc: '닿은 상대의 힘을 서서히 빼앗는 저주' },
            { id: 'c_noheal', name: '아물지 않는 상처', kind: '저주', desc: '보통의 회복 마법으로는 낫지 않는 상처를 남기는 저주' },
            { id: 'c_shadow', name: '그림자 결박', kind: '저주', desc: '상대의 그림자를 붙잡아 움직임을 묶는 저주' },
        ]),
    }),
    skill: Object.freeze({
        rare: Object.freeze([
            { id: 's_rally', name: '역경 돌파', desc: '궁지에 몰릴수록 몸놀림이 날카로워진다' },
            { id: 's_guard', name: '수호의 맹세', desc: '등 뒤의 동료를 지킬 때 버티는 힘이 커진다' },
            { id: 's_eye', name: '사냥꾼의 눈', desc: '몬스터의 약한 곳이 눈에 먼저 들어온다' },
            { id: 's_will', name: '불굴', desc: '쓰러질 법한 상처에서도 한 번은 다시 일어선다' },
        ]),
        liaris: Object.freeze({ id: 's_liaris', name: '동경일도(리아리스 프레제)', desc: '마음에 품은 뜻이 꺾이지 않는 한 성장이 빨라진다(기존 재능 설명)' }),
    }),
});
function w4Hash(tag) { return GameCore.Lineage.fnv(2166136261, JSON.stringify(['w4', tag, S && S.lineageSeed])) >>> 0; }
function w4Pick(list, tag, used) { const free = list.filter(x => !used.includes(x.id)); return free.length ? free[w4Hash(tag) % free.length] : null; }
function w4HadFalna(s) { return !!(s && ((Array.isArray(s.flags) && s.flags.includes('falna')) || (s.levelHistory || []).some(r => r && r.kind === 'falna'))); }
function w4Entries(s) {   // 읽기만(S 불변 · 난수 0). 팔나 전이면 빈 목록. 같은 생애(lineageSeed)면 언제 불러도 같은 이름
    const out = { magic: [], skill: [] };
    try {
        if (!s || !w4HadFalna(s)) return out;
        const used = [], M = W4_DATA.magic, t = s.talent && s.talent.id, fl = Array.isArray(s.flags) ? s.flags : [];
        const add = (list, tag, src) => { if (out.magic.length >= W4_DATA.magicSlots) return; const m = w4Pick(list, tag, used); if (m) { used.push(m.id); out.magic.push(Object.assign({ src }, m)); } };
        if (t === 'basic_magic') add(M.basic, 'talent', '타고난 재능');
        if (t === 'chantless') add(M.chantless, 'talent', '타고난 재능');
        if (t === 'curse') add(M.curse, 'talent', '타고난 재능');
        if (s.talentAwaken && s.talentAwaken.id === 'basic_magic') add(M.basic, 'awaken', `${s.talentAwaken.age}세 늦은 발현`);
        if (fl.includes('magic_user') && !(s.talentAwaken && s.talentAwaken.id)) add(M.basic, 'grimoire', '마도서');
        if (fl.includes('cursed')) add(M.curse, 'cursed', '저주 각성');
        if (t === 'rare_skill') { const k = w4Pick(W4_DATA.skill.rare, 'skill', []); if (k) out.skill.push(Object.assign({ src: '타고난 재능' }, k)); }
        if (t === 'liaris') out.skill.push(Object.assign({ src: '타고난 재능' }, W4_DATA.skill.liaris));
    } catch (_) {}
    return out;
}
function w4Yearly() {   // 해마다 1번(scYearly 직후). 새로 새겨진 마법 · 스킬을 기록 줄로 한 번만 알린다. 난수 0
    if (!W4_GATES.list) return;
    try {
        if (!S || !w4HadFalna(S)) return;
        const e = w4Entries(S), known = Array.isArray(S.w4Known) ? S.w4Known : [];
        const fresh = e.magic.map(x => ['마법', x]).concat(e.skill.map(x => ['스킬', x])).filter(([, x]) => !known.includes(x.id));
        if (!fresh.length) return;
        S.w4Known = known.concat(fresh.map(([, x]) => x.id));
        say(`스테이터스에 새 ${fresh.map(([k, x]) => `${k} <b>【${x.name}】</b>`).join(' · ')}${josa(fresh[fresh.length - 1][1].name, '이가')} 새겨졌다. <small>(${fresh.map(([, x]) => x.desc).join(' / ')})</small>`, 'trait', S.age);
    } catch (_) {}
}
function w4SummaryLines(s) {   // 생애 요약 · 끝 화면(관문 켜짐 · 항목이 있을 때만)
    const e = w4Entries(s), out = [];
    if (e.magic.length) out.push('마법: ' + e.magic.map(x => `【${x.name}】(${x.kind}, ${x.src})`).join(' · '));
    if (e.skill.length) out.push('스킬: ' + e.skill.map(x => `【${x.name}】(${x.src})`).join(' · '));
    return out;
}
function w4SheetFoot(s) {   // 스테이터스 시트 아래 줄(마법 슬롯 3칸 · 스킬)
    const e = w4Entries(s), slots = [];
    for (let i = 0; i < W4_DATA.magicSlots; i++) slots.push(e.magic[i] ? `【${e.magic[i].name}】` : '—');
    return [`마법 슬롯: ${slots.join(' ')}`, `스킬: ${e.skill.length ? e.skill.map(x => `【${x.name}】`).join(' ') : '없음'}`];
}
{   // 기존 함수 감싸기(파일 중간 줄을 바꾸지 않기 위해). 관문이 꺼지면 감싸지 않는다 → 호출 · 문구 · 화면 그대로.
    if (W4_GATES.list) {
        const y0 = w3b4Yearly, s0 = b4SummaryLines, p0 = u2RenderPanel;
        w3b4Yearly = function () { const r = y0.apply(this, arguments); w4Yearly(); return r; };
        b4SummaryLines = function (s) { return s0.apply(this, arguments).concat(w4SummaryLines(s)); };
        u2RenderPanel = function () {
            const r = p0.apply(this, arguments);
            try {
                if (typeof document === 'undefined' || !S) return r;
                const sheet = document.querySelector('#u2-panel .u2-sheet:not(.empty)'); if (!sheet) return r;
                for (const line of w4SheetFoot(S)) { const d = document.createElement('div'); d.className = 'u2-sheet-foot w4-foot'; d.textContent = line; sheet.appendChild(d); }
            } catch (_) {}
            return r;
        };
    }
}

// ── #15 무거운 장면 빼기(참고 #15 ◐ → ● 후보, 설계 docs/f1d4a/D-HS15_SCENE_SKIP_r1.md 권장안, 2026-12-16) ──
// 무엇: 시작 화면에서 "무거운 장면 빼기"를 고른 생애는 아래 사건이 그해 추첨 후보에서 빠진다(사건 풀 변경 = 결과가 바뀌는 기능).
//   기존 B1b-3 "요약해 보기"(글만 바꿈, 결과 불변)는 그대로 두고 따로 고른다. 둘 다 기본 꺼짐.
//   빼는 자리: nextYear 추첨 후보 filter 에서 조건 스냅숏을 만든 직후(같은 줄에 덧붙임 — 줄 번호 · 다른 시험의 치환 문자열 그대로). 추첨 1번 · 난수 소비 수는 같다(후보 목록만 짧아짐).
//   사망 · 은퇴 · 도피 · 부상 판정 규칙, 능력치 · 레벨업 · 위업, 팔나 · 소속 · 직업 · 가족 · 연애 상태 모델은 바꾸지 않는다(그 사건이 안 일어날 뿐).
// 생애 단위: 환생하기를 누를 때 확인란을 읽어 그 생애에만 적용(b1bPrepareBirth 와 같은 방식). 시뮬레이터 · 시험 하네스(startLife 직접)는 바뀌지 않는다.
//   선택 값 · 뺀 사건 기록은 S 밖(hs15Gen · hs15Seen) — lifeDigest 입력에 섞지 않는다.
// 분류(게임 고유 규칙, 원작 설정 아님): 전쟁 · 강제 전투(conscript · ares_mobilization · ritual) / 동의 없는 신체 접촉(elf_touch) / 방임(neglect) / 극한 절망(curse_awaken).
//   흑룡 습격(hero_sacrifice)은 영웅 달성의 유일한 길이라 기본 분류에서 뺐다(요약해 보기로 글만 줄일 수 있음) — 넣을지는 활성화 때 결정(D-HS15 §3 D15-1).
const HS15_GATES = { skip: true };   // 2026-12-16 루카 결정 카드 '권장대로 켜기(6종, 흑룡 제외)' — ChatGPT 1차 통과 뒤. 확인란 기본 꺼짐이라 기준선 3d82f63 그대로(측정 hsg)
const HS15_KEY = 'danmachi.heavySkip';
const HS15_DATA = Object.freeze({
    groups: Object.freeze([
        Object.freeze({ id: 'war', label: '전쟁 · 강제 전투', events: Object.freeze(['conscript', 'ares_mobilization', 'ritual']) }),
        Object.freeze({ id: 'violation', label: '동의 없는 신체 접촉', events: Object.freeze(['elf_touch']) }),
        Object.freeze({ id: 'neglect', label: '방임', events: Object.freeze(['neglect']) }),
        Object.freeze({ id: 'despair', label: '극한의 절망', events: Object.freeze(['curse_awaken']) }),
    ]),
});
const HS15_IDS = Object.freeze(HS15_DATA.groups.reduce((a, g) => a.concat(g.events), []));
let hs15Memory = null, hs15Gen = -1, hs15Seen = { gen: -1, ids: [] };
function hs15Stored() { if (hs15Memory !== null) return hs15Memory; try { return typeof localStorage !== 'undefined' && localStorage.getItem(HS15_KEY) === '1'; } catch (_) { return false; } }
function hs15SetStored(on) { hs15Memory = !!on; try { if (typeof localStorage !== 'undefined') { if (on) localStorage.setItem(HS15_KEY, '1'); else localStorage.removeItem(HS15_KEY); } } catch (_) {} return hs15Memory; }
function hs15Prepare() { hs15Gen = HS15_GATES.skip && hs15Stored() ? lifeGen + 1 : -1; return hs15Gen !== -1; }   // 환생하기 처리기에서만(startLife 가 lifeGen 을 1 올리기 전)
function hs15Active() { return HS15_GATES.skip && hs15Gen === lifeGen; }
function hs15Skip(e, snap) {   // nextYear 후보 filter 에서만(조건 스냅숏을 만든 직후). 목록 사건이면 뺀다. 꺼짐 = 언제나 false. S · 난수 0
    if (!HS15_GATES.skip) return false;
    try {
        if (!e || !hs15Active() || !HS15_IDS.includes(e.id)) return false;
        if (match(snap, e) && visibleChoices(e).length > 0) {   // 기록(안내용)은 그해 실제 후보가 될 수 있었던 사건만 — 판정 함수는 읽기만(filter 와 같은 순서)
            if (hs15Seen.gen !== lifeGen) hs15Seen = { gen: lifeGen, ids: [] };
            if (!hs15Seen.ids.includes(e.id)) hs15Seen.ids.push(e.id);
        }
        return true;
    } catch (_) { return false; }
}
function hs15SkippedThisLife() { return hs15Seen.gen === lifeGen ? hs15Seen.ids.slice() : []; }
function hs15Groups(ids) { return HS15_DATA.groups.filter(g => g.events.some(id => ids.includes(id))).map(g => g.label); }
{   // 관문이 꺼지면 확인란 · 처리기 · 감싸기 모두 만들지 않는다 → 화면 · 호출 그대로.
    if (HS15_GATES.skip) {
        try {
            const soft = typeof document !== 'undefined' ? $('heavy-soft') : null, row = soft && soft.closest ? soft.closest('.opt-row') : null;
            if (row && row.parentNode && typeof document.createElement === 'function') {
                const tip = '징집 · 강제 전투 · 동의 없는 신체 접촉 · 방임 · 극한의 절망 사건이 이번 생애에 일어나지 않습니다. 사건이 빠지므로 삶의 흐름과 결과가 달라집니다(흑룡 습격처럼 빼지 않는 사건은 "요약해 보기"로 글만 줄일 수 있습니다).';
                const r = document.createElement('div'); r.className = 'opt-row hs15-row';
                const lab = document.createElement('label'); lab.className = 'auto';
                const box = document.createElement('input'); box.type = 'checkbox'; box.id = 'heavy-skip'; box.checked = hs15Stored();
                lab.appendChild(box); lab.appendChild(document.createTextNode(' 무거운 장면 빼기'));
                const h = document.createElement('span'); h.className = 'help'; h.tabIndex = 0; h.setAttribute('role', 'note'); h.setAttribute('aria-label', tip); h.setAttribute('data-tip', tip); h.textContent = '?';
                r.appendChild(lab); r.appendChild(h);
                row.parentNode.insertBefore(r, row.nextSibling);
                box.addEventListener('change', () => { box.checked = hs15SetStored(!!box.checked); });
            }
        } catch (_) {}
        const n0 = renderHeavyNotice, sd0 = renderB1bSeed, pb0 = b1bPrepareBirth;
        b1bPrepareBirth = function () { const r = pb0.apply(this, arguments); hs15Prepare(); return r; };   // 환생하기 처리기 안(startLife 는 1.5초 뒤) — 처리기를 새로 달지 않고 기존 호출에 붙인다
        renderHeavyNotice = function () {
            const r = n0.apply(this, arguments);
            try {
                const box = $('b1b-heavy'); if (!box || !hs15Active()) return r;
                const ids = hs15SkippedThisLife();
                box.appendChild(b1bEl('div', 'b1b-note hs15-note', ids.length
                    ? `이번 생애는 "무거운 장면 빼기"를 골라 ${hs15Groups(ids).join(' · ')} 사건이 일어나지 않았습니다(사건 ${ids.length}종). 그만큼 삶의 흐름이 달라졌을 수 있습니다.`
                    : '이번 생애는 "무거운 장면 빼기"를 골랐습니다(이번에는 빠진 사건이 없었습니다).'));
            } catch (_) {}
            return r;
        };
        renderB1bSeed = function () {
            const r = sd0.apply(this, arguments);
            try { const box = $('b1b-seed'); if (box && hs15Active() && b1bLifeSeed() != null) box.appendChild(b1bEl('div', 'b1b-note hs15-note', '이 생애는 "무거운 장면 빼기"를 켜고 살았습니다. 같은 생애를 다시 보려면 같은 설정으로 시작하세요.')); } catch (_) {}
            return r;
        };
    }
}

// ── W14 성별(세계관 W14 ○ → ● 후보, 설계 docs/f1d4a/D-W14_GENDER_REQUEST_r1.md 권장안 전부 — 2026-12-16 루카 결정 카드) ──
// 무엇: 출생 때 주인공 성별(S.gender: 'female' | 'male', 제노스는 null)을 정하고, 연인 · 자녀 성별을 기록해 화면 · 기록에만 보여 준다(1단계 = 표시 · 기록).
//   정하는 법: 출생 직후 파생 시드(S.lineageSeed — 출신 · 종족 · 재능 · 가족 구성의 해시)로 50 : 50. 게임 난수열(페이지 난수 함수)을 부르지 않는다 → 생애 결과 · 난수열 불변이 목표.
//   아마조네스는 항상 여성 = 게임 기존 규칙(종족 설명 · 부모 규칙과 같음. 원작 근거 권 · 쪽이 확보되기 전까지 이 등급으로 표시). 제노스는 성별을 두지 않는다(게임 고유 규칙).
//   연인 성별: 언제나 이성(2026-12-24 루카 요청 — 시작 화면의 고르는 칸을 없앰). 주인공에게 성별이 없는 제노스만 파생 시드 50 : 50. 자녀 성별: 파생 시드 50 : 50.
//     '상관없음 · 동성'은 그 전에 모은 플레이 기록을 원래 값대로 재연할 때만 쓴다(w14SetPref, 화면에서는 부르지 않음).
//   무작위 이름(이름 칸을 비운 경우)은 성별 목록에서 다시 고른다(이름 표 게임 고유, 원작 인물 이름 없음). 직접 쓴 이름은 그대로.
//   사건 조건 · 확률 · 수치, 팔나 · 능력치 · 레벨업, 사망 · 은퇴 판정, 소속 · 직업 · 가족 · 연애 상태 전이는 바꾸지 않는다(성별은 그 어디에도 조건으로 쓰지 않는다).
//   lifeDigest 입력(test_runner.js 나이 · 레벨 · 직업 · 소속 · hp · 발리스 · 인연 · 힘 · 사인 · 사건)에 들어가지 않는다. 비율 50 : 50 은 게임 고유 규칙.
// 연결: 출생 직후 b2hInit 를 감싸 그 뒤에 w14Init(줄 번호 · 다른 시험 치환 문자열 그대로). 연인 · 자녀는 GameCore.Relations 생성 함수를 감싼다. 관문이 꺼지면 아무것도 만들지 않는다.
const W14_GATES = { gender: true };   // 2026-12-17 루카 결정 카드 '지금 켜기(병합은 따로)' — ChatGPT 1차 통과 뒤. 켬 · 끔 결과 동일이라 기준선 3d82f63 유지
const W14_PREF_KEY = 'danmachi.partnerGender';
const W14_DATA = Object.freeze({
    label: Object.freeze({ female: '여성', male: '남성' }),
    child: Object.freeze({ female: '딸', male: '아들' }),
    prefs: Object.freeze([['any', '상관없음'], ['opposite', '이성'], ['same', '동성']]),
    names: Object.freeze({   // PT_NAMES 30개를 성별로 나눈 것(게임 고유)
        female: Object.freeze(['리나', '에르나', '세라', '미라', '아냐', '엘리', '니나', '유나', '클로에', '릴라', '에마', '시엘', '로제', '마야', '실비아']),
        male: Object.freeze(['알렌', '카일', '노아', '루크', '테오', '레온', '단테', '오린', '하이스', '바르트', '로이', '펠릭스', '도란', '케이', '에반']),
    }),
});
const W14_PARTNER = 'opposite';
let w14PrefMemory = null, w14LifePref = { gen: -1, pref: W14_PARTNER };
function w14CleanPref(v) { return W14_DATA.prefs.some(p => p[0] === v) ? v : W14_PARTNER; }
function w14StoredPref() { return w14PrefMemory !== null ? w14PrefMemory : W14_PARTNER; }
function w14SetPref(v) { w14PrefMemory = w14CleanPref(v); return w14PrefMemory; }   // 옛 기록 재연 전용(저장하지 않음)
function w14Prepare() { w14LifePref = { gen: lifeGen + 1, pref: W14_GATES.gender ? w14StoredPref() : W14_PARTNER }; return w14LifePref.pref; }   // 환생하기 처리기에서만(startLife 가 lifeGen 을 1 올리기 전)
function w14PrefNow() { return w14LifePref.gen === lifeGen ? w14LifePref.pref : W14_PARTNER; }   // 시뮬레이터 · 시험 하네스(startLife 직접)도 이성
function w14Hash(tag) {   // FNV 의 낮은 비트는 입력 글자의 낮은 비트와 선형이라 섞기(murmur3 fmix32)를 한 번 더 한다
    let h = GameCore.Lineage.fnv((Number(S && S.lineageSeed) >>> 0), 'w14:' + tag) >>> 0;
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16;
    return h >>> 0;
}
function w14Pick(tag) { return w14Hash(tag) % 2 === 0 ? 'female' : 'male'; }
function w14GenderFor(s) {   // 출생 때 한 번. 난수 0
    const race = s && s.race && s.race.id;
    if (race === 'xenos') return null;
    if (race === 'amazon') return 'female';
    return w14Pick('self');
}
function w14Label(g) { return W14_DATA.label[g] || ''; }
function w14Init() {   // 출생 직후(lineageSeed 확정 뒤). 관문 꺼짐 = 아무것도 안 함
    if (!W14_GATES.gender) return false;
    try {
        if (!S || S.gender !== undefined) return false;
        S.gender = w14GenderFor(S);
        if (!S.gender) return true;
        say(`<b>${W14_DATA.child[S.gender]}</b>${josa(W14_DATA.child[S.gender], '으로로')} 태어났다.`, 'result', 0);
        if (typeof ptNameRandom !== 'undefined' && ptNameRandom) {
            const list = W14_DATA.names[S.gender];
            playerName = list[w14Hash('name:' + S.gender) % list.length];
        }
        return true;
    } catch (_) { return false; }
}
function w14PartnerGender(rel) {
    const own = S && S.gender, pref = w14PrefNow();
    if (own && pref === 'same') return own;
    if (own && pref === 'opposite') return own === 'female' ? 'male' : 'female';
    return w14Pick('partner:' + (rel && rel.id));
}
function w14Tag(s) { const g = s && s.gender; return g ? w14Label(g) : ''; }
{   // 관문이 꺼지면 감싸기를 만들지 않는다 → 화면 · 호출 그대로.
    if (W14_GATES.gender) {
        try { if (typeof localStorage !== 'undefined') localStorage.removeItem(W14_PREF_KEY); } catch (_) {}   // 예전에 고른 값은 쓰지 않으므로 지운다
        const pb0 = b1bPrepareBirth, hi0 = b2hInit, rp0 = GameCore.Relations.createRomanticPartner, ch0 = GameCore.Relations.createChild;
        const bl0 = bondListLines, u2p0 = u2RenderPanel, u4r0 = u4RenderResult;
        b1bPrepareBirth = function () { const r = pb0.apply(this, arguments); w14Prepare(); return r; };   // 환생하기 처리기 안 — 처리기를 새로 달지 않는다
        b2hInit = function () { const r = hi0.apply(this, arguments); w14Init(); return r; };   // startLife 의 가족 · 재능 초기화 줄(lineageSeed 확정 뒤)
        GameCore.Relations.createRomanticPartner = function (s) {
            const rel = rp0.apply(this, arguments);
            try { if (rel && s === S) rel.gender = w14PartnerGender(rel); } catch (_) {}
            return rel;
        };
        GameCore.Relations.createChild = function (s) {
            const rel = ch0.apply(this, arguments);
            try { if (rel && s === S) { rel.gender = w14Pick('child:' + rel.id); rel.name = W14_DATA.child[rel.gender]; } } catch (_) {}
            return rel;
        };
        bondListLines = function (s) {   // 연인 줄에 성별 표시(자녀는 이름이 딸 · 아들). 성별 기록이 없는 관계 · 옛 기록은 그대로
            try {
                const rel = Array.isArray(s && s.relations) ? s.relations : null;
                if (rel && rel.some(r => r && r.gender && r.subType === 'romance_candidate')) s = Object.assign({}, s, { relations: rel.map(r => r && r.gender && r.subType === 'romance_candidate' ? Object.assign({}, r, { name: `${r.name || '연인'} · ${w14Label(r.gender)}` }) : r) });
            } catch (_) {}
            return bl0.call(this, s);
        };
        u2RenderPanel = function () {
            const r = u2p0.apply(this, arguments);
            try { const t = w14Tag(S), sub = t && typeof document !== 'undefined' ? document.querySelector('#u2-panel .u2-sub') : null; if (sub && !sub.dataset.w14) { sub.textContent = `${t} · ${sub.textContent}`; sub.dataset.w14 = '1'; } } catch (_) {}
            return r;
        };
        u4RenderResult = function (s) {
            const r = u4r0.apply(this, arguments);
            try { const t = w14Tag(s), sub = t && typeof document !== 'undefined' ? document.querySelector('#u4-tomb .u4-tomb-sub') : null; if (sub && !sub.dataset.w14) { sub.textContent = `${t} · ${sub.textContent}`; sub.dataset.w14 = '1'; } } catch (_) {}
            return r;
        };
    }
}

// ── W15 던전 사망 양상 · 생명표 1단계(세계관 W15 ○ → ● 후보, 설계 docs/f1d4a/D-W15_LIFE_TABLE_REQUEST_r1.md W15-1 ~ W15-3) ──
// 무엇: 생애가 끝날 때 사망 기록(분류 · 장소 · 나이 · 몸의 나이 · 최고 레벨 · 모험 경력)을 계산해 결과 화면 '사망 · 생명표' 칸에 보이고,
//   사망 양상 문장 한 줄(게임 고유 문장, 원작 인용 없음)과 게임 내 모의 통계 생명표(W15_LIFE_TABLE)를 함께 보여 준다(1단계 = 기록 · 표시).
//   S 쓰기 0 · 난수 0 · S.cause 불변 → lifeDigest · 난수열 불변이 목표. 사망 판정(사건 즉사 · 체력 · 노화 · 천수)은 바꾸지 않는다(2단계 = 별도 요청서 · 사전 승인).
//   던전 분류는 마지막 사건이 던전 사건(EVENT_AREA 'dungeon' 또는 조건 dungeonReach · canEnterDungeon)일 때만 붙는다 → 비모험자에게 던전 문구가 나오지 않는다.
//   장소(상층 · 중층 · 하층 · 심층)는 사건 문구에 적힌 층을 옮긴 게임 고유 분류다. 생명표 수치는 모두 '게임 고유 통계(모의 결과)'이며 원작 통계가 아니다.
// 연결: endLife 를 감싸 시작 때 S.currentEventId(사망 사건, endLife 가 지우기 전)를 읽어 두고, 결과 화면 그리기(u4RenderResult)를 감싸 기록 · 칸을 만든다. 관문이 꺼지면 아무것도 감싸지 않는다.
const W15_GATES = { record: true, narrative: true, table: true, hazard: true };   // 2026-12-18 활성화(루카 카드 "1·2단계 함께 켜고 기준선 갱신", ChatGPT QA1 1차 통과 뒤). 이전: 2026-12-17 관문 끈 채 제출(LT-1 루카 카드 '1단계 먼저'). record · narrative · table 은 켬 · 끔 결과 동일이 목표. hazard 는 2단계(결과 변경, 사전 승인 — D-W15B r2)
const W15_PLACE = Object.freeze({   // 사건 → 장소(게임 고유 분류. 사건 문구에 적힌 층 기준)
    dive1: 'upper', minotaur: 'upper', purple_moth: 'upper', floor_boss_upper: 'upper', guild_advisor: 'upper', pt3h_upper_irregular: 'upper',
    encounter_goliath: 'middle', mid_floor_expedition: 'middle', buy_elemental_cloth: 'middle',
    deep_floor_survey: 'lower', expedition: 'deep', daedalus_orb: 'knossos',
});
const W15_CAT = Object.freeze({   // 던전 밖 사건 → 분류(게임 고유)
    ritual: 'ritual', hero_sacrifice: 'dragon', clash: 'conflict', wargame: 'conflict', gods_whim: 'conflict', b4_city_upheaval: 'conflict',
    sea: 'sea', sick: 'illness', conscript: 'war',
});
const W15_LABEL = Object.freeze({
    cat: Object.freeze({ dungeon: '던전', ritual: '텔스큐라 의식', dragon: '흑룡 습격', conflict: '지상 분쟁', sea: '바다', illness: '질병', war: '전쟁', accident: '사고 · 부상', natural: '천수', frail: '노쇠' }),
    place: Object.freeze({ upper: '던전 상층', middle: '던전 중층', lower: '던전 하층', deep: '던전 심층', knossos: '인조미궁 부근', dungeon: '던전(층 기록 없음)', surface: '지상', sea: '바다', telskyura: '텔스큐라' }),
    group: Object.freeze({ adventurer: '모험자로 산 사람', falna: '팔나를 받았지만 모험자는 아니었던 사람', none: '팔나 없이 산 사람' }),
});
let w15PendingEv = { gen: -1, id: null }, w15Last = null;
function w15EverAdventurer(s) {
    if (s && s.job === 'adventurer') return true;
    return Array.isArray(s && s.logHistory) && s.logHistory.some(h => h && h.type === 'job' && /^직업이 모험자\(으\)로 바뀌었다\.$/.test(h.text || ''));
}
function w15Group(s) {
    if (w15EverAdventurer(s)) return 'adventurer';
    const fa = Array.isArray(s && s.levelHistory) && s.levelHistory.some(h => h && h.kind === 'falna');
    return fa ? 'falna' : 'none';
}
function w15IsDungeonEvent(id) {
    if (!id) return false;
    const area = (typeof EVENT_AREA !== 'undefined' && EVENT_AREA[id]) || [];
    if (area[0] === 'dungeon') return true;
    if (area[0] === 'surface' || area[0] === 'surface_ref') return id === 'buy_elemental_cloth';   // 실패 문구가 중층 · 하층 환경 피해(구매 사건은 지상)
    const e = EVENTS.find(x => x && x.id === id), c = (e && e.cond) || {};
    return c.dungeonReach === true || c.canEnterDungeon === true;
}
function w15DeathRecord(s, evId) {   // 순수 함수: S 읽기만, 난수 0
    if (!s) return null;
    const cause = typeof s.cause === 'string' ? s.cause : '';
    const fa = ((Array.isArray(s.levelHistory) ? s.levelHistory : []).find(h => h && h.kind === 'falna') || {}).age;
    const rec = { kind: 'event', cat: 'accident', place: 'surface', age: s.age, phase: s.phase, maxLevel: s.maxLevel || 0, career: Number.isFinite(fa) ? Math.max(0, s.age - fa) : null, group: w15Group(s), deep: Number.isSafeInteger(s.deepestFloor) ? s.deepestFloor : 0, evId: evId || null };
    if (!evId) {
        if (/^긴 생을 마치고/.test(cause)) { rec.kind = 'natural'; rec.cat = 'natural'; }
        else { rec.kind = 'frail'; rec.cat = 'frail'; }
        return rec;
    }
    if (w15IsDungeonEvent(evId)) { rec.cat = 'dungeon'; rec.place = W15_PLACE[evId] || 'dungeon'; }
    else { rec.cat = W15_CAT[evId] || 'accident'; rec.place = evId === 'sea' ? 'sea' : evId === 'ritual' ? 'telskyura' : 'surface'; }
    return rec;
}
function w15Narrative(rec) {   // 게임 고유 문장(원작 인용 없음). 무거운 장면 빼기가 켜져 있으면 사건 사망은 자세한 문장을 쓰지 않는다
    if (!rec) return '';
    const lifeNote = rec.phase + 2 <= rec.age ? ` 실제 나이 ${rec.age}세, 몸의 나이 ${rec.phase}세였다.` : '';
    if (rec.kind === 'natural') return `천수를 다했다.${lifeNote}`;
    if (rec.kind === 'frail') return `오랜 피로와 노쇠가 겹쳐 몸이 먼저 멈췄다.${lifeNote}`;
    try { if (typeof heavySoftOn === 'function' && heavySoftOn()) return '마지막 순간의 자세한 이야기는 줄였습니다.'; } catch (_) {}
    const where = W15_LABEL.place[rec.place] || '지상';
    if (rec.cat === 'dungeon') {
        const c = rec.career;
        const tail = c == null ? '' : c <= 2 ? ` 팔나를 받은 지 ${c}년, 아직 던전이 낯설던 때였다.` : ` ${c}년을 모험자로 지낸 끝이었다.`;
        const irr = W15_GATES.hazard && W15_IRREGULAR.includes(rec.evId) ? ' 예상하지 못한 이레귤러였다.' : '';   // 2단계(hazard)에서만
        return `마지막 상처는 ${where}에서 입었다.${irr}${tail}`;
    }
    if (rec.cat === 'ritual') return '마지막 순간은 텔스큐라의 의식에서 찾아왔다.';
    if (rec.cat === 'dragon') return '마지막 순간은 흑룡이 오라리오를 덮친 날 찾아왔다.';
    if (rec.cat === 'sea') return '마지막 상처는 바다에서 입었다.';
    if (rec.cat === 'illness') return '앓던 병이 끝내 낫지 않았다.';
    if (rec.cat === 'war') return '마지막 상처는 전쟁터에서 입었다.';
    if (rec.cat === 'conflict') return '마지막 상처는 지상의 다툼 속에서 입었다.';
    return '뜻밖의 상처가 끝이 되었다.';
}
// 생명표 자료(게임 고유 통계, 모의 결과): 생성 도구 logs/v178_w15/tools/make_life_table.js, 입력 = 관문 켠 측정 사본의 12,000생애(physical · 4시드 × 3,000).
// d = 실제 나이별 사망 수(0 ~ 120세는 1년 단위, 그 위는 10년 단위 열쇠 'b130' 등), e = 같은 열쇠의 천수 · 노쇠가 아닌 사망 수.
const W15_TABLE_DATA = Object.freeze({"base":"기준 c895218 + W15 1 · 2단계 켬(활성화 판), physical · 시드 20261104 · 777 · 314159 · 8675309 × 3,000생애","lives":12000,"groups":{"adventurer":{"n":2176,"d":{"14":10,"15":11,"16":11,"17":20,"18":26,"19":41,"20":21,"21":19,"22":19,"23":27,"24":11,"25":19,"26":20,"27":15,"28":18,"29":21,"30":15,"31":20,"32":27,"33":17,"34":13,"35":12,"36":9,"37":16,"38":7,"39":10,"40":16,"41":2,"42":8,"43":4,"44":9,"45":4,"46":3,"47":9,"48":2,"49":6,"50":2,"51":5,"52":6,"53":6,"54":7,"55":3,"56":5,"57":3,"58":10,"60":3,"61":4,"62":6,"63":4,"64":2,"66":5,"68":9,"69":10,"70":16,"71":23,"72":34,"73":23,"74":23,"75":31,"76":45,"77":39,"78":54,"79":57,"80":64,"81":54,"82":50,"83":56,"84":50,"85":47,"86":45,"87":37,"88":38,"89":43,"90":34,"91":28,"92":36,"93":30,"94":28,"95":14,"96":23,"97":28,"98":19,"99":20,"100":20,"101":18,"102":12,"103":17,"104":15,"105":15,"106":8,"107":13,"108":5,"109":11,"110":6,"111":9,"112":11,"113":8,"114":6,"115":3,"116":3,"117":2,"118":5,"119":4,"120":8,"b120":34,"b130":27,"b140":24,"b150":12,"b160":12,"b170":7,"b180":9,"b190":4,"b200":6,"b210":2,"b220":15,"b230":8,"b240":4,"b250":13,"b260":6,"b270":6,"b280":8,"b290":4,"b300":5,"b310":5,"b320":8,"b330":2,"b340":5,"b350":4,"b360":7,"b370":2,"b380":1,"b390":5,"b400":6,"b410":4,"b420":2,"b440":1,"b450":1,"b470":2,"b480":3,"b490":2,"b500":2,"b510":2,"b530":2,"b540":3,"b550":2,"b560":1,"b570":1,"b580":1},"e":{"14":10,"15":11,"16":11,"17":20,"18":26,"19":41,"20":21,"21":19,"22":19,"23":27,"24":11,"25":19,"26":20,"27":15,"28":18,"29":21,"30":15,"31":20,"32":27,"33":17,"34":13,"35":12,"36":9,"37":16,"38":7,"39":10,"40":16,"41":2,"42":8,"43":4,"44":9,"45":4,"46":3,"47":9,"48":2,"49":6,"50":2,"51":5,"52":6,"53":6,"54":7,"55":3,"56":5,"57":3,"58":10,"60":3,"61":4,"62":6,"63":4,"64":2,"66":5,"68":2,"69":1,"70":1,"71":5,"72":6,"73":2,"74":3,"75":2,"76":4,"77":2,"78":1,"79":1,"80":2,"81":1,"82":2,"83":1,"84":2,"85":1,"90":1,"91":1,"94":1,"96":1,"97":1,"101":1,"104":1,"105":2}},"falna":{"n":4101,"d":{"14":2,"15":5,"16":3,"17":4,"18":4,"19":3,"20":2,"21":2,"22":1,"29":1,"30":1,"31":1,"35":1,"36":1,"45":1,"46":1,"57":1,"60":2,"66":1,"67":2,"72":5,"73":19,"74":57,"75":147,"76":217,"77":293,"78":341,"79":326,"80":364,"81":322,"82":325,"83":284,"84":227,"85":167,"86":148,"87":117,"88":82,"89":71,"90":45,"91":45,"92":34,"93":25,"94":24,"95":14,"96":13,"97":16,"98":9,"99":5,"100":1,"101":3,"102":3,"103":1,"104":3,"107":1,"109":2,"110":1,"111":1,"117":1,"b230":10,"b240":26,"b250":56,"b260":50,"b270":50,"b280":30,"b290":23,"b300":13,"b310":21,"b320":9,"b330":7,"b340":6,"b360":1,"b420":1},"e":{"14":2,"15":5,"16":3,"17":4,"18":4,"19":3,"20":2,"21":2,"22":1,"29":1,"30":1,"31":1,"35":1,"36":1,"45":1,"46":1,"57":1,"60":2,"66":1,"67":2}},"none":{"n":5723,"d":{"14":68,"15":34,"16":23,"17":12,"18":6,"19":5,"20":2,"21":1,"22":4,"64":1,"66":216,"67":413,"68":572,"69":664,"70":674,"71":628,"72":567,"73":490,"74":391,"75":276,"76":157,"77":91,"78":52,"79":21,"80":10,"81":6,"82":3,"b200":27,"b210":76,"b220":96,"b230":86,"b240":36,"b250":13,"b260":2},"e":{"14":68,"15":34,"16":23,"17":12,"18":6,"19":5,"20":2,"21":1,"22":4}}}});
function w15TableData() { return W15_TABLE_DATA; }
function w15Ages(g) {   // [[나이, 사망 수, 사건 사망 수], ...] 나이 오름차순
    const out = [];
    for (const k of Object.keys(g.d)) { const a = k[0] === 'b' ? Number(k.slice(1)) : Number(k); out.push([a, g.d[k], (g.e && g.e[k]) || 0]); }
    return out.sort((x, y) => x[0] - y[0]);
}
function w15DiedBefore(g, age) { let n = 0; for (const [a, c] of w15Ages(g)) if (a < age) n += c; return n; }   // 10년 단위 열쇠는 구간 시작 나이로 센다(근사)
const W15_BANDS = Object.freeze([[0, 14], [15, 19], [20, 29], [30, 39], [40, 49], [50, 59], [60, 69], [70, 79], [80, 99], [100, 199], [200, 9999]]);
function w15BandRows(g) {
    const A = w15Ages(g), rows = [];
    for (const [lo, hi] of W15_BANDS) {
        let lx = 0, dx = 0, ex = 0;
        for (const [a, c, e] of A) { if (a >= lo) lx += c; if (a >= lo && a <= hi) { dx += c; ex += e; } }
        rows.push({ lo, hi, lx, dx, ex, qx: lx ? dx / lx : 0 });
    }
    return rows;
}
function w15Render(s) {
    if (typeof document === 'undefined' || !W15_GATES.record) return;
    const scr = document.getElementById('screen-result'), anchor = document.getElementById('life-map');
    if (!scr) return;
    let box = document.getElementById('w15-death');
    if (!box) { box = document.createElement('div'); box.id = 'w15-death'; if (anchor && anchor.parentNode === scr) scr.insertBefore(box, anchor); else scr.appendChild(box); }
    box.innerHTML = '';
    const rec = w15Last; if (!rec) return;
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; };
    box.appendChild(el('h3', 'w15-title', '사망 기록'));
    const kv = el('div', 'w15-kv');
    const rows = [['분류', W15_LABEL.cat[rec.cat] || rec.cat], ['장소', rec.kind === 'event' ? (W15_LABEL.place[rec.place] || '지상') : '—'], ['나이', `${rec.age}세${rec.phase + 2 <= rec.age ? ` (몸의 나이 ${rec.phase}세)` : ''}`], ['최고 레벨', rec.maxLevel >= 1 ? 'Lv.' + rec.maxLevel : '팔나 없음']];
    if (rec.career != null) rows.push(['팔나 뒤 햇수', `${rec.career}년`]);
    if (rec.deep > 0) rows.push(['가장 깊이 내려간 층', `${rec.deep}층`]);
    for (const [k, v] of rows) { const r = el('div', 'w15-row'); r.appendChild(el('span', 'k', k)); r.appendChild(el('span', 'v', v)); kv.appendChild(r); }
    box.appendChild(kv);
    if (W15_GATES.narrative) { const t = w15Narrative(rec); if (t) box.appendChild(el('p', 'w15-narr', t)); }
    const T = W15_GATES.table ? w15TableData() : null, g = T && T.groups && T.groups[rec.group];
    if (g && g.n > 0) {
        const before = w15DiedBefore(g, rec.age), per = Math.round(1000 * before / g.n);
        box.appendChild(el('p', 'w15-pos', `같은 무리(${W15_LABEL.group[rec.group]}) 1,000명 중 약 ${per}명이 ${rec.age}세가 되기 전에 세상을 떠났다.`));
        const det = el('details', 'w15-table'); det.appendChild(el('summary', null, `생명표 — ${W15_LABEL.group[rec.group]} (${g.n.toLocaleString('ko-KR')}명)`));
        const tb = el('table'); const hr = el('tr'); for (const h of ['나이', '살아 있던 수(1,000명 기준)', '이 구간 사망률', '그중 사고 · 사건']) hr.appendChild(el('th', null, h)); tb.appendChild(hr);
        for (const r of w15BandRows(g)) {
            if (!r.lx) continue;
            const tr = el('tr'), last = r.hi >= 9999;
            for (const v of [last ? `${r.lo}세 이상` : `${r.lo} ~ ${r.hi}세`, Math.round(1000 * r.lx / g.n), (100 * r.qx).toFixed(1) + '%', r.dx ? Math.round(100 * r.ex / r.dx) + '%' : '—']) tr.appendChild(el('td', null, v));
            tb.appendChild(tr);
        }
        det.appendChild(tb);
        det.appendChild(el('p', 'w15-src', `출처: 게임 고유 통계 — 이 게임을 ${T.lives.toLocaleString('ko-KR')}생애 모의 실행한 결과(${T.base}). 원작의 통계가 아니며, 기준이 바뀌면 다시 만든다.`));
        box.appendChild(det);
    }
}
function w15LastRecord() { return w15Last; }   // 측정 하네스(test_runner SIM_LIFE_DUMP_W15)용 읽기
// [W15 2단계 hazard] 이레귤러 · 신참 대처 미숙(D-W15B_YOUNG_ADVENTURER_RISK_r2, 루카 2026-12-17 "대비해도 그 이상으로 위험한 사건" · "신참은 이레귤러에 미숙하게 대처해서 자주 죽는다").
//   결과가 바뀌는 변경(사망 판정 변경 = 사전 승인). 관문 W15_GATES.hazard 꺼짐이면 사건 추가 · 감싸기 모두 없음.
//   ① 새 던전 사건 w15_irregular(그 층에 있을 리 없는 강한 몬스터, 원작 인물 · 고유 명칭 없음). 모험자 · 팔나 보유자만(사건 조건).
//   ② 이레귤러 사건(W15_IRREGULAR)에서 팔나 뒤 햇수에 따른 대처 보정: 성공 확률 가감 · 실패 결과의 체력 피해 배율. 숫자는 모두 게임 고유 규칙(측정 뒤 조정 대상).
//   실패 결과(choice.chance.fail 객체 그대로)에만 배율을 건다 — 성공 결과 · 다른 사건 · 사건 밖 apply 는 그대로.
const W15_IRREGULAR = Object.freeze(['w15_irregular', 'minotaur', 'high_excelia']);
const W15_HAZARD = Object.freeze({   // 팔나 뒤 햇수 c → [성공 확률 가감, 실패 피해 배율] (게임 고유)
    steps: Object.freeze([[2, -0.2, 1.7], [4, -0.1, 1.3], [14, 0, 1], [Infinity, 0.08, 0.8]]),   // r2 측정 1회차(−0.15/×1.5 · −0.08/×1.25 · +0.05/×0.85, 가중치 12)는 신참 비율 23.7% · 모험자 천수 아닌 사망 31.75% → 조정
});
const W15_IRREGULAR_EVENT = { id: 'w15_irregular', w: 10, cool: 4, cond: { dungeonReach: true, canEnterDungeon: true, flags: ['falna'], job: ['adventurer'], age: [13, 70] }, text: '탐색하던 층에 있을 리 없는 강한 몬스터가 나타났다. 준비해 온 것보다 한 단계 위의 위험이다.', choices: [
    { label: '침착하게 퇴로를 찾는다', chance: { p: 0.55, stat: 'power', per: 0.002, ok: { text: '겨우 퇴로를 찾아 빠져나왔다.', fx: { hp: -10 } }, fail: { text: '퇴로가 막혀 큰 상처를 입었다.', fx: { hp: -45 } } } },
    { label: '맞서 싸운다', chance: { p: 0.25, stat: 'power', per: 0.002, ok: { text: '예상 밖의 적을 끝내 쓰러뜨렸다.', fx: { power: 8, feat: 1 } }, fail: { text: '준비해 온 것으로는 부족했다.', fx: { hp: -60 } } } }] };
function w15Career(s) { const h = ((s && Array.isArray(s.levelHistory)) ? s.levelHistory : []).find(x => x && x.kind === 'falna'); return h && Number.isFinite(h.age) ? Math.max(0, s.age - h.age) : null; }
function w15HazardStep(s) {
    if (!W15_GATES.hazard || !s || !W15_IRREGULAR.includes(s.currentEventId)) return null;
    const c = w15Career(s); if (c == null) return null;
    return W15_HAZARD.steps.find(x => c <= x[0]) || null;
}
function w15IsFailFx(fx) {   // 지금 사건의 실패 결과 객체인지(객체 동일성)
    const e = S && EVENTS.find(x => x && x.id === S.currentEventId);
    return !!(e && fx && (e.choices || []).some(c => c && c.chance && c.chance.fail && c.chance.fail.fx === fx));
}
const W15_TEXT_FIX = Object.freeze({ high_excelia: Object.freeze(['불가능을 가능으로 바꾸며 엄청난 위업을 달성했다!', '불가능을 가능으로 바꾸며 엄청난 위업을 달성했지만, 온몸에 깊은 상처가 남았다.']) });   // [이전 문구, 새 문구] — hazard 관문과 함께 적용
let w15HazardApplied = false;
(function applyW15Hazard() {   // 적재 시 1회(w15HazardApplied 가드). 관문 꺼지면 돌아감
    if (w15HazardApplied) return; w15HazardApplied = true;
    if (!W15_GATES.hazard) return;
    {
        const D = p3n1Copy(W15_IRREGULAR_EVENT);
        if (EVENTS.some(x => x.id === D.id)) throw new Error('W15: 사건 중복 ' + D.id);
        const i = EVENTS.findIndex(x => x.id === 'minotaur'); EVENTS.splice(i < 0 ? EVENTS.length : i + 1, 0, D); EVENT_AREA[D.id] = ['dungeon'];
        {   // W15-4(루카 카드 2026-12-18 "1·2단계 함께 켜고 기준선 갱신"): high_excelia 성공 결과는 hp −30 이라 사망할 수 있는데 문구가 "…달성했다!" 로 끝나 사인과 어긋났다(12k 38건). 문구만 고친다(효과 · 확률 그대로, 게임 문구).
            const he = EVENTS.find(x => x.id === 'high_excelia'), ok = he && he.choices && he.choices[0] && he.choices[0].chance && he.choices[0].chance.ok;
            if (!ok || ok.text !== W15_TEXT_FIX.high_excelia[0]) throw new Error('W15: high_excelia 성공 문구가 예상과 다름');
            ok.text = W15_TEXT_FIX.high_excelia[1];
        }
        const gp0 = getChoiceProbability, ap0 = apply;
        getChoiceProbability = function (chance, extraPower) {
            const p = gp0.apply(this, arguments);
            try { const st = w15HazardStep(S); if (st && st[1]) return Math.min(0.95, Math.max(0.05, p + st[1])); } catch (_) {}
            return p;
        };
        apply = function (fx) {
            try {
                const st = w15HazardStep(S);
                if (st && st[2] !== 1 && fx && typeof fx === 'object' && typeof fx.hp === 'number' && fx.hp <= -20 && w15IsFailFx(fx)) return ap0.call(this, Object.assign({}, fx, { hp: Math.round(fx.hp * st[2]) }));
            } catch (_) {}
            return ap0.apply(this, arguments);
        };
    }
})();
{   // 관문이 꺼지면 아무것도 감싸지 않는다 → 화면 · 호출 그대로.
    if (W15_GATES.record) {
        const el0 = endLife, u4r0 = u4RenderResult;
        endLife = function () {
            try { w15PendingEv = { gen: lifeGen, id: S ? (S.currentEventId ?? null) : null }; } catch (_) {}
            return el0.apply(this, arguments);
        };
        u4RenderResult = function (s) {   // endLife 가 실제로 생애를 끝낼 때만 불린다(막힌 endLife 는 여기 오지 않음)
            try { w15Last = w15DeathRecord(s, w15PendingEv.gen === lifeGen ? w15PendingEv.id : null); w15Render(s); } catch (_) { w15Last = null; }
            if (W15_GATES.table && !U4_TABS.some(t => t[0] === 'death')) U4_TABS.splice(Math.max(1, U4_TABS.length - 1), 0, ['death', '사망 · 생명표', ['w15-death']]);
            else if (!U4_TABS.some(t => t[0] === 'death')) U4_TABS.splice(Math.max(1, U4_TABS.length - 1), 0, ['death', '사망 기록', ['w15-death']]);
            return u4r0.apply(this, arguments);
        };
    }
}
// EL(2026-12-24, 루카 플레이 피드백 — 엘프의 숲 '엘리' 생애): 사는 곳과 맞지 않는 사건 글 · 쓴 돈 · 소식 속 동기를 화면에서 바로잡는다.
//   표시 전용이다: 사건 데이터 · 조건 · 가중치 · 효과 · 상태 판정 · 난수를 바꾸지 않는다(S 쓰기 0 · 난수 0). 연표 기록(logHistory)에는 화면과 같은 글이 남는다. 사인(S.cause)은 원래 글 그대로다.
//   글은 모두 게임 고유(원작 문구 아님). 도시로 보는 곳: 오라리오 · 라키아 · 멜렌 · 텔스큐라 = 원래 글 그대로 / 숲: 엘프의 숲 / 마을: 극동(게임 고유 분류) / 분류하지 않아 원래 글: 용의 계곡 부근.
//   열쇠는 events.js 의 원래 글(정확히 같은 글자)이고, 다르면 원래 글을 그대로 쓴다. 열쇠가 실제 사건 글과 맞는지는 tests/el_text_test.js 가 본다.
const EL_PLACE_OF = Object.freeze({ elven_forest: 'forest', far_east: 'village' });   // 용의 계곡 부근(unknown)은 마을이라는 근거가 부족해 넣지 않는다 = 원래 사건 글(ChatGPT 1차 수정 1)
const EL_RETIRED = '위험한 현장을 떠난 뒤의 하루는 길고 조용하다. 이제 무엇에 시간을 쓸지 스스로 정할 수 있다.';
const EL_PLACE = Object.freeze({
    forest: Object.freeze({
        market: { '시장 골목에서 모험자들의 무용담을 엿들었다.': '숲 어귀에 들른 행상에게서 모험자들의 무용담을 엿들었다.' },
        seasonal_fair: { '계절 축제가 열려 거리마다 노점과 놀이판이 들어섰다. 사람들 사이에서 오랜만에 여유를 느낄 수 있었다.': '계절 축제가 열려 숲속 공터에 노점과 놀이판이 들어섰다. 사람들 사이에서 오랜만에 여유를 느낄 수 있었다.' },
        street_performance: { '광장에서 악사와 이야기꾼들이 사람들을 모으고 있었다. 잠시 발걸음을 멈추자 하루의 피로가 가시는 듯했다.': '숲속 공터에서 악사와 이야기꾼들이 사람들을 모으고 있었다. 잠시 발걸음을 멈추자 하루의 피로가 가시는 듯했다.' },
        unexpected_rain: { '갑작스러운 폭우가 도시를 덮쳤다. 배수로가 넘치기 전에 주변을 정리해야 했다.': '갑작스러운 폭우가 숲을 덮쳤다. 개울이 넘치기 전에 주변을 정리해야 했다.', '배수로의 낙엽과 쓰레기를 치운다': '개울을 막은 낙엽과 나뭇가지를 치운다', '침수 피해를 줄이는 데 보탬이 되었다.': '집들이 물에 잠기는 것을 막는 데 보탬이 되었다.' },
        city_disaster: { '도시 외곽에서 화재가 번져 주민들이 대피하기 시작했다. 불길은 바람을 타고 주거 구역으로 향하고 있었다.': '숲 가장자리에서 불이 번져 주민들이 대피하기 시작했다. 불길은 바람을 타고 집들이 모인 곳으로 향하고 있었다.', '다치지는 않았지만 며칠 동안 도시의 피해 소식을 들어야 했다.': '다치지는 않았지만 며칠 동안 숲의 피해 소식을 들어야 했다.' },
        lost_child: { '시장 한복판에서 길을 잃고 울고 있는 아이를 발견했다. 아이는 보호자의 이름조차 제대로 말하지 못했다.': '숲길에서 길을 잃고 울고 있는 아이를 발견했다. 아이는 보호자의 이름조차 제대로 말하지 못했다.', '주변 상인들과 함께 아이를 찾는다': '이웃들과 함께 아이의 가족을 찾는다', '상인들의 협력으로 아이의 가족을 찾아냈다.': '이웃들의 도움으로 아이의 가족을 찾아냈다.' },
        charity_work: { '도시 빈민가에서 식량과 의약품을 나누는 자원봉사자를 모집하고 있었다.': '흉작을 겪은 이웃 마을에 식량과 의약품을 나눌 일손을 모으고 있었다.' }
    }),
    village: Object.freeze({
        market: { '시장 골목에서 모험자들의 무용담을 엿들었다.': '마을 장터에서 모험자들의 무용담을 엿들었다.' },
        unexpected_rain: { '갑작스러운 폭우가 도시를 덮쳤다. 배수로가 넘치기 전에 주변을 정리해야 했다.': '갑작스러운 폭우가 마을을 덮쳤다. 도랑이 넘치기 전에 주변을 정리해야 했다.', '배수로의 낙엽과 쓰레기를 치운다': '도랑을 막은 낙엽과 흙을 치운다' },
        city_disaster: { '도시 외곽에서 화재가 번져 주민들이 대피하기 시작했다. 불길은 바람을 타고 주거 구역으로 향하고 있었다.': '마을 외곽에서 불이 번져 주민들이 대피하기 시작했다. 불길은 바람을 타고 집들이 모인 곳으로 향하고 있었다.', '다치지는 않았지만 며칠 동안 도시의 피해 소식을 들어야 했다.': '다치지는 않았지만 며칠 동안 마을의 피해 소식을 들어야 했다.' },
        lost_child: { '시장 한복판에서 길을 잃고 울고 있는 아이를 발견했다. 아이는 보호자의 이름조차 제대로 말하지 못했다.': '마을 장터에서 길을 잃고 울고 있는 아이를 발견했다. 아이는 보호자의 이름조차 제대로 말하지 못했다.' },
        charity_work: { '도시 빈민가에서 식량과 의약품을 나누는 자원봉사자를 모집하고 있었다.': '흉작을 겪은 이웃 마을에 식량과 의약품을 나눌 일손을 모으고 있었다.' }
    }),
    // 오라리오 밖에서 파밀리아를 찾는 일: 오라리오까지 찾아간다고 분명히 적는다(입단 뒤 이주 여부는 기존 후속 선택이 묻는다).
    outside: Object.freeze({
        join: { '스스로 파밀리아를 찾아 나설 때가 되었다. 마법과 신체 재능이 있는 종족은 신들이 먼저 눈여겨본다.': '스스로 파밀리아를 찾아 나설 때가 되었다. 신들의 파밀리아는 대부분 오라리오에 모여 있어, 받아 줄 신을 만나려면 길을 떠나야 한다.', '파밀리아의 문을 두드리고 다닌다': '오라리오까지 찾아가 파밀리아의 문을 두드린다', '파밀리아의 문을 두드리고 다녔다.': '먼 길을 걸어 오라리오에 닿아, 파밀리아의 문을 두드리고 다녔다.', '모험자들 곁에서 서포터 일을 구한다': '고향에 남아, 지나는 모험자들의 짐을 나르는 서포터 일을 구한다' },
        join_hard: { '팔나를 받으려 파밀리아를 찾아다니지만, 특별한 재능이 없어 보이면 문전박대를 당하기 쉽다.': '팔나를 받으려면 파밀리아가 모인 오라리오까지 찾아가야 한다. 특별한 재능이 없어 보이면 문전박대를 당하기 쉽다.', '끈질기게 문을 두드린다': '오라리오까지 찾아가 끈질기게 문을 두드린다', '끈질기게 문을 두드렸다.': '먼 길을 걸어 오라리오에 닿아, 끈질기게 문을 두드렸다.', '모험자들 곁에서 서포터 일을 구한다': '고향에 남아, 지나는 모험자들의 짐을 나르는 서포터 일을 구한다' },
        latejoin: { '오랜 서포터 생활 끝에 받아 주겠다는 신이 나타났다.': '오랜 서포터 생활 끝에, 어느 신에게서 받아 주겠다는 전갈이 왔다.' },
        career_choice: { '모험자 파밀리아에 들어간다': '오라리오까지 찾아가 모험자 파밀리아의 문을 두드린다', '모험자 파밀리아의 문을 두드렸다.': '먼 길을 걸어 오라리오에 닿아, 모험자 파밀리아의 문을 두드렸다.' }
    }),
    // 고향을 떠나 사는 파밀리아 단원이 부모를 찾아뵐 때: 주신에게 허락을 얻고 다녀온다(언제나 허락 · 결과 그대로).
    awayMember: Object.freeze({
        parent_wellbeing: { '직접 찾아뵙고 곁에서 돌본다': '주신에게 허락을 얻어, 고향에 다녀오며 곁에서 돌본다', '오랜만에 함께 식탁에 앉았다. 말수는 적어도 마음이 오갔다.': '주신의 허락을 얻어 고향에 다녀왔다. 오랜만에 함께 식탁에 앉으니, 말수는 적어도 마음이 오갔다.' }
    }),
    away: Object.freeze({
        parent_wellbeing: { '직접 찾아뵙고 곁에서 돌본다': '고향에 다녀오며 곁에서 돌본다', '오랜만에 함께 식탁에 앉았다. 말수는 적어도 마음이 오갔다.': '고향에 다녀왔다. 오랜만에 함께 식탁에 앉으니, 말수는 적어도 마음이 오갔다.' },
        family_empty_home: { '고향 집을 지나다가, 이제 돌아갈 가족이 곁에 남아 있지 않다는 사실을 새삼 느꼈다.': '고향 소식을 전해 듣다가, 이제 돌아갈 가족이 곁에 남아 있지 않다는 사실을 새삼 느꼈다.', '오래도록 집 앞에 서 있다 돌아선다': '오래도록 고향 쪽 하늘을 바라본다' }
    }),
    // 아래는 '클로에' 생애 의견(2026-12-24): 사는 곳이 아니라 처지(나이 · 가족 · 가진 돈 · 해 온 일)에 맞춘 글. 선택지 · 효과는 그대로.
    // 고향에 그대로 사는 사람: 부모와 떨어져 있지 않으므로 소식 · 편지 · 찾아뵙기가 아니다.
    near: Object.freeze({
        parent_wellbeing: { '부모님에게서 소식이 전해졌다. 요즘 몸이 예전 같지 않다고 한다.': '부모님의 몸이 요즘 예전 같지 않아 보인다.', '직접 찾아뵙고 곁에서 돌본다': '일을 덜어 드리고 곁에서 돌본다', '오랜만에 함께 식탁에 앉았다. 말수는 적어도 마음이 오갔다.': '하루 일을 덜어 드리고 함께 식탁에 앉았다. 말수는 적어도 마음이 오갔다.', '편지와 약간의 생활비를 보낸다': '몸에 좋은 것을 사시라고 돈을 조금 드린다', '짧은 답장이 돌아왔다. 걱정하지 말라는 말이 먼저였다.': '괜찮다며 손을 내저으셨다. 걱정하지 말라는 말이 먼저였다.' },
        parent_worry: { '부모님이 모험자의 길을 걱정하는 편지를 보냈다. 던전에서 돌아오지 못한 이웃의 이야기가 적혀 있었다.': '부모님이 모험자의 길을 걱정했다. 던전에서 돌아오지 못한 이웃의 이야기를 꺼냈다.', '답장에는 한참 만에 짧은 응원이 적혀 있었다.': '한참 말이 없다가, 짧은 응원이 돌아왔다.' }
    }),
    nearChild: Object.freeze({
        sibling_visit: { '형제자매가 일 때문에 근처를 지나다 안부를 물으러 들렀다.': '형제자매와 모처럼 둘이 이야기할 틈이 생겼다.', '바쁜 와중에도 서로의 안부를 확인했다.': '짧은 이야기였지만 서로의 하루를 알게 되었다.' }
    }),
    // 약값: 어린아이의 약은 어른이 마련하고, 돈이 없는 어른은 얻어 먹는다(줄어드는 돈은 원래 규칙 그대로 가진 만큼).
    sickParent: Object.freeze({ sick: { '약을 사 먹는다': '부모님이 구해 온 약을 먹는다', '돈은 들었지만 금방 나았다.': '부모님이 구해 온 약을 먹고 금방 나았다.' } }),
    sickGuardian: Object.freeze({ sick: { '약을 사 먹는다': '돌봐 주는 어른이 구해 온 약을 먹는다', '돈은 들었지만 금방 나았다.': '돌봐 주는 어른이 구해 온 약을 먹고 금방 나았다.' } }),
    sickNone: Object.freeze({ sick: { '약을 사 먹는다': '주변 사람에게 약을 얻어 먹는다', '돈은 들었지만 금방 나았다.': '주변 사람이 나눠 준 약 덕분에 금방 나았다.' } }),
    sickShort: Object.freeze({ sick: { '약을 사 먹는다': '가진 돈을 다 털어 약을 산다', '돈은 들었지만 금방 나았다.': '가진 돈은 다 나갔지만 금방 나았다.' } }),
    // 은퇴한 뒤의 나날은 마지막으로 하던 일에 맞춘다. 위험한 일(모험자 · 서포터 · 병사)을 한 적이 있으면 원래 글.
    ...Object.fromEntries(Object.entries({ 대장장이: '망치를 내려놓은', 상인: '장사를 접은', 농부: '밭일을 놓은', 치유사: '환자를 돌보는 일을 놓은', '길드 직원': '길드 일을 그만둔', 종업원: '가게 일을 그만둔' }).map(([job, how]) => ['retired:' + job, Object.freeze({
        retired_days: { [EL_RETIRED]: `${how} 뒤의 하루는 길고 조용하다. 이제 무엇에 시간을 쓸지 스스로 정할 수 있다.`, '후배와 가족을 돌본다': '일을 배우려는 후배와 가까운 사람들을 돌본다' }
    })])),
    // 직업을 가진 적이 없는 사람
    noJob: Object.freeze({
        retired_days: { [EL_RETIRED]: '나이가 드니 하루가 전보다 길고 조용하다. 이제 무엇에 시간을 쓸지 스스로 정할 수 있다.', '후배와 가족을 돌본다': '가까운 사람들을 돌본다', '쌓아 온 경험을 나누며 주변 사람들과 평온한 시간을 보냈다.': '살아온 이야기를 나누며 주변 사람들과 평온한 시간을 보냈다.', '작은 일을 찾아 다시 사회에 보탠다': '작은 일거리를 찾아 이웃을 돕는다' },
        retire: { '후배를 가르친다': '이웃 아이들을 가르친다', '후배들이 따르는 사람이 되었다.': '아이들이 따르는 사람이 되었다.' },
        career_pivot: { '지금까지 해 온 일을 계속할지, 새로운 길을 찾아볼지 고민하게 되었다. 익숙한 삶을 바꾸는 데에는 용기가 필요하다.': '지금처럼 지낼지, 새로운 길을 찾아볼지 고민하게 되었다. 익숙한 삶을 바꾸는 데에는 용기가 필요하다.', '현재 직업을 유지한다': '지금처럼 지낸다', '지금까지 쌓아 온 경험을 더 깊게 다지기로 했다.': '익숙한 하루를 더 소중히 여기기로 했다.', '안전한 생업으로 전환한다': '안정된 생업을 찾는다', '위험을 줄이고 꾸준히 살아갈 수 있는 일을 택했다.': '꾸준히 살아갈 수 있는 일을 택했다.', '은퇴하고 후배를 돕는다': '욕심을 내려놓고 이웃을 돕는다', '현역에서 물러나 경험을 전하는 삶을 시작했다.': '한발 물러나 이웃을 돕는 삶을 시작했다.' }
    }),
    notAdventurer: Object.freeze({
        have_child: { '은퇴하고 아이에게 전념한다': '일을 내려놓고 아이에게 전념한다', '위험한 일을 내려놓고 부모로서의 삶을 시작했다.': '하던 일을 내려놓고 부모로서의 삶을 시작했다.', '모험을 계속하며 아이를 키운다': '지금 생활을 이어 가며 아이를 키운다' }
    })
});
function elJobs() {   // 읽기만. 지금까지 가진 직업 이름(오래된 것부터, 유년기 · 은퇴자 제외). 연표의 직업 변화 줄 + 지금 직업
    const past = (Array.isArray(S.logHistory) ? S.logHistory : []).map(h => { const m = h && h.type === 'job' && /^직업이 (.+)\(으\)로 바뀌었다\.$/.exec(h.text || ''); return m ? m[1] : ''; });
    return [...past, JOB_LABELS[S.job] || ''].filter(j => j && j !== JOB_LABELS.child && j !== JOB_LABELS.retired);
}
function elCarer() {   // 고향에 사는 18세 전 아이를 돌보는 어른: 'sickParent' | 'sickGuardian' | null
    if (!(S.age < B2F_DATA.adultAge) || !S.location || !S.origin || S.location.regionId !== S.origin.id) return null;
    return b2fLivingParents().length ? 'sickParent' : (S.household && S.household.guardian ? 'sickGuardian' : null);
}
function elState(id, away) {   // 처지에 맞는 표 이름(없으면 null)
    if (id === 'sick') { const k = elCarer(), have = Number(S.valis) || 0; return k || (have <= 0 ? 'sickNone' : (have < Math.abs(b2fChildShare('valis', -400)) ? 'sickShort' : null)); }
    if (id === 'retired_days') { const jobs = elJobs(); return !jobs.length ? 'noJob' : (jobs.some(j => [JOB_LABELS.adventurer, JOB_LABELS.supporter, JOB_LABELS.soldier].includes(j)) ? null : 'retired:' + jobs[jobs.length - 1]); }
    if (id === 'retire' || id === 'career_pivot') return elJobs().length ? null : 'noJob';
    if (id === 'have_child') return S.job === 'adventurer' ? null : 'notAdventurer';
    if (id === 'sibling_visit') return !away && S.age < B2F_DATA.adultAge ? 'nearChild' : null;
    return null;
}
function elText(id, text) {   // 읽기만. 지금 위치 · 고향 · 소속에 맞는 글(없으면 원래 글)
    try {
        const here = S && S.location && S.location.regionId; if (!here || typeof text !== 'string') return text;
        const home = S.origin && S.origin.id, away = !!home && home !== here, layers = [EL_PLACE_OF[here], here !== 'orario' ? 'outside' : null, away && S.familia ? 'awayMember' : null, home ? (away ? 'away' : 'near') : null, elState(id, away)];
        for (const k of layers) { const t = k && EL_PLACE[k][id]; if (t && Object.prototype.hasOwnProperty.call(t, text)) return t[text]; }
    } catch (_) {}
    return text;
}
// 쓴 돈: 고른 결과가 발리스를 줄이면 실제로 얼마가 줄었는지 결과 줄 옆에 보인다. 18세 전에는 집안 형편에 따라 집에서 내 주고(B2 가족), 가진 돈이 모자라면 있는 만큼만 줄어든다 — 둘 다 기존 규칙이고 여기서는 알려 주기만 한다.
//   고향에 사는 18세 전 아이가 가진 돈이 모자라면 모자란 만큼은 집에서 낸 것으로 적는다(줄어드는 돈은 원래 규칙 그대로).
function elPay(v) {   // v = 결과의 발리스 변화(음수). 효과를 적용하기 전에 부른다
    const full = Math.abs(v), due = Math.abs(b2fChildShare('valis', v)), have = Math.max(0, Number(S.valis) || 0), paid = Math.min(have, due);
    return { paid, have, due, home: elCarer() ? full - paid : full - due, short: paid < due && !elCarer() };
}
function elPayNote(v) {
    const p = elPay(v), free = p.have <= 0 && S.currentEventId === 'sick';
    const why = [p.home > 0 ? `${p.home}은 집에서 냄` : '', p.short && !free ? (p.have > 0 ? `가진 돈이 모자람 · 원래 ${p.due}` : `가진 돈 없음 · 원래 ${p.due}`) : ''].filter(Boolean).join(' · ');
    return (p.paid > 0 ? `−${p.paid} 발리스` : '발리스 그대로') + (why ? ` (${why})` : '');
}
function elResultFx(text) {   // 지금 사건의 선택지 결과 가운데 글이 같은 것의 효과
    const e = S && S.currentEventId && EVENTS.find(x => x && x.id === S.currentEventId); if (!e) return null;
    for (const c of e.choices) for (const r of [c, c.chance && c.chance.ok, c.chance && c.chance.fail]) if (r && r.text === text) return r.fx || {};
    return null;
}
// 소식 속 동기가 누구인지: 관계 · 종족을 이름 앞에 붙인다(사망 소식의 '함께 입단했던'과 같은 뜻).
function elCompanionNews(text) {
    const C = S.b4Companions, n = C && C.news, c = n && C.list[n.i]; if (!c || n.kind === 'dead' || !text.startsWith(c.name)) return text;
    const who = c.familia ? '함께 입단한' : (c.adventurer ? '같은 해에 모험을 시작한' : '같은 해에 일을 시작한');
    return `${who} ${c.race ? b4RaceLabel(c.race) + ' ' : ''}동기 ${text}`;
}
// 동기가 보이게(루카 2026-12-24 "관계도에도 안 보여서 친구가 없는 줄 알았어요. 이력에도 없었고요."): 처음 알게 된 해에 기록 한 줄, '가족 · 관계' 칸에 이름. 상태 모델(S.relations · S.b4Companions)은 그대로 읽기만 한다.
function elCompanionMeet(before) {   // 새로 생긴 동기(목록의 before 번째부터)를 알리는 줄. 연표에도 남는다
    const list = S.b4Companions.list.slice(before); if (!list.length) return;
    const c = list[0], how = c.familia ? '함께 파밀리아에 들어온' : (c.adventurer ? '같은 해에 모험을 시작한' : '같은 해에 일을 시작한');
    say(`${how} 동기를 알게 되었다: ${list.map(x => `${x.trait} ${x.race ? b4RaceLabel(x.race) + ' ' : ''}${x.name}`).join(', ')}.`, 'event', S.age);
    s14Tag(s14LastEntry(), { grade: 'original', label: SOURCE_GRADE_LABELS.original, basis: '동기 · 동료(원작 인물 아님)' });
}
function elCompanionLines(s) {   // 칸에 보일 동기: 지금 곁에 있는 사람과 은퇴 · 이직한 사람(죽음 · 헤어짐은 끝 화면 '동기' 줄에만)
    const C = s && s.b4Companions, word = { active: '', retired: ' · 은퇴', moved: ' · 이직' };
    return (C ? C.list : []).filter(c => Object.prototype.hasOwnProperty.call(word, c.status)).map(c => `동기 ${c.name}(${[c.race ? b4RaceLabel(c.race) : '', c.adventurer ? 'Lv.' + c.level : ''].filter(Boolean).join(', ')})${word[c.status]}${c.status === 'active' && c.injured != null ? ' · 부상' : ''}`);
}
{   // 기존 화면 함수 감싸기(파일 중간 줄 · 난수 지점의 줄 번호를 바꾸지 않기 위해). 실패하면 원래대로.
    const t0 = ptEventText, c0 = b4EventText, h0 = applyChoiceHint, s0 = say;
    ptEventText = function (e) { const t = t0.apply(this, arguments); return e ? elText(e.id, t) : t; };
    b4EventText = function (e) { const t = c0.apply(this, arguments); try { if (e && e.id === 'b4_companion_news') return elCompanionNews(t); } catch (_) {} return t; };
    applyChoiceHint = function (b, ch) {
        const r = h0.apply(this, arguments);
        try {
            const l = elText(S && S.currentEventId, ch.label); if (l !== ch.label) b.textContent = l;
            const v = ch.fx && Number(ch.fx.valis); if (v < 0 && b.dataset.hint) { const p = elPay(v); if (p.paid === 0) b.dataset.hint = b.dataset.hint.replace('돈↓', p.home > 0 ? '돈은 집에서' : (S.currentEventId === 'sick' ? '돈 안 듦' : '돈 없음')); }
        } catch (_) {}
        return r;
    };
    say = function (text, cls = '', age) {
        let shown = text, note = '';
        try { if (S && S.currentEventId && /^result\b/.test(cls)) { const fx = elResultFx(text); if (fx) { shown = elText(S.currentEventId, text); if (Number(fx.valis) < 0) note = elPayNote(Number(fx.valis)); } } } catch (_) { shown = text; note = ''; }
        const r = s0.call(this, shown, cls, age);
        try { if (note) { const el = $('log').lastChild; if (el && el.dataset) el.dataset.pay = note; } } catch (_) {}
        return r;
    };
    say.__s14 = s0.__s14;
    const i0 = b4CompanionsInit, u0 = u2RenderPanel;
    b4CompanionsInit = function () {
        const n = S && S.b4Companions ? S.b4Companions.list.length : 0, r = i0.apply(this, arguments);
        try { if (r) elCompanionMeet(n); } catch (_) {}
        return r;
    };
    u2RenderPanel = function () {
        const r = u0.apply(this, arguments);
        try {
            const lines = elCompanionLines(S), card = lines.length && [...document.querySelectorAll('#u2-panel .u2-card')].find(c => /^가족 · 관계/.test(c.textContent));
            if (card) { const none = card.querySelector('.u2-none'), box = (card.querySelector('.u2-rel') || none).parentNode; if (none && !card.querySelector('.u2-rel')) none.remove(); lines.forEach(t => box.appendChild(u2El('div', 'el-cmp', t))); }
        } catch (_) {}
        return r;
    };
}
// PT-2(2026-12-20, 표시 전용): 나이 아래 막대는 '다음 해로'가 저절로 눌리기를 기다리는 동안만 보인다.
// 다 차면(해가 넘어가면) 숨기고, 다음 '다음 해로'가 다시 예약될 때 나타난다. 선택지 · 성찰 카드 · 멈춤 상태에서는 숨김.
function ptTrackShow(on) {
    try {
        const t = $('timebar-track'); if (!t || !t.classList) return;
        t.classList.toggle('counting', !!on);
    } catch (_) {}
}
{
    const p = $('timebar-progress');
    if (p && p.addEventListener) p.addEventListener('transitionend', e => { if (!e || e.propertyName === 'width') ptTrackShow(false); });
}

// PT3-E(2026-12-24, 외부 플레이 피드백 4 — 학구 진로, 설계 docs/f1d4a/D-PT3E_ACADEMY_r1.md 권장안. 루카 2026-12-24 "지금 설계만 있고 구현 전인 것들 전부 구현해 주세요")
// academy  : 학구 진로 전체. 12세 진학 카드(b2_school)로 입학 → 클래스 소속 + 바로 팔나 → 재학 6년 → 18세 졸업(길드 직원 / 스카우트 / 학과 직업 / 교사).
//            입학 = none → active(checkFalna), 졸업 = active → unbound(leaveFamilia), 스카우트 = 이어서 unbound → active(completeConversion). 새 전이 종류는 없다.
//            직업 값 student · academy_teacher, 소속 이력 표지 kind 'academy', 기록 S.academy 를 더한다(상태 모델 변경 = 사전 승인 항목). 능력치 5종 · 레벨업 공식 · 위업 구조 · 사망 판정은 그대로.
//            클래스는 gachaData.familias 에 넣지 않는다 → 입단 후보 · 부모 소속 추첨은 켜도 그대로다.
// practice : 재학 중 던전 실습(결정 D-2). '비모험자에게 던전 사건을 노출하지 않는다'는 불변식의 예외라 관문을 따로 둔다. academy 가 꺼져 있으면 켜도 아무 일도 없다.
// 등급: 원작 확정(한국어판 19권, 쪽 번호 없음) — 학구는 아카데미계 파밀리아의 집합, 입학 조건은 배우려는 뜻, 교사 · 학생은 예외 없이 팔나, 클래스 = 파밀리아(발두르 · 이둔 · 브라기 이름 확인), 졸업생은 다른 파벌이나 길드로, 파벌 설명 자리.
//       2차 자료 — 학과 이름, 멜렌 계류, 졸업 뒤 컨버전 대기. 게임 고유 규칙 — 입학 · 졸업 나이, 배정 방식, 모든 확률 · 수치 · 문구. 신이나 원작 인물은 나오지 않는다(클래스 이름만).
// 난수: 클래스 · 학과 · 스카우트 파벌 · 교사 제안은 생애 시드의 해시로 정한다(게임 난수 0). 관문이 꺼지면 사건 · 표 · 함수 · 난수 · 상태 모두 그대로.
const PT3E_GATES = { academy: true, practice: true };   // 2026-12-25 활성화(루카 결정 카드 '권장값 그대로 켜기', ChatGPT PT3-E 1차 통과 뒤). 끈 사본은 tests/lib_pt3_gates.js PT3E_OFF
// 활성화 전에 바꿀 수 있는 값(결정 D-1 · D-3 · D-4 · D-5 의 권장안). academy 가 켜져야 쓰인다.
const PT3E_OPTIONS = Object.freeze({
    melen: true,            // D-1 멜렌에 있는 아이도 진학 카드를 받는다
    teacher: true,          // D-3 교사로 남는 갈래
    teacherPercent: 12,     // D-3 교사 제안을 받는 학생 비율(%)
    scoutCombat: 0.70,      // D-4 스카우트 기본 확률 · 전투기술학과
    scoutOther: 0.35,       // D-4 스카우트 기본 확률 · 그 밖의 학과
    alumniBonus: 0.10       // D-5 학구 출신 가산(0 = 올리지 않음)
});
const PT3E_DATA = Object.freeze({
    graduateAge: 18, port: 'melen', guildHome: 'orario', scoutPer: 0.002,
    classes: Object.freeze([
        Object.freeze({ id: 'academy_balder', label: '발두르 클래스', kind: 'academy', official: true, desc: '학구의 여러 클래스 가운데 하나. 대표를 맡은 클래스지만 다른 클래스와 대등하다.' }),
        Object.freeze({ id: 'academy_idun', label: '이둔 클래스', kind: 'academy', official: true, desc: '학구의 여러 클래스 가운데 하나.' }),
        Object.freeze({ id: 'academy_bragi', label: '브라기 클래스', kind: 'academy', official: true, desc: '학구의 여러 클래스 가운데 하나.' })
    ]),
    depts: Object.freeze({ combat: '전투기술학과', commerce: '상업학과', craft: '공예학과', alchemy: '연금술학과' }),
    deptWeights: Object.freeze({   // 재능 묶음 → 학과 가중치
        combat: Object.freeze({ combat: 70, commerce: 10, craft: 10, alchemy: 10 }),
        craft: Object.freeze({ combat: 10, commerce: 10, craft: 40, alchemy: 40 }),
        none: Object.freeze({ combat: 20, commerce: 50, craft: 15, alchemy: 15 })
    }),
    scoutClassBias: Object.freeze({ academy_balder: Object.freeze({ loki: 3 }) }),   // 루카 예시(발두르 클래스 → 로키 파밀리아)
    jobs: Object.freeze({ student: '학구 학생', academy_teacher: '학구 교사' }),
    jobClass: Object.freeze({ student: 'none', academy_teacher: 'noncombat' }),
    activity: Object.freeze({ student: Object.freeze({ exp: Object.freeze([0.4, 1]), levelScale: 0.05 }), academy_teacher: Object.freeze({ exp: Object.freeze([0.3, 0.8]), levelScale: 0.05 }) }),
    // 학생에게 어울리지 않는 사건: 바다에 나가는 일 · 상단 동행 · 외부인 공개 강의 · 동기의 '일자리' 소식
    studentDeny: Object.freeze(['sea', 'travel_offer', 'theology', 'b4_companion_news']),
    denyFx: Object.freeze(['job', 'organization', 'godReturn', 'dropFamilia', 'familia', 'recruit', 'clearFlags', 'leaveEmployer', 'service', 'residence', 'location']),
    denyFlags: Object.freeze(['supporter', 'soldier']),
    enrollText: '학구의 배에 올랐다. 배우려는 뜻만 있으면 종족도 형편도 묻지 않는 곳이었다.'
});
const PT3E_EVENTS = Object.freeze({
    lecture: { id: 'pt3e_lecture', w: 30, cool: 2, maxTimes: 3, cond: { cage: [13, 17], job: ['student'] }, text: '학구의 강의가 한창이다. 이번 학기에는 무엇에 힘을 쏟을까?', choices: [
        { label: '전투 훈련에 매달린다', cond: { flags: ['pt3e_combat'] }, text: '교관에게 몇 번이고 넘어지며 자세를 고쳤다.', fx: { power: 3, hp: -2 } },
        { label: '셈과 장부 쓰는 법을 익힌다', cond: { flags: ['pt3e_commerce'] }, text: '모의 장터에서 작은 이문을 남겼다.', fx: { valis: 300, bond: 1 } },
        { label: '공방에서 손을 놀린다', cond: { flags: ['pt3e_craft'] }, text: '처음으로 쓸 만한 물건을 만들어 냈다.', fx: { power: 1, valis: 200 } },
        { label: '약초와 시약을 다룬다', cond: { flags: ['pt3e_alchemy'] }, text: '쓴 약을 직접 맛보며 배합을 외웠다.', fx: { power: 1, hp: 3 } },
        { label: '동기들과 함께 공부한다', text: '서로 모르는 것을 가르쳐 주다 보니 밤이 깊었다.', fx: { bond: 2 } }] },
    port: { id: 'pt3e_port', w: 20, cool: 3, maxTimes: 2, cond: { cage: [13, 17], job: ['student'] }, text: '학구의 배가 항구에 머무는 동안 하루 외출을 허락받았다.', choices: [
        { label: '동기들과 거리를 구경한다', text: '낯선 음식을 나눠 먹으며 해 질 때까지 돌아다녔다.', fx: { valis: -100, bond: 2 } },
        { label: '배에 남아 책을 읽는다', text: '조용한 교실에서 밀린 책을 끝까지 읽었다.', fx: { power: 1 } }] },
    recruit: { id: 'pt3e_recruit', w: 120, once: true, cond: { cage: [16, 17], job: ['student'] }, text: '오라리오의 여러 파벌이 학생들에게 자기 파벌을 알리는 자리가 열렸다.', choices: [
        { label: '모험자 파벌의 설명을 듣는다', text: '던전 이야기에 귀를 기울이며 필요한 것을 받아 적었다.', fx: { power: 2 } },
        { label: '길드 직원의 이야기를 듣는다', text: '모험자를 뒤에서 돕는 일이 어떤 것인지 알게 되었다.', fx: { bond: 1, valis: 100 } },
        { label: '교사에게 진로를 상담한다', text: '서두르지 않아도 된다는 말에 마음이 놓였다.', fx: { bond: 2 } }] },
    practice: { id: 'pt3e_practice', w: 40, cool: 2, maxTimes: 2, cond: { canEnterDungeon: true, cage: [14, 17], job: ['student'], flags: ['falna', 'pt3e_combat'], min: { hp: 30 } }, text: '교사의 인솔을 받아 오라리오 던전 상층에서 하루 실습을 하게 되었다.', choices: [
        { label: '교사의 지시를 그대로 따른다', text: '대열을 지키며 약한 몬스터를 상대하고 모두 함께 돌아왔다.', fx: { power: 3 } },
        { label: '앞에 나서서 싸워 본다', chance: { p: 0.65, stat: 'power', per: 0.004, ok: { text: '배운 대로 몸이 움직였다. 교사가 고개를 끄덕였다.', fx: { power: 6, bond: 1 } }, fail: { text: '다쳤지만 교사가 곧바로 막아 주었다.', fx: { hp: -10, power: 2 } } } }] },
    graduate: { id: 'pt3e_graduate', w: 1000, once: true, cond: { cage: [18, 400], job: ['student'] }, text: '학구를 졸업할 때가 되었다. 이제 어디로 나아갈까?', choices: [
        { label: '오라리오 길드의 직원이 된다', text: '학구에서 배운 것을 살려 길드 창구 안쪽에 자리를 얻었다.', fx: { academy: 'leave', job: 'guild_staff', residence: 'orario', residenceReason: 'relocation', location: 'orario', locationReason: 'relocation', organization: 'guild' } },
        { label: '모험자 파벌의 제안을 받아들인다', cond: { flags: ['pt3e_combat'] }, chance: { p: 'scoutCombat', stat: 'power', per: 0.002, ok: { text: '입단 시험을 마치자 단원이 손을 내밀었다. 클래스를 떠나 새 파벌의 문을 넘었다.', fx: { academy: 'scouted' } }, fail: { text: '마지막 시험에서 제안이 거두어졌다. 짐꾼 일부터 시작하기로 했다.', fx: { academy: 'leave', job: 'supporter' } } } },
        { label: '모험자 파벌의 입단 시험을 본다', cond: { noFlags: ['pt3e_combat'] }, chance: { p: 'scoutOther', stat: 'power', per: 0.002, ok: { text: '전투를 배운 학생은 아니었지만 가능성을 인정받았다. 클래스를 떠나 새 파벌의 문을 넘었다.', fx: { academy: 'scouted' } }, fail: { text: '시험의 벽은 높았다. 짐꾼 일부터 시작하기로 했다.', fx: { academy: 'leave', job: 'supporter' } } } },
        { label: '배운 것을 살려 상인이 된다', cond: { flags: ['pt3e_commerce'] }, text: '학구에서 익힌 셈과 인맥을 밑천으로 장사를 시작했다.', fx: { academy: 'leave', job: 'merchant', valis: 500 } },
        { label: '배운 것을 살려 대장장이가 된다', cond: { flags: ['pt3e_craft'] }, text: '학구 공방에서 익힌 솜씨로 일자리를 얻었다.', fx: { academy: 'leave', job: 'blacksmith', valis: 300 } },
        { label: '배운 것을 살려 치유사가 된다', cond: { flags: ['pt3e_alchemy'] }, text: '약을 다루는 솜씨를 인정받아 치료소에 들어갔다.', fx: { academy: 'leave', job: 'healer', valis: 300 } },
        { label: '학구에 남아 교사가 된다', cond: { flags: ['pt3e_teach'] }, text: '가르쳐 준 이들 곁에 남아 다음 학생들을 맞기로 했다.', fx: { academy: 'teach', bond: 3 } }] },
    teaching: { id: 'pt3e_teaching', w: 16, cool: 3, maxTimes: 4, cond: { age: [18, 80], job: ['academy_teacher'] }, text: '새 학기가 시작되어 신입생들이 교실을 채웠다.', choices: [
        { label: '뒤처지는 학생을 따로 봐 준다', text: '늦은 밤까지 남아 준 보람이 있었다.', fx: { bond: 3, hp: -2 } },
        { label: '새 교재를 쓴다', text: '여러 해의 강의를 한 권으로 묶어 사례를 받았다.', fx: { valis: 700 } }] }
});
function pt3eGradeEntries() {   // 문구별 출처 표(TEXT_SOURCE_GRADES.events)에 더할 줄. 사건 id 는 관문과 무관하게 모두 적는다(S14-3). 표시는 사건이 나올 때만
    return {
        pt3e_lecture: ['unverified', '학구의 강의(교육기관은 원작 19권, 학과 구분은 2차 자료) · 장면은 게임 구성'], pt3e_port: ['unverified', '학구의 배와 항구 정박(2차 자료) · 장면은 게임 구성'],
        pt3e_recruit: ['unverified', '오라리오 파벌이 학생에게 자기 파벌을 알리는 자리(원작 19권, 쪽 미기재) · 선택지는 게임 구성'], pt3e_practice: ['original', '던전 실습(게임 고유 규칙)'],
        pt3e_graduate: ['unverified', '졸업생이 다른 파벌이나 길드로 가는 것은 원작 19권(쪽 미기재) · 나이와 확률은 게임 고유'], pt3e_teaching: ['original', '교사 생활(게임 구성)']
    };
}
function pt3eHash(tag) { return GameCore.Lineage.fnv(2166136261, JSON.stringify(['pt3e', tag, S.lineageSeed])) >>> 0; }
function pt3ePick(entries, tag) {   // [값, 가중치] 목록에서 해시로 하나(난수 0)
    const total = entries.reduce((a, [, w]) => a + w, 0); let r = pt3eHash(tag) / 4294967296 * total;
    for (const [v, w] of entries) { if (r < w) return v; r -= w; }
    return entries[entries.length - 1][0];
}
function pt3eIsClass(f) { return !!f && f.kind === 'academy'; }
function pt3eTalentGroup() {
    const t = S.talent ? S.talent.id : 'none';
    return PT3C_DATA.combatTalents.includes(t) ? 'combat' : PT3C_DATA.craftTalents.includes(t) ? 'craft' : 'none';
}
function pt3eScoutFor(classId) {   // 오라리오에 본거지를 둔, 단원이 모험자가 되는 파밀리아 가운데 하나
    const bias = PT3E_DATA.scoutClassBias[classId] || {};
    const pool = gachaData.familias.filter(f => FAMILIA_HOME[f.id] === PT3E_DATA.guildHome && (MODS.familias[f.id] || {}).adv && !Object.prototype.hasOwnProperty.call(JOB_FAMILIA, f.id));
    return pt3ePick(pool.map(f => [f.id, f.weight * (bias[f.id] || 1)]), 'scout');
}
function pt3eScoutLabel() { const f = S.academy && gachaData.familias.find(x => x.id === S.academy.scout); return f ? f.label : '오라리오 파밀리아'; }
function pt3eReject(kind) { syncInvariantLog.push({ kind, at: S.age, eventId: S.currentEventId ?? null }); return false; }
function pt3eEnroll() {
    if (S.familia || deriveFalnaState() !== 'none') return pt3eReject('academy_enroll_precondition');
    const cls = PT3E_DATA.classes[pt3eHash('class') % PT3E_DATA.classes.length];
    const dept = pt3ePick(Object.entries(PT3E_DATA.deptWeights[pt3eTalentGroup()]), 'dept');
    S.academy = { classId: cls.id, dept, enrolledAt: S.age, leftAt: null, path: null, scout: pt3eScoutFor(cls.id) };
    S.flags.push('pt3e_' + dept);
    if (PT3E_OPTIONS.teacher && pt3eHash('teacher') % 100 < PT3E_OPTIONS.teacherPercent) S.flags.push('pt3e_teach');
    moveLocation(PT3E_DATA.port, 'academy');   // 학구의 배에서 지낸다. 거주지는 집 그대로
    setJob('student');
    S.familia = cls; S.familiaAt = S.age; S.falnaAt = S.age;
    openMembership();
    const mem = openMembershipOf(); mem.role = 'member'; mem.kind = 'academy';
    say(`${cls.label} · ${PT3E_DATA.depts[dept]}에 배정되었다. 학구의 학생은 누구나 클래스의 주신에게 팔나를 받는다.`, 'result');
    checkFalna();
    return true;
}
function pt3eLeave(path) {   // 졸업: 클래스를 떠난다(active → unbound). 배에서 내려 집이 있는 곳으로 돌아간다
    if (!pt3eIsClass(S.familia) || !leaveFamilia()) return pt3eReject('academy_leave_precondition');
    rebaseSyncAfterTransition();
    S.academy.leftAt = S.age; S.academy.path = path;
    S.flags = S.flags.filter(f => !f.startsWith('pt3e_'));
    moveLocation(S.residence.regionId, 'academy_graduate');
    return true;
}
function pt3eScouted() {
    const id = S.academy && S.academy.scout;
    if (!pt3eLeave('scouted')) return false;
    setJob('adventurer');
    if (!completeConversion(id, 'academy_graduate')) return pt3eReject('academy_conversion_failed');
    rebaseSyncAfterTransition();
    say(`소속이 정해졌다: ${S.familia.label} — ${S.familia.desc}`, 'result');
    apply((MODS.familias[id] || {}).fx);   // 입단 보정은 다른 입단 경로와 같다
    return true;
}
function pt3eTeach() {
    if (!pt3eIsClass(S.familia)) return pt3eReject('academy_teach_precondition');
    S.academy.path = 'teacher';
    S.flags = S.flags.filter(f => !f.startsWith('pt3e_'));
    setJob('academy_teacher');
    return true;
}
function pt3eStep(fx) {
    if (fx.academy === 'enroll') return pt3eEnroll();
    if (fx.academy === 'leave') return pt3eLeave(fx.job);
    if (fx.academy === 'scouted') return pt3eScouted();
    if (fx.academy === 'teach') return pt3eTeach();
    return pt3eReject('academy_unknown_step');
}
function pt3eReconcile() {   // applyEffects 의 끝마다 부른다. 송환(godReturn) · 탈퇴(dropFamilia) 등 다른 사건으로 클래스 소속이 끝났으면 떠난 나이를 적고, 아직 학생 · 교사이면 그 직업도 끝낸다
    if (!S.academy || pt3eIsClass(S.familia)) return;
    if (S.academy.leftAt == null) { S.academy.leftAt = S.age; S.flags = S.flags.filter(f => !f.startsWith('pt3e_')); }   // path 는 그대로: 졸업으로 적지 않는다
    if (S.job !== 'student' && S.job !== 'academy_teacher') return;   // 같은 효과나 앞선 사건이 정한 다른 직업은 덮어쓰지 않는다
    setJob(S.job === 'student' ? 'child' : 'retired');
    renderStats();
}
function pt3eAllFx(e) {   // 사건 안의 모든 효과 묶음(선택지 · 성공 · 실패 · 더 깊은 구조). 조건(cond)은 읽지 않는다
    const out = [], seen = new Set();
    const walk = o => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); for (const k of Object.keys(o)) { if (k === 'cond') continue; if (k === 'fx' && o.fx && typeof o.fx === 'object') out.push(o.fx); walk(o[k]); } };
    walk(e); return out;
}
function pt3eDeniedForStudent(e) {   // 학생에게 내지 않는 사건. 목록을 저장해 두지 않고 볼 때마다 판단하므로 나중에 더한 사건도 걸린다. 선택지 하나라도 걸리면(조건부 선택지 포함) 사건 전체를 내지 않는다
    if (e.cond && Array.isArray(e.cond.job) && e.cond.job.includes('student')) return false;
    return PT3E_DATA.studentDeny.includes(e.id) || pt3eAllFx(e).some(fx => PT3E_DATA.denyFx.some(k => fx[k] !== undefined) || (Array.isArray(fx.flags) ? fx.flags : []).some(f => PT3E_DATA.denyFlags.includes(f)));
}
function pt3eKeep(rec, arr) {   // nextYear 후보 거르기. 난수 0
    if (S.job === 'student') {
        if (arr.some(r => r.id === 'pt3e_graduate')) { if (rec.id !== 'pt3e_graduate') return false; rec.w = PT3G_DATA.w; return true; }   // 졸업하는 해에는 졸업이 그해 사건이 된다(PT3-G 와 같은 방식)
        if (pt3eDeniedForStudent(rec)) return false;
    }
    return !(pt3eIsClass(S.familia) && rec.cond && rec.cond.hasFamilia === true);   // 파밀리아 일(전쟁유희 · 신회 등)은 클래스에 해당하지 않는다
}
function pt3eEventText(e) {   // 읽기만
    if (e.id === 'pt3e_recruit') return `오라리오의 여러 파벌이 학생들에게 자기 파벌을 알리는 자리가 열렸다. ${pt3eScoutLabel()}의 단원이 앞에 서서 이야기를 시작했다.`;
    if (e.id === 'pt3e_graduate') return `학구에서 ${S.age - S.academy.enrolledAt}년을 보내고 졸업할 때가 되었다. ${pt3eScoutLabel()}의 단원도 졸업생들을 만나러 왔다. 이제 어디로 나아갈까?`;
    return null;
}
function pt3eSummaryLines(s) {
    const a = s && s.academy; if (!a) return [];
    const cls = PT3E_DATA.classes.find(c => c.id === a.classId), how = a.path === 'teacher' ? (a.leftAt == null ? '교사로 남음' : `교사로 지내다 ${a.leftAt}세에 떠남`) : a.leftAt == null ? '재학' : a.path ? `${a.leftAt}세 졸업` : `${a.leftAt}세에 떠남`;
    return [`학구: ${cls ? cls.label : a.classId} · ${PT3E_DATA.depts[a.dept]}(${a.enrolledAt}세 입학, ${how})`];
}
let pt3eApplied = false;   // S 밖
function applyPT3EGates(G = PT3E_GATES, O = PT3E_OPTIONS) {
    if (pt3eApplied) return false;
    pt3eApplied = true;
    for (const k of Object.keys(G)) if (!['academy', 'practice'].includes(k) || typeof G[k] !== 'boolean') throw new Error('PT3-E: 관문 키 · 값 오류 ' + k);
    if (!G.academy) return true;
    const school = EVENTS.find(e => e && e.id === 'b2_school');
    if (!school) throw new Error('PT3-E: 진학 카드(b2_school)가 없음');
    school.cond.hasFamilia = false; school.cond.noFlags = ['falna'];
    if (O.melen) school.cond.locationIn = ['orario', PT3E_DATA.port];
    school.choices[0].text = PT3E_DATA.enrollText; school.choices[0].fx.academy = 'enroll';
    for (const [key, src] of Object.entries(PT3E_EVENTS)) {
        if ((key === 'practice' && !G.practice) || (key === 'teaching' && !O.teacher)) continue;
        const D = p3n1Copy(src);
        if (EVENTS.some(x => x && x.id === D.id)) throw new Error('PT3-E: 사건 중복 ' + D.id);
        for (const ch of D.choices) if (ch.chance && typeof ch.chance.p === 'string') ch.chance.p = Math.min(0.95, O[ch.chance.p] + O.alumniBonus);
        EVENTS.push(D); EVENT_AREA[D.id] = [key === 'practice' ? 'dungeon' : 'surface'];
    }
    Object.assign(JOB_LABELS, PT3E_DATA.jobs); Object.assign(JOB_ROLE_CLASS, PT3E_DATA.jobClass); Object.assign(ANNUAL_ACTIVITY, p3n1Copy(PT3E_DATA.activity));
    const fx0 = applyEffects, keep0 = pt3gKeep, text0 = ptEventText, sum0 = b4SummaryLines, grade0 = sourceGradeOf;
    applyEffects = function (fx, token) {   // 학구 단계는 효과 묶음의 맨 앞(같은 동기화 범위 안)에서 처리한다
        if (fx.academy) pt3eStep(fx);
        const r = fx0(fx, token);
        if (!fx.academy) pt3eReconcile();
        return r;
    };
    pt3gKeep = function (rec, i, arr) { return keep0(rec, i, arr) && pt3eKeep(rec, arr); };
    ptEventText = function (e) { return (e && S && S.academy && pt3eEventText(e)) || text0(e); };
    b4SummaryLines = function (s) { return sum0(s).concat(pt3eSummaryLines(s)); };
    sourceGradeOf = function (kind, id) { return kind === 'familias' && PT3E_DATA.classes.some(c => c.id === id) ? { grade: 'canon', label: SOURCE_GRADE_LABELS.canon, basis: '학구의 클래스 이름, 한국어판 19권(쪽 미기재)' } : grade0(kind, id); };
    return true;
}
applyPT3EGates();
// PT3-E 끝

// JB1(2026-12-24, 루카 플레이 피드백 — "직업이나 진로 선택지가 한 번 뜨고 이후에 안 떠서 … 그냥 플레이 했습니다"): 직업을 정하지 못한 채 유년기로 남은 인물에게 일을 고를 기회를 다시 준다.
//   원인: career_choice(13 ~ 19세, once)에서 입단에 떨어지면 그 사건은 소진되고, join · join_hard(once)도 '얼마 전 거절당한 기억' 때문에 지원조차 못 한 채 소진된다. 그 뒤 직업을 얻을 길은 25세부터의 career_pivot 뿐이었다.
// again : 직업이 없는 동안(job child) jb1_work_again 이 되풀이해 나온다. 일자리 효과는 career_choice 와 같은 값. 입단은 latejoin 과 같은 35세까지, 떨어지면 기존 후속 선택(서포터 / 지금 생활)이 이어진다.
//         입단에 지원할 수 없는 해(쉬는 기간 · 생애 지원 상한)에는 입단 재도전 선택지만 숨기고 일자리는 그대로 고를 수 있다(QA1, ChatGPT 1차 수정 2026-12-25).
//         직업이 없는 인물에게는 '현재 직업을 유지한다'가 있는 career_pivot 을 내지 않는다.
// wait  : 입단 거절 뒤 쉬는 기간(RECRUIT_TUNING.rejectCooldownYears)에는 입단을 고를 수 있는 사건(join · join_hard · career_choice)을 미룬다. 기간이 끝나도 그 사건의 나이 범위 안일 때만 미루므로 기회가 사라지지 않는다.
// 결과가 바뀌므로 꺼짐으로 제출한 뒤 활성화했다. 꺼지면 사건 데이터 · 판정 · 난수 모두 그대로. 나이 · 가중치 · 간격 · 횟수 · 문구는 모두 게임 고유 규칙(원작 근거 아님).
const JB1_GATES = { again: true, wait: true };   // 2026-12-30 활성화(루카 결정 카드 2026-12-26 '둘 다 켜기', ChatGPT JB1 재검수 1차 통과 뒤). 끈 사본은 tests/lib_pt3_gates.js JB1_OFF
const JB1_DATA = Object.freeze({
    after: 'career_choice', pivotId: 'career_pivot', waitIds: Object.freeze(['join', 'join_hard', 'career_choice']),
    event: { id: 'jb1_work_again', w: 60, cool: 3, maxTimes: 14, cond: { cage: [16, 400], age: [0, 60], job: ['child'] }, text: '주변 사람들은 저마다 제 일을 찾았는데, 아직 정해 둔 일이 없다. 더 늦기 전에 마땅한 일자리를 알아보기로 했다.', choices: [
        { label: '길드의 견습 직원 자리에 지원한다', cond: { inRecruitAreaOf: 'guild' }, text: '늦깎이 견습으로 들어가 모험자 등록과 의뢰 접수부터 차근차근 배웠다.', fx: { job: 'guild_staff', organization: 'guild', valis: 500, bond: 2 } },
        { label: '주점 ‘풍요의 여주인’에 일자리를 묻는다', cond: { inRecruitAreaOf: 'hostess' }, text: '마침 일손이 모자라다기에 그날부터 앞치마를 두르고 홀 일을 배웠다.', fx: { job: 'waitstaff', organization: 'hostess' } },
        { label: '상점에서 장사를 배운다', text: '가게 청소부터 시작해 물건의 값과 흥정하는 법을 익혔다.', fx: { job: 'merchant', valis: 900 } },
        { label: '농장에 일손으로 들어간다', text: '계절에 맞춰 씨를 뿌리고 거두는 삶을 시작했다.', fx: { job: 'farmer', hp: 5, valis: 400 } },
        { label: '치유사의 조수가 된다', text: '약초와 치료 도구를 다루며 다친 이들을 돌보는 일을 배웠다.', fx: { job: 'healer', bond: 3, valis: 300 } },
        { label: '대장간에서 기술을 배운다', text: '풀무질부터 시작해 쇠를 두드리고 무기를 수리하는 법을 익혔다.', fx: { job: 'blacksmith', valis: 500 } },
        { label: '다시 파밀리아의 문을 두드린다', cond: { cage: [16, 35], hasFamilia: false }, text: '마음을 다잡고 다시 파밀리아를 찾아갔다.', fx: { recruit: { route: 'self_apply', okText: '이번에는 받아 주는 신을 만났다.', failText: '받아 주는 파밀리아를 찾지 못했다.', followup: 'recruit_after_fail' } } },
        { label: '서포터로 일한다', text: '모험자들의 짐을 나르고 전리품을 정리하는 일을 시작했다.', fx: { job: 'supporter', valis: 600 } },
        { label: '아직은 지금처럼 지낸다', text: '급히 정하지 않고, 이런저런 일을 거들며 조금 더 지내 보기로 했다.', fx: {} }
    ] }
});
function jb1WaitCage(id) { const e = EVENTS.find(x => x && x.id === id); return e && e.cond && Array.isArray(e.cond.cage) ? e.cond.cage : null; }
function jb1Hold(e) {   // 이번 해 후보에서 뺄 사건인가. 읽기만(S 쓰기 0 · 난수 0)
    if (!e || !S) return false;
    if (JB1_GATES.again && e.id === JB1_DATA.pivotId && S.job === 'child') return true;
    if (!JB1_GATES.wait || !S.application || !JB1_DATA.waitIds.includes(e.id) || recruitBlockReason() !== 'cooldown') return false;
    const last = S.application.history.filter(h => !h.direct && h.outcome === 'rejected').pop(), cage = jb1WaitCage(e.id);
    return !!cage && last.at + GameCore.Recruit.RECRUIT_TUNING.rejectCooldownYears <= cage[1];
}
let jb1Rejoin = null;     // S 밖. 다시 고르기 사건의 입단 재도전 선택지(참조)
function jb1RejoinHidden(ch) { return !!jb1Rejoin && ch === jb1Rejoin && !!S && !!S.application && recruitBlockReason() !== null; }   // 읽기만. 표시(visibleChoices)와 선택(chooseBody)이 함께 쓰는 choiceVerdict 한 곳에서 판정
let jb1Applied = false;   // S 밖
function applyJB1Gates(G = JB1_GATES) {
    if (jb1Applied) return false;
    jb1Applied = true;
    if (!G.again && !G.wait) return true;
    if (G.again) {
        const D = p3n1Copy(JB1_DATA.event), i = EVENTS.findIndex(x => x && x.id === JB1_DATA.after);
        if (i < 0 || EVENTS.some(x => x && x.id === D.id)) throw new Error('JB1: 사건 구조가 다름');
        EVENTS.splice(i + 1, 0, D); EVENT_AREA[D.id] = ['surface'];
        jb1Rejoin = D.choices.find(c => c.fx && c.fx.recruit);
        const v0 = choiceVerdict;
        choiceVerdict = function (ch, e) { return jb1RejoinHidden(ch) ? { ok: false, reason: 'cond_unmet' } : v0.apply(this, arguments); };
    }
    const m0 = match;
    match = function (c, event) { return !jb1Hold(event) && m0.apply(this, arguments); };
    return true;
}
applyJB1Gates();

// FX2(2026-12-24, 루카 "설계만 있고 구현 전인 것들 전부 구현"): 올해의 초점 '휴식' · '일'의 실제 효과(docs/f1d4a/D-FX2_FOCUS_REST_WORK_r1.md)
// 꺼짐으로 제출한 뒤 2026-12-28 활성화. 꺼지면 아무 함수도 감싸지 않는다(b2FocusWeight · u3FocusNote 원래 함수 그대로).
// 기존 초점과 같은 방식: 직접 고른 초점이 유지되는 동안(FK-1) 사건 가중치만 바꾼다. S · 능력치 · hp · 판정 확률은 건드리지 않고 난수를 부르지 않으며, 자격 없는 사건을 만들지 않는다. 배율 · 분류는 모두 게임 고유 규칙(원작 근거 아님).
//   rest = 쉬어 가는 사건(목록) ×1.5 · 던전 사건과 크게 다칠 수 있는 사건(결과 hp 가 riskHp 이하) ×0.7. 예전에는 던전 ×0.7 뿐이라 던전에 가지 않는 직업에는 효과가 없었다
//   work = 직업이 없는 유년기(child)에 품삯 · 심부름 · 직업 선택 사건(목록) ×1.5. 다른 직업의 '일'은 예전 분류 그대로
const FX2_GATES = { rest: true, work: true };   // 2026-12-28 활성화(루카 결정 카드 '둘 다 켜기', ChatGPT FX2 · FK-1 재검수 1차 통과 뒤). 초점을 고르지 않은 생애 · 기준선은 그대로
const FX2_DATA = Object.freeze({ riskHp: -10,
    calm: Object.freeze(['tavern', 'local_tavern', 'festival', 'b4_monster_festival', 'seasonal_fair', 'street_performance', 'old_friend', 'family_gathering', 'retired_days', 'b2_treatment']),
    childWork: Object.freeze(['market', 'neighborhood_help', 'street_performance', 'seasonal_fair', 'career_choice', 'jb1_work_again']) });   // jb1_work_again = JB1 의 직업 다시 고르기(2026-12-30 합친 판)
let fx2Applied = false; const fx2RiskById = new Map();   // S 밖
function fx2Risky(e) {   // 읽기만. 처음 볼 때 한 번 분류한다(뒤에 등록되는 사건도 포함하려고 미리 만들지 않는다)
    if (!fx2RiskById.has(e.id)) {
        const c = e.cond || {};
        fx2RiskById.set(e.id, (EVENT_AREA[e.id] || []).includes('dungeon') || !!c.dungeonReach || b2EventFx(e).some(fx => typeof fx.hp === 'number' && fx.hp <= FX2_DATA.riskHp));
    }
    return fx2RiskById.get(e.id);
}
function applyFx2Gates(G = FX2_GATES) {
    if (fx2Applied) return false;
    for (const k of Object.keys(G)) if (!['rest', 'work'].includes(k) || typeof G[k] !== 'boolean') throw new Error('FX2: 관문 키 · 값 오류 ' + k);
    fx2Applied = true;
    if (!B2_GATES.focus || !(G.rest || G.work)) return false;
    const weight0 = b2FocusWeight, note0 = u3FocusNote;
    const common = e => {   // 초점과 무관한 공통 가중치(보호자 등) = 초점을 잠시 자동으로 두고 원래 함수를 부른 값. 원래 함수에 공통 항이 늘어도 빠지지 않는다(ChatGPT FX2 1차 2026-12-24)
        const ui = b2FocusUi; b2FocusUi = 'auto';
        try { return weight0(e); } finally { b2FocusUi = ui; }
    };
    b2FocusWeight = function (e) {   // 새 배율 대상만 배율 × 공통 가중치. 나머지는 모두 원래 함수의 값 그대로
        const f = e ? b2FocusNow() : null;
        if (G.rest && f === 'rest') {
            if (FX2_DATA.calm.includes(e.id)) return B2_DATA.focusMul * common(e);
            if (fx2Risky(e)) return B2_DATA.focusRestDungeon * common(e);
        }
        if (G.work && f === 'work' && S.job === 'child' && FX2_DATA.childWork.includes(e.id)) return B2_DATA.focusMul * common(e);
        return weight0(e);
    };
    u3FocusNote = function (sel) {
        const once = ' 바꾸기 전까지 해마다 계속 적용됩니다.';   // FK-1(2026-12-26 main 20c84f1 맞춤): 고른 초점은 바꿀 때까지 유지
        if (!sel.disabled && G.rest && sel.value === 'rest') return `쉬어 가는 사건이 나올 비중은 ${B2_DATA.focusMul}배로 늘고, ${S && ['adventurer', 'supporter'].includes(S.job) ? '던전 사건과 ' : ''}크게 다칠 수 있는 사건이 나올 비중은 ${B2_DATA.focusRestDungeon}배로 줄어듭니다(그해에 나올 그런 사건이 없으면 그대로).${once}`;
        if (!sel.disabled && G.work && sel.value === 'work' && S && S.job === 'child') return `품삯을 받는 일이나 앞으로의 직업을 고르는 사건이 나올 비중이 ${B2_DATA.focusMul}배가 됩니다(그해에 나올 그런 사건이 없으면 그대로).${once}`;
        return note0(sel);
    };
    return true;
}
applyFx2Gates();

// PT5(2026-12-24, 루카 플레이 피드백 — "레벨에 비해 위업이 맞지 않달까요", 결정 카드 '뺀다(Lv.4부터 중층 이하)' 12:44Z)
// easyFeat : Lv.4 이상이면 층이 상층 · 중층으로 적힌 던전 사건(W15_PLACE)에서 얻는 위업을 쌓지 않는다. 돈 · 힘 · 체력 · 도달 층 등 다른 결과와 판정은 그대로.
//   층이 적히지 않은 던전 사건(w3_guild_quest · high_excelia · w15_irregular 등)과 던전 밖 사건(wargame · city_disaster 등)은 대상이 아니다.
//   이미 쌓은 위업은 줄이지 않는다. 레벨업 조건 · 계산(tryLevelUp)은 그대로. 선택지 힌트에서도 '위업'을 뺀다(얻지 못하는 것을 보이지 않게).
// 등급: '낮은 층의 일은 높은 레벨에게 위업이 되지 않는다'는 방향은 원작 추론(권 · 쪽 미확인), Lv.4 라는 경계와 층 묶음은 게임 고유 규칙.
// 2026-12-25 활성화(루카 결정 카드 '둘 다 켠다', ChatGPT PT5 · PT6 1차 통과 뒤). 끄면 함수를 감싸지 않으므로 사건 · 난수 · 상태 모두 그대로. 새 난수 지점 없음.
const PT5_GATES = { easyFeat: true };
const PT5_DATA = Object.freeze({ minLevel: 4, places: Object.freeze(['upper', 'middle']) });
function pt5EasyFeat(s) {   // 읽기만. 지금 사건이 이 사람에게 위업이 되지 않는 쉬운 사건인지
    const id = s && s.currentEventId;
    return !!s && s.level >= PT5_DATA.minLevel && typeof id === 'string' && Object.prototype.hasOwnProperty.call(W15_PLACE, id) && PT5_DATA.places.includes(W15_PLACE[id]);
}
if (PT5_GATES.easyFeat) {
    const a0 = applyEffects, h0 = fxHintParts;
    applyEffects = function (fx, token) {
        return a0.call(this, fx && Number(fx.feat) > 0 && pt5EasyFeat(S) ? { ...fx, feat: 0 } : fx, token);
    };
    fxHintParts = function (fx) {
        const out = h0.apply(this, arguments);
        return pt5EasyFeat(S) ? out.filter(x => x !== '위업') : out;
    };
}

// PT6(2026-12-24, 루카 플레이 피드백 — "발리스가 0인데 약을 사먹는다는 선택지는 좀 그런 거 아닐까요?", 결정 카드 '못 고르게 한다' 14:37Z)
// needMoney : 고르면 바로 돈이 나가는 선택지(fx.valis < 0)와 값을 치르는 거래 판정(PT6_DATA.deals)은 가진 돈이 그 값보다 적으면 보이지 않는다.
//   값은 실제로 내는 돈이다(18세 전 집안 분담 뒤). 고향에서 어른과 함께 사는 18세 전 아이는 모자란 돈을 집에서 내 주므로 막지 않는다.
//   남는 선택지가 하나도 없으면(모임 · 부모님 안부) 기존 규칙(E-1.2 ⑩)대로 그해 후보에서 빠진다.
//   예외: 감기(sick)의 약은 막지 않는다 — 돈이 없으면 얻어 먹는 것으로 글을 바꿨다(EL). 판정에 실패해 잃는 돈(벌금 · 손해)은 값이 아니므로 대상이 아니다.
// 등급: 게임 고유 규칙. 2026-12-25 활성화(루카 결정 카드 '둘 다 켠다', ChatGPT PT5 · PT6 1차 통과 뒤). 끄면 함수를 감싸지 않으므로 사건 · 난수 · 상태 모두 그대로. 새 난수 지점 없음.
const PT6_GATES = { needMoney: true };
const PT6_DATA = Object.freeze({ exempt: Object.freeze(['sick']), deals: Object.freeze(['hieroglyph_unlock', 'craft_drop_weapon']) });
function pt6Cost(ch, e) {   // 읽기만. 고르려면 있어야 하는 돈(없으면 0)
    if (!e || PT6_DATA.exempt.includes(e.id)) return 0;
    const deal = PT6_DATA.deals.includes(e.id) && ch.chance && ch.chance.ok && ch.chance.ok.fx, v = Number((deal || ch.fx || {}).valis);
    return v < 0 ? Math.abs(b2fChildShare('valis', v)) : 0;
}
function pt6HomePays(s) {   // 고향에서 부모나 돌봐 주는 어른과 사는 18세 전 아이
    return s.age < B2F_DATA.adultAge && !!s.location && !!s.origin && s.location.regionId === s.origin.id && (b2fLivingParents().length > 0 || !!(s.household && s.household.guardian));
}
if (PT6_GATES.needMoney) {
    const v0 = choiceVerdict;
    choiceVerdict = function (ch, e) {
        const r = v0.apply(this, arguments);
        if (!r.ok || !S) return r;
        const need = pt6Cost(ch, e);
        return need > Math.max(0, Number(S.valis) || 0) && !pt6HomePays(S) ? { ok: false, reason: 'money_short' } : r;
    };
}

// PT4(2026-12-23, 루카 플레이 피드백 — "파밀리아 일원이 상단 여행을 바로 갈 수 있는 것은 그렇다, 주신에 따라 다를 것 같다")
// travelPermit : 상단 동행 사건(travel_offer)의 "합류한다"를 무소속에게만 그대로(판정 없이) 보이고, 파밀리아 소속에게는 "주신에게 허락을 구한다"(판정)로 바꾼다.
//   소속마다 보이는 허락 선택지는 정확히 하나 → 보이는 선택지 수는 켜기 전과 같은 2개. "지금의 생활을 지킨다"는 그대로 마지막.
//   성공 확률 = p + 레벨 × per(레벨이 높을수록 파밀리아가 오래 비우게 두기 어렵다). Lv.1 기준 너그러움 90% · 다정함 70% · 신중함 50% · 엄격함 25%.
//   신중함은 notFamiliaIn 으로 "나머지 전부"라 목록에 없는 파밀리아가 생겨도 선택지가 빠지지 않는다.
//   허락하면 켜기 전과 같은 결과, 거절되면 변화 없음(once 사건이라 그 생애에 다시 나오지 않는 것도 그대로).
// 등급: 주신별 묶음 · 확률 · 문구는 모두 게임 고유 규칙(원작에서 확인한 값 아님). 문구에 신의 이름 · 대사를 쓰지 않는다(원작 인물은 스쳐 지나가는 정도만 — 루카 2026-12-11).
// 꺼짐으로 제출한 뒤 2026-12-24 활성화. 꺼지면 사건 데이터 · 난수 · 상태 모두 그대로. 켜면 허락 선택지를 고를 때만 기존 chooseBody 판정 난수 1회가 쓰인다(새 난수 지점 없음).
const PT4_GATES = { travelPermit: true, promoTiming: true };   // 2026-12-24 활성화(루카 결정 카드 '둘 다 켜기', ChatGPT PT4 1차 통과 뒤). 끈 사본은 tests/lib_pt3_gates.js PT4_OFF
const PT4_DATA = Object.freeze({
    eventId: 'travel_offer', per: -0.04,
    tiers: Object.freeze([
        { p: 0.94, familiaIn: ['hermes', 'soma'], label: '주신에게 말하고 상단에 합류한다', fail: '하필 파밀리아에 일손이 모자란 때였다. 이번에는 남아 달라는 말에 짐을 풀었다.' },
        { p: 0.74, familiaIn: ['demeter', 'miach', 'takemikazuchi', 'astraea', 'hestia'], label: '주신에게 허락을 구하고 상단에 합류한다', fail: '주신은 먼 길을 걱정하며 고개를 저었다. 상단은 다른 동행자를 구해 떠났다.' },
        { p: 0.54, notFamiliaIn: ['hermes', 'soma', 'demeter', 'miach', 'takemikazuchi', 'astraea', 'hestia', 'freya', 'ares', 'kali'], label: '주신에게 허락을 구하고 상단에 합류한다', fail: '맡은 일을 오래 비울 수 없다는 대답이 돌아왔다. 상단은 다른 동행자를 구해 떠났다.' },
        { p: 0.29, familiaIn: ['freya', 'ares', 'kali'], label: '주신에게 어렵게 허락을 청한다', fail: '주신은 곁을 떠나는 것을 허락하지 않았다. 멀어지는 상단을 바라보기만 했다.' }
    ])
});
let pt4Applied = false;   // S 밖
function applyPT4Gates(G = PT4_GATES) {
    if (pt4Applied) return false;
    pt4Applied = true;
    if (!G.travelPermit) return true;
    const e = EVENTS.find(x => x && x.id === PT4_DATA.eventId), go = e && e.choices[0];
    if (!go || e.choices.length !== 2 || go.cond || go.chance) throw new Error('PT4: 상단 동행 사건 구조가 다름');
    const permits = PT4_DATA.tiers.map(t => ({
        label: t.label,
        cond: t.familiaIn ? { hasFamilia: true, familiaIn: [...t.familiaIn] } : { hasFamilia: true, notFamiliaIn: [...t.notFamiliaIn] },
        chance: { p: t.p, stat: 'level', per: PT4_DATA.per, ok: { text: '주신의 허락을 얻어 길을 나섰다. ' + go.text, fx: p3n1Copy(go.fx) }, fail: { text: t.fail, fx: {} } }
    }));
    go.cond = { hasFamilia: false };
    e.choices.splice(1, 0, ...permits);
    return true;
}
applyPT4Gates();

// PT4 문구(2026-12-23, 루카 플레이 피드백 — "저기서 연장자는 대체 무슨 존재인가요?"): mentor 의 '연장자'와 b4_promotion 의 '윗사람'이 누구인지 지금 일 · 소속으로 드러낸다.
//   화면 본문만 바꾼다(PT-1 과 같은 방식): 사건 데이터 · 조건 · 효과 · 상태 · 난수 그대로라 관문 없이 넣는다. 정해진 인물이 아니라 이름 없는 사람이고 원작 인물이 아니다. 문구는 모두 게임 고유.
const PT4_WHO = Object.freeze({
    mentor: Object.freeze({ adventurer: '은퇴를 앞둔 고참 모험자', supporter: '평생 짐을 져 온 고참 서포터', blacksmith: '이름난 공방의 노장인', merchant: '거래로 알게 된 노상인', farmer: '이웃 밭의 나이 든 농부', healer: '치료소를 오래 지켜 온 노치유사', guild_staff: '퇴직을 앞둔 선배 직원', soldier: '제대를 앞둔 고참 병사', waitstaff: '가게를 오래 지켜 온 주방장' }),
    mentorElse: '동네에서 오래 존경받아 온 어르신',
    boss: Object.freeze({ blacksmith: '공방 주인', merchant: '상점 주인', farmer: '농장 주인', healer: '치료소 원장', guild_staff: '길드 상관', soldier: '부대장', waitstaff: '가게 주인', supporter: '늘 짐을 맡기던 파티의 대장' }),
    bossFamilia: '파밀리아 간부', lateAge: 45, lateYears: 5
});
function pt4MentorText() {   // 읽기만
    const w = Object.prototype.hasOwnProperty.call(PT4_WHO.mentor, S.job) ? PT4_WHO.mentor[S.job] : PT4_WHO.mentorElse;
    const who = (S.familia && (S.job === 'adventurer' || S.job === 'supporter') ? '같은 파밀리아의 ' : '') + w;
    return S.phase >= PT4_WHO.lateAge ? `배움에는 늦은 때가 없다며, ${who}${josa(who, '이가')} 평생 쌓은 경험을 전해 주겠다고 했다.` : `당신의 성실함을 눈여겨본 ${who}${josa(who, '이가')} 자신의 경험을 전해 주겠다고 했다.`;
}
function pt4PromotionText(e) {   // 읽기만. 자격이 생긴 지 lateYears 년이 넘었으면 '이제야'
    const R = S.b4JobRank, N = R && W3B4_DATA.rankNames[R.job]; if (!N || R.offer == null) return e.text;
    const y = S.age - R.since, inFam = !!S.familia && (R.job === 'supporter' || (R.job !== 'soldier' && JOB_FAMILIA[S.familia.id] === R.job));
    const who = inFam ? PT4_WHO.bossFamilia : (PT4_WHO.boss[R.job] || '윗사람');
    return `${JOB_LABELS[R.job] || R.job} 일을 한 지 ${y}년, ${who}${josa(who, '이가')} ${y - W3B4_DATA.rankYears[R.offer] > PT4_WHO.lateYears ? '이제야 ' : ''}'${N[R.offer]}' 자리를 맡아 달라고 했다.`;
}
{   // 기존 화면 문구 함수 감싸기(파일 중간 줄을 바꾸지 않기 위해). 실패하면 원래 문구.
    const m0 = ptEventText, p0 = b4EventText;
    ptEventText = function (e) { try { if (e && e.id === 'mentor' && S) return pt4MentorText(); } catch (_) {} return m0.apply(this, arguments); };
    b4EventText = function (e) { try { if (e && e.id === 'b4_promotion' && S) return pt4PromotionText(e); } catch (_) {} return p0.apply(this, arguments); };
}

// PT4 promoTiming(2026-12-23, 같은 피드백 — 서포터 25년째에 첫 승진): 승진 제안이 기다린 햇수만큼 뽑힐 가중치를 올린다(20 → 해마다 +PT4_PROMO.perYear, 최대 maxYears 년치).
//   자격 연수(0 · 3 · 8년) · 직급 이름 · 보상은 그대로. 그해에 새로 만든 후보 레코드의 w 만 고친다(EVENTS · S 그대로, 난수 호출 수 그대로 — PT3-G 와 같은 방식).
//   길드 등록이 먼저인 해(PT3-G)에는 후보에서 빠지므로 그대로 등록이 먼저다. 꺼짐으로 제출한 뒤 2026-12-24 활성화. 꺼지면 감싸지 않는다. 값은 게임 고유 규칙.
const PT4_PROMO = Object.freeze({ id: 'b4_promotion', perYear: 80, maxYears: 5 });
function pt4PromoWait() { const R = S && S.b4JobRank; return R && R.offer != null ? Math.max(0, S.age - R.since - W3B4_DATA.rankYears[R.offer]) : 0; }
if (PT4_GATES.promoTiming) {
    const k0 = pt3gKeep;
    pt3gKeep = function (rec) {
        const keep = k0.apply(this, arguments);
        if (keep && rec && rec.id === PT4_PROMO.id) rec.w += PT4_PROMO.perYear * Math.min(PT4_PROMO.maxYears, pt4PromoWait());
        return keep;
    };
}

// PT3-B(2026-12-20, 외부 플레이 피드백 1 · 7, 반영안 docs/f1d4a/D-PT3_PLAY_FEEDBACK_r1.md, 루카 카드 "권장 순서대로 진행")
// floors  : 깊은 층 사건이 성공하면 도달 층을 기록한다(하층 조사 25 · 계층 주인 토벌 30 · 심층 원정 37 · 규격 외 몬스터 37). 층 값은 게임 고유 규칙,
//           층 구분(상층 1~12 · 중층 13~24 · 하층 25~36 · 심층 37~)은 원작 일반 설정이나 권 · 쪽 근거 없음 → 미확인.
// timeline: 시간 순서 모순 보정 — 골라이아스 첫 돌파는 Lv.3 이하만, 제노스는 중층(13층) 도달 · Lv.2 이상, 길드 모험자 등록은 Lv.1 동안 · 가중치 30 → 200(모험자가 된 첫해에 거의 바로).
//           수치 · 조건은 모두 게임 고유 규칙. 원작에서 제노스와 만나는 층은 미확인.
// 관문은 모두 꺼짐(결과가 바뀌는 기능은 켠 사본에서 먼저 측정). 꺼지면 사건 데이터 · 난수 · 상태 모두 그대로. 원작 인물 이름 · 문구 추가 없음.
const PT3_GATES = { floors: true, timeline: true };   // 2026-12-21 활성화(루카 결정 카드 '넷 다 켜고 기준선 갱신', ChatGPT PT3 재검수 1차 통과 뒤). 끈 사본은 tests/lib_pt3_gates.js PT3_ALL_OFF
const PT3_DATA = Object.freeze({
    reach: Object.freeze([['deep_floor_survey', 0, 25], ['floor_lord_hunt', 0, 30], ['expedition', 0, 37], ['legend_clash', 0, 37]]),
    goliathMaxLevel: 3, xenosMinFloor: 13, xenosMinLevel: 2, registerMaxLevel: 1, registerWeight: 200
});
let pt3Applied = false;   // S 밖
function applyPT3Gates(G = PT3_GATES) {
    if (pt3Applied) return false;
    pt3Applied = true;
    const D = PT3_DATA, ev = id => { const e = EVENTS.find(x => x && x.id === id); if (!e) throw new Error('PT3: 사건 없음 ' + id); return e; };
    if (G.floors) {
        for (const [id, ci, floor] of D.reach) {
            const c = ev(id).choices[ci];
            if (!c || !c.chance || !c.chance.ok || !c.chance.ok.fx) throw new Error('PT3: 성공 결과 없음 ' + id);
            c.chance.ok.fx.reachFloor = floor;
        }
    }
    if (G.timeline) {
        const g = ev('encounter_goliath');
        g.cond.max = { level: D.goliathMaxLevel };
        const x = ev('xenos');
        x.cond.floorReach = { min: D.xenosMinFloor };
        x.cond.min = { level: D.xenosMinLevel };
        const r = EVENTS.find(e => e && e.id === 'w3_guild_register');
        if (r) { r.cond.max = { level: D.registerMaxLevel }; r.w = D.registerWeight; }   // W3 길드 관문이 꺼져 있으면 사건이 없으므로 건너뛴다
    }
    return true;
}
applyPT3Gates();

// PT3-C(2026-12-20, 외부 플레이 피드백 3 · 5 · 6, 반영안 docs/f1d4a/D-PT3_PLAY_FEEDBACK_r1.md, 루카 카드 "권장 순서대로 진행")
// weights   : 생산계 파밀리아 추첨 가중치를 낮춘다(헤파이스토스 90 → 45 · 데메테르 50 → 25 · 미아흐 25 → 12). 이 셋은 입단하면 모험자가 아닌 직업이 된다(JOB_FAMILIA).
// talentFit : 일반 지원 · 스카우트 후보 추첨(pickFamiliaCandidate 가중치 줄에서 pt3cTalentMul 을 곱함)에서 재능을 본다 — 전투 · 마법 재능은 '모험자가 되는' 파밀리아 ×1.5, 단야/조합 재능은 헤파이스토스 · 미아흐 ×2. 추첨 난수 1회 · 지점은 그대로.
// roles     : 오라리오 항쟁 · 소동 사건에 파밀리아 역할 선택지를 더한다(가네샤 = 군중 통제 · 대피 유도, 아스트레아 = 주민 보호). 팔나 · 소속이 있을 때만 보인다.
// 수치 · 문구는 모두 게임 고유 규칙. 가네샤의 치안 역할은 원작 일반 설정(권 · 쪽 미기재 → 미확인), 본편 시점 아스트레아 파밀리아의 존속 여부는 미확인. 원작 인물 이름 없음.
// 관문은 모두 꺼짐. 꺼지면 사건 · 데이터 · 난수 · 상태 모두 그대로.
const PT3C_GATES = { weights: true, talentFit: true, roles: true };   // 2026-12-21 활성화(루카 결정 카드 '넷 다 켜고 기준선 갱신', ChatGPT PT3 재검수 1차 통과 뒤). 끈 사본은 tests/lib_pt3_gates.js PT3_ALL_OFF
const PT3C_DATA = Object.freeze({
    weights: Object.freeze({ hephaestus: 45, demeter: 25, miach: 12 }),
    combatTalents: Object.freeze(['dev_ability_hunter', 'basic_magic', 'chantless', 'rare_skill', 'liaris', 'curse']), combatMul: 1.5,
    craftTalents: Object.freeze(['dev_ability_craft']), craftFamilias: Object.freeze(['hephaestus', 'miach']), craftMul: 2,
    roleMinHp: 13
});
let pt3cApplied = false;   // S 밖
function pt3cTalentMul(famId) {   // 읽기만. 관문 talentFit 이 꺼지면 1
    if (!PT3C_GATES.talentFit || !S || !S.talent) return 1;
    const D = PT3C_DATA, t = S.talent.id;
    const adventurerFamilia = !!(MODS.familias[famId] || {}).adv && !Object.prototype.hasOwnProperty.call(JOB_FAMILIA, famId);
    if (D.combatTalents.includes(t) && adventurerFamilia) return D.combatMul;
    if (D.craftTalents.includes(t) && D.craftFamilias.includes(famId)) return D.craftMul;
    return 1;
}
function applyPT3CGates(G = PT3C_GATES) {
    if (pt3cApplied) return false;
    pt3cApplied = true;
    const D = PT3C_DATA, ev = id => EVENTS.find(x => x && x.id === id) || null;
    if (G.weights) for (const f of gachaData.familias) if (Object.prototype.hasOwnProperty.call(D.weights, f.id)) f.weight = D.weights[f.id];
    if (G.roles) {
        const hp = D.roleMinHp;
        const ganesha = { label: '가네샤 파밀리아 단원으로서 군중을 통제하고 대피로를 연다', cond: { familia: ['ganesha'], flags: ['falna'], min: { hp: hp } },
            chance: { p: 0.7, stat: 'power', per: 0.002, ok: { text: '동료 단원들과 길을 막아서며 사람들을 안전한 곳으로 이끌었다. 질서를 지킨 일로 도시의 신뢰를 얻었다.', fx: { bond: 4 } }, fail: { text: '밀려드는 사람들 사이에서 다쳤지만 끝까지 자리를 지켰다.', fx: { hp: -12, bond: 2 } } } };
        const astraea = { label: '정의의 파벌 단원답게 주민들 앞을 막아선다', cond: { familia: ['astraea'], flags: ['falna'], min: { hp: hp } },
            chance: { p: 0.65, stat: 'power', per: 0.002, ok: { text: '도망치지 못한 주민들 앞에 서서 끝까지 지켜 냈다.', fx: { bond: 5 } }, fail: { text: '주민들을 지켰지만 그 대가로 상처를 입었다.', fx: { hp: -12, bond: 3 } } } };
        for (const id of ['clash', 'city_disaster', 'b4_city_upheaval']) {
            const e = ev(id); if (!e) continue;   // b4_city_upheaval 은 B4 canonEvents 관문이 꺼지면 없다
            e.choices.push({ label: ganesha.label, cond: { familia: ['ganesha'], flags: ['falna'], min: { hp: hp } }, chance: { p: ganesha.chance.p, stat: 'power', per: ganesha.chance.per, ok: { text: ganesha.chance.ok.text, fx: { bond: 4 } }, fail: { text: ganesha.chance.fail.text, fx: { hp: -12, bond: 2 } } } });
            e.choices.push({ label: astraea.label, cond: { familia: ['astraea'], flags: ['falna'], min: { hp: hp } }, chance: { p: astraea.chance.p, stat: 'power', per: astraea.chance.per, ok: { text: astraea.chance.ok.text, fx: { bond: 5 } }, fail: { text: astraea.chance.fail.text, fx: { hp: -12, bond: 3 } } } });
        }
    }
    return true;
}
applyPT3CGates();

// PT3-D(2026-12-20, 외부 플레이 피드백 3 — 출생지별 종족, 루카 결정 2026-12-20 "종족은 90%로 강하게 기울이고")
// 엘프의 숲 출생은 엘프, 투국 텔스큐라 출생은 아마조네스가 90%. 나머지 10%는 다른 종족들이 원래 가중치 비율대로 나눈다. 다른 출신지는 지금처럼 무작위.
// 난수: startLife 의 종족 추첨(getRandomItemByWeight 1회)은 그대로 두고, 가중치 키만 pt3dRaceKey 가 돌려준다(새 난수 지점 없음). 직접 고른 출생지에도 같은 규칙.
// 등급: 텔스큐라 = 아마조네스의 나라 · 엘프의 숲 = 엘프의 땅은 원작 일반 설정(권 · 쪽 미기재 → 미확인). 90% 라는 값은 게임 고유 규칙.
// 아마조네스는 여성만(W14 기존 규칙)이므로 텔스큐라 출생은 대부분 여성이 된다. 관문은 꺼짐. 꺼지면 키 'weight' 를 돌려주고 종족 객체에 아무것도 덧붙이지 않는다.
const PT3D_GATES = { originRace: true };   // 2026-12-21 활성화(루카 결정 카드 '넷 다 켜고 기준선 갱신', ChatGPT PT3 재검수 1차 통과 뒤). 끈 사본은 tests/lib_pt3_gates.js PT3_ALL_OFF
const PT3D_DATA = Object.freeze({ originRace: Object.freeze({ elven_forest: 'elf', telskyura: 'amazon' }), share: 0.9 });
// 종족 객체는 그대로 두고(S.race 가 같은 객체를 가리킨다), 출신지별 가중치를 열거되지 않는 속성(pt3w_<출신지>)으로 덧붙인다 → JSON · 화면 불변.
let pt3dApplied = false;   // S 밖
function applyPT3DGates(G = PT3D_GATES) {
    if (pt3dApplied) return false;
    pt3dApplied = true;
    if (!G.originRace) return true;
    for (const [oid, forced] of Object.entries(PT3D_DATA.originRace)) {
        const others = gachaData.races.filter(r => r.id !== forced).reduce((a, r) => a + r.weight, 0), share = PT3D_DATA.share;
        for (const r of gachaData.races) Object.defineProperty(r, 'pt3w_' + oid, { value: r.id === forced ? others * share / (1 - share) : r.weight, enumerable: false, writable: false, configurable: false });
    }
    return true;
}
function pt3dRaceKey(origin) {   // startLife 의 종족 추첨 키. 관문 꺼짐 · 대상 아닌 출신지 = 'weight'
    try { const rn = rnRaceKey(origin); if (rn) return rn; } catch (_) {}   // RN-1(극동 르나르): 관문 꺼짐 · 극동 아님 = null → 아래 PT3-D 규칙 그대로
    try { return (PT3D_GATES.originRace && origin && Object.prototype.hasOwnProperty.call(PT3D_DATA.originRace, origin.id)) ? 'pt3w_' + origin.id : 'weight'; } catch (_) { return 'weight'; }
}
applyPT3DGates();

// PT3-G(2026-12-20, 외부 플레이 피드백 1 후속 — ChatGPT PT3 1차 "길드 등록 시점 수정은 별도 의도적 변경으로 분리하고 별도 측정")
// registerOnAdventurer: 모험자가 된 뒤 길드 등록 사건(w3_guild_register)이 그해 후보에 들어오면, 후보를 등록 하나로 좁히고 가중치를 크게 한다.
//   그해 추첨(난수 1회)은 그대로 하므로 난수 소비 횟수는 같고, '사건 없음'(가중치 5)이 뽑힐 확률은 5 / (1e9 + 5) 로 사실상 0 → 등록이 그해 사건이 된다.
//   후보 조건 판정 · 스냅숏 재검사 · showEvent 는 원래 nextYear 경로 그대로(LUCK-12 · LUCK-16 · LUCK-19 유지). 고치는 것은 그해에 새로 만든 후보 레코드의 w 뿐(EVENTS · S 그대로).
//   결과가 바뀌므로 관문 꺼짐. 꺼지면 pt3gKeep 은 언제나 true(후보 · 가중치 그대로).
// 등급: 길드에 모험자로 등록해야 던전에 들어간다는 것은 2차 자료 N-G6 지지(미확인). '모험자가 된 뒤 첫 사건'이라는 시점은 게임 고유 규칙.
const PT3G_GATES = { registerOnAdventurer: true };   // 2026-12-21 활성화(루카 결정 카드 '넷 다 켜고 기준선 갱신', ChatGPT PT3 재검수 1차 통과 뒤). 끈 사본은 tests/lib_pt3_gates.js PT3_ALL_OFF
const PT3G_DATA = Object.freeze({ id: 'w3_guild_register', w: 1e9 });
function pt3gKeep(rec, i, arr) {   // nextYear 후보 배열의 filter 콜백. 관문 꺼짐 · 모험자 아님 · 등록 후보 없음 = true
    if (!PT3G_GATES.registerOnAdventurer || !S || S.job !== 'adventurer' || !arr.some(r => r && r.id === PT3G_DATA.id)) return true;
    if (rec && rec.id === PT3G_DATA.id) { rec.w = PT3G_DATA.w; return true; }
    return false;
}

// PT3-H(2026-12-22, 외부 플레이 피드백 추가 2건, 루카 결정 카드 '9로 낮춤(게임 고유 상한)' 2026-12-22 11:04Z)
// levelCap  : 레벨 상한 12 → 9. 레벨업 조건 줄(tryLevelUp)의 상한만 pt3hLevelCap() 으로 바꾼다. 위업 · 능력치 조건 · 계산은 그대로.
//             등급: 원작에서 확인된 것은 '알려진 최고 레벨 Lv.9'(고증 등록부 C5-15)이고 상한 규정은 아니다 → 9 라는 상한은 '원작에 알려진 최고 레벨에 맞춘 게임 고유 규칙'.
// upperBoss : 상층 터주급 토벌 의뢰(floor_boss_upper)는 Lv.2 까지만 후보가 된다(높은 레벨인데 상층 터주급을 파티를 모아 토벌하는 서술이 어색하다는 피드백). 값은 게임 고유 규칙.
//             r2(루카 2026-12-23 요청 "최대 레벨 2로 제한, 레벨 3 이상부터는 아주 가끔 상층의 이레귤러를 해결해 달라는 의뢰"): 같은 관문으로
//             새 던전 사건 pt3h_upper_irregular(Lv.3 이상 · 가중치 3 · 쉬는 해 8)을 더한다. 위업 · 레벨 변화 없음(보수 · 인연 · 힘만), 실패는 가벼운 부상.
//             사건 이름 · 문구 · 수치는 모두 게임 고유 규칙(원작 인물 · 고유 명칭 없음). W15 신참 이레귤러 보정 대상(W15_IRREGULAR)이 아니다.
// 관문은 꺼짐으로 제출(켠 사본에서 먼저 측정) → 2026-12-23 활성화(루카 결정 카드 07:54Z "둘 다 켜고 기준선 갱신", ChatGPT r2 보강 1차 통과 뒤): 관문 2개 true. 활성화 전 구성은 tests/lib_pt3_gates.js PT3H_OFF 끈 사본. 꺼지면 상한 = MAX_LEVEL, 사건 데이터 · 난수 · 상태 모두 그대로. 새 난수 지점 없음.
const PT3H_GATES = { levelCap: true, upperBoss: true };
const PT3H_DATA = Object.freeze({ levelCap: 9, upperBossId: 'floor_boss_upper', upperBossMaxLevel: 2 });
const PT3H_IRREGULAR_EVENT = { id: 'pt3h_upper_irregular', w: 3, cool: 8, cond: { dungeonReach: true, canEnterDungeon: true, flags: ['falna'], job: ['adventurer'], age: [18, 80], min: { level: 3 } }, text: '상층에 그 층에 있을 리 없는 강한 몬스터가 나타나 하급 모험자들이 다치고 있다는 소식이 들어왔다. 길드가 상급 모험자인 당신에게 해결을 의뢰했다.', choices: [
    { label: '직접 내려가 해결한다', chance: { p: 0.8, stat: 'power', per: 0.001, ok: { text: '상층으로 내려가 이레귤러를 처리하고, 몰려 있던 하급 모험자들을 지상까지 데려왔다.', fx: { valis: 3000, bond: 3, power: 2 } }, fail: { text: '처리는 했지만 하급 모험자들을 감싸다가 상처를 입었다.', fx: { hp: -15, valis: 1500, bond: 2 } } } },
    { label: '파벌의 후배들을 이끌고 간다', text: '후배들을 앞세우고 뒤를 받쳐 주며 이레귤러를 정리했다. 후배들에게 좋은 경험이 되었다.', fx: { valis: 1500, bond: 4 } },
    { label: '다른 일이 있어 정중히 거절한다', text: '의뢰를 사양했다. 며칠 뒤 다른 상급 모험자가 처리했다는 소식을 들었다.', fx: {} }] };
let pt3hApplied = false;   // S 밖
function pt3hLevelCap() {   // 읽기만. 관문 꺼짐 = MAX_LEVEL
    return PT3H_GATES.levelCap ? Math.min(MAX_LEVEL, PT3H_DATA.levelCap) : MAX_LEVEL;
}
function applyPT3HGates(G = PT3H_GATES) {
    if (pt3hApplied) return false;
    pt3hApplied = true;
    if (G.upperBoss) {
        const e = EVENTS.find(x => x && x.id === PT3H_DATA.upperBossId);
        if (!e) throw new Error('PT3-H: 사건 없음 ' + PT3H_DATA.upperBossId);
        e.cond.max = Object.assign({}, e.cond.max, { level: PT3H_DATA.upperBossMaxLevel });
        const D = p3n1Copy(PT3H_IRREGULAR_EVENT);
        if (EVENTS.some(x => x && x.id === D.id)) throw new Error('PT3-H: 사건 중복 ' + D.id);
        const i = EVENTS.indexOf(e); EVENTS.splice(i + 1, 0, D); EVENT_AREA[D.id] = ['dungeon'];
    }
    return true;
}
applyPT3HGates();

// RN-1(2026-12-24, 루카 요청 "극동에서 르나르가 더 자주 태어나게" — 안을 만들고 생애 결과 차이를 재기)
// 극동 출생만 르나르 비율을 RN_DATA.share 로 올린다. 나머지 종족은 원래 가중치 비율대로 남은 몫을 나눈다. 다른 출신지는 그대로.
// 난수: PT3-D 와 같다. startLife 의 종족 추첨(getRandomItemByWeight 1회)은 그대로 두고 가중치 키만 바꾼다(새 난수 지점 없음). 직접 고른 출생지에도 같은 규칙.
// 등급: 비율(극동 5% · 그 밖 0.4%)은 게임 고유 규칙. 원작에서 확인되는 것은 르나르인 산죠노 하루히메가 극동 귀족 출신이라는 사례(2차 자료: 일본어 위키백과)까지이고,
//       '르나르는 극동 출신이 많다 · 희귀하다'는 종족 전체의 서술은 권 · 쪽을 찾지 못해 미확인이다(data.js 종족 설명 문구는 그대로 둔다).
// 관문은 꺼짐으로 제출(켠 사본에서만 측정) → 2026-12-25 활성화. 꺼지면 rnRaceKey 는 null 이고 종족 객체에 아무것도 덧붙이지 않는다.
const RN_GATES = { farEast: true };   // 2026-12-25 활성화(루카 결정 카드 05:29Z "5%로 켜기", ChatGPT RN-1 1차 통과 뒤). 끈 사본은 tests/lib_pt3_gates.js RN_OFF
const RN_DATA = Object.freeze({ originId: 'far_east', raceId: 'renard', share: 0.05 });
let rnApplied = false;   // S 밖
function applyRNGates(G = RN_GATES) {
    if (rnApplied) return false;
    rnApplied = true;
    if (!G.farEast) return true;
    const share = RN_DATA.share, others = gachaData.races.filter(r => r.id !== RN_DATA.raceId).reduce((a, r) => a + r.weight, 0);
    for (const r of gachaData.races) Object.defineProperty(r, 'rnw_' + RN_DATA.originId, { value: r.id === RN_DATA.raceId ? others * share / (1 - share) : r.weight, enumerable: false, writable: false, configurable: false });
    return true;
}
function rnRaceKey(origin) {   // 관문 꺼짐 · 극동 아님 = null
    return (RN_GATES.farEast && origin && origin.id === RN_DATA.originId) ? 'rnw_' + RN_DATA.originId : null;
}
applyRNGates();

// [LT-R4 실제 플레이 생명표 열] 설계 D-LT_REAL_PLAY_LIFE_TABLE r7 §8, 게임 고유 운영 규칙 · 원작 통계 아님. (블록 머리에 "// ── " 를 쓰지 않는다 — W15-0b)
// 관문 LT_REAL_GATES.show 꺼짐이면 아무것도 하지 않는다(G-6: 실제 열 표시 · 스냅숏 병합은 루카 승인). 표시 전용 — S · 난수 · 사망 판정 무관.
// 자료 LT_REAL_TABLE_DATA 는 재연 검증을 통과한 기록의 무리별 · 나이별 사망 건수만 담는다(lt_r3/aggregate.js 가 이 한 줄만 바꿈, 스냅숏 PR).
// 표본 기준(LT-6): 무리 n ≥ 200 이어야 표를 보인다(못 넘으면 '자료 모으는 중(n/200)'), 구간 시작 생존 수 lx ≥ 30 미만 칸은 '표본 부족'. 구간 사망률 95% 범위는 Wilson.
const LT_REAL_GATES = { show: false };
const LT_REAL_MIN_N = 200, LT_REAL_MIN_LX = 30;
const LT_REAL_TABLE_DATA = Object.freeze({"base":"실제 플레이 — 재연 검증 통과 · 무작위 시드 · 같은 시드 1건, 규칙판 602675e","ruleset":"602675e","asOf":null,"lives":0,"groups":{},"side":{"typed":0,"again":0}});
function ltRealTableData() { return LT_REAL_TABLE_DATA; }
function ltWilson(k, n, z = 1.96) {   // 이항 비율 k/n 의 Wilson 점수 구간 [낮음, 높음]
    if (!(n > 0)) return [0, 0];
    const p = k / n, z2 = z * z, den = 1 + z2 / n, mid = (p + z2 / (2 * n)) / den, half = (z / den) * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));
    return [Math.max(0, mid - half), Math.min(1, mid + half)];
}
function ltRealRender() {
    if (typeof document === 'undefined' || !LT_REAL_GATES.show || !W15_GATES.record) return;
    const box = document.getElementById('w15-death'), rec = w15Last;
    if (!box || !rec) return;
    const old = document.getElementById('lt-real'); if (old && old.parentNode) old.parentNode.removeChild(old);
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; };
    const T = ltRealTableData(), g = T && T.groups && T.groups[rec.group], n = g ? g.n : 0, label = W15_LABEL.group[rec.group];
    const det = el('details', 'w15-table lt-real'); det.id = 'lt-real';
    const src = `출처: 실제 플레이 — 익명 통계에 동의한 플레이어의 생애 ${Number(T.lives || 0).toLocaleString('ko-KR')}건(재연 검증 통과, 규칙판 ${T.ruleset}${T.asOf ? `, 집계일 ${T.asOf}` : ''}). 원작 통계가 아니며, 보낸 사람만의 결과라 치우칠 수 있다(끝까지 플레이한 생애만 · 동의한 사람만). 모의 표와 합치지 않는다.`;
    if (n < LT_REAL_MIN_N) {
        det.appendChild(el('summary', null, `실제 플레이 생명표 — ${label}: 자료 모으는 중(${n}/${LT_REAL_MIN_N})`));
        det.appendChild(el('p', 'w15-src', src));
        box.appendChild(det); return;
    }
    const before = w15DiedBefore(g, rec.age);
    box.appendChild(el('p', 'w15-pos lt-real-pos', `실제 플레이에서는 같은 무리 1,000명 중 약 ${Math.round(1000 * before / n)}명이 ${rec.age}세가 되기 전에 세상을 떠났다.`));
    det.appendChild(el('summary', null, `실제 플레이 생명표 — ${label} (${n.toLocaleString('ko-KR')}명)`));
    const tb = el('table'); const hr = el('tr'); for (const h of ['나이', '살아 있던 수(1,000명 기준)', '이 구간 사망률', '95% 범위', '그중 사고 · 사건']) hr.appendChild(el('th', null, h)); tb.appendChild(hr);
    for (const r of w15BandRows(g)) {
        if (!r.lx) continue;
        const tr = el('tr'), last = r.hi >= 9999, few = r.lx < LT_REAL_MIN_LX, ci = ltWilson(r.dx, r.lx);
        const cells = [last ? `${r.lo}세 이상` : `${r.lo} ~ ${r.hi}세`, Math.round(1000 * r.lx / n)].concat(few ? ['표본 부족', '—', '—'] : [(100 * r.qx).toFixed(1) + '%', `${(100 * ci[0]).toFixed(1)} ~ ${(100 * ci[1]).toFixed(1)}%`, r.dx ? Math.round(100 * r.ex / r.dx) + '%' : '—']);
        for (const v of cells) tr.appendChild(el('td', null, v));
        tb.appendChild(tr);
    }
    det.appendChild(tb);
    det.appendChild(el('p', 'w15-src', src));
    box.appendChild(det);
}
if (LT_REAL_GATES.show) {   // 관문이 꺼져 있으면 감싸지도 않는다(w15Render 원본 그대로)
    const w15Render0 = w15Render;
    w15Render = function (s) { const r = w15Render0.apply(this, arguments); try { ltRealRender(); } catch (_) {} return r; };
}
