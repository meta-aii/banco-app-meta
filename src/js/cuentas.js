import Swal from "sweetalert2";
import {
  createAccount,
  deleteAccount,
  getAccountsByUser,
  getTransactionsByAccount,
  updateAccount,
} from "./api.js";
import { isAccountBlocked } from "./accountStatus.js";
import { user } from "./layout.js";
import { openTransactionModal } from "./components/transaction-modal.js";

const accountsListEl = document.getElementById("accounts-list");
const accountsCountEl = document.getElementById("accounts-count");
const accountDetailEl = document.getElementById("account-detail");
const accountDetailHintEl = document.getElementById("account-detail-hint");
const transactionsListEl = document.getElementById("transactions-list");
const transactionsCountEl = document.getElementById("transactions-count");
const openAccountButton = document.querySelector("[data-open-account]");

const ACCOUNT_TYPE_LABELS = {
  savings: "Ahorros",
  current: "Corriente",
  checking: "Corriente",
};

const STATUS_META = {
  active: { label: "Activa", dot: "bg-brand-income", pill: "bg-brand-income/10 text-brand-income" },
  inactive: { label: "Inactiva", dot: "bg-brand-warning", pill: "bg-brand-warning/10 text-brand-warning" },
  blocked: { label: "Bloqueada", dot: "bg-brand-expense", pill: "bg-brand-expense/10 text-brand-expense" },
  suspended: {
    label: "Suspendida",
    dot: "bg-brand-expense",
    pill: "bg-brand-expense/10 text-brand-expense",
  },
};

const OUTFLOW_TYPES = new Set(["withdrawal", "withdraw", "transfer_out", "debit"]);

const LOCK_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </svg>`;

const ARROW_RIGHT_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M5 12h14" />
    <path d="m13 6 6 6-6 6" />
  </svg>`;

