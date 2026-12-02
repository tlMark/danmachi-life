'use strict';
// P6 D-ALIAS 48k 관측용 분석 사본 r2(게임 · 시험 코드 아님). 실제 생애에서 이명 규칙이 성립하는지 읽기만 한다.
// r2(QA F-2, 2026-12-02): O-6 판정용으로 연표 순서 seq(업적 달성 줄 · 이명 줄, logHistory 순서 그대로)와 milestone 발생 나이를 더 기록한다. r1 도구(p6_alias_obs_copy.js)는 그대로 둔다.
// 1) <커밋> 의 git archive 깨끗한 사본을 <출력 폴더> 에 만든다.
// 2) 분석 사본 test_runner.js 의 생애별 기록(__lifeDump.push) 객체 끝에 읽기 전용 필드 하나(p6)를 덧붙인다. 정확 일치 패치, 일치 실패면 중단.
//    p6 = { al: S.alias 의 id · key · text · source (없으면 null), mx: maxLevel, lv: level, ups: Lv.2 이상 랭크업 나이 목록, ln: '신회에서' 로 시작하는 연표 줄, ms: milestone id }
//    S 쓰기 0 · 난수 0. 생애별 기록 JSON 은 달라지지만(필드 추가) tr_*.log 는 바뀌지 않아야 한다(집계 도구가 SHA 로 확인).
// 사용: node p6_alias_obs_copy_r2.js <저장소> <커밋> <출력 폴더>
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const [REPO, REV, OUT] = process.argv.slice(2);
if (!REPO || !REV || !OUT) throw new Error('usage: node p6_alias_obs_copy_r2.js <repo> <rev> <out>');
if (fs.existsSync(OUT) && fs.readdirSync(OUT).length) throw new Error('출력 폴더가 비어 있지 않다: ' + OUT);
fs.mkdirSync(OUT, { recursive: true });
execSync(`git -C "${REPO}" archive ${REV} | tar -x -C "${OUT}"`, { stdio: 'inherit', shell: '/bin/bash' });
const patch = (file, from, to) => {
  const p = path.join(OUT, file), s = fs.readFileSync(p, 'utf8');
  if (s.split(from).length !== 2) throw new Error('patch 일치 실패 ' + file + ': ' + from.slice(0, 60));
  fs.writeFileSync(p, s.replace(from, () => to));
};
const FROM = "falna: (S.falnaHistory || []).length > 0, ev: currentLifeEvents.slice() });";
const TO = "falna: (S.falnaHistory || []).length > 0, ev: currentLifeEvents.slice(), p6: { al: S.alias ? { id: S.alias.id, key: S.alias.key === undefined ? '__undef__' : S.alias.key, text: S.alias.text === undefined ? (S.alias.label === undefined ? null : '__label__:' + S.alias.label) : S.alias.text, source: S.alias.source === undefined ? null : S.alias.source } : null, mx: S.maxLevel, lv: S.level, ups: (S.levelHistory || []).filter(h => h && h.kind === 'levelup' && h.to >= 2).map(h => h.age), ln: (S.logHistory || []).filter(x => x && typeof x.text === 'string' && x.text.indexOf('신회에서') === 0).map(x => [x.age, x.text]), ms: (S.milestones || []).map(m => m && m.id), msAge: (S.milestones || []).map(m => m && [m.id, m.age]), seq: (S.logHistory || []).map((x, i) => [i, x]).filter(([, x]) => x && typeof x.text === 'string' && (x.text.indexOf('신회에서') === 0 || x.text.indexOf('일생의 업적을 달성했다: ') === 0)).map(([i, x]) => [i, x.age, x.text]) } });";
patch('test_runner.js', FROM, TO);
fs.writeFileSync(path.join(OUT, 'P6_OBS_COPY.txt'), `분석 사본(관측 전용). 원본 ${REV}. 패치 1곳: test_runner.js __lifeDump.push 에 p6 필드 추가(읽기 전용).\n`);
console.log('ok', OUT);
