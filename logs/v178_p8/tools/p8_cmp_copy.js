'use strict';
// P-8 48k 전후 비교용 분석 사본(게임·시험 코드 아님). logs/v178_n3b/tools/n3b_death_copy.js(사망 원인 관측) 사본에 생애 끝 관측 필드만 더한다.
// 관측(생애 끝, 읽기만): pf [[소속 id, role, 그 소속에서 팔나 받은 나이(falnaAt) 또는 null] …], fn 팔나 이력 수, ff 팔나 플래그, fo falna_offer 표시 수, fr falna_request 표시 수, dl 거절 표지
// S 쓰기 0 · 난수 0. 사본 lifeDigest = 같은 커밋 깨끗한 사본이어야 유효.
// 사용: node p8_cmp_copy.js <저장소> <커밋> <출력 폴더>
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [REPO, REV, OUT] = process.argv.slice(2);
execFileSync(process.execPath, [path.join(REPO, 'logs/v178_n3b/tools/n3b_death_copy.js'), REPO, REV, OUT], { stdio: 'inherit' });
const p = path.join(OUT, 'test_runner.js'); const s = fs.readFileSync(p, 'utf8');
const from = 'dc: globalThis.__n3bDeath || null });';
if (s.split(from).length !== 2) throw new Error('patch 일치 실패 test_runner.js');
fs.writeFileSync(p, s.replace(from, () => "dc: globalThis.__n3bDeath || null, pf: (S.familiaHistory || []).map(m => [m.familiaId, m.role || null, m.falnaAt == null ? null : m.falnaAt]), fn: (S.falnaHistory || []).length, ff: (S.flags || []).includes('falna') ? 1 : 0, fo: (S.eventCounts || {}).falna_offer || 0, fr: (S.eventCounts || {}).falna_request || 0, dl: (S.flags || []).includes('falna_declined') ? 1 : 0 });"));
fs.appendFileSync(path.join(OUT, 'N3B_ANALYSIS_COPY.txt'), 'plus P-8 observation (p8_cmp_copy.js): life dump fields pf fn ff fo fr dl\n');
console.log('ok p8 cmp copy', REV, OUT);
