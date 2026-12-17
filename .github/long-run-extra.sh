#!/bin/bash
# P3/N1 묶음 2 ~ 4 측정 사본 48k(사용자 승인 2026-12-03 DECISION_LOG v51: 결과가 바뀌는 묶음은 관문을 끈 채 제출, 켠 상태는 측정 사본에서만 잰다).
# 사용: bash .github/long-run-extra.sh <변형> <출력 폴더> <깨끗한 사본 48k 폴더(life_*.json · tr_*.log)>
#   변형: b2(regionFilter · localTavern · lostChildLocal) | b3(rakia) | b4(employEnd) | all(5개 모두) | off(5개 모두 끔, 활성화 뒤 대조용)
#         | c8(P3N1 5개 켬 + C8_GATES.familiaSites 켬, C8 2단계 측정 2026-12-05)
#         | b2s(2026-12-07 B2 측정: w2 구성 + B2_GATES 4개 + B2F_GATES 3개 켬. 이름 b2 는 P3/N1 묶음 2 변형이 이미 씀) | w2(2026-12-07 W-2 행운 측정: 현재 기준 w1 구성 + W2_GATES.luck 켬, 루카 결정 카드 권장안) | w1a(현재 기준 c8 + W1_GATES.acquire 만 켬) · w1(현재 기준 c8 + W1_GATES 3개 모두 켬 = 2026-12-06 활성화 뒤 깨끗한 사본과 같아야 함) — W-1 발전 어빌리티 측정(루카 결정 2026-12-05: 켠 결과를 보고 활성화 · 기준선 결정)
# 저장소의 게임 파일은 바꾸지 않는다. git archive 로 만든 사본의 P3N1_GATES 한 줄만 치환한다(정확히 1회 일치해야 진행).
set -u
V=${1:?variant}; OUT=${2:?out}; CLEAN=${3:?clean dir}
case "$V" in
  b2) ON="regionFilter localTavern lostChildLocal" ;;
  b3) ON="rakia" ;;
  b4) ON="employEnd" ;;
  all) ON="regionFilter localTavern lostChildLocal rakia employEnd" ;;
  off) ON="" ;;
  c8) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1 ;;
  w1a) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: false, effect: false };' ;;
  w1) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };' ;;
  w2) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };' ;;
  b2s) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: true, inheritance: true, orphan: true };' ;;
  b2t) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: false, school: false, treatment: true, focus: false };' ;;   # 2026-12-07 B2 QA1: 치료 카드(+15)만 단독 측정
  b2a) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };' ;;   # B2 앞 4항목만(가족 3항목 끔)
  b2fh) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: true, inheritance: false, orphan: false };' ;;   # 2026-12-09 가족 측정(루카 승인 순서): 새 기준선 f02ca56 + 형편만
  b2fi) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: false, inheritance: true, orphan: false };' ;;   # 2026-12-09 + 유산 · 빌린 돈만
  b2fo) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: false, inheritance: false, orphan: true };' ;;   # 2026-12-09 + 고아 경로만
  b2h) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: true, inheritance: true, orphan: true };'; B2H='const B2H_GATES = { reveal: true, parentPast: true };' ;;   # 2026-12-09 재능 공개 · 부모의 과거 측정(루카 승인 "재능·혈통 설계안 구현"): 새 기준선 fc5ae5c 구성 + B2H 2개 켬
  b2hr) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: true, inheritance: true, orphan: true };'; B2H='const B2H_GATES = { reveal: true, parentPast: false };' ;;   # 2026-12-09 재능 공개 시점만(결과 불변 확인: 깨끗한 사본과 같아야 함)
  b2m) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: true, inheritance: true, orphan: true };'; B2H='const B2H_GATES = { reveal: true, parentPast: true };'; B2M='const B2M_GATES = { awaken: true };' ;;   # 2026-12-11 A2 늦게 발현하는 재능(루카 승인 "A2 실제 재능 발현 구현"): 현재 기준선 a29b041 구성 + B2M 켬
  w3) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: true, inheritance: true, orphan: true };'; B2H='const B2H_GATES = { reveal: true, parentPast: true };'; B2M='const B2M_GATES = { awaken: true };'  W3='const W3_GATES = { wargame: true, guild: true, denatus: true };' ;;   # 2026-12-11 W-3 전쟁유희 · 길드 · 신회
  b4x) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: true, inheritance: true, orphan: true };'; B2H='const B2H_GATES = { reveal: true, parentPast: true };'; B2M='const B2M_GATES = { awaken: true };'  B4='const B4_GATES = { companion: true, promotion: true, canonEvents: true };' ;;   # 2026-12-11 B4 동기 동료 · 승진 · 오라리오의 큰 사건
  w3b4) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: true, inheritance: true, orphan: true };'; B2H='const B2H_GATES = { reveal: true, parentPast: true };'; B2M='const B2M_GATES = { awaken: true };'  W3='const W3_GATES = { wargame: true, guild: true, denatus: true };'; B4='const B4_GATES = { companion: true, promotion: true, canonEvents: true };' ;;   # 2026-12-11 W-3 + B4 함께
  sc) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: true, inheritance: true, orphan: true };'; B2H='const B2H_GATES = { reveal: true, parentPast: true };'; B2M='const B2M_GATES = { awaken: true };'  W3='const W3_GATES = { wargame: true, guild: true, denatus: true };'; B4='const B4_GATES = { companion: true, promotion: true, canonEvents: true };'  SC='const SC_GATES = { officer: true, branch: true };' ;;   # 2026-12-13 #18 특별 진로 간부 · 단장 + 직업 갈래 모두 켬(현재 기준선 b148962 구성 = w3b4 변형 + SC_GATES, 측정 사본만)
  scof) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: true, inheritance: true, orphan: true };'; B2H='const B2H_GATES = { reveal: true, parentPast: true };'; B2M='const B2M_GATES = { awaken: true };'  W3='const W3_GATES = { wargame: true, guild: true, denatus: true };'; B4='const B4_GATES = { companion: true, promotion: true, canonEvents: true };'  SC='const SC_GATES = { officer: true, branch: false };' ;;   # 2026-12-13 #18 간부 · 단장만(현재 기준선 b148962 구성 = w3b4 변형 + SC_GATES, 측정 사본만)
  scbr) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: true, inheritance: true, orphan: true };'; B2H='const B2H_GATES = { reveal: true, parentPast: true };'; B2M='const B2M_GATES = { awaken: true };'  W3='const W3_GATES = { wargame: true, guild: true, denatus: true };'; B4='const B4_GATES = { companion: true, promotion: true, canonEvents: true };'  SC='const SC_GATES = { officer: false, branch: true };' ;;   # 2026-12-13 #18 직업 갈래만(현재 기준선 b148962 구성 = w3b4 변형 + SC_GATES, 측정 사본만)
  falnai0) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: true, inheritance: true, orphan: true };'; B2H='const B2H_GATES = { reveal: true, parentPast: true };'; B2M='const B2M_GATES = { awaken: true };'  W3='const W3_GATES = { wargame: true, guild: true, denatus: true };'; B4='const B4_GATES = { companion: true, promotion: true, canonEvents: true };'  SC='const SC_GATES = { officer: true, branch: true };'  FI0='const FALNA_I0_GATES = { atGrant: true };' ;;   # 2026-12-15 팔나 I0 활성화 구성 = 기준선 645796b 구성(sc 변형) + 팔나 I0 켬 = 새 디스크 구성(깨끗한 사본과 같아야 함, 대조). 2026-12-11 판(a29b041 구성 + 켬)을 대체
  hs) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: true, inheritance: true, orphan: true };'; B2H='const B2H_GATES = { reveal: true, parentPast: true };'; B2M='const B2M_GATES = { awaken: true };'  W3='const W3_GATES = { wargame: true, guild: true, denatus: true };'; B4='const B4_GATES = { companion: true, promotion: true, canonEvents: true };'  SC='const SC_GATES = { officer: true, branch: true };'  FI0='const FALNA_I0_GATES = { atGrant: true };'; HS15=1; HS15FORCE=1 ;;   # 2026-12-16 #15 무거운 장면 빼기: 현재 기준선 3d82f63 구성(falnai0 변형) + HS15_GATES.skip 켬 + 모든 생애가 '빼기'를 고름(hs15Active 치환, 측정 사본만)
  hsg) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: true, inheritance: true, orphan: true };'; B2H='const B2H_GATES = { reveal: true, parentPast: true };'; B2M='const B2M_GATES = { awaken: true };'  W3='const W3_GATES = { wargame: true, guild: true, denatus: true };'; B4='const B4_GATES = { companion: true, promotion: true, canonEvents: true };'  SC='const SC_GATES = { officer: true, branch: true };'  FI0='const FALNA_I0_GATES = { atGrant: true };'; HS15=1 ;;   # 2026-12-16 #15 관문만 켬 · 아무도 고르지 않음(기본 꺼진 확인란) = 깨끗한 사본과 같아야 함(대조)
  w14) ON="regionFilter localTavern lostChildLocal rakia employEnd"; C8ON=1; W1='const W1_GATES = { acquire: true, growth: true, effect: true };'; W2='const W2_GATES = { luck: true };'; B2='const B2_GATES = { market: true, school: true, treatment: true, focus: true };'; B2F='const B2F_GATES = { household: true, inheritance: true, orphan: true };'; B2H='const B2H_GATES = { reveal: true, parentPast: true };'; B2M='const B2M_GATES = { awaken: true };'  W3='const W3_GATES = { wargame: true, guild: true, denatus: true };'; B4='const B4_GATES = { companion: true, promotion: true, canonEvents: true };'  SC='const SC_GATES = { officer: true, branch: true };'  FI0='const FALNA_I0_GATES = { atGrant: true };'; HS15=1 W14=1 ;;
  *) echo "unknown variant $V"; exit 2 ;;
