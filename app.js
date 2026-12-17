// =============================================================
// app.js — page code for Mini Bank: DOM + the /api server.
// Bank rules (overdraft -100, savings fee, interest) live in logic.js.
// The server (api.js on Cloudflare Workers) keeps the data in D1 and
// checks the same rules again. The page never talks to the database directly.
// =============================================================

const {
  BankError,
  createAccount,
  openAccount,
  validateAmount,
  OVERDRAFT_LIMIT,
} = window.BankLogic;

// Translations (i18n.js): the site always starts in Russian.
const { t, coins, coinWord } = window.I18N;

// ---------- State ----------
const state = {
  accounts: [],       // Account / SavingsAccount objects from logic.js
  selectedId: null,   // the account shown in the balance card, tracker and history
  filter: "all",      // "all" | "savings" | "checking"
  user: null,         // { id, name, email } when logged in
  busy: false,        // true while a request is running
  lastChange: null,   // { id, direction: "up" | "down" | "new" } — for the flash animation
  animateList: false, // avatars enter one by one after a (re)load
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Elements ----------
const $ = (id) => document.getElementById(id);

const els = {
  status: $("status"),

  authView: $("auth-view"),
  appView: $("app-view"),
  authMode: $("auth-mode"),
  authForm: $("auth-form"),
  authTitle: $("auth-title"),
  authSub: $("auth-sub"),
  authName: $("auth-name"),
  authNameField: $("name-field"),
  authEmail: $("auth-email"),
  authPassword: $("auth-password"),
  authError: $("auth-error"),
  authSubmit: $("auth-submit"),
  userChip: $("user-chip"),
  userAvatar: $("user-avatar"),
  userName: $("user-name"),
  logoutBtn: $("logout-btn"),

  heroNumber: $("hero-number"),
  heroUnit: $("hero-unit"),
  heroChips: $("hero-chips"),
  heroPosition: $("hero-position"),
  heroDots: $("hero-dots"),
  prevBtn: $("prev-btn"),
  nextBtn: $("next-btn"),
  eyeBtn: $("eye-btn"),

  filter: $("filter"),
  listLoading: $("accounts-loading"),
  listError: $("accounts-error"),
  listErrorText: $("accounts-error-text"),
  listEmpty: $("accounts-empty"),
  listEmptyTitle: $("accounts-empty-title"),
  listEmptyText: $("accounts-empty-text"),
  list: $("account-list"),
  retryBtn: $("retry-btn"),
  reloadBtn: $("reload-btn"),

  opsForm: $("ops-form"),
  opsAccount: $("ops-account"),
  opsAmount: $("ops-amount"),
  opsHint: $("ops-hint"),
  opsError: $("ops-error"),
  interestBtn: $("interest-btn"),
  maxBtn: $("max-btn"),

  createForm: $("create-form"),
  createCard: $("create-card"),
  createError: $("create-error"),
  promoBtn: $("promo-btn"),

  trackerChip: $("tracker-chip"),
  trackerNumber: $("tracker-number"),
  chart: $("chart"),
  chartAxis: $("chart-axis"),
  chartBars: $("chart-bars"),
  chartLabels: $("chart-labels"),

  statTotal: $("stat-total"),
  statAccounts: $("stat-accounts"),

  historyCaption: $("history-caption"),
  historyEmpty: $("history-empty"),
  historyList: $("history-list"),
};

// =============================================================
// Server API (/api/... on the same site)
// =============================================================

// Sends a request to the server and returns the JSON answer.
// Errors get .status and .code so the page can react (for example 401 → log in again).
async function api(path, { method = "GET", body } = {}) {
  if (location.protocol === "file:") {
    throw appError("fileProtocol", {}, { code: "FILE" });
  }
  let res;
  try {
    res = await fetch(`/api/${path}`, {
      method,
      credentials: "same-origin",
      headers: method === "GET" ? {} : { "Content-Type": "application/json" },
      body: method === "GET" ? undefined : JSON.stringify(body || {}),
    });
  } catch {
    throw appError("network", {}, { code: "NETWORK" });
  }
  let data = {};
  try {
    data = await res.json();
  } catch {
    // not JSON (for example an HTML error page)
  }
  if (!res.ok) {
    const err = new Error(data.error || `Server error (${res.status}).`);
    err.status = res.status;
    err.code = data.code;
    err.key = data.key || (data.error ? null : "serverError");
    err.params = data.params || {};
    err.field = data.field;
    throw err;
  }
  return data;
}

// Plain data from the server → Account / SavingsAccount object (ids as text, like the DOM).
function toAccount(data) {
  return createAccount({ ...data, id: String(data.id) });
}

async function fetchAccounts() {
  const { accounts } = await api("accounts");
  return accounts.map(toAccount);
}

// =============================================================
// Small helpers
// =============================================================

let statusTimer = null;

let statusMessage = null; // a function → the text in the current language

// Text or a function that returns text. A function is called again after a language change.
function textOf(message) {
  return typeof message === "function" ? message() : String(message);
}

// kind: "loading" | "success" | "error"
function setStatus(kind, message) {
  clearTimeout(statusTimer);
  statusMessage = message;
  els.status.className = `status status-${kind}`;
  els.status.textContent = textOf(message);
  els.status.hidden = false;
  if (kind === "success") {
    statusTimer = setTimeout(() => { els.status.hidden = true; }, 5000);
  }
}

function clearStatus() {
  clearTimeout(statusTimer);
  els.status.hidden = true;
}

// Shows exactly one of: loading, error, empty, list.
function setListState(name, errorText = "") {
  els.listLoading.hidden = name !== "loading";
  els.listError.hidden = name !== "error";
  els.listEmpty.hidden = name !== "empty";
  els.list.hidden = name !== "list";
  if (name === "error") {
    els.listError.message = errorText;
    els.listErrorText.textContent = textOf(errorText);
  }
}

function setBusy(busy) {
  state.busy = busy;
  document.querySelectorAll("form button, #reload-btn, #retry-btn").forEach((btn) => {
    btn.disabled = busy;
  });
  if (!busy) updateFormAvailability();
}

// Restarts a CSS animation class on an element.
function replayClass(node, className) {
  if (reduceMotion) return;
  node.classList.remove(className);
  void node.offsetWidth; // forces the browser to notice the removal
  node.classList.add(className);
}

// Counts a number up or down to its new value.
function animateNumber(node, target) {
  const from = Number(node.dataset.value || 0);
  node.dataset.value = String(target);
  const show = (n) => { node.textContent = window.I18N.number(n); };
  if (reduceMotion || from === target) {
    show(target);
    return;
  }
  replayClass(node, "pop");
  const duration = 700;
  const startTime = performance.now();
  function step(now) {
    if (node.dataset.value !== String(target)) return; // a newer animation took over
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 3); // ease-out
    show(Math.round(from + (target - from) * eased));
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
  // Safety net: show the exact number even if frames were paused (background tab).
  setTimeout(() => {
    if (node.dataset.value === String(target)) show(target);
  }, duration + 100);
}

function showFieldError(box, message, input) {
  box.message = message; // kept for a language change
  box.textContent = textOf(message);
  box.hidden = false;
  replayClass(box, "shake");
  if (input) {
    input.setAttribute("aria-invalid", "true");
    input.focus();
  }
}

function clearFieldError(box, ...inputs) {
  box.hidden = true;
  box.message = null;
  box.textContent = "";
  inputs.forEach((input) => input && input.removeAttribute("aria-invalid"));
}

// Turns server / network / rule errors into a short message in the current language.
function friendlyError(err) {
  if (err && err.key && window.I18N.has(err.key)) return t(err.key, err.params || {});
  return (err && err.message) || String(err);
}

// An error with a translation key, made on the page.
function appError(key, params = {}, extra = {}) {
  return Object.assign(new Error(key), { key, params }, extra);
}

// The session ended (logged out in another tab, or expired): back to the log-in screen.
function handleAuthLost(err) {
  if (err && err.status === 401 && state.user) {
    showAuth(() => t("sessionEnded"));
    return true;
  }
  return false;
}

function findAccount(id) {
  return state.accounts.find((a) => a.id === id) || null;
}

function selectedAccount() {
  return findAccount(state.selectedId);
}

function replaceAccount(updated) {
  state.accounts = state.accounts.map((a) => (a.id === updated.id ? updated : a));
}

function visibleAccounts() {
  return state.filter === "all" ? state.accounts : state.accounts.filter((a) => a.type === state.filter);
}

function typeLabel(type) {
  return type === "savings" ? t("savings") : t("checking");
}

function signed(n) {
  return n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0";
}

function minusSign(n) {
  return String(n).replace("-", "−");
}

const KIND_LABELS = { open: "kindOpen", deposit: "kindDeposit", withdraw: "kindWithdraw", interest: "kindInterest" };

const KIND_SHORT = { open: "shortOpen", deposit: "shortDeposit", withdraw: "shortWithdraw", interest: "shortInterest" };

const KIND_ICONS = {
  open: '<path d="M12 5v14M5 12h14"/>',
  deposit: '<path d="M12 4v14M6 12l6 6 6-6"/>',
  withdraw: '<path d="M12 20V6M6 12l6-6 6 6"/>',
  interest: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
};

// Avatar colours from the theme; the same account always gets the same colour.
const AVATAR_COLORS = [
  { bg: "#c0283a", fg: "#fff" },
  { bg: "#d9a63a", fg: "#1d1411" },
  { bg: "#2e211c", fg: "#f2cf74" },
  { bg: "#8c1526", fg: "#fff" },
  { bg: "#b8662a", fg: "#fff" },
  { bg: "#5f6b3a", fg: "#fff" },
];

function avatarColor(id) {
  let hash = 0;
  for (const ch of String(id)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function initials(name) {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2);
  return letters.toUpperCase();
}

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(window.I18N.locale(), { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text; // textContent: names can never inject HTML
  return node;
}

function svgIcon(paths) {
  const span = el("span", "step-icon");
  span.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`; // fixed strings only
  return span;
}

// =============================================================
// Render
// =============================================================

function render() {
  renderSummary();
  renderHero();
  renderAccountList();
  renderSelect();
  renderTracker();
  renderHistory();
  updateFormAvailability();
  state.lastChange = null; // the flash plays once
}

function renderSummary() {
  animateNumber(els.statAccounts, state.accounts.length);
  animateNumber(els.statTotal, state.accounts.reduce((sum, a) => sum + a.balance, 0));
}

// The dark balance card: the selected account.
function renderHero(direction = 0) {
  const account = selectedAccount();
  const index = account ? state.accounts.indexOf(account) : -1;

  els.heroChips.replaceChildren();
  if (!account) {
    animateNumber(els.heroNumber, 0);
    els.heroUnit.textContent = coinWord(0);
    els.heroNumber.classList.remove("is-negative");
    els.heroChips.append(chip(t("noAccountYet")), chip(t("chipFloor"), "−100"));
    els.heroPosition.textContent = state.accounts.length ? t("chooseAccount") : t("noAccounts");
  } else {
    animateNumber(els.heroNumber, account.balance);
    els.heroUnit.textContent = coinWord(account.balance);
    els.heroNumber.classList.toggle("is-negative", account.isOverdrawn());
    els.heroChips.append(
      chip(t("chipOwner"), account.owner),
      chip(typeLabel(account.type)),
      account.isOverdrawn() ? chip(t("chipStatus"), t("statusOverdraft"), "warn") : chip(t("chipStatus"), t("statusActive"), "ok"),
      chip(t("chipFloor"), "−100")
    );
    els.heroPosition.textContent = t("accountOf", { i: index + 1, n: state.accounts.length });
  }

  // Dots: at most 7, the current one is long.
  els.heroDots.replaceChildren();
  const count = Math.min(state.accounts.length, 7);
  for (let i = 0; i < count; i += 1) {
    const dot = el("i");
    if (i === Math.min(index, count - 1)) dot.className = "on";
    els.heroDots.append(dot);
  }

  const many = state.accounts.length > 1;
  els.prevBtn.disabled = !many;
  els.nextBtn.disabled = !many;

  if (direction !== 0 && !reduceMotion) {
    for (const node of [els.heroNumber.parentElement, els.heroChips]) {
      node.style.setProperty("--from-x", `${direction * 24}px`);
      replayClass(node, "hero-swap");
    }
  }
}

function chip(label, value, tone) {
  const li = el("li", "chip", label);
  if (value !== undefined) li.append(el("b", tone || "", value));
  return li;
}

function renderAccountList() {
  els.list.replaceChildren();
  els.list.classList.toggle("is-entering", state.animateList);
  const accounts = visibleAccounts();

  if (accounts.length === 0) {
    if (state.accounts.length === 0) {
      els.listEmptyTitle.textContent = t("noAccountsYet");
      els.listEmptyText.textContent = t("openFirst");
    } else {
      els.listEmptyTitle.textContent = t("noTypeAccounts");
      els.listEmptyText.textContent = t("chooseAllOrOpen");
    }
    setListState("empty");
    return;
  }

  accounts.forEach((account, index) => {
    const li = el("li");
    const btn = el("button", "avatar-btn");
    btn.type = "button";
    btn.dataset.id = account.id;
    btn.style.setProperty("--i", index);
    btn.setAttribute("aria-pressed", String(account.id === state.selectedId));
    btn.setAttribute("aria-label", t("avatarAria", { owner: account.owner, type: typeLabel(account.type), balance: account.balance }));
    if (state.lastChange && state.lastChange.id === account.id) {
      btn.classList.add(`flash-${state.lastChange.direction}`);
    }

    const color = avatarColor(account.id);
    const avatar = el("span", "avatar", initials(account.owner));
    avatar.style.setProperty("--c", color.bg);
    avatar.style.color = color.fg;
    avatar.append(el("span", "avatar-type", account.type === "savings" ? "S" : "C"));
    avatar.append(el("span", "avatar-check", "✓"));

    const name = el("span", "avatar-name", account.owner);
    const balance = el("span", `avatar-balance secret${account.isOverdrawn() ? " is-negative" : ""}`, minusSign(account.balance));

    btn.append(avatar, name, balance);
    li.append(btn);
    els.list.append(li);
  });
  setListState("list");
}

function renderSelect() {
  const select = els.opsAccount;
  select.replaceChildren();
  if (state.accounts.length === 0) {
    const opt = el("option", "", t("noAccountsYet"));
    opt.value = "";
    select.append(opt);
    select.disabled = true;
  } else {
    select.disabled = false;
    for (const a of state.accounts) {
      const opt = el("option", "", `${a.owner} · ${typeLabel(a.type)} · ${coins(a.balance)}`);
      opt.value = a.id;
      select.append(opt);
    }
    if (selectedAccount()) select.value = state.selectedId;
  }
  renderOpsHint();
}

function renderOpsHint() {
  const account = selectedAccount();
  if (!account) {
    els.opsHint.textContent = state.accounts.length ? t("hintChoose") : t("hintOpenFirst");
    return;
  }
  const fee = account.withdrawalFee > 0 ? t("hintFee", { fee: account.withdrawalFee }) : "";
  let text = t("hintWithdraw", { max: account.maxWithdrawal(), fee });
  if (account.type === "savings") {
    const interest = account.calculateInterest();
    text += interest > 0
      ? t("hintInterest", { amount: interest })
      : t("hintNoInterest");
  }
  els.opsHint.textContent = text;
}

// The red card: "can withdraw" + bars of the balance after the last steps.
function renderTracker() {
  const account = selectedAccount();
  els.chartAxis.replaceChildren();
  els.chartBars.replaceChildren();
  els.chartLabels.replaceChildren();
  els.chart.querySelectorAll(".chart-empty").forEach((n) => n.remove());

  if (!account) {
    animateNumber(els.trackerNumber, 0);
    els.trackerChip.textContent = "—";
    els.chart.setAttribute("aria-label", t("noHistory"));
    els.chart.append(el("p", "chart-empty", t("chooseToSeeBalance")));
    return;
  }

  animateNumber(els.trackerNumber, account.maxWithdrawal());

  const steps = account.history.slice(-7);
  const balances = steps.map((s) => s.balanceAfter);
  const last = account.history[account.history.length - 1];
  const prev = account.history[account.history.length - 2];
  els.trackerChip.textContent = last && prev ? t("lastStep", { diff: signed(last.balanceAfter - prev.balanceAfter) }) : typeLabel(account.type);

  if (steps.length === 0) {
    els.chart.setAttribute("aria-label", t("noHistory"));
    els.chart.append(el("p", "chart-empty", t("noStepsYet")));
    return;
  }

  // Scale from the −100 floor (bottom) to a round top value. Bars use up to 82% of the height.
  const top = Math.max(50, Math.ceil(Math.max(0, ...balances) / 50) * 50);
  const pos = (value) => ((value - OVERDRAFT_LIMIT) / (top - OVERDRAFT_LIMIT)) * 82;

  for (const [value, cls] of [[top, ""], [0, ""], [OVERDRAFT_LIMIT, "axis-floor"]]) {
    const line = el("div", `axis-line ${cls}`);
    line.style.bottom = `${pos(value)}%`;
    line.append(el("span", "", minusSign(value)));
    els.chartAxis.append(line);
  }

  steps.forEach((step, i) => {
    const bar = el("div", "bar");
    bar.style.setProperty("--h", `${Math.max(3, pos(step.balanceAfter))}%`);
    bar.style.setProperty("--i", i);
    if (i === steps.length - 1) {
      bar.classList.add("bar-current");
      bar.append(el("span", "bar-tip secret", minusSign(step.balanceAfter)));
    }
    els.chartBars.append(bar);
    els.chartLabels.append(el("span", "", KIND_SHORT[step.kind] ? t(KIND_SHORT[step.kind]) : step.kind));
  });

  els.chart.setAttribute(
    "aria-label",
    t("chartAria", { n: steps.length, list: balances.map((b) => coins(b)).join(", ") })
  );
}

function renderHistory() {
  const account = selectedAccount();
  els.historyList.replaceChildren();
  if (!account) {
    els.historyCaption.textContent = t("balanceEveryStep");
    els.historyEmpty.textContent = state.accounts.length ? t("historyChoose") : t("historyNone");
    els.historyEmpty.hidden = false;
    els.historyList.hidden = true;
    return;
  }
  els.historyCaption.textContent = t("historyCaption", { owner: account.owner, type: typeLabel(account.type), n: account.history.length });

  const rows = [...account.history].reverse(); // newest first
  if (rows.length === 0) {
    els.historyEmpty.textContent = t("historyNoSteps");
    els.historyEmpty.hidden = false;
    els.historyList.hidden = true;
    return;
  }

  const highlightNewest = Boolean(state.lastChange && state.lastChange.id === account.id);
  rows.forEach((entry, index) => {
    const li = el("li", `step step-${entry.kind}${index === 0 && highlightNewest ? " row-new" : ""}`);
    const minus = entry.kind === "withdraw";

    const main = el("span", "step-main");
    main.append(el("span", "step-title", KIND_LABELS[entry.kind] ? t(KIND_LABELS[entry.kind]) : entry.kind));
    main.append(el("span", "step-date", formatDate(entry.date)));

    const side = el("span", "step-side");
    side.append(el("span", `step-amount secret ${minus ? "minus" : "plus"}`, `${minus ? "−" : "+"}${entry.amount}`));
    const bal = el("span", "step-balance");
    if (entry.fee) bal.append(el("span", "step-fee", t("feeShort", { n: entry.fee })));
    bal.append(el("span", `secret${entry.balanceAfter < 0 ? " neg" : ""}`, t("balShort", { n: minusSign(entry.balanceAfter) })));
    side.append(bal);

    li.append(svgIcon(KIND_ICONS[entry.kind] || KIND_ICONS.open), main, side);
    els.historyList.append(li);
  });
  els.historyEmpty.hidden = true;
  els.historyList.hidden = false;
}

// Disable buttons that cannot be used right now.
function updateFormAvailability() {
  if (state.busy) return;
  const account = selectedAccount();
  const ready = Boolean(state.user);
  els.opsForm.querySelectorAll("button").forEach((b) => { b.disabled = !account || !ready; });
  els.interestBtn.disabled = !ready || !account || account.type !== "savings";
  els.maxBtn.disabled = !account || account.maxWithdrawal() <= 0;
  els.opsAmount.disabled = !account;
  els.createForm.querySelector("button").disabled = !ready;
}

// Changes the selected account and redraws what depends on it.
function selectAccount(id, direction = 0) {
  if (!findAccount(id)) return;
  state.selectedId = id;
  els.opsAccount.value = id;
  clearFieldError(els.opsError, els.opsAmount);
  renderHero(direction);
  renderAccountList();
  renderOpsHint();
  renderTracker();
  renderHistory();
  updateFormAvailability();
}

// =============================================================
// Actions
// =============================================================

async function loadAccounts({ quiet = false } = {}) {
  setListState("loading");
  if (!quiet) setStatus("loading", () => t("loadingYourAccounts"));
  setBusy(true);
  try {
    state.accounts = await fetchAccounts();
    if (!selectedAccount()) state.selectedId = state.accounts[0] ? state.accounts[0].id : null;
    state.animateList = true;
    render();
    state.animateList = false;
    if (!quiet) clearStatus();
  } catch (err) {
    if (handleAuthLost(err)) return;
    const message = () => friendlyError(err);
    setListState("error", message);
    setStatus("error", message);
  } finally {
    setBusy(false);
  }
}

async function handleCreate(event) {
  event.preventDefault();
  const form = els.createForm;
  const ownerInput = form.elements.owner;
  const balanceInput = form.elements.initialBalance;
  clearFieldError(els.createError, ownerInput, balanceInput);

  let account;
  try {
    account = openAccount({
      owner: ownerInput.value,
      type: form.elements.type.value,
      initialBalance: balanceInput.value,
    });
  } catch (err) {
    const input = err.code === "INVALID_OWNER" ? ownerInput : balanceInput;
    showFieldError(els.createError, () => friendlyError(err), input);
    return;
  }

  setBusy(true);
  setStatus("loading", () => t("openingAccount"));
  try {
    const data = await api("accounts", {
      method: "POST",
      body: { owner: account.owner, type: account.type, initialBalance: account.balance },
    });
    const saved = toAccount(data.account);
    state.accounts.push(saved);
    state.selectedId = saved.id;
    state.lastChange = { id: saved.id, direction: "new" };
    if (state.filter !== "all" && state.filter !== saved.type) setFilter("all");
    form.reset();
    ownerInput.value = state.user ? state.user.name : "";
    setStatus("success", () => t("accountOpened", { type: typeLabel(saved.type), owner: saved.owner, balance: saved.balance }));
  } catch (err) {
    if (handleAuthLost(err)) return;
    setStatus("error", () => friendlyError(err));
  } finally {
    render();
    setBusy(false);
  }
}

// One form, three actions: deposit, withdraw, interest.
async function handleOperation(event) {
  event.preventDefault();
  const action = (event.submitter && event.submitter.value) || "deposit";
  const amountInput = els.opsAmount;
  clearFieldError(els.opsError, amountInput);

  const account = findAccount(els.opsAccount.value);
  if (!account) {
    showFieldError(els.opsError, () => t("chooseAccountFirst"));
    return;
  }

  // Try the step on a copy first: logic.js throws if a rule is broken.
  const draft = account.clone();
  let entry;
  try {
    if (action === "interest") {
      if (account.type !== "savings") throw new BankError("Interest works only for savings accounts.", "NOT_SAVINGS", "notSavings");
      entry = draft.applyInterest();
    } else {
      const check = validateAmount(amountInput.value);
      if (!check.ok) {
        showFieldError(els.opsError, () => (check.key ? t(check.key, check.params) : check.error), amountInput);
        return;
      }
      entry = action === "withdraw" ? draft.withdraw(check.value) : draft.deposit(check.value);
    }
  } catch (err) {
    showFieldError(els.opsError, () => friendlyError(err), action === "interest" ? null : amountInput);
    return;
  }

  const loadingText = { deposit: "depositing", withdraw: "withdrawing", interest: "addingInterest" };
  setBusy(true);
  setStatus("loading", () => t(loadingText[action]));
  try {
    // The server checks the rules again and saves the step in D1.
    const data = await api(`accounts/${encodeURIComponent(account.id)}/operations`, {
      method: "POST",
      body: { action, amount: action === "interest" ? undefined : entry.amount },
    });
    const saved = toAccount(data.account);
    entry = data.entry || entry;
    replaceAccount(saved);
    state.selectedId = saved.id;
    state.lastChange = { id: saved.id, direction: action === "withdraw" ? "down" : "up" };
    if (action !== "interest") amountInput.value = "";

    const done = entry;
    setStatus("success", () => {
      const fee = done.fee ? t("feeNote", { fee: done.fee }) : "";
      const doneKey = { deposit: "doneDeposit", withdraw: "doneWithdraw", interest: "doneInterest" }[action];
      return t("nowHas", { done: t(doneKey, { amount: done.amount, fee }), owner: saved.owner, balance: saved.balance });
    });
    render();
  } catch (err) {
    if (handleAuthLost(err)) return;
    setStatus("error", () => friendlyError(err));
    if (err.code === "CONFLICT") await loadAccounts({ quiet: true });
  } finally {
    setBusy(false);
  }
}

function setFilter(value) {
  state.filter = value;
  const radio = els.filter.querySelector(`input[value="${value}"]`);
  if (radio) radio.checked = true;
}

function stepAccount(direction) {
  if (state.accounts.length < 2) return;
  const index = state.accounts.indexOf(selectedAccount());
  const next = (index + direction + state.accounts.length) % state.accounts.length;
  const account = state.accounts[next];
  if (state.filter !== "all" && account.type !== state.filter) setFilter("all");
  selectAccount(account.id, direction);
}

// =============================================================
// Sign up / log in / log out
// =============================================================

function authMode() {
  return els.authMode.querySelector("input:checked").value; // "login" | "register"
}

function setAuthMode(mode) {
  els.authMode.querySelector(`input[value="${mode}"]`).checked = true;
  els.authNameField.hidden = mode !== "register";
  els.authPassword.autocomplete = mode === "register" ? "new-password" : "current-password";
  setAuthModeTexts();
  clearFieldError(els.authError, els.authName, els.authEmail, els.authPassword);
}

function setAuthModeTexts() {
  const register = authMode() === "register";
  els.authTitle.textContent = register ? t("authTitleRegister") : t("authTitleLogin");
  els.authSub.textContent = register ? t("authSubRegister") : t("authSubLogin");
  if (!els.authSubmit.disabled) els.authSubmit.textContent = register ? t("registerBtn") : t("login");
}

// Shows the log-in screen (and hides the bank).
function showAuth(message) {
  state.user = null;
  state.accounts = [];
  state.selectedId = null;
  els.appView.hidden = true;
  els.authView.hidden = false;
  els.userChip.hidden = true;
  els.logoutBtn.hidden = true;
  els.reloadBtn.hidden = true;
  els.authPassword.value = "";
  if (message) setStatus("error", message);
  else clearStatus();
  render();
}

// Shows the bank for this user and loads the accounts.
function showApp(user) {
  state.user = user;
  els.authView.hidden = true;
  els.appView.hidden = false;
  els.userChip.hidden = false;
  els.logoutBtn.hidden = false;
  els.reloadBtn.hidden = false;
  els.userName.textContent = user.name;
  els.userAvatar.textContent = initials(user.name);
  els.userChip.title = user.email;
  const owner = els.createForm.elements.owner;
  if (!owner.value) owner.value = user.name;
  loadAccounts();
}

async function checkSession() {
  setStatus("loading", () => t("checkingSession"));
  try {
    const { user } = await api("auth/me");
    showApp(user);
  } catch (err) {
    if (err.status === 401) showAuth();
    else showAuth(() => friendlyError(err));
  }
}

async function handleAuth(event) {
  event.preventDefault();
  const mode = authMode();
  const inputs = { name: els.authName, email: els.authEmail, password: els.authPassword };
  clearFieldError(els.authError, ...Object.values(inputs));

  // Quick checks on the page; the server checks everything again.
  const name = els.authName.value.trim();
  const email = els.authEmail.value.trim();
  const password = els.authPassword.value;
  if (mode === "register" && name.length < 2) return showFieldError(els.authError, () => t("nameShort", { min: 2 }), inputs.name);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showFieldError(els.authError, () => t("invalidEmail"), inputs.email);
  if (password.length < 8) return showFieldError(els.authError, () => t("passwordShort"), inputs.password);

  els.authSubmit.disabled = true;
  els.authSubmit.textContent = mode === "register" ? t("creatingAccount") : t("loggingIn");
  setStatus("loading", () => (mode === "register" ? t("creatingYourAccount") : t("loggingIn")));
  try {
    const { user } = await api(mode === "register" ? "auth/register" : "auth/login", {
      method: "POST",
      body: mode === "register" ? { name, email, password } : { email, password },
    });
    els.authPassword.value = "";
    setStatus("success", () => (mode === "register" ? t("welcomeNew", { name: user.name }) : t("welcomeBack", { name: user.name })));
    showApp(user);
  } catch (err) {
    clearStatus();
    showFieldError(els.authError, () => friendlyError(err), inputs[err.field] || (err.status === 401 ? inputs.password : null));
  } finally {
    els.authSubmit.disabled = false;
    els.authSubmit.textContent = authMode() === "register" ? t("registerBtn") : t("login");
  }
}

async function handleLogout() {
  els.logoutBtn.disabled = true;
  try {
    await api("auth/logout", { method: "POST" });
  } catch {
    // even if the request fails, leave the bank on this page
  } finally {
    els.logoutBtn.disabled = false;
    showAuth();
    setStatus("success", () => t("loggedOut"));
    els.authEmail.focus();
  }
}

// =============================================================
// Start
// =============================================================

function start() {
  els.createForm.addEventListener("submit", handleCreate);
  els.opsForm.addEventListener("submit", handleOperation);

  els.list.addEventListener("click", (event) => {
    const btn = event.target.closest(".avatar-btn");
    if (btn) selectAccount(btn.dataset.id);
  });

  els.opsAccount.addEventListener("change", () => selectAccount(els.opsAccount.value));
  els.prevBtn.addEventListener("click", () => stepAccount(-1));
  els.nextBtn.addEventListener("click", () => stepAccount(1));

  els.filter.addEventListener("change", (event) => {
    state.filter = event.target.value;
    state.animateList = true;
    renderAccountList();
    state.animateList = false;
  });

  els.eyeBtn.addEventListener("click", () => {
    const hidden = document.body.classList.toggle("balances-hidden");
    els.eyeBtn.setAttribute("aria-pressed", String(hidden));
    updateEyeLabel();
  });

  els.maxBtn.addEventListener("click", () => {
    const account = selectedAccount();
    if (!account) return;
    els.opsAmount.value = account.maxWithdrawal();
    clearFieldError(els.opsError, els.opsAmount);
    els.opsAmount.focus();
  });

  els.promoBtn.addEventListener("click", () => {
    els.createForm.querySelector('input[name="type"][value="savings"]').checked = true;
    els.createCard.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    els.createForm.elements.owner.focus({ preventScroll: true });
  });

  els.reloadBtn.addEventListener("click", () => loadAccounts());
  els.retryBtn.addEventListener("click", () => loadAccounts());

  els.opsAmount.addEventListener("input", () => clearFieldError(els.opsError, els.opsAmount));
  els.createForm.elements.owner.addEventListener("input", () => clearFieldError(els.createError, els.createForm.elements.owner));

  // Sign up / log in / log out
  els.authMode.addEventListener("change", (event) => setAuthMode(event.target.value));
  els.authForm.addEventListener("submit", handleAuth);
  els.logoutBtn.addEventListener("click", handleLogout);
  [els.authName, els.authEmail, els.authPassword].forEach((input) =>
    input.addEventListener("input", () => clearFieldError(els.authError, input))
  );

  // Language: Рус · Кыр · Eng (always Russian after a reload)
  document.querySelectorAll("[data-lang]").forEach((btn) =>
    btn.addEventListener("click", () => window.I18N.setLang(btn.dataset.lang))
  );
  window.I18N.onChange(handleLanguageChange);

  window.I18N.apply();
  updateEyeLabel();
  render();
  checkSession();
}

function updateEyeLabel() {
  const hidden = document.body.classList.contains("balances-hidden");
  els.eyeBtn.title = hidden ? t("showBalances") : t("hideBalances");
  els.eyeBtn.querySelector(".sr-only").textContent = els.eyeBtn.title;
}

// Redraws everything that JavaScript wrote, in the new language.
function handleLanguageChange() {
  setAuthModeTexts();
  updateEyeLabel();
  renderHero();
  renderAccountList();
  renderSelect();
  renderTracker();
  renderHistory();
  if (!els.status.hidden && statusMessage) els.status.textContent = textOf(statusMessage);
  if (!els.listError.hidden && els.listError.message) els.listErrorText.textContent = textOf(els.listError.message);
  document.querySelectorAll(".form-error").forEach((box) => {
    if (!box.hidden && box.message) box.textContent = textOf(box.message);
  });
  replayClass(document.body, "lang-fade");
}

start();
