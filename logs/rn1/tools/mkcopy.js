// RN-1 측정 사본 만들기. 저장소 게임 파일은 바꾸지 않는다. 사용: node mkcopy.js <출력 폴더> <off | 비율(0~1)> [force]
//   생애마다 난수를 (시드, 생애 번호)로 다시 심어 '같은 생애'끼리 짝 비교가 되게 한다(측정 사본에서만).
//   force = 모든 생애를 극동 출생으로 고정(합성 주입 — 실제 출생 분포 아님).
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../../..'), [out, v, force] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
for (const f of execFileSync('git', ['ls-files', '-z', '--', '*.js', '*.html', '*.css', 'core', 'tests/lib', ':!logs', ':!archive', ':!measure', ':!docs'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean)) { const d = path.join(out, f); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), d); }
const sub = (f, a, b) => { const p = path.join(out, f), s = fs.readFileSync(p, 'utf8'); if (s.split(a).length !== 2) throw new Error('1회 일치 아님: ' + a); fs.writeFileSync(p, s.replace(a, () => b)); };
if (v !== 'off') { sub('script.js', 'const RN_GATES = { farEast: false };', 'const RN_GATES = { farEast: true };'); sub('script.js', "raceId: 'renard', share: 0.05 }", `raceId: 'renard', share: ${Number(v)} }`); }
if (force) sub('script.js', 'const origin = b1bBirthOrigin(getRandomItemByWeight(gachaData.origins));', "const origin = (getRandomItemByWeight(gachaData.origins), gachaData.origins.find(o => o.id === 'far_east'));"), sub('script.js', 'origin: b1bBirthOrigin(origin), race', 'origin, race');
sub('test_runner.js', '    __rngCalls: () => rng.calls(),\n', "    __rngCalls: () => rng.calls(),\n    __reseedLife: run => rng.setState({ state: (Math.imul(SEED ^ (run + 1), 0x9E3779B1) ^ (run * 0x85EBCA6B)) >>> 0, calls: rng.calls() }),\n");
sub('test_runner.js', '            const rngCallsAtLifeStart = __rngCalls();\n', '            __reseedLife(run); const rngCallsAtLifeStart = __rngCalls();\n');
