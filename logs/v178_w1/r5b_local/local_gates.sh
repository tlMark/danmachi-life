#!/bin/bash
# r5b(ChatGPT r5 지적): 명령 종료 코드와 비교 결과를 따로 기록, 기준선 로그 끝 'exit=0' 표기를 정규화해 본문 비교, 작업 트리 상태 기록.
cd /home/claude/danmachi-life; L=logs/v178_w1/r5b_local; : > $L/regress.txt
{ echo "env: $(uname -srm) node=$(node --version) start=$(date -u +%FT%TZ)"; echo "head=$(git rev-parse HEAD)"; echo "worktree_status:"; git status --short | grep -v '^?? logs/v178_w1/r5b_local'; echo "worktree_diff_sha256=$(git diff HEAD -- . ':!logs/v178_w1/r5b_local' | sha256sum | cut -d' ' -f1)"; } > $L/env.txt
node --check script.js > $L/syntax.log 2>&1; echo "syntax node_exit=$?" >> $L/regress.txt
for t in ko_terms_test origin_bias_test w1_test devabil_test p3n1_harness_test b1a_life_test b1a_speed_test b1a_hint_test rng_sites_test n4b_test a34_text_test n3a_test n3b_test c8_sites_test c8_text_test c8_step2_test canon_r8_text_test p3n1_gates_test jobsince_test feat_p5_test n4c_test; do node tests/$t.js > $L/$t.log 2>&1; echo "$t node_exit=$?" >> $L/regress.txt; done
for m in w1_mutation b1a_life_mutation b1a_speed_mutation b1a_hint_mutation; do node tests/$m.js > $L/$m.log 2>&1; echo "$m node_exit=$?" >> $L/regress.txt; done
for s in 20261104 777; do SIM_SEED=$s node test_runner.js > $L/tr_$s.log 2>&1; rc=$?; grep -v '^exit=[0-9]*$' logs/baseline_main_3a502b8/tr_$s.log > $L/tr_$s.base.norm; grep -v '^exit=[0-9]*$' $L/tr_$s.log > $L/tr_$s.norm; cmp -s $L/tr_$s.base.norm $L/tr_$s.norm; echo "tr_$s node_exit=$rc body_cmp_vs_3a502b8=$?(0=같음, 기준선 로그 끝 exit 표기 줄 제외)" >> $L/regress.txt; done
node logs/v178_f1/tools/digest10.js "$PWD" $L/digest10.json logs/v178_f1/digest10_vs_s3.json > $L/digest10_run.log 2>&1; echo "digest10 node_exit=$?" >> $L/regress.txt
node tests/digest10_strict.js $L/digest10.json logs/baseline_main_3a502b8/digest10.json 'C8 3a502b8' > $L/strict.out 2>&1; echo "strict_vs_3a502b8 node_exit=$?" >> $L/regress.txt
node tests/b1a_browser_test.js > $L/b1a_browser_file.log 2>&1; echo "browser_file node_exit=$?" >> $L/regress.txt
BROWSER_LOAD=inline node tests/b1a_browser_test.js > $L/b1a_browser_inline.log 2>&1; echo "browser_inline node_exit=$?" >> $L/regress.txt
node tests/rng_timer_test.js > $L/rng_timer_test.log 2>&1; echo "rng_timer_test node_exit=$?" >> $L/regress.txt
echo "end=$(date -u +%FT%TZ)" >> $L/env.txt; echo DONE >> $L/regress.txt
