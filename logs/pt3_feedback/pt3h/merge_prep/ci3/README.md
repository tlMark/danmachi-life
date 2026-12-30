# 병합 전 CI 3차(790760f = main 0134f7f 합친 판, cf9274c = p1-fast 전체 실행 trigger 만)

- linux-verify 51598745054: run48k 159481936436 "48k: 기준선 0949957 와 32/32 같음". p1verify 159481936130 은 355분 작업 제한에 걸려 끝까지 못 감(109번까지 진행, failed_steps 미생성) → 판정 불가, p1verify.log.
- Windows 51598864873 verify(true)·verify(false) success.
- p1-fast 51655900364 mode=full(등록 239): 실패 41 = 기준선 0949957 예상 40 + 새 실패 1(49_b1b_browser_file B1BB-12). p1fast_merge.log.
- 49_b1b_browser_file 로컬 재현(Linux · Node 22 · Playwright Chromium):
  - 이 브랜치 790760f: FAIL 17/18 (2회 중 2회)
  - main 0134f7f(git archive): FAIL 3회 · PASS 1회 → main 에서도 재현
  - main a0f892f · 2c5aae8: PASS 각 1회
  - main 0134f7f 에서 index.html 의 av.js 불러오기만 뺀 사본: PASS 1회(+ 판별 불가 1회)
  - 실패 내용: 같은 시드 424242 로 '같은 시드로 다시 태어나기' 했는데 소속·능력치·연표가 다름(b1b_B1BB12_first_second.json). 자동 결정 + 실제 타이머 경합이 av.js(그림·소리) 들어온 뒤 드러난 것으로 추정(미확정). PT3 · PT3-H · theology 변경과 무관.
