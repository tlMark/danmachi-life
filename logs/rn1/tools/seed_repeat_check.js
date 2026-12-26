// 같은 시드(424242) 두 생애의 결과 글이 같은지 실제 Chromium 으로 본다(자동 결정 켬 · 속도 0.25). 사용: node seed_repeat_check.js <게임 폴더>
// 환생하기와 첫 선택지 클릭을 같은 스크립트 안에서 이어서 눌러, 첫 클릭 시점 차이를 없앤다.
const { chromium } = require('playwright'); const path = require('path'), { pathToFileURL } = require('url'); const dir = path.resolve(process.argv[2]);
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), out = []; await p.goto(pathToFileURL(path.join(dir, 'index.html')).href);
  for (let i = 0; i < 2; i++) {
    await p.evaluate(() => { const r = document.getElementById('reflect-show'); if (r && r.checked) r.click(); const a = document.getElementById('auto'); if (!a.checked) a.click(); const s = document.getElementById('auto-speed'); s.value = '0.25'; s.dispatchEvent(new Event('change')); });
    await p.fill('#life-seed', '424242');
    await p.evaluate(async () => { window.__t = []; const o = showEvent; document.getElementById('btn-start').click(); let x; while (!(x = document.querySelector('#choices button')) || document.getElementById('screen-play').classList.contains('hidden')) await new Promise(r => setTimeout(r, 1)); x.click(); });
    await p.waitForFunction(() => !document.getElementById('screen-result').classList.contains('hidden'), null, { timeout: 90000, polling: 200 });
    out.push(await p.evaluate(() => ({ t: document.getElementById('result-content').innerText, d: S.done.slice(), l: S.logHistory.map(h => [h.age, h.text]) }))); await p.click('#btn-retry');
  }
  const [A, B] = out; let k = 0; while (k < Math.min(A.l.length, B.l.length) && JSON.stringify(A.l[k]) === JSON.stringify(B.l[k])) k++;
  console.log(path.basename(dir), A.t === B.t ? '같음' : '다름', '| 처음 갈라진 연표', k, JSON.stringify([A.l.slice(k - 1, k + 2), B.l.slice(k - 1, k + 2)]).slice(0, 700)); await b.close();
})().catch(e => { console.log(dir, 'ERR', e.message.slice(0, 200)); process.exit(1); });
