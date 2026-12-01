#!/bin/bash
# N4B 변이 시험: 임시 사본의 script.js 에 변이 1개씩 넣고 tests/n4b_test.js 가 실패(잡음)하는지 확인한다. 저장소 파일은 바꾸지 않는다.
set -u
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
mut() { local name="$1" from="$2" to="$3" tmp; tmp=$(mktemp -d); cp -r "$ROOT"/{data.js,events.js,script.js,core} "$tmp"/
  python3 - "$tmp/script.js" "$from" "$to" <<'PY' || { echo "$name: PATCH_FAIL"; return; }
import sys; p,a,b=sys.argv[1:]; s=open(p,encoding='utf8').read(); n=s.count(a)
assert n==1, n; open(p,'w',encoding='utf8').write(s.replace(a,b))
PY
  if F1_GAME_ROOT="$tmp" timeout 1200 node "$ROOT/tests/n4b_test.js" > "$tmp/out.log" 2>&1; then echo "$name: NOT CAUGHT"; else echo "$name: CAUGHT ($(grep -c '^FAIL' "$tmp/out.log") FAIL)"; fi; rm -rf "$tmp"; }
mut M1_auto_ignored "const auto = \$('auto'); if (auto && auto.checked) return null;" "const auto = \$('auto');"
mut M2_harness_gate_removed "if (!S || reflectionUiLifeGen !== lifeGen || lifeGen === 0) return null;" "if (!S) return null;"
mut M3_resume_reages "      if (!resume) {" "      if (true) {"
mut M4_card_rng "    const first = !(Array.isArray(S.reflections)" "    Math.random(); const first = !(Array.isArray(S.reflections)"
mut M5_dup_allowed "if (!p || list.length >= REFLECTION_MAX || list.some(r => r && r.point === p.id)) return false;" "if (!p || list.length >= REFLECTION_MAX) return false;"
mut M6_innerHTML "d.textContent = text; box.appendChild(d);" "d.innerHTML = text; box.appendChild(d);"
mut M7_no_truncate ".slice(0, REFLECTION_TEXT_MAX).join('')" ".join('')"
mut M8_other_state "    S.reflections = Object.freeze([...list," "    S.bond += 1; S.reflections = Object.freeze([...list,"
mut M9_longlived_all "if (!p || (p.longLived && !isLongLivedRace())) return null;" "if (!p) return null;"
mut M10_skip_falna_on_resume "        resume = false;
        if (falnaOfferValid())" "        const wasResume = resume; resume = false;
        if (!wasResume && falnaOfferValid())"
mut M11_storage_throws "try { return typeof localStorage !== 'undefined' && localStorage.getItem(REFLECTION_KEY) === '1'; } catch (_) { return false; }" "return typeof localStorage !== 'undefined' && localStorage.getItem(REFLECTION_KEY) === '1';"
mut M12_stale_accepted "if (!token || reflectionResume !== token || token.gen !== lifeGen) { followupDiag('reflection_stale', { point: p && p.id }); return; }" "if (!token) return;"
