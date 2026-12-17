// =============================================================
// api.js — the server of Mini Bank (Cloudflare Worker + D1).
// Every request to /api/... comes here from worker.js.
//
//   env.DB = the Cloudflare D1 database (binding "DB" in wrangler.jsonc)
//
//   GET  /api/health                      is the database ready?
//   POST /api/auth/register               sign up { name, email, password } and log in
//   POST /api/auth/login                  log in  { email, password }
//   POST /api/auth/logout                 log out
//   GET  /api/auth/me                     who is logged in?
//   GET  /api/accounts                    my bank accounts with their history
//   POST /api/accounts                    open an account { owner, type, initialBalance }
//   POST /api/accounts/:id/operations     { action: deposit | withdraw | interest, amount }
//   GET  /api/accounts/lookup?number=...  whose account is this number? (for transfers)
//   POST /api/transfers                   { fromId, toNumber, amount } to my or somebody's account
//
// The bank rules are checked HERE with the same logic.js the page uses,
// so nobody can skip them by calling the API directly.
// =============================================================

import "./logic.js"; // sets globalThis.BankLogic

const { BankError, createAccount, openAccount, validateOwner, formatAccountNumber, parseAccountNumber } = globalThis.BankLogic;

const SESSION_DAYS = 30;
const PBKDF2_ITERATIONS = 100000; // the maximum Cloudflare Workers allow
const MAX_ACCOUNTS_PER_USER = 20;
const COOKIE = "mb_session";

export async function handleApi(request, env, route) {
  if (!env.DB) return json({ error: "The D1 database is not connected (binding DB is missing).", code: "NO_DB", key: "noDb" }, 503);

  const method = request.method;

  // Writes must be JSON: a plain HTML form from another site cannot send that (CSRF protection).
  if (method !== "GET" && !(request.headers.get("Content-Type") || "").includes("application/json")) {
    return json({ error: "Send the data as JSON.", code: "BAD_REQUEST", key: "sendJson" }, 415);
  }

  try {
    if (method === "GET" && route === "health") return await health(env);

    if (method === "POST" && route === "auth/register") return await register(env, await readBody(request));
    if (method === "POST" && route === "auth/login") return await login(env, await readBody(request));
    if (method === "POST" && route === "auth/logout") return await logout(env, request);
    if (method === "GET" && route === "auth/me") {
      const user = await currentUser(env, request);
      return user ? json({ user }) : json({ error: "Please log in.", code: "AUTH", key: "authRequired" }, 401);
    }

    // Everything below needs a logged-in user.
    const user = await currentUser(env, request);
    if (!user) return json({ error: "Please log in.", code: "AUTH", key: "authRequired" }, 401);

    await ensureSchema(env);
    if (method === "GET" && route === "accounts") return await listAccounts(env, user);
    if (method === "GET" && route === "accounts/lookup") return await lookup(env, user, new URL(request.url).searchParams.get("number"));
    if (method === "POST" && route === "transfers") return await transfer(env, user, await readBody(request));
    if (method === "POST" && route === "accounts") return await addAccount(env, user, await readBody(request));
    const op = route.match(/^accounts\/(\d+)\/operations$/);
    if (method === "POST" && op) return await operate(env, user, Number(op[1]), await readBody(request));

    return json({ error: "Not found.", code: "NOT_FOUND", key: "notFound" }, 404);
  } catch (err) {
    if (err instanceof BankError) return json({ error: err.message, code: err.code, key: err.key, params: err.params }, 400);
    const msg = String((err && err.message) || err);
    if (/no such table/i.test(msg)) {
      return json({ error: "The database tables are missing: run d1_schema.sql (see README).", code: "NO_TABLES", key: "noTables" }, 503);
    }
    if (/malformed JSON/i.test(msg)) {
      // A guard in a transfer batch stopped it: everything was rolled back.
      return json({ error: "This account was changed somewhere else. The latest data is loaded — please try again.", code: "CONFLICT", key: "conflict" }, 409);
    }
    if (/CHECK constraint/i.test(msg)) {
      return json({ error: "The database refused this value (balance cannot go below −100).", code: "CHECK", key: "checkFailed" }, 400);
    }
    console.error(err); // visible in: npx wrangler tail, or Cloudflare → Workers → Logs
    return json({ error: "Server error. Please try again.", code: "SERVER", key: "serverError" }, 500);
  }
}

