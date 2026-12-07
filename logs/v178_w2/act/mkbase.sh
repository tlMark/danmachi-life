set -u
SRC=/home/claude/danmachi-life; REV=875fb92; O=/tmp/base_$REV; rm -rf $O; mkdir -p $O
C=$(mktemp -d); C2=$(mktemp -d)
git -C $SRC archive $REV | tar -x -C $C; git -C $SRC archive $REV | tar -x -C $C2
echo "rev=$REV start=$(date -u +%FT%TZ) node=$(node -v)" > $O/RUN.txt
( cd $C2 && MAX_PARALLEL=2 node logs/v178_f1/tools/run48k.js $C2 $O/48k > $O/48k_run.out 2>&1; echo "run48k exit=$? end=$(date -u +%FT%TZ)" >> $O/RUN.txt ) &
( cd $C && env SIM_SEED=20261104 node test_runner.js > $O/tr_20261104.log 2>&1; printf 'exit=%s\n' $? >> $O/tr_20261104.log
  env SIM_SEED=777 node test_runner.js > $O/tr_777.log 2>&1; printf 'exit=%s\n' $? >> $O/tr_777.log
  echo "tr end=$(date -u +%FT%TZ)" >> $O/RUN.txt
  node logs/v178_f1/tools/digest10.js $C $O/digest10.json > $O/digest10_run.log 2>&1; echo "digest10 exit=$? end=$(date -u +%FT%TZ)" >> $O/RUN.txt ) &
wait; echo ALLDONE >> $O/RUN.txt
