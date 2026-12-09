#!/bin/bash
# B2 활성화 QA2 증거: 끈 사본 · 초점만 켠 사본의 게임 파일 동일성(저장소 기록 도구, 게임 · 시험 코드 아님)
# 사용: bash logs/v178_b2/act/qa2/offcopy_equiv.sh  (저장소 루트에서). 종료 코드 0 = 모든 비교 동일.
set -u; cd "$(git rev-parse --show-toplevel)"
ACT=f02ca56; PRE=8fad171; HEAD=$(git rev-parse HEAD); W=$(mktemp -d)
echo "# 명령: bash logs/v178_b2/act/qa2/offcopy_equiv.sh"
echo "# 환경: HEAD=$HEAD node=$(node -v) os=$(uname -sr) date=$(date -u +%FT%TZ)"
echo "# ACT=$(git rev-parse $ACT) (B2 4개 활성화) / PRE=$(git rev-parse $PRE) (활성화 전, QA1c 검수 게임 코드)"
OFF='const B2_GATES = { market: false, school: false, treatment: false, focus: false };'
FOC='const B2_GATES = { market: false, school: false, treatment: false, focus: true };'
mkdir -p $W/act $W/pre $W/head; git archive $ACT | tar -x -C $W/act; git archive $PRE | tar -x -C $W/pre; git archive HEAD | tar -x -C $W/head
FILES="script.js data.js events.js index.html style.css test_runner.js $(cd $W/act && ls core/*.js)"
bad=0
echo; echo "## 1. HEAD 게임 파일 = f02ca56 게임 파일(HEAD 는 시험 · 기록만 추가)"
for f in $FILES; do if cmp -s $W/head/$f $W/act/$f; then r=같음; else r=다름; bad=1; fi; echo "  $f  $(sha256sum < $W/head/$f | cut -c1-16) / $(sha256sum < $W/act/$f | cut -c1-16)  $r"; done
echo; echo "## 2. f02ca56 vs 8fad171 원본 그대로(관문 줄만 다를 것)"
for f in $FILES; do if cmp -s $W/act/$f $W/pre/$f; then echo "  $f  같음"; else echo "  $f  다름:"; diff $W/pre/$f $W/act/$f | sed 's/^/      /' | cut -c1-200; fi; done
# 사본 만들기: 관문 줄(주석 포함 줄 전체)을 시험이 쓰는 줄로 바꾼다. tests/lib_b2_gates.js 의 b2GatePatch 와 같은 정규식 'const B2_GATES = {[^}]*};'
mk() { node -e "const fs=require('fs');const [src,dst,to]=process.argv.slice(1);const s=fs.readFileSync(src,'utf8');const m=s.match(/const B2_GATES = \{[^}]*\};[^\n]*/g)||[];if(m.length!==1){console.error('관문 줄 '+m.length+'회');process.exit(3)}fs.writeFileSync(dst,s.replace(m[0],to));" "$@"; }
echo; echo "## 3. 끈 사본(f02ca56 + B2_OFF) vs 끈 사본(8fad171 디스크 그대로를 같은 방식으로 정규화)"
mk $W/act/script.js $W/act_off.js "$OFF" || bad=1; mk $W/pre/script.js $W/pre_off.js "$OFF" || bad=1
if cmp $W/act_off.js $W/pre_off.js; then echo "  script.js  같음  sha256 $(sha256sum < $W/act_off.js | cut -c1-16)"; else bad=1; echo "  script.js  다름"; fi
echo "  (8fad171 디스크 관문 줄 원문: $(grep -o 'const B2_GATES = {[^}]*};' $W/pre/script.js))"
echo "  나머지 게임 파일: 2 절 결과대로 f02ca56 = 8fad171"
echo; echo "## 3b. tests/lib_b2_gates.js 의 실제 B2_OFF 패치로 만든 사본 vs 8fad171(관문 줄 뒤 주석 차이만 허용)"
node -e "
const fs=require('fs');process.env.F1_GAME_ROOT='$W/act';const {B2_OFF}=require('$PWD/tests/lib_b2_gates.js');
let s=fs.readFileSync('$W/act/script.js','utf8');for(const [f,a,b] of B2_OFF){if(s.split(a).length!==2)throw new Error('일치 아님');s=s.replace(a,b);}
const p=fs.readFileSync('$W/pre/script.js','utf8');const L=/const B2_GATES = \{[^}]*\};[^\n]*/;
const a1=s.split('\n'),p1=p.split('\n');const d=[];for(let i=0;i<Math.max(a1.length,p1.length);i++)if(a1[i]!==p1[i])d.push(i+1);
console.log('  B2_OFF 패치 수:',B2_OFF.length,'· 줄 수',a1.length,'/',p1.length,'· 다른 줄 번호',JSON.stringify(d));
for(const n of d){console.log('   8fad171 L'+n+': '+p1[n-1].slice(0,160));console.log('   사본   L'+n+': '+a1[n-1].slice(0,160));}
const ok=d.length===1&&a1[d[0]-1].startsWith(p1[d[0]-1].replace(/\s+\/\/.*$/,''))&&s.replace(L,'X')===p.replace(L,'X');
console.log('  판정:',ok?'관문 줄 주석만 다름(코드 동일)':'다름');process.exit(ok?0:1);" || bad=1
echo; echo "## 4. 초점만 켠 사본: f02ca56 기반 vs 8fad171 기반(b2_focus_draw · b2_focus_browser 가 쓰는 사본)"
mk $W/act/script.js $W/act_foc.js "$FOC" || bad=1; mk $W/pre/script.js $W/pre_foc.js "$FOC" || bad=1
if cmp $W/act_foc.js $W/pre_foc.js; then echo "  script.js  같음  sha256 $(sha256sum < $W/act_foc.js | cut -c1-16)"; else bad=1; echo "  script.js  다름"; fi
rm -rf $W; echo; echo "# 종료 코드: $bad"; exit $bad
