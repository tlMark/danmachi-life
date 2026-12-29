// 48k 로그에서 digest10 형식(json · run.log)을 뽑는다. 정규식 · 항목 순서는 logs/v178_f1/tools/digest10.js 와 같다. 사용: node derive_digest10.js <48k 폴더> <출력 폴더>
const fs = require('fs'), path = require('path'); const [, , D, O] = process.argv;
const cfg = [['physical','777'],['physical','314159'],['physical','8675309'],['physical','20261104'],['calendar','20261104'],['newborn_parent_familia','20261104'],['off','777'],['off','314159'],['off','8675309'],['off','20261104']];
const lines = [], res = cfg.map(([mode, seed]) => { const so = fs.readFileSync(path.join(D, `tr_${mode}_${seed}.log`), 'utf8'), g = re => { const m = so.match(re); return m ? m[1] : null; };
  const r = { key: mode + '/' + seed, exit: Number(g(/^exit=(\d+)$/m)), lifeDigest: g(/^lifeDigest:\s*(\d+)/m), rngCallDigest: g(/rngCallDigest[":\s]*(\d+)/), completed: g(/^completed:\s*(\d+)/m), allInv: g(/^allInvariantsPassed:\s*(true|false)/m), exc: g(/^runtimeExceptions:\s*(\d+)/m), vsRef: 'n/a' };
  lines.push(`n/a  ${r.key}: lifeDigest=${r.lifeDigest} rng=${r.rngCallDigest} exit=${r.exit} completed=${r.completed} inv=${r.allInv} exc=${r.exc}`); return r; });
fs.writeFileSync(path.join(O, 'digest10.json'), JSON.stringify(res, null, 1)); fs.writeFileSync(path.join(O, 'digest10_run.log'), lines.join('\n') + '\n'); console.log(lines.join('\n'));
