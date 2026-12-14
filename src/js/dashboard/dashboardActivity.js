import { getTransactionsByAccount } from "../api.js";
import { formatMoney } from "./dashboardAccounts.js";

export async function loadRecentActivity(accounts) {
    const transactionsPromises = accounts.map((account) => {
        return getTransactionsByAccount(account.id);
    });

    const transactions = await Promise.all(transactionsPromises);
    const allTransactions = transactions.flat();

    const sortedTransactions = allTransactions.sort((a, b) => {
        return new Date(b.date) - new Date(a.date);
    });

    const recentTransactions = sortedTransactions.slice(0, 5);
    return recentTransactions;

}

export function renderRecentActivity(transactions) {
    const container = document.querySelector("[data-recent-activity]");

    if (!container) return;

    if (!transactions.length) {
        container.textContent = "No tienes movimientos recientes.";
        return;
    }

    transactions.forEach((transaction) => {
        const movement = document.createElement("div");
        movement.classList.add("activity-item");

        const description = document.createElement("p");
        description.textContent = transaction.description;
        movement.appendChild(description);

        const amount = document.createElement("span");
        amount.textContent = formatMoney(transaction.amount);
        movement.appendChild(amount);

        container.appendChild(movement);
    });
}


