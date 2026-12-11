import { getAccountsByUser } from "./api.js";
import { user } from "./layout.js";

const currencyFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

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

function renderUser(user) {
  const name = String(user.name ?? "").trim() || "Cliente BigBank";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Buenos días," : hour < 19 ? "Buenas tardes," : "Buenas noches,";

  setText("[data-greeting]", greeting);
  setText("[data-user-name]", name);
  setText("[data-user-initials]", getInitials(name) || "BB");
}

async function renderBalance(user) {
  try {
    const accounts = await getAccountsByUser(user.id);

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
  } catch (error) {
    console.error("No se pudo cargar el saldo del usuario:", error);
    setText("[data-total-balance]", "Cargando...");
    setText("[data-accounts-summary]", "No se pudo cargar el saldo");
  }
}

if (user) {
  renderUser(user);
  await renderBalance(user);
}
