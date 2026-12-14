import Swal from "sweetalert2";
import { getAccountsByUser, getTransactionsByAccount } from "./api.js";
import { user } from "./layout.js";

const accountsListEl = document.getElementById("accounts-list");
const accountDetailEl = document.getElementById("account-detail");
const transactionsListEl = document.getElementById("transactions-list");
const previousAccountButton = document.querySelector("[data-accounts-previous]");
const nextAccountButton = document.querySelector("[data-accounts-next]");

const ACCOUNT_TYPE_LABELS = {
  savings: "Ahorros",
  current: "Corriente",
  checking: "Corriente",
};

const STATUS_META = {
  active: { label: "Activa", dot: "bg-brand-income" },
  inactive: { label: "Inactiva", dot: "bg-brand-warning" },
  blocked: { label: "Bloqueada", dot: "bg-brand-expense" },
  suspended: { label: "Suspendida", dot: "bg-brand-expense" },
};

const OUTFLOW_TYPES = new Set(["withdrawal", "withdraw", "transfer_out", "debit"]);

let selectedAccountId = null;

function formatCurrency(amount) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(amount ?? 0));
}

function formatTransactionDate(value) {
  if (value === null || value === undefined || value === "") return "Fecha no disponible";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Fecha no disponible";

  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Bogota",
  }).format(date);
}

function getAccountTypeLabel(type) {
  return ACCOUNT_TYPE_LABELS[String(type ?? "").trim().toLowerCase()] ?? "Cuenta";
}

function getAccountStatus(status) {
  const key = String(status ?? "active").trim().toLowerCase();
  return STATUS_META[key] ?? {
    label: "No disponible",
    dot: "bg-brand-muted",
  };
}

function updateCarouselControls() {
  const hasMultipleAccounts = accountsListEl.children.length > 1;
  previousAccountButton.hidden = !hasMultipleAccounts;
  nextAccountButton.hidden = !hasMultipleAccounts;
  previousAccountButton.disabled = accountsListEl.scrollLeft <= 1;
  nextAccountButton.disabled =
    accountsListEl.scrollLeft + accountsListEl.clientWidth >= accountsListEl.scrollWidth - 1;
}

function scrollAccounts(direction) {
  const firstCard = accountsListEl.querySelector("[data-account-id]");
  if (!firstCard) return;

  const gap = Number.parseFloat(getComputedStyle(accountsListEl).columnGap) || 0;
  accountsListEl.scrollBy({
    left: direction * (firstCard.getBoundingClientRect().width + gap),
    behavior: "smooth",
  });
}

function updateSelectedCard() {
  accountsListEl.querySelectorAll("[data-account-id]").forEach((card) => {
    const isSelected = String(card.dataset.accountId) === String(selectedAccountId);
    card.setAttribute("aria-pressed", String(isSelected));
    card.classList.toggle("ring-2", isSelected);
    card.classList.toggle("ring-brand-yellow", isSelected);
    card.classList.toggle("ring-offset-2", isSelected);
    card.classList.toggle("ring-offset-brand-surface", isSelected);
  });
}

function renderAccounts(accounts) {
  accountsListEl.innerHTML = "";

  if (!accounts.length) {
    accountsListEl.innerHTML = `<p class="text-brand-muted text-sm">No tienes cuentas registradas.</p>`;
    accountDetailEl.innerHTML = `<p class="text-brand-muted">Sin cuenta seleccionada.</p>`;
    transactionsListEl.innerHTML = "";
    updateCarouselControls();
    return;
  }

  accounts.forEach((account, index) => {
    const isSelected = String(account.id) === String(selectedAccountId);
    const typeLabel = getAccountTypeLabel(account.type);
    const status = getAccountStatus(account.status);
    const statusKey = String(account.status || "active").toLowerCase();
    const isSavings = account.type === "savings";
    const accountNumber = String(account.number ?? "").replace(/\D/g, "");
    const lastFour = accountNumber.slice(-4) || "••••";
    const balance = formatCurrency(account.balance);
    const card = document.createElement("button");
    card.type = "button";
    card.dataset.accountId = account.id;
    card.setAttribute("aria-pressed", String(isSelected));
    card.setAttribute(
      "aria-label",
      `Cuenta ${typeLabel} terminada en ${lastFour}, saldo ${balance}, ${status.label}`,
    );
    card.dataset.status = statusKey;
    card.style.setProperty("--card-index", index);
    card.className = `product-card ${
      isSavings ? "product-card--savings" : "product-card--current"
    } account-carousel__card flex h-52 basis-[88%] shrink-0 snap-center flex-col justify-between p-5 text-left md:basis-[72%] lg:basis-full ${
      isSelected ? "ring-2 ring-brand-yellow ring-offset-2 ring-offset-brand-surface" : ""
    }`;

    card.innerHTML = `
      <span class="product-card__glow" aria-hidden="true"></span>
      <span class="product-card__hatch" aria-hidden="true"></span>
      <span class="product-card__monogram" aria-hidden="true">BB</span>
      <span class="product-card__logo" aria-hidden="true">Big<span class="product-card__logo-accent">Bank</span></span>

      <span class="product-card__head relative z-10 flex items-center justify-between gap-3">
        <span class="product-card__type">${typeLabel}</span>
        <span class="product-card__status">
          <span class="product-card__dot ${status.dot}" aria-hidden="true"></span>
          ${status.label}
        </span>
      </span>

      <span class="product-card__number-row relative z-10">
        <span class="product-card__number" aria-hidden="true">
          <span class="product-card__number-masked"><span class="product-card__mask">****</span>${lastFour}</span>
        </span>
      </span>

      <span class="product-card__bottom relative z-10 flex items-end justify-between gap-3">
        <span class="min-w-0">
          <span class="product-card__label block">Saldo disponible</span>
          <span class="product-card__balance block">${balance}</span>
        </span>
        <span class="text-xs font-bold uppercase tracking-wider">Ver detalle</span>
      </span>
    `;

    card.addEventListener("click", () => selectAccount(account));
    accountsListEl.appendChild(card);
  });
  updateCarouselControls();
}

