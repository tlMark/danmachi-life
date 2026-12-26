# 활성화 커밋 $1 의 깨끗한 사본 2개(켬 = 디스크 그대로, 끔 = RN_OFF)에서 tr 2시드씩 동시에 실행. 켬 → 새 기준선 tr, 끔 → 0949957 기준선과 바이트 비교
set -u
SRC=/home/claude/danmachi-life; REV=$1; O=/tmp/base_$REV; mkdir -p $O; C=$(mktemp -d); F=$(mktemp -d)
git -C $SRC archive $REV | tar -x -C $C; git -C $SRC archive $REV | tar -x -C $F
node -e "const fs=require('fs');const g=require('$SRC/tests/lib_pt3_gates.js');if(g.RN_OFF.length!==1)throw 1;let s=fs.readFileSync('$F/script.js','utf8');for(const [f,a,b] of g.RN_OFF){if(s.split(a).length!==2)throw 1;s=s.replace(a,b)}fs.writeFileSync('$F/script.js',s)" || exit 3
echo "끈 사본 관문 줄 $(grep -c 'const RN_GATES = { farEast: false };' $F/script.js)" > $O/patched.txt
for s in 20261104 777; do
  ( cd $C && env SIM_SEED=$s node test_runner.js > $O/tr_$s.log 2>&1; printf 'exit=%s\n' $? >> $O/tr_$s.log ) &
  ( cd $F && env SIM_SEED=$s node test_runner.js > $O/off_tr_$s.log 2>&1; printf 'exit=%s\n' $? >> $O/off_tr_$s.log ) &
done; wait
for s in 20261104 777; do if cmp $O/off_tr_$s.log $SRC/logs/baseline_main_0949957/tr_$s.log; then echo "seed $s: 끈 사본 = 0949957 기준선과 바이트 동일"; else echo "seed $s: 다름"; fi; done > $O/off_cmp.txt 2>&1
echo "DONE $(date -u +%FT%TZ)" >> $O/off_cmp.txt
