import { getTransactionsByAccount } from "../api.js";
import { createTransactionRow } from "../components/transaction-row.js";

export async function loadRecentActivity(accounts) {
  const transactionsPromises = accounts.map((account) =>
    getTransactionsByAccount(account.id),
  );

  const transactions = await Promise.all(transactionsPromises);
  const allTransactions = transactions.flat();

  const sortedTransactions = allTransactions.sort(
    (a, b) => new Date(b.date) - new Date(a.date),
  );

  return sortedTransactions.slice(0, 5);
}

export function renderRecentActivity(transactions, accounts = []) {
  const container = document.querySelector("[data-recent-activity]");

  if (!container) return;
  container.replaceChildren();

  if (!transactions.length) {
    container.innerHTML = `
      <p class="py-3 text-sm text-brand-muted">No tienes movimientos recientes.</p>`;
    return;
  }

  const accountsById = new Map(
    accounts.map((account) => [String(account.id), account]),
  );

  for (const transaction of transactions) {
    const account = accountsById.get(String(transaction.accountId));
    container.appendChild(createTransactionRow(transaction, account));
  }
}
