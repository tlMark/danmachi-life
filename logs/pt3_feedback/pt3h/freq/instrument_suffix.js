
// ===== 측정 사본 전용(PT3-H r2 빈도 측정, 2026-12-23). 저장소 게임 파일에는 없음. 난수 · S 쓰기 0 =====
var __pt3hm = null;
function __pt3hmReset() { __pt3hm = { drawYears: 0, eligYears: 0, eligYearsNoCool: 0, candYears: 0, shown: 0, wSum: 0, pSum: 0, lv3Years: 0 }; }
__pt3hmReset();
function __pt3hmTake() { const r = __pt3hm; __pt3hmReset(); return r; }
{
    const g0 = getRandomItemByWeight;
    getRandomItemByWeight = function (items, key) {
        try {
            if (key === 'w' && Array.isArray(items) && items.length && items[items.length - 1] && items[items.length - 1].none === true && S && !S.cause) {
                const m = __pt3hm; m.drawYears++;
                if ((S.level || 0) >= 3) m.lv3Years++;
                const ev = EVENTS.find(x => x && x.id === 'pt3h_upper_irregular') || PT3H_IRREGULAR_EVENT;
                const cs = eventCondSnapshot(ev.cond);
                const elig = cs.ok && match(cs.snap, ev);
                if (elig) {
                    m.eligYears++;
                    const last = S.lastEventPhase[ev.id], count = S.eventCounts[ev.id] || 0;
                    if (!(last != null && S.phase - last < (ev.cool || 2)) && count < (ev.maxTimes || 2)) m.eligYearsNoCool++;
                }
                const rec = items.find(x => x && x.id === 'pt3h_upper_irregular');
                if (rec) { m.candYears++; const tot = items.reduce((a, x) => a + (x[key] || 0), 0); m.wSum += rec[key]; m.pSum += rec[key] / tot; }
            }
        } catch (_) {}
        return g0.apply(this, arguments);
    };
    const s0 = showEvent;
    showEvent = function (e) { try { if (e && e.id === 'pt3h_upper_irregular') __pt3hm.shown++; } catch (_) {} return s0.apply(this, arguments); };
}
