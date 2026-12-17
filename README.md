# Mini Bank — School Coins

**Final Exam Part 2** · Student: **Alim Talasbekov**

A small bank for school coins. Sign up, open checking or savings accounts, deposit and withdraw coins,
add interest to savings, and see the full history of every account with the balance after each step.
The site runs on **Cloudflare Workers** and the data is stored in **Cloudflare D1** (SQLite).
Every user sees only their own accounts.
The interface is in **Русский** (always the starting language), **Кыргызча** and **English**: switch with «Рус · Кыр · Eng» in the top bar.

**Live link:** _add the link after `npx wrangler deploy`_ → `https://final-exam-talasbekov.<your-subdomain>.workers.dev`

---

## Project card

| | |
|---|---|
| **Student** | Alim Talasbekov |
| **Project** | Mini Bank |
| **Data topic** | School coins |
| **Theme** | Kyrgyz Ethno: cream, red and gold; tunduk (yurt crown) logo and a ram-horn (kochkor muiuz) ornament border |
| **Special rule** | Overdraft is allowed down to **−100**. The balance can never go below −100 |
| **Stack** | Vanilla HTML, CSS, JavaScript + Cloudflare Worker (`worker.js`, `api.js`) + Cloudflare D1 |
| **Accounts** | Sign up / log in with email and password (PBKDF2 hash, HttpOnly session cookie) |
| **Screens** | 375px mobile and desktop |
| **Languages** | Russian (default on every load), Kyrgyz, English |
| **Bank features** | Account numbers with a check digit, transfers between own accounts and to other clients, confirmation before transfers and withdrawals of 100+ coins, statement filters and CSV export |
| **Mascot** | Barsik, a snow leopard who lives on the page and reacts to bank operations |

### Rules

| Rule | Value |
|---|---|
| Lowest balance (overdraft floor) | −100 coins |
| Checking account | No fees |
| Savings account: withdrawal fee | 1 coin per withdrawal, counted against the −100 floor |
| Savings account: interest | 5% of a positive balance, rounded to whole coins |
| Amounts | Whole coins only, more than 0 |
| Initial balance | 0 or more |
| Transfers | Like a withdrawal for the sender (same −100 floor, same savings fee) and a deposit for the receiver, saved in one transaction |
| Account number | `MB 00 0000 0018`: 9 digits from the id + 1 Luhn check digit, so a typo is caught |
| Confirmation | Every transfer, and every withdrawal of 100 coins or more |

---

## Files

| File | What it does |
|---|---|
| `index.html` | The page: log-in screen, forms, accounts, tracker, history, footer with the student name |
| `style.css` | Kyrgyz Ethno theme, responsive layout, animations |
| `logic.js` | Domain logic only: `Account`, `SavingsAccount`, pure functions. No DOM, no database. Used by the page **and** the server |
| `i18n.js` | Translations (ru / ky / en), Russian plural forms for coins, `t()` and `data-i18n` attributes |
| `app.js` | Page code: calls `/api`, sign up / log in, rendering, UI states |
| `api.js` | Server: auth, accounts, operations; checks the bank rules again with `logic.js`; talks to D1 |
| `worker.js` | Cloudflare Worker entry: `/api/*` → `api.js`, everything else → static files |
| `wrangler.jsonc` | Cloudflare settings: Worker name, static assets, D1 binding `DB` |
| `.assetsignore` | Server files that must not be served as static files |
| `d1_schema.sql` | D1 tables: `users`, `sessions`, `accounts`, `transactions` |
| `barsik.js` | Barsik the snow leopard: walks, watches the mouse, sleeps, reacts to `bank:event` from `app.js`. Decoration only |
| `tests.html` | Self-tests for `logic.js`. Open it in the browser |

---

## How to run

