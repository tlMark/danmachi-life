'use strict';
// N4-4c 48k 전후 비교용 분석 사본(게임·시험 코드 아님). logs/v178_p8/tools/p8_cmp_copy.js 사본에 생애 끝 관측 필드 tm(기질 id) · tsa(재능의 징후 나이)를 더한다.
// S 쓰기 0 · 난수 0. 사본 lifeDigest = 같은 커밋 깨끗한 사본이어야 유효.
// 사용: node n4c_cmp_copy.js <저장소> <커밋> <출력 폴더>
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [REPO, REV, OUT] = process.argv.slice(2);
execFileSync(process.execPath, [path.join(REPO, 'logs/v178_p8/tools/p8_cmp_copy.js'), REPO, REV, OUT], { stdio: 'inherit' });
const p = path.join(OUT, 'test_runner.js'); const s = fs.readFileSync(p, 'utf8');
const from = "dl: (S.flags || []).includes('falna_declined') ? 1 : 0 });";
if (s.split(from).length !== 2) throw new Error('patch 일치 실패 test_runner.js');
fs.writeFileSync(p, s.replace(from, () => "dl: (S.flags || []).includes('falna_declined') ? 1 : 0, tm: S.temperament ? S.temperament.id : null, tsa: S.talentSignAt == null ? null : S.talentSignAt, tal: S.talent ? S.talent.id : null });"));
fs.appendFileSync(path.join(OUT, 'N3B_ANALYSIS_COPY.txt'), 'plus N4-4c observation (n4c_cmp_copy.js): life dump fields tm tsa tal\n');
console.log('ok n4c cmp copy', REV, OUT);
