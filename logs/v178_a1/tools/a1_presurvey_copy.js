'use strict';
// A1(city_disaster[2]) 설계용 사전 조사 분석 사본(게임·시험 코드 아님). logs/v178_n3b/tools/n3b_copy.js 사본에 관측 push 를 더한다.
// 관측: city_disaster 표시 시점 [육체 나이, 달력 나이, hp, falna 플래그, level, feat, 최대 능력치, power, agi, job, 종족]
//       + 생애 끝 [level, feat, 최대 능력치, falna 플래그, 레벨업 막힘 표지(팔나 보유·Lv<7·최대 능력치 ≥500·feat<level)] → 생애별 기록 필드 cd · le.
// S 쓰기 0 · 난수 0(전역 배열 push 만). 사본 lifeDigest = 원본이어야 유효.
// 사용: node a1_presurvey_copy.js <저장소> <커밋> <출력 폴더>
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [REPO, REV, OUT] = process.argv.slice(2);
execFileSync(process.execPath, [path.join(REPO, 'logs/v178_n3b/tools/n3b_copy.js'), REPO, REV, OUT], { stdio: 'inherit' });
const patch = (file, from, to) => { const p = path.join(OUT, file); const s = fs.readFileSync(p, 'utf8'); if (s.split(from).length !== 2) throw new Error('patch 일치 실패 ' + file + ': ' + from.slice(0, 60)); fs.writeFileSync(p, s.replace(from, () => to)); };
const MAXAB = "Math.max(...ABIL.map(([k]) => Number.isFinite(S.abil[k]) ? S.abil[k] : 0))";
patch('script.js', "    S.currentEventId = e.id;   // v1.7.8-2i",
  `    if (e.id === 'city_disaster') (globalThis.__a1Cd || (globalThis.__a1Cd = [])).push([S.phase, S.age, S.hp, (S.flags || []).includes('falna') ? 1 : 0, S.level, S.feat, ${MAXAB}, S.power, S.abil.agi, S.job, S.race && S.race.id]);\n    S.currentEventId = e.id;   // v1.7.8-2i`);
patch('test_runner.js', 'occ: (globalThis.__n3bOcc || []).splice(0) });',
  `occ: (globalThis.__n3bOcc || []).splice(0), cd: (globalThis.__a1Cd || []).splice(0), le: [S.level, S.feat, ${MAXAB}, (S.flags || []).includes('falna') ? 1 : 0] });`);
fs.appendFileSync(path.join(OUT, 'N3B_ANALYSIS_COPY.txt'), 'plus A1 presurvey observation (a1_presurvey_copy.js): life dump fields cd (city_disaster shown), le (life end level/feat/maxAbil/falna)\n');
console.log('ok a1 presurvey copy', REV, OUT);