function renderAccountDetail(account) {
  const status = getAccountStatus(account.status);
  accountDetailEl.innerHTML = `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <span class="text-xs text-brand-muted block">Número de cuenta</span>
        <strong class="text-base">${account.number ?? account.id}</strong>
      </div>
      <div>
        <span class="text-xs text-brand-muted block">Tipo</span>
        <strong class="text-base">${getAccountTypeLabel(account.type)}</strong>
      </div>
      <div>
        <span class="text-xs text-brand-muted block">Estado</span>
        <strong class="text-base">${status.label}</strong>
      </div>
      <div>
        <span class="text-xs text-brand-muted block">Saldo disponible</span>
        <strong class="text-lg text-brand-navy">${formatCurrency(account.balance)}</strong>
      </div>
    </div>
  `;
}

function renderTransactions(transactions, accountId) {
  // Refuerzo en cliente: garantiza que solo se muestren movimientos de este accountId
  const filtered = transactions.filter((tx) => String(tx.accountId) === String(accountId));
  transactionsListEl.innerHTML = "";

  if (!filtered.length) {
    transactionsListEl.innerHTML = `
      <p class="p-4 rounded-lg border border-brand-border bg-brand-white text-brand-muted text-sm">
        Esta cuenta no registra movimientos.
      </p>
    `;
    return;
  }

  for (const tx of filtered) {
    const row = document.createElement("div");
    row.className =
      "p-3 rounded-lg border border-brand-border bg-brand-white flex items-center justify-between gap-2 sm:gap-4";
    const amount = Number(tx.amount ?? 0);
    const type = String(tx.type ?? "").toLowerCase();
    const isOutgoing = OUTFLOW_TYPES.has(type) || amount < 0;
    const amountLabel = `${isOutgoing ? "-" : ""}${formatCurrency(Math.abs(amount))}`;

    row.innerHTML = `
      <div class="min-w-0 flex-1">
        <p class="font-medium">${tx.description ?? tx.type ?? "Movimiento"}</p>
        <p class="text-xs text-brand-muted">${formatTransactionDate(tx.date)}</p>
      </div>
      <span class="shrink-0 whitespace-nowrap text-right text-sm font-semibold tabular-nums sm:text-base ${isOutgoing ? "text-brand-expense" : "text-brand-income"}">
        ${amountLabel}
      </span>
    `;
    transactionsListEl.appendChild(row);
  }
}

async function selectAccount(account) {
  selectedAccountId = account.id;
  updateSelectedCard();
  renderAccountDetail(account);
  transactionsListEl.innerHTML = `<p class="text-sm text-brand-muted">Cargando movimientos...</p>`;

  try {
    const transactions = await getTransactionsByAccount(account.id);
    renderTransactions(transactions, account.id);
  } catch (error) {
    console.error("Error al cargar movimientos:", error);
    transactionsListEl.innerHTML = `<p class="text-sm text-brand-expense">No se pudieron cargar los movimientos.</p>`;
  }
}

previousAccountButton.addEventListener("click", () => scrollAccounts(-1));
nextAccountButton.addEventListener("click", () => scrollAccounts(1));
accountsListEl.addEventListener("scroll", updateCarouselControls, { passive: true });
window.addEventListener("resize", updateCarouselControls);

async function init() {
  if (!user?.id) return;

  try {
    const accounts = await getAccountsByUser(user.id);
    selectedAccountId = accounts[0]?.id ?? null;
    renderAccounts(accounts);

    if (accounts[0]) {
      await selectAccount(accounts[0], accounts);
    }
  } catch (error) {
    console.error("Error al cargar cuentas:", error);
    await Swal.fire({
      icon: "error",
      title: "Error de conexión",
      text: "No se pudieron cargar tus cuentas. Verifica que JSON Server esté activo.",
      confirmButtonColor: "#032A55",
    });
  }
}

if (user) init();