#!/bin/bash
# F1D4A P1 — 전체 검증 실행 스크립트(시험 전용). 게임 코드·F1 기준 파일을 바꾸지 않는다. 로그는 지정한 폴더에만 쓴다.
# 사용: bash tests/p1_verify.sh <출력 폴더>
# 각 항목의 종료 코드를 <출력 폴더>/logs/*.log 끝에 "exit=N" 으로 적고, 하나라도 0 이 아니면 이 스크립트도 0 이 아닌 코드로 끝난다.
# 실행할 항목을 미리 등록해 두고 끝에서 대조한다(tests/lib/verify_run.sh). 판정은 래퍼만 쓰는 상태 기록(<출력 폴더>/status/)으로 하며
# 명령 출력(logs/)은 판정에 쓰지 않는다. 강제 종료되어 상태를 남기지 못한 항목, 시작되지 못한 항목, 상태 기록이 손상된 항목은 실패다.
# 결과를 읽을 때는 스크립트 종료 코드와 logs/99_done.log 의 ALL_DONE 줄을 함께 확인한다(이 스크립트 자체가 강제 종료되면 99_done.log 가 없다).
# 종료 코드: 0 = 전부 성공, 1 = 검증 실패, 3 = 판정에 필요한 기록(I/O) 실패, 2 = 준비 실패. 백그라운드 작업은 vr_bg / vr_wait 로 PID 마다 종료 상태를 모은다.
set -u
OUT=${1:?usage: bash tests/p1_verify.sh <out dir>}
ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT" || exit 2
. "$ROOT/tests/lib/verify_run.sh"
vr_init "$OUT" || exit 2        # 출력 폴더 검증·잠금 확보. 그 전에는 출력 폴더 아래 어떤 경로도 만들거나 열지 않는다
L="$VR_L"; C="$OUT/compare"
# 비교 결과 폴더는 잠금 확보 뒤에 준비한다: 링크면 거부, 없으면 한 단계만 만든다(-p 없음 — 링크를 따라 만들지 않음), 있으면 링크 아닌 폴더여야 한다.
# 실패하면 기록 실패로 남기고 vr_finish 로 끝낸다(잠금 해제·보고는 기존 종료 계약대로, 종료 코드 3).
if [ -L "$C" ] || { [ ! -e "$C" ] && ! mkdir -- "$C" 2>/dev/null; } || [ -L "$C" ] || [ ! -d "$C" ]; then
    vr_note_ioerr "compare 폴더 준비($C: 링크이거나 폴더가 아니거나 만들지 못함)"
    vr_finish; exit $?
