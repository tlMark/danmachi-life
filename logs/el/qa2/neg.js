// EL-9 음성 확인: 임시 사본의 EL 블록을 일부러 망가뜨리고(승인 SHA 도 사본에서만 맞춤) el_text_test 가 잡는지 본다. 저장소 파일은 바꾸지 않는다. 사용: node logs/el/qa2/neg.js
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), { spawnSync } = require('child_process');
const M = [
  ['숲 화재 결과를 원문으로', "'다치지는 않았지만 며칠 동안 숲의 피해 소식을 들어야 했다.'", "'다치지는 않았지만 며칠 동안 도시의 피해 소식을 들어야 했다.'"],
  ['마을 화재 결과에 숲 글', "'다치지는 않았지만 며칠 동안 마을의 피해 소식을 들어야 했다.'", "'다치지는 않았지만 며칠 동안 숲의 피해 소식을 들어야 했다.'"],
  ['숲 길 잃은 아이 결과 대체 빠짐', ", '상인들의 협력으로 아이의 가족을 찾아냈다.': '이웃들의 도움으로 아이의 가족을 찾아냈다.'", ''],
  ['글을 바꾸면서 상태도 바꿈', 'if (t && Object.prototype.hasOwnProperty.call(t, text)) return t[text];', 'if (t && Object.prototype.hasOwnProperty.call(t, text)) { S.bond += 1; return t[text]; }'],
  ['글을 바꾸면서 난수 사용', 'if (t && Object.prototype.hasOwnProperty.call(t, text)) return t[text];', 'if (t && Object.prototype.hasOwnProperty.call(t, text)) { Math.random(); return t[text]; }']];
const ROOT = path.resolve(__dirname, '../../..'), L = require(ROOT + '/tests/lib_el_approved.js'); let miss = 0;
for (const [name, a, b] of M) {
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'elneg-')); for (const f of ['script.js', 'data.js', 'events.js', 'core', 'tests']) fs.cpSync(path.join(ROOT, f), path.join(D, f), { recursive: true });
  const s = fs.readFileSync(D + '/script.js', 'utf8'); if (s.split(a).length !== 2) throw new Error('1회 아님: ' + name); const t = s.replace(a, () => b); fs.writeFileSync(D + '/script.js', t);
  const blk = t.slice(t.indexOf('\n// EL(2026-12-24'), t.indexOf('\n// PT-2(2026-12-20, 표시 전용)')), lib = D + '/tests/lib_el_approved.js';
  fs.writeFileSync(lib, fs.readFileSync(lib, 'utf8').replace(L.SHA256, crypto.createHash('sha256').update(blk, 'utf8').digest('hex')));
  const r = spawnSync(process.execPath, ['tests/el_text_test.js'], { cwd: D, encoding: 'utf8' }), f = r.stdout.split('\n').filter(l => /^FAIL/.test(l)), e9 = f.filter(l => /EL-9/.test(l));
  console.log(`${e9.length ? '잡음' : '놓침'}  ${name}: 실패 ${f.length}건(EL-9 ${e9.length}건) exit=${r.status}`); e9.slice(0, 4).forEach(l => console.log('      ' + l.slice(0, 130))); if (!e9.length) miss++;
  fs.rmSync(D, { recursive: true });
}
console.log(miss ? 'RESULT: FAIL' : `RESULT: ${M.length}/${M.length} 잡음`); process.exitCode = miss ? 1 : 0;
