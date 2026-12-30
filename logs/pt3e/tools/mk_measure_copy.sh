#!/bin/bash
# PT3-E 측정 사본 만들기. 저장소의 게임 · 시험 파일은 바꾸지 않는다.
# 사용: mk_measure_copy.sh <사본 폴더> <academy true|false> <practice true|false>
#   - 관문 줄을 맞추고, 생애별 기록(SIM_LIFE_DUMP)에 학구 기록을 덧붙인다(읽기 전용).
#   - practice=true 이면 하네스의 던전 불변식 두 곳에 '학생의 실습 사건 1개'만 예외로 넣는다. 이 예외는 사본에만 있다(D-2 는 루카 승인 전).
set -e
R=$(cd "$(dirname "$0")/../../.." && pwd); D=$1; A=$2; P=$3
[ -n "$D" ] && [ ! -e "$D" ] || { echo "사본 폴더를 새로 지정"; exit 2; }
mkdir -p "$D/tests"; cp "$R"/*.js "$R/index.html" "$R/style.css" "$D/"; cp -r "$R/core" "$D/"; cp -r "$R/tests/lib" "$D/tests/"
node - "$D" "$A" "$P" <<'JS'
const fs = require('fs'), [, , D, A, P] = process.argv;
const patch = (f, list) => { let s = fs.readFileSync(`${D}/${f}`, 'utf8'); for (const [a, b] of list) { if (s.split(a).length !== 2) throw new Error(`${f}: 1회 일치 아님 — ${a.slice(0, 70)}`); s = s.replace(a, () => b); } fs.writeFileSync(`${D}/${f}`, s); };
if (A !== 'false' || P !== 'false') patch('script.js', [['const PT3E_GATES = { academy: false, practice: false };', `const PT3E_GATES = { academy: ${A}, practice: ${P} };`]]);
const T = [['fam: !!(S.familiaHistory || []).length, falna:', `ac: S.academy ? { ...S.academy } : null, lv18: (S.levelHistory || []).filter(h => h.age < 18).reduce((m, h) => Math.max(m, h.to), 0), talent: S.talent.id, origin: S.origin.id, cause0: S.cause, age0: S.age, everEmp: S.employer ? S.employer.id : null, fam: !!(S.familiaHistory || []).length, falna:`]];
if (P === 'true') T.push(["const okJob = jobs.includes('adventurer')", "const okJob = id === 'pt3e_practice' || jobs.includes('adventurer')"],
  ["(S.job === 'adventurer' || S.job === 'supporter')))", "(S.job === 'adventurer' || S.job === 'supporter' || (S.job === 'student' && event.id === 'pt3e_practice'))))"]);
patch('test_runner.js', T);
JS
grep -n 'const PT3E_GATES' "$D/script.js"