fi
# 이번 실행에서 반드시 끝나야 하는 항목(아래 run 호출과 1:1). 여기 없는 이름으로는 run 할 수 없고, 여기 있는데 기록이 없으면 실패다.
# 10_feat_p5_test = P5 D-FEAT 시험(FD-1·3·5·6). BLOCKED 항목은 통과로 세지 않고 로그에 따로 남는다.
# 10_fsr_g1_test = F1D4A G1-가 free_supporter_route 지상 재설계 시험(D-FSR §4 FSR-T1~T4). 추가 항목.
# 10_n3a_test = F1D4A N3-a 던전 도달 층 기록 시험(D-N3 r2 §9 RF-1~RF-17, 정적 검사 S1~S7). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_n3b_test = F1D4A N3-b 층 자격 조건 시험(D-N3B r3 §6·§6a RF-9~RF-22·RF-9m). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_a34_text_test = N3C·A3·A4 결과 불변 문구 변경 3+1값 정적 시험(D-N3C r2 §5 · D-A34 r1 §4, 사용자 승인 2026-11-29). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_a1_city_test = P5 A1·A1-연령·A2 city_disaster [2]·[3] 시험(D-A1 r1 §5, 사용자 결정 2026-11-30). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_p8_test = F1D4A P-8 팔나 수령 규칙 시험(D-P8 r1 §5, 사용자 결정 2026-11-30). 26_p8_browser_file · 27_p8_browser_inline = 결정 카드 화면(합성 표시). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_canon_d1_test = CANON D-1 극동 설명 문구 정적 시험(사용자 결정 2026-12-01). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_canon_d2_test = CANON D-2 가(용의 계곡 부근) 정적 시험 + 승인 도우미 변이 시험(사용자 결정 2026-12-01 v37). 추가 항목.
# 10_b1_text_test · 15_b1_text_mutation = P3/N1 묶음 1 문구 시험(C5 · C7 · C9-문구 · F1 출생 조사 · F4, 사용자 승인 2026-12-03 v49) · 변이 6종. 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_p3n1_gates_test · 16_p3n1_gates_mutation = P3/N1 묶음 2 ~ 4(C1-K · C9 · C3 · C3-K · C4 · C1 가′ · C2 · C6, 사용자 승인 2026-12-03 v51) 관문 시험 · 변이 11종. 관문은 격리 사본에서만 켠다. 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_p3n1_harness_test · 45_p3n1_browser_file · 46_p3n1_browser_inline = P3/N1 ChatGPT 1차 QA(2026-12-04) 반영: 실제 시뮬레이터 하네스(선봉 부상 사망 없음 · C6 고용 종료 생애별 대조) · 관문 켠 사본 Chromium. 추가 항목.
# 10_c8_text_test = C8 분리 제출 B 문구 변경(깡총이 지문 · 마검 문구 · 아이템 이름, 사용자 결정 2026-12-04, 게임 고유 문구 · 원작 확정 아님) 시험. 추가 항목.
# 10_c8_revert_lib_test = C8 r2 되돌림 도구(lib_c8_text_approved · lib_ko_terms_approved) 정상 · 불일치 · 다중 일치 경로 시험(ChatGPT 1차 2026-12-04 참고 1). 추가 항목.
# 10_canon_r8_text_test = CANON r8 §11.7 충돌 3건 문구(운디네 클로스 · 방호포 실패 · 영웅 결말 대종루, 사용자 결정 2026-12-04) · 되돌림 도구 경로 시험. 추가 항목.
# 10_ko_terms_test = C8 분리 제출 C 한국어판 번역 표기(멜렌 · 살라만더 울 · 골라이아스, 사용자 지시 2026-12-04) 시험. 추가 항목.
# 10_devabil_test · 10_w1_test · 19w_w1_mutation = W-1 발전 어빌리티(루카 결정 2026-12-05 DA-1 ~ DA-6, 관문 W1_GATES 3개 꺼짐) 1단계 엔진 시험 · W-1 시험 · 변이 10종. 추가 항목.
# 10_b1b_screens_test · 19b_b1b_screens_mutation · 49_b1b_browser_file · 50_b1b_browser_inline = B1b-1 결과 불변 화면 기능 2(#12 공유 카드 · 전생 기록 · 추모관 · #23 인연 목록 · 도감 · #24 업적 수집, 루카 승인 2026-12-06) 시험 · 변이 12종 · Chromium. 추가 항목.
# 73_u2_browser_file · 74_u2_browser_inline = U2 상태 패널(표시 전용, script.js 끝 u2RenderPanel · renderStats 끝줄 호출) 실제 Chromium. 추가 항목.
# 71_u1_browser_file · 72_u1_browser_inline = U1 화면 뼈대(표시 전용, 화면 개편안 r1 · 루카 결정 카드 2026-12-12 "U1~U4 차례로 진행") 배치 · 겹침 · id 보존 실제 Chromium. 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_b1b_seed_test · 10_b1b_birth_test · 10_b1b_heavy_test · 10_b1b_source_test · 19f_b1b_features_mutation = B1b-2 #26 시드 재도전 · B1b-3 #20 태어날 곳 고르기(루카 결정 카드 2026-12-06) · #15 무거운 장면 요약 · B1b-4 #14 출처 표기 시험 · 변이 17종(+ ChatGPT 1차 QA 수정 1: 10_b1b_storage_test 저장소 쓰기 실패 · 변이 FM18~24, 합계 24종). 49/50 Chromium 은 같은 파일에 #26 · #20 · #15 · #14 확인 추가. 추가 항목.
# 10_w2_luck_test · 19l2_w2_luck_mutation = W-2 발전 어빌리티 행운(루카 결정 카드 2026-12-07 권장안, 관문 W2_GATES.luck 꺼짐) 시험 · 변이 11종(+ ChatGPT 1차 수정 2: 10_w2_gate_combo_test W1 성장 × W2 행운 4조합, 수정 3: 변이 판정 강화 · 대조 변이). 추가 항목.
# 10_b2_reflect_test · 19b2r_b2_reflect_mutation · 51_b2_reflect_browser_file · 52_b2_reflect_browser_inline = B2-1 #8 자동 진행 중 성찰 표시(루카 결정 카드 2026-12-07 B2-8 가, 결과 불변 · DOM 전용) 시험 · 변이 8종 · 실제 Chromium. 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_b2_gates_test · 19b2g_b2_gates_mutation = B2 결과가 바뀌는 화면 기능 관문(B2_GATES 시장 · 진학 · 치료 · 올해의 초점, 모두 꺼짐, 루카 결정 2026-12-07 "결정 요청 전부 권장으로") 시험 · 변이 10종. 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_b2_focus_draw_test · 19b2d_b2_focus_draw_mutation = B2 QA1c 초점 추첨 경계(일반 · 사건 없음 · 재검사 실패 · 후속 선택 · 성찰 · 팔나 수여) · 직업 변경 즉시 검사 시험 · 변이 6종(ChatGPT B2 QA1b 재검수 2026-12-08). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 55_b2_act_browser_file · 56_b2_act_browser_inline = B2 4개 활성화(2026-12-08) 뒤 디스크 기본 구성 실제 Chromium(사본 패치 없음, 시드 4 · 11 · 27 실제 생애 진행). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 53_b2_focus_browser_file · 54_b2_focus_browser_inline = B2-4 올해의 초점 선택 상자 실제 Chromium(켠 사본 임시 폴더, ChatGPT B2 1차 2026-12-07 수정 3). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_b2_family_test · 19b2f_b2_family_mutation = B2 가족 3항목(B2F_GATES 가계 · 유산 · 고아, 모두 꺼짐, 루카 결정 카드 2026-12-07 "권장안 승인") 시험 · 변이 10종. 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_w1_chance_test · 10_w1_rollback_test · 19c_w1_chance_mutation · 19r_w1_rollback_mutation = 2026-12-06 ChatGPT 1차 QA(W-1 활성화) 보완 B1 · B3: 신비 0.5% 판정 · 롤백(합성 상태) 시험과 변이. 추가 항목.
# 10_b1a_life_test · 19l_b1a_life_mutation = B1a-3 이름 짓기 · 삶의 결 · 인생 지도(#25 · #13 · #31, 2026-12-05) 시험 · 변이 8종(Chromium 은 47/48_b1a_browser 에 포함). 추가 항목.
# 10_b1a_speed_test · 19s_b1a_speed_mutation = B1a-2 자동 진행 속도 · 일시정지(#7, 2026-12-05) 시험 · 변이 7종(Chromium 확인은 47/48_b1a_browser 에 포함). 추가 항목.
# 10_b1a_hint_test · 19_b1a_hint_mutation · 47_b1a_browser_file · 48_b1a_browser_inline = B1a-1 결과 불변 화면 기능(#27 효과 방향 · #28 육성 힌트 · #30 자동 기본 표시, 2026-12-05) 시험 · 변이 8종 · Chromium. 추가 항목.
# 10_c8_step2_test · 18_c8_step2_mutation = C8 2단계 시설 사건 연결 관문(C8_GATES.familiaSites, 기본 꺼짐) 시험 · 변이 7종(2026-12-05). 추가 항목.
# 10_c8_sites_test · 17_c8_sites_mutation = C8 1단계 파밀리아 시설 표 · atFamiliaSiteOf(사용자 결정 2026-12-04 안 A) 시험 · 변이 6종. 추가 항목.
# 10_p6_alias_test · 43_p6_browser_file · 44_p6_browser_inline = P6 D-ALIAS 이명 시험(D-ALIAS r1 §6 AL-T1 ~ AL-T5 · AL-R · AL-B, 사용자 승인 2026-12-02). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_d9_conversion_1y_test · 38_d9_browser_file · 39_d9_browser_inline = D-9 개종 1년 규칙 시험(D-CONVERSION_1Y r3 §10 CY-1 ~ CY-10 · CY-L · CY-S · CY-M · CY-B, 사용자 승인 2026-12-02). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_d9_qa1_test = D-9 ChatGPT 1차 QA 반영(F-1 열린 동기화 범위 CY-F1a ~ F1g · F-2 C1Y-4 가/나 나란히 CY-F2, 2026-12-02). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_origin_bias_test · 36/37_origin_bias_browser_file/inline = D-6 출신지 성장 편향 시험(D-ORIGIN_BIAS r1 §5, 사용자 결정 2026-12-01 v39). 추가 항목. **결과가 바뀌는 변경이라 05b · 06b(기준선 8f94cc0 비교) 실패가 예상된다 — 통과로 적지 않는다.**
# 10_n4b_test = F1D4A N4B 성찰 지점 시험(D-N4B r2 §7, 사용자 결정 2026-12-01). 34_n4b_browser_file · 35_n4b_browser_inline = 실제 시작 화면 클릭 진행([실제 진행]). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_n4c_test = F1D4A N4-4c 기질 · 재능의 징후 시험(D-N4 r1 §3, 사용자 결정 2026-11-30). 28_n4c_browser_file · 29_n4c_browser_inline = 화면(합성 표시). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 32_p8_flow_browser_file · 33_p8_flow_browser_inline = P-8 거절→재요청→수여 · 옛 대기 표지 정리(QA r1 실행 시험 4, [합성 시작]+[실제 진행], 시드 고정). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 24_a1_browser_file · 25_a1_browser_inline = P5 A1 city_disaster 화면 표시 Chromium 시험(합성 표시, 실제 생애 결과 아님. 사용자 결정 2026-11-30 A1-S 의 A1-8). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 22_a34_browser_file · 23_a34_browser_inline = N3C·A3·A4 화면 표시 Chromium 시험(합성 표시, 실제 생애 결과 아님. 사용자 승인 2026-11-30 등록). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_p4_test = F1D4A P4 시험(F-A dungeonReach · F-A2 이주 선택 · HS-1 · 규칙 D, D-REGION §8.5.5). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 05·06 = F1 역사적 기준(logs/v178_f1, 보존·불변) 대조. 05m·06m = 현재 main 기준선(logs/baseline_main_f63c851) 대조. 서로 섞지 않고 각각 판정한다.
# 10_b2h_test · 19b2h_b2h_mutation · 63_b2h_browser_file · 64_b2h_browser_inline = B2H 재능 공개 시점 · 부모의 과거(관문 B2H_GATES 2개 꺼짐, 루카 승인 2026-12-09 "재능·혈통 설계안 구현") 시험 · 변이 14종 · 켠 사본 Chromium. 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_b2m_test · 19b2m_b2m_mutation · 65_b2m_browser_file · 66_b2m_browser_inline = A2 늦게 발현하는 재능(관문 B2M_GATES 꺼짐, 루카 승인 2026-12-11 "A2 실제 재능 발현 구현"). 브라우저 시험은 켠 임시 사본(대상 100%, 합성 주입 없음). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 10_w3b4_test · 19w3b4_w3b4_mutation · 67_w3b4_browser_file · 68_w3b4_browser_inline = W-3 · B4 · W13(관문 W3_GATES · B4_GATES 모두 꺼짐, 루카 카드 2026-12-11 "권장안 전부(W-3도 함께)"). 브라우저 시험은 켠 임시 사본(합성 주입 없음). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 19s14_s14_mutation · 81_s14_browser_file · 82_s14_browser_inline = #14 ● 문구별 출처 표기(루카 결정 카드 2026-12-13 "둘 다(#14 먼저)", 표시 전용) 변이 6종 · Chromium. 추가 항목.
# 10_sc18_test · 19sc18_sc18_mutation · 83_sc18_browser_file · 84_sc18_browser_inline = #18 특별 진로 A 간부 · 단장 + B 직업 갈래(루카 결정 카드 2026-12-13 "권장안 전부(A+B)", 관문 SC_GATES 꺼짐). 추가 항목.
# 10_sc18_qa1_test · 85_sc18_off_evidence = #18 ChatGPT SC18 1차 보류(근거 보완 요청) 대응: 역할 모델 · roleErrors 검증기(scRoleProblems) · 던전 노출 · 관문 꺼짐 회귀(작업 트리 / #18 블록 지운 사본 / main 1f6c609 의 16시드 결과 · 난수 호출 수 · 소비 순서 · 값 열 대조). 추가 항목.
# 86_sc18_act_browser_file · 87_sc18_act_browser_inline = #18 활성화(645796b) ChatGPT SC18-ACT 1차 '수정 1건 후 재확인'(2026-12-15) 추가 시험: 실제 Chromium, 새로고침 뒤 b4_sc 6개 1회 등록 · 여러 생애 연속 중복 없음 · familiaRole 확장 중복 없음 · W3/B4 공존. 추가 항목.
# 10_w4_magic_test · 88/89_w4_browser = W-4 마법 · 스킬 개별 목록(D-W4_MAGIC_SKILL_REQUEST_r1 권장안 A, 관문 W4_GATES.list 꺼짐). 90/91_sc18_branch_browser = 구현률 r6 QA1 수정 1(#18 갈래 5개 실제 Chromium). 추가 항목.
# 98_w15_hazard_qa1 · 99/100_w15_hazard_browser = W15 2단계 hazard 실행 시험 보강(ChatGPT 1차 2026-12-17 23:02Z 요청: 꺼짐 = main c895218 · 1겹 적용 · 실패 결과만 · 던전 노출 · 가드). 추가 항목.
# 10_w15_test · 96/97_w15_browser = W15 던전 사망 양상 · 생명표 1단계(D-W15_LIFE_TABLE_REQUEST_r1, 루카 결정 카드 2026-12-17 "1단계 먼저(결과 불변)", 관문 W15_GATES 꺼짐, 켠 동작은 격리 사본). 추가 항목.
# 10_w14_gender_test · 94/95_w14_browser = W14 성별(D-W14_GENDER_REQUEST_r1 권장안 전부, 루카 결정 카드 2026-12-16, 관문 W14_GATES.gender 꺼짐, 켠 동작은 격리 사본). 추가 항목.
# 10_hs15_skip_test · 92/93_hs15_browser = #15 무거운 장면 빼기(D-HS15_SCENE_SKIP_r1 권장안, 관문 HS15_GATES.skip 꺼짐, 켠 동작은 격리 사본). 추가 항목.
# 05o·06o = #18 특별 진로 활성화 기준선(logs/baseline_main_645796b, 루카 결정 카드 2026-12-14 "켜고 기준선 갱신(병합은 따로)" · ChatGPT SC18 QA1 재검수 1차 통과) 대조. 현재 판정에 쓰는 필수 비교다. 05l·06l 은 이제 역사적 비교(달라지면 실패 예상).
# 05y·06y = JB1 직업 다시 고르기 + main 37d82fc(PT3-E · FX2 등) 합친 판 기준선(logs/baseline_main_242bdb0, 루카 결정 카드 2026-12-26 "둘 다 켜기" · ChatGPT JB1 재검수 1차 통과). 현재 판정에 쓰는 필수 비교다. 05x·06x 는 이제 역사적 비교(달라지면 실패 예상). 추가 항목.
# 05x·06x = PT3-E 학구 진로 + main 2522e96(RN-1 · PT5 · PT6) 합친 판 기준선(logs/baseline_main_d19ba99, 루카 결정 카드 2026-12-25 "권장값 그대로 켜기" · ChatGPT 활성화 확인 1차 통과 2026-12-26). 현재 판정에 쓰는 필수 비교다. 05w·06w 는 이제 역사적 비교(달라지면 실패 예상). main 에 들어가지 않은 활성화 확인용 기준선 1f0d867(옛 05v·06v)은 등록하지 않는다. 추가 항목.
# 05w·06w = PT5 · PT6 활성화 기준선(logs/baseline_main_64af570, Lv.4 이상 상층 · 중층 위업 제외 · 돈이 모자란 선택지 숨김, 루카 결정 카드 2026-12-25 "둘 다 켠다" · ChatGPT 1차 통과). 현재 판정에 쓰는 필수 비교다. 05v·06v 는 이제 역사적 비교(달라지면 실패 예상). 추가 항목.
# 05v·06v = RN-1 활성화 + PT4 합친 판 기준선(logs/baseline_main_036e9d7, 극동 출생 르나르 5%, 루카 결정 카드 2026-12-25 "5%로 켜기" · ChatGPT RN-1 1차 통과). 현재 판정에 쓰는 필수 비교다. 05u·06u 는 이제 역사적 비교(달라지면 실패 예상). 추가 항목.
# 05u·06u = PT4 활성화 기준선(logs/baseline_main_dfdf72b, 상단 여행 주신 허락 · 승진 시기, 루카 결정 카드 2026-12-24 "둘 다 켜기" · ChatGPT PT4 1차 통과). 현재 판정에 쓰는 필수 비교다. 05t·06t 는 이제 역사적 비교(달라지면 실패 예상). 추가 항목.
# 05t·06t = PT3-H 활성화 기준선(logs/baseline_main_0949957, 레벨 상한 9 · 상층 터주급 Lv.2 · 상층 이레귤러 의뢰, 루카 결정 카드 2026-12-23 "둘 다 켜고 기준선 갱신" · ChatGPT PT3-H r2 보강 1차 통과). 현재 판정에 쓰는 필수 비교다. 05s·06s 는 이제 역사적 비교(달라지면 실패 예상). 추가 항목.
# 05s·06s = PT3 피드백 반영 활성화 기준선(logs/baseline_main_9a39927, 루카 결정 카드 2026-12-21 "넷 다 켜고 기준선 갱신" · ChatGPT PT3 재검수 1차 통과). 현재 판정에 쓰는 필수 비교다. 05r·06r 는 이제 역사적 비교(달라지면 실패 예상). 추가 항목.
# 05r·06r = W15 1·2단계 활성화 기준선(logs/baseline_main_602675e, 루카 결정 카드 2026-12-18 "1·2단계 함께 켜고 기준선 갱신" · ChatGPT W15 QA1 1차 통과). 현재 판정에 쓰는 필수 비교다. 05q·06q 는 이제 역사적 비교(달라지면 실패 예상). 추가 항목.
# 05q·06q = 팔나 I0 활성화 기준선(logs/baseline_main_3d82f63, 루카 요청 2026-12-15 "팔나 I0 … 켜 주시고", D-FALNA_I0 안 B). 현재 판정에 쓰는 필수 비교다. 05o·06o 는 이제 역사적 비교(달라지면 실패 예상). 추가 항목.
# 05l·06l = W3 · B4 · B2M 활성화 기준선(logs/baseline_main_b148962, 루카 결정 카드 2026-12-11 "둘 다 켜고 기준선 한 번 갱신" · ChatGPT W3/B4 r3 · B2M 1차 통과) 대조. 현재 판정에 쓰는 필수 비교다. 05k·06k 는 이제 역사적 비교(달라지면 실패 예상).
# 05k·06k = B2H 재능 공개 · 부모의 과거 활성화 기준선(logs/baseline_main_a29b041, 루카 승인 2026-12-10 "승인합니다" · ChatGPT B2H QA2 1차 통과) 대조. 현재 판정에 쓰는 필수 비교다. 05j·06j 는 이제 역사적 비교(달라지면 실패 예상).
# 05j·06j = B2F 가족 3개 활성화 기준선(logs/baseline_main_fc5ae5c, 루카 사전 승인 2026-12-09 · ChatGPT B2F QA2 1차 통과) 대조. 현재 판정에 쓰는 필수 비교다. 05i·06i 는 이제 역사적 비교(달라지면 실패 예상).
# 10_engine_p2_test · 10_eventcond_test · 10_n2_rollback_test · 10_region_p3_test · 10_b2f_qa1_test · 10_b2f_legacy_flow_test · 57/58_b2f_act_browser · 59/60_n2_array_realm_browser · 61/62_n2_browser_rollback = 2026-12-09 미등록 시험 등록(ChatGPT B2F QA2 활성화 범위). n2_link_test 는 기준 사본(406a03b) 인자가 필요하고 옛 사본과 비교하는 역사적 시험이라 등록하지 않는다(활성화 전 95391d9 에서도 같은 4건 실패). 추가 항목이며 기존 항목은 바꾸지 않는다.
# 05i·06i = B2 4개 활성화 기준선(logs/baseline_main_f02ca56, 루카 결정 카드 2026-12-08 "4개 활성화·기준선·병합 진행") 대조. 현재 판정에 쓰는 필수 비교다. 05h·06h 는 이제 역사적 비교(달라지면 실패 예상).
# 05h·06h = W-2 행운 활성화 기준선(logs/baseline_main_875fb92, 루카 승인 2026-12-07 "행운 게이트 활성화와 기준선 갱신의 승인을 허가합니다") 대조. 현재 판정에 쓰는 필수 비교다. 05f·06f 는 이제 역사적 비교(달라지면 실패 예상).
# 05f·06f = W-1 발전 어빌리티 활성화 기준선(logs/baseline_main_d938034, 루카 승인 2026-12-06 "W-1 기능을 활성화하고 기준선 갱신", 신비 0.5% 포함) 대조. 현재 판정에 쓰는 필수 비교다. 05e·06e 는 이제 역사적 비교(실패 예상).
# 05e·06e = C8 2단계 활성화 + G-04 기준선(logs/baseline_main_3a502b8, 사용자 결정 카드 2026-12-05 "ChatGPT 통과 뒤 켜기(G-04 함께)") 대조. 현재 판정에 쓰는 필수 비교다. 05d·06d 는 이제 역사적 비교(실패 예상).
# 05d·06d = P3/N1 활성화 기준선(logs/baseline_main_36813b5, 묶음 2 · 3 · 4 관문 켬, 사용자 승인 2026-12-04 결정 카드 "2 · 3 · 4 모두 켜기") 대조. 현재 판정에 쓰는 필수 비교다. 05c·06c 는 이제 역사적 비교다(재정의하지 않음).
# 05c·06c = D-6 기준선(logs/baseline_main_40a7c7a, D-2 · D-2b · D-6, 사용자 승인 2026-12-01 v40) 대조. 현재 판정에 쓰는 필수 비교다. 05b·06b 는 이제 역사적 비교다(재정의하지 않음).
# 05b·06b = P-8 + N4-4c 기준선(logs/baseline_main_8f94cc0, 사용자 승인 2026-11-30) 대조. 현재 판정에 쓰는 필수 비교다. 05a·06a 는 이제 역사적 비교다(재정의하지 않음).
# 05a·06a = A1 기준선(logs/baseline_main_571ff95, P5 A1·A1-연령·A2, 사용자 승인 2026-11-30) 대조. 현재 판정에 쓰는 필수 비교다. 05n·06n 은 이제 역사적 비교다(재정의하지 않음).
# 05n·06n = N3-b 기준선(logs/baseline_main_2a11d7f, N3-a + N3-b, 사용자 승인 2026-11-29) 대조. 현재 판정에 쓰는 필수 비교다. 05g·06g 는 이제 역사적 비교다(재정의하지 않음).
# 05g·06g = G1 기준선(logs/baseline_main_605fdf4, P4 + G1-가, 사용자 승인 2026-11-28) 대조. 05·06·05m·06m·05p·06p 는 재정의하지 않으며 05g·06g 는 별도로 독립 판정한다.
# 05p·06p = P5 기준선(logs/baseline_main_3859123) 대조. 05·06·05m·06m 은 재정의하지 않으며 05p·06p 는 별도 비교 대상으로 독립 판정한다.
P1_ALL_STEPS=(01_syntax 02_tr_20261104 03_tr_777 04_digest10_vs_F1 05_f1_byte_compare 05m_main_byte_compare 05p_p5_byte_compare 05g_g1_byte_compare 05n_n3b_byte_compare 05a_a1_byte_compare \
    05b_p8n4c_byte_compare 05c_d6_byte_compare 05d_p3n1_byte_compare 05e_c8_byte_compare 05f_w1_byte_compare 05h_w2_byte_compare 05i_b2_byte_compare 05j_b2f_byte_compare 05k_b2h_byte_compare \
    05l_w3b4_byte_compare 05o_sc18_byte_compare 05q_fi0_byte_compare 05r_w15_byte_compare 05s_pt3_byte_compare 05t_pt3h_byte_compare 05v_rn_byte_compare 06_digest10_strict 06m_digest10_strict_main \
    06p_digest10_strict_p5 06g_digest10_strict_g1 06n_digest10_strict_n3b 06a_digest10_strict_a1 06b_digest10_strict_p8n4c 06c_digest10_strict_d6 06d_digest10_strict_p3n1 \
    06e_digest10_strict_c8 06f_digest10_strict_w1 06h_digest10_strict_w2 06i_digest10_strict_b2 06j_digest10_strict_b2f 06k_digest10_strict_b2h 06l_digest10_strict_w3b4 \
    06o_digest10_strict_sc18 06q_digest10_strict_fi0 06r_digest10_strict_w15 06s_digest10_strict_pt3 06t_digest10_strict_pt3h 06v_digest10_strict_rn 07_verify_run_selftest 10_followup_pf_test 10_followup_halt_test \
    10_f1_joinhard_test 10_f1_transition_test 10_god_gone_2ba_test 10_residence_ri_test 10_sync_2i_test 10_jobsince_test 10_recruit_2bb_test 10_feat_p5_test 10_p4_test 10_fsr_g1_test \
    10_n3a_test 10_n3b_test 10_a34_text_test 10_a1_city_test 10_p8_test 10_n4c_test 10_n4b_test 10_canon_d1_test 10_canon_d2_test 10_origin_bias_test 10_d9_conversion_1y_test 10_d9_qa1_test \
    10_p6_alias_test 10_b1_text_test 10_p3n1_gates_test 10_p3n1_harness_test 10_c8_sites_test 10_c8_text_test 10_ko_terms_test 10_c8_revert_lib_test 10_canon_r8_text_test 10_c8_step2_test \
    10_b1a_hint_test 10_b1a_speed_test 10_b1a_life_test 10_devabil_test 10_w1_test 10_w1_chance_test 10_w1_rollback_test 10_b1b_screens_test 10_b1b_seed_test 10_b1b_birth_test \
    10_b1b_heavy_test 10_b1b_source_test 10_b1b_storage_test 10_w2_luck_test 10_w2_gate_combo_test 10_b2_reflect_test 10_b2_gates_test 10_b2_family_test 10_b2_focus_draw_test \
    10_engine_p2_test 10_eventcond_test 10_n2_rollback_test 10_region_p3_test 10_b2f_qa1_test 10_b2f_legacy_flow_test 10_b2h_test 10_b2m_test 10_w3b4_test 10_sc18_test 10_sc18_qa1_test \
    11_f1_mutation 12_jobsince_mutation 13_recruit_2bb_mutation 14_d3_wiring_mutation 15_b1_text_mutation 16_p3n1_gates_mutation 17_c8_sites_mutation 18_c8_step2_mutation 19_b1a_hint_mutation \
    19s_b1a_speed_mutation 19l_b1a_life_mutation 19w_w1_mutation 19c_w1_chance_mutation 19r_w1_rollback_mutation 19b_b1b_screens_mutation 19f_b1b_features_mutation 19l2_w2_luck_mutation \
    19b2r_b2_reflect_mutation 19b2g_b2_gates_mutation 19b2f_b2_family_mutation 19b2d_b2_focus_draw_mutation 19b2h_b2h_mutation 19b2m_b2m_mutation 19w3b4_w3b4_mutation 19s14_s14_mutation \
    19sc18_sc18_mutation 20_browser_file 21_browser_inline 22_a34_browser_file 23_a34_browser_inline 24_a1_browser_file 25_a1_browser_inline 26_p8_browser_file 27_p8_browser_inline \
    28_n4c_browser_file 29_n4c_browser_inline 32_p8_flow_browser_file 33_p8_flow_browser_inline 34_n4b_browser_file 35_n4b_browser_inline 36_origin_bias_browser_file \
    37_origin_bias_browser_inline 38_d9_browser_file 39_d9_browser_inline 43_p6_browser_file 44_p6_browser_inline 45_p3n1_browser_file 46_p3n1_browser_inline 47_b1a_browser_file \
    48_b1a_browser_inline 49_b1b_browser_file 50_b1b_browser_inline 51_b2_reflect_browser_file 52_b2_reflect_browser_inline 53_b2_focus_browser_file 54_b2_focus_browser_inline \
    55_b2_act_browser_file 56_b2_act_browser_inline 57_b2f_act_browser_file 58_b2f_act_browser_inline 59_n2_array_realm_browser_file 60_n2_array_realm_browser_inline \
    61_n2_browser_rollback_file 62_n2_browser_rollback_inline 63_b2h_browser_file 64_b2h_browser_inline 65_b2m_browser_file 66_b2m_browser_inline 67_w3b4_browser_file 68_w3b4_browser_inline \
    30_rng_sites_test 31_rng_timer_test 40_cmp_physical 41_cmp_off 42_cmp_cal_newborn 69_pt1_browser_file 70_pt1_browser_inline 71_u1_browser_file 72_u1_browser_inline 73_u2_browser_file \
    74_u2_browser_inline 75_u2_temperament_file 76_u2_temperament_inline 77_u3_browser_file 78_u3_browser_inline 79_u4_browser_file 80_u4_browser_inline 81_s14_browser_file \
    82_s14_browser_inline 83_sc18_browser_file 84_sc18_browser_inline 85_sc18_off_evidence 86_sc18_act_browser_file 87_sc18_act_browser_inline 10_w4_magic_test 88_w4_browser_file \
    89_w4_browser_inline 90_sc18_branch_browser_file 91_sc18_branch_browser_inline 10_hs15_skip_test 10_w14_gender_test 92_hs15_browser_file 93_hs15_browser_inline 94_w14_browser_file \
    95_w14_browser_inline 10_w15_test 96_w15_browser_file 97_w15_browser_inline 98_w15_hazard_qa1 99_w15_hazard_browser_file 100_w15_hazard_browser_inline 101_pt2_timebar_browser_file \
    102_pt2_timebar_browser_inline 10_pt3b_test 10_pt3cd_test 10_pt3g_test 10_pt3h_test 10_rn_test 103_pt3_on_browser_file 104_pt3_on_browser_inline 105_pt3h_browser_file 106_pt3h_browser_inline \
    107_ui1_timer_browser_file 108_ui1_timer_browser_inline 103_av_browser_file 104_av_browser_inline 105_av_browser_http 109_av_rules_browser_file 110_av_rules_browser_inline \
    10_pt3e_test 109_pt3e_browser_file 110_pt3e_browser_inline 05x_pt3e_byte_compare 06x_digest10_strict_pt3e \
    10_el_text_test 111_el_browser_file 112_el_browser_inline \
    05w_pt56_byte_compare 06w_digest10_strict_pt56 10_pt5_test 10_pt6_test 113_pt56_on_browser_file 114_pt56_on_browser_inline \
    111_rn_browser_file 112_rn_browser_inline \
    05u_pt4_byte_compare 06u_digest10_strict_pt4 10_pt4_test 107_pt4_browser_file 108_pt4_browser_inline 10_fx2_test 115_fx2_browser_file 116_fx2_browser_inline \
    05y_jb1_byte_compare 06y_digest10_strict_jb1 10_jb1_test 130_jb1_browser_file 131_jb1_browser_inline)
