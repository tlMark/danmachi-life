// lt-snapshot 워크플로 규칙판 입력 검사(2026-12-24 ChatGPT LT-R3/R4 1차 차단 1).
// 입력은 셸에 끼워 넣지 않고 환경 변수 LT_RULESET_IN 으로만 받는다(명령 줄 인자 · 셸 확장 없음).
// 허용: 빈 값(→ lt_collect.js 의 ruleset) 또는 형식 ^[0-9a-f]{7,40}$ 이면서 허용 목록(lt_collect.js ruleset ∪ wrangler.jsonc ACCEPT_RULESETS)에 있는 값.
// 통과하면 표준 출력에 그 값 한 줄만, GITHUB_OUTPUT 이 있으면 rs=<값> 을 쓴다. 거부하면 입력 원문은 찍지 않고(로그 주입 방지) 길이만 알린 뒤 exit 1.
'use strict';
const fs = require('fs'), path = require('path');
const RS_RE = /^[0-9a-f]{7,40}$/;
function allowedRulesets(root) {
  const out = new Set();
  const lc = fs.readFileSync(path.join(root, 'lt_collect.js'), 'utf8'); const m = /ruleset: '([0-9a-f]{7,40})'/.exec(lc); if (m) out.add(m[1]);
  try { const w = fs.readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8'); const a = /"ACCEPT_RULESETS"\s*:\s*"([^"]*)"/.exec(w); if (a) a[1].split(',').map(x => x.trim()).filter(x => RS_RE.test(x)).forEach(x => out.add(x)); } catch (_) {}
  return { list: [...out], def: m ? m[1] : null };
}
function checkRuleset(input, root) {
  const { list, def } = allowedRulesets(root);
  const v = input == null ? '' : String(input);
  if (v === '') return def ? { ok: true, rs: def } : { ok: false, why: 'no_default' };
  if (!RS_RE.test(v)) return { ok: false, why: 'format' };
  if (!list.includes(v)) return { ok: false, why: 'not_allowed' };
  return { ok: true, rs: v };
}
module.exports = { checkRuleset, allowedRulesets, RS_RE };
if (require.main === module) {
  const r = checkRuleset(process.env.LT_RULESET_IN, process.env.LT_ROOT || path.join(__dirname, '..'));
  if (!r.ok) { console.error('규칙판 입력 거부(' + r.why + ', 길이 ' + String(process.env.LT_RULESET_IN || '').length + ')'); process.exit(1); }
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'rs=' + r.rs + '\n');
  console.log(r.rs);
}
