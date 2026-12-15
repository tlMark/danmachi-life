for v in on1 on2 on3; do [ -f /tmp/fi0b/out_$v/DONE ] && continue; MAX_PARALLEL=4 node /home/claude/repo/logs/v178_f1/tools/run48k.js /tmp/fi0b/$v /tmp/fi0b/out_$v > /tmp/fi0b/${v}_run.out 2>&1; echo "exit=$?" >> /tmp/fi0b/${v}_run.out; touch /tmp/fi0b/out_$v/DONE; done
echo ALLDONE > /tmp/fi0b/ALLDONE
