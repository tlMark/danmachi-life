set -u
SRC=/home/claude/danmachi-life; O=/tmp/b1bf; rm -rf $O; mkdir -p $O
C=$(mktemp -d); C2=$(mktemp -d)
(cd $SRC && tar --exclude=.git -cf - .) | (cd $C && tar -xf -)
(cd $SRC && tar --exclude=.git -cf - .) | (cd $C2 && tar -xf -)
echo "copy=$C copy2=$C2 head=$(cd $SRC && git rev-parse HEAD) diff_sha=$(cd $SRC && git diff | sha256sum | cut -c1-16) script_sha=$(sha256sum $SRC/script.js | cut -c1-16) node=$(node -v) start=$(date -u +%FT%TZ)" > $O/RUN.txt
( cd $C2 && MAX_PARALLEL=2 node logs/v178_f1/tools/run48k.js $C2 $O/48k > $O/48k_run.out 2>&1; echo "run48k exit=$? end=$(date -u +%FT%TZ)" >> $O/RUN.txt ) &
( cd $C && env SIM_SEED=20261104 node test_runner.js > $O/tr_20261104.log 2>&1; printf 'exit=%s\n' $? >> $O/tr_20261104.log
  env SIM_SEED=777 node test_runner.js > $O/tr_777.log 2>&1; printf 'exit=%s\n' $? >> $O/tr_777.log
  cmp $O/tr_20261104.log $SRC/logs/baseline_main_d938034/tr_20261104.log && echo "tr20261104 SAME" >> $O/RUN.txt || echo "tr20261104 DIFF" >> $O/RUN.txt
  cmp $O/tr_777.log $SRC/logs/baseline_main_d938034/tr_777.log && echo "tr777 SAME" >> $O/RUN.txt || echo "tr777 DIFF" >> $O/RUN.txt
  node logs/v178_f1/tools/digest10.js $C $O/digest10.json > $O/digest10_run.log 2>&1; echo "digest10 exit=$?" >> $O/RUN.txt
  node tests/digest10_strict.js $O/digest10.json $SRC/logs/baseline_main_d938034/digest10.json 'W-1 d938034 기준' > $O/strict.out 2>&1; echo "strict exit=$?" >> $O/RUN.txt ) &
wait; echo ALLDONE >> $O/RUN.txt
