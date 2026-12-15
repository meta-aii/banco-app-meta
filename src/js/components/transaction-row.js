import { formatMoney } from "../dashboard/dashboardAccounts.js";
import { openTransactionModal } from "./transaction-modal.js";

const INCOMING_TYPES = new Set(["deposit", "transfer_in"]);

const ACCOUNT_TYPE_LABELS = {
  savings: "Ahorros",
  current: "Corriente",
  checking: "Corriente",
};

const ARROW_IN_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="h-5 w-5">
    <path d="M12 5v14" />
    <path d="m6 13 6 6 6-6" />
  </svg>`;

const ARROW_OUT_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="h-5 w-5">
    <path d="M12 19V5" />
    <path d="m6 11 6-6 6 6" />
  </svg>`;

export function isIncomingTransaction(transaction) {
  const amount = Number(transaction?.amount ?? 0);
  const type = String(transaction?.type ?? "").toLowerCase();

  return INCOMING_TYPES.has(type) || (amount >= 0 && !type);
}

export function formatTransactionDate(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "Fecha no disponible";

  const day = new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    timeZone: "America/Bogota",
  }).format(date);

  const month = new Intl.DateTimeFormat("es-CO", {
    month: "short",
    timeZone: "America/Bogota",
  })
    .format(date)
    .replace(/\./g, "");

  return `${day} ${month}`;
}

export function getAccountMeta(account) {
  if (!account) return "";

  const typeLabel =
    ACCOUNT_TYPE_LABELS[String(account.type ?? "").trim().toLowerCase()] ?? "Cuenta";
  const last4 = String(account.number ?? "").replace(/\D/g, "").slice(-4);

  return last4 ? `${typeLabel} •••• ${last4}` : typeLabel;
}

export function createTransactionRow(transaction, account) {
  const amount = Number(transaction.amount ?? 0);
  const isIncoming = isIncomingTransaction(transaction);
  const accountMeta = getAccountMeta(account);

  const row = document.createElement("button");
  row.type = "button";
  row.className =
    "activity-item flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg py-3.5 text-left transition-colors duration-150 hover:bg-brand-surface/60 first:pt-0 last:pb-0";
  row.setAttribute("aria-haspopup", "dialog");
  row.dataset.transactionId = transaction.id ?? "";
  row.addEventListener("click", () => {
    openTransactionModal(transaction, account);
  });

  const left = document.createElement("div");
  left.className = "flex min-w-0 items-center gap-3";

  const icon = document.createElement("span");
  icon.className = `grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-surface ${
    isIncoming ? "text-brand-income" : "text-brand-navy"
  }`;
  icon.innerHTML = isIncoming ? ARROW_IN_ICON : ARROW_OUT_ICON;

  const info = document.createElement("div");
  info.className = "min-w-0";

  const description = document.createElement("p");
  description.className = "truncate text-sm font-bold text-brand-navy";
  description.textContent = transaction.description ?? transaction.type ?? "Movimiento";

  const meta = document.createElement("p");
  meta.className = "mt-0.5 truncate text-xs text-brand-muted";
  meta.textContent = [accountMeta, formatTransactionDate(transaction.date)]
    .filter(Boolean)
    .join(" · ");

  info.append(description, meta);
  left.append(icon, info);

  const amountLabel = document.createElement("span");
  amountLabel.className = `shrink-0 whitespace-nowrap text-sm font-bold tabular-nums sm:text-base ${
    isIncoming ? "text-brand-income" : "text-brand-navy"
  }`;
  amountLabel.textContent = `${isIncoming ? "+" : "−"} ${formatMoney(Math.abs(amount))}`;

  row.append(left, amountLabel);
  return row;
}
