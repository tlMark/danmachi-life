set -u
SRC=/home/claude/danmachi-life; O=/tmp/b2h_d10; mkdir -p $O
for v in r both; do C=$(mktemp -d); (cd $SRC && tar -c --exclude=.git --exclude=logs/v178_b2/family_act . ) | tar -x -C $C
  if [ $v = r ]; then TO='const B2H_GATES = { reveal: true, parentPast: false };'; else TO='const B2H_GATES = { reveal: true, parentPast: true };'; fi
  node -e 'const fs=require("fs"),[f,a,b]=process.argv.slice(1);const s=fs.readFileSync(f,"utf8");if(s.split(a).length!==2)process.exit(3);fs.writeFileSync(f,s.replace(a,()=>b));' $C/script.js 'const B2H_GATES = { reveal: false, parentPast: false };' "$TO" || { echo patchfail; exit 3; }
  (cd $C && for s in 20261104 777; do env SIM_SEED=$s node test_runner.js > $O/tr_${v}_$s.log 2>&1; printf 'exit=%s\n' $? >> $O/tr_${v}_$s.log; done; node logs/v178_f1/tools/digest10.js $C $O/digest10_$v.json > $O/digest10_${v}_run.log 2>&1; echo "$v digest10 exit=$?" >> $O/RUN.txt)
done; echo ALLDONE >> $O/RUN.txt
