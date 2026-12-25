run 2: 2026-11-28T13:35:09Z — 워크플로만 수정(set +e, fetch-depth 0, 실패 로그 출력). 시험·게임 코드 불변
run 3: 2026-11-28T14:57:26Z — .gitattributes(W-1) 적용 뒤 재검증. 워크플로에 읽기 전용 확인 E(체크아웃 줄바꿈)·F(CRLF 진단 도구) 추가. 시험·게임 코드 불변
run 4: 2026-11-28T16:39:01Z — E-fix(CR 계수·SHA 묶음을 Node 도구 e_check.js 로) 적용 뒤 재검증. E 밖·F 단계·게임·시험 코드 불변
run 5: 2026-11-29T12:34:24Z — 비교 기준선을 logs/baseline_main_2a11d7f(N3-b) 로 교체, 단위 시험에 n3a_test·n3b_test 추가. 게임·시험 코드 불변
run 6: 2026-11-30T09:21:43Z — 비교 대상을 같은 커밋 f316550 의 Linux node v22 결과(logs/v178_n4c/linux_ref_f316550)로, 단위 시험에 a34·a1·p8·n4c 추가. 게임·시험 코드 불변
run 7: 2026-12-01 — 커밋 63215f8(N4B) 기준. 비교 대상을 현재 기준선 logs/baseline_main_8f94cc0 으로, 단위 시험에 n4b_test 추가. 게임·시험 코드 불변
run 8: 2026-12-01 — D-2 · D-2b · D-6 main 병합 뒤. 비교 대상을 새 기준선 logs/baseline_main_40a7c7a 로, 단위 시험에 canon_d1 · canon_d2 · origin_bias 추가, Chromium origin_bias file · inline 추가. 요약 문구의 비교 대상 표기를 변수($BL)로 고침. 게임·시험 코드 불변
PT4 2026-12-23T13:38:17Z
2026-12-24 소재 연결 Windows 확인(av 5 · ui1 타이머 2 추가) 2026-12-24T14:07:06Z
2026-12-25 PT4 + main b474cd3 합친 판
PT3-E 2026-12-24T04:05:21Z
PT3-E 2026-12-24T04:07:50Z 브랜치 조건 추가
PT3-E 2026-12-24T08:02:54Z 시험 승인 목록 수정 뒤 재실행
PT3-E 2026-12-24T12:34:16Z ChatGPT 1차 검수 반영 뒤 재실행
2026-12-25 PT3-E 활성화 · 기준선 1f0d867
2026-12-25 PT3-E 활성화 · 기준선 1f0d867 (2)
2026-12-25 PT3-E 활성화 2차: b2_gates_mutation BGM17 · av_browser AV-5 시험 수정 뒤
