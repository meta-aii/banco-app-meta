import { getTransactionsByAccount } from "../api.js";
import { formatMoney } from "./dashboardAccounts.js";

const OUTFLOW_TYPES = new Set(["withdrawal", "withdraw", "transfer_out", "debit"]);

export async function loadRecentActivity(accounts) {
  const transactions = await Promise.all(
    accounts.map((account) => getTransactionsByAccount(account.id)),
  );
  return transactions
    .flat()
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);
}
export function renderRecentActivity(transactions) {
  const container = document.querySelector("[data-recent-activity]");
  if (!container) return;
  container.replaceChildren();

  if (!transactions.length) {
    container.textContent = "No tienes movimientos recientes.";
    return;
  }

  transactions.forEach((transaction) => {
    const movement = document.createElement("div");
    movement.classList.add(
      "activity-item",
      "flex",
      "items-center",
      "justify-between",
      "gap-4",
      "border-b",
      "border-brand-border",
      "py-3",
    );

    const description = document.createElement("p");
    description.className = "min-w-0 flex-1 text-sm text-brand-text";
    description.textContent = transaction.description;

    const amount = document.createElement("span");
    const numericAmount = Number(transaction.amount ?? 0);
    const isOutgoing =
      OUTFLOW_TYPES.has(String(transaction.type ?? "").toLowerCase()) ||
      numericAmount < 0;
    const formattedAmount = formatMoney(Math.abs(numericAmount));
    amount.textContent =
      formattedAmount === "—"
        ? formattedAmount
        : `${isOutgoing ? "-" : ""}${formattedAmount}`;
    amount.classList.add(
      "shrink-0",
      "whitespace-nowrap",
      "font-semibold",
      isOutgoing ? "text-brand-expense" : "text-brand-income",
    );

    movement.append(description, amount);
    container.appendChild(movement);
  });
}
