import { getAccountsByUser } from "../api.js";
import { user } from "../layout.js";

const currencyFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const ACCOUNT_TYPE_LABELS = {
  savings: "Ahorros",
  current: "Corriente",
};

const STATUS_META = {
  active: { label: "Activa", dot: "bg-brand-income" },
  inactive: { label: "Inactiva", dot: "bg-brand-warning" },
  blocked: { label: "Bloqueada", dot: "bg-brand-expense" },
  suspended: { label: "Suspendida", dot: "bg-brand-expense" },
};

const LOCK_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </svg>`;

const EYE_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M2.6 12S6.2 6.2 12 6.2 21.4 12 21.4 12 17.8 17.8 12 17.8 2.6 12 2.6 12Z" />
    <circle cx="12" cy="12" r="2.7" />
  </svg>`;

const EYE_OFF_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="m3 3 18 18" />
    <path d="M10.6 6.3A10.8 10.8 0 0 1 12 6.2c5.8 0 9.4 5.8 9.4 5.8a17.6 17.6 0 0 1-3.5 3.9" />
    <path d="M6.3 7.7A17.3 17.3 0 0 0 2.6 12S6.2 17.8 12 17.8a10.2 10.2 0 0 0 3.5-.6" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </svg>`;

const WALLET_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="h-6 w-6">
    <path d="M3.5 8.5A2.5 2.5 0 0 1 6 6h11a2 2 0 0 1 2 2v1" />
    <path d="M3.5 8.5v8A2.5 2.5 0 0 0 6 19h12a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2H4.5" />
    <path d="M16.5 14.5h.01" />
  </svg>`;