You need [Node.js](https://nodejs.org) and a free [Cloudflare](https://dash.cloudflare.com) account.

### Locally

```bash
npx wrangler d1 execute mini-bank --local --file=d1_schema.sql   # create the tables once
npx wrangler dev                                                # http://localhost:8787
```

Open `http://localhost:8787`, not the `index.html` file: the page needs the `/api` server.
`localhost` works only on your own computer; to share the site, deploy it.

### Deploy to Cloudflare

```bash
npx wrangler login                        # once, opens the browser
npx wrangler d1 create mini-bank          # copy the database_id it prints into wrangler.jsonc
npx wrangler d1 execute mini-bank --remote --file=d1_schema.sql
npx wrangler deploy                       # prints the live link (*.workers.dev)
```

### Database (D1)

- `users`: `id`, `name`, `email` (unique), `password_hash`, `salt`, `created_at`
- `sessions`: `token_hash`, `user_id`, `expires_at`
- `accounts`: `id`, `user_id`, `owner`, `type` (`checking` / `savings`), `balance` (check `>= -100`), `interest_rate`, `created_at`, `updated_at`
- `transactions`: `id`, `account_id`, `kind` (`open` / `deposit` / `withdraw` / `interest`), `amount`, `fee`, `balance_after`, `counterparty_number`, `counterparty_owner`, `created_at`

A database made with an older `d1_schema.sql` gets the two `counterparty_*` columns added automatically on the first request (`ensureSchema()` in `api.js`).

### Security

- The browser never talks to the database. Only the Worker has the D1 binding, so there are no keys in the page.
- Passwords are stored as PBKDF2-SHA-256 hashes with a random salt. The session token lives in an `HttpOnly; Secure; SameSite=Lax` cookie, and only its SHA-256 is stored.
- Every request checks the session, and every query filters by `user_id`, so a user can reach only their own accounts.
- Writes must be JSON, so a plain form on another site cannot send them (CSRF).
- The rules (−100 floor, fee, interest) are checked on the server with `logic.js`, and again by `CHECK` constraints in D1.
- An operation saves only if the balance did not change in the meantime. The history row is written in the same batch (transaction).

> Note: the exam brief asked for Supabase (anon key + RLS). This version uses Cloudflare D1 instead. Access control is done in the Worker (`api.js`) instead of RLS policies.

---

## Concept map (idea → where in code)

| Idea | Where in code |
|---|---|
| Account with owner, type, balance and history | `class Account` in `logic.js` |
| Deposit | `Account.deposit()`, `applyDeposit()` in `logic.js` |
| Withdraw with overdraft down to −100 | `Account.withdraw()`, `canWithdraw()`, `applyWithdrawal()`, `OVERDRAFT_LIMIT` in `logic.js` |
| Block a withdrawal below −100 | `applyWithdrawal()` throws `BankError` with code `OVERDRAFT_LIMIT` |
| How much can still be withdrawn | `maxWithdrawal()`, `Account.maxWithdrawal()` in `logic.js`, shown by `renderOpsHint()` in `app.js` |
| Savings account (inheritance) | `class SavingsAccount extends Account` in `logic.js` |
| 1 coin fee per savings withdrawal | `SavingsAccount.withdrawalFee` getter, `SAVINGS_WITHDRAWAL_FEE` |
| Interest | `calculateInterest()`, `SavingsAccount.applyInterest()` in `logic.js`; `handleInterest()` in `app.js` |
| History with the balance after each step | `Account.record()` → `{ kind, amount, fee, balanceAfter, date }`; `transactions.balance_after` in SQL |
| Input validation | `validateAmount()`, `validateInitialBalance()`, `validateOwner()` in `logic.js` |
| Try the change on a copy first, save only if valid | `Account.clone()` in `logic.js`; `handleOperation()` in `app.js` |
| Talk to the server | `api()`, `fetchAccounts()` in `app.js` |
| Load, create and update in D1 | `loadAccounts()`, `addAccount()`, `operate()` in `api.js` |
| Rules also checked on the server | `operate()` in `api.js` uses `Account.withdraw()` etc. from `logic.js` |
| Two tabs cannot overwrite each other | `operate()`: `UPDATE … WHERE balance = old`, history `INSERT … WHERE changes() = 1` in one batch |
| Sign up / log in / log out | `register()`, `login()`, `logout()`, `currentUser()` in `api.js`; `handleAuth()`, `handleLogout()` in `app.js` |
| Passwords and sessions | `hashPassword()` (PBKDF2), `startSession()` (HttpOnly cookie) in `api.js` |
| Each user sees only their own accounts | `WHERE user_id = ?` in `api.js` |
| UI states: loading / empty / error / success | `setListState()` and `setStatus()` in `app.js`; `.state-*` and `.status-*` in `style.css` |
| Static site + API in one Worker | `worker.js`, `wrangler.jsonc`, `.assetsignore` |
| Three languages, Russian first | `i18n.js` (`DEFAULT_LANG = "ru"`, `t()`, `coins()`); `data-i18n` in `index.html`; `handleLanguageChange()` in `app.js` |
| Translated rule errors | `BankError` in `logic.js` and the API answers carry a `key` + `params`; the page shows `t(key, params)` |
| Labels for every input | `<label for=…>` and `<legend>` in `index.html` |
| Account numbers with a check digit | `formatAccountNumber()`, `parseAccountNumber()`, `luhnDigit()` in `logic.js` |
| Transfer rules | `Account.transferTo()` in `logic.js` |
| Find the receiver by number | `GET /api/accounts/lookup` → `lookup()` in `api.js` (other people's names are shortened: "Begaiym A."); `scheduleLookup()` in `app.js` |
| Transfer saved all-or-nothing | `transfer()` in `api.js`: one D1 batch; a guard `SELECT … json('conflict')` fails and rolls everything back if the balance changed |
| "Are you sure?" | `confirmAction()` in `app.js`, `<dialog id="confirm-dialog">` in `index.html` |
| Statement filters and CSV | `statementRows()`, `downloadStatement()` in `app.js` |
| Self-tests without a test runner | `tests.html` (15 tests) |
| Living mascot | `barsik.js`; events sent by `emit()` in `app.js` |
| Kyrgyz Ethno theme, 375px mobile | `:root` colours, `--ornament`, `.tunduk`, media queries in `style.css` |

---

## AI log

### Prompt 1
> _Write the first prompt you gave the AI here._

**Result:** _what the AI made and what you kept._

### Prompt 2
> _Second prompt._

**Result:** _..._

### Prompt 3
> _Third prompt._

**Result:** _..._

### One AI mistake
**What the AI did wrong:** _for example, a fee that let the balance go below −100, or a wrong key in the code._

**How I found it:** _for example, a failing test in `tests.html`._

**How I fixed it:** _..._
