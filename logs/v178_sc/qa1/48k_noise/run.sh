cd /home/claude/repo
for v in nul2 nul3 nul4 sc1; do [ -f /tmp/sc48n/out_$v/DONE ] && continue; MAX_PARALLEL=4 node logs/v178_f1/tools/run48k.js /tmp/sc48n/$v /tmp/sc48n/out_$v > /tmp/sc48n/${v}_run.out 2>&1; echo "exit=$?" >> /tmp/sc48n/${v}_run.out; touch /tmp/sc48n/out_$v/DONE; done