esac
ROOT=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p "$OUT"; COPY=$(mktemp -d)
git -C "$ROOT" archive HEAD | tar -x -C "$COPY"
# 2026-12-04 활성화 뒤: 사본의 현재 관문 줄을 읽어 치환한다(기본값이 켜짐이어도 변형대로 맞춘다). off = 5개 모두 끔.
FROM=$(grep -o 'const P3N1_GATES = {[^}]*};' "$COPY/script.js")
TO='const P3N1_GATES = {'; SEP=' '
for k in regionFilter localTavern lostChildLocal rakia employEnd; do v=false; for o in $ON; do [ "$o" = "$k" ] && v=true; done; TO+="$SEP$k: $v"; SEP=', '; done; TO+=' };'
PATCH='
const fs=require("fs"),[f,a,b]=process.argv.slice(1);const s=fs.readFileSync(f,"utf8");const n=s.split(a).length-1;
if(n!==1){console.error("patch 일치 "+n+"회");process.exit(3)}fs.writeFileSync(f,s.replace(a,()=>b));'
node -e "$PATCH" "$COPY/script.js" "$FROM" "$TO" || exit 3
# C8 2단계 관문(기본 꺼짐). c8 변형에서만 켠다. 다른 변형은 디스크 값(꺼짐) 그대로.
# 2026-12-05 활성화 뒤: 디스크 기본값은 켬. c8 변형 = 켬(깨끗한 사본과 같아야 함), off 변형 = P3N1 · C8 모두 끔, 나머지 변형은 C8 끔(활성화 전 측정과 같은 구성).
C8FROM=$(grep -o 'const C8_GATES = {[^}]*};' "$COPY/script.js")
if [ "${C8ON:-0}" = 1 ]; then C8TO='const C8_GATES = { familiaSites: true };'; else C8TO='const C8_GATES = { familiaSites: false };'; fi
[ "$C8FROM" = "$C8TO" ] || node -e "$PATCH" "$COPY/script.js" "$C8FROM" "$C8TO" || exit 3
# 2026-12-06 W-1 활성화 뒤(루카 승인): 디스크 기본값은 3개 모두 켬. w1a · w1 변형은 각자 값, 나머지 변형은 W-1 끔(활성화 전 측정과 같은 구성). 현재 줄을 읽어 치환한다.
W1FROM=$(grep -o 'const W1_GATES = {[^}]*};' "$COPY/script.js")
W1TO=${W1:-'const W1_GATES = { acquire: false, growth: false, effect: false };'}
[ "$W1FROM" = "$W1TO" ] || node -e "$PATCH" "$COPY/script.js" "$W1FROM" "$W1TO" || exit 3
# 2026-12-07 W-2 행운: 디스크 기본값은 꺼짐. w2 변형만 켠다(다른 변형은 디스크 값 그대로).
# 2026-12-07 W-2 활성화 뒤(루카 승인): 디스크 기본값은 켬. w2 변형만 켜고, 나머지 변형은 W-2 끔(활성화 전 측정과 같은 구성). 현재 줄을 읽어 치환한다.
W2FROM=$(grep -o 'const W2_GATES = {[^}]*};' "$COPY/script.js"); W2TO=${W2:-'const W2_GATES = { luck: false };'}
[ "$W2FROM" = "$W2TO" ] || node -e "$PATCH" "$COPY/script.js" "$W2FROM" "$W2TO" || exit 3
# 2026-12-07 B2(루카 결정 "결정 요청 전부 권장으로"): 디스크 기본값은 모두 꺼짐. b2s 변형만 켠다(= 현재 기준 w2 구성 + B2 관문 4개). 다른 변형은 디스크 값(꺼짐) 그대로.
# 2026-12-08 B2 4개 활성화 뒤(루카 결정 카드 "4개 활성화·기준선·병합 진행"): 디스크 기본값은 4개 켬. b2s · b2t · b2a 는 각자 값, 나머지 변형은 B2 끔(활성화 전 측정과 같은 구성). 현재 줄을 읽어 치환한다.
B2FROM=$(grep -o 'const B2_GATES = {[^}]*};' "$COPY/script.js"); B2TO=${B2:-'const B2_GATES = { market: false, school: false, treatment: false, focus: false };'}
[ "$B2FROM" = "$B2TO" ] || node -e "$PATCH" "$COPY/script.js" "$B2FROM" "$B2TO" || exit 3
if [ -n "${B2F:-}" ]; then B2FFROM=$(grep -o 'const B2F_GATES = {[^}]*};' "$COPY/script.js"); node -e "$PATCH" "$COPY/script.js" "$B2FFROM" "$B2F" || exit 3; fi   # 2026-12-07 B2 가족 3항목(루카 승인) — b2s 변형만
# 2026-12-09 B2F 가족 3개 활성화 뒤(루카 사전 승인 · ChatGPT B2F QA2 1차 통과): 디스크 기본값은 3개 켬. b2s · b2fh · b2fi · b2fo 는 위에서 각자 값, 나머지 변형은 B2F 끔(활성화 전 측정과 같은 구성). 현재 줄을 읽어 치환한다.
B2FFROM=$(grep -o 'const B2F_GATES = {[^}]*};' "$COPY/script.js"); B2FTO=${B2F:-'const B2F_GATES = { household: false, inheritance: false, orphan: false };'}
[ "$B2FFROM" = "$B2FTO" ] || node -e "$PATCH" "$COPY/script.js" "$B2FFROM" "$B2FTO" || exit 3
# 2026-12-09 B2H 재능 공개 · 부모의 과거: 디스크 기본값은 꺼짐. b2h · b2hr 변형만 켠다(다른 변형은 디스크 값 그대로). 현재 줄을 읽어 치환한다.
if [ -n "${B2H:-}" ]; then B2HFROM=$(grep -o 'const B2H_GATES = {[^}]*};' "$COPY/script.js"); [ "$B2HFROM" = "$B2H" ] || node -e "$PATCH" "$COPY/script.js" "$B2HFROM" "$B2H" || exit 3; fi
# 2026-12-10 B2H 활성화 뒤(루카 승인): 디스크 기본값은 2개 켬. b2h · b2hr 는 위에서 각자 값, 나머지 변형은 B2H 끔(활성화 전 측정과 같은 구성). 현재 줄을 읽어 치환한다.
B2HFROM=$(grep -o 'const B2H_GATES = {[^}]*};' "$COPY/script.js"); B2HTO=${B2H:-'const B2H_GATES = { reveal: false, parentPast: false };'}
[ "$B2HFROM" = "$B2HTO" ] || node -e "$PATCH" "$COPY/script.js" "$B2HFROM" "$B2HTO" || exit 3
# 2026-12-11 W-3 · B4: 디스크 기본값은 꺼짐. w3 · b4 · w3b4 변형만 켠다. 현재 줄을 읽어 치환한다.
if [ -n "${W3:-}" ]; then W3FROM=$(grep -o 'const W3_GATES = {[^}]*};' "$COPY/script.js"); [ "$W3FROM" = "$W3" ] || node -e "$PATCH" "$COPY/script.js" "$W3FROM" "$W3" || exit 3; fi
if [ -n "${B4:-}" ]; then B4FROM=$(grep -o 'const B4_GATES = {[^}]*};' "$COPY/script.js"); [ "$B4FROM" = "$B4" ] || node -e "$PATCH" "$COPY/script.js" "$B4FROM" "$B4" || exit 3; fi
# 2026-12-11 B2M(A2) 늦게 발현하는 재능: 디스크 기본값은 꺼짐. b2m 변형만 켠다. 현재 줄을 읽어 치환한다.
if [ -n "${B2M:-}" ]; then B2MFROM=$(grep -o 'const B2M_GATES = {[^}]*};' "$COPY/script.js"); [ "$B2MFROM" = "$B2M" ] || node -e "$PATCH" "$COPY/script.js" "$B2MFROM" "$B2M" || exit 3; fi
# 2026-12-11 W3 · B4 · B2M 활성화 뒤(루카 결정 카드 "둘 다 켜고 기준선 한 번 갱신"): 디스크 기본값은 7개 켬. w3 · b4x · w3b4 · b2m 은 위에서 각자 값, 지정하지 않은 관문과 나머지 변형은 끔(활성화 전 측정과 같은 구성). 현재 줄을 읽어 치환한다.
W3FROM=$(grep -o 'const W3_GATES = {[^}]*};' "$COPY/script.js"); W3TO=${W3:-'const W3_GATES = { wargame: false, guild: false, denatus: false };'}
[ "$W3FROM" = "$W3TO" ] || node -e "$PATCH" "$COPY/script.js" "$W3FROM" "$W3TO" || exit 3
B4FROM=$(grep -o 'const B4_GATES = {[^}]*};' "$COPY/script.js"); B4TO=${B4:-'const B4_GATES = { companion: false, promotion: false, canonEvents: false };'}
[ "$B4FROM" = "$B4TO" ] || node -e "$PATCH" "$COPY/script.js" "$B4FROM" "$B4TO" || exit 3
B2MFROM=$(grep -o 'const B2M_GATES = {[^}]*};' "$COPY/script.js"); B2MTO=${B2M:-'const B2M_GATES = { awaken: false };'}
[ "$B2MFROM" = "$B2MTO" ] || node -e "$PATCH" "$COPY/script.js" "$B2MFROM" "$B2MTO" || exit 3
# 2026-12-11 D-FALNA_I0: 디스크 기본값은 꺼짐. falnai0 변형만 켠다(정확히 1회 일치해야 진행).
# 2026-12-15 팔나 I0 활성화(루카 요청) 뒤: 디스크 기본값은 켬. FI0 를 정하지 않은 변형은 끈다(= 활성화 전 측정 구성 유지), falnai0 · fi0cur 만 켠다.
FI0FROM=$(grep -o 'const FALNA_I0_GATES = {[^}]*};' "$COPY/script.js"); FI0TO=${FI0:-'const FALNA_I0_GATES = { atGrant: false };'}; [ "$FI0FROM" = "$FI0TO" ] || node -e "$PATCH" "$COPY/script.js" "$FI0FROM" "$FI0TO" || exit 3; echo "falnai0: $(grep -n 'const FALNA_I0_GATES' "$COPY/script.js")"
# 2026-12-13 #18 특별 진로(루카 결정 카드 "권장안 전부(A+B)"): 디스크 기본값은 꺼짐. sc · scof · scbr 변형만 켠다(정확히 1회 일치해야 진행).  2026-12-14 #18 활성화(루카 카드 "켜고 기준선 갱신") 뒤: 디스크 기본값은 켬. sc · scof · scbr 은 각자 값, 나머지 변형은 끔(활성화 전 측정과 같은 구성). sc 는 이제 디스크 구성(깨끗한 사본과 같아야 함, 대조).
SCFROM=$(grep -o 'const SC_GATES = {[^}]*};' "$COPY/script.js"); SCTO=${SC:-'const SC_GATES = { officer: false, branch: false };'}; [ "$SCFROM" = "$SCTO" ] || node -e "$PATCH" "$COPY/script.js" "$SCFROM" "$SCTO" || exit 3; echo "sc: $(grep -n 'const SC_GATES' "$COPY/script.js")"
# 2026-12-16 #15 무거운 장면 빼기: 디스크 기본값은 꺼짐. hs · hsg 변형만 켠다. hs 는 hs15Active 를 '관문이 켜져 있으면 고름'으로 바꿔 모든 생애가 빼기를 고른 경우를 잰다(정확히 1회 일치해야 진행).
if [ "${HS15:-0}" = 1 ]; then HSFROM=$(grep -o 'const HS15_GATES = {[^}]*};' "$COPY/script.js"); HSTO='const HS15_GATES = { skip: true };'; [ "$HSFROM" = "$HSTO" ] || node -e "$PATCH" "$COPY/script.js" "$HSFROM" "$HSTO" || exit 3; fi
if [ "${HS15FORCE:-0}" = 1 ]; then node -e "$PATCH" "$COPY/script.js" 'function hs15Active() { return HS15_GATES.skip && hs15Gen === lifeGen; }' 'function hs15Active() { return HS15_GATES.skip; }' || exit 3; fi
echo "hs15: $(grep -n 'const HS15_GATES' "$COPY/script.js") / $(grep -c 'function hs15Active() { return HS15_GATES.skip; }' "$COPY/script.js")"
# 2026-12-16 W14 성별(루카 결정 카드 "권장안 전부로 구현"): 디스크 기본값은 꺼짐. w14 변형만 켠다(표시 · 기록만, 깨끗한 사본과 같아야 함 — 결과 불변 확인).
# 2026-12-17 W14 활성화(루카 카드 "지금 켜기"): 디스크 기본값 켬. w14 변형은 켬(= 디스크), 나머지 변형은 끔(활성화 전 측정 구성 유지, 결과 불변이라 통계 차이 없음).
W14FROM=$(grep -o 'const W14_GATES = {[^}]*};' "$COPY/script.js"); if [ "${W14:-0}" = 1 ]; then W14TO='const W14_GATES = { gender: true };'; else W14TO='const W14_GATES = { gender: false };'; fi; [ "$W14FROM" = "$W14TO" ] || node -e "$PATCH" "$COPY/script.js" "$W14FROM" "$W14TO" || exit 3
echo "w14: $(grep -n 'const W14_GATES' "$COPY/script.js")"
{ echo "variant=$V on=[$ON] head=$(git -C "$ROOT" rev-parse HEAD) node=$(node --version) start=$(date -u +%FT%TZ)"; echo "patched: $(grep -n 'const P3N1_GATES' "$COPY/script.js")"; echo "c8: $(grep -n 'const C8_GATES' "$COPY/script.js")"; echo "w1: $(grep -n 'const W1_GATES' "$COPY/script.js")"; echo "w2: $(grep -n 'const W2_GATES' "$COPY/script.js")"; echo "b2: $(grep -n 'const B2_GATES' "$COPY/script.js")"; echo "b2f: $(grep -n 'const B2F_GATES' "$COPY/script.js")"; echo "b2h: $(grep -n 'const B2H_GATES' "$COPY/script.js")";
  echo "script.js sha256 원본 $(sha256sum < "$ROOT/script.js" | cut -c1-64) / 사본 $(sha256sum < "$COPY/script.js" | cut -c1-64)"; } | tee "$OUT/env.txt"
