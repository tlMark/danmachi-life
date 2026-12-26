// 명예의 전당 재연 검증기(운영자용). 내보낸 기록을 게임에서 다시 재생해 끝 지문 · 기록 카드가 같은지 보고, 기록마다 결정(verify_ok · remove · name_ok)을 만든다.
// 사용:
//   curl -H "Authorization: Bearer $ADMIN_TOKEN" https://<주소>/api/admin/hf/export > export.json
//   node lt_r2/hall_verify.js export.json                         # 결정만 출력(아무것도 바꾸지 않음)
//   ADMIN_TOKEN=... node lt_r2/hall_verify.js export.json --post https://<주소>   # 결정을 서버에 적용
//   --root <폴더>: 그 게임판 폴더로 재생. 기록의 build 가 폴더의 지문과 다르면 건너뛴다(카드 모양이 판마다 달라 잘못 지울 수 있으므로)
// 출력에는 공개 번호와 판정만 적는다(시드 · 선택 기록 · 이름은 적지 않음 — 공개 저장소의 작업 기록에 남아도 되게).
const fs = require('fs'), path = require('path'), crypto = require('crypto');

function buildIdOf(root) {   // lt_collect.js buildId 와 같은 계산
  const list = fs.readFileSync(path.join(root, 'lt_collect.js'), 'utf8').match(/files: Object\.freeze\((\[[^\]]*\])\)/);
  const files = JSON.parse(list[1].replace(/'/g, '"'));
  return crypto.createHash('sha256').update(files.map(f => f + '\n' + fs.readFileSync(path.join(root, f), 'utf8')).join('\n\u0000\n')).digest('hex').slice(0, 12);
}
const sorted = v => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v;
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

async function verifyRecord(browser, lib, row) {   // → { result, actions }
  let rr;
  try { rr = await lib.replay(browser, row.seed, JSON.parse(row.settings), JSON.parse(row.inputs), { probe: () => ({ card: window.HALL.cardOf(S), name: playerName }) }); } catch (_) { return { result: 'error', actions: [] }; }   // 실행 오류는 기록 탓이 아닐 수 있어 지우지 않는다
  if (rr.bad) return { result: 'replay_bad:' + rr.bad.why, actions: ['remove'] };
  if (rr.dig.end !== row.end_digest || rr.dig.full !== row.full_digest || rr.dig.rng !== row.rng) return { result: 'digest', actions: ['remove'] };
  if (!rr.probe || !rr.probe.card) return { result: 'error', actions: [] };   // 카드를 읽지 못한 것은 기록 탓이 아닐 수 있다 — 지우지 않는다
  if (!same(rr.probe.card, JSON.parse(row.card))) return { result: 'card', actions: ['remove'] };
  // 이름 칸을 비우고 재생했으므로 playerName 은 게임이 시드로 지은 이름이다. 같으면 사람이 쓴 글이 아니라 확인 없이 공개해도 된다
  return { result: 'ok', actions: row.name != null && row.name_state === 'pending' && row.name === rr.probe.name ? ['verify_ok', 'name_ok'] : ['verify_ok'] };
}

async function main() {
  const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const root = path.resolve(opt('--root') || path.join(__dirname, '..')), base = opt('--post');
  const data = JSON.parse(fs.readFileSync(args[0], 'utf8')), build = buildIdOf(root);
  const lib = require('../tests/lib/lt_replay_lib').make(root, 'file'), browser = await require('playwright').chromium.launch();
  const tally = {}; let failed = 0;
  for (const row of data.records) {
    if (row.verify !== 'pending') continue;
    const v = row.build !== build ? { result: 'skip:build', actions: [] } : await verifyRecord(browser, lib, row);
    tally[v.result] = (tally[v.result] || 0) + 1; console.log(`${row.pid}  ${v.result}  ${v.actions.join(',') || '-'}`);
    if (base) for (const action of v.actions) {
      const r = await fetch(new URL('/api/admin/hf/decide', base), { method: 'POST', headers: { authorization: 'Bearer ' + process.env.ADMIN_TOKEN, 'content-type': 'application/json' }, body: JSON.stringify({ pid: row.pid, action }) });
      if (!r.ok) { failed++; console.log(`${row.pid}  적용 실패(${r.status})`); }
    }
  }
  await browser.close();
  console.log(`게임판 ${build} · 판정 ${JSON.stringify(tally)}${base ? ` · 적용 실패 ${failed}` : ' · 적용 안 함'}`);
  process.exit(failed ? 1 : 0);
}
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { buildIdOf, verifyRecord };
