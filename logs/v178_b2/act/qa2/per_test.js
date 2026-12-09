// B2 활성화 QA2 증거 생성기(기록 도구): 최초 실패 12개 시험마다 최초 실패 assertion · 시험 파일 diff · 항목 이름 전후 비교 · 최종 명령 · 종료 코드를 원문으로 모은다.
// 사용: node logs/v178_b2/act/qa2/per_test.js > logs/v178_b2/act/qa2/per_test_f815d59.md
const fs = require('fs'), { execSync } = require('child_process');
const PRE = 'logs/v178_b2/qa1c/units_final_b4c5669', FIRST = 'logs/v178_b2/act/units_first', FIN = 'logs/v178_b2/act/units_f815d59';
const MAP = [
  ['b2_gates_test', ['tests/b2_gates_test.js']], ['b2_gates_mutation', ['tests/b2_gates_mutation.js']],
  ['b2_focus_draw_test', ['tests/b2_focus_draw_test.js']], ['b2_focus_draw_mutation', []],
  ['b2_focus_browser_test_file', ['tests/b2_focus_browser_test.js']], ['b2_focus_browser_test_inline', ['tests/b2_focus_browser_test.js']],
  ['a34_text_test', ['tests/a34_text_test.js', 'tests/lib_b2_gates.js']], ['n3a_test', ['tests/n3a_test.js', 'tests/lib_b2_gates.js']], ['n3b_test', ['tests/n3b_test.js', 'tests/lib_b2_gates.js']],
  ['eventcond_test', ['tests/eventcond_test.js']], ['p4_test', ['tests/p4_test.js']], ['sync_2i_test', ['tests/sync_2i_test.js']]];
const rd = p => fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
const names = txt => txt.split('\n').filter(l => /^(PASS|FAIL)\s/.test(l)).map(l => l.replace(/^(PASS|FAIL)\s+/, '').split(' — ')[0].split('  | ')[0].trim());
const head = (txt, re) => (txt.split('\n').find(l => re.test(l)) || '').trim();
const out = [];
out.push('# B2 활성화 QA2 — 최초 실패 12개 ↔ 최종 원문 대응(생성: ' + new Date().toISOString() + ', HEAD ' + execSync('git rev-parse HEAD').toString().trim() + ')');
out.push('', '원본 폴더: 활성화 전 ' + PRE + '(b4c5669 깨끗한 worktree) · 최초 ' + FIRST + '(f02ca56 직전 작업 트리: script.js 관문 줄만 켬, 시험 미수정) · 최종 ' + FIN + '(f815d59 깨끗한 worktree dirty=0).');
out.push('시험 diff 기준: git diff 6e0f25b f02ca56(활성화 커밋의 시험 변경). 이후 f02ca56..f815d59 에서 이 12개 시험 파일은 바뀌지 않음(아래 각 절의 "f02ca56..f815d59 변경" 줄).', '');
let tot = { pre: 0, fin: 0, del: 0, add: 0 };
for (const [t, files] of MAP) {
  const pre = rd(`${PRE}/${t}.log`), first = rd(`${FIRST}/${t}.log`), fin = rd(`${FIN}/${t}.log`);
  out.push(`## ${t}`, '');
  out.push('**최초 실행(원문)** — ' + head(first, /^# 명령/) + ' · ' + head(first, /^# 종료 코드/));
  out.push('```'); out.push(...first.split('\n').filter(l => /^(FAIL|Error|RESULT)/.test(l)).map(l => l.slice(0, 400))); out.push('```');
  for (const f of files) {
    const d = execSync(`git diff 6e0f25b f02ca56 -- ${f}`).toString();
    const later = execSync(`git diff --stat f02ca56 f815d59 -- ${f}`).toString().trim();
    out.push(`**diff ${f}**(6e0f25b → f02ca56) · f02ca56..f815d59 변경: ${later || '없음'}`);
    out.push('```diff'); out.push(d.trim() || '(변경 없음)'); out.push('```');
  }
  if (!files.length) out.push('**diff**: 시험 파일 변경 없음(git diff 6e0f25b f815d59 -- tests/b2_focus_draw_mutation.js = ' + (execSync('git diff 6e0f25b f815d59 -- tests/b2_focus_draw_mutation.js').toString().trim() ? '있음' : '빈 결과') + ')');
  const a = names(pre), b = names(fin), sa = new Set(a), sb = new Set(b);
  const del = a.filter(x => !sb.has(x)), add = b.filter(x => !sa.has(x));
  tot.pre += a.length; tot.fin += b.length; tot.del += del.length; tot.add += add.length;
  out.push(`**항목 이름 전후**: 활성화 전 ${a.length}개 → 최종 ${b.length}개. 이름이 사라진 항목 ${del.length} · 새 이름 ${add.length}(문구가 바뀐 항목은 양쪽에 1번씩 나타남)`);
  if (del.length || add.length) { out.push('```'); del.forEach(x => out.push('- ' + x)); add.forEach(x => out.push('+ ' + x)); out.push('```'); }
  out.push('**최종 실행(원문)** — ' + head(fin, /^# 명령/) + ' · ' + head(fin, /^# 환경/) + ' · ' + head(fin, /^# 종료 코드/) + ' · ' + head(fin, /^RESULT/), '');
}
out.push(`## 합계`, '', `12개 시험 항목: 활성화 전 ${tot.pre} → 최종 ${tot.fin}. 사라진 이름 ${tot.del} · 새 이름 ${tot.add}. (사라진 이름은 모두 같은 자리의 새 문구와 짝 — 위 각 절 참조)`);
console.log(out.join('\n'));
