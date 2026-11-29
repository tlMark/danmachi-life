'use strict';
// N3-b 48k 분석 사본 생성 도구(게임·시험 코드 아님). git 커밋을 임시 폴더로 꺼내고, 그 사본에만 관측 코드를 넣는다.
// 관측: 던전 사건 처리 시점의 [사건 id, job, falnaState, 소속 역할](chooseBody), 생애 끝 deepestFloor·maxLevel·feat(생애별 기록).
// 관측 코드는 S 를 바꾸지 않고 난수를 쓰지 않는다(배열 push 만). 사본 lifeDigest 가 원본과 같아야 유효하다(n3b_48k_check.js 로 확인).
// 사용: node n3b_copy.js <저장소> <커밋> <출력 폴더>
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [REPO, REV, OUT] = process.argv.slice(2);
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
execFileSync('sh', ['-c', `git -C "${REPO}" archive ${REV} | tar -x -C "${OUT}"`]);
const patch = (file, from, to) => { const p = path.join(OUT, file); const s = fs.readFileSync(p, 'utf8'); if (s.split(from).length !== 2) throw new Error('patch 일치 실패 ' + file + ': ' + from.slice(0, 60)); fs.writeFileSync(p, s.replace(from, () => to)); };
const DUN = "['dive1','routine','minotaur','expedition','xenos','purple_moth','high_excelia','guild_advisor','encounter_goliath','find_grimoire','daedalus_orb','floor_boss_upper','mid_floor_expedition','deep_floor_survey','floor_lord_hunt','legend_clash','supporter_route']";
patch('script.js', "    $('choices').innerHTML = '';\n    let r = ch;", `    if (${DUN}.includes(S.currentEventId)) (globalThis.__n3bOcc || (globalThis.__n3bOcc = [])).push([S.currentEventId, S.job, S.falnaState, currentFamiliaRole()]);\n    $('choices').innerHTML = '';\n    let r = ch;`);
patch('test_runner.js', '    let chronologicalTotal = 0;\n    let physicalTotal = 0;\n    for (let run = 0;', '    globalThis.__n3bOcc = [];\n    let chronologicalTotal = 0;\n    let physicalTotal = 0;\n    for (let run = 0;');
patch('test_runner.js', 'ev: currentLifeEvents.slice() });', 'ev: currentLifeEvents.slice(), df: S.deepestFloor, lv: S.maxLevel, ft: S.feat, occ: (globalThis.__n3bOcc || []).splice(0) });');
fs.writeFileSync(path.join(OUT, 'N3B_ANALYSIS_COPY.txt'), `analysis copy of ${REV} (observation-only patches: chooseBody push, life dump fields df/lv/ft/occ)\n`);
console.log('ok', REV, OUT);
