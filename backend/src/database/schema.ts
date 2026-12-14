export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('ADMIN','SALES'))
);

CREATE TABLE IF NOT EXISTS entities (
  id      TEXT PRIMARY KEY,
  name    TEXT NOT NULL,
  type    TEXT NOT NULL,
  segment TEXT NOT NULL CHECK (segment IN ('B2G','B2B')),
  region  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activities (
  id          TEXT PRIMARY KEY,
  entity_id   TEXT REFERENCES entities(id),
  entity_name TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  segment     TEXT NOT NULL CHECK (segment IN ('B2G','B2B')),
  region      TEXT NOT NULL,
  visit_date  TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('NOT_VISITED','VISITED')),
  sales_id    TEXT NOT NULL REFERENCES users(id),
  visited_at  TEXT,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_activities_visit_date ON activities(visit_date);
CREATE INDEX IF NOT EXISTS idx_activities_filter ON activities(segment, status);
CREATE INDEX IF NOT EXISTS idx_activities_sales ON activities(sales_id);
`;
