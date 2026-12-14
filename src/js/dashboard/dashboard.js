import { getAccountsByUser } from "../api.js";
import { user } from "../layout.js";
import {
  renderAccountsError,
  renderAccountsLoading,
  renderAccountsSection,
} from "./dashboardAccounts.js";
import { loadRecentActivity } from "./dashboardActivity.js";

function setText(selector, value) {
  document.querySelectorAll(selector).forEach((element) => {
    element.textContent = value;
  });
}

function getInitials(name) {
  return String(name ?? "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function renderUser(user) {
  const name = String(user.name ?? "").trim() || "Cliente BigBank";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Buenos días," : hour < 19 ? "Buenas tardes," : "Buenas noches,";

  setText("[data-greeting]", greeting);
  setText("[data-user-name]", name);
  setText("[data-user-initials]", getInitials(name) || "BB");
}

async function loadDashboard() {
  try {
    const response = await getAccountsByUser(user.id);
    const accounts = (Array.isArray(response) ? response : []).filter(
      (account) => String(account.userId) === String(user.id),
    );

    renderAccountsSection(accounts);
    
    const recentTransactions = await loadRecentActivity(accounts);
  } catch (error) {
    console.error("No se pudo cargar la información del usuario:", error);
    renderAccountsError(loadDashboard);
  }
}

if (user) {
  renderUser(user);
  renderAccountsLoading();
  await loadDashboard();
}
