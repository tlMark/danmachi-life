#!/usr/bin/env bash
# 기준선 baseline_main_d938034 재생성 · 대조(ChatGPT 1차 QA 2026-12-06 B2). 사용: bash repro_baseline.sh <출력 폴더>
# git archive d938034 깨끗한 사본에서 tr 2개 · digest10 · 48k 를 다시 만들고, 명령 · 종료 코드 · 환경 · 파일별 SHA-256 · cmp 를 남긴다.
set -u
ROOT=$(git rev-parse --show-toplevel); OUT=$(realpath -m "$1"); mkdir -p "$OUT"; BL="$ROOT/logs/baseline_main_d938034"
C1=$(mktemp -d); C2=$(mktemp -d); git -C "$ROOT" archive d938034 | tar -x -C "$C1"; git -C "$ROOT" archive d938034 | tar -x -C "$C2"
L="$OUT/RUN.txt"
{ echo "commit=$(git -C "$ROOT" rev-parse d938034) head=$(git -C "$ROOT" rev-parse HEAD) node=$(node --version) os=$(uname -sr) vcpu=$(nproc) start=$(date -u +%FT%TZ)"
  echo "copy_script_sha256=$(sha256sum < "$C1/script.js" | cut -c1-64) w1=$(grep -o 'const W1_GATES = {[^}]*}' "$C1/script.js")"; } > "$L"
run() { local name=$1; shift; echo "cmd[$name]=$*" >> "$L"; "$@"; local r=$?; echo "exit[$name]=$r end=$(date -u +%FT%TZ)" >> "$L"; return $r; }
for s in 20261104 777; do run tr_$s bash -c "cd '$C1' && env SIM_SEED=$s node test_runner.js > '$OUT/tr_$s.log' 2>&1; r=\$?; printf 'exit=%s\n' \$r >> '$OUT/tr_$s.log'; exit \$r"; done
run digest10 bash -c "node '$C1/logs/v178_f1/tools/digest10.js' '$C1' '$OUT/digest10.json' > '$OUT/digest10_run.log' 2>&1"
run run48k bash -c "MAX_PARALLEL=\${MAX_PARALLEL:-2} node '$C2/logs/v178_f1/tools/run48k.js' '$C2' '$OUT/48k' > '$OUT/48k_run.out' 2>&1"
echo "run48k 하위 exit=0 수: $(grep -c 'exit=0' "$OUT/48k_run.out")/16" >> "$L"
(cd "$OUT/48k" && sha256sum life_*.json tr_*.log | sort -k2) > "$OUT/48k_SHA256SUMS.txt"
{ echo "== 파일별 SHA-256 · cmp (재생성 / 기준선 d938034)"
  for f in tr_20261104.log tr_777.log digest10.json; do a=$(sha256sum < "$OUT/$f" | cut -c1-64); b=$(sha256sum < "$BL/$f" | cut -c1-64); cmp -s "$OUT/$f" "$BL/$f"; echo "$f | $a | $b | cmp exit=$?"; done
  d=$(diff <(awk '{print $1, $2}' "$OUT/48k_SHA256SUMS.txt") <(grep -E '^[0-9a-f]{64} ' "$BL/48k_SHA256SUMS.txt" | awk '{print $1, $2}' | sort -k2) | wc -l)
  echo "48k 32개 산출물 해시: diff 줄 $d → $([ "$d" = 0 ] && echo '32/32 같음' || echo 다름)"
  node -e '
    const fs=require("fs"),p=require("path"),o=process.argv[1],bl=process.argv[2];
    const want=Object.fromEntries(fs.readFileSync(bl,"utf8").split("# lifeDigest")[1].trim().split("\n").map(l=>l.trim().split(/\s+/)));
    const got={}; for (const f of fs.readdirSync(o).filter(f=>/^tr_.*\.log$/.test(f))) { const m=/^tr_(.+)_(\d+)\.log$/.exec(f); const t=fs.readFileSync(p.join(o,f),"utf8"); const d=/lifeDigest[^0-9]*(\d+)/.exec(t); got[m[1]+"/"+m[2]]=d?d[1]:null; }
    const keys=Object.keys(want); const same=keys.filter(k=>got[k]===want[k]).length;
    console.log("lifeDigest 16구성: 같음 "+same+"/"+keys.length+(same===keys.length?"":" 다름: "+JSON.stringify(keys.filter(k=>got[k]!==want[k]).map(k=>[k,got[k],want[k]]))));' "$OUT/48k" "$BL/48k_SHA256SUMS.txt"
} | tee "$OUT/compare.txt"
echo "end=$(date -u +%FT%TZ)" >> "$L"
