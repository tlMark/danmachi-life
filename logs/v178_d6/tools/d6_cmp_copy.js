'use strict';
// D-6 48k 전후 비교용 분석 사본(게임·시험 코드 아님). logs/v178_n4c/tools/n4c_cmp_copy.js 사본(→ p8 → n3b 사망 관측)에 생애 끝 관측 필드를 더한다.
// 관측(생애 끝, 읽기만): og 출생지 id · rc 종족 id · ab 능력치 5종 · ca 실제 나이 · pa 육체 나이 · l2 처음 Lv.2 가 된 나이(levelHistory, 없으면 null)
// S 쓰기 0 · 난수 0. 사본 lifeDigest = 같은 커밋 깨끗한 사본이어야 유효(집계 도구가 확인한다).
// 사용: node d6_cmp_copy.js <저장소> <커밋> <출력 폴더>
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [REPO, REV, OUT] = process.argv.slice(2);
execFileSync(process.execPath, [path.join(REPO, 'logs/v178_n4c/tools/n4c_cmp_copy.js'), REPO, REV, OUT], { stdio: 'inherit' });
const p = path.join(OUT, 'test_runner.js'); const s = fs.readFileSync(p, 'utf8');
const from = "tal: S.talent ? S.talent.id : null })";
if (s.split(from).length !== 2) throw new Error('patch 일치 실패 test_runner.js');
fs.writeFileSync(p, s.replace(from, () => "tal: S.talent ? S.talent.id : null, og: S.origin ? S.origin.id : null, rc: S.race ? S.race.id : null, ab: S.abil ? [S.abil.str, S.abil.vit, S.abil.dex, S.abil.agi, S.abil.mag] : null, ca: S.chronologicalAge, pa: S.physicalAge, l2: (() => { const h = (S.levelHistory || []).find(x => x.to >= 2); return h ? h.age : null; })() })"));
fs.appendFileSync(path.join(OUT, 'N3B_ANALYSIS_COPY.txt'), 'plus D-6 observation (d6_cmp_copy.js): life dump fields og rc ab ca pa l2\n');
console.log('ok d6 cmp copy', REV, OUT);
