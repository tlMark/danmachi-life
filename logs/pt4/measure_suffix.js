
// ===== 측정 사본 전용(PT4). 저장소 게임 파일에는 없음. 난수 · S 쓰기 0 =====
var __pt4m = { travel: {}, promo: {}, lives: 0 };
{
    const s0 = showEvent, c0 = choose;
    showEvent = function (e) {
        try {
            if (e && e.id === 'b4_promotion' && S.b4JobRank && S.b4JobRank.offer != null) { const R = S.b4JobRank, k = R.offer + ':' + (S.age - R.since - W3B4_DATA.rankYears[R.offer]); __pt4m.promo[k] = (__pt4m.promo[k] || 0) + 1; }
        } catch (_) {}
        return s0.apply(this, arguments);
    };
    choose = function (ch) {
        let k = null;
        try { if (S.currentEventId === 'travel_offer') k = [S.familia ? S.familia.id : 'none', S.level || 0, ch.chance ? 'permit' : /^상단에/.test(ch.label) ? 'go' : 'stay', S.bond, S.valis]; } catch (_) {}
        const r = c0.apply(this, arguments);
        try { if (k) { const t = k[2] === 'permit' ? ((S.logHistory || []).some(h => /주신의 허락을 얻어/.test(h.text)) ? 'permit_ok' : 'permit_no') : k[2]; const q = k[0] + '|' + t; __pt4m.travel[q] = (__pt4m.travel[q] || 0) + 1; } } catch (_) {}
        return r;
    };
}
