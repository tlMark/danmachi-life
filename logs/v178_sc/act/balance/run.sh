cd /tmp/scb
mkdir -p dump
for s in 20261104 777 314159 8675309; do
  (cd /home/claude/repo && SIM_SEED=$s SIM_LIFE_DUMP=/tmp/scb/dump/on_$s.json SIM_LIFE_DUMP_EXTRA=1 node test_runner.js > /tmp/scb/dump/on_$s.log 2>&1) &
  (cd /tmp/scoff && SIM_SEED=$s SIM_LIFE_DUMP=/tmp/scb/dump/off_$s.json SIM_LIFE_DUMP_EXTRA=1 node test_runner.js > /tmp/scb/dump/off_$s.log 2>&1) &
  wait
done
touch dump/DONE
for v in on2 on3; do [ -f out_$v/DONE ] && continue; MAX_PARALLEL=4 node /home/claude/repo/logs/v178_f1/tools/run48k.js /tmp/scb/$v /tmp/scb/out_$v > /tmp/scb/${v}_run.out 2>&1; echo "exit=$?" >> /tmp/scb/${v}_run.out; touch out_$v/DONE; done