// =============================================================
// Helpers
// =============================================================

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
  });
}

async function readBody(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? body : {};
  } catch {
    return {};
  }
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, "0")).join("");
}

function randomHex(bytes) {
  return toHex(crypto.getRandomValues(new Uint8Array(bytes)));
}

async function sha256(text) {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

// PBKDF2-SHA-256 of the password with a random salt.
async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: PBKDF2_ITERATIONS },
    key,
    256
  );
  return toHex(bits);
}

// Compares two strings in constant time (no early exit).
function sameText(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const isEmail = (text) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) && text.length <= 120;

function cleanEmail(value) {
  return String(value || "").trim().toLowerCase();
}

// Databases made with an older d1_schema.sql get the transfer columns added once.
let schemaReady = null;
function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = (async () => {
      const { results } = await env.DB.prepare("PRAGMA table_info(transactions)").all();
      const names = new Set(results.map((c) => c.name));
      for (const col of ["counterparty_number", "counterparty_owner"]) {
        if (!names.has(col)) await env.DB.prepare(`ALTER TABLE transactions ADD COLUMN ${col} TEXT`).run();
      }
    })().catch((err) => {
      schemaReady = null; // try again on the next request
      throw err;
    });
  }
  return schemaReady;
}

// "Alim Talasbekov" → "Alim T." — enough to check the receiver, not the full name.
function maskOwner(owner) {
  const parts = String(owner).trim().split(/\s+/);
  if (parts.length < 2) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

// =============================================================
// Health
// =============================================================

async function health(env) {
  await env.DB.prepare("SELECT 1 FROM users LIMIT 1").all();
  await env.DB.prepare("SELECT 1 FROM accounts LIMIT 1").all();
  return json({ ok: true });
}

// =============================================================
// Auth
// =============================================================

function sessionCookie(token, maxAge) {
  return `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

function readToken(request) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`));
  return match ? match[1] : null;
}

async function startSession(env, userId) {
  const token = randomHex(32);
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(new Date().toISOString()), // tidy up
    env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").bind(await sha256(token), userId, expires),
  ]);
  return sessionCookie(token, SESSION_DAYS * 86400);
}

async function currentUser(env, request) {
  const token = readToken(request);
  if (!token) return null;
  return await env.DB.prepare(
    `SELECT u.id, u.name, u.email
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > ?`
  ).bind(await sha256(token), new Date().toISOString()).first();
}

async function register(env, body) {
  const name = validateOwner(body.name);
  if (!name.ok) {
    const key = name.key === "ownerLong" ? "nameLong" : "nameShort";
    return json({ error: name.error.replace("Owner name", "Name"), code: "INVALID_NAME", key, params: name.params, field: "name" }, 400);
  }
  const email = cleanEmail(body.email);
  if (!isEmail(email)) return json({ error: "Enter a valid email.", code: "INVALID_EMAIL", key: "invalidEmail", field: "email" }, 400);
  const password = String(body.password || "");
  if (password.length < 8) return json({ error: "The password needs at least 8 characters.", code: "SHORT_PASSWORD", key: "passwordShort", field: "password" }, 400);
  if (password.length > 128) return json({ error: "The password is too long (max 128).", code: "LONG_PASSWORD", key: "passwordLong", field: "password" }, 400);

  const exists = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  if (exists) return json({ error: "This email already has an account. Log in instead.", code: "EMAIL_TAKEN", key: "emailTaken", field: "email" }, 409);

  const salt = randomHex(16);
  const user = await env.DB.prepare(
    "INSERT INTO users (name, email, password_hash, salt) VALUES (?, ?, ?, ?) RETURNING id, name, email"
  ).bind(name.value, email, await hashPassword(password, salt), salt).first();

  return json({ user }, 201, { "Set-Cookie": await startSession(env, user.id) });
}

async function login(env, body) {
  const email = cleanEmail(body.email);
  const password = String(body.password || "");
  const row = await env.DB.prepare("SELECT id, name, email, password_hash, salt FROM users WHERE email = ?").bind(email).first();
  // Hash even when the email is unknown, so both cases take the same time.
  const hash = await hashPassword(password, row ? row.salt : "no-user-salt");
  if (!row || !sameText(hash, row.password_hash)) {
    return json({ error: "Wrong email or password.", code: "WRONG_LOGIN", key: "wrongLogin" }, 401);
  }
  const user = { id: row.id, name: row.name, email: row.email };
  return json({ user }, 200, { "Set-Cookie": await startSession(env, user.id) });
}

