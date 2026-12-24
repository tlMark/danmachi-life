// B2-1 #8 자동 진행 성찰 변이 시험: 게임 사본(임시 폴더)의 B2-1 코드에 결함을 하나씩 넣고 b2_reflect_test 가 실패하는지 본다. 판정기는 w2_luck_mutation 과 같다(2026-12-07 ChatGPT 지적 반영판). 디스크의 게임 파일은 바꾸지 않는다.
// 사용: node tests/b2_reflect_mutation.js — 모든 변이가 '잡힘'(기대한 B2R 항목 실패, 예외 · 타임아웃 없음)이면 종료 코드 0.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const MUT = [
  ['BRM1 자동 꺼짐 확인 빠짐(자동 아닐 때도 표시)', 'b2_reflect_test', 'script.js', "const auto = $('auto'); if (!auto || !auto.checked) return null;\n        if (reflectionOff()) return null;\n        const p = reflectionPointAt(S.age);\n        if (!p) return null;\n        if (b2AutoReflectSeen", "const auto = $('auto');\n        if (reflectionOff()) return null;\n        const p = reflectionPointAt(S.age);\n        if (!p) return null;\n        if (b2AutoReflectSeen", ['B2R-4c']],
  ['BRM2 사람이 연 생애 확인 빠짐(하네스에서도 표시)', 'b2_reflect_test', 'script.js', "if (!S || reflectionUiLifeGen !== lifeGen || lifeGen === 0) return null;\n        const auto = $('auto'); if (!auto", "if (!S) return null;\n        const auto = $('auto'); if (!auto", ['B2R-4b']],
  ['BRM3 성찰 끄기 무시', 'b2_reflect_test', 'script.js', "if (!auto || !auto.checked) return null;\n        if (reflectionOff()) return null;", "if (!auto || !auto.checked) return null;", ['B2R-4a']],
  ['BRM4 같은 지점 중복 표시', 'b2_reflect_test', 'script.js', "        b2AutoReflectSeen.ids.add(p.id);\n", "", ['B2R-4d']],
  ['BRM5 S.reflections 에 기록(결과 · 상태 변경)', 'b2_reflect_test', 'script.js', "        $('log').appendChild(box);\n        return true;\n    } catch (_) { return false; }\n}", "        $('log').appendChild(box); addReflection(p, null);\n        return true;\n    } catch (_) { return false; }\n}", ['B2R-2a', 'B2R-3a', 'B2R-4d']],
  ['BRM6 say 로 남김(logHistory 기록)', 'b2_reflect_test', 'script.js', "        $('log').appendChild(box);\n        return true;\n    } catch (_) { return false; }\n}", "        $('log').appendChild(box); say('자동 진행 중이라 멈추지 않음', 'note');\n        return true;\n    } catch (_) { return false; }\n}", ['B2R-2d', 'B2R-3a']],
  ['BRM7 연결 줄 빠짐', 'b2_reflect_test', 'script.js', " else b2AutoReflectionMark();", "", ['B2R-1a', 'B2R-2b', 'B2R-3a']],
  ['BRM8 표시 판정이 난수 사용', 'b2_reflect_test', 'script.js', "        const p = reflectionPointAt(S.age);\n        if (!p) return null;\n        if (b2AutoReflectSeen", "        const p = Math.random() < 2 ? reflectionPointAt(S.age) : null;\n        if (!p) return null;\n        if (b2AutoReflectSeen", ['B2R-1b', 'B2R-3a', 'B2R-4d']],
];
const FILES = ['index.html', 'style.css', 'data.js', 'events.js', 'script.js', 'core', ...require('./lib_lt_r2_approved.js').LT_FILES.filter(x => require('fs').existsSync(require('path').join(__dirname, '..', x)))];   // 2026-12-21 LT-R2 새 파일도 사본에
// 2026-12-07 W-2 ChatGPT 1차 수정 3: 종료 코드만 보지 않는다. '잡힘'은 다음을 모두 만족할 때만이다.
//   ① 시험 프로세스가 정상 종료(타임아웃 · 신호 · spawn 오류 없음) · 종료 코드 정확히 1
//   ② 마지막 RESULT 줄이 'RESULT: FAIL n/m (<시험 이름>)' 형식
//   ③ 예외로 끝난 시험 블록 없음('— 예외' 줄 없음)
//   ④ 그 변이에서 기대한 항목(expect 목록) 중 하나 이상이 FAIL
// ①~③ 위반은 '오류'(시험 실행 자체의 문제), ④만 어긋나면 '놓침(기대 밖 항목만 실패)'으로 따로 센다. 둘 다 이 시험의 실패다.
function judge([name, test, file, from, to, expect]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b2rmut-'));
  for (const f of FILES) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const p = path.join(dir, file), src = fs.readFileSync(p, 'utf8'), n = src.split(from).length - 1;
  if (n !== 1) { fs.rmSync(dir, { recursive: true, force: true }); return { verdict: '오류', line: `${name}: 오류 — 치환 대상 ${n}회` }; }
  fs.writeFileSync(p, src.replace(from, () => to));
  const r = spawnSync(process.execPath, [path.join(__dirname, test + '.js')], { env: { ...process.env, F1_GAME_ROOT: dir }, encoding: 'utf8', timeout: 900000 });
  const outText = String(r.stdout || ''), lines = outText.split('\n').filter(Boolean);
  const last = lines.length ? lines[lines.length - 1] : '';
  const resOk = new RegExp('^RESULT: FAIL \\d+/\\d+ \\(' + test + '\\)$').test(last);
  const fails = lines.filter(l => l.startsWith('FAIL ')).map(l => l.slice(5).split(/[\s—]/)[0]);
  const exc = lines.some(l => l.startsWith('FAIL ') && / — 예외 /.test(l));
  const hit = expect.filter(id => fails.includes(id));
  let verdict, why = '';
  if (r.error || r.signal || r.status === null) { verdict = '오류'; why = `프로세스 이상(${r.error ? r.error.code || r.error.message : 'signal ' + r.signal})`; }
  else if (r.status !== 1) { verdict = '오류'; why = `종료 코드 ${r.status}`; }
  else if (!resOk) { verdict = '오류'; why = `마지막 RESULT 형식 아님: ${last.slice(0, 80)}`; }
  else if (exc) { verdict = '오류'; why = '예외로 끝난 시험 블록 있음'; }
  else if (!hit.length) { verdict = '놓침'; why = `기대 항목 ${expect.join('·')} 통과, 실패 = ${fails.join('·') || '-'}`; }
  else verdict = '잡힘';
  const line = `${name}: ${verdict} — ${last} · 기대 ${expect.join('·')} · 실패한 기대 항목 ${hit.join('·') || '-'} · 종료 코드 ${r.status}${why ? ' · ' + why : ''}`;
  fs.rmSync(dir, { recursive: true, force: true });
  return { verdict, line };
}
let caught = 0, errors = 0;
for (const m of MUT) { const { verdict, line } = judge(m); if (verdict === '잡힘') caught++; else if (verdict === '오류') errors++; console.log(`${verdict === '잡힘' ? 'PASS' : 'FAIL'} ${line}`); }
// 판정기 자체 확인(대조 변이, 합계에 넣지 않음): 불러올 때 예외를 던지면 '잡힘'이 아니라 '오류'여야 한다.
const control = judge(['CTRL 불러올 때 예외(판정기 확인용)', 'b2_reflect_test', 'script.js', 'let b2AutoReflectSeen = null;', "let b2AutoReflectSeen = null; throw new Error('CTRL');", ['B2R-1a']]);
const controlOk = control.verdict === '오류';
console.log(`${controlOk ? 'PASS' : 'FAIL'} 판정기 대조 — ${control.line} (기대: 오류)`);

const allOk = caught === MUT.length && controlOk;
console.log(`RESULT: ${allOk ? 'PASS' : 'FAIL'} ${caught}/${MUT.length} (b2_reflect_mutation) 오류 ${errors} · 판정기 대조 ${controlOk ? '통과' : '실패'}`);
process.exitCode = allOk ? 0 : 1;
