// HF-4 이전 판 사본 만들기: 지금 게임 파일을 old/<규칙 id>/ 로 복사한다. 기준선(규칙)이 바뀌기 직전 판에서 한 번 실행한다.
// 그 뒤 core/hall.js HALL_CONFIG.archive 에 { '<규칙 id>': 'old/<규칙 id>/' } 를 더하고 배포 빌드 명령에 old 폴더를 넣어야 화면에서 쓰인다(둘 다 G-H5 루카 승인 뒤).
// 사용: node lt_r2/hall_archive.js [게임 폴더] [출력 폴더]
const fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..')), src = fs.readFileSync(path.join(root, 'lt_collect.js'), 'utf8');
const ruleset = src.match(/ruleset: '([0-9a-z_]+)'/)[1], files = JSON.parse(src.match(/files: Object\.freeze\((\[[^\]]*\])\)/)[1].replace(/'/g, '"'));
const out = path.join(path.resolve(process.argv[3] || path.join(root, 'old')), ruleset);
if (fs.existsSync(out)) { console.error(`이미 있음: ${out} — 덮어쓰지 않는다`); process.exit(1); }
for (const f of files) { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.copyFileSync(path.join(root, f), path.join(out, f)); }
// 배경 그림 · 소리(av.js)는 지문에 없는 표시 전용 파일. 소재(29MB)는 복사하지 않고 지금 판의 assets 를 함께 쓴다
const av = path.join(root, 'av.js');
if (fs.existsSync(av)) fs.writeFileSync(path.join(out, 'av.js'), fs.readFileSync(av, 'utf8').replace(/'assets\//g, "'../../assets/"));
console.log(`${files.length}개 파일 → ${out}`);
