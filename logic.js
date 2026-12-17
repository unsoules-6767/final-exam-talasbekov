// =============================================================
// logic.js — domain logic for Mini Bank (School coins).
// ONLY classes and pure functions: no DOM, no Supabase, no page code.
// Used by app.js (the page) and tests.html (the self-tests).
// Coins are whole numbers (integers).
// =============================================================

(function (root) {
  "use strict";

  // ---------- Rules ----------
  const OVERDRAFT_LIMIT = -100;       // special rule: balance can go down to -100, never below
  const SAVINGS_WITHDRAWAL_FEE = 1;   // savings: 1 coin fee for every withdrawal
  const SAVINGS_INTEREST_RATE = 0.05; // savings: 5% interest on a positive balance
  const ACCOUNT_TYPES = ["checking", "savings"];
  const MAX_AMOUNT = 1000000;
  const OWNER_MIN = 2;
  const OWNER_MAX = 40;

  // An error that comes from a bank rule (not from the network).
  // key + params let the page show the message in Russian, Kyrgyz or English (i18n.js).
  class BankError extends Error {
    constructor(message, code, key = null, params = {}) {
      super(message);
      this.name = "BankError";
      this.code = code;
      this.key = key;
      this.params = params;
    }
  }

  // ---------- Validation (pure: value in → { ok, value | error } out) ----------

  function ok(value) { return { ok: true, value }; }
  function fail(error, key, params = {}) { return { ok: false, error, key, params }; }

  function toNumber(input) {
    if (typeof input === "string") {
      if (input.trim() === "") return NaN;
      return Number(input.trim());
    }
    return typeof input === "number" ? input : NaN;
  }

  // Amount for deposit / withdraw: a whole number of coins, more than 0.
  function validateAmount(input) {
    if (input === "" || input === null || input === undefined) return fail("Enter an amount.", "amountEmpty");
    const value = toNumber(input);
    if (!Number.isFinite(value)) return fail("Amount must be a number.", "amountNotNumber");
    if (!Number.isInteger(value)) return fail("Use whole coins only (no decimals).", "wholeCoins");
    if (value <= 0) return fail("Amount must be greater than 0.", "amountPositive");
    if (value > MAX_AMOUNT) return fail(`Amount is too large (max ${MAX_AMOUNT}).`, "amountTooLarge", { max: MAX_AMOUNT });
    return ok(value);
  }

  // Initial balance for a new account: a whole number, 0 or more. Empty means 0.
  function validateInitialBalance(input) {
    if (input === "" || input === null || input === undefined) return ok(0);
    const value = toNumber(input);
    if (!Number.isFinite(value)) return fail("Initial balance must be a number.", "initialNotNumber");
    if (!Number.isInteger(value)) return fail("Use whole coins only (no decimals).", "wholeCoins");
    if (value < 0) return fail("Initial balance cannot be negative.", "initialNegative");
    if (value > MAX_AMOUNT) return fail(`Initial balance is too large (max ${MAX_AMOUNT}).`, "initialTooLarge", { max: MAX_AMOUNT });
    return ok(value);
  }

  function validateOwner(input) {
    const value = typeof input === "string" ? input.trim().replace(/\s+/g, " ") : "";
    if (value.length < OWNER_MIN) return fail(`Owner name needs at least ${OWNER_MIN} characters.`, "ownerShort", { min: OWNER_MIN });
    if (value.length > OWNER_MAX) return fail(`Owner name can have at most ${OWNER_MAX} characters.`, "ownerLong", { max: OWNER_MAX });
    return ok(value);
  }

  function validateType(input) {
    return ACCOUNT_TYPES.includes(input) ? ok(input) : fail("Account type must be checking or savings.", "badType");
  }

  // ---------- Money math (pure) ----------

  // Is the balance after this withdrawal (and fee) still at or above -100?
  function canWithdraw(balance, amount, fee = 0) {
    return balance - amount - fee >= OVERDRAFT_LIMIT;
  }

  // The biggest withdrawal possible right now (fee included).
  function maxWithdrawal(balance, fee = 0) {
    return Math.max(0, balance - fee - OVERDRAFT_LIMIT);
  }

  function applyDeposit(balance, amount) {
    return balance + amount;
  }

  function applyWithdrawal(balance, amount, fee = 0) {
    if (!canWithdraw(balance, amount, fee)) {
      throw new BankError(overdraftMessage(balance, amount, fee), "OVERDRAFT_LIMIT", fee > 0 ? "overdraftFee" : "overdraft", {
        amount,
        fee,
        after: balance - amount - fee,
        floor: OVERDRAFT_LIMIT,
        max: maxWithdrawal(balance, fee),
      });
    }
    return balance - amount - fee;
  }

  // Interest only on a positive balance, rounded to whole coins.
  function calculateInterest(balance, rate) {
    if (balance <= 0 || rate <= 0) return 0;
    return Math.round(balance * rate);
  }

  // 1 → "1 coin", -25 → "−25 coins", 1500 → "1,500 coins"
  function formatCoins(n) {
    const abs = Math.abs(n);
    const sign = n < 0 ? "−" : "";
    return `${sign}${abs.toLocaleString("en-US")} ${abs === 1 ? "coin" : "coins"}`;
  }

  function overdraftMessage(balance, amount, fee) {
    const after = balance - amount - fee;
    const feeText = fee > 0 ? ` + ${formatCoins(fee)} fee` : "";
    return `Blocked: ${formatCoins(amount)}${feeText} would leave ${formatCoins(after)}. ` +
      `The lowest allowed balance is ${formatCoins(OVERDRAFT_LIMIT)}. ` +
      `You can withdraw up to ${formatCoins(maxWithdrawal(balance, fee))}.`;
  }

  function requireValid(result, code) {
    if (!result.ok) throw new BankError(result.error, code, result.key, result.params);
    return result.value;
  }

  function nowISO() {
    return new Date().toISOString();
  }

  // ---------- Account numbers: "MB 00 0000 0018" ----------
  // 9 digits from the account id + 1 check digit (Luhn), so a typo is caught
  // instead of sending coins to somebody else's account.

  function luhnDigit(digits) {
    let sum = 0;
    for (let i = 0; i < digits.length; i += 1) {
      let d = Number(digits[digits.length - 1 - i]);
      if (i % 2 === 0) {
        d *= 2;
        if (d > 9) d -= 9;
      }
      sum += d;
    }
    return (10 - (sum % 10)) % 10;
  }

  function formatAccountNumber(id) {
    const body = String(id).padStart(9, "0");
    const all = body + luhnDigit(body);
    return `MB ${all.slice(0, 2)} ${all.slice(2, 6)} ${all.slice(6)}`;
  }

  // "MB 00 0000 0018", "mb0000000018" or "0000000018" → 1. Wrong check digit → null.
  function parseAccountNumber(text) {
    const digits = String(text || "").trim().toUpperCase().replace(/^MB/, "").replace(/[\s-]/g, "");
    if (!/^\d{10}$/.test(digits)) return null;
    const body = digits.slice(0, 9);
    if (luhnDigit(body) !== Number(digits[9])) return null;
    const id = Number(body);
    return id > 0 ? id : null;
  }

  function validateAccountNumber(text) {
    const id = parseAccountNumber(text);
    return id ? ok(id) : fail("Wrong account number: check the digits.", "accountNumberInvalid");
  }

  // ---------- Account ----------

  class Account {
    constructor({ id = null, owner, type = "checking", balance = 0, history = [], createdAt = null } = {}) {
      this.id = id;
      this.owner = requireValid(validateOwner(owner), "INVALID_OWNER");
      this.type = requireValid(validateType(type), "INVALID_TYPE");
      if (!Number.isInteger(balance) || balance < OVERDRAFT_LIMIT) {
        throw new BankError(`Balance must be a whole number, ${OVERDRAFT_LIMIT} or more.`, "INVALID_BALANCE", "badBalance");
      }
      this.balance = balance;
      this.createdAt = createdAt;
      // Every step: { kind, amount, fee, balanceAfter, date }
      this.history = history.map((entry) => ({ ...entry }));
    }

    // Checking accounts have no withdrawal fee.
    get withdrawalFee() {
      return 0;
    }

    deposit(amount, date = nowISO()) {
      const value = requireValid(validateAmount(amount), "INVALID_AMOUNT");
      this.balance = applyDeposit(this.balance, value);
      return this.record("deposit", value, 0, date);
    }

    withdraw(amount, date = nowISO()) {
      const value = requireValid(validateAmount(amount), "INVALID_AMOUNT");
      const fee = this.withdrawalFee;
      this.balance = applyWithdrawal(this.balance, value, fee); // throws when below -100
      return this.record("withdraw", value, fee, date);
    }

    canWithdraw(amount) {
      const check = validateAmount(amount);
      return check.ok && canWithdraw(this.balance, check.value, this.withdrawalFee);
    }

    maxWithdrawal() {
      return maxWithdrawal(this.balance, this.withdrawalFee);
    }

    // How much is left before hitting the -100 floor.
    overdraftLeft() {
      return this.balance - OVERDRAFT_LIMIT;
    }

    isOverdrawn() {
      return this.balance < 0;
    }

    formatBalance() {
      return formatCoins(this.balance);
    }

    // Sends coins to another account. For this account it is a withdrawal
    // (same −100 floor, same savings fee); for the other one a deposit.
    // Nothing changes if a rule blocks it.
    transferTo(target, amount, date = nowISO()) {
      if (!(target instanceof Account)) throw new BankError("Choose who gets the coins.", "NO_TARGET", "noTarget");
      if (target === this || (this.id !== null && String(target.id) === String(this.id))) {
        throw new BankError("You cannot transfer to the same account.", "SAME_ACCOUNT", "sameAccount");
      }
      const value = requireValid(validateAmount(amount), "INVALID_AMOUNT");
      const fee = this.withdrawalFee;
      this.balance = applyWithdrawal(this.balance, value, fee); // throws when below -100
      target.balance = applyDeposit(target.balance, value);
      const out = this.record("withdraw", value, fee, date, {
        counterpartyNumber: target.id === null ? null : formatAccountNumber(target.id),
        counterpartyOwner: target.owner,
      });
      const incoming = target.record("deposit", value, 0, date, {
        counterpartyNumber: this.id === null ? null : formatAccountNumber(this.id),
        counterpartyOwner: this.owner,
      });
      return { out, in: incoming };
    }

    get number() {
      return this.id === null ? null : formatAccountNumber(this.id);
    }

    // Adds one step to the history, with the balance AFTER the step.
    // extra: for transfers { counterpartyNumber, counterpartyOwner }.
    record(kind, amount, fee, date, extra = {}) {
      const entry = { kind, amount, fee, balanceAfter: this.balance, date, ...extra };
      this.history.push(entry);
      return entry;
    }

    toJSON() {
      return {
        id: this.id,
        owner: this.owner,
        type: this.type,
        balance: this.balance,
        createdAt: this.createdAt,
        history: this.history.map((entry) => ({ ...entry })),
      };
    }

    // A separate copy: change the copy, save it, then swap it in.
    clone() {
      return createAccount(this.toJSON());
    }
  }

  // ---------- SavingsAccount ----------

  class SavingsAccount extends Account {
    constructor(data = {}) {
      super({ ...data, type: "savings" });
      const rate = data.interestRate === undefined || data.interestRate === null
        ? SAVINGS_INTEREST_RATE
        : Number(data.interestRate);
      if (!Number.isFinite(rate) || rate < 0 || rate > 1) {
        throw new BankError("Interest rate must be between 0 and 1.", "INVALID_RATE", "badRate");
      }
      this.interestRate = rate;
    }

    // Savings: 1 coin fee for every withdrawal (the -100 floor still counts the fee).
    get withdrawalFee() {
      return SAVINGS_WITHDRAWAL_FEE;
    }

    calculateInterest() {
      return calculateInterest(this.balance, this.interestRate);
    }

    applyInterest(date = nowISO()) {
      const interest = this.calculateInterest();
      if (interest <= 0) {
        throw new BankError("No interest yet: the balance is too low.", "NO_INTEREST", "noInterest");
      }
      this.balance = applyDeposit(this.balance, interest);
      return this.record("interest", interest, 0, date);
    }

    toJSON() {
      return { ...super.toJSON(), interestRate: this.interestRate };
    }
  }

  // ---------- Factories ----------

  // Builds the right class from plain data (for example a row from the database).
  function createAccount(data = {}) {
    return data.type === "savings" ? new SavingsAccount(data) : new Account(data);
  }

  // A brand-new account: history starts with an "open" step.
  function openAccount({ owner, type = "checking", initialBalance = 0, date = nowISO() } = {}) {
    const start = requireValid(validateInitialBalance(initialBalance), "INVALID_AMOUNT");
    const account = createAccount({ owner, type, balance: start });
    account.record("open", start, 0, date);
    return account;
  }

  const BankLogic = {
    OVERDRAFT_LIMIT,
    SAVINGS_WITHDRAWAL_FEE,
    SAVINGS_INTEREST_RATE,
    ACCOUNT_TYPES,
    BankError,
    Account,
    SavingsAccount,
    validateAmount,
    validateInitialBalance,
    validateOwner,
    validateType,
    canWithdraw,
    maxWithdrawal,
    applyDeposit,
    applyWithdrawal,
    calculateInterest,
    formatCoins,
    formatAccountNumber,
    parseAccountNumber,
    validateAccountNumber,
    createAccount,
    openAccount,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = BankLogic;
  root.BankLogic = BankLogic;
})(typeof globalThis !== "undefined" ? globalThis : this);
