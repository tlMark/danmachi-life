#!/bin/bash
run(){ v=$1; s=$2; cd /tmp/pt3m/$v && SIM_RUNS=3000 SIM_SEED=$s SIM_LIFE_DUMP=/tmp/pt3m/dump_${v}_$s.json SIM_LIFE_DUMP_W15=1 SIM_FB=1 node test_runner.js > /tmp/pt3m/log_${v}_$s.txt 2>&1; echo "fin $v $s" >> /tmp/pt3m/progress2.txt; }
export -f run
printf "%s\n" "pt3g 20261104" "pt3g 777" "pt3allg 20261104" "pt3tg 20261104" | xargs -P3 -L1 bash -c 'run $0 $1'
echo ALLDONE >> /tmp/pt3m/progress2.txt
