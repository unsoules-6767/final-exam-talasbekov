// =============================================================
// barsik.js — Barsik, the little snow leopard who lives on the page.
// He walks along the bottom of the screen, watches the mouse,
// falls asleep when nobody does anything, can be petted, and reacts
// to the bank: app.js sends "bank:event" (deposit, withdraw,
// interest, transfer, open, blocked).
// Decoration only: he never changes any data.
// =============================================================

(function () {
  "use strict";

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const I18N = window.I18N;
  const t = (key, params) => (I18N ? I18N.t(key, params) : key);

  const SLEEP_AFTER = 25000; // ms without any action → nap

  // The same snow leopard as on the tests page (fur, rosettes, teal eyes).
  const SVG = `
<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
  <ellipse class="shadow" cx="100" cy="194" rx="58" ry="6" fill="#1d1411" opacity="0.12"/>
  <g class="body">
    <g class="tail">
      <path d="M122 156 C162 168 186 138 176 106 C170 88 150 88 150 102" fill="none" stroke="#e9e4da" stroke-width="20" stroke-linecap="round"/>
      <path d="M122 156 C162 168 186 138 176 106 C170 88 150 88 150 102" fill="none" stroke="#6b6157" stroke-width="20" stroke-linecap="butt" stroke-dasharray="3 15" opacity="0.75"/>
    </g>
    <ellipse cx="100" cy="150" rx="44" ry="38" fill="#eeeae2"/>
    <ellipse cx="100" cy="160" rx="25" ry="24" fill="#fbf9f5"/>
    <g fill="none" stroke="#6b6157" stroke-width="2.4">
      <circle cx="68" cy="138" r="4.5"/><circle cx="132" cy="140" r="4.5"/>
      <circle cx="72" cy="160" r="3.5"/><circle cx="129" cy="162" r="3.5"/>
    </g>
    <g class="paw paw-l"><ellipse cx="68" cy="183" rx="18" ry="10" fill="#e3ddd2"/><ellipse cx="87" cy="184" rx="12" ry="9" fill="#f6f3ee"/></g>
    <g class="paw paw-r"><ellipse cx="132" cy="183" rx="18" ry="10" fill="#e3ddd2"/><ellipse cx="113" cy="184" rx="12" ry="9" fill="#f6f3ee"/></g>
    <path d="M83 186 v-4 M88 187 v-5 M109 186 v-4 M114 187 v-5" stroke="#cfc7ba" stroke-width="1.6" stroke-linecap="round"/>
    <g class="head">
      <g class="ear ear-l"><circle cx="66" cy="58" r="15" fill="#eeeae2"/><circle cx="66" cy="59" r="8" fill="#f2c4c4"/><path d="M53 52 a15 15 0 0 1 12 -9" fill="none" stroke="#6b6157" stroke-width="3" stroke-linecap="round"/></g>
      <g class="ear ear-r"><circle cx="134" cy="58" r="15" fill="#eeeae2"/><circle cx="134" cy="59" r="8" fill="#f2c4c4"/><path d="M147 52 a15 15 0 0 0 -12 -9" fill="none" stroke="#6b6157" stroke-width="3" stroke-linecap="round"/></g>
      <ellipse cx="100" cy="90" rx="48" ry="41" fill="#eeeae2"/>
      <g fill="#6b6157">
        <circle cx="92" cy="61" r="2.6"/><circle cx="100" cy="57" r="2.8"/><circle cx="108" cy="61" r="2.6"/>
        <circle cx="84" cy="69" r="2.2"/><circle cx="116" cy="69" r="2.2"/>
      </g>
      <g fill="none" stroke="#6b6157" stroke-width="2.4"><circle cx="62" cy="88" r="4.5"/><circle cx="138" cy="88" r="4.5"/></g>
      <ellipse class="blush" cx="72" cy="106" rx="7" ry="4" fill="#f4b3b8" opacity="0.65"/>
      <ellipse class="blush" cx="128" cy="106" rx="7" ry="4" fill="#f4b3b8" opacity="0.65"/>
      <g class="eyes">
        <ellipse cx="82" cy="90" rx="8" ry="9" fill="#9ec9c2"/>
        <ellipse cx="118" cy="90" rx="8" ry="9" fill="#9ec9c2"/>
        <g class="pupils">
          <ellipse cx="82" cy="91" rx="5" ry="6.5" fill="#2e2420"/>
          <ellipse cx="118" cy="91" rx="5" ry="6.5" fill="#2e2420"/>
          <circle cx="84.5" cy="87.5" r="2.2" fill="#fff"/>
          <circle cx="120.5" cy="87.5" r="2.2" fill="#fff"/>
        </g>
      </g>
      <g class="eyes-shut" fill="none" stroke="#2e2420" stroke-width="2.6" stroke-linecap="round">
        <path d="M74 92 Q82 98 90 92"/><path d="M110 92 Q118 98 126 92"/>
      </g>
      <ellipse cx="100" cy="108" rx="15" ry="11" fill="#fbf9f5"/>
      <path d="M94.5 101 Q100 97.5 105.5 101 Q102.5 106 100 107 Q97.5 106 94.5 101 Z" fill="#e58f9a"/>
      <path class="mouth" d="M100 107 Q100 112 95 113 M100 107 Q100 112 105 113" fill="none" stroke="#6b6157" stroke-width="1.8" stroke-linecap="round"/>
      <ellipse class="mouth-open" cx="100" cy="114" rx="5" ry="4" fill="#8c1526"/>
      <path d="M80 106 L60 103 M80 110 L61 112 M120 106 L140 103 M120 110 L139 112" stroke="#b9b0a3" stroke-width="1.3" stroke-linecap="round"/>
    </g>
  </g>
</svg>`;

  // ---------- Build ----------
  const wrap = document.createElement("div");
  wrap.className = "barsik-home";
  wrap.innerHTML = `
    <span class="barsik-bubble" aria-live="polite"></span>
    <span class="barsik-zzz" aria-hidden="true"><i>z</i><i>z</i><i>Z</i></span>
    <button class="barsik-btn" type="button">${SVG}</button>`;
  document.body.append(wrap);

  const button = wrap.querySelector(".barsik-btn");
  const bubble = wrap.querySelector(".barsik-bubble");
  const pupils = wrap.querySelector(".pupils");

  function updateLabel() {
    button.setAttribute("aria-label", t("barsikAria"));
    button.title = t("barsikAria");
  }

  // ---------- Speech ----------
  let bubbleTimer = null;
  function say(key, params, ms = 2800) {
    bubble.textContent = t(key, params);
    bubble.classList.add("show");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove("show"), ms);
  }

  // Plays a one-time CSS animation class (jump, oops, …).
  function play(className, ms) {
    if (calm) return;
    wrap.classList.remove(className);
    void wrap.offsetWidth;
    wrap.classList.add(className);
    setTimeout(() => wrap.classList.remove(className), ms);
  }

  function burst(symbol, count = 3, cls = "") {
    if (calm) return;
    for (let i = 0; i < count; i += 1) {
      const p = document.createElement("span");
      p.className = `barsik-particle ${cls}`;
      p.textContent = symbol;
      p.style.setProperty("--dx", `${(i - (count - 1) / 2) * 24}px`);
      p.style.animationDelay = `${i * 90}ms`;
      wrap.append(p);
      p.addEventListener("animationend", () => p.remove());
    }
  }

  function setMood(mood, ms) {
    wrap.classList.remove("is-happy", "is-sad");
    if (mood) wrap.classList.add(`is-${mood}`);
    clearTimeout(setMood.timer);
    if (mood && ms) setMood.timer = setTimeout(() => wrap.classList.remove(`is-${mood}`), ms);
  }

  // ---------- Walking along the bottom ----------
  let x = 0; // left edge in px
  let walkTimer = null;

  function maxX() {
    return Math.max(0, window.innerWidth - wrap.offsetWidth - 8);
  }

  function place(newX, speed = 70) {
    newX = Math.max(8, Math.min(maxX(), newX));
    const distance = Math.abs(newX - x);
    if (distance < 4) return 0;
    const ms = calm ? 0 : Math.round((distance / speed) * 1000);
    wrap.style.setProperty("--dir", newX > x ? 1 : -1);
    wrap.style.transitionDuration = `${ms}ms`;
    if (ms) wrap.classList.add("is-walking");
    x = newX;
    wrap.style.transform = `translateX(${x}px)`;
    // the bubble goes to the side that has room
    wrap.classList.toggle("bubble-left", x > window.innerWidth / 2);
    clearTimeout(place.stop);
    place.stop = setTimeout(() => wrap.classList.remove("is-walking"), ms);
    return ms;
  }

  function wander() {
    clearTimeout(walkTimer);
    walkTimer = setTimeout(() => {
      if (!wrap.classList.contains("is-asleep") && !document.hidden && Math.random() < 0.6) {
        const span = Math.min(260, window.innerWidth * 0.4);
        place(x + (Math.random() < 0.5 ? -1 : 1) * (60 + Math.random() * span));
      }
      wander();
    }, 5000 + Math.random() * 7000);
  }

  // ---------- Sleep ----------
  let idleTimer = null;
  function fallAsleep() {
    wrap.classList.add("is-asleep");
    bubble.classList.remove("show");
  }

  function poke() {
    clearTimeout(idleTimer);
    if (wrap.classList.contains("is-asleep")) {
      wrap.classList.remove("is-asleep");
      say("barsikWake", {}, 1800);
    }
    idleTimer = setTimeout(fallAsleep, SLEEP_AFTER);
  }

  // ---------- Eyes follow the mouse ----------
  function look(event) {
    const box = button.getBoundingClientRect();
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height * 0.45);
    const dist = Math.hypot(dx, dy) || 1;
    const reach = Math.min(1, dist / 300);
    pupils.style.transform = `translate(${(dx / dist) * 3 * reach}px, ${(dy / dist) * 2.5 * reach}px)`;
  }

  // ---------- Petting ----------
  let pets = 0;
  button.addEventListener("click", () => {
    poke();
    pets += 1;
    play("is-pounce", 650);
    burst("♥", 3, "heart");
    if (pets % 10 === 0) say("barsikPets", { n: pets });
    else say(`barsikPet${((pets - 1) % 5) + 1}`);
  });

  // ---------- Bank events from app.js ----------
  document.addEventListener("bank:event", (event) => {
    poke();
    const { type, amount } = event.detail || {};
    if (type === "deposit") {
      setMood("happy", 4000);
      play("is-jump", 900);
      burst("🪙", 3);
      say("barsikDeposit", { amount });
    } else if (type === "withdraw") {
      play("is-oops", 700);
      say("barsikWithdraw");
    } else if (type === "interest") {
      setMood("happy", 4000);
      play("is-jump", 900);
      burst("✦", 4, "sparkle");
      say("barsikInterest");
    } else if (type === "transfer") {
      burst("🪙", 2);
      say("barsikTransfer");
      place(x > window.innerWidth / 2 ? 8 : maxX(), 420); // runs after the coins
    } else if (type === "open") {
      setMood("happy", 3000);
      play("is-jump", 900);
      burst("✦", 3, "sparkle");
      say("barsikOpen");
    } else if (type === "blocked") {
      setMood("sad", 3500);
      play("is-oops", 700);
      say("barsikBlocked", {}, 3500);
    }
  });

  // ---------- Start ----------
  ["pointerdown", "keydown", "scroll"].forEach((name) => window.addEventListener(name, poke, { passive: true }));
  window.addEventListener("pointermove", (event) => {
    look(event);
    if (wrap.classList.contains("is-asleep")) return; // moving the mouse alone does not wake him
    poke();
  }, { passive: true });
  window.addEventListener("resize", () => place(Math.min(x, maxX())));
  if (I18N) I18N.onChange(updateLabel);

  updateLabel();
  wrap.style.transitionDuration = "0ms";
  x = maxX();
  wrap.style.transform = `translateX(${x}px)`;
  wrap.classList.add("bubble-left");
  poke();
  setTimeout(() => say("barsikHello", {}, 3500), 1200);
  if (!calm) wander();
})();
