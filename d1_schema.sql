-- =============================================================
-- Mini Bank (School coins) — Cloudflare D1 schema (SQLite)
-- Student: Alim Talasbekov
--
-- Run once:
--   local:  npx wrangler d1 execute mini-bank --local  --file=d1_schema.sql
--   remote: npx wrangler d1 execute mini-bank --remote --file=d1_schema.sql
-- or Cloudflare → Storage & Databases → D1 → mini-bank → Console → paste → Execute.
-- Safe to run again: tables are created only if missing.
-- =============================================================

-- ---------- Users and sessions (sign up / log in) ----------

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 40),
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,              -- PBKDF2-SHA-256, never the password itself
  salt          TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- The browser keeps a random token in an HttpOnly cookie; only its SHA-256 is stored here.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);

-- ---------- Bank ----------

CREATE TABLE IF NOT EXISTS accounts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  owner         TEXT    NOT NULL CHECK (length(trim(owner)) BETWEEN 2 AND 40),
  type          TEXT    NOT NULL DEFAULT 'checking' CHECK (type IN ('checking', 'savings')),
  balance       INTEGER NOT NULL DEFAULT 0 CHECK (balance >= -100),   -- overdraft floor: -100
  interest_rate REAL    NOT NULL DEFAULT 0 CHECK (interest_rate BETWEEN 0 AND 1),
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS accounts_user_idx ON accounts (user_id, id);

-- History: one row per step, with the balance AFTER the step.
CREATE TABLE IF NOT EXISTS transactions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id    INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  kind          TEXT    NOT NULL CHECK (kind IN ('open', 'deposit', 'withdraw', 'interest')),
  amount        INTEGER NOT NULL CHECK (amount >= 0),
  fee           INTEGER NOT NULL DEFAULT 0 CHECK (fee >= 0),
  balance_after INTEGER NOT NULL CHECK (balance_after >= -100),
  counterparty_number TEXT,                 -- transfers: the other account ("MB 00 0000 0018")
  counterparty_owner  TEXT,                 -- transfers: who sent / who received
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS transactions_account_idx ON transactions (account_id, id);