async function logout(env, request) {
  const token = readToken(request);
  if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
  return json({ ok: true }, 200, { "Set-Cookie": sessionCookie("", 0) });
}

// =============================================================
// Bank accounts
// =============================================================

function rowToJson(row, txRows) {
  return {
    id: row.id,
    number: formatAccountNumber(row.id),
    owner: row.owner,
    type: row.type,
    balance: row.balance,
    interestRate: row.type === "savings" ? row.interest_rate : undefined,
    createdAt: row.created_at,
    history: txRows.map((tx) => ({
      kind: tx.kind,
      amount: tx.amount,
      fee: tx.fee,
      balanceAfter: tx.balance_after,
      date: tx.created_at,
      counterpartyNumber: tx.counterparty_number || undefined,
      counterpartyOwner: tx.counterparty_owner || undefined,
    })),
  };
}

async function loadAccounts(env, userId, accountId = null) {
  const filter = accountId === null ? "" : " AND a.id = ?";
  const args = accountId === null ? [userId] : [userId, accountId];
  const [accRes, txRes] = await env.DB.batch([
    env.DB.prepare(`SELECT a.* FROM accounts a WHERE a.user_id = ?${filter} ORDER BY a.id`).bind(...args),
    env.DB.prepare(
      `SELECT t.* FROM transactions t JOIN accounts a ON a.id = t.account_id
        WHERE a.user_id = ?${filter} ORDER BY t.id`
    ).bind(...args),
  ]);
  const byAccount = new Map();
  for (const tx of txRes.results) {
    if (!byAccount.has(tx.account_id)) byAccount.set(tx.account_id, []);
    byAccount.get(tx.account_id).push(tx);
  }
  return accRes.results.map((row) => rowToJson(row, byAccount.get(row.id) || []));
}

async function listAccounts(env, user) {
  return json({ accounts: await loadAccounts(env, user.id) });
}

async function addAccount(env, user, body) {
  // openAccount() checks owner, type and initial balance (throws BankError → 400).
  const account = openAccount({ owner: body.owner, type: body.type, initialBalance: body.initialBalance });

  const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM accounts WHERE user_id = ?").bind(user.id).first();
  if (count.n >= MAX_ACCOUNTS_PER_USER) {
    return json({ error: `You can have at most ${MAX_ACCOUNTS_PER_USER} accounts.`, code: "TOO_MANY", key: "tooMany", params: { max: MAX_ACCOUNTS_PER_USER } }, 400);
  }

  // One batch = one transaction: the account and its "open" step are saved together.
  const [inserted] = await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO accounts (user_id, owner, type, balance, interest_rate) VALUES (?, ?, ?, ?, ?) RETURNING id"
    ).bind(user.id, account.owner, account.type, account.balance, account.type === "savings" ? account.interestRate : 0),
    env.DB.prepare(
      "INSERT INTO transactions (account_id, kind, amount, fee, balance_after) VALUES (last_insert_rowid(), 'open', ?, 0, ?)"
    ).bind(account.balance, account.balance),
  ]);
  const id = inserted.results[0].id;
  const [saved] = await loadAccounts(env, user.id, id);
  return json({ account: saved }, 201);
}

