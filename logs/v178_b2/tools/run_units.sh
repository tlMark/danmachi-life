#!/bin/bash
# B2 QA1 최종 단위 · 변이 · 브라우저 실행 기록기. 사용: bash logs/v178_b2/tools/run_units.sh <출력 폴더>
# 각 시험마다 <이름>.log 에 명령 · 환경 · 종료 코드 · 출력 전체를 남기고, SUMMARY.txt 에 한 줄씩 모은다.
set -u; O=${1:?출력 폴더}; mkdir -p "$O"; cd "$(dirname "$0")/../../.."
T="a1_city_test b2f_qa1_test b2f_legacy_flow_test engine_p2_test n2_rollback_test region_p3_test a34_text_test b1_text_mutation b1_text_test b1a_hint_mutation b1a_hint_test b1a_life_mutation b1a_life_test b1a_speed_mutation b1a_speed_test b1b_birth_test b1b_features_mutation b1b_heavy_test b1b_screens_mutation b1b_screens_test b1b_seed_test b1b_source_test b1b_storage_test b2_family_mutation b2_family_test b2_focus_draw_mutation b2_focus_draw_test b2_gates_mutation b2_gates_test b2_reflect_mutation b2_reflect_test c8_revert_lib_test c8_sites_mutation c8_sites_test c8_step2_mutation c8_step2_test c8_text_test canon_d1_test canon_d2_test canon_r8_text_test d3_wiring_mutation d9_conversion_1y_test d9_qa1_test devabil_test eventcond_test f1_joinhard_test f1_mutation f1_transition_test feat_p5_test followup_halt_test followup_pf_test fsr_g1_test god_gone_2ba_test jobsince_mutation jobsince_test ko_terms_test n3a_test n3b_test n4b_test n4c_test origin_bias_test p3n1_gates_mutation p3n1_gates_test p3n1_harness_test p4_test p6_alias_test p8_test recruit_2bb_mutation recruit_2bb_test residence_ri_test rng_sites_test rng_timer_test sync_2i_test w1_chance_mutation w1_chance_test w1_mutation w1_rollback_mutation w1_rollback_test w1_test w2_gate_combo_test w2_luck_mutation w2_luck_test"
ENV="head=$(git rev-parse --short HEAD) dirty=$(git status --porcelain -- script.js tests | wc -l) node=$(node -v) os=$(uname -sr) date=$(date -u +%FT%TZ)"
echo "# $ENV" > "$O/SUMMARY.txt"
one() { local n=$1; shift; local L="$O/$n.log"; { echo "# 명령: $*"; echo "# 환경: $ENV"; } > "$L"; "$@" >> "$L" 2>&1; local rc=$?; echo "# 종료 코드: $rc" >> "$L"; echo "$n exit=$rc $(grep -a 'RESULT' "$L" | tail -1)"; }
export -f one; export O ENV
for t in $T; do echo "$t node tests/$t.js"; done | xargs -P 4 -L 1 bash -c 'one "$@"' _ >> "$O/SUMMARY.unsorted"
for b in b2_reflect_browser_test b2_focus_browser_test b2_act_browser_test b2f_act_browser_test b2h_browser_test n2_array_realm_browser_test n2_browser_rollback_test; do one ${b}_file node tests/$b.js >> "$O/SUMMARY.unsorted"; one ${b}_inline env BROWSER_LOAD=inline node tests/$b.js >> "$O/SUMMARY.unsorted"; done
sort "$O/SUMMARY.unsorted" >> "$O/SUMMARY.txt"; rm "$O/SUMMARY.unsorted"
echo "# 합계: $(grep -c ' exit=0 ' "$O/SUMMARY.txt") 통과 / $(grep -c ' exit=' "$O/SUMMARY.txt") 실행" >> "$O/SUMMARY.txt"
