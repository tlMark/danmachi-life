#!/bin/bash
# ChatGPT 1차 보강 요청(2026-12-05): G-04 문구만 이전 값으로 되돌린 격리 사본으로 4구성을 다시 돌려 이전 C8 측정값(CI run 47477282623 measure c8 B 열) 재현을 확인한다.
# 사본 A = git archive 3a502b8 그대로(새 기준선 코드), 사본 B = A 에서 events.js G-04 한 줄만 이전 문구로 치환. 저장소 파일은 바꾸지 않는다.
# 세트: A_default(기본 덤프, 기준선 48k_SHA256SUMS 와 해시 대조) · A_extra · B_extra(SIM_LIFE_DUMP_EXTRA=1, 생애별 사망 사유 포함 → 생애 대조용)
# 사용: bash run_g04_revert.sh <출력 폴더>
set -u
OUT=${1:?out}; ROOT=$(git rev-parse --show-toplevel); mkdir -p "$OUT"
A=$(mktemp -d); B=$(mktemp -d)
git -C "$ROOT" archive 3a502b8 | tar -x -C "$A"; git -C "$ROOT" archive 3a502b8 | tar -x -C "$B"
NEW='화염과 거센 물살에 노출되어 심각한 피해를 입었다.'; OLD='화염과 극도의 추위에 노출되어 심각한 피해를 입었다.'
node -e 'const fs=require("fs"),[f,a,b]=process.argv.slice(1);const s=fs.readFileSync(f,"utf8");const n=s.split(a).length-1;if(n!==1){console.error("patch 일치 "+n+"회");process.exit(3)}fs.writeFileSync(f,s.replace(a,()=>b));' "$B/events.js" "$NEW" "$OLD" || exit 3
diff -u "$A/events.js" "$B/events.js" > "$OUT/g04_revert.patch"
{ echo "start=$(date -u +%FT%TZ) node=$(node --version) os=$(uname -srm) nproc=$(nproc)"; echo "copyA=git archive 3a502b8  events.js sha256 $(sha256sum < "$A/events.js" | cut -c1-64)"; echo "copyB=copyA + g04_revert.patch  events.js sha256 $(sha256sum < "$B/events.js" | cut -c1-64)"; } | tee "$OUT/env.txt"
CFG="calendar:314159 off:314159 off:777 off:8675309"
run() { # set copy extra mode seed
  local set=$1 dir=$2 extra=$3 mode=$4 seed=$5; mkdir -p "$OUT/$set"
  SIM_RUNS=3000 SIM_SEED=$seed SIM_HP_REGEN_MODE=$mode SIM_LIFE_DUMP="$OUT/$set/life_${mode}_${seed}.json" SIM_LIFE_DUMP_EXTRA=$extra FORCE_COLOR=0 node "$dir/test_runner.js" > "$OUT/$set/tr_${mode}_${seed}.log" 2>&1
  local rc=$?; echo "exit=$rc" >> "$OUT/$set/tr_${mode}_${seed}.log"; echo "$set $mode/$seed exit=$rc" | tee -a "$OUT/env.txt"
}
for c in $CFG; do m=${c%%:*}; s=${c##*:}
  run A_default "$A" 0 $m $s & run A_extra "$A" 1 $m $s & run B_extra "$B" 1 $m $s & wait
done
echo "end=$(date -u +%FT%TZ)" | tee -a "$OUT/env.txt"
rm -rf "$A" "$B"
