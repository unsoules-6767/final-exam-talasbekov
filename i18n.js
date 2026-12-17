// =============================================================
// i18n.js — translations: Русский (default), Кыргызча, English.
// The site ALWAYS starts in Russian; the switcher changes the language
// until the page is reloaded.
//
// In HTML:  data-i18n="key"              → textContent
//           data-i18n-html="key"         → innerHTML (only our own strings below)
//           data-i18n-placeholder="key"  → placeholder
//           data-i18n-title="key"        → title
//           data-i18n-aria-label="key"   → aria-label
// In JS:    t("key", { name: "Alim", amount: 5 })
//           "{amount:coins}" in a string → "5 монет" / "5 тыйын" / "5 coins"
// =============================================================

(function (root) {
  "use strict";

  const DEFAULT_LANG = "ru";
  const LOCALES = { ru: "ru-RU", ky: "ky-KG", en: "en-GB" };

  const STRINGS = {
    // ---------- Page ----------
    docTitle: { ru: "Мини-банк — школьные монеты", ky: "Мини-банк — мектеп тыйындары", en: "Mini Bank — School Coins" },
    skip: { ru: "Перейти к содержимому", ky: "Мазмунга өтүү", en: "Skip to content" },
    brandHello: { ru: "Салам! · Финальный экзамен 2", ky: "Салам! · Жыйынтыктоочу сынак 2", en: "Salam! · Final Exam 2" },
    brandTitle: { ru: "Мини-банк", ky: "Мини-банк", en: "Mini Bank" },
    langLabel: { ru: "Язык", ky: "Тил", en: "Language" },
    signedInAs: { ru: "Вы вошли как", ky: "Сиз кирдиңиз", en: "Signed in as" },
    selfTests: { ru: "Самотесты", ky: "Өз алдынча тесттер", en: "Self-tests" },
    reload: { ru: "Обновить счета", ky: "Эсептерди жаңылоо", en: "Reload accounts" },
    logout: { ru: "Выйти", ky: "Чыгуу", en: "Log out" },
    footerLeft: {
      ru: "Мини-банк · Школьные монеты · Финальный экзамен, часть 2",
      ky: "Мини-банк · Мектеп тыйындары · Жыйынтыктоочу сынак, 2-бөлүк",
      en: "Mini Bank · School coins · Final Exam Part 2",
    },
    student: { ru: "Студент", ky: "Студент", en: "Student" },

    // ---------- Sign up / log in ----------
    authKicker: { ru: "Банк школьных монет", ky: "Мектеп тыйындарынын банкы", en: "School coins bank" },
    authBig: {
      ru: "Копи монеты.<br>Трать <span>с умом.</span>",
      ky: "Тыйын топто.<br><span>Акыл менен</span> сарпта.",
      en: "Save coins.<br>Spend them <span>wisely.</span>",
    },
    bankRules: { ru: "Правила банка", ky: "Банктын эрежелери", en: "Bank rules" },
    ruleOverdraft: { ru: "Овердрафт до <b>−100</b>", ky: "Овердрафт <b>−100</b> чейин", en: "Overdraft to <b>−100</b>" },
    ruleSavings: { ru: "Накопительный <b class=\"ok\">5%</b>", ky: "Топтоо эсеби <b class=\"ok\">5%</b>", en: "Savings <b class=\"ok\">5%</b>" },
    ruleHistory: { ru: "История <b>каждого шага</b>", ky: "<b>Ар бир кадамдын</b> тарыхы", en: "History of <b>every step</b>" },
    authTitleLogin: { ru: "С возвращением", ky: "Кайра кош келиңиз", en: "Welcome back" },
    authSubLogin: { ru: "Войдите, чтобы увидеть свои монеты", ky: "Тыйындарыңызды көрүү үчүн кириңиз", en: "Log in to see your coins" },
    authTitleRegister: { ru: "Создайте аккаунт", ky: "Аккаунт түзүңүз", en: "Create your account" },
    authSubRegister: {
      ru: "Зарегистрируйтесь, чтобы открывать счета и копить монеты",
      ky: "Эсеп ачып, тыйын топтоо үчүн катталыңыз",
      en: "Sign up to open accounts and keep your coins",
    },
    authModeLegend: { ru: "Вход или регистрация", ky: "Кирүү же катталуу", en: "Log in or sign up" },
    login: { ru: "Войти", ky: "Кирүү", en: "Log in" },
    register: { ru: "Регистрация", ky: "Катталуу", en: "Sign up" },
    registerBtn: { ru: "Зарегистрироваться", ky: "Катталуу", en: "Sign up" },
    yourName: { ru: "Ваше имя", ky: "Атыңыз", en: "Your name" },
    namePh: { ru: "например, Алим", ky: "мисалы, Алим", en: "e.g. Alim" },
    email: { ru: "Email", ky: "Электрондук почта", en: "Email" },
    password: { ru: "Пароль", ky: "Сырсөз", en: "Password" },
    passwordHint: { ru: "Минимум 8 символов.", ky: "Кеминде 8 белги.", en: "At least 8 characters." },
    loggingIn: { ru: "Входим…", ky: "Кирүүдө…", en: "Logging in…" },
    creatingAccount: { ru: "Создаём аккаунт…", ky: "Аккаунт түзүлүүдө…", en: "Creating account…" },

    // ---------- Balance card ----------
    balanceTitle: { ru: "Баланс счёта", ky: "Эсептин балансы", en: "Account balance" },
    hideBalances: { ru: "Скрыть суммы", ky: "Суммаларды жашыруу", en: "Hide balances" },
    showBalances: { ru: "Показать суммы", ky: "Суммаларды көрсөтүү", en: "Show balances" },
    accountDetails: { ru: "Данные счёта", ky: "Эсептин маалыматы", en: "Account details" },
    prevAccount: { ru: "Предыдущий счёт", ky: "Мурунку эсеп", en: "Previous account" },
    nextAccount: { ru: "Следующий счёт", ky: "Кийинки эсеп", en: "Next account" },
    noAccounts: { ru: "Нет счетов", ky: "Эсептер жок", en: "No accounts" },
    chooseAccount: { ru: "Выберите счёт", ky: "Эсепти тандаңыз", en: "Choose an account" },
    accountOf: { ru: "Счёт {i} из {n}", ky: "{n} эсептин {i}-си", en: "Account {i} of {n}" },
    noAccountYet: { ru: "Счёта пока нет", ky: "Азырынча эсеп жок", en: "No account yet" },
    chipFloor: { ru: "Лимит: ", ky: "Чек: ", en: "Floor: " },
    chipOwner: { ru: "Владелец: ", ky: "Ээси: ", en: "Owner: " },
    chipStatus: { ru: "Статус: ", ky: "Абалы: ", en: "Status: " },
    statusActive: { ru: "Активен", ky: "Активдүү", en: "Active" },
    statusOverdraft: { ru: "Овердрафт", ky: "Овердрафт", en: "Overdraft" },

    // ---------- Accounts ----------
    yourAccounts: { ru: "Ваши счета", ky: "Сиздин эсептер", en: "Your accounts" },
    chooseToWork: { ru: "Выберите счёт для работы", ky: "Иштөө үчүн эсепти тандаңыз", en: "Choose an account to work with" },
    showAccounts: { ru: "Показать счета", ky: "Эсептерди көрсөтүү", en: "Show accounts" },
    filterAll: { ru: "Все", ky: "Баары", en: "All" },
    savings: { ru: "Накопительный", ky: "Топтоо", en: "Savings" },
    checking: { ru: "Текущий", ky: "Учурдагы", en: "Checking" },
    loadingAccounts: { ru: "Загружаем счета…", ky: "Эсептер жүктөлүүдө…", en: "Loading accounts…" },
    loadFailed: { ru: "Не удалось загрузить счета", ky: "Эсептерди жүктөө мүмкүн болгон жок", en: "Could not load accounts" },
    tryAgain: { ru: "Попробовать снова", ky: "Кайра аракет кылуу", en: "Try again" },
    noAccountsYet: { ru: "Счетов пока нет", ky: "Азырынча эсептер жок", en: "No accounts yet" },
    openFirst: {
      ru: "Откройте первый счёт в форме «Открыть счёт».",
      ky: "Биринчи эсепти «Эсеп ачуу» формасы аркылуу ачыңыз.",
      en: "Open the first account with the form “Open an account”.",
    },
    noTypeAccounts: { ru: "Нет счетов этого типа", ky: "Бул түрдөгү эсептер жок", en: "No accounts of this type" },
    chooseAllOrOpen: {
      ru: "Выберите «Все» или откройте новый счёт этого типа.",
      ky: "«Баары» дегенди тандаңыз же ушул түрдөгү жаңы эсеп ачыңыз.",
      en: "Choose “All” or open a new account of this type.",
    },
    avatarAria: { ru: "{owner}, {type}, баланс {balance:coins}", ky: "{owner}, {type}, баланс {balance:coins}", en: "{owner}, {type}, balance {balance:coins}" },

    // ---------- Move coins ----------
    moveCoins: { ru: "Операции с монетами", ky: "Тыйын операциялары", en: "Move coins" },
    moveCoinsSub: {
      ru: "Пополнить, снять или начислить проценты",
      ky: "Толуктоо, алуу же пайыз кошуу",
      en: "Deposit, withdraw or add savings interest",
    },
    account: { ru: "Счёт", ky: "Эсеп", en: "Account" },
    amount: { ru: "Сумма (монеты)", ky: "Сумма (тыйын)", en: "Amount (coins)" },
    amountPh: { ru: "например, 25", ky: "мисалы, 25", en: "e.g. 25" },
    deposit: { ru: "Пополнить", ky: "Толуктоо", en: "Deposit" },
    withdraw: { ru: "Снять", ky: "Алуу", en: "Withdraw" },
    interest: { ru: "Проценты", ky: "Пайыз", en: "Interest" },
    max: { ru: "Макс", ky: "Макс", en: "Max" },
    hintChoose: { ru: "Выберите счёт.", ky: "Эсепти тандаңыз.", en: "Choose an account." },
    hintOpenFirst: { ru: "Сначала откройте счёт.", ky: "Адегенде эсеп ачыңыз.", en: "Open an account first." },
    hintWithdraw: {
      ru: "Максимум для снятия: {max:coins}{fee}. Баланс не может быть ниже −100.",
      ky: "Эң көп алууга болот: {max:coins}{fee}. Баланс −100дөн төмөн түшпөйт.",
      en: "You can withdraw up to {max:coins}{fee}. The balance cannot go below −100.",
    },
    hintFee: { ru: " (+ комиссия {fee:coins})", ky: " (+{fee:coins} комиссия)", en: " (+{fee:coins} fee)" },
    hintInterest: { ru: " Проценты сейчас: +{amount:coins}.", ky: " Азыркы пайыз: +{amount:coins}.", en: " Interest now: +{amount:coins}." },
    hintNoInterest: {
      ru: " Проценты сейчас: 0 (баланс слишком мал).",
      ky: " Азыркы пайыз: 0 (баланс өтө аз).",
      en: " Interest now: 0 (balance too low).",
    },

    // ---------- Open an account ----------
    openAccount: { ru: "Открыть счёт", ky: "Эсеп ачуу", en: "Open an account" },
    openAccountSub: {
      ru: "Текущий — без комиссий · накопительный — 5%",
      ky: "Учурдагы — комиссиясыз · топтоо — 5%",
      en: "Checking has no fees · savings earns 5%",
    },
    ownerLabel: { ru: "Владелец / никнейм", ky: "Ээси / лакап аты", en: "Owner / nickname" },
    ownerPh: { ru: "например, Айгерим", ky: "мисалы, Айгерим", en: "e.g. Aigerim" },
    accountType: { ru: "Тип счёта", ky: "Эсептин түрү", en: "Account type" },
    initialBalance: { ru: "Начальный баланс (монеты)", ky: "Баштапкы баланс (тыйын)", en: "Initial balance (coins)" },
    openAccountBtn: { ru: "Открыть счёт", ky: "Эсеп ачуу", en: "Open account" },
    promoTitle: { ru: "Откройте накопительный счёт", ky: "Топтоо эсебин ачыңыз", en: "Open a savings account" },
    promoText: { ru: "Получайте 5% на свои монеты", ky: "Тыйындарыңызга 5% пайыз алыңыз", en: "Earn 5% interest on your coins" },

    // ---------- Tracker, tiles ----------
    trackerTitle: { ru: "Динамика баланса", ky: "Баланстын динамикасы", en: "Balance tracker" },
    canWithdraw: { ru: "можно снять", ky: "алууга болот", en: "can withdraw" },
    lastStep: { ru: "{diff} за шаг", ky: "акыркы кадам {diff}", en: "{diff} last step" },
    noHistory: { ru: "Истории баланса пока нет", ky: "Баланстын тарыхы азырынча жок", en: "No balance history yet" },
    chooseToSeeBalance: { ru: "Выберите счёт, чтобы увидеть баланс", ky: "Балансты көрүү үчүн эсепти тандаңыз", en: "Choose an account to see its balance" },
    noStepsYet: { ru: "Шагов пока нет", ky: "Азырынча кадамдар жок", en: "No steps yet" },
    chartAria: {
      ru: "Баланс после последних шагов ({n}): {list}",
      ky: "Акыркы {n} кадамдан кийинки баланс: {list}",
      en: "Balance after the last {n} steps: {list}",
    },
    shortOpen: { ru: "Откр.", ky: "Ачуу", en: "Open" },
    shortDeposit: { ru: "Попол.", ky: "Толук.", en: "In" },
    shortWithdraw: { ru: "Снят.", ky: "Алуу", en: "Out" },
    shortInterest: { ru: "%", ky: "%", en: "%" },
    coinsInBank: { ru: "монет в банке", ky: "банктагы тыйын", en: "coins in the bank" },
    accountsLabel: { ru: "счетов", ky: "эсеп", en: "accounts" },

    // ---------- History ----------
    latestSteps: { ru: "Последние шаги", ky: "Акыркы кадамдар", en: "Latest steps" },
    balanceEveryStep: { ru: "Баланс после каждого шага", ky: "Ар бир кадамдан кийинки баланс", en: "Balance after every step" },
    historyChoose: { ru: "Выберите счёт, чтобы увидеть историю.", ky: "Тарыхты көрүү үчүн эсепти тандаңыз.", en: "Choose an account to see its history." },
    historyNone: { ru: "Истории пока нет.", ky: "Азырынча тарых жок.", en: "No history yet." },
    historyNoSteps: { ru: "В истории пока нет шагов.", ky: "Тарыхта азырынча кадамдар жок.", en: "No steps in the history yet." },
    historyCaption: { ru: "{owner} · {type} · шагов: {n}", ky: "{owner} · {type} · кадам: {n}", en: "{owner} · {type} · {n} steps" },
    kindOpen: { ru: "Счёт открыт", ky: "Эсеп ачылды", en: "Account opened" },
    kindDeposit: { ru: "Пополнение", ky: "Толуктоо", en: "Deposit" },
    kindWithdraw: { ru: "Снятие", ky: "Алуу", en: "Withdrawal" },
    kindInterest: { ru: "Проценты", ky: "Пайыз", en: "Interest" },
    feeShort: { ru: "комиссия {n}", ky: "комиссия {n}", en: "fee {n}" },
    balShort: { ru: "бал. {n}", ky: "бал. {n}", en: "bal {n}" },

    // ---------- Status messages ----------
    loadingYourAccounts: { ru: "Загружаем ваши счета…", ky: "Эсептериңиз жүктөлүүдө…", en: "Loading your accounts…" },
    openingAccount: { ru: "Открываем счёт…", ky: "Эсеп ачылууда…", en: "Opening the account…" },
    accountOpened: {
      ru: "Открыт счёт «{type}» — {owner}, баланс {balance:coins}.",
      ky: "{owner} үчүн «{type}» эсеби ачылды, баланс {balance:coins}.",
      en: "{type} account for {owner} opened with {balance:coins}.",
    },
    depositing: { ru: "Пополняем…", ky: "Толукталууда…", en: "Depositing…" },
    withdrawing: { ru: "Снимаем…", ky: "Алынууда…", en: "Withdrawing…" },
    addingInterest: { ru: "Начисляем проценты…", ky: "Пайыз кошулууда…", en: "Adding interest…" },
    doneDeposit: { ru: "Пополнение: +{amount:coins}.", ky: "{amount:coins} толукталды.", en: "Deposited {amount:coins}." },
    doneWithdraw: { ru: "Снятие: −{amount:coins}{fee}.", ky: "{amount:coins} алынды{fee}.", en: "Withdrew {amount:coins}{fee}." },
    feeNote: { ru: " (комиссия {fee:coins})", ky: " (комиссия {fee:coins})", en: " (fee {fee:coins})" },
    doneInterest: { ru: "Начислены проценты: {amount:coins}.", ky: "Пайыз кошулду: {amount:coins}.", en: "Interest {amount:coins} added." },
    nowHas: { ru: "{done} {owner}: теперь {balance:coins}.", ky: "{done} {owner}: азыр {balance:coins}.", en: "{done} {owner} now has {balance:coins}." },
    checkingSession: { ru: "Проверяем вход…", ky: "Кирүү текшерилүүдө…", en: "Checking your session…" },
    creatingYourAccount: { ru: "Создаём ваш аккаунт…", ky: "Аккаунтуңуз түзүлүүдө…", en: "Creating your account…" },
    welcomeNew: { ru: "Добро пожаловать, {name}! Ваш банк готов.", ky: "Кош келиңиз, {name}! Банкыңыз даяр.", en: "Welcome, {name}! Your bank is ready." },
    welcomeBack: { ru: "С возвращением, {name}!", ky: "Кайра кош келиңиз, {name}!", en: "Welcome back, {name}!" },
    loggedOut: { ru: "Вы вышли из аккаунта.", ky: "Сиз аккаунттан чыктыңыз.", en: "You are logged out." },
    sessionEnded: { ru: "Сеанс завершён. Войдите снова.", ky: "Сеанс бүттү. Кайра кириңиз.", en: "Your session has ended. Please log in again." },
    chooseAccountFirst: { ru: "Сначала выберите счёт.", ky: "Адегенде эсепти тандаңыз.", en: "Choose an account first." },

    // ---------- Errors (page + server) ----------
    nameShort: { ru: "Имя: минимум {min} символа.", ky: "Аты кеминде {min} белгиден турушу керек.", en: "Your name needs at least {min} characters." },
    nameLong: { ru: "Имя: максимум {max} символов.", ky: "Аты эң көп {max} белгиден турат.", en: "Your name can have at most {max} characters." },
    invalidEmail: { ru: "Введите корректный email.", ky: "Туура email жазыңыз.", en: "Enter a valid email." },
    passwordShort: { ru: "Пароль: минимум 8 символов.", ky: "Сырсөз кеминде 8 белгиден турушу керек.", en: "The password needs at least 8 characters." },
    passwordLong: { ru: "Пароль слишком длинный (максимум 128).", ky: "Сырсөз өтө узун (эң көп 128).", en: "The password is too long (max 128)." },
    emailTaken: { ru: "Этот email уже зарегистрирован. Войдите.", ky: "Бул email мурунтан катталган. Кириңиз.", en: "This email already has an account. Log in instead." },
    wrongLogin: { ru: "Неверный email или пароль.", ky: "Email же сырсөз туура эмес.", en: "Wrong email or password." },
    authRequired: { ru: "Пожалуйста, войдите.", ky: "Сураныч, кириңиз.", en: "Please log in." },
    fileProtocol: {
      ru: "Откройте сайт через сервер: запустите «npx wrangler dev» и перейдите на http://localhost:8787.",
      ky: "Сайтты сервер аркылуу ачыңыз: «npx wrangler dev» иштетип, http://localhost:8787 дарегине өтүңүз.",
      en: "Open the site through the server: run “npx wrangler dev” and go to http://localhost:8787.",
    },
    network: {
      ru: "Нет связи с сервером. Проверьте интернет и попробуйте снова.",
      ky: "Сервер менен байланыш жок. Интернетти текшерип, кайра аракет кылыңыз.",
      en: "No connection to the server. Check the internet and try again.",
    },
    serverError: { ru: "Ошибка сервера. Попробуйте ещё раз.", ky: "Сервер катасы. Кайра аракет кылыңыз.", en: "Server error. Please try again." },
    noDb: { ru: "База данных D1 не подключена.", ky: "D1 маалымат базасы туташкан эмес.", en: "The D1 database is not connected." },
    noTables: {
      ru: "В базе нет таблиц: выполните d1_schema.sql (см. README).",
      ky: "Базада таблицалар жок: d1_schema.sql файлын иштетиңиз (README караңыз).",
      en: "The database tables are missing: run d1_schema.sql (see README).",
    },
    checkFailed: {
      ru: "База отклонила значение (баланс не может быть ниже −100).",
      ky: "База бул маанини кабыл алган жок (баланс −100дөн төмөн болбойт).",
      en: "The database refused this value (balance cannot go below −100).",
    },
    sendJson: { ru: "Данные нужно отправлять в формате JSON.", ky: "Маалыматты JSON форматында жөнөтүңүз.", en: "Send the data as JSON." },
    notFound: { ru: "Не найдено.", ky: "Табылган жок.", en: "Not found." },
    accountNotFound: { ru: "Счёт не найден.", ky: "Эсеп табылган жок.", en: "Account not found." },
    tooMany: { ru: "Можно иметь не больше {max} счетов.", ky: "Эң көп {max} эсеп ачууга болот.", en: "You can have at most {max} accounts." },
    badAction: { ru: "Неизвестное действие.", ky: "Белгисиз аракет.", en: "Unknown action." },
    notSavings: {
      ru: "Проценты начисляются только на накопительный счёт.",
      ky: "Пайыз топтоо эсебине гана кошулат.",
      en: "Interest works only for savings accounts.",
    },
    conflict: {
      ru: "Этот счёт изменили в другом месте. Загружены свежие данные — попробуйте снова.",
      ky: "Бул эсеп башка жерде өзгөртүлдү. Жаңы маалымат жүктөлдү — кайра аракет кылыңыз.",
      en: "This account was changed somewhere else. The latest data is loaded — please try again.",
    },

    // ---------- Account numbers ----------
    accountNumber: { ru: "Номер счёта", ky: "Эсептин номери", en: "Account number" },
    copyNumber: { ru: "Скопировать номер", ky: "Номерди көчүрүү", en: "Copy the number" },
    numberCopied: { ru: "Номер {number} скопирован.", ky: "{number} номери көчүрүлдү.", en: "Number {number} copied." },
    copyFailed: { ru: "Не удалось скопировать. Номер: {number}", ky: "Көчүрүү мүмкүн болгон жок. Номер: {number}", en: "Could not copy. The number is {number}" },

    // ---------- Transfers ----------
    transferTitle: { ru: "Переводы", ky: "Которуулар", en: "Transfers" },
    transferSub: {
      ru: "Между своими счетами или другому клиенту по номеру",
      ky: "Өз эсептериңиздин ортосунда же башка кардарга номер боюнча",
      en: "Between your accounts or to another client by number",
    },
    transferModeLegend: { ru: "Куда перевести", ky: "Кайда которуу", en: "Where to send" },
    toOwn: { ru: "Свой счёт", ky: "Өз эсебим", en: "My account" },
    toOther: { ru: "Другому клиенту", ky: "Башка кардарга", en: "Another client" },
    fromAccount: { ru: "Откуда", ky: "Кайдан", en: "From" },
    toAccount: { ru: "Куда", ky: "Кайда", en: "To" },
    recipientNumber: { ru: "Номер счёта получателя", ky: "Алуучунун эсеп номери", en: "Recipient's account number" },
    recipientHint: {
      ru: "10 цифр, например MB 00 0000 0018. Свой номер — в карточке баланса.",
      ky: "10 сан, мисалы MB 00 0000 0018. Өз номериңиз баланс картасында.",
      en: "10 digits, e.g. MB 00 0000 0018. Your own number is on the balance card.",
    },
    recipientChecking: { ru: "Ищем получателя…", ky: "Алуучу изделүүдө…", en: "Looking up the recipient…" },
    recipientFound: { ru: "Получатель: {owner}", ky: "Алуучу: {owner}", en: "Recipient: {owner}" },
    recipientOwn: { ru: "Это ваш счёт: {owner}", ky: "Бул сиздин эсебиңиз: {owner}", en: "This is your account: {owner}" },
    noOtherAccounts: { ru: "Нет другого счёта — откройте ещё один", ky: "Башка эсеп жок — дагы бирөөнү ачыңыз", en: "No other account — open one more" },
    transferBtn: { ru: "Перевести", ky: "Которуу", en: "Send coins" },
    transferHint: { ru: "Можно перевести до {max:coins}{fee}.", ky: "{max:coins} чейин которууга болот{fee}.", en: "You can send up to {max:coins}{fee}." },
    enterRecipient: { ru: "Введите номер счёта получателя.", ky: "Алуучунун эсеп номерин жазыңыз.", en: "Enter the recipient's account number." },
    transferring: { ru: "Переводим монеты…", ky: "Тыйындар которулууда…", en: "Sending coins…" },
    doneTransfer: {
      ru: "Переведено {amount:coins}{fee} → {owner}. На счёте осталось {balance:coins}.",
      ky: "{owner} үчүн {amount:coins} которулду{fee}. Эсепте {balance:coins} калды.",
      en: "Sent {amount:coins}{fee} to {owner}. {balance:coins} left on the account.",
    },
    accountNumberInvalid: { ru: "Неверный номер счёта: проверьте цифры.", ky: "Эсеп номери туура эмес: сандарды текшериңиз.", en: "Wrong account number: check the digits." },
    accountNumberUnknown: { ru: "Счёта с таким номером нет.", ky: "Мындай номердеги эсеп жок.", en: "There is no account with this number." },
    noTarget: { ru: "Выберите, кому перевести.", ky: "Кимге которууну тандаңыз.", en: "Choose who gets the coins." },
    sameAccount: { ru: "Нельзя перевести на тот же счёт.", ky: "Ошол эле эсепке которууга болбойт.", en: "You cannot transfer to the same account." },
    kindTransferOut: { ru: "Перевод → {who}", ky: "Которуу → {who}", en: "Transfer → {who}" },
    kindTransferIn: { ru: "Перевод от {who}", ky: "{who} которду", en: "Transfer from {who}" },
    shortTransfer: { ru: "Перев.", ky: "Котор.", en: "Tr." },

    // ---------- Confirmation ----------
    confirmTransfer: { ru: "Подтвердите перевод", ky: "Которууну ырастаңыз", en: "Confirm the transfer" },
    confirmWithdraw: { ru: "Подтвердите снятие", ky: "Алууну ырастаңыз", en: "Confirm the withdrawal" },
    confirmSub: { ru: "Проверьте данные — операцию нельзя отменить.", ky: "Маалыматты текшериңиз — аракетти артка кайтарууга болбойт.", en: "Check the details — this cannot be undone." },
    confirmFrom: { ru: "Откуда", ky: "Кайдан", en: "From" },
    confirmTo: { ru: "Кому", ky: "Кимге", en: "To" },
    confirmAmount: { ru: "Сумма", ky: "Сумма", en: "Amount" },
    confirmFee: { ru: "Комиссия", ky: "Комиссия", en: "Fee" },
    confirmAfter: { ru: "Баланс после", ky: "Кийинки баланс", en: "Balance after" },
    confirmOk: { ru: "Подтвердить", ky: "Ырастоо", en: "Confirm" },
    cancel: { ru: "Отмена", ky: "Жокко чыгаруу", en: "Cancel" },
    cancelled: { ru: "Операция отменена.", ky: "Аракет жокко чыгарылды.", en: "Cancelled." },
    noFee: { ru: "нет", ky: "жок", en: "none" },

    // ---------- Statement ----------
    historyKindLegend: { ru: "Тип операций", ky: "Аракеттердин түрү", en: "Kind of steps" },
    histAll: { ru: "Все", ky: "Баары", en: "All" },
    histIn: { ru: "Приход", ky: "Кириш", en: "In" },
    histOut: { ru: "Расход", ky: "Чыгаша", en: "Out" },
    historyPeriodLegend: { ru: "Период", ky: "Мезгил", en: "Period" },
    period7: { ru: "7 дн.", ky: "7 күн", en: "7 days" },
    period30: { ru: "30 дн.", ky: "30 күн", en: "30 days" },
    periodAll: { ru: "Всё", ky: "Баары", en: "All time" },
    historyNoMatch: { ru: "Нет операций с такими фильтрами.", ky: "Мындай чыпкалар менен аракеттер жок.", en: "No steps match these filters." },
    historyShown: { ru: "показано {n} из {total}", ky: "{total} ичинен {n} көрсөтүлдү", en: "showing {n} of {total}" },
    downloadCsv: { ru: "Выписка", ky: "Көчүрмө", en: "Statement" },
    downloadCsvTitle: { ru: "Скачать выписку (CSV, для Excel)", ky: "Көчүрмөнү жүктөө (CSV, Excel үчүн)", en: "Download the statement (CSV, for Excel)" },
    csvSaved: { ru: "Выписка скачана: строк — {n}.", ky: "Көчүрмө жүктөлдү: {n} сап.", en: "Statement downloaded: {n} rows." },
    csvDate: { ru: "Дата", ky: "Күнү", en: "Date" },
    csvKind: { ru: "Операция", ky: "Аракет", en: "Step" },
    csvAmount: { ru: "Сумма", ky: "Сумма", en: "Amount" },
    csvFee: { ru: "Комиссия", ky: "Комиссия", en: "Fee" },
    csvBalance: { ru: "Баланс после", ky: "Кийинки баланс", en: "Balance after" },
    csvNumber: { ru: "Счёт контрагента", ky: "Контрагенттин эсеби", en: "Other account" },
    csvParty: { ru: "Контрагент", ky: "Контрагент", en: "Other party" },

    // ---------- Barsik, the snow leopard ----------
    barsikAria: { ru: "Погладить Барсика — снежного барса", ky: "Илбирс Барсикти сылоо", en: "Pet Barsik, the snow leopard" },
    barsikHello: { ru: "Салам! Я Барсик, охраняю монеты 🐾", ky: "Салам! Мен Барсикмин, тыйындарды кайтарам 🐾", en: "Salam! I'm Barsik, I guard the coins 🐾" },
    barsikWake: { ru: "Мяу? Я не спал!", ky: "Мяу? Мен уктаган жокмун!", en: "Meow? I wasn't sleeping!" },
    barsikPet1: { ru: "Мур-мур!", ky: "Мыр-мыр!", en: "Purr!" },
    barsikPet2: { ru: "Ещё! Ещё!", ky: "Дагы! Дагы!", en: "More! More!" },
    barsikPet3: { ru: "Rawr! 🐾", ky: "Rawr! 🐾", en: "Rawr! 🐾" },
    barsikPet4: { ru: "Копи тыйыны! 🪙", ky: "Тыйын топто! 🪙", en: "Save your coins! 🪙" },
    barsikPet5: { ru: "Ниже −100? Никогда!", ky: "−100дөн төмөн? Эч качан!", en: "Below −100? Never!" },
    barsikPets: { ru: "Уже {n} поглаживаний! ❤️", ky: "{n} жолу сыладың! ❤️", en: "{n} pets already! ❤️" },
    barsikDeposit: { ru: "Ура, +{amount:coins}! 🎉", ky: "Ураа, +{amount:coins}! 🎉", en: "Yay, +{amount:coins}! 🎉" },
    barsikWithdraw: { ru: "Ой, монетки ушли…", ky: "Ой, тыйындар кетти…", en: "Oh, the coins are gone…" },
    barsikInterest: { ru: "Проценты капнули ✦", ky: "Пайыз тамчылады ✦", en: "Interest dripped in ✦" },
    barsikTransfer: { ru: "Монеты полетели — бегу следом!", ky: "Тыйындар учту — артынан чуркайм!", en: "Coins are flying — I'll chase them!" },
    barsikOpen: { ru: "Новый счёт! Буду охранять 🛡️", ky: "Жаңы эсеп! Кайтарам 🛡️", en: "A new account! I'll guard it 🛡️" },
    barsikBlocked: { ru: "Нельзя ниже −100! Я слежу 😾", ky: "−100дөн төмөн болбойт! Мен карап турам 😾", en: "Not below −100! I'm watching 😾" },

    // ---------- Bank rule errors from logic.js ----------
    amountEmpty: { ru: "Введите сумму.", ky: "Сумманы жазыңыз.", en: "Enter an amount." },
    amountNotNumber: { ru: "Сумма должна быть числом.", ky: "Сумма сан болушу керек.", en: "Amount must be a number." },
    wholeCoins: { ru: "Только целые монеты (без дробей).", ky: "Бүтүн тыйын гана (бөлчөксүз).", en: "Use whole coins only (no decimals)." },
    amountPositive: { ru: "Сумма должна быть больше 0.", ky: "Сумма 0дөн чоң болушу керек.", en: "Amount must be greater than 0." },
    amountTooLarge: { ru: "Слишком большая сумма (максимум {max}).", ky: "Сумма өтө чоң (эң көп {max}).", en: "Amount is too large (max {max})." },
    initialNotNumber: { ru: "Начальный баланс должен быть числом.", ky: "Баштапкы баланс сан болушу керек.", en: "Initial balance must be a number." },
    initialNegative: { ru: "Начальный баланс не может быть отрицательным.", ky: "Баштапкы баланс терс болбойт.", en: "Initial balance cannot be negative." },
    initialTooLarge: { ru: "Слишком большой начальный баланс (максимум {max}).", ky: "Баштапкы баланс өтө чоң (эң көп {max}).", en: "Initial balance is too large (max {max})." },
    ownerShort: { ru: "Имя владельца: минимум {min} символа.", ky: "Ээсинин аты кеминде {min} белгиден турушу керек.", en: "Owner name needs at least {min} characters." },
    ownerLong: { ru: "Имя владельца: максимум {max} символов.", ky: "Ээсинин аты эң көп {max} белгиден турат.", en: "Owner name can have at most {max} characters." },
    badType: { ru: "Тип счёта: текущий или накопительный.", ky: "Эсептин түрү: учурдагы же топтоо.", en: "Account type must be checking or savings." },
    overdraft: {
      ru: "Отклонено: сумма {amount:coins}, баланс стал бы {after:num}. Минимальный баланс — {floor:num}. Максимум для снятия: {max:coins}.",
      ky: "Четке кагылды: {amount:coins} алынса, баланс {after:num} болот. Эң төмөнкү баланс — {floor:num}. Эң көп алууга болот: {max:coins}.",
      en: "Blocked: {amount:coins} would leave {after:coins}. The lowest allowed balance is {floor:coins}. You can withdraw up to {max:coins}.",
    },
    overdraftFee: {
      ru: "Отклонено: сумма {amount:coins} + комиссия {fee:coins}, баланс стал бы {after:num}. Минимальный баланс — {floor:num}. Максимум для снятия: {max:coins}.",
      ky: "Четке кагылды: {amount:coins} + {fee:coins} комиссия алынса, баланс {after:num} болот. Эң төмөнкү баланс — {floor:num}. Эң көп алууга болот: {max:coins}.",
      en: "Blocked: {amount:coins} + {fee:coins} fee would leave {after:coins}. The lowest allowed balance is {floor:coins}. You can withdraw up to {max:coins}.",
    },
    badBalance: { ru: "Баланс должен быть целым числом не ниже −100.", ky: "Баланс −100дөн кем эмес бүтүн сан болушу керек.", en: "Balance must be a whole number, −100 or more." },
    badRate: { ru: "Процентная ставка должна быть от 0 до 1.", ky: "Пайыздык чен 0дөн 1ге чейин болушу керек.", en: "Interest rate must be between 0 and 1." },
    noInterest: { ru: "Процентов пока нет: баланс слишком мал.", ky: "Азырынча пайыз жок: баланс өтө аз.", en: "No interest yet: the balance is too low." },
  };

  let current = DEFAULT_LANG;
  const listeners = [];

  function lang() {
    return current;
  }

  function locale() {
    return LOCALES[current];
  }

  function has(key) {
    return Object.prototype.hasOwnProperty.call(STRINGS, key);
  }

  // Russian: 1 монета, 2–4 монеты, 5–20 монет, 21 монета…
  function coinWord(n) {
    const abs = Math.abs(n);
    if (current === "ru") {
      const d10 = abs % 10;
      const d100 = abs % 100;
      if (d10 === 1 && d100 !== 11) return "монета";
      if (d10 >= 2 && d10 <= 4 && (d100 < 12 || d100 > 14)) return "монеты";
      return "монет";
    }
    if (current === "ky") return "тыйын";
    return abs === 1 ? "coin" : "coins";
  }

  function number(n) {
    const text = Math.abs(n).toLocaleString(locale());
    return n < 0 ? `−${text}` : text;
  }

  function coins(n) {
    return `${number(n)} ${coinWord(n)}`;
  }

  // t("hintWithdraw", { max: 88, fee: "" })
  function t(key, params = {}) {
    const entry = STRINGS[key];
    if (!entry) return key;
    const template = entry[current] || entry.en;
    return template.replace(/\{(\w+)(?::(\w+))?\}/g, (match, name, format) => {
      if (!(name in params)) return match;
      const value = params[name];
      if (format === "coins") return coins(Number(value));
      if (format === "num") return number(Number(value));
      return String(value);
    });
  }

  // Translates everything marked with data-i18n* inside root.
  function apply(rootNode = document) {
    rootNode.querySelectorAll("[data-i18n]").forEach((node) => { node.textContent = t(node.dataset.i18n); });
    rootNode.querySelectorAll("[data-i18n-html]").forEach((node) => { node.innerHTML = t(node.dataset.i18nHtml); }); // our own strings only
    rootNode.querySelectorAll("[data-i18n-placeholder]").forEach((node) => { node.placeholder = t(node.dataset.i18nPlaceholder); });
    rootNode.querySelectorAll("[data-i18n-title]").forEach((node) => { node.title = t(node.dataset.i18nTitle); });
    rootNode.querySelectorAll("[data-i18n-aria-label]").forEach((node) => { node.setAttribute("aria-label", t(node.dataset.i18nAriaLabel)); });
    document.documentElement.lang = current;
    document.title = t("docTitle");
    document.querySelectorAll("[data-lang]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.lang === current));
    });
  }

  function setLang(next) {
    if (!LOCALES[next] || next === current) return;
    current = next;
    apply();
    listeners.forEach((fn) => fn(current));
  }

  function onChange(fn) {
    listeners.push(fn);
  }

  root.I18N = { t, has, coins, coinWord, number, lang, locale, apply, setLang, onChange, DEFAULT_LANG };
})(globalThis);
