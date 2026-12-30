# PT3-E + main 2522e96 합친 판 기준선 생성(깨끗한 git archive 사본). 1단계: tr 2시드 + 끈 사본 tr 2시드, 2단계: digest10 + 48k
set -u
SRC=/home/claude/danmachi-life; REV=d19ba99; O=/tmp/base_$REV; mkdir -p $O
C=$(mktemp -d); C2=$(mktemp -d); F=$(mktemp -d)
for d in $C $C2 $F; do git -C $SRC archive $REV | tar -x -C $d; done
node -e "const fs=require('fs'),p='$F/script.js',s=fs.readFileSync(p,'utf8'),a='const PT3E_GATES = { academy: true, practice: true };';if(s.split(a).length!==2)process.exit(3);fs.writeFileSync(p,s.replace(a,'const PT3E_GATES = { academy: false, practice: false };'))" || exit 3
echo "rev=$REV start=$(date -u +%FT%TZ) node=$(node -v)" > $O/RUN.txt
t() { ( cd $1; SIM_SEED=$2 node test_runner.js > $O/$3 2>&1; printf 'exit=%s\n' $? >> $O/$3 ); }
t $C 20261104 tr_20261104.log & t $C 777 tr_777.log & t $F 20261104 off_20261104.log & t $F 777 off_777.log & wait
echo "tr end=$(date -u +%FT%TZ)" >> $O/RUN.txt
for s in 20261104 777; do cmp $O/off_$s.log $SRC/logs/baseline_main_64af570/tr_$s.log && echo "off tr_$s = 64af570 기준선과 바이트 동일" >> $O/off_cmp.txt || echo "off tr_$s 다름" >> $O/off_cmp.txt; done
( cd $C2 && MAX_PARALLEL=3 node logs/v178_f1/tools/run48k.js $C2 $O/48k > $O/48k_run.out 2>&1; echo "run48k exit=$? end=$(date -u +%FT%TZ)" >> $O/RUN.txt ) &
( cd $C && node logs/v178_f1/tools/digest10.js $C $O/digest10.json > $O/digest10_run.log 2>&1; echo "digest10 exit=$? end=$(date -u +%FT%TZ)" >> $O/RUN.txt ) &
wait; echo ALLDONE >> $O/RUN.txt
