// 묶음 1 ChatGPT 1차 검수 수정 확인 1: 승인값 되돌림 도우미(tests/lib_b1_approved.js)의 동작 확인(분석 도구, p1_verify 미등록, 게임 · 시험 코드 불변).
// 확인: ① 승인된 5개 경로만 바뀐다 ② 승인값과 정확히 같을 때만 되돌린다 ③ 그 밖 문구 · 조건 · 선택지 · 효과가 바뀌면 되돌린 결과가 기준과 달라져 비교 시험이 실패한다 ④ 원본 EVENTS · 전역 S 를 바꾸지 않는다.
// 사용: node logs/v178_b1/tools/b1_helper_check.js [게임 폴더] — 실패 1건 이상이면 종료 코드 1.
const path = require('path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../../..'));
process.env.F1_GAME_ROOT = root;
const { makeCtx } = require(path.join(root, 'tests/lib_f1_ctx.js'));
const { b1Ok, stripB1 } = require(path.join(root, 'tests/lib_b1_approved.js'));
const J = v => JSON.stringify(v); let fail = 0, total = 0;
const check = (n, c, d) => { total++; if (!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (!c && d !== undefined ? ' — ' + J(d) : '')); };
const T = makeCtx(); T.G('startLife()');
const live = T.G('EVENTS'), S0 = J(T.S()), E0 = J(live);
const EV = JSON.parse(E0);
// 경로 단위 차이 목록
function diffPaths(a, b, p = '', out = []) {
  if (J(a) === J(b)) return out;
  if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffPaths(a[k], b[k], p + '/' + k, out);
    return out;
  }
  out.push(p); return out;
}
const idx = id => EV.findIndex(e => e.id === id);
const cc = idx('career_choice'), ccc = EV[cc].choices.findIndex(c => c.fx && c.fx.recruit && 'okTextNoDungeon' in c.fx.recruit);
const EXPECT = [`/${idx('join')}/choices/1/label`, `/${idx('join_hard')}/choices/1/label`, `/${idx('buy_pyonkichi')}/text`, `/${idx('parent_wellbeing')}/text`, `/${cc}/choices/${ccc}/fx/recruit/okTextNoDungeon`].sort();
check('H1 승인값 그대로면 b1Ok = true', b1Ok(EV));
const st = stripB1(EV);
check('H2 되돌림으로 바뀐 경로가 정확히 승인 5개', J(diffPaths(EV, st).sort()) === J(EXPECT), diffPaths(EV, st));
check('H3 원본 EVENTS(게임 안 객체) 불변 · 입력 사본 불변', J(T.G('EVENTS')) === E0 && J(EV) === E0);
check('H4 전역 S 불변', J(T.S()) === S0);
// 승인값이 한 글자라도 다르면 되돌리지 않는다(입력과 같은 깊은 복사를 돌려줌 → 기준 비교에서 그대로 차이가 남음)
const mutApproved = [['join', e => { e.choices[1].label += '!'; }], ['join_hard', e => { e.choices[1].label = '다른 문구'; }], ['buy_pyonkichi', e => { e.text = e.text.slice(1); }],
  ['parent_wellbeing', e => { e.text += ' '; }], ['career_choice', e => { e.choices[ccc].fx.recruit.okTextNoDungeon = '바뀐 문구'; }], ['career_choice', e => { e.choices[ccc].fx.recruit.okText = '바뀐 던전 문구'; }]];
mutApproved.forEach(([id, f], i) => { const m = JSON.parse(E0); f(m[idx(id)]); const r = stripB1(m);
  check(`H5.${i + 1} 승인 경로 값이 다르면(${id}) b1Ok=false · 되돌림 0(결과 = 입력)`, !b1Ok(m) && J(r) === J(m)); });
// 승인 경로 밖이 바뀌면 되돌린 결과가 "승인값 되돌림만 한 정상 결과"와 달라진다 → 기준 비교 단언이 실패한다
const ref = J(stripB1(JSON.parse(E0)));
const mutOther = [['다른 사건 문구', m => { m[idx('tavern')].text += '.'; }], ['같은 사건의 다른 선택지 문구', m => { m[idx('join_hard')].choices[0].label += '.'; }],
  ['조건', m => { m[idx('parent_wellbeing')].cond.age = [13, 80]; }], ['선택지 수', m => { m[idx('buy_pyonkichi')].choices.pop(); }],
  ['효과', m => { m[idx('join_hard')].choices[1].fx.valis = 601; }], ['확률', m => { const c = m.find(e => e.choices.some(x => x.chance)); c.choices.find(x => x.chance).chance.p += 0.01; }],
  ['합격 문구 경로의 다른 키', m => { m[cc].choices[ccc].fx.recruit.failText += '.'; }], ['사건 가중치', m => { m[idx('join')].w += 1; }]];
mutOther.forEach(([n, f], i) => { const m = JSON.parse(E0); f(m); const r = stripB1(m);
  check(`H6.${i + 1} 승인 경로 밖 변경(${n}) → 되돌린 결과가 정상 결과와 다름(비교 실패)`, J(r) !== ref); });
console.log(`RESULT: ${fail ? 'FAIL' : 'PASS'} ${total - fail}/${total} (b1_helper_check, root=${root})`);
process.exitCode = fail ? 1 : 0;
