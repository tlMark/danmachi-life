// 명예의 전당 재연 검증기(운영자용). 내보낸 기록을 게임에서 다시 재생해 끝 지문 · 기록 카드가 같은지 보고, 기록마다 결정(verify_ok · remove · name_ok)을 만든다.
// 사용:
//   curl -H "Authorization: Bearer $ADMIN_TOKEN" https://<주소>/api/admin/hf/export > export.json
//   node lt_r2/hall_verify.js export.json                         # 결정만 출력(아무것도 바꾸지 않음)
//   ADMIN_TOKEN=... node lt_r2/hall_verify.js export.json --post https://<주소>   # 결정을 서버에 적용
//   --root <폴더>: 그 게임판 폴더로 재생. 기록의 build 가 폴더의 지문과 다르면 건너뛴다(카드 모양이 판마다 달라 잘못 지울 수 있으므로)
//   --ref origin/main: build 가 다른 기록은 그 줄의 git 기록에서 같은 지문의 게임판을 꺼내 재생한다(lt_r3/build_map.js). 못 찾으면 건너뛴다
//   --out decisions.json: 결정을 파일로만 남긴다 → node lt_r2/hall_verify.js --apply decisions.json --post https://<주소> 로 따로 적용(비밀 토큰을 재생 단계에 주지 않으려고 나눔, .github/workflows/hall-verify.yml)
// 출력에는 공개 번호와 판정만 적는다(시드 · 선택 기록 · 이름은 적지 않음 — 공개 저장소의 작업 기록에 남아도 되게).
const fs = require('fs'), path = require('path'), crypto = require('crypto');

function buildIdOf(root) {   // lt_collect.js buildId 와 같은 계산
  const list = fs.readFileSync(path.join(root, 'lt_collect.js'), 'utf8').match(/files: Object\.freeze\((\[[^\]]*\])\)/);
  const files = JSON.parse(list[1].replace(/'/g, '"'));
  return crypto.createHash('sha256').update(files.map(f => f + '\n' + fs.readFileSync(path.join(root, f), 'utf8')).join('\n\u0000\n')).digest('hex').slice(0, 12);
}
const sorted = v => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v;
const REPLAY_TIMEOUT_MS = 180000;
const withTimeout = (pr, ms) => { let t; return Promise.race([pr, new Promise((_, rej) => { t = setTimeout(() => rej(new Error('timeout')), ms); })]).finally(() => clearTimeout(t)); };
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

async function verifyRecord(browser, lib, row) {   // → { result, actions }
  let rr;
  try { rr = await withTimeout(lib.replay(browser, row.seed, JSON.parse(row.settings), JSON.parse(row.inputs), { probe: () => ({ card: window.HALL.cardOf(S), name: playerName }) }), REPLAY_TIMEOUT_MS); } catch (_) { return { result: 'error', actions: [] }; }   // 실행 오류는 기록 탓이 아닐 수 있어 지우지 않는다
  if (rr.bad) return { result: 'replay_bad:' + rr.bad.why, actions: ['remove'] };
  if (rr.dig.end !== row.end_digest || rr.dig.full !== row.full_digest || rr.dig.rng !== row.rng) return { result: 'digest', actions: ['remove'] };
  if (!rr.probe || !rr.probe.card) return { result: 'error', actions: [] };   // 카드를 읽지 못한 것은 기록 탓이 아닐 수 있다 — 지우지 않는다
  if (!same(rr.probe.card, JSON.parse(row.card))) return { result: 'card', actions: ['remove'] };
  // 이름 칸을 비우고 재생했으므로 playerName 은 게임이 시드로 지은 이름이다. 같으면 사람이 쓴 글이 아니라 확인 없이 공개해도 된다
  return { result: 'ok', actions: row.name != null && row.name_state === 'pending' && row.name === rr.probe.name ? ['verify_ok', 'name_ok'] : ['verify_ok'] };
}

// 결정 적용. list = [{ pid, actions }] → 실패 수. 토큰은 환경 변수로만 받는다
async function applyAll(list, base, token) {
  let failed = 0;
  for (const d of list) for (const action of d.actions) {
    const r = await fetch(new URL('/api/admin/hf/decide', base), { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify({ pid: d.pid, action }) });
    if (!r.ok) { failed++; console.log(`${d.pid}  적용 실패(${r.status})`); break; }   // 앞 결정이 실패하면 같은 기록의 다음 결정(이름 공개)은 보내지 않는다
  }
  return failed;
}
// 확인 전 기록을 모두 재생해 결정을 만든다. opts: { root, ref, browser }
async function verifyAll(records, { root, ref = null, browser }) {
  const make = require('../tests/lib/lt_replay_lib').make, libs = new Map([[buildIdOf(root), make(root, 'file')]]), out = [];
  const todo = records.filter(r => r.verify === 'pending');
  if (ref && todo.some(r => !libs.has(r.build))) {
    const { scanBuilds, materialize } = require('../lt_r3/build_map'), repo = path.join(__dirname, '..'), found = scanBuilds(repo, ref);
    for (const b of new Set(todo.map(r => r.build))) if (!libs.has(b) && found.has(b)) libs.set(b, make(materialize(repo, found.get(b)), 'file'));
  }
  for (const row of todo) {
    const v = libs.has(row.build) ? await verifyRecord(browser, libs.get(row.build), row) : { result: 'skip:build', actions: [] };
    out.push({ pid: row.pid, ...v }); console.log(`${row.pid}  ${v.result}  ${v.actions.join(',') || '-'}`);
  }
  return out;
}

async function main() {
  const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const base = opt('--post'), saved = opt('--apply');
  if (saved) {
    const failed = await applyAll(JSON.parse(fs.readFileSync(saved, 'utf8')), base, process.env.ADMIN_TOKEN);
    console.log(`적용 실패 ${failed}`); process.exit(failed ? 1 : 0);
  }
  const root = path.resolve(opt('--root') || path.join(__dirname, '..')), data = JSON.parse(fs.readFileSync(args[0], 'utf8'));
  const browser = await require('playwright').chromium.launch(), list = await verifyAll(data.records, { root, ref: opt('--ref'), browser }), tally = {};
  await browser.close();
  for (const v of list) tally[v.result] = (tally[v.result] || 0) + 1;
  if (opt('--out')) fs.writeFileSync(opt('--out'), JSON.stringify(list));
  const failed = base ? await applyAll(list, base, process.env.ADMIN_TOKEN) : 0;
  console.log(`판정 ${JSON.stringify(tally)}${base ? ` · 적용 실패 ${failed}` : ' · 적용 안 함'}`);
  process.exit(failed ? 1 : 0);
}
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { buildIdOf, verifyRecord, verifyAll, applyAll };