const TRASH_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M4 7h16" />
    <path d="M9 7V4.5h6V7" />
    <path d="m6.5 7 .8 12a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4l.8-12" />
    <path d="M10 11v5.5" />
    <path d="M14 11v5.5" />
  </svg>`;

let selectedAccountId = null;
let accounts = [];
let selectionRequestId = 0;

function formatCurrency(amount) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(amount ?? 0));
}

function generateAccountNumber() {
  const existingNumbers = new Set(accounts.map((account) => String(account.number ?? "")));
  const userPrefix = String(user.id).padStart(2, "0").slice(-2);

  for (let attempt = 0; attempt < 100; attempt += 1) {
    const randomPart = crypto.getRandomValues(new Uint32Array(1))[0] % 10_000_000;
    const number = `4${userPrefix}${String(randomPart).padStart(7, "0")}`;

    if (!existingNumbers.has(number)) return number;
  }

  throw new Error("No se pudo generar un número de cuenta único");
}

function formatAccountNumber(number) {
  return String(number ?? "")
    .replace(/\D/g, "")
    .replace(/(\d{4})(?=\d)/g, "$1 ")
    .trim();
}

function getLastFour(account) {
  return String(account?.number ?? "").replace(/\D/g, "").slice(-4) || "••••";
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
  return (
    STATUS_META[key] ?? {
      label: "No disponible",
      dot: "bg-brand-muted",
      pill: "bg-brand-surface text-brand-muted",
    }
  );
}

function canToggleStatus(statusKey) {
  return statusKey === "active" || statusKey === "blocked";
}

function getStatusKey(account) {
  return String(account?.status ?? "active").trim().toLowerCase();
}

function updateAccountsCount() {
  if (!accountsCountEl) return;
  accountsCountEl.textContent = `${accounts.length} ${
    accounts.length === 1 ? "cuenta" : "cuentas"
  }`;
}

function switchMarkup(account, statusKey, lastFour) {
  if (!canToggleStatus(statusKey)) return "";

  const isBlocked = statusKey === "blocked";

  return `
    <button
      type="button"
      data-toggle-status
      role="switch"
      aria-checked="${isBlocked}"
      aria-label="${isBlocked ? "Desbloquear" : "Bloquear"} la cuenta terminada en ${lastFour}"
      class="account-card__switch"
    >
      <span class="account-card__switch-track" aria-hidden="true">
        <span class="account-card__switch-thumb"></span>
      </span>
      <span>${isBlocked ? "Desbloquear" : "Bloquear"}</span>
    </button>`;
}

function accountCardMarkup(account, index) {
  const typeLabel = getAccountTypeLabel(account.type);
  const status = getAccountStatus(account.status);
  const statusKey = getStatusKey(account);
  const isLocked = statusKey === "blocked" || statusKey === "suspended";
  const isSavings = String(account.type ?? "").toLowerCase() === "savings";
  const lastFour = getLastFour(account);
  const balance = formatCurrency(account.balance);
  const isSelected = String(account.id) === String(selectedAccountId);
  const variant = isSavings ? "product-card--savings" : "product-card--current";
  const ariaLabel = `Cuenta de ${typeLabel} terminada en ${lastFour}, saldo ${balance}, ${status.label.toLowerCase()}`;

  return `
    <article
      class="product-card ${variant} account-card ${
        isSelected ? "is-selected" : ""
      }"
      data-account-id="${account.id}"
      data-status="${statusKey}"
      role="listitem"
      style="--card-index: ${index};"
    >
      <button
        type="button"
        data-select-account
        class="account-card__hit"
        aria-controls="account-detail"
        aria-expanded="${isSelected}"
        aria-label="Ver el detalle de la ${ariaLabel}"
      >
        <span class="sr-only">Ver detalle de la ${ariaLabel}</span>
      </button>

      <span class="product-card__glow" aria-hidden="true"></span>
      <span class="product-card__hatch" aria-hidden="true"></span>
      <span class="product-card__monogram" aria-hidden="true">${isLocked ? LOCK_ICON : "BB"}</span>
      <span class="product-card__logo" aria-hidden="true">Big<span class="product-card__logo-accent">Bank</span></span>

      <div class="account-card__content">
        <div class="account-card__head">
          <div class="min-w-0">
            <p class="account-card__name">${typeLabel}</p>
            <p class="product-card__status account-card__status">
              <span class="product-card__dot ${status.dot}" aria-hidden="true"></span>
              ${status.label}
            </p>
          </div>
          <p class="account-card__number">•••• ${lastFour}</p>
        </div>

        <div class="account-card__balance-wrap">
          <p class="product-card__label">Saldo disponible</p>
          <p class="account-card__balance">${balance}</p>
        </div>

        <div class="account-card__footer">
          ${switchMarkup(account, statusKey, lastFour)}
          <span class="account-card__hint">
            Ver detalle
            ${ARROW_RIGHT_ICON}
          </span>
        </div>
      </div>
    </article>`;
}

function bindCardActions() {
  accountsListEl.querySelectorAll("[data-select-account]").forEach((button) => {
    button.addEventListener("click", () => {
      const accountId = button.closest("[data-account-id]")?.dataset.accountId;
      const account = accounts.find((item) => String(item.id) === String(accountId));
      if (account) selectAccount(account, { userInitiated: true });
    });
  });

  accountsListEl.querySelectorAll("[data-toggle-status]").forEach((button) => {
    button.addEventListener("click", () => {
      const accountId = button.closest("[data-account-id]")?.dataset.accountId;
      const account = accounts.find((item) => String(item.id) === String(accountId));
      if (account) toggleAccountStatus(account, button);
    });
  });
}

function updateSelectedCard() {
  accountsListEl.querySelectorAll("[data-account-id]").forEach((card) => {
    const isSelected = String(card.dataset.accountId) === String(selectedAccountId);
    card.classList.toggle("is-selected", isSelected);
    card
      .querySelector("[data-select-account]")
      ?.setAttribute("aria-expanded", String(isSelected));
  });
}

function renderAccounts() {
  updateAccountsCount();
  accountsListEl.innerHTML = "";

  if (!accounts.length) {
    accountsListEl.innerHTML = `
      <div class="rounded-2xl border border-brand-border bg-brand-white p-5 text-center">
        <p class="text-sm font-semibold text-brand-navy">No tienes cuentas registradas</p>
        <p class="mt-1 text-xs text-brand-muted">Cuando abras una cuenta aparecerá aquí.</p>
      </div>`;
    accountDetailEl.innerHTML = `<p class="text-brand-muted">Sin cuenta seleccionada.</p>`;
    transactionsListEl.innerHTML = "";
    transactionsCountEl.textContent = "";
    if (accountDetailHintEl) accountDetailHintEl.textContent = "";
    return;
  }

  accountsListEl.innerHTML = accounts.map(accountCardMarkup).join("");
  bindCardActions();
  updateSelectedCard();
}

function renderAccountDetail(account, { animate = true } = {}) {
  const status = getAccountStatus(account.status);
  const statusKey = getStatusKey(account);
  const typeLabel = getAccountTypeLabel(account.type);
  const lastFour = getLastFour(account);
  const fullNumber = formatAccountNumber(account.number) || "No disponible";
  const isBlocked = statusKey === "blocked";
  const canToggle = canToggleStatus(statusKey);

  const toggleButton = canToggle
    ? `<button
        type="button"
        data-toggle-status
        class="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-bold transition-all duration-200 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 ${
          isBlocked
            ? "bg-brand-navy text-brand-white hover:bg-brand-navy-hover"
            : "border border-brand-expense/40 bg-brand-white text-brand-expense hover:bg-brand-expense/10"
        }"
      >
        <span class="h-4 w-4 [&>svg]:h-full [&>svg]:w-full" aria-hidden="true">${LOCK_ICON}</span>
        ${isBlocked ? "Desbloquear cuenta" : "Bloquear cuenta"}
      </button>`
    : `<p class="mt-5 rounded-xl bg-brand-surface px-4 py-3 text-xs text-brand-muted">
        Esta cuenta no se puede bloquear desde aquí.
      </p>`;

  accountDetailEl.innerHTML = `
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
          Cuenta de ${typeLabel.toLowerCase()}
        </p>
        <p class="mt-1 text-2xl font-extrabold tracking-tight text-brand-navy tabular-nums">
          •••• ${lastFour}
        </p>
      </div>
      <span class="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${status.pill}">
        <span class="h-1.5 w-1.5 rounded-full ${status.dot}" aria-hidden="true"></span>
        ${status.label}
      </span>
    </div>

    <dl class="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
      <div>
        <dt class="text-xs text-brand-muted">Número de cuenta</dt>
        <dd class="mt-0.5 font-semibold text-brand-navy tabular-nums">${fullNumber}</dd>
      </div>
      <div>
        <dt class="text-xs text-brand-muted">Tipo</dt>
        <dd class="mt-0.5 font-semibold text-brand-navy">${typeLabel}</dd>
      </div>
      <div>
        <dt class="text-xs text-brand-muted">Estado</dt>
        <dd class="mt-0.5 font-semibold text-brand-navy">${status.label}</dd>
      </div>
      <div>
        <dt class="text-xs text-brand-muted">Saldo disponible</dt>
        <dd class="mt-0.5 text-lg font-extrabold text-brand-navy tabular-nums">
          ${formatCurrency(account.balance)}
        </dd>
      </div>
    </dl>

    ${toggleButton}

    <button
      type="button"
      data-delete-account
      class="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-full border border-brand-expense/30 bg-brand-white px-4 py-3 text-sm font-bold text-brand-expense transition-all duration-200 hover:bg-brand-expense/10 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span class="h-4 w-4 [&>svg]:h-full [&>svg]:w-full" aria-hidden="true">${TRASH_ICON}</span>
      Eliminar cuenta
    </button>
  `;

  accountDetailEl
    .querySelector("[data-toggle-status]")
    ?.addEventListener("click", (event) => {
      toggleAccountStatus(account, event.currentTarget);
    });

  accountDetailEl
    .querySelector("[data-delete-account]")
    ?.addEventListener("click", (event) => {
      deleteAccountFlow(account, event.currentTarget);
    });

  if (accountDetailHintEl) {
    accountDetailHintEl.textContent =
      accounts.length > 1 ? "Toca otra tarjeta para cambiar" : "";
  }

  if (animate) {
    accountDetailEl.classList.remove("is-entering");
    // Fuerza el reinicio de la animación al cambiar de tarjeta.
    void accountDetailEl.offsetWidth;
    accountDetailEl.classList.add("is-entering");
  }
}

async function toggleAccountStatus(account, button) {
  const willBlock = !isAccountBlocked(account);
  const typeLabel = getAccountTypeLabel(account.type);
  const lastFour = getLastFour(account);

  const { isConfirmed } = await Swal.fire({
    icon: "warning",
    title: willBlock ? "¿Bloquear esta cuenta?" : "¿Desbloquear esta cuenta?",
    text: willBlock
      ? `La cuenta de ${typeLabel} terminada en ${lastFour} no podrá hacer depósitos, retiros ni transferencias, ni recibirlas, hasta que la desbloquees.`
      : `La cuenta de ${typeLabel} terminada en ${lastFour} volverá a operar con normalidad.`,
    showCancelButton: true,
    reverseButtons: true,
    confirmButtonText: willBlock ? "Sí, bloquear" : "Sí, desbloquear",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#032A55",
  });

  if (!isConfirmed) return;

  button.disabled = true;

  try {
    const updated = await updateAccount(account.id, {
      status: willBlock ? "blocked" : "active",
    });

    const index = accounts.findIndex((item) => String(item.id) === String(account.id));
    if (index === -1) return;

    const wasSelected = String(selectedAccountId) === String(accounts[index].id);

    accounts[index] = {
      ...accounts[index],
      status: updated?.status ?? (willBlock ? "blocked" : "active"),
    };

    renderAccounts();
    if (wasSelected) renderAccountDetail(accounts[index]);

    await Swal.fire({
      icon: "success",
      title: willBlock ? "Cuenta bloqueada" : "Cuenta desbloqueada",
      timer: 1800,
      showConfirmButton: false,
    });
  } catch (error) {
    console.error("Error al actualizar el estado de la cuenta:", error);
    button.disabled = false;

    await Swal.fire({
      icon: "error",
      title: "No se pudo actualizar la cuenta",
      text: "Inténtalo nuevamente.",
      confirmButtonColor: "#032A55",
    });
  }
}

async function deleteAccountFlow(account, button) {
  const typeLabel = getAccountTypeLabel(account.type);
  const lastFour = getLastFour(account);
  const balance = formatCurrency(account.balance);

  const { isConfirmed } = await Swal.fire({
    icon: "warning",
    title: "¿Eliminar esta cuenta?",
    text: `La cuenta de ${typeLabel} terminada en ${lastFour}, con saldo ${balance}, y todos sus movimientos se eliminarán permanentemente. Esta acción no se puede deshacer.`,
    showCancelButton: true,
    reverseButtons: true,
    confirmButtonText: "Sí, eliminar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#DC2626",
    cancelButtonColor: "#032A55",
  });

  if (!isConfirmed) return;

  button.disabled = true;

  try {
    await deleteAccount(account.id);

    const index = accounts.findIndex((item) => String(item.id) === String(account.id));
    if (index === -1) return;

    const wasSelected = String(selectedAccountId) === String(account.id);
    accounts.splice(index, 1);

    let nextAccount = accounts.find(
      (item) => String(item.id) === String(selectedAccountId),
    );
    if (wasSelected || !nextAccount) {
      nextAccount = accounts[index] ?? accounts[index - 1] ?? accounts[0] ?? null;
      selectedAccountId = nextAccount?.id ?? null;
      selectionRequestId += 1;
    }

    renderAccounts();

    if (nextAccount) {
      await selectAccount(nextAccount);
    } else {
      accountDetailEl.innerHTML = `<p class="text-sm text-brand-muted">Sin cuenta seleccionada.</p>`;
      transactionsListEl.innerHTML = "";
      transactionsCountEl.textContent = "";
      if (accountDetailHintEl) accountDetailHintEl.textContent = "";
    }

    await Swal.fire({
      icon: "success",
      title: "Cuenta eliminada",
      text: `La cuenta de ${typeLabel} terminada en ${lastFour} se eliminó correctamente.`,
      timer: 2000,
      showConfirmButton: false,
    });
  } catch (error) {
    console.error("Error al eliminar la cuenta:", error);
    if (button.isConnected) button.disabled = false;

    await Swal.fire({
      icon: "error",
      title: "No se pudo eliminar la cuenta",
      text: "Inténtalo nuevamente.",
      confirmButtonColor: "#032A55",
    });
  }
}

function renderTransactions(transactions, account) {
  const accountId = account?.id;
  // Refuerzo en cliente: garantiza que solo se muestren movimientos de este accountId
  const filtered = transactions.filter((tx) => String(tx.accountId) === String(accountId));
  transactionsListEl.innerHTML = "";
  transactionsCountEl.textContent = filtered.length
    ? `${filtered.length} ${filtered.length === 1 ? "movimiento" : "movimientos"}`
    : "";

  if (!filtered.length) {
    transactionsListEl.innerHTML = `
      <p class="p-4 rounded-lg border border-brand-border bg-brand-white text-brand-muted text-sm">
        Esta cuenta no registra movimientos.
      </p>
    `;
    return;
  }

  filtered.forEach((tx, index) => {
    const row = document.createElement("button");
    row.type = "button";
    row.className =
      "transaction-row w-full cursor-pointer p-3 text-left rounded-lg border border-brand-border bg-brand-white flex items-center justify-between gap-2 transition-colors duration-150 hover:border-brand-navy/20 hover:bg-brand-yellow-soft/60 sm:gap-4";
    row.style.setProperty("--tx-index", index);
    row.setAttribute("aria-haspopup", "dialog");
    row.dataset.transactionId = tx.id ?? "";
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
    row.addEventListener("click", () => {
      openTransactionModal(tx, account);
    });
    transactionsListEl.appendChild(row);
  });
}

async function selectAccount(account, { userInitiated = false } = {}) {
  const requestId = ++selectionRequestId;
  selectedAccountId = account.id;
  updateSelectedCard();
  renderAccountDetail(account);
  transactionsListEl.innerHTML = `<p class="text-sm text-brand-muted">Cargando movimientos...</p>`;
  transactionsCountEl.textContent = "";

  if (userInitiated && !window.matchMedia("(min-width: 1024px)").matches) {
    accountDetailEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  try {
    const transactions = await getTransactionsByAccount(account.id);
    if (requestId !== selectionRequestId) return;
    renderTransactions(transactions, account);
  } catch (error) {
    if (requestId !== selectionRequestId) return;
    console.error("Error al cargar movimientos:", error);
    transactionsListEl.innerHTML = `<p class="text-sm text-brand-expense">No se pudieron cargar los movimientos.</p>`;
  }
}

async function openNewAccount() {
  const { value: accountType, isConfirmed } = await Swal.fire({
    title: "Abrir una cuenta nueva",
    text: "Selecciona el tipo de cuenta que deseas abrir.",
    input: "radio",
    inputOptions: {
      savings: "Cuenta de ahorros",
      current: "Cuenta corriente",
    },
    inputValue: "savings",
    inputValidator: (value) => (!value ? "Selecciona un tipo de cuenta." : undefined),
    showCancelButton: true,
    reverseButtons: true,
    confirmButtonText: "Abrir cuenta",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#032A55",
  });

  if (!isConfirmed || !accountType) return;

  openAccountButton.disabled = true;

  try {
    const account = await createAccount({
      userId: user.id,
      number: generateAccountNumber(),
      type: accountType,
      balance: 0,
      status: "active",
      createdAt: new Date().toISOString(),
    });

    accounts = [...accounts, account];
    selectedAccountId = account.id;
    renderAccounts();
    await selectAccount(account);

    const accountCard = accountsListEl.querySelector(
      `[data-account-id="${CSS.escape(String(account.id))}"]`,
    );
    accountCard?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });

    await Swal.fire({
      icon: "success",
      title: "Cuenta creada",
      text: `Tu cuenta de ${getAccountTypeLabel(account.type)} quedó activa con saldo inicial de $0.`,
      timer: 2200,
      showConfirmButton: false,
    });
  } catch (error) {
    console.error("Error al crear la cuenta:", error);
    await Swal.fire({
      icon: "error",
      title: "No se pudo abrir la cuenta",
      text: "Inténtalo nuevamente.",
      confirmButtonColor: "#032A55",
    });
  } finally {
    openAccountButton.disabled = false;
  }
}

accountDetailEl.addEventListener("animationend", (event) => {
  if (event.target === accountDetailEl) {
    accountDetailEl.classList.remove("is-entering");
  }
});
openAccountButton.addEventListener("click", openNewAccount);

async function init() {
  if (!user?.id) return;

  try {
    accounts = await getAccountsByUser(user.id);
    selectedAccountId = accounts[0]?.id ?? null;
    renderAccounts();

    if (accounts[0]) {
      await selectAccount(accounts[0]);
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
