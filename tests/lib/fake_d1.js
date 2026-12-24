// 시험용 D1 흉내(Mock D1): node:sqlite(DatabaseSync) 위에 D1 의 prepare · bind · first · run · all · batch 만 맞춘다.
// 실제 Cloudflare D1 이 아니다 — 보고서에는 'Mock D1(node:sqlite)'로 적는다. SQL 문법(SQLite) 자체는 D1 과 같은 엔진.
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
function fakeD1(schemaPath) {
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(schemaPath, 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => { const r = db.prepare(sql).get(...args); return r === undefined ? null : { ...r }; },
    run: async () => { const r = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(r.changes) } }; },
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    _exec: () => db.prepare(sql).run(...args),
  });
  return {
    prepare: sql => stmt(sql),
    batch: async list => { db.exec('BEGIN'); try { for (const s of list) s._exec(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } return list.map(() => ({ success: true })); },
    _raw: db,
  };
}
module.exports = { fakeD1 };
