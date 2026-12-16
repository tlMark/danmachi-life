# W-4 활성화(2026-12-16, 루카 결정 카드 "지금 켜기(병합은 따로)" 02:02:32Z)
- script.js `const W4_GATES = { list: true };` (기존 false). 기준선 logs/baseline_main_3d82f63 그대로 — 켠 사본 48k 32/32 · tr 두 시드 바이트 동일(logs/v178_w4/on48k, 활성화 전 측정).
- 시험 변경(의도): w4_magic W4-0a 디스크 관문 = 켜짐, w4_browser W4B-0 디스크 관문 = true. 켠 사본 · 끈 사본 비교 시험은 그대로.
- 로컬(켠 상태): p1_verify 의 브라우저 시험 66개 + w4_magic · rng_sites · rng_timer · sc18_qa1 · w3b4 = 71/71 exit 0(local/summary.txt). Ubuntu 24.04.5 · Linux 6.18.44 · Node v22.23.5 · Chromium 158.0.8127.88.
- p1_verify 전체 · run48k · Windows 켠 상태: GitHub CI(아래 커밋) — 완료 전에는 통과로 쓰지 않음.
