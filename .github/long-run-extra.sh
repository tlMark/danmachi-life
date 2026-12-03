#!/bin/bash
# P3/N1 묶음 2 ~ 4 측정 사본 48k(사용자 승인 2026-12-03 DECISION_LOG v51: 결과가 바뀌는 묶음은 관문을 끈 채 제출, 켠 상태는 측정 사본에서만 잰다).
# 사용: bash .github/long-run-extra.sh <변형> <출력 폴더> <깨끗한 사본 48k 폴더(life_*.json · tr_*.log)>
#   변형: b2(regionFilter · localTavern · lostChildLocal) | b3(rakia) | b4(employEnd) | all(5개 모두)
# 저장소의 게임 파일은 바꾸지 않는다. git archive 로 만든 사본의 P3N1_GATES 한 줄만 치환한다(정확히 1회 일치해야 진행).
set -u
V=${1:?variant}; OUT=${2:?out}; CLEAN=${3:?clean dir}
case "$V" in
  b2) ON="regionFilter localTavern lostChildLocal" ;;
  b3) ON="rakia" ;;
  b4) ON="employEnd" ;;
  all) ON="regionFilter localTavern lostChildLocal rakia employEnd" ;;
  *) echo "unknown variant $V"; exit 2 ;;
esac
ROOT=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p "$OUT"; COPY=$(mktemp -d)
git -C "$ROOT" archive HEAD | tar -x -C "$COPY"
FROM='const P3N1_GATES = { regionFilter: false, localTavern: false, lostChildLocal: false, rakia: false, employEnd: false };'
TO='const P3N1_GATES = {'; SEP=' '
for k in regionFilter localTavern lostChildLocal rakia employEnd; do v=false; for o in $ON; do [ "$o" = "$k" ] && v=true; done; TO+="$SEP$k: $v"; SEP=', '; done; TO+=' };'
node -e '
const fs=require("fs"),[f,a,b]=process.argv.slice(1);const s=fs.readFileSync(f,"utf8");const n=s.split(a).length-1;
if(n!==1){console.error("patch 일치 "+n+"회");process.exit(3)}fs.writeFileSync(f,s.replace(a,()=>b));' "$COPY/script.js" "$FROM" "$TO" || exit 3
{ echo "variant=$V on=[$ON] head=$(git -C "$ROOT" rev-parse HEAD) node=$(node --version) start=$(date -u +%FT%TZ)"; echo "patched: $(grep -n 'const P3N1_GATES' "$COPY/script.js")";
  echo "script.js sha256 원본 $(sha256sum < "$ROOT/script.js" | cut -c1-64) / 사본 $(sha256sum < "$COPY/script.js" | cut -c1-64)"; } | tee "$OUT/env.txt"
MAX_PARALLEL=$(nproc) node "$ROOT/logs/v178_f1/tools/run48k.js" "$COPY" "$OUT/48k" > "$OUT/48k_run.out" 2>&1; echo "run48k exit=$?" | tee -a "$OUT/env.txt"
(cd "$OUT/48k" && sha256sum life_*.json tr_*.log | sort -k2) > "$OUT/48k_SHA256SUMS.txt"
node "$ROOT/logs/v178_f1/tools/compare48k.js" "$CLEAN" "$OUT/48k" > "$OUT/compare48k.txt" 2>&1; echo "compare48k exit=$?" | tee -a "$OUT/env.txt"
node "$ROOT/logs/v178_b2/tools/p3n1_stats.js" "$CLEAN" "$OUT/48k" "$OUT/p3n1_stats.json" > "$OUT/p3n1_stats.txt" 2>&1; echo "p3n1_stats exit=$?" | tee -a "$OUT/env.txt"
echo "===== compare48k ($V) ====="; cat "$OUT/compare48k.txt"
echo "===== p3n1_stats ($V) ====="; cat "$OUT/p3n1_stats.txt"
echo "end=$(date -u +%FT%TZ)" | tee -a "$OUT/env.txt"
rm -rf "$COPY"
