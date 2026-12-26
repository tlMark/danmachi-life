#!/bin/bash
# usage: mkcopy.sh <variant> ; variants: clean pt3g pt3c pt3d pt3t pt3tg pt3all pt3allg
set -e
SRC=/home/claude/danmachi-life; V=$1; D=/tmp/pt3m/$V
rm -rf $D; mkdir -p $D
cd $SRC; git ls-files -z | grep -zv '^logs/' | xargs -0 cp --parents -t $D 2>/dev/null || true
cp script.js $D/script.js
cd $D; git apply --unsafe-paths $SRC/logs/pt3_feedback/tools/test_runner_measure_copy.diff 2>/dev/null || patch -p1 < $SRC/logs/pt3_feedback/tools/test_runner_measure_copy.diff >/dev/null
f=script.js
case $V in
 pt3g) sed -i 's/^const PT3G_GATES = { registerOnAdventurer: false };/const PT3G_GATES = { registerOnAdventurer: true };/' $f;;
 pt3c) sed -i 's/^const PT3C_GATES = { weights: false, talentFit: false, roles: false };/const PT3C_GATES = { weights: true, talentFit: true, roles: true };/' $f;;
 pt3d) sed -i 's/^const PT3D_GATES = { originRace: false };/const PT3D_GATES = { originRace: true };/' $f;;
 pt3t) sed -i 's/^const PT3_GATES = { floors: false, timeline: false };/const PT3_GATES = { floors: false, timeline: true };/' $f;;
 pt3tg) sed -i 's/^const PT3_GATES = { floors: false, timeline: false };/const PT3_GATES = { floors: false, timeline: true };/; s/^const PT3G_GATES = { registerOnAdventurer: false };/const PT3G_GATES = { registerOnAdventurer: true };/' $f;;
 pt3all|pt3allg) sed -i 's/^const PT3_GATES = { floors: false, timeline: false };/const PT3_GATES = { floors: true, timeline: true };/; s/^const PT3C_GATES = { weights: false, talentFit: false, roles: false };/const PT3C_GATES = { weights: true, talentFit: true, roles: true };/; s/^const PT3D_GATES = { originRace: false };/const PT3D_GATES = { originRace: true };/' $f
   [ $V = pt3allg ] && sed -i 's/^const PT3G_GATES = { registerOnAdventurer: false };/const PT3G_GATES = { registerOnAdventurer: true };/' $f;;
 clean) ;;
esac
grep -nE "^const PT3(C|D|G)?_GATES" $f
grep -c "__fbDump" test_runner.js