RC=0   # QA1 수정 2(2026-12-04): 하위 명령 중 하나라도 실패하면 이 스크립트도 0 이 아닌 코드로 끝낸다
MAX_PARALLEL=$(nproc) SIM_LIFE_DUMP_EXTRA=${W1:+1} node "$ROOT/logs/v178_f1/tools/run48k.js" "$COPY" "$OUT/48k" > "$OUT/48k_run.out" 2>&1; r=$?; echo "run48k exit=$r" | tee -a "$OUT/env.txt"; [ $r -eq 0 ] || RC=1
# run48k.js 는 하위 test_runner 종료 코드를 출력만 하므로 16개 모두 exit=0 인지 따로 본다
if grep -Eq 'exit=[1-9]|exit=null' "$OUT/48k_run.out" || [ "$(grep -c 'exit=0' "$OUT/48k_run.out")" != 16 ]; then echo "run48k 하위 실행 실패" | tee -a "$OUT/env.txt"; RC=1; fi
(cd "$OUT/48k" && sha256sum life_*.json tr_*.log | sort -k2) > "$OUT/48k_SHA256SUMS.txt"
node "$ROOT/logs/v178_f1/tools/compare48k.js" "$CLEAN" "$OUT/48k" > "$OUT/compare48k.txt" 2>&1; r=$?; echo "compare48k exit=$r" | tee -a "$OUT/env.txt"; [ $r -eq 0 ] || RC=1
STATS_EVS_EXTRA=conscript,ares_mobilization,ritual,elf_touch,curse_awaken,hero_sacrifice,b4_sc_officer_offer,b4_sc_captain_offer,b4_sc_officer_duty,b4_sc_expedition_lead,b4_sc_branch_offer,b4_sc_branch_work,wargame,neglect,supporter_route,w3_wargame_watch,w3_wargame_support,w3_guild_register,w3_magic_stone,w3_guild_quest,w3_denatus_news,b4_companion_dive,b4_companion_work,b4_companion_news,b4_promotion,b4_monster_festival,b4_city_rumor,b4_city_upheaval,b2_parent_past,b2_hidden_legacy,b2_borrow,b2_market,b2_school,b2_treatment,theology,gods_whim,merchant_trade,farm_season,buy_dual_potion,buy_pyonkichi,craft_drop_weapon,magic_sword_crozzo,buy_elemental_cloth,blacksmith_forge,sick,hieroglyph_unlock,minotaur node "$ROOT/logs/v178_b2/tools/p3n1_stats.js" "$CLEAN" "$OUT/48k" "$OUT/p3n1_stats.json" > "$OUT/p3n1_stats.txt" 2>&1; r=$?; echo "p3n1_stats exit=$r" | tee -a "$OUT/env.txt"; [ $r -eq 0 ] || RC=1
if [ -n "${B2M:-}" ]; then node "$ROOT/logs/v178_b2/tools/b2m_stats.js" "$OUT/48k" "$CLEAN" > "$OUT/b2m_stats.txt" 2>&1; r=$?; echo "b2m_stats exit=$r" | tee -a "$OUT/env.txt"; [ $r -eq 0 ] || RC=1; echo "===== b2m_stats ($V) ====="; cat "$OUT/b2m_stats.txt"; fi   # 2026-12-11 A2
if [ -n "${W1:-}" ]; then node "$ROOT/logs/v178_w1/tools/w1_stats.js" "$OUT/48k" > "$OUT/w1_stats.txt" 2>&1; r=$?; echo "w1_stats exit=$r" | tee -a "$OUT/env.txt"; [ $r -eq 0 ] || RC=1; echo "===== w1_stats ($V) ====="; cat "$OUT/w1_stats.txt"; fi
if [ -n "${W1:-}" ]; then node "$ROOT/logs/v178_w1/tools/w1_level_stats.js" "$OUT/48k" > "$OUT/w1_level_stats.txt" 2>&1; r=$?; echo "w1_level_stats exit=$r" | tee -a "$OUT/env.txt"; [ $r -eq 0 ] || RC=1; echo "===== w1_level_stats ($V) ====="; cat "$OUT/w1_level_stats.txt"; fi   # 2026-12-06 ChatGPT QA B1: 신비 보유자 수 + 전체 승급 횟수
echo "===== compare48k ($V) ====="; cat "$OUT/compare48k.txt"
echo "===== p3n1_stats ($V) ====="; cat "$OUT/p3n1_stats.txt"
echo "end=$(date -u +%FT%TZ)" | tee -a "$OUT/env.txt"
rm -rf "$COPY"
echo "long-run-extra 판정 RC=$RC" | tee -a "$OUT/env.txt"
exit $RC
