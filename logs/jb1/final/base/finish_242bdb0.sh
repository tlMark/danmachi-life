# 기준선 폴더 마무리: 48k 해시 표 · digest10 복사 · GitHub 대조. 사용: bash finish_242bdb0.sh <mkbase 출력 폴더> <GitHub 해시 목록>
set -eu
O=$1; GH=$2; B=logs/baseline_main_242bdb0; F=logs/jb1/final/base
grep -q ALLDONE $O/RUN.txt
cp $O/digest10.json $O/digest10_run.log $B/; cp $O/RUN.txt $O/48k_run.out $F/
{ echo "# 242bdb0(d19ba99 구성 + JB1_GATES { again, wait } 모두 true) 48,000생애(4시드 20261104·777·314159·8675309 × 4모드 × 3,000)"
  echo "# 생성: git archive 242bdb0 사본에서 MAX_PARALLEL=3 node logs/v178_f1/tools/run48k.js <사본> <출력>. $(grep run48k $O/RUN.txt)"
  (cd $O/48k && sha256sum life_*.json tr_*.log | sort -k2)
  echo "# lifeDigest"
  for m in physical calendar off newborn_parent_familia; do for s in 20261104 777 314159 8675309; do echo "$m/$s $(grep -m1 '^lifeDigest' $O/48k/tr_${m}_$s.log | sed 's/^lifeDigest: *//')"; done; done; } > $B/48k_SHA256SUMS.txt
awk '{print $1"  "$2}' $GH | sort -k2 > $F/48k_github_3459abc.txt
if diff <(grep -E '^[0-9a-f]{64} ' $B/48k_SHA256SUMS.txt) $F/48k_github_3459abc.txt; then echo "로컬 = GitHub $(wc -l < $F/48k_github_3459abc.txt)/32"; else echo "로컬과 GitHub 다름"; exit 1; fi
