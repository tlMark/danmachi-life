run 2: 2026-11-28T13:35:09Z — 워크플로만 수정(set +e, fetch-depth 0, 실패 로그 출력). 시험·게임 코드 불변
run 3: 2026-11-28T14:57:26Z — .gitattributes(W-1) 적용 뒤 재검증. 워크플로에 읽기 전용 확인 E(체크아웃 줄바꿈)·F(CRLF 진단 도구) 추가. 시험·게임 코드 불변
run 4: 2026-11-28T16:39:01Z — E-fix(CR 계수·SHA 묶음을 Node 도구 e_check.js 로) 적용 뒤 재검증. E 밖·F 단계·게임·시험 코드 불변
run 5: 2026-11-29T12:34:24Z — 비교 기준선을 logs/baseline_main_2a11d7f(N3-b) 로 교체, 단위 시험에 n3a_test·n3b_test 추가. 게임·시험 코드 불변
run 6: 2026-11-30T09:21:43Z — 비교 대상을 같은 커밋 f316550 의 Linux node v22 결과(logs/v178_n4c/linux_ref_f316550)로, 단위 시험에 a34·a1·p8·n4c 추가. 게임·시험 코드 불변
run 7: 2026-12-01 — 커밋 63215f8(N4B) 기준. 비교 대상을 현재 기준선 logs/baseline_main_8f94cc0 으로, 단위 시험에 n4b_test 추가. 게임·시험 코드 불변
run 8: 2026-12-01 — D-2 · D-2b · D-6 main 병합 뒤. 비교 대상을 새 기준선 logs/baseline_main_40a7c7a 로, 단위 시험에 canon_d1 · canon_d2 · origin_bias 추가, Chromium origin_bias file · inline 추가. 요약 문구의 비교 대상 표기를 변수($BL)로 고침. 게임·시험 코드 불변
PT4 2026-12-23T13:38:17Z
2026-12-24 소재 연결 Windows 확인(av 5 · ui1 타이머 2 추가) 2026-12-24T14:07:06Z
2026-12-25T13:57:42Z EL ChatGPT 1차 반영 + main b474cd3
2026-12-25 PT4 + main b474cd3 합친 판
2026-12-25T16:41:48Z EL + main 2b33950 합친 판
2026-12-26T05:08:06Z EL + main 11b81a8 합친 판
2026-12-26T06:20:02Z PT5 · PT6 활성화 판(기준선 64af570)
# 2026-12-26T06:59:04Z EL + main 20c84f1(UI-2 · FK-1, 기준선 036e9d7) 합친 판 전체 실행, 등록 252항목
# 2026-12-26T06:59:44Z PT5 · PT6 활성화 + EL + main 20c84f1 합친 판 전체 실행, 등록 258항목, 기준선 64af570
# 2026-12-26T13:02:07Z PT5 · PT6 활성화 + main 32b8441(명예의 전당 PR 36) 합친 판 전체 실행, 등록 258항목, 기준선 64af570
# 2026-12-28T01:16:50Z PT5-3 시험 보강(ChatGPT 활성화 QA1 수정 1, 시험만 변경)