# 2026-12-21 선택 실행(CI 분할용, 루카 요청 "바뀐 것과 관련된 시험만 · 1시간 안"). P1_ONLY 가 비어 있으면 아래는 아무것도 바꾸지 않는다(기존 전체 실행 그대로).
# P1_ONLY="<항목 이름> ..."(공백 · 쉼표 구분): 그 항목만 등록 · 실행한다. 05* 를 고르면 02 · 03 을, 06* 를 고르면 04 를 함께 넣는다(앞 단계 출력을 읽음).
# P1_CMP_CONFIGS="physical/777,...": 고른 40 · 41 · 42 비교 항목의 구성을 이 목록으로 줄인다(한 분할 작업에 비교 항목 하나일 때만 쓴다. tests/ci/p1_plan.js 가 보장).
# P1_TIMING_FILE=<경로>: 항목마다 "이름 시작 끝 초" 를 적는다(출력 폴더 밖, 판정에 쓰지 않음).
P1_CMP_PHYS=physical/20261104,physical/777,physical/314159,physical/8675309
P1_CMP_OFF=off/20261104,off/777,off/314159,off/8675309
P1_CMP_CAL=calendar/20261104,newborn_parent_familia/20261104
if [ -n "${P1_ONLY:-}" ]; then
    declare -A P1_SEL=() P1_KNOWN=()
    for n in "${P1_ALL_STEPS[@]}"; do P1_KNOWN[$n]=1; done
    for n in ${P1_ONLY//,/ }; do
        if [ -z "${P1_KNOWN[$n]+x}" ]; then echo "P1_ONLY: 모르는 항목 $n" >&2; vr_note_ioerr "P1_ONLY 모르는 항목 $n"; vr_finish; exit $?; fi
        P1_SEL[$n]=1
        case $n in 05*) P1_SEL[02_tr_20261104]=1; P1_SEL[03_tr_777]=1 ;; 06*) P1_SEL[04_digest10_vs_F1]=1 ;; esac
    done
    P1_EXP=(); for n in "${P1_ALL_STEPS[@]}"; do [ -n "${P1_SEL[$n]+x}" ] && P1_EXP+=("$n"); done
    vr_expect "${P1_EXP[@]}"
    if [ -n "${P1_CMP_CONFIGS:-}" ]; then P1_CMP_PHYS=$P1_CMP_CONFIGS; P1_CMP_OFF=$P1_CMP_CONFIGS; P1_CMP_CAL=$P1_CMP_CONFIGS; fi
    eval "$(declare -f run | sed '1s/^run /vr__run_all /')"
    run() {   # 고르지 않은 항목은 실행하지 않고 0 을 돌려준다(등록도 하지 않았으므로 판정에 들어가지 않음)
        [ -n "${P1_SEL[$1]+x}" ] || return 0
        local t0 t1 rc; t0=$(date +%s)
        vr__run_all "$@"; rc=$?
        t1=$(date +%s)
        [ -n "${P1_TIMING_FILE:-}" ] && printf '%s %s %s %s exit=%s\n' "$1" "$t0" "$t1" "$((t1 - t0))" "$rc" >> "$P1_TIMING_FILE"
        return $rc
    }
