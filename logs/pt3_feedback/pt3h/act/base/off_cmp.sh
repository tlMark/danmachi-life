# PT3-H 만 끈 사본(PT3H_OFF) tr 2시드 → 기준선 9a39927 과 바이트 비교
set -u
SRC=/home/claude/danmachi-life; REV=$1; O=/tmp/off_$REV; mkdir -p $O; C=$(mktemp -d)
git -C $SRC archive $REV | tar -x -C $C
node -e "const fs=require('fs');const g=require('$SRC/tests/lib_pt3_gates.js');let s=fs.readFileSync('$C/script.js','utf8');for(const [f,a,b] of g.PT3H_OFF){if(s.split(a).length!==2)throw 1;s=s.replace(a,b)}fs.writeFileSync('$C/script.js',s)"
grep -c "const PT3H_GATES = { levelCap: false, upperBoss: false };" $C/script.js > $O/patched.txt
for s in 20261104 777; do ( cd $C && env SIM_SEED=$s node test_runner.js > $O/off_tr_$s.log 2>&1; printf 'exit=%s\n' $? >> $O/off_tr_$s.log ); done
for s in 20261104 777; do if cmp $O/off_tr_$s.log $SRC/logs/baseline_main_9a39927/tr_$s.log; then echo "seed $s: 9a39927 기준선과 바이트 동일"; else echo "seed $s: 다름"; fi; done > $O/off_cmp.txt
echo DONE >> $O/off_cmp.txt
