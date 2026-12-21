-- LT-R2 실제 플레이 기록(익명) D1 표. 설계 D-LT_REAL_PLAY_LIFE_TABLE §6.2 · §8.3a 를 구현에 맞춘 판.
-- 개인 식별 정보 없음: IP · User-Agent · 이름 · 시각(초) 저장 안 함. 받은 날(UTC 날짜)만.
CREATE TABLE IF NOT EXISTS lives (
  id TEXT PRIMARY KEY,            -- 전송 번호(128비트 hex, 브라우저 crypto). 생애마다 새로
  del_hash TEXT NOT NULL,         -- 삭제 코드의 SHA-256(hex). 삭제 코드 원문은 저장하지 않음
  day TEXT NOT NULL,              -- 받은 날(UTC YYYY-MM-DD)
  v INTEGER NOT NULL, build TEXT NOT NULL, ruleset TEXT NOT NULL,
  seed INTEGER NOT NULL, seed_mode TEXT NOT NULL,
  settings TEXT NOT NULL,         -- 시작 설정(JSON)
  inputs TEXT NOT NULL,           -- 입력 기록(JSON, 재연 계약 v4)
  end_digest TEXT NOT NULL, full_digest TEXT NOT NULL, rng INTEGER NOT NULL,
  race TEXT, sex TEXT, grp TEXT, kind TEXT, cat TEXT, place TEXT,
  age INTEGER, phase INTEGER, max_level INTEGER, career INTEGER, deep INTEGER, ev_id TEXT,
  verify TEXT NOT NULL DEFAULT 'pending', verified_day TEXT,
  UNIQUE (ruleset, seed)          -- 같은 규칙 · 같은 시드는 1건만(설계 LT-5)
);
CREATE TABLE IF NOT EXISTS tombstones (   -- 삭제된 전송 번호의 SHA-256(hex)만(같은 번호 재전송 막기 · 스냅숏에서 빼기). 원본 번호는 저장하지 않음(§8.3a)
  id_hash TEXT PRIMARY KEY, day TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS daily (         -- 하루 접수 상한(무료 한도 보호)
  day TEXT PRIMARY KEY, n INTEGER NOT NULL
);
