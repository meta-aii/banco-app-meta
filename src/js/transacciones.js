import { getAccountsByUser, getTransactionsByAccount } from "./api.js";
import { formatMoney } from "./dashboard/dashboardAccounts.js";
import { user } from "./layout.js";
import {
  createTransactionRow,
  getAccountMeta,
  isIncomingTransaction,
} from "./components/transaction-row.js";

const listEl = document.querySelector("[data-transactions-list]");
const countEl = document.querySelector("[data-transactions-count]");
const incomingEl = document.querySelector("[data-incoming-total]");
const outgoingEl = document.querySelector("[data-outgoing-total]");
const filtersEl = document.querySelector("[data-account-filters]");

const MONTH_FORMATTER = new Intl.DateTimeFormat("es-CO", {
  month: "long",
  year: "numeric",
  timeZone: "America/Bogota",
});

let accounts = [];
let transactions = [];
let activeFilter = "all";

function formatMonth(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "Sin fecha";

  const label = MONTH_FORMATTER.format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function sortByDateDesc(list) {
  return [...list].sort((a, b) => new Date(b.date) - new Date(a.date));
}

function getVisibleTransactions() {
  if (activeFilter === "all") return transactions;

  return transactions.filter(
    (transaction) => String(transaction.accountId) === String(activeFilter),
  );
}

function renderSummary() {
  const incoming = transactions
    .filter(isIncomingTransaction)
    .reduce((total, transaction) => total + Math.abs(Number(transaction.amount ?? 0)), 0);

  const outgoing = transactions
    .filter((transaction) => !isIncomingTransaction(transaction))
    .reduce((total, transaction) => total + Math.abs(Number(transaction.amount ?? 0)), 0);

  incomingEl.textContent = formatMoney(incoming);
  outgoingEl.textContent = formatMoney(outgoing);

  const count = transactions.length;
  countEl.textContent = `${count} ${count === 1 ? "movimiento" : "movimientos"}`;
}

function renderFilters() {
  filtersEl.replaceChildren();

  const options = [
    { id: "all", label: "Todas" },
    ...accounts.map((account) => ({
      id: String(account.id),
      label: getAccountMeta(account) || "Cuenta",
    })),
  ];

  for (const option of options) {
    const isActive = option.id === activeFilter;
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.accountId = option.id;
    button.setAttribute("aria-pressed", String(isActive));
    button.className = `rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
      isActive
        ? "border-transparent bg-brand-navy text-brand-white"
        : "border-brand-border bg-brand-white text-brand-muted hover:border-brand-navy/20 hover:text-brand-navy"
    }`;
    button.textContent = option.label;
    button.addEventListener("click", () => {
      activeFilter = option.id;
      renderFilters();
      renderList();
    });

    filtersEl.appendChild(button);
  }
}

function renderEmpty(message) {
  listEl.replaceChildren();

  const paragraph = document.createElement("p");
  paragraph.className = "py-6 text-center text-sm text-brand-muted";
  paragraph.textContent = message;
  listEl.appendChild(paragraph);
}

function renderList() {
  const visible = getVisibleTransactions();

  if (!visible.length) {
    renderEmpty(
      transactions.length
        ? "No hay movimientos para esta cuenta."
        : "Aún no tienes movimientos registrados.",
    );
    return;
  }

  const accountsById = new Map(
    accounts.map((account) => [String(account.id), account]),
  );

  const groups = new Map();

  for (const transaction of visible) {
    const key = formatMonth(transaction.date);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(transaction);
  }

  listEl.replaceChildren();

  for (const [month, items] of groups) {
    const section = document.createElement("div");
    section.className = "py-4 first:pt-0 last:pb-0";

    const heading = document.createElement("p");
    heading.className =
      "mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-muted";
    heading.textContent = month;
    section.appendChild(heading);

    const rows = document.createElement("div");
    rows.className = "divide-y divide-brand-border";

    for (const transaction of items) {
      const account = accountsById.get(String(transaction.accountId));
      rows.appendChild(createTransactionRow(transaction, account));
    }

    section.appendChild(rows);
    listEl.appendChild(section);
  }
}

async function loadHistory() {
  try {
    const response = await getAccountsByUser(user.id);
    accounts = (Array.isArray(response) ? response : []).filter(
      (account) => String(account.userId) === String(user.id),
    );

    const perAccount = await Promise.all(
      accounts.map((account) => getTransactionsByAccount(account.id)),
    );

    transactions = sortByDateDesc(perAccount.flat());

    renderSummary();
    renderFilters();
    renderList();
    listEl.setAttribute("aria-busy", "false");
  } catch (error) {
    console.error("Error al cargar el historial:", error);
    countEl.textContent = "Sin datos";
    incomingEl.textContent = "—";
    outgoingEl.textContent = "—";
    filtersEl.replaceChildren();
    renderEmpty("No pudimos cargar tus movimientos. Verifica que el servidor de datos esté activo.");
    listEl.setAttribute("aria-busy", "false");
  }
}

if (user?.id) {
  loadHistory();
} else {
  listEl.setAttribute("aria-busy", "false");
  renderEmpty("Inicia sesión para ver tu historial.");
}