async function operate(env, user, accountId, body) {
  const row = await env.DB.prepare("SELECT * FROM accounts WHERE id = ? AND user_id = ?").bind(accountId, user.id).first();
  if (!row) return json({ error: "Account not found.", code: "NOT_FOUND", key: "accountNotFound" }, 404);

  const account = createAccount({
    id: row.id,
    owner: row.owner,
    type: row.type,
    balance: row.balance,
    interestRate: row.type === "savings" ? row.interest_rate : undefined,
  });

  // The same rules as on the page: −100 floor, 1 coin savings fee, interest only for savings.
  let entry;
  const action = String(body.action || "");
  if (action === "deposit") entry = account.deposit(body.amount);
  else if (action === "withdraw") entry = account.withdraw(body.amount);
  else if (action === "interest") {
    if (account.type !== "savings") throw new BankError("Interest works only for savings accounts.", "NOT_SAVINGS", "notSavings");
    entry = account.applyInterest();
  } else {
    return json({ error: "Unknown action.", code: "BAD_ACTION", key: "badAction" }, 400);
  }

  // Save only if the balance did not change in the meantime (two tabs, double click).
  // The history row is added in the same transaction, only when the update worked.
  const [updated] = await env.DB.batch([
    env.DB.prepare(
      "UPDATE accounts SET balance = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ? AND balance = ?"
    ).bind(account.balance, row.id, row.balance),
    env.DB.prepare(
      "INSERT INTO transactions (account_id, kind, amount, fee, balance_after) SELECT ?, ?, ?, ?, ? WHERE changes() = 1"
    ).bind(row.id, entry.kind, entry.amount, entry.fee, entry.balanceAfter),
  ]);
  if (updated.meta.changes !== 1) {
    return json({ error: "This account was changed somewhere else. The latest data is loaded — please try again.", code: "CONFLICT", key: "conflict" }, 409);
  }

  const [saved] = await loadAccounts(env, user.id, row.id);
  return json({ account: saved, entry });
}

// =============================================================
// Transfers
// =============================================================

async function findByNumber(env, number) {
  const id = parseAccountNumber(number);
  if (!id) throw new BankError("Wrong account number: check the digits.", "BAD_NUMBER", "accountNumberInvalid");
  const row = await env.DB.prepare("SELECT * FROM accounts WHERE id = ?").bind(id).first();
  if (!row) throw new BankError("There is no account with this number.", "NO_ACCOUNT", "accountNumberUnknown");
  return row;
}

async function lookup(env, user, number) {
  const row = await findByNumber(env, number);
  const own = row.user_id === user.id;
  return json({ number: formatAccountNumber(row.id), owner: own ? row.owner : maskOwner(row.owner), own });
}

function toModel(row, owner = row.owner) {
  return createAccount({
    id: row.id,
    owner,
    type: row.type,
    balance: row.balance,
    interestRate: row.type === "savings" ? row.interest_rate : undefined,
  });
}

async function transfer(env, user, body) {
  const src = await env.DB.prepare("SELECT * FROM accounts WHERE id = ? AND user_id = ?").bind(Number(body.fromId), user.id).first();
  if (!src) return json({ error: "Account not found.", code: "NOT_FOUND", key: "accountNotFound" }, 404);
  const dst = await findByNumber(env, body.toNumber);
  const own = dst.user_id === user.id;

  // The same rules as on the page: −100 floor and the savings fee for the sender.
  const from = toModel(src);
  const to = toModel(dst, own ? dst.owner : maskOwner(dst.owner));
  const { out } = from.transferTo(to, body.amount);

  // One batch = one transaction. Each guard SELECT fails (json('x') is malformed JSON)
  // when the step before it changed nothing, so the whole batch is rolled back.
  const guard = "SELECT CASE WHEN changes() = 1 THEN 1 ELSE json('conflict') END";
  const now = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
  await env.DB.batch([
    env.DB.prepare(`UPDATE accounts SET balance = ?, updated_at = ${now} WHERE id = ? AND user_id = ? AND balance = ?`)
      .bind(from.balance, src.id, user.id, src.balance),
    env.DB.prepare(guard),
    env.DB.prepare(`UPDATE accounts SET balance = balance + ?, updated_at = ${now} WHERE id = ?`).bind(out.amount, dst.id),
    env.DB.prepare(guard),
    env.DB.prepare(
      `INSERT INTO transactions (account_id, kind, amount, fee, balance_after, counterparty_number, counterparty_owner)
       VALUES (?, 'withdraw', ?, ?, ?, ?, ?)`
    ).bind(src.id, out.amount, out.fee, out.balanceAfter, formatAccountNumber(dst.id), to.owner),
    env.DB.prepare(
      `INSERT INTO transactions (account_id, kind, amount, fee, balance_after, counterparty_number, counterparty_owner)
       VALUES (?, 'deposit', ?, 0, (SELECT balance FROM accounts WHERE id = ?), ?, ?)`
    ).bind(dst.id, out.amount, dst.id, formatAccountNumber(src.id), own ? src.owner : user.name),
  ]);

  return json({ accounts: await loadAccounts(env, user.id), entry: out, own });
}
