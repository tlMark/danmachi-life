'use strict';
// event 사망 원인 분해용 분석 사본(게임·시험 코드 아님). n3b_copy.js 사본에 관측 push 를 더한다.
// 관측: chooseBody 의 사망 판정 직전 [사건 id, fx.die 여부, hp] / endLife 진입 시 [S.cause, S.currentEventId, 직전 선택 관측] → 생애별 기록 필드 dc.
// S 쓰기 0·난수 0(전역 변수 대입·push 만). 사본 lifeDigest·출력 = 원본이어야 유효.
// 사용: node n3b_death_copy.js <저장소> <커밋> <출력 폴더>
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [REPO, REV, OUT] = process.argv.slice(2);
execFileSync(process.execPath, [path.join(__dirname, 'n3b_copy.js'), REPO, REV, OUT], { stdio: 'inherit' });
const patch = (file, from, to) => { const p = path.join(OUT, file); const s = fs.readFileSync(p, 'utf8'); if (s.split(from).length !== 2) throw new Error('patch 일치 실패 ' + file + ': ' + from.slice(0, 60)); fs.writeFileSync(p, s.replace(from, () => to)); };
patch('script.js', "    if (!(r.fx && r.fx.die)) tryRescue();", "    globalThis.__n3bLast = [S.currentEventId, !!(r.fx && r.fx.die)];\n    if (!(r.fx && r.fx.die)) tryRescue();");
patch('script.js', "function endLife() {\n    if (haltedEntry('endLife')) return;   // H1 정지 가드", "function endLife() {\n    if (haltedEntry('endLife')) return;   // H1 정지 가드\n    globalThis.__n3bDeath = [S.cause, S.currentEventId ?? null, globalThis.__n3bLast || null];");
patch('test_runner.js', 'occ: (globalThis.__n3bOcc || []).splice(0) });', 'occ: (globalThis.__n3bOcc || []).splice(0), dc: globalThis.__n3bDeath || null });\n                globalThis.__n3bDeath = null; globalThis.__n3bLast = null;');
fs.appendFileSync(path.join(OUT, 'N3B_ANALYSIS_COPY.txt'), 'plus death-cause observation (n3b_death_copy.js): life dump field dc = [cause, currentEventId, [lastChoiceEventId, fxDie]]\n');
console.log('ok death copy', REV, OUT);
