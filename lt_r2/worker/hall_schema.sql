-- 명예의 전당 D1 표(설계 D-HALL_OF_FAME_r1 r2). schema.sql 의 표(daily 포함) 위에 더한다. 루카 승인 전에는 실제 D1 에 만들지 않는다.
CREATE TABLE IF NOT EXISTS hall (
  id TEXT PRIMARY KEY,            -- 전송 번호(128비트 hex). 삭제 코드의 앞부분이라 밖에 내보내지 않음
  pid TEXT NOT NULL UNIQUE,       -- 공개 번호: SHA-256('hf:' + id) 앞 16자리
  del_hash TEXT NOT NULL,         -- 삭제 코드 뒷부분의 SHA-256
  day TEXT NOT NULL,              -- 받은 날(UTC YYYY-MM-DD)
  build TEXT NOT NULL, ruleset TEXT NOT NULL, seed INTEGER NOT NULL, seed_mode TEXT NOT NULL,
  settings TEXT NOT NULL, inputs TEXT NOT NULL, end_digest TEXT NOT NULL, full_digest TEXT NOT NULL, rng INTEGER NOT NULL,
  card TEXT NOT NULL,             -- 기록 카드(JSON). 검증기가 재연한 생애의 카드와 같을 때만 공개
  name TEXT, name_state TEXT NOT NULL,   -- none · pending · ok (ok 일 때만 공개)
  age INTEGER NOT NULL, max_level INTEGER NOT NULL, deep INTEGER NOT NULL, feats INTEGER NOT NULL, hero INTEGER NOT NULL, lv2_age INTEGER, no_talent INTEGER NOT NULL,
  verify TEXT NOT NULL DEFAULT 'pending',   -- pending · ok (실패한 기록은 지움)
  hidden INTEGER NOT NULL DEFAULT 0, reviewed INTEGER NOT NULL DEFAULT 0,   -- 신고로 숨김 · 운영자가 확인함
  UNIQUE (ruleset, seed, full_digest)       -- 같은 생애는 한 번만
);
CREATE TABLE IF NOT EXISTS hall_reports (pid TEXT NOT NULL, reason TEXT NOT NULL, day TEXT NOT NULL);   -- 누가 신고했는지는 남기지 않음
CREATE INDEX IF NOT EXISTS hall_public ON hall (verify, hidden, ruleset);
CREATE INDEX IF NOT EXISTS hall_reports_pid ON hall_reports (pid);
