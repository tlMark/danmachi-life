// PT3-E 측정 분석: node analyze.js <끈 판 life.json> <켠 판 life.json>. 읽기 전용.
const fs = require('fs'); const rd = f => { const j = JSON.parse(fs.readFileSync(f)); return Array.isArray(j) ? j : j.lives || Object.values(j); };
const [A, B] = process.argv.slice(2).map(rd); const cnt = (L, f) => L.reduce((o, x) => { const k = f(x); o[k] = (o[k] || 0) + 1; return o; }, {}); const med = a => { a = a.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; };
const show = (n, v) => console.log(n + ': ' + JSON.stringify(v));
const sum = L => ({ n: L.length, 수명중앙: med(L.map(x => x.age0)), 팔나: L.filter(x => x.falna === 'active' || x.falna === true || x.falna).length, 소속이력: L.filter(x => x.fam).length });
show('키', Object.keys(B[0])); show('끔', sum(A)); show('켬', sum(B));
const E = B.filter(x => x.ac); show('입학 생애', E.length);
show('클래스', cnt(E, x => x.ac.classId)); show('학과', cnt(E, x => x.ac.dept)); show('진로', cnt(E, x => x.ac.path)); show('스카우트 예고', cnt(E, x => x.ac.scout));
show('출신', cnt(E, x => x.origin)); show('재능별 학과', cnt(E, x => x.talent + '>' + x.ac.dept)); show('재학 중 최고 레벨', cnt(E, x => x.lv18));
show('졸업 전 사망(leftAt 없음)', E.filter(x => x.ac.leftAt == null && x.ac.path == null).map(x => [x.age0, x.cause0]));
show('학구 출신 사망 원인', cnt(E, x => x.cause0.slice(0, 24))); show('학구 출신 요약', sum(E));
