'use strict';
// 5번 출신지 재확인(사용자 결정 2026-12-02 "합성 분석 사본(추천)으로 진행") — 분석 사본 생성 도구(게임 · 시험 코드 아님).
// D-6 분석 사본(logs/v178_d6/tools/d6_cmp_copy.js, 생애 끝 관측 og · ab · l2 등)을 만든 뒤, 사본에만 [합성] 패치를 더한다.
//   ① 모든 생애의 출생지를 'unknown'(용의 계곡 부근)으로 고정. 출생지 추첨 난수 1회는 그대로 소비한다(다른 난수 흐름 보존).
//   ② ARM=A 이면 unknown 의 성장 편향(bias { vit: 1.3 })만 지운다(fx 는 그대로). ARM=B 이면 그대로(현행).
// 결과는 [합성 상태 분석]이다. 실제 생애 통계(출생지 분포가 자연스러운 48k)와 섞지 않는다.
// 사용: node origin_force_copy.js <저장소> <커밋> <출력 폴더> <A|B>
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [REPO, REV, OUT, ARM] = process.argv.slice(2);
if (!['A', 'B'].includes(ARM)) throw new Error('ARM 은 A 또는 B');
execFileSync(process.execPath, [path.join(REPO, 'logs/v178_d6/tools/d6_cmp_copy.js'), REPO, REV, OUT], { stdio: 'inherit' });
const patch = (file, from, to) => { const p = path.join(OUT, file), s = fs.readFileSync(p, 'utf8'); if (s.split(from).length !== 2) throw new Error('patch 일치 실패 ' + file + ': ' + from.slice(0, 50)); fs.writeFileSync(p, s.replace(from, () => to)); };
patch('script.js', 'const origin = getRandomItemByWeight(gachaData.origins);', "const __originRolled = getRandomItemByWeight(gachaData.origins); const origin = gachaData.origins.find(o => o.id === 'unknown') || __originRolled;   // [합성] 출생지 고정");
if (ARM === 'A') patch('events.js', "unknown: { bias: { vit: 1.3 }, fx: { power: 5 } }", "unknown: { bias: {}, fx: { power: 5 } }   /* [합성] A: 성장 편향 제거 */");
fs.appendFileSync(path.join(OUT, 'N3B_ANALYSIS_COPY.txt'), `plus ORIGIN FORCE (origin_force_copy.js): origin fixed to unknown, ARM=${ARM}${ARM === 'A' ? ' (unknown bias removed)' : ' (bias vit 1.3 kept)'}\n`);
console.log('ok origin force copy', REV, OUT, ARM);
