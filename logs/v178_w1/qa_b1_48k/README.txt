W-1 신비 0.5% 실제 생애 측정(ChatGPT 1차 QA 2026-12-06 B1). 실제 생애 결과(합성 주입 없음).
실행: RUN.txt (커밋 · 작업 트리 상태 · 명령 · 종료 코드). 게임 파일은 6852f11 과 같고 test_runner.js 덧붙인 기록(SIM_LIFE_DUMP_EXTRA=1 일 때만)에 lvUps · scholar · daAcq 를 더했다.
집계 명령: node logs/v178_w1/tools/w1_level_stats.js <48k 폴더> > w1_level_stats.txt · node logs/v178_w1/tools/w1_stats.js <48k 폴더> > w1_stats.txt
원시 행: w1_rows.json.gz (파일별 생애 [maxLevel, lvUps, scholar(생애 끝), daAcq(id:습득 레벨), da(id:랭크:exp)]). 원본 life_*.json 해시: 48k_SHA256SUMS_extra.txt (덧붙인 기록 포함이라 기준선 life 해시와 다름 · tr 로그 16개는 기준선과 같음).
