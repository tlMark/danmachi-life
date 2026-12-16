# #15 무거운 장면 빼기 활성화(2026-12-16, 루카 결정 카드 "권장대로 켜기(6종, 흑룡 제외)" 04:47:35Z, ChatGPT 1차 통과 뒤)
- script.js `const HS15_GATES = { skip: true };`(기존 false). 기준선 logs/baseline_main_3d82f63 그대로 — 확인란 기본 꺼짐이라 시뮬레이터 생애는 고르지 않음(CI 측정 hsg 16구성 lifeDigest 동일, HS-3b 120시드).
- 의도적 시험 변경: HS-0a · HSB-0 디스크 관문 = 켜짐 기대 / pt1 PT1-1 시작 화면 도움말 5 → 6개('무거운 장면 빼기' 추가). 처음 로컬 실행에서 PT1-1 file · inline 2건 실패 → 수정 뒤 재실행 통과(69_70_pt1_*.rerun.log).
- 로컬(켠 상태): p1_verify 의 브라우저 시험 66개 + 10_hs15_skip_test = 67개 — 65 exit 0, pt1 2개는 수정 뒤 재실행 exit 0(local/summary.txt).
- 디스크(켬) test_runner 3,000생애 × 20261104 · 777: 기준선 3d82f63 과 cmp 동일(local/act_tr_*.log, 끝 줄 exit=0 은 기준선 형식에 맞춰 덧붙인 것 — 로그 본문 completed 3000 · allInvariantsPassed true).
- 환경: Ubuntu 24.04.5 · Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88. p1_verify 전체 · run48k · Windows 켠 상태는 GitHub CI(완료 전 통과로 쓰지 않음).
