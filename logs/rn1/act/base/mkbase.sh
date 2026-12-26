# RN-1 활성화 기준선 만들기: 깨끗한 사본에서 48k(16구성) 실행. tr · digest10 은 같은 구성이 48k 안에 있어 derive_digest10.js 로 뽑고(tr 2시드는 off_cmp.sh 와 함께 따로 실행), 05v · 06v(CI 의 별도 실행)로 대조한다.
set -u
SRC=/home/claude/danmachi-life; REV=78c9484; O=/tmp/base_$REV; mkdir -p $O; C=$(mktemp -d)
git -C $SRC archive $REV | tar -x -C $C
echo "rev=$REV start=$(date -u +%FT%TZ) node=$(node -v)" > $O/RUN.txt
MAX_PARALLEL=4 node logs/v178_f1/tools/run48k.js $C $O/48k > $O/48k_run.out 2>&1; echo "run48k exit=$? end=$(date -u +%FT%TZ)" >> $O/RUN.txt; echo ALLDONE >> $O/RUN.txt
