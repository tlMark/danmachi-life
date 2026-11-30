'use strict';
// A1 48k 전후 비교용 분석 사본(게임·시험 코드 아님). n3b_death_copy.js(사망 원인 관측) 사본에 A1 관측 push 를 더한다.
// 관측: city_disaster 표시 시점 cd [육체 나이, 달력 나이, hp, falna, level, feat, 최대 능력치, power, agi, job, 종족]
//       city_disaster 선택 cs [선택지 데이터 인덱스, 갈래 fx|ok|fail]
//       생애 끝 le [level, feat, 최대 능력치, falna], 사망 dc(n3b_death_copy 와 같음)
// S 쓰기 0 · 난수 0(전역 배열 push 만). 사본 lifeDigest = 같은 커밋의 깨끗한 사본이어야 유효.
// 사용: node a1_cmp_copy.js <저장소> <커밋> <출력 폴더>
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [REPO, REV, OUT] = process.argv.slice(2);
execFileSync(process.execPath, [path.join(REPO, 'logs/v178_n3b/tools/n3b_death_copy.js'), REPO, REV, OUT], { stdio: 'inherit' });
const patch = (file, from, to) => { const p = path.join(OUT, file); const s = fs.readFileSync(p, 'utf8'); if (s.split(from).length !== 2) throw new Error('patch 일치 실패 ' + file + ': ' + from.slice(0, 60)); fs.writeFileSync(p, s.replace(from, () => to)); };
const MAXAB = "Math.max(...ABIL.map(([k]) => Number.isFinite(S.abil[k]) ? S.abil[k] : 0))";
patch('script.js', "    S.currentEventId = e.id;   // v1.7.8-2i",
  `    if (e.id === 'city_disaster') (globalThis.__a1Cd || (globalThis.__a1Cd = [])).push([S.phase, S.age, S.hp, (S.flags || []).includes('falna') ? 1 : 0, S.level, S.feat, ${MAXAB}, S.power, S.abil.agi, S.job, S.race && S.race.id]);\n    S.currentEventId = e.id;   // v1.7.8-2i`);
patch('script.js', "    const bad = r.fx && (r.fx.die || r.fx.hp < -30);",
  "    if (S.currentEventId === 'city_disaster') { const ev = EVENTS.find(x => x.id === 'city_disaster'); (globalThis.__a1Cs || (globalThis.__a1Cs = [])).push([ev ? ev.choices.indexOf(ch) : -1, r === ch ? 'fx' : (ch.chance && r === ch.chance.ok ? 'ok' : 'fail')]); }\n    const bad = r.fx && (r.fx.die || r.fx.hp < -30);");
patch('test_runner.js', 'dc: globalThis.__n3bDeath || null });',
  `dc: globalThis.__n3bDeath || null, cd: (globalThis.__a1Cd || []).splice(0), cs: (globalThis.__a1Cs || []).splice(0), le: [S.level, S.feat, ${MAXAB}, (S.flags || []).includes('falna') ? 1 : 0] });`);
fs.appendFileSync(path.join(OUT, 'N3B_ANALYSIS_COPY.txt'), 'plus A1 comparison observation (a1_cmp_copy.js): life dump fields cd, cs, le\n');
console.log('ok a1 cmp copy', REV, OUT);