else
    vr_expect "${P1_ALL_STEPS[@]}"
fi
syntax() { local bad=0; for f in *.js core/*.js tests/*.js tests/lib/*.js; do node --check "$f" || { echo "FAIL $f"; bad=1; }; done; return $bad; }
f1cmp() {   # F1 기록 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과)
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  F1 기록    $(sha256sum < "logs/v178_f1/tr_$s.log" | cut -d' ' -f1)  (저장소) logs/v178_f1/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "logs/v178_f1/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
MAINB=logs/baseline_main_f63c851
maincmp() {   # 현재 main 기준선(f63c851) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). F1 기록 비교(f1cmp)와 별개
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  main 기준  $(sha256sum < "$MAINB/tr_$s.log" | cut -d' ' -f1)  (저장소) $MAINB/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$MAINB/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
P5B=logs/baseline_main_3859123
p5cmp() {   # P5 기준선(3859123) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). f1cmp·maincmp 와 별개
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  P5 기준    $(sha256sum < "$P5B/tr_$s.log" | cut -d' ' -f1)  (저장소) $P5B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$P5B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
G1B=logs/baseline_main_605fdf4
N3B=logs/baseline_main_2a11d7f
A1B=logs/baseline_main_571ff95
B8B=logs/baseline_main_8f94cc0
D6B=logs/baseline_main_40a7c7a
P3B=logs/baseline_main_36813b5
C8B=logs/baseline_main_3a502b8
W1B=logs/baseline_main_d938034
W2B=logs/baseline_main_875fb92
B2B=logs/baseline_main_f02ca56
B2FB=logs/baseline_main_fc5ae5c
B2HB=logs/baseline_main_a29b041
W3B4B=logs/baseline_main_b148962
SC18B=logs/baseline_main_645796b
sc18cmp() {   # #18 특별 진로 활성화 기준선(645796b) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). w3b4cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  SC18 기준  $(sha256sum < "$SC18B/tr_$s.log" | cut -d' ' -f1)  (저장소) $SC18B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$SC18B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
RNB=logs/baseline_main_036e9d7
rncmp() {   # RN-1 활성화 기준선(036e9d7) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). pt3hcmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  RN 기준    $(sha256sum < "$RNB/tr_$s.log" | cut -d' ' -f1)  (저장소) $RNB/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$RNB/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
PT56B=logs/baseline_main_64af570
pt56cmp() {   # PT5 · PT6 활성화 기준선(64af570) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). pt3hcmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  PT56 기준  $(sha256sum < "$PT56B/tr_$s.log" | cut -d' ' -f1)  (저장소) $PT56B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$PT56B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
PT3HB=logs/baseline_main_0949957
PT4B=logs/baseline_main_dfdf72b
PT3EB=logs/baseline_main_d19ba99
pt3hcmp() {   # PT3-H 활성화 기준선(0949957) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). pt3cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  PT3H 기준  $(sha256sum < "$PT3HB/tr_$s.log" | cut -d' ' -f1)  (저장소) $PT3HB/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$PT3HB/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
pt4cmp() {   # PT4 활성화 기준선(dfdf72b) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). pt3cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  PT4 기준   $(sha256sum < "$PT4B/tr_$s.log" | cut -d' ' -f1)  (저장소) $PT4B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$PT4B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
pt3ecmp() {   # PT3-E 합친 판 기준선(d19ba99) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). pt3cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  PT3-E 기준 $(sha256sum < "$PT3EB/tr_$s.log" | cut -d' ' -f1)  (저장소) $PT3EB/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$PT3EB/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
JB1B=logs/baseline_main_242bdb0
jb1cmp() {   # JB1 합친 판 기준선(242bdb0) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). pt3ecmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  JB1 기준   $(sha256sum < "$JB1B/tr_$s.log" | cut -d' ' -f1)  (저장소) $JB1B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$JB1B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
PT3B=logs/baseline_main_9a39927
pt3cmp() {   # PT3 활성화 기준선(9a39927) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). w15cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  PT3 기준   $(sha256sum < "$PT3B/tr_$s.log" | cut -d' ' -f1)  (저장소) $PT3B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$PT3B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
W15B=logs/baseline_main_602675e
w15cmp() {   # W15 1·2단계 활성화 기준선(602675e) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). fi0cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  W15 기준   $(sha256sum < "$W15B/tr_$s.log" | cut -d' ' -f1)  (저장소) $W15B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$W15B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
FI0B=logs/baseline_main_3d82f63
fi0cmp() {   # 팔나 I0 활성화 기준선(3d82f63) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). sc18cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  FI0 기준   $(sha256sum < "$FI0B/tr_$s.log" | cut -d' ' -f1)  (저장소) $FI0B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$FI0B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
w3b4cmp() {   # W3 · B4 · B2M 활성화 기준선(b148962) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). b2hcmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  W3B4 기준  $(sha256sum < "$W3B4B/tr_$s.log" | cut -d' ' -f1)  (저장소) $W3B4B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$W3B4B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
b2hcmp() {   # B2H 활성화 기준선(a29b041) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). b2fcmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  B2H 기준   $(sha256sum < "$B2HB/tr_$s.log" | cut -d' ' -f1)  (저장소) $B2HB/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$B2HB/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
b2fcmp() {   # B2F 가족 3개 활성화 기준선(fc5ae5c) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). b2cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  B2F 기준   $(sha256sum < "$B2FB/tr_$s.log" | cut -d' ' -f1)  (저장소) $B2FB/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$B2FB/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
b2cmp() {   # B2 4개 활성화 기준선(f02ca56) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). w2cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  B2 기준    $(sha256sum < "$B2B/tr_$s.log" | cut -d' ' -f1)  (저장소) $B2B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$B2B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
w2cmp() {   # W-2 행운 활성화 기준선(875fb92) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). w1cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  W2 기준    $(sha256sum < "$W2B/tr_$s.log" | cut -d' ' -f1)  (저장소) $W2B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$W2B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
w1cmp() {   # W-1 활성화 기준선(d938034) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). c8cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  W1 기준    $(sha256sum < "$W1B/tr_$s.log" | cut -d' ' -f1)  (저장소) $W1B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$W1B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
c8cmp() {   # C8 2단계 활성화 + G-04 기준선(3a502b8) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). p3cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  C8 기준    $(sha256sum < "$C8B/tr_$s.log" | cut -d' ' -f1)  (저장소) $C8B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$C8B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
p3cmp() {   # P3/N1 활성화 기준선(36813b5) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). d6cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  P3N1 기준  $(sha256sum < "$P3B/tr_$s.log" | cut -d' ' -f1)  (저장소) $P3B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$P3B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
d6cmp() {   # D-6 기준선(40a7c7a) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). b8cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  D6 기준    $(sha256sum < "$D6B/tr_$s.log" | cut -d' ' -f1)  (저장소) $D6B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$D6B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
b8cmp() {   # P-8 + N4-4c 기준선(8f94cc0) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). a1cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  P8N4C 기준 $(sha256sum < "$B8B/tr_$s.log" | cut -d' ' -f1)  (저장소) $B8B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$B8B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
a1cmp() {   # A1 기준선(571ff95) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). n3bcmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  A1 기준   $(sha256sum < "$A1B/tr_$s.log" | cut -d' ' -f1)  (저장소) $A1B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$A1B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
n3bcmp() {   # N3-b 기준선(2a11d7f) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). g1cmp 와 같은 방식, 별개 판정
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  N3-b 기준  $(sha256sum < "$N3B/tr_$s.log" | cut -d' ' -f1)  (저장소) $N3B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$N3B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
g1cmp() {   # G1 기준선(605fdf4) 로그와의 바이트 비교(증빙: 양쪽 SHA-256 과 cmp 결과). f1cmp·maincmp·p5cmp 와 별개
    local bad=0
    for s in 20261104 777; do
        local n=02; [ "$s" = 777 ] && n=03
        echo "seed $s"
        echo "  이번 실행  $(sha256sum < "$L/${n}_tr_$s.log" | cut -d' ' -f1)  logs/${n}_tr_$s.log"
        echo "  G1 기준    $(sha256sum < "$G1B/tr_$s.log" | cut -d' ' -f1)  (저장소) $G1B/tr_$s.log"
        if cmp "$L/${n}_tr_$s.log" "$G1B/tr_$s.log"; then echo "  cmp: 바이트 단위 동일"; else echo "  cmp: 다름"; bad=1; fi
    done
    return $bad
}
regress9() { local t; for t in followup_pf_test followup_halt_test f1_joinhard_test f1_transition_test god_gone_2ba_test residence_ri_test sync_2i_test jobsince_test recruit_2bb_test feat_p5_test p4_test fsr_g1_test n3a_test n3b_test a34_text_test a1_city_test p8_test n4c_test n4b_test canon_d1_test canon_d2_test origin_bias_test d9_conversion_1y_test d9_qa1_test p6_alias_test b1_text_test p3n1_gates_test p3n1_harness_test c8_sites_test c8_text_test ko_terms_test c8_revert_lib_test canon_r8_text_test c8_step2_test b1a_hint_test b1a_speed_test b1a_life_test devabil_test w1_test w1_chance_test w1_rollback_test b1b_screens_test b1b_seed_test b1b_birth_test b1b_heavy_test b1b_source_test b1b_storage_test w2_luck_test w2_gate_combo_test b2_reflect_test b2_gates_test b2_family_test b2_focus_draw_test engine_p2_test eventcond_test n2_rollback_test region_p3_test b2f_qa1_test b2f_legacy_flow_test b2h_test b2m_test w3b4_test sc18_test sc18_qa1_test; do run 10_$t node tests/$t.js; done; }
mut3() { run 15_b1_text_mutation node tests/b1_text_mutation.js; run 16_p3n1_gates_mutation node tests/p3n1_gates_mutation.js; run 17_c8_sites_mutation node tests/c8_sites_mutation.js; run 18_c8_step2_mutation node tests/c8_step2_mutation.js; run 19_b1a_hint_mutation node tests/b1a_hint_mutation.js; run 19s_b1a_speed_mutation node tests/b1a_speed_mutation.js; run 19l_b1a_life_mutation node tests/b1a_life_mutation.js; run 19w_w1_mutation node tests/w1_mutation.js; run 19c_w1_chance_mutation node tests/w1_chance_mutation.js; run 19r_w1_rollback_mutation node tests/w1_rollback_mutation.js; run 19b_b1b_screens_mutation node tests/b1b_screens_mutation.js; run 19f_b1b_features_mutation node tests/b1b_features_mutation.js; run 19l2_w2_luck_mutation node tests/w2_luck_mutation.js; run 19b2r_b2_reflect_mutation node tests/b2_reflect_mutation.js; run 19b2g_b2_gates_mutation node tests/b2_gates_mutation.js; run 19b2f_b2_family_mutation node tests/b2_family_mutation.js; run 19b2d_b2_focus_draw_mutation node tests/b2_focus_draw_mutation.js; run 19b2h_b2h_mutation node tests/b2h_mutation.js; run 19b2m_b2m_mutation node tests/b2m_mutation.js; run 19w3b4_w3b4_mutation node tests/w3b4_mutation.js; run 19s14_s14_mutation node tests/s14_mutation.js; run 19sc18_sc18_mutation node tests/sc18_mutation.js; run 12_jobsince_mutation node tests/jobsince_mutation.js; run 13_recruit_2bb_mutation node tests/recruit_2bb_mutation.js; run 14_d3_wiring_mutation node tests/d3_wiring_mutation.js; }
rngtests() { run 30_rng_sites_test node tests/rng_sites_test.js; run 31_rng_timer_test node tests/rng_timer_test.js lives=20; }
run 01_syntax syntax
run 07_verify_run_selftest bash tests/verify_run_selftest.sh
vr_bg cmp_physical run 40_cmp_physical node tests/rng_sites_compare.js "$C/physical" configs="$P1_CMP_PHYS"
vr_bg cmp_off run 41_cmp_off node tests/rng_sites_compare.js "$C/off" configs="$P1_CMP_OFF"
vr_bg cmp_cal_newborn run 42_cmp_cal_newborn node tests/rng_sites_compare.js "$C/cal_newborn" configs="$P1_CMP_CAL"
vr_wait
vr_bg tr_20261104 run 02_tr_20261104 env SIM_SEED=20261104 node test_runner.js
vr_bg tr_777 run 03_tr_777 env SIM_SEED=777 node test_runner.js
vr_bg digest10 run 04_digest10_vs_F1 node logs/v178_f1/tools/digest10.js "$ROOT" "$L/04_digest10.json" logs/v178_f1/digest10_vs_s3.json
vr_wait
run 05_f1_byte_compare f1cmp
run 05m_main_byte_compare maincmp
run 05p_p5_byte_compare p5cmp
run 05g_g1_byte_compare g1cmp
run 05n_n3b_byte_compare n3bcmp
run 05a_a1_byte_compare a1cmp
run 05b_p8n4c_byte_compare b8cmp
run 05c_d6_byte_compare d6cmp
run 05d_p3n1_byte_compare p3cmp
run 05e_c8_byte_compare c8cmp
run 05f_w1_byte_compare w1cmp
run 05h_w2_byte_compare w2cmp
run 05i_b2_byte_compare b2cmp
run 05j_b2f_byte_compare b2fcmp
run 05k_b2h_byte_compare b2hcmp
run 05l_w3b4_byte_compare w3b4cmp
run 05o_sc18_byte_compare sc18cmp
run 05q_fi0_byte_compare fi0cmp
run 05r_w15_byte_compare w15cmp
run 05s_pt3_byte_compare pt3cmp
run 05t_pt3h_byte_compare pt3hcmp
run 05u_pt4_byte_compare pt4cmp
run 05v_rn_byte_compare rncmp
run 05w_pt56_byte_compare pt56cmp
run 05x_pt3e_byte_compare pt3ecmp
run 05y_jb1_byte_compare jb1cmp
vr_bg regress9 regress9
vr_bg f1_mutation run 11_f1_mutation node tests/f1_mutation.js
vr_bg mut3 mut3
vr_bg rngtests rngtests
vr_wait
run 20_browser_file node tests/browser_test.js 24
run 21_browser_inline env BROWSER_LOAD=inline node tests/browser_test.js 24
run 22_a34_browser_file node tests/a34_browser_test.js
run 23_a34_browser_inline env BROWSER_LOAD=inline node tests/a34_browser_test.js
run 24_a1_browser_file node tests/a1_browser_test.js
run 25_a1_browser_inline env BROWSER_LOAD=inline node tests/a1_browser_test.js
run 26_p8_browser_file node tests/p8_browser_test.js
run 27_p8_browser_inline env BROWSER_LOAD=inline node tests/p8_browser_test.js
run 28_n4c_browser_file node tests/n4c_browser_test.js
run 29_n4c_browser_inline env BROWSER_LOAD=inline node tests/n4c_browser_test.js
run 32_p8_flow_browser_file node tests/p8_flow_browser_test.js
run 33_p8_flow_browser_inline env BROWSER_LOAD=inline node tests/p8_flow_browser_test.js
run 34_n4b_browser_file node tests/n4b_browser_test.js
run 35_n4b_browser_inline env BROWSER_LOAD=inline node tests/n4b_browser_test.js
run 36_origin_bias_browser_file node tests/origin_bias_browser_test.js
run 37_origin_bias_browser_inline env BROWSER_LOAD=inline node tests/origin_bias_browser_test.js
run 38_d9_browser_file node tests/d9_browser_test.js
run 39_d9_browser_inline env BROWSER_LOAD=inline node tests/d9_browser_test.js
run 43_p6_browser_file node tests/p6_browser_test.js
run 44_p6_browser_inline env BROWSER_LOAD=inline node tests/p6_browser_test.js
run 45_p3n1_browser_file node tests/p3n1_browser_test.js
run 46_p3n1_browser_inline env BROWSER_LOAD=inline node tests/p3n1_browser_test.js
run 47_b1a_browser_file node tests/b1a_browser_test.js
run 48_b1a_browser_inline env BROWSER_LOAD=inline node tests/b1a_browser_test.js
run 49_b1b_browser_file node tests/b1b_browser_test.js
run 50_b1b_browser_inline env BROWSER_LOAD=inline node tests/b1b_browser_test.js
run 51_b2_reflect_browser_file node tests/b2_reflect_browser_test.js
run 52_b2_reflect_browser_inline env BROWSER_LOAD=inline node tests/b2_reflect_browser_test.js
run 53_b2_focus_browser_file node tests/b2_focus_browser_test.js
run 54_b2_focus_browser_inline env BROWSER_LOAD=inline node tests/b2_focus_browser_test.js
run 55_b2_act_browser_file node tests/b2_act_browser_test.js
run 56_b2_act_browser_inline env BROWSER_LOAD=inline node tests/b2_act_browser_test.js
run 57_b2f_act_browser_file node tests/b2f_act_browser_test.js
run 58_b2f_act_browser_inline env BROWSER_LOAD=inline node tests/b2f_act_browser_test.js
run 59_n2_array_realm_browser_file node tests/n2_array_realm_browser_test.js
run 60_n2_array_realm_browser_inline env BROWSER_LOAD=inline node tests/n2_array_realm_browser_test.js
run 61_n2_browser_rollback_file node tests/n2_browser_rollback_test.js
run 62_n2_browser_rollback_inline env BROWSER_LOAD=inline node tests/n2_browser_rollback_test.js
run 63_b2h_browser_file node tests/b2h_browser_test.js
run 64_b2h_browser_inline env BROWSER_LOAD=inline node tests/b2h_browser_test.js
run 65_b2m_browser_file node tests/b2m_browser_test.js
run 66_b2m_browser_inline env BROWSER_LOAD=inline node tests/b2m_browser_test.js
run 67_w3b4_browser_file node tests/w3b4_browser_test.js
run 68_w3b4_browser_inline env BROWSER_LOAD=inline node tests/w3b4_browser_test.js
# 69·70 = PT-1(2026-12-11 루카 웹 플레이 피드백) 결과 불변 화면 기능: 무작위 이름 · 도움말 툴팁 · 시간 흐름 · 성찰 카드 보조 정보 · 대장장이 사건 화면 문구. 번호 65~68 은 B4·W13 작업 브랜치가 쓰므로 건너뛴다
run 69_pt1_browser_file node tests/pt1_web_feedback_browser_test.js
run 70_pt1_browser_inline env BROWSER_LOAD=inline node tests/pt1_web_feedback_browser_test.js
run 71_u1_browser_file node tests/u1_layout_browser_test.js
run 72_u1_browser_inline env BROWSER_LOAD=inline node tests/u1_layout_browser_test.js
run 73_u2_browser_file node tests/u2_panel_browser_test.js
run 74_u2_browser_inline env BROWSER_LOAD=inline node tests/u2_panel_browser_test.js
# 75 · 76 = U2 QA1 수정 1(ChatGPT 1차 2026-12-13): 상태 패널 기질 표시 조건 = 기존 #familia 기질 조건(출생 · 결정 대기 · 성장 · 성인 · 합성 예외 · 새 생애)
run 75_u2_temperament_file node tests/u2_temperament_browser_test.js
run 76_u2_temperament_inline env BROWSER_LOAD=inline node tests/u2_temperament_browser_test.js
# 77 · 78 = U3 기록 · 결정(2026-12-13, 표시 전용): 해 묶음 · 결과 줄 · 레벨업 띠 · 결정 영역 · 효과 꼬리표 · 초점 칩(선택 상자와 동치) · 지금 있는 곳
run 77_u3_browser_file node tests/u3_log_browser_test.js
run 78_u3_browser_inline env BROWSER_LOAD=inline node tests/u3_log_browser_test.js
# 79 · 80 = U4 시작 · 탄생 · 끝 화면(2026-12-13, 표시 전용): 시작 화면 2단 · 탄생 기록 카드(첫 선택 전, 누르는 단계 없음) · 묘비 · 핵심 4칸 · 끝 화면 탭(기본 전체)
run 79_u4_browser_file node tests/u4_screens_browser_test.js
run 80_u4_browser_inline env BROWSER_LOAD=inline node tests/u4_screens_browser_test.js
run 81_s14_browser_file node tests/s14_source_browser_test.js   # 2026-12-13 #14 ● 문구별 출처 표기(표시 전용)
run 82_s14_browser_inline env BROWSER_LOAD=inline node tests/s14_source_browser_test.js
run 83_sc18_browser_file node tests/sc18_browser_test.js   # 2026-12-13 #18 특별 진로(관문 꺼짐, 켠 임시 사본 + 디스크 꺼짐 확인)
run 84_sc18_browser_inline env BROWSER_LOAD=inline node tests/sc18_browser_test.js
sc18base() { local d r; d=$(mktemp -d) || return 1; git archive 1f6c609 | tar x -C "$d" || { rm -rf "$d"; return 1; }; node tests/sc18_off_evidence.js "$d"; r=$?; rm -rf "$d"; return $r; }   # BASE = main 1f6c609(#18 코드 전), 전체 기록 필요(얕은 복제면 unshallow)
run 85_sc18_off_evidence sc18base
run 86_sc18_act_browser_file node tests/sc18_act_browser_test.js   # 2026-12-15 #18 활성화 ChatGPT 1차 추가 시험(새로고침 · 연속 생애 · 역할 확장 중복 · W3/B4 공존, 디스크 파일 그대로)
run 87_sc18_act_browser_inline env BROWSER_LOAD=inline node tests/sc18_act_browser_test.js
run 10_w4_magic_test node tests/w4_magic_test.js   # 2026-12-15 W-4 마법 · 스킬 목록(관문 꺼짐, 켠 동작은 격리 사본)
run 88_w4_browser_file node tests/w4_browser_test.js
run 89_w4_browser_inline env BROWSER_LOAD=inline node tests/w4_browser_test.js
run 90_sc18_branch_browser_file node tests/sc18_branch_browser_test.js   # 2026-12-15 구현률 r6 ChatGPT 1차 수정 1: #18 직업 갈래 5개 실제 진입 · 저장 · 유지 · 끝 화면 · 음성
run 91_sc18_branch_browser_inline env BROWSER_LOAD=inline node tests/sc18_branch_browser_test.js
run 10_hs15_skip_test node tests/hs15_skip_test.js   # 2026-12-16 #15 무거운 장면 빼기(관문 꺼짐, 켠 동작 · 고름은 격리 사본)
run 92_hs15_browser_file node tests/hs15_browser_test.js
run 93_hs15_browser_inline env BROWSER_LOAD=inline node tests/hs15_browser_test.js
run 10_w14_gender_test node tests/w14_gender_test.js   # 2026-12-16 W14 성별(관문 꺼짐, 켠 동작은 격리 사본)
run 94_w14_browser_file node tests/w14_browser_test.js
run 95_w14_browser_inline env BROWSER_LOAD=inline node tests/w14_browser_test.js
run 10_w15_test node tests/w15_test.js   # 2026-12-17 W15 사망 기록 · 양상 서술 · 생명표 1단계(관문 꺼짐, 켠 동작은 격리 사본)
run 96_w15_browser_file node tests/w15_browser_test.js
run 97_w15_browser_inline env BROWSER_LOAD=inline node tests/w15_browser_test.js
w15base() { local d r; d=$(mktemp -d) || return 1; git archive c895218 | tar x -C "$d" || { rm -rf "$d"; return 1; }; node tests/w15_hazard_qa1_test.js "$d"; r=$?; rm -rf "$d"; return $r; }   # 2026-12-17 W15 QA1(ChatGPT 1차 요청 5항목): BASE = main c895218(W15 전), 전체 기록 필요
run 98_w15_hazard_qa1 w15base
run 99_w15_hazard_browser_file node tests/w15_hazard_browser_test.js
run 100_w15_hazard_browser_inline env BROWSER_LOAD=inline node tests/w15_hazard_browser_test.js
run 101_pt2_timebar_browser_file node tests/pt2_timebar_browser_test.js   # 2026-12-20 PT-2 나이 아래 막대: 자동으로 다음 해를 기다릴 때만 보임(표시 전용)
run 102_pt2_timebar_browser_inline env BROWSER_LOAD=inline node tests/pt2_timebar_browser_test.js
run 10_pt3b_test node tests/pt3b_test.js   # 2026-12-20 PT3-B 외부 플레이 피드백 1 · 7(도달 층 · 시간 모순, 관문 PT3_GATES 꺼짐, 켠 동작은 격리 사본)
run 10_pt3cd_test node tests/pt3cd_test.js   # 2026-12-20 PT3-C · D 외부 플레이 피드백 3 · 5 · 6(파밀리아 비중 · 적성 · 역할 선택지 · 출생지별 종족, 관문 꺼짐)
run 10_pt3g_test node tests/pt3g_test.js   # 2026-12-20 PT3-G 길드 등록 시점(ChatGPT PT3 1차 "별도 의도적 변경", 관문 PT3G_GATES 꺼짐, 켠 동작은 격리 사본)
run 10_pt3h_test node tests/pt3h_test.js   # 2026-12-22 PT3-H 레벨 상한 9 · 상층 터주급 Lv.2(루카 카드 '9로 낮춤(게임 고유 상한)', 관문 PT3H_GATES 꺼짐, 켠 동작은 격리 사본)
run 10_rn_test node tests/rn_test.js   # 2026-12-24 RN-1 극동 출생 르나르 비율(루카 요청, 2026-12-25 활성화 — 디스크 = 켬, 꺼진 동작은 격리 사본)
run 10_pt5_test node tests/pt5_test.js   # 2026-12-24 PT5 Lv.4 이상은 상층 · 중층 사건 위업 제외(루카 결정 카드, 2026-12-25 활성화)
run 10_pt6_test node tests/pt6_test.js   # 2026-12-24 PT6 돈이 모자라면 돈 드는 선택지를 보이지 않음(루카 결정 카드, 2026-12-25 활성화)
run 103_pt3_on_browser_file env PT3ON_OUT="$OUT/pt3on_file.json" node tests/pt3_on_browser_test.js   # 2026-12-20 PT3 관문 4줄 켠 측정 사본 실제 Chromium 자동 플레이(ChatGPT PT3 1차)
run 104_pt3_on_browser_inline env BROWSER_LOAD=inline PT3ON_CMP="$OUT/pt3on_file.json" node tests/pt3_on_browser_test.js
run 105_pt3h_browser_file node tests/pt3h_browser_test.js   # 2026-12-22 PT3-H 켠 사본 Chromium(레벨 상한 9 · 상층 터주급 Lv.2, 관문 꺼짐 제출)
run 106_pt3h_browser_inline env BROWSER_LOAD=inline node tests/pt3h_browser_test.js
run 103_av_browser_file node tests/av_browser_test.js   # 2026-12-23 소재 연결(av.js, 표시 전용 · 결과 불변)
run 104_av_browser_inline env BROWSER_LOAD=inline node tests/av_browser_test.js
run 105_av_browser_http env BROWSER_LOAD=http node tests/av_browser_test.js
run 109_av_rules_browser_file node tests/av_rules_browser_test.js   # 2026-12-24 소재 연결 ChatGPT 1차: 던전 소재 조합 · #15 최종 선택 · 되돌림 도구
run 110_av_rules_browser_inline env BROWSER_LOAD=inline node tests/av_rules_browser_test.js
run 10_jb1_test node tests/jb1_test.js   # 2026-12-24 JB1 직업 고를 기회 다시 주기(2026-12-30 활성화 — 디스크 = 켬)
run 130_jb1_browser_file node tests/jb1_browser_test.js
run 131_jb1_browser_inline env BROWSER_LOAD=inline node tests/jb1_browser_test.js
run 111_rn_browser_file node tests/rn_browser_test.js   # 2026-12-25 RN-1 활성화 판 Chromium(극동 출생 르나르, 루카 결정 카드 "5%로 켜기")
run 112_rn_browser_inline env BROWSER_LOAD=inline node tests/rn_browser_test.js
run 107_ui1_timer_browser_file node tests/ui1_auto_toggle_timer_browser_test.js   # 2026-12-24 UI-1 QA1: 자동 결정 켜고 끄기 × 시간 단추 × 실제 타이머(예약 · 취소 · 실행). 103~106 은 다른 묶음(av · PT3)이 쓰는 번호라 비워 둠
run 108_ui1_timer_browser_inline env BROWSER_LOAD=inline node tests/ui1_auto_toggle_timer_browser_test.js
run 10_el_text_test node tests/el_text_test.js   # 2026-12-24 EL 사는 곳에 맞는 사건 글 · 쓴 돈 표시 · 소식 속 동기(루카 플레이 피드백, 표시 전용)
run 111_el_browser_file node tests/el_browser_test.js
run 112_el_browser_inline env BROWSER_LOAD=inline node tests/el_browser_test.js
run 10_pt4_test node tests/pt4_test.js   # 2026-12-23 PT4 상단 여행 주신 허락 · 승진 시기(관문 PT4_GATES 꺼짐, 켠 동작은 격리 사본) · 연장자 · 승진 문구
run 107_pt4_browser_file node tests/pt4_browser_test.js   # 2026-12-23 PT4 켠 사본 Chromium(관문 꺼짐 제출)
run 108_pt4_browser_inline env BROWSER_LOAD=inline node tests/pt4_browser_test.js
run 10_pt3e_test node tests/pt3e_test.js   # 2026-12-24 PT3-E 학구 진로(외부 플레이 피드백 4, 2026-12-25 활성화 — 디스크 = 켬)
run 109_pt3e_browser_file node tests/pt3e_browser_test.js   # 2026-12-24 PT3-E 켠 사본 Chromium(입학 · 졸업 화면, 실제 버튼 플레이)
run 110_pt3e_browser_inline env BROWSER_LOAD=inline node tests/pt3e_browser_test.js
run 113_pt56_on_browser_file node tests/pt56_on_browser_test.js   # 2026-12-25 PT5 · PT6 관문 켠 측정 사본 실제 Chromium 자동 플레이(2026-12-25 활성화)
run 114_pt56_on_browser_inline env BROWSER_LOAD=inline node tests/pt56_on_browser_test.js
run 10_fx2_test node tests/fx2_test.js   # 2026-12-24 FX2 올해의 초점 휴식 · 일 효과(2026-12-28 활성화, 끈 동작은 격리 사본)
run 115_fx2_browser_file node tests/fx2_browser_test.js
run 116_fx2_browser_inline env BROWSER_LOAD=inline node tests/fx2_browser_test.js
# digest10 도구는 lifeDigest 만 비교하고 종료 코드에 반영하지 않으므로, lifeDigest · rngCallDigest · 종료 코드 · 완주 수 · 불변식을 F1 기록과 직접 대조한다
run 06_digest10_strict node tests/digest10_strict.js "$L/04_digest10.json" logs/v178_f1/digest10_vs_s3.json
# 같은 04 실행 결과를 현재 main 기준선(f63c851)과 엄격 대조(판정 규칙은 06 과 같고 기준 파일만 다름)
run 06m_digest10_strict_main node tests/digest10_strict.js "$L/04_digest10.json" "$MAINB/digest10.json" 'main f63c851 기준'
# 같은 04 실행 결과를 P5 기준선(3859123)과 엄격 대조(판정 규칙은 06·06m 과 같고 기준 파일만 다름)
run 06p_digest10_strict_p5 node tests/digest10_strict.js "$L/04_digest10.json" "$P5B/digest10.json" 'P5 3859123 기준'
# 같은 04 실행 결과를 G1 기준선(605fdf4)과 엄격 대조(판정 규칙은 06·06m·06p 와 같고 기준 파일만 다름)
run 06g_digest10_strict_g1 node tests/digest10_strict.js "$L/04_digest10.json" "$G1B/digest10.json" 'G1 605fdf4 기준'
run 06n_digest10_strict_n3b node tests/digest10_strict.js "$L/04_digest10.json" "$N3B/digest10.json" 'N3-b 2a11d7f 기준'
run 06a_digest10_strict_a1 node tests/digest10_strict.js "$L/04_digest10.json" "$A1B/digest10.json" 'A1 571ff95 기준'
run 06b_digest10_strict_p8n4c node tests/digest10_strict.js "$L/04_digest10.json" "$B8B/digest10.json" 'P-8 + N4-4c 8f94cc0 기준'
run 06c_digest10_strict_d6 node tests/digest10_strict.js "$L/04_digest10.json" "$D6B/digest10.json" 'D-6 40a7c7a 기준'
run 06d_digest10_strict_p3n1 node tests/digest10_strict.js "$L/04_digest10.json" "$P3B/digest10.json" 'P3/N1 활성화 36813b5 기준'
run 06e_digest10_strict_c8 node tests/digest10_strict.js "$L/04_digest10.json" "$C8B/digest10.json" 'C8 활성화 · G-04 3a502b8 기준'
run 06f_digest10_strict_w1 node tests/digest10_strict.js "$L/04_digest10.json" "$W1B/digest10.json" 'W-1 활성화 d938034 기준'
run 06h_digest10_strict_w2 node tests/digest10_strict.js "$L/04_digest10.json" "$W2B/digest10.json" 'W-2 행운 활성화 875fb92 기준'
run 06i_digest10_strict_b2 node tests/digest10_strict.js "$L/04_digest10.json" "$B2B/digest10.json" 'B2 4개 활성화 f02ca56 기준'
run 06j_digest10_strict_b2f node tests/digest10_strict.js "$L/04_digest10.json" "$B2FB/digest10.json" 'B2F 가족 3개 활성화 fc5ae5c 기준'
run 06k_digest10_strict_b2h node tests/digest10_strict.js "$L/04_digest10.json" "$B2HB/digest10.json" 'B2H 활성화 a29b041 기준'
run 06l_digest10_strict_w3b4 node tests/digest10_strict.js "$L/04_digest10.json" "$W3B4B/digest10.json" 'W3 · B4 · B2M 활성화 b148962 기준'
run 06o_digest10_strict_sc18 node tests/digest10_strict.js "$L/04_digest10.json" "$SC18B/digest10.json" '#18 특별 진로 활성화 645796b 기준'
run 06q_digest10_strict_fi0 node tests/digest10_strict.js "$L/04_digest10.json" "$FI0B/digest10.json" '팔나 I0 활성화 3d82f63 기준'
run 06r_digest10_strict_w15 node tests/digest10_strict.js "$L/04_digest10.json" "$W15B/digest10.json" 'W15 1·2단계 활성화 602675e 기준'
run 06s_digest10_strict_pt3 node tests/digest10_strict.js "$L/04_digest10.json" "$PT3B/digest10.json" 'PT3 활성화 9a39927 기준'
run 06t_digest10_strict_pt3h node tests/digest10_strict.js "$L/04_digest10.json" "$PT3HB/digest10.json" 'PT3-H 활성화 0949957 기준'
run 06u_digest10_strict_pt4 node tests/digest10_strict.js "$L/04_digest10.json" "$PT4B/digest10.json" 'PT4 활성화 dfdf72b 기준'
run 06v_digest10_strict_rn node tests/digest10_strict.js "$L/04_digest10.json" "$RNB/digest10.json" 'RN-1 활성화 036e9d7 기준'
run 06w_digest10_strict_pt56 node tests/digest10_strict.js "$L/04_digest10.json" "$PT56B/digest10.json" 'PT5 · PT6 활성화 64af570 기준'
run 06x_digest10_strict_pt3e node tests/digest10_strict.js "$L/04_digest10.json" "$PT3EB/digest10.json" 'PT3-E 합친 판 d19ba99 기준'
run 06y_digest10_strict_jb1 node tests/digest10_strict.js "$L/04_digest10.json" "$JB1B/digest10.json" 'JB1 합친 판 242bdb0 기준'
vr_finish
exit $?
