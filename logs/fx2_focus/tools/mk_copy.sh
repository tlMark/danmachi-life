#!/bin/bash
# FX2 측정 사본 만들기. 사용: mk_copy.sh <변형> <사본 폴더>. 저장소 파일은 바꾸지 않는다.
#   on = 관문 둘 다 켬 · 초점 자동(사람이 고르지 않은 생애) | r0 = 관문 끔 · 12세부터 해마다 휴식 | r1 = rest 켬 · 해마다 휴식
#   w1 = work 켬 · 직업 없는 동안 해마다 일(다른 때는 자동). 관문 끈 '일'은 유년기에 배율이 없어 기준선과 같다
# '해마다 고름'은 자동 초점 함수를 치환한 합성 조건(효과의 상한을 재는 용도)이며 실제 플레이의 고르는 빈도가 아니다.
set -eu
V=$1; D=$2; ROOT=$(cd "$(dirname "$0")/../../.." && pwd); mkdir -p "$D"
git -C "$ROOT" ls-files -z -- '*.js' core tests/lib ':!archive' ':!measure' ':!logs' | (cd "$ROOT" && tar --null -T - -c) | tar -x -C "$D"
node - "$D/script.js" "$V" <<'N'
const fs = require('fs'), [, , f, v] = process.argv; let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error('일치 1회 아님: ' + a.slice(0, 50)); s = s.replace(a, () => b); };
const M = { on: ['true', 'true', 'null'], r0: ['false', 'false', "'rest'"], r1: ['true', 'false', "'rest'"], w1: ['false', 'true', "(S.job === 'child' ? 'work' : null)"] }[v];
if (!M) throw new Error('모르는 변형 ' + v);
rep(s.match(/const FX2_GATES = \{[^}]*\};/)[0], `const FX2_GATES = { rest: ${M[0]}, work: ${M[1]} };`);
const h = s.match(/function b2FocusAuto\(\) \{[^\n]*\n    return null;\n/)[0]; rep(h, h.replace('return null;', `return ${M[2]};`));
fs.writeFileSync(f, s);
N
