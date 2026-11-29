'use strict';
// expedition 사망 증가 원인 검증용 분석 사본(게임·시험 코드 아님). n3b_copy.js 사본에 관측 push 를 더한다.
// 관측: die 가 있는 사건(expedition · ritual · hero_sacrifice)의 선택 처리 시점
//   [사건 id, 선택 라벨, 판정 여부, 기본 확률, 최종 확률(아이템 보정 뒤), 성공 여부, power 값, 육체 나이, 레벨, deepestFloor]
//   → 생애별 기록 필드 cx. 기본 확률은 getChoiceProbability(c) 재호출(순수 함수, 난수·S 쓰기 0).
// S 쓰기 0 · 난수 0(전역 배열 push 만). 사본 lifeDigest = 원본이어야 유효.
// 사용: node n3b_chance_copy.js <저장소> <커밋> <출력 폴더>
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [REPO, REV, OUT] = process.argv.slice(2);
execFileSync(process.execPath, [path.join(__dirname, 'n3b_copy.js'), REPO, REV, OUT], { stdio: 'inherit' });
const patch = (file, from, to) => { const p = path.join(OUT, file); const s = fs.readFileSync(p, 'utf8'); if (s.split(from).length !== 2) throw new Error('patch 일치 실패 ' + file + ': ' + from.slice(0, 60)); fs.writeFileSync(p, s.replace(from, () => to)); };
const OBS = "['expedition','ritual','hero_sacrifice']";
patch('script.js', "        r = Math.random() < p ? c.ok : c.fail;\n    }",
  "        r = Math.random() < p ? c.ok : c.fail;\n" +
  `        if (${OBS}.includes(S.currentEventId)) (globalThis.__n3bCx || (globalThis.__n3bCx = [])).push([S.currentEventId, ch.label, 1, getChoiceProbability(c), p, r === c.ok ? 1 : 0, (ABIL.find(([k]) => k === 'power') ? S.abil.power : S.power), S.phase, S.level, S.deepestFloor]);\n` +
  "    } else if (" + OBS + ".includes(S.currentEventId)) (globalThis.__n3bCx || (globalThis.__n3bCx = [])).push([S.currentEventId, ch.label, 0, null, null, null, (ABIL.find(([k]) => k === 'power') ? S.abil.power : S.power), S.phase, S.level, S.deepestFloor]);");
patch('test_runner.js', 'occ: (globalThis.__n3bOcc || []).splice(0) });', 'occ: (globalThis.__n3bOcc || []).splice(0), cx: (globalThis.__n3bCx || []).splice(0) });');
fs.appendFileSync(path.join(OUT, 'N3B_ANALYSIS_COPY.txt'), 'plus chance observation (n3b_chance_copy.js): life dump field cx = [event, label, isChance, pBase, pFinal, ok, power, phase, level, deepestFloor]\n');
console.log('ok chance copy', REV, OUT);