const ARROW_RIGHT = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="h-4 w-4">
    <path d="M5 12h14" />
    <path d="m13 6 6 6-6 6" />
  </svg>`;

const CARDS_LAYOUT = "product-cards grid grid-cols-2 gap-3 md:gap-5";

const CARD_WIDTH = "w-full min-w-0";

function setText(selector, value) {
  document.querySelectorAll(selector).forEach((element) => {
    element.textContent = value;
  });
}

function formatMoney(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) return "—";

  return currencyFormatter.format(amount).replace(/\u00A0/g, " ");
}

function getInitials(name) {
  return String(name ?? "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function capitalize(value) {
  const text = String(value ?? "").trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "Activa";
}

function getLast4(number) {
  return String(number ?? "").replace(/\D/g, "").slice(-4);
}

function formatAccountNumber(number) {
  return String(number ?? "")
    .replace(/\D/g, "")
    .replace(/(\d{4})(?=\d)/g, "$1 ")
    .trim();
}

function getStatusMeta(status) {
  return STATUS_META[status] ?? { label: capitalize(status), dot: "bg-brand-muted" };
}

function renderUser(user) {
  const name = String(user.name ?? "").trim() || "Cliente BigBank";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Buenos días," : hour < 19 ? "Buenas tardes," : "Buenas noches,";

  setText("[data-greeting]", greeting);
  setText("[data-user-name]", name);
  setText("[data-user-initials]", getInitials(name) || "BB");
}

function accountCardMarkup(account, index) {
  const isSavings = account.type === "savings";
  const typeLabel = ACCOUNT_TYPE_LABELS[account.type] ?? "Cuenta";
  const status = getStatusMeta(account.status);
  const statusKey = String(account.status || "active").toLowerCase();
  const isLocked = statusKey === "blocked" || statusKey === "suspended";
  const last4 = getLast4(account.number);
  const fullNumber = formatAccountNumber(account.number);
  const balance = formatMoney(account.balance);
  const variant = isSavings ? "product-card--savings" : "product-card--current";

  return `
    <article
      aria-label="Cuenta de ${typeLabel} terminada en ${last4 || "----"}, saldo ${balance}, ${status.label.toLowerCase()}"
      class="product-card ${variant} ${CARD_WIDTH} flex h-52 flex-col justify-between p-5 lg:h-56"
      data-status="${statusKey}"
      style="--card-index: ${index}"
    >
      <span class="product-card__glow" aria-hidden="true"></span>
      <span class="product-card__hatch" aria-hidden="true"></span>
      <span class="product-card__monogram" aria-hidden="true">${isLocked ? LOCK_ICON : "BB"}</span>

      <span class="product-card__logo" aria-hidden="true">Big<span class="product-card__logo-accent">Bank</span></span>

      <div class="product-card__head relative z-10 flex items-center justify-between gap-3">
        <span class="product-card__type">${typeLabel}</span>
        <span class="product-card__status">
          <span class="product-card__dot ${status.dot}" aria-hidden="true"></span>
          ${status.label}
        </span>
      </div>

      <p class="product-card__number relative z-10" aria-hidden="true">
        <span class="product-card__number-masked"><span class="product-card__mask">****</span>${last4 || "••••"}</span>
        <span class="product-card__number-full">${fullNumber || "••••"}</span>
      </p>

      ${
        isLocked
          ? ""
          : `<button
        type="button"
        class="product-card__eye"
        data-reveal-number
        aria-label="Mostrar número completo de la cuenta"
        aria-pressed="false"
      >
        ${EYE_ICON}
      </button>`
      }

      <div class="product-card__bottom relative z-10 flex items-end justify-between gap-3">
        <div class="min-w-0">
          <p class="product-card__label">Saldo disponible</p>
          <p class="product-card__balance">${balance}</p>
        </div>
      </div>
    </article>`;
}

function bindCardActions(container) {
  container.querySelectorAll("[data-reveal-number]").forEach((button) => {
    button.addEventListener("click", () => {
      const card = button.closest(".product-card");
      const number = card?.querySelector(".product-card__number");
      if (!number) return;

      const revealed = button.getAttribute("aria-pressed") === "true";

      number.classList.toggle("is-revealed", !revealed);
      button.setAttribute("aria-pressed", String(!revealed));
      button.setAttribute(
        "aria-label",
        revealed
          ? "Mostrar número completo de la cuenta"
          : "Ocultar número completo de la cuenta",
      );
      button.innerHTML = revealed ? EYE_ICON : EYE_OFF_ICON;
    });
  });
}

function renderAccountCards(accounts) {
  const container = document.querySelector("[data-accounts-cards]");
  if (!container) return;

  container.removeAttribute("aria-busy");

  if (!accounts.length) {
    container.innerHTML = `
      <div class="relative overflow-hidden rounded-[1.25rem] border border-brand-border bg-linear-to-br from-brand-white via-brand-white to-brand-yellow-soft px-5 py-8 text-center lg:px-10">
        <span class="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full bg-brand-yellow/25 blur-2xl" aria-hidden="true"></span>
        <span class="pointer-events-none absolute -bottom-16 -left-12 h-40 w-40 rounded-full bg-brand-navy/5 blur-2xl" aria-hidden="true"></span>

        <span class="relative mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-yellow text-brand-navy shadow-[0_14px_28px_-14px_rgba(255,220,0,0.9)]">
          ${WALLET_ICON}
        </span>

        <h3 class="relative mt-4 text-lg">Aún no tienes productos</h3>
        <p class="relative mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-brand-muted">
          Abre tu primera cuenta y empieza a gestionar tu plata con BigBank.
        </p>

        <a
          href="./cuentas.html"
          class="relative mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-brand-navy px-6 py-2.5 text-sm font-bold text-brand-white shadow-[0_14px_28px_-16px_rgba(3,42,85,0.9)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-navy-hover"
        >
          Abrir una cuenta
          ${ARROW_RIGHT}
        </a>
      </div>`;
    return;
  }

  container.innerHTML = `
    <div class="${CARDS_LAYOUT}">
      ${accounts.map(accountCardMarkup).join("")}
    </div>`;
}

function skeletonMarkup() {
  return `
    <div class="${CARDS_LAYOUT}">
      <div class="h-44 ${CARD_WIDTH} animate-pulse rounded-[1.25rem] bg-brand-border/40 md:h-52 lg:h-56"></div>
      <div class="h-44 ${CARD_WIDTH} animate-pulse rounded-[1.25rem] bg-brand-border/40 md:h-52 lg:h-56"></div>
    </div>`;
}

function renderAccountsError() {
  const container = document.querySelector("[data-accounts-cards]");
  if (!container) return;

  container.removeAttribute("aria-busy");
  container.innerHTML = `
    <div class="rounded-2xl border border-brand-border bg-brand-white p-5 text-center">
      <p class="text-sm font-semibold text-brand-navy">No pudimos cargar tus productos</p>
      <p class="mt-1 text-xs text-brand-muted">Revisa tu conexión e inténtalo de nuevo.</p>
      <button
        type="button"
        data-retry-accounts
        class="mt-4 rounded-full bg-brand-navy px-4 py-2 text-xs font-bold text-brand-white transition-colors hover:bg-brand-navy-hover"
      >
        Reintentar
      </button>
    </div>`;

  container.querySelector("[data-retry-accounts]")?.addEventListener("click", () => {
    container.setAttribute("aria-busy", "true");
    container.innerHTML = skeletonMarkup();
    setText("[data-total-balance]", "Cargando...");
    setText("[data-accounts-summary]", "Cargando tus cuentas...");
    void loadDashboard();
  });
}

function renderBalance(accounts) {
  const total = accounts.reduce((sum, account) => {
    const balance = Number(account.balance);
    return Number.isFinite(balance) ? sum + balance : sum;
  }, 0);

  const count = accounts.length;

  setText("[data-total-balance]", formatMoney(total));
  setText(
    "[data-accounts-summary]",
    count
      ? `Consolidado de ${count} ${count === 1 ? "cuenta" : "cuentas"}`
      : "Aún no tienes cuentas registradas",
  );
}

async function loadDashboard() {
  try {
    const response = await getAccountsByUser(user.id);
    const accounts = (Array.isArray(response) ? response : []).filter(
      (account) => String(account.userId) === String(user.id),
    );

    renderBalance(accounts);
    renderAccountCards(accounts);
  } catch (error) {
    console.error("No se pudo cargar la información del usuario:", error);
    setText("[data-total-balance]", "—");
    setText("[data-accounts-summary]", "No se pudo cargar el saldo");
    renderAccountsError();
  }
}

if (user) {
  renderUser(user);
  await loadDashboard();
}
