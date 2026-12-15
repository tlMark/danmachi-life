# #18 특별 진로 48k 측정(로컬, 작성자 실행)
- 깨끗한 사본 = 작업 트리(관문 SC_GATES 꺼짐). on = 둘 다 켬, of = 간부 · 단장만, br = 직업 갈래만, nul = 규칙 그대로 + startLife 첫머리 난수 한 칸 밀기(표본 잡음 기준, 게임 규칙 무변경).
- 도구: logs/v178_f1/tools/run48k.js(MAX_PARALLEL=2, nul 은 4) · compare48k.js · logs/v178_b2/tools/p3n1_stats.js · logs/v178_sc/tools/sc48_levels.js.
- 파일: compare48k.txt · p3n1_stats.txt · levels.txt(on), p3n1_stats_{of,br,nul}.txt · levels_{of,br,nul}.txt, clean_vs_baseline.txt, *_SHA256SUMS.txt, NOTE.txt(환경 재시작으로 on 의 2구성을 다시 실행).
