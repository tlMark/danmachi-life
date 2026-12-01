// F1D4A D-6(사용자 결정 2026-12-01 D6-1 가, DECISION_LOG v39) 승인된 convertExcelia 소스 변경 되돌림 도구. 시험 하네스 전용.
// 승인된 두 곳(출생지 편향 선언 1줄 추가 · 가중치 식에 출생지 곱 1개)이 **정확히** 있을 때만 변경 전 소스로 되돌린다. 아니면 그대로 → CV-7 비교가 실패한다.
const D6_ADDED_LINE = "\n        const originId = S.origin && typeof S.origin === 'object' ? S.origin.id : S.origin, originBias = (mods && mods.origins && mods.origins[originId] && mods.origins[originId].bias) || {};   // F1D4A D-6(D6-1 가 · D6-6 가): 출생지 성장 편향. 게임 고유 수치";
const D6_NEW_WEIGHTS = 'const weights = ABILITY_KEYS.map(key => getBias(raceBias[key]) * getBias(talentBias[key]) * getBias(originBias[key]));';
const D6_OLD_WEIGHTS = 'const weights = ABILITY_KEYS.map(key => getBias(raceBias[key]) * getBias(talentBias[key]));';
const count = (s, x) => s.split(x).length - 1;
function d6SourceOk(src) { return typeof src === 'string' && count(src, D6_ADDED_LINE) === 1 && count(src, D6_NEW_WEIGHTS) === 1; }
function stripD6(src) { return d6SourceOk(src) ? src.replace(D6_ADDED_LINE, '').replace(D6_NEW_WEIGHTS, D6_OLD_WEIGHTS) : src; }
module.exports = { d6SourceOk, stripD6, D6_ADDED_LINE, D6_NEW_WEIGHTS, D6_OLD_WEIGHTS };
