#!/bin/bash
# 가족 3개 측정용 기록 도구(게임 · 시험 코드 아님). 저장소 파일은 바꾸지 않는다.
# HEAD 를 git archive 로 꺼낸 사본마다 B2F_GATES 를 변형대로 바꾸고, 사본에만 '읽기 전용 계수' 줄을 덧붙인 뒤 test_runner 를 SIM_LIFE_DUMP(_EXTRA) 로 돌려 생애별 S.household 를 모은다.
# 계수 줄은 S.household 안의 __ 로 시작하는 필드에만 쓴다(판정 · 난수 · 다른 상태를 읽거나 바꾸지 않음). 변형 off 사본에도 같은 계수를 넣어 tr 결과가 깨끗한 사본과 같은지 함께 확인한다.
# 사용: bash logs/v178_b2/family_meas/fam_stats.sh <출력 폴더> [시드 목록]
set -u; O=${1:?출력}; SEEDS=${2:-"20261104 777"}; ROOT=$(git rev-parse --show-toplevel); mkdir -p "$O"
H=$(git -C "$ROOT" rev-parse HEAD); echo "head=$H node=$(node -v) os=$(uname -sr) start=$(date -u +%FT%TZ) seeds=$SEEDS" > "$O/RUN.txt"
declare -A V=( [off]='false false false' [all]='true true true' [hh]='true false false' [inh]='false true false' [orph]='false false true' )
run_v() { local v=$1 s=$2 C; C=$(mktemp -d); git -C "$ROOT" archive HEAD | tar -x -C "$C"
  read a b c <<< "${V[$v]}"
  node - "$C" "$a" "$b" "$c" <<'JS'
const fs=require('fs'),[C,a,b,c]=process.argv.slice(2);const p=C+'/script.js';let s=fs.readFileSync(p,'utf8');
const rep=(x,y)=>{if(s.split(x).length!==2)throw new Error('일치 아님: '+x.slice(0,60));s=s.replace(x,y);};
rep('const B2F_GATES = { household: false, inheritance: false, orphan: false };',`const B2F_GATES = { household: ${a}, inheritance: ${b}, orphan: ${c} };`);
rep('    S.household.guardian = g;\n','    S.household.guardian = g; S.household.__orph = g; S.household.__orphAge = S.age;\n');
rep('            H.inheritedFrom.push(r.id);\n','            H.inheritedFrom.push(r.id); H.__inhN = (H.__inhN || 0) + 1;\n');
rep("let amt = B2F_DATA.inherit[H.entrustTier || H.tier] || 0; const cut = Math.min(amt, H.debt); amt -= cut;","let amt = B2F_DATA.inherit[H.entrustTier || H.tier] || 0; const cut = Math.min(amt, H.debt); amt -= cut; H.__inhAmt = (H.__inhAmt || 0) + amt; H.__inhCut = (H.__inhCut || 0) + cut;");
rep("if (S.flags.includes('b2_borrowed')) { H.debt += B2F_DATA.borrowAmount;","if (S.flags.includes('b2_borrowed')) { H.__borrow = (H.__borrow || 0) + 1; H.debt += B2F_DATA.borrowAmount;");
rep("say(`부모에게 빌린 ${H.debt}발리스를 갚았다.`, 'result', S.age);","say(`부모에게 빌린 ${H.debt}발리스를 갚았다.`, 'result', S.age); H.__repaid = (H.__repaid || 0) + 1;");
rep("H.debtPenalized = true; S.bond","H.debtPenalized = true; H.__pen = (H.__pen || 0) + 1; S.bond");
fs.writeFileSync(p,s);
const t=C+'/test_runner.js';let r=fs.readFileSync(t,'utf8');const k="Object.assign(__lifeDump[__lifeDump.length - 1], { cause: S.cause,";
if(r.split(k).length!==2)throw new Error('runner 일치 아님');r=r.replace(k,"Object.assign(__lifeDump[__lifeDump.length - 1], { hh: S.household ? JSON.parse(JSON.stringify(S.household)) : null, orig: S.origin && S.origin.id, cause: S.cause,");fs.writeFileSync(t,r);
JS
  [ $? -eq 0 ] || { echo "$v/$s 패치 실패"; return 3; }
  ( cd "$C" && SIM_SEED=$s SIM_LIFE_DUMP="$O/dump_${v}_$s.json" SIM_LIFE_DUMP_EXTRA=1 node test_runner.js > "$O/tr_${v}_$s.log" 2>&1; echo "exit=$?" >> "$O/tr_${v}_$s.log" ); rm -rf "$C"; echo "$v/$s $(tail -1 $O/tr_${v}_$s.log)"; }
export O ROOT
for v in off all hh inh orph; do for s in $SEEDS; do echo "$v $s"; done; done | while read v s; do run_v $v $s & while [ $(jobs -r | wc -l) -ge 4 ]; do sleep 2; done; done; wait
echo "end=$(date -u +%FT%TZ)" >> "$O/RUN.txt"
