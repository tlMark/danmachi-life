# 2단계 다시 실행(1차는 다른 시험과 함께 돌려 구성 하나가 실행 도구의 30분 제한을 넘어 중단). 48k → digest10 을 차례로, 다른 작업 없이 돌린다
set -u
SRC=/home/claude/danmachi-life; REV=242bdb0; O=/tmp/base_$REV; C=$(mktemp -d); git -C $SRC archive $REV | tar -x -C $C
echo "stage2 재실행 start=$(date -u +%FT%TZ)(1차 48k · digest10 은 시간 제한으로 중단, 결과 버림)" >> $O/RUN.txt
( cd $C && MAX_PARALLEL=4 node logs/v178_f1/tools/run48k.js $C $O/48k > $O/48k_run.out 2>&1; echo "run48k exit=$? end=$(date -u +%FT%TZ)" >> $O/RUN.txt )
( cd $C && node logs/v178_f1/tools/digest10.js $C $O/digest10.json > $O/digest10_run.log 2>&1; echo "digest10 exit=$? end=$(date -u +%FT%TZ)" >> $O/RUN.txt )
echo ALLDONE >> $O/RUN.txt
